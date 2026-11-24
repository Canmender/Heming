# 和鸣（Heming）综合升级专项总览（Level-Up Master Plan）

> **适用基线**：和鸣 `d.414.4.198.14`（`D:\Heming`）  
> **专项定位**：本目录沉淀了和鸣下一阶段从「桌面级 ReAct 聊天 + 轻量团队看板」跃迁为「工业级 Agent Harness + 人-机-团队异步协同 + 双形态桌面灵动岛 HUD」的三份联合设计文档，**当前阶段仅输出架构与工程方案，不改动任何业务源码**。

---

## 一、升级全景与文档导航

三大专项分别解决和鸣在**内核可靠性与安全边界（智能体内核）**、**异步协作闭环与知识共享（团队协同）**、**跨页/跨窗口实时感知与快捷裁决（灵动岛 HUD）**上的关键断点，三者共享统一的事件契约与安全红线：

| 专项文档 | 定位与对标基准 | 核心突破与关键交付 | 目标代码域 |
| :--- | :--- | :--- | :--- |
| **[01 · 智能体架构升级方案](./01-agent-upgrade-plan.md)** | 内核 Harness 跃迁<br/>（精读对标 `deepseek-harness` 与 `codex-rs`） | 1. 运行时下沉 `@heming/agent-core` + `Thread/Turn/Item` 事件总线 + 加密 `SessionLog` & 断线原子重连<br/>2. 复合命令 `ExecPolicy` + 跨平台 OS 级沙箱 + 打通 `worktree:*` 沙箱 + 可选 `Guardian` 风险审查<br/>3. Cache-Safe 上下文投影 + `Spill/Pruner` + 渐进式 `skill_load` + 局部 `AGENTS.md`<br/>4. Read-Before-Edit CAS + 流式 Patch Diff + 有状态子代理/Mailbox + 接通 `agent-pipeline` | `packages/shared`<br/>`packages/web/src/lib/`<br/>`packages/cli`<br/>`packages/desktop`<br/>`services/agent-pipeline`<br/>`evals` |
| **[02 · 团队功能优化方案](./02-team-optimization-plan.md)** | 人-机-团队异步协同<br/>（调研 Linear / Cursor / Devin / Claude Teams / Slack AI） | 1. 服务端 `team_signal` WS 分级推送（P0 强触达 / P1 聚合 / P2 静默）+ `blocker_cleared` 解锁通知<br/>2. 结构化 `TeamTask` 交接包（`acceptanceCriteria` / `constraints` / `verificationSummary`）+ 本机 `taskSessionMap` 绑定 + 统一交付门禁 + AI 预审<br/>3. `team_knowledge_list/search/read` 智能体直通检索 + 团队规范/技能（`doc/rule/skill`）晋升与只读订阅<br/>4. 批量 DAG 建链（`tempId`/`dependsOn`）+ 加权 `memberLoads` + `team_triage_suggest` | `packages/shared/src/schemas.ts`<br/>`packages/server/src/`<br/>`packages/web/src/components/team/`<br/>`packages/web/src/lib/team/`<br/>`packages/web/src/lib/capability/teamTools.ts` |
| **[03 · 灵动岛视觉与工程设计](./03-dynamic-island-design.md)** | 桌面 & 应用内 HUD<br/>（融合 Editorial Ink 2.5 + Apple HIG / NotchNook 最佳实践） | 1. 「松烟墨点 · 朱砂轻脉」视觉规格（浅色反相 `#141517` / 深色 `#0b0c0e` + 1px 顶部内高光 + 零回弹 CSS/WAAPI FLIP 形变）<br/>2. **双形态互斥接力**：应用内 `TopBar` 40px 顶栏居中岛（形态 A）+ Electron `460×360` 透明穿透悬浮岛（形态 B，`focusable: false` + 混合 DPI `workArea` 定位）<br/>3. 四态状态机（`Dormant / Minimal / Compact / Expanded`）+ `P0–P4` 优先级仲裁（岛内看 Diff 直批 HITL、子代理进度、一键 `/compact` 与撤回、模型切换、团队高优直达） | `packages/web/src/store/island.ts`<br/>`packages/web/src/lib/island/`<br/>`packages/web/src/components/island/`<br/>`packages/desktop/island-*.js` |

---

## 二、三大专项跨模块协同矩阵

三大专项并非孤立改造，而是通过**三条核心总线**耦合为一个有机闭环：

```mermaid
flowchart TB
    subgraph AgentTrack["01 · 智能体内核 (@heming/agent-core / desktop / web)"]
        Loop["Turn-Step 引擎 & Worktree 沙箱"]
        Proto["AgentNotification / AgentServerRequest\n(round / tool / StreamingPatch / HITL / contextMeter)"]
        CtxInject["Cache-Safe 上下文注入\n(静态 System + 增量 <heming-context-update>)"]
        SubExec["agent_team / Stateful Subagent / run_command\n(产出 RolloutEvidence & 自证摘要)"]
    end

    subgraph TeamTrack["02 · 团队异步协同 (server / shared / web-team)"]
        TeamAPI["TeamTask 交接契约 & 交付门禁\n(acceptanceCriteria / constraints / verificationSummary)"]
        TeamKB["团队知识库 & 规范技能库\n(doc / rule / skill 只读直通与订阅)"]
        TeamWS["WS team_signal 分级推送\n(P0 催办/打回/急活 · P1 解锁/讨论 · P2 刷新)"]
    end

    subgraph IslandTrack["03 · 双形态灵动岛 (useIslandStore / desktop-island)"]
        Adapter["lib/island/adapters.ts\n(去重合并 · 脱敏裁剪)"]
        Scheduler["PriorityScheduler (P0–P4 四态仲裁)"]
        MorphUI["形态 A (TopBar) ◄── 焦点互斥 ──► 形态 B (Electron 透明悬浮岛)"]
    end

    Loop --> Proto
    Proto -->|"1. HITL / Diff / 进度 / 预算 / 撤回"| Adapter
    TeamWS -->|"2. TeamIslandSignal (<=60字脱敏)"| Adapter
    Adapter --> Scheduler --> MorphUI
    MorphUI -->|"IslandRemoteAction (hitl:decide / compact / undo / open-team)"| Loop
    MorphUI -->|"一键: 让和鸣接着做 / 去看板验收"| TeamAPI

    SubExec -->|"3. 脱敏自证摘要回填 verificationSummary"| TeamAPI
    TeamKB -->|"4. 订阅 rule/skill & team_knowledge_* 按需注入"| CtxInject
    TeamAPI -->|"任务契约注入 taskSessionMap 会话"| CtxInject
```

### 2.1 智能体内核 ↔ 灵动岛：运行态感知与跨窗快捷控制
* **状态流入（Agent → Island）**：
  * `turnProgress`（真实轮次/当前工具名）、`subagentRuns` / `subagentJobs`（运行态与就绪数）、`contextMeter`（首次跨过 ≥80%/100%）、`TurnUndoBar`（本轮 `writes` 路径）以及 P1 阶段新增的 `StreamingPatchParser` / `TurnDiffTracker` 增量 Diff，均经 `lib/island/adapters.ts` 合并防抖（3s Coalescing）后写入 `useIslandStore`。
  * `useHitlStore` 触发的 `tool-call` / `registry-install` 请求直接以 **P0 最高优先级**抢占岛主槽，复用 `buildChangePreview` / `buildPatchPreview` 在岛内渲染前 8 行彩色 Diff 摘要。
* **意图回流（Island → Agent）**：
  * 用户在应用内顶栏或桌面悬浮岛通过 `IslandRemoteAction` 发起 `hitl:decide`（严格保持默认不勾选与「全部拒绝」优先聚焦）、`turn:abort`、`turn:compact`、`turn:undo-one/all`、`model:switch`，由主窗 `useIslandStore.handleRemoteAction` 驱动真实运行时与本地存储，并与 `ToolApprovalModal` 保持单真源同步不竞态。

### 2.2 团队协同 ↔ 灵动岛：高信噪比信号路由与即时响应
* **契约对齐**：`packages/web/src/lib/team/teamSignals.ts` 将服务端 WS 推送的 `team_signal` 统一规整为 `TeamIslandSignal`（含 `dedupeKey`、`tier`、`kind`、`actorName`、`title/summary ≤ 60 字`、`primaryAction`）。
* **分级路由**：
  * 仅 `tier === "p0_interrupt"`（催办 `task_nudged`、被打回 `task_rejected`、高优/24h 内急活 `task_assigned_urgent`、队长入队审批 `join_requested`）经 `adapters.ts` 映射为 `IslandActivity(kind: "team", priority: 1, ttlMs: 6000)` 推入灵动岛主槽，并在主窗失焦且与 `notify-bridge.js` 互斥去重后触达用户；超时未点开自动沉降进 `useNotificationStore`（新增 `"team"` 类）。
  * `tier === "p1_aggregate"`（如前置完成解锁 `blocker_cleared`、评论防抖聚合）静默入库并更新角标；`tier === "p2_silent"` 仅触发已打开看板/工作台的静默增量刷新，零弹窗打扰。

### 2.3 智能体内核 ↔ 团队协同：本地执行自证与团队组织记忆闭环
* **任务执行与自证回填（Agent → Team）**：
  * 通过本地 `taskSessionMap`（`taskId <-> conversationId`，纯本机不上传聊天记录）把云端任务与本地和鸣会话绑定；在 `Worktree` 隔离或主工作区完成 `agent_task` / `agent_team` / `run_command` 验证后，由用户审阅并将**脱敏自证摘要**（测试通过数、修改文件数、共享库交付物 ID）一键回填至任务的 `verificationSummary` 与 `result`，满足统一的交付门禁。
* **团队规范与知识注入（Team → Agent）**：
  * `team_knowledge_list / search / read`（`risk: "read"`）让成员侧和鸣直接受控检索已显式发布的团队文档；
  * 团队共享 `rule` 与 `skill`（经用户显式订阅到本地只读副本）遵循**智能体升级方案的 Cache-Safe 架构**：静态规则索引与轻目录随系统提示词/工作区约定稳定装配，具体技能正文与任务交接约束（`acceptanceCriteria` / `constraints`）通过按需调用或增量 `<heming-context-update>` 注入，绝不逐轮污染前缀 KV Cache。

---

## 三、统一三阶段联合落地路线图（P0 → P1 → P2）

采取「**内核安全与触达断点先行（P0） → 核心宿主解耦与人机闭环跃迁（P1） → OS 级强沙箱、桌面悬浮与组织自治护城河（P2）**」三轨协同推进：

| 阶段与目标 | 01 · 智能体轨道 | 02 · 团队轨道 | 03 · 灵动岛轨道 | 跨轨联合里程碑与验收门槛 |
| :--- | :--- | :--- | :--- | :--- |
| **P0：立即见效**<br/>*(第 1–2 周)*<br/>堵住高频痛点与低成本高收益断点 | 1. **Cache-Safe 分层**：剥离动态段出 `system`，改尾插 `<heming-context-update>`<br/>2. 恢复可控 `spill` + 无模型 `Pruner`<br/>3. **Read-Before-Edit CAS** + 4 级匹配<br/>4. 复合命令 **ExecPolicy** + 敏感目录保护<br/>5. **接通 REQ-024 Worktree 开关** | 1. 服务端 `ws.ts/events.ts` 上线 **`team_signal` 分级推送** + `blocker_cleared`<br/>2. `notifications.ts` 支持 `"team"` 通知与深链跳转<br/>3. 统一看板/列表/工具 **交付门禁** + 看板详情弹窗可交互<br/>4. `team_task_add` 批量支持 `tempId`/`dependsOn` | 1. 实现 `store/island.ts`、`scheduler.ts` 与状态适配器<br/>2. **应用内原生岛（形态 A）**嵌入 `TopBar.tsx`（40px 居中、`28px` 胶囊、零回弹 FLIP + 双主题）<br/>3. 接入 `turnProgress`、`subagentRuns/Jobs`、`contextMeter` 与 `prefers-reduced-motion` | - 20+ 轮长任务 `system` 缓存断裂降至 **0**；`cas-001`/`execpolicy-001`/`worktree-001` 入评测全绿<br/>- 团队 P0 事件 WS 触达 **<1s**；看板拖「待验收」100% 校验 `result`<br/>- `TopBar` 三档视口零溢出，通过 `design-audit`（明/暗双主题） |
| **P1：核心跃迁**<br/>*(第 3–6 周)*<br/>解耦核心运行时、打通知识与岛内审批 | 1. 抽出 **`@heming/agent-core`** 下沉至 Electron 主进程/CLI 宿主<br/>2. **`Thread/Turn/Item` 事件协议** + 加密 JSONL `SessionLog` + 崩溃自愈 + 原子重连<br/>3. **流式 Patch 预览** + 增量 `TurnDiffTracker`<br/>4. 渐进式 `skill_load` + 动态子目录 `AGENTS.md` + 异步推测压缩 | 1. 上线 `team_knowledge_list/search/read` 只读直通<br/>2. `TeamTask` 扩 `acceptanceCriteria` / `constraints` / `verificationSummary` / `reworkCount`<br/>3. 本机 `taskSessionMap` 绑定与「自证回填」<br/>4. 加权 `memberLoads` + **AI 预审**待验收辅助 | 1. 接入 `useHitlStore`（P0 抢占）：**岛内看 Diff 直接审批**，与 `ToolApprovalModal` 单真源防竞态<br/>2. 接入 `TurnUndoBar` 快捷撤回 + 一键 `/compact` + `QuickModelCard`<br/>3. 预装 `TeamIslandCard` UI 容器与 `NotificationCenter` 已读同步 | - Electron 刷新/重开窗口后在途 Turn 与后台子代理自动恢复，**0 丢消息、0 丢待审**<br/>- 跨页触发 HITL 可在应用内岛安全裁决，Diff 延迟 ≤500ms<br/>- 团队双 Store 通过 `storeContract.test.ts`，带自证任务首次验收通过率显著提升 |
| **P2：长期护城河**<br/>*(第 7–12 周)*<br/>OS 强沙箱、桌面悬浮岛与组织智能闭环 | 1. **跨平台 OS 沙箱**：Win `WRITE_RESTRICTED` 受限令牌 / macOS `seatbelt` / Linux `bwrap+seccomp`（fail-closed）<br/>2. 可选 **`Guardian` 智能审查**（带熔断）<br/>3. **有状态子代理 + `Mailbox`** + 全树 `ActivationPool`<br/>4. 端内接通 **`agent-pipeline`**（Critic/Adversarial + Worktree）与 `Ralph` 外循环<br/>5. Prompt/Schema Pinning + 长历史性能门禁 + `tune` 闭环 | 1. `team_knowledge_docs` 支持 `rule / skill` 类型：个人经验显式晋升发布、成员一键只读订阅<br/>2. `team_triage_suggest` 智能分诊 + 方案一键拆任务<br/>3. 升级周报/复盘（达成率/返工率/阻塞链）一键发团队库<br/>4. **`teamSignals.ts` 正式联调对接灵动岛 `TeamIslandCard`** | 1. 实现 **`packages/desktop/island-*.js` 桌面独立悬浮岛（形态 B）**（`460×360` 透明穿透画布 + `focusable: false` + 混合 DPI）<br/>2. 主窗焦点互斥接力（`auto-handoff` / `always-on` / `off`）与 `notify-bridge.js` 去重<br/>3. 设置页配置卡 + **录屏隐私锁屏保护** | - OS 沙箱越界写拦截率 **100%**，沙箱不可用必报 `SANDBOX_UNAVAILABLE` 不裸奔<br/>- 切去 VS Code/浏览器后 `150ms` 内桌面悬浮岛接管，透明区 100% 鼠标穿透，支持岛内直批 HITL 与团队 P0 直达<br/>- 800 轮长会话加载/RSS 过 `evals/bench` 门禁；个人/团队数据隔离 100% 合规 |

> **关键依赖提示**：P1 阶段灵动岛的 `HitlIslandCard` 实时审批与 P2 阶段团队 `TeamIslandSignal` 联调依赖 `02` 轨道的 `teamSignals.ts` 与 `03` 轨道的 `adapters.ts` 接口对齐（已在各自方案中完成类型对齐）；`01` 轨道的 `StreamingPatch` 增量事件在 P1 落地后即可无缝增强 `03` 轨道的进度脉搏与预览体验。

---

## 四、共同坚守的和鸣架构红线清单

三份方案的所有设计与后续代码实现，均无条件服从以下六条不可逾越的产品与安全红线：

1. **唯一内置智能体与去 IM 边界**
   - 对话入口永远只有唯一内置智能体「和鸣」，**绝不恢复自建智能体名册 CRUD**，**绝不把 AI 混入人类团队名册与动向**；
   - **绝不重建人类私聊/群聊或非结构化实时聊天流**，团队协作严格锚定在工作台的任务、方案、讨论（comments）、知识库与分级脱敏信号上。
2. **E2E 端到端加密与个人隐私零外泄**
   - 服务端（`packages/server`）对智能体对话永远**只见 E2E 密文信封**（`agent_chunk / agent_finish / agent_error`），严禁将本地 `SessionLog`、工具参数/输出、Diff、个人三层记忆或未发布的个人笔记上传云端；
   - 云端推送的 `team_signal` 仅含脱敏结构化摘要（`≤ 60` 字符）；团队规范/技能/文档必须由**人类显式确认发布**且明确风险告知，成员端采取**显式只读订阅**。
3. **本机 `magpie` 网关为唯一模型出口**
   - 包括 Cache-Safe 异步压缩、Guardian 风险审查、有状态子代理、`agent-pipeline` 端内闭环以及团队 AI 预审在内的全部模型调用，均统一通过 `magpieClient` / `llmRoute` 走本机 `magpie` 网关，不另起直连供应商 SDK。
4. **本地优先与零重型外部基础设施依赖**
   - 个人记忆、Skill 池、`SessionLog` 与 `agent-pipeline` RAG 均坚持本机加密存储 + SQLite FTS5/哈希向量方案，**不引入外部向量数据库**，保证离线可用与轻量安装包体积。
5. **HITL 与桌面端 Fail-Closed 安全底线**
   - 保持「无永久全放行档」，人工最终决策权高于一切 AI 建议（Guardian 审查、AI 分诊、AI 预审均只做辅助或有界低危放行，不可绕过企业/工作区 `deny` 与强制人工检查点）；
   - 灵动岛内 HITL 审批严格沿用默认不勾选与「全部拒绝」优先聚焦原则；桌面悬浮岛使用独立最小权限 `island-preload.js`，不进入 `TRUSTED_CHANNELS`，`shell-run` 保持 `shell:false` 与可信来源校验；任何策略解析或沙箱启动异常一律 **fail-closed（拒绝/转人工）**。
6. **Editorial Ink 2.5 美学与防打扰克制**
   - 灵动岛严禁使用赛博霓虹渐变、紫/粉色相与大面积毛玻璃滥用，严守「松烟墨反相底 + 朱砂轻脉 + 零回弹形变 + `prefers-reduced-motion` 降级 + 同源合并防轰炸」，只在真正阻塞或高价值时刻现身。
