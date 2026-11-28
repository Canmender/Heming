# 数据、接口与边界

> 本文是维护者速查。字段级定义以 `packages/shared/src/*.ts` 与对应 Zod schema 为准。

## 1. 数据归属总表

| 数据 | 存放位置 | 生命周期 | 备份/迁移 |
| --- | --- | --- | --- |
| 账号、登录会话、好友请求 | 服务端 SQLite | 服务端持久 | 备份 `HEMING_DB_PATH` |
| 助手会话、消息、附件元数据 | 服务端 SQLite + 文件目录 | 服务端持久 | 同一数据库 + 文件目录 |
| 团队、成员、计划、任务、评论、事件、知识库、加入申请 | 服务端 SQLite | 服务端持久 | 同一数据库 |
| 2.0 蓝图、连线、快照、约定、租约、交付、外部 token | 服务端 SQLite `v2_*` | 服务端持久 | 同一数据库 |
| 个人画板清单与快照 | 浏览器/桌面渲染层 localStorage | 设备本地 | 不自动跨设备；换设备需导出/手动迁移 |
| 智能体偏好、记忆、技能、任务模板、部分 UI 状态 | localStorage / IndexedDB | 设备本地 | 以各功能导出为准 |
| 模型 Key、MCP headers、E2E 身份 | Electron safeStorage 信封 | 设备本地 | 不进入服务端数据库 |
| Wiki/Vault 文件、会话日志、图表、导出 | 桌面数据根 | 用户文件 | 用户自行备份 |
| InfoHub 归档 | `packages/infohub/data/` | 设备本地 | 备份该目录 |
| 构建产物 | `dist/`、`web-dist/`、`release/` | 可重建 | 不备份，按需重建 |

## 2. 服务端 SQLite

入口：`packages/server/src/db.ts`，通过 Node 24 `node:sqlite` 打开。

默认路径：`HEMING_DB_PATH`，未设置时为 `./data/heming.db`（相对服务端进程工作目录）。

连接设置：

- `PRAGMA journal_mode = WAL`
- `PRAGMA foreign_keys = ON`
- `PRAGMA busy_timeout = 5000`

### 2.1 核心表

| 表 | 用途 |
| --- | --- |
| `users` / `sessions` | 用户、登录会话（只存 token 摘要） |
| `friend_requests` | 旧版好友请求 |
| `conversations` / `conversation_members` | 助手会话与成员 |
| `messages` / `message_reads` | 消息、E2E 信封、已读状态 |
| `workspaces` | 用户添加的本机会话分组目录 |
| `agents` / `conversation_agents` | 内置/系统助手 |
| `shared_files` | 文件元数据与 blob key/hash |
| `e2e_keys` | 设备公钥 |
| `team_activities` / `team_usage` / `team_*_clears` | 团队动向、用量与清除水位 |
| `teams` / `team_members` | 团队与成员 |
| `team_plans` / `team_tasks` / `team_task_comments` | 计划、任务、评论 |
| `team_events` | 团队事件流 |
| `team_knowledge_docs` | 团队知识库 |
| `team_join_requests` | 加入申请 |

### 2.2 2.0 表

`packages/server/src/v2/store.ts`：

| 表 | 用途 |
| --- | --- |
| `v2_friend_requests` / `v2_friendships` | 2.0 好友关系 |
| `v2_blueprint_nodes` / `v2_blueprint_wires` | 团队蓝图 |
| `v2_blueprint_snapshots` | 蓝图快照 |
| `v2_radar_leases` | 工作集雷达租约 |
| `v2_conventions` | 工程约定 |
| `v2_external_tokens` | 外部作用域 token |
| `v2_proofs` | 交付证据包 |
| `v2_idempotency` | 外部提交幂等 |
| `v2_nudges` | 催办冷却 |
| `v2_handoffs` | 交接折笺 |

迁移原则：新库直接建全 schema；旧库用 `PRAGMA table_info` 检测后 `ALTER TABLE` 补列。迁移必须可重复执行，不能要求用户清库。

## 3. HTTP API

### 3.1 通用约定

- 统一前缀：`/api/...`。
- 鉴权：`Authorization: Bearer <token>`。
- 请求/响应 JSON；未匹配路由与未处理错误都返回 JSON `{ "error": "..." }`。
- 401 表示未登录/token 失效；403 表示无权限；404 表示资源不存在；409 通常表示冲突/幂等冲突；422 通常表示契约不满足。

### 3.2 v1 主要路由组

| 路由组 | 代表端点 | 负责模块 |
| --- | --- | --- |
| 健康/指标 | `GET /api/health`, `GET /api/metrics` | `app.ts`, `obs.ts` |
| 认证 | `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout` | `auth.ts` |
| 个人资料 | `/api/me` | `app.ts` |
| 团队 | `/api/teams*`, `/api/team*` | `app.ts`, `team*.ts` |
| 会话/消息 | `/api/conversations*` | `app.ts`, `sqliteStore.ts` |
| 文件 | `/api/files*` | `app.ts`, blob 文件目录 |
| 助手 | `GET /api/agents` | `seed.ts`, `app.ts` |
| E2E | `/api/e2e/keys`, `/api/messages/:id/reencrypt` | `app.ts`, `e2e` 客户端 |

团队细分包括成员、计划、任务、评论、事件、知识库、加入申请等；完整路由清单以 `packages/server/src/app.ts` 中的 `app.get/post/put/patch/delete` 为准。

### 3.3 2.0 协作路由

| 路由组 | 代表端点 | 说明 |
| --- | --- | --- |
| 好友 | `/api/friends/search`, `/api/friends/requests`, `/api/friends` | 搜索、申请、同意/拒绝、删除 |
| 团队邀请/在线 | `/api/teams/:id/members/invite-friend`, `/api/teams/:id/presence` | 邀请落库与在线态 |
| 蓝图 | `/api/teams/:id/blueprint*` | 读取、节点、连线、快照、恢复 |
| 工作项 | `/api/teams/:id/work-items/:nodeId/*` | 催办、评审 |
| 雷达 | `/api/teams/:id/radar/*` | 心跳与租约 |
| 约定 | `/api/teams/:id/conventions*` | 提议、背书、激活、过期、归档 |
| 外部 token | `/api/teams/:id/external-tokens*` | 创建、列出、撤销 |
| Webhook | `/api/teams/:id/webhooks` | 出站事件 |
| 外部交付 | `/api/v2/external/*` | PAT 鉴权的作用域接口、handoff、submit、conventions |

2.0 的纯业务判定在 `packages/server/src/v2/coordination.ts`，路由不要重复实现规则。

## 4. WebSocket

入口：`/api/ws`，实现：`packages/server/src/ws.ts`。

1. HTTP 升级后客户端必须在 10 秒内发送首帧：
   ```json
   { "type": "auth", "token": "<token>" }
   ```
2. 未鉴权连接不进入用户表；超时/非法 token 会收到 `error` 后断开。
3. 服务端按用户/会话维护 socket 集合，并更新 presence。
4. 客户端事件包括发送消息、agent chunk、agent finish、agent error 等；服务端负责成员校验、持久化和广播。
5. 服务端事件包括 `message_new`、agent 事件、错误与团队/presence 信号；具体形状见 `shared/src/schemas.ts` 与 `ws.ts`。

安全约束：token 不从 query 读取；查询串不会作为鉴权来源。

## 5. Electron preload / IPC

`packages/desktop/preload.js` 是渲染层唯一应依赖的桌面 API 门面。主要命名空间：

| 命名空间 | 能力 |
| --- | --- |
| `window.heming` | 通用应用信息/能力 |
| `window.__mcp_stdio` | stdio MCP 桥 |
| `window.__heming_runtime` | 运行时状态 |
| `window.__heming_version` | 应用版本 |
| `window.__heming_update` | 更新检查/安装 |
| `window.__heming_wiki` | Wiki 文件 |
| `window.__heming_vault` | Vault 管理/读写/移动/删除/监听 |
| `window.__heming_chart` | 图表导出/打开 |
| `window.__heming_exports` | 导出文件 |
| `window.__heming_secrets` | safeStorage 加解密 |
| `window.__heming_http` | 受控 HTTP |
| `window.__heming_notify` | 系统通知 |
| `window.__heming_files` | 工作区文件/glob/grep/worktree |
| `window.__heming_shell` | 受控命令与作业 |
| `window.__heming_magpie` | 本机模型网关 |
| `window.__heming_infohub` | InfoHub 启动/调用 |
| `window.__heming_quickAsk` | 快速提问 |
| `window.__heming_worktrees` | Git worktree |
| `window.__heming_sessionlog` | 加密会话日志 |
| `window.__heming_island` | 灵动岛动作/状态 |

主进程 IPC 频道分布在对应 `desktop/*.js`；注册入口由 `main.js` 组织。新增频道必须同时满足：

1. 主进程校验发送方来源；
2. preload 只暴露最小参数/返回值；
3. web 类型声明同步；
4. 有单测或烟测覆盖危险边界。

## 6. 本地存储键（按类别）

不要依赖“完整键清单”；以下是稳定类别：

- 认证：`heming.token`、API 地址覆盖。
- 个人画板：`heming.personal.boards.v1:*`、`heming.personal.board.snapshot.v1:*`；旧版 `heming.blueprint.v2:local-desk:*` 只读迁移。
- E2E 身份与加密信封。
- 模型配置、MCP 服务、HITL 策略、记忆/技能、待办、主题与 UI 偏好。
- 页面缓存、通知、进度面板尺寸等低风险 UI 状态。

需要安全存储的值放到 `window.__heming_secrets`，不要用普通 localStorage 保存明文密钥。

## 7. 错误与幂等

- HTTP 错误统一 `{ error: string }`；客户端 `ApiError` 保留 HTTP 状态。
- WS 错误包含 `code`/`message`，不要静默吞掉鉴权或成员错误。
- 外部提交使用 `v2_idempotency`；重复提交必须返回同一结果或明确的冲突，而不是重复写入。
- 文件/数据库迁移必须幂等；重复启动、回滚或并发部署不能破坏旧数据。

## 8. 相关测试

- `packages/server/src/*.test.ts`：认证、存储、团队、WS、分页、迁移。
- `packages/server/src/v2/v2.test.ts`：2.0 契约、权限、幂等、交付。
- `packages/web/src/lib/v2Api.test.ts`：前端 API 适配。
- `packages/desktop/*.test.js`：IPC、路径守卫、安全存储、更新、岛桥。
