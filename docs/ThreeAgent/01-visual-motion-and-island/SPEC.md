# Agent 1 可执行规格书：视觉质感 × 动效底座 × 灵动岛与外壳极简化

> **基线仓库**：`D:\Heming`（Electron `^45.2.1` + React `19.3.1` + Tailwind CSS `4.3.3` + Zustand `^5.0.16` + Vitest `^5.0.5`）  
> **角色定位**：负责全站 **Editorial Ink 3.0 Token**、**Motion 3.0 物理动效底座**、**零依赖微交互原语**、**应用内灵动岛 3.0 升级** 以及 **全局外壳/弹窗/侧栏去噪**。  
> **上下游边界**：本规格书严格遵守 `FILE-BOUNDARY.md`；不直接改写 Agent 2（主对话画布/页面融合）与 Agent 3（运行时/CLI/Desktop/Server）的源码文件，而是通过稳定的 TypeScript 类型与 CSS Token/类名契约向两侧供电。

---

## Step 0：先修红灯（阻断性类型对齐）

### 0.1 现状诊断
运行 `pnpm --filter @heming/web typecheck` 时，`packages/web/src/lib/island/adapters.ts` 存在 **4 处 TS2339**（L140, L148, L152, L153）：
- `adapters.ts` 调用 `listTurnProgress()` 后直接读取 `progress.conversationId`（`Set` 收集、`turnProgressActivityId(progress.conversationId)`、`conversationLabel(progress.conversationId)`）；
- 当前 `packages/web/src/lib/agentRuntime/turnProgress.ts` 的 `TurnProgress` 接口尚未声明 `conversationId`。

### 0.2 跨 Agent 契约与 Agent 1 修复动作
- **与 Agent 3 的接口约定**：由 Agent 3 在 `packages/web/src/lib/agentRuntime/turnProgress.ts` 为 `TurnProgress` 补充可选字段 `conversationId?: string`，并在 `recordTurnProgress` / `hydrateTurnSummaries` 中写入该字段（保留可选类型，确保现有单测构造器 `progress(overrides)` 无需全仓改写）。
- **Agent 1 侧修法（独占修改 `packages/web/src/lib/island/adapters.ts`）**：
  在 `syncTurnProgress()` 中对 `progress.conversationId` 做类型窄化守卫，防止 `string | undefined` 传入要求 `string` 的 `turnProgressActivityId` 与 `conversationLabel`：

```ts
// packages/web/src/lib/island/adapters.ts（L138–168 改造示范）
const syncTurnProgress = (): void => {
  const running = listTurnProgress().filter(
    (progress): progress is typeof progress & { conversationId: string } =>
      !progress.done && typeof progress.conversationId === "string" && progress.conversationId.length > 0,
  );
  const runningIds = new Set(running.map((progress) => progress.conversationId));
  const subagentRunning = activeSubagentRuns().filter((run) => run.status === "running").length;
  const subagentQueued = queuedSubagentJobCount();

  for (const progress of running) {
    const startedAt = progress.startedAt || progress.at || Date.now();
    store().upsertActivity({
      kind: "turn-progress",
      id: turnProgressActivityId(progress.conversationId),
      priority: 2,
      ttlMs: null,
      createdAt: startedAt,
      conversationId: progress.conversationId,
      conversationLabel: conversationLabel(progress.conversationId),
      round: Math.max(1, Math.floor(progress.round)),
      phase: progress.phase,
      toolName: progress.tool,
      startedAt,
      subagentRunningCount: Math.max(0, subagentRunning),
      subagentQueuedCount: Math.max(0, subagentQueued),
    });
  }
  for (const activity of store().activities) {
    if (activity.kind === "turn-progress" && !runningIds.has(activity.conversationId)) {
      store().dismissActivity(activity.id);
    }
  }
};
```

> **并行验证提示**：Agent 1 执行时，若 Agent 3 尚未在 `turnProgress.ts` 提交 `conversationId?: string`，Agent 1 严禁越界修改 `turnProgress.ts`；可先在 `adapters.ts` 按上述守卫落地，并在提交记录中标注依赖 Agent 3 Step 0 合入后复跑 `pnpm --filter @heming/web typecheck`。

---

## 第一部分：Editorial Ink 3.0 Token 与 Motion 3.0 底座

### 1.1 Neon 4 条终审裁减决议（一票否决红线）

1. **废除全屏 SVG `<feTurbulence>` 宣纸/端砚噪点层**：禁止加入 `.ui-paper-grain` 或任何全屏 SVG 滤镜叠加层（防止 Windows 125%/150% DPI 缩放文字发虚与额外合成层开销）。严守「三层平底色（Three Flat Grounds）」+ **暖调 OKLCH 色梯校准 + 1px 光学发丝描边 + 方向性顶部内高光 + 留白呼吸感**。
2. **废除 JS `useSmoothStream` 逐字队列缓冲**：禁止人为引入 `50–120ms` 延迟队列与 `MarkdownMessage.tsx` 的 `splitMarkdownBlocksFrom` 打架。改用 **真实零延迟流式吞吐 + 新增块级 `140ms` 轻柔淡入 + 保留既有 `.markdown-body.is-streaming > :last-child::after` 与 `.ui-caret` 光标**。
3. **废除全屏 `<ViewTransition>` 截屏合成**：禁止在主内容区使用 `<ViewTransition>` 或 `document.startViewTransition()`。精确分工为：
   - 全页切换：CSS `.ui-page-enter`（`110ms` 可打断轻量交叉淡入位移，供 Agent 2 在 `App.tsx` 挂载）；
   - WAAPI FLIP：仅用于 `TabIndicator` 与 `DynamicIsland`；
   - `@starting-style` + `transition-behavior: allow-discrete`：用于 `Dialog` 与 `MenuPopover` 等浮层进退场；
   - `interpolate-size: allow-keywords`：用于 `.ui-collapsible`（供思考块、工具组、侧栏工作区分组等平滑折叠）。
4. **双源同步与静态守卫红线**：修改 `packages/web/src/index.css` 的颜色或动效 Token 时，**必须**同步更新 `packages/web/src/lib/tokens.ts`，并保持 `tokens.test.ts` 与 `designScales.test.ts` 全数通过。

### 1.2 `designScales.test.ts` 与 `tokens.test.ts` 必避守卫清单

动手前必须逐条核对以下现有静态回归测试约束（违反任一条都会导致单测直接报红）：
- `.ts`/`.tsx` 中严禁出现 `text-[Npx]`、`duration-100/150/160/200/280/300/500`、`duration-[NNNms]`、`leading-[...]`。Tailwind 时长类只能写 `duration-fast` / `duration-base` / `duration-slow`；3.0 新动效时长与 `linear()` 曲线写在 `index.css` 语义类或 `:root` 变量中。
- `.ts`/`.tsx` 中严禁新增 `font-bold`（`designScales.test.ts:147` 当前上限要求为 `0` 处），严禁手写 `<kbd>`（统一复用 `components/ui/Kbd.tsx`），严禁写 `bg-/text-/border-[var(--...)]` 已登记语义色的字面量。
- `index.css` 必须保留全部 `@theme` 刻度 Token（`--text-ui-body: 16px`、`--text-ui-xs..h1`、`--text-num-sm..lg`、`--leading-reading: 1.75`、`--transition-duration-fast/base/slow`、`--ease-out-soft`）以及 Editorial Ink 2.5 守卫 Token（`--g-main: #f7f6f2`、`--g-alt: #efede7`、`--g-dark: #141517`、`--c-border`、`--m-ease`、`--btn-h: 44px`、暗色 `--g-main: #111214`、`--g-alt: #1a1c20`、`--card-top-hi: oklch(1 0 0 / 0.06)`、`.ui-card` 静止态含 `var(--c-border)` 与 `inset 0 1px 0 var(--card-top-hi)` 且无模糊投影、`.ui-float` 保留 `border: 1px solid var(--line-soft)` / `var(--panel)` / `var(--shadow-overlay)`）。
- `tokens.ts` 必须原封不动保留 `GROUNDS`、`ACCENT`、`HAIRLINE`、`MOTION`、`GEOMETRY`、`DESIGN_TOKENS` 原值（`tokens.test.ts` 逐字断言），3.0 新值通过末尾新增导出 `SUBTLE_TONES_3` 与 `MOTION_3` 提供。

### 1.3 `packages/web/src/index.css` 改造落地代码

> **精确落点**：
> 1. 替换 `:root` 中 `--subtle-2/3/4`（约 L225–227）与 `[data-theme="dark"]` 中 `--subtle-2/3/4`（约 L382–384）；
> 2. 保留 `:root` L349 `--card-top-hi: transparent;`（供 `.ui-card` 守卫使用，不破坏 `designScales.test.ts:335`），新增 `--shell-top-hi` 与 3 条解析 `linear()` 曲线及 `--dur-*` 语义时长；
> 3. 在 `@layer base` 增加 `text-autospace: normal`、`font-synthesis-weight: none`、`text-wrap: balance / pretty`；
> 4. 在 `@layer components` 增加 3.0 通用组件基元（含供给 Agent 2 使用的 `.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline`、`.ui-collapsible`、`.ui-page-enter`、`.markdown-body.is-streaming` 等）；
> 5. 保留并升级文末 `UPG-ISLAND-001`（约 L3108–3625）及 `prefers-reduced-motion` 四级兜底。

```css
/* ── 1) :root 增量与 --subtle-2/3/4 暖纸 OKLCH 校准（替换原 L224–227 的冷灰值） ── */
:root {
  --subtle: #f7f6f2; /* ≈ oklch(0.971 0.006 85) 主纸底 */
  --subtle-2: oklch(0.958 0.006 85); /* ≈ #f3f1ec 次浅暖阶，替代原冷灰 #f7f7f7 */
  --subtle-3: oklch(0.941 0.007 85); /* ≈ #edeae2 选中/悬停暖阶，替代原冷灰 #f3f3f3 */
  --subtle-4: oklch(0.922 0.008 85); /* ≈ #e6e3da 按压/激活暖阶，替代原冷灰 #f0f0f0 */

  /* 方向性顶部内高光（仅用于英雄浮层、Composer 壳与 .ui-specular-*） */
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.72);

  /* 三条阻尼谐振子解析 linear() 曲线（zero-bloat 原生弹簧） */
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

  /* Editorial Ink 3.0 语义时长档 */
  --dur-page-enter: 110ms;
  --dur-stream-fade: 140ms;
  --dur-popover-in: 180ms;
  --dur-popover-out: 130ms;
  --dur-collapse: 220ms;
  --dur-island-morph: 280ms;
}

/* ── 2) [data-theme="dark"] 端砚表面阶梯 OKLCH 校准（替换原 L381–384） ── */
[data-theme="dark"] {
  --subtle: #111214; /* ≈ oklch(0.181 0.006 255) */
  --subtle-2: oklch(0.222 0.007 255); /* ≈ #1a1c20 */
  --subtle-3: oklch(0.258 0.008 255); /* ≈ #22252b */
  --subtle-4: oklch(0.294 0.009 255); /* ≈ #2a2d34 */

  --card-top-hi: oklch(1 0 0 / 0.06);
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.07);
}

/* ── 3) @layer base 排版呼吸隙与防伪粗体 ── */
@layer base {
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

/* ── 4) @layer components：Editorial Ink 3.0 基元（跨 Agent 共享 CSS 契约） ── */
@layer components {
  .ui-specular-rim {
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
  }
  .ui-specular-card {
    box-shadow: var(--shell-top-hi), 0 0 0 1px var(--c-border);
  }

  /* 110ms 可打断全页切换入场（替代全屏 ViewTransition） */
  .ui-page-enter {
    animation: ui-page-enter var(--dur-page-enter) var(--ease-spring-snappy) both;
  }
  @keyframes ui-page-enter {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* 真实零延迟流式输出：新增块 140ms 轻柔淡入 + 保留伪元素光标 */
  .markdown-body.is-streaming > :is(p, pre, blockquote, ul, ol, table, h1, h2, h3) {
    animation: ui-stream-block-in var(--dur-stream-fade) var(--ease-out-soft) both;
  }
  @keyframes ui-stream-block-in {
    from { opacity: 0.42; }
    to { opacity: 1; }
  }

  /* @starting-style + allow-discrete 弹窗与浮层进退场 */
  .ui-dialog-backdrop {
    opacity: 1;
    transition:
      opacity var(--dur-popover-out) var(--ease-out-soft),
      display var(--dur-popover-out) allow-discrete,
      overlay var(--dur-popover-out) allow-discrete;
  }
  @starting-style {
    .ui-dialog-backdrop { opacity: 0; }
  }
  .ui-dialog-backdrop[data-closing="true"] { opacity: 0; }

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

  /* Origin-Aware 菜单浮层 */
  .ui-popover-surface {
    opacity: 1;
    transform: translateY(0) scale(1);
    transform-origin: top left;
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
    transition:
      opacity var(--dur-popover-in) var(--ease-spring-snappy),
      transform var(--dur-popover-in) var(--ease-spring-snappy);
  }
  .ui-popover-surface[data-placement="up"] { transform-origin: bottom left; }
  .ui-popover-surface[data-placement="up"][data-align="end"] { transform-origin: bottom right; }
  .ui-popover-surface[data-placement="down"][data-align="end"] { transform-origin: top right; }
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

  /* interpolate-size: allow-keywords 零跳动折叠容器 */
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

  /* 滚动顶栏发丝线渐显（纯 CSS scroll-driven） */
  .ui-scroll-hairline {
    border-bottom: 1px solid transparent;
    animation: ui-scroll-hairline-reveal linear both;
    animation-timeline: scroll(nearest block);
    animation-range: 0px 24px;
  }
  @keyframes ui-scroll-hairline-reveal {
    from { border-bottom-color: transparent; }
    to { border-bottom-color: var(--line-soft); }
  }

  /* 供 Agent 2 主对话区使用的 3.0 类：36px 顶部渐隐遮罩 + 一体化悬浮输入壳 + 1.5px 工具时间轴 */
  .ui-chat-scroll-fade {
    -webkit-mask-image: linear-gradient(to bottom, transparent 0px, #000 36px, #000 calc(100% - 12px), transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0px, #000 36px, #000 calc(100% - 12px), transparent 100%);
  }

  /* 保留既有 .ui-composer-shell 语义，升级 3.0 顶部内高光与阻尼边线过渡 */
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
  .ui-tool-node > summary { list-style: none; }
  .ui-tool-node > summary::-webkit-details-marker { display: none; }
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
  .ui-tool-node__dot[data-status="ok"] { background-color: var(--success); }
  .ui-tool-node__dot[data-status="error"],
  .ui-tool-node__dot[data-status="denied"] { background-color: var(--danger); }
  @keyframes ui-tool-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.85); }
  }
}

/* ── 5) prefers-reduced-motion 完整兜底 ── */
@media (prefers-reduced-motion: reduce) {
  .ui-page-enter,
  .markdown-body.is-streaming > :is(p, pre, blockquote, ul, ol, table, h1, h2, h3),
  .ui-tool-node__dot[data-status="running"] {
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

> **注意**：`index.css` 中若已存在 `.ui-composer-shell` 或 `.ui-tool-*` 旧声明，请检查并合并覆盖，避免重复选择器造成优先级漂移；务必保留 `.ui-card`、`.ui-float`、`.ui-chip`、`.ui-select` 等既有基元以通过 `designScales.test.ts`。

### 1.4 `packages/web/src/lib/tokens.ts` 与 `tokens.test.ts`

在 `packages/web/src/lib/tokens.ts` 末尾追加（**禁止修改**原有 `GROUNDS`、`ACCENT`、`HAIRLINE`、`MOTION`、`GEOMETRY`、`DESIGN_TOKENS`）：

```ts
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

并在 `tokens.test.ts` 追加断言：验证 `SUBTLE_TONES_3`（浅暖 `85` / 端砚 `255`）与 `MOTION_3`（`linear(` 曲线、`pageEnterMs === 110`、`streamFadeMs === 140`）与 `index.css` 保持同源。

### 1.5 `Dialog.tsx` 与 `MenuPopover.tsx` 3.0 动效接入
- `packages/web/src/components/ui/Dialog.tsx`（L90, L102）：外层遮罩叠加 `.ui-dialog-backdrop`，内层面板叠加 `.ui-dialog-panel`；**严禁**修改 `role="dialog"`、`aria-label`、`useModalA11y` 与 `SIZE_CLASS`。
- `packages/web/src/components/ui/MenuPopover.tsx`（L126–135）：面板追加 `.ui-popover-surface` 与 `data-placement={placement}`、`data-align={align}`，修正向上弹出菜单（Composer 内）的物理生长方向。

---

## 第二部分：灵动岛 3.0 升级与外壳大瘦身

> **真实基线提醒**：当前仓库中 `packages/web/src/store/island.ts`、`packages/web/src/lib/island/{types,scheduler,labels,adapters}.ts`、`packages/web/src/components/island/{DynamicIslandHost,DynamicIslandPill,IslandCompactView,IslandExpandedView}.tsx`、`packages/web/src/index.css`（L3108–3625 `UPG-ISLAND-001`）与 `TopBar.tsx`（L93 `<DynamicIslandHost />`）**均已存在基础骨架**。Agent 1 必须在此基础上做 **3.0 质感/动效升级 + 外壳去噪 + 补齐测试**，切勿推翻重写已有接口。

### 2.1 `TopBar.tsx` 居中灵动岛 3.0 升级与顶栏静默降噪
1. **`TopBar.tsx`**（L62–118）：
   - 保持浏览器 `h-10`（40px）与桌面 `.desktop-titlebar` 高度不变，保留 `data-testid="topbar"`、品牌位 `.app-no-drag` 与 `<DynamicIslandHost />`（在 40px 顶栏内居中呈现 28px 松烟墨胶囊）。
   - 右侧 `data-testid="topbar-actions"` 常规操作按钮保持静默降噪（低对比默认态 `opacity-75 transition-opacity duration-fast hover:opacity-100 focus-within:opacity-100`），避免与居中灵动岛抢视觉重心，同时不破坏 `TopBar.test.tsx` 的按钮 `aria-label` / `aria-pressed` / `Ctrl+B` 断言。
2. **灵动岛 Motion 3.0 与视觉清理**（`DynamicIslandHost.tsx` / `DynamicIslandPill.tsx` / `IslandExpandedView.tsx` / `index.css` `UPG-ISLAND-001`）：
   - 在 `DynamicIslandHost.tsx` 或 `DynamicIslandPill.tsx` 的胶囊容器（`.island-cluster` / `button.island`）接入 `useFlipMorph(pillRef, `${snapshot.presentation}:${snapshot.primary?.id ?? "dormant"}`, { durationMs: 280, morphRadius: true, disabled: snapshot.animationsPaused })`，实现四态（`dormant` → `compact` / `minimal` → `expanded`）丝滑可打断 WAAPI FLIP 形变。
   - 在 `index.css` `UPG-ISLAND-001` 段：
     - 清除 `.island-body`（L3406）中的 `filter: blur(2px)`（违反无模糊质感纪律），改为纯 `opacity: 0 → 1` + `translateY(2px → 0)`；
     - 为 `.island-expanded` 引入 `@starting-style` + `--ease-spring-smooth`（对齐 `--dur-popover-in`）；
     - 为运行中或 P0 紧急 `.island-dot--accent` / `.island-dot--danger` 补充节制朱砂轻脉呼吸（`2.4s` / `1.2s`，并在 `prefers-reduced-motion: reduce` 下停止）。
   - 补齐 `packages/web/src/store/island.test.ts`：覆盖 P0 > P1 > P2 > P3 仲裁、`shouldAutoExpand` 克制规则（同会话不自动弹、主窗模态阻塞不弹、P0 跨页弹）、`pruneExpired` TTL 过期清理、`useIslandStore.upsertActivity` 原地合并与 `handleRemoteAction`。

### 2.2 `ConversationRail.tsx` 静默降噪与朱砂预算释放
- **释放全屏 `< 3%` 朱砂预算**：
  - 展开态栏头「新对话」主按钮（约 L857–871）：从高饱和 `variant="primary"`（全宽实心朱砂块）降为精致轮廓抬升键 `variant="ghost"` + `className="w-full justify-center border border-line bg-surface text-ink shadow-[inset_0_1px_0_var(--card-top-hi)] hover:bg-subtle-2"`，保留 `aria-label="新建会话"`、`busy={opening}` 与 `<WorkspacePickerMenu>`（**注意**：Agent 2 会进一步决定是否保留直接落默认工作区行为，Agent 1 只做视觉降噪与折叠过渡，不要擅自删掉 `WorkspacePickerMenu` 导致既有测试失败）。
  - 收起态 `+` 新建按钮（约 L793–802）：从 `bg-accent text-accent-on` 降为 `border border-line bg-surface text-ink hover:bg-subtle-2`。
- **工作区分组平滑折叠**：
  - `renderGroup`（L727–731）保持 `aria-expanded={expanded}` 与 `data-workspace-group-body={groupId}`，引入 `.ui-collapsible` + `data-open={expanded}` 实现 `interpolate-size: allow-keywords` 平滑收展（注：若部分单测依赖收起后 DOM 卸载/不可见，需验证 `ConversationRail` 相关单测通过；若单测断言 `queryBy...` 不存在，则改用 CSS 高度/条件渲染安全衔接）。
- **必须守住的 `designScales.test.ts` 断言**：保留 `WorkspacePickerMenu`、`min-h-10`、`PICKER_ROW_CURRENT`、`shrink-0 text-accent`、`left-2 right-2 top-full mt-1.5`、`group relative ml-2 flex items-center`、`data-testid="conv-row-time"`、`PanelLeftIcon`、`ui-alert ui-alert-danger mx-2 mb-2`。

### 2.3 `AccountMenu.tsx` 去掉重复「设置」
- `packages/web/src/components/AccountMenu.tsx`（L69–79）：移除弹层内的「设置」`<button role="menuitem">`（`Sidebar` 底部已有常驻「设置」入口），弹层仅保留「退出登录」及 `ConfirmDialog` 二次确认。
- **守卫红线**：保留外层浮层的 `ui-float rounded-lg p-1 text-ui-sm` 类名（`designScales.test.ts:2941` 显式断言）。

### 2.4 `NotificationCenter.tsx` 清理废弃 `staff` 标签
- `packages/web/src/components/NotificationCenter.tsx`（L57–63）：从 `FILTERS` 筛选胶囊数组移除 `{ id: "staff", label: "幕僚" }`（「幕僚」独立页早已下线，仅保留 `all` / `task` / `approval` / `team`）。
- 兼容性处理：保留 `KIND_LABEL.staff` 与 `jump()` 内历史通知兜底分支，避免本地持久化 `localStorage` 里遗留的旧 `staff` 通知渲染空白或点不开。
- 同步更新 `packages/web/src/components/NotificationCenter.test.tsx` 中显式点击 `"幕僚"` 筛选按钮的旧断言（如 L299–357 改为测 `"团队"` 或 `"待确认"`）。
- **守卫红线**：保留 `ui-float rounded-xl` 类名（`designScales.test.ts:2940`）。

### 2.5 `BootWave.tsx` 缩短至 `≤400ms` 或默认跳过
- `packages/web/src/components/BootWave.tsx`：
  - 将 `WAVE_MS` 从 `1300ms` 缩短至 `360ms`（`≤ 400ms`），`SKIP_AFTER_MS` 从 `3000ms` 缩短至 `400ms`，`FALLBACK_MS` 缩短至 `800ms`（并把音频时长同步收至 `0.36s`）；
  - 当存在原生桌面 `splash` 通道且信号未在短窗到达时，或配置了快速启动/减弱动效时，直接 `finish()` 揭开，实现“开屏即问即答”。
- **必须守住的约束**：
  - 保持组件 Props（`onDone`、`writeFirst`、`ripplePlacement`）、导出符号（`SKIP_AFTER_MS`、`BOOT_SOUND_KEY`、`FEATHER_BANDS`、`FEATHER_SPAN_PCT`、`revealMaskImage`、`easeOutCubic`）不变；
  - 保留 `.boot-wave-front` 的 `border: 1px solid ...` 墨环且绝不用 `radial-gradient(circle, color-mix`（`designScales.test.ts:352`）；
  - 同步更新 `BootWave.test.tsx` 顶部对应的本地测试常量（`WAVE_MS = 360` / `FALLBACK_MS = 800`）使全量单测稳定通过。

### 2.6 `ToolApprovalModal.tsx` `3px` 左侧警示条
- `packages/web/src/components/ToolApprovalModal.tsx`（L229–234）：
  - 将 `call.risk === "danger"` 时整卡铺红底的 `border-danger-line bg-danger-soft` 改为干净表面 + **左侧 `3px` 危险竖条**：

```tsx
<div
  key={call.id}
  className={`rounded-lg border bg-surface px-2.5 py-2 ${
    call.risk === "danger"
      ? "border-line border-l-[3px] border-l-danger"
      : "border-line"
  }`}
>
```

- **安全红线（严禁触碰）**：保留 `Object.create(null)` 无原型勾选表、默认全部不勾选、初始焦点落 `denyRef`（「全部拒绝」）、`isFileWriteTool` 隐藏「本会话内允许所选」逻辑，以及 `designScales.test.ts:2632` 断言的 `mr-auto border-line-strong bg-subtle-2 text-ink` 和 `回到该会话\n`。

### 2.7 `CommandPalette.tsx` 质感升级
- `packages/web/src/components/CommandPalette.tsx`（L576–645）：
  1. 面板外框（L583）叠加 `.ui-dialog-panel`（顶部 `1px` 光学内高光 + `@starting-style` 入场），背景与圆角保持 `rounded-xl border border-line bg-surface`；
  2. 搜索输入框底线（L610）从粗硬 `border-line-strong` 收轻为 `border-line-soft`；
  3. 结果选项行（L641–643）：在 `selected`（`aria-selected="true"`）时从纯平铺 `bg-subtle-3` 升级为 `border-l-2 border-l-accent bg-subtle-3`（未选中 `border-l-2 border-l-transparent` 防 `2px` 横跳），`<Kbd>` 保持统一键帽。
- **边界约束**：严禁改动 `PALETTE_VIEWS`、`runAction`、`execute` 等路由/动作逻辑（死链接 `new-task` 与重复路由由 Agent 2 负责清理）。

---

## 第三部分：零重依赖可复用微交互组件

### 3.1 `packages/web/src/lib/motion/useFlipMorph.ts`
直接采用 `docs/UI/04-agent-execution-pack.md` 第 2 节配方 3A 实现可打断 WAAPI FLIP Hook：
- 仅操作 `transform` 与可选 `borderRadius` 合成层属性；
- `morphKey` 变化前采样 First，提交后采样 Last，先取消旧动画（`el.getAnimations()`）再 `el.animate(...)` 实现零卡顿打断；
- 尊重 `prefersReducedMotion()` 与 `disabled` 开关，几何无变化（`< 0.5px` / `< 0.5%`）时跳过重绘；
- 补充 `packages/web/src/lib/motion/useFlipMorph.test.ts`（验证首次挂载不播动画、key 变化触发 `animate`、reduced-motion 跳过）。

### 3.2 `packages/web/src/components/ui/RollingNumber.tsx`
直接采用 `docs/UI/04-agent-execution-pack.md` 第 2 节配方 3B 实现 `tabular-nums` 位级滚动数字组件：
- 视觉槽标记 `aria-hidden="true"`，完整数值走 `sr-only` 供读屏一次性播报；
- 仅使用 `duration-base` + `var(--ease-spring-snappy)` + `motion-reduce:transition-none`（严禁裸写 `duration-[...]` 或 `text-[Npx]`）；
- 补充 `packages/web/src/components/ui/RollingNumber.test.tsx`。
