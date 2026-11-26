# 和鸣 2.0 前后端冻结接口契约（Agent-A 与 Agent-B 唯一对齐真源）

> **契约原则**：并行施工期间，**Agent-A（后端/协议/CLI）**与**Agent-B（前端/桌面壳）**严格按本文件的 URL、字段名、枚举值、错误码与 WS 帧格式开发。任何一方不得私自改名；如需变更必须双方同步更新本文件。

---

## 1. 强类型蓝图核心枚举（UE 蓝图模型）

```ts
export type BlueprintNodeKind = "work" | "review" | "repo" | "rule" | "handoff";
export type BlueprintPinType = "flow" | "handoff" | "rule" | "repo";
export type BlueprintPinDir = "in" | "out";

export type WorkItemStatus =
  | "unclaimed"
  | "active"
  | "handoff_ready"
  | "in_review"
  | "changes_needed"
  | "accepted"
  | "blocked";

export interface BlueprintNodeDTO {
  id: string;
  teamId: string;
  kind: BlueprintNodeKind;
  code: string;                 // 如 "#W-42" / "#R-09" / "REPO"
  title: string;
  summary: string;              // ≤ 120 字
  ownerId: string | null;       // null 表示待认领或全队公共节点
  ownerName: string;
  status?: WorkItemStatus;
  dueLabel?: string;
  nudgeCount?: number;
  x: number;
  y: number;
  meta?: Record<string, string | number | boolean>;
  updatedAt: string;
}

export interface BlueprintWireDTO {
  id: string;
  fromNode: string;
  fromPin: string;
  toNode: string;
  toPin: string;
  type: BlueprintPinType;
}
```

### 合法引脚槽固定 ID（前后端必须完全一致）
- `work`：输入 `flow_in(flow)`、`rule_in(rule)`、`handoff_in(handoff)`；输出 `flow_out(flow)`、`repo_out(repo)`、`handoff_out(handoff)`
- `review`：输入 `flow_in(flow)`；输出 `flow_out(flow)`
- `repo`：输入 `repo_in(repo)`、`rule_in(rule)`；输出 `repo_wt(repo)`
- `rule`：无输入；输出 `rule_out(rule)`
- `handoff`：输入 `handoff_in(handoff)`；输出 `handoff_out(handoff)`

---

## 2. REST API 契约清单

### 2.1 好友 / 常用协作者（无 IM）
- `GET /api/friends/search?q=<kw>` → `{ users: Array<{ id, username, displayName }> }`
- `POST /api/friends/requests` body `{ toUserId: string, note?: string }` → `{ request: FriendRequestDTO }`
- `GET /api/friends/requests` → `{ incoming: FriendRequestDTO[], outgoing: FriendRequestDTO[] }`
- `POST /api/friends/requests/:id/review` body `{ decision: "accept" | "reject" }` → `{ ok: true, friendship?: FriendDTO }`
- `GET /api/friends` → `{ friends: Array<{ userId, username, displayName, online: boolean, sharedTeamCount: number }> }`
- `DELETE /api/friends/:userId` → `{ ok: true }`
- `POST /api/teams/:id/members/invite-friend` body `{ friendUserId: string }` → `{ ok: true, member: TeamMemberDTO }`

### 2.2 蓝图画桌与组织协调
- `GET /api/teams/:id/blueprint` → `{ nodes: BlueprintNodeDTO[], wires: BlueprintWireDTO[], conflicts: RadarConflictDTO[], memberLoads: MemberLoadDTO[] }`
- `POST /api/teams/:id/blueprint/nodes` body `{ kind, title, summary?, ownerId?, dueLabel?, x, y, meta? }` → `{ node: BlueprintNodeDTO, overloadWarning?: OverloadWarningDTO }`
- `PATCH /api/teams/:id/blueprint/nodes/:nodeId` body `{ title?, summary?, ownerId?, status?, x?, y?, meta? }` → `{ node: BlueprintNodeDTO }`
- `DELETE /api/teams/:id/blueprint/nodes/:nodeId` → `{ ok: true, removedWireIds: string[] }`
- `POST /api/teams/:id/blueprint/wires` body `{ fromNode, fromPin, toNode, toPin, type }` → `{ wire: BlueprintWireDTO, conflicts: RadarConflictDTO[] }`（成环返回 `409 { error: "dependency_cycle" }`；类型不匹配返回 `422 { error: "pin_type_mismatch" }`）
- `DELETE /api/teams/:id/blueprint/wires/:wireId` → `{ ok: true, conflicts: RadarConflictDTO[] }`
- `POST /api/teams/:id/work-items/:nodeId/nudge` → `{ ok: true, nudgeCount: number }`（30 分钟冷却内返回 `429 { error: "nudge_cooldown", retryAfterSec: number }`）
- `POST /api/teams/:id/work-items/:nodeId/review` body `{ decision: "accept" | "reject", marginalia?: MarginaliaInput[] }` → `{ ok: true, status: WorkItemStatus, unlockedNodeIds: string[] }`

### 2.3 防撞车雷达（L1 仅元数据）
- `POST /api/teams/:id/radar/heartbeat` body `{ repoFingerprint, branch, clientKind, workItemId?, intentSummary, touchedFiles: Array<{ path, mode: "reading" | "editing" }> }` → `{ leaseId, expiresAt, conflicts: RadarConflictDTO[] }`
- `GET /api/teams/:id/radar/leases` → `{ leases: WorkingSetLeaseDTO[], conflicts: RadarConflictDTO[] }`

```ts
export interface RadarConflictDTO {
  repoFingerprint: string;
  filePath: string;
  actors: Array<{ userId: string; displayName: string; branch: string; clientKind: string; workItemId?: string }>;
}
```

### 2.4 团队工程约定（四态治理）
- `GET /api/teams/:id/conventions?status=active` → `{ items: TeamConventionDTO[] }`
- `POST /api/teams/:id/conventions` body `{ category, title, bodyCiphertext, anchorPaths: string[], repoFingerprint? }` → `{ item: TeamConventionDTO }`
- `POST /api/teams/:id/conventions/:cid/vouch` → `{ item: TeamConventionDTO, promoted: boolean }`
- `POST /api/teams/:id/conventions/:cid/stale` body `{ reason: string }` → `{ item: TeamConventionDTO }`

### 2.5 外部智能体平台开放接口（`/api/v2/external/*`）
- 令牌管理（需普通登录态）：
  - `GET /api/teams/:id/external-tokens` → `{ tokens: Array<{ id, label, prefix, scopes, createdAt, lastUsedAt, revokedAt }> }`
  - `POST /api/teams/:id/external-tokens` body `{ label: string, scopes: ExternalTokenScope[], expiresInDays?: number }` → `{ tokenId, rawToken: "hmk_live_...", prefix, scopes }`（明文仅此次返回）
  - `DELETE /api/teams/:id/external-tokens/:tokenId` → `{ ok: true }`
- 外部调用（Header `Authorization: Bearer hmk_live_...`）：
  - `GET /api/v2/external/me`
  - `GET /api/v2/external/work-items`
  - `GET /api/v2/external/work-items/:id`
  - `POST /api/v2/external/work-items/:id/claim`
  - `POST /api/v2/external/radar/heartbeat`
  - `POST /api/v2/external/work-items/:id/handoff`
  - `POST /api/v2/external/work-items/:id/submit`（Header 可带 `Idempotency-Key`）
  - `GET /api/v2/external/conventions`
  - `POST /api/v2/external/conventions/propose`

---

## 3. WebSocket 实时广播事件帧

复用现有 `packages/server/src/ws.ts` 的定向推送机制，新增以下 `event.type`：

| `event.type` | 载荷关键字段 | 前端（Agent-B）响应行为 |
|---|---|---|
| `blueprint_updated` | `{ teamId, actorId, kind: "node" \| "wire", entityId }` | 静默刷新蓝图桌与悬浮看板 |
| `radar_conflict` | `{ teamId, conflicts: RadarConflictDTO[] }` | 顶中灵动岛分裂红泡 + 对应仓库模块卡报红 |
| `work_unlocked` | `{ teamId, unlockedNodeIds: string[], byNodeId: string }` | 灵动岛播报解锁 + 下游蓝图卡解除灰态 |
| `work_submitted` | `{ teamId, nodeId, proofId, sourcePlatform, actorName }` | 灵动岛脉冲播报外部/内部新交付待落印 |
| `friend_signal` | `{ kind: "request" \| "accepted", fromDisplayName }` | 灵动岛轻量提醒好友申请/通过 |
