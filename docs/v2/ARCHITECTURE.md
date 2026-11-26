# 和鸣 2.0 架构设计文档（Heming v2 Architecture）

> **文档状态**：草案 v1.1（面向重构评审与落地）  
> **适用基线**：基于 `d.416.4.199.15` 演进重构  
> **配套文档**：[功能规格](./FEATURES.md) · [界面设计](./UI-DESIGN.md) · [组织协调与开放接口](./COORDINATION-AND-OPEN-API.md) · [复用与删除清单](./CODE-AUDIT-AND-CLEANUP.md) · [重构实施手册与提示词](./REFACTORING-PLAYBOOK.md) · [现状交接](../HANDOFF.md)

---

## 1. 架构目标与核心定位

### 1.1 为什么必须重构

当前和鸣（v1）在工程上已经具备扎实的单兵本地 Agent 能力（文件原子读写、命令沙箱、`/rewind`、`/compact`、子代理、Magpie 多模型网关、CLI 与 `heming mcp serve`），也具备一套独立的团队任务板。但从架构视角看，存在三个结构性瓶颈：

1. **双世界割裂**：`ChatPageRuntime`（单人聊天会话）与 `TeamWorkspace`（团队任务板）在数据模型、状态同步和交互空间上彼此孤立，团队能力无法穿透到 Agent 的实际读写与验证链路中。
2. **一刀切的隐私红线锁死协同**：v1 规定“对话正文、轨迹、记忆、技能一律不出本机”，导致队友之间无法交接上下文、无法共同审校证据包、无法共享团队经验。
3. **单体债阻碍并发协同状态机**：`ChatPageRuntime.tsx`（7,742 行）、`sqliteStore.ts`（3,370 行）、`app.ts`（2,511 行）耦合度高，`packages/cli` 仍未彻底解耦至 `@heming/agent-core`。

### 1.2 新定位：Local-First Multiplayer Agent Platform

> **本地执行，云端协同**：源代码、构建命令、模型密钥和算力继续留在每个开发者的本机；云端只作为轻量的**实时协同大脑**，负责态势感知、加密交接、证据化验收与受治理的团队活记忆。

| 维度 | Claude Code / Codex CLI | Codex Cloud / Devin | **和鸣 2.0（目标架构）** |
|---|---|---|---|
| **执行位置** | 本机单人终端 | 云端托管 VM（代码上云） | **本机执行 + 轻量云端协同服** |
| **核心工作单元** | 孤立 Session | 异步 Cloud Task | **工作项（Work Item）= 契约 + 执行 + 证据 + 交接** |
| **模型绑定** | 绑定单一厂商 | 绑定单一厂商 | **Magpie 多模型中立网关（支持异构模型交叉审校）** |
| **多 Agent 关系** | 单人派子代理 | 单任务黑盒 | **多成员本机 Agent 实时防撞车 + 跨人交接 + 团队活记忆** |
| **生态兼容** | 封闭 | 封闭 | **原生桌面工坊 + `heming mcp serve` 兼容 Claude Code / Cursor** |

---

## 2. 架构红线演进（v1 → v2）

重构不是推翻安全底线，而是把粗粒度的“一刀切不出本机”升级为**分层可验证的数据边界**：

| 红线项 | v1 现状 | v2 演进规范 |
|---|---|---|
| **代码与执行主权** | 文件读写、命令执行、模型密钥全部本机完成 | **不变（硬红线）**。云端永不拉取完整仓库源码，永不托管用户模型 API Key。 |
| **隐私与数据分级** | 除任务标题/状态外一律不出本机 | **升级为三层分级（L0/L1/L2）**：默认 L0 纯本地；团队态势只发 L1 脱敏元数据；交接包/共享线程/证据包经用户显式动作后走 **L2 团队群组 E2EE** 同步。 |
| **端到端加密（E2EE）** | 仅用于个人会话云同步 | **扩展为 Team E2EE Room**：支持群组密钥轮换与成员移出前向安全，无安全上下文绝不降级明文。 |
| **团队沟通形态** | 严禁人类 IM（私聊/群聊/语音） | **保持无通用 IM**，禁止退化成聊天软件；引入**锚定于工作项/Diff/轨迹的朱砂批注（Marginalia）**，一切沟通服务于代码决策与 Agent 指令。 |
| **视觉与设计门禁** | Editorial Ink 3.0（暖纸/端砚 + 朱砂 `#a63d2e`） | **升级为 Editorial Ink 3.5（编审台体系）**：严禁纯白 `#ffffff`、严禁紫色系、严禁退回“通用聊天气泡”。 |

---

## 3. 总体分层架构

```mermaid
flowchart TB
  subgraph Clients["客户端层（全部本地执行源码与命令）"]
    Desktop["和鸣桌面端\nElectron + React 编审台\n(Studio / Ensemble / Pulse)"]
    CLI["和鸣 CLI\nheming run / heming mcp serve"]
    ExtAgent["外部 Agent\nClaude Code / Cursor / Codex\n(通过 MCP / Hooks 接入)"]
  end

  subgraph LocalCore["本地共享内核层（@heming/agent-core）"]
    Runtime["统一执行引擎\nReAct / Plan / Rewind / SafeEditTx"]
    RadarGuard["本地防撞车拦截器\nWorking-Set Guard + Worktree 建议"]
    Packager["打包与脱敏器\nHandoff / Proof Builder + Sensitive Mask"]
    TeamSync["团队记忆与规则同步器\nLocal Cache + Stale Detector"]
    Magpie["Magpie 本地多模型网关\n多账号轮换 + 异构 Critic 路由"]
  end

  subgraph CloudHub["轻量云端协同中枢（packages/server）"]
    WSBus["实时态势总线 (WebSocket)\nPresence + WorkingSet + TeamSignals"]
    WorkHub["工作项与验收引擎\nWorkItem + Contract + Proof + Marginalia"]
    HandoffHub["加密交接与共享线程库\nTeam E2EE Envelope Store"]
    MemoryGov["团队活记忆治理引擎\nPropose → Vouch → Active → Stale"]
    CraftDist["团队工艺分发服务\nSkills / Commands / Hooks / Agents"]
    DB[("SQLite (node:sqlite)\n模块化 Store + FTS5")]
  end

  Desktop --> LocalCore
  CLI --> LocalCore
  ExtAgent -- "MCP (stdio/HTTP)" --> CLI

  Runtime --> Magpie
  Runtime --> RadarGuard
  Runtime --> Packager
  Runtime --> TeamSync

  RadarGuard -- "L1 路径/符号元数据" --> WSBus
  Packager -- "L2 团队 E2EE 密文" --> HandoffHub
  Packager -- "L2 证据包 / L1 摘要" --> WorkHub
  TeamSync -- "提案/拉取/标旧" --> MemoryGov
  TeamSync -- "版本校验拉取" --> CraftDist

  WSBus --> DB
  WorkHub --> DB
  HandoffHub --> DB
  MemoryGov --> DB
  CraftDist --> DB
```

### 各包职责边界（重构后）

| 包路径 | 重构后定位 | 关键变更 |
|---|---|---|
| `packages/shared` | 跨端唯一协议真源（Zod Schema + 常量） | 新增 `workItem`、`workingSet`、`handoff`、`proof`、`marginalia`、`teamMemory`、`teamE2ee` 协议模块，拆分单体 `schemas.ts`。 |
| `packages/agent-core` | 桌面端与 CLI 的**唯一执行内核** | 完成 `agentStream`、`llmClient`、`runtimePrompt`、`toolRegistry` 彻底下沉；新增 `workingSetTracker`、`handoffBuilder`、`proofBuilder`、`criticRunner`、`teamMemoryMatcher`。 |
| `packages/server` | 轻量云端协同大脑（Express 5 + WS + SQLite） | 拆分 `sqliteStore.ts`（3,370 行）与 `app.ts`（2,511 行）为领域模块：`work/`、`radar/`、`handoff/`、`memory/`、`craft/`、`e2ee/`。 |
| `packages/web` | 编审台 UI（Desktop 渲染层 + 轻量浏览器评审端） | 彻底拆解 `ChatPageRuntime.tsx`（7,742 行）；重构成三大空间 `studio/`、`ensemble/`、`pulse/`，抽离公共编审原语（`Marginalia`、`FileChip`、`ProofViewer`）。 |
| `packages/desktop` | Electron 宿主、安全 IO 桥与团队脉搏岛 | 拆分 `file-fs.js`、`main.js`；升级 `island-window.js` 为支持冲突预警/交接提醒的「团队脉搏岛」；新增 Git Worktree 管理桥（`git-worktree.js`）。 |
| `packages/cli` | 终端执行器 + **团队协作 MCP 总线** | 零跨包反向依赖（只依赖 `agent-core` 与 `shared`）；`heming mcp serve` 暴露团队协同工具集给 Claude Code / Cursor。 |
| `services/agent-pipeline` | 可选的后端异步对抗校验引擎 | 作为可选外挂服务对接 Proof Bundle 的重型回归/覆盖率验证，桌面端默认用 `@heming/agent-core` 内的轻量异构 Critic 即可跑通闭环。 |

---

## 4. 核心领域数据模型

### 4.1 实体关系图（ER）

```mermaid
erDiagram
  TEAM ||--o{ TEAM_MEMBER : has
  TEAM ||--o{ WORK_ITEM : owns
  TEAM ||--o{ WORKING_SET_LEASE : broadcasts
  TEAM ||--o{ TEAM_MEMORY : governs
  TEAM ||--o{ TEAM_CRAFT : distributes

  WORK_ITEM ||--o| ACCEPTANCE_CONTRACT : defines
  WORK_ITEM ||--o{ HANDOFF_PACKET : chains
  WORK_ITEM ||--o{ PROOF_BUNDLE : submits
  WORK_ITEM ||--o{ MARGINALIA_COMMENT : anchors
  WORK_ITEM ||--o{ WORK_ITEM_DEP : depends_on

  PROOF_BUNDLE ||--o{ MARGINALIA_COMMENT : receives
  TEAM_MEMORY ||--o{ MEMORY_VOUCH : validated_by
```

### 4.2 关键数据结构定义（概念 Schema）

#### (1) 工作项与验收契约（`WorkItem` + `AcceptanceContract`）
替代旧版弱关联的 `TeamTask`，成为全产品的一等公民：

```ts
export type WorkItemStatus =
  | "backlog"        // 待认领
  | "active"         // 执行中（已绑定至少一个成员与本地工作区）
  | "handoff_ready"  // 已封交接包，等待他人接力
  | "in_review"      // 已交证据包，待编审验收
  | "changes_needed" // 朱砂批注打回，待定向修复
  | "accepted"       // 已验收归档
  | "blocked";       // 被前置依赖或外部因素阻塞

export interface AcceptanceContract {
  goal: string;                       // 明确验收目标
  requiredChecks: string[];           // 必跑本地验证命令（如 "pnpm typecheck", "pnpm test"）
  forbiddenPaths: string[];           // 红线路径 glob（如 "packages/server/migrations/**"）
  interfaceNotes?: string;            // 公共接口/协议约定摘要
  requireCrossModelCritic: boolean;   // 是否要求提交前跑异构模型预审
}

export interface WorkItem {
  id: string;
  teamId: string;
  repoFingerprint: string;            // 仓库标识（git remote URL 哈希，不暴露真实内网域名）
  title: string;
  status: WorkItemStatus;
  priority: "low" | "normal" | "high";
  ownerId: string | null;             // 当前负责成员
  reviewerIds: string[];              // 指定编审/验收人
  branchHint?: string;                // 关联分支名
  dependsOn: string[];                // 前置工作项 ID
  contract: AcceptanceContract;
  latestHandoffId?: string;
  latestProofId?: string;
  updatedAt: string;
}
```

#### (2) 防撞车态势租约（`WorkingSetLease` — L1 轻量元数据）
短 TTL（默认 90s，心跳续期，断线/停止编辑即自动过期），**绝不含源码内容**：

```ts
export interface WorkingSetLease {
  leaseId: string;
  teamId: string;
  userId: string;
  clientKind: "desktop" | "cli" | "mcp_claude_code" | "mcp_cursor" | "mcp_other";
  workItemId?: string;
  repoFingerprint: string;
  branch: string;
  intentSummary: string;              // ≤ 80 字，由本地摘要或工作项标题生成
  touchedFiles: Array<{
    path: string;                     // 相对仓库根路径
    mode: "reading" | "editing" | "staged";
    symbols?: string[];               // 可选：正在改动的导出函数/类名（AST/正则提取）
    updatedAt: string;
  }>;
  expiresAt: string;
}
```

#### (3) 结构化交接包（`HandoffPacket` — L2 团队 E2EE 加密载荷）
明文仅保留路由元数据（`id`, `workItemId`, `fromUserId`, `toUserId`, `createdAt`, `keyEpoch`）；以下正文经脱敏门禁校验后用团队群组密钥加密落库：

```ts
export interface HandoffPayload {
  summary: string;                    // 3-5 句状态总览
  verifiedFacts: string[];            // 已验证成立的结论（附文件:行号）
  deadEnds: string[];                 // 已排除的错误方向（避免接力者重踩）
  openQuestions: string[];            // 未决决策点
  fileAnchors: Array<{
    path: string;
    lineRange?: [number, number];
    role: "modified" | "reference" | "suspect";
    note: string;
  }>;
  gitContext?: {
    branch: string;
    baseCommit: string;
    uncommittedDiffStat?: string;     // 仅统计或经用户确认的加密补丁
    patchEncrypted?: string;          // 可选：用户勾选“附带未提交补丁”时打包
  };
  nextStepSuggestion: string;         // 接力 Agent 的推荐第一步
}
```

#### (4) 证据包（`ProofBundle` — L2 团队 E2EE 加密载荷）

```ts
export interface ProofPayload {
  intentGroups: Array<{
    title: string;                    // 按逻辑意图分组（如“1. 收口权限校验”）
    rationale: string;
    files: Array<{
      path: string;
      additions: number;
      deletions: number;
      hunkSummary: string;            // 关键变更片段（经脱敏）
    }>;
  }>;
  verificationReceipts: Array<{
    command: string;
    exitCode: number;
    durationMs: number;
    tailOutput: string;               // 截取尾部关键输出（≤ 4000 字），由本地执行器直接签发，禁止模型编造
    executedAt: string;
    attestedByHost: boolean;          // true 表示由宿主真实跑过，非模型口述
  }>;
  contractCompliance: {
    allRequiredChecksPassed: boolean;
    forbiddenPathsTouched: string[];  // 若非空，提交时强阻断或标红告警
  };
  criticReview?: {
    authorModel: string;              // 写代码所用模型
    criticModel: string;              // 预审所用异构模型（通过 Magpie 选择不同家族）
    verdict: "pass" | "warn" | "block";
    findings: Array<{
      severity: "info" | "warn" | "high";
      path?: string;
      line?: number;
      message: string;
    }>;
  };
}
```

#### (5) 朱砂批注（`MarginaliaComment` — 锚定于证据或轨迹）

```ts
export interface MarginaliaComment {
  id: string;
  workItemId: string;
  targetType: "proof_group" | "proof_file_line" | "handoff_item" | "contract";
  targetAnchor: string;               // 如 "proof:p_12:file:src/auth.ts:L42-L58"
  authorId: string;
  kind: "note" | "change_request" | "approval";
  bodyCiphertext: string;             // L2 E2EE
  resolved: boolean;
  consumedByTurnId?: string;          // 被队员 Agent 吸收修复后的轮次追溯
  createdAt: string;
}
```

#### (6) 团队活记忆（`TeamMemoryEntry`）

```ts
export type TeamMemoryStatus = "proposed" | "vouched" | "active" | "stale" | "archived";

export interface TeamMemoryEntry {
  id: string;
  teamId: string;
  repoFingerprint?: string;           // 可绑定特定仓库或全队通用
  category: "pitfall" | "architecture" | "convention" | "domain";
  title: string;                      // ≤ 60 字
  bodyCiphertext: string;             // L2 E2EE，单条上限 600 字
  anchorPaths: string[];              // 关联代码路径 glob（用于 Stale 检测）
  anchorHashes?: Record<string, string>; // 关联文件的指纹摘要
  status: TeamMemoryStatus;
  proposedBy: string;
  vouchedBy: string[];                // 认可成员 ID 列表（proof_count = vouchedBy.length）
  staleReason?: string;               // 关联路径大改时自动标记
  updatedAt: string;
}
```

---

## 5. 核心机制与实时时序

### 5.1 防撞车雷达：写前拦截与 Worktree 隔离

```mermaid
sequenceDiagram
  participant DevA as 队员A（本机 Agent）
  participant CoreA as @heming/agent-core (RadarGuard)
  participant Hub as 云端 WSBus
  participant CoreB as 队员B（和鸣 / MCP）

  CoreB->>Hub: WS heartbeat (WorkingSetLease: repo=X, editing src/auth.ts)
  Hub-->>CoreA: WS broadcast (working_set_updated)

  DevA->>CoreA: 模型请求 file_edit("src/auth.ts")
  CoreA->>CoreA: 本地比对 WorkingSet 缓存 + 路径/符号交集
  alt 命中同仓他人 editing 租约
    CoreA-->>DevA: 挂起写入并弹「冲突协调卡」（显示小B分支/任务/意图）
    Note over DevA: 可选动作：1) 切独立 git worktree 继续  2) 给小B发轻量协调信号  3) 确认无冲突后放行
  else 无冲突
    CoreA->>CoreA: 执行 SafeEditTransaction 原子写入
    CoreA->>Hub: 上报本机 WorkingSetLease (editing src/auth.ts)
  end
```

**关键工程保障**：
- **零延迟写前检查**：`RadarGuard` 查的是本机内存里的团队租约镜像（由 WS 增量维护），不做同步 HTTP 阻塞；断网时自动降级为“离线模式，雷达暂停”并明确标注，不卡死本地编码。
- **反噪设计**：仅当另一成员处于 `editing`（真正发起过写操作或本地 git dirty）且在同一 `repoFingerprint` 才触发拦截；`reading` 只在 UI 侧弱提示，不打断工作流。

### 5.2 证据化验收与异构 Critic 预审

```mermaid
sequenceDiagram
  participant Dev as 队员（工坊）
  participant Core as @heming/agent-core
  participant Magpie as Magpie 网关
  participant Hub as 云端 WorkHub
  participant Lead as 组长（编审浮层）

  Dev->>Core: 点击「生成证据包并提交验收」
  Core->>Core: 1) 自动跑 AcceptanceContract.requiredChecks，采集宿主签名凭证
  Core->>Core: 2) 扫描改动路径是否触碰 forbiddenPaths + 敏感信息脱敏检查
  Core->>Magpie: 3) 调「与当前作者模型不同家族」的 Critic 模型做独立审查
  Magpie-->>Core: 返回风险清单 + 按逻辑意图分组的改动导览
  Core->>Hub: 上传 L2 E2EE ProofBundle + L1 验收摘要信号
  Hub-->>Lead: 脉搏岛 & 合奏页亮起「待验收（附 Critic 结论）」

  Lead->>Lead: 在证据包页边写 2 条朱砂批注 (change_request) 并点「打回」
  Lead->>Hub: 提交 Marginalia + 状态置为 changes_needed
  Hub-->>Dev: 脉搏岛提醒 + 工坊顶部加载未解决批注条
  Dev->>Core: 点击「按批注定向修复」→ 自动将批注锚点与上下文注入下一轮提示词
```

### 5.3 团队活记忆的写入治理与防过期（Stale Detection）

解决共享记忆最常见的“多 Agent 污染”与“文档腐烂”两大顽疾：
1. **提案产生**：仅在“任务验收通过 / 连续报错修复成功 / 用户主动 `/remember-team`”三类高价值节点触发轻量建议卡，**绝不自动静默写库**。
2. **双轨转正**：普通成员提案默认处于 `proposed`；满足 `vouchedBy.length >= 2` 或由团队 Owner 单次认可后转为 `active`，通过 WS 增量推到全员本机缓存。
3. **精准召回**：本地运行时仅在“当前工作区匹配 `repoFingerprint` 且路径命中 `anchorPaths` 或语义检索超过阈值”时注入系统提示词，总预算硬上限 **1,200 字符**，避免撑爆上下文。
4. **自动标旧（Stale）**：成员本机 git diff 检测到 `anchorPaths` 对应文件删除或变更行数超过 40% 时，向云端上报一条轻量 `memory_stale_hint`，云端将记忆标为 `stale` 并推送到「脉络」页待复核。

### 5.4 `heming mcp serve` 团队协同总线协议

让习惯用 Claude Code / Cursor / Codex 的队友零迁移接入团队：

| MCP 能力类别 | 暴露名称 | 作用 |
|---|---|---|
| **Tools** | `team_work_list` / `team_work_claim` | 查看并认领团队工作项及验收契约 |
| **Tools** | `team_radar_check` / `team_radar_announce` | 动手前查谁在改哪些文件；声明自己正在改动的路径与意图 |
| **Tools** | `team_handoff_pull` / `team_handoff_push` | 拉取队友交接包上下文；把当前进展打包交接 |
| **Tools** | `team_proof_submit` | 附带本地验证结果提交证据包进入和鸣验收流 |
| **Tools** | `team_memory_search` / `team_memory_propose` | 查团队活记忆；提交新踩坑经验进待认可池 |
| **Resources** | `heming://team/active-memory` | 自动订阅推送的团队生效活记忆与规范 |
| **Resources** | `heming://team/work-item/{id}/contract` | 当前工作项的契约与未解决朱砂批注 |
| **Prompts** | `heming://team/craft/{name}` | 团队统一分发的命令模板与审校提示词 |

---

## 6. 隐私与团队 E2EE 安全架构

### 6.1 三层数据分级矩阵

| 分级 | 内容范围 | 存储与传输方式 | 服务端可见性 |
|---|---|---|---|
| **L0 纯本地** | 源代码全文、模型 API Key、本机原始对话流、命令原始长输出、文件备份、本地草稿 | 仅存本机磁盘 / `localStorage` | 完全不可见 |
| **L1 脱敏元数据** | 成员在线态、工作项标题/状态/依赖、Working-Set 文件相对路径与分支名、验证命令是否通过的布尔值、通知摘要（≤60 字） | HTTPS / WSS 明文（服务端需据此做路由、冲突计算、依赖排序与统计） | 仅见结构化元数据，无源码与密钥 |
| **L2 团队加密载荷** | 交接包正文、证据包 Diff 片段与 Critic 报告、朱砂批注正文、团队活记忆正文、显式共享的协同线程片段 | **Team E2EE（AES-256-GCM + 团队密钥信封）** | 服务端只见密文与索引键 |

### 6.2 Team E2EE 密钥模型（复用并扩展现有棘轮设施）
- 每个团队拥有逻辑 **Team Data Key（TDK, epoch=N）**，由团队创建者端生成，经各成员长期公钥（ECDH X25519）分别封装为 `WrappedKey` 存入服务端。
- **成员加入**：Owner 或已有管理员用新成员公钥封装当前 epoch 的 TDK 上传。
- **成员移出 / 退出**：服务端立刻吊销该成员权限，客户端在下一次写入时自动轮换至 `epoch = N + 1`（新数据前向安全，被移出者无法解密后续任何交接包与批注）。
- **发包前硬脱敏门禁（DLP Gate）**：复用 `@heming/agent-core/src/security/sensitive.ts`，在构造 Handoff / Proof / TeamMemory 时强制扫描 API Key、私钥、Bearer Token、内网凭据；命中即脱敏替换并高亮提示用户复核后才允许加密发送。

---

## 7. 存量代码重构路线图（借机偿还 P0 债）

结合 [docs/HANDOFF.md](../HANDOFF.md) 第 5 节已知技术债，将架构重构与产品升级合并为 4 个可独立验收的阶段：

### M0：地基解耦（1–2 周）
- **拆分巨型单体**：
  - 将 `packages/web/src/components/chat/ChatPageRuntime.tsx`（7,742 行）拆为 `useSessionRunner`、`useTurnAttachments`、`useTurnDiff`、`StudioCanvas`、`EvidenceBench` 5 个独立模块。
  - 将 `packages/server/src/sqliteStore.ts`（3,370 行）与 `app.ts`（2,511 行）按域拆分为 `store/{auth,messages,team,work,radar,memory}.ts` 与 `routes/*.ts`。
- **完成 `@heming/agent-core` 下沉**：把 `agentStream`、`llmClient`、`runtimePrompt` 迁入 core，让 `packages/cli` 与 `packages/web` 零反向依赖。
- **做减法**：确认桌宠（`heming.pet`）、InfoHub 与自动化保持独立插件形态，从主导航壳中彻底退出。

### M1：协同内核与工作项一等公民（2 周）
- 在 `packages/shared` 与 `packages/server` 落地 `WorkItem` + `AcceptanceContract` + `WorkingSetLease` + `Team E2EE` 密钥封装协议。
- 桌面端实现 `RadarGuard` 写前冲突拦截与 `git-worktree.js` 隔离桥。
- 主界面切换为「工坊 / 合奏 / 脉络」新外壳与 44px 态势琴弦。

### M2：交接包 + 证据化验收闭环（2–3 周）
- 落地 `HandoffPacket`（自动提炼 + DLP 脱敏 + E2EE 封包 + 队友一键接力）。
- 落地 `ProofBundle`（宿主真实命令凭证 + 意图分组 Diff + Magpie 异构模型 Critic）。
- 落地「合奏」页依赖河流图、地盘矩阵与「编审浮层 + 朱砂批注一键修复」。

### M3：团队活记忆 + MCP 协同总线（2 周）
- 落地 `TeamMemory` 四态治理流（`proposed → vouched → active → stale`）与路径变动自动标旧。
- 升级 `packages/cli` 的 `heming mcp serve` 暴露团队 8 个核心 MCP 工具与资源订阅，实测打通 Claude Code 与 Cursor 接入。
- 桌面端灵动岛升级为「团队脉搏岛」；扩充 `evals/` 团队协同离线与真实模型评测集。

---

## 8. 质量门禁与可观测性

- **编译与类型**：全仓 `pnpm typecheck` 8 工程 0 错，严格消除 `any` 扩张。
- **安全与隐私单测**：新增 E2EE 成员移出密钥轮换测试、DLP 脱敏拦截测试、L1 信号不含源码断言测试（一票否决项）。
- **真实真机冒烟**：扩展 `pnpm smoke:desktop` 覆盖「防撞车拦截 → 切 worktree → 交接包生成 → 证据包验收 → 朱砂批注回流」主链路。
- **设计门禁**：扩展 `scripts/design-audit.mjs`，自动扫描并拦截纯白、紫色系以及回退为“传统聊天气泡”的违规样式。
