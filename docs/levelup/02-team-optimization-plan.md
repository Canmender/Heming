# 和鸣（Heming）团队功能升级与优化方案

> **文档定位**：和鸣团队功能专项升级设计方案（产品与工程联合规格）  
> **基准代码版本**：基于 `D:\Heming` 主干现状（`README.md` 标定 `d.414.4.198.14`，覆盖 `packages/shared`、`packages/server`、`packages/web`）  
> **产品红线声明**：严格遵循和鸣核心边界——**「人类私聊/群聊与语音通话已从本版移除，对话入口只剩内置智能体和鸣」**。本方案绝不回退或重建 IM 群聊，所有优化均围绕**「独立协作页 + 真实团队动向 + 人-机-团队三方异步协同」**展开。

---

## 一、现状盘点：能力全景图与核心痛点诊断

### 1.1 现有团队能力全景图（三层架构）

经过对 `packages/shared`、`packages/server`、`packages/web` 的全量代码梳理，和鸣当前的「团队」体系并非单一模块，而是由**两层云端人类协作 + 一层本地多智能体编排**共同构成：

| 层次 | 定位与可见性 | 核心能力现状 | 核心代码模块索引 |
| :--- | :--- | :--- | :--- |
| **第一层：同队动向与用量摘要** | 全站登录同队成员可见；**隐私白名单硬隔离**（对话正文、提示词、工具参数永不出本机） | 1. 成员名册与在线状态（WS 进程内 `presence` + `20s` 轮询）<br>2. 本机任务/日程摘要自动采集与幂等上报（`60s` 轮询，`Task` 固定占位标题「任务」）<br>3. 团队 Token 用量聚合与成员排行（7d / 30d）<br>4. 首页 `TeamActivityCard`（近 3 条）与 `HomeTeamUsage` | - `packages/shared/src/schemas.ts`（`TeamActivityInputSchema`、`TeamUsageInputSchema`、`TeamRosterSchema`）<br>- `packages/server/src/presence.ts`、`teamCounts.ts`、`teamUsage.ts`<br>- `packages/web/src/components/TeamPage.tsx`（`feed` 页签）<br>- `packages/web/src/lib/team/share.ts`、`labels.ts`<br>- `packages/web/src/components/home/TeamActivityCard.tsx` |
| **第二层：团队工作台（核心业务层）** | 用户自建项目工作组，**按 `team_id` 硬隔离**（非成员一律返回 404 不泄露存在性） | 1. **团队治理**：建队、改目标、加人/移人、自愿退出、队长转让、团队发现与入队申请审批<br>2. **方案→任务编排**：方案项（`todo/doing/blocked/done` + 排序）、任务（归属方案、指派/待认领/退回、优先级 `low/normal/high`、前置依赖 `blockedBy` 最多 5 项且防成环、截止日、`attachmentFileId` 共享库交付物、进度 `progress` 与交付结论 `result`、催办 `nudge`、组长验收/打回 `reviewState`）<br>3. **协同上下文与沉淀**：只追加的任务讨论（`comments`）、团队/单任务事件流水（`team_events`）、5 列拖拽看板（`TeamTaskBoard`）、近期截止分档（`TeamSchedulePanel`）、复盘摘要与周报导出（`digest.ts` / `weeklyReport.ts`）、团队知识库（`team_knowledge_docs`）<br>4. **人机接口**：19 个 `team_*` 智能体工具 + 每轮提示词自动注入 `teamBrief` / `teamTasks` / `claimableTeamTasks` + `MyTasksDialog` 一键让和鸣干活 | - `packages/shared/src/schemas.ts`（`WorkspaceTeamSchema`、`TeamTaskSchema`、`TeamEventSchema`、`TeamKnowledgeDocSchema` 等）<br>- `packages/server/src/db.ts`、`sqliteStore.ts`、`app.ts`（`/api/teams/*`、`/api/team/my-*`）<br>- `packages/web/src/components/team/`（`TeamWorkspace.tsx`、`TeamTaskPanel.tsx`、`TeamTaskBoard.tsx`、`TeamPlanPanel.tsx`、`TeamSchedulePanel.tsx`、`TeamActivityPanel.tsx`）<br>- `packages/web/src/components/knowledge/TeamKnowledgeView.tsx`、`lib/team/teamKnowledgeStore.ts`<br>- `packages/web/src/components/MyTasksDialog.tsx`<br>- `packages/web/src/lib/capability/teamTools.ts`<br>- `packages/web/src/lib/team/`（`teamBrief.ts`、`assignedTasks.ts`、`myTaskPrompt.ts`、`load.ts`、`digest.ts`、`weeklyReport.ts`）<br>- `packages/web/src/lib/agentRuntime/runtimePrompt.ts` |
| **第三层：会话内多智能体小队** | 本地单会话内运行（非人类成员，不上云） | `agent_team` 工具：一次派遣 2–6 位子智能体成员（支持自定义角色 `.heming/agents/<name>.md`、Kahn 拓扑分层 `needs`、同批最多 3 并发、单成员失败隔离、显式授权写盘），进度写入 `teamRuns.ts`（`heming.teamRuns.v1`） | - `packages/web/src/lib/agentRuntime/team.ts`<br>- `packages/web/src/lib/agentRuntime/teamRuns.ts`<br>- `packages/web/src/components/chat/OrchestrationBar.tsx` |

### 1.2 现有体系的核心强项（必须保留与继承）

1. **清晰的隐私与权限防线**：全站动向通过服务端白名单集合（`TASK_ACTIVITY_TITLES` / `AGENDA_ACTIVITY_DETAILS`）从契约层杜绝自由文本夹带；工作台数据按团队硬隔离（非成员 404）；记忆与本地会话保持本地加密/不外泄。
2. **双 Store 同契约与高内聚纯函数域**：服务端内存 Store 与 SQLite（`sqliteStore.ts`）共享一套契约测试（`storeContract.test.ts`）；负载、日程、摘要、周报、任务提示词拼接均已沉淀为纯函数（`lib/team/*.ts`），测试友好且口径统一。
3. **初步打通的人机派活通路**：组长的和鸣可通过 `team_task_add`（含一次最多 8 条的批量拆解）派活；队员的每轮对话通过 `teamSwr.ts`（45s SWR 无阻塞缓存）自动感知名下待办与待认领任务，并可通过 `MyTasksDialog` 一键转成对话启动执行；`team_*` 写工具已接入 HITL（`hitl/classify.ts` 按 `teamId` 粒度记忆规则，`team_member_remove` / `team_owner_transfer` 固定为 `danger`）。

### 1.3 核心痛点、体验断点与人机协同盲区诊断

对照实际代码逐模块深挖，现有团队功能在**「异步实时性」「人-机-团队衔接」「知识与规范共享」「看板与交付门禁」「智能编排」**五大维度存在显著断点：

#### 痛点 1：团队协作事件「哑铃态」——无实时触达，全靠定时轮询与人工刷新
* **代码证据**：
  * `packages/server/src/ws.ts` 与 `events.ts` 仅支持**会话级**事件（`agent_chunk`、`message_new`、`messages_deleted`），**没有任何团队级 WS 推送通道**。
  * `TeamWorkspace.tsx` 依赖 `WORKSPACE_POLL_MS = 45_000` 静默轮询；`TeamPage.tsx` 依赖 `ROSTER_POLL_MS = 20_000` 和 `FEED_POLL_MS = 60_000`；`TeamTaskBoard.tsx` 甚至只在挂载和切换团队时 `load()` 一次，没有自动刷新！
  * `packages/web/src/store/notifications.ts` 的 `NotificationKind` 仅有 `"task" | "approval" | "staff" | "automation" | "memory" | "workflow"`，**没有 `"team"` 类型**；`packages/web/src/lib/widgetEvents.ts` 的转发白名单也没有团队事件。
* **体验后果**：组长刚派了紧急任务、点名催办（`nudge`）、打回重做（`changes`）、或在任务下留了关键约束（`comment`），成员若不主动切到团队页或新开一轮对话，**完全不知道发生了什么**；反过来，成员在「我的任务」角标（`myTaskBadge`）上也只在发消息或手动打开弹窗时才感知变化。

#### 痛点 2：团队知识库与内置智能体「人工断桥」，且缺乏团队级规范/技能共享
* **代码证据**：
  * `TeamKnowledgeView.tsx:8` 与 `teamKnowledgeStore.ts:9` 明确注释：`智能体不参与（无服务端身份），团队资料要进本机智能体检索，必须经"人取回→收藏到个人库→本机 vault_search"`。
  * `teamTools.ts` 的 19 个工具中覆盖了任务、方案、讨论、事件、复盘，**唯独没有任何团队知识库只读检索工具**（连已显式发布到团队的 `team_knowledge_docs` 都读不到）。
  * 仓库规矩（`AGENTS.md` / `.heming/rules.md`）与技能池（`SKILL.md`）目前纯属本机概念，**团队工作台没有「团队共享规范 / 团队技能包」机制**。
* **体验后果**：在无人类群聊的产品定位下，团队协作极度依赖各自的内置智能体和鸣。但现状是：团队已经显式沉淀的知识文档（规范、口径说明、API 约定），队友的和鸣**看不见**；每个人本地打磨好的工作流技能与项目约定无法在团队内复用，导致「同一件事 A 的和鸣懂、B 的和鸣不懂」，反复触发任务打回。

#### 痛点 3：「我的任务 → 对话执行 → 交付验收」存在上下文断裂与半自动断点
* **代码证据**：
  * `myTaskPrompt.ts:32-70` 点击「让和鸣接着做」时，仅把任务字段拼成一条普通用户文本发进当前会话：**不自动把任务状态切为 `doing`**，也**没有记录「哪条任务关联了哪个会话」**；若用户同时做多个任务或切了会话，任务卡与会话之间没有双向深链。
  * `teamTools.ts:858` 的 `team_get` 快照最多列 `SNAPSHOT_TASK_MAX = 20` 条任务且说明截断 200 字，而知识库/讨论/交付物附件内容都未随任务交接自动打包。
  * `TeamTaskBoard.tsx:208` 拖卡到「待验收（`review`）」时，直接调用 `updateTeamTask(teamId, taskId, { status: "done" })`，**跳过了 `result`（交付结论）填写**；而 `team_task_update` 在工具侧则强制要求 `status === "done"` 时必须填 `result`，前后端门禁口径不一致！
  * `TeamTaskPanel.tsx:1185-1193` 对已有 `attachmentFileId` 的任务**只渲染静态文字「已上传」**，没有预览/下载/替换入口；`TeamTaskBoard.tsx:514-516` 的任务详情弹窗是**纯只读**，讨论、进度、验收、打回都强迫用户切回「团队列表」Tab 再翻找同一条任务。

#### 痛点 4：方案拆解、依赖建立与负载调度仍偏手工和静态
* **代码证据**：
  * `teamTools.ts:406-416` 的 `team_task_add` 批量模式（`tasks` 数组）支持 `title / detail / assigneeId / dueAt / priority`，但**漏掉了 `blockedBy`**：模型一次拆方案建 5 个有先后依赖的任务时，无法在同一次批量调用里建立依赖关系，只能退化回逐个调 5 次 `team_task_add`。
  * `TeamPlanPanel.tsx` 只有手动「添加方案」和状态下拉，**没有「让和鸣把方案拆成任务」或「同步方案进对话」的快捷动作**。
  * `load.ts:32-48` 的 `memberLoads` 只简单统计 `status !== "done"` 的总数与逾期数（`BUSY_OPEN = 5`），**既没扣除「被前置任务卡住暂时无法开工」的挂起任务，也没区分高优先级权重与组长待验收积压**；且 UI 端（`TeamWorkspace` / `TeamTaskPanel`）在手动派活时没有可视化成员负载提示。

#### 痛点 5：会话内 `agent_team` 与云端「团队工作台」完全割裂
* **代码证据**：
  * `lib/agentRuntime/team.ts`（`agent_team`）的产出与过程只写在主对话与本机 `heming.teamRuns.v1` 中。
  * 当成员领了一项复杂云端团队任务（`TeamTask`），在本地通过 `agent_task` / `agent_team` 跑完多轮调研、改代码、跑测试后，这些**结构化的过程证据与结论（改了哪些文件、测试是否通过）不会自动沉淀为团队任务的 `progress` 或 `result` 交付自证**，仍需人类或模型重新口头总结一遍。

---

## 二、业界最佳实践洞察与对和鸣的启示

针对和鸣「无人类 IM、以内置智能体为核心协同入口」的独特形态，我们重点调研了 2025–2026 年在**混合人机协作、异步交接、知识规范共享与降噪触达**领域最具代表性的标杆产品与工程实践：

| 标杆产品 / 实践 | 核心机制与优秀设计（2025–2026） | 对和鸣（Heming）的直接启示 |
| :--- | :--- | :--- |
| **Linear**（Linear for Agents & Triage Intelligence） | 1. **人类主责 + 智能体协作者模型**：智能体可被指派、在评论中被 `@` 唤醒、实时同步执行会话状态，但**人类成员始终是 Accountable Owner**。<br>2. **Triage Intelligence**：自动分类入站任务、查重、推断优先级与推荐负责人，减少人工分诊耗散。 | **高度契合和鸣定位**：和鸣已坚持「智能体不是团队成员（名册不混入 AI）」。升级方向不是给 AI 单独开账号，而是**明确「人担责、和鸣代劳并留痕」的双视角绑定**，并在待认领/退回池引入智能分诊建议（仅建议、人拍板）。 |
| **Cursor**（Team Rules / Agent Skills / Memory Promotion） | 1. **个人记忆 vs 团队规范分层**：个人 Memory 严格私密留存本机；将验证有效的经验显式「晋升（Promote）」为团队级 Rules（`.cursor/rules`）与 Skills 市场包。<br>2. **按需加载技能**：Skills 平时只暴露极简索引，触发时才加载完整步骤，避免撑爆每轮上下文窗口。 | **直接解决和鸣痛点 2**：严格保住「个人记忆/会话绝不上云」红线，新增**「从个人规范/技能显式晋升发布到团队」**的路径；团队成员一键订阅只读副本，本地和鸣按需检索注入，既全队对齐口径又零隐私越界。 |
| **Claude Code Agent Teams** | 1. **结构化交接包（Handoff Packet）**：跨智能体/跨人交接不能只说「做完了」，必须携带「目标状态、修改范围、**Negative Space（禁止触碰边界）**、可执行验收命令」。<br>2. **对抗式验证与编排税控制**：写者与审查者分离，控制并发成本，小事走轻量 `agent_task`，复杂任务才组队。 | **升级和鸣交接与验收质量**：给 `TeamTask` 增加结构化交接字段（验收标准 + 约束边界 + 执行自证快照）；让本机 `agent_team` / `run_command` 的验证证据一键回填为团队任务交付凭证。 |
| **Cognition Devin**（Async Handoff & Review Loop） | 1. **异步隔离执行 + 状态快照恢复**：后台完成探索/修改/自测后，带着测试录屏与 Diff 摘要提交 Review。<br>2. **Devin Review 预检**：人审之前由次级审查把逻辑漏洞先过一遍，缓解「AI 产得快、人类审不过来」的 Review 瓶颈。 | **缓解和鸣组长验收瓶颈**：在「待验收」前增加**交付物/自证清单门禁**，并支持组长点「让和鸣帮我预审」——自动对比任务需求、讨论约束与提交结论，给出验收建议后再由组长一键通过或打回。 |
| **Asana AI Studio & Notion AI** | 1. **文档与执行的权限边界打通**：Notion AI 通过受控 Connector 只读查询 Asana 项目状态，既不越权修改，又消灭「到处问进度/找文档」的沟通噪音。<br>2. **自然语言规则分诊**。 | **打通和鸣「知识库 ↔ 工作台」**：为团队智能体补上 `team_knowledge_*` 只读检索工具；支持在周报/任务结论与团队知识库之间双向引用。 |
| **Slack AI**（Daily Recaps & Digest） | **以「分级摘要」对抗通知疲劳**：区分需要立即响应的阻断事项与可延后消费的状态变更；高噪变更默认合并为每日摘要，避免每改一个状态就弹一次窗打断心流（研究显示每次打断平均需 >20 分钟恢复专注）。 | **指导和鸣实时推送与灵动岛集成**：不能有了 WS 就满屏弹窗！必须建立 **P0 强触达 / P1 静音聚合 / P2 进时间线与简报** 的三级信号路由，只把真正阻塞协作的事件送进通知中心与「灵动岛」。 |

---

## 三、核心优化模块设计

结合和鸣「极简外壳 + 唯一内置智能体 + 无 IM 异步协作」的产品架构，设计五大核心优化模块，形成**「发现/分诊 → 协同执行 → 交付验收 → 知识沉淀 → 低噪触达」**的完整飞轮：

### 3.1 总体协作架构与闭环全景

```mermaid
flowchart TB
    subgraph Local ["成员本机客户端（隐私边界内：对话/记忆/文件桥/命令不主动出本机）"]
        Chat["内置智能体「和鸣」会话"]
        SubTeam["本地小队 agent_team / agent_task"]
        LocalFiles["工作区文件与 run_command 自证"]
        Island["通知中心 & 灵动岛 HUD（预留契约）"]
        LocalVault["个人知识库 / 个人技能池"]
    end

    subgraph Cloud ["和鸣云端团队工作台（按 team_id 硬隔离）"]
        TeamRules["团队共享规范与技能包\n(显式发布 / 只读订阅)"]
        TeamKB["团队知识库\n(team_knowledge_docs)"]
        PlanTasks["方案 & 任务 DAG\n(含 Handoff 交接包与门禁)"]
        CommentsEvents["任务讨论 & 团队事件流水"]
        WSPush["WS 分级信号总线\n(P0 实时 / P1 聚合 / P2 归档)"]
    end

    LocalVault -- "显式发布/晋升" --> TeamKB
    LocalVault -- "显式发布规范/技能" --> TeamRules
    TeamKB -- "team_knowledge_* 只读检索" --> Chat
    TeamRules -- "订阅后注入上下文" --> Chat

    Chat -- "team_task_add(批量+DAG) / triage" --> PlanTasks
    PlanTasks -- "teamBrief + 交接包注入" --> Chat
    Chat <--> SubTeam
    SubTeam --> LocalFiles
    LocalFiles -- "脱敏自证摘要 + 共享库交付物" --> PlanTasks
    PlanTasks <--> CommentsEvents

    PlanTasks --> WSPush
    CommentsEvents --> WSPush
    WSPush -- "TeamIslandSignal (脱敏摘要)" --> Island
    Island -- "一键: 让和鸣接着做 / 去验收" --> Chat
```

---

### 3.2 模块一：人-机-团队三方异步交接闭环（Structured Handoff & Task-Session Binding）

**设计目标**：消除「任务需求一句话、对话里反复补问、做完不会自动交账、做一半切会话丢失上下文」的体验断点。

1. **结构化任务交接包（`handoff` 轻量扩展字段）**
   * 在保留现有 `title`、`detail`、`blockedBy`、`result` 兼容性的前提下，为任务增加可选的轻量交接契约：
     * **验收标准（`acceptanceCriteria?: string`）**：明确「做到什么程度算过关」（例：`pnpm --filter @heming/web test 全绿，且不改 shared 接口`），让执行方和鸣在本地自证，也让组长验收有客观尺子。
     * **边界约束 / Negative Space（`constraints?: string`）**：写明「不许碰什么、必须沿用什么口径」，避免和鸣在缺乏背景时越界修改公共模块。
     * **关联知识文档（`knowledgeDocIds?: string[]`）**：派活时直接挂载团队知识库里的规范/接口文档 ID（最多 3 篇），成员点「让和鸣接着做」时自动带入提示词指引，无需人肉翻找。
     * **交付自证摘要（`verificationSummary?: string`）**：区分于主观描述 `result`，记录机器核验事实（如「本地跑过 `pnpm test` 通过，改动 3 个文件，交付物 `file_xxx`」）。

2. **任务 ↔ 会话双向轻量绑定（本机态，不上传对话正文）**
   * 当用户通过 `MyTasksDialog` 或团队卡点击「让和鸣接着做」时：
     1. 自动在本地建立 `taskId <-> conversationId` 绑定（存入本机 `localStorage`，不上传聊天记录），若原任务已有绑定会话，支持「继续原会话」或「新开任务会话」；
     2. 可选自动将任务状态从 `todo` 推进为 `doing`（并写入一条 `progress`「已在本地启动处理」），避免团队其他人重复认领；
     3. 当和鸣在该会话里通过 `team_task_update` 把该任务标为 `done` 时，界面/提示引导将本轮 `turnProgress` 的自证摘要（跑过的命令结果、修改文件数，**脱敏且不含完整代码/对话**）一键填入 `verificationSummary` 与 `result` 后经 HITL 确认提交。

3. **人类最终责任制与协作模式标识（`collabMode`）**
   * 在 `TeamTask` 增加只读协作语义标签 `collabMode?: "human" | "agent_assisted"`（缺省 `human`），UI 上可直观看到「某任务当前由成员携和鸣推进中」，严守「智能体不进名册、责任归属人类成员」的产品红线。

---

### 3.3 模块二：团队共享知识、规范与技能库（Team Context, Rules & Skills Hub）

**设计目标**：打破「团队知识库与内置智能体绝缘」「个人技能/规范无法在团队复用的孤岛」，同时**100% 守住个人隐私不上云**。

1. **团队知识库开放「智能体只读检索工具」（受控只读直通）**
   * **权限与安全边界**：团队知识库本来就是用户**显式点击「发布到团队」**的公共沉淀（按 `team_id` 硬隔离，非成员 404）。让本机智能体以**当前登录成员的只读 Token**检索自己所在团队的知识文档，完全不涉及未发布的个人笔记或对话。
   * **新增 3 个只读工具（`risk: "read"`，不弹 HITL 打断）**：
     * `team_knowledge_list`：列出指定团队的知识文档标题、标签、置顶状态与更新时间（先看目录，避免盲读全量）。
     * `team_knowledge_search`：按关键词搜索团队知识文档（复用现有 `/api/teams/:id/knowledge/search` 的中文 trigram/子串检索），返回命中片段。
     * `team_knowledge_read`：按 `docId` 读取单篇文档正文（单次截断保护 ≤ 6000 字，返回确定性来源引用 `sources`）。
   * **保留「收藏到个人知识库」**：对于需要长期离线高频引用、或要与其他本地 Obsidian 笔记做双链图谱的文档，仍保留 `TeamKnowledgeView` 的一键收藏至 `_team/{团队名}/`。

2. **从个人晋升为团队共享规范与技能（Team Rules & Skills）**
   * 借鉴 Cursor 的 *Memory/Local Skill → Team Rule Promotion* 机制，在团队工作台新增「**规范与技能**」轻量区块（或挂载为 `team_knowledge_docs` 的结构化类型 `docType: "doc" | "rule" | "skill"`，复用现有隔离与权限模型！）：
     * `rule`（团队规范）：如接口命名约定、周报模板、代码审查红线、禁用库清单（单团队建议激活 ≤ 5 条，总注入预算 ≤ 2000 字）。
     * `skill`（团队技能）：成员将本地验证过的 `SKILL.md` 一键「**发布为团队技能**」（发布前展示只读预览并明确提示「将对同团队所有成员可见，切勿包含密钥/私密路径」）。
   * **本地按需订阅与安全闸门**：成员端**不静默强制执行**别人写的技能（防恶意指令注入），而是显式点击「订阅到本地」后，以**只读/受限模式**写入本机工作区技能池并标注 `来源：团队「XXX」`，后续可随时停用或回滚。

3. **从讨论/打回中一键沉淀团队决策**
   * 在任务讨论区（`comments`）与打回意见（`reviewNote`）旁提供「**沉淀为团队文档**」按钮：一键预填标题（`[共识] <任务名>`）与讨论摘要，由用户确认编辑后发布进 `team_knowledge_docs`，让隐性踩坑变成显性团队记忆。

---

### 3.4 模块三：智能拆解、AI 分诊与动态负载均衡（Smart Triage & Plan-to-DAG）

**设计目标**：把组长从「手动拆任务、人肉查谁闲、逐个填依赖」中解放出来，让和鸣成为真正懂工作台负载的「副队长」。

1. **方案一键拆解与同批 DAG 依赖构建**
   * **工具升级**：`team_task_add` 的批量参数 `tasks` 新增 `tempId?: string` 与 `dependsOn?: string[]`（支持引用同批任务的 `tempId` 或已存在的真实 `taskId`）。服务端或编排器按拓扑序解析并写入 `blockedBy`，一次 tool call 即可创建带完整前后置链路的 2–8 个任务，彻底解决当前批量建任务无法建依赖的缺陷。
   * **UI 入口**：`TeamPlanPanel` 每条方案增加「让和鸣拆成任务」按钮，点击后带该方案标题、说明与当前团队成员负载摘要跳入对话（或预填提示词），生成拆解草案后走一次 HITL 确认即可批量入库。

2. **加权负载均衡算法（升级 `packages/web/src/lib/team/load.ts`）**
   * 当前 `memberLoads` 仅数 `open` 数量，容易误判。升级为多维负载视图：
     * **可执行负载（`actionable`）**：排除被未完成前置任务挡住（`blockingTask !== null`）或处于 `blocked` 状态的任务——真正压在手头可推进的活。
     * **加权压力分（`weightScore`）**：`high = 3`、`normal = 1`、`low = 0.5`，逾期任务额外 `+2`。
     * **组长验收积压（`pendingReviewCount`）**：统计 `status === "done" && reviewState === "pending"` 的任务数，提示组长自身瓶颈。
   * **UI 可视化**：在 `TeamTaskPanel` 新建/改派任务选择负责人下拉框时，直接在成员名旁展示轻量负载（如 `林晓 · 3 项可做 (1 高优)`），减少「盲派」。

3. **AI 智能分诊建议（`team_triage_suggest`，只读不自动改派）**
   * 新增只读工具 `team_triage_suggest`：针对团队里的「待认领任务」与「被退回任务」，汇总各成员当前加权负载、近期同类任务完成记录（如在同一个 `planId` 下完成过任务）与截止日紧迫度，输出结构化的**派单建议清单（推荐人选 + 理由 + 建议优先级）**。
   * **合规边界**：工具只给建议，不代人做主；组长确认后才由 `team_task_update` 执行改派并过 HITL。

---

### 3.5 模块四：交付质量门禁、预审辅助与看板闭环（Delivery Gate & Actionable Retro）

**设计目标**：解决「看板拖拽跳过交付结论」「看板与列表操作割裂」「交付物不可直达预览」「组长验收逐条人工翻看耗时」四大问题。

1. **状态流转状态机与交付门禁统一**
   * 梳理并统一 UI 看板、任务列表与智能体工具的三端状态约束（见下节 Mermaid 状态机）：
     * **交付门禁**：无论是在 `TeamTaskBoard` 把卡片拖到「待验收（`review`）」列，还是在 `TeamTaskPanel` 下拉选择「已完成」，当 `result` 为空时，**统一弹出轻量「交付结论弹窗」**（必填 `result` 交付结论 + 可选附件 `attachmentFileId` + 自动带出本机关联会话的验证摘要），不再出现「看板拖过去无结论、工具调过去被拦截」的双重标准。
     * **打回追踪**：在 `TeamTask` 增加 `reworkCount`（被打回次数统计，可选展示），超过 2 次打回的任务在复盘与周报中自动标红提醒「需求口径可能不明确，建议补充讨论或团队文档」。

2. **看板详情弹窗与交付物预览闭环**
   * 升级 `TeamTaskBoard.tsx` 中的只读 `Dialog`：保留低干扰主卡片的同时，允许在详情弹窗内直接**发表讨论（comments）、更新进展（progress）、点击预览/下载交付物（`attachmentFileId` 复用现有共享文件预览逻辑）、以及组长直接「验收通过 / 要求修改」**，大幅减少在「看板」与「团队列表」两个 Tab 间来回切换。

3. **和鸣「AI 预审」辅助验收 + 复盘沉淀闭环**
   * 在组长的「待验收」任务卡（`TeamTaskPanel` / 看板）提供「**请和鸣预审**」按钮（只读分析）：自动拉取任务 `detail`、`acceptanceCriteria`、`constraints`、`comments` 讨论与提交的 `result` / `verificationSummary`，快速输出一份对照检查清单（是否漏了讨论里补充的约束、是否有自证结果），组长扫一眼即可点「验收通过」或「要求修改」。
   * 升级 `weeklyReport.ts` 与 `digest.ts`：补充**方案达成率汇总**、**阻塞根因 Top 链**、**返工率统计**，并在周报弹窗增加「**发布到团队知识库**」按钮，一键将周期复盘存档进团队知识库。

---

### 3.6 模块五：低噪高信噪比动态触达与「灵动岛」事件契约（Signal-First Push & Island Contract）

**设计目标**：在不破坏工作心流（绝不做聊天消息轰炸）的前提下，把**关键阻塞与高优协作信号**在毫秒/秒级送到人眼前，并为桌面端「灵动岛（Dynamic Island）」预留标准化事件契约。

1. **服务端团队事件 WS 推送通道**
   * 在 `packages/server/src/events.ts` 扩展跨端事件类型（支持 `targetUserIds` 或 `teamId` 路由），在 `ws.ts` 新增 `sendToUsers(userIds, event)`，当发生以下高价值写操作时立即推给在线同队相关成员（排除操作发起人自身，避免自己操作给自己弹窗）：
     * 任务指派/改派（`task_assigned`）
     * 组长催办（`task_nudged`）
     * 验收结果（`task_reviewed`：通过 / 打回重做）
     * 任务新讨论（`task_commented`：发给任务负责人、创建者、以及曾在该任务下留过言的成员）
     * **前置任务完成解锁通知（`blocker_cleared`）**：当 A 任务标为 `done`（或验收通过）时，服务端检索同团队 `blockedBy` 包含 A 且其余前置也已清空的下游任务 B，向 B 的负责人推送「前置已就绪，可以开工」！
     * 入队申请与审批结果（`join_requested` 给队长 / `join_reviewed` 给申请人）。
   * **隐私铁律**：WS 载荷仅含 `{ teamId, teamName, taskId, taskTitle, actorName, kind, priority, summary(≤60字), occurredAt }`，**绝不携带任务全文、评论长文或任何本地对话内容**。

2. **三级降噪路由策略（Signal-to-Noise Governance）**

| 信号级别 | 触发条件 | 通知中心 (`notifications.ts`) | 灵动岛 / 系统提醒策略 |
| :--- | :--- | :--- | :--- |
| **P0 强触达**（即时唤醒） | ① 组长催办我（`nudge`）<br>② 我的交付被打回重做（`changes`）<br>③ 指派给我的高优任务 / 24h 内到期任务<br>④ 队长收到新入队申请 | 立即入库（按 `dedupeKey` 去重），未读红点 +1 | **触发灵动岛微态/紧凑态脉冲提醒**（附快捷动作：`让和鸣改` / `查看原因` / `去审批`），窗口在后台时发一次系统桌面通知 |
| **P1 柔聚合**（不打断心流） | ① 普通优先级任务指派给我<br>② 前置任务已解锁（`blocker_cleared`）<br>③ 我关注的任务有新讨论（5 分钟同任务防抖聚合）<br>④ 组长待验收积压（每日最多聚合 1 次） | 静默入库或 5 分钟聚合折叠为 1 条 | **仅更新灵动岛休眠/微态角标或聚合计数**，不主动展开抢占视线；点击「我的任务」/「团队」时高亮定位 |
| **P2 静默归档**（零弹窗） | ① 方案新增/修改<br>② 任务普通进度更新<br>③ 成员加入/退出、知识库更新<br>④ 全站同队摘要心跳 | **不进**即时通知中心，仅驱动当前已打开的 `TeamWorkspace` / `TeamTaskBoard` 静默刷新快照（替代盲目 45s 全量轮询） | 不触达灵动岛，留给「团队流水」与每日/每周复盘摘要 |

3. **预留与「灵动岛（Dynamic Island）」联动的跨模块事件契约**
   * 在 `packages/web/src/lib/team/teamSignals.ts`（新模块）统一把服务端 WS 团队信号转换为标准 `TeamIslandSignal`，并与 [`03-dynamic-island-design.md`](file:///D:/Heming/docs/levelup/03-dynamic-island-design.md) 中的 `IslandActivity`（`kind: "team"`, `priority: 1`, `ttlMs: 6000`）对齐，通过 `lib/island/adapters.ts` 完成映射（`task_assigned_urgent` / `task_nudged` → `"assigned" | "overdue_urgent"`，`task_rejected` → `"rejected"`，`review_pending_digest` → `"review_pending"`；超时未展开自动沉降归档至 `useNotificationStore`）：

```typescript
/**
 * 团队协作 → 灵动岛与通知中心的统一信号契约（脱敏、有界、可去重）
 * 适配器 lib/island/adapters.ts 将 tier === "p0_interrupt" 映射为 IslandActivity(kind: "team")
 */
export type TeamSignalTier = "p0_interrupt" | "p1_aggregate" | "p2_silent";

export type TeamSignalKind =
  | "task_nudged"
  | "task_rejected"
  | "task_assigned_urgent"
  | "task_assigned"
  | "blocker_cleared"
  | "task_commented"
  | "review_pending_digest"
  | "join_requested"
  | "join_reviewed";

export interface TeamIslandSignal {
  /** 去重键（例如 `team:nudge:<taskId>:<nudgeCount>`），防止重连重复弹窗 */
  dedupeKey: string;
  tier: TeamSignalTier;
  kind: TeamSignalKind;
  teamId: string;
  teamName: string;
  taskId?: string;
  /** 操作发起人显示名（供灵动岛 TeamIslandCard 展示 actorName） */
  actorName?: string;
  /** 灵动岛主标题（≤ 60 字符，纯单行，已脱敏） */
  title: string;
  /** 灵动岛副文案（≤ 60 字符，如「补充单测证据」） */
  summary: string;
  /** 点击岛内主按钮或跳转的语义动作（对应 IslandRemoteAction nav:open-team 等） */
  primaryAction?: {
    type: "start_agent_task" | "open_task" | "open_review" | "open_join_requests";
    label: string;
  };
  occurredAt: string;
}
```

---

## 四、业务流与状态机架构图（Mermaid）

### 4.1 任务全生命周期与质量门禁状态机

```mermaid
stateDiagram-v2
    [*] --> Unassigned_Todo: "派活未指派 (todo)"
    [*] --> Assigned_Todo: "指派成员 (todo)"

    Unassigned_Todo --> Assigned_Todo: "成员认领 / 组长指派"
    Assigned_Todo --> Doing: "开工 / 点「让和鸣接着做」"
    Doing --> Blocked: "遇到卡点 / 依赖未就绪"
    Blocked --> Doing: "前置解锁 (blocker_cleared) / 卡点消除"

    Assigned_Todo --> Unassigned_Todo: "成员退回 (必填 returnNote)"
    Doing --> Unassigned_Todo: "成员退回 / 成员离开团队自动解绑"

    Doing --> ReviewPending: "交付门禁校验通过\n(必填 result + 可选交付物/自证摘要)"
    ReviewPending --> Approved: "组长验收通过 (review: approve)"
    ReviewPending --> ChangesRequested: "组长打回重做\n(review: changes, 必填 reviewNote)"

    ChangesRequested --> Doing: "成员/和鸣按 reviewNote 修改"
    Approved --> [*]
```

### 4.2 人-机-团队异步协同与低噪触达时序图

```mermaid
sequenceDiagram
    autonumber
    actor Leader as 组长（人类）
    participant LAgent as 组长侧「和鸣」
    participant Server as Heming Server\n(REST + WS)
    participant Island as 成员端 灵动岛/通知中心
    actor Member as 成员（人类）
    participant MAgent as 成员侧「和鸣」

    Leader->>LAgent: "把登录改造方案拆成带依赖的任务并派给小队"
    LAgent->>Server: "POST /api/teams/:id/tasks (批量 + dependsOn + acceptanceCriteria)\n[经 HITL 确认]"
    Server-->>LAgent: "返回任务 ID 链 & 各成员加权负载提示"
    Server->>Island: "WS 推送 team_signal (P0 高优/P1 聚合, 仅摘要)"

    Island-->>Member: "紧凑态提示「新任务：扫码登录接口 · 明天截止」\n[点击: 让和鸣接着做]"
    Member->>MAgent: "一键拉起任务 + 绑定会话（状态自动切 doing）"
    MAgent->>Server: "team_knowledge_search + team_task_comments (只读拉取规范与讨论)"
    MAgent->>MAgent: "本地读写文件 + run_command 跑单测自证"
    MAgent->>Server: "PATCH /api/teams/:id/tasks/:id\n(status=done, result, verificationSummary, attachmentFileId) [经 HITL 确认]"

    Server->>Island: "WS 推送给组长 (P1 待验收) & 下游负责人 (blocker_cleared)"
    Leader->>Server: "点击「和鸣预审」后验收通过 / 或写明 reviewNote 打回重做"
    alt 打回重做 (changes)
        Server->>Island: "WS 推送 P0_interrupt 给成员灵动岛"
        Island-->>Member: "微态/紧凑态高亮「被打回：补充边界单测」"
    end
```

---

## 五、技术改造方案：数据结构、API 与智能体工具扩展

为保证工程可平滑演进，所有改造严格遵循和鸣既有约束：**Zod Schema 统一源头、`sqliteStore` 幂等列迁移（不建外键，双 Store 同契约）、向后兼容老客户端、服务端中文错误直出**。

### 5.1 数据结构扩展（`packages/shared/src/schemas.ts` & `packages/server/src/db.ts`）

#### 1. `TeamTaskSchema` & `team_tasks` 表增量字段（全部可选/带默认值，老数据免迁移）
| 字段名 | 类型（Zod / SQLite） | 用途说明 |
| :--- | :--- | :--- |
| `acceptanceCriteria` | `z.string().max(1000).optional()` / `TEXT NOT NULL DEFAULT ''` | 任务验收标准（派活时填写，预审与自证依据） |
| `constraints` | `z.string().max(1000).optional()` / `TEXT NOT NULL DEFAULT ''` | 禁止触碰边界（Negative Space），防智能体越界改公共模块 |
| `knowledgeDocIds` | `z.array(z.string().min(1)).max(3).optional()` / `TEXT NOT NULL DEFAULT '[]'` | 关联的团队知识库文档 ID（最多 3 篇） |
| `verificationSummary` | `z.string().max(1000).optional()` / `TEXT NOT NULL DEFAULT ''` | 交付自证摘要（跑过的命令、测试结果、改动文件计数） |
| `reworkCount` | `z.number().int().nonnegative().optional()` / `INTEGER NOT NULL DEFAULT 0` | 被组长打回重做累计次数，每次 `review: "changes"` 自增 1 |

#### 2. `TeamKnowledgeDocSchema` & `team_knowledge_docs` 表结构化扩展
| 字段名 | 类型（Zod / SQLite） | 用途说明 |
| :--- | :--- | :--- |
| `docType` | `z.enum(["doc", "rule", "skill"]).default("doc")` / `TEXT NOT NULL DEFAULT 'doc'` | 区分普通团队文档、团队规范（注入提示词摘要）、团队技能（`SKILL.md` 共享模板） |
| `version` | `z.number().int().min(1).default(1)` / `INTEGER NOT NULL DEFAULT 1` | 每次更新递增，用于成员端判断本地订阅副本是否需要更新 |

#### 3. 批量建任务契约扩展（`CreateTeamTaskBatchBodySchema`）
* 新增 `POST /api/teams/:id/tasks/batch`（或在 `CreateTeamTaskBodySchema` 支持联合体），接受 `items`（1–8 条），每条除既有字段外支持：
  * `tempId?: string`（同批内唯一短标识）
  * `dependsOn?: string[]`（可填同批其他条目的 `tempId` 或已存在的 `taskId`，服务端事务内按拓扑顺序写入并校验无环）。

#### 4. WebSocket 服务端事件扩展（`WsServerEventSchema`）
* 新增 `team_signal` 联合分支：
  ```typescript
  z.object({
    type: z.literal("team_signal"),
    signal: z.object({
      dedupeKey: z.string().min(1).max(160),
      tier: z.enum(["p0_interrupt", "p1_aggregate", "p2_silent"]),
      kind: z.string().min(1).max(40),
      teamId: z.string().min(1),
      teamName: z.string().min(1).max(60),
      taskId: z.string().optional(),
      title: z.string().min(1).max(60),
      summary: z.string().max(60),
      occurredAt: z.string(),
    }),
  })
  ```

---

### 5.2 服务端逻辑与接口扩展（`packages/server`）

1. **`packages/server/src/events.ts` & `ws.ts`**：
   * 扩展广播器支持 `UserBroadcast`（`{ userIds: string[]; event: WsServerEvent }`），`ws.ts` 内复用 `socketsByUser` 向在线目标用户精准推送，未在线用户由后续 `GET /api/teams/:id` 与 `/api/team/my-tasks` 补齐，**不存冗余离线推送队列表**，保持服务端极简。
2. **`packages/server/src/app.ts`**：
   * 在 `PATCH /api/teams/:id/tasks/:taskId` 落库后：
     * 校验 `status === "done"` 时若请求未带 `result` 且原任务 `result` 为空，返回 `400` 中文提示「标成完成前请写一句交付结论（result）」（与工具侧对齐，堵住看板绕过门禁的漏洞）。
     * 若从非 `done` 转为 `done`，检查同团队 `blockedBy` 引用该 `taskId` 的下游任务，若其所有前置均已完成，发布 `blocker_cleared` 信号给下游负责人。
     * 根据动作类型分派 `P0 / P1 / P2` 级别的 `team_signal`。
   * 新增 `POST /api/teams/:id/tasks/batch` 事务接口：两阶段解析 `tempId` → 真实 `id` 并检测环路（任意一条失败整批回滚，或按明确契约返回部分成功与错误定位，保证内存 Store 与 SQLite Store 事务同语义）。
   * 扩展 `GET /api/team/my-teams`（`TeamBrief`）：在成员统计中增加 `actionable`（未被前置阻断的可做任务数）与组长视角的 `pendingReview` 数。

---

### 5.3 客户端状态与 UI 改造点（`packages/web`）

| 模块路径 | 核心改造点 |
| :--- | :--- |
| `src/lib/team/load.ts` | 升级 `memberLoads()` 计算 `actionable`、`blocked`、`weightScore`、`pendingReview`，保持纯函数与既有导出向后兼容 |
| `src/lib/team/teamSignals.ts`（新） | 消费 WS `team_signal`：按 `P0 / P1 / P2` 路由到 `useNotificationStore`、`islandBridge`（灵动岛预留事件）、以及已挂载工作台/看板的静默局部刷新（显著降低无效 45s 轮询与延迟） |
| `src/store/notifications.ts` | `NotificationKind` 新增 `"team"`，支持 `teamId` / `taskId` 跳转字段，点击通知直达「团队页 → 选中团队 → 定位任务卡/入队申请」 |
| `src/lib/team/taskSessionMap.ts`（新） | 本机维护 `taskId <-> conversationId` 绑定（`heming.teamTaskSessions.v1`），在 `MyTasksDialog` 与 `TeamTaskPanel` 显示「关联会话」一键直达按钮 |
| `src/components/team/TeamTaskBoard.tsx` | ① 拖卡到「待验收」时若缺 `result` 弹出交付门禁 Modal；② 任务详情弹窗升级为「可交互详情」（支持直接留言、写进展、预览共享库交付物、组长验收/打回/AI 预审）；③ 接入 `team_signal` 自动刷新 |
| `src/components/team/TeamTaskPanel.tsx` | ① 下拉指派显示成员当前负载；② 已有 `attachmentFileId` 支持点击预览；③ 待验收区增加「请和鸣预审」按钮；④ 讨论区/打回意见增加「沉淀为团队文档」按钮 |
| `src/components/team/TeamPlanPanel.tsx` | 方案行增加「让和鸣拆成任务」快捷按钮；显示关联的团队决策文档链接 |
| `src/components/knowledge/TeamKnowledgeView.tsx` & `KnowledgePage.tsx` | 支持发布/筛选 `doc / rule / skill` 三种类型；团队 `rule`/`skill` 支持「一键订阅到本机（只读副本）」并展示版本更新提示 |
| `src/lib/team/weeklyReport.ts` & `digest.ts` | 补充方案进度达成率、返工次数 Top、关键阻塞链；周报弹窗增加「发布到团队知识库」按钮 |

---

### 5.4 智能体 `team_*` 工具集扩展（`packages/web/src/lib/capability/teamTools.ts` & `hitl/classify.ts`）

在现有 19 个工具基础上，新增 **4 个只读工具**并升级 **2 个现有工具**，总计 23 个工具；全部新工具在 `hitl/classify.ts` 登记中文动作名与 `team` 来源归类：

| 工具名 | 风险级别 | 变更类型 | 职责与安全边界 |
| :--- | :--- | :--- | :--- |
| `team_knowledge_list` | `read` | **新增** | 列出所在团队的知识文档/规范/技能清单（支持按 `docType` 筛选），不读正文 |
| `team_knowledge_search` | `read` | **新增** | 按关键词检索团队知识文档，返回匹配标题、类型与摘要片段 |
| `team_knowledge_read` | `read` | **新增** | 读取单篇团队文档正文（≤ 6000 字截断），并附带结构化来源 `sources` |
| `team_triage_suggest` | `read` | **新增** | 对团队「待认领 / 被退回」任务生成分诊建议（结合加权负载与计划归属，只给建议不自动改派） |
| `team_task_add` | `write` | **升级** | 批量 `tasks` 模式补齐 `tempId` + `dependsOn` 拓扑依赖；单条/批量均支持 `acceptanceCriteria`、`constraints`、`knowledgeDocIds` |
| `team_task_update` | `write` | **升级** | 标 `done` 时可选携带 `verificationSummary`（自证命令/文件摘要）；支持更新 `acceptanceCriteria` / `constraints` |

> **提示词预算保护**：`runtimePrompt.ts` 中 `teamBrief` 仅在用户加入团队且有团队规范（`docType === "rule"`）时注入精简规则索引（引导先调 `team_knowledge_read` 或已订阅规则），严格控制每轮系统提示词增量，避免挤压主对话前缀缓存与上下文预算。

---

## 六、分阶段落地路线图与量化验收指标

### 6.1 分阶段实施路线图（P0 → P1 → P2）

| 阶段 | 主题 | 核心交付物 | 预期工作量与依赖 |
| :--- | :--- | :--- | :--- |
| **P0（立即打通断点）** | **实时触达与门禁一致化** | 1. 服务端 `ws.ts` + `events.ts` 上线 `team_signal`（P0/P1/P2 分级脱敏推送 + `blocker_cleared` 解锁提醒）<br>2. 客户端 `notifications.ts` 支持 `"team"` 类型与深链跳转<br>3. 统一交付门禁：服务端 `PATCH /tasks/:id` 补全 `result` 校验，`TeamTaskBoard` 拖入「待验收」补交付弹窗、详情弹窗支持直接验收/讨论/预览交付物<br>4. `team_task_add` 批量模式补齐 `tempId` + `dependsOn` 建依赖能力 | 无外部依赖，全量复用现有 WS 与任务表结构 |
| **P1（释放人机协同）** | **知识直通与交接闭环** | 1. 上线 `team_knowledge_list` / `search` / `read` 三个只读工具，打通团队知识库与和鸣检索<br>2. `TeamTask` 增量字段（`acceptanceCriteria`、`constraints`、`knowledgeDocIds`、`verificationSummary`、`reworkCount`）双 Store 落库<br>3. 本机 `taskSessionMap` 双向绑定，支持「让和鸣接着做」自动切 `doing` + 回填自证摘要<br>4. 升级 `memberLoads` 加权负载计算与 UI 指派负载展示；上线「AI 预审」待验收任务辅助 | 依赖 P0 状态机统一；SQLite 幂等 `ALTER TABLE` 兼容老库 |
| **P2（组织记忆与主动体验）** | **团队规范/技能共享、分诊与灵动岛联动** | 1. `team_knowledge_docs` 扩展 `rule / skill` 类型，支持从个人知识库/技能池显式晋升发布，队友一键只读订阅<br>2. 上线 `team_triage_suggest` 智能分诊工具与 `TeamPlanPanel`「和鸣拆任务」入口<br>3. 升级周报/复盘（方案达成率 + 返工率 + 阻塞链），支持一键发布周报至团队知识库<br>4. 对接灵动岛专题 `TeamIslandSignal` 契约，实现 P0/P1 信号在桌面端灵动岛的胶囊触达与一键处理 | 灵动岛视图表现层与 `03-dynamic-island-design.md` 联合联调 |

---

### 6.2 量化验收指标与红线检查表

#### 核心量化验收指标（KPIs）
1. **协同实时性与静默降噪**：
   * P0 级协作事件（催办 / 打回 / 高优派活）从服务端落库到在线成员客户端收到 `team_signal` 延迟 **< 1 秒**（当前轮询制最差 45–60 秒）。
   * 在线工作台/看板在非活跃操作期间，因团队事件同步产生的无效全量快照轮询请求减少 **≥ 60%**；普通 P2 变更产生的桌面打扰弹窗次数 **= 0**。
2. **交付规范与返工效率**：
   * 通过看板拖拽或列表提交「待验收」的任务，**100%** 携带非空 `result` 交付结论（消除「空结论交活」）。
   * 附带 `acceptanceCriteria` 与 `verificationSummary` 的任务，首次验收通过率（First-Pass Approval Rate）提升 **≥ 25%**，组长单条验收平均核对耗时降低 **≥ 40%**。
3. **人机上下文复用度**：
   * 团队知识库文档被成员侧内置智能体通过 `team_knowledge_*` 检索命中的占比提升（替代人工复制粘贴与二次收藏），跨成员同类需求口径冲突率显著下降。
   * 单次 `team_task_add` 批量拆解带依赖方案的接口往返次数从 $N$ 次降至 **1 次**。

#### 产品红线与工程质量门禁（Must-Pass Checklist）
- [ ] **无人类 IM 越界**：不引入任何人类间私聊/群聊、实时输入状态或非结构化消息流；所有讨论严格锚定在具体 `TeamTask` 下。
- [ ] **个人隐私零泄漏**：本地会话正文、提示词、个人记忆与本地文件原文**永不自动上传**；团队规范/技能/知识必须经人类显式确认发布；`team_signal` 载荷严格脱敏（≤ 60 字符）。
- [ ] **智能体不越权**：智能体不作为团队成员进入名册与动向；新增写工具走 HITL 闸门，AI 分诊与 AI 预审只出建议/检查单，最终指派与验收裁决权永远归人类。
- [ ] **双 Store 同契约**：所有新增字段、批量拓扑事务与列迁移，必须同时通过内存 Store 与 `sqliteStore` 的 `storeContract.test.ts` 回归验证。
