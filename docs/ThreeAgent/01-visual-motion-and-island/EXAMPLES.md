# Agent 1 可直接抄写示例代码配方（EXAMPLES）

> **基线锚定**：以下全部行号与符号均核对自 `D:\Heming`（`d.415.4.198.14`）今日最新文件，符合 `designScales.test.ts`、`tokens.test.ts`、`shard6Visual.test.ts` 与 Neon 4 条裁减红线。

---

## 配方 1：Editorial Ink 3.0 Token 与 Motion 3.0 底座

### 1A. `packages/web/src/index.css` 精确增量补丁

> **注意**：`index.css` **L1180–1192 与 L1265–1273 已存在 `.ui-composer-shell`**；**不要**在文件末尾另写一份同名选择器覆盖它，而是在原位升级。

```css
/* ── ① 替换 :root L224–227（暖纸 OKLCH 校准 + 方向性顶光 + 弹簧曲线 + 3.0 时长） ── */
:root {
  --subtle: #f7f6f2; /* ≈ oklch(0.971 0.006 85) 主纸底 */
  --subtle-2: oklch(0.958 0.006 85); /* 替代原冷灰 #f7f7f7 */
  --subtle-3: oklch(0.941 0.007 85); /* 替代原冷灰 #f3f3f3 */
  --subtle-4: oklch(0.922 0.008 85); /* 替代原冷灰 #f0f0f0 */

  /* 保留 L349 `--card-top-hi: transparent;` 给 .ui-card 守卫；新增 --shell-top-hi 给英雄浮层与 Composer */
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.72);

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

  --dur-page-enter: 110ms;
  --dur-stream-fade: 140ms;
  --dur-popover-in: 180ms;
  --dur-popover-out: 130ms;
  --dur-collapse: 220ms;
  --dur-island-morph: 280ms;
}

/* ── ② 替换 [data-theme="dark"] L381–384（端砚表面阶梯 OKLCH 校准） ── */
[data-theme="dark"] {
  --subtle: #111214; /* ≈ oklch(0.181 0.006 255) */
  --subtle-2: oklch(0.222 0.007 255); /* 替代原 #1b1c20 */
  --subtle-3: oklch(0.258 0.008 255); /* 替代原 #232529 */
  --subtle-4: oklch(0.294 0.009 255); /* 替代原 #2a2c31 */
  --card-top-hi: oklch(1 0 0 / 0.06);
  --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.07);
}

/* ── ③ @layer base（合并至 L142 @layer base 块内） ── */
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

/* ── ④ 原位升级 L1180–1192 .ui-composer-shell（保留 L1265 :focus-within 0s 焦点环） ── */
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

/* ── ⑤ 在 @layer components 末尾追加跨 Agent 共享 3.0 基元 ── */
@layer components {
  .ui-specular-rim {
    box-shadow: var(--shell-top-hi), var(--shadow-overlay);
  }
  .ui-specular-card {
    box-shadow: var(--shell-top-hi), 0 0 0 1px var(--c-border);
  }

  /* 110ms 可打断全页切页（替代全屏 ViewTransition） */
  .ui-page-enter {
    animation: ui-page-enter var(--dur-page-enter) var(--ease-spring-snappy) both;
  }
  @keyframes ui-page-enter {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* 真实零延迟流式块淡入（替代 useSmoothStream） */
  .markdown-body.is-streaming > :is(p, pre, blockquote, ul, ol, table, h1, h2, h3) {
    animation: ui-stream-block-in var(--dur-stream-fade) var(--ease-out-soft) both;
  }
  @keyframes ui-stream-block-in {
    from { opacity: 0.42; }
    to { opacity: 1; }
  }

  /* @starting-style + allow-discrete 弹窗/浮层进退场 */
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

  /* interpolate-size: allow-keywords 平滑折叠容器 */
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

  /* 纯 CSS scroll-driven 滚动顶栏发丝线 */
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

  /* 供 Agent 2 主对话区复用：36px 顶部渐隐遮罩 + 1.5px 工具时间轴 */
  .ui-chat-scroll-fade {
    -webkit-mask-image: linear-gradient(to bottom, transparent 0px, #000 36px, #000 calc(100% - 12px), transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0px, #000 36px, #000 calc(100% - 12px), transparent 100%);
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

/* ── ⑥ 合并至 prefers-reduced-motion 兜底块 ── */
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

### 1B. `packages/web/src/lib/tokens.ts`（L85 后追加）与 `tokens.test.ts`

```ts
// packages/web/src/lib/tokens.ts（保留 GROUNDS/ACCENT/HAIRLINE/MOTION/GEOMETRY/DESIGN_TOKENS 原封不动）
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
    topHighlight: "oklch(1 0 0 / 0.07)",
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

```ts
// packages/web/src/lib/tokens.test.ts 追加同源校验（读取 index.css 做同步断言）
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MOTION_3, SUBTLE_TONES_3 } from "./tokens.js";

describe("Editorial Ink 3.0 与 Motion 3.0 同源同步", () => {
  it("OKLCH 表面阶梯与线性弹簧曲线同源写入 index.css", () => {
    const css = readFileSync(join(process.cwd(), "src", "index.css"), "utf8");
    expect(SUBTLE_TONES_3.light.subtle2).toContain("85)");
    expect(SUBTLE_TONES_3.dark.subtle2).toContain("255)");
    expect(css).toContain(SUBTLE_TONES_3.light.subtle2);
    expect(css).toContain(SUBTLE_TONES_3.dark.subtle2);
    expect(MOTION_3.duration.pageEnterMs).toBe(110);
    expect(MOTION_3.duration.streamFadeMs).toBe(140);
    expect(MOTION_3.easing.springSnappy).toContain("linear(");
    expect(css).toContain("--ease-spring-snappy:");
  });
});
```

---

## 配方 2：`Dialog.tsx`、`MenuPopover.tsx`、`TabIndicator.tsx`

### 2A. `packages/web/src/components/ui/Dialog.tsx`（L89–103）
```tsx
    <div
      className="ui-dialog-backdrop ui-enter-pop ui-scrim-enter fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onClick={(event) => event.stopPropagation()}
        style={{ maxHeight: `${maxHeightVh}vh` }}
        className={`ui-dialog-panel ui-enter-pop ui-dialog-enter flex flex-col overflow-hidden rounded-xl border border-line bg-surface ui-overlay-shadow ${SIZE_CLASS[size]} ${className}`.trim()}
      >
```
> 保留 `ui-overlay-shadow` 以满足 `Dialog.test.tsx:24`。

### 2B. `packages/web/src/components/ui/MenuPopover.tsx`（L125–138）
```tsx
  return (
    <div
      ref={panelRef}
      role="menu"
      aria-label={label}
      aria-orientation="vertical"
      data-testid={testId}
      data-placement={placement}
      data-align={align}
      className={`ui-menu-pop ui-popover-surface absolute z-40 rounded-xl border border-line-soft bg-panel p-1 ui-overlay-shadow ${
        placement === "down" ? "top-full mt-1" : "bottom-full mb-1"
      } ${align === "end" ? "right-0" : "left-0"} ${className}`.trim()}
    >
      {children}
    </div>
  );
```
> 保留 `ui-menu-pop` 以满足 `designScales.test.ts:1554`。

### 2C. `packages/web/src/components/ui/TabIndicator.tsx`（L36–54）
```tsx
export function useTabIndicator(active: string): TabIndicatorState {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const selected = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!selected) return;
      const listRect = list.getBoundingClientRect();
      const tabRect = selected.getBoundingClientRect();
      setIndicator({ x: tabRect.left - listRect.left, w: tabRect.width });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active]);

  return {
    listRef,
    style: { "--tab-x": `${indicator.x}px`, "--tab-w": `${indicator.w}px` } as CSSProperties,
  };
}
```
> 注意：`--tab-w` 改用 `${indicator.w}`（与既有 `index.css:2892` `scaleX(var(--tab-w, 0))` 配合时保持无单位数值 `indicator.w`！切勿加 `px`，否则 `scaleX(80px)` 在 CSS 中无效！）。修正如下：
```ts
  return {
    listRef,
    style: { "--tab-x": `${indicator.x}px`, "--tab-w": indicator.w } as CSSProperties,
  };
```

---

## 配方 3：零依赖微交互原语

### 3A. `packages/web/src/lib/motion/useFlipMorph.ts`
```ts
import { useLayoutEffect, useRef, type RefObject } from "react";

export interface FlipMorphOptions {
  durationMs?: number;
  easing?: string;
  morphRadius?: boolean;
  disabled?: boolean;
}

const DEFAULT_EASING =
  "linear(0, 0.008 2.6%, 0.031 5.4%, 0.128 11.2%, 0.304 18.2%, 0.518 26.4%, 0.724 35.8%, 0.878 46.8%, 0.968 59.5%, 1.005 74%, 1.008 86%, 1)";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 可打断 WAAPI FLIP Hook，仅用于页签与灵动岛等几何形变。 */
export function useFlipMorph<T extends HTMLElement>(
  ref: RefObject<T | null>,
  morphKey: string | number,
  options: FlipMorphOptions = {},
): void {
  const { durationMs = 280, easing = DEFAULT_EASING, morphRadius = false, disabled = false } = options;
  const prevRectRef = useRef<{ rect: DOMRect; radius: string } | null>(null);
  const prevKeyRef = useRef<string | number>(morphKey);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const currentRect = el.getBoundingClientRect();
    const currentRadius = getComputedStyle(el).borderRadius;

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

    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.005 && Math.abs(sy - 1) < 0.005) {
      return;
    }

    if (typeof el.getAnimations === "function") {
      for (const anim of el.getAnimations()) anim.cancel();
    }
    if (typeof el.animate !== "function") return;

    const anim = el.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          transformOrigin: "top left",
          ...(morphRadius ? { borderRadius: first.radius } : {}),
        },
        {
          transform: "translate(0px, 0px) scale(1, 1)",
          transformOrigin: "top left",
          ...(morphRadius ? { borderRadius: currentRadius } : {}),
        },
      ],
      { duration: durationMs, easing, fill: "none" },
    );

    return () => anim.cancel();
  }, [ref, morphKey, durationMs, easing, morphRadius, disabled]);
}
```

### 3B. `packages/web/src/components/ui/RollingNumber.tsx`
```tsx
import { useMemo } from "react";

export interface RollingNumberProps {
  value: number;
  grouping?: boolean;
  suffix?: string;
  className?: string;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** tabular-nums 位级滚动数字：仅使用 duration-base 守卫允许的刻度类。 */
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

## 配方 4：灵动岛 3.0 增量升级与单元测试

### 4A. `packages/web/src/components/island/DynamicIslandHost.tsx`（L47 / L217 接入 FLIP）
```tsx
// 新增 ref 与 useFlipMorph（不改现有 data-testid="dynamic-island" / "island-dormant" / "island-compact"）
const clusterRef = useRef<HTMLDivElement | null>(null);
useFlipMorph(
  clusterRef,
  `${snapshot.presentation}:${snapshot.primary?.id ?? "dormant"}`,
  {
    durationMs: 280,
    morphRadius: true,
    disabled: snapshot.animationsPaused,
  },
);

// L217:
<div ref={clusterRef} className="island-cluster">
```

### 4B. `packages/web/src/index.css`（L3292–3420 `UPG-ISLAND-001` 清理模糊与补 3.0 动效）
```css
/* 1) 运行态/P0 圆点节制微脉（Dormant 静态墨点 .island-dot--muted 不参与呼吸） */
.island-compact .island-dot--accent,
.island-minimal .island-dot--accent {
  animation: island-pulse 2.4s var(--ease-out-soft) infinite;
}
.island-compact .island-dot--danger,
.island-minimal .island-dot--danger {
  animation: island-pulse 1.2s var(--ease-out-soft) infinite;
}
@keyframes island-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.48; transform: scale(0.82); }
}

/* 2) .island-expanded / .island-enter 接入 @starting-style 与解析弹簧 */
.island-enter {
  animation: island-enter var(--dur-popover-in) var(--ease-spring-smooth) both;
}
@starting-style {
  .island-expanded {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
}

/* 3) 清除 L3410–3419 .island-body 中的 filter: blur(2px) */
@keyframes island-body-fade {
  from {
    opacity: 0;
    transform: translateY(2px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 4) L3697 @media (prefers-reduced-motion: reduce) 追加停止呼吸点 */
.island-dot--accent,
.island-dot--danger {
  animation: none !important;
}
```

### 4C. `DynamicIslandHost.test.tsx`（L139–147 消除 `act()` 告警）
```tsx
  it("设置页改主题后岛跟着换 data-theme", async () => {
    document.documentElement.dataset.theme = "dark";
    try {
      render(<DynamicIslandHost />);
      expect(screen.getByTestId("dynamic-island")).toHaveAttribute("data-theme", "dark");
    } finally {
      await act(async () => {
        delete document.documentElement.dataset.theme;
      });
    }
  });
```

---

## 配方 5：全局外壳与安全弹窗去噪

### 5A. `packages/web/src/components/TopBar.tsx`（L95）
```tsx
<div
  data-testid="topbar-actions"
  className="app-no-drag ml-auto flex items-center gap-1 opacity-75 transition-opacity duration-fast hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none"
>
```

### 5B. `packages/web/src/components/assistant/ConversationRail.tsx`（L727–731 / L799 / L857–871）
```tsx
// 1) L727–731：保留折叠即卸载 DOM 语义（匹配 ConversationRail.test.tsx:114-120），展开时带轻淡入
{expanded ? (
  <div data-workspace-group-body={groupId} className="ui-enter-pop ui-drop-enter mt-0.5">
    {group.conversations.map(renderRow)}
  </div>
) : null}

// 2) L799 收起态「+」去重色：
className="ui-hit flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors hover:bg-subtle-2"

// 3) L857–871 展开态「新对话」降为精致轮廓抬升键（保留 WorkspacePickerMenu 行为）：
<Button
  type="button"
  aria-label="新建会话"
  aria-haspopup="menu"
  aria-expanded={pickerOpen}
  title="新建会话（可选择工作区）"
  onClick={() => setPickerOpen((open) => !open)}
  busy={opening}
  size="md"
  variant="ghost"
  className="w-full justify-center border border-line bg-surface text-ink hover:bg-subtle-2"
>
  <PlusIcon width={16} height={16} aria-hidden="true" />
  新对话
</Button>
```

### 5C. `packages/web/src/components/AccountMenu.tsx`（L63–92 移除重复「设置」）
```tsx
      {menuOpen ? (
        <div
          role="menu"
          aria-label="账户菜单"
          className="ui-popover-surface absolute bottom-full left-0 right-0 z-50 mb-1 ui-float rounded-lg p-1 text-ui-sm"
          data-placement="up"
          data-align="start"
        >
          <button
            type="button"
            role="menuitem"
            className="block w-full rounded-sm px-2 py-1.5 text-left text-danger hover:bg-subtle-3"
            onClick={() => {
              setMenuOpen(false);
              setConfirmLogout(true);
            }}
          >
            退出登录
          </button>
        </div>
      ) : null}
```

### 5D. `packages/web/src/components/NotificationCenter.tsx`（L57–63 清理废弃 `staff` 标签）
```ts
const FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "task", label: "任务" },
  { id: "approval", label: "待确认" },
  { id: "team", label: "团队" },
];
```
> 保留 L38 `KIND_LABEL.staff` 与 L120–124 `jump()` 历史兜底；同步将 `NotificationCenter.test.tsx` L302–343 对 `"幕僚"` 筛选按钮的断言改为 `"团队"`（`makeItem({ kind: "team", title: "团队丙", teamId: "t1" })`）。

### 5E. `packages/web/src/components/BootWave.tsx`（L141–150 & L431/435 收齐 `1.3s` 残余至 `550ms`）
```css
  /* 保持 WAVE_MS = 550 / SKIP_AFTER_MS = 1500 / FALLBACK_MS = 4000 与 splash-config.js 一致 */
  .boot-wave .ripple {
    position: absolute; left: 50%; top: 50%;
    width: 40px; height: 40px;
    border: 1.5px solid var(--ink, #1a1a1a); border-radius: 50%;
    opacity: 0;
    animation: boot-ripple-expand 550ms ease-out forwards;
  }
  .boot-wave .ripple:nth-of-type(1) { animation-delay: 0s; }
  .boot-wave .ripple:nth-of-type(2) { animation-delay: 0.12s; }
  .boot-wave .ripple:nth-of-type(3) { animation-delay: 0.24s; }
```
```ts
// playSound() L431 & L435：与 WAVE_MS = 550ms 对齐
gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.55);
// ...
osc.stop(ctx.currentTime + 0.55); osc2.stop(ctx.currentTime + 0.55);
```

### 5F. `packages/web/src/components/ToolApprovalModal.tsx`（L229–234 `3px` 左侧危险竖条）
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

### 5G. `packages/web/src/components/CommandPalette.tsx`（仅改 L583 / L610 / L641–643 视觉类）
```tsx
// L583 面板叠加 .ui-dialog-panel（保留 ui-overlay-shadow）：
className="ui-dialog-panel w-[560px] max-w-[92vw] overflow-hidden rounded-xl border border-line bg-surface ui-overlay-shadow has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"

// L610 输入框底线收轻：
className="w-full border-b border-line-soft px-3.5 py-2.5 text-ui-md outline-hidden placeholder:text-muted"

// L641–643 选中行增加 2px 朱砂左侧锚点（未选中补透明左框防 2px 横跳）：
className={`flex cursor-pointer items-center gap-2.5 border-l-2 px-3 py-1.5 text-ui-sm ${
  selected ? "border-l-accent bg-subtle-3" : "border-l-transparent"
}`}
```
