# 和鸣（Heming）前沿极简 UI/UX 与丝滑微动效实战改造蓝图

> **文档定位**：本文档为和鸣（`D:\Heming`）Web 端与桌面端渲染层（`packages/web/src/`）的端到端视觉精修与交互升级实战蓝图。
> **设计母体**：严格继承和鸣既有的 **Editorial Ink 2.5（宣纸浅色 / 端砚深色 + 松烟墨反相 + 朱砂印 `<3%` + 1px 发丝描边）**，并与 [灵动岛视觉与工程设计方案](../levelup/03-dynamic-island-design.md) 完全统一视觉 Token、层级深度与动效节奏。
> **改造原则**：**不推翻结构、不堆砌特效、不破坏测试与无障碍红线**——把「已经好用」的工程基底，打磨到如 **Linear / Claude Desktop / Raycast / Craft** 般克制、通透、有物理手感的「Quiet Luxury（静默高级感）」。

---

## 目录

1. [源码巡检总览与高级感落差诊断](#1-源码巡检总览与高级感落差诊断)
2. [全站统一视觉语言与灵动岛 Token 融合](#2-全站统一视觉语言与灵动岛-token-融合)
3. [模块一：全局外壳（TopBar + Sidebar + 灵动岛融合）](#3-模块一全局外壳topbar--sidebar--灵动岛融合)
4. [模块二：主对话工作区（ChatPage + 消息流 + 思考/工具轨迹 + 悬浮 Composer）](#4-模块二主对话工作区chatpage--消息流--思考工具轨迹--悬浮-composer)
5. [模块三：首页与团队协作页（HomePage + TeamWorkspace / Board）](#5-模块三首页与团队协作页homepage--teamworkspace--board)
6. [模块四：模型页与设置页（ModelPage + SettingsPage）](#6-模块四模型页与设置页modelpage--settingspage)
7. [模块五：弹窗、命令面板（Ctrl+K）与 HITL 审批流](#7-模块五弹窗命令面板ctrlk与-hitl-审批流)
8. [改造前后对比总表与涉及真实文件清单](#8-改造前后对比总表与涉及真实文件清单)
9. [P0 / P1 / P2 分阶段落地计划与验收清单](#9-p0--p1--p2-分阶段落地计划与验收清单)

---

## 1. 源码巡检总览与高级感落差诊断

通过对 `packages/web/src/App.tsx`、`index.css`、`lib/tokens.ts` 及核心页面组件源码的逐一巡检，和鸣已经完成了极扎实的工程化基建（例如三层平底色 `--g-main` / `--g-alt` / `--g-dark`、`--c-border` 9%–10% 墨发丝描边、`--chat-col-max: 800px` 阅读列宽、`React.memo` 化的 `MessageRow`、`useModalA11y` 焦点陷阱与 `inert` 管理、`@theme` 字号与时长收敛）。

但从「**好用且工整**」跃迁到「**一眼惊艳的桌面级极简高级感**」，当前源码暴露出 6 类典型视觉与交互断点：

| 诊断维度 | 现状源码真实表现 | 造成「不够高级」的体感根因 |
|---|---|---|
| **1. 顶栏与外壳接缝硬** | `TopBar.tsx` 固定 `border-b border-line-soft bg-subtle`，正中完全留白；`ConversationRail.tsx` 侧栏同为 `bg-subtle` + 1px 硬分割线；切页无视图过渡、无滚动边缘感知。 | 顶栏、侧栏、编排条三道硬横线/竖线把画布切碎；用户视线与顶栏中枢缺少焦点锚点（灵动岛尚未嵌合）。 |
| **2. 侧栏静默降噪不彻底** | `ConversationRail.tsx` 中 `New Conversation` 为通栏高饱和朱砂实心按钮（`variant="primary" className="w-full"`），每个会话行右侧徽标（`草稿` / `RunningTurnBadge` / `UnfinishedTurnBadge` / `PendingJobBadge`）与 hover `⋯` 并列。 | 通栏朱砂大按钮吃光了「全屏朱砂预算 `<3%`」的克制感；行间缺少「平时静默如墨、悬停渐显动作」的呼吸落差。 |
| **3. 对话页上方/底部双端挤压** | 顶部 `OrchestrationBar`（标题 + 2 个 chips + 4 个右图标 + 下划线 Tab 栏）约占 `88px`；底部 `form` 在 `ChatPageRuntime.tsx` 中直接平铺，且 `TodoPanel` / `TurnUndoBar` / `ResumeBar` / `JobReadyBar` / `PlanReadyBar` / `GoalBar` / `RoundLimitHint` / `SubagentRuns` / `JobPanel` 可同屏竖向堆叠；输入区底栏 `rounded-b-[24px] border-t` 显式用横线切割 `textarea` 与工具行（与外层 `--r-lg: 20px` 圆角也不一致）。 | ① 消息滚入底部被 `form` 上沿**一刀切死**，缺少 Claude Desktop / Craft 的**顶部柔化渐变遮罩（Top Fade Mask）**；② 多条横幅垂直堆叠压缩消息视口；③ `24px` 底圆角与 `.ui-composer-shell` 的 `20px` 圆角存在 4px 贴合偏差。 |
| **4. 思考与工具轨迹「表格风」偏重** | `AgentStreamBubble.tsx` 的 `ToolTraceList` 每条工具都是独立白底小边框盒子（`rounded-md border border-line-soft bg-surface px-2 py-1`），展开使用原始 `<details>` 即时出现；`TurnProgressLine` 跑动时套边框条。 | 十几次工具调用时呈现「一摞白盒子」，缺乏 Linear / Claude 式的**左侧极细时间轴（Optical Hairline Rail）+ 柔和折叠/展开物理阻尼**。 |
| **5. 首页 / 团队看板层次平铺** | `HomePage.tsx` 第二屏四张 `Stat` + `UsageCard` + `TeamActivityCard` 与 `TeamTaskBoard.tsx` 5 列看板共用近似圆角与描边，列头与卡面光学重量接近；`EmptyState` 仅靠字号和间距，缺少极简矢量线框氛围。 | 缺少「**焦点优先、次要降噪**」的层次对比；卡片内元数据缺少等宽对齐与微交互触感。 |
| **6. 浮层遮罩与危险操作提示** | `ui/Dialog.tsx` 与 `CommandPalette.tsx` 仅用纯半透明黑 `bg-scrim`（无轻度景深聚焦感）；`CommandPalette.tsx` 搜索框底部为硬 `border-b border-line-strong`，组别无分隔呼吸；`ToolApprovalModal.tsx` 中 `danger` 卡片整块涂成 `bg-danger-soft` 大红底块。 | 遮罩与面板缺少「空间抽离与聚焦感」；`danger` 整卡大面积红底在长 diff 场景下显得粗暴刺眼，缺乏精密仪器式的冷静警示美学。 |

---

## 2. 全站统一视觉语言与灵动岛 Token 融合

为确保全站从像素、色彩到动效完全同源，所有改造**严禁另起炉灶**，必须严格绑定 `packages/web/src/index.css`、`packages/web/src/lib/tokens.ts` 与 `docs/levelup/03-dynamic-island-design.md` 的三套共享基元：

### 2.1 三层平面与「墨玉胶囊」反相语言统一

| 层次角色 | 浅色模式（宣纸 Paper） | 深色模式（端砚 Inkstone） | 应用对象 |
|---|---|---|---|
| **主地面 Ground 0** | `--g-main: #f7f6f2` / `--subtle` | `--g-main: #111214` / `--subtle` | 全局应用底、TopBar、Sidebar、看板列槽 |
| **内容地面 Ground 1** | `--surface: #ffffff` | `--surface: #16171a` | 消息区主画布、卡片主体、`ui-composer-shell` |
| **浮层地面 Ground 2** | `--panel: #fbfaf7` | `--panel: #1a1b1f` | 下拉菜单、命令面板、Dialog、Popover（配 `inset 0 1px 0 var(--card-top-hi)`） |
| **松烟墨反相地面** | `--g-dark: #141517` | `--g-dark: #0b0c0e` | **TopBar 灵动岛（形态 A/B）**、登录品牌区、命令行终端 |
| **光学发丝描边** | `oklab(--ink 9%~11%)` | `oklab(--ink 10%~12%)` | 所有静态分区与卡片边框（**静止态零模糊阴影**） |
| **朱砂印强调色** | `--seal / --heming-accent: #a63d2e` | `--seal / --heming-accent: #e0785f` | 主发射键、焦点锚点、灵动岛 P0 确认、活跃脉搏（全屏 `<3%`） |

### 2.2 全站统一动效物理刻度（零重依赖 · 纯 CSS + WAAPI）

1. **交互微反馈曲线（零回弹，干脆跟手）**：
   - 入场 / 展开：`240ms cubic-bezier(0.22, 1, 0.36, 1)`（对齐灵动岛 `Dormant/Compact → Expanded`）。
   - 退场 / 收起：`160ms cubic-bezier(0.2, 0.8, 0.2, 1)`（退场永远快于入场 30%+）。
   - 按压触感（Tactile Press）：`90ms` 内 `scale(0.985)`（大卡 `0.992`，微按钮 `0.96`）。
   - 焦点环瞬显（Focus Snap）：`:focus-visible` 与 `:focus-within` 必须 `transition-duration: 0s`。
2. **可选灵动微弹曲线（仅用于灵动岛外框与徽标入场，过冲 `≤4.1%`）**：
   - `--island-ease-spring: linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.3%, 1.041 21.8%, 1.028 26.8%, 0.998 35.8%, 1);`
3. **现代 CSS 零 JS 能力基线（Electron 45 / Chromium 原生支持）**：
   - **纯 CSS 高度平滑展开**：思考块、折叠工具组、手风琴卡片启用 `interpolate-size: allow-keywords` 与 `grid-template-rows: 0fr → 1fr` 兜底，彻底消除 `<details>` 瞬闪与 JS 测高卡顿。
   - **`@starting-style` + `transition-behavior: allow-discrete`**：所有 Popover / Menu / Dialog 浮层原生平滑入退场，无需引入 `framer-motion`。
   - **Scroll-driven / 滚动边缘感知**：消息列表顶部与顶栏底边只在发生滚动（`scrollTop > 4`）时渐现发丝分隔线，静止态画面一片纯净。

---

## 3. 模块一：全局外壳（TopBar + Sidebar + 灵动岛融合）

### 3.1 现状问题与目标体验
- **现状（`TopBar.tsx` + `Sidebar.tsx` + `ConversationRail.tsx`）**：
  - `TopBar` 40px 高度正中空置；`border-b border-line-soft` 通栏画到底，把 Sidebar 顶部与主内容顶部强行隔断。
  - `ConversationRail` 展开宽 `268px`，顶部放置通栏朱砂实心按钮「`+ 新对话`」，下方工作区列表同时渲染图标、标题、数量、箭头、`⋯` 菜单和右侧时间戳，视觉密度偏重。
- **目标体验（Linear + Raycast + 灵动岛融合）**：
  - **顶栏一体通透**：顶栏底边默认淡化为极弱发丝（或随主区滚动才显现），正中由 **松烟墨玉灵动岛** 坐镇，形成「左右轻工具、正中墨胶囊」的对称视觉中心。
  - **侧栏静默降噪**：主操作「新对话」收为克制的 **发丝描边/软底按钮 + 极简 `⌘N` 键帽**，把朱砂预算还给正在发生的 AI 脉搏与全局主发送键；行内时间与动作采用交叉淡入（Crossfade），平时干净如目录。

### 3.2 关键改造项与代码级规格

#### ① `TopBar.tsx` + `DynamicIslandHost` 顶栏三段式节奏重构
- **布局结构**：保持 `40px`（`env(titlebar-area-height, 40px)`）绝对高度不变，内部改用三段式对齐（左：`Wordmark`；中：绝对居中 `<DynamicIslandHost />`；右：`topbar-actions`）。
- **灵动岛融合**：
  - 居中胶囊在 Dormant 态呈 `84×26px` 松烟墨圆胶囊（`--island-bg: #141517` / `#0b0c0e`，带 `inset 0 1px 0 var(--island-top-hi)` 1px 顶部高光与 `1px solid var(--island-border)`）。
  - 两侧工具按钮（收起侧栏 `Ctrl+B`、搜索 `⌘K`、快捷键 `?`、通知中心 `NotificationCenter`）尺寸收齐到 `28×28px`（点击热区通过 `.ui-hit` 保持 `36×36px`），默认透明度降为 `--muted`（`opacity: 0.72`），悬停提亮至 `--ink`（`120ms`），不与居中灵动岛抢焦点。
- **动态避让防撞**：视口 `< 760px` 时 Compact 灵动岛最大宽度钳制 `min(300px, calc(100vw - 260px))`；`< 560px` 自动降级为 `28×28px` Minimal 圆点，绝不遮挡左侧 `Wordmark` 与右侧窗口控件。

#### ② `Sidebar.tsx` / `SidebarNav.tsx` / `ConversationRail.tsx` 静默降噪与 Hover 渐现
- **主导航（`SidebarNav.tsx`）**：
  - 当前页指示从单纯灰底 `bg-subtle-3` 升级为 **「柔底 + 2px 左侧朱砂/墨色微锚点 + 文字加权 500」**（与 `ModelSwitcher.tsx` 选中语言统一），图标在未选中态降为 `text-muted`，选中态转为 `text-ink`。
- **「新对话」按钮去重色化（`ConversationRail.tsx` L857）**：
  - 从 `variant="primary"` 满屏朱砂大块，升级为 **Linear 风格「软抬升轮廓键」**：浅色下白底 `bg-surface` + `1px solid var(--c-border)` + `--shadow-raised`，暗色下 `--panel` + `1px` 顶部高光，右侧带极浅 `<Kbd>N</Kbd>` 或下拉工作区箭头。这样左侧栏视觉彻底静下来，不再与右侧聊天区的主动作竞争。
- **工作区分组与会话行交叉淡入（`ConversationRail.tsx` L563–733）**：
  - 组头（`renderGroup`）：文件夹图标与组名保持 `13px`，右侧「`+` 新建」按钮与折叠箭头仅在 `.group:hover` / `:focus-within` 时从 `opacity: 0` 丝滑过渡到 `opacity: 1`（`150ms`），未展开状态默认极简。
  - 会话行（`renderRow`）：
    - 平时只展示：`[会话名]` + 右侧弱化的时间 `14:20`（`tabular-nums`）或「运行中」呼吸点（`RunningTurnBadge`）。
    - 当 Hover 或行内菜单打开时，右侧时间 `opacity: 1 → 0`（`100ms`），同时 `MoreIcon (⋯)` `opacity: 0 → 1` 原位接替，彻底消除文字宽度抖动（CLS=0）。
  - **收起态（`52px`）微交互**：`CollapsedNav` 图标悬浮提供 `280ms` 延迟出现的精美暗色 Tooltip（`--g-dark` + 快捷键角标），展开/收起保持零 width 动画（避免右侧消息流重排抖动），但内部元素配合 `opacity` 轻量淡入（`140ms`）。

### 3.3 线框示意图：全局外壳 + 灵动岛融合（浅/深双主题同构）

```text
+---------------------------------------------------------------------------------------------------+
| [和鸣]                  ╭───────────────────────────────────────╮   [≡]  [⌘K]  [?]  [🔔]  [_][□][×]|
| (Wordmark)              │ ◐  file_grep · 第 3 轮           18s │   (72% 静默灰，悬停亮起)         |
|                         ╰───────────────────────────────────────╯                                 |
+-----------------------+---------------------------------------------------------------------------+
| [主导航]              |  ← 滚动时顶部渐现 1px 发丝线；静止态与主区自然融通                        |
|  ▎插件                |                                                                           |
|   团队                |                                                                           |
|   模型                |                                                                           |
|   知识库              |                                                                           |
| ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ |                                                                           |
| 工作区        [🔍][📁+] |                                                                           |
| ┌───────────────────┐ |                                                                           |
| │ + 新对话      [▾] │ |  ← 由高饱和朱砂实底降为纸白/砚台抬升轮廓键，释放左侧栏视觉噪音             |
| └───────────────────┘ |                                                                           |
| ▾ Heming          [+] |                                                                           |
|   │ 灵动岛方案设计 20:14|  ← 平时右显时间，Hover 时时间淡出、⋯ 原位渐现                            |
|   │ 支付链路排查   [◐] |  ← 仅跑动中亮 6px 呼吸点                                                  |
| ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ |                                                                           |
| ⚙ 设置               |                                                                           |
| ◉ 林晓 · 在线         |                                                                           |
+-----------------------+---------------------------------------------------------------------------+
```

---

## 4. 模块二：主对话工作区（ChatPage + 消息流 + 思考/工具轨迹 + 悬浮 Composer）

### 4.1 现状问题与目标体验
- **现状（`ChatPageRuntime.tsx` + `OrchestrationBar.tsx` + `MessageRow.tsx` + `AgentStreamBubble.tsx` + `ComposerBanner.tsx`）**：
  - 顶部 `OrchestrationBar` 双行结构固定占高且带实底分隔线；消息列表滚到底部时被输入区硬切；多条 `ComposerBanner`（`TurnUndoBar`、`ResumeBar`、`JobReadyBar`、`PlanReadyBar`、`GoalBar`、`RoundLimitHint`、`SubagentRuns`、`JobPanel`）并排竖向堆叠时占据过大高度。
  - `AgentStreamBubble` 中的 `ToolTraceList` 每步都是一个独立的 `border` 矩形框，历史与流式过程都偏像「表单列表」。
  - 输入区底栏 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40` 把原本一体的输入岛生硬拆成两半。
- **目标体验（Claude Desktop + Craft + Raycast AI）**：
  - **杂志级阅读呼吸感**：`OrchestrationBar` 视觉减重；消息列维持 `--chat-col-max: 800px` 居中，`16px` 正文配 `1.75` 行高与 `text-wrap: pretty`，时间分隔线与消息操作栏保持极低对比度，聚焦文本本身。
  - **折叠式极简工具轨迹时间轴**：把「盒子堆叠」改为「左侧 1.5px 光学时间轴 + 无框紧凑行 + 纯 CSS 丝滑折叠」，失败态才露出柔和语义底。
  - **高级悬浮输入岛（带顶部柔化渐变遮罩）**：输入区悬浮于消息画布底部上方，上方自带 **`32px` 高透明渐变遮罩（`mask-image` / 渐变遮罩层）**，消息文字向上/向下滑过输入岛边缘时自然虚化消融，告别一刀切硬横线；多条横幅收拢为「**至多 1 条主交互条 + 次级胶囊聚合**」，其余交叉状态交由顶栏灵动岛承接。

### 4.2 关键改造项与代码级规格

#### ① `OrchestrationBar.tsx` 轻量化与状态去重
- **移除冗余静态计数噪音**：当 `toolsCount === 0` 且 `tasksCount === 0` 时，第一行的「`0 个工具调用`」「`0 个后台任务`」灰色胶囊默认**隐去**（或仅在有值 `>0` 时出现），避免每开一个新会话头部就挂两个 `0` 徽标。
- **与灵动岛协同分流**：右上方 `通道已连接` 绿胶囊在正常 `connState === "open"` 时静默隐藏，只在 `closed` / `reconnecting` 异常态出现；正在运行的主轮次脉搏交由顶栏灵动岛展示，保持会话头部只有「返回 + 标题 + 对话/轨迹/上下文 FLIP 页签 + 右侧工具图标（我的任务/进度/产物/搜索）」的极致纯粹。

#### ② `MessageRow.tsx` 杂志级排版与 Hover 浮动操作条
- **用户消息与助手消息视觉反差**：
  - 用户气泡保留 `rounded-2xl`（`16px`）浅底 `bg-subtle-3`，移除冗余的时间戳换行头（将时间整合到 Hover 时随操作栏一起轻显，或极小右对齐 `11.5px` 弱提示），让短提问显得利落精致。
  - 助手回复保持无气泡全宽编排，正文 `leading-7`（`1.75`），代码块头部统一增加「语言标签 + 复制」吸顶微条（浅/深双主题下 `bg-subtle` 与 `1px` 发丝边，无重阴影）。
- **右侧竖排操作按钮收敛**：`重答` 与 `复制` 从占宽的 `flex-col` 右侧挤占列，改为**消息底部左对齐或气泡左下角的水平微操作条**（平时 `opacity: 0`，`.group:hover` / `:focus-within` 才 `150ms` 淡入，仅占小图标按钮高度，彻底避免正文右侧始终空留一块按钮列宽度）。

#### ③ `AgentStreamBubble.tsx` 极简工具轨迹时间轴与丝滑展开
- **去框化时间轴改造（`ToolTraceList` L424 & `MessageSteps` L164）**：
  - 取消每条 `<details className="rounded-md border border-line-soft bg-surface">` 的独立方框外壳，改为挂载在 `.ui-trace-timeline` 下的无框时间轴行：
    - 左侧贯通一条 `1.5px` 纵向发丝线（`var(--line-soft)`），每个节点用 `StatusDot`（跑动中为朱砂呼吸点 `.ui-live-dot`，完成为墨绿/实心小点，失败为朱砂/红点）锚在轴线上。
    - 每行默认高度 `28px`：图标/圆点 + `toolNameLabel`（等宽 `13px`）+ 一行参数摘要（`summarizeToolArgs` 截断）+ 右侧 `tabular-nums` 耗时 `1.2s`。
    - 仅当工具状态为 `error` / `denied` 时，该行展开轻语义条（`bg-danger-soft` 或 `border-l-2 border-danger`）。
- **纯 CSS 零跳动折叠（`ReasoningBlock` / `MessageProcess` / `ToolTraceGroup`）**：
  - 在 `index.css` 为折叠体引入现代 CSS `interpolate-size: allow-keywords` 与 `grid-template-rows: 0fr → 1fr` 包装器，让 `思考过程` 在流式结束自动收起或用户手动展开时，不再「啪」地瞬间闪没，而是以 `200ms cubic-bezier(0.22, 1, 0.36, 1)` 平滑收拢。
- **Thinking 扫光微动效**：当 `ReasoningBlock` 处于 `streaming === true` 时，标题「`思考过程`」采用轻度文字扫光（低对比度灰度渐变移动，周期 `2.4s`），替代机械的静态文字。

#### ④ 悬浮 Composer 输入岛 + 顶部柔化渐变遮罩 + 横幅收拢
- **顶部柔化渐变遮罩（消除硬切线）**：
  - 在 `ChatPageRuntime.tsx` 消息滚动容器底端与 `<form>` 之间，用绝对定位插入 `36px` 高的渐变过渡带（`pointer-events-none`，从 `transparent` 渐变为 `var(--surface)`，暗色模式同步从 `transparent` 渐变为 `var(--g-main)`），并让输入岛容器下边距留白 `pb-4`、两侧随 `--chat-gutter` 悬浮居中。
- **输入岛内体一体化（`.ui-composer-shell`）**：
  - **去掉底栏切割线**：删除 `composer-actions`（L7160）上的 `border-t border-line-soft/70 bg-subtle/40` 与错配的 `rounded-b-[24px]`！让输入框 `textarea` 与底部动作行共用同一块连续的 `--surface` / `--panel` 地面，外框统一 `rounded-[20px]`（`--r-lg`），内边距舒适留白（`px-4 pt-3 pb-2.5`）。
  - **聚焦态质感**：`.ui-composer-shell:focus-within` 保持 0s 出现发丝级 `--heming-accent` 描边 + `0 0 0 3px color-mix(in oklab, var(--heming-accent) 12%, transparent)` 轻柔光环，静止态可仅在悬浮岛下缘附带极轻的环境托举感（暗色下 `inset 0 1px 0 oklch(1 0 0 / 0.06)`）。
  - **横幅减压（`ComposerBanner` 收拢策略）**：
    - `GoalBar`（当前目标）若长度较短，收进输入岛顶部内嵌微条（或 `OrchestrationBar` 副标题提示）；
    - `TurnUndoBar` 与 `ContextMeter` 预警优先与顶栏灵动岛联动：在会话页仅当用户未收起且属于高优先级动作（如 `PlanReadyBar` / `RoundLimitHint` / 刚落盘 `TurnUndoBar`）时，在输入岛上方以**紧凑胶囊条（`mb-2`、最多同屏 1–2 条，超出折叠为 `+N 项待处理`）**悬浮，绝不再出现五六条横幅叠罗汉。
  - **底注微调**：底部 `conversation-meter`（`3 轮 · 5 步 · 4.2k tokens`）与 `TurnProgressLine` 收口小结合并为单行居中极简元信息（`12px tabular-nums text-muted`），静止时不抢主输入岛风头。

### 4.3 线框示意图：悬浮输入岛与柔化渐变遮罩

```text
          │   （消息流正文：800px 居中阅读列，16px / 1.75 行高）
          │
          │   ▾ 处理过程 · 3 次工具调用 · 思考 420 字 · 工具 1.8s
          │     ╷
          │     ├─ ● file_read    packages/web/src/App.tsx          120ms
          │     ├─ ● file_grep    ui-composer-shell                 340ms
          │     └─ ● file_patch   TopBar.tsx (+14 -3)               1.3s
          │
          │   已为你梳理改造方案，核心调整如下……
          ░   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   ← 36px 顶部柔化渐变遮罩
          ▒   ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒   ← 文字滑过此处自然虚化消融
          ┌───────────────────────────────────────────────────────────┐
          │ [● 本轮改了 TopBar.tsx 等 2 个文件 · 可撤回]   [看清单][撤回] │  ← 至多 1 条紧凑悬浮胶囊
          └───────────────────────────────────────────────────────────┘
          ╭───────────────────────────────────────────────────────────╮  ← --r-lg (20px) 一体化悬浮岛
          │ 输入消息…（@ 引用文件，/ 触发指令）                       │     (无内部 border-t 切割线)
          │                                                           │
          │ [+]  [🛡 自动 ▾]  [☷ 计划]   [Claude Sonnet ▾]      [ ↑ ] │  ← 朱砂圆形发送键唯一高饱和焦点
          ╰───────────────────────────────────────────────────────────╯
                    上一轮：3 轮 · 5 步 · 14.2k tokens · 用时 18s        ← 单行极简元信息收口
```

---

## 5. 模块三：首页与团队协作页（HomePage + TeamWorkspace / Board）

### 5.1 现状问题与目标体验
- **现状（`HomePage.tsx` + `ui/Stat.tsx` + `ui/EmptyState.tsx` + `TeamPage.tsx` + `TeamWorkspace.tsx` + `TeamTaskBoard.tsx`）**：
  - `HomePage` 的四张 `Stat` 卡片与下方 `UsageCard`、`TeamActivityCard` 视觉权重过于接近，且 `Stat` 卡片内仅有标签、大数字与小字，`onOpen` 可点击卡片的 hover 仅换 `bg-subtle`，缺乏指向感。
  - `TeamTaskBoard.tsx` 5 列看板（`bg-subtle` 列底 + `bg-surface` 卡片）结构清晰，但列头圆点+标题+数量+副标题占高偏多，任务卡内部头像、优先级徽标、阻塞标签、截止日期的对齐略显松散；拖拽态可进一步增强物理抬起感。
  - `EmptyState.tsx` 图标槽使用通用方形，文案左对齐工整但偏平淡，缺少精细化空白引导。
- **目标体验（Linear 级高信噪比界面）**：
  - **卡片分层克制**：首屏聚焦区（`home-focus`）与状态统计区（`home-secondary`）拉开明确空间断点；可交互卡片注入「右上方微斜箭头 `↗` 悬停渐显 + 1px 描边加深」的 Linear 式指针反馈。
  - **看板光学对齐**：列头压缩为单行高效标尺（状态点 + 列名 + 计数微标），副标题作为标题 `title` 或空列提示；任务卡内部采用固定行高网格对齐，拖拽时原位留虚影槽、手持卡微倾轻阴影。

### 5.2 关键改造项与代码级规格

#### ① `HomePage.tsx` & `Stat.tsx` 高信噪比重构
- **首屏问候与动作区（`HomePage.tsx` L258–285）**：
  - 保留 `font-display` 编辑部衬线问候标题，日期元信息采用等宽 `tabular-nums` 轻字重右随或置于标题上方 `ui-eyebrow` 栏目眉（如 `2026-11-24 · 周四`），让「早上好，林晓」独立成清爽视觉锚点。
- **`Stat.tsx` 指针微交互与数据节奏**：
  - 可点击的 `Stat` 卡（传了 `onOpen`）统一挂载 `.ui-card-interactive`：悬停时右上方隐藏的 `ArrowUpRight` 小箭头（`14px`）从 `opacity: 0, translate(-2px, 2px)` 滑入至 `opacity: 1, translate(0, 0)`（`150ms`），清晰区分「纯展示数据卡」与「可下钻行动卡」。
  - 数字采用 `.ui-counter` 等宽数字，后续可接入数字平稳过渡（NumberFlow 思路：数值变化时垂直平滑滚动而非硬跳）。
- **第二屏降噪**：
  - 把 `UsageCard` 与 `TeamActivityCard` 纳入统一 12 栏响应式网格（宽屏下 `7:5` 或等宽双栏并排，而非全部纵列通栏堆到底），减少 `1440×900` 下的垂直滚动深度。

#### ② `TeamWorkspace.tsx` & `TeamTaskBoard.tsx` 看板与列表精修
- **团队名册与列表左栏（`TeamWorkspace.tsx` L579 & `TeamPage.tsx` L554）**：
  - 选中态从硬 `shadow-[inset_3px_0_0_var(--heming-accent)]`（内嵌 3px 硬直条）精修为 **`2px` 圆头内缩锚点伪元素 `before:w-0.5 before:rounded-full`**（对齐 `ModelSwitcher` 与 `ChatPage` 搜索命中行，全站只有一种左锚点规格）。
  - 成员在线状态点增加 `ring-2 ring-surface` 净空圈，在线态仅绿点静默表达，不再配冗长文字。
- **看板顶部筛选条与列头降噪（`TeamTaskBoard.tsx` L231–373）**：
  - 顶部筛选栏移除「`拖动卡片即可改状态 · 交活拖到「待验收」，验收由组长完成`」常驻整行说明（改由「待验收 / 已完成」列内空态或拖过 `done` 列时才动态浮出提示），立即释放 `28px` 宝贵纵向视口。
  - 看板 5 列列头收紧为单行（`h-8`）：`[8px 状态色点] [列名 14px·500] [tabular-nums 计数]`，取消每列下方的常驻灰色提示行（`col.hint`），改放悬停提示或列空态文案。
- **任务卡光学对齐（`TeamTaskBoard.tsx` L378）**：
  - 卡片顶部第一行：`[优先级微点/徽标] + [任务标题（限 2 行 clamp，不再单行截断丢语义）]`；
  - 卡片底部元信息行（统一单行基线）：左侧 `[20px 头像 + 负责人名]`，右侧依次对齐 `[阻塞标签] [评论数] [截止日期]`，全部强制 `tabular-nums`，确保同一列内所有卡片下边缘齐整。
  - **拖拽物理反馈**：`.ui-drag-card[data-dragging="true"]` 降低原卡透明度至 `0.35` 并保留 `1px dashed var(--line-strong)` 落位提示；目标可落入列 `.ui-drop-col--armed` 使用极淡朱砂/强调 tint（`4%` 底色 + `1px` 强调描边），禁止整列大幅闪烁。

#### ③ `EmptyState.tsx` 空态高级感精修
- 图标槽（`.ui-icon-tile`）在 `framed` 或整页空态下增加**极淡点阵/细线底纹徽章感**（仅靠 1px 描边同心圆或极淡 `--subtle-2` 地面，遵循无渐变无大阴影红线），主标题与描述之间保持精确 `6px` 间距，主操作按钮与辅助链接并排紧凑放置，杜绝空荡荡的「半屏空白 + 一行灰字」。

---

## 6. 模块四：模型页与设置页（ModelPage + SettingsPage）

### 6.1 现状问题与目标体验
- **现状（`ModelPage.tsx` + `SettingsPage.tsx`）**：
  - `ModelPage` 已经完成大重构（来源 / 运行两页签 + 底部抽屉 `TerminalRunPanel` + 品牌瓷片 `.ic-tile`），但两屏之间统计卡、列表行、配置表单密度较高，部分二级表单区缺乏分节呼吸感。
  - `SettingsPage` 为四页签（个人资料 / 高级 / 外观 / 关于），设置卡片全部是等宽纵排 `.ui-card p-4`，搜索命中高亮使用 `outline-2 outline-ink` 硬外框瞬闪；「外观」页中开关和主题色圆点交互偏基础，尚未纳入灵动岛偏好配置入口。
- **目标体验**：
  - **模型页「控制台仪表感」**：强化品牌瓷片、额度条（`QuotaCards` / `WindowBar`）与运行链路图（`.ui-trace-rail`）的等宽精密感；所有耗时/Token/百分比强制 `tabular-nums`。
  - **设置页「分类清单式」**：参考 Raycast / Linear Settings，把互相关联的短设置项合并为一张带内部分隔发丝线（`divide-y divide-line-soft`）的分组卡，减少满屏零碎小卡；在「外观」页预留**灵动岛行为设置卡**（智能接力 / 始终悬浮 / 仅应用内 / 动效弹性档位）。

### 6.2 关键改造项与代码级规格
1. **`ModelPage.tsx` 与 `model/*Panel.tsx`**：
   - 页头 `重读全部` 按钮点击时 `RefreshIcon` 绑定连续旋转过渡，刷新完成给一次轻微的绿色对勾闪切反馈（`1.2s` 恢复），比弹一条整宽绿色横幅（`notice`）更克制安静。
   - 底部抽屉 `TerminalRunPanel`（`.ui-terminal-drawer`）采用松烟墨 `--g-dark` 反相地面与 `1px` 顶部高光（与灵动岛保持同材质），退出时带 `160ms` 向下滑出过渡。
2. **`SettingsPage.tsx`**：
   - 搜索命中高亮（`anchorClass` L101）由硬 `outline-2 outline-ink` 改为 **「2px 朱砂脉冲边框 + 柔和底色淡出（`2s` `ease-out`）」**，避免突然套上一圈粗黑框。
   - 「外观」页签整合 `ThemeModeCard`（浅色宣纸 / 深色端砚 / 跟随系统 三选一可视化缩略图卡片）+ `AppearanceSection`（朱砂等 6 枚色点选中态加平滑缩放过渡）+ **「灵动岛与桌面悬浮」配置卡**（对齐 `03-dynamic-island-design.md` §3.2 三档互斥开关）。

---

## 7. 模块五：弹窗、命令面板（Ctrl+K）与 HITL 审批流

### 7.1 现状问题与目标体验
- **现状（`ui/Dialog.tsx` + `ConfirmDialog.tsx` + `CommandPalette.tsx` + `ToolApprovalModal.tsx`）**：
  - `ui/Dialog.tsx` 与 `CommandPalette.tsx` 遮罩使用纯色 `bg-scrim`，面板入场已有 `.ui-dialog-enter`，但缺少退场过渡，且面板内部边框与底色对比在暗色下略显生硬。
  - `CommandPalette.tsx` 输入框与结果列表之间使用较重的 `border-b border-line-strong`（深灰粗线），结果选中态仅有平铺 `bg-subtle-3`，缺少方向锚点；快捷键 `Kbd` 与右侧标签（`团队` / `本机` / `知识库`）混用两套样式。
  - `ToolApprovalModal.tsx` 当 `call.risk === "danger"` 时整张卡片涂满 `bg-danger-soft` + `border-danger-line`，如果连续出现 2–3 条危险命令或展开长 Diff，整屏泛红产生视觉压迫与审美疲劳。
- **目标体验（Raycast 命令面板 + 精密仪器级安全闸门）**：
  - **聚焦感遮罩**：保持高克制，仅在模态层遮罩（`--scrim`）上叠加极轻暗化径向聚焦感或微弱 `backdrop-filter: blur(2px)`（仅限模态弹窗瞬时聚焦层，绝不污染常规界面三层平底色红线）。
  - **Raycast 级命令面板**：细化搜索栏底部发丝分隔（`border-line-soft`）、左侧搜索放大镜图标与右侧 `Esc` 键帽提示、选中项左侧 `2px` 朱砂/墨色微锚点 + 右侧 `↵ 打开` 弱提示。
  - **冷静但不粗暴的 HITL 警示美学**：把「整卡大面积涂红」升级为「**`3px` 左侧朱砂/危险竖条 + 精简风险徽标 + 等宽结构化 Diff 视窗**」，既保证最高安全辨识度与防误触红线，又保持纸墨编辑部质感。

### 7.2 关键改造项与代码级规格

#### ① `ui/Dialog.tsx` & `ConfirmDialog.tsx` 聚焦感提升
- **遮罩层（L90）**：`.ui-scrim-enter` 配合极轻 `backdrop-blur-[1.5px]`（可选降级）与 `bg-scrim` 平滑淡入（`160ms`），使底层主界面自然退后半步，突出中央弹窗主体。
- **弹窗壳体（L102）**：暗色主题下显式叠加 `inset 0 1px 0 oklch(1 0 0 / 0.08)`（与灵动岛 `Expanded` 态 100% 同款顶部内高光），圆角保持 `rounded-xl`（`12px`）或对齐 `--r-lg`（`20px` 用于大图/主浮层），标题栏 `border-b border-line-soft` 保持 `1px` 发丝细度。
- **现代 CSS 入退场**：结合 `@starting-style` 为所有浮层补齐离开视口的轻量缩回淡出（`opacity: 1 → 0, scale: 1 → 0.98`, `120ms`）。

#### ② `CommandPalette.tsx`（Ctrl/⌘+K）Raycast 级精修
- **顶部搜索区（L592–611）**：
  - 搜索输入框左侧补入 `16px` `SearchIcon`（`text-muted`），输入有内容时右侧显式提供 `清空` 微键，分隔线从粗重的 `border-line-strong` 降为柔和 `border-line-soft`，输入体验更轻盈。
- **分组与选项行（L620–677）**：
  - 分组标题改用 `.ui-eyebrow` 轻微字距风格（`12px`、弱对比 `--muted`），组间保留 `6px` 顶距呼吸。
  - 选中行（`selected === true`）增加左侧 `2px` 竖向强调锚点（`before:bg-heming-accent`）与轻抬底色 `bg-subtle-3`，并在行尾渐显 `Enter` 微标提示（未选中时隐藏），键盘上下移动（↑↓）时瞬间响应（`60ms` 过渡，无拖泥带水感）。
- **右侧来源徽标统一**：把 L662–672 散写的 `rounded-sm border border-line px-1` 统一收拢为 `.ui-chip .ui-chip--plain` 微型源标签，与全站徽标家族同源。

#### ③ `ToolApprovalModal.tsx` 危险操作高辨识警示美学（对齐灵动岛 HITL）
- **危险卡片重构（L229–234）**：
  - 放弃 `call.risk === "danger"` 时整张卡铺满 `bg-danger-soft` 的粗暴高亮，改为：**干净白/暗面板底色（`bg-surface` / `bg-panel`） + 左侧 `3px` 实色警示边条（`danger` 用 `--danger`，`write` 用 `--warn`） + 标题旁高辨识 `.ui-chip--danger`「危险」徽标**。
  - 这样命令参数、路径与下方红绿行级 Diff（`+add / -del`）的文字对比度大幅提高，既让人一眼警觉，又不刺眼。
- **Diff 代码视窗精修（L281 & L422）**：
  - 为行级 Diff 增加固定宽度的行号槽与 `+ / −` 符号列，采用 `--font-mono`（`DM Mono`），横向溢出时保留平滑细滚动条。
- **安全边界严格保留**：默认焦点仍强绑定 `denyRef`（「全部拒绝」），多项调用默认全部未勾选，与桌面/应用内灵动岛的 `HitlIslandCard` 共用同一份 `useHitlStore` 状态机，保证双端状态严格同步、绝不双弹窗打架。

### 7.3 线框示意图：命令面板（Ctrl+K）与冷静警示风 HITL 弹窗

```text
[命令面板 Ctrl/⌘+K]                                  [HITL 危险操作审批弹窗]
╭────────────────────────────────────────────╮       ╭─────────────────────────────────────────────╮
│ 🔍  搜索页面、动作、设置、成员、技能…  [Esc]│       │ ⚠ 小鸣 请求调用工具                     [×] │
├────────────────────────────────────────────┤       ├─────────────────────────────────────────────┤
│ 页面跳转                                   │       │ 请求来自会话「支付重构」           [回到该会话]│
│ ▎ [🏠] 主页 · 概览与最近对话      [Alt+1]↵ │       │                                             │
│   [👥] 团队 · 名册、看板与动向    [Alt+2]  │       │ ┃ [ ] 运行终端命令  [危险]  shell_run       │
│   [⚙] 设置 · 外观与安全策略      [Alt+6]  │       │ ┃     pnpm --filter @heming/web test        │
│                                            │       │                                             │
│ 最近使用                                   │       │ ┃ [ ] 修改文件      [写入]  file_patch      │
│   [✦] 新建会话                   [动作]    │       │ ┃     ▾ 查看变更（+3 −1 · api.ts）          │
│   [📄] 03-dynamic-island-design  [知识库]  │       │ ┃     ┌───────────────────────────────────┐ │
├────────────────────────────────────────────┤       │ ┃     │ 142  const timeout = 15_000;      │ │
│ [↑↓] 选择 · [Enter] 打开 · [Esc] 关闭       │       │ ┃     │-143  return fetch(url, opts);     │ │
╰────────────────────────────────────────────╯       │ ┃     │+143  return fetch(url, retryOpts);│ │
  (选中行左侧 2px 朱砂微锚点 + 柔和底色)               │ ┃     └───────────────────────────────────┘ │
                                                     │ [ ] 记住本次选择（危险操作仍会每次询问）    │
                                                     ├─────────────────────────────────────────────┤
                                                     │ [全部拒绝 (默认聚焦)]    [本会话允许] [允许]│
                                                     ╰─────────────────────────────────────────────╯
                                                       (用 3px 左侧警示边条替代整卡大红底，Diff 极清晰)
```

---

## 8. 改造前后对比总表与涉及真实文件清单

### 8.1 核心模块改造前后对比总表

| 模块 / 页面 | 改造前现状 | 改造后「高级感」效果 | 核心收益 |
|---|---|---|---|
| **全局顶栏 (`TopBar`)** | 正中大片空置；通栏硬横线割裂外壳 | 正中嵌入松烟墨玉灵动岛（Dormant/Compact/Expanded）；两侧操作图标 72% 静默灰，悬停亮起 | 零新增行高建立全站视觉中枢，消除跨页/切窗状态盲区 |
| **常驻侧栏 (`ConversationRail`)** | 通栏高饱和朱砂「新对话」抢视线；行尾时间与更多操作布局偏挤 | 「新对话」降为精致轮廓键，释放朱砂预算；平时显时间/呼吸点，悬停交叉淡入 `⋯` 与组内 `+` | 侧栏退隐为冷静目录，焦点 100% 让给当前工作区 |
| **对话编排条 (`OrchestrationBar`)** | 常驻 `0 个工具调用` / `0 个后台任务` 及绿色 `通道已连接` 胶囊 | 仅在有真实计数或断连异常时显形；日常只留标题、FLIP 页签与右侧功能开关 | 头部信息信噪比提升 40%，极简清爽 |
| **思考与工具轨迹 (`AgentStreamBubble`)** | 每步工具包一层白框盒子；`<details>` 瞬间弹开/闪闭 | 左侧 `1.5px` 光学时间轴 + 无框紧凑行 + 纯 CSS 平滑折叠展开 + 思考态低对比扫光 | 彻底告别「表单盒子堆」，接近 Claude / Linear 工程质感 |
| **消息流与输入区 (`ChatPageRuntime`)** | 硬切割底边；`composer-actions` 内嵌 `border-t` 与 `rounded-b-[24px]` 错位；多横幅叠罗汉 | `36px` 顶部柔化渐变遮罩；`20px` 一体化悬浮输入岛；横幅收拢至最多 1–2 条+灵动岛联动 | 杂志级阅读呼吸感，消息滑入输入区如墨迹渐隐 |
| **首页与团队看板 (`HomePage` / `TeamTaskBoard`)** | 卡片权重平均；看板每列常驻提示占高度，左栏选中为 3px 硬条 | 可点 `Stat` 卡增配滑入微箭头；看板去常驻提示条、2 行标题+单行底部元数据齐整、2px 圆头锚点 | Linear 级高信噪比浏览效率与精密对齐 |
| **命令面板与 HITL (`CommandPalette` / `ToolApprovalModal`)** | 粗分割线 + 平铺选中态；`danger` 整卡大面积红底刺眼 | 细发丝分隔 + 左侧 2px 锚点 + 轻模糊聚焦遮罩；HITL 改用 `3px` 左侧警示条 + 等宽 Diff 视窗 | 兼具 Raycast 快捷键精致度与冷静高辨识安全闸门 |

### 8.2 涉及改造真实文件清单（全部已源码核验）

| 优先级归属 | 真实文件路径 | 主要改造内容摘要 |
|---|---|---|
| **共享基底** | `packages/web/src/index.css` | 补齐纯 CSS 平滑折叠（`interpolate-size` / grid fold）、`@starting-style` 浮层退场、顶部渐隐遮罩工具类、`.ui-trace-timeline` 样式、`.ui-composer-shell` 去切割化微调与灵动岛基础 Token |
| **共享基底** | `packages/web/src/lib/tokens.ts` | 同步补充灵动岛/渐变遮罩语义 Token 镜像（保持与 `index.css` 单一真源一致） |
| **全局外壳** | `packages/web/src/components/TopBar.tsx` | 中心槽位挂载 `<DynamicIslandHost />`（`.app-no-drag`）、两侧操作图标降噪态与紧凑间距 |
| **全局外壳** | `packages/web/src/components/Sidebar.tsx` / `SidebarNav.tsx` | 导航选中态升级为「柔底 + 2px 左锚点」，统一底部设置/账户视觉间距 |
| **全局外壳** | `packages/web/src/components/assistant/ConversationRail.tsx` | 「新对话」按钮去重色改轮廓抬升态；组头 `+` 与行尾 `⋯`/时间交叉淡入 |
| **主对话区** | `packages/web/src/components/chat/OrchestrationBar.tsx` | 零计数 chips 默认静默隐去，减少头部徽标噪音 |
| **主对话区** | `packages/web/src/components/chat/ChatPageRuntime.tsx` | 顶部 `36px` 柔化渐变遮罩、`composer-actions` 拆除 `border-t` 与 `rounded-b-[24px]` 贴合 `--r-lg`、横幅堆叠收敛 |
| **主对话区** | `packages/web/src/components/chat/MessageRow.tsx` | 用户气泡时间戳弱化收敛、助手消息底部微操作条 Hover 渐现 |
| **主对话区** | `packages/web/src/components/AgentStreamBubble.tsx` | `ToolTraceList` 去方框改左侧时间轴、`ReasoningBlock` 思考扫光与丝滑展开 |
| **主对话区** | `packages/web/src/components/TurnProgressLine.tsx` / `TurnUndoBar.tsx` | 跑动进度条轻量化、撤回胶囊与灵动岛状态收敛 |
| **首页/团队** | `packages/web/src/components/HomePage.tsx` / `ui/Stat.tsx` / `ui/EmptyState.tsx` | 标题栏 `eyebrow` 日期优化、可点 `Stat` 卡右上微箭头悬停滑入、`EmptyState` 图标槽质感强化 |
| **首页/团队** | `packages/web/src/components/team/TeamWorkspace.tsx` / `TeamTaskBoard.tsx` | 左栏选中态统一 `2px` 圆头锚点；看板移除常驻说明行、卡片 2 行标题+基线对齐元信息 |
| **模型/设置** | `packages/web/src/components/ModelPage.tsx` / `SettingsPage.tsx` | 刷新按钮图标轻量反馈、设置卡片分隔合并、命中高亮改朱砂脉冲、预留灵动岛偏好开关 |
| **弹窗/HITL** | `packages/web/src/components/ui/Dialog.tsx` / `CommandPalette.tsx` / `ToolApprovalModal.tsx` | 遮罩轻景深聚焦感、暗色顶部 `1px` 内高光、命令面板细发丝与 2px 锚点、HITL 危险卡改左侧 `3px` 警示条 |

---

## 9. P0 / P1 / P2 分阶段落地计划与验收清单

### 9.1 分阶段落地路线图

| 阶段 | 聚焦目标 | 涵盖改造包 | 依赖与风险控制 |
|---|---|---|---|
| **P0：视觉去噪与质感立现（高性价比快速落地）** | 消除视觉硬割裂与低级错位，让「日常最常盯的画面」立刻高级 | 1. `ChatPageRuntime.tsx`：加顶部 `36px` 柔化渐变遮罩、拆 `composer-actions` 的 `border-t` 与 `24px` 底圆角<br>2. `ConversationRail.tsx`：「新对话」降为轮廓键 + 行内时间/更多交叉淡入<br>3. `OrchestrationBar.tsx`：隐藏 0 值静态 chips<br>4. `ToolApprovalModal.tsx`：危险卡改 `3px` 左侧警示边条<br>5. `TeamTaskBoard.tsx`：去顶部常驻拖放文字与列内重复提示 | 零状态机改动、零接口改动；不改变 `data-testid` / `aria-label`（不破坏现有单元测试） |
| **P1：结构融合与丝滑微动效（中枢成形）** | 完成灵动岛与外壳合体，升级轨迹时间轴与命令面板 | 1. `TopBar.tsx` + `components/island/`：嵌合应用内灵动岛（形态 A：Dormant / Compact / Expanded）<br>2. `AgentStreamBubble.tsx` + `index.css`：工具轨迹无框时间轴 + 纯 CSS `interpolate-size` 平滑展开 + 思考扫光<br>3. `CommandPalette.tsx` + `ui/Dialog.tsx`：Raycast 级细分隔与 2px 锚点、暗色 1px 顶部内高光与 `@starting-style` 入退场<br>4. `HomePage.tsx` + `Stat.tsx` + `MessageRow.tsx`：可点卡悬停微箭头、消息操作条位置优化 | 需与 `docs/levelup/03-dynamic-island-design.md` 的 `useIslandStore` 联动；逐项验证 `prefers-reduced-motion` |
| **P2：桌面接力与全站精细化打磨（极致体验）** | 桌面端独立悬浮岛接力、跨页 View Transitions 与数字滚动质感 | 1. `packages/desktop/`：独立透明悬浮岛（形态 B）及 `SettingsPage.tsx` 外观开关<br>2. 跨页面 `document.startViewTransition` 轻量交叉切换（带优雅降级）<br>3. `Stat` 与 `TurnProgress` 数字丝滑滚动更新（`tabular-nums` 防抖）<br>4. 横幅队列与灵动岛统一降噪仲裁（彻底消灭聊天底区多层堆叠） | 需在 Windows 100%/125%/150% DPI 与 macOS 下实机联调，确保穿透与焦点环无漏 |

### 9.2 视觉、性能与规范验收红线清单

开发每完成一个阶段（P0 / P1 / P2），必须通过以下 6 项硬性检查方可合并：

- [ ] **1. 零布局偏移（CLS = 0）**：
  - 侧栏行 `Hover` 出 `⋯`、组头出 `+`、消息行出操作栏、工具轨迹展开、页签切换时，相邻文本或兄弟元素宽度/基线 **0px 抖动**；所有动态计时/Token/轮次数字严格应用 `font-variant-numeric: tabular-nums`。
- [ ] **2. 60fps 合成层动效与无障碍降级**：
  - 全部动画仅驱动 `transform`、`opacity`、`clip-path`（或现代浏览器原生 `grid-template-rows` / `interpolate-size`），严禁对 `width` / `margin` / `padding` 做每帧重排动画；在系统开启 `prefers-reduced-motion: reduce` 时，所有位移/缩放/呼吸脉冲全部退化为瞬时切换或静态呈现。
- [ ] **3. 明暗双主题与 WCAG 对比度达标**：
  - 宣纸浅色（`#f7f6f2` / `#ffffff`）与端砚深色（`#111214` / `#16171a`）下，正文与主表面对比度 `≥ 4.5:1`，大字/边框非文本对比度 `≥ 3:1`；暗色卡片与浮层均正确继承 `1px` 顶部内高光（`--card-top-hi` / `--island-top-hi`），无「暗色白卡片」或「暗色融成一团」现象。
- [ ] **4. Editorial Ink 2.5 美学红线完全兼容**：
  - 全站不使用未受控大面积渐变（除消息区边缘消融渐变遮罩外）、**严禁引入紫/粉色相**（OKLCH `270°–330°`）、**朱砂印强调色全屏像素占比严格 `< 3%`**、静态卡片保持零模糊投影（仅 1px 发丝描边分层）。
- [ ] **5. 灵动岛双形态与安全红线一致**：
  - 应用内岛与桌面悬浮岛严格互斥（同一屏幕至多存在 1 个岛）；HITL 审批维持「默认聚焦拒绝、多项默认不勾选、危险操作高辨识」安全底线；不触发 `AppShell` 既有测试与 `pnpm design:audit` 门槛回归。
- [ ] **6. 键盘可达性与零阻塞焦点环**：
  - `:focus-visible` 与输入岛 `:focus-within` 必须 **0s 瞬间显现**；保留所有既有 `data-testid`、`role`、`aria-label` 与 `aria-expanded` 语义契约，全键盘操作（`Tab` / `Esc` / `Ctrl+K` / `Ctrl+B` / `↑↓`）闭环无死角。
