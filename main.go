package main

import (
	"context"
	"embed"
	"errors"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"

	"github.com/itjun/itjun-fantasy-academy/internal/updater"
	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	if runtime.GOOS == "linux" && len(os.Args) > 1 && os.Args[1] == "update-apply" {
		os.Exit(updater.RunUpdateApply(os.Args[2:]))
	}
	if runtime.GOOS == "windows" && os.Getenv("ACADEMY_RESTARTED") == "1" {
		os.Unsetenv("ACADEMY_RESTARTED")
		time.Sleep(time.Second)
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	updates := newAppUpdate(ctx)
	app := application.New(application.Options{
		Name:       "itjun-fantasy-academy",
		Services:   []application.Service{application.NewService(updates)},
		Assets:     application.AssetOptions{Handler: application.AssetFileServerFS(assets)},
		Mac:        application.MacOptions{ApplicationShouldTerminateAfterLastWindowClosed: true},
		Linux:      application.LinuxOptions{ApplicationID: "com.itjun.fantasyacademy"},
		OnShutdown: cancel,
	})
	updates.emit = func(state UpdateState) { app.Event.Emit("update-state", state) }
	updates.restart = func() error {
		if err := restart(); err != nil {
			return err
		}
		app.Quit()
		return nil
	}
	updates.start()
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "奇幻学园",
		Width: 1100, Height: 820,
		MinWidth: 380, MinHeight: 560,
		StartState: application.WindowStateFullscreen,
		// macOS 隐藏标题栏并保留原生红黄绿按钮。
		Frameless:        runtime.GOOS != "darwin",
		Mac:              application.MacWindow{TitleBar: application.MacTitleBarHidden},
		BackgroundColour: application.NewRGB(218, 243, 255),
		URL:              "/",
		KeyBindings: map[string]func(application.Window){
			"F11": func(window application.Window) { window.ToggleFullscreen() },
		},
	})
	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}

func restart() error {
	exe, err := updater.RestartExecutable()
	if err != nil {
		return err
	}
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command(exe)
		cmd.Env = append(os.Environ(), "ACADEMY_RESTARTED=1")
	case "darwin":
		bundle := filepath.Clean(filepath.Join(exe, "..", "..", ".."))
		if filepath.Ext(bundle) != ".app" {
			return errors.New("请从应用程序包启动奇幻学园后再重启")
		}
		cmd = exec.Command("/bin/sh", "-c", `sleep 1; exec /usr/bin/open -n "$1"`, "restart", bundle)
	default:
		cmd = exec.Command("/bin/sh", "-c", `sleep 1; exec "$1"`, "restart", exe)
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}
