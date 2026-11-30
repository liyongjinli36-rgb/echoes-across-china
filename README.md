# 华夏乐踪：中国音乐时空图谱

**Echoes Across China: An Interactive Atlas of Chinese Music Through Time and Space**

UCUG 2500 · Music of China

以地图和时间轴聆听民歌、器乐独奏与合奏、说唱音乐和戏曲。简体中文和英文共用同一套地图、时间状态、筛选和课程数据。地图改编自 [江山时序 Jiangshan Atlas](https://github.com/DeanChensj/jiangshan-map)。

Explore folk song, solo and ensemble music, narrative singing and Chinese opera through maps, listening notes and documentary milestones. Simplified Chinese and English share the same map, timeline, filters and content. The map is adapted from [Jiangshan Atlas](https://github.com/DeanChensj/jiangshan-map).

## 本地运行 · Run locally

需要 Node.js 22 或更新版本和 Python 3。静态站点无第三方安装依赖。请在仓库根目录运行以下命令。

Requires Node.js 22 or later and Python 3. The static site has no third-party install dependencies. Run these commands from the repository root.

```sh
node scripts/build_atlas.js --check
node scripts/check_music_atlas.cjs
node scripts/audit_group_music.cjs
node scripts/check_music_connections.cjs
node scripts/check_teaching_cases.cjs
node scripts/stage_music_atlas.cjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

- [北方 · 22 首地区试听](http://127.0.0.1:8765/?lang=zh&region=north) · [Northern China](http://127.0.0.1:8765/?lang=en&region=north)
- [华东与华中 · 34 条记录（含 24 首试听）](http://127.0.0.1:8765/?lang=zh&region=east-central) · [East and Central China](http://127.0.0.1:8765/?lang=en&region=east-central)
- [华南与西南 · 40 条记录（含 37 首试听）](http://127.0.0.1:8765/?lang=zh&region=south) · [South and Southwest China](http://127.0.0.1:8765/?lang=en&region=south)
- [简体中文首页](http://127.0.0.1:8765/?lang=zh) · [English home](http://127.0.0.1:8765/?lang=en)
- [唐代概览与音乐发展 · Tang overview & narrative](http://127.0.0.1:8765/?lang=en&era=tang)
- [1598 年《牡丹亭》 · The Peony Pavilion](http://127.0.0.1:8765/?lang=en&year=1598&music=kunqu)
- [无锡采录资料及张沛坚演奏选段 · Wuxi recording history and Zhang Peijian’s excerpt](http://127.0.0.1:8765/?lang=zh&year=1950&music=erquan-yingyue)
- [古琴录音 · Guqin recording](http://127.0.0.1:8765/?lang=en&music=guqin)

点击侧栏顶部的“音乐史五大发展阶段”胶囊按钮、时间轴时期色带或在侧栏下拉框选择 19 个历史时期，即可在**音乐发展 / Musical Development** 模块浏览渐进展开的中英文因果史论、点击跳转关联曲目与馆藏文物并直接试听。拖动时间轴下沿或滑块可切换具体年份，也可以直接输入年份（负数表示公元前）。左右按钮逐个跳转音乐史节点，播放按钮按年份依次播放节点。地图上可用鼠标或触屏拖动，也可用滚轮、双指或缩放按钮改变视野。

Use the five developmental-phase pills in the sidebar, click timeline era bands, or select any of the 19 historical periods to view progressive bilingual **Musical Development** analysis with clickable evidence cards and audio links. Drag the lower timeline track or playhead (or type negative numbers for BCE) to inspect specific years, step through historical milestones, pan/zoom the map, and toggle Chinese or English while preserving view state.

## 音乐关联与教学案例 · Connections and teaching cases

打开全国地图时可自由浏览。选中曲目后，**音乐关联**显示当前条目的直接邻居。点节点会更换中心，点线会展开历史与音乐解释、出处及跳转按钮。“定位关联地点”可让当前的地理关系同时进入视野。比较、谱本关系与录音不会自动变成地图路线。图中每次显示五条直接关系，可翻页、按类型筛选或主动展开二阶。虚线框节点及年代标签提示后世音乐。十一条乐种时间线可直接切换到相关年份或时期。

**Musical Connections** opens from any linked entry. Select an edge for its sources or a node to follow the music across periods. Use **Fit linked places** in the map key to see the two ends of each geographic connection. The graph starts with direct neighbours and offers type filters, paging and a second degree. Eleven tradition timelines link evidence, performances and dates to the historical map.

| Teaching case | 简体中文 | English |
|---|---|---|
| 京剧的形成与戏曲音乐交流 · The Formation of Peking Opera | [进入](http://127.0.0.1:8765/?lang=zh&study=opera) | [Open study](http://127.0.0.1:8765/?lang=en&study=opera) |
| 地域音乐、旋律变奏与支声织体 · Regional Music and Melodic Variation | [进入](http://127.0.0.1:8765/?lang=zh&study=regional-music) | [Open study](http://127.0.0.1:8765/?lang=en&study=regional-music) |
| 古琴《流水》的历史传承与音乐审美 · Flowing Water Across Centuries | [进入](http://127.0.0.1:8765/?lang=zh&study=flowing-water) | [Open study](http://127.0.0.1:8765/?lang=en&study=flowing-water) |

三案分别提供节目时间标记、两组可交互简谱和真实录音波形。播放片段、读图、查出处或继续自由探索均可在原站完成。教学入口在顶部工具栏，课堂导览仍为原有的五站路线。The studies contain timestamped opera excerpts, two score readings and a measured audio waveform. Use **Exit study** to return to the previous exploration. The five-stop classroom guide remains available in the toolbar.

139 条研究关系与 71 条非遗列录关联分别计数。已有 90/96 条核心音乐、62/66 条历史证据、8/8 个年份事件可通过关系图继续探索。Within the core catalogue, 71 works and traditions have a research relationship and another 19 have a documented register link. The connections audit lists every original entry and identifies the remaining evidence gaps. [全库覆盖审计 / Coverage](handoff/music-connections-audit.md) · [谱例、音源与方法 / Research notes](handoff/teaching-cases-research.md) · [验收与截图 / Verification](handoff/final-enhancement-report.md)

## 音乐史叙事系统 · Musical History Narrative System

`data/music/history-narrative.json` 在保留原有 19 个时期与全部交互基础上，建立五个教学性音乐史发展阶段与全 19 个时期的因果叙事（**历史社会背景 → 推动音乐变化因素 → 音乐形态流变 → 代表性音乐与历史证据 → 文化意义 → 思考问题 → 学术出处**）：

1. **先秦：礼乐制度与社会秩序**（先秦 · 水土与考古、战国）
2. **秦汉至唐：跨地域文化交流与音乐融合**（秦、西汉、东汉、三国、西晋、东晋十六国、南北朝、隋、唐）
3. **五代宋元：城市文化与表演艺术**（五代十国、北宋、南宋、元）
4. **明清：地域音乐与戏曲发展**（明、清）
5. **近现代：音乐记录、改编与全球传播**（中华民国时期、现代）

五个阶段为教学性主题划分，并非互不连通的断裂分期；条目同时严格区分传统形成时间、首次文献记载、谱本刊印、创作时间、现代演出与录音及非遗登录年代。

While retaining all 19 historical eras and map snapshots, `data/music/history-narrative.json` adds five pedagogical developmental themes and causal period analyses (*Historical Context → Historical Drivers → Musical Transformations → Musical Evidence → Interpretation → Reflection Question → Sources*). The five phases organize institutional and stylistic themes rather than rigid chronological breaks, and explicitly distinguish tradition formation, earliest attestation, printed notation, composition, modern recording, and heritage listing.

## 课程材料与证据 · Course materials and evidence

全图共有 96 条中英曲目与乐种条目（83 条附有可直接试听/观看音源，另有 11 条乐种总览卡片已关联站内对应曲目试听），分布于北方（22 条，均含音源）、华东与华中（34 条，24 条含音源）及华南与西南（40 条，37 条含音源）；另含 66 条跨朝代历史文物/文献证据、8 条带年份事件节点（5 条主时间轴节点 + 3 条非遗列录）、5 组地域对照、920 条国家级非遗名录条目（659 个项目编号，含 21 项已溯源历史起点）及 5 站课堂导览。引用范围覆盖方博《UCUG 2500》六套课堂讲义、权威博物馆与古籍文献（故宫博物院、中国国家博物馆、大都会艺术博物馆、史密森学会、维基文库经典文献）以及中国非遗网/UNESCO 资料；课件仅作引用，站点发布包不含讲义原件。

The atlas maps 96 bilingual work and genre records (83 playable tracks plus 11 genre overview cards cross-linked to matching playable recordings) across North (22/22 playable), East & Central (34/24), and South & Southwest (40/37), together with 66 historical evidence entries, 8 dated events, 5 regional comparisons, 920 national heritage register records covering 659 project codes (21 sourced to historical origins), and 5 classroom stops. References draw on Noah B. Fang’s six UCUG 2500 lectures, museum and archival collections, classical treatises, and national/UNESCO heritage documentation.

## 分支结构与最终整合 · Branches and integration

- `main`：早期基准发布分支（保留未改）
- `lyj` / `music/course-listening-stops`：区域扩充、课堂试听站点、音视频时段校对与核查工作分支（保留）
- `zyc`：汇合各成员区域成果与跨区域校准基线分支（保留）
- `final-integration`：基于 `origin/zyc` 集成的最终学术深化与整体验收分支，新增音乐史叙事系统、修复未决音视频区间与署名误差、关联总览曲目试听并清理重复早期上传包（在确认合并与发布前保留独立工作分支）

| 路径 / Path | 内容 / Contents |
|---|---|
| `index.html`, `css/music-atlas.css` | 双语界面、阶段导航与响应式布局 / Bilingual UI, phase navigation and responsive layout |
| `js/app.js`, `js/music-atlas.js`, `js/music-i18n.js` | 地图内核、叙事模块、卡片关联与播放控制 / Map core, narrative UI, cross-links and media controls |
| `data/era-map-config.json`, `js/music-era-data.js` | 19 时期概览、快照区间与阶段配置 / 19 era configurations and snapshot phases |
| `data/music/` | `history-narrative.json`、曲目与历史证据、非遗名录、双语出处表 / Musical narrative, works, evidence, registry and sources |
| `data/atlas/`, `js/atlas_snapshots.js` | 政权轮廓编辑源与浏览器快照包 / Polity outlines and snapshot bundle |
| `handoff/` | 小组成员地区工作记录、逐站核查表与审计报告 / Member handoff notes and regional verification audits |
| `scripts/` | 构建、完整性校验、线上媒体审计与静态打包脚本 / Build, validation, media audit and staging scripts |

### 年代和地图限制 · Dating and map coverage

时期设定保存了原地图的时间轴分配，并另列常见历史起讫年。选择代表快照只会改变地图底图，音乐卡片使用自身的年代证据。指定年份按照上游分期映射到快照。例如，1598 年显示 1513–1615 年分期。公元前 403 年以前以地形定位考古地点。1949 年起，上游现代入口依赖 DataV 省界。音乐版采用地形与河流参照。各曲卡列明表演者、版本和出处。试听在卡片内播放，使用本地授权录音、央视或光明网原版节目流，或发布平台提供的嵌入播放器。

The era configuration preserves upstream year assignments and separately lists familiar historical date ranges. A representative snapshot sets the base map, and music cards carry their own dating evidence. Selected years use upstream snapshot intervals. For example, 1598 uses the 1513–1615 phase. Before 403 BCE, terrain provides context for archaeological finds. From 1949 onward, the upstream map relies on DataV provincial outlines, so the music edition uses terrain and rivers as its reference. Cards identify each performer and version. Cards play recordings in place using licensed local files, streams from CCTV or Guangming Net, and embedded players from source platforms.

## 校验与打包 · Validate and stage

```sh
node scripts/build_atlas.js --check
node scripts/check_music_atlas.cjs
node scripts/stage_music_atlas.cjs
```

第一项检查 GeoJSON 与编码包是否同步。第二项检查双语字段、引用、时间精度、政权名称译文、快照与受限图层。第三项生成独立的 `dist/` 目录。分发网站时使用 `dist/`，避免将上游 Git 历史或它曾经包含的数据打包到站点。见 [来源与许可](CREDITS.md)。

The first check validates the GeoJSON and encoded bundles. The second checks bilingual fields, citations, time precision, polity translations, snapshot keys and excluded layers. The last command stages a standalone `dist/` directory. Distribute the site from `dist/` to keep upstream Git history and earlier data out of the website. See [sources and licences](CREDITS.md).

发布目录中的研究代码、数据和本地音轨可逐字节校验。Chrome 验收脚本使用 Python Playwright，波形再生成使用 FFmpeg。这两个开发工具不随网页加载。 The two staged checks compare the research files byte for byte. The optional browser test uses Python Playwright and Chrome. Rebuilding the waveform requires FFmpeg.

```sh
node scripts/check_music_connections.cjs --staged
node scripts/check_teaching_cases.cjs --staged
python3 scripts/test_music_research.py
python3 scripts/analyze_music/flowing_water.py
```

### 浏览器验收 · Browser checks

在本地静态发布目录完成了双语深链接、1598 年明代快照、738–754 年唐代概览、1950 年采录节点、信天游年代不确定性、双语与年份搜索、地图缩放及拖动、时间轴拖动和节点自动播放。切换语言后，地图视野、年份、卡片、筛选和导览步骤均保留。古琴录音验证了用户主动播放、进度和暂停。检查了 1366、390 和 320 像素宽的布局。移动尺寸检查在桌面浏览器的模拟视口中完成。

The staged site was exercised with bilingual deep links, the 1598 Ming snapshot, the 738–754 Tang overview, the 1950 recording milestone, uncertainty for Xintianyou, bilingual and year search, map zoom and pan, timeline dragging and milestone autoplay. Changing the language preserved the camera, year, card, filters and guide step. The recording was tested for user-initiated playback, progress and pause. Layout checks covered widths of 1366, 390 and 320 pixels in a desktop browser with viewport emulation.

## GitHub Pages

有发布授权时，先运行 `node scripts/stage_music_atlas.cjs --source`。将 `source-release/` 的内容作为新提交历史放入自己的公开仓库。这个目录包含音乐版及其对应源代码，原版 Git 历史留在本地对照仓库。打开 **Settings → Pages**，将来源设为 **GitHub Actions**。在 **Actions** 里手动运行 **Deploy Music Atlas to GitHub Pages**，选择音乐版所在分支。工作流只上传 `dist/`，站点使用相对路径，支持项目子目录。

When authorized to publish, run `node scripts/stage_music_atlas.cjs --source` and start a fresh public repository with the contents of `source-release/`. This supplies the music edition and its corresponding source and leaves the upstream Git history in the local baseline repository. Set **Settings → Pages → Source** to **GitHub Actions** in your own GitHub repository. Run **Deploy Music Atlas to GitHub Pages** manually and choose the music branch. The workflow uploads only `dist/`. Relative asset paths support project subdirectories.

[GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
