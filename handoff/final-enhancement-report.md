# 华夏乐踪 · 音乐关联与教学案例交付

2026-11-30 · HKUST(GZ) UCUG 2500 Music of China

[英文首页](http://127.0.0.1:8765/?lang=en) · [中文首页](http://127.0.0.1:8765/?lang=zh) · [京剧形成](http://127.0.0.1:8765/?lang=en&study=opera) · [地域音乐与变奏](http://127.0.0.1:8765/?lang=en&study=regional-music) · [古琴《流水》](http://127.0.0.1:8765/?lang=en&study=flowing-water)

地图上首次打开时显示原有音乐标记。点击一个有研究材料的条目，可读有向关系、出处及年代，或沿传统自己的时间线进入相应历史地图。三个教学案例提供六个可定位的实际音视频片段。作品、历史证据、底图和播放器共享同一套站内数据。

## 全库覆盖

| 项目 | 本次结果 |
|---|---|
| 核心音乐 | 检查 96 条。71 条有研究关系，另有 19 条仅有关联名录，共 90 条可继续探索。原有 83 条带媒体记录保留。 |
| 历史物证和文献 | 检查 66 条。60 条有研究关系，另有 2 条仅连保护名录，共 62 条可继续探索。 |
| 原有年份事件 | 全部 8 条有关联，保留原主时间轴 5 个节点，另外 3 个为列录事件。 |
| 研究网络 | 26 个新增轻量节点，139 条关系，15 种类型。88 条有历史、文献或版本依据，51 条为附来源的解释性比较。 |
| 案例以外 | 把三个案例明确引用的 20 个 ID 全部扣除后，仍有 88 条研究关系的两端都在此集合以外。 |
| 国家级非遗 | 扫描 920 条、659 个项目编号。53 个编号下选中 68 条具名登记，与相关音乐或证据构成 71 条独立的列录关联。 |
| 地图和时间 | 9 条关系有两个可说明的地域端点。11 个音乐传统有可点击时间线，共 41 步。保留原有 19 个时期、5 个音乐史阶段、5 组地域比较与五站导览。 |

全库审计逐项列出每条原始音乐、证据和事件的 ID、关系数，另列未连条目及其原因。三案材料说明逐项列出所用版本、实际片段、谱例页码、可复算的波形数值和解释边界。[音乐关联审计](music-connections-audit.md) · [教学案例研究](teaching-cases-research.md)

## 本地分支与基线

开发前在实际仓库执行了 `git status`、`git fetch origin`、`git branch -a` 和 `git log --oneline --all -20`。基线工作区干净。下列四个成员或主干远程引用均为 `origin/final-integration` 的祖先，开发基线为 `5a71d5483026d791a90f3c4a52a782273f30f7d3`。

| 开始时的引用 | 短提交 |
|---|---|
| origin/main | a8a309d |
| origin/lyj | d4441a3 |
| origin/music/course-listening-stops | 377f003 |
| origin/zyc | 955f54f |
| origin/final-integration | 5a71d54 |

开发分支为 `feat/musical-connections`。功能提交 **`79561e8470bf`** 包含新研究数据、网站与验收脚本。其后的本地交付提交采用任务书原文的三组中英研究问题，并收录文档、截图和源码包清单。修改与提交均在本地，正式发布仍使用仓库原有的手动流程。以下命令可核对提交与完整差异或导出含截图的补丁。

```sh
git log --oneline origin/final-integration..feat/musical-connections
git diff --stat origin/final-integration...feat/musical-connections
git diff --name-status origin/final-integration...feat/musical-connections
git diff --binary origin/final-integration...feat/musical-connections > ../feat-musical-connections.patch
```

在开发新图层前，原版四项命令已通过。原版 Chrome 实测包括首次地图的 183 个标记、全部时期与 19 个分期选项、明代快照、搜索昆曲、双语切换、课堂导览、地域比较和 920 条名录。地图基于原有 SVG 投影与历史快照，开发集中在选中状态、音乐资料和关系叠加层。

## 浏览器验收

在打包出的 `dist/` 上使用 Google Chrome **158.0.8127.88**。桌面视口 1440 × 900，移动布局另测 390 × 844 和 320 × 844。移动截图由 Chrome 视口模拟取得。完整 12 项运行通过，验收过程中没有未捕获的页面脚本异常。[可复跑的浏览器脚本](../scripts/test_music_research.py) · [原始运行输出](browser-acceptance.txt)

| Test | 验收内容 | 实际结果 |
|---|---|---|
| 1 | 默认首页 | 原有地图、标记和时间轴可用，临时线和临时点均为 0，案例面板关闭。 |
| 2 | 点击京剧 | 原音乐卡显示，三条有地理依据的线出现。实际点击秦腔影响曲线打开对应证据。可查故宫出处、筛选类型、隐藏线、展开二阶并收回。 |
| 3 | 连续探索 | 从京剧点昆曲，中心切换为昆曲，原来通往北京的融合线清除，显示南戏相关的地理联系。 |
| 4 | 跨时代 | 明代底图上昆曲的京剧邻居标为 Later。点击后进入清代概览，再点徽班到京时间节点跳至 1790 年。 |
| 5 | 清除关联 | 关闭卡片，临时线、球点和背景标记淡化状态全部清除。 |
| 6 | 案例入口 | 对话框可直接选三案。上下案例更换地图与曲卡，退出后恢复进入前的自由浏览状态。 |
| 7 | 真实音乐分析 | 三条直接链接、八个戏曲时间标记、双谱读图、两段《流水》及实测包络可用。1977 年传播事件与 2006 年播放器分别定位。 |
| 8 | 双语状态 | 核对切换前后视野、年份、音乐 ID、案例、分析步骤、关系筛选及时间线展开状态。中文图表重新标注。 |
| 9 | 音乐播放 | 实际点击后，《流水》分别从 4 秒／24 秒起播，首次片段自动停止。播放中换语言能继续，换案例会释放旧音轨与嵌入。另行模拟发布方请求中断，确认双语错误状态及原节目链接可用。 |
| 10 | 原有功能回归 | 检查五阶段、19 时期、年份输入、地图缩放和平移、分类、搜索、五组对听、名录筛选、五站导览、本地原播放器，以及两种手机宽度。 |
| 11 | 数据和分发 | 检查 ID、方向、自连、重复、两端、引用、时期、双语、具名名录记录、每个案例的谱音和时间范围、二进制音源哈希及发布文件逐字节一致性。 |
| 12 | 全图谱覆盖 | 在运行中的网站重复统计得 90 条核心音乐、62 条历史证据、68 条名录与 11 条时间线。另从乐亭大鼓进入传统时间线及 2006 年列录，刷新可恢复该登记和年份。 |

另行检测了外部发布方的实际播放时钟。《游园》在 994.96 秒、《空城计》在 27.94 秒、《雨打芭蕉》在 76.93 秒时均已起播。HEM 的原版播放器从 365.00 秒推进至 366.86 和 368.98 秒，视频已缓冲且处于播放状态。上述数字为本机测试当时的一次读数。未来课堂网络仍会影响外部流。CC BY 许可的本地古琴音轨与站内分析图可直接从本地服务读取。

## 真实截图

以下 15 张 PNG 均来自运行中的网页，可直接插入 PPT。桌面图为 1440 × 900，手机图为 390 × 844。

| 场景 | 文件 | 场景 | 文件 |
|---|---|---|---|
| 全国首页 | [01 首页](screenshots/01-home-en.png) | 京剧地理关系 | [02 地图](screenshots/02-peking-map.png) |
| 京剧有向图 | [03 关系图](screenshots/03-peking-graph-en.png) | 转到昆曲 | [04 新中心](screenshots/04-kunqu-recenter.png) |
| 明代查看后世 | [05 跨时期](screenshots/05-ming-later-neighbour.png) | 戏曲发展时间线 | [06 时间线](screenshots/06-tradition-timeline.png) |
| 三案菜单 | [07 教学入口](screenshots/07-teaching-case-menu.png) | 京剧案例英文版 | [08 戏曲听辨](screenshots/08-opera-listening-en.png) |
| 两首六板的节拍扩展 | [09 两曲谱例](screenshots/09-regional-score-expansion.png) | 同拍加花 | [10 谱例细读](screenshots/10-regional-score-ornament.png) |
| 《流水》英文版 | [11 实测波形](screenshots/11-flowing-water-waveform-en.png) | 《流水》中文版 | [12 中文波形](screenshots/12-flowing-water-zh.png) |
| 手机英文入口 | [13 移动案例](screenshots/13-mobile-regional-en.png) | 手机中文谱例 | [14 移动读谱](screenshots/14-mobile-zh-score.png) |
| 三案之外的乐亭大鼓 | [15 说唱时间线](screenshots/15-laoting-drum-outside-cases.png) | | |

## 修改文件清单

| 功能 | 文件 |
|---|---|
| 页面入口、图层与双语 | `index.html`, `css/music-research.css`, `js/music-atlas.js`, `js/music-i18n.js` |
| 交互组件 | `js/music-connections.js`, `js/music-teaching-cases.js`, `js/music-research-ui.js` |
| 音乐网络与历史 | `data/music/connections.json`, `data/music/connection-nodes.json`, `data/music/connection-register.json`, `data/music/tradition-timelines.json`, `data/music/sources.json` |
| 案例和实测材料 | `data/music/case-studies.json`, `data/music/analysis/listening-figures.json`, `data/music/analysis/flowing-water.json`, `scripts/analyze_music/flowing_water.py` |
| 检查与打包 | `scripts/check_music_connections.cjs`, `scripts/check_teaching_cases.cjs`, `scripts/test_music_research.py`, `scripts/audit_group_music.cjs`, `scripts/stage_music_atlas.cjs` |
| 工作流 | `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml` |
| 文档与截图 | `README.md`, `CREDITS.md`, `handoff/music-connections-audit.md`, `handoff/teaching-cases-research.md`, 本报告、`handoff/browser-acceptance.txt` 及上表逐一列出的 15 个图像文件 |

## 运行与验证

本次环境为 Node.js 26.13.1、Python 3.13.7、FFmpeg 8.1.1。网站本身是静态 HTML、JavaScript、CSS 和数据。项目原有运行说明使用 Node.js 22 或以上。

```sh
node scripts/build_atlas.js --check
node scripts/check_music_atlas.cjs
node scripts/audit_group_music.cjs
node scripts/check_music_connections.cjs
node scripts/check_teaching_cases.cjs
node scripts/stage_music_atlas.cjs
node scripts/check_music_connections.cjs --staged
node scripts/check_teaching_cases.cjs --staged
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

保持本地服务运行后，另开终端可运行以下命令。浏览器脚本使用 Python Playwright 与本机 Chrome，传 `--channel chromium` 可使用 Playwright 安装的 Chromium。波形重建只需 FFmpeg 与 Python 标准库。

```sh
python3 scripts/test_music_research.py
python3 scripts/test_music_research.py --screenshots handoff/screenshots
python3 scripts/analyze_music/flowing_water.py
```

原图谱检查通过，原全库音乐审计结构问题为 0。新增两项检查同时通过源文件与静态发布目录。由原音频重建的波形 JSON 与提交内容逐字节一致。生成的 JSON 的 SHA-256 为 `d59607c4f9faec3b658ea3d5165597df8dfdd54be33b76ef3487c81205f0a9a7`。

静态托管的根目录为 `dist/`。开发交付包由 `node scripts/stage_music_atlas.cjs --source` 生成在 `source-release/`，含构建源、研究文档和截图。已将该包复制到独立临时目录，重新构建网站并通过图谱、媒体、关联与案例校验，包内 15 张截图也与原件逐字节相同。CI 校验图谱、研究数据与打包文件，GitHub Pages 沿用手动触发。浏览器和外部节目的验收在本机实际运行。

## 学术边界

- 6 条核心音乐和 4 条历史证据保留独立，理由见逐项审计。两地有可定位的文化交流时才画曲线，9 条线均为区域示意。
- Witzleben 专著核对了公开序言、页 74 的转载谱、页 104 的公开片段及页 64 表格的二手出处。其第六、七章完整正文受出版平台访问限制。两曲的开头音级直接核对人民音乐出版社教材，同拍加花核对杨伟杰图 3.1。
- 原片字幕可定位乐句窗口。波形可证振幅和衰减，具体指法需结合琴谱、演奏影像和相关研究。《中花六板》与《行街》联奏的精确交界秒数待考，课堂选窗位于合奏开头。
- 已读目录中的两份工作坊评分表。期末项目占 30% 据课程导论，单独的期末评分原表未在工作区找到。教学核对依据任务书列出的 Content、Presentation 与 Creativity。
