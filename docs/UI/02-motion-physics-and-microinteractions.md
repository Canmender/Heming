# 和鸣（Heming）前沿动效物理学与微交互架构规范（Editorial Ink Motion 3.0）

> **文档定位**：本文档为和鸣（`D:\Heming`）动效体系升级的架构设计与工程落地规范，基于对 `packages/web/src` 现有动效源码的全面诊断，结合 2025–2026 前沿设计工程实践（Emil Kowalski / Rauno Freiberg / Jakub Krehel / Maxwell Barvian）以及和鸣运行底座（**Electron `^45.2.1` / Chromium 156 + React `19.3.1` + Tailwind CSS `4.3.3`**）的原生能力编纂而成。  
> **核心目标**：**简约、丝滑、克制、高级**——零 `framer-motion` 等重型动画库引入，完全依赖现代原生 CSS（`linear()`、`@starting-style`、`allow-discrete`、`interpolate-size`、`animation-timeline: scroll()`）、WAAPI（Web Animations API）与 React 19 原生 `<ViewTransition>` 实现 60/120fps 物理级微交互，并与《[和鸣灵动岛视觉与工程设计方案](../levelup/03-dynamic-island-design.md)》及 **Editorial Ink 2.5** 美学体系严格一致。

---

## 目录

1. [和鸣现有动效诊断（D:\Heming 实证盘点）](#1-和鸣现有动效诊断dheming-实证盘点)
2. [前沿动效工程研究与原生技术底座（2025–2026）](#2-前沿动效工程研究与原生技术底座20252026)
3. [和鸣动效语言体系 3.0（Editorial Ink Motion System）](#3-和鸣动效语言体系-30editorial-ink-motion-system)
4. [物理曲线与时长 Token 矩阵](#4-物理曲线与时长-token-矩阵)
5. [和鸣 10 大高频交互场景动效升级详案](#5-和鸣-10-大高频交互场景动效升级详案)
6. [零重依赖现代 CSS / WAAPI / React 19 可复用配方](#6-零重依赖现代-css--waapi--react-19-可复用配方)
7. [性能预算与无障碍红线](#7-性能预算与无障碍红线)

---

## 1. 和鸣现有动效诊断（D:\Heming 实证盘点）

### 1.1 已经具备的优秀动效资产

通过巡检 `packages/web/src/index.css` 及核心组件，和鸣在 **Editorial Ink 2.5** 轮次中已经建立了非常扎实的克制动效基线：

| 资产模块 | 真实位置与类名 | 值得保留的设计亮点 |
|---|---|---|
| **非对称触感基元** | `index.css` `.ui-btn` / `.ui-lift` / `.ui-card-interactive` | 确立了「入 `150ms` / 出 `120ms` / 按压 `90ms`」非对称节拍；抬起动效严格门控于 `@media (hover: hover) and (pointer: fine)`，触屏不粘滞；`.ui-btn.is-wait` / `.is-done` 保持标签占位宽度不抖动。 |
| **FLIP 页签指示条** | `components/ui/TabIndicator.tsx` + `OrchestrationBar.tsx` + `index.css` `.m-tab-ind` | 用 `getBoundingClientRect()` 测量选中态偏移并写入 `--tab-x` / `--tab-w`，仅动画 `transform: translateX(...) scaleX(...)`（`240ms --m-ease-io`），同时支撑下划线与分段药丸滑块两种变体。 |
| **流式光标与代码块防闪烁** | `AgentStreamBubble.tsx` + `MarkdownMessage.tsx` + `index.css` `.ui-caret` / `.ui-code-fade` | 光标由 `.markdown-body.is-streaming > :last-child::after` 伪元素绘制，不污染 Markdown 源串；Shiki 异步高亮落地时用 `150ms` `.ui-code-fade` 柔和过渡，并固定标题栏按钮最小宽度防跳变。 |
| **数字首次落位与进度条防重排** | `components/ui/Stat.tsx`（`.ui-counter`）+ `index.css` `.ui-bar-fill` / `.ui-plan-bar__fill` | `.ui-counter` 用 `translateY(0.4em) -> 0` + `opacity` 落位；进度条铺满 `width: 100%` 后仅通过 `transform: scaleX(var(--ratio, 0))` 缩放，彻底消除 `width` 重排。 |
| **瞬启命令面板与零延迟焦点环** | `components/CommandPalette.tsx` + `index.css` `:focus-visible` | `Ctrl/⌘+K` 命令面板无拖沓进场，即时响应；键盘 `:focus-visible` 明确声明 `transition-duration: 0s`，保证焦点确认瞬间到位。 |
| **降噪悬停显隐与可暂停循环** | `index.css` `.ui-reveal` / `.ui-row-time` / `.ui-pause` + `BootWave.tsx` / `UpdateMotion.tsx` | 会话行时间与「更多」按钮同格互斥淡入淡出（不挤占标题宽度）；长时循环动效收窄至 `--m-cycle: 3.2s` 且配备 `.ui-pause`；全站末尾有系统性的 `@media (prefers-reduced-motion: reduce)` 兜底。 |

### 1.2 现有 8 大体验断点与物理质感短板

尽管基线克制，对照前沿桌面客户端（Linear / Claude Desktop / Raycast / Craft）与现代 CSS 物理标准，当前实现仍存在明显断层：

1. **双套 Token 割裂与散落硬编码**
   - `index.css` 同时存在两套动效刻度：`@theme` 里的 `--transition-duration-fast/base/slow`（`120/180/280ms` + `--ease-out-soft`）与 `:root` 里的 `--m-in/out/press/panel/close/slide`（`150/120/90/200/120/240ms` + `--m-ease / --m-ease-enter / --m-ease-io`）；同时组件里仍散落 `300ms`（`.ui-plan-bar__fill`、`.ui-locate`）、`160ms/100ms`（Checkbox）、`400ms/600ms`（`.ui-thumb`）、`1.6s/1.8s/1s`（循环态）。同一套应用里存在多套时间感知。
2. **「有进无退」的条件挂载硬切（最大生硬来源）**
   - `Dialog.tsx`、`ToolApprovalModal.tsx`、`MenuPopover.tsx`、`NotificationCenter.tsx`（`{open && (...)}`）均只给入场挂了 `@keyframes`（`.ui-enter-pop` / `.ui-menu-pop`），**关闭时 React 直接卸载 DOM，元素瞬间消失**，完全没有退出动画（Exit Transition），且在快速连点开关时不可打断（Non-interruptible）。
3. **折叠面板与思考/工具块高度跳变**
   - `AgentStreamBubble.tsx` 中的 `MessageProcess`、`ReasoningBlock`、`ToolTraceGroup` 以及 `ConversationRail.tsx` 的 `renderGroup`（工作区折叠）都采用 `{open && <div>...</div>}` 条件渲染。每次展开/收起（尤其是流式结束时 `ReasoningBlock` 自动收起），下方消息流与输入区会瞬间发生整块高度跳变（Layout Jump）；`index.css` 中的 `.ui-disclosure[open]` 也只做了透明度/4px 位移入场，收起仍是瞬时归零。
4. **页面切换毫无空间连续性**
   - `App.tsx` 中 `currentPage` 切换（`HomePage` / `TeamPage` / `AssistantPage` / `ModelPage` / `KnowledgePage` / `PluginsPage` / `SettingsPage`）没有任何视图过渡，切页像硬切幻灯片；且 `Sidebar`（`ConversationRail.tsx`）收起/展开 `w-[52px]` ↔ `w-[268px]` 时为了防重排选择了完全瞬时切换，缺少平滑的视觉过渡锚定。
5. **弹窗/菜单缺少 Origin-Aware（来源感知）形变**
   - `MenuPopover.tsx` 仅静态区分 `.ui-menu-pop`（`top left`）与 `.ui-menu-pop--right`（`top right`），未根据 `placement="up" | "down"` 切换 `bottom left` / `bottom right`——聊天输入区向上弹出的菜单实际却以 `top left` 为原点缩放，物理方向感是倒挂的；`NotificationCenter.tsx` 浮层甚至未挂入退场动画类。
6. **AI 流式输出缺少「呼吸节奏与边界平滑」**
   - SSE 网络分片天然呈「脉冲式突发到达」（chunky burst），`AgentStreamBubble.tsx` 直接把最新 `text` 喂给 `MarkdownMessage` 渲染，肉眼可见段落一阵阵“蹦字”；思考中（`ReasoningBlock`）仅显示静态灰字 `· 进行中`，缺少低对比度扫光质感；底部 `ComposerBanner` 堆叠（`TurnUndoBar`、`ResumeBar`、`TodoPanel`、`ContextMeter`）生硬插入/移除，直接推挤上方消息列表。
7. **实时数字直跳，缺乏精密仪表的可读过渡**
   - `Stat.tsx` 的 `.ui-counter` 只在**初次挂载**播放一次 `0.4em` 位移，后续数据更新无动画；`OrchestrationBar.tsx`（`{toolsCount} 个工具调用`）、`TurnProgressLine.tsx`（`已跑 {elapsed}`）、`ContextMeter.tsx`（百分比）均直接替换字符串，高频数字跳变显得机械、粗糙。
8. **滚动容器缺少边缘光学反馈**
   - `ChatPageRuntime.tsx` 消息列表滚动区、`PageShell.tsx`、`ConversationRail.tsx` 均为静态 `border-b border-line-soft`，未滚动与已滚动状态在视觉上完全无区别；输入区上方为硬横线/纯距隔离，缺乏编辑部阅读纸面的「滚动渐隐层次」。

---

## 2. 前沿动效工程研究与原生技术底座（2025–2026）

### 2.1 业界大师法则提炼

| 代表人物 / 来源 | 核心理论与作品 | 对和鸣的直接启示 |
|---|---|---|
| **Emil Kowalski** | *Animations on the Web*、Sonner、Vaul、*7 Practical Animation Tips* | **1. 可打断性（Interruptibility）**：禁止用不可逆的定时器锁死交互；优先使用 CSS `transition` / WAAPI，让用户中途反悔时动画从当前帧丝滑折返。<br>**2. Origin-Aware Scale**：浮层缩放原点必须锚定触发器方向，且**绝不从 `scale(0)` 开始**（现实物理对象不会从零体积凭空出现，起点应为 `0.94–0.97`）。<br>**3. 触感按压**：交互控件 `:active` 给予 `scale(0.97)`（大卡片 `0.985`），建立确定性的物理手感。<br>**4. 高频豁免权**：每天触发 100+ 次的动作（如 `Ctrl+K` 命令面板、快捷键切换）**严禁添加拖沓动画**。 |
| **Rauno Freiberg** | *Invisible Details of Interaction Design*（Vercel / Radix） | **Feedback First, Then Commit**：交互不能等状态或阈值完成才开始反应，必须从用户指针/按键触达的第一毫秒就给出跟手反馈，随后由阻尼物理接管落停。 |
| **Jakub Krehel** | *Interfaces*、`better-motion` | **克制的编排节奏**：微交互收敛在 `150–250ms`；成组入场（Stagger）只服务于阅读视线引导，单步延迟极短且有严格总量封顶，不让用户等动画。 |
| **Maxwell Barvian** | `NumberFlow`（`@number-flow/react`） | **Odometer 位级滚轮 + `tabular-nums`**：数字变化时只滚动真正发生进位/变化的那几位数字，保持小数点与单位锚定不动，兼顾高级感与数据稳定性。 |

### 2.2 和鸣技术栈的原生超能力（零重依赖可行性验证）

经过核查项目依赖清单（`packages/desktop/package.json` 与 `packages/web/package.json`）：
- **运行内核**：Electron `^45.2.1`（内置 **Chromium 156**）
- **前端框架**：React `19.3.1`（实测已原生导出 `ViewTransition` 与 `addTransitionType`）
- **样式引擎**：Tailwind CSS `4.3.3`

这意味着和鸣**完全不需要引入 `framer-motion`（~35–50KB gzip）或任何第三方弹簧运行时**，即可原汁原味使用以下 5 大现代浏览器原生动效引擎：

1. **CSS `linear()` 真实弹簧曲线**：原生在合成线程（Compositor Thread）跑出精确的阻尼谐振子物理轨迹，彻底告别生硬的三次贝塞尔拟合。
2. **React 19 `<ViewTransition>` + 原生 View Transitions API**：结合 `startTransition` 与 `Suspense`，零 `flushSync` 阻塞主线程即可完成 SPA 页面切换与跨视图共享元素形变。
3. **`@starting-style` + `transition-behavior: allow-discrete`**：让 `display: none ↔ block/flex` 与新挂载 DOM 原生拥有进场与退场过渡，支持高频打断。
4. **`interpolate-size: allow-keywords` + `::details-content`**：无需 JS 测量 `scrollHeight` 或 `max-height: 9999px` 黑魔法，纯 CSS 实现 `height: 0 ↔ auto` 的展开与折叠。
5. **Scroll-driven Animations（`animation-timeline: scroll()` + `animation-range`）**：零 `scroll` 事件监听、零主线程回调，120fps 合成线程驱动顶栏分隔线微显、渐变遮罩显隐与长文阅读进度。

---

## 3. 和鸣动效语言体系 3.0（Editorial Ink Motion System）

为匹配和鸣 **「暖纸宣纸 · 松烟墨 · 朱砂点睛」** 的编辑部工具气质，动效语言定义为：**如墨落纸，收放有度（Ink-on-Paper Physics）**。

### 3.1 五大核心设计原则

1. **即时响应（Feedback First）**：指针按下、键盘选中、快捷键触发必须在首帧（`<16ms`）响应；绝不出现“点了没反应、等动画播完才动作”的迟滞。
2. **全程可打断（Always Interruptible）**：所有状态切换（浮层开关、页签滑动、灵动岛形变、折叠面板）优先基于 CSS `transition` 与可控 `Animation` 实例，允许中途任意时刻反向折返。
3. **临界阻尼，拒绝浮夸弹跳（Critically Damped, Zero Slop）**：和鸣是高频生产力工作台，不是娱乐玩具。主物理曲线采用**临界阻尼（$\zeta = 1.0$，零过冲）**或**极微过冲（$\zeta = 0.86$，峰值过冲仅 `0.5%`）**——有纸墨落定的沉稳分量，绝不出现果冻般晃来晃去的廉价弹簧。
4. **高频静默法则（Frequency-Aware Motion）**：
   - **高频操作（100+ 次/天）**：`Ctrl/⌘+K` 命令面板、编辑器光标、键盘焦点环、聊天发送清空 → **`0ms` 瞬启**。
   - **中频交互（10–100 次/天）**：页签切换、按钮按压、悬停菜单、侧栏折叠 → **`90ms–200ms` 极速物理态**。
   - **低频转场（<10 次/天）**：页面切换、全屏模态、启动揭示 → **`220ms–280ms` 空间连续态**。
5. **合成层优先与全局静谧（Compositor-First & Quiet Idle）**：静止状态零无效呼吸；任何超过 `5s` 的循环指示必须克制节拍（`3.2s`）并尊重停止/暂停控制。

### 3.2 与灵动岛及 Editorial Ink 2.5 的对齐约束

- 延续三层平底色规范：动效过程中**不引入大面积高斯模糊（`backdrop-filter`）与赛博霓虹发光**；浮层过渡只动 `opacity`、`transform`、`clip-path` 与细微的 `1px` 描边显隐。
- 与《[灵动岛设计方案 §5.4](../levelup/03-dynamic-island-design.md)》严格同频：应用内松烟墨胶囊展开 `240ms`、收起 `160ms`、内部文本替换错峰 `40ms`，全站共用同一组物理 Token。

---

## 4. 物理曲线与时长 Token 矩阵

建议将当前 `index.css` 中分散的 `@theme`（`--transition-duration-*`）与 `:root`（`--m-*`）收口为**单一真源 `Editorial Ink Motion 3.0`**（保留兼容别名以免破坏现有 500+ 类名）。

### 4.1 真实物理弹簧 `linear()` 曲线（经阻尼谐振子解析求解）

以下曲线已按阻尼谐振子解析解精确采样（在 `t = T` 处平滑归 `1`），可直接用于 Chromium 156 合成线程：

| Token 名称 | 物理参数 | 适用场景 | 精确 CSS `linear()` 采样值 |
|---|---|---|---|
| `--ease-spring-snappy` | 临界阻尼 $\zeta = 1.0$，**0% 过冲** | 默认全站交互（按钮回弹、菜单浮现、面板展开、页签滑动） | `linear(0, 0.0643, 0.1984, 0.3482, 0.4879, 0.6074, 0.7044, 0.7806, 0.839, 0.8829, 0.9155, 0.9394, 0.9568, 0.9693, 0.9783, 0.9847, 0.9893, 0.9925, 0.9948, 0.9964, 1)` |
| `--ease-spring-crisp` | 微阻尼 $\zeta = 0.86$，**仅 0.5% 微过冲** | 灵动岛胶囊形变、Switch 滑块弹拨、徽标气泡落位 | `linear(0, 0.0445, 0.1476, 0.2756, 0.4074, 0.5306, 0.6389, 0.7299, 0.8037, 0.8617, 0.9059, 0.9388, 0.9624, 0.979, 0.9901, 0.9972, 1.0015, 1.0038, 1.0048, 1.005, 1.0047, 1.0041, 1)` |
| `--ease-spring-gentle` | 柔阻尼 $\zeta = 0.92$，**0% 过冲缓停** | 抽屉滑入、大型弹窗落位、整页 View Transition 切换 | `linear(0, 0.0462, 0.151, 0.2786, 0.4077, 0.5268, 0.6305, 0.7173, 0.7877, 0.8433, 0.8864, 0.9191, 0.9435, 0.9613, 0.9742, 0.9832, 0.9895, 0.9938, 0.9966, 0.9984, 1)` |
| `--ease-exit` | 非对称快速收敛 | 所有弹窗、下拉菜单、Banner 退场关闭 | `cubic-bezier(0.32, 0, 0.67, 1)` |
| `--ease-tactile` | 瞬时下沉响应 | 按钮/卡片 `:active` 按压与微交互即时跟随 | `cubic-bezier(0.2, 0.8, 0.2, 1)` |

> **工程提示**：`linear()` 描述的是完整物理阻尼到达稳态的时间分布，因此搭配的时长应取**物理落停时长**（如 `240ms`–`280ms`），前 `120ms` 已完成 ~80% 位移，后半段提供肉眼可感知的“如丝落停”质感，不会显得慢。

### 4.2 时长阶梯、离场加速比与错峰上限

| 级别 Token | 时长 | 离场加速比（Exit / Enter） | 典型应用场景 |
|---|---|---|---|
| `--m-instant` | `0ms` | — | 焦点环 `:focus-visible`、`Ctrl+K` 命令面板开启、键盘列表光标上下移动 |
| `--m-press` | `90ms` | `1 : 1` | 按钮/卡片 `:active` 下沉 `scale(0.97)`、Switch 滑块形变 |
| `--m-out` | `120ms` | **离场 = 0.75× 入场** | 悬停移出、气泡/菜单关闭、横幅/思考块收起 |
| `--m-in` | `150ms` | — | 悬停显隐（`.ui-reveal`）、行内操作出现、代码块高亮换色、连接下划线 |
| `--m-panel` | `200ms` | 关闭用 `140ms` | `MenuPopover`、`NotificationCenter`、`ContextMenu`、折叠内容展开 |
| `--m-morph` | `240ms` | 收起用 `160ms`（`0.67×`） | FLIP 页签指示条 `.m-tab-ind`、灵动岛形状形变、数字滚轮换位 |
| `--m-dialog` | `260ms` | 关闭用 `160ms`（`0.62×`） | `Dialog`、`ToolApprovalModal`、`ImageLightbox`、React `<ViewTransition>` 页面交叉切换 |
| `--m-cycle` | `3.2s` | — | `.rta-live-dot`、`.ui-live-dot` 呼吸节拍（全站唯一循环基准） |

**错峰编排（Stagger）硬上限**：
- 单项间隔 `--m-stagger-step: 22ms`（`index` 上限钳制在 `0..5`，即 `calc(min(var(--i, 0), 5) * 22ms)`）。
- 整组总延迟封顶 **`≤ 110ms`**，超过第 6 项的列表条目同时入场，严禁出现瀑布式“排队半秒才显示完”的延迟感。

---

## 5. 和鸣 10 大高频交互场景动效升级详案

### 场景 1：SPA 页面切换（`App.tsx` + `<ViewTransition>`）
- **现状痛点**：`App.tsx` 中 `currentPage`（`home` / `team` / `chat` / `model` / `vault` / `plugins` / `settings`）切换时直接替换视图，无空间过渡。
- **升级方案**：
  - 在 `useUiStore.setPage` / `openConversation` 触发处使用 React 19.3.1 原生 **`startTransition`**，并用 **`<ViewTransition>`** 包裹 `App.tsx` 中的 `<main>` 内容槽（`TopBar` 与 `Sidebar` 保持静止不参与快照，形成“外壳稳固、画布换页”的桌面端质感）。
  - 通过 `addTransitionType("nav-forward" | "nav-tab")` 区分导航语义：主导航切页采用极轻的 **`220ms` Crossfade + `4px` 纵向微落位**（旧页 `opacity: 1→0`，新页 `opacity: 0→1` + `translateY(4px→0)`）；若带 `Suspense` 懒加载页面，避免整页白屏闪烁。
  - **禁止过度位移**：切页绝不做 `100vw` 左右整屏滑入（桌面宽屏下视觉晕眩感极强）。

### 场景 2：侧栏与工作区折叠（`Sidebar.tsx` / `ConversationRail.tsx`）
- **现状痛点**：侧栏 `w-[52px]` ↔ `w-[268px]` 瞬时切换略显生硬；工作区折叠组 `renderGroup` 用 `{expanded ? ... : null}` 瞬时出现/消失。
- **升级方案**：
  - **侧栏外框坚守不动画 `width` 底线**（延续 `UPG-CHAT-MOTION-010` 纪律，避免 `ChatPage` 文本区每帧折行重排），但为切换后的新内容区（`CollapsedNav` / 展开列表）挂载 `140ms` 轻微透明度渐入，并在收起/展开图标按钮上做 **`180°` 门扇微旋 + `scale(0.94)` 按压回执**，消除“卡顿闪烁”错觉。
  - **工作区分组折叠**：将 `renderGroup` 改为基于原生 `<details>` + `::details-content`（或 CSS Grid `0fr ↔ 1fr` + `interpolate-size: allow-keywords`），配合 `ChevronIcon` 的 `--ease-spring-snappy` `90°` 旋转（`200ms` 展开 / `140ms` 收起），列表项开合如纸页舒展。

### 场景 3：会话页签与灵动岛形变（`OrchestrationBar.tsx` + 灵动岛）
- **现状痛点**：`TabIndicator.tsx` 目前使用 `cubic-bezier(0.65, 0, 0.35, 1)`，起步略慢；灵动岛设计需与顶栏节奏统一。
- **升级方案**：
  - 将 `.m-tab-ind`（下划线与药丸滑块）升级为 **`240ms var(--ease-spring-crisp)`**，起步立刻跟手、末尾微收；同时在 `TabIndicator` 中补全 `ResizeObserver` 监听，防止窗口缩放或字号变更后指示条偏移。
  - **灵动岛双态/四态形变**：严格执行《[灵动岛设计方案 §5.4](../levelup/03-dynamic-island-design.md)》——使用 WAAPI FLIP（`element.animate` 动画化 `transform` 与 `border-radius`）驱动 `Dormant ↔ Compact ↔ Expanded` 形变，内部文字采用 **`40ms` 错峰交叉淡显**（旧内容 `80ms` 退场，新内容 `140ms` 淡入 + `filter: blur(2px) → 0`），并始终保持可打断句柄 `currentAnim.cancel()`。

### 场景 4：弹窗 / 菜单 / HITL 审批 Origin-Aware 浮现与退场
- **现状痛点**：`Dialog.tsx`、`ToolApprovalModal.tsx`、`MenuPopover.tsx`、`NotificationCenter.tsx` 只有入场、没有退场；`MenuPopover` 向上弹出时 `transform-origin` 仍错误锚在 `top left`。
- **升级方案**：
  - **修正 Origin-Aware**：`MenuPopover` 根据 `placement` (`"up" | "down"`) 与 `align` (`"start" | "end"`) 自动注入对应的 `transform-origin`（`bottom left` / `bottom right` / `top left` / `top right`），初始缩放取 **`scale(0.95)`** + `4px` 朝向触发器的位移（严禁 `scale(0)`）。
  - **纯 CSS 进退场（`@starting-style` + `allow-discrete`）**：重构弹窗与非模态浮层显隐逻辑（或封装 `<AnimatedPresence>` / 原生 `<dialog>`/`popover`），入场 `240ms var(--ease-spring-snappy)`，退场 **`150ms var(--ease-exit)`**（先缩放回 `0.97` 并淡出，最后帧再置 `display: none`），实现**全程可打断**的丝滑开合。
  - **HITL 安全焦点守卫**：`ToolApprovalModal` 打开动画期间不延迟 `initialFocusRef`（`denyRef` 立即获焦），确保键盘安全拦截零延时。
  - **`CommandPalette.tsx` 保持 `0ms`**：高频 `Ctrl+K` 面板继续保持无位移/无缩放瞬启（仅背景 `--scrim` 可选 `60ms` 极快显影）。

### 场景 5：AI 流式文本与思考 / 工具块展开（`AgentStreamBubble.tsx` + `MarkdownMessage.tsx`）
- **现状痛点**：SSE 分片到达不均导致跳字；`ReasoningBlock` / `MessageProcess` / `ToolTraceGroup` 展开收起瞬间推挤消息流；思考进行中只有静态文本。
- **升级方案**：
  - **流式文本平滑缓冲（rAF Pacing）**：在 `AgentStreamBubble` 接入轻量 `useSmoothStream` 缓冲层，把突发到达的 SSE 文本按帧均匀释放（如每帧 2–4 字符，积压超过阈值自动加速追赶，流结束立即 flush），消除卡顿跳字。
  - **末段柔和显现（不破 Markdown）**：仅对 `.markdown-body.is-streaming` 中最新增长的文本节点或行尾段应用极轻的 `opacity: 0.45 → 1`（`120ms`）微显，**禁止给每个词包 `<span>` 并持久挂载动画**（长对话会产生数千 DOM 节点导致严重卡顿）；同时确保 `.markdown-body` 启用 `contain: layout style` 隔离局部重排。
  - **思考状态扫光（Thinking Shimmer）**：替代静态 `· 进行中`，对「思考过程 · 正在推理」文字施加低对比度 CSS 渐变文字扫光（`background-clip: text`，周期 `2.4s`，仅亮暗 15% 反差，无霓虹色）。
  - **思考/工具块零跳动收起**：将 `ReasoningBlock` 与 `MessageProcess` 改造为原生 `<details>` + `interpolate-size: allow-keywords` + `::details-content` 平滑过渡（`200ms` 展开 / `140ms` 收起），当流式结束自动折叠思考区时，下方回答平滑上移而非瞬间跳位。

### 场景 6：实时数字滚动（`Stat.tsx`、`OrchestrationBar.tsx`、`TurnProgressLine.tsx`、`ContextMeter.tsx`）
- **现状痛点**：`.ui-counter` 仅首次入场动画；工具次数、轮次、耗时秒数、上下文百分比变化时生硬闪换。
- **升级方案**：
  - 引入零重依赖的自研 **`<RollingNumber>`** 组件（设计理念对标 `NumberFlow`）：基于 `Intl.NumberFormat` 拆分为数字位与分隔符，全量强制 `font-variant-numeric: tabular-nums`。
  - **仅变化位滚动**：如 `19 → 20` 仅个位与十位滚轮顺滑上滚 `220ms var(--ease-spring-snappy)`，未变位与中文单位（「个工具调用」「秒」）纹丝不动，零横向抖动。
  - **高频秒表节制**：`TurnProgressLine` 的秒表每 `1000ms` 步进时采用 `140ms` 轻快位滚，不干扰用户阅读上方正文。

### 场景 7：按钮 / 开关 / 卡片触感反馈（`Button.tsx`、`Switch.tsx`、`HomePage.tsx`）
- **现状痛点**：`.ui-btn` 与 `.ui-card-interactive` 的 `:active` 已有 `90ms` 下沉，但 `.ui-btn` 仅缩放到 `0.98`，在桌面大屏上反馈略弱；`Switch.tsx` 滑块仅用普通 `duration-fast` 线性位移。
- **升级方案**：
  - **按钮触感强化**：`.ui-btn:active:not(:disabled)` 调整为 `transform: scale(0.97)`（`90ms var(--ease-tactile)`），松手回弹采用 `180ms var(--ease-spring-snappy)`，兼顾清脆与回弹手感。
  - **开关物理挤压与回弹**：`Switch.tsx` 滑块保留 `active:scale-x-125` 挤压感，位移动画升级为 `240ms var(--ease-spring-crisp)`，拨动时呈现轻微而高级的机械拨片弹性。
  - **卡片克制抬升**：`.ui-card-interactive` / `.plugin-card--interactive` 仅在精细指针悬停时做 `-2px` 抬升 + `--hover-shadow`，静止态继续保持零阴影纯发丝描边。

### 场景 8：列表增删、横幅堆叠与撤回（`ComposerBanner.tsx`、`TurnUndoBar.tsx`、`TeamBoardPage.tsx`）
- **现状痛点**：`ChatPageRuntime.tsx` 中 `TurnUndoBar`、`ResumeBar`、`TodoPanel`、`ContextMeter` 等出现与关闭时直接硬插硬拔，上方消息区突然下沉/上跳。
- **升级方案**：
  - 为 `ComposerBanner` 与 `TurnUndoBar` 包裹统一的高度+透明度折叠容器（`interpolate-size: allow-keywords` + `@starting-style`），出现时 `180ms` 从 `height: 0, opacity: 0, translateY(4px)` 柔和撑开；点击「保留 / 关闭」时先 `120ms` 淡出并同步塌缩高度，消息列表平滑下沉承接。
  - **看板拖拽与列表操作**：`TeamBoardPage` 中的卡片移动结合 `ui-drag-card`（拖拽态 `scale(1.02)` + `--shadow-overlay`）与落位后的轻 FLIP 归位（`200ms var(--ease-spring-snappy)`）；会话列表删行先做 `140ms` 高度塌缩后再移出 DOM。

### 场景 9：滚动边缘微交互（`ChatPageRuntime.tsx`、`PageShell.tsx`、`ConversationRail.tsx`）
- **现状痛点**：所有滚动容器均靠一条静止的 `border-b border-line-soft` 隔离顶栏与正文，未滚动时略显死板，滚动时又缺乏层次感。
- **升级方案**：
  - **Scroll-driven 顶部分隔线**：利用 Chromium 原生 **`animation-timeline: scroll(nearest block)` + `animation-range: 0px 32px`**，让 `PageShell` 页头与 `OrchestrationBar` 底部的阴影/描边深度从 `0` 随滚平滑渐显到 `--c-border` / 轻阴影，回到顶部则完全融入宣纸底色，**零 JS 滚动监听开销**。
  - **底部悬浮输入区柔化遮罩**：`ChatPageRuntime` 消息区底端与 `.ui-composer-shell` 之间增加由 `--surface`（或 `--g-main`）向透明过渡的 `24px` 柔化渐变遮罩（仅作遮罩不违背大面积平底色原则），配合「新消息」回底浮条 `.ui-lift` 随滚出现/隐去。
  - **长对话/知识库阅读进度微线**：在 `KnowledgePage` 预览或长回答轨迹顶部预留 `1.5px` 朱砂/墨色细线，直接绑定 `animation-timeline: scroll()` + `scaleX(0→1)` 实时反映阅读进度。

### 场景 10：Toast / 通知沉降与堆叠（`NotificationCenter.tsx` & 轻提醒）
- **现状痛点**：`NotificationCenter.tsx` 展开面板无任何入退场动画；未读角标数字跳变生硬；通知列表项删除时直接消失。
- **升级方案**：
  - **通知中心浮层**：挂接 `origin-top-right` + `@starting-style` 进退场（`200ms var(--ease-spring-snappy)` 入，`140ms var(--ease-exit)` 出），点击通知条目跳转前先平滑收起面板。
  - **Sonner 式叠卡通知栈（配合全局轻提示与《灵动岛设计方案》互斥去重）**：新提醒采用 CSS `transition: transform 320ms var(--ease-spring-snappy), opacity 200ms` 堆叠（前 3 条可见，后卡按索引递增 `translateY` 与微缩 `scale(1 - index * 0.04)`）；鼠标悬停自动展开间距（`interruptible`）；超时后沉降进 `NotificationCenter` 或交由灵动岛收口。

---

## 6. 零重依赖现代 CSS / WAAPI / React 19 可复用配方

以下所有代码均针对 **`D:\Heming\packages\web`（Electron 45 / Chromium 156 + React 19.3.1 + Tailwind v4）** 编写，开箱即用。

### 配方 1：Editorial Ink Motion 3.0 核心 CSS Token 与现代原语（`index.css` 增量提案）

```css
/* ══ 1. 单一真源物理动效 Token（Editorial Ink Motion 3.0） ══════════════════ */
:root {
  interpolate-size: allow-keywords; /* Chromium 129+ 原生允许 height: 0 <-> auto 插值 */

  /* 物理曲线（精确阻尼谐振子采样） */
  --ease-spring-snappy: linear(
    0, 0.0643, 0.1984, 0.3482, 0.4879, 0.6074, 0.7044, 0.7806, 0.839,
    0.8829, 0.9155, 0.9394, 0.9568, 0.9693, 0.9783, 0.9847, 0.9893,
    0.9925, 0.9948, 0.9964, 1
  ); /* zeta=1.0 临界阻尼 · 零回弹 */

  --ease-spring-crisp: linear(
    0, 0.0445, 0.1476, 0.2756, 0.4074, 0.5306, 0.6389, 0.7299, 0.8037,
    0.8617, 0.9059, 0.9388, 0.9624, 0.979, 0.9901, 0.9972, 1.0015,
    1.0038, 1.0048, 1.005, 1.0047, 1.0041, 1
  ); /* zeta=0.86 · 极微 0.5% 质感落停 */

  --ease-spring-gentle: linear(
    0, 0.0462, 0.151, 0.2786, 0.4077, 0.5268, 0.6305, 0.7173, 0.7877,
    0.8433, 0.8864, 0.9191, 0.9435, 0.9613, 0.9742, 0.9832, 0.9895,
    0.9938, 0.9966, 0.9984, 1
  ); /* zeta=0.92 · 大面板/页面过渡 */

  --ease-exit: cubic-bezier(0.32, 0, 0.67, 1);
  --ease-tactile: cubic-bezier(0.2, 0.8, 0.2, 1);

  /* 统一时长阶梯 */
  --m-press: 90ms;
  --m-out: 120ms;
  --m-in: 150ms;
  --m-panel: 200ms;
  --m-morph: 240ms;
  --m-dialog: 260ms;
  --m-exit: 150ms;
  --m-stagger-step: 22ms;
  --m-cycle: 3.2s;
}

/* ══ 2. @starting-style + allow-discrete 可打断浮层（菜单 / 通知 / 弹窗） ══ */
.ui-popover-motion {
  opacity: 0;
  transform: var(--popover-from, translateY(4px) scale(0.95));
  transition:
    opacity var(--m-exit) var(--ease-exit),
    transform var(--m-exit) var(--ease-exit),
    display var(--m-exit) allow-discrete,
    overlay var(--m-exit) allow-discrete;
}

.ui-popover-motion[data-state="open"] {
  display: block;
  opacity: 1;
  transform: translateY(0) scale(1);
  transition:
    opacity var(--m-panel) var(--ease-spring-snappy),
    transform var(--m-panel) var(--ease-spring-snappy),
    display var(--m-panel) allow-discrete,
    overlay var(--m-panel) allow-discrete;
}

@starting-style {
  .ui-popover-motion[data-state="open"] {
    opacity: 0;
    transform: var(--popover-from, translateY(4px) scale(0.95));
  }
}

/* Origin-Aware 锚点变量（由 MenuPopover placement + align 注入） */
.ui-origin-tl { transform-origin: top left; --popover-from: translateY(-4px) scale(0.95); }
.ui-origin-tr { transform-origin: top right; --popover-from: translateY(-4px) scale(0.95); }
.ui-origin-bl { transform-origin: bottom left; --popover-from: translateY(4px) scale(0.95); }
.ui-origin-br { transform-origin: bottom right; --popover-from: translateY(4px) scale(0.95); }

/* ══ 3. 纯 CSS 原生 <details> 丝滑折叠（思考块 / 工具轨迹 / 工作区组） ══════ */
.ui-accordion::details-content {
  block-size: 0;
  opacity: 0;
  overflow: clip;
  transition:
    block-size var(--m-out) var(--ease-exit),
    opacity var(--m-out) var(--ease-exit),
    content-visibility var(--m-out) allow-discrete;
}

.ui-accordion[open]::details-content {
  block-size: auto;
  opacity: 1;
  transition:
    block-size var(--m-panel) var(--ease-spring-snappy),
    opacity var(--m-in) var(--ease-spring-snappy),
    content-visibility var(--m-panel) allow-discrete;
}

/* ══ 4. 思考过程扫光（克制低反差 Shimmer） ══════════════════════════════════ */
.ui-thinking-shimmer {
  background: linear-gradient(
    90deg,
    var(--muted) 0%,
    var(--muted) 38%,
    var(--ink) 50%,
    var(--muted) 62%,
    var(--muted) 100%
  );
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ui-text-shimmer 2.4s linear infinite;
}

@keyframes ui-text-shimmer {
  0% { background-position: 120% 0; }
  100% { background-position: -100% 0; }
}

/* ══ 5. Scroll-driven 滚动边缘微显分隔线（零 JS 监听） ═════════════════════ */
@supports (animation-timeline: scroll()) {
  .ui-scroll-header-line {
    position: sticky;
    top: 0;
    z-index: 20;
    box-shadow: 0 1px 0 0 transparent;
    animation: ui-header-scroll-edge linear both;
    animation-timeline: scroll(nearest block);
    animation-range: 0px 28px;
  }

  @keyframes ui-header-scroll-edge {
    from { box-shadow: 0 1px 0 0 transparent; }
    to { box-shadow: 0 1px 0 0 var(--c-border), 0 6px 16px -12px rgb(0 0 0 / 0.12); }
  }
}
```

### 配方 2：React 19.3 原生 `<ViewTransition>` 页面级平滑切换

利用 `@heming/web` 已内置的 React `19.3.1` 原生 `ViewTransition` 符号，无需手写易阻塞的 `flushSync`：

```tsx
// 配合 CSS ::view-transition-old(page-stage) / ::view-transition-new(page-stage)
import { ViewTransition, startTransition, useCallback } from "react";
import { useUiStore, type Page } from "../store/ui.js";

/** 将切页更新包裹进 React 19 Transition，驱动 <ViewTransition> 快照过渡 */
export function usePageTransition() {
  const setPage = useUiStore((s) => s.setPage);
  return useCallback(
    (next: Page) => {
      startTransition(() => {
        setPage(next);
      });
    },
    [setPage],
  );
}

// 在 App.tsx <main> 内容槽中包裹：
// <ViewTransition name="page-stage">
//   <Suspense fallback={<PageFallback />}>{view}</Suspense>
// </ViewTransition>
```

配套的 View Transition CSS（控制为极克制的 `220ms` 淡入微落位）：

```css
::view-transition-old(page-stage) {
  animation: ui-vt-out 130ms var(--ease-exit) both;
}
::view-transition-new(page-stage) {
  animation: ui-vt-in 220ms var(--ease-spring-gentle) both;
}
@keyframes ui-vt-out {
  to { opacity: 0; transform: translateY(-2px); }
}
@keyframes ui-vt-in {
  from { opacity: 0; transform: translateY(4px); }
}
```

### 配方 3：可打断 WAAPI FLIP Hook（专治灵动岛/卡片状态形变）

解决“快速连续触发切换时旧动画未结束导致尺寸跳变”的痛点：

```ts
import { useLayoutEffect, useRef } from "react";

/**
 * 可打断 WAAPI FLIP：记录上一次渲染的几何边界，并在 DOM 变更后用
 * Web Animations API 仅动画 transform（invert -> play），支持随时取消接力。
 */
export function useInterruptibleFlip<T extends HTMLElement>(depsKey: string) {
  const ref = useRef<T | null>(null);
  const prevRectRef = useRef<DOMRect | null>(null);
  const animRef = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      prevRectRef.current = el.getBoundingClientRect();
      return;
    }

    const nextRect = el.getBoundingClientRect();
    const prevRect = prevRectRef.current;
    prevRectRef.current = nextRect;

    if (!prevRect || (prevRect.width === 0 && prevRect.height === 0)) return;
    const dx = prevRect.left - nextRect.left;
    const dy = prevRect.top - nextRect.top;
    const sx = prevRect.width / Math.max(nextRect.width, 1);
    const sy = prevRect.height / Math.max(nextRect.height, 1);
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) {
      return;
    }

    // 中断未完成的旧动画，直接从当前视觉态平滑过渡到新目标态
    animRef.current?.cancel();
    animRef.current = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        { transform: "translate(0px, 0px) scale(1, 1)" },
      ],
      {
        duration: 240,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)", // 也可传 linear(...) 字符串
      },
    );
  }, [depsKey]);

  return ref;
}
```

### 配方 4：AI 流式文本平滑缓冲 Hook（`useSmoothStream`）

在保留 `MarkdownMessage.tsx` 的 `MarkdownChunk` 块级冻结优化的前提下，把网络分片的突发性抹平为 `60fps` 稳定流速：

```ts
import { useEffect, useRef, useState } from "react";

/**
 * 将不均匀到达的 SSE 流式全文平滑释放到 UI：
 * - streaming=false 时零延迟直接返回全量 text，保证落定瞬间无拖尾；
 * - 积压队列较长时自动按比例放大每帧步长（catch-up），绝不滞后用户阅读。
 */
export function useSmoothStream(text: string, streaming: boolean): string {
  const [rendered, setRendered] = useState(text);
  const targetRef = useRef(text);
  const shownLenRef = useRef(text.length);

  targetRef.current = text;

  useEffect(() => {
    if (!streaming) {
      shownLenRef.current = text.length;
      setRendered(text);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shownLenRef.current = text.length;
      setRendered(text);
      return;
    }

    let raf = 0;
    const step = () => {
      const target = targetRef.current;
      const backlog = target.length - shownLenRef.current;
      if (backlog > 0) {
        // 动态追赶：积压少时每次 2 字符平滑吐字，积压多时加速追上（约 15 帧内消化）
        const stride = backlog > 60 ? Math.ceil(backlog / 12) : backlog > 18 ? 4 : 2;
        shownLenRef.current = Math.min(target.length, shownLenRef.current + stride);
        setRendered(target.slice(0, shownLenRef.current));
      }
      if (shownLenRef.current < target.length || streaming) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [streaming, text]);

  return streaming ? rendered : text;
}
```

### 配方 5：零重依赖数字位级滚轮组件（`RollingNumber`）

无需安装外部包，以 `Intl.NumberFormat` + `tabular-nums` + CSS `translateY` 实现“仅变化位滚动”：

```tsx
import { useMemo } from "react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function RollingNumber({
  value,
  format,
  className = "",
}: {
  value: number;
  format?: Intl.NumberFormatOptions;
  className?: string;
}) {
  const formatted = useMemo(
    () => new Intl.NumberFormat("zh-CN", format).format(value),
    [value, format],
  );
  const chars = Array.from(formatted);

  return (
    <span
      className={`inline-flex items-baseline tabular-nums ${className}`}
      aria-label={formatted}
    >
      <span aria-hidden="true" className="inline-flex">
        {chars.map((ch, idx) => {
          const digit = ch >= "0" && ch <= "9" ? Number(ch) : -1;
          // 从右向左索引（个位=0），避免千分位增位时右侧各位发生错误串位
          const key = `pos-${chars.length - 1 - idx}`;
          if (digit < 0) {
            return (
              <span key={key} className="inline-block">
                {ch}
              </span>
            );
          }
          return (
            <span
              key={key}
              className="relative inline-block h-[1.15em] overflow-hidden leading-[1.15em]"
            >
              <span
                className="flex flex-col transition-transform duration-[220ms] motion-reduce:transition-none"
                style={{
                  transitionTimingFunction: "var(--ease-spring-snappy)",
                  transform: `translateY(${-digit * 10}%)`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.15em] leading-[1.15em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
```

---

## 7. 性能预算与无障碍红线

### 7.1 合成层与渲染性能红线

1. **属性白名单**：常驻微交互与悬浮动效只允许动画 **`transform`、`opacity`、`clip-path`、`background-position`**（仅扫光）与 **`box-shadow`（仅焦点/静默边缘）**；禁止对长列表容器动画 `width`、`margin`、`top/left`。
2. **`interpolate-size` 使用边界**：`block-size: 0 ↔ auto` 的固有尺寸插值仅允许用于**用户点击触发或单次低频自动折叠**的小范围折叠块（如 `ReasoningBlock`、`ComposerBanner`、`ui-accordion`），并必须搭配 `overflow: clip`（比 `hidden` 少一次滚动容器创建开销）与 `contain: layout style`，严禁用于 `Sidebar` 整栏宽度缩放或数百行同时展开。
3. **`will-change` 按需克制**：禁止全局或给所有卡片预先挂 `will-change: transform`（会导致 Electron 渲染进程显存暴涨和字体亚像素发虚）；仅在交互按下或 WAAPI 动画期间由浏览器自动提升合成层。
4. **高频流式帧预算**：`useSmoothStream` 与 `TurnProgressLine` 的重绘隔离在局部叶子组件内（继承 `ChatPageRuntime.tsx` 中 `StreamTail` 的隔离架构），禁止触发消息列表父容器重渲染；单帧 JS 耗时控制在 **`< 4ms`**（保证 120Hz 高刷屏 `8.33ms` 帧预算）。

### 7.2 `prefers-reduced-motion: reduce` 完整四级降级矩阵

在 `index.css` 末尾统一声明全站无障碍降级规则，确保开启「减少动态效果」的用户获得**清晰、瞬时、零眩晕**的体验：

| 动效类别 | 标准模式 | `prefers-reduced-motion: reduce` 降级策略 |
|---|---|---|
| **位移 / 缩放 / 形变 / 页面切换**（`::view-transition-*`、`.ui-btn:active`、`.ui-card-interactive`、FLIP 指示条） | `90ms–260ms` 物理弹簧位移动画 | **瞬时到位（`transition: none !important; animation: none !important; transform: none !important`）**，保留颜色/描边切换以维持状态反馈。 |
| **浮层与折叠面板**（`.ui-popover-motion`、`.ui-accordion`） | 位移 + 高度展开 + 缩放 | 剥离全部 `transform` 与 `block-size` 动画，仅保留极轻的 **`100ms` 纯 `opacity` 淡入淡出**（或瞬切），不造成视觉闪烁。 |
| **流式平滑与数字滚轮**（`useSmoothStream`、`RollingNumber`） | `rAF` 逐帧吐字 + `220ms` 滚轮 | Hook 检测到 `matchMedia("(prefers-reduced-motion: reduce)")` 时**直接跳过缓冲与滚轮位移**，实时呈送最新文本与数值。 |
| **循环指示器与扫光**（`.ui-live-dot`、`.ui-spin`、`.ui-thinking-shimmer`、`.ui-caret`） | `1s–3.2s` 周期呼吸/扫光/旋转 | **完全静止**：`.ui-thinking-shimmer` 回落为实色 `color: var(--muted)`；`.ui-caret` 与 `.ui-live-dot` 常亮展示；`.ui-spin` 保持静态四分之三圆环提示。 |
