# 和鸣（Heming）UI 3.0 工程执行施工包（Agent Execution Pack）

> **基线版本**：和鸣 `d.414.4.198.14`（`D:\Heming` · Electron `^45.2.1` / Chromium 156 + React `19.3.1` + Tailwind CSS `4.3.3` + Zustand `^5.0.16` + Vitest `^5.0.5`）  
> **文档定位**：本文件是 `docs/UI/` 系列规范的**最终工程施工指令包**。经过协调者（Neon）对 `D:\Heming\docs\UI\01–03` 与 `D:\Heming\packages\web\src\` 的逐行代码审计与裁减拍板后，形成本文档。**任何接手 PR-1 ~ PR-4 的编程智能体，均以本文档为最高优先级施工准绳。**

---

## 第 1 节：Neon 终审定调与裁减决议（最高优先级约束）

在阅读或参考 `01-frontier-minimalist-ui-ux.md`、`02-motion-physics-and-microinteractions.md`、`03-heming-ui-upgrade-blueprint.md` 时，**以下 4 条 Neon 终审拍板决议拥有一票否决权与最高覆盖优先级**，此前文档中与之冲突的过度设计一律作废：

### 决议 1：砍掉静态 SVG `feTurbulence` 宣纸/端砚噪点肌理层
- **裁减内容**：废除 `01` 与 `README` 中提到的 `.ui-paper-grain` / SVG `<feTurbulence>` 全屏噪点叠加层。
- **保留与替代**：严守 `packages/web/src/lib/tokens.ts` 的「**三层平底色（Three Flat Grounds）**」原则，不在全屏叠滤镜（防止 Windows 125% / 150% DPI 缩放下字体边缘发脏及额外合成层开销）。高级质感完全依靠 **「暖调 OKLCH 色梯校准 + 1px 光学发丝描边 + 方向性顶部内高光 + 留白呼吸感」** 实现。

### 决议 2：砍掉 JS `useSmoothStream` 人为逐字缓冲
- **裁减内容**：废除 `02` 中设计的 `useSmoothStream` JS 逐字队列缓冲 Hook。
- **保留与替代**：避免人为引入 `50–120ms` 延迟及与 `MarkdownMessage.tsx` 现有的 `splitMarkdownBlocksFrom` 增量块切片渲染打架。改用 **「真实零延迟流式吞吐 + 新增块级 `140ms` 轻柔淡入 + 保留现有伪元素光标（`.markdown-body.is-streaming > :last-child::after` 与 `.ui-caret`）」**。

### 决议 3：全页切换不用全屏 `<ViewTransition>` 截屏合成
- **裁减内容**：废除 `02` 中在 `App.tsx` 主内容区使用全屏 `<ViewTransition>` / `document.startViewTransition()` 的方案（防止大列表或长对话下出现 1 帧白闪或阻塞用户输入）。
- **精确分工**：
  - **全页切换**（`App.tsx`）：改用可打断的 `110ms` 轻量交叉淡入位移（`opacity: 0 → 1` + `translateY(4px → 0)`，CSS `.ui-page-enter`）。
  - **WAAPI FLIP**：只留给 **页签指示条（`TabIndicator`）** 与 **灵动岛形变（`DynamicIsland`）**。
  - **`@starting-style` + `transition-behavior: allow-discrete`**：只留给 **弹窗（`Dialog`）与菜单浮层（`MenuPopover`）** 的有进有退进退场。
  - **`interpolate-size: allow-keywords`**：只留给 **思考块（`ReasoningBlock`）、工具分组（`ToolTraceGroup`）、`ComposerBanner` 与侧栏工作区分组** 的平滑折叠。

### 决议 4：双源同步与门禁红线（核验真实 `package.json` 脚本）
- **双源同步**：任何修改 `packages/web/src/index.css` 颜色或动效 Token 的 PR，必须同步更新 `packages/web/src/lib/tokens.ts`，并保持 `tokens.test.ts` 与 `designScales.test.ts` 全部现有回归守卫通过。
- **已核查 `D:\Heming\package.json` 真实脚本名**：
  - 根仓全量类型检查：`pnpm typecheck`（执行 `"pnpm -r build && pnpm -r typecheck"`；单包可用 `pnpm --filter @heming/web typecheck`，根目录 `-w` 执行 `pnpm -w typecheck` 亦可命中根脚本）
  - Web 单元测试：`pnpm --filter @heming/web test`（执行 `vitest run`）
  - 运行时设计审计：`pnpm design:audit`（执行 `node scripts/design-audit.mjs`；**注意脚本名带冒号 `design:audit`，不是 `design-audit`**，需本机 Chrome 与已构建的 `packages/server/dist`）

### 附：施工必避的静态回归守卫（`designScales.test.ts` & `tokens.test.ts`）
任何 PR 修改 `packages/web/src/` 下源码时，**必须**遵守以下既存单测约束，否则 CI 直接报红：
1. **禁止字号字面量**：`.ts`/`.tsx` 中严禁出现 `text-[Npx]`，必须使用 `@theme` 刻度类 `text-ui-xs | sm | md | base | block | lg | xl | h1 | body` 或 `text-num-sm | md | lg`。
2. **禁止裸毫秒类名**：`.ts`/`.tsx` 中严禁出现 `duration-100/150/160/200/280/300/500` 及 `duration-[NNNms]`，Tailwind 类名只允许 `duration-fast | base | slow`；3.0 新动效时长与 `linear()` 曲线写在 `index.css` 语义类或 `@theme` 中。
3. **保留既有基础 Token**：`index.css` 必须保留 `--text-ui-*`、`--text-num-*`、`--transition-duration-fast/base/slow`、`--ease-out-soft`、`--g-main/alt/dark`、`--c-border`、`--card-top-hi`；`tokens.ts` 必须保留 `GROUNDS`（`main: "#f7f6f2"`, `alt: "#efede7"`, `dark: "#141517"`）、`ACCENT`（`light: "#a63d2e"`, `dark: "#e0785f"`）、`HAIRLINE`、`MOTION`（`in > out > press`，`MOTION.ease` 含 `"0.8"` 且不含 `>1` 控制点）、`GEOMETRY`、`DESIGN_TOKENS` 原值，**新增 3.0 能力以扩展导出对象（如 `SUBTLE_TONES`、`SPRINGS_3`）的方式提供**。
4. **字重/行高/键帽守卫**：禁止新增 `font-bold`（全仓上限 ≤ 5 处）或 `leading-[...]` 或手写 `<kbd>`（统一用 `ui/Kbd.tsx`）。

---

## 第 2 节：完整可抄写示例代码（Code Recipes）

### 配方 1：`index.css` + `tokens.ts` 的 Editorial Ink 3.0 Token 完整代码

#### 1A. `packages/web/src/index.css` 增量与校准块

> **精确落点**：替换 `:root` 中 `--subtle-2/3/4`（约 L225–227）与 `[data-theme="dark"]` 中 `--subtle-2/3/4`（约 L382–384），并在 `:root` / `[data-theme="dark"]` 与 `@layer components` / 文件末尾补充以下 3.0 底座样式（保留原有 `--m-*`、`--transition-duration-*`、`--ease-out-soft` 不删）。

```css
/* ============================================================================
 * Editorial Ink 3.0 —— 暖调 OKLCH 校准 · 光学高光 · 原生阻尼底座
 * ========================================================================== */

:root {
  /* 1) 暖纸表面阶梯 OKLCH 校准（色相收归 H≈85°，彻底消灭冷灰块） */
  --subtle: #f7f6f2; /* ≈ oklch(0.971 0.006 85) 主纸底 */
  --subtle-2: oklch(0.958 0.006 85); /* ≈ #f3f1ec 次浅暖阶，替代原冷灰 #f7f7f7 */
  --subtle-3: oklch(0.941 0.007 85); /* ≈ #edeae2 选中/悬停暖阶，替代原冷灰 #f3f3f3 */
  --subtle-4: oklch(0.922 0.008 85); /* ≈ #e6e3da 按压/激活暖阶，替代原冷灰 #f0f0f0 */

  /* 2) 方向性顶部内高光（浅色暖卡纸压边，仅用于英雄浮层与 Composer 壳） */
  --card-top-hi: oklch(1 0 0 / 0.72);
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.72);

  /* 3) 三条阻尼谐振子解析 linear() 曲线（zero-bloat 原生弹簧，无超调或微收尾） */
  /* 临界阻尼 ζ=1.0（零回弹）：高频按钮/开关/页签滑块 */
  --ease-spring-snappy: linear(
    0, 0.012 3.2%, 0.048 6.5%, 0.19 13.5%, 0.415 21.5%, 0.642 30.5%,
    0.818 40.5%, 0.926 52%, 0.978 66%, 0.996 82%, 1
  );
  /* 临界偏稳 ζ=0.96（极微收尾 <0.3%）：弹窗/菜单进场与全页轻切 */
  --ease-spring-smooth: linear(
    0, 0.009 2.8%, 0.036 5.8%, 0.148 12%, 0.342 19.5%, 0.568 28%,
    0.764 37.5%, 0.902 48.5%, 0.974 61%, 0.998 76%, 1.003 88%, 1
  );
  /* 舒缓阻尼 ζ=0.92：灵动岛形变与折叠容器展开 */
  --ease-spring-gentle: linear(
    0, 0.008 2.6%, 0.031 5.4%, 0.128 11.2%, 0.304 18.2%, 0.518 26.4%,
    0.724 35.8%, 0.878 46.8%, 0.968 59.5%, 1.005 74%, 1.008 86%, 1
  );

  /* 4) Editorial Ink 3.0 语义时长档（与旧 --m-* 并存，新组件优先引用） */
  --dur-page-enter: 110ms;
  --dur-stream-fade: 140ms;
  --dur-popover-in: 180ms;
  --dur-popover-out: 130ms;
  --dur-collapse: 220ms;
  --dur-island-morph: 280ms;
}

[data-theme="dark"] {
  /* 端砚表面阶梯 OKLCH 校准（统一 H≈255° 微凉砚青，告别纯中性黑灰） */
  --subtle: #111214; /* ≈ oklch(0.181 0.006 255) */
  --subtle-2: oklch(0.222 0.007 255); /* ≈ #1a1c20 */
  --subtle-3: oklch(0.258 0.008 255); /* ≈ #22252b */
  --subtle-4: oklch(0.294 0.009 255); /* ≈ #2a2d34 */

  /* 暗色端砚微泽：1px 顶部方向性内高光（6% 冷白） */
  --card-top-hi: oklch(1 0 0 / 0.06);
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.07);
}

@layer base {
  /* 全局中英混排自动呼吸隙 + 禁伪粗体 + 标题平衡换行 */
  html {
    text-autospace: normal;
    font-synthesis-weight: none;
  }

  h1,
  h2,
  .ui-page-title,
  .ui-section-title {
    text-wrap: balance;
  }

  p,
  .markdown-body p,
  .markdown-body li {
    text-wrap: pretty;
  }
}

@layer components {
  /* ── 1) 光学顶部内高光修饰器（无滤镜、无渐变糊底） ─────────────────── */
  .ui-specular-rim {
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
  }
  .ui-specular-card {
    box-shadow: var(--shell-top-hi), 0 0 0 1px var(--c-border);
  }

  /* ── 2) 110ms 可打断全页切换入场（替代全屏 ViewTransition） ─────────── */
  .ui-page-enter {
    animation: ui-page-enter var(--dur-page-enter) var(--ease-spring-snappy) both;
  }
  @keyframes ui-page-enter {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* ── 3) 真实零延迟流式输出：新增块 140ms 轻柔淡入 + 保留伪元素光标 ─── */
  .markdown-body.is-streaming > :is(p, pre, blockquote, ul, ol, table, h1, h2, h3) {
    animation: ui-stream-block-in var(--dur-stream-fade) var(--ease-out-soft) both;
  }
  @keyframes ui-stream-block-in {
    from {
      opacity: 0.42;
    }
    to {
      opacity: 1;
    }
  }

  /* ── 4) @starting-style + allow-discrete 弹窗与浮层进退场 ───────────── */
  /* 配合条件挂载或 data-state="open" / [open] 使用，提供真实退场收缩 */
  .ui-dialog-backdrop {
    opacity: 1;
    transition:
      opacity var(--dur-popover-out) var(--ease-out-soft),
      display var(--dur-popover-out) allow-discrete,
      overlay var(--dur-popover-out) allow-discrete;
  }
  @starting-style {
    .ui-dialog-backdrop {
      opacity: 0;
    }
  }
  .ui-dialog-backdrop[data-closing="true"] {
    opacity: 0;
  }

  .ui-dialog-panel {
    opacity: 1;
    transform: translateY(0) scale(1);
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
    transition:
      opacity var(--dur-popover-in) var(--ease-spring-smooth),
      transform var(--dur-popover-in) var(--ease-spring-smooth);
  }
  @starting-style {
    .ui-dialog-panel {
      opacity: 0;
      transform: translateY(4px) scale(0.985);
    }
  }
  .ui-dialog-panel[data-closing="true"] {
    opacity: 0;
    transform: translateY(2px) scale(0.988);
    transition-duration: var(--dur-popover-out);
  }

  /* Origin-Aware 菜单浮层：up 向上弹出（Composer）贴底角生长；down 贴顶角生长 */
  .ui-popover-surface {
    opacity: 1;
    transform: translateY(0) scale(1);
    transform-origin: top left;
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
    transition:
      opacity var(--dur-popover-in) var(--ease-spring-snappy),
      transform var(--dur-popover-in) var(--ease-spring-snappy);
  }
  .ui-popover-surface[data-placement="up"] {
    transform-origin: bottom left;
  }
  .ui-popover-surface[data-placement="up"][data-align="end"] {
    transform-origin: bottom right;
  }
  .ui-popover-surface[data-placement="down"][data-align="end"] {
    transform-origin: top right;
  }
  @starting-style {
    .ui-popover-surface {
      opacity: 0;
      transform: translateY(-4px) scale(0.975);
    }
    .ui-popover-surface[data-placement="up"] {
      opacity: 0;
      transform: translateY(4px) scale(0.975);
    }
  }

  /* ── 5) interpolate-size: allow-keywords 零跳动折叠容器 ──────────────── */
  .ui-collapsible {
    interpolate-size: allow-keywords;
    overflow: clip;
    height: 0;
    opacity: 0;
    transition:
      height var(--dur-collapse) var(--ease-spring-smooth),
      opacity var(--dur-collapse) var(--ease-out-soft);
  }
  .ui-collapsible[data-open="true"] {
    height: auto;
    opacity: 1;
  }

  /* ── 6) 滚动顶栏发丝线渐显（纯 CSS scroll-driven，零 JS 监听） ───────── */
  .ui-scroll-hairline {
    border-bottom: 1px solid transparent;
    animation: ui-scroll-hairline-reveal linear both;
    animation-timeline: scroll(nearest block);
    animation-range: 0px 24px;
  }
  @keyframes ui-scroll-hairline-reveal {
    from {
      border-bottom-color: transparent;
    }
    to {
      border-bottom-color: var(--line-soft);
    }
  }
}

/* ── 7) prefers-reduced-motion 完整四级降级兜底 ─────────────────────────── */
@media (prefers-reduced-motion: reduce) {
  .ui-page-enter,
  .markdown-body.is-streaming > :is(p, pre, blockquote, ul, ol, table, h1, h2, h3) {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }

  .ui-dialog-backdrop,
  .ui-dialog-panel,
  .ui-popover-surface,
  .ui-collapsible,
  .ui-scroll-hairline {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }

  .ui-collapsible[data-open="true"] {
    height: auto !important;
    opacity: 1 !important;
  }
}
```

#### 1B. `packages/web/src/lib/tokens.ts` 同步增量代码

> **规则**：严禁修改 `GROUNDS`、`ACCENT`、`HAIRLINE`、`MOTION`、`GEOMETRY`、`DESIGN_TOKENS` 的既有字面量（保证 `tokens.test.ts` 全绿），在其末尾**追加**以下 Editorial Ink 3.0 镜像常量。

```ts
/**
 * Editorial Ink 3.0 表面阶梯与光学高光镜像（与 index.css 同源）。
 * 严守「三层平底色」，禁用静态噪点滤镜；高光只用于顶部 1px 方向性描边。
 */
export const SUBTLE_TONES_3 = {
  light: {
    subtle: "#f7f6f2",
    subtle2: "oklch(0.958 0.006 85)",
    subtle3: "oklch(0.941 0.007 85)",
    subtle4: "oklch(0.922 0.008 85)",
    topHighlight: "oklch(1 0 0 / 0.72)",
  },
  dark: {
    subtle: "#111214",
    subtle2: "oklch(0.222 0.007 255)",
    subtle3: "oklch(0.258 0.008 255)",
    subtle4: "oklch(0.294 0.009 255)",
    topHighlight: "oklch(1 0 0 / 0.06)",
  },
} as const;

/**
 * Editorial Ink Motion 3.0（解析阻尼曲线与精确节拍镜像）。
 * - 全页切换不用 <ViewTransition>，走 110ms 可打断轻切；
 * - 流式正文不用 JS 逐字缓冲，走 0ms 吞吐 + 140ms 块淡入。
 */
export const MOTION_3 = {
  duration: {
    pageEnterMs: 110,
    streamFadeMs: 140,
    popoverInMs: 180,
    popoverOutMs: 130,
    collapseMs: 220,
    islandMorphMs: 280,
  },
  easing: {
    springSnappy:
      "linear(0, 0.012 3.2%, 0.048 6.5%, 0.19 13.5%, 0.415 21.5%, 0.642 30.5%, 0.818 40.5%, 0.926 52%, 0.978 66%, 0.996 82%, 1)",
    springSmooth:
      "linear(0, 0.009 2.8%, 0.036 5.8%, 0.148 12%, 0.342 19.5%, 0.568 28%, 0.764 37.5%, 0.902 48.5%, 0.974 61%, 0.998 76%, 1.003 88%, 1)",
    springGentle:
      "linear(0, 0.008 2.6%, 0.031 5.4%, 0.128 11.2%, 0.304 18.2%, 0.518 26.4%, 0.724 35.8%, 0.878 46.8%, 0.968 59.5%, 1.005 74%, 1.008 86%, 1)",
  },
} as const;
```

---

### 配方 2：主对话区「顶部 `36px` 渐隐遮罩 + 一体化悬浮 Composer + `1.5px` 极简工具轨迹时间轴」

#### 2A. 主对话区 CSS（追加至 `packages/web/src/index.css` `@layer components`）

```css
/* ── 主对话区顶部 36px 渐隐遮罩（纯 CSS mask-image，严守平底色原则） ── */
.ui-chat-scroll-fade {
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0px,
    #000 36px,
    #000 calc(100% - 12px),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0px,
    #000 36px,
    #000 calc(100% - 12px),
    transparent 100%
  );
}

/* ── 一体化悬浮 Composer（对齐 --r-lg: 20px + 方向性内高光 + 极轻浮起） ─ */
.ui-composer-shell {
  border-radius: var(--r-lg);
  border: 1px solid var(--c-border);
  background-color: var(--surface);
  box-shadow: var(--shell-top-hi), var(--shadow-raised);
  transition:
    border-color var(--m-in) var(--ease-spring-snappy),
    box-shadow var(--m-in) var(--ease-spring-snappy);
}
[data-theme="dark"] .ui-composer-shell {
  background-color: var(--panel);
  border-color: color-mix(in oklab, var(--ink) 12%, transparent);
  box-shadow: var(--shell-top-hi), 0 8px 24px -12px rgb(0 0 0 / 0.55);
}

/* ── 1.5px 极简工具轨迹时间轴（去方框堆叠，保留单层语义展开） ─────────── */
.ui-tool-timeline {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
}
.ui-tool-timeline::before {
  content: "";
  position: absolute;
  left: 5px;
  top: 8px;
  bottom: 8px;
  width: 1.5px;
  border-radius: 1px;
  background-color: var(--line-soft);
}
.ui-tool-node {
  position: relative;
  border-radius: var(--r-sm);
  transition: background-color var(--m-out) var(--ease-out-soft);
}
.ui-tool-node > summary {
  list-style: none;
}
.ui-tool-node > summary::-webkit-details-marker {
  display: none;
}
.ui-tool-node[open] {
  background-color: color-mix(in oklab, var(--subtle-2) 72%, transparent);
}
.ui-tool-node__dot {
  position: absolute;
  left: -12px;
  top: 11px;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background-color: var(--muted);
  box-shadow: 0 0 0 2px var(--surface);
}
.ui-tool-node__dot[data-status="running"] {
  background-color: var(--heming-accent);
  animation: ui-tool-pulse 1.4s ease-in-out infinite;
}
.ui-tool-node__dot[data-status="ok"] {
  background-color: var(--success);
}
.ui-tool-node__dot[data-status="error"],
.ui-tool-node__dot[data-status="denied"] {
  background-color: var(--danger);
}
@keyframes ui-tool-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.85); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-tool-node__dot[data-status="running"] {
    animation: none !important;
  }
}
```

#### 2B. `ChatPageRuntime.tsx` 消息流与一体化悬浮 Composer 对齐示范（TSX 片段）

> **对齐真实结构**：保留 `data-testid="message-list"`、`.ui-chat-col`、`data-testid="composer-actions"`、`ui-composer-shell` 与所有现有 `aria-*` / `ref` / 回调，仅重构外层遮罩与动作条拼缝。

```tsx
{/* 1) 消息滚动区：叠加 .ui-chat-scroll-fade 实现顶部 36px 渐隐遮罩 */}
<div className="relative flex min-h-0 flex-1 flex-col">
  <div
    ref={scrollRef}
    data-testid="message-list"
    onScroll={onMessageScroll}
    onDragOver={onMessagesDragOver}
    onDrop={onMessagesDrop}
    className="ui-chat-scroll-fade flex-1 overflow-y-auto px-chat-gutter pb-6 pt-7"
  >
    <div className="ui-chat-col">
      {/* 原有窗口加载按钮 / contextFold / 消息列表 / 流式气泡保持不变 */}
    </div>
  </div>
  {/* 「新消息」回底浮标等绝对定位元素保留在此 relative 外层内 */}
</div>

{/* 2) 悬浮输入岛区：外边距加宽留白呼吸，内部拆除生硬 border-t 与错配圆角 */}
<div className="shrink-0 px-chat-gutter pb-4 pt-1">
  <div className="ui-chat-col space-y-1.5">
    {/* TodoPanel / TurnUndoBar / ResumeBar 仍严格放在 .ui-composer-shell 之外 */}
    <div className="ui-composer-shell">
      {/* 待发附件列表（如有） */}
      {/* 文本输入域 <textarea> 保持原逻辑 */}

      {/* 动作行：拆除 rounded-b-[24px] 与 border-t border-line-soft/70 bg-subtle/40，
          改为与外框 --r-lg (20px) 完全同心连续的极简底栏 */}
      <div
        data-testid="composer-actions"
        className="flex flex-wrap items-center gap-2 px-3 pb-2.5 pt-1"
      >
        {/* 左侧「+」附件/表情菜单（MenuPopover placement="up"） + 模式药丸 */}
        {/* 右侧模型切换 + 字数/上下文轻指示 + 主发送/停止键 */}
      </div>
    </div>
  </div>
</div>
```

#### 2C. `AgentStreamBubble.tsx` 中 `ToolTraceList` 的 `1.5px` 时间轴重构示范（TSX 片段）

> **对齐真实符号**：保留 `foldToolTraces`、`parseToolFailure`、`failureNextStep`、`argDiff`、`toolNameLabel`、`summarizeToolArgs`、`toolArgPath`、`data-testid="tool-trace-hidden"`、`data-testid="tool-trace-collapse"`、`data-testid="tool-failure-headline"`、`data-testid="tool-arg-summary"`，绝不破坏既有单测断言。

```tsx
<div className="ui-tool-timeline mt-1.5 max-h-[60vh] overflow-y-auto pr-1">
  {folded !== null && folded.hidden.length > 0 ? (
    <button
      type="button"
      className="ui-hit inline-flex shrink-0 items-center gap-1 self-start rounded-md px-2 py-1 text-left text-ui-sm text-muted transition-colors hover:bg-subtle-2 hover:text-ink"
      data-testid="tool-trace-hidden"
      onClick={() => setShowAllTraces(true)}
    >
      还有 {folded.hidden.length} 次工具调用已收起
      {folded.hiddenFailed > 0 ? `（其中 ${folded.hiddenFailed} 次出错）` : ""} · 展开
    </button>
  ) : null}
  {folded === null && fold ? (
    <button
      type="button"
      className="ui-hit shrink-0 self-start rounded-md px-2 py-1 text-ui-sm font-medium text-muted transition-colors hover:bg-subtle-2 hover:text-ink"
      data-testid="tool-trace-collapse"
      onClick={() => setShowAllTraces(false)}
    >
      收起早先的调用
    </button>
  ) : null}

  {shown.map((t) => {
    const failure =
      t.status === "error" || t.status === "denied" ? parseToolFailure(t.result) : null;
    const nextStep = failure === null ? null : failureNextStep(failure);
    const inlineDiff = t.status === "ok" ? argDiff(t.name, t.args) : null;
    const summaryText = failure ? failure.headline : summarizeToolArgs(t.name, t.args);
    const targetPath = onRevealPath ? toolArgPath(t.name, t.args) : null;

    return (
      <details key={t.id} className="ui-tool-node group/tool px-2 py-1">
        <span className="ui-tool-node__dot" data-status={t.status} aria-hidden="true" />
        <summary className="flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 text-ui-sm">
          <ChevronIcon
            width={12}
            height={12}
            aria-hidden="true"
            className="shrink-0 text-muted transition-transform duration-fast group-open/tool:rotate-90 motion-reduce:transition-none"
          />
          <span className="shrink-0 font-mono text-ui-sm text-ink" title={t.name}>
            {toolNameLabel(t.name)}
          </span>
          {summaryText ? (
            <span
              className={`min-w-0 flex-1 truncate text-ui-sm ${failure ? "text-danger" : "text-muted"}`}
              data-testid={failure ? "tool-failure-headline" : "tool-arg-summary"}
              title={failure ? t.result || undefined : t.args || "{}"}
            >
              {summaryText}
            </span>
          ) : (
            <span className="flex-1" />
          )}
          <span className="shrink-0 text-ui-xs tabular-nums text-muted">
            {statusLabel(t.status)}
          </span>
          {targetPath !== null ? (
            <button
              type="button"
              className="ui-hit inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-ui-xs text-muted opacity-0 transition-opacity duration-fast group-hover/tool:opacity-100 focus-visible:opacity-100 hover:bg-subtle-3 hover:text-ink"
              aria-label={`在文件夹里定位 ${targetPath.split("/").pop() ?? targetPath}`}
              onClick={(event) => {
                event.preventDefault();
                onRevealPath?.(targetPath);
              }}
            >
              <FolderOpenIcon width={12} height={12} aria-hidden="true" />
            </button>
          ) : null}
        </summary>
        {/* 展开详情区：保留 inlineDiff、参数 <pre>、ToolResultText 与 nextStep */}
      </details>
    );
  })}
</div>
```

---

### 配方 3：零重依赖可复用微交互组件完整 TS/TSX 代码

#### 3A. `packages/web/src/lib/motion/useFlipMorph.ts`（可打断 WAAPI FLIP Hook）

```ts
import { useLayoutEffect, useRef, type RefObject } from "react";

export interface FlipMorphOptions {
  /** 动画时长（ms），默认 280ms 对齐 --dur-island-morph。 */
  durationMs?: number;
  /** CSS easing 字符串，默认解析阻尼曲线。 */
  easing?: string;
  /** 是否允许同时补间圆角（如灵动岛胶囊展开为卡片时）。 */
  morphRadius?: boolean;
  /** 禁用动效时直接跳过 WAAPI。 */
  disabled?: boolean;
}

const DEFAULT_EASING =
  "linear(0, 0.008 2.6%, 0.031 5.4%, 0.128 11.2%, 0.304 18.2%, 0.518 26.4%, 0.724 35.8%, 0.878 46.8%, 0.968 59.5%, 1.005 74%, 1.008 86%, 1)";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 可打断的 WAAPI FLIP 形变 Hook。
 *
 * 适用范围（Neon 决议 3）：仅用于页签指示条滑动与灵动岛尺寸/位置形变。
 * 每次依赖 key 变化前采样 First 矩形，提交后采样 Last 矩形，取消前序进行中的
 * Animation 后执行 Invert -> Play，只触及 transform/borderRadius 合成层属性。
 */
export function useFlipMorph<T extends HTMLElement>(
  ref: RefObject<T | null>,
  morphKey: string | number,
  options: FlipMorphOptions = {},
): void {
  const {
    durationMs = 280,
    easing = DEFAULT_EASING,
    morphRadius = false,
    disabled = false,
  } = options;

  const prevRectRef = useRef<{ rect: DOMRect; radius: string } | null>(null);
  const prevKeyRef = useRef<string | number>(morphKey);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const currentRect = el.getBoundingClientRect();
    const currentRadius = getComputedStyle(el).borderRadius;

    // 首次挂载只记录基准，不播放入场形变
    if (prevRectRef.current === null) {
      prevRectRef.current = { rect: currentRect, radius: currentRadius };
      prevKeyRef.current = morphKey;
      return;
    }

    const first = prevRectRef.current;
    const keyChanged = prevKeyRef.current !== morphKey;
    prevRectRef.current = { rect: currentRect, radius: currentRadius };
    prevKeyRef.current = morphKey;

    if (!keyChanged || disabled || prefersReducedMotion()) return;
    if (first.rect.width === 0 || currentRect.width === 0) return;

    const dx = first.rect.left - currentRect.left;
    const dy = first.rect.top - currentRect.top;
    const sx = first.rect.width / currentRect.width;
    const sy = first.rect.height / currentRect.height;

    // 几何无实质变化时跳过动画，防止无效重绘
    if (
      Math.abs(dx) < 0.5 &&
      Math.abs(dy) < 0.5 &&
      Math.abs(sx - 1) < 0.005 &&
      Math.abs(sy - 1) < 0.005
    ) {
      return;
    }

    // 关键：立即取消仍在运行的旧 WAAPI 动画，实现零卡顿打断
    for (const anim of el.getAnimations()) {
      anim.cancel();
    }

    if (typeof el.animate !== "function") return;

    const fromFrame: Keyframe = {
      transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
      transformOrigin: "top left",
      ...(morphRadius ? { borderRadius: first.radius } : {}),
    };
    const toFrame: Keyframe = {
      transform: "translate(0px, 0px) scale(1, 1)",
      transformOrigin: "top left",
      ...(morphRadius ? { borderRadius: currentRadius } : {}),
    };

    const anim = el.animate([fromFrame, toFrame], {
      duration: durationMs,
      easing,
      fill: "none",
    });

    return () => {
      anim.cancel();
    };
  }, [ref, morphKey, durationMs, easing, morphRadius, disabled]);
}
```

#### 3B. `packages/web/src/components/ui/RollingNumber.tsx`（`tabular-nums` 位级滚动数字）

```tsx
import { useMemo } from "react";

export interface RollingNumberProps {
  /** 要展示的整数或已格式化数字值（如 1280）。 */
  value: number;
  /** 可选千分位格式开关，默认 true。 */
  grouping?: boolean;
  /** 附加单位或后缀（不参与位滚，保持稳定基线）。 */
  suffix?: string;
  className?: string;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * 位级丝滑滚动数字（Editorial Ink 3.0）。
 *
 * - 全程锁定 `tabular-nums` 等宽数字，CLS = 0（位宽不变、不挤压相邻文字）；
 * - 视觉槽标记 `aria-hidden="true"`，完整数值走 `sr-only` 供读屏一次性念出，
 *   避免读屏把每位 0–9 轨道逐个读出；
 * - 遵守 `prefers-reduced-motion: reduce`：CSS 中关闭轨道 transition，瞬时切值。
 */
export function RollingNumber({
  value,
  grouping = true,
  suffix = "",
  className = "",
}: RollingNumberProps) {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = useMemo(
    () => (grouping ? safe.toLocaleString("en-US") : String(safe)),
    [safe, grouping],
  );
  const chars = useMemo(() => formatted.split(""), [formatted]);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`.trim()}>
      <span className="sr-only">
        {formatted}
        {suffix}
      </span>
      <span aria-hidden="true" className="inline-flex items-baseline overflow-hidden leading-none">
        {chars.map((ch, idx) => {
          const digit = ch >= "0" && ch <= "9" ? Number(ch) : null;
          if (digit === null) {
            return (
              <span key={`sep-${chars.length - idx}`} className="inline-block">
                {ch}
              </span>
            );
          }
          return (
            <span
              key={`pos-${chars.length - idx}`}
              className="relative inline-block h-[1em] overflow-hidden align-baseline"
            >
              <span
                className="flex flex-col transition-transform duration-base motion-reduce:transition-none"
                style={{
                  transform: `translateY(-${digit * 10}%)`,
                  transitionTimingFunction: "var(--ease-spring-snappy)",
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1em] leading-none">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
        {suffix ? <span className="ml-0.5">{suffix}</span> : null}
      </span>
    </span>
  );
}
```

---

### 配方 4：应用内顶栏居中灵动岛最小可用骨架代码（对齐 `docs/levelup/03-dynamic-island-design.md`）

#### 4A. `packages/web/src/store/island.ts`

```ts
import { create } from "zustand";
import type { HitlCall } from "../lib/hitl/types.js";

/** 四态呈现模式（严格对齐 docs/levelup/03-dynamic-island-design.md §7.2）。 */
export type IslandPresentation = "dormant" | "minimal" | "compact" | "expanded";

/** 仲裁优先级：数字越小优先级越高（P0 不可压制）。 */
export type IslandPriority = 0 | 1 | 2 | 3 | 4;

export type IslandActivity =
  | {
      id: string;
      kind: "hitl";
      priority: 0;
      updatedAt: number;
      persistent: true;
      requestId: string;
      agentName: string;
      conversationId: string;
      conversationLabel: string;
      calls: HitlCall[];
    }
  | {
      id: string;
      kind: "team";
      priority: 1;
      updatedAt: number;
      ttlMs: number;
      taskId: string;
      title: string;
      summary?: string;
    }
  | {
      id: string;
      kind: "turn-progress";
      priority: 2;
      updatedAt: number;
      persistent: true;
      conversationId: string;
      conversationLabel: string;
      round: number;
      toolName: string | null;
      subagentRunningCount: number;
    }
  | {
      id: string;
      kind: "turn-undo";
      priority: 3;
      updatedAt: number;
      ttlMs: number;
      conversationId: string;
      fileCount: number;
    }
  | {
      id: string;
      kind: "context-warn";
      priority: 3;
      updatedAt: number;
      ttlMs: number;
      conversationId: string;
      ratio: number;
    };

export interface IslandStoreState {
  activities: Record<string, IslandActivity>;
  expanded: boolean;
  minimal: boolean;
  upsertActivity: (activity: IslandActivity) => void;
  removeActivity: (id: string) => void;
  pruneExpired: (now?: number) => void;
  setExpanded: (expanded: boolean) => void;
  toggleExpanded: () => void;
  setMinimal: (minimal: boolean) => void;
}

/** 确定性仲裁器：按 priority 升序、同级按 updatedAt 降序选出主槽活动。 */
export function selectActiveIslandActivity(
  activities: Record<string, IslandActivity>,
): IslandActivity | null {
  const list = Object.values(activities);
  if (list.length === 0) return null;
  list.sort((a, b) => a.priority - b.priority || b.updatedAt - a.updatedAt);
  return list[0] ?? null;
}

/** 根据当前主活动与开关，推导出四态之一。 */
export function deriveIslandPresentation(
  state: Pick<IslandStoreState, "activities" | "expanded" | "minimal">,
): IslandPresentation {
  const active = selectActiveIslandActivity(state.activities);
  if (!active) return "dormant";
  if (state.expanded) return "expanded";
  if (state.minimal && active.priority > 0) return "minimal";
  return "compact";
}

export const useIslandStore = create<IslandStoreState>((set) => ({
  activities: {},
  expanded: false,
  minimal: false,
  upsertActivity: (activity) =>
    set((s) => ({
      activities: { ...s.activities, [activity.id]: activity },
      // P0 安全审批到来时自动唤醒（不再停留在 minimal）
      ...(activity.priority === 0 ? { minimal: false } : {}),
    })),
  removeActivity: (id) =>
    set((s) => {
      if (!(id in s.activities)) return s;
      const next = { ...s.activities };
      delete next[id];
      const hasAny = Object.keys(next).length > 0;
      return { activities: next, expanded: hasAny ? s.expanded : false };
    }),
  pruneExpired: (now = Date.now()) =>
    set((s) => {
      let changed = false;
      const next: Record<string, IslandActivity> = {};
      for (const [id, item] of Object.entries(s.activities)) {
        if ("ttlMs" in item && now - item.updatedAt >= item.ttlMs) {
          changed = true;
          continue;
        }
        next[id] = item;
      }
      if (!changed) return s;
      return {
        activities: next,
        expanded: Object.keys(next).length > 0 ? s.expanded : false,
      };
    }),
  setExpanded: (expanded) => set({ expanded }),
  toggleExpanded: () => set((s) => ({ expanded: !s.expanded, minimal: false })),
  setMinimal: (minimal) => set({ minimal, expanded: false }),
}));
```

#### 4B. `packages/web/src/components/island/island.css`（并在 `index.css` 末尾 `@import "./components/island/island.css";`）

```css
/* ============================================================================
 * Heming Dynamic Island（松烟墨反相地面 + 朱砂轻脉 + 40px 顶栏 28px 嵌合）
 * ========================================================================== */

.ui-island-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  z-index: 40;
}

.ui-island-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background-color: var(--g-dark);
  color: var(--on-ground-inverse);
  border: 1px solid color-mix(in oklab, var(--on-ground-inverse) 12%, transparent);
  box-shadow:
    inset 0 1px 0 oklch(1 0 0 / 0.08),
    0 2px 8px rgb(0 0 0 / 0.14);
  font-size: var(--text-ui-xs);
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color var(--m-in) var(--ease-out-soft),
    border-color var(--m-in) var(--ease-out-soft);
}

[data-theme="dark"] .ui-island-pill {
  background-color: var(--g-dark);
  border-color: color-mix(in oklab, var(--on-ground-inverse) 14%, transparent);
}

.ui-island-pill[data-presentation="dormant"] {
  padding: 0 9px;
  gap: 6px;
  opacity: 0.72;
}
.ui-island-pill[data-presentation="dormant"]:hover {
  opacity: 1;
}

.ui-island-pill[data-presentation="minimal"] {
  width: 28px;
  padding: 0;
  justify-content: center;
}

/* 朱砂轻脉指示点（使用暗底提亮朱砂 #e0785f 确保在松烟墨上对比度达标） */
.ui-island-pulse {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;
  background-color: #e0785f;
}
.ui-island-pulse[data-active="true"] {
  animation: ui-island-breathe 2.4s ease-in-out infinite;
}
.ui-island-pulse[data-urgent="true"] {
  background-color: #ff8a80;
  animation: ui-island-breathe 1.2s ease-in-out infinite;
}

@keyframes ui-island-breathe {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.82);
  }
}

/* 展开卡：从 28px 胶囊居中向下展开，严守松烟墨地面 + 顶部 1px 内高光 */
.ui-island-card {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%) translateY(0) scale(1);
  transform-origin: top center;
  width: min(380px, 92vw);
  border-radius: var(--r-md);
  background-color: var(--g-dark);
  color: var(--on-ground-inverse);
  border: 1px solid color-mix(in oklab, var(--on-ground-inverse) 14%, transparent);
  box-shadow:
    inset 0 1px 0 oklch(1 0 0 / 0.08),
    0 14px 32px -8px rgb(0 0 0 / 0.45);
  padding: 12px;
  opacity: 1;
  transition:
    opacity var(--dur-popover-in) var(--ease-spring-smooth),
    transform var(--dur-popover-in) var(--ease-spring-smooth);
}

@starting-style {
  .ui-island-card {
    opacity: 0;
    transform: translateX(-50%) translateY(-4px) scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-island-pulse[data-active="true"],
  .ui-island-pulse[data-urgent="true"] {
    animation: none !important;
  }
  .ui-island-card {
    transition: none !important;
  }
}
```

#### 4C. `packages/web/src/components/island/DynamicIsland.tsx`

```tsx
import { useEffect, useRef } from "react";
import {
  deriveIslandPresentation,
  selectActiveIslandActivity,
  useIslandStore,
  type IslandActivity,
} from "../../store/island.js";
import { useFlipMorph } from "../../lib/motion/useFlipMorph.js";
import { FOCUS_RING_TIGHT } from "../../lib/a11y/focus.js";

function summaryOf(activity: IslandActivity | null): string {
  if (!activity) return "就绪";
  switch (activity.kind) {
    case "hitl":
      return `待审批 · ${activity.calls.length} 项调用`;
    case "team":
      return `团队 · ${activity.title}`;
    case "turn-progress":
      return activity.toolName
        ? `第 ${activity.round} 轮 · ${activity.toolName}`
        : `第 ${activity.round} 轮思考中`;
    case "turn-undo":
      return `本轮改动 ${activity.fileCount} 个文件`;
    case "context-warn":
      return `上下文已用 ${Math.round(activity.ratio * 100)}%`;
  }
}

export interface DynamicIslandProps {
  /** P0 HITL 审批快速跳回/打开审批窗回调 */
  onOpenHitl?: (requestId: string) => void;
  /** 点击活动跳转到对应会话 */
  onOpenConversation?: (conversationId: string) => void;
  /** 一键 /compact 上下文压缩 */
  onCompactContext?: (conversationId: string) => void;
  /** 一键撤回本轮修改 */
  onUndoTurn?: (conversationId: string) => void;
}

/**
 * 应用内顶栏居中灵动岛（形态 A）。
 *
 * 嵌合在 `TopBar.tsx` 40px（h-10）中央槽位中，自身高 28px，外层必须带 `.app-no-drag`，
 * 避免 Electron 桌面壳 `-webkit-app-region: drag` 吞掉点击事件。
 */
export function DynamicIsland({
  onOpenHitl,
  onOpenConversation,
  onCompactContext,
  onUndoTurn,
}: DynamicIslandProps) {
  const activities = useIslandStore((s) => s.activities);
  const expanded = useIslandStore((s) => s.expanded);
  const minimal = useIslandStore((s) => s.minimal);
  const toggleExpanded = useIslandStore((s) => s.toggleExpanded);
  const setExpanded = useIslandStore((s) => s.setExpanded);
  const setMinimal = useIslandStore((s) => s.setMinimal);
  const pruneExpired = useIslandStore((s) => s.pruneExpired);

  const active = selectActiveIslandActivity(activities);
  const presentation = deriveIslandPresentation({ activities, expanded, minimal });
  const containerRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);

  // WAAPI FLIP 形变：状态与活动种类切换时平滑过渡宽度与胶囊轮廓
  useFlipMorph(pillRef, `${presentation}:${active?.id ?? "none"}`, {
    durationMs: 280,
    morphRadius: true,
  });

  // 定时清理 TTL 到期的 P1/P3 瞬态活动
  useEffect(() => {
    const timer = window.setInterval(() => pruneExpired(), 1000);
    return () => window.clearInterval(timer);
  }, [pruneExpired]);

  // Esc 与点击外部自动收起 Expanded 态
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [expanded, setExpanded]);

  const urgent = active?.priority === 0;
  const label = summaryOf(active);

  return (
    <div
      ref={containerRef}
      data-testid="dynamic-island"
      className="app-no-drag ui-island-anchor"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {active ? `灵动岛状态：${label}` : ""}
      </span>

      <button
        ref={pillRef}
        type="button"
        data-presentation={presentation}
        aria-expanded={expanded}
        aria-label={active ? `灵动岛：${label}` : "和鸣中枢：就绪"}
        onClick={() => {
          if (presentation === "dormant") return;
          toggleExpanded();
        }}
        className={`ui-island-pill ${FOCUS_RING_TIGHT}`}
      >
        <span
          className="ui-island-pulse"
          data-active={active !== null}
          data-urgent={urgent}
          aria-hidden="true"
        />
        {presentation !== "minimal" ? (
          <span className="max-w-[200px] truncate tabular-nums">{label}</span>
        ) : null}
      </button>

      {expanded && active ? (
        <div
          role="region"
          aria-label="灵动岛详情"
          className="ui-island-card text-ui-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-medium text-white">{label}</div>
              <p className="mt-0.5 truncate text-ui-xs text-white/70">
                {"conversationLabel" in active ? active.conversationLabel : active.summary ?? "全局调度"}
              </p>
            </div>
            {active.priority > 0 ? (
              <button
                type="button"
                onClick={() => setMinimal(true)}
                className="rounded-md px-1.5 py-0.5 text-ui-xs text-white/60 hover:bg-white/10 hover:text-white"
              >
                收成微点
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {active.kind === "hitl" && onOpenHitl ? (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onOpenHitl(active.requestId);
                }}
                className="rounded-md bg-[#e0785f] px-2.5 py-1 text-ui-xs font-medium text-[#111214] hover:opacity-90"
              >
                立即裁决
              </button>
            ) : null}
            {active.kind === "context-warn" && onCompactContext ? (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onCompactContext(active.conversationId);
                }}
                className="rounded-md bg-white/15 px-2.5 py-1 text-ui-xs text-white hover:bg-white/25"
              >
                压缩上下文
              </button>
            ) : null}
            {active.kind === "turn-undo" && onUndoTurn ? (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onUndoTurn(active.conversationId);
                }}
                className="rounded-md bg-white/15 px-2.5 py-1 text-ui-xs text-white hover:bg-white/25"
              >
                撤回改动
              </button>
            ) : null}
            {"conversationId" in active && onOpenConversation ? (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onOpenConversation(active.conversationId);
                }}
                className="rounded-md bg-white/10 px-2.5 py-1 text-ui-xs text-white/90 hover:bg-white/20"
              >
                打开会话
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
```

---

## 第 3 节：四阶段 PR 拆解施工方案（PR-1 / PR-2 / PR-3 / PR-4）

### PR-1：Token 色阶校准 + Motion 3.0 动效底座 + 浮层与切页微修
- **目标**：在不改变页面业务结构的前提下，消除浅/暗暖冷灰混杂脏感、落地 `linear()` 阻尼弹簧曲线、建立 `@starting-style` 弹窗退场、`interpolate-size` 折叠底座、`110ms` 轻切页与 `text-autospace` 全局排版微雕，并完成 `index.css` 与 `tokens.ts` 双源同步。
- **涉及真实文件**：
  - `packages/web/src/index.css`
  - `packages/web/src/lib/tokens.ts`
  - `packages/web/src/lib/tokens.test.ts`（仅补充 3.0 导出断言，不得削弱原断言）
  - `packages/web/src/components/ui/Dialog.tsx`
  - `packages/web/src/components/ui/MenuPopover.tsx`
  - `packages/web/src/App.tsx`（仅主视图外层容器增加 `key={currentPage}` + `.ui-page-enter`，严禁使用 `<ViewTransition>`）
- **严禁触碰红线**：
  1. **严禁**加入 `.ui-paper-grain` 或任何 SVG `<feTurbulence>` 滤镜（Neon 决议 1）。
  2. **严禁**在 `App.tsx` 中引入 `<ViewTransition>` 或 `document.startViewTransition`（Neon 决议 3）。
  3. **严禁**删除或修改 `index.css` 中 `@theme` 既有 `--text-ui-*`、`--text-num-*`、`--transition-duration-*`、`--ease-out-soft`，及 `tokens.ts` 中 `GROUNDS`/`ACCENT`/`HAIRLINE`/`MOTION`/`DESIGN_TOKENS` 原值（防 `designScales.test.ts` 与 `tokens.test.ts` 失败）。
  4. **严禁**修改 `Dialog.tsx` 的 `role="dialog"`、`aria-label`、`useModalA11y` 焦点陷阱与 `Esc` 逻辑。
- **具体改法**：
  1. 按「配方 1A」更新 `index.css` 的 `--subtle-2/3/4`（浅纸 `H=85°`、端砚 `H=255°`）、新增 `--shell-top-hi`、`3` 条 `linear()` 曲线、`.ui-page-enter`、`@starting-style` 弹窗/浮层规则、`.ui-collapsible`、`text-autospace: normal` 与完整 `prefers-reduced-motion` 兜底。
  2. 按「配方 1B」在 `tokens.ts` 末尾导出 `SUBTLE_TONES_3` 与 `MOTION_3`，并在 `tokens.test.ts` 补充验证。
  3. `Dialog.tsx`：外层遮罩与内层面板分别应用 `.ui-dialog-backdrop` 与 `.ui-dialog-panel`（保留原 `SIZE_CLASS` 与 `aria-*`）。
  4. `MenuPopover.tsx`：面板追加 `.ui-popover-surface` 与 `data-placement={placement}`、`data-align={align}`，确保向上弹出菜单的 `transform-origin` 贴合底部触发锚点。
  5. `App.tsx`：在 `<Suspense fallback={<PageFallback />}>{view}</Suspense>` 的包裹容器上（约 L618）挂载 `<div key={currentPage} className="ui-page-enter h-full min-h-0 w-full">`。
- **验收命令**：
  ```powershell
  pnpm typecheck
  pnpm --filter @heming/web test
  pnpm design:audit
  ```

---

### PR-2：主对话区高级化改造（悬浮 Composer + 36px 遮罩 + 1.5px 工具时间轴 + 侧栏去噪）
- **目标**：消除对话流与输入区硬截断，统一 Composer 内外圆角，升级工具轨迹为 `1.5px` 极简时间轴，启用真实零延迟流式块淡入与平滑思考折叠，并大幅降噪侧栏与编排栏。
- **涉及真实文件**：
  - `packages/web/src/index.css`（合入「配方 2A」及 `.markdown-body.is-streaming` 块淡入规则）
  - `packages/web/src/components/chat/ChatPageRuntime.tsx`
  - `packages/web/src/components/AgentStreamBubble.tsx`
  - `packages/web/src/components/chat/OrchestrationBar.tsx`
  - `packages/web/src/components/chat/ComposerBanner.tsx`
  - `packages/web/src/components/assistant/ConversationRail.tsx`（**注意真实路径在 `components/assistant/` 下**）
  - `packages/web/src/lib/motion/useFlipMorph.ts` 与 `packages/web/src/components/ui/RollingNumber.tsx`（按「配方 3」新增）
  - `packages/web/src/components/ui/TabIndicator.tsx`（可选升级使用 `useFlipMorph` 或保留 CSS FLIP，确保无回归）
- **严禁触碰红线**：
  1. **严禁**引入任何 JS 逐字缓冲 `useSmoothStream`（Neon 决议 2）。
  2. **严禁**破坏 `.markdown-body.is-streaming > :last-child::after` 与 `.ui-caret` 流式伪元素光标。
  3. **严禁**删除 `AgentStreamBubble.tsx`、`ChatPageRuntime.tsx`、`ConversationRail.tsx`、`OrchestrationBar.tsx` 中的任何 `data-testid`、`aria-label`、`aria-expanded` 与按钮交互语义（例如 `ComposerBanner` 的 `testId`、`tool-trace-hidden`、`tool-failure-headline`、`conv-row-time`）。
  4. **严禁**在 `.tsx` 中写 `text-[Npx]`、`duration-100..500` 或 `duration-[NNNms]`。
- **具体改法**：
  1. `ChatPageRuntime.tsx`：为 `data-testid="message-list"` 添加 `.ui-chat-scroll-fade`（顶部 `36px` 渐隐遮罩）；拆除 `data-testid="composer-actions"` 的 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`，改用「配方 2B」一体化悬浮岛留白。
  2. `AgentStreamBubble.tsx`：`ToolTraceList` 按「配方 2C」升级为 `.ui-tool-timeline` 1.5px 时间轴；`ReasoningBlock` 与 `ToolTraceGroup` 的展开体改用 `.ui-collapsible` + `data-open={open}`（或保持条件渲染并配合 `interpolate-size` 容器过渡，确保流式结束自动收起时不整屏瞬跳）。
  3. `OrchestrationBar.tsx`：当 `toolsCount === 0` 且 `tasksCount === 0` 时隐藏静态 0 值胶囊（或仅在有值/进行中展示，非 0 数字接入 `<RollingNumber>`；若 `OrchestrationBar.test.tsx` 显式断言了 `0 个工具调用` 文本，则保留读屏 `sr-only` 或 `data-chip` 状态，**改动前必须先核对 `OrchestrationBar.test.tsx` 用例**）。
  4. `ConversationRail.tsx`：栏头「新对话」按钮从高饱和 `variant="primary"` 降为精致轮廓抬升键（或低噪次级主动作，把全屏 `< 3%` 朱砂预算让给主对话发送键与活动态）；会话行平时仅显 `conv-row-time`，悬停时时间淡出、原位交叉淡入 `⋯`（`CLS = 0`）；工作区分组折叠引入 `.ui-collapsible` 过渡。
- **验收命令**：
  ```powershell
  pnpm typecheck
  pnpm --filter @heming/web test
  pnpm design:audit
  ```

---

### PR-3：团队看板 / 首页 / 命令面板 / HITL 审批流精致化
- **目标**：把「Quiet Chrome + 光学发丝 + 3px 危险竖条 + 静默去噪」扩展至高频协作与安全关键路径页面，全部数字指标锁定 `tabular-nums` / `<RollingNumber>`。
- **涉及真实文件**：
  - `packages/web/src/components/ToolApprovalModal.tsx`
  - `packages/web/src/components/CommandPalette.tsx`
  - `packages/web/src/components/HomePage.tsx`（及 `components/ui/Stat.tsx`）
  - `packages/web/src/components/team/TeamTaskBoard.tsx`
- **严禁触碰红线**：
  1. **严禁**改动 `ToolApprovalModal.tsx` 的无原型勾选映射（`Object.create(null)`）、默认全不勾、默认焦点落「全部拒绝（`denyRef`）」以及 `isFileWriteTool` 按钮隐藏安全逻辑。
  2. **严禁**违反 `designScales.test.ts` 中 `UPG-TEAM-DESIGN-001/002/003` 与 `UPG-TEAM-MOTION-001/002/003` 的静态源码检查（如 `border-l-2 border-line pl-3`、`ui-panel-enter`、`ui-spin`、`variant="inline"` 等既有断言计数器）。
  3. **严禁**在团队页使用 `/40` `/50` `/60` `/70` 半透明洗色地面。
- **具体改法**：
  1. `ToolApprovalModal.tsx`（约 L230–234）：危险操作卡片（`call.risk === "danger"`）不再整卡铺大面积 `bg-danger-soft`，改为干净表面 `bg-surface border-line` + **左侧 `3px` 危险竖条**（`border-l-[3px] border-l-danger`）+ 清晰等宽 Diff 视窗，降低视觉恐慌同时提高行内 Diff 对比度。
  2. `CommandPalette.tsx`：外层容器补充 `.ui-dialog-panel`（顶部 1px 内高光 + `@starting-style`）；输入区底线从生硬 `border-line-strong` 收敛为 `border-line-soft`；选中行（`aria-selected="true"`）在 `bg-subtle-3` 基础上增加左侧 `2px` 朱砂焦点锚点竖条（`border-l-2 border-l-accent`）；快捷键 `<Kbd>` 保持统一 Raycast 键帽质感。
  3. `HomePage.tsx` & `Stat.tsx`：核心统计数字接入 `<RollingNumber>`，卡片使用 `.ui-specular-card`（静态发丝描边 + 顶部 1px 方向性内高光），顶部滚动区支持 `.ui-scroll-hairline`。
  4. `TeamTaskBoard.tsx`：清理列头冗余副标题视觉噪音（仅在 hover 或空列时轻量提示，保留 `aria` 与读屏文案），强化基线对齐与任务卡悬停轻抬升，严格守住 `designScales.test.ts` 中 `TeamTaskBoard` 全部静态断言。
- **验收命令**：
  ```powershell
  pnpm typecheck
  pnpm --filter @heming/web test
  pnpm design:audit
  ```

---

### PR-4：应用内顶栏灵动岛 MVP 落地（衔接 `docs/levelup/03-dynamic-island-design.md`）
- **目标**：在 `40px` 常驻 `TopBar` 正中无痛嵌入 `28px` 应用内灵动岛（形态 A），接入真实运行时状态（HITL P0、团队高优 P1、会话轮次/工具进度 P2、撤回/上下文告警 P3），实现四态切换与零卡顿 WAAPI FLIP 形变。
- **涉及真实文件**：
  - `packages/web/src/store/island.ts`（按「配方 4A」新增，可扩展接入 `docs/levelup/03` 完整字段）
  - `packages/web/src/store/island.test.ts`（新增仲裁器与四态派生单元测试）
  - `packages/web/src/components/island/island.css`（按「配方 4B」新增，并在 `index.css` 引入）
  - `packages/web/src/components/island/DynamicIsland.tsx`（按「配方 4C」新增）
  - `packages/web/src/components/TopBar.tsx`（正中槽位挂载 `<DynamicIsland />`，两侧图标静默降噪 `text-muted` / 72% 不透明度）
  - `packages/web/src/components/chat/ChatPageRuntime.tsx` & `packages/web/src/store/hitl.ts`（只读桥接订阅或事件上报到 `useIslandStore`，不入侵主对话状态机）
- **严禁触碰红线**：
  1. **严禁**加高 `TopBar`（浏览器端必须保持 `h-10` = `40px`，桌面端保持 `.desktop-titlebar` 既有高度）。
  2. **严禁**遗漏 `.app-no-drag`（否则桌面端顶栏 `-webkit-app-region: drag` 会吞掉灵动岛所有点击事件）。
  3. **严禁**在本 PR 修改 Electron 主进程窗口（形态 B 桌面独立透明穿透悬浮窗属于后续独立桌面 PR，本 PR 仅落地应用内形态 A MVP）。
  4. **严禁**让 P1/P2/P3 活动压制或顶掉 P0 HITL 审批。
- **具体改法**：
  1. 落地 `store/island.ts`、`island.css`、`DynamicIsland.tsx`（复用 PR-2 的 `useFlipMorph.ts`）。
  2. `TopBar.tsx`：在品牌按钮 `<Wordmark />` 与右侧 `data-testid="topbar-actions"` 之间插入居中弹性槽位挂载 `<DynamicIsland />`（使用 CSS Grid 三栏 `grid-cols-[1fr_auto_1fr]` 或 `justify-between`，确保灵动岛在窗口缩放时始终居中且不与两侧图标碰撞）。
  3. 接入真实数据源：订阅 `useHitlStore.pending`（映射为 `kind: "hitl"`, `priority: 0`）、`ChatPageRuntime` 的流式工具/轮次进度（`kind: "turn-progress"`, `priority: 2`）与 `contextMeter` 阈值告警（`kind: "context-warn"`, `priority: 3`）。
  4. 补充 `island.test.ts`（验证 P0 > P1 > P2 > P3 仲裁、TTL 过期清理、Expanded/Minimal 切换与 `TopBar` 渲染不报错）。
- **验收命令**：
  ```powershell
  pnpm typecheck
  pnpm --filter @heming/web test
  pnpm design:audit
  ```

---

## 第 4 节：可直接复制喂给其他智能体的 4 段标准化提示词（Copy-Paste Prompts）

### Prompt 1：PR-1 执行提示词（Token 校准 + Motion 3.0 底座 + Dialog/Popover/切页）

```markdown
你是和鸣（D:\Heming）前端基础设施工程师，请严格按照施工包 `D:\Heming\docs\UI\04-agent-execution-pack.md` 执行 **PR-1（Token 色阶校准 + Motion 3.0 动效底座）**。

### 必读上下文（动手前先读）
- `D:\Heming\docs\UI\04-agent-execution-pack.md`（第 1 节、第 2 节配方 1、第 3 节 PR-1）
- `D:\Heming\packages\web\src\index.css`
- `D:\Heming\packages\web\src\lib\tokens.ts`
- `D:\Heming\packages\web\src\lib\tokens.test.ts` 与 `D:\Heming\packages\web\src\lib\designScales.test.ts`
- `D:\Heming\packages\web\src\components\ui\Dialog.tsx`
- `D:\Heming\packages\web\src\components\ui\MenuPopover.tsx`
- `D:\Heming\packages\web\src\App.tsx`

### 核心任务
1. 更新 `index.css`：将浅色/暗色 `--subtle-2/3/4` 校准为暖纸（H=85°）/端砚（H=255°）OKLCH 色梯；新增 `--shell-top-hi`、3 条解析 `linear()` 阻尼曲线、`.ui-page-enter`（110ms）、`@starting-style` + `allow-discrete` 弹窗/浮层规则、`.ui-collapsible`（`interpolate-size: allow-keywords`）、`text-autospace: normal`、`ui-scroll-hairline` 及完整 `prefers-reduced-motion` 兜底。
2. 同步 `packages/web/src/lib/tokens.ts`：保留所有既有导出字面量不动，在末尾追加 `SUBTLE_TONES_3` 与 `MOTION_3` 镜像常量，并在 `tokens.test.ts` 补充单测。
3. 改造 `Dialog.tsx`（应用 `.ui-dialog-backdrop` 与 `.ui-dialog-panel`）、`MenuPopover.tsx`（应用 `.ui-popover-surface` + `data-placement` + `data-align`）与 `App.tsx`（仅在主页面槽位挂载 `key={currentPage}` + `.ui-page-enter`）。

### 严禁红线
- 严禁加入 `.ui-paper-grain` 或任何 SVG `<feTurbulence>` 滤镜。
- 严禁在 `App.tsx` 使用 `<ViewTransition>` 或 `document.startViewTransition`。
- 严禁删改 `index.css` 中 `@theme` 既有 `--text-ui-*`、`--text-num-*`、`--transition-duration-*`、`--ease-out-soft`，或修改 `tokens.ts` 原有常量值。
- 严禁在 `.ts`/`.tsx` 中写 `text-[Npx]`、`duration-100..500` 或 `duration-[NNNms]`。

### 验收命令（改完必须全跑通并贴出真实输出）
- `pnpm typecheck`
- `pnpm --filter @heming/web test`
- `pnpm design:audit`（若本机无构建好的 server/Chrome 环境无法运行，请先执行 `pnpm build` 再重跑，并如实汇报结果）
```

---

### Prompt 2：PR-2 执行提示词（主对话区高级化 + 侧栏去噪 + 微交互组件）

```markdown
你是和鸣（D:\Heming）核心对话体验工程师，请严格按照施工包 `D:\Heming\docs\UI\04-agent-execution-pack.md` 执行 **PR-2（主对话区高级化改造 + 侧栏去噪 + 零依赖微交互组件）**。

### 必读上下文（动手前先读）
- `D:\Heming\docs\UI\04-agent-execution-pack.md`（第 1 节、第 2 节配方 2 & 3、第 3 节 PR-2）
- `D:\Heming\packages\web\src\index.css`
- `D:\Heming\packages\web\src\components\chat\ChatPageRuntime.tsx`
- `D:\Heming\packages\web\src\components\AgentStreamBubble.tsx`
- `D:\Heming\packages\web\src\components\chat\OrchestrationBar.tsx` & `OrchestrationBar.test.tsx`
- `D:\Heming\packages\web\src\components\chat\ComposerBanner.tsx`
- `D:\Heming\packages\web\src\components\assistant\ConversationRail.tsx`
- `D:\Heming\packages\web\src\components\MarkdownMessage.tsx`

### 核心任务
1. 按配方 3 新增 `packages/web/src/lib/motion/useFlipMorph.ts` 与 `packages/web/src/components/ui/RollingNumber.tsx`（含单元测试）。
2. 按配方 2 在 `index.css` 落地 `.ui-chat-scroll-fade`（36px 顶部渐隐遮罩）、一体化 `.ui-composer-shell`、`.ui-tool-timeline`（1.5px 时间轴）及 `.markdown-body.is-streaming` 块级 140ms 淡入（保留现有伪元素光标）。
3. 改造 `ChatPageRuntime.tsx`：为 `data-testid="message-list"` 加上 `.ui-chat-scroll-fade`；拆除 `data-testid="composer-actions"` 的生硬 `border-t` 与错配 `rounded-b-[24px]`，与外框 `--r-lg`（20px）无缝融合。
4. 改造 `AgentStreamBubble.tsx`：将 `ToolTraceList` 升级为 1.5px 时间轴，保留全部现有 `data-testid`、折叠逻辑、`argDiff` 与失败原因展示；为 `ReasoningBlock` / `ToolTraceGroup` 引入平滑折叠过渡。
5. 改造 `ConversationRail.tsx` 与 `OrchestrationBar.tsx`：侧栏「新对话」让出高饱和朱砂重色（释放全屏 <3% 朱砂预算给主发送键）；会话行时间与 `⋯` 原位交叉淡入（CLS=0）；核对 `OrchestrationBar.test.tsx` 后收敛静态 0 值胶囊噪音。

### 严禁红线
- 严禁引入 JS `useSmoothStream` 人为逐字缓冲。
- 严禁破坏 `.markdown-body.is-streaming > :last-child::after` 与 `.ui-caret` 光标。
- 严禁删除任何现有 `data-testid`、`aria-*` 属性或破坏 `designScales.test.ts` 守卫（禁止 `text-[Npx]`、`duration-[NNNms]`、`font-bold`）。

### 验收命令（改完必须全跑通并贴出真实输出）
- `pnpm typecheck`
- `pnpm --filter @heming/web test`
- `pnpm design:audit`
```

---

### Prompt 3：PR-3 执行提示词（团队看板 / 首页 / 命令面板 / HITL 审批流精致化）

```markdown
你是和鸣（D:\Heming）交互与安全界面工程师，请严格按照施工包 `D:\Heming\docs\UI\04-agent-execution-pack.md` 执行 **PR-3（团队看板 / 首页 / 命令面板 / HITL 审批流精致化）**。

### 必读上下文（动手前先读）
- `D:\Heming\docs\UI\04-agent-execution-pack.md`（第 1 节、第 3 节 PR-3）
- `D:\Heming\packages\web\src\components\ToolApprovalModal.tsx`（及 `ToolApprovalModal.test.tsx`）
- `D:\Heming\packages\web\src\components\CommandPalette.tsx`（及 `CommandPalette.test.tsx`）
- `D:\Heming\packages\web\src\components\HomePage.tsx` & `packages/web/src/components/ui/Stat.tsx`
- `D:\Heming\packages\web\src\components\team\TeamTaskBoard.tsx`
- `D:\Heming\packages\web\src\lib\designScales.test.ts`（重点检查文件末尾 `UPG-TEAM-*` 全部静态断言）

### 核心任务
1. 改造 `ToolApprovalModal.tsx`：将 `call.risk === "danger"` 的整卡红底（`border-danger-line bg-danger-soft`）收敛为干净表面 `bg-surface border-line` + 左侧 `3px` 危险竖条（`border-l-[3px] border-l-danger`），突出等宽 Diff 与摘要对比度。
2. 改造 `CommandPalette.tsx`：容器接入 `.ui-dialog-panel` 光学顶高光；输入框分隔线收轻为 `border-line-soft`；选中行增加左侧 `2px` 朱砂焦点锚点竖条。
3. 改造 `HomePage.tsx` 与 `Stat.tsx`：统计数字接入 `RollingNumber` 与 `tabular-nums`，卡片应用 `.ui-specular-card` 发丝 + 顶部内高光。
4. 精致化 `TeamTaskBoard.tsx`：在不触碰 `designScales.test.ts` 任何 `UPG-TEAM-*` 静态断言的前提下，优化列头降噪与卡片基线对齐。

### 严禁红线
- 严禁改变 `ToolApprovalModal.tsx` 的安全基线（`Object.create(null)` 勾选状态、默认全不勾、默认焦点落拒绝按钮、`isFileWriteTool` 限制）。
- 严禁破坏 `designScales.test.ts` 中任何 `UPG-TEAM-DESIGN-*` / `UPG-TEAM-MOTION-*` 源码匹配测试，严禁在团队页引入半透明洗色地面（`/40` `/50` `/60` `/70`）。
- 严禁在 `.ts`/`.tsx` 中写 `text-[Npx]`、`duration-[NNNms]` 或手写 `<kbd>`。

### 验收命令（改完必须全跑通并贴出真实输出）
- `pnpm typecheck`
- `pnpm --filter @heming/web test`
- `pnpm design:audit`
```

---

### Prompt 4：PR-4 执行提示词（应用内顶栏灵动岛 MVP 落地）

```markdown
你是和鸣（D:\Heming）桌面中枢交互工程师，请严格按照施工包 `D:\Heming\docs\UI\04-agent-execution-pack.md` 与 `D:\Heming\docs\levelup\03-dynamic-island-design.md` 执行 **PR-4（应用内顶栏灵动岛 MVP 落地）**。

### 必读上下文（动手前先读）
- `D:\Heming\docs\UI\04-agent-execution-pack.md`（第 1 节、第 2 节配方 3A & 4、第 3 节 PR-4）
- `D:\Heming\docs\levelup\03-dynamic-island-design.md`（第 7.2 节接口与 P0–P4 仲裁口径）
- `D:\Heming\packages\web\src\components\TopBar.tsx`（及 `TopBar.test.tsx`）
- `D:\Heming\packages\web\src\store\hitl.ts`
- `D:\Heming\packages\web\src\components\chat\ChatPageRuntime.tsx`

### 核心任务
1. 按配方 4 新增 `packages/web/src/store/island.ts`、`packages/web/src/components/island/island.css`（在 `index.css` 引入）与 `packages/web/src/components/island/DynamicIsland.tsx`（复用 `useFlipMorph.ts`）。
2. 在 `TopBar.tsx` 40px（`h-10`）顶栏正中槽位挂载 `<DynamicIsland />`（确保外层带 `.app-no-drag`，高度 `28px`，绝不撑高顶栏），并将两侧常规动作按钮适度降噪，突出居中松烟墨岛。
3. 接入真实业务数据源（P0 HITL 待审批、P2 本轮工具/轮次进度、P3 上下文告警/可撤回变动），并在卡片内提供直达动作。
4. 新增 `packages/web/src/store/island.test.ts` 与 `DynamicIsland` 交互测试，覆盖 P0–P4 仲裁、TTL 过期与 Esc/点击外部收起。

### 严禁红线
- 严禁改变 `TopBar` 40px 高度，严禁遗漏 `.app-no-drag`。
- 严禁在本 PR 修改 Electron 主进程代码（独立桌面悬浮窗留待后续桌面 PR）。
- 严禁允许任何低优先级活动压制 P0 HITL 审批。
- 严禁在 `.ts`/`.tsx` 中写 `text-[Npx]`、`duration-[NNNms]`、`font-bold`。

### 验收命令（改完必须全跑通并贴出真实输出）
- `pnpm typecheck`
- `pnpm --filter @heming/web test`
- `pnpm design:audit`
```
