# 和鸣（Heming）灵动岛（Dynamic Island）视觉与工程设计方案

> **文档定位**：本文档为和鸣（`D:\Heming`）灵动岛专题的端到端视觉、交互与工程落地蓝图，面向 `packages/web` 与 `packages/desktop` 工程师直接交付开发。
> **核心理念**：以「**松烟墨点 · 朱砂轻脉**」融入和鸣既有的 **Editorial Ink 2.5（宣纸浅色 / 端砚深色 + 极简外壳）** 体系——**平时如砚边一点墨，有事则化岛而鸣，事毕归于静谧**。不做炫技式跑马灯，只解决高频真实痛点。

---

## 目录

1. [现状盘点与架构契合度评估](#1-现状盘点与架构契合度评估)
2. [业界标杆调研与设计准则提炼](#2-业界标杆调研与设计准则提炼)
3. [定位与双形态协同策略](#3-定位与双形态协同策略)
4. [核心实用场景、四态状态机与优先级仲裁](#4-核心实用场景四态状态机与优先级仲裁)
5. [视觉、材质与动效规格（Editorial Ink 2.5 融合）](#5-视觉材质与动效规格editorial-ink-25-融合)
6. [结构化视觉线框图（ASCII）](#6-结构化视觉线框图ascii)
7. [工程落地架构（Web + Electron）](#7-工程落地架构web--electron)
8. [防打扰克制原则与无障碍规范](#8-防打扰克制原则与无障碍规范)
9. [分阶段实施计划与验收标准](#9-分阶段实施计划与验收标准)

---

## 1. 现状盘点与架构契合度评估

### 1.1 Web 端外壳与状态基础设施（`packages/web/src/`）

通过盘点现有源码，和鸣已完成 Editorial Ink 2.5 视觉升级（见 `docs/visual-upgrade-prototype/IMPLEMENTATION-REPORT.md`），其外壳高度克制，且大量高频状态已具备干净的数据源，但**展示出口分散**：

| 维度 | 现状实现与真实路径 | 痛点与灵动岛切入价值 |
|---|---|---|
| **全局顶栏** | `components/TopBar.tsx` + `index.css`（`.desktop-titlebar`，高 `40px`）。左侧仅 `Wordmark` 回主页，右侧为 `topbar-actions`（收起侧栏、命令面板、快捷键、`NotificationCenter`），桌面端自动通过 `env(titlebar-area-width)` 让开右侧窗口控件。 | **顶栏正中目前为完全留白的可拖拽带**，是应用内灵动岛天然的物理锚点，零遮挡内容区、无需新增行高。 |
| **会话编排与横幅堆叠** | `components/chat/OrchestrationBar.tsx`（会话标题 + 工具/后台任务 `.ui-chip` + 对话/轨迹/上下文 FLIP 页签）；输入区上方通过 `components/chat/ComposerBanner.tsx` 堆叠 `TurnUndoBar`、`SubagentRuns`、`PlanReadyBar`、`JobReadyBar`、`RoundLimitHint`、`GoalBar`、`ResumeBar`，另加 `ContextMeter`。 | **离开会话页即失明**：用户在团队页、模型页或知识库页时，完全感知不到主对话/子代理何时跑完、卡在哪一轮或待审批。会话页内多条横幅同时出现时也会挤压消息视口。 |
| **HITL 人工审批** | `store/hitl.ts`（`useHitlStore` 单槽队列 `pending` + FIFO `queue`）+ `components/ToolApprovalModal.tsx` + `lib/hitl/preview.ts`（`buildChangePreview`）+ `lib/fileEdit/patchPreview.ts`（`buildPatchPreview`）。 | 目前强依赖全屏遮罩模态框 `ConfirmDialog`：当用户切去外部 IDE/浏览器查资料时，后台智能体卡在 `tool-call` 阻塞等待，用户仅靠系统通知无法看清 diff 摘要并直接放行/拒绝。 |
| **任务与流式脉搏** | `lib/agentRuntime/turnProgress.ts`（`TurnProgress`：真实轮次 `round`、阶段 `phase`、当前工具 `tool`、工具耗时）、`lib/agentRuntime/subagentRuns.ts`（并行子代理）、`lib/agentRuntime/subagentJobs.ts`（后台排队上限 5）、`RunningTurnBadge.tsx`、`PendingJobBadge.tsx`。 | 侧栏仅以小圆圈或「结论」徽标弱提示，用户无法在任意页面/外部应用中一眼确认「当前工具卡在 `shell_run` 还是正常流式推进中」。 |
| **上下文与模型切换** | `lib/agentContext/contextMeter.ts`（`quiet` <30% 或 <1500 tokens；`warn` ≥80% 提示 `/compact`；`full` ≥100%）、`components/ModelSwitcher.tsx`、`store/llm.ts`。 | `ContextMeter` 仅在对话页输入区右下角渲染一行小字；模型限流或长任务需切模型时，需点开弹窗操作。 |
| **通知与团队动态** | `store/notifications.ts`（`task \| approval \| staff \| automation \| memory \| workflow`）、`components/NotificationCenter.tsx`、`lib/team/myTaskBadge.ts`（`assigned` / `claimable`）、`lib/team/digest.ts`（含 `reviewState === "pending"` 待验收等状态）。 | 通知中心是「点击才打开的静态历史箱」，缺少即时高信噪比动态触达；团队被派活、待验收、被打回目前缺少非阻塞的实时轻提醒出口。 |
| **视觉与动效约束** | `lib/tokens.ts` + `index.css`：**三层平底色**（宣纸 `#f7f6f2`/`#efede7`/`#141517`，端砚 `#111214`/`#1a1c20`/`#0b0c0e`），至多一个反相暗区 `--g-dark`；朱砂印 `#a63d2e`/`#e0785f` 全屏预算 `<3%`；静止态零模糊阴影（仅 1px 描边 `--c-border`）；非对称零回弹曲线 `--m-ease-enter: cubic-bezier(0.22,1,0.36,1)`；循环节拍 `--m-cycle: 3.2s`（`>5s` 必须可暂停）；未引入 `framer-motion`。 | **重要美学红线**：和鸣明确禁止大面积渐变、禁用紫/粉色相（OKLCH 270°–330°）与常规界面磨砂玻璃滥用。灵动岛必须原生使用**松烟墨反相地面（`--g-dark`）+ 朱砂点缀 + 1px 顶部内高光**，而非赛博霓虹或浮夸毛玻璃。 |

### 1.2 Desktop 端窗口与悬浮能力（`packages/desktop/`）

和鸣 Electron 桌面端（Electron `^45.2.1`）已具备成熟的多窗口、安全沙箱与透明悬浮基础设施，**无需从零造轮子**：

| 模块 | 现有基础 | 对桌面独立灵动岛的复用价值 |
|---|---|---|
| `title-bar.js` | `TITLE_BAR_HEIGHT = 40`，Win/Linux 用 `titleBarStyle: "hidden"` + `titleBarOverlay` 保留原生窗口控件；macOS 用 `trafficLightPosition: { x: 14, y: 14 }`。 | 应用内岛高度严格控制在 `28px–30px` 嵌于 `40px` 顶栏；macOS 避让左上红绿灯、Windows 避让右上控件区。 |
| `main.js` | 定义 `TRUSTED_CHANNELS` 来源白名单（fail-closed）；`quickAskWindow` 已有 `alwaysOnTop: true`、`skipTaskbar: true`、`globalShortcut` 唤醒经验；主窗加载 `app://heming/index.html`、`sandbox: true`、`contextIsolation: true`。 | 新增独立悬浮岛通道必须纳入最小权限隔离，不破坏 `TRUSTED_CHANNELS` 安全边界。 |
| `plugin-host.js` & `plugin-window.js` | 已验证过透明悬浮窗（旧桌宠演化）：默认点击穿透 `setIgnoreMouseEvents(true, { forward: true })`、按屏幕光标差拖拽、边缘吸附（`SNAP_PX = 12`）、钳制防丢、多屏工作区重算、隐藏时切 `backgroundThrottling`。 | **可直接借鉴为桌面级独立悬浮灵动岛（形态 B）的窗口管理原语**，避开 Electron 透明穿透与多屏坐标坑。 |
| `widget-preload.js` | 通过独立 preload + 最小白名单桥实现「结构上零文件/密钥/MCP 暴露」。 | 悬浮岛窗口同样采用独立 `island-preload.js`，HITL 裁决只发送 `decision intent` 回主进程中转，绝不暴露文件/密钥桥。 |
| `notify-bridge.js` | `registerNotifyIpc` 已检查 `getFocusedWindow()` 与 `mainWindow.isFocused()` 来决定是否发系统通知。 | 当灵动岛开启且处于工作状态时，可与系统通知互斥去重，避免「灵动岛刚提醒完又弹 Windows 系统横幅」。 |

---

## 2. 业界标杆调研与设计准则提炼

结合 Apple Dynamic Island HIG、macOS 桌面灵动岛标杆（NotchNook、Alcove、DynamicLake、Boring.Notch）以及桌面 AI HUD（Raycast AI Pill、Electron Overlay 最佳实践）的调研，提炼出适配和鸣的 6 条核心准则：

1. **四态渐进信息密度（Apple HIG + 桌面扩展）**
   - 继承 Apple Live Activities 的 **Minimal / Compact / Expanded** 分级，并增加桌面端必需的 **Dormant（休眠态）**。
   - **Compact 态双槽一体原则**：Leading（左槽）放身份/状态脉搏，Trailing（右槽）放单指标或计时，视觉上必须被识别为「同一件事的两个端点」，禁止塞入多行或按钮堆砌。
   - **NumericText 滚动更新**：轮次计数、倒计时、上下文百分比变化采用纵向轻滑动更新，避免字符宽度抖动（全量使用 `tabular-nums`）。
2. **绝不「悬停即炸开」的桌面防误触准则（NotchNook / DynamicLake 教训）**
   - 桌面鼠标高频扫过屏幕顶部（切标签、点关闭、调菜单栏）。若鼠标经过即立刻展开大卡片，会严重阻断工作流。
   - **规范**：悬停（Hover）需经 **`280ms` 意图去抖** 才触发极轻的 Compact 预览或微亮描边；**重度交互面板（Expanded 态：HITL diff、子代理列表、文件撤回清单）原则上仅由「点击」或「P0 高危阻塞自动温和展开（可一键收起）」触发**。
3. **非抢焦点悬浮（`focusable: false` Overlay 准则）**
   - 桌面独立悬浮岛在 `Dormant` / `Minimal` / `Compact` 态下**严禁抢夺系统输入焦点**（否则用户在 VS Code 打字会突然断掉）。
   - 仅当用户在 `Expanded` 态中点击交互控件或主动按下全局快捷键唤起快捷指令时，才临时接管焦点，失焦或按 `Esc` 立即归还焦点给原应用。
4. **透明穿透与精确热区（Electron `setIgnoreMouseEvents` 准则）**
   - 桌面独立岛窗口实际画布需预留 `Expanded` 展开所需的最大边界（如 `460×360px`），以实现无缝原位形变；但除可见胶囊 DOM 区域外的透明区域必须默认开启 `setIgnoreMouseEvents(true, { forward: true })`，由渲染层精确监听胶囊边界 `pointerenter / pointerleave` 动态切换穿透状态，不挡下方 IDE 顶栏与标签页点击。
5. **非刘海屏与混合 DPI 优雅降级（Boring.Notch / Alcove 经验）**
   - Windows 桌面绝大多数显示器没有物理刘海，且多屏存在 100% / 125% / 150% 混合缩放。桌面岛定位基于当前活动屏幕的 `workArea` 顶部居中偏移（距顶部 `8px`），所有坐标计算使用 Electron DIP 逻辑像素并通过 `screen.getDisplayNearestPoint` 动态钳制。
6. **高内聚、低打扰互斥（反通知疲劳）**
   - 正在灵动岛展示的实时进度或 HITL 请求，**不再重复触发系统托盘弹窗**；低优后台事件仅在未读徽标静默累积，绝不闪跳抢占。

---

## 3. 定位与双形态协同策略

和鸣灵动岛不是一个孤立的小挂件，而是**跨页面、跨窗口的「智能体实时状态中枢与快捷决策闸门」**，采取「**双形态一体、同源状态驱动、严格互斥呈现**」策略：

```
                    ┌────────────────────────────────────────┐
                    │   唯一状态真源：Main Window (Web)       │
                    │  useIslandStore + PriorityScheduler     │
                    └───────────┬────────────────┬───────────┘
                                │                │
           主窗在前台/聚焦       │                │  主窗失焦/最小化（桌面端）
           (默认展示形态 A)      ▼                ▼  (接力展示形态 B)
             ┌──────────────────────┐        ┌──────────────────────┐
             │ 形态 A：应用内原生岛  │        │ 形态 B：桌面独立悬浮岛│
             │ TopBar 正中嵌合胶囊   │ ◄────► │ Electron 置顶透明胶囊 │
             │ (Web + Desktop 共用) │  同步   │ (仅 Desktop 端生效)   │
             └──────────────────────┘  裁决   └──────────────────────┘
```

### 3.1 形态 A：应用内顶栏居中原生灵动岛（Web & Desktop 通用）

- **空间定位**：嵌入 `TopBar.tsx` 正中央（`position: absolute; left: 50%; transform: translateX(-50%)` 或三段式 Grid `1fr auto 1fr` 居中槽），声明 `.app-no-drag`。
- **空间预算与避让**：
  - 主栏高 `40px`（`env(titlebar-area-height, 40px)`），岛体收起态（Dormant/Minimal/Compact）高 **`28px`**，上下各留 `6px` 呼吸缝，不改变顶栏高度、**零挤压下方内容区**。
  - 展开态（Expanded）向下浮出（`position: absolute; top: 6px`，`z-index: 45`），覆盖在主内容区上方但带 `1px` 描边与 `--shadow-overlay`，点外部或 `Esc` 即收起。
  - **窄屏响应式避让**：当视口 `< 760px`（或 `titlebar-area-width` 较窄）时，Compact 态最大宽度动态钳制在 `min(300px, calc(100vw - 260px))`，`< 560px` 自动降级为 Minimal 微态圆胶囊，确保永不撞上左侧 `Wordmark` 和右侧 `topbar-actions`。
- **功能定位（收拢碎片）**：
  - 当用户在**非会话页**（团队页、插件页、模型页、知识库、设置）时，实时透传主会话思考/工具进度、子代理状态、HITL 审批与高优团队动态。
  - 当用户在**会话页**时，不与 `OrchestrationBar` 重复播报同一句静态计数，而是聚焦**瞬时动态脉搏**（当前正在跑的工具、跨会话后台任务完成、全局 HITL 排队数、上下文预警快捷 `/compact`、本轮改动快捷撤回）。

### 3.2 形态 B：桌面级独立悬浮灵动岛（仅 Electron Desktop）

- **存在价值**：解决「派和鸣去翻 30 个文件/改代码，自己切去 VS Code、浏览器或终端工作」时的**失联焦虑与切窗打断**。
- **双形态互斥接力规则**：
  1. **智能接力模式（默认推荐）**：主窗口聚焦（`mainWindow.isFocused()`）时，桌面独立岛自动隐藏/进入休眠，由应用内岛（形态 A）接管；一旦主窗口失焦或最小化，且存在活跃任务（`P0–P3`）或用户开启「常驻微点」，桌面独立岛在 `150ms` 内淡入接管。
  2. **始终悬浮模式（用户可选）**：在「设置 → 外观与桌面行为」开启后，即使主窗在前台也保留桌面顶边岛（此时自动抑制应用内岛，**屏幕任何时刻最多只存在一个和鸣灵动岛**）。
  3. **完全关闭模式**：可一键静音/隐藏桌面独立岛，仅通过系统托盘与形态 A 工作。
- **核心能力**：
  - 实时看智能体推进（第几轮、当前工具名、已运行时间、子代理并发数）。
  - **岛内直接审批 HITL**：看到风险级别、命令/文件路径及截断 diff 预览，**直接在悬浮岛上点「允许此项」或「拒绝」**，无需切回主窗口打断当前 IDE 视角。
  - 点击胶囊主体（非操作按钮区）或「回到会话」按钮，瞬间唤醒并聚焦主窗口直达对应会话/团队任务。

---

## 4. 核心实用场景、四态状态机与优先级仲裁

### 4.1 四态交互定义

| 状态 | 触发条件 | 几何尺寸（参考） | 信息承载内容 | 交互行为 |
|---|---|---|---|---|
| **Dormant（休眠态）** | 无活跃任务、无待审批、无高优预警/团队待办 | **应用内**：`84×26px`（或隐藏为 `32×26px` 墨点）<br>**桌面岛**：`92×26px`（智能接力模式下无任务则完全隐藏） | 和鸣四点星芒 `SparkIcon` + 「就绪」或仅极简墨胶囊 | 点击可展开「快捷面板」（查看最近一轮小结 / 唤起快速提问 / 一键回会话）；不主动发光、不呼吸。 |
| **Minimal（微态）** | 双活动并存时的**副槽**、极窄视口降级、或用户手动折叠（Collapse）高优任务后的「挂起提醒」 | `28×28px` 圆形副岛（或 `112×28px` 极短胶囊） | 旋转环 `.ui-spin` / 风险色点 + 单数字角标（如 `2` 项审批、`3` 子代理） | 仅作存在感锚点；点击立即切回主活动或展开详览。 |
| **Compact（紧凑态）** | 单一活跃任务（流式/工具执行/子代理/团队提醒/预算预警/可撤回提示） | `220px–340px × 28px`（应用内）<br>`240px–360px × 32px`（桌面岛） | **Leading**：状态标识（墨色旋转/朱砂脉搏/语义图标）+ 主标题<br>**Trailing**：关键事实数字（`R3 · 14s` / `82%` / `待审 1`） | `<1s` 可扫读；左键点击展开为 `Expanded`；桌面端可配置单侧轻量快捷微按钮（如仅 P0 显示快捷拒绝/看详情）。 |
| **Expanded（展开态）** | 用户点击 Compact/Minimal；或 **P0 HITL 在桌面岛/非会话页触发（受勿扰规则门控）** | `380px–440px` 宽 × 自适应高（封顶 `320px`，内部局部滚动） | 完整上下文卡片：头部（来源会话/智能体/状态徽标）+ 主体（Diff 预览 / 子代理清单 / 文件撤回列表 / 团队任务摘要）+ 底部动作栏（遵循安全按钮分级） | 键盘 `Esc` 立即收起回 Compact；点岛外透明区或主窗其它区自动收起；P0 审批未决时收起仅降级为带角标的 Compact/Minimal，不丢失待审状态。 |

### 4.2 状态转换 Mermaid 状态机

```mermaid
stateDiagram-v2
    [*] --> Dormant : 启动完成 / 队列为空

    Dormant --> Compact : 收到 P0~P3 新活动\n(流式开始/工具调用/提醒)
    Dormant --> Expanded : 用户点击休眠胶囊\n(查看摘要或快捷入口)

    Compact --> Expanded : 用户点击胶囊\n或 P0(HITL) 跨页/离窗触发自动展开
    Compact --> Minimal : 发生更高优活动抢占\n或视口窄于 560px / 用户轻折叠
    Compact --> Dormant : 活动结束且 4s 自动沉降\n(队列清空)

    Minimal --> Compact : 高优活动结束释放主槽\n或用户点击切换
    Minimal --> Expanded : 用户直接点击微态徽标

    Expanded --> Compact : 用户按 Esc / 点外部收起\n但活动仍在进行或待裁决
    Expanded --> Dormant : 裁决完成 / 撤回完成 / 队列清空

    note right of Expanded
      约束：Expanded 默认不因单纯 hover 触发；
      P0 HITL 自动展开时，若主窗当前就在
      该会话且 ToolApprovalModal 已打开，
      应用内岛保持 Compact 提示，不双弹窗打架。
    end note
```

### 4.3 五档优先级仲裁与抢占队列

当多个事件同时到达时，由 `PriorityScheduler` 按以下严格优先级仲裁**主槽（Primary Slot）**与**副槽（Secondary Minimal Slot，仅在双活动并存时出现）**：

| 优先级 | 级别名称 | 覆盖事件来源 | 抢占与生命周期策略 |
|---|---|---|---|
| **P0（最高）** | **安全阻断 / HITL 审批** | `useHitlStore`：`tool-call`（尤其 `risk === "danger"` 或 `write`）与 `registry-install` | 立即抢占主槽；原主槽若有活跃流式生成则退入右侧 `Minimal` 副槽。**永不自动超时消失**，直到 `useHitlStore.decide()` 或 `cancelAll()` 收口。 |
| **P1（高优）** | **团队高优协同 & 系统阻塞** | 1. 团队任务**被打回（rejected）/ 紧急指派 / 待我验收（`reviewState === "pending"`）**<br>2. **模型额度耗尽 / 限流中断**（需切模型）<br>3. 轮次上限触顶（`RoundLimitHint`） | 抢占 P2–P4；团队提醒展示 6s 后若未点开则自动沉降为 Compact 徽标或进入 `NotificationCenter`；模型中断态常驻直到用户切模型或重试。 |
| **P2（实时进行态）** | **智能体脉搏 & 子代理调度** | 1. 主对话正在跑（`TurnProgress`：`round` / `tool` / `chars`）<br>2. 并行/后台子代理运行中（`SubagentRuns` / `SubagentJobs`） | **事实播报、持续常驻直到收口**；流式输出时不频繁跳动高度，仅在工具名/轮次变化时做平滑文本替换。 |
| **P3（瞬时结果与可逆动作）** | **完成结论 / 撤回窗口 / 预算预警** | 1. 后台子代理结论就绪（`PendingJobBadge`）或跨会话回复完成<br>2. **本轮落盘改动可撤回**（`TurnUndoBar`：`writes.length > 0`）<br>3. **上下文 ≥80% 预警**（`ContextMeter` warn/full） | 可撤回窗口默认保持 **12s**（可手动收起，收起后仍保留在会话 `TurnUndoBar`）；上下文预警在跨页或单次跨阈值时温和提示一次，不每轮重复弹出。 |
| **P4（最低）** | **静态待命 / 最近小结** | 无上述活动时，展示最近一轮 `TurnSummary` 或「和鸣就绪」 | 仅在用户主动点击时展示细节；桌面接力模式下自动隐藏以实现零视觉污染。 |

### 4.4 五大高频实用场景详述

#### 场景一：智能体思考 / 流式生成 / 工具执行实时脉搏
- **解决痛点**：`TurnProgress` 在切走会话页或切到 VS Code 后不可见，用户误以为卡死而点停止。
- **Compact 形态**：`[● 旋转环] 正在执行 file_grep · 第 3 轮` ｜ 右槽 `18s`（`tabular-nums`）。
- **Expanded 形态**：显示所属会话名、已执行工具数、耗时分解（模型 vs 工具，复用 `TurnProgress.toolMs`）、当前子代理列表（复用 `SubagentRuns` 的「第 N 轮 · 工具名」，**不编造百分比**），底部提供「回到会话」与「中止本轮」（ghost 按钮）。

#### 场景二：HITL 危险操作快速审批（岛内看摘要/diff 直接裁决）
- **解决痛点**：后台代理或跨窗口运行触发 `shell_run` / `file_patch` / `file_write` 时，不必切换回主窗口即可安全审批。
- **安全与一致性红线（严格对齐 `ToolApprovalModal.tsx` 审计结论）**：
  1. **防误触默认不放行**：展开的 HITL 卡片中，默认高亮聚焦「**全部拒绝**」（次级描边安全键），若包含多项调用，逐项复选框默认**不勾选**；单条调用提供「允许此项」主操作（朱砂印 `#a63d2e` / `#e0785f`），**禁止做一键无脑“全部允许”的危险默认**（除非只有 1 条且用户明确点开查看了参数/diff 后点击「允许执行」）。
  2. **跨会话显式标注**：卡片顶部明确写出 `来自会话「xxx」· 智能体「小鸣」`，并区分风险标签（`危险` 用 `--danger-soft` / `写入` 用 `--warn-soft`）。
  3. **内嵌轻量 Diff 摘要**：直接复用 `buildChangePreview` / `buildPatchPreview` 生成的 `PreviewLine[]`（最多显示前 8 行核心变更 `+add / -del` 彩色等宽代码），超出提供「在主窗弹窗查看完整 Diff」。
  4. **单真源防双端竞态**：当用户切回主窗口且主窗口正渲染 `ToolApprovalModal` 时，应用内岛自动保持 Compact「待审批（1）· 在下方弹窗处理」，避免画面上同时出现两个审批弹窗；一旦任一端给出 `decide({ requestId, verdicts })`，另一端立即同步收口。

#### 场景三：子代理 / 长任务后台进度与结论直达
- **解决痛点**：派了 3 个只读子代理翻代码或后台作业（`subagentJobs`），切到别的页面后结论攒着不知道回去收。
- **Compact 形态**：`[● 朱砂呼吸点] 3 个子代理研究中` ｜ 右槽 `R4`；全部完成后切换为 `[✓] 子代理结论已就绪 · 2 条待投递`。
- **Expanded 形态**：列出最多 5 条 `SubagentRun` / `SubagentJob`（角色名 + 截断任务 + 当前轮/工具），支持单条点击「停止」或结论就绪后一键「打开会话并投递」。

#### 场景四：团队高优动态联动（被派活 / 待验收 / 被打回）
- **解决痛点**：尊重和鸣「无 IM 群聊、独立团队协作页 + 智能体协同」边界，把团队里**真正需要人拍板的高信噪比动作**送到眼前。
- **触发白名单（仅高优，拒绝琐碎刷屏）**：
  - `team.task.assigned`：有新任务指派给我（`myTaskBadge.assigned` 增量）
  - `team.task.review_pending`：组员/智能体提交交付，等待我验收（`reviewState === "pending"`）
  - `team.task.rejected`：我提交的任务被打回，附简短打回理由（≤40 字）
  - `team.task.overdue_urgent`：今日到期且仍未完成的个人负责任务（最多每日首次触发一次）
- **交互动作**：展开卡片展示任务标题、发起人/相关人、打回原因或交付结论摘要，提供「直达团队看板」与「让和鸣帮我先看」（带任务上下文打开会话），以及「稍后看（标记已读）」。

#### 场景五：上下文预算预警 / 模型额度切换 / 本轮改动快捷撤回
- **上下文预警**：当 `contextMeter(used, budget).level` 首次跨入 `"warn"`（≥80%）或 `"full"`（≥100%）时，Compact 提示 `上下文已达 84% · 建议压缩`，Expanded 提供一键执行 `/compact`（触发现有 `compactNow`）而无需手动打命令。
- **模型额度切换**：当主路由发生限流/额度告警或用户在岛内主动点开「快捷切模型」时，直接列出 `useLlmStore` 的 `models` 候选（最多 5 项单选圆点列表，样式对齐 `ModelSwitcher.tsx` 的 2px 朱砂左锚点），点选即绑定下一轮生效，零跳转。
- **本轮改动快捷撤回**：模型刚刚写盘结束（`TurnUndoBar` 收到 `writes` 路径），无论用户切到了知识库还是停留在桌面端，Compact 温和浮出 `本轮修改了 2 个文件 · 可撤回`，Expanded 列出文件清单（文件名 + `改动预览` / `撤回`），与 `TurnUndoBar` 共用 `file_undo` 状态机，撤回后状态同步更新。

---

## 5. 视觉、材质与动效规格（Editorial Ink 2.5 融合）

### 5.1 美学定调：墨印合一，拒绝「赛博悬浮窗」

和鸣的视觉核心是 **Editorial Ink 2.5（宣纸浅色 / 端砚深色）**，明确规范「三层平底色（至多一个反相暗区 `--g-dark`）、无渐变、无大面积模糊底纹、朱砂印占 `<3%`」。因此灵动岛的设计切忌做成常见的“紫色霓虹渐变 + 高斯模糊玻璃盒”，而应成为和鸣系统里**最克制、最精致的那一颗「松烟墨玉胶囊」**：

- **在浅色宣纸界面（`#f7f6f2` 顶栏）中**：应用内灵动岛采用**松烟墨反相地面（`#141517`）**——一粒沉稳的黑玉胶囊悬停于宣纸顶栏正中，文字为暖宣纸白 `#f7f6f2`，关键警示点为朱砂 `#e0785f`。这与登录页反相品牌区共用同一套视觉语言，在全屏素雅暖纸上形成高级的「墨印焦点」。
- **在深色端砚界面（`#111214` 顶栏）中**：应用内灵动岛采用**最深砚墨（`#0b0c0e`）**，通过 **1px 顶部内高光（`oklch(1 0 0 / 0.08)`）** 与 **1px 细描边（`oklch(1 0 0 / 0.14)`）** 从 `#111214` 顶栏中锐利分离，静止时不靠脏阴影分层。

### 5.2 色彩与材质 Token 表

| Token 名称 | 形态 A（应用内 · 浅色主题） | 形态 A（应用内 · 深色主题） | 形态 B（桌面悬浮窗 · 深/浅自适应） | 用途说明 |
|---|---|---|---|---|
| `--island-bg` | `#141517`（松烟墨 `--g-dark`） | `#0b0c0e`（最深墨） | `rgb(18 19 22 / 0.94)`（近实墨，保证全壁纸可读） | 胶囊主体底色 |
| `--island-surface-sub` | `#1e2024` | `#16181c` | `#1c1e23` | 展开态内部卡片 / Diff 槽底色 |
| `--island-ink` | `#f7f6f2`（宣纸白） | `#f2f4f7` | `#f7f6f2` | 主标题与正文（对比度 `>12:1`） |
| `--island-muted` | `#9aa0a8` | `#9aa0a8` | `#a4aab3` | 次级事实数字、路径、耗时（对比度 `>5.2:1`） |
| `--island-border` | `rgb(255 255 255 / 0.10)` | `rgb(255 255 255 / 0.14)` | `rgb(255 255 255 / 0.14)` | 1px 轮廓描边 |
| `--island-top-hi` | `rgb(255 255 255 / 0.08)` | `rgb(255 255 255 / 0.10)` | `rgb(255 255 255 / 0.12)` | 顶部 1px 内高光（`inset 0 1px 0`） |
| `--island-accent` | `#e0785f`（深底朱砂） | `#e0785f` | `#e0785f` | 活跃呼吸点、HITL 确认主操作、高优脉搏（始终占岛面积 `<5%`） |
| `--island-danger` | `#ff8a80`（文字）/ `#2a1a1a`（底） | `#ff8a80` / `#2a1a1a` | `#ff8a80` / `#331c1c` | P0 危险工具警示、Diff 删除行 |
| `--island-ok` | `#6bd08a`（文字）/ `#16241b`（底） | `#6bd08a` / `#16241b` | `#6bd08a` / `#16241b` | 任务完成勾号、Diff 新增行 |
| `--island-warn` | `#f0b24a`（文字）/ `#2a2418`（底） | `#f0b24a` / `#2a2418` | `#f0b24a` / `#2a2418` | 写入类确认、上下文预警、文件可撤回 |
| `--island-shadow-compact` | `none`（完全扁平嵌合） | `none` | `0 8px 24px rgb(0 0 0 / 0.28)` | 形态 A 静止嵌合无投影；形态 B 脱离桌面需轻投影 |
| `--island-shadow-expanded` | `0 12px 32px rgb(0 0 0 / 0.28)` | `0 16px 36px rgb(0 0 0 / 0.65)` | `0 16px 40px rgb(0 0 0 / 0.45)` | 仅 Expanded 浮出时使用（复用 `--shadow-overlay` 级别） |

### 5.3 尺寸、圆角与排版几何规范

- **字号与字体栈**：复用 `--heming-font-sans`（`Instrument Sans` + CJK 系统栈）与 `--heming-font-mono`（`DM Mono`）；数字指标强制 `font-variant-numeric: tabular-nums`。
  - Compact 主标签：`12.5px` / `13px`（`--text-ui-sm`），字重 `500`；次级指标：`12px`（`--text-ui-xs`）。
  - Expanded 标题：`14px`（`--text-ui-md`），字重 `500`；Diff 代码：`12px` 等宽。
- **几何与圆角连续性（Squircle-like Pill Morphing）**：
  - **Dormant**：应用内 `84×26px`，`border-radius: 999px`（全胶囊）。
  - **Minimal**：`28×28px`（副槽圆形）或 `108×28px`，`border-radius: 999px`。
  - **Compact**：宽 `210px–340px`（应用内高 `28px` / 桌面高 `32px`），`border-radius: 999px`。
  - **Expanded**：宽 `380px–432px`、高自适应 `128px–320px`，`border-radius: 20px`（对齐 `--r-lg: 20px`）。
  - **触控/点击热区守卫**：应用内 Compact 高度虽为 `28px`（受限于 `40px` 顶栏），但通过 `::after { content: ""; position: absolute; inset: -6px -4px; }` 将真实点击命中区扩展至 `40px` 高；Expanded 内所有按钮高度使用 `--btn-h-sm`（`36px`）或安全点击区 `≥36px`，不退化为 23px 微型按钮。

### 5.4 动效曲线与微交互物理参数

考虑到和鸣前端**未引入 `framer-motion`**，且 Editorial Ink 2.5 主推「**非对称零回弹**」动效，同时用户喜爱灵动岛的「**丝滑形变手感**」，方案给出**零额外重包依赖的 CSS + WAAPI（Web Animations API）FLIP 实现**，并提供两档阻尼配置：

1. **默认模式（Editorial Ink 零回弹丝滑态 · 推荐）**
   - 展开形变（Dormant/Compact → Expanded）：`240ms cubic-bezier(0.22, 1, 0.36, 1)`（即 `--m-ease-enter`，起步敏捷、末尾极顺滑落停，无多余弹跳噪音）。
   - 收起形变（Expanded → Compact/Dormant）：`160ms cubic-bezier(0.2, 0.8, 0.2, 1)`（出退比入场更快，收得干脆利落）。
   - 内部内容切换：外框尺寸变化与内层文本淡入做 **40ms 错峰**（内容先快速 fade-out `80ms`，框体形变到 65% 时新内容 `opacity: 0→1` + `filter: blur(2px)→0px` 在 `140ms` 内柔和显现，避免文字在窄框中被挤压折行）。
2. **可选「灵动微弹」模式（设置页开关，对应 Apple Spring `duration: 0.32, bounce: 0.18`）**
   - 使用 CSS `linear()` 近似弹簧函数（Chromium / Electron 45 原生全支持）：
     `--island-ease-spring: linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.3%, 1.041 21.8%, 1.028 26.8%, 0.998 35.8%, 1);`
   - 仅作用于外框宽高与微标弹性入场，过冲严格封顶 **≤ 4.1%**（克制感，避免廉价果冻感）。
3. **循环脉搏与暂停门控**：
   - 智能体思考/工具执行呼吸点周期为 `2.8s`（落在规范 `2.4s–3.2s` 区间内）；加载环 `.ui-spin` 为 `700ms linear`；所有循环动画均受全局 `prefers-reduced-motion: reduce` 与用户手动「静默/暂停动画」门控。

---

## 6. 结构化视觉线框图（ASCII）

### 6.1 形态 A：应用内顶栏居中嵌合布局（40px `.desktop-titlebar`）

```text
+---------------------------------------------------------------------------------------------+
| [和鸣 Wordmark]           ╭─────────────────────────────────────────╮   [≡] [⌘K] [?] [🔔2] [_][□][×] |
|   (回主页)                │ ◐  正在执行 file_grep · 第 3 轮    18s │   (topbar-actions) (OS控件)   |
|                           ╰─────────────────────────────────────────╯                               |
+---------------------------------------------------------------------------------------------+
| 侧栏 (240px)  |  主内容区（对话 / 团队 / 模型 / 知识库 / 插件）                                    |
|               |                                                                             |
|  会话 A  [◐]  |  OrchestrationBar / 页面内容区完全不受顶栏岛影响，零高度跳变                     |
|  会话 B  [结论]|                                                                             |
```

### 6.2 四态视觉演进与双槽拆分（Desktop & Web 通用结构）

```text
[1] Dormant（休眠态 · 应用内 84×26px）
    ╭────────────╮
    │ ✦  就绪    │
    ╰────────────╯

[2] Compact（紧凑态 · 单活动 248×28px）
    ╭───────────────────────────────────────╮
    │ ◐  正在执行 file_grep · 第 3 轮   18s │
    ╰───────────────────────────────────────╯

[3] Compact + Minimal 双槽（P0 审批抢占 + 后台仍在跑）
    ╭──────────────────────────────╮  ╭────╮
    │ ▲ 待审批 · shell_run（危险） │  │ ◐2 │   <-- 右侧 Minimal 副槽保留子代理脉搏
    ╰──────────────────────────────╯  ╰────╯

[4] Expanded（展开态 · HITL 危险操作快速审批 420×auto）
    ╭──────────────────────────────────────────────────────────────╮
    │  [▲ 危险] 小鸣 请求执行工具          来自会话「支付重构」 [↗] │
    │ ──────────────────────────────────────────────────────────── │
    │  [ ] file_patch · packages/web/src/lib/api.ts     +3  -1    │
    │  ┌────────────────────────────────────────────────────────┐  │
    │  │  142   const timeout = 15_000;                         │  │
    │  │ -143   return fetch(url, { timeout });                 │  │
    │  │ +143   return fetch(url, { timeout, retry: 3 });       │  │
    │  └────────────────────────────────────────────────────────┘  │
    │  [ ] shell_run · pnpm --filter @heming/web test             │
    │ ──────────────────────────────────────────────────────────── │
    │  [ 全部拒绝 (Esc) ]              [ 本会话允许 ] [ 允许选中(0) ]│
    ╰──────────────────────────────────────────────────────────────╯
```

### 6.3 其它高频场景 Expanded 卡片线框

```text
[场景：团队高优动态]
    ╭──────────────────────────────────────────────────────────────╮
    │  [◆ 待验收] 团队任务需要你确认                  刚刚 · 团队页 │
    │ ──────────────────────────────────────────────────────────── │
    │  「重构网关限流与降级策略」                                   │
    │   提交人：林晓（@linxiao） · 结论：单测 12/12 通过，已补文档   │
    │ ──────────────────────────────────────────────────────────── │
    │  [ 稍后看 ]            [ 让和鸣先核查 ]      [ 去团队看板验收 ]│
    ╰──────────────────────────────────────────────────────────────╯

[场景：本轮落盘改动可撤回 + 上下文预警合并视图]
    ╭──────────────────────────────────────────────────────────────╮
    │  [↺ 本轮改动 2 个文件]          上下文 ≈ 98.2K / 120K (82%)  │
    │ ──────────────────────────────────────────────────────────── │
    │  • TopBar.tsx         packages/web/src/components  [改动][撤回]│
    │  • island.ts          packages/web/src/store       [改动][撤回]│
    │ ──────────────────────────────────────────────────────────── │
    │  [ 压一次上下文 (/compact) ]           [ 保留 ]  [ 全部撤回 ] │
    ╰──────────────────────────────────────────────────────────────╯
```

### 6.4 形态 B：桌面独立悬浮岛（覆盖在 VS Code / 浏览器之上）

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ VS Code - api.ts                                                    [-][□][×]│
│ File  Edit  Selection    ╭──────────────────────────────────────╮          │
│                          │ ▲ 待审批 · shell_run（危险）  [详情] │  <-- 仅胶囊区拦截鼠标
│  142  const timeout = ...╰──────────────────────────────────────╯          │
│  143  ...                  (透明画布其余区域 100% 鼠标穿透到 VS Code)        │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. 工程落地架构（Web + Electron）

### 7.1 模块与文件规划（严格贴合现有目录约定）

#### Web 端（`packages/web/src/`）
```text
packages/web/src/
├── store/
│   └── island.ts                 # Zustand Store：活动队列、优先级仲裁、状态机、设置项
├── lib/
│   └── island/
│       ├── types.ts              # IslandActivity / Priority / StateMode / Snapshot 类型契约
│       ├── scheduler.ts          # 纯函数优先级仲裁、去重合并（coalesce）、超时沉降器
│       ├── adapters.ts           # 订阅 useHitlStore / turnProgress / subagentRuns /
│       │                         # subagentJobs / notifications / contextMeter / team / writes
│       └── desktopBridge.ts      # 封装 window.__heming_island IPC 同步与裁决回传
└── components/
    ├── TopBar.tsx                # 中心槽位挂载 <DynamicIslandHost />（零改高、.app-no-drag）
    └── island/
        ├── DynamicIslandHost.tsx # 生命周期、双形态互斥控制、全局 Esc/点击外部收起
        ├── DynamicIslandPill.tsx # 胶囊容器 + WAAPI/CSS FLIP 形变引擎 + 无障碍播报
        ├── IslandCompactView.tsx # Dormant / Minimal / Compact 视图渲染
        ├── IslandExpandedView.tsx# 场景分发路由（HITL / 进度 / 团队 / 撤回 / 切模型 / 摘要）
        └── cards/
            ├── HitlIslandCard.tsx    # 复用 buildChangePreview / buildPatchPreview + 安全勾选
            ├── ProgressIslandCard.tsx# 主对话 + 子代理 + 快捷中止/跳转
            ├── TeamIslandCard.tsx    # 团队待验收/被打回/指派卡片
            ├── UndoContextCard.tsx   # 本轮撤回清单 + 一键 /compact
            └── QuickModelCard.tsx    # 轻量候选模型切换（复用 useLlmStore）
```

#### Desktop 端（`packages/desktop/`）
```text
packages/desktop/
├── main.js                       # 注册 TRUSTED_CHANNELS 新增通道、初始化 islandBridge、托盘项
├── preload.js                    # 主窗暴露 window.__heming_island（同步快照/接收桌面岛意图）
├── island-window.js              # 纯函数几何/多屏 DPI 计算/窗口选项（零 electron 依赖，可单测）
├── island-bridge.js              # 主进程管理独立悬浮窗生命周期、穿透切换、焦点互斥、IPC 路由
├── island-preload.js             # 悬浮岛独立沙箱 preload（结构上最小白名单，无 fs/secret/mcp）
└── island.html                   # 悬浮岛轻量化独立渲染入口（复用打包出的岛组件与样式 token）
```

### 7.2 核心 TypeScript 接口草案（`lib/island/types.ts` & `store/island.ts`）

```ts
import type { HitlCall, HitlVerdict } from "../hitl/types.js";
import type { ChangePreview } from "../hitl/preview.js";

/** 四态视觉模式 */
export type IslandPresentation = "dormant" | "minimal" | "compact" | "expanded";

/** 仲裁优先级（数字越小优先级越高） */
export type IslandPriority = 0 | 1 | 2 | 3 | 4;

/** 灵动岛承载的业务活动类型（判别联合） */
export type IslandActivity =
  | {
      id: string; // e.g. `hitl:${requestId}`
      kind: "hitl";
      priority: 0;
      createdAt: number;
      updatedAt: number;
      persistent: true; // 裁决前不可自动消失
      requestId: string;
      agentName: string;
      conversationId: string;
      conversationLabel: string;
      calls: HitlCall[];
      /** 预计算的轻量行级 diff（仅取前 8 行供岛内预览） */
      previews: Record<string, ChangePreview | null>;
    }
  | {
      id: string; // e.g. `team:${taskId}:${eventKind}`
      kind: "team";
      priority: 1;
      createdAt: number;
      updatedAt: number;
      ttlMs: number; // 6000ms 后若未展开则沉降出主槽，归档至 NotificationCenter
      eventType: "assigned" | "review_pending" | "rejected" | "overdue_urgent";
      taskId: string;
      title: string;
      actorName?: string;
      summary?: string;
    }
  | {
      id: string; // e.g. `model-alert:${profileId}`
      kind: "model-alert";
      priority: 1;
      createdAt: number;
      updatedAt: number;
      persistent: true;
      reason: "rate_limit" | "quota_exhausted" | "route_failed";
      currentModelLabel: string;
      message: string;
    }
  | {
      id: string; // e.g. `turn:${conversationId}`
      kind: "turn-progress";
      priority: 2;
      createdAt: number;
      updatedAt: number;
      persistent: true; // 收口或出错时转为 P3 summary 或移除
      conversationId: string;
      conversationLabel: string;
      round: number;
      phase: "round" | "tool";
      toolName: string | null;
      startedAt: number;
      subagentRunningCount: number;
      subagentQueuedCount: number;
    }
  | {
      id: string; // e.g. `undo:${conversationId}:${turnId}`
      kind: "turn-undo";
      priority: 3;
      createdAt: number;
      updatedAt: number;
      ttlMs: number; // 12000ms 快捷撤回窗口
      conversationId: string;
      paths: readonly string[];
    }
  | {
      id: string; // e.g. `context:${conversationId}`
      kind: "context-warn";
      priority: 3;
      createdAt: number;
      updatedAt: number;
      ttlMs: number; // 8000ms
      conversationId: string;
      level: "warn" | "full";
      used: number;
      budget: number;
      ratio: number;
    }
  | {
      id: string; // e.g. `job-ready:${conversationId}`
      kind: "job-ready";
      priority: 3;
      createdAt: number;
      updatedAt: number;
      ttlMs: number; // 8000ms
      conversationId: string;
      conversationLabel: string;
      readyCount: number;
    };

/** 桌面独立悬浮窗的运行模式 */
export type DesktopIslandMode = "auto-handoff" | "always-on" | "off";

export interface IslandPreferences {
  enabledInApp: boolean;
  desktopMode: DesktopIslandMode;
  motionStyle: "editorial" | "spring"; // 默认 editorial（零回弹）
  autoExpandHitlOnDesktop: boolean; // 离窗时 P0 是否自动温和展开
  dndMode: boolean; // 勿扰模式（仅 P0 保留微标，其余静默）
}

export interface IslandSnapshot {
  presentation: IslandPresentation;
  /** 主槽当前展示的高优活动；null 代表 Dormant */
  primary: IslandActivity | null;
  /** 副槽 Minimal 展示的次高优活动（例如 HITL 阻塞时保留后台运行计数） */
  secondary: IslandActivity | null;
  /** 队列中剩余未展示数量 */
  queuedCount: number;
  /** 主窗是否已有模态框打开（用于抑制应用内岛重复弹窗） */
  mainModalBlocking: boolean;
  /** 跨窗口同步主题与脉冲暂停状态 */
  theme: "light" | "dark";
  animationsPaused: boolean;
}

export interface IslandStoreState extends IslandSnapshot {
  activities: IslandActivity[];
  preferences: IslandPreferences;
  upsertActivity: (activity: IslandActivity) => void;
  dismissActivity: (id: string) => void;
  setPresentation: (next: IslandPresentation) => void;
  toggleExpanded: () => void;
  updatePreferences: (patch: Partial<IslandPreferences>) => void;
  /** 接收来自桌面悬浮岛的交互意图（由主窗执行真实 store 动作） */
  handleRemoteAction: (action: IslandRemoteAction) => void;
}

export type IslandRemoteAction =
  | { type: "hitl:decide"; requestId: string; verdicts: HitlVerdict[] }
  | { type: "nav:open-conversation"; conversationId: string }
  | { type: "nav:open-team"; taskId?: string }
  | { type: "turn:abort"; conversationId: string }
  | { type: "turn:compact"; conversationId: string }
  | { type: "turn:undo-all"; conversationId: string; paths: string[] }
  | { type: "turn:undo-one"; conversationId: string; path: string }
  | { type: "model:switch"; profileId: string }
  | { type: "island:dismiss"; activityId: string };
```

### 7.3 跨进程架构与 Electron IPC 数据流

```mermaid
flowchart LR
    subgraph WebMain["主窗口渲染进程 (app://heming/index.html)"]
        S1["useHitlStore / turnProgress / subagentRuns"]
        S2["notifications / contextMeter / teamEvents"]
        AD["lib/island/adapters.ts\n(防抖聚合 & 脱敏裁剪)"]
        IS["store/island.ts\n(PriorityScheduler)"]
        UI_A["TopBar -> DynamicIslandHost\n(形态 A: 应用内原生岛)"]

        S1 --> AD
        S2 --> AD
        AD --> IS
        IS --> UI_A
    end

    subgraph PreloadMain["preload.js (window.__heming_island)"]
        IPC_OUT["island:sync-snapshot\n(主窗 -> 主进程)"]
        IPC_IN["island:remote-action\n(主进程 -> 主窗)"]
    end

    subgraph MainProc["Electron 主进程 (island-bridge.js)"]
        HOST["焦点状态机\n(mainWindow.isFocused / minimized)"]
        WIN_MGR["island-window.js\n(多屏 DIP 定位 / 穿透控制)"]
        SUPPRESS["notify-bridge.js 互斥检查\n(避免重复系统横幅)"]
    end

    subgraph IslandWin["桌面悬浮岛窗口 (island.html + island-preload.js)"]
        UI_B["形态 B: 置顶透明胶囊\n(仅展示脱敏 Snapshot)"]
        HIT["pointerenter/leave 热区监测\nsetIgnoreMouseEvents"]
    end

    IS -->|仅在 snapshot 变化时推送| IPC_OUT --> MainProc
    MainProc --> HOST
    HOST -->|主窗失焦/始终模式| WIN_MGR --> UI_B
    UI_B --> HIT -->|动态切换穿透| MainProc
    UI_B -->|用户点击审批/跳转/撤回| MainProc --> IPC_IN --> IS
```

### 7.4 Electron 桌面级悬浮岛关键工程细节（`packages/desktop`）

1. **窗口创建参数（`island-window.js`）**
   ```js
   // 关键原则：默认不抢焦点（focusable: false），透明无边框，置顶级别高于普通应用
   const win = new BrowserWindow({
     x, y, width: 460, height: 360, // 预留最大展开态透明画布，避免形变时频繁 resize OS 窗口造成闪烁！
     transparent: true,
     frame: false,
     hasShadow: false, // 阴影由 CSS 在可见胶囊上精确绘制，避免透明画布出现矩形阴影框
     resizable: false,
     movable: false,
     skipTaskbar: true,
     focusable: false,
     alwaysOnTop: true,
     show: false,
     webPreferences: {
       preload: path.join(__dirname, "island-preload.js"),
       contextIsolation: true,
       nodeIntegration: false,
       sandbox: true,
       backgroundThrottling: true, // 隐藏/休眠时允许节流省电，显示时恢复 false
     },
   });
   win.setAlwaysOnTop(true, "screen-saver");
   win.setIgnoreMouseEvents(true, { forward: true });
   ```
   > **为什么采用「固定最大画布 `460×360` + 透明穿透」而不是实时 `win.setBounds()`？**
   > 在 Windows DWM 与 Chromium 合成器中，动画每帧调用 `BrowserWindow.setBounds` 会导致严重的窗口闪烁、内容撕裂与 DPI 抖动。固定顶层居中透明画布并在内部用 GPU `transform / clip-path / FLIP` 做丝滑形变，同时用 `{ forward: true }` 精确控制鼠标穿透，是桌面端实现 Apple 级 60fps 灵动岛形变的唯一可靠路径。

2. **多屏与混合 DPI 适配**
   - **目标屏幕选择**：跟随主窗口所在屏幕，或跟随当前鼠标光标所在屏幕（用户可选，默认跟随**当前光标所在活动屏幕** `screen.getDisplayNearestPoint(screen.getCursorScreenPoint())`，这样切去副屏写代码时岛就在副屏正上方！）。
   - **定位公式（DIP 逻辑坐标）**：
     ```js
     const { workArea } = display; // 自动避开 Windows 任务栏与 macOS 顶部菜单栏
     const x = Math.round(workArea.x + (workArea.width - CANVAS_WIDTH) / 2);
     const y = Math.round(workArea.y + 8); // 贴近工作区顶部居中，留 8px 呼吸缝
     ```
   - 监听 `screen.on("display-metrics-changed")` / `"display-added"` / `"display-removed"`，实时重算并钳制位置，复用 `plugin-window.js` 的安全边界检查逻辑。

3. **穿透与交互切换防死锁**
   - 胶囊可见区域容器绑定 `pointerenter` → `window.__heming_islandUI.setInteractive(true)`（主进程执行 `win.setIgnoreMouseEvents(false)`）；绑定 `pointerleave` → `setInteractive(false)`（主进程恢复 `win.setIgnoreMouseEvents(true, { forward: true })`）。
   - **安全兜底**：Expanded 态包含可输入/聚焦按钮或用户在 Windows 上按 `Alt+Tab` 切走时，若窗口触发 `blur` 或状态退回 `dormant/minimal`，主进程强制复位 `setFocusable(false)` 与 `setIgnoreMouseEvents(true, { forward: true })`，彻底杜绝「透明矩形挡住背后 IDE 点不动」的幽灵遮挡 Bug。

4. **沙箱与隐私安全边界（延续 `plugin-host` & `notify-bridge` 纪律）**
   - `island-bridge.js` 中对进入悬浮岛的 `IslandSnapshot` 做文本长度裁剪与控制字符清洗（复用 `notify-bridge.js` 的 `cleanText`）；
   - `island-preload.js` 仅暴露 `onSnapshot`、`setInteractive`、`sendAction`、`requestFocus` 四个方法，严禁出现在 `TRUSTED_CHANNELS` 中（`island:sync-snapshot` 与 `island:remote-action` 各自按 `BrowserWindow.fromWebContents(event.sender)` 严格校验方向：只允许 `mainWindow` 写 snapshot，只允许 `islandWindow` 发 action）。
   - 支持「隐私锁屏保护」开关：开启后桌面悬浮岛在锁屏或录屏（可选调用 `win.setContentProtection(true)`）及离开应用时不显示代码 Diff 明文，仅显示「小鸣有 1 项工具调用待审批（点击回主窗查看）」。

---

## 8. 防打扰克制原则与无障碍规范

### 8.1 防打扰克制清单（何时绝对不弹）

1. **主窗就在当前会话且无跨区操作**：如果用户正盯着 `ChatPage` 看流式输出，应用内岛**不自动展开**，仅在顶栏保持平静的 Compact 脉搏；如果 `ToolApprovalModal` 已经打开在屏幕正中，应用内岛**不自动展开**，避免双重视觉轰炸。
2. **安静档上下文不打扰**：严格遵循 `contextMeter.ts` 的 `CONTEXT_METER_QUIET_RATIO`（`< 30%`）与 `CONTEXT_METER_QUIET_TOKENS`（`< 1500`），短对话绝不出现上下文条。
3. **同源事件 3 秒合并窗口（Coalescing）**：智能体在 1 秒内连续调用 5 次 `file_read` 时，调度器原地刷新 Compact 文本，**不触发重复的出入场缩放动画**。
4. **全屏演示/游戏静默检测**：桌面独立岛在 `dndMode === true` 或检测到用户手动点击「今日静默 1 小时」时，除 `Dormant` 微点外一律不自动展开、不弹卡片。
5. **悬停不炸开**：鼠标偶然划过顶栏或屏幕顶部时，`280ms` 内无响应；超过 `280ms` 仅微亮 `1px` 描边提示可点击，决不自动撑开遮挡 IDE 标签页。

### 8.2 无障碍（A11y）规范

- **读屏语义隔离**：Compact 高频流式工具更新区域**不能**用 `aria-live="assertive"` 轰炸读屏器。仅当进入 **P0 HITL** 或 **P1 关键中断** 时，向全局唯一的 `<div role="status" aria-live="polite">` 播报一次简明摘要。
- **键盘导航闭环**：
  - 应用内岛支持全局快捷键 `Ctrl/⌘ + Shift + I`（暂定，可配置，避开已有 `Ctrl+B`/`Ctrl+K`/`Alt+1..0`）聚焦并切换展开/收起；
  - Expanded 卡片内部支持 `Tab` 顺序遍历与 `Esc` 立即收起并将焦点归还原触发元素；
  - 焦点环强制 `0s` 瞬时出现（继承 `index.css` `:focus-visible` 规则，颜色 `--seal` 或 `--island-accent`）。
- **减弱动效降级（`prefers-reduced-motion: reduce`）**：
  - 关闭所有形变缩放动画与 FLIP 位移动画，状态切换改为 `0ms` 或 `90ms` 纯 `opacity` 切换；
  - 停止 `.ui-spin` 旋转与呼吸点闪烁（参考 `RunningTurnBadge.tsx`，保留静止圆环+中心点保证状态可读）。

---

## 9. 分阶段实施计划与验收标准

### P0：应用内原生灵动岛基础闭环（Web + Desktop 顶栏共态）
- **开发内容**：
  1. 新增 `store/island.ts`、`lib/island/types.ts`、`lib/island/scheduler.ts` 与状态适配器（接入 `turnProgress`、`subagentRuns`、`subagentJobs`、`contextMeter`）。
  2. 实现 `DynamicIslandHost` / `DynamicIslandPill` / `IslandCompactView` / `ProgressIslandCard`，以零回弹 CSS + FLIP 形变接入 `TopBar.tsx` 正中（`.app-no-drag`）。
  3. 完成浅/深双主题（松烟墨 `--g-dark` + 朱砂印 `--seal`）、窄屏自动降级 Minimal、以及 `prefers-reduced-motion` 全量降级。
- **验收标准**：
  - `TopBar` 在 1440×900、1024×768、390×844 三档视口下零横向溢出、不遮挡 `Wordmark` 与 `topbar-actions`、不破坏 Windows 原生窗口拖拽与控制按钮。
  - 在团队页/模型页/知识库页时，能实时看到主对话轮次/工具脉搏并一键跳回对应会话。
  - 通过现有 `design-audit.mjs`（浅色 & `--theme dark`）全量对比度与触控热区门槛。

### P1：HITL 快捷审批、撤回/预算动作与团队高优联动
- **开发内容**：
  1. 接入 `useHitlStore`（P0 优先级抢占），实现 `HitlIslandCard`（复用 `buildChangePreview` / `buildPatchPreview` 内嵌行级 diff 预览，坚持默认不勾选与安全按钮分级），与 `ToolApprovalModal` 实现单真源状态同步。
  2. 接入 `TurnUndoBar` 落盘列表与 `ContextMeter` 80% 预警，实现 `UndoContextCard`（岛内直接撤回文件 / 一键 `/compact`）。
  3. 接入 `ModelSwitcher` 轻量列表（`QuickModelCard`）与团队高优事件契约（`TeamIslandCard`：被派活、待验收、被打回），联动 `NotificationCenter` 已读同步。
- **验收标准**：
  - 跨会话或跨页面触发 HITL 时，可在应用内岛直接审阅 diff 并安全放行/拒绝，与 `ToolApprovalModal` 无状态撕裂或重复 resolve。
  - 团队任务被打回/待验收可在 1 秒内触达，点击一键直达团队看板或发起智能体协助。

### P2：桌面级独立悬浮灵动岛（Electron Overlay）
- **开发内容**：
  1. 实现 `packages/desktop/island-window.js`、`island-bridge.js`、`island-preload.js` 与 `island.html` 轻量宿主入口。
  2. 实现主窗焦点互斥自动接力（`auto-handoff` / `always-on` / `off`）、`setIgnoreMouseEvents(true, { forward: true })` 精确热区穿透、多屏与混合 DPI 工作区定位、与 `notify-bridge.js` 互斥去重。
  3. 在设置页「外观与桌面行为」增加灵动岛配置卡（悬浮策略、动效风格、录屏隐私保护开关、勿扰模式）。
- **验收标准**：
  - 主窗最小化或切换至 VS Code / 浏览器时，桌面悬浮岛在 `150ms` 内接管；透明区域 100% 穿透不阻挡下层应用点击与滚轮，仅胶囊本身响应悬停与点击。
  - 在 100% + 150% 混合 DPI 双屏环境下拖动主窗或切换活动屏，悬浮岛位置精确居中不漂移、不闪烁。
  - `island-preload.js` 通过沙箱审计与单测（参考 `preload.test.js` / `widget-preload.test.js`），确认零敏感本地桥接泄漏。
