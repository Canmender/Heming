# 和鸣（Heming）深度功能融合与极简统一架构蓝图

> **上位宪法与审计基线**：本文档承接 **[04 · 和鸣极简产品纲领：回归一问一答的终极 Top 10](./04-simplicity-first-top10.md)** 的极简宪法，与 **[05 · 存量代码极简化审计与重构指南](./05-existing-codebase-simplification-audit.md)** 形成「**界面减法 + 底座融合**」双轮闭环。  
> **核心命题**：和鸣已经拥有大量单点精良的工程积木（灵动岛调度器、Worktree 沙箱、`Cache-Safe` 上下文分层、`magpie` 多候选路由、内置 CPython + `windows-mcp` + `scrapling`、`team_signal` WS 推送），但它们目前以「功能拼盘」形态散落在 7+N 个宿主页与碎片化横幅中。**本蓝图不新增任何独立工作台，而是通过「三核心面 × 六大隐形融合管道」将存量高价值能力熔铸为单一统一体验。**  
> **文档性质**：架构设计终稿。**当前阶段严禁修改任何业务源码。**

---

## 一、融合总纲：从「功能拼盘」到「三面六管道」极简统一架构

### 1.1 现状诊断：为什么功能越做多，用户反而觉得“碎且重”

对 `packages/web/src`、`packages/desktop`、`packages/server/src` 与 `packages/cli/src` 的交叉巡检显示，和鸣当前的复杂度并非来自能力不足，而是**高价值底座在交互层与内核层同时处于「有零件、缺总线」的断链状态**：

1. **交互层“中转税”与多头抢屏**：`App.tsx` 与 `SidebarNav.tsx` 并存 **7 个顶层宿主页**（`home`、`team`、`chat`、`model`、`vault`、`plugins`、`settings`）+ 动态插件页（`PluginPageHost`）。而真正承担全局状态的 `useIslandStore`（`packages/web/src/store/island.ts`）尚未挂载到 `TopBar.tsx`，导致 `NotificationCenter.tsx`、8 类 `ComposerBanner.tsx`、`OrchestrationBar.tsx`（12+ 控件）与 `HomePage.NeedsAttention` 四处同时抢夺用户注意力。
2. **三入口断链**：`packages/desktop/quickAsk.js` 与 `packages/web/src/lib/vault/quickAskBridge.ts` 虽派发 `QUICK_ASK_TRANSFER_EVENT`，但 `packages/web/src` 尚无消费端将其无缝接入主对话流；`QuickAsk` 仅能做本机 Vault 检索，未能触发后台执行。
3. **底层能力“各管一段”与跨包双轨**：`worktree:*` 靠顶栏 4 个手动按钮驱动、`guardian.ts` 已写好却未接入 `hitl/gate.ts`、`streamChatRouted` 外层叠加 `agentStream.ts` 重试产生最多 **18 倍请求放大**、`teamSignals.ts` 的 `publishIsland` 未接通且页面仍保留 4 个 `setInterval` 轮询。

### 1.2 全景融合量化压缩表

| 融合维度 | 融合前现状（存量碎片） | 融合后目标态（极简统一抽象） | 压缩比 / 心智减负 |
| :--- | :--- | :--- | :--- |
| **顶层信息架构** | **7+N 宿主页**：`home` / `team` / `chat` / `model` / `vault` / `plugins` / `settings` + `PluginPageHost`（含 `plugins`/`collab` 重复路由） | **3 个极简核心面**：①「对话主画布」、②「团队大盘（仅团队态可见）」、③「脑库与系统（阅读为主 + 右上角 3 组抽屉）」 | **7+N → 3**<br>消除首页中转税，侧栏顶部仅留核心切换 |
| **全局提示与中断** | **6 处抢屏提醒**：`NotificationCenter` + 8 类 `ComposerBanner` + `OrchestrationBar` 12 控件 + `ToolApprovalModal` + `HomePage.NeedsAttention` + `notify-bridge` | **1 个灵动岛神经中枢**：`useIslandStore` + `IslandActivity` 单一状态机（Web 顶栏胶囊 + Electron 悬浮岛共用 `scheduler.ts`） | **6 → 1**<br>常态仅 1 枚静默墨点，只在拍板/完工时轻触 |
| **文件与沙箱安全** | **7 个安全/沙箱概念**：`worktree:*` 手动 4 钮 + `Pre/PostToolUse` (`/hooks`) + `Guardian` + `/rewind` + `TurnUndoBar` + `SafetyScope` + `/subagent write` | **2 个用户动词**：底层封装为单一 `SafeEditTransaction`，用户只面对 **「合入」** 与 **「撤回」** | **7 → 2**<br>隐藏全部 Git/钩子/策略术语 |
| **知识、记忆与规范** | **5 个知识/记忆孤岛**：3 层本地记忆（情景/语义/工作）+ Vault 同步指针 + `AGENTS.md` + `SKILL.md` + `team_knowledge_*` | **1 条 Cache-Safe 统一大脑**：`UnifiedContextFabric`（静态锁前缀 + `<heming-context-update>` 尾插 + 零模型调用 `[来源]` 角标） | **5 → 1**<br>免配上下文来源，越聊越懂且不击穿缓存 |
| **模型连接与路由** | **16 家 × 20 旋钮配置**：16+ 服务商展开 5 子 Tab + `MorePanel` 5 子 Tab + `RoutingPanel` 6 字段表 + `ImageModel` + `BackgroundModel` + `llmMask` | **1 个零配置 Auto-Pilot**：`ModelAutoPilot`（自动视/轻脑分流 + 同系 429 无感切号 + 公网默认脱敏），前端仅留账号接入与 3 档模板 | **16×20 → 1**<br>消除 18 倍重试放大，插上 Key 即问 |
| **桌面执行与团队协作** | **4 块桌面能力 + 5 套协作碎片**：`QuickAsk` 仅查库 + `windows-mcp`(20) + `scrapling`(16) + `chart-fs`；4 个 `setInterval` 轮询 + `MyTasksDialog` + `team_*` | **三入口无缝接力 + `ChatTeamSync`**：`QuickAsk`（呼出）→ 灵动岛（伴随）→ 主画布（沉浸）；WS 推送直达岛内点开会话并自动回填 `verificationSummary` | **跨窗零切换**<br>拖文件/看屏幕即跑，干完一键交差 |

### 1.3 全景融合架构图（三面六管道）

```mermaid
flowchart TB
    %% 顶层：极简用户交互面
    subgraph TopLayer["顶层：极简交互表面（3 个核心面 + 三入口接力）"]
        direction LR
        QA["QuickAsk 宣纸微窗<br/>Alt+Space 全局呼出 / 拖入文件"]
        ISLAND["灵动岛神经中枢<br/>TopBar 胶囊 / 桌面悬浮岛 (P0-P4)"]
        subgraph Surfaces["3 个极简核心面"]
            direction TB
            S1["核心面 1：对话主画布<br/>(融合 Home + Chat + MyTasks + PluginHomeCards)"]
            S2["核心面 2：团队大盘<br/>(仅登录团队可见 · 只读状态流 + 轻验收)"]
            S3["核心面 3：脑库与系统<br/>(极简 Vault 阅读 + 右上角 3 组抽屉)"]
        end
        QA -- "执行意图委派 / QUICK_ASK_TRANSFER_EVENT" --> S1
        QA -- "后台运行脉搏 / 悬浮态" --> ISLAND
        ISLAND -- "P0 审批 / 点击定位会话" --> S1
        ISLAND -- "团队信号聚合" --> S2
        S2 -- "领活 / 拆任务带上下文跳转" --> S1
    end

    %% 中间契约层
    CORE["@heming/agent-core 统一运行时协议层<br/>(SafeEditTransaction · HitlGate · CacheSafe · LlmMask · IslandContract)"]

    %% 底层：六大隐形融合管道
    subgraph BottomLayer["底层：六大隐形融合管道（黑盒后台静默承担）"]
        direction LR
        P1["管道 1 · 唯一动态神经中枢<br/>useIslandStore + IslandRemoteAction"]
        P2["管道 2 · 隐形安全事务引擎<br/>Worktree + Guardian + Hook + Rewind"]
        P3["管道 3 · 无感统一大脑<br/>CacheSafe + 3层记忆 + Vault + TeamDoc + Attribution"]
        P4["管道 4 · 隐形自愈大脑路由<br/>Auto-Pilot + 视/轻分流 + 429切号 + 默认脱敏"]
        P5["管道 5 · 桌面超级执行体<br/>bundled-runtime + windows-mcp + scrapling + chart-fs"]
        P6["管道 6 · 对话即协作<br/>WS team_signal + taskSessionMap + verificationSummary"]
    end

    TopLayer <--> CORE
    CORE <--> BottomLayer
```

---

## 二、前端信息架构大融合（7+N 页 → 3 个极简核心面 + 三入口接力）

本节借鉴 **Dia Browser**（对话即新标签页、`@` 多源上下文、`/` 技能渐进展开）、**Linear & Raycast**（单入口调用而非页面跳转）、**Craft.do & Perplexity**（默认极净阅读与对话画布，溯源与 Diff 按需渐进披露），对 `packages/web/src` 与 `packages/desktop` 实施结构性融合。

### 2.1 三大极简核心面详设

取消独立的 `HomePage` 与顶层 `ModelPage` / `PluginsPage` / `SettingsPage` 分立，合并 `plugins` 与 `collab` 重复路由，清理死链接 `new-task`（`packages/web/src/lib/palette/actions.ts`）与 `AccountMenu` 重复「设置」入口。左侧常驻 `Sidebar` 顶部仅保留核心面切换入口，其余画布空间全归对话流。

#### 1. 核心面 ①「对话主画布」（默认首屏）
- **吞并对象**：`HomePage.tsx` + `AssistantPage.tsx` + `ChatPage.tsx` + `MyTasksDialog.tsx` + `PluginHomeCards.tsx`。
- **界面形态**：
  - 打开软件即直面 `AssistantPage` 式极简输入区，零启动等待（`BootWave.tsx` 缩短至 `≤400ms` 瞬态或默认跳过），取消每次新建对话必弹的 `WorkspacePickerMenu` 阻断，直接落入当前/最近工作区。
  - 原 `HomePage.tsx` 的有效信息（首跑引导、待办提醒、可续聊摘要、`PluginHomeCards` 快捷入口）不再占满整屏，而是收敛为输入框上方**至多 1 条按需胶囊/轻提示**；无待办时彻底隐身，第二屏 4 张大统计卡取消。
  - `OrchestrationBar.tsx` 从 12+ 控件压缩至 **4 项核心控件**（返回、标题、合并后的「工作台/进度」单抽屉开关、搜索）；正常连接态隐藏「通道已连接/已恢复」胶囊，`0` 值计数 chip 不渲染；消息行上方的「编辑重发」默认隐藏，仅在 hover/focus（`ui-reveal`）显现。
  - 输入框 `+` 菜单从 7 项减为 **3 项**（「上传图片或文件」、引用工作区文件、语音），清理已下线的 Markdown/JSON 导出残留项与桌面端原生可替代的 `EmojiPicker`。

#### 2. 核心面 ②「团队大盘」（仅登录团队账号可见）
- **吞并对象**：`TeamPage.tsx`（含 `TeamWorkspace.tsx`、`TeamTaskBoard.tsx`）+ `HomePage.TeamActivityCard` + `MyTasksDialog.tsx`。
- **界面形态与权限边界**：
  - **单机模式彻底隐藏**该入口，登录团队账号后在侧栏显现。
  - 砍掉重型任务填表与表单派活页面，**退居「只读状态流 + 轻验收」**：把团队动态（原 `TeamActivityPanel` 与首页卡片重叠数据源）与待我审批的看板任务合流呈现，仅保留最简筛选。
  - 支持对已提交成果一键**「验收通过 / 退回」**；任何需要拆方案、认领开发、写周报、派任务的深度协作，点击任务卡片即通过 `taskSessionMap` 携带任务上下文直接切回 **核心面 ①「对话主画布」**，用自然语言一问一答完成。

#### 3. 核心面 ③「脑库与系统」（阅读为主 + 右上角三组收口抽屉）
- **吞并对象**：`KnowledgePage.tsx` + `PluginsPage.tsx`（`InterfacesPage.tsx`、`SkillsPage.tsx`、`PluginPageHost.tsx`）+ `ModelPage.tsx` + `SettingsPage.tsx`。
- **界面形态**：
  - **主体画布**：默认是极净阅读态的本地知识库（Vault），平时隐藏复杂三栏工具条，仅在进入编辑态时按需展开编辑器与实时预览；知识库规范检查（`StandardCheckDialog`）与日记正则（`VaultSettingsDialog`）转为后台默认应用。
  - **右上角「能力与系统」收口抽屉**：将原 3 个独立顶层管理页收敛为抽屉内的 3 组极简清单：
    1. **我的能力**：合并插件、技能、`MCP` 工具表与 `PluginToolPanel` 为单一开关卡片列表（不再要求用户区分三套概念或逐个工具勾选「交给模型」）；原 `PluginPageHost` 动态插件页作为该组内的按需浮层/卡片打开，不再无限撑长左侧栏。
    2. **模型驾舱**：仅暴露「账号/Key 接入（含 测试/停用/改Key/删除 4 动作）」与 **3 档意图模板**（省钱优先 / 难易均衡 / 稳健兜底）；原 `ProviderList` 5 子 Tab（20+ 参数）、`MorePanel` 5 子 Tab 与 `RoutingPanel` 6 字段规则表全部折入「开发者高级抽屉」。
    3. **本机偏好**：将原 `SettingsPage.tsx` 15 张卡合并为个人资料、外观（主题/色系/音效）、行为边界（可读可写目录 + 单一 2–3 档安全分段控件）、和鸣记住的偏好（合并 3 个记忆 Tab）、本机空间与更新。

---

### 2.2 「呼出 → 伴随 → 沉浸」三入口无缝接力闭环

打通 `QuickAsk`（桌面全局浮窗）、`灵动岛`（顶栏/桌面悬浮伴随胶囊）与 `对话主画布` 之间的断裂链路，形成单一任务生命周期：

```mermaid
sequenceDiagram
    actor User as 用户
    participant QA as QuickAsk 浮窗<br/>(quickAsk.js / quickAskBridge.ts)
    participant Main as 主进程路由 & 主窗<br/>(main.js / agentStream.ts)
    participant Island as 灵动岛神经中枢<br/>(useIslandStore / plugin-window.js)
    participant Chat as 对话主画布<br/>(ChatPage.tsx / ChatPageRuntime.tsx)

    User->>QA: Alt+Space 呼出（附带截图/文件/前台窗 Snapshot）
    alt 快路径：短知识查询 (<100ms)
        QA->>Main: quickAskBridge 本地 Vault 混合检索
        Main-->>QA: 秒出本地引用片段
        User->>QA: 点击「转入主会话」
        QA->>Chat: 派发 QUICK_ASK_TRANSFER_EVENT (含原问+命中片段)
        Chat->>Chat: 消费事件并自动建会话/定位输入区续聊
    else 执行路径：指令任务（如"整理桌面发票"）
        User->>QA: 回车提交执行指令
        QA->>Main: 安全白名单 IPC 投递主窗新建后台会话并隐藏浮窗
        Main->>Island: 推送 P2 TurnProgress 脉搏
        opt 遇到危险写操作 / 外发
            Main->>Island: 推送 P0 HITL 请求（渲染精简 Diff）
            User->>Island: 热键/一键「允许」
            Island->>Main: 经 IslandRemoteAction 回流主窗执行
        end
        Main->>Island: 推送 P3 完成 /「合入 or 撤回」胶囊
        User->>Island: 点击胶囊
        Island->>Chat: 沉浸直达目标会话与目标回合
    end
```

- **补齐 `QUICK_ASK_TRANSFER_EVENT` 消费**：当前 `packages/web/src/lib/vault/quickAskBridge.ts` 已定义并派发 `QUICK_ASK_TRANSFER_EVENT`，但 `packages/web/src` 尚无消费端。融合后在 `App.tsx` / `ChatPage.tsx` 注册全局监听：收到事件时若当前不在主对话面则切入核心面 ①，自动将 `query` 与召回的 Vault 片段（`hits`）注入新会话或当前草稿并聚焦输入框，彻底消除“搜到了却还要重新复制进主窗问一遍”的断层。

---

### 2.3 三个「1+1>3」跨功能化学反应（零新增学习成本）

1. **「对话即知识园丁（Zero-Touch Vault Loop）」**
   - **协同模块**：`ChatPageRuntime.tsx` × `quickAskBridge.ts`（本地混合检索）× `memory/attribution.ts` × `memory/memoryWriteBack.ts`。
   - **体验机制**：主对话回答涉及个人背景或项目资料时，后台静默触发同源本地 Vault 混合检索；流结束后在回答正文确定性嵌入 Perplexity 式 `[文件名 · L行]` 可点角标（点击在右侧轻滑预览原文，不打断当前对话、不切去知识库）；对于具备长期价值的问答结论，回答底部出现极轻的「沉淀到今日日记 / Inbox」胶囊，点击一键生成带 `[[双链]]` 的规范笔记，把知识库维护消融在自然对话里。
2. **「万能 `@` 与 `/` 渐进能力画布」**
   - **协同模块**：`ChatPageRuntime.tsx` 输入框 × `fileEdit` 工作区文件 × `vault/search.ts` × `teamTools` 任务列表 × `skills/markdown.ts` × `plugins/`。
   - **体验机制**：借鉴 Dia Browser 的 `@Tab` 范式，用户在主输入框键入 `@` 即可在同一下拉浮层模糊挂载本机工作区文件、Vault 笔记、我的团队任务或插件数据源；键入 `/` 仅保留高频核心动作（`/plan`、`/goal`、`/rewind`、`/init`）与已启用技能直达（`SLASH_COMMANDS` 从 10 个收口至 3–4 个内置命令 + 工作区自定义命令），用户无需为了“找功能”翻找 `PluginsPage`。
3. **「跨页随行安全事务（Ambient Safe-Edit）」**
   - **协同模块**：`TopBar.tsx` 灵动岛 × `hitl/gate.ts` × `worktree/bridge.ts` × `rewindCheckpoints.ts` × `TurnUndoBar.tsx`。
   - **体验机制**：发起高风险改动任务后，用户可立刻切往其他会话甚至切换其他软件。需要人工拍板的危险操作直接在灵动岛渲染精简 Diff 供确认；当后台事务完成文件改动，即便用户已不在原会话，灵动岛 P3 胶囊仍随行保留 **「看改动 / 合入 / 一键撤回」** 入口（并按配置窗口留存），让用户在心智上只需掌握 **「放行」** 与 **「撤回」** 两个动作。

---

## 三、底层六大隐形融合管道详设（附真实源码锚点与前后对照）

### 3.1 六大管道融合前后全景对照表

| 融合管道 | 融合前（存量碎片模块与断点） | 融合后（单一抽象接口） | 用户最终感知 |
| :--- | :--- | :--- | :--- |
| **管道 1：唯一动态神经中枢** | **6 处+**：`NotificationCenter` + 8 类 `ComposerBanner` + `OrchestrationBar` 12 控件 + `ToolApprovalModal` + `HomePage.NeedsAttention` + `notify-bridge` | `useIslandStore` + `IslandActivity` 单一投影总线（Web 顶栏与 Electron 悬浮岛共用 `scheduler.ts`） | 平时只有 1 颗墨点；只在待审批或完工时轻喊 |
| **管道 2：隐形安全事务引擎** | **7 套割裂机制**：`worktree:*` 4 按钮 + `/hooks` + 未接线的 `guardian` + `/rewind` + `TurnUndoBar` + `SafetyScope` + `/subagent write` | `SafeEditTransaction` 事务状态机（自动 Worktree + Guardian 预检 + 钩子 + 快照原子封装） | 改完只需二选一：**「合入」** 或 **「撤回」** |
| **管道 3：无感统一大脑** | **5 条孤立链**：3 层记忆 + `vaultMemory` 指针 + `AGENTS.md` + `SKILL.md` + `team_knowledge_*` | `UnifiedContextFabric`（`buildCacheSafeContext` 锁前缀 + 尾插汇总 + `matchUsage` 本地角标 + 异步沉淀） | 直接提问，自带 **`[来源]`**，答完顺手记住 |
| **管道 4：隐形自愈大脑路由** | **6 块手配**：`magpie-proxy` + `llmRoute` + `upstreamRetry` + `ImageModel` + `BackgroundModel` + `llmMask` | `ModelAutoPilot` 单层调度器（视/轻脑自动分流 + 429 同系切号 + 公网默认脱敏） | 只管连上账号，**零配置直接问** |
| **管道 5：桌面超级执行体** | **4 块分立**：`QuickAsk`(仅查库) + `windows-mcp`(20) + `scrapling`(16) + `chart-fs` / 本地 CPython | `AmbientCommandDispatcher` + 预热 `bundled-runtime` + 悬浮岛结果接力 | 全局呼出或**拖入文件问一句**，后台做完弹结果 |
| **管道 6：对话即协作** | **5 套分离**：4 个 `setInterval` + `teamBrief` + `taskSessionMap` + `team_*` + `MyTasksDialog` | `ChatTeamSync`（WS `team_signal` → 岛 → 绑定会话 → 自动拼接 `verificationSummary`） | 岛上点任务进对话，干完一键**「回填交差」** |

---

### 3.2 管道 1：唯一动态神经中枢（Single Dynamic Surface）

- **真实源码锚点与现网断点**：
  - 调度骨架已建成：`packages/web/src/lib/island/{types.ts, scheduler.ts, labels.ts, adapters.ts}`、`packages/web/src/store/island.ts` 及 `packages/web/src/components/island/{DynamicIslandPill.tsx, IslandCompactView.tsx, IslandExpandedView.tsx, cards/*}` 已实现 5 档优先级（`IslandPriority` 0–4）与克制展开规则（`shouldAutoExpand`）。
  - 现存 3 处断点：① `TopBar.tsx` 与 `App.tsx` 尚未挂载 `DynamicIslandPill` 与 `startIslandAdapters`；② `packages/web/src/lib/island/adapters.ts:140,148,152,153` 读取 `progress.conversationId`，而 `packages/web/src/lib/agentRuntime/turnProgress.ts` 的 `TurnProgress` 缺该字段导致当前 typecheck 报错；③ `packages/web/src/lib/team/teamSignals.ts` 的 `publishIsland` 未接入 `useIslandStore.upsertActivity`，主画布仍并存 `NotificationCenter.tsx`、8 类 `ComposerBanner.tsx`（`TurnUndoBar`、`ResumeBar`、`JobReadyBar`、`PlanReadyBar`、`GoalBar`、`RoundLimitHint`、`SubagentRuns`、`JobPanel`）及 `OrchestrationBar.tsx`。
- **融合耦合架构**：
  1. **状态投影总线化**：将 `useIslandStore` 升格为全局唯一状态投影总线，扩展 `IslandActivity` 联合类型以吸收 `plan-ready`、`goal-active`、`round-resume`、`team-signal` 等形态。
  2. **非阻塞横幅退场**：`ChatPageRuntime.tsx` 中常态非阻塞提示统一由 `adapters.ts` 投影为 `IslandActivity`（按 `P0` HITL 审批 > `P1` 紧急团队信号 > `P2` 执行脉搏/子代理 > `P3` 完工/12s 撤回胶囊 仲裁）；`ComposerBanner` 仅保留强耦合上下文的极简内联插槽（常态为 `0`），`NotificationCenter` 降级为岛内历史抽屉视图。
  3. **桌面跨窗闭环**：Electron 侧 `packages/desktop/plugin-window.js` 悬浮岛与 `packages/desktop/notify-bridge.js`（`notify:message`）共享 `dedupeKey` 与主窗焦点态——主窗前台聚焦时系统原生通知静默，由 `TopBar` 内嵌胶囊呈现；主窗失焦或最小化时无缝切由透明不抢焦点悬浮岛承接。

### 3.3 管道 2：隐形安全事务引擎（Silent Safe-Edit Loop）

- **真实源码锚点与现网断点**：
  - 7 处安全与回滚能力彼此割裂：① `packages/desktop/file-fs.js`（L2174–2227）与 `packages/web/src/lib/worktree/bridge.ts` 已实现 `worktree:check/create/diff/merge/discard/list`，但仅靠 `ChatPageRuntime.tsx:6424` 顶栏按钮手动触发；② `packages/web/src/lib/hitl/hookRunner.ts` 需手动 `/hooks on`；③ `packages/web/src/lib/hitl/guardian.ts`（`createGuardian` 只读模型预检与连续 3 次拒绝熔断）**已写好但尚未接入 `packages/web/src/lib/hitl/gate.ts`**；④ `packages/web/src/lib/fileEdit/rewindCheckpoints.ts:19-20` 仅通过 `localStorage` 捕获 `file_write/edit/patch`，明确无法回滚 `run_command`；⑤ `TurnUndoBar.tsx` + `file:undo`；⑥ `safetyScope.ts` + `workspaceRules.ts` + `execPolicy.ts`；⑦ `subagentWrite.ts`（`/subagent write on|off`）。
- **融合耦合架构**：在 `@heming/agent-core` 封装统一事务状态机 `SafeEditTransaction`：
  1. **执行前（Pre-Flight Gate）**：`createHitlGate`（优先级 `workspaceRules` deny > `execPolicy` > `safetyScope`）与已授权工作区的 `ToolHookRunner.run()` 串联；在默认「自动（`auto`）」安全档位下，对原本需要弹窗的 `ask` 项先路由给 `createGuardian.assess()` 做只读语义预检（低风险写目录前缀直接放行并记录审计，命中 `danger` 或企业强规仍直交 P0 人工审批，且严守 `HitlPolicy.floor <= write` 夹紧红线）。
  2. **执行中（Isolated Execution）**：轮次触发首个文件写或首个 `shell:run` 前，若 `worktree:check` 探测当前工作区为 Git 仓库，**静默自动创建轮次 Worktree**，并将 `worktreePath` 作为统一 `cwd` 注入 `file_*` 与 `shell:run` 工具；若非 Git 目录，则自动回退到 `rewindCheckpoints` + `file:write` 备份，并诚实记录所执行的 `commands` 列表边界。取消 `/subagent` 独立读写开关，子代理写权限直接继承当前会话 `SafetyScope` 并纳入同一事务。
  3. **收口后（Two-Verb Settlement）**：后台自动并行执行 `PostToolUse` 钩子与必要验证；对用户侧仅暴露两个最终动词——**「合入」**（触发 `worktree:diff` 校验无截断后执行 `worktree:merge` 并归档）与**「撤回」**（调用 `worktree:discard` 或 `rewindCheckpoints` 原子同步回滚文件与对话边界）。

### 3.4 管道 3：无感统一大脑（Unified Context & Memory Fabric）

- **真实源码锚点与现网断点**：
  - `buildCacheSafeContext`（`packages/web/src/lib/agentRuntime/cacheSafeContext.ts:41`，已接入 `ChatPageRuntime.tsx:3510`）已将 `systemPrompt` 拆分为静态前缀（`baseSection + rulesSection`），把 `runtimeSection/filesSection/memorySection/skillsSection` 挪入 `<heming-context-update>`。
  - `packages/web/src/lib/memory/recall.ts` 已融合 3 层记忆与 `vaultMemory.ts`（`≤500` 字同步指针）；`packages/web/src/lib/memory/attribution.ts`（`matchUsage`）可零成本计算引用重合；`packages/web/src/lib/memory/memoryWriteBack.ts`（`enqueueMemoryWrite`）支持异步写回 `inbox/`。
  - **主要断层**：`teamKnowledgeShare.ts` 严格禁止本地自动直连团队私密库，而 `packages/web/src/lib/capability/teamTools.ts:1432-1516` 虽已落地 `team_knowledge_list/search/read` 并返回 `sources[]`，却未与本地检索编排协同；`attribution.ts` 计算出的命中结果尚未渲染为正文可点 `[来源]` 角标；`memoryWriteBack` 仍偏向显式触发。
- **融合耦合架构**：构建 `UnifiedContextFabric`：
  1. **静态前缀锁死**：`systemPrompt` 仅保留静态人设 + 工作区 `AGENTS.md`（`projectRules.ts`），工具列表保持会话内固定（见 §4.1）。
  2. **统一尾插编排**：本地 3 层记忆、Vault 同步指针、按 `teamId` 严格隔离的团队已订阅规范摘要快照（经 `bindTeamShareUser` 在切号时自动清空隔离）、以及命中的 `SKILL.md` 摘要，统一注入**当前最新一轮** `user` 消息尾部的 `<heming-context-update>`。
  3. **零费用溯源与静默沉淀**：流式生成结束后，纯本地执行 `matchUsage()` 结合工具返回的 `sources[]` 生成正文内嵌 `[文件名 · L行]` 可点角标（侧滑预览原文）；后台由轻模型异步提炼一句关键经验，经 `enqueueMemoryWrite` 写入 `inbox/`（或由用户点「沉淀到今日日记」归档），全过程原始数据不出设备。

### 3.5 管道 4：隐形自愈大脑路由（Zero-Config Model Auto-Pilot）

- **真实源码锚点与现网断点**：
  - 能力分散在 6 处：`packages/desktop/magpie-proxy.js`（回环 CORS 透传至 `127.0.0.1:3425`）、`magpie-host.js`、`packages/web/src/lib/llmRoute.ts`（`streamChatRouted`，内置 8 档策略、`MAX_ASKS = 6`、`TRANSIENT_REASKS = 2`）、`packages/web/src/lib/agentRuntime/upstreamRetry.ts`（`MAX_UPSTREAM_RETRIES = 2`）、`packages/web/src/lib/modelCaps.ts`（`lookupCapability` 含 `supportsVision`/`contextWindow`）、`packages/web/src/lib/llmMask.ts`（`maskMessages` 默认关闭）及 `packages/web/src/components/model/` 下大量手配面板（`ImageModelSettings`、`BackgroundModelCard`、`RoutingPanel`、`MorePanel`）。
- **融合耦合架构**：合并为单一 `ModelAutoPilot` 调度器：
  1. **消除嵌套重试放大**：拆除 `agentStream.ts` 外层重复重试（详设见 §4.3），由单层状态机接管退避、`429`/额度耗尽时在未吐字前同系无感切号（写入 `llmHealth` 冷却账本）。
  2. **多模态与轻重任务自动分流**：检测到消息含图像（`isVisionImage`）时自动将候选链过滤至 `lookupCapability().supportsVision === true`；将上下文压缩摘要（≥80% 水位后台预生成，彻底静默 `/compact`）、记忆提炼、`Guardian` 预检等后台任务自动路由至低延迟轻量模型，取消独立的看图模型与后台模型手动绑定卡片。
  3. **公网默认出站脱敏**：保留 `llmMask.ts` 逐连接可覆盖能力的同时，将默认策略翻转为**「非回环公网端点默认开启 `maskMessages`、本地 `127.0.0.1` / `localhost` 端点自动直通」**，并持续扩充常见凭据与证件正则形状。

### 3.6 管道 5：桌面零摩擦超级执行体（Ambient Desktop Hands）

- **真实源码锚点与现网断点**：
  - `packages/desktop/main.js`（`QuickAsk` 生命周期）+ `packages/desktop/quickAsk.js` + `packages/web/src/lib/vault/quickAskBridge.ts` 仅把 `QuickAsk` 用作本地 Vault 混合检索小窗。
  - `packages/desktop/bundled-runtime.js` 已内置隔离可重定位的 **CPython 3.12（`python -I`）** 与预打包的 `windows_mcp`、`scrapling` 及去重共享 Node 驱动；`packages/web/src/lib/mcp/presets.ts` 已注册 `mcp-windows-desktop`（共 20 工具，默认仅自动开启 6 个只读 `safeTools`）与 `mcp-scrapling`（共 16 工具，默认开启 8 个只读 `safeTools`）；`packages/desktop/chart-fs.js` 固定安全导出图表至 `~/Heming/charts/*.html`。
- **融合耦合架构**：升级 `QuickAsk` 为 `AmbientCommandDispatcher` 桌面统一执行入口：
  1. **双路自动分流**：用户按下 `Alt+Space` 瞬间完成一次性的前台窗只读 `Snapshot` 与剪贴板密钥脱敏读取；纯查库短问走 `<100ms` 本机 `hybridSearch` 秒出引用；拖入多文件、截图、网页 URL 或输入指令时，经白名单 IPC 静默投递主窗 `agentStream` 在后台建会话开跑。
  2. **全栈本地重活闭环**：大表格清洗与批量文件改名在本地隔离 CPython 与 `__heming_files`（`path-guard.js` 沙箱 + `file_undo` 留底）闭环完成，需要可视化时自动经 `chart-fs.js` 输出可交互 HTML 图表。
  3. **零切窗 HITL 审批**：涉及 `windows-mcp` 键鼠操作 / PowerShell 或 `scrapling` 写态操作时，绝不越权免问，统一由悬浮灵动岛弹出 P0 确认卡片，确认后继续后台运行并将图表/结果直达入口投递回灵动岛。

### 3.7 管道 6：对话即协作（Chat-First Team Sync）

- **真实源码锚点与现网断点**：
  - 服务端 `packages/server/src/teamSignals.ts` 已实现脱敏（`≤60` 字、`dedupeKey` 稳定）的 `team_signal` WS 推送（`p0_interrupt` / `p1_aggregate` / `p2_silent`）→ `packages/web/src/lib/team/teamSignals.ts`（`handleTeamSignal`）→ `packages/web/src/lib/team/teamIslandAdapter.ts`（`toIslandActivity`）。
  - 现存问题：`TeamPage.tsx` 与 `TeamWorkspace.tsx` 仍同时保留 **4 个冗余 `setInterval` 轮询**（`ROSTER_POLL_MS`、`FEED_POLL_MS`、`SYNC_POLL_MS`、`WORKSPACE_POLL_MS`）与 `window.focus` 全量重拉，且 `home` 挂载存在 5ms 内并发双请求；`publishIsland` 尚未接通。
  - 底座就绪：`teamBrief.ts`、`taskSessionMap.ts`（`heming.teamTaskSessions.v1` 本机持久化 `taskId ↔ conversationId`）、`packages/shared/src/schemas.ts`（已含 `verificationSummary`、`acceptanceCriteria`、`constraints`）、`reviewPrecheck.ts` 与 `capability/teamTools.ts`（含 19+ `team_*` 工具）。
- **融合耦合架构**：打造 `ChatTeamSync` 纯事件协作环：
  1. **废除轮询，纯 WS + 去重缓存**：彻底移除 4 个 `setInterval`，改为 `subscribeTeamSignals` 增量刷新 + 断线重连补偿（`reconnect sync`）+ `visibilitychange` 轻校验，并在共享请求层增加 **500ms 请求去重 / SWR 缓存**，根治首页并发双请求与 SQLite 并发读压力。
  2. **岛内直达任务上下文**：点击灵动岛「待处理任务 / 被退回 / 待验收」经 `taskSessionMap` 秒切对应任务会话，并在当前轮 `<heming-context-update>` 自动挂载该任务的 `acceptanceCriteria`、`constraints` 与关联 `knowledgeDocIds`。
  3. **一键自动回填交差**：当会话绑定了 `taskId` 且任务收口时，本地确定性聚合 `sessionChanges`、`rewindCheckpoints.commands` 与 `turnProgress` 生成结构化 `verificationSummary`，在灵动岛/对话末尾呈现一键**「预检并交差」**（调用 `reviewPrecheck` + `team_task_update`），原始聊天记录全程保留在本机，绝不上传服务端。

---

## 四、三大底层硬核卡点与工程解法

### 4.1 卡点 1：KV Cache 前缀冻结与动态上下文尾插防击穿（管道 3 + 管道 6）

- **源码根因证据**：
  - `packages/web/src/lib/agentStream.ts:1636` 通过 `observeFingerprint(conversationId, fingerprintOf(systemTexts, toolsForRequest()))` 旁路监测提示缓存断裂；
  - 虽然 `buildCacheSafeContext`（`packages/web/src/lib/agentRuntime/cacheSafeContext.ts:41`）已把大部分动态段落拆进 `dynamicUpdate`，但一旦将含实时变动任务计数/成员状态的 `teamBrief`（`packages/web/src/lib/team/teamBrief.ts`）、带当前时间戳的字段或随着对话动态增删的 MCP/Skill 工具 schema 塞入 `systemPrompt` 或 `toolsForRequest()`，每轮请求都会触发供应商 KV Cache 前缀全量重算；同时，若历史轮次消息体内已存在的 `<heming-context-update>` 被改写或重排，同样会击穿前置缓存。
- **工程解法**：
  1. **前缀两要素严格不可变**：会话生命周期内，`systemPrompt` 仅包含静态人设 + 工作区 `AGENTS.md`；`toolsForRequest()` 只注册固定核心工具集 + 延迟发现句柄（`tool_search`），新增技能或按需 MCP 能力通过工具调用结果返回 schema/指令，**严禁在会话中途变更 `tools` 数组**。
  2. **仅对当前末轮做动态尾插，历史逐字节冻结**：`teamBrief` 实时统计、任务约束（`acceptanceCriteria`）、本地记忆与团队规则摘要仅通过 `appendContextUpdate` 拼接在**最新一条 `user` 消息尾部**；历史回合中原有的 `<heming-context-update>` 块在后续工具轮中**逐字节保持原样**（仅在到达 80% 安全水位触发后台静默压缩边界时统一折叠清理）。
  3. **零二次 LLM 调用溯源**：正文 `[来源]` 角标完全依赖流结束后的本地 `attribution.ts:matchUsage()` 与工具回传的 `sources[]` 确定性匹配渲染，严禁为生成引用角标额外发起一次 LLM 请求。

### 4.2 卡点 2：`run_command` 逃逸 `rewind`、Worktree 内存态泄漏与信任域隔离（管道 2 + 管道 1 + 管道 5）

- **源码根因证据**：
  - `packages/web/src/lib/fileEdit/rewindCheckpoints.ts:19-20` 注释明确记录：检查点仅捕获和鸣自带写工具（`file_write` / `file_edit` / `file_patch`），`run_command` 产生的构建或文件副作用无法回滚；
  - `packages/desktop/file-fs.js:1736` 的 `WORKTREE_SESSIONS` 仅保存在主进程内存 `Map` 中，应用崩溃或强杀重启后即丢失索引，遗留孤儿 `heming/wt-*` 分支与磁盘工作树；
  - `packages/desktop/file-fs.js:1981-1995` 的 `isTrustedSender` 严格执行 fail-closed 校验，拒绝主窗口 `webContents` 之外的一切渲染进程（包括悬浮岛 `plugin-window.js` 与 `QuickAsk`）直接调用 `file:*` 或 `worktree:*`。
- **工程解法**：
  1. **Worktree 统管文件工具与 Shell 工作目录**：在 Git 工作区中，`SafeEditTransaction` 于轮次首次写操作或首次 `shell:run` 之前静默触发 `worktree:create`，并将返回的 `worktreePath` 统一注入 `file_*` 与 `shell:run` 的 `cwd`，将命令行生成/修改的代码与构建产物一并锁入可验证的 `worktree:diff` 沙箱，实现真正全量可验证的「合入 / 撤回」；对于非 Git 目录，诚实降级为 `rewindCheckpoints` 并在撤回提示中附带 `commands` 清单。
  2. **Worktree 元数据落盘与启动 GC**：将 `WORKTREE_SESSIONS` 状态持久化写入 `worktreeStateDir/sessions.json`（含 `sessionId`、`repoRoot`、`worktreePath`、`branch`、`createdAt`、`conversationId`）；主进程启动时自动扫描孤儿 `heming/wt-*` 目录与记录，对无活跃会话关联且工作区干净的节点自动清理，有未合并改动者投影为灵动岛恢复提示。
  3. **严守 Hub-and-Spoke 权限边界（绝不放宽 `isTrustedSender`）**：绝对禁止为了方便悬浮岛或 `QuickAsk` 操作而放宽 `file-fs.js` 的 `isTrustedSender` 检查。悬浮窗与 `QuickAsk` 永远只持有最小权限白名单 IPC（触发投递/发送操作指令），所有高危决策（`hitl:decide`、`worktree:merge`、`worktree:discard`）统一打包为受约束的 `IslandRemoteAction`，经主进程验证后转发回**主窗口信任域**执行闭环。

### 4.3 卡点 3：`18 倍` 重试放大风暴、出站脱敏默认关闭与跨包双轨漂移（管道 4 + 管道 1 + 管道 6）

- **源码根因证据**：
  - **双层嵌套重试**：`packages/web/src/components/chat/ChatPageRuntime.tsx:3084` 将 `deps.streamChat` 装配为 `streamChatRouted`（`packages/web/src/lib/llmRoute.ts:77-79` 内置 `MAX_ASKS = 6`、`TRANSIENT_REASKS = 2`），而外层编排 `packages/web/src/lib/agentStream.ts:1738-1775` 又套了一层 `for (let attempt = 0; ; attempt += 1)` 循环（`MAX_UPSTREAM_RETRIES = 2`，共最多执行 `1 + 2 = 3` 轮）。在单次 `429` 或瞬时网络异常下，外层 `3` 轮 × 内层最多 `6` 次请求 = 最多触发 **`18` 次上游请求放大风暴**；
  - **脱敏缺口**：`packages/web/src/lib/llmMask.ts:21` 明确标注 `LlmProfile.mask` 默认关闭，普通用户几乎不会手动逐个打开；
  - **跨包越层引用与当前编译红灯**：`@heming/cli` 存在反向相对路径引用 `packages/web/src/lib` 与 `evals/runner`，与 Web 端 HITL 拦截顺序发生口径漂移（导致 `packages/cli/src/run.test.ts:154` 失败及 `tooling.ts:179` 报错），同时 `@heming/web` 存在 `island/adapters.ts` 与 `teamSignals.test.ts` 共 7 处 TS2339 未收口字段。
- **工程解法**：
  1. **拆除双层嵌套，收敛为单层 `AutoPilot` 状态机**：当 `deps.streamChat` 为自管理路由的 `streamChatRouted` 时（或统一将退避/冷却下沉进 `AutoPilot`），**禁用 `agentStream.ts:1738` 的外层 `MAX_UPSTREAM_RETRIES` 循环**，由单层 `AutoPilot` 统一控制硬顶 `MAX_ASKS = 6`（含同系 429 切号与瞬时退避），将最坏请求放大倍数从 **`18x` 直降至 `6x`（降低 67%）**。
  2. **公网默认脱敏策略**：`LlmProfile.mask` 缺省逻辑调整为「对非 `127.0.0.1` / `localhost` 端点默认启用 `maskMessages`，本地端点自动直通」，保留用户单连接显式关闭选项与本机对照图例。
  3. **协议下沉 `@heming/agent-core`**：先修齐 Web/CLI 既有编译与单测红灯，随后分步将纯 TS 核心模块（`llmMask`、`SafeEditTransaction`、`hitl/gate`、`execPolicy`、`workspaceRules`、`cacheSafeContext`、`island` 协议类型）下沉至 `packages/agent-core/src/`，彻底切断 `@heming/cli` 对 `web/src/lib` 与 `evals/runner` 的反向相对路径依赖。

---

## 五、四波次融合实施路线图（Phase 0 → Phase 3）

本路线图与 `05` 号审计文档的 `Wave 0–3` 严格对齐，坚持**先止血复绿、再合流中枢、再拆重试风暴、最后完成事务/大脑与三核心面收口**。

| 实施波次 | 核心主题 | 关键行动清单（按依赖顺序） | 验收门禁（Definition of Done） |
| :--- | :--- | :--- | :--- |
| **Phase 0**<br>*(止血复绿)* | **修红灯、清垃圾、稳单测** | 1. 补齐 `TurnProgress.conversationId` 与 `IslandActivity` 联合类型缺口（修复 `island/adapters.ts` 与 `teamSignals.test.ts` 7 处 TS2339）；<br>2. 修复 `@heming/cli` `tooling.ts:179`、`tooling.test.ts:194`（2 处 TS2345）及 `run.test.ts:154` 安全校验优先级漂移；<br>3. 合并 `plugins` 与 `collab` 重复路由，修复 `vite.config.ts` JSON import 告警与首页 5ms 并发双请求；<br>4. 清理根目录 `.tmp-*` 遗留产物并完善 `.gitignore`。 | `pnpm typecheck`、`pnpm --filter @heming/cli test`、`pnpm --filter @heming/server test`、`pnpm design:audit` 全量变绿。 |
| **Phase 1**<br>*(管道 1 + 6)* | **灵动岛挂载与团队纯 WS 合流** | 1. 将 `DynamicIslandPill` 正式挂载至 `TopBar.tsx` 中心槽，启动 `startIslandAdapters`，打通 `useIslandStore` 与 `plugin-window.js` / `notify-bridge.js` 的 `IslandRemoteAction` 单向回流；<br>2. 收口 8 类 `ComposerBanner` 与 `OrchestrationBar`（12+ → 4 项），非阻塞态全部进岛，消退 `NotificationCenter` 重复抢屏；<br>3. 接通 `teamSignals.ts` 的 `publishIsland`，撤除 `TeamPage` / `TeamWorkspace` 4 个 `setInterval` 轮询，补齐 500ms 请求去重与 `taskSessionMap` 会话自动回填 `verificationSummary`；<br>4. 在 `ChatPage.tsx` 接入 `QUICK_ASK_TRANSFER_EVENT` 消费。 | 主画布常态 0 横幅干扰；灵动岛能完整承接 P0 审批、P1 团队信号与 P2 运行脉搏；`QuickAsk` 点击转入主会话零丢失续聊。 |
| **Phase 2**<br>*(管道 4)* | **拆 18 倍重试风暴与零配置 Auto-Pilot** | 1. 移除 `agentStream.ts` 与 `streamChatRouted` 的双层嵌套重试，收敛为单层 `ModelAutoPilot`（硬顶 `MAX_ASKS = 6`）；<br>2. 实现带图自动过滤 `supportsVision`、后台压缩/提炼任务自动路由轻模型、429 同系无感切号；<br>3. 将 `llmMask` 调整为公网端点默认开启、回环直通；<br>4. 将 `ModelPage` 收敛为「账号接入（4 常规动作）+ 3 档模板卡」，其余 20+ 参数折入开发者高级抽屉。 | 模拟 429 压测下上游请求次数严格 ≤ 6；带图与后台任务免手动配置自动选脑；公网请求默认完成凭据占位脱敏。 |
| **Phase 3**<br>*(管道 2+3+5 + 3面收口)* | **隐形 Worktree 事务、统一大脑与 3 核心面定型** | 1. 在 `@heming/agent-core` 落地 `SafeEditTransaction`（接入 `createGuardian`、`ToolHookRunner`、Git 自动 `worktree:create` + 统一 `cwd`、非 Git 回退 `rewindCheckpoints`、`sessions.json` 重启 GC），主窗与灵动岛仅留「合入 / 撤回」；<br>2. 落地 `UnifiedContextFabric`（严格锁前缀、当前轮尾插、`matchUsage` 正文 `[来源]` 角标、异步记忆沉淀）与 `AmbientCommandDispatcher`（`QuickAsk` 后台拉起 `windows-mcp` / `scrapling` / CPython）；<br>3. 完成「7+N 页 → 3 个极简核心面」UI 最终收口，并把纯 TS 核心下沉至 `@heming/agent-core`、拆分 `ChatPageRuntime.tsx` 等上帝文件。 | `HomePage` 中转站正式退役；首屏直入极简对话主画布；`run_command` 纳入 Worktree 可撤回闭环；`@heming/cli` 与 `@heming/web` 零跨源码相对引用，KV Cache 命中率稳定无每轮击穿。 |
