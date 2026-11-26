# 和鸣 2.0 组织协调引擎、社交入口与外部平台开放接口规范

> **文档状态**：实施规范 v1.0  
> **覆盖范围**：团队/好友关系管理、和鸣内部组织协调引擎、复合模型网关预留、外部智能体平台统一接入与交付协议  
> **配套文档**：[架构设计](./ARCHITECTURE.md) · [界面设计](./UI-DESIGN.md) · [复用与清理清单](./CODE-AUDIT-AND-CLEANUP.md) · [重构实施手册与提示词](./REFACTORING-PLAYBOOK.md)

---

## 1. 团队、好友与基础入口预留规范

为保持蓝图共创桌 92%+ 的极净空间，所有系统级管理入口不占固定侧栏，统一收口在**顶部流体灵动岛展开舱**（点击灵动岛即可一步弹出对应轻量浮窗，复用既有后端 API 与前端核心逻辑）：

| 预留入口 | 触发位置 | 承载的核心能力 | 复用既有基础 |
|---|---|---|---|
| **团队与好友** | 灵动岛展开舱 →「团队 / 好友」 | 创建团队、切换团队、发现并申请加入团队、审批入队申请、**搜索加好友 / 好友审批 / 一键拉好友入队**、移出成员与转让队长 | 复用 `packages/server` 既有 `/api/teams/*`；新增 `/api/friends/*`（仅做协作者关系，**不恢复 IM 聊天**） |
| **复合模型网关** | 灵动岛展开舱 →「模型网关」 | 管理 Magpie 本地复合模型网关：多供应商账号轮换、7 档路由策略（智能/速度/轮流/最少用等）、实时调用链路、用量统计、主执行模型与复核模型绑定 | 直接复用 `packages/desktop/magpie-cli.js` 与拆分后的 `packages/web/src/components/model/*` |
| **系统设置** | 灵动岛展开舱 →「设置」 | 主题（宣纸/端砚）、触感音效、工作区写根与安全授权档位（`strict/guarded/trusted`）、桌面灵动岛行为、网络白名单、E2EE 密钥与备份回滚 | 直接复用 `packages/web/src/components/SettingsPage.tsx` 各设置子卡 |
| **外部平台接入** | 灵动岛展开舱 →「开放接口」 | 签发/吊销团队作用域令牌（`hmk_live_...`）、一键复制 MCP 接入 JSON、查看开放 REST 接口与统一交付回执日志、配置 Webhook | 基于 `packages/cli/src/mcpServe.ts` 扩展 + 新增 `packages/server/src/routes/externalApi.ts` |

### 1.1 好友（常用协作者）协议与数据表设计

严格遵守「无通用人类 IM」红线：好友仅用于**快速建立可信协作者网络、一键拉人进新团队、定向交接工作项**。

```sql
-- 新增于 packages/server/src/store/friends.ts（复用 node:sqlite）
CREATE TABLE IF NOT EXISTS friend_requests (
  id TEXT PRIMARY KEY,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',           -- 附言 ≤ 80 字
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | accepted | rejected
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);

CREATE TABLE IF NOT EXISTS friendships (
  user_a TEXT NOT NULL,                    -- 约定 user_a < user_b 保证唯一无向边
  user_b TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_a, user_b)
);
```

| HTTP 端点 | 说明 | 权限与校验 |
|---|---|---|
| `GET /api/friends/search?q=<keyword>` | 按用户名/显示名搜索可添加的协作者（只返公开资料：id/username/displayName） | 需登录；单次最多 20 条 |
| `POST /api/friends/requests` | 发送好友申请 `{ toUserId, note? }` | 禁加自己；重复 pending 幂等返回；推 `p1_aggregate` 灵动岛信号 |
| `GET /api/friends/requests` | 获取「我收到的」与「我发出的」好友申请 | 需登录 |
| `POST /api/friends/requests/:id/review` | 审批 `{ decision: "accept" \| "reject" }`；accept 同事务写 `friendships` | 仅 `to_user_id` 可审批 |
| `GET /api/friends` | 获取好友列表（含在线态、共同所在团队数） | 需登录 |
| `DELETE /api/friends/:userId` | 解除好友关系（不影响已加入的团队） | 双向删除 |
| `POST /api/teams/:id/members/invite-friend` | 一键把好友拉入当前团队（直接入队并封装 Team E2EE 密钥信封） | 仅团队 Owner / Maintainer |

---

## 2. 和鸣内部组织协调引擎（Team Coordination Engine）

团队协作是和鸣 2.0 的第一竞争力。组织协调不是“堆按钮”，而是一套**确定性的服务端状态机 + 实时态势仲裁 + 本地拦截闭环**，全部逻辑收口在 `packages/server/src/coordination/` 与 `packages/agent-core/src/coordination/`：

### 2.1 角色与权限矩阵（RBAC）

| 操作能力 | Owner（队长） | Maintainer（协管） | Member（队员） | External（外平台成员） |
|---|:---:|:---:|:---:|:---:|
| 创建/解散团队、转让队长、签发团队级 Webhook | ✅ | ❌ | ❌ | ❌ |
| 审批入队、拉好友入队、调整角色、吊销他人外平台 Token | ✅ | ✅ | ❌ | ❌ |
| 派活给他人、配置工作项验收契约与红线目录 | ✅ | ✅ | 仅自派/认领 | 仅认领 |
| 修改工作项进展、提交交接折笺、提交交付证据包 | ✅ | ✅ | 仅名下/已认领 | 仅名下（经 Token） |
| **朱砂落印验收 / 带批注打回** | ✅ | ✅（指定验收人） | 仅被指定为验收人时 | ❌ |
| 催办他人未完成任务（带 30 分钟冷却防骚扰） | ✅ | ✅ | ❌ | ❌ |
| 提案团队工程约定 / 背书认可（Vouch +1） | ✅（单次即转正） | ✅（+1） | ✅（+1，满 2 转正） | 仅提案 |

### 2.2 六大自动协调机制

#### 机制 A：工作项 DAG 依赖传播与自动解锁
- 当用户在蓝图桌把卡片 A 的 `完成后触发 ▷` 引脚连到卡片 B 的 `前置就绪 ▷` 引脚（或把编审卡的 `验收解锁 ▷` 连到下游卡片）时，服务端先跑 **DAG 环检测（DFS 拒环，返回 409）**，通过后写入 `work_item_deps`。
- **自动传播规则**：
  - 只要上游存在未达 `accepted`（或对普通任务未达 `done`）的前置节点，下游节点自动标记 `status = "blocked"`，并在蓝图与悬浮看板灰虚线标出阻塞源。
  - 上游落印验收的同一数据库事务内，扫描所有直接下游节点：若其全部前置均已满足，则自动将 `blocked → active`（或 `unclaimed`），记录时间线事件，并向负责人推送 `blocker_cleared` 灵动岛信号。

#### 机制 B：实时负荷均衡与防过载提醒
- 服务端实时维护每名成员的**有效负荷分（Active Load）**：`high 优先级 × 2 + normal × 1 + low × 0.5`（仅计 `active` 与 `changes_needed`）。
- 派活或认领时：
  - 当目标成员未完成任务 ≥ 5 项或负荷分 ≥ 7，服务端在响应中返回 `overloadWarning` 并在灵动岛/看板提示「小李当前负荷偏高，建议改派给空闲成员小王」；
  - 队员点「退回」时必须填写原因（权限不足 / 前置缺失 / 口径不清），任务回到待认领池并保留退回说明，防止死任务悄悄挂起。

#### 机制 C：文件/模块级写前撞车仲裁（Working-Set Radar）
- 所有客户端（和鸣桌面端、CLI、以及通过 MCP/REST 接入的 Cursor/Claude Code）每 30 秒上报轻量化 `WorkingSetLease`（仅含 `repoFingerprint`、`branch`、`relativePaths`、`mode: reading|editing`，TTL = 90s，断线自动过期）。
- **仲裁规则**：
  - 同仓库同一相对路径被 **≥ 2 名不同成员** 持有 `editing` 租约 → 服务端计算冲突对并通过 WS 推送 `radar_conflict`：
    1. 顶部灵动岛立即分裂出红色冲突副气泡；
    2. 蓝图桌对应「仓库模块卡」变红并亮起「✂ 分列 Worktree」按钮；
    3. 正在本地准备落盘的和鸣写入闸门暂停写入，给出 3 选 1 协调方案（切独立 Worktree / 发协商轻拍 / 人工确认不同函数放行）。

#### 机制 D：交付证据包与朱砂批注闭环（Review-to-Fix Loop）
- 成员提交交付（无论来自和鸣本地还是外部智能体平台）时，强制通过**契约核对**：
  1. 校验 `AcceptanceContract.requiredChecks` 是否全部附带宿主实测通过凭证（`exitCode === 0`）；
  2. 校验改动文件列表是否触碰 `forbiddenPaths`（触碰则标红阻断或需 Owner 显式豁免）；
  3. 生成按逻辑意图分组的改动摘要与交叉复核建议。
- 验收人打回时，每条页边批注都带结构化锚点（`file:line` + 改动要求）；被退回成员一键触发修订后，系统自动回填每条批注的 `resolvedByTurnId`，避免“改漏一条又反复打回”。

#### 机制 E：节制催办与自动停滞巡检
- 同一任务 30 分钟内最多催办 1 次，记入 `nudgeCount` 与 `lastNudgedAt`，被催成员的灵动岛立即收到 `p0_interrupt` 提醒。
- 服务端每小时扫描一次：未设截止日但超过 **72 小时无任何提交/进展更新** 的 `active` 任务，自动在悬浮看板标出「3 天未动」并纳入每周实况周报风险栏。

#### 机制 F：团队工程约定的防腐烂治理
- `proposed` → 经 Owner 单次确认或 2 名不同成员背书 → `active`（实时推给全队与 MCP 客户端）；
- 当某条约定绑定的代码路径被删除或单次大改超过 40% 行数，客户端上报 `stale_hint`，服务端降权为 `stale` 并提醒团队复核更新，杜绝过时规则误导全队。

---

## 3. 外部智能体平台开放接口规范（Open Platform API & MCP）

> **核心场景**：团队里成员 A 用和鸣桌面端，成员 B 用 **Cursor**，成员 C 用 **Claude Code**，成员 D 用 **Codex / Windsurf / 自研 CI 脚本**。所有人都在自己顺手的工具里干活，但**领活、防撞车、读团队约定、交接上下文、统一提交交付物验收**全部汇流到和鸣！

### 3.1 接入鉴权：作用域令牌（Team Scoped PAT）

在和鸣灵动岛 →「开放接口」中，成员可为自己的外部工具生成令牌（服务端仅存 `sha256(token)`，明文仅创建时展示一次）：

- 令牌格式：`hmk_live_<teamShortId>_<32位随机字符>`
- 请求头：`Authorization: Bearer hmk_live_...`
- 可选精细作用域（Scopes）：
  - `team:read` — 读取团队成员、工作项与契约
  - `radar:write` — 上报与查询本机正在编辑的文件路径（防撞车）
  - `work:write` — 认领任务、更新进展、**统一提交交付证据包**
  - `handoff:rw` — 拉取与推送交接折笺
  - `memory:read` / `memory:propose` — 读取生效团队约定 / 提报新踩坑经验

### 3.2 开放 REST 接口清单（`/api/v2/external/*`）

| 方法与路径 | 用途 | 所需 Scope |
|---|---|---|
| `GET /api/v2/external/me` | 校验令牌有效性、所属团队、成员身份与权限 | 任意有效令牌 |
| `GET /api/v2/external/work-items` | 拉取当前团队工作项列表（支持 `?status=unclaimed,active&mine=1`） | `team:read` |
| `GET /api/v2/external/work-items/:id` | 获取工作项详情、验收契约、红线目录、未解决页边批注与关联交接包 | `team:read` |
| `POST /api/v2/external/work-items/:id/claim` | 外部平台认领待办任务（带幂等键） | `work:write` |
| `POST /api/v2/external/radar/heartbeat` | 上报当前仓库/分支/编辑文件，并**实时返回冲突告警列表** | `radar:write` |
| `POST /api/v2/external/work-items/:id/handoff` | 提交结构化交接折笺，供和鸣或其他平台队友接力 | `handoff:rw` |
| **`POST /api/v2/external/work-items/:id/submit`** | **统一工作交付入口**：提交改动摘要、测试凭证与复核记录，自动流转至和鸣蓝图桌待落印验收 | `work:write` |
| `GET /api/v2/external/conventions` | 拉取当前仓库生效的团队工程约定（支持 `?paths=src/auth.ts` 精准过滤） | `memory:read` |
| `POST /api/v2/external/conventions/propose` | 把外部平台踩出的坑提交为团队约定候选提案 | `memory:propose` |

### 3.3 核心接口完整示例：统一提交交付工作

**请求示例（`curl` / 任意外部平台脚本 / CLI `heming submit`）**：

```bash
curl -X POST "https://your-heming-server/api/v2/external/work-items/w38/submit" \
  -H "Authorization: Bearer hmk_live_core_8f9a2c..." \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: sub-w38-20261125-01" \
  -d '{
    "sourcePlatform": "cursor",
    "repoFingerprint": "sha256:9d4a1b...",
    "branch": "feat/working-set-schema",
    "commitSha": "a1b2c3d4",
    "summary": "补齐 WorkingSetLease 严格校验并新增防越界单测",
    "intentGroups": [
      {
        "title": "协议新增 WorkingSetLeaseSchema",
        "rationale": "统一桌面端与外部 MCP 客户端的防撞车租约格式",
        "files": [
          { "path": "packages/shared/src/schemas.ts", "additions": 34, "deletions": 4 }
        ]
      }
    ],
    "verificationReceipts": [
      {
        "command": "pnpm --filter @heming/shared test",
        "exitCode": 0,
        "durationMs": 3120,
        "tailOutput": "Test Files 12 passed (12)\nTests 148 passed (148)"
      }
    ],
    "resolvedMarginaliaIds": []
  }'
```

**响应示例（`200 OK`）**：

```json
{
  "ok": true,
  "proofId": "prf_01J...",
  "workItemStatus": "in_review",
  "contractCheck": {
    "allRequiredChecksPassed": true,
    "forbiddenPathsTouched": []
  },
  "notifiedReviewers": ["阿鸣"],
  "blueprintNodeId": "n-review"
}
```

### 3.4 零迁移接入：Cursor / Claude Code / Codex 的 MCP 统一配置

升级既有 `packages/cli/src/mcpServe.ts`，让成员在自己常用的编辑器里粘贴一段 JSON 即可直接对话调起和鸣全套协作能力：

```json
{
  "mcpServers": {
    "heming-team": {
      "command": "heming",
      "args": ["mcp", "serve", "--team", "core", "--server", "https://your-heming-server"],
      "env": {
        "HEMING_API_TOKEN": "hmk_live_core_8f9a2c..."
      }
    }
  }
}
```

对外暴露的 MCP 工具与资源：
- **Tools**：`heming_work_list`、`heming_work_claim`、`heming_radar_check`、`heming_radar_announce`、`heming_handoff_pull`、`heming_handoff_push`、`heming_work_submit`、`heming_conventions_search`、`heming_conventions_propose`
- **Resources**：`heming://team/conventions`（支持热订阅更新）、`heming://team/work-items/mine`
- **CLI 一行提交（无需 MCP 的平台同样可用）**：
  ```bash
  heming submit --work w38 --platform codex --check "pnpm typecheck" --check "pnpm test"
  ```
  CLI 会自动读取本地 `git diff --stat`、真实执行每条 `--check` 命令签发凭证、做敏感信息脱敏检查，然后调用 `/api/v2/external/work-items/w38/submit` 统一上桌待验收。

### 3.5 出站 Webhook 事件（方便反向通知飞书/企微/外部流水线）

团队 Owner 可在「开放接口」配置回调 URL（带 `X-Heming-Signature: sha256=...` HMAC 签名），订阅以下事件：
- `work.submitted`（外部或本地成员提交交付待验收）
- `work.accepted` / `work.rejected`（组长落印通过或带批注打回）
- `radar.conflict`（检测到同仓同文件双线撞车）
- `handoff.sent`（成员递出交接折笺）
- `convention.activated`（新团队工程约定经背书转正）
