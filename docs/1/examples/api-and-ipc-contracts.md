# 接口与 IPC 契约示例

本文档给出 4 项专项改造涉及的关键 HTTP API、WebSocket 事件、本地存储结构与 Electron IPC 载荷示例，供前后端联调与单元测试对照。

---

## 1. 卡片连线（蓝图 Blueprint）

### 创建连线：`POST /api/teams/:teamId/blueprint/wires`

请求体（支持前端从 `in` 拖向 `out` 后自动归一化为 `fromNode(out) -> toNode(in)`）：

```json
{
  "fromNode": "n_work_01",
  "fromPin": "flow_out",
  "toNode": "n_review_01",
  "toPin": "flow_in",
  "type": "flow"
}
```

成功响应 `201 Created`：

```json
{
  "wire": {
    "id": "w_8f2a9c",
    "fromNode": "n_work_01",
    "fromPin": "flow_out",
    "toNode": "n_review_01",
    "toPin": "flow_in",
    "type": "flow"
  },
  "conflicts": []
}
```

### 卡片内嵌制作人（`PATCH /api/teams/:teamId/blueprint/nodes/:nodeId`）

制作人（`producer`）不走连线端口，拖入父卡后通过 `meta.embeddedProducers`（或扩展字段 `embeddedProducers`）落库，移出时还原为独立 `producer` 节点：

```json
{
  "ownerId": "u_lin",
  "meta": {
    "embeddedProducers": [
      {
        "id": "ep_lin",
        "userId": "u_lin",
        "name": "林清",
        "roleTitle": "交互设计师",
        "online": true
      }
    ]
  }
}
```

错误响应：
- `422 Unprocessable Entity`: `{ "error": "pin_type_mismatch" }`
- `409 Conflict`: `{ "error": "dependency_cycle" }`

---

## 2. 个人多私密看板（本地存储契约）

### 看板清单键：`heming.personal.boards.v1:<userId>`

```json
{
  "version": 1,
  "activeBoardId": "pb_arch",
  "boards": [
    {
      "id": "pb_default",
      "name": "我的草图",
      "accent": "sage",
      "createdAt": "2026-11-26T10:00:00.000Z",
      "updatedAt": "2026-11-26T12:20:00.000Z"
    },
    {
      "id": "pb_arch",
      "name": "架构规划",
      "accent": "slate",
      "createdAt": "2026-11-26T11:30:00.000Z",
      "updatedAt": "2026-11-26T12:25:00.000Z"
    }
  ]
}
```

### 单张看板画布键：`heming.blueprint.v2:personal:<boardId>:<userId>`

```json
{
  "nodes": [
    {
      "id": "node-1",
      "teamId": "personal:pb_arch",
      "kind": "work",
      "code": "#W-01",
      "title": "重构卡片端口吸附",
      "summary": "常显端口并支持卡片级磁吸",
      "ownerId": "u_me",
      "ownerName": "我",
      "status": "active",
      "x": 160,
      "y": 140,
      "updatedAt": "2026-11-26T12:25:00.000Z"
    }
  ],
  "wires": []
}
```

---

## 3. 好友与团队协作（后端修复契约）

### 3.1 搜索用户（排除自身并附关系状态）：`GET /api/friends/search?q=lin`

```json
{
  "users": [
    {
      "id": "u_lin",
      "username": "linqing",
      "displayName": "林清",
      "relation": "none"
    },
    {
      "id": "u_lin2",
      "username": "linmo",
      "displayName": "林墨",
      "relation": "friend"
    }
  ]
}
```

### 3.2 发送好友申请：`POST /api/friends/requests`

请求体：

```json
{
  "toUserId": "u_lin",
  "note": "一起画 2.0 协同蓝图"
}
```

响应 `201 Created`（同时后端通过 `publishBroadcast` **仅向 `toUserId`** 推送 WS 帧，不再误调 `ctx(req, res)`）：

```json
{
  "request": {
    "id": "fr_9c12",
    "fromUserId": "u_me",
    "fromDisplayName": "我",
    "toUserId": "u_lin",
    "toDisplayName": "林清",
    "note": "一起画 2.0 协同蓝图",
    "status": "pending",
    "createdAt": "2026-11-26T12:30:00.000Z"
  }
}
```

WS 实时推送给 `u_lin`：

```json
{
  "type": "friend_signal",
  "kind": "request",
  "fromDisplayName": "我"
}
```

### 3.3 邀请好友真正加入团队：`POST /api/teams/:teamId/members/invite-friend`

请求体：

```json
{
  "friendUserId": "u_lin"
}
```

服务端逻辑：校验操作者为团队 Owner、双方为好友后，调用 `store.addTeamMember(teamId, actorUid, friendUserId)` 真实落库，返回 `200 OK`：

```json
{
  "ok": true,
  "member": {
    "userId": "u_lin",
    "displayName": "林清",
    "role": "member",
    "online": true
  }
}
```

---

## 4. Electron 桌面灵动岛与后台托盘 IPC 契约

### 4.1 主窗 → 主进程快照：`island:sync-snapshot`

新增 `presence` 字段，使桌面端在 `dormant`（无活动）状态下依然能展示常驻胶囊与快捷指挥卡：

```json
{
  "presentation": "dormant",
  "theme": "light",
  "animationsPaused": false,
  "mainModalBlocking": false,
  "queuedCount": 0,
  "presence": {
    "kind": "team",
    "spaceName": "核心研发组",
    "boardName": "共创桌",
    "cardCount": 6,
    "onlineCount": 3,
    "pendingSeals": 1
  },
  "primary": null,
  "secondary": null
}
```

### 4.2 主窗 → 主进程偏好：`island:set-preferences`

```json
{
  "desktopMode": "auto-handoff",
  "showWhenDormant": true,
  "closeToTray": true,
  "contentProtection": false
}
```

### 4.3 桌面岛 → 主进程动作：`island:action`

新增桌面级快捷指令（均在 `island-window.js` 白名单内净化）：

```json
{ "type": "window:show-main" }
```

```json
{ "type": "blueprint:quick-create", "kind": "work" }
```

```json
{ "type": "quickask:open" }
```

```json
{ "type": "island:quick-ask", "prompt": "帮我把当前看板未完成项整理成三步清单" }
```

```json
{ "type": "blueprint:clip-card", "text": "[设计评审] 卡片内嵌制作人需支持拖拽嵌入与一键移出" }
```

```json
{ "type": "island:tuck", "tucked": true }
```
