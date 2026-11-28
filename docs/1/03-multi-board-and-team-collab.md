# 专项三：个人多私密看板、团队协作强化、好友与建队闭环

## 1. 现状问题诊断

| 问题现象 | 对应代码位置 | 根因分析 |
| --- | --- | --- |
| 个人无法创建多个私密看板 | `packages/web/src/store/blueprint.ts` L273, L310–L331<br>`packages/web/src/lib/v2Api.ts` L58, L221 | 个人空间硬编码为单一 `LOCAL_TEAM_ID = "local-desk"`，无多看板清单与增删改切能力 |
| 切到团队后无法切回个人空间 | `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx` L197–L207 | 点击「个人空间」只执行 `setSwitcherOpen(false)`，没有切换逻辑 |
| 发送好友申请报错且无实时通知 | `packages/server/src/v2/routes.ts` L155–L156 | `res.status(201).json(...)` 后误调 `ctx(req, res)`（无 `:id` 参数），触发 `res.status(404)` 造成 `ERR_HTTP_HEADERS_SENT`，且未向 `toUserId` 广播 `friend_signal` |
| 邀请好友入队不生效 | `packages/server/src/v2/routes.ts` L200–L209 | 空壳实现，直接返回 `{ ok: true, member }`，**从未把好友写入团队成员表** |
| 搜好友会把搜到自己/已有好友 | `packages/server/src/v2/routes.ts` L123–L131 | 未排除当前登录用户 `uid`，未标记是否已是好友或已发申请 |
| 左上角新增团队失败无任何提示 | `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx` L126–L143 | `submitCreateTeam` 无 `catch` 分支；`localOnly` 时还清空了 `teams` 列表 |
| 团队协作功能不突出、入口极深 | `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx`<br>`packages/web/src/lib/v2Api.ts` L80 | 「团队与好友」入口埋在灵动岛展开舱底栏角落；成员 `online` 硬编码为 `false` |

---

## 2. 改造目标与设计方案

### 2.1 个人多私密看板（本地持久化 + 可扩展云同步）

1. **数据结构（按用户隔离存储于 `localStorage`）**：
   - 清单键：`heming.personal.boards.v1:${userId ?? "anonymous"}`
   - 每张看板画布键：`heming.blueprint.v2:personal:${boardId}:${userId ?? "anonymous"}`（兼容迁移旧 `local-desk` 数据到默认第一张私密看板「我的草图」）。

```ts
export interface PersonalBoardMeta {
  id: string;            // 例如 "pb_default" 或 "pb_<uuid>"
  name: string;          // 看板名称，≤ 30 字
  accent: "sage" | "slate" | "amber" | "cinnabar";
  createdAt: string;
  updatedAt: string;
  nodeCount?: number;    // 列表展示缓存
  wireCount?: number;
}
```

2. **`useBlueprintStore` 新增动作**：
   - `spaceKind: "personal" | "team"`
   - `personalBoards: PersonalBoardMeta[]`
   - `activePersonalBoardId: string`
   - `switchToPersonalBoard(boardId?: string)`: 从团队或另一张个人看板切到指定个人私密看板。
   - `createPersonalBoard(name: string, accent?)`: 创建新私密看板并立即切入。
   - `renamePersonalBoard(boardId: string, name: string)`: 重命名私密看板。
   - `deletePersonalBoard(boardId: string)`: 删除私密看板（至少保留 1 张，删当前板自动切回第一张）。

3. **左上角 `SpaceBoardSwitcher` 双列重构**：
   - **左列「空间」**：
     - `个人私密空间`（显示真实私密看板数量，点击真正切回个人空间，而不是关闭弹窗）
     - 分隔线 + `我的团队` 列表（无论当前是否在个人空间，只要已登录都拉取真实团队列表！）
     - 底部内联 `+ 新建团队` 表单（带完整 `try/catch` 内联错误提示；未登录时明确提示先登录，而非静默失败）
   - **右列「看板」**：
     - 个人空间选中时：展示全部私密看板列表（卡片数、点击切换、悬停改名/删除）+ 内联 `+ 新建私密看板` 表单。
     - 团队空间选中时：展示团队共创桌 + 团队成员在线概览 + **「邀请好友 / 团队管理」显式按钮**。
   - **看板全景（`Ctrl+E` Exposé）**：分组展示「个人私密看板（含新建卡片）」与「团队共创桌」，一目了然。

### 2.2 后端修复：好友与团队协作闭环（`packages/server/src/v2/routes.ts`）

1. **修复 `POST /api/friends/requests`（L133–L157）**：
   - 删除错误的 `const c = ctx(req, res);`。
   - 改用 `publishBroadcast({ userIds: [parsed.data.toUserId], event: { type: "friend_signal", kind: "request", fromDisplayName: from?.displayName ?? uid } })` 精准通知接收方。
2. **修复 `POST /api/friends/requests/:id/review`（L171–L181）**：
   - 当 `decision === "accept"` 时，向原申请人 `updated.fromUserId` 广播 `{ type: "friend_signal", kind: "accepted", fromDisplayName }`。
3. **修复 `GET /api/friends/search`（L123–L131）**：
   - 排除 `u.id === uid`（不搜出自己）。
   - 返回附加关系状态 `relation: "none" | "friend" | "outgoing" | "incoming"`，前端据此显示「加好友 / 已申请 / 已是好友 / 去同意」。
4. **修复 `POST /api/teams/:id/members/invite-friend`（L200–L209）**：
   - 校验通过后，真正调用 `store.addTeamMember(c.teamId, c.uid, parsed.data.friendUserId)`（若已在队内则返回幂等成功），并广播团队成员变更事件与刷新 `sharedTeamCount`。
5. **修复成员真实在线态**：
   - `GET /api/friends` 与 `GET /api/teams/:id` 接入 `presence` 模块的实时在线判定（不再硬编码 `() => false`）。

### 2.3 突出团队协作入口与桌面显式反馈

1. **顶栏右上/左上显式协作入口**：
   - 在 `SpaceBoardSwitcher` 旁或灵动岛右侧增加「团队与好友」快捷胶囊按钮（带未处理好友申请红点徽标与在线人数），点击直接打开 `TeamAndFriendsModal`，不必再层层翻找。
2. **团队空间工具条增强**：
   - 当前处于团队空间时，画桌顶栏明确显示：团队名称徽标、实时在线队友头像组（点击可聚焦/跟随该队友光标）、待验收印鉴数、一键「邀请好友入队」按钮。
3. **`TeamAndFriendsModal` 体验增强**：
   - 支持在好友列表中直接选择要邀请进哪个团队（若拥有多个团队），并在邀请成功后同步刷新 `useBlueprintStore.members` 与成员计数。

---

## 3. 涉及文件清单

- `packages/server/src/v2/routes.ts`（修复好友申请通知、搜索过滤与状态、邀请入队真实落库、在线态接入）
- `packages/server/src/v2/v2.test.ts`（补齐好友申请广播、邀请入队持久化、多用户搜索回归测试）
- `packages/web/src/store/blueprint.ts`（多私密看板状态与增删改切动作、`switchToPersonalBoard`）
- `packages/web/src/lib/v2Api.ts`（个人多看板存储读写、旧 `local-desk` 自动迁移、真实在线态透传）
- `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx`（个人多看板管理、真实切回个人空间、建队错误处理、团队快捷入口）
- `packages/web/src/components/v2/modals/TeamAndFriendsModal.tsx`（搜索关系状态展示、多团队邀请选择、邀请后即时刷新）

---

## 4. 验收标准

- [ ] 个人空间下可新建多个私密看板（如「架构草图」「周计划」「个人灵感」），每个看板卡片与连线完全独立，刷新后持久化保留。
- [ ] 支持重命名与删除个人私密看板（至少保留 1 张），并可在个人看板与团队空间之间双向自由切换。
- [ ] 在主界面无需翻找即可一键进入「团队与好友」面板；输入团队名建队成功后立刻切入该团队，失败时展示明确中文原因。
- [ ] 搜索其他注册用户时不会出现自己，发送好友申请后服务端无 `ERR_HTTP_HEADERS_SENT` 报错，对方实时收到灵动岛提示。
- [ ] 同意好友申请后点击「邀请入队」，好友真正写入数据库团队成员表，刷新页面后双方均可见该团队成员与共享共创桌。
