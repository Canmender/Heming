# 和鸣（Heming）存量代码极简化审计与重构指南

> **上级宪法**：本文档严格遵循 **[04 · 和鸣极简产品纲领：回归一问一答的终极 Top 10](./04-simplicity-first-top10.md)** 确立的「零配置默认聪明、零多余功能操作、一切回归一问一答」北极星原则与「减法自检 5 问门禁」。  
> **审计性质**：本报告由三路只读源码巡检与真实检验命令（会话外壳、设置/模型/非会话页、运行时/代码架构/测试体检）交叉汇总而成。**当前阶段仅输出权威审计报告与重构路线图，未修改任何业务源码。**  
> **核心诊断**：和鸣已经具备「一问一答」的骨架与强悍底座（`magpie` 本地网关、`hitl` 安全闸门、`file_undo` 快照撤回、WS 推送、`agentContext` 自动预算压缩），但**控制面严重过载、底层 CLI 旋钮全量表单化、跨包双轨与历史临时垃圾堆积**，导致普通用户面对大量低频按钮与技术名词，且研发门禁出现 **3 处真实红灯**。

---

## 一、本体代码真实检验测试体检表

本节所有结果均来自审计期真实命令行实测（只读运行，未修改任何源码）：

| 检验命令 / 范围 | 实测结果 | 耗时 / 规模 | 关键报错、告警与根因定位 |
| :--- | :---: | :--- | :--- |
| **`pnpm typecheck`**<br>(`pnpm -r build && pnpm -r typecheck`) | **FAIL**<br>(exit 2) | 2.58s | `@heming/shared` build 与 `plugin-kit/plugins/pet-widget` vite build（5.72MB）通过；在 **`@heming/cli`** 阻断退出，暴露 **2 处 TS2345**：<br>1. `packages/cli/src/tooling.ts:179`：`ApprovalChoice \| null` 不可赋给 `ApprovalChoice`<br>2. `packages/cli/src/tooling.test.ts:194`：缺少必填属性 `allowDanger` |
| **`@heming/web` typecheck**<br>（单独补跑） | **FAIL**<br>(exit 2) | — | 共 **7 处 TS2339**（未完成的字段迁移半成品）：<br>1. `packages/web/src/lib/island/adapters.ts:140,148,152,153`：`TurnProgress` 缺 `conversationId`<br>2. `packages/web/src/lib/team/teamSignals.test.ts:98,99,100`：`IslandActivity` / `IslandHitlActivity` 缺 `eventType` / `title` / `summary` |
| **`@heming/agent-core` / `@heming/server` / `@heming/desktop` / `@heming/setup` 校验** | **PASS**<br>(exit 0) | — | `agent-core`、`server` `typecheck` 通过；`desktop`、`setup` 的 `node --check` 语法检查通过 |
| **`pnpm design:audit`**<br>(`node scripts/design-audit.mjs`) | **FAIL**<br>(exit 1) | 30.32s | 1. **默认全量跑失败**：报 `[audit] 失败：等待「登录表单」超时`（`vite` 冷编译 `packages/web/src/lib` 下 **727 个文件**，25s 内未渲染出登录表单或与并发编译抢占资源）<br>2. **带参数预热跑**（`--verbose --widths=1440x900`）可完成登录并扫完 8 页及子页签（`横向溢出 / 对比度不合格 / 11px正文` 均 `0 ✓`），但暴露 **2 项性能/结构问题**：① 首页挂载 **5ms 内**并发重复请求两次 `/api/workspaces`、`/api/conversations`、`/api/team`、`/api/team/activities`（`200` 紧跟 `304`）；② **`plugins` 与 `collab` 两个路由渲染完全相同的 3 个子视图**（本体 / `~技能` / `~MCP`） |
| **`pnpm --filter @heming/cli test`** | **FAIL**<br>(exit 1) | 8.75s<br>23 文件<br>535 pass / 1 fail | **`packages/cli/src/run.test.ts:154` 失败**：测试期待 `"CLI 未授权危险工具"`，实际返回 `"复合命令需要人工确认，CLI 没有人可以确认，按拒绝处理"`。<br>**根因**：`packages/cli/src/tooling.ts` 先命中 `execpolicy` 拒绝规则而非 `--allow-danger` 门禁（CLI 与 Web 安全校验顺序口径漂移） |
| **`pnpm --filter @heming/server test`**<br>(`node scripts/test-each.mjs`) | **PASS**<br>(exit 0 / 有隐患) | 49.4s<br>23/23 文件 | 需依赖 `test-each.mjs` 逐文件拆独立进程跑通；期间 `src/skillHub.test.ts` 与 `src/team.test.ts` 各发生 **1 次 worker 原生崩溃（exit 1）**，重跑第 2 次才通过（存在 SQLite/原生并发稳定性隐患） |
| **`pnpm --filter @heming/shared test`** | **PASS** | 0.54s | 9 文件 130 例全过 |
| **`pnpm --filter @heming/agent-core test`** | **PASS** | 0.14s | 2 文件 8 例全过 |
| **`pnpm --filter @heming/web test`**<br>(选跑 `designScales` + `tokens`) | **PASS**<br>(有告警) | 2.00s<br>2 文件 352 例 | 352 例全过；存在 `packages/web/vite.config.ts:7:20` JSON import 缺少 `with { type: 'json' }` 告警 |

> **当前 3 处真实红灯汇总（Wave 0 首要止血目标）**：  
> 1. **`@heming/cli`**：`tooling.ts:179` & `tooling.test.ts:194`（2 处 TS2345）+ `run.test.ts:154` 安全拦截顺序单测失败；  
> 2. **`@heming/web`**：`island/adapters.ts` & `teamSignals.test.ts` 共 7 处 `TurnProgress` / `IslandActivity` 字段迁移未完导致的 TS2339；  
> 3. **`design:audit`**：Vite 冷启动等待登录表单超时（25s 阈值 / 727 个 lib 文件编译重）+ 首页 5ms 并发双请求 + `plugins`/`collab` 重复路由。

---

## 二、瘦身全景量化对比表（改造前 vs 极简目标态）

| 审计维度 | 改造前现状（实测源码数量与位置） | 极简目标态（`04` 号宪法对齐） | 核心减法动作 |
| :--- | :--- | :--- | :--- |
| **会话顶栏**<br>(`OrchestrationBar.tsx`) | **12+ 控件（2 行顶栏）**：第 1 行含返回、标题、2 枚事实 chip（工具调用数 / 后台任务数），`right` 槽堆叠 **7 组控件**（通道状态 chip、`通道已恢复` chip、Worktree 沙箱 3 控件、`我的任务`+角标、`会话进度`、`产物预览`、`搜索 Ctrl+F`）；第 2 行 **3 个页签**（`对话` / `轨迹` / `上下文`） | **4 项核心控件**：返回 + 标题 + 进度/产物单一抽屉开关 + 搜索（仅沙箱激活或断连异常时按需露 1 枚状态胶囊） | 合并右栏双开关；隐去正常态通道胶囊与 `0` 值计数 chip；Worktree 平时收进 `+` 或仅激活态显露 |
| **输入区上下叠层**<br>(`ChatPageRuntime.tsx`) | **8 类 `ComposerBanner` 子组件**（`TurnUndoBar`、`ResumeBar`、`JobReadyBar`、`PlanReadyBar`、`GoalBar`、`RoundLimitHint`、`SubagentRuns`、`JobPanel`）+ `TodoPanel` + `UnboundModelNotice` + `notices`（2 条+折叠）+ `steer-pending` + `ContextMeter` + `TurnProgressLine`（双位）+ 底部 `conversation-meter` | **常态 0 横幅 / 有事 ≤1 条**：仅在异常中断、计划待拍板或本轮刚改文件时出现 ≤1 条上下文横幅 | 合并作业/子代理条为单一后台任务胶囊；移除压缩提示与冗余断点横幅；进度/模型收敛 |
| **输入框 `+` 菜单**<br>(`ChatPageRuntime.tsx`) | **7 项**：表情（`EmojiPicker`）、图片、文件、工作区文件引用、语音输入二级菜单、**导出 Markdown、导出 JSON** | **3 项**：统一「上传图片或文件」、引用工作区文件、语音 | 合并图片/文件选择器；移除桌面端原生可替代的 `EmojiPicker`；清理已下线的残留导出项 |
| **`/` 斜杠命令**<br>(`slashCommands.ts`) | **10 个内置命令**：`/compact` `/plan` `/goal` `/subagent` `/status` `/rewind` `/notify` `/hooks` `/init` `/help`（另有最多 20 个 `.heming/commands/*.md`） | **3–4 个高频核心**：`/plan`、`/goal`、`/rewind`（及按需 `/init` + 工作区自定义命令） | `/compact` 彻底静默；`/subagent` `/hooks` 并入统一权限与首次信任；`/help` `/notify` `/status` 退隐 |
| **消息行工具栏**<br>(`ChatPageRuntime.tsx` / `MessageRow.tsx`) | 每条用户消息上方常驻整行 `branch-switcher` + `编辑重发`（哪怕无分支）；右侧 `重答` + `复制` | **常驻 0 干扰行**：仅存在多分支时常驻 `1/2` 切换器 | 「编辑重发」改入 hover/focus `ui-reveal` 组 |
| **设置页**<br>(`SettingsPage.tsx` / `registry.ts`) | **4 个 Tab / 15 张功能卡**（13 张进注册表 + 2 张未进表 `MemorySettingsPanel`、`QuickAskShortcutCard`），含 9 类底层存储明细、Token 压缩公式、DPAPI 术语、3 类学术记忆名词 | **核心 4–5 项**：个人资料、外观（主题/色系/音效）、行为边界（可读可写目录 + 简约安全档位 + 补充个人偏好）、和鸣记住的偏好、本机空间与更新 | 合并 `StorageUsageCard`+`KeyStorageCard`；合并记忆 3 Tab；`ContextSettings` / `BackgroundModel` / `NetworkPolicy` 静默或折叠 |
| **模型页**<br>(`ModelPage.tsx` / `model/*`) | 2 一级 Tab、**16+ 服务商卡片**、自定义来源 4 字段、每家展开「高级」含 **5 子 Tab（20+ 可配参数）**、`MorePanel` **5 子 Tab**、`RoutingPanel` **6 字段规则表+5 组设置**、`AgentPanel` 逐工具设模、手动签到与手动切号提示 | **一键来源 + 3 模板，其余折叠**：来源仅留「测试 / 停用 / 改 Key / 删除」4 动作；路由仅留 3 张模板卡（难易分流 / 省钱优先 / 稳健兜底） | 20+ 调流/请求参数、`MorePanel` 5 Tab、手工规则表、`GlobalModelSettings`、`SearchProviderSettings` 全部折叠进 CLI 或高级诊断抽屉；429/视觉/轻模型后台静默 |
| **团队页实时同步**<br>(`TeamPage.tsx` / `TeamWorkspace.tsx`) | 已接入 `subscribeTeamSignals` WS 推送（L304 / L306），却同时保留 **4 个 `setInterval` 轮询**（`ROSTER_POLL_MS`、`FEED_POLL_MS`、`SYNC_POLL_MS`、`WORKSPACE_POLL_MS`）+ `window.focus` 全量重拉 + 首页 5ms 并发双请求 | **纯 WS 事件驱动 + 断线重连补偿**（`reconnect sync`）+ `visibilitychange` 轻校验 + 共享层 **500ms 请求去重 / SWR 缓存** | 消除无效轮询与 SQLite 并发读压力；团队「动向」与任务多处重复入口收口，协作回归一问一答 |
| **全局导航与插件/MCP**<br>(`SidebarNav.tsx` / `InterfacesPage.tsx` / `pages.ts`) | 7 个固定宿主页 + `AccountMenu` 重复「设置」+ `plugins`/`collab` 双路由同屏 + MCP 表与 `PluginToolPanel` 双区呈现 + `actions.ts` 死链接 `new-task` | **唯一路由 + 单一工具开关视图**：无死链接、无重复菜单、安装即自动连接 | 移除 `AccountMenu` 重复设置、合并 `plugins`/`collab`、移除 `new-task` 与废弃 `staff` 筛选 |

---

## 三、全量【合并】清单

### 3.1 UI 入口与视图合并

| 序号 | 合并项 | 涉及真实文件路径 | 具体合并方案 | 性能 / 体验效果评估 |
| :---: | :--- | :--- | :--- | :--- |
| **M01** | **会话右栏双开关二合一** | `packages/web/src/components/chat/ChatPageRuntime.tsx`<br>`packages/web/src/components/chat/ProgressPanel.tsx` | 顶栏右侧「会话进度」与「产物预览」两个独立 `IconButton` 打开的本就是同一个 `ProgressPanel`（`progress` / `artifacts` 两 Tab），合并为单一「工作台/进度」开关（有新产物时自动高亮角标或切 Tab）。 | 减少顶栏冗余图标，零功能损失。 |
| **M02** | **进程 / 子代理状态条合并** | `packages/web/src/components/chat/ComposerBanner.tsx`<br>`SubagentRuns.tsx`、`JobPanel.tsx`、`JobReadyBar.tsx` | 将 `ComposerBanner` 下堆叠的 3 类任务条合并为单一「后台任务胶囊/抽屉」：仅在有运行中或刚完成任务时显示单行摘要，点开再展开子代理或 Shell 日志与停止按钮。 | 不降智、大幅缓解输入框上方视觉挤压。 |
| **M03** | **「新对话」与工作区选择合并** | `packages/web/src/components/AssistantPage.tsx`<br>`packages/web/src/components/sidebar/ConversationRail.tsx` | 复用 `AssistantPage` 空态已实现的「直接输入第一句自动在默认工作区建会话」机制，取消每次点「新对话」必弹的 `WorkspacePickerMenu` 阻断，改为直接落入当前/最近工作区（悬停组头 `+` 或建好后顶部微标签改区）。 | 减少 1 次阻断点击，实现首句零摩擦进入。 |
| **M04** | **侧栏底部重复「设置」入口合并** | `packages/web/src/components/sidebar/Sidebar.tsx`<br>`packages/web/src/components/sidebar/AccountMenu.tsx` | `Sidebar` 栏底已有「设置」行，`AccountMenu` 弹层第一项又重复出现「设置」。移除 `AccountMenu` 里的重复项，弹层仅保留账号身份与「退出登录」。 | 消除同位置双入口歧义，零功能损失。 |
| **M05** | **模型切换原地轻量浮层化** | `packages/web/src/components/chat/ModelSwitcher.tsx`<br>`packages/web/src/components/chat/UnboundModelNotice.tsx` | 将全屏居中 `Dialog` 式 `ModelSwitcher` 与 `UnboundModelNotice` 里的内联 `<select>` 收敛为同一源组件：贴近模型 pill 上方的轻量 `MenuPopover`，点一下直切（仅限需要主动覆盖路由的场景）。 | 切换更快，不打断当前对话视线。 |
| **M06** | **上下文 / 消耗展示多入口收敛** | `packages/web/src/components/chat/OrchestrationBar.tsx`<br>`TurnProgressLine.tsx`、`ContextView.tsx`、`TrajectoryView.tsx` | 收敛顶栏「上下文」Tab、底部 `conversation-meter`、`TurnProgressLine`（流尾/框下双位）多处重复信息，保留底部极简 `conversation-meter`（悬浮看详情）或将轨迹与上下文合入右侧检查器。 | 减少主战场视觉噪音与重复渲染。 |
| **M07** | **设置页安全档位与免问下限合并** | `packages/web/src/components/settings/HitlPolicyCard.tsx` | 将让用户理解两遍的「确认档位（3 选 1）」与「免问下限（`read`/`write`）」合并为单个 2–3 档分段控件（如「谨慎：每次询问 / 标准：自动读、写前询问」），默认折叠 20 条审计日志。 | 降低认知门槛，同时保留核心策略夹紧防线。 |
| **M08** | **设置页存储与密钥安全合并** | `packages/web/src/components/settings/StorageUsageCard.tsx`<br>`packages/web/src/components/settings/KeyStorageCard.tsx` | 将 9 类 IndexedDB/SQLite/localStorage 键名字节明细与 `Windows DPAPI`/`heming.e2e.chains` 纯说明卡合并为「本机空间与安全」一行摘要（健康绿点 + 一键「清理缓存」），明细折入诊断抽屉。 | 消除技术黑话，缩短设置页长度。 |
| **M09** | **设置页记忆 3 Tab 合并** | `packages/web/src/components/settings/MemorySettingsPanel.tsx` | 取消让用户区分「情景记忆 / 语义偏好 / 工作记忆」3 个学术名词的 3 Tab 与工作记忆只读 Tab，合并为统一的「和鸣记住的偏好」可搜索列表（支持自然语言纠偏）。 | 符合 `04` 宪法 `#8`「不用手写记忆配置」。 |
| **M10** | **文件目录授权与外观组收拢** | `packages/web/src/components/settings/FileEditCard.tsx`<br>`HomePage.tsx`、`ThemeModeCard.tsx`、`AppearanceSection.tsx`、`BootSoundCard.tsx` | 联动 `FileEditCard` 目录白名单与 `HomePage` 页脚「文件目录：未绑定」状态，收拢为「只读提示 + 可写目录添加」；`Appearance` 下 3 卡保留但去掉繁琐的自定义 Hex 校验提示文案。 | 状态一致，减少页内无效说明文字。 |
| **M11** | **MCP 工具表与插件工具双区合并** | `packages/web/src/components/plugins/InterfacesPage.tsx`<br>`PluginToolPanel` | 消除 MCP 配置表逐个勾选「交给模型」与下方 `PluginToolPanel` 重复展示的双区结构，合并为单一工具开关视图。 | 消除同一页签内上下重复操作。 |
| **M12** | **团队「动向」/ 任务视图与路由合并** | `packages/web/src/components/team/TeamPage.tsx`<br>`TeamWorkspace.tsx`、`TeamTaskBoard.tsx`、`MyTasksDialog.tsx`<br>`HomePage.tsx` (`TeamActivityCard`) | ① 合并 `TeamPage`「动向」Tab、`TeamActivityPanel` 与首页 `TeamActivityCard` 重叠数据源；② `TeamTaskBoard` 看板与 `TeamTaskPanel` 合并入口并退居纯只读大盘，简化 4 维筛选；③ `MyTasksDialog`（领活选会话模式）与周报导出改由对话一问一答完成；④ **合并 `plugins` 与 `collab` 重复路由**为单一入口。 | 消灭重复路由与表单切页，对齐 `#9` 团队回归对话。 |

### 3.2 代码架构合并（消除跨包倒灌、双套桥与上帝文件）

| 序号 | 合并项 | 涉及真实文件路径 | 具体合并方案 | 性能 / 维护效果评估 |
| :---: | :--- | :--- | :--- | :--- |
| **A01** | **CLI 与 Web 的 Agent 内核双轨合并进 `@heming/agent-core`** | `packages/agent-core/src/`（现仅 `durableInbox.ts`、`sessionLog.ts`、`index.ts` 共 ~11KB）<br>`packages/cli/src/tooling.ts`、`contextBudget.ts`、`projectRules.ts`、`subagent.ts`、`workspaceRules.ts`、`memory.ts`、`commands.ts`、`mcpClient.ts`、`approvals.ts`<br>`packages/web/src/lib/`（`fileEdit/` 46 文件、`hitl/` 25 文件、`mcp/`、`agentContext/`、`agentRuntime/`）<br>`evals/runner/fsBridge.js`、`tools.js` | 将与 UI 无关的纯 TS 核心（`fileEdit` 安全/路径/diff、`hitl` 的 `classify`/`policy`/`execPolicy`/`workspaceRules`、`mcp` 传输客户端、`agentContext` 预算与摘要、`projectRules` & `customCommands`）下沉到 `@heming/agent-core`；让 `@heming/web` 与 `@heming/cli` 共用单一实现，**彻底切断 CLI 对 `../../../packages/web/src/lib/...` 的反向相对路径直连，以及对 `../../../evals/runner/`（测试评估器代码倒灌进生产 CLI）的依赖**。 | **根治 CLI 与 Web 类型/口径漂移（直接消除 `run.test.ts:154` 与 `tooling.ts` 类冲突）**，盘活 `@heming/agent-core`，大幅降低双轨维护成本。 |
| **A02** | **桌面端双套 Widget 桥收口** | `packages/desktop/plugin-host.js`（2,307 行 / 93KB）<br>`packages/desktop/widget-preload.js`<br>`packages/desktop/widget-frame-bridge.js`<br>`packages/desktop/plugin-window.js`（28KB）<br>`plugin-kit/plugins/pet-widget` | 将同时维护的独立窗口 `widget-preload.js` 与主窗 `<iframe>` postMessage RPC `widget-frame-bridge.js`（注释写明“方法名一一对应”）合并为单一渲染宿主模型与统一协议定义。 | 大幅瘦身 `plugin-host.js` 与主进程 IPC 暴露面，降低内存占用与双端同步 Bug。 |
| **A03** | **上帝文件拆分与统一持久化层收口** | `packages/web/src/components/chat/ChatPageRuntime.tsx`（**7,800 行**）<br>`packages/web/src/lib/`（**727 个文件**：`agentRuntime` 77、`team` 46、`fileEdit` 46、`memory` 35、`plugins` 34）<br>`packages/web/src/lib/localStore/` + **63 处**散落 `localStorage` 读写<br>`packages/server/src/sqliteStore.ts`（**3,369 行 / 147KB**）<br>`packages/server/src/app.ts`（**2,510 行 / 108KB**）<br>`packages/desktop/main.js`（**2,106 行 / 95KB**） | 1. 拆分 `ChatPageRuntime.tsx` 中与运行流无关的辅助钩子/状态/菜单逻辑；<br>2. 将 63 处散落 `localStorage` 读写统一收口进 `lib/localStore/`；<br>3. 按域拆分 `sqliteStore.ts`、`app.ts` 与 `desktop/main.js`（例如团队/技能/会话存储隔离）。 | **显著加快 Vite 冷启动与 HMR（直接缓解 `design:audit` 25s 冷编译超时）**，提高单测隔离度，缓解 `server` 原生崩溃风险。 |

---

## 四、全量【减去 / 隐藏】清单

### 4.1 死入口、残留交互与界面噪音（直接减去）

1. **清理死链接 `new-task` 与残留导出菜单**：
   - `packages/web/src/lib/palette/actions.ts` 仍残留已下线页面的死链接 `new-task`（跳往无效 `"tasks"` 页）→ **直接删除**。
   - `ChatPage.test.tsx` / `changelog.ts` 已明确下线 `/export` 导出链，但 `ChatPageRuntime.tsx`（L7450–7468）的 `+` 菜单仍残留「导出这段对话（Markdown/JSON）」与 `exportConversation` 函数 → **直接删除**，恢复搜索单义性。
2. **清理废弃 `staff` 筛选与重复路由**：
   - `NotificationCenter.tsx` 过滤胶囊里的 `staff`（「幕僚」旧页已下线）→ **删除或并入简报**。
   - `plugins` 与 `collab` 两条完全相同的路由 → **减去 `collab` 冗余路由**。
3. **减去消息行常驻「编辑重发」条**：
   - `ChatPageRuntime.tsx`（L6670–6718）在**每一条**用户消息上方常驻渲染一整行 `branch-switcher` + `编辑重发` → **平时完全隐藏**，改为与 `重答`/`复制` 同组的 hover/focus 显现（`ui-reveal`），仅存在多分支时常驻 `1/2` 切换器。
4. **减去 `OrchestrationBar` 第 1 行噪音与冗余按钮**：
   - `通道已连接` / `通道已恢复` 常驻绿色胶囊（且 `ChatPageRuntime.tsx` L6452 已有断连横幅）→ **正常连接态隐藏**，仅 `connState !== "open"` 时亮警告。
   - `0 个工具调用` / `0 个后台任务`（L74–82 为 `0` 仍占位）→ **为 `0` 时不渲染**。
   - `Worktree 沙箱` 4 个顶栏常驻控件 → **移出主顶栏**，仅在沙箱激活态露出轻量分支胶囊。
5. **精简 `+` 菜单、安全范围常驻标签与 `/` 斜杠命令**：
   - `+` 菜单移除 `EmojiPicker`（桌面端已有 `Win+.` / `Ctrl+Cmd+Space`），从 7 项减为 3 项。
   - 输入框底部「安全范围」默认即「自动」时收起文字标签，缩为极简锁形图标，仅切到「手动」或危险「完全」态时展开文字提醒。
   - `/` 命令表（`SLASH_COMMANDS`）从 **10 个减至 3–4 个**：减去 `/help`（`/` 本身即命令面板）、`/notify`（默认静默开启并入系统设置）、`/hooks`（改首次弹窗信任）、`/subagent`（并入统一权限）、`/status`（可视化或并入内部诊断）。
6. **缩短/跳过 `BootWave.tsx` 遮罩**：
   - `BootWave.tsx` 仍带最长 **3s–7s** 启动遮罩与音效；桌面端已有原生 splash，Web/热启应缩短至 **`≤400ms` 瞬态或默认跳过**，实现开屏即问即答。
7. **精简 `HomePage.tsx` 第二屏大统计卡**：
   - 第二屏 4 张大统计卡多为会话/团队冗余数字 → **精简为一行状态摘要**。

### 4.2 过度暴露的开发态表单（藏入折叠高级/CLI，不面向普通用户）

1. **模型页（`ModelPage.tsx` & `model/*` —— 全站最大减负区）**：
   - `ProviderList.tsx` 展开后的 **5 个子 Tab / 20+ 参数**（请求头客户端抄袭/请求耐心、`atOnce`/`rpm`/`queue`/`quotaRest`/`restCap` 调流、`listed`/`refreshEvery`/`autoInclude` 清单正则、`free`/`context`/`family`/`unmasked` 画像、`userAgent`/`search`/`compaction` 开关）→ **全部从普通主视图移除**，来源卡仅保留「测试 / 停用 / 改 Key / 删除」4 个常规动作，其余收敛进 CLI 或「开发者高级抽屉」。
   - `MorePanel.tsx` **5 个子 Tab**（资源库与搜索 3 项 / 网关密钥轮换 / 会话与启动器 / 高级命令交互终端 / 代理）→ **整体减去或收进折叠「故障排查」**（交互终端与一问一答严重冲突）。
   - `RoutingPanel.tsx` 手填 `tokens=150k / folders / time / intent` **6 字段规则表与 5 项组设置** → **只留 3 张模板卡**（难易分流 / 省钱优先 / 稳健兜底），自定义规则交给对话或 CLI。
   - `GlobalModelSettings.tsx`（名字后缀/窗口上限）、`SearchProviderSettings.tsx`（搜网思考档/先问谁）、`AgentPanel.tsx`（逐工具设模+`visibility`勾选）、`BackupPanel.tsx`（CLI 输入口令）→ **设聪明默认值，隐藏/折叠**。
2. **插件 / MCP / 技能页**：
   - `InterfacesPage.tsx` 手填 JSON 请求头/超时/stdio 参数与 **JSON 手动工具测试面板** → **折叠进开发态抽屉**；取消在表内逐个手动勾选「交给模型」（见第 5 节后台静默放行+HITL 拦截）。
   - `SkillsPage.tsx` 新建技能复杂表单 → **退隐**，支持对话末顺口一句“把刚才的步骤存成技能”。
3. **设置页技术术语与冗余表单**：
   - `ContextSettingsCard.tsx`：压缩阈值/保留原文/余量 **4 个 Token 数字公式**与摘要开关 → **隐藏公式**（默认自动开启，仅留极简开关或并入后台静默）。
   - `NetworkPolicyCard.tsx`：多行 `*.example.com` 白名单表单 → **默认折叠**为「限制可访问网站（默认不限制）」。
   - `PersonaCard.tsx`：去掉危险的「完全替代内置人设」首页曝光（极易误用丢掉工具/验证规则导致“降智”），主界面改为「补充个人要求（如：回答简短、用中文）」，全文替换折叠进高级。
   - `AppearanceSection.tsx`：去掉繁琐的自定义 Hex 校验提示文案。

### 4.3 孤立服务、冗余桌面产物与根目录垃圾（仓库清理）

1. **剥离孤立流水线客户端与 Python 残留**：
   - `packages/web/src/lib/pipeline/`（3 个文件，`rg` 验证整个 `packages/web/src/` **零业务调用**，仅命中自身 `client.test.ts` 与 `live.test.ts`）→ **从 Web/桌面核心链路移除**。
   - `services/agent-pipeline/`（混杂 `.venv/` 4,200+ 文件、`agent-pipeline.db`、`live3.db`、`live4.db`、`tmp*` 临时目录）→ **独立归档或移出主工作区**。
2. **精简 `packages/desktop` 冗余加载器与静态产物**：
   - 清理 `packages/desktop/web-dist/` 静态构建快照（仅构建期生成）；明确唯一默认模型网关路径与按需运行时边界，收拢或清理并存的 `bundled-runtime.js` / `local-runtime.js` / `on-demand.js`、`magpie-host/proxy/cli/domestic.js`、`infohub-bridge/engine.js` + `module-package/store/download.js` 以及未使用的旧兼容 IPC 通道（如 `magpie:cli:start`/`begin` 双入口）。
3. **清理根目录批量 `.tmp-*` 垃圾并补全 `.gitignore`**：
   - 清理仓库根目录堆满的临时/遗留产物：**23 个 `.tmp-*.log`/`.diff`（约 4.7MB）**、4 个 `.tmp-pipeline-live-*`、`.tmp/`、`chatpage-test*.log`（~1.2MB）、`typecheck.log`、`agent-pipeline.db`、`runs.jsonl`、`comtypes-gen-*.lock`、`.heming-cleanup-plan/`、`.heming-core-opt/`（超 500KB 规划文本）以及 3.3MB+ 静态设计工作台 `splash-pipa-workbench/`（当前 `git status` 高达 **153 项变更**）。
   - 对未完工且导致红灯的 `island/adapters.ts`、`teamSignals.test.ts` 做字段迁移收口或回退，并在 `.gitignore` 补全临时文件兜底规则。

---

## 五、全量【后台静默】清单（降操作不降智，同时提性能）

> 核心原则：和鸣底座大多**已经写好了自动化能力**（如 `history.ts` 自动折叠、`upstreamRetry.ts` 退避、`autoConnectAll()`、`subscribeTeamSignals`），只需砍掉外面包着的多余手动按钮与轮询，即可**同时实现“少点击 + 更聪明 + 更省资源”**。

| 序号 | 后台静默化项目 | 现状痛点与已有底座 | 静默改造方案 | 效果与性能收益 |
| :---: | :--- | :--- | :--- | :--- |
| **S01** | **`/compact` 与「现在压缩」100% 静默化** | `agentContext/settings.ts` 已默认 `enabled: true`、`autoBudget: true`、`llmSummary: true`，`history.ts` 已支持自动折叠与溢出重压；但仍留着 `manualCompact.ts`（`heming.contextManual.v1` 覆盖桶）、`ContextMeter.tsx`（≥80% 催发 `/compact`）、`ContextView.tsx`（「现在压缩」按钮）与 `/compact` 命令。 | 到达安全水位（如 **80%** 窗口）时后台异步预生成摘要并无缝替换旧历史；移除 `manualCompact.ts` 双写逻辑、对话框引导文案与 `/compact` 命令（保留 `context-fold-marker` 极弱告知即可）。 | **零心智负担**，减少 Token 突刺与 `413`/`400` 重试延迟，保持长对话连贯性。 |
| **S02** | **视觉模型与后台轻模型自动选脑** | `ImageModelSettings.tsx` 让用户手动选看图模型与 `visionEffort`；`BackgroundModelCard.tsx` 让用户区分「主模型 vs 后台任务模型」。 | 检测到带图消息时自动从已连目录挑选支持 `vision` 的健康模型；摘要/记忆整理等后台低优先级任务静默自动路由到最快/最便宜轻量模型，取消两处前端配置。 | 不再配置看不懂的“副脑”，零误配降智风险。 |
| **S03** | **`429` / 额度耗尽自动无感切号与签到** | `upstreamRetry.ts` 已在无正文输出前对 `408/425/429/5xx/529` 做退避重试（最多 2 次）；但账号额度耗尽或限流仍依赖用户在 `ModelPage` / `useModelPage.ts` 手动切换，`swapHints` 弹窗让用户点「换过去」，`SourceSetupPanel` 需手动「今日签到」，`QuotaReminder` 暴露 4 项阈值下拉。 | 在同厂商/同计划多账号池内，当 `429` 或额度耗尽且未吐出正文时，运行时**自动轮转下一个健康账号并静默续接**（仅轻通知告知）；默认后台自动签到与 85%/到期前自动静默提醒；`CloudSyncCard` 进程返回后自动刷新，取代手动点「读一次现状」；`ModelPage`「重读全部」改后台增量更新。 | 长任务成功率显著提升，**零额外点击**。 |
| **S04** | **只读工具静默并发 + 写盘快照兜底** | 用户需理解「手动/自动/完全」+ 多个开关；`packages/cli/src/tooling.ts` 与 `hitl/` 拦截顺序冲突导致 `run.test.ts:154` 失败；MCP 页需逐个勾选「交给模型」。 | **纯只读内置工具**（`file_read`/检索，**不含未受信 MCP `readOnlyHint`**）默认后台静默并发执行（`MAX_PARALLEL_READS = 3`）；工作区内置写操作结合 `TurnUndoBar`/`file_undo` 快照实现「安全边界内自动放行或轻确认 + 一键撤销」；仅越界路径或高危外发/破坏性命令触发 HITL 弹窗。 | 消除高频工具确认对一问一答的打断，且修复 CLI 拦截口径冲突。 |
| **S05** | **`/subagent` 与 `/hooks` 并入统一权限与首次信任** | 用户既要配「安全范围」，又要另敲 `/subagent write on\|off` 才能让子代理改文件，且需敲 `/hooks on` 开启 `.heming/hooks.json`。 | 取消 `/subagent` 命令与多余的「只读/可写」概念区分，子代理直接跟随当前会话权限策略并受 `TurnUndoBar` 原子撤回兜底；检测到仓库存在 `.heming/hooks.json` 时首次自动弹出一次性信任确认（按工作区记住），后续静默运行。 | 工具与扩展能力开箱即用，减少 2 条晦涩命令。 |
| **S06** | **团队 `setInterval` 改纯 WS + 500ms 请求去重** | `server/src/ws.ts` 已实现完整鉴权推送，`TeamPage.tsx`（L304）与 `TeamWorkspace.tsx`（L306）已接入 `subscribeTeamSignals` WS 推送，却仍保留 **4 个 `setInterval` 轮询** + `window.focus` 全量重拉，且首页 5ms 内并发重复请求同接口两次。 | 撤除 4 个 `setInterval`，改为 **WS 断线重连补偿（`reconnect sync`）+ `visibilitychange` 轻校验**；在共享请求层加 **500ms 请求去重 / SWR 缓存**。 | **根治首页 5ms 并发双请求**，大幅降低服务端 SQLite 并发读压力（缓解原生崩溃隐患），同时提升实时性。 |
| **S07** | **冷启动预热后移 + 中断/轮次/知识库静默收口** | `useModelPage.ts` 与首页挂载存在多波全量重读与冷启动编译卡顿；`ResumeBar` 与 `live-draft-recovered` 双重打扰；36 轮硬停弹 `RoundLimitHint`；知识库暴露卡帕西检查与日记模板；插件安装后有时仍引导手动「连接」。 | 1. 将模型额度、账号发现、本地缓存索引预热移入 `requestIdleCallback` / 后台静默任务并持久化最近快照，首屏秒出；<br>2. 取消用户主动点停止后的 `ResumeBar` 打扰，仅保留 `interrupted` 崩溃恢复并与残稿卡片合并；<br>3. `RoundLimitHint` 结合 `finishGate`（L3848）在安全预算内自动合入收口；<br>4. 知识库 `StandardCheckDialog` 与 `VaultSettingsDialog` 日期正则默认自动应用、按需轻提示；<br>5. 依托 `App.tsx` `autoConnectAll()` 免去安装插件/MCP 后的手动「连接」。 | 首屏与首句响应提速，消除非必要中断弹窗。 |

---

## 六、绝不可砍的安全与体验底线

极简化是**藏起内部零件与多余开关**，绝不是放弃安全防线或用户掌控感。以下 **4 条底线在任何重构 Wave 中均不可削弱**：

1. **HITL 危险操作默认不勾与 `floor <= write` 夹紧红线**：
   - `ToolApprovalModal.tsx` 必须保留：**默认全部不勾选**、初始焦点落在**「全部拒绝」**、危险操作红标与参数/行级 diff 预览。
   - `HitlPolicyCard.tsx` / 策略层必须保持 **`HitlPolicy.floor` 强制夹紧不高于 `write`**（**绝不提供“全部免问”开关**）；文件写工具只能按**目录前缀**记忆授权，绝不可放行整个写工具；越界路径、未受信外部命令或高危外发动作必须触发 HITL 确认（同步修复 `cli/src/tooling.ts` 先于 `execpolicy` 或按统一优先级校验 `--allow-danger` 门禁的逻辑）。
2. **隐私与本地数据边界**：
   - 切换本地登录账号时必须自动隔离/清空团队共享水印（`App.tsx` / `TeamPage.tsx` 中的 `bindTeamShareUser`）。
   - 对话正文、提示词、本地密钥与本地知识库不出设备（`KnowledgePage.tsx` 中 `raw/` 保持只读防篡改；`quickAsk.js` 剪贴板读取须保留密钥脱敏过滤）。
   - 保留 `KeyStorageCard.tsx` 背后的云端/本机加密边界与明文降级时的诚实告警（简化文案，不可静默吞掉安全告警）。
3. **`TurnUndoBar` / `RollbackList` 一键回滚与未保存保护**：
   - **越是后台静默自动写盘，越需要清晰确定性的安全网**：`TurnUndoBar.tsx`、`FileEditCard.tsx` 中的 `RollbackList.tsx` 以及底层 `file_undo` 一键撤销入口绝不可砍。
   - 保留 `KnowledgePage.tsx` 切页或关闭标签时的未保存拦截（`beforeunload` / `PendingAction`）。
4. **不可逆破坏性操作二次确认**：
   - 插件/MCP 卸载、团队/成员删除、退出登录等不可逆动作，必须保留 `ConfirmDialog` 二次确认及事务失败时的回滚提示（如 `PluginsPage.tsx`、团队管理操作）。

---

## 七、分阶段瘦身实施顺序（Wave 0 → Wave 3）

| 阶段 | 阶段主题 | 核心行动清单（按依赖顺序） | 验收退出门禁（Definition of Done） |
| :---: | :--- | :--- | :--- |
| **Wave 0** | **先修红灯与清场**<br>*(止血复绿，不改功能交互)* | 1. 清理根目录 **23 个 `.tmp-*` 日志/diff**、`.tmp-pipeline-live-*`、`chatpage-test*.log`、`typecheck.log`、临时 DB、`.heming-cleanup-plan/`、`.heming-core-opt/`、`splash-pipa-workbench/` 与 `packages/desktop/web-dist/` 快照，补全 `.gitignore`；<br>2. 收口或回退未完工的 `island/adapters.ts` 与 `teamSignals.test.ts`（解决 `@heming/web` 7 处 TS2339）；<br>3. 修复 `@heming/cli` 中 `tooling.ts:179` & `tooling.test.ts:194`（2 处 TS2345）以及 `run.test.ts:154` 安全拦截规则顺序冲突；<br>4. 修复 `packages/web/vite.config.ts:7:20` JSON import 告警与首页挂载 5ms 并发双请求；<br>5. 合并 `plugins` 与 `collab` 重复路由。 | `pnpm typecheck`、`pnpm --filter @heming/cli test`、`pnpm --filter @heming/server test`、`pnpm design:audit`（全量无超时）**全部变绿**。 |
| **Wave 1** | **一问一答界面大瘦身**<br>*(落实 `04` 宪法，砍除过载控制面)* | 1. **会话主战场**：`OrchestrationBar` 控件 **12+ → 4 项**（隐正常通道胶囊与 0 值 chip、合并右栏双开关、收起常驻 Worktree 按钮）；输入区 **8 类叠层 → 常态 0 / 有事 ≤1**；`+` 菜单 **7 → 3 项**（删表情与残留导出）；`/` 命令 **10 → 3–4 个**；「编辑重发」改 hover 显现；`ModelSwitcher` 轻量化；删死链接 `new-task` 与废弃 `staff` 筛选；`BootWave` 缩短至 `≤400ms` 或默认跳过；<br>2. **设置与非会话页**：设置页 **15 卡 → 核心 4–5 项**（合并存储+安全、记忆 3 Tab、HITL 档位+下限，折叠网络白名单与公式）；模型页收敛为**一键来源（4 常规动作）+ 3 模板卡**，隐藏/折叠 `ProviderList` 5 子 Tab、`MorePanel` 5 Tab 与手工规则表；合并 MCP 工具双区与团队动向重叠视图，精简首页 4 统计卡。 | 通过 `04` 号纲领「减法自检 5 问门禁」逐项复核；`design:audit` 零横向溢出/对比度错误；人工走查首屏仅见输入框、回复流与灵动岛。 |
| **Wave 2** | **后台静默化**<br>*(降操作不降智 + 性能提速)* | 1. **`/compact` 与 `manualCompact.ts` 静默自动化**：80% 水位后台预生成摘要并无缝替换；<br>2. **智能自动路由**：带图自动选视觉模型、后台任务自动选轻量模型、`429`/额度耗尽同池自动无感换号 + 自动签到；<br>3. **统一权限与静默并发**：只读内置工具并发执行（`MAX_PARALLEL_READS = 3`），`/subagent` 与 `/hooks` 并入统一权限与首次工作区信任弹窗；合并 `ResumeBar` 仅保留崩溃恢复，优化 `RoundLimitHint` 与 `finishGate` 自动收口；<br>4. **网络与启动性能**：团队页 4 个 `setInterval` 改纯 WS + 重连补偿 + 500ms 请求去重/SWR 缓存；模型/额度/索引预热后移至 `requestIdleCallback`。 | 首屏秒出且首页无重复接口请求；`server` 单测并发稳定性明显提升；长任务遇 429 自动续接不断流；HITL 底线与 `TurnUndoBar` 100% 有效。 |
| **Wave 3** | **代码双轨合并与架构减重**<br>*(根治技术债，防红灯复发)* | 1. **内核收口进 `@heming/agent-core`**：将纯 TS 核心（`fileEdit` / `hitl` / `mcp` / `agentContext` / `projectRules` / `customCommands`）下沉，彻底切断 `cli` 对 `web/src/lib` 和 `evals/runner` 的跨包直连并消除重复文件；<br>2. **桌面端桥收口**：合并 `widget-preload.js` 与 `widget-frame-bridge.js` 双套 RPC，精简 `plugin-host.js` 与冗余加载器/旧兼容 IPC；<br>3. **剥离孤立流水线与拆分上帝文件**：移除 `lib/pipeline/` 及隔离 `services/agent-pipeline/`；拆分 `ChatPageRuntime.tsx`（7,800 行）、`sqliteStore.ts`（3,369 行）、`app.ts`（2,510 行）、`desktop/main.js`（2,106 行），收口 63 处散落 `localStorage` 读写。 | `packages/web/src/lib/` 文件数与 Vite 冷编译耗时显著下降；`@heming/cli` 与 `@heming/web` 零跨源码相对路径依赖；全量构建与单测一次稳定全绿。 |
