# 奇幻学园

`itjun-fantasy-academy` 是奇幻系列的儿童学习应用。桌面版用 Go 和 Wails v3，网页版和桌面版共用 React、TypeScript 练习页。答题和计分都在本机完成。

## 从哪儿开始

- **闯关**。从贝壳湾出发，走到星光岛。每关 60 分过关，80 分两星，满分三星。重玩只保留最高星级。自由练习和错题重练不改变航线进度。
- **单科**。六门课随时可选。口算每轮 10 题，其余每轮 5 题。
- **混合**。选 2 到 6 门课，每科指定一种练习，交错出题两遍。共 4 到 12 题，按整轮正确率计分。

| 学科 | 可选内容 |
| --- | --- |
| 数学 | 10、20、30、50、100 以内加减法，20 起可单练进退位，另有乘法口诀、整除和四则混合 |
| 语文 | 识字、词语、古诗接龙 |
| 英语 | 看英文选中文、看中文选英文。播放读音需要设备已安装本地英语语音 |
| 地理 | 七大洲定位、地标归属。点击地图上的位置作答 |
| 历史 | 时间排序、历史人物。排序点错了可以撤回 |
| 科学 | 动植物、太空探索 |

单科口算答对会自动跳题。方向键、WASD 或 Tab 可以换题。满分会自动交卷，按 Enter 或点「提交答案」也能交卷。漏题会定位到第一道没填的题。混合练习一次只答一题，输入数字后点「确定」。桌面端按 F11 切换全屏。

## 成长与复习

- 每答对一题收集 1 颗星，常规练习满分加 2 颗。收集星星能让小兔升级。「成长册」还可以查看贴纸和连续学习天数。
- 「错题本」按学科和练习内容收题，混合练习的错题也会归到各科。同一练习里的同一道题再次答对后移出待练列表，旧成绩保留。
- 「学习记录」可筛选学科、查看近七天练习量和逐题答案。筛选时正确率只算对应学科，耗时按整轮统计。重练不会刷新历史最佳。
- 每次交卷后才保存记录。中途退出不会保留未交卷的答案。

## 手机、平板与桌面同步

记录存在浏览器或 WebView 的 IndexedDB 中。原「奇幻学园」网页版或桌面版同一存储空间内的加减法最佳用时仍可读取。独立的 WPF 算术程序使用另一份数据，不会自动导入。

1. 在「同步」中导出 JSON 档案。每份最多 5000 轮。下载受限时可以复制档案文本。
2. 把档案传到另一台设备，在「同步」中导入。确认新增数量后再点「确认合并」。
3. 如果两台设备都做过练习，把合并后的档案传回第一台设备。重复导入不重复计分。

档案包含答题内容和时间，不含姓名。只给同一个孩子的设备合并。不同设备没有自动云同步，清除浏览器或应用数据前先导出。旧版本只有最佳用时、没有答题明细的记录不随档案导出。

## 本地开发

使用 Node.js 24.12+ 或 26 和 npm。桌面端需要 Go 1.26+ 和系统 WebView，Windows 使用 WebView2。以下命令在仓库根目录运行。

```sh
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend run dev
```

按 Vite 输出的本地地址打开浏览器。另开终端构建并启动桌面版。

```sh
npm --prefix frontend run build
go run .
```

Go 嵌入 `frontend/dist`，修改前端后需重新构建前端，再编译桌面版。项目通过 go.mod 指定 Wails 版本，不依赖全局 Wails CLI。

### Windows 版

```powershell
npm --prefix frontend run build
go build -trimpath -tags production -ldflags '-H windowsgui -s -w' -o bin/itjun-fantasy-academy.exe .
```

### 网页版

```sh
npm --prefix frontend run build:web
```

`bin/web` 是独立的静态网站，按域名根目录设计。通过 HTTPS 或 localhost 访问，首次加载并完成缓存后可以离线重开。直接双击 index.html 不能代替 Web 服务。桌面版已内置全部练习资源，不需要网络或额外服务。

## 维护题库

- `frontend/src/subjects/math/arithmetic.ts` 负责出题、算式范围校验和判题。
- `frontend/src/subjects/bank.ts` 存放其他学科题目。地图陆地轮廓取自 [Natural Earth 1:110m Land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)，按经纬度绘制，不含行政边界。
- `frontend/src/learning/courses.ts` 组合单科和混合练习，`trail.ts` 定义十个关卡。
- `frontend/src/learning/archive.ts` 负责计分、错题和档案校验，`storage.ts` 负责本机事务写入。

历史记录按课程和题目编号关联答案。保留已有编号、选项和正确答案。新增题目用新编号，关卡追加到末尾。若调整已有答案、编号或题量，需要先兼容旧档案并补迁移测试。
