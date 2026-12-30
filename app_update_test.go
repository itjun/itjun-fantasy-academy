package main

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"sync/atomic"
	"testing"
	"time"

	"github.com/itjun/itjun-fantasy-academy/internal/updater"
)

func TestRestartApp(t *testing.T) {
	attempts := 0
	c := &AppUpdate{restart: func() error {
		attempts++
		if attempts == 1 {
			return errors.New("启动失败")
		}
		return nil
	}}
	for _, status := range []string{updateDownloading, updateInstalling} {
		c.state.Status = status
		if c.RestartApp() == nil || attempts != 0 {
			t.Fatalf("%s 期间不能手动重启", status)
		}
	}
	c.state.Status = updateIdle
	if c.RestartApp() == nil || c.RestartApp() != nil || attempts != 2 {
		t.Fatal("重启失败后应能重试")
	}
	if c.RestartApp() == nil || attempts != 2 {
		t.Fatal("正在重启时不能重复重启")
	}
	c.state.Enabled = true
	if err := c.StartUpdate(); err == nil || err.Error() != "正在重启奇幻学园" {
		t.Fatalf("正在重启时不能开始更新：%v", err)
	}
}

func TestUpdateHistoryShowsAllMissedReleases(t *testing.T) {
	m := &updater.Manifest{
		Version: "v1.4.0", Notes: "最新说明",
		History: map[string]string{
			"v1.2.0": "更早版本", "v1.3.2": "当前版本",
			"v1.3.3": "", "v1.3.4": "四", "v1.3.5": "五", "v1.3.6": "六",
			"v1.3.9": "九", "v1.3.10": "十", "v1.3.12": "十二",
			"v1.4.0-rc.1": "预发布", "v1.4.0": "重复", "v1.4.1": "未来版本",
		},
	}
	c := &AppUpdate{ctx: context.Background(), current: "v1.3.2"}
	c.applyManifestLocked(m)
	want := []UpdateReleaseNote{
		{"v1.3.12", "十二"}, {"v1.3.10", "十"}, {"v1.3.9", "九"}, {"v1.3.6", "六"},
		{"v1.3.5", "五"}, {"v1.3.4", "四"}, {"v1.3.3", ""},
	}
	if c.state.Notes != "最新说明" || !slices.Equal(c.state.PreviousNotes, want) {
		t.Fatalf("跨版本日志错误：%+v", c.state)
	}
	for _, current := range []string{"v1.3.12", "v1.4.0", "v1.5.0"} {
		c.current = current
		c.applyManifestLocked(m)
		if len(c.state.PreviousNotes) != 0 {
			t.Fatalf("%s 不应再显示之前的日志：%+v", current, c.state.PreviousNotes)
		}
	}
}

func TestLocalBuildUpdateCheck(t *testing.T) {
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	data := []byte(`{"version":"v1.3.28","minSupportedVersion":"v1.3.26","notes":"更新说明"}`)
	sig := updater.Sign(priv, data)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest.json":
			_, _ = w.Write(data)
		case "/latest.json.sig":
			_, _ = w.Write(sig)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()

	cases := []struct {
		name        string
		current     string
		manual      bool
		poke        bool
		autoCheck   bool
		skipped     string
		remindAfter time.Time
		hasUpdate   bool
		mandatory   bool
		prompt      bool
	}{
		{name: "自动发现新版本", current: "v1.3.27-1-g4766b4a", autoCheck: true, hasUpdate: true, prompt: true},
		{name: "恢复窗口后检查", current: "v1.3.27-1-g4766b4a", poke: true, autoCheck: true, hasUpdate: true, prompt: true},
		{name: "同版本不更新", current: "v1.3.28-1-g4766b4a", autoCheck: true},
		{name: "较新版本不降级", current: "v1.3.29-1-g4766b4a", autoCheck: true},
		{name: "未提交修改也检查", current: "v1.3.27-dirty", autoCheck: true, hasUpdate: true, prompt: true},
		{name: "关闭自动提醒", current: "v1.3.27-1-g4766b4a", hasUpdate: true},
		{name: "已跳过版本", current: "v1.3.27-1-g4766b4a", autoCheck: true, skipped: "v1.3.28", hasUpdate: true},
		{name: "稍后提醒", current: "v1.3.27-1-g4766b4a", autoCheck: true, remindAfter: time.Now().Add(time.Hour), hasUpdate: true},
		{name: "手动检查仍返回新版本", current: "v1.3.27-1-g4766b4a", manual: true, skipped: "v1.3.28", hasUpdate: true},
		{name: "低于最低支持版本", current: "v1.3.25-1-g4766b4a", skipped: "v1.3.28", hasUpdate: true, mandatory: true, prompt: true},
	}
	for _, tt := range cases {
		t.Run(tt.name, func(t *testing.T) {
			base, isDev, isOK := updater.ParseCurrent(tt.current)
			if !isOK {
				t.Fatalf("本地版本无法比较：%s", tt.current)
			}
			c := &AppUpdate{ctx: context.Background(),
				client:  &updater.Client{BaseURL: srv.URL, PublicKey: pub, Dir: t.TempDir()},
				current: base, started: true,
				prefs: updatePrefs{AutoCheck: tt.autoCheck, SkippedVersion: tt.skipped, RemindVersion: "v1.3.28", RemindAfter: tt.remindAfter},
				state: UpdateState{Enabled: true, Current: tt.current, DevBuild: isDev, Status: updateIdle},
			}
			if tt.poke {
				c.PokeUpdateCheck()
				deadline := time.Now().Add(3 * time.Second)
				for c.GetUpdateState().LastChecked == "" && time.Now().Before(deadline) {
					time.Sleep(time.Millisecond)
				}
			} else if _, err := c.check(tt.manual); err != nil {
				t.Fatal(err)
			}
			st := c.GetUpdateState()
			if st.LastChecked == "" || st.Latest != "v1.3.28" || st.Current != tt.current || st.Status != updateIdle ||
				st.HasUpdate != tt.hasUpdate || st.Mandatory != tt.mandatory || st.Prompt != tt.prompt {
				t.Fatalf("本地构建检查结果不符：%+v", st)
			}
		})
	}
}

func TestUpdatePreferencesAndMandatory(t *testing.T) {
	c := &AppUpdate{client: &updater.Client{Dir: t.TempDir()}, prefs: updatePrefs{AutoCheck: true}, state: UpdateState{Enabled: true, Latest: "v0.2.0", HasUpdate: true, Prompt: true, AutoCheck: true}}
	if err := c.RemindLater("v0.2.0"); err != nil || c.shouldPromptLocked() || c.state.Prompt {
		t.Fatalf("推迟未生效：%v", err)
	}
	c.prefs.RemindAfter = time.Now().Add(-time.Minute)
	if !c.shouldPromptLocked() {
		t.Fatal("推迟到期后应再次提示")
	}
	if err := c.SkipVersion("v0.1.9"); err == nil {
		t.Fatal("不应跳过弹窗之外的版本")
	}
	if err := c.SkipVersion("v0.2.0"); err != nil || c.shouldPromptLocked() {
		t.Fatal("跳过后不应主动提醒")
	}
	c.state.Latest = "v0.2.1"
	if !c.shouldPromptLocked() {
		t.Fatal("跳过不能影响下一版本")
	}
	if err := c.SetAutoCheck(false); err != nil || c.shouldPromptLocked() {
		t.Fatal("关闭提醒失败")
	}
	c.state.Mandatory = true
	if !c.shouldPromptLocked() || c.SkipVersion("v0.2.1") == nil || c.RemindLater("v0.2.1") == nil {
		t.Fatal("最低支持版本不能被跳过或推迟")
	}
	data, err := os.ReadFile(filepath.Join(c.client.Dir, "prefs.json"))
	var saved updatePrefs
	if err != nil || json.Unmarshal(data, &saved) != nil || saved.SkippedVersion != "v0.2.0" || saved.AutoCheck {
		t.Fatalf("更新偏好未正确写入：%v", err)
	}
}

func TestConcurrentCheckAndInstall(t *testing.T) {
	started := make(chan struct{})
	release := make(chan struct{})
	var calls atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if calls.Add(1) == 1 {
			close(started)
			<-release
		}
		http.Error(w, "unavailable", http.StatusServiceUnavailable)
	}))
	defer server.Close()
	c := &AppUpdate{ctx: t.Context(), client: &updater.Client{Dir: t.TempDir(), BaseURL: server.URL}, state: UpdateState{Enabled: true, Status: updateIdle, AutoCheck: true}, prefs: updatePrefs{AutoCheck: true}, started: true}
	done := make(chan error, 1)
	go func() { _, err := c.CheckUpdate(); done <- err }()
	<-started
	c.PokeUpdateCheck()
	st, err := c.CheckUpdate()
	startErr := c.StartUpdate()
	close(release)
	firstErr := <-done
	if firstErr == nil || err != nil || startErr != nil || st.Status != updateChecking || calls.Load() != 1 {
		t.Fatalf("重复检查或并发安装：%+v，次数 %d", st, calls.Load())
	}
	if _, err := c.CheckUpdate(); err == nil || calls.Load() != 2 || c.GetUpdateState().Status != updateIdle {
		t.Fatal("失败后未释放检查状态")
	}
}
