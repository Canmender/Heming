# 和鸣（Heming）系统深度代码审查与整改方案总览

> **审查基线**：提交 `0bea9d0a`（版本 `d.417.4.199.15`，2026-11-26）  
> **审查范围**：`packages/desktop`、`packages/web`、`packages/server`、`packages/shared`、根工作区与打包产物  
> **审查性质**：只读源码取证 + 整改施工文档（本轮未修改任何业务代码）

---

## 一、核心结论（为什么当前版本不可用）

本次审查对照用户反馈的四大类严重问题，已全部定位到**确定性的代码根因**。导致「单测/门禁全绿，但真机打开几乎全面失效」的根本原因有两点：
1. **jsdom 脱离真实布局与 Electron 真机环境**：`BlueprintDesk` 在 `jsdom` 中因量不到盒模型而回退到 `FALLBACK_SIZE = 1280×800`，掩盖了 `.bp-desk` 在真实浏览器/Electron 中高度塌陷为 `0px` 的致命布局 Bug。
2. **2.0 壳层切换未做真机闭环**：新旧两套路由/灵动岛/开屏逻辑混杂——1.x 的 `useUiStore.setPage`、1.x 的非首次 500ms 截断、`BootWave` 3s 强制卸载、`island.html` 变量提升崩毁、`seed.ts` 硬编码示例卡全部带入 2.0 生产路径。

---

## 二、专题文档索引

| 序号 | 专题文档 | 对应问题 | 核心根因摘要 |
|---|---|---|---|
| 01 | [01-HARDCODED-CONTENT.md](./01-HARDCODED-CONTENT.md) | **硬编码与开箱预留内容** | `useBlueprintStore.init()` 无条件注入 `sampleBlueprint`（8 张假卡 + 9 条假线）与 `SAMPLE_MEMBERS`（林晚/周叙/沈迟）；左侧对话板预置 `INITIAL_MESSAGES` 且为纯正则假对话；知识库初始化硬写入「欢迎使用知识库」；多处硬编码 IP/端口/占位路径不一致 |
| 02 | [02-SPLASH-ANIMATION.md](./02-SPLASH-ANIMATION.md) | **开屏动画完全失效，需全量播放** | 5 重叠加致命问题：① `main.js` 非首次启动强制 `fast = true` 将开屏截断至 500ms；② 打包版 `app.asar` 内相对路径 `./assets/*.mp4` 无法被 Chromium media 栈做 range 请求；③ H.264 MP4 排在 VP9 WebM 前且 `<video>` 监听不到 `<source>` 错误；④ `BootWave` 的 `SKIP_AFTER_MS = 3000ms` 在 4.95s 开屏结束前就自杀；⑤ 计时器从建窗起盲算而非以 `video.ended` 为准 |
| 03 | [03-UI-AND-DYNAMIC-ISLAND.md](./03-UI-AND-DYNAMIC-ISLAND.md) | **主界面失效、无卡片创建、灵动岛失效、UI 缺陷与冗余解释文字** | ① **P0 致命**：`.v2-stage` 缺少 `display: flex` 且 `.bp-desk` 缺少 `width/height: 100%`，所有子元素皆绝对定位，导致整个蓝图画桌高度塌陷为 **`0px`** 被 `overflow: hidden` 裁没，右键建卡事件根本无法触发；② 无显式「+ 新建卡片」入口、卡片建出后无法编辑标题/正文/路径、本机数据仅存内存刷新即丢；③ **顶部灵动岛双端失效**：应用内休眠胶囊不可点、`.island-cabin-layer` 缺 `translateX(-50%)` 整体右偏裁切、`notices` 是从未渲染的死状态、桌面版 `island.html` 两处 `var activity = activity()` 变量提升直接抛 `TypeError`、6 个 2.0 远程动作在 `store/island.ts` 全部缺失；④ 登录后 `<TitleBar />` 被摘除导致无法拖拽窗口且原生三键重叠；⑤ 全界面充斥数十处教学/解释性废话文案 |
| 04 | [04-WORKSPACE-CLEANUP.md](./04-WORKSPACE-CLEANUP.md) | **工作区极度臃肿清理指南** | 工作区实测高达 **~9.35 GB**：`packages/desktop/release` 占 **3.57 GB**（含 `r1/r5/r6` 旧打包）、`.agents/worktrees` 占 **2.52 GB**（且未入 `.gitignore`）、`packages/setup/release` 占 **407.7 MB**、`.tmp` 占 **280.9 MB**、`.git` 占 **621.3 MB**（含 9 个分支与历史大视频）、根日志与规划临时文件、已入库的 `splash-pipa-workbench`（27.3 MB）与 `.heming-cli-boundary`、`CHANGELOG.md`（1.69 MB）。提供分 L0–L4 五级安全清理方案，可将工作区压回 **< 2.0 GB** |
| 05 | [EXECUTION-STATUS.md](./EXECUTION-STATUS.md) | 本轮整改完成项、验证结果、安全清理收益与保留的高风险操作 |

---

## 三、修复执行优先级路线图

### Phase 1 · P0 止血（让应用「能看、能播、能用、干净开箱」）
1. **恢复蓝图画桌可见与交互**（见 `03` §1）：修复 `.v2-stage` / `.bp-desk` 尺寸塌陷；补回顶部窗口拖拽条并避让 Windows 原生三键；加上显式「+ 新建卡片」入口、卡片内联/卷宗编辑能力与 `localStorage` 持久化。
2. **彻底拔除开箱预留硬编码**（见 `01` §1–§2）：删除 `useBlueprintStore.init()` 对 `sampleBlueprint` / `SAMPLE_MEMBERS` 的自动灌入；清空 `FloatingDialoguePanel` 的 `INITIAL_MESSAGES`；新开箱保持干净空画布与真实用户身份。
3. **修复开屏动画全量播放**（见 `02` §3）：移除 `!firstLaunch` 导致的 500ms `fast` 截断；打包期通过自定义协议或 `app.asar.unpacked` 真实路径提供视频；优先加载 VP9 `.webm`（或确保编解码器可用）；以 `video` 的 `ended` IPC 驱动关闭 splash；取消 `BootWave` 提前 3s 杀死的竞态定时器。
4. **修复顶部灵动岛双端失效**（见 `03` §3）：
   - 应用内：修复 `.island-cabin-layer` 居中（补 `transform: translateX(-50%)`）；将主胶囊设为可点击入口直接展开指挥舱/状态；打通 `notices` 展示与外部点击关闭；修掉 `ModelGatewayModal` 与 `store/island.ts` 对已废弃 `setPage()` 的死调用。
   - 桌面窗：立即修复 `packages/desktop/island.html` 第 417、455 行 `var activity = activity()` 致命变量提升错误；补齐 `store/island.ts` 对 6 个 2.0 动作与 4 类 2.0 脉搏的映射。

### Phase 2 · P1 体验净化与能力补全
1. **全量裁撤多余解释性文案**（见 `03` §5）：按逐文件清退表，删除所有「教用户怎么用」「自我介绍」「重复状态说明」类文字，界面只保留短标签、数据与操作。
2. **重做左侧「和鸣对话」浮板**（见 `01` §2.2 & `03` §4.2）：移除纯正则玩具 `parseIntent`，接入真实大模型/智能体流式对话与蓝图工具调用；或默认收起为悬浮球，不遮挡画布。
3. **执行工作区 L0–L2 立即清理**（见 `04` §3）：清理 `packages/desktop/release`、`.agents/worktrees`、`packages/setup/release`、`.tmp`、根目录日志与临时文件，立刻释放 **~6.8 GB** 磁盘空间，并加固 `.gitignore`。

### Phase 3 · P2 仓库结构瘦身与真机回归门禁
1. **执行工作区 L3–L4 清理与 Git 瘦身**（见 `04` §3.4–§4）：将 `.heming-cli-boundary`、`splash-pipa-workbench` 移出版本库，清理废弃分支与旧 1.x 孤儿页面组件，拆分 1.69 MB `CHANGELOG.md`。
2. **补齐真机布局/播放冒烟测试**：在 `packages/desktop/smoke.js` 增加真实渲染断言：
   - `.bp-desk` 的 `getBoundingClientRect().height > 400`；
   - `.island-cabin` 水平居中且不超出视口右边界；
   - 开屏视频 `readyState >= 2` 且播放进度递增直至 `ended`；
   - 首次打开（无团队）时画布节点数为 `0`、无硬编码人名（`林晚`/`周叙`/`沈迟`）。
