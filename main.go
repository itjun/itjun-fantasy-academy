package main

import (
	"embed"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	app := application.New(application.Options{
		Name:   "itjun-fantasy-academy",
		Assets: application.AssetOptions{Handler: application.AssetFileServerFS(assets)},
		Mac:    application.MacOptions{ApplicationShouldTerminateAfterLastWindowClosed: true},
	})
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "奇幻学园",
		Width: 1100, Height: 820,
		MinWidth: 380, MinHeight: 560,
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
