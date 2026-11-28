# 01 · 画布、通用卡片、智能连线与分组改造指南

本文档针对现有 `packages/web` 画布与蓝图实现，给出**逐文件、向后兼容、可直接落地**的改造方案。

---

## 1. 现状诊断（现有代码精确位置）

| 痛点 | 现有代码位置 | 当前问题 |
| --- | --- | --- |
| 卡片类型过多、端口隐身 | `packages/web/src/styles/v2-blueprint.css` L1581–L1596 & L431–L441 | 未连接的端口被设为 `opacity: 0`，`.bp-pin-label` 被设为 `1×1 sr-only`，用户根本找不到连线入口 |
| 只能从 `out` 拖向 `in` | `packages/web/src/components/blueprint/BlueprintNodeCard.tsx` L134–L145 | `if (spec.dir !== "out") return;` 直接阻断从入口反向拉线 |
| 连线吸附半径太小，落空弹大菜单 | `packages/web/src/components/blueprint/geometry.ts` L53 & `BlueprintDesk.tsx` L403–L423 | `PIN_HIT_R = 18` 极难对准；拖到卡片空白处若超出 18px 会弹出 `CreateNodePalette` |
| 左键拖拽默认平移，框选藏在 Shift | `packages/web/src/components/blueprint/BlueprintDesk.tsx` L281–L315 | 不符合 Figma/Miro/桌面直觉，且缺少批量移动、框选建组 |
| 拖拽无物理反馈，视口跳转生硬 | `v2-blueprint.css` L185 & `BlueprintDesk.tsx` L605–L633 | `.bp-card--dragging` 定义了但 TSX 未挂载；聚焦/重置视口直接硬切无过渡 |
| 壳层碎片化 | `packages/web/src/components/v2/V2Shell.tsx` | 顶部/底部同时挂载 `SpaceBoardSwitcher`、`DynamicIslandHost`、`AgentCapsuleBar` 等多条浮栏 |

---

## 2. 极简模型映射（向后兼容旧数据）

不破坏现有 `BlueprintNode` / `BlueprintEdge` 的持久化结构，仅通过 `meta` 扩展字段收敛 UI 呈现：

```ts
// 兼容扩展：挂载于现有 node.meta / board.meta
export interface MinimalStamp {
  id: string;        // 成员 ID 或 AI 角色 ID
  name: string;
  kind: "human" | "ai";
  color: string;
  avatarText: string;
}

export interface MinimalFrame {
  id: string;
  title: string;     // 如「本周核心」
  x: number;
  y: number;
  w: number;
  h: number;
  accent?: string;   // 默认朱砂/墨色低饱和度玻璃态
}
```

- **卡片收敛**：UI 层统一渲染为「1 种通用卡片」（左勾选完成 + 标题/正文行内编辑 + 底部**零占位**印章区）。历史多类型卡片（如 `task` / `note` / `doc`）均按通用卡片渲染，原 `node.type` 保留在数据层用于兼容读取。
- **印章归属**：只有当 `node.meta?.stamps?.length > 0` 时才渲染印章条；严禁渲染空的「内嵌制作人」占位槽或 `+ 嵌入` 按钮。
- **连线标签**：存在 `edge.meta?.wireLabel` 时在线条中点渲染可双击编辑的胶囊标签。

---

## 3. 逐文件改造清单

### 3.1 `packages/web/src/components/blueprint/BlueprintDesk.tsx`

1. **交互手势重构（核心黄金规则）**：
   - **左键拖动画布空白处**：默认触发矩形框选（`marquee`），松手选中所有与框选区相交的卡片。
   - **平移画布**：按住 `Space` + 左键拖拽，或 **右键 / 中键** 拖拽；滚轮/触控板双指自然平移，`Ctrl/Cmd + 滚轮` 以鼠标位置为中心缩放。
   - **移除多余模式开关**：彻底删除角落的「框选模式 / 平移模式」切换按钮。
2. **4 种无阻尼秒建卡片**：
   - 双击画布空白处 → 原地新建通用卡片并自动进入标题行内编辑。
   - 选中卡片按 `Tab` → 在右侧 `+280px` 处新建子卡片、自动连线并进入编辑。
   - 选中卡片按 `Enter`（非编辑态）→ 在下方 `+136px` 处新建同级卡片并进入编辑。
   - 拖拽卡片四边圆点松手在画布空白处 → 落点即刻新建卡片并自动连线，不再弹出 `CreateNodePalette`。
3. **多选批量操作与 `Ctrl+G` 建组**：
   - 拖拽任意一张已选中卡片时，所有已选卡片同步按相同 `(dx, dy)` 平移。
   - 选中 ≥ 2 张卡片时，底部浮现极简浮动条：`打组 (Ctrl+G)`、`水平对齐`、`删除 (Delete)`。
   - 按 `Ctrl+G` / `Cmd+G` 自动计算选中卡片包围盒 + `28px` 内边距，生成一个磨砂玻璃分组框（Frame）；拖动分组框标题栏时，框内所有卡片随框整体移动；支持双击重命名与一键解组（保留卡片）。
4. **物理手感与智能对齐**：
   - 拖拽卡片时，按水平瞬时速度计算微倾角 `clamp(vx * 0.14, -1.8, 1.8)deg`，挂上 `.bp-card--dragging`。
   - 拖拽中与其它卡片中心线/边缘距离 `≤ 6px` 时吸附，并绘制朱砂色（`#C84B31`）对齐辅助细线。
   - 拖拽卡片靠近顶部灵动岛区域（`clientY < 130`）时，派发 `card-drag-near-island` 事件，触发灵动岛弹开跨看板接收槽（默认复制，按住 `Shift` 为移动）。
5. **视口平滑过渡**：
   - 替换 L605–L633 的硬切赋值，改为 `requestAnimationFrame` 缓动（`easeOutCubic`，`280ms`），用户一旦滚轮/拖拽立即中断动画。

### 3.2 `packages/web/src/components/blueprint/BlueprintNodeCard.tsx`

1. **四边隐藏圆点（无方向限制）**：
   - 移除 L134–L145 的 `if (spec.dir !== "out") return;` 限制。
   - 卡片 `top / right / bottom / left` 四边中点各渲染 1 个 `10px` 连接圆点（默认透明，悬停卡片或连线拖拽中渐显）。
2. **零占位印章接收与拖出**：
   - 接收从顶部灵动岛拖入的成员/AI 头像（自定义指针拖拽或 HTML5 Drag），命中卡片时高亮朱砂边框，松手即写入 `meta.stamps`（去重）。
   - 卡片内已贴印章支持向外拖出（离开卡片范围 `> 24px` 松手即撕下移除）。
3. **悬浮轻量操作**：
   - 卡片 hover 时在右上角轻量显示 `↗ 传递`（打开跨看板快速传递菜单）与 `×`，常态完全隐藏保持画布干净。

### 3.3 `packages/web/src/components/blueprint/geometry.ts` & `BlueprintWireLayer.tsx`

1. **最近双边自动路由**：
   - 新增 `bestEdgePair(srcRect, dstRect)`（完整实现见 [store-and-api-migration.ts](examples/store-and-api-migration.ts)），动态计算两张卡片 4×4 边中点组合的最小欧氏距离，返回最优出/入边及贝塞尔控制点。
   - 拖拽连线命中目标卡片时，吸附范围扩大为**整张卡片矩形外扩 `16px`**，不再要求精准对准 `18px` 圆点。
2. **连线交互**：
   - 双击连线或中点胶囊 → 行内编辑连线备注（`meta.wireLabel`）。
   - 单击连线选中 → `Delete` 或点击中点断开按钮移除连线。

### 3.4 `packages/web/src/styles/v2-blueprint.css` & `V2Shell.tsx`

1. **Editorial Ink 4.0 质感升级**：
   - 画布底色 `#F5F2EB` 叠加极淡纸纹噪声与顶部微弱暖光晕；禁用 `#ffffff` / `#000000` / 紫色渐变。
   - 卡片采用多层扩散阴影（静息态低海拔，悬停/拖拽态抬升海拔）。
   - 分组框采用 `backdrop-filter: blur(12px)` 暖白磨砂玻璃，右上角实时显示框内卡片计数。
2. **`V2Shell.tsx` 壳层减法**：
   - 顶部仅保留 1 颗悬浮四圆角灵动岛（`DynamicIslandHost`），移除独立的 `SpaceBoardSwitcher` 与底部常驻 `AgentCapsuleBar`（AI 角色统一收口为灵动岛右侧可拖拽印章）。

---

## 4. 验收检查点

- [ ] 新建卡片 4 条路径（双击、`Tab`、`Enter`、拖线落空）均可 1 步完成并自动聚焦输入。
- [ ] 左键直接框选多卡、`Ctrl+G` 建磨砂玻璃组、拖动组标题栏带动框内卡片同步移动。
- [ ] 从卡片任意 4 条边拖到另一张卡片任意区域，均自动选择最近双边平滑连线。
- [ ] 旧版保存的蓝图数据加载后不报错、卡片位置与既有连线完整保留。
