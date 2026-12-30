package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math/rand/v2"
	"net"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/itjun/itjun-fantasy-academy/internal/updater"
	"golang.org/x/mod/semver"
)

// build.py 只在打包时注入更新源，go run 不会替换临时程序。
var updateBaseURL string
var version = "开发构建"

const (
	updateFirstCheckDelay = 10 * time.Second
	updateCheckInterval   = 6 * time.Hour
	updateCheckJitter     = 10 * time.Minute
	updateRemindLater     = 24 * time.Hour
	updateFetchTimeout    = 20 * time.Second
	updatePokeMinInterval = 10 * time.Minute
	updateDownloadRetries = 5
)

// updateRetryDelay 两次下载尝试之间的等待基数，第 n 次重试等待 n 倍，最长 10 秒。
var updateRetryDelay = 2 * time.Second

// 更新状态机：idle → checking → idle；idle → downloading → installing →（重启）。
// 下载因网络中断失败时保留断点，自动再试 updateDownloadRetries 次；仍失败或校验失败 → error。
const (
	updateIdle        = "idle"
	updateChecking    = "checking"
	updateDownloading = "downloading"
	updateInstalling  = "installing"
	updateError       = "error"
)

type UpdateReleaseNote struct {
	Version string `json:"version"`
	Notes   string `json:"notes"`
}

// UpdateState 推送给前端的更新状态快照。
type UpdateState struct {
	Enabled        bool   `json:"enabled"`
	DisabledReason string `json:"disabledReason"`
	DevBuild       bool   `json:"devBuild"`
	Current        string `json:"current"`
	Status         string `json:"status"`
	HasUpdate      bool   `json:"hasUpdate"`
	Mandatory      bool   `json:"mandatory"`
	Latest         string `json:"latest"`
	MinSupported   string `json:"minSupported"`
	Notes          string `json:"notes"`
	ReleasedAt     string `json:"releasedAt"`
	Size           int64  `json:"size"`
	Downloaded     int64  `json:"downloaded"`
	Total          int64  `json:"total"`
	Error          string `json:"error"`
	LastChecked    string `json:"lastChecked"`
	// Prompt 后端判定应主动弹窗（强制更新，或未被跳过 / 推迟的可选更新）。
	Prompt         bool   `json:"prompt"`
	AutoCheck      bool   `json:"autoCheck"`
	SkippedVersion string `json:"skippedVersion"`
	// PreviousNotes 是当前版本与目标版本之间的正式版日志，从新到旧排列。
	PreviousNotes []UpdateReleaseNote `json:"previousNotes,omitempty"`
}

type updatePrefs struct {
	AutoCheck      bool      `json:"autoCheck"`
	SkippedVersion string    `json:"skippedVersion,omitempty"`
	RemindVersion  string    `json:"remindVersion,omitempty"`
	RemindAfter    time.Time `json:"remindAfter,omitempty"`
}

// AppUpdate 为 Wails 提供更新服务，检查与下载同一时间只运行一个。
type AppUpdate struct {
	ctx     context.Context
	emit    func(UpdateState)
	restart func() error
	client  *updater.Client
	current string // 可比较的当前版本（开发构建为基础 tag）

	mu           sync.Mutex
	prefs        updatePrefs
	state        UpdateState
	manifest     *updater.Manifest
	cancel       context.CancelFunc
	started      bool
	isRestarting bool

	lastAttempt time.Time // 最近一次检查尝试（含失败），poke 节流用
}

func updateDir() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		return ""
	}
	return filepath.Join(dir, "itjun-fantasy-academy", "update")
}

func newAppUpdate(ctx context.Context) *AppUpdate {
	c := &AppUpdate{ctx: ctx}
	c.prefs = loadUpdatePrefs()
	baseURL := strings.TrimSpace(updateBaseURL)
	rawVersion := version
	base, dev, ok := updater.ParseCurrent(rawVersion)
	c.current = base

	pub, _ := updater.DecodePublicKey(updater.DefaultPublicKey)
	c.client = &updater.Client{BaseURL: baseURL, PublicKey: pub, Dir: updateDir()}

	c.state = UpdateState{
		Enabled:        true,
		DevBuild:       dev,
		Current:        rawVersion,
		Status:         updateIdle,
		AutoCheck:      c.prefs.AutoCheck,
		SkippedVersion: c.prefs.SkippedVersion,
	}
	switch supported, reason := updater.Supported(); {
	case baseURL == "":
		c.state.Enabled, c.state.DisabledReason = false, "此构建未配置更新源"
	case c.client.Dir == "":
		c.state.Enabled, c.state.DisabledReason = false, "无法访问更新目录"
	case pub == nil:
		c.state.Enabled, c.state.DisabledReason = false, "此构建未内置验签公钥"
	case !ok:
		c.state.Enabled, c.state.DisabledReason = false, "开发构建无法比较版本"
	case updater.UpdateAssetKey() == "":
		c.state.Enabled, c.state.DisabledReason = false, "当前平台暂不支持自动更新"
	case !supported:
		c.state.Enabled, c.state.DisabledReason = false, reason
	}
	return c
}

func loadUpdatePrefs() updatePrefs {
	p := updatePrefs{AutoCheck: true}
	dir := updateDir()
	if dir == "" {
		return p
	}
	b, err := os.ReadFile(filepath.Join(dir, "prefs.json"))
	if err != nil {
		return p
	}
	if err := json.Unmarshal(b, &p); err != nil {
		log.Printf("更新偏好读取失败：%v", err)
		return updatePrefs{AutoCheck: true}
	}
	return p
}

func (c *AppUpdate) savePrefsLocked(prefs updatePrefs) error {
	dir := c.client.Dir
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	b, err := json.Marshal(prefs)
	if err != nil {
		return err
	}
	path := filepath.Join(dir, "prefs.json")
	if err = os.WriteFile(path+".tmp", b, 0600); err != nil {
		return err
	}
	if err = os.Rename(path+".tmp", path); err != nil {
		return err
	}
	c.prefs = prefs
	c.state.AutoCheck = prefs.AutoCheck
	c.state.SkippedVersion = prefs.SkippedVersion
	return nil
}

// 上一次验签通过的强制更新在离线启动时也生效。
func (c *AppUpdate) start() {
	if !c.state.Enabled {
		return
	}
	c.started = true
	if m, err := c.client.LoadCached(); err == nil {
		c.applyManifestLocked(m)
		c.state.Prompt = c.state.Mandatory
	}
	go func() {
		updater.Cleanup()
		timer := time.NewTimer(updateFirstCheckDelay)
		defer timer.Stop()
		for {
			select {
			case <-c.ctx.Done():
				return
			case <-timer.C:
				_, _ = c.check(false)
				jitter := time.Duration(rand.Int64N(int64(2*updateCheckJitter))) - updateCheckJitter
				timer.Reset(updateCheckInterval + jitter)
			}
		}
	}()
}

// applyManifestLocked 用清单刷新版本相关字段。
func (c *AppUpdate) applyManifestLocked(m *updater.Manifest) {
	c.manifest = m
	d := updater.Evaluate(c.current, m)
	c.state.HasUpdate = d.HasUpdate
	c.state.Mandatory = d.Mandatory
	c.state.Latest = m.Version
	c.state.MinSupported = m.MinSupportedVersion
	c.state.Notes = m.Notes
	c.state.PreviousNotes = nil
	if d.HasUpdate {
		for version, notes := range m.History {
			if semver.IsValid(version) && semver.Prerelease(version) == "" &&
				semver.Compare(version, c.current) > 0 && semver.Compare(version, m.Version) < 0 {
				c.state.PreviousNotes = append(c.state.PreviousNotes, UpdateReleaseNote{Version: version, Notes: notes})
			}
		}
		slices.SortFunc(c.state.PreviousNotes, func(a, b UpdateReleaseNote) int {
			return semver.Compare(b.Version, a.Version)
		})
	}
	c.state.ReleasedAt = m.ReleasedAt
	c.state.Size = 0
	if a, ok := m.AssetFor(updater.UpdateAssetKey()); ok {
		c.state.Size = a.Size
	}
	if !d.HasUpdate {
		c.state.Prompt = false
	}
}

// shouldPromptLocked 自动检查时是否主动弹窗。
func (c *AppUpdate) shouldPromptLocked() bool {
	if !c.state.HasUpdate {
		return false
	}
	if c.state.Mandatory {
		return true
	}
	if !c.prefs.AutoCheck || c.prefs.SkippedVersion == c.state.Latest {
		return false
	}
	if c.prefs.RemindVersion == c.state.Latest && time.Now().Before(c.prefs.RemindAfter) {
		return false
	}
	return true
}

// check 拉取清单并刷新状态。manual=true 为用户手动检查：失败时返回错误，弹窗由前端决定。
func (c *AppUpdate) check(manual bool) (UpdateState, error) {
	c.mu.Lock()
	if !c.state.Enabled {
		st := c.state
		c.mu.Unlock()
		if manual {
			return st, errors.New(st.DisabledReason)
		}
		return st, nil
	}
	if c.state.Status == updateDownloading || c.state.Status == updateInstalling || c.state.Status == updateChecking {
		st := c.state
		c.mu.Unlock()
		return st, nil
	}
	c.state.Status = updateChecking
	c.lastAttempt = time.Now()
	c.mu.Unlock()
	c.emitState()

	ctx, cancel := context.WithTimeout(c.ctx, updateFetchTimeout)
	defer cancel()
	m, err := c.client.Fetch(ctx)
	c.mu.Lock()
	c.state.Status = updateIdle
	if err != nil {
		c.state.Error = err.Error()
	} else {
		c.state.Error = ""
		c.state.LastChecked = time.Now().Format(time.RFC3339)
		c.applyManifestLocked(m)
		c.state.Prompt = c.state.Mandatory || (!manual && c.shouldPromptLocked())
	}
	st := c.state
	c.mu.Unlock()
	c.emitState()
	return st, err
}

// CheckUpdate 手动检查不受跳过和稍后提醒设置影响。
func (c *AppUpdate) CheckUpdate() (UpdateState, error) { return c.check(true) }

// isRetryableUpdateErr 下载是否因网络中断、超时或临时的服务端错误失败。
// 用户取消、校验失败和明确的 HTTP 4xx 不重试。
func isRetryableUpdateErr(err error) bool {
	if err == nil || errors.Is(err, context.Canceled) {
		return false
	}
	var netErr net.Error
	if errors.As(err, &netErr) {
		return true
	}
	if errors.Is(err, io.ErrUnexpectedEOF) || errors.Is(err, io.EOF) || errors.Is(err, context.DeadlineExceeded) {
		return true
	}
	msg := err.Error()
	if strings.HasPrefix(msg, "下载中断") {
		return true
	}
	// deb 安装可能撞上 unattended-upgrades 等持有 dpkg 锁，稍后重试即可
	if strings.Contains(msg, "dpkg status database area is locked") ||
		strings.Contains(msg, "dpkg frontend is locked") {
		return true
	}
	if strings.Contains(msg, "HTTP 408") || strings.Contains(msg, "HTTP 429") ||
		strings.Contains(msg, "HTTP 500") || strings.Contains(msg, "HTTP 502") ||
		strings.Contains(msg, "HTTP 503") || strings.Contains(msg, "HTTP 504") {
		return true
	}
	return false
}

// PokeUpdateCheck 窗口恢复时补查，十分钟内只查一次。
func (c *AppUpdate) PokeUpdateCheck() {
	c.mu.Lock()
	if !c.state.Enabled || !c.prefs.AutoCheck || !c.started {
		c.mu.Unlock()
		return
	}
	switch c.state.Status {
	case updateChecking, updateDownloading, updateInstalling:
		c.mu.Unlock()
		return
	}
	if !c.lastAttempt.IsZero() && time.Since(c.lastAttempt) < updatePokeMinInterval {
		c.mu.Unlock()
		return
	}
	c.lastAttempt = time.Now()
	c.mu.Unlock()
	go func() {
		_, _ = c.check(false)
	}()
}

func (c *AppUpdate) emitState() {
	if c.emit != nil {
		c.emit(c.GetUpdateState())
	}
}

func (c *AppUpdate) GetUpdateState() UpdateState {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.state
}

// RestartApp 手动重启与安装更新共用重启入口，不能同时启动两个新进程。
func (c *AppUpdate) RestartApp() error {
	c.mu.Lock()
	if c.isRestarting || c.state.Status == updateDownloading || c.state.Status == updateInstalling {
		c.mu.Unlock()
		return errors.New("正在更新或重启，请稍候")
	}
	c.isRestarting = true
	c.mu.Unlock()

	if err := c.restart(); err != nil {
		c.mu.Lock()
		c.isRestarting = false
		c.mu.Unlock()
		return err
	}
	return nil
}

// StartUpdate 后台下载、校验、替换，成功后重启。
func (c *AppUpdate) StartUpdate() error {
	c.mu.Lock()
	if c.isRestarting {
		c.mu.Unlock()
		return errors.New("正在重启奇幻学园")
	}
	if !c.state.Enabled {
		c.mu.Unlock()
		return errors.New(c.state.DisabledReason)
	}
	if c.state.Status == updateDownloading || c.state.Status == updateInstalling || c.state.Status == updateChecking {
		c.mu.Unlock()
		return nil
	}
	if !c.state.HasUpdate || c.manifest == nil {
		c.mu.Unlock()
		return errors.New("当前已是最新版本")
	}
	asset, ok := c.manifest.AssetFor(updater.UpdateAssetKey())
	if !ok {
		c.mu.Unlock()
		return errors.New("新版本没有当前平台的安装包")
	}
	ctx, cancel := context.WithTimeout(c.ctx, 30*time.Minute)
	c.cancel = cancel
	c.state.Status = updateDownloading
	c.state.Error = ""
	c.state.Downloaded = 0
	c.state.Total = asset.Size
	c.mu.Unlock()
	c.emitState()

	go func() {
		defer cancel()
		c.runUpdate(ctx, asset)
	}()
	return nil
}

func (c *AppUpdate) runUpdate(ctx context.Context, asset updater.Asset) {
	var path string
	var err error
	for attempt := 0; ; attempt++ {
		if attempt > 0 {
			c.mu.Lock()
			c.state.Error = fmt.Sprintf("网络中断，正在重试（%d/%d）…", attempt, updateDownloadRetries)
			c.mu.Unlock()
			c.emitState()
			delay := time.Duration(attempt) * updateRetryDelay
			if delay > 10*time.Second {
				delay = 10 * time.Second
			}
			timer := time.NewTimer(delay)
			select {
			case <-ctx.Done():
				timer.Stop()
				err = ctx.Err()
			case <-timer.C:
				err = nil
			}
			if err != nil {
				break
			}
		}
		path, err = c.client.Download(ctx, asset, func(done, total int64) {
			c.mu.Lock()
			c.state.Downloaded, c.state.Total = done, total
			c.state.Error = ""
			c.mu.Unlock()
			c.emitState()
		})
		if err == nil || errors.Is(err, context.Canceled) || !isRetryableUpdateErr(err) || attempt >= updateDownloadRetries {
			break
		}
	}
	if err != nil && !errors.Is(err, context.Canceled) && isRetryableUpdateErr(err) {
		err = fmt.Errorf("%w（已自动重试 %d 次）", err, updateDownloadRetries)
	}
	if err == nil {
		c.mu.Lock()
		err = ctx.Err()
		if err == nil {
			c.state.Status = updateInstalling
		}
		c.mu.Unlock()
	}
	if err == nil {
		c.client.PruneDownloads(filepath.Base(path))
		c.emitState()
		err = updater.Apply(path, asset.SHA256)
		if err == nil {
			if err = c.restart(); err != nil {
				err = fmt.Errorf("安装成功，请手动重启奇幻学园：%w", err)
			}
		}
	}

	c.mu.Lock()
	c.cancel = nil
	if err != nil {
		if errors.Is(err, context.Canceled) {
			c.state.Status = updateIdle
			c.state.Error = ""
		} else {
			c.state.Status = updateError
			c.state.Error = err.Error()
		}
		c.mu.Unlock()
		c.emitState()
		return
	}
	c.mu.Unlock()
}

func (c *AppUpdate) CancelUpdate() {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.cancel != nil && c.state.Status == updateDownloading {
		c.cancel()
	}
}

// SkipVersion 和 RemindLater 必须针对当前展示的版本，避免检查后误跳过新版本。
func (c *AppUpdate) SkipVersion(version string) error { return c.dismiss(version, true) }
func (c *AppUpdate) RemindLater(version string) error { return c.dismiss(version, false) }

func (c *AppUpdate) dismiss(version string, isSkip bool) error {
	defer c.emitState()
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.state.Mandatory || !c.state.HasUpdate || version != c.state.Latest {
		return errors.New("版本已变化或需要强制更新，请重新检查")
	}
	p := c.prefs
	if isSkip {
		p.SkippedVersion = version
	} else {
		p.RemindVersion = version
		p.RemindAfter = time.Now().Add(updateRemindLater)
	}
	if err := c.savePrefsLocked(p); err != nil {
		return err
	}
	c.state.Prompt = false
	return nil
}

// SetAutoCheck 控制可选更新提醒，最低支持版本仍会定期检查。
func (c *AppUpdate) SetAutoCheck(on bool) error {
	defer c.emitState()
	c.mu.Lock()
	defer c.mu.Unlock()
	p := c.prefs
	p.AutoCheck = on
	return c.savePrefsLocked(p)
}
