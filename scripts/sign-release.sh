#!/usr/bin/env bash
# 对本地或 CI 的四个分发包生成统一清单，并用桌面端内置公钥验签。
set -euo pipefail
cd "$(dirname "$0")/.."
version="${1:?请指定版本号}"
dir="${2:?请指定产物目录}"
notes="${3:?请指定更新说明文件}"
tags="${4:?请指定已发布正式版本列表}"
prefix="$dir/itjun-fantasy-academy-$version"
go run ./cmd/releasetool manifest \
  -version "$version" -policy release/update-policy.json \
  -base-url "https://github.com/itjun/itjun-fantasy-academy/releases/download" \
  -notes-file "$notes" -published-tags "$tags" \
  -asset "darwin-arm64=$prefix-mac-arm64.dmg" \
  -asset "windows-amd64=$prefix-win-amd64.zip" \
  -asset "linux-amd64=$prefix-linux-amd64.tar.gz" \
  -asset "linux-amd64-deb=$prefix-linux-amd64.deb" \
  -out "$dir/latest.json"
go run ./cmd/releasetool sign -in "$dir/latest.json" -out "$dir/latest.json.sig" "${@:5}"
go run ./cmd/releasetool verify -in "$dir/latest.json" -sig "$dir/latest.json.sig"
