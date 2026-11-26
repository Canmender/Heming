# 主界面视觉提纯与网格修复规格（Main UI Visual Overhaul）

> **目标文件**：
> - `packages/web/src/components/v2/V2Shell.tsx` & `packages/web/src/styles/v2-shell.css`
> - `packages/web/src/components/blueprint/geometry.ts` & `BlueprintDesk.tsx` & `BlueprintNodeCard.tsx`
> - `packages/web/src/styles/v2-blueprint.css`
> - 删除退役文件：`FloatingDialoguePanel.tsx`、`FloatingTeamBoard.tsx`、`v2-floats.css`

---

## 一、画桌网格变 `1:5` 长方形的根因与修复（已完成）

### 1.1 根因定位
- `packages/web/src/styles/v2-blueprint.css:35-45` 的 `.bp-grid` 定义了 **4 层** `background-image`：
  1. `linear-gradient(to right, var(--v2-grid-minor) 1px, transparent 1px)`（次竖线）
  2. `linear-gradient(to bottom, var(--v2-grid-minor) 1px, transparent 1px)`（次横线）
  3. `linear-gradient(to right, var(--v2-grid-major) 1px, transparent 1px)`（主竖线）
  4. `linear-gradient(to bottom, var(--v2-grid-major) 1px, transparent 1px)`（主横线）
- 原 `geometry.ts:346-349` 只返回了 **2 组** `backgroundSize`（`40px 40px, 200px 200px`），触发 CSS 循环配对 `40, 200, 40, 200`，导致次横线被拉长成 `200px`、深色主竖线反而在 `40px` 处密铺，整张画桌成为难看的 `40×200` 细长矩形。

### 1.2 修复方案（已落地并通过 35 项单元测试）
- `geometry.ts` 显式输出 4 组 `backgroundSize`（`${minorSize}, ${minorSize}, ${majorSize}, ${majorSize}`）与 4 组 `backgroundPosition`。
- 若后续进一步追求原型里的轻盈点阵质感，可将 `.bp-grid` 改为 **3 层**（点阵 `radial-gradient` `24px × 24px` + 主竖/主横 `120px × 120px`）并让 `gridBackground()` 同步输出对应 3 组尺寸——**铁律：`background-image` 层数必须与 `backgroundSize` / `backgroundPosition` 项数严格相等**。

---

## 二、主界面其余 4 项视觉痛点与整改方案

### 2.1 清空左右边缘（极净双侧）
- **现行问题**：`V2Shell.tsx` 挂载的 `FloatingDialoguePanel`（左侧贴边 `46×46px` 实心大红块）与 `FloatingTeamBoard`（右侧贴边 `34×76px` 纯黑竖条）像旧式网页客服挂件，展开后变成尖角灰顶工具窗。
- **整改动作**：
  - 从 `V2Shell.tsx` 移除左右双悬浮件及其样式文件 `v2-floats.css`；
  - 左右两侧保持 **0 像素常驻控件**；
  - 内置智能体迁移至底部正中 `AgentCapsuleBar`（详见 [workspace-redesign/01-AGENT-CAPSULE-SPEC.md](../workspace-redesign/01-AGENT-CAPSULE-SPEC.md)）。

### 2.2 修复左上控件被 40px 拖拽带压死的 Bug
- **现行问题**：`v2-shell.css:27-37` 的 `.v2-titlebar-drag` 占 `top: 0; height: 40px; z-index: 61; app-region: drag`，而 `BlueprintDesk` 内部的 `.bp-titlebar` 只有 `z-index: 6` 且外观为 `5px` 硬方盒。
- **整改动作**：
  - 移除 `BlueprintDesk.tsx:563-597` 内部的 `.bp-titlebar`（以及多余的 `本机` 标签）；
  - 由 `V2Shell` 左上角统一挂载圆润的 `SpaceBoardSwitcher`（`z-index: 62; -webkit-app-region: no-drag; app-region: no-drag`），包含：`[ ● 空间 / 看板 ▾ ]`、`[ ⊞ 全景 ]`、`[ ＋ 建卡 ]`；
  - 缩放读数与「归位」按钮降噪收至画桌右下角极轻半透明小条（`opacity: 0.65`，hover 恢复 `1`），不再与左上标题挤成一团。

### 2.3 蓝图卡片去厚重化
- **现行问题**：`v2-blueprint.css:190-248` 在每张卡顶部压着 `6px` 实心粗条（`.bp-card-stripe`），卡角偏硬（`10px`），整体视觉重量过高。
- **整改动作**：
  - 将顶部 `6px` 实心黑条收细为 `3px` 柔和色标或转为卡片左上类型微点（保留五类卡的色彩区分但大幅降噪）；
  - 卡片圆角提升至 `12px`，背景使用 `var(--v2-surface)`，默认边框 `1px solid var(--v2-line)`，hover 时温和抬升 `var(--v2-card-shadow-lift)`；
  - 选中态用 `1px solid var(--v2-cinnabar)` + `0 0 0 2px var(--v2-cinnabar-bg)` 柔环表达，同步点亮与之相连的贝塞尔连线。

### 2.4 空白画桌印记态
- 将孤零零的 `点「+ 新建卡片」开始` 替换为居中微淡方印「空」+ 一行轻提示 `右键落卡，或在下方胶囊直接发令`，严格遵守零硬编码预填充原则。
