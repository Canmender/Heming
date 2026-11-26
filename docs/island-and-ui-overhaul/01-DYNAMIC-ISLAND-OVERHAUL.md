# 灵动岛与协同舱重构规格（Dynamic Island Overhaul）

> **目标文件**：
> - `packages/web/src/components/island/DynamicIslandHost.tsx`
> - `packages/web/src/components/island/DynamicIslandPill.tsx`
> - `packages/web/src/components/island/IslandCabin.tsx`
> - `packages/web/src/styles/v2-island-cabin.css`（及清理 `packages/web/src/index.css:3162-3580` 的 1.x 冷黑残留）
> - `packages/desktop/island.html`（修复变量提升导致的 `TypeError`）
>
> **代码示例**：[examples/DynamicIslandPill.example.tsx](examples/DynamicIslandPill.example.tsx) · [examples/IslandCabin.example.tsx](examples/IslandCabin.example.tsx) · [examples/v2-island-overhaul.css](examples/v2-island-overhaul.css)

---

## 一、现行代码视觉与交互病灶（已核实）

1. **色系割裂**：`packages/web/src/index.css:3171-3201` 仍保留 1.x 顶栏的冷灰黑变量（`--island-bg: #141517`、暗色 `#0b0c0e`、冷灰字 `#9aa0a8`），与 `v2-tokens.css` 暖宣纸 `#f2ece1` / 暖端砚 `#141311` 完全不融洽；且 `.island` 只有一条 `inset 0 1px 0` 内描边，**缺少外投影与背景磨砂**，悬浮感为零。
2. **静默态干瘪**：`DynamicIslandPill.tsx:14-34` + `index.css:3284-3297` 在无后台任务时只渲染 `84px × 26px` 的灰字小胶囊（`● 和鸣`），悬在 `56px` 高的锚点槽里显得突兀寒酸。
3. **展开舱臃肿且与胶囊断裂**：`IslandCabin.tsx:187-411` 把 6 大区块（席位负荷、待落印、撞车、外围 6 宫格、外部编辑器 3 组复制按钮、主题与动效）全部塞进一个 `560px` 实心黑盒里，且点开时顶部胶囊毫无呼应动效，形成“上小黑豆 + 下大黑盒”的上下断层。
4. **桌面悬浮岛运行时报错**：`packages/desktop/island.html:417,455` 存在 `var activity = activity();` 同名变量提升冲突，触发 `TypeError: activity is not a function`。

---

## 二、新版设计规范（对齐 Editorial Ink 3.5 原型）

### 2.1 材质与色彩统一
- **彻底停用 `index.css` 中的冷黑 `--island-*` 覆盖**：应用内灵动岛一律复用 `v2-tokens.css` 暖纸墨体系：
  - 浅色（宣纸）：`color-mix(in srgb, var(--v2-surface) 92%, transparent)` + `backdrop-filter: blur(20px)` + `1px solid var(--v2-line)` + `var(--v2-panel-shadow)`。
  - 深色（端砚）：同一套变量自动切换为暖端砚磨砂，不出现冷蓝灰 `#141517` / `#0b0c0e`。
  - 仅在需要强提示（待落印、撞车冲突、HITL 审批）时，用 `--v2-cinnabar` 状态灯与极淡光环点睛，不大面积铺红。

### 2.2 胶囊尺寸与双态内容（团队板 vs 个人板）
- **统一高度**：`36px`（点击热区仍通过 `::after` 保底 `≥ 40px`），圆角 `999px`，最小宽度 `200px`，居顶 `top: 10px`（与左上角 `32px` 双段胶囊视觉中心对齐）。
- **团队看板态（`space.kind === "team"`）**：
  - `[ 状态灯 ] [ 3 人在线 ] | [ 1 待印鉴 / 协同平稳 ] [ 头像叠层最多 3 枚 ]`
  - 有实时活动（如 HITL 审批、冲突雷达）时平滑扩宽并展示活动摘要；点击打开居中协同舱。
- **个人看板态（`space.kind === "personal"`）**：
  - `[ 黛青灯 ] [ 个人私密 ] | [ 云端已同步 · N 卡 ]`
  - **绝不显示团队人数、待落印或头像占位**，保持极度克制的专注感。

### 2.3 协同舱瘦身原则（`420px` 轻量居中舱）
将旧版 6 块大黑盒精简为「高频协同直达 + 低频配置收口」：

| 保留在协同舱内（高频） | 移出协同舱（归入二级模态浮窗） |
|---|---|
| 团队在线席位列表（点名字聚焦画桌卡片 + 轻催办） | 「外部编辑器接入」3 个复制按钮 → 统一留在「开放平台」浮窗 |
| 待落印列表（仅在数量 > 0 时渲染，避免空区块占位） | 冗余副标题与解释句（`点名字，画桌只亮他的卡`、`验收后同事务解锁下游` 等）→ 全部删除 |
| 撞车冲突项（仅在冲突 > 0 时渲染，支持一键分列） | 6 宫格大块按钮 → 收敛为底栏 4 枚单行轻按钮（`团队`、`模型`、`开放平台`、`设置`） |

### 2.4 动效与交互细节
- 胶囊处于打开态时加 `.v2-island-pill--open`（边框切换为 `--v2-line-strong` 并轻亮内影），下方协同舱以 `translateY(-8px) scale(0.96) → translateY(0) scale(1)`（`240ms var(--v2-ease)`）承接展开，视觉连贯无断层。
- 严格保证 `.v2-island-anchor` 与 `.v2-island-cabin-layer` 均通过 `left: 50%; transform: translateX(-50%)` 居中，不发生右侧偏移裁切。
- 同步修复 `packages/desktop/island.html` 中的 `var activity = activity();` 重命名冲突（改为 `var current = activity();`）。
