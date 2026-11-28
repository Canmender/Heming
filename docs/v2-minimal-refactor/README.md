> **文档定位**：本目录是 2.0 极简重构的工程实施蓝图与规则书，不是当前代码的完整现状说明。现状请看 [ARCHITECTURE](../ARCHITECTURE.md)、[CODE-MAP](../CODE-MAP.md) 与 [DATA-AND-API](../DATA-AND-API.md)。文中旧行号、旧路径可能随代码演进而失效，以源码为准。

# 和鸣 2.0 极简画桌与灵动岛重构实施指南（`v2-minimal-refactor`）

本目录是将最终定稿的极简体验方案（**1 种万能卡片 + 四边智能连线 + 零模式框选成组 + 悬浮物理弹簧四合一灵动岛 + 桌面常驻默认个人看板与跨看板传递 + 好友/团队闭环**）**直接映射到现有仓库代码**的工程实施蓝图。

---

## 目录结构

| 文件 | 作用 |
| --- | --- |
| [RULES.md](./RULES.md) | **铁律与规则书**：画布交互规则、视觉精工红线、数据兼容规则、桌面安全边界与测试门禁 |
| [01-canvas-and-cards.md](./01-canvas-and-cards.md) | **画布与卡片改造**：`BlueprintDesk` / `BlueprintNodeCard` / `BlueprintWireLayer` / `geometry.ts` / `store/blueprint.ts` 逐文件改法 |
| [02-island-and-desktop-tray.md](./02-island-and-desktop-tray.md) | **灵动岛与桌面常驻改造**：`DynamicIslandHost` / `island-bridge.js` / `island-window.js` / `island.html` / `main.js` 逐文件改法 |
| [03-boards-and-team-backend.md](./03-boards-and-team-backend.md) | **个人多看板、跨看板传递与后端修复**：`SpaceBoardSwitcher` / `TeamAndFriendsModal` / `v2Api.ts` / `server/src/v2/routes.ts` 逐文件改法 |
| [examples/minimal-workbench.html](./examples/minimal-workbench.html) | **最终视觉与手感标杆原型**（浏览器直接打开对照验收） |
| [examples/store-and-api-migration.ts](./examples/store-and-api-migration.ts) | **前端参考实现**：多个人看板存储迁移、跨看板传递、JS 物理弹簧引擎与四边最近锚点算法 |
| [examples/ipc-and-tray-example.js](./examples/ipc-and-tray-example.js) | **桌面端参考实现**：`main.js` 系统托盘后台留存、`island-bridge.js` Bug 修复与 `shouldShowIsland` 新判定 |

---

## 现有代码 → 目标架构映射总览

| 模块 | 现有文件 | 现存核心问题 | 改造后形态 |
| --- | --- | --- | --- |
| **画布壳层** | `packages/web/src/components/v2/V2Shell.tsx` | 左上切换器 + 顶中岛 + 底部胶囊 + 右下工具分散在 4 处 | 空间切换、好友邀请、成员头像全部收进**顶部悬浮四合一灵动岛**，全屏 95% 留给画布 |
| **卡片与端口** | `BlueprintNodeCard.tsx` / `v2-blueprint.css` | 未连线引脚 `opacity: 0`；5 类节点×4 类引脚门槛过高；无法双击直编 | **1 种万能卡片**（双击直编、左上圆圈打勾、悬停四边出连线点）；未贴制作人/AI 时**零占位** |
| **画布交互** | `BlueprintDesk.tsx` / `geometry.ts` | 默认左键拖空白是平移、框选要按 `Shift`；不能多选一起拖；视口缩放瞬移 | **默认左键拖空白直接框选**（多选同拖、`Ctrl+G` 建磨砂分组框）；`Space`/右键平移；`Tab`/`Enter`/双击极速建卡；`rAF` 平滑运镜 |
| **个人多看板与跨板传递** | `store/blueprint.ts` / `v2Api.ts` | 个人空间写死 `local-desk` 单板；团队切不回个人；无跨看板传递 | 支持多张独立个人私密看板；**拖卡甩进顶部灵动岛**或点 `↗ 传递` 在个人/团队看板间一键复制/移动 |
| **后端好友与团队** | `packages/server/src/v2/routes.ts` | `invite-friend` 为空壳未入库；`POST /friends/requests` 误调 `ctx` 报错；搜人未排除自己 | 真实写入 `store.addTeamMember`；精准 WS 推送给 `toUserId`；搜索排除自己并附关系态 |
| **桌面灵动岛与托盘** | `packages/desktop/island-bridge.js`, `island-window.js`, `island.html`, `main.js` | `syncSnapshot` 硬编码 `mainWindowFocused: true`；`dormant` 硬隐藏；主窗关闭即 `app.quit()` | 修复焦点判断与静息常驻；新增主应用 `Tray` 关闭隐藏后台；桌面默认落入「个人看板（默认）」且支持悬停展开 + 拖文字/文件直存 |

---

## 推荐分阶段落地顺序

1. **Phase 1（后端闭环 + 多个人看板数据层）**：先修 `packages/server/src/v2/routes.ts` 两个真实 Bug，并在 `v2Api.ts` / `store/blueprint.ts` 落地多个人看板与跨看板传递（完全向后兼容既有 DTO）。
2. **Phase 2（画布极简重构 + 黄金交互规则）**：重构 `BlueprintDesk.tsx` / `BlueprintNodeCard.tsx` / `BlueprintWireLayer.tsx` 与 `v2-blueprint.css`（默认框选、磨砂分组框、四边自动连线、双击直编、拖头像贴卡片、磁吸对齐线与微倾动效）。
3. **Phase 3（四合一悬浮物理弹簧灵动岛）**：升级 `DynamicIslandHost.tsx` 与 `v2-island.css`，用 JS 速度守恒弹簧替代非等比 FLIP `scale`，合入空间/多看板切换、好友邀请、头像拖贴与拖卡跨板传递槽位。
4. **Phase 4（桌面常驻个人看板 + 系统托盘后台留存）**：修复 `island-bridge.js` / `island-window.js` / `island.html`，在 `main.js` 增加系统托盘与关闭留存后台，最后全量跑通 `pnpm typecheck`、`pnpm test` 与 `pnpm smoke:desktop`。
