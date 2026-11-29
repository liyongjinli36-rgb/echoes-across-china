# 华夏乐踪 · 最终整合与验收报告 / Final Integration and Acceptance Report

- **工作分支 / Branch**: `final-integration`（基于 `origin/zyc` `955f54f` 创建，未改动 `main` 或其他成员原始分支）
- **项目课程 / Course**: HKUST(GZ) UCUG 2500 Music of China

---

## 一、各分支整合与仓库整理状态 · Branches and Repository Cleanup

经 `git fetch origin` 与 `git merge-base --is-ancestor` 逐一验证：

| 分支 / Branch | 最新提交 / HEAD | 祖先包含关系 | 状态 / Status |
|---|---|---|---|
| `origin/main` | `a8a309d` | 已包含于 `origin/zyc` | 原样保留，未合并/未强推 |
| `origin/music/course-listening-stops` | `377f003` | 已包含于 `origin/zyc` | 原样保留，零未合并差异 |
| `origin/lyj` | `d4441a3` | 已包含于 `origin/zyc` | 原样保留，已通过 `e3a6222` 汇入 |
| `origin/zyc` | `955f54f` | 基线起点 | 原样保留 |
| `final-integration` | 本次最终提交 | 基于 `955f54f` | 当前验收分支 |

- **重复文件清理**：核对 `B区24首地图-GitHub网页上传包/`（11 个文件）后确认其 `erquan-zhang-excerpt.mp3` 与正式 `assets/audio/erquan-zhang-excerpt.mp3` 字节一致、其余 `records.json` / `sources.json` 与代码均已被 `d4441a3`、`a1f9d14`、`955f54f` 正式版本替代且无独有成果，已通过 `git rm -r` 移除；`handoff/`、所有审核与测试报告、`CREDITS.md`、`LICENSE`、`scripts/` 及 `.github/workflows/` 全部完整保留。

---

## 二、修改与新增文件清单 · Modified and Added Files

| 文件 / File | 变更摘要 / Summary |
|---|---|
| [data/music/history-narrative.json](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/data/music/history-narrative.json) | **新增**：五个音乐史发展阶段、教学提示及全部 19 个历史时期的中英文因果叙事、思考题与可跳转证据链 |
| [data/music/sources.json](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/data/music/sources.json) | 增补 9 条核实过的古籍/机构来源，并同步修正 `recording-jiangnan-zhonghua-liuban` 与 `recording-nanyin-meihuacao` 起播链接及说明（总计 367 条来源） |
| [data/music/records.json](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/data/music/records.json) | 修复《梅花操》《中花六板》《雨打芭蕉》时段与署名问题；为 11 条乐种总览卡补充 `relatedWorks` 试听关联；为 `shifan-luogu` 与 `wuge` 补明音频状态 |
| [CREDITS.md](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/CREDITS.md) | 修正第 19 行关于《龙腾虎跃》使用陈佐辉 Apple Music 的过时表述，改为如实列明全部 6 首 Apple Music 单曲试听与央视 2023 版《龙腾虎跃》实际音频来源 |
| [index.html](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/index.html) | 在 `.music-era` 区域加入 `#history-phase-nav` 五阶段导航容器及紧随其后的 `#music-history-module` 音乐发展模块容器 |
| [js/music-i18n.js](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/js/music-i18n.js) | 增补音乐史阶段胶囊、渐进展开、因果栏位、可试听/史料标记与 `relatedWorks` 中英文辞典 |
| [js/music-atlas.js](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/js/music-atlas.js) | 载入 `history-narrative.json`，渲染五阶段导航与 19 时期渐进展示模块、提取共享出处列表 `buildSourceList()`、支持证据直达试听、总览卡关联跳转及地图标点保持 |
| [css/music-atlas.css](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/css/music-atlas.css) | 延续纸墨配色新增阶段导航、时期子标签、证据卡片与思考题栏样式，并修正 320px 英文视口下左下角图例与右下角缩放按钮的微弱边界逼近 |
| [scripts/check_music_atlas.cjs](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/scripts/check_music_atlas.cjs) | 扩展校验证明：`relatedWorks` 有效性、`history-narrative.json` 与 19 时期及 5 阶段一一映射、证据 ID 与课程页码校验、英文零汉字校验 |
| [scripts/audit_group_music.cjs](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/scripts/audit_group_music.cjs) | 将 `history-narrative.json` 所引来源及证据纳入审计引用统计 |
| [README.md](file:///Users/zhouyuechen/Documents/本科/musicofchina/project/echoes-across-china/README.md) | 更新中英文项目规模统计、分支关系、音乐史叙事说明与构建验收命令 |
| 移除 `B区24首地图-GitHub网页上传包/` | 清理重复的早期上传包目录（11 个文件） |

> 地图渲染内核（`js/app.js`）、历史疆域与快照数据（`js/atlas_snapshots.js` / `data/atlas/`）、地形与底图资源及 `mountRecordingVideo` 播放器底层逻辑均保持原样未改动。

---

## 三、新增音乐史叙事系统概述 · Narrative System Overview

在保留全部 19 个历史时期与时间轴快照的基础上，建立教学性 **5 阶段 + 19 时期**因果体系（明确提示五阶段为教学专题划分，非断裂断代；严格区分传统形成、首见文献、谱本刊印、创作、现代演出/采录与非遗登录年代）：

1. **先秦：礼乐制度与社会秩序**（`early`、`zhanguo`）— 礼乐制度与八音材质分类；曾侯乙双音编钟（约前433年墓葬）、楚巴蜀出土青铜器与前239年《吕氏春秋》三分损益律制。
2. **秦汉至唐：跨地域文化交流与音乐融合**（`qin`、`xihan`、`donghan`、`sanguo`、`xijin`、`dongjin`、`nanbei`、`sui`、`tang`）— 秦官延续与百戏、西汉乐府采风、东汉击鼓说唱与百戏、三国文人乐府与嵇康琴论、西晋荀勖笛律与河西知音壁画、东晋南渡清商、南北朝佛教伎乐与多族融合、隋七部/九部、唐十部伎/梨园/燕乐与丝路琵琶。
3. **五代宋元：城市文化与表演艺术**（`wudai`、`beisong`、`nansong`、`yuan`）— 五代私宴与敦煌写谱、北宋瓦舍勾栏市井演艺与辽墓散乐、南宋姜夔《白石道人歌曲》与南北戏台石刻/南音古韵、元杂剧与散曲套数体制。
4. **明清：地域音乐与戏曲发展**（`ming`、`qing`）— 明代《神奇秘谱》琴谱刊刻、朱载堉十二平均律、水磨昆曲《牡丹亭》、早期江南丝竹与粤乐萌芽；清代“花雅之争”、徽班进京与京剧板腔、华秋苹《琵琶谱》、地方大戏与书场曲艺兴盛。
5. **近现代：音乐记录、改编与全球传播**（`roc`、`prc`）— 1927年国立音乐院与现代民族管弦乐建制、印刷曲谱与广播唱片、梅兰芳海外交流；1950年后阿炳《二泉映月》与新疆木卡姆田野抢救、仿制编钟《楚商》、1977年旅行者号金唱片及 21 世纪非遗名录保护与跨文化对话。

---

## 四、新增权威学术来源清单 · Added Academic Sources

全部 9 条新增来源已在核查期间验证 HTTP 200 可达且纳入 `data/music/sources.json`：

- `primary-zhouli-bayin`: 《周礼·春官宗伯·大师》 — `https://zh.wikisource.org/wiki/%E5%91%A8%E7%A6%AE/%E6%98%A5%E5%AE%98%E5%AE%97%E4%BC%AF`
- `primary-liji-yueji`: 《礼记·乐记》 — `https://zh.wikisource.org/wiki/%E7%A6%AE%E8%A8%98/%E6%A8%82%E8%A8%98`
- `primary-hanshu-liyue`: 《汉书·卷二十二·礼乐志》 — `https://zh.wikisource.org/wiki/%E6%BC%A2%E6%9B%B8/%E5%8D%B7022`
- `primary-suishu-yinyue`: 《隋书·卷十五·音乐志下》 — `https://zh.wikisource.org/wiki/%E9%9A%8B%E6%9B%B8/%E5%8D%B715`
- `primary-xintangshu-liyue`: 《新唐书·卷二十二·礼乐志》 — `https://zh.wikisource.org/wiki/%E6%96%B0%E5%94%90%E6%9B%B8/%E5%8D%B7022`
- `primary-dongjing-menghualu`: 孟元老《东京梦华录》 — `https://zh.wikisource.org/wiki/%E6%9D%B1%E4%BA%AC%E5%A4%A2%E8%8F%AF%E9%8C%84`
- `primary-nanci-xulu`: 徐渭《南词叙录》（1559） — `https://zh.wikisource.org/wiki/%E5%8D%97%E8%A9%9E%E6%95%98%E9%8C%84`
- `hist-shcm-founding`: 上海音乐学院官方历史沿革（1927年国立音乐院与萧友梅） — `https://xxgk.shcmusic.edu.cn/1w1w6lsyg/list.htm`
- `ich-guqin`: 中国非物质文化遗产网 · 古琴艺术 — `https://www.ihchina.cn/project_details/12484/`

（并继续沿用方博 `UCUG 2500` 六套讲义页码及既有 358 条故宫、国博、大都会、史密森学会、NASA、UNESCO、中国非遗网等出处。）

---

## 五、原有内容问题核查与修复结果 · Resolved Content Audit Issues

1. **南音《梅花操》（`nanyin-meihuacao`）**：逐帧核查 `B7rDQZMqOoM` 舞台投影字幕，将 `魏美惠`、`赖红绫` 订正为 `魏美慧`、`赖虹绫`（五人配置：拍板/卢盈妤、琵琶/魏美慧、洞箫/叶圭安、三弦/赖虹绫、二弦/陈家琦）；并将误指向《冬天寒》的 `t=1291s` 修正为第一乐章〈酿雪争春〉真实起点 **`2040s`（34:00）** 至鞠躬谢幕 **`3355s`（55:55）**（`originalRangeSeconds: [2040, 3355]`）。
2. **江南丝竹《中花六板》（`jiangnan-zhonghua-liuban`）**：核对 YouTube `J2WkQyzwSv4` 节目单与分秒画面，增补 2025 年 10 月 20 日中央音乐学院“丝路青年音韵会”演出详情及全部 7 位日内瓦高等音乐学院丝竹乐团成员署名（俞玲玲、顾文麒、Clément Zanni、Elena Haira、Angelo Chardonnet、Elodie Schneiter、Felix Bransbourg）；将起点从含发言与俞玲玲独奏《浔阳夜月》（02:50–06:00）的 `0s` 调整至全团进入合奏的 **`365s`（06:05）**。因原片未分章且约 08:36–08:56 箫停转入《行街》片段，**《中花六板》与《行街》精确切换秒数在图文说明中如实标注为待核，未猜测截停秒**。
3. **《雨打芭蕉》（`panyu-yu-da-bajiao`）**：结合逐秒画面与音轨包络核查，确认片头广州风貌至 01:15 结束、第 1 曲奏于 **`01:16`（76s）**、至 **`05:25`（325s）** 转场黑屏前完奏，已添加 `"originalRangeSeconds": [76, 325]`，在 Google Chrome 中实测确认 76s 起播并在 `325.19s` 自动截停。
4. **《龙腾虎跃》与 `CREDITS.md` 一致性**：将 `CREDITS.md` 第 19 行同步更正，准确列出站内全部 6 首 Apple Music 单曲试听（《鹧鸪飞》《柳梦梅拾画》《三五七》《倒采茶》《四段锦》《闹元宵》），以及《龙腾虎跃》实际采用的央视 2023 版交响打击乐录像（吕黄改编、王佳男等领奏、金刚指挥）与 2024 广州新年音乐会参照关系。
5. **乐种总览卡片关联**：为 `cantonese-tunes`、`hubei-hunan`、`guzheng`、`shandong-guchui`、`jiangnan-sizhu`、`guangdong-music`、`orchestra`、`nanyin`、`suzhou-pingtan`、`kunqu`、`zeng-bells` 共 11 张无独立音轨的总览卡建立 `relatedWorks` 站内试听跳转按钮；`wuge` 保留中国非遗网纪录片外链并说明状态；`shifan-luogu` 坦诚标明暂缺对应站内音频（待核补充）。
6. **中英文一致性**：所有新增、修订条目及历史叙事全部经过自动正则检验（中文不含失衡空串，英文不含残留汉字）。

---

## 六、数据完整性与浏览器实测结果 · Validation & Browser Results

- **脚本检验（最近一次重跑全部以 0 退出码通过）**：
  - `node scripts/build_atlas.js --check`：通过
  - `node scripts/check_music_atlas.cjs`：通过（96 条曲目、66 条历史记录、5 里程碑、5 地区对照、920 非遗条目 / 659 编码、19 时期、5 发展阶段 / 19 时期叙事、快照与受限图层校验全部通过）
  - `node scripts/audit_group_music.cjs` 与 `--online --json`：通过（结构问题 `0`，`83 / 83` 线上媒体元数据匹配，全部 367 条来源除 `heritage2006` 外均被直接引用）
  - `node scripts/stage_music_atlas.cjs`：通过（已生成完整 `dist/`）
- **Google Chrome 真实浏览器验收（基于 `dist/` 本地 Range HTTP 服务）**：
  - 全部 **5 个发展阶段** 与 **19 个历史时期** 在简/英界面下切换正常、默认简明收拢、展开呈现完整因果链与学术来源、切换语言保持当前时期与展开状态。
  - **区域保留与视角状态**：地区筛选（南区 `south`）下切换发展阶段仍保持南区范围，列表计数维持全国 `183` / 北方 `58` / 华东华中 `61` / 华南西南 `64`（含全部 96 条核心与 21 条定年非遗起源项目及历史记录）。
  - **可点击证据与总览关联**：南宋《扬州慢》、1425 年《神奇秘谱》→《流水》、各乐种总览卡（如古筝 → 《寒鸦戏水》）均准确打开对应地图标点、卡片及播放器；741 / 1598 / 1950 年代快照、检索、图层、课堂导览与非遗 920 条名录工作正常。
  - **实际音视频可播测试**：
    - 本地音频：`guqin`（493.1s 正常播放至 `1.79s`）、`erquan-yingyue`（27.95s 正常播放至 `1.94s`）。
    - 央视 HLS 流：`panyu-yu-da-bajiao` 解码尺寸 `480×360`，自 `76.0s` 起播至 `78.89s`，拖至末尾并在 `325.19s` 自动暂停；`dragon-drum` 解码 `480×270`，总长 `471.16s`，正常推进至 `2.44s`。
    - 馆方 MP4：`xingyi-junmin-tong-angyang` 解码 `1920×1080`，推进至 `2.43s`。
    - YouTube 嵌入：`nanyin-meihuacao`（34:01 / 56:27）与 `jiangnan-zhonghua-liuban`（6:06 / 10:15）均顺利载入并点击起播，无 Error 153 报错。
    - Apple Music 嵌入：`dizi` iframe 正常挂载（`346.8 × 175 px`）。
  - **桌面（1366×768）与移动端（390×844、320×568 简/英）**：零水平溢出（`scrollWidth === innerWidth`），图例与缩放按钮零重合，零控制台报错与页面报错。

---

## 七、仍存在的限制或待核问题 · Remaining Limitations / Pending Items

1. **`jiangnan-zhonghua-liuban`（YouTube `J2WkQyzwSv4`）中后段精确切分时间点**：已确定 `06:05`（365s）跳过前段发言与《浔阳夜月》独奏并准确进入合奏；因原片未标章节，约 `08:36–08:56` 间演奏状态改变并转入《行街》片段的精确秒级分割点目前标注为**待核**（不以猜测设置截停秒）。
2. **`shifan-luogu` 音频资源**：站内暂未内置楚州十番锣鼓现场音视频，目前在说明文字中如实标注待核补充。
3. **无 H.264/AAC 闭源解码器的纯开源无头环境**：Playwright 自带的精简版 Chromium Shell 因不带闭源解码器无法播放 CCTV `.ts` HLS 流，真实媒体回归需使用标准 Chrome / Edge / Safari 检验。

---

## 八、最终部署操作说明 · Deployment Instructions

确认验收满意后，如需正式合并并部署至线上 GitHub Pages（**请勿未经团队确认直接操作 `main`**）：

```sh
# 1. 在本地仓库确认当前处于 final-integration 且校验全绿
git checkout final-integration
node scripts/build_atlas.js --check
node scripts/check_music_atlas.cjs
node scripts/audit_group_music.cjs
node scripts/stage_music_atlas.cjs

# 2. 经团队确认后推送分支或合并进 main（切勿强推覆盖成员分支）
git push -u origin final-integration
# 如确认合并 main：
# git checkout main && git merge --no-ff final-integration && git push origin main
```

随后在 GitHub 仓库 **Settings → Pages** 中确认 Source 为 **GitHub Actions**，并在 **Actions → Deploy Music Atlas to GitHub Pages** 手动选择对应分支触发部署，工作流将自动检验并发布独立的 `dist/` 静态包。
