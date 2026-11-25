# Agent 4 可直接抄写示例代码配方（EXAMPLES）

> **⚠ 2026-11-25 变更通告（优先级高于本文后面的 1.9s 描述）**：用户明确要求「开屏动画统一为全长度，不要缩短」，上一轮 `UPG-DESK-MOTION-002` 的 1.9s 压缩已被推翻。现行口径为 `WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`（splash 可见 4950ms，非首次启动仍走 ≤600ms 快路径）。本文后文凡出现 620 / 640 / 90 / 550 / 1900 或「锁定 1.9s」字样，均属该轮压缩期的历史记录，以 `packages/desktop/splash-config.js` 与 `REPORT.md` 第 6 节为准。

> **基线锚定**：以下全部路径、行号与代码上下文均核对自 `D:\Heming`（`d.415.4.198.14`）当前真实源码，并已逐条比对 `splash.test.js`、`wordmark-drift.test.js`、`BootWave.test.tsx`、`WordmarkWrite.test.tsx`、`designScales.test.ts` 与 `shard6Visual.test.ts` 的全部静态及行为断言。

---

## 配方 1：`packages/web/src/components/BootWave.tsx` 收口残留 `1.3s` 涟漪与音效

> **守卫提示**：
> - 严禁改动 `WAVE_MS = 550`、`SKIP_AFTER_MS = 1500`、`FALLBACK_MS = 4000`、`SKIP_HINT_DELAY_MS = 300`、`background: var(--surface, #ffffff)`；
> - `STYLES` 中 `pointer-events: none` 必须维持 **恰好 2 次**（`BootWave.test.tsx:131`）。

### 1A. CSS 波纹收敛至 `550ms` + `prefers-reduced-motion`（替换 `BootWave.tsx:141-165`）
```ts
  .boot-wave .ripple {
    position: absolute; left: 50%; top: 50%;
    width: 40px; height: 40px;
    border: 1.5px solid var(--ink, #1a1a1a); border-radius: 50%;
    opacity: 0;
    animation: boot-ripple-expand 550ms var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1)) forwards;
  }
  .boot-wave .ripple:nth-of-type(1) { animation-delay: 0s; }
  .boot-wave .ripple:nth-of-type(2) { animation-delay: 0.11s; }
  .boot-wave .ripple:nth-of-type(3) { animation-delay: 0.22s; }
  @keyframes boot-ripple-expand {
    0% { opacity: 0.52; transform: translate(-50%,-50%) scale(1); }
    100% { opacity: 0; transform: translate(-50%,-50%) scale(28); }
  }
  /* 跳过提示：只是「告诉你有这个出口」，不抢动画的视觉重心。 */
  .boot-wave-skip-hint {
    position: absolute; left: 0; right: 0; bottom: 24px;
    text-align: center;
    font-size: var(--text-ui-sm); line-height: 1.5;
    color: var(--muted);
    pointer-events: none;
    opacity: var(--skip-hint-opacity, 0);
    transition: opacity var(--transition-duration-slow) var(--ease-out-soft);
  }
  @media (prefers-reduced-motion: reduce) {
    .boot-wave .ripple { animation: none !important; opacity: 0; }
    .boot-wave-skip-hint { transition: none !important; }
  }
```

### 1B. 音效收敛至 `0.55s` 与资源释放（替换 `BootWave.tsx:416-437`）
```ts
/** Web Audio 合成声波音效（零外部资源，对齐 WAVE_MS = 550ms）；音频不可用时静默。 */
function playSound(): void {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const start = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 440;
      osc2.type = "sine";
      osc2.frequency.value = 660; // 纯五度轻泛音，克制温和

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.06);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        void ctx.close().catch(() => {});
      };
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.55);
      osc2.stop(now + 0.55);
    };
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      void ctx.resume().then(start).catch(() => {
        void ctx.close().catch(() => {});
      });
    } else {
      start();
    }
  } catch { /* 音频不可用静默 */ }
}
```
> 注：同时清理 `BootWave.tsx:169-172` 注释里的 `1.3s` / `3s` 描述为 `550ms` 与 `1.9s`；在 `BootWave.test.tsx` 增加对 CSS `.ripple` 不含 `1.3s`、包含 `550ms` 及 `prefers-reduced-motion` 规则的断言。

---

## 配方 2：`packages/web/src/components/WordmarkWrite.tsx` 笔势减速、朱砂句点与降级

> **守卫提示**：
> - `WRITE_DRAW_MS = 500`、`WRITE_HOLD_MS = 120`、`WRITE_FADE_MS = 150`、`LETTER_GAP_MS = 45` 与 `strokeProgress(t, timing)` 线性语义不可改动（`WordmarkWrite.test.tsx` & `shard6Visual.test.ts:1323-1328`）。

### 2A. 样式补齐朱砂句点与入场缓动（替换 `WordmarkWrite.tsx:86-103`）
```ts
const STYLES = `
  .wordmark-write {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    pointer-events: none;
    transition: opacity ${WRITE_FADE_MS}ms var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1));
  }
  .wordmark-write.fading { opacity: 0; }
  .wordmark-write svg {
    width: min(420px, 46vw); height: auto;
    fill: none;
    stroke: var(--ink, #1a1a1a);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
    overflow: visible;
  }
  .wordmark-write .wordmark-dot {
    fill: var(--seal, #a63d2e);
    stroke: none;
    opacity: 0;
    transition: opacity 220ms var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1));
  }
  .wordmark-write .wordmark-dot.visible { opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    .wordmark-write, .wordmark-write .wordmark-dot { transition: none !important; }
    .wordmark-write .wordmark-dot { opacity: 1; }
  }
`;
```

### 2B. 收笔减速曲线、朱砂句点同步与独立 `reduced-motion` 守卫（替换 `WordmarkWrite.tsx:117-186`）
```tsx
export function WordmarkWrite({ onDone }: WordmarkWriteProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [fading, setFading] = useState(false);
  const [dotVisible, setDotVisible] = useState(false);
  const onDoneRef = useRef(onDone);
  const doneRef = useRef(false);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const paths = Array.from(svgRef.current?.querySelectorAll("path") ?? []);
    if (paths.length === 0) {
      onDoneRef.current();
      return;
    }

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      paths.forEach((p) => {
        p.style.strokeDasharray = "none";
        p.style.strokeDashoffset = "0";
      });
      setDotVisible(true);
      if (!doneRef.current) {
        doneRef.current = true;
        onDoneRef.current();
      }
      return;
    }

    const lengths = paths.map(pathLength);
    const schedule = buildWriteSchedule(lengths, STROKE_LETTERS, WRITE_DRAW_MS, LETTER_GAP_MS);
    paths.forEach((p, i) => {
      p.style.strokeDasharray = String(lengths[i]);
      p.style.strokeDashoffset = String(lengths[i]);
    });

    let raf: number | null = null;
    let fadeTimer: number | null = null;
    let doneTimer: number | null = null;
    let t0: number | null = null;

    const tick = (now: number) => {
      if (t0 === null) t0 = now;
      const t = now - t0;
      for (let i = 0; i < paths.length; i++) {
        const raw = strokeProgress(t, schedule[i]);
        // 与 desktop/splash.html:200 对齐收笔减速（不修改 strokeProgress 纯函数本身）
        const prog = raw >= 1 ? 1 : 1 - Math.pow(1 - raw, 2.2);
        paths[i].style.strokeDashoffset = String(schedule[i].len * (1 - prog));
      }
      if (t < WRITE_DRAW_MS) {
        raf = requestAnimationFrame(tick);
        return;
      }
      raf = null;
      setDotVisible(true);
      fadeTimer = window.setTimeout(() => setFading(true), WRITE_HOLD_MS);
      doneTimer = window.setTimeout(() => {
        if (doneRef.current) return;
        doneRef.current = true;
        onDoneRef.current();
      }, WRITE_HOLD_MS + WRITE_FADE_MS);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div className={`wordmark-write${fading ? " fading" : ""}`} aria-hidden="true">
      <style>{STYLES}</style>
      <svg ref={svgRef} viewBox={WORDMARK_VIEWBOX} role="img" aria-label="Heming">
        {WORDMARK_STROKES.map((s, i) => (
          <path key={i} d={s.d} />
        ))}
        <circle className={`wordmark-dot${dotVisible ? " visible" : ""}`} cx="371" cy="101" r="4" />
      </svg>
    </div>
  );
}
```

---

## 配方 3：`packages/desktop/splash.html` 字体嵌入、3.0 令牌与音效/降级收敛

> **守卫提示**：
> - **绝对禁止**在 `packages/desktop/splash.html` 出现 `#ffffff`（`shard6Visual.test.ts:462`）；
> - 保留 `.particle { ... transition: transform 640ms cubic-bezier(0.22, 0.61, 0.36, 1); }`、`var DURATION = 640;`、`var WRITE_SEGMENT_MS = 620;`、`var DRAW_MS = 500;`；
> - 保留 `.core` 的 `transition: transform 0.4s cubic-bezier(.22, 1, .36, 1);` 与 `border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);`；
> - 保留 `@media (prefers-reduced-motion: reduce)` 里的 `.wordmark-dot { opacity: 1; }` 与 `.skip-hint { opacity: 1; transition: none !important; }`。

### 3A. 补全 `@font-face` 与 Editorial Ink 3.0 Token 映射（`packages/desktop/splash.html:18-46`）
```css
  * { margin: 0; padding: 0; box-sizing: border-box; }
  @font-face {
    font-family: "Instrument Sans";
    src: url("./assets/fonts/instrument-sans-latin.woff2") format("woff2");
    font-weight: 400 700;
    font-style: normal;
    font-display: swap;
  }
  html, body { width: 100%; height: 100%; }
  /* 浅色为默认值；暗色覆盖见下方 [data-theme] 与 @media。 */
  html {
    --splash-bg: #fbfaf7;
    --ink: #1a1a1a;
    --muted: #6f6f6f;
    --subtle-2: oklch(0.958 0.006 85);
    /* UPG-DESK-BADGE-002：品牌朱砂；首帧闪屏也要有印章的那一点红。 */
    --seal: #a63d2e;
    --m-ease-enter: cubic-bezier(.22, 1, .36, 1);
  }
  html[data-theme="dark"] {
    --splash-bg: #16171a;
    --ink: #f2f4f7;
    --muted: #9aa0a8;
    --subtle-2: oklch(0.222 0.007 255);
    --seal: #e0785f;
  }
  @media (prefers-color-scheme: dark) {
    html:not([data-theme]) {
      --splash-bg: #16171a;
      --ink: #f2f4f7;
      --muted: #9aa0a8;
      --subtle-2: oklch(0.222 0.007 255);
      --seal: #e0785f;
    }
  }
```

### 3B. `prefers-reduced-motion` 补齐 `.particle` 与运行期动态切换（`packages/desktop/splash.html:114-118` & `L335-360`）
```css
  @media (prefers-reduced-motion: reduce) {
    .particle, .wordmark, .wordmark-dot, .core { transition: none !important; animation: none !important; }
    .wordmark-dot { opacity: 1; }
    .skip-hint { opacity: 1; transition: none !important; }
  }
```
```js
  /* ---- 音效（收敛至 1.9s 时间轴内，共享单个 AudioContext） ---- */
  var sharedAudioCtx = null;
  function getAudioCtx() {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    return sharedAudioCtx;
  }

  /** 音效1：粒子段「聚集」音（300Hz 正弦，淡入 0.14s，在 0.62s 内收尾）。 */
  function playGatherSound() {
    try {
      var ctx = getAudioCtx();
      if (!ctx) return;
      ctx.resume().then(function () {
        var now = ctx.currentTime;
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 300;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.10, now + 0.14);
        gain.gain.linearRampToValueAtTime(0, now + 0.62);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.62);
      }).catch(function () {});
    } catch (e) { /* 音频不可用静默 */ }
  }

  /** 音效3：手写段「起笔」音（220→440Hz 上滑，0.55s 收尾 + 8ms 落纸轻响）。 */
  function playWriteSound() {
    try {
      var ctx = getAudioCtx();
      if (!ctx) return;
      ctx.resume().then(function () {
        var now = ctx.currentTime;
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(440, now + 0.55);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.10);
        gain.gain.linearRampToValueAtTime(0, now + 0.55);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.55);

        var len = Math.floor(ctx.sampleRate * 0.008);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2400;
        var ng = ctx.createGain();
        ng.gain.value = 0.03;
        src.connect(lp); lp.connect(ng); ng.connect(ctx.destination);
        src.start(now);
      }).catch(function () {});
    } catch (e) { /* 音频不可用静默 */ }
  }
```
```js
  /* ---- 编排 ---- */
  function enterReducedState() {
    var core = document.getElementById('core');
    core.style.transition = 'none';
    core.classList.add('visible');
    document.getElementById('wordmark-dot').classList.add('visible');
    document.getElementById('skip-hint').classList.add('visible');
  }

  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motionQuery.matches) {
    enterReducedState();
  } else {
    playWriteSound();
    runWrite(function () {
      fadeOutWordmark();
      setTimeout(function () {
        playGatherSound();
        animateParticles(createParticles());
      }, Math.max(0, WRITE_SEGMENT_MS - DRAW_MS));
    });
  }
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', function (ev) {
      if (ev.matches) enterReducedState();
    });
  }
  window.addEventListener('pagehide', function () {
    if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
      sharedAudioCtx.close().catch(function () {});
    }
  });
```

---

## 配方 4：`splash-pipa-workbench/` 预览工作台升级与 `verify_handoff.js` 修复

### 4A. `splash-pipa-workbench/scripts/build_preview.py` Editorial Ink 3.0 微调（L265–307 & L504–605）
> **守卫提示**：必须保留 `shard6Visual.test.ts:691-870` 校验的 `--splash-bg: #fbfaf7;`、`--m-ease-enter`、`1.5s`、`.core` `400ms var(--m-ease-enter)`、`4.13 MB`/`8.67 MB` 等现有字面量。

```css
  /* 在 build_preview.py:265-285 追加 Editorial Ink 3.0 表面与高光别名 */
  html {{
    --splash-bg: #fbfaf7;
    --ink: #1a1a1a;
    --ink-soft: rgba(26, 26, 26, 0.22);
    --seal: #a63d2e;
    --surface: #ffffff;
    --subtle: #f7f6f2;
    --subtle-2: oklch(0.958 0.006 85);
    --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.72);
    --muted: #6f6f6f;
    --line-strong: rgba(26, 26, 26, 0.22);
    --font-body: "Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
    --font-mono: "DM Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    --m-ease-enter: cubic-bezier(.22, 1, .36, 1);
    --m-ease: cubic-bezier(.2, .8, .2, 1);
    --m-press: 90ms;
  }}
  html[data-theme="dark"] {{
    --splash-bg: #16171a;
    --ink: #f2f4f7;
    --ink-soft: rgba(242, 244, 247, 0.22);
    --seal: #e0785f;
    --surface: #1a1b1f;
    --subtle: #111214;
    --subtle-2: oklch(0.222 0.007 255);
    --shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.07);
    --muted: #9aa0a8;
    --line-strong: #6b707a;
  }}
```
- 并在 `.preview-bar`（`build_preview.py:39`）补入 `box-shadow: var(--shell-top-hi), 0 8px 24px rgb(0 0 0 / 0.12);`，在 `.core`（`build_preview.py:389`）补入发丝边 `border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);`。
- 运行 `python D:\Heming\splash-pipa-workbench\scripts\build_preview.py` 重新同步生成 `preview/splash-combined.html` 与 `handoff/splash.html`。

### 4B. 修复 `splash-pipa-workbench/scripts/verify_handoff.js:26-30`
```js
const coreRule = html.slice(html.indexOf(".core {"), html.indexOf(".core.visible"));
assert.ok(
  /transition:\s*transform (?:0\.4s ease|400ms var\(--m-ease-enter\));/.test(coreRule),
  ".core 过渡应为无 delay 的 400ms 入场过渡",
);
assert.ok(html.includes(".seal-dot"), "缺少落款朱砂句点 .seal-dot");
assert.ok(html.includes("@font-face"), "缺少内联 @font-face 字体声明");
assert.ok(html.includes("html.is-reduced-motion"), "缺少 html.is-reduced-motion 降级规则");
```
