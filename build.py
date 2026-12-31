#!/usr/bin/env python3
"""奇幻学园桌面版构建、打包和本机安装。默认关闭旧版，构建、安装并启动本机应用。"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import signal
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parent
BIN = ROOT / "bin"
APP = "itjun-fantasy-academy"
IDENTIFIER = "com.itjun.fantasyacademy"
DESKTOP = ROOT / "build/linux" / (IDENTIFIER + ".desktop")
ICON = ROOT / "build/appicon.png"
LICENSE = ROOT / "docs/Andrew-LICENSE.txt"
HOST = {"darwin": "darwin", "win32": "windows", "linux": "linux"}.get(sys.platform)
ARCH = {"darwin": "arm64", "windows": "amd64", "linux": "amd64"}
UPDATE_URL = "https://github.com/itjun/itjun-fantasy-academy/releases/latest/download"


def run(*args, **kwargs):
    subprocess.run(args, check=True, **kwargs)


def output(*args):
    return subprocess.check_output(args, text=True, encoding="utf-8", stderr=subprocess.STDOUT).strip()


def frontend(full):
    package = json.loads(Path("frontend/package.json").read_text(encoding="utf-8"))
    node = output("node", "--version").removeprefix("v")
    minimum = Path(".node-version").read_text().strip()
    if not node.startswith("26.") or tuple(map(int, node.split("."))) < tuple(map(int, minimum.split("."))):
        sys.exit("请使用 .node-version 指定的 Node.js 26 LTS。")
    npm = shutil.which("npm")
    if not npm:
        sys.exit("找不到 npm")
    lock = Path("frontend/package-lock.json").read_bytes()
    stamp = BIN / "npm.sha256"
    digest = hashlib.sha256(lock).hexdigest()
    if full or not stamp.exists() or stamp.read_text() != digest or not Path("frontend/node_modules/.package-lock.json").exists():
        run(npm, "--prefix", "frontend", "ci", "--no-audit", "--no-fund")
        stamp.write_text(digest)
    run(npm, "--prefix", "frontend", "run", "build")
    return package


def wails(runtime):
    module = "github.com/wailsapp/wails/v3"
    version = output("go", "list", "-m", "-f", "{{.Version}}", module)
    if version != "v" + runtime:
        sys.exit("go.mod 与 @wailsio/runtime 版本不一致")
    # 不覆盖其他项目正在使用的全局 CLI。
    tools = BIN / "tools"
    tools.mkdir(exist_ok=True)
    cli = tools / ("wails3.exe" if HOST == "windows" else "wails3")
    if not cli.exists() or version not in output(cli, "version").split():
        run("go", "mod", "download", module + "@" + version)
        source = output("go", "list", "-m", "-f", "{{.Dir}}", module)
        run("go", "install", "-C", source, "./cmd/wails3", env=dict(os.environ, GOBIN=str(tools)))
        if version not in output(cli, "version").split():
            sys.exit("项目内 wails3 CLI 版本不匹配")
    return cli


def windows_resources(cli, number):
    manifest = Path("build/windows/wails.exe.manifest").read_text()
    (BIN / "app.manifest").write_text(manifest.replace("VERSION", number + ".0"), encoding="utf-8")
    info = {"fixed": {"file_version": number, "product_version": number},
            "info": {"0000": {"ProductVersion": number, "FileVersion": number,
                               "CompanyName": "itjun", "ProductName": "奇幻学园", "FileDescription": "奇幻学园"}}}
    (BIN / "info.json").write_text(json.dumps(info, ensure_ascii=False), encoding="utf-8")
    syso = ROOT / "academy_windows_amd64.syso"
    if syso.exists():
        sys.exit(f"请检查残留的资源文件 {syso}")
    run(cli, "generate", "syso", "-arch", "amd64", "-icon", BIN / "icon.ico",
        "-manifest", BIN / "app.manifest", "-info", BIN / "info.json", "-out", syso)
    return syso


def build(target, version, cli):
    arch = ARCH[target]
    number = version[1:].split("-")[0]
    env = dict(os.environ, GOOS=target, GOARCH=arch)
    flags = f"-s -w -X main.version={version} -X main.updateBaseURL={UPDATE_URL}"
    tags = "production"
    syso = None
    if target == "darwin":
        env.update(CGO_ENABLED="1", MACOSX_DEPLOYMENT_TARGET="13.0",
                   CGO_CFLAGS="-mmacosx-version-min=13.0", CGO_LDFLAGS="-mmacosx-version-min=13.0")
    if target in ("windows", "darwin"):
        run(cli, "generate", "icons", "-input", ICON, "-macfilename", BIN / "icons.icns",
            "-windowsfilename", BIN / "icon.ico")
    if target == "windows":
        env["CGO_ENABLED"] = "0"
        flags += " -H windowsgui"
        syso = windows_resources(cli, number)
    if target == "linux":
        if HOST == "linux":
            env["CGO_ENABLED"] = "1"
        else:
            env["CGO_ENABLED"] = "0"
            tags += ",purego"
    binary = BIN / (APP + (".exe" if target == "windows" else ""))
    try:
        run("go", "build", "-trimpath", "-buildvcs=false", "-tags", tags, "-ldflags", flags, "-o", binary, ".", env=env)
    finally:
        if syso:
            syso.unlink(missing_ok=True)
    if target != "darwin":
        return binary

    bundle = BIN / (APP + ".app")
    contents = bundle / "Contents"
    if bundle.exists():
        shutil.rmtree(bundle)
    (contents / "MacOS").mkdir(parents=True)
    (contents / "Resources").mkdir()
    binary.replace(contents / "MacOS" / APP)
    shutil.copy(BIN / "icons.icns", contents / "Resources")
    shutil.copy(LICENSE, contents / "Resources")
    info = dict(CFBundlePackageType="APPL", CFBundleIdentifier=IDENTIFIER, CFBundleName="奇幻学园",
                CFBundleDisplayName="奇幻学园", CFBundleExecutable=APP, CFBundleIconFile="icons",
                CFBundleVersion=number, CFBundleShortVersionString=number,
                NSMicrophoneUsageDescription="点小话筒时录下拼音跟读，供本机比对和回放。录音不会上传。",
                LSMinimumSystemVersion="13.0", NSHighResolutionCapable=True)
    (contents / "Info.plist").write_bytes(plistlib.dumps(info))
    run("codesign", "--force", "--sign", "-", bundle)
    run("codesign", "--verify", "--deep", "--strict", bundle)
    return bundle


def linux_files(binary, prefix, local=False):
    exe = prefix / "bin" / APP
    desktop = prefix / "share/applications" / DESKTOP.name
    icon = prefix / "share/icons/hicolor/1024x1024/apps" / (APP + ".png")
    notice = prefix / "share/doc" / APP / "copyright"
    for path in (exe, desktop, icon, notice):
        path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(binary, exe)
    shutil.copy(ICON, icon)
    shutil.copy(LICENSE, notice)
    text = DESKTOP.read_text(encoding="utf-8")
    if local:
        text = text.replace("Exec=" + APP, f'Exec="{exe}"')
    desktop.write_text(text, encoding="utf-8")
    return exe


def package_linux(binary, version):
    stem = f"{APP}-{version}-linux-amd64"
    with tarfile.open(BIN / (stem + ".tar.gz"), "w:gz") as archive:
        for source, name in [(binary, APP), (DESKTOP, DESKTOP.name), (ICON, APP + ".png"), (LICENSE, LICENSE.name)]:
            archive.add(source, stem + "/" + name)
    deb = BIN / (stem + ".deb")
    deb_version = version[1:].replace("-", "~", 1) + "-1"
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        root.chmod(0o755)
        linux_files(binary, root / "usr")
        (root / "DEBIAN").mkdir()
        (root / "DEBIAN/control").write_text(f"""Package: {APP}
Version: {deb_version}
Architecture: amd64
Section: education
Priority: optional
Maintainer: itjun <itjun@users.noreply.github.com>
Depends: libgtk-4-1, libwebkitgtk-6.0-4
Recommends: pkexec
Description: 奇幻学园儿童学习应用
""", encoding="utf-8")
        run("dpkg-deb", "--root-owner-group", "--build", root, deb)
    for field, expected in [("Package", APP), ("Version", deb_version), ("Architecture", "amd64")]:
        if output("dpkg-deb", "--field", deb, field) != expected:
            sys.exit("deb 元数据错误 " + field)


def package(target, binary, version):
    if target == "darwin":
        run("bash", "scripts/package-macos-dmg.sh", binary, BIN / f"{APP}-{version}-mac-arm64.dmg")
    elif target == "windows":
        with zipfile.ZipFile(BIN / f"{APP}-{version}-win-amd64.zip", "w", zipfile.ZIP_DEFLATED) as archive:
            archive.write(binary, binary.name)
            archive.write(LICENSE, LICENSE.name)
    else:
        package_linux(binary, version)


def running_pids():
    if HOST == "darwin":
        app = Path(APP + ".app") / "Contents/MacOS" / APP
        paths = {str(BIN / APP), str(BIN / app), str(Path("/Applications") / app)}
        rows = output("ps", "-ww", "-U", str(os.getuid()), "-o", "pid=,comm=")
        for row in rows.splitlines():
            pid, path = row.split(None, 1)
            if path in paths:
                yield int(pid)
        return

    # Linux 的进程名可能被截断，直接核对可执行文件。
    paths = {BIN / APP, Path.home() / ".local/bin" / APP}
    for exe in Path("/proc").glob("[0-9]*/exe"):
        try:
            if exe.parent.stat().st_uid == os.getuid() and exe.readlink() in paths:
                yield int(exe.parent.name)
        except (FileNotFoundError, PermissionError):
            continue


def stop_running():
    print("==> 关闭奇幻学园旧进程", flush=True)
    if HOST == "windows":
        run("powershell", "-NoProfile", "-Command", """
            $ErrorActionPreference='Stop'
            Get-Process | Where-Object { $_.Path -eq $env:ACADEMY_EXE } | ForEach-Object {
                $_.Kill()
                if (-not $_.WaitForExit(5000)) { throw 'Failed to stop ' + $_.Id }
            }
        """, env=dict(os.environ, ACADEMY_EXE=str(BIN / (APP + ".exe"))))
        return

    for pid in running_pids():
        try:
            os.kill(pid, signal.SIGKILL)
        except ProcessLookupError:
            continue
        print(f"已关闭旧进程 {pid}")
    deadline = time.monotonic() + 5
    while any(running_pids()):
        if time.monotonic() >= deadline:
            sys.exit("旧进程没有退出，已停止构建")
        time.sleep(0.1)


def install(binary):
    if HOST == "linux":
        return linux_files(binary, Path.home() / ".local", local=True)
    if HOST == "windows":
        run("powershell", "-NoProfile", "-Command", """
            $ErrorActionPreference='Stop'
            $dir=[Environment]::GetFolderPath('Programs')
            $link=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $dir '奇幻学园.lnk'))
            $link.TargetPath=$env:ACADEMY_EXE
            $link.WorkingDirectory=Split-Path $env:ACADEMY_EXE
            $link.Save()
        """, env=dict(os.environ, ACADEMY_EXE=str(binary)))
        return binary
    dest = Path("/Applications") / binary.name
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        staged = Path(tmp) / binary.name
        run("ditto", binary, staged)
        run("codesign", "--verify", "--deep", "--strict", staged)
        if dest.exists():
            with (dest / "Contents/Info.plist").open("rb") as f:
                if plistlib.load(f)["CFBundleIdentifier"] != IDENTIFIER:
                    sys.exit("同名应用标识不符，已停止安装")
            dest.rename(Path(tmp) / "previous")
        try:
            staged.rename(dest)
        except OSError:
            if (Path(tmp) / "previous").exists():
                (Path(tmp) / "previous").rename(dest)
            raise
    return dest


def main():
    os.chdir(ROOT)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", choices=ARCH, default=HOST)
    parser.add_argument("--version", help="发布版本，如 v0.1.0")
    parser.add_argument("--full", action="store_true", help="重新安装锁定依赖并构建")
    parser.add_argument("--package", action="store_true", help="同时生成发布包")
    parser.add_argument("--build-only", action="store_true", help="只构建，不关闭旧版、安装或启动")
    parser.add_argument("--install", action="store_true", help="关闭旧版并安装到本机")
    parser.add_argument("--launch", action="store_true", help="构建后启动")
    args = parser.parse_args()
    if args.build_only and (args.install or args.launch):
        parser.error("--build-only 不能与 --install 或 --launch 同用")
    # 发布打包和跨平台构建不隐式部署。显式指定安装或启动时保留原有用法。
    if args.target == HOST and not (args.build_only or args.package or args.install or args.launch):
        args.install = args.launch = True
    if not HOST or (args.target != HOST and (args.install or args.launch or args.target == "darwin")):
        parser.error("当前系统不支持该操作")
    version_pattern = r"v[0-9]+\.[0-9]+\.[0-9]+(-[0-9a-zA-Z.-]+)?"
    if args.version is not None and not re.fullmatch(version_pattern, args.version):
        parser.error("版本号必须为 vX.Y.Z 或 vX.Y.Z-rc.1")
    if args.install or args.launch:
        stop_running()
    BIN.mkdir(exist_ok=True)
    pkg = frontend(args.full or os.getenv("FULL") == "1")
    version = args.version
    if not version:
        tag = subprocess.run(["git", "describe", "--tags", "--match", "v[0-9]*", "--abbrev=0"],
                             capture_output=True, text=True)
        version = tag.stdout.strip() or "v" + pkg["version"]
    if not re.fullmatch(version_pattern, version):
        parser.error("版本号必须为 vX.Y.Z 或 vX.Y.Z-rc.1")
    cli = wails(pkg["dependencies"]["@wailsio/runtime"])
    binary = build(args.target, version, cli)
    if args.package:
        package(args.target, binary, version)
    if args.install:
        print("==> 安装奇幻学园", flush=True)
        binary = install(binary)
    if args.launch:
        print(f"==> 启动 {binary}", flush=True)
        if HOST == "darwin":
            run("open", binary)
        else:
            subprocess.Popen([binary], cwd=binary.parent)
    print(f"已构建 {args.target}-{ARCH[args.target]} {version}，产物在 {binary}")


if __name__ == "__main__":
    # Windows CI 重定向输出时可能默认使用 cp1252，无法写入中文构建日志。
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    main()
