# 奇幻学园

奇幻学园是一款单机儿童学习应用。题库随应用安装，断网也能答题、计分和查看学习记录。无需账号，学习档案只保存在本机。检查和下载新版本时会连接 GitHub，不上传学习档案。

[打开网页版](https://itjun.github.io/itjun-fantasy-academy/) ｜ [下载桌面版](https://github.com/itjun/itjun-fantasy-academy/releases/latest)

网页版的学习记录保存在当前浏览器里，清除网站数据前请先导出档案。和桌面版之间可以通过「同步」手动导入、导出。

## 从哪儿开始

首页选一项开始。进入练习后，只显示当前任务，点左上角返回。拼音的换组、听辨和家长说明，以及打字的键位范围和语音开关，都在右上角「练习选项」里。

- **闯关**。从贝壳湾出发，经过第 10 关星光岛，最后到达第 40 关奇迹岛。每个航段有 10 关，单科练习和跨科复习穿插进行。算术答错时会提示凑十、拆数等方法。每关 60 分过关，80 分两星，满分三星。重玩只保留最高星级。自由练习和错题重练不改变航线进度。
- **单科**。六门课随时可选。口算每轮 10 题，其余每轮 5 题。
- **混合**。选 2 到 6 门课，每科指定一种练习，交错出题两遍。共 4 到 12 题，按整轮正确率计分。
- **拼音**。从 ɑ、o、e 开始，每组 2 到 4 个音。前 15 组学 23 个声母和 24 个韵母，第 16 组起练 12 对易混音。点大字听示范，点「听小兔教我」学口型。选「找一找」听音找字母，第一次就选对会记为认出。
- **打字**。在电脑键盘上找 F、J，再分排练字母、标点和数字。每轮 10 次，不限时。内置女声会读出目标键，停顿或按错时会提醒用哪根手指。点「再听一次」可以重听。「语音引导」和「键位提示」可以分别关闭，静音设置保存在本机。只看本轮结果，不计星星和学习记录。

| 学科 | 可选内容 |
| --- | --- |
| 数学 | 10、20、30、50、100 以内加减法，20 起可单练进退位，另有乘法口诀、整除和四则混合 |
| 语文 | 识字、词语、古诗接龙 |
| 英语 | 看英文选中文、看中文选英文。点「听读音」听英语，点「听中文」听普通话。答题前只能听题面，答题后两种都能听 |
| 地理 | 七大洲定位、地标归属。点击地图上的位置作答 |
| 历史 | 时间排序、历史人物。排序点错了可以撤回 |
| 科学 | 动植物、太空探索 |

口算一次显示一道题，答对自动跳题。可以点「上一题」「下一题」回看或跳过，也可以用方向键、WASD 或 Tab 换题。满分会自动交卷，按 Enter 或点「提交答案」也能交卷。漏题会定位到第一道没填的题。交卷后显示分数和用时。混合练习中的口算题输入数字后点「确定」。桌面端按 F11 切换全屏。

英语练习的 24 组中英文读音随应用提供。macOS、Windows 和 Linux 桌面版还内置了 [MeloTTS 中英双语模型](https://k2-fsa.github.io/sherpa/onnx/tts/pretrained_models/vits.html#vits-melo-tts-zh-en-chinese-english-1-speaker) 和 ONNX Runtime Web。没有预存读音时，在本机根据发音词典合成。无需联网或安装系统语音包。网页版只加载预存读音。

## 陪孩子练拼音

点「我来读」才会请求麦克风权限。看到「轮到你读啦」后，只读一个音，约 3 秒自动停止。小兔先放示范，再放孩子的声音。声母示范用呼读音。没有麦克风也能听示范和玩「找一找」。

本机按声音各频带随时间的变化与多组示范做比对。童声、方言、背景声和相近的音都可能影响结果。「听起来很像」只供参考。请家长听完回放再点「家长确认读准了」。拿不准时可以重听或再读一次。

示范和引导语音由 MiniMax 预先合成，练习时无需密钥。录音只在本机内存中用于比对和回放，重新录音、换音或离开时清除。听辨和家长确认进度分别保存在当前设备，不计星星，也不随「同步」导出。网页版录音需要 HTTPS 或 localhost，Mac 请使用带麦克风权限说明的应用包。

## 成长与复习

- 每答对一题收集 1 颗星，常规练习满分加 2 颗。收集星星能让小兔升级。「成长册」还可以查看贴纸和连续学习天数。
- 「错题本」按学科和练习内容收题，混合练习的错题也会归到各科。同一练习里的同一道题再次答对后移出待练列表，旧成绩保留。
- 「学习记录」可筛选学科、查看近七天练习量和逐题答案。筛选时正确率只算对应学科，耗时按整轮统计。重练不会刷新历史最佳。
- 每次交卷后才保存记录。中途退出不会保留未交卷的答案。

## 备份和迁移学习档案

记录存在应用内的 IndexedDB 中。卸载或清除应用数据前，先在「同步」中导出 JSON 档案。每份最多 5000 轮，记录较多时请逐份导出。也可以复制档案文本，保存到本地文件。

在另一台电脑上打开奇幻学园，选择「同步」导入文件，确认条数后点「确认合并」。已有记录会保留，重复导入不重复计分。档案包含答题内容和时间，只合并同一个孩子的记录。

应用仍会读取同一存储空间内旧版加减法最佳用时。没有答题明细的旧用时不随档案导出。独立的 WPF 算术程序使用另一份数据。

## 桌面版安装与更新

正式版从 [GitHub Releases](https://github.com/itjun/itjun-fantasy-academy/releases) 下载。

| 系统 | 安装包 | 安装与更新 |
| --- | --- | --- |
| macOS 13 及以上，Apple 芯片 | DMG | 将应用拖到「应用程序」后再运行。使用 ad-hoc 签名，未经 Apple 公证，首次打开请看映像内的安装指南 |
| Windows x64 | ZIP | 需要 WebView2。解压到可写目录后运行 exe |
| Linux x64 | tar.gz | 需要 GTK 4、WebKitGTK 6.0。解压到可写目录后运行 `itjun-fantasy-academy` |
| Debian 13、Ubuntu 24.04 及以上，x64 | deb | 用 `sudo apt install ./安装包文件名.deb` 安装。应用内更新通过 pkexec 请求管理员授权 |

桌面版每次启动时自动进入全屏。按 F11 或打开主页右上角的「设置」可以退出全屏。设置里也可以最大化或还原窗口、重启或关闭应用。「关于应用」显示当前版本和系统。

在「设置」中点「检查更新」可查看版本和更新说明。安装前会校验清单签名、包大小和 SHA-256，安装完成后自动重启。下载可以取消，再次下载时尝试续传。答题时不会弹窗，返回主页再提示。

应用启动约 10 秒后检查一次，之后约每 6 小时检查。窗口恢复时会补查，两次补查至少间隔 10 分钟。可选更新支持跳过、24 小时后提醒或关闭提醒。关闭提醒后仍定期检查最低支持版本。离线时不会因为检查失败中断练习，已缓存且验签通过的强制更新仍然有效。

## 本地开发

使用 Go 1.27.5、Node.js 26 LTS（见 `.node-version`）、npm 11 和 Python 3.10+。Wails 与前端运行时锁定为 3.2.0。React 19、TypeScript 7 和 Vite 8 构建应用内嵌界面。无需启动服务器。

macOS 需要 Xcode Command Line Tools。Ubuntu 24.04 需要 `build-essential pkg-config libgtk-4-dev libwebkitgtk-6.0-dev libx11-dev`。

```sh
python build.py                    # 关闭旧版，构建、安装并启动本机应用
python build.py --build-only       # 只构建，产物在 bin/
python build.py --launch           # 关闭旧版，构建并从 bin/ 启动
python build.py --package          # 构建并打包，不安装
python build.py --install          # 关闭旧版，构建并安装，不启动
npm --prefix frontend test
go test ./...
```

默认构建会强制关闭本项目的旧进程，未交卷的答案会丢失。需要保留当前练习时用 `--build-only`。如果系统只有 `python3`，用它替换 `python`。

首次构建桌面版时，`frontend/prepare_speech.py` 使用 curl 下载约 167 MB 的双语模型压缩包和许可文件，校验 SHA-256 后缓存在 `bin/speech/`。前端把模型和词典复制到 `frontend/dist/speech/`，Go 将它们连同推理引擎嵌入可执行文件。新增英语单词时请检查 `lexicon.txt` 是否收录了单词，未收录的复合词可在 `frontend/src/speech/lexicon.ts` 补充发音。

脚本按 lockfile 安装依赖，在 `bin/tools` 单独准备与 go.mod 匹配的 Wails CLI。加 `--full` 强制重新安装前端依赖。安装目标分别为 macOS 的 /Applications、Linux 的 ~/.local 和 Windows 的开始菜单快捷方式（指向 bin 中的 exe）。也可用 Task 的 `build`、`run`、`package`、`install`、`test` 任务。

在 Mac 上可用 `--target windows --package` 或 `--target linux --package` 交叉打包。Linux 交叉构建使用 Wails purego，生成 deb 还需要 dpkg-deb。正式发布时，Windows 和 Linux 使用原生构建，macOS 在 Intel Mac 上交叉编译并检查 DMG 内的程序为 arm64。只调试界面时，先执行 `npm --prefix frontend ci`、`npm --prefix frontend run build`，再运行 `go run .`。这种临时构建不启用自动更新。

## 发布维护

- 推送到 main 的前端改动会触发 GitHub Pages 工作流。用 `npm --prefix frontend run build:pages` 在本地生成 `frontend/dist-pages/`。网页版使用桌面版下载链接，不调用本机更新服务。

- 构建脚本优先使用 `--version vX.Y.Z`，否则取最近的版本标签。首次无标签时取 frontend/package.json 的版本号。最低支持版本由 [发布策略](release/update-policy.json) 控制，调高前要确认旧版用户可以更新。
- 仓库只保存 [Ed25519 公钥](internal/updater/pubkey.go)。私钥在发布者本机的 `~/.config/itjun-fantasy-academy-release/update_sign.key`，需单独备份。仓库 Actions Secret `UPDATE_SIGN_KEY` 应与该公钥匹配。更换公钥会影响旧客户端验签。
- 手动运行 Release 工作流只构建和测试。正式发布在干净的 main 上执行 `scripts/publish.sh`，首次使用项目版本，以后递增补丁号。可用 `scripts/release.sh vX.Y.Z -F notes.md` 指定版本和说明。两个脚本都会推送 main 和附注标签，等待工作流，再校验发布清单。
- 工作流核对四个包、生成并签名 latest.json、用内置公钥复验，再公开草稿。带预发布后缀的版本不会成为 latest。首次正式发布前，客户端没有可用更新清单。

更新与发布代码改编自 [Andrew](https://github.com/itjun/andrew)，保留 [MIT 许可声明](docs/Andrew-LICENSE.txt)。

打字练习的键位组合与指法改编自 [QuickQWERTY](https://github.com/susam/quickqwerty/tree/f98498f10d0d9808086b4bc8a171388c9c30379e)，随应用内嵌 [MIT 许可声明](frontend/public/QuickQWERTY-LICENSE.txt)。

## 维护题库

- `frontend/src/subjects/math/arithmetic.ts` 负责出题、算式范围校验和判题。
- `frontend/src/subjects/bank.ts` 存放其他学科题目。地图陆地轮廓取自 [Natural Earth 1:110m Land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)，按经纬度绘制，不含行政边界。
- `frontend/src/learning/courses.ts` 组合单科和混合练习，`trail.ts` 定义四个航段的 40 关。
- `frontend/src/learning/archive.ts` 负责计分、错题和档案校验，`storage.ts` 负责本机事务写入。

历史记录按课程和题目编号关联答案。保留已有编号、选项和正确答案。新增题目用新编号，关卡追加到末尾。若调整已有答案、编号或题量，需要先兼容旧档案并补迁移测试。
