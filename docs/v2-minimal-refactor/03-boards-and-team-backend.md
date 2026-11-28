# 03 · 个人多看板、跨看板传递与团队好友后端改造指南

本文档针对 `packages/web` 状态层与 `packages/server/src/v2/routes.ts`，解决「个人空间只能单看板」「点个人空间切不回来」「好友申请报 404 不推送」「邀请好友进团队假成功」「成员永远离线」5 个根因问题。

---

## 1. 现状诊断（现有代码精确位置）

| 缺陷 | 现有代码位置 | 根因分析 |
| --- | --- | --- |
| 个人空间仅支持单一看板 | `packages/web/src/store/blueprint.ts` L273 & `v2Api.ts` L58 | 硬编码单一 `LOCAL_TEAM_ID = "local-desk"`，无法创建多个个人私密看板 |
| 成员在线状态永远为离线 | `packages/web/src/lib/v2Api.ts` L80 | 硬编码 `online: false`，未接通实时在线态 |
| 无法从团队切回个人空间 | `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx` L197–L207 | 点击「个人空间」仅调用 `setSwitcherOpen(false)`，未切换 `activeBoardId` |
| 建队异常吞错、本地模式清空团队 | `SpaceBoardSwitcher.tsx` L126–L143 & L72–L76 | `submitCreateTeam` 缺少 `catch`；`localOnly` 时直接清空 `teams` |
| 好友申请触发 `ERR_HTTP_HEADERS_SENT` 且不推送 | `packages/server/src/v2/routes.ts` L155–L156 | `res.status(201).json(...)` 后误调用 `ctx(req, res)`，导致二次响应报错且未向 `toUserId` 广播 `friend_signal` |
| 邀请好友进团队是空壳桩 | `packages/server/src/v2/routes.ts` L200–L209 | 直接返回 `{ ok: true, member }`，从未调用 `store.addTeamMember(...)` 落库 |
| 搜索好友未排除自己、无关系态 | `packages/server/src/v2/routes.ts` L123–L131 | 结果包含当前用户且无 `relation`（已是好友 / 待通过 / 可添加） |

---

## 2. 个人多看板数据模型与迁移策略

### 2.1 存储结构（LocalStorage / IndexedDB 统一键）

```ts
// 个人看板清单：heming.personal.boards.v1:<userId>
export interface PersonalBoardMeta {
  id: string;           // 默认看板固定为 "personal-default"，其余为 "personal-<nanoid>"
  name: string;         // 默认看板显示 "个人看板（默认）"
  isDefault?: boolean;  // 默认看板不可删除，仅可重命名
  createdAt: number;
  updatedAt: number;
}
```

每个个人看板的画布快照独立存储在 `heming.personal.board.snapshot.v1:<userId>:<boardId>`。

### 2.2 零丢失自动迁移（旧 `local-desk` → `personal-default`）

应用启动读取 `heming.personal.boards.v1:<userId>` 时，若不存在：
1. 自动创建默认清单：`[{ id: "personal-default", name: "个人看板（默认）", isDefault: true, ... }]`。
2. 检查旧键 `local-desk` 是否存在数据；若存在，无损复制到 `personal-default` 快照并保留旧键作为备份（不删除）。
3. 完整迁移与跨看板传递 TypeScript 参考代码见 [store-and-api-migration.ts](examples/store-and-api-migration.ts)。

---

## 3. 跨看板快速传递协议

支持 **个人看板 ↔ 个人看板**、**个人看板 ↔ 团队看板**、**团队看板 ↔ 团队看板** 双向传递：

1. **触发入口**：
   - 手势：拖拽画布卡片至顶部灵动岛区域（`clientY < 130`），灵动岛弹开其它看板投放槽，松手即投递。
   - 菜单：点击卡片右上角 `↗ 传递`，选择目标看板与模式（默认 **复制**，按住 `Shift` 或勾选 **移动**）。
2. **字段处理规则**：
   - 生成新卡片 ID，保留标题、正文、完成态与 `meta.stamps` 中的 AI 角色。
   - 若从「团队看板」传到「个人看板」，可选保留或剥离他人成员印章（默认保留为只读历史印章，不触发远程通知）。
   - 若为「移动」模式，先确保目标看板写入成功（服务端团队看板需等待 `200 OK`），再从源看板删除该卡片及关联连线。
   - 传递成功后在灵动岛弹出轻提示：`已复制到「产品灵感」· 点击跳转`。

---

## 4. 后端 `packages/server/src/v2/routes.ts` 精确修复

### 4.1 修复好友申请（L155–L156）

```ts
// 修复前（错误）：
// res.status(201).json({ request });
// ctx(req, res); // 触发 404 + ERR_HTTP_HEADERS_SENT，且未广播

// 修复后：
const request = store.createFriendRequest(me.id, toUserId, note);
wsHub.sendToUser(toUserId, {
  type: "friend_signal",
  payload: { kind: "request_received", request },
});
return res.status(201).json({ ok: true, request });
```

### 4.2 修复邀请好友进团队落库（L200–L209）

```ts
// 修复后：校验权限 + 校验好友关系 + 真正落库 + 推送实时事件
const team = store.getTeam(teamId);
if (!team) return res.status(404).json({ error: "team_not_found" });
if (!store.isTeamMember(teamId, me.id)) {
  return res.status(403).json({ error: "forbidden" });
}
if (!store.areFriends(me.id, friendUserId)) {
  return res.status(400).json({ error: "not_friends" });
}
const member = store.addTeamMember(teamId, friendUserId, role ?? "member");
wsHub.sendToUser(friendUserId, {
  type: "team_signal",
  payload: { kind: "added_to_team", teamId, teamName: team.name, member },
});
wsHub.broadcastTeam(teamId, {
  type: "team_member_joined",
  payload: { teamId, member },
});
return res.status(200).json({ ok: true, member });
```

### 4.3 增强好友搜索（L123–L131）

- 过滤掉 `u.id === me.id`。
- 为每个搜索结果附带 `relation: "friend" | "outgoing_pending" | "incoming_pending" | "none"`，前端据此直接显示「已是好友 / 已发送 / 同意 / 加好友」。

### 4.4 接通真实在线态（替代 `v2Api.ts` L80 的 `online: false`）

- 后端在 `GET /api/teams/:id/members` 与 `GET /api/friends` 返回中，直接从 `wsHub.isUserOnline(userId)` 注入 `online: boolean`。
- 成员上线/下线时，通过 WebSocket 推送 `presence_changed: { userId, online }`，前端 `v2Api.ts` 移除硬编码的 `online: false`，灵动岛右侧头像绿点实时亮灭。

---

## 5. 前端空间切换与 UI 收口

- 废弃独立的 `SpaceBoardSwitcher.tsx` 下拉栏，将其逻辑收口进顶部灵动岛左侧的 `boards` 面板：
  - 点击任意「个人看板」真正执行 `switchBoard({ scope: "personal", boardId })`，彻底修复点「个人空间」切不回来的问题。
  - `submitCreateTeam` 增加 `try / catch` 与明确 toast 错误提示；离线/本地模式保留已缓存的只读团队列表并标记离线态，不再直接清空 `teams`。

---

## 6. 验收检查点

- [ ] 可在灵动岛左侧创建多个个人私密看板（如「个人看板（默认）」「产品灵感」「本周计划」），刷新后不丢失，旧 `local-desk` 数据自动迁入默认看板。
- [ ] 从团队看板点击任意个人看板可无刷新切回；卡片支持拖拽到顶部灵动岛或点击 `↗ 传递` 在个人/团队看板间复制或移动。
- [ ] 发送好友申请不再触发后端报错，对方实时收到 `friend_signal` 通知。
- [ ] 邀请好友进团队后重启服务或刷新页面，成员依然持久化存在，且头像在线绿点随 WS 连接状态实时更新。
