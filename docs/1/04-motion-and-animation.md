# 专项四：动效系统升级（弹簧曲线、无拉伸形变与视口缓动）

## 1. 现状问题诊断

| 问题现象 | 对应代码位置 | 根因分析 |
| --- | --- | --- |
| 卡片、建卡面板、右键菜单生硬闪现 | `packages/web/src/styles/v2-blueprint.css` | 缺少入场/退场过渡动画，依赖条件渲染瞬间显隐 |
| 视口缩放/归位/聚焦卡片瞬间跳变 | `packages/web/src/components/blueprint/BlueprintDesk.tsx` L605–L633 | `zoomBy` / `fitContent` / `focusNodeRequest` 直接 `setViewport(...)`，无帧间插值 |
| 拖拽卡片卡顿、缺少抬起质感 | `packages/web/src/components/blueprint/BlueprintNodeCard.tsx`<br>`packages/web/src/styles/v2-blueprint.css` L153–L188 | 拖动时高频修改 `left/top` 且保留 `transition`，`.bp-card--dragging` 抬升类从未传给 DOM |
| 灵动岛展开时文字图标被拉伸变形 | `packages/web/src/lib/motion/useFlipMorph.ts` L89–L95 | 对整块 `.island-cluster` 做非等比 `scale(sx, sy)`，药丸变面板时子元素严重畸变 |
| 桌面悬浮岛展开/收起闪跳 | `packages/desktop/island.html` L55, L60–L72 | CSS `transition: height` 遇到 `32px → auto` 无法插值，直接瞬跳 |
| 两套动效 token 割裂 | `v2-island.css` vs `v2-tokens.css` | 混用 1.x `--dur-popover-in` / `--ease-spring-smooth` 与 2.0 `--v2-ease` / `--v2-spring` |

---

## 2. 动效设计原则（Editorial Ink Motion 4.0）

1. **物理自然、克制利落**：所有交互反馈均符合弹簧阻尼直觉，不拖泥带水（微交互 `140–180ms`、面板展开 `240–300ms`、视口运镜 `280–340ms`）。
2. **只动合成层属性**：高频动画严格限于 `transform`、`opacity`、`clip-path`、`stroke-dashoffset`，避免布局重排（reflow）。
3. **无畸变形变**：禁止对包含文字的容器做非等比 `scaleX/scaleY` 拉伸；容器形变采用 `clip-path: inset(... round ...)` 或「背景壳体形变 + 内容淡入交叉溶解」。
4. **可打断（Interruptible）**：视口缓动、灵动岛展开收起、卡片拖拽均可随时被新输入打断并从当前帧平滑衔接。
5. **无障碍兜底**：全局尊重 `@media (prefers-reduced-motion: reduce)`，降级为瞬时切换或极短透明度过渡。

---

## 3. 核心动效规格

### 3.1 统一动效令牌（`packages/web/src/styles/v2-tokens.css`）

```css
:root {
  /* 统一三条核心曲线 */
  --v2-ease-out: cubic-bezier(0.22, 1, 0.36, 1);        /* 常规退出/滑入 */
  --v2-spring-snappy: cubic-bezier(0.34, 1.38, 0.64, 1); /* 卡片落位/按钮微弹/徽章弹出 */
  --v2-spring-smooth: cubic-bezier(0.2, 0.9, 0.25, 1.04);/* 灵动岛展开/卷宗/大浮层 */

  /* 统一四档时长 */
  --v2-dur-fast: 140ms;
  --v2-dur-base: 220ms;
  --v2-dur-morph: 300ms;
  --v2-dur-camera: 320ms;
}
```

### 3.2 蓝图画桌动效升级

1. **视口平滑运镜（`animateViewport`）**：
   - 新增基于 `requestAnimationFrame` 的可打断缓动器（`easeOutCubic`，300ms）：
     - 点击 `＋ / －` 缩放按钮、`归位`、搜索/胶囊聚焦节点、跟随队友时，平滑过渡 `zoom`、`pan.x`、`pan.y`。
     - 用户手动滚轮或按住画布拖拽时，立即取消进行中的相机动画，零延迟接管控制权。
2. **卡片全生命周期动效**：
   - **落卡入场**：`@keyframes bp-card-in`（`opacity: 0; scale(0.92) translateY(8px)` → `1`，`260ms var(--v2-spring-snappy)`）。
   - **拖拽抬升**：拖动期间立即挂上 `.bp-card--dragging`（关闭位置 transition，施加 `transform: scale(1.025) translateY(-2px)` + 深化投影 `--v2-card-shadow-lift`，提升 `z-index`）；松手归位时回弹落纸。
   - **连线磁吸与落成**：
     - 拖线靠近兼容端口时，目标端口触发轻脉冲环；
     - 连线建立瞬间播放 `stroke-dashoffset` 画线动效（220ms）+ 端口微弹；
     - 进行中（`active`）卡片连线保留流动光点脉冲（`.bp-wire-pulse`）。
3. **建卡面板与右键菜单**：
   - `.bp-palette` / `.bp-menu` 增加 `transform-origin` 锚点弹出动画（`180ms var(--v2-spring-snappy)`）。

### 3.3 灵动岛无拉伸形变（应用内 + 桌面端）

1. **应用内灵动岛**：
   - 放弃对整块 `.island-cluster` 做非等比 `scale(sx, sy)`。
   - 改为 **双层结构**：
     - 底层 `.island-shell` 负责胶囊 ↔ 展开舱的尺寸与圆角过渡（基于 `clip-path` 或精确计算的宽高 + `border-radius` 弹簧过渡，内部不包含被拉伸的文字）。
     - 顶层内容区使用 `opacity + translateY(4px) + blur(2px → 0)` 在 `160ms` 内交叉溶解，文字全程保持 1:1 清晰锐利。
2. **桌面悬浮岛（`packages/desktop/island.html`）**：
   - 使用 CSS Grid `grid-template-rows: 0fr → 1fr`（或固定 `max-height` + `clip-path: inset(0 0 ... round 22px)`）替代失效的 `height: 32px → auto`，配合 `transform-origin: top center` 实现丝滑的向下生长与收起。

### 3.4 浮层、卷宗与切换器

- 空间切换器（`.v2-switcher-pop`）：`transform-origin: top left`，带微缩放与上浮弹入。
- 看板全景（`.v2-expose-panel`）：卡片网格按索引做 `25ms` 阶梯错峰入场（最多延迟 150ms）。
- 双页卷宗（`.bp-dossier`）：加入翻页展开感（`scale(0.96) translateY(10px)` + 遮罩渐显）。

---

## 4. 涉及文件清单

- `packages/web/src/styles/v2-tokens.css`（统一动效曲线与时长令牌）
- `packages/web/src/lib/motion/viewportAnimator.ts`（新增：可打断的 `rAF` 视口平滑运镜器）
- `packages/web/src/components/blueprint/BlueprintDesk.tsx`（接入视口缓动与 `draggingNodeId` 状态）
- `packages/web/src/components/blueprint/BlueprintNodeCard.tsx`（接入 `dragging` 属性与入场/磁吸类）
- `packages/web/src/styles/v2-blueprint.css`（卡片入场、拖拽抬升、画线动效、菜单弹出）
- `packages/web/src/lib/motion/useFlipMorph.ts` & `packages/web/src/styles/v2-island.css`（去除非等比文字拉伸，改用无畸变形变）
- `packages/desktop/island.html`（用 `grid-template-rows` / `clip-path` 替换 `height: auto` 过渡）

---

## 5. 验收标准

- [ ] 拖拽卡片时有明显抬起阴影与跟手零延迟反馈，松手平滑落位。
- [ ] 点击缩放、归位、聚焦卡片时，画桌镜头平滑过渡，无生硬瞬移，且随时可被鼠标拖拽打断。
- [ ] 灵动岛在收起 ↔ 展开切换过程中文字与图标零拉伸、零模糊、零闪烁。
- [ ] 桌面悬浮岛在展开/收起时平滑生长，不再因 `height: auto` 闪跳。
- [ ] 开启系统「减少动态效果（prefers-reduced-motion）」后，所有位移与弹性动画自动退化为静止/极简淡入。
