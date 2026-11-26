"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { WRITE_MS, SPLASH_MS, GAP_MS, WAVE_MS, BOOT_TOTAL_MS } = require("./splash-config");

const html = fs.readFileSync(path.join(__dirname, "splash.html"), "utf8");

test("splash.html 包含粒子容器", () => {
  assert.ok(html.includes('id="scene"'));
  assert.ok(html.includes("'particle'"));
});

test("splash.html 包含核心圆点", () => {
  assert.ok(html.includes('id="core"'));
  assert.ok(html.includes("border-radius: 50%"));
});

test("splash.html 包含 Web Audio 琵琶丝弦音效", () => {
  assert.ok(html.includes("AudioContext"));
  assert.ok(html.includes("function pluckSilkString"));
});

test("splash.html 包含 prefers-reduced-motion 检测", () => {
  assert.ok(html.includes("prefers-reduced-motion"));
});

test("splash.html 粒子段与手写段时长与 splash-config 保持一致", () => {
  assert.ok(html.includes(`var DURATION = ${SPLASH_MS};`), "粒子段时长必须等于 SPLASH_MS");
  assert.ok(html.includes(`var WRITE_SEGMENT_MS = ${WRITE_MS};`), "手写段时长必须等于 WRITE_MS");
});

// ── 全长度时间轴：与工作台 1080p 原速版 1:1 对齐（3250 + 1500 + 200 + 1300）──
test("启动时间轴保持工作台全长度 6.25s（不再压缩）", () => {
  assert.equal(WRITE_MS, 3250);
  assert.equal(SPLASH_MS, 1500);
  assert.equal(GAP_MS, 200);
  assert.equal(WAVE_MS, 1300);
  assert.equal(BOOT_TOTAL_MS, 6250);
  assert.equal(BOOT_TOTAL_MS, WRITE_MS + SPLASH_MS + GAP_MS + WAVE_MS);
});

test("splash.html 只依赖最小 splash preload，不触碰主 preload", () => {
  assert.ok(html.includes("window.hemingSplash"));
  assert.ok(!html.includes("window.heming."));
});

// ── 核心圆点必须在 splash 存活期内出现 ──
// 回归：`.core` 曾带 `transition ... 1.4s` 延迟，而 .visible 在 DURATION-100ms 才加上，
// 于是圆点要到最后才开始放大——splash 在 ~1.35s 就被主进程关闭，永远看不到。
test("splash.html 核心圆点无 transition-delay（否则 2.8s 才起放大，早于关闭）", () => {
  const coreRule = html.slice(html.indexOf(".core {"), html.indexOf(".core.visible"));
  // UPG-DESK-MOTION-002：缓动从通用 `ease` 换成项目统一的入场曲线，
  // 但「无 delay」这条不变——这里接受两种写法，下面仍断言时间值只有一个。
  assert.ok(
    /transition:\s*transform 0\.4s (ease|cubic-bezier\(\.22, 1, \.36, 1\));/.test(coreRule),
    "核心圆点过渡应为无 delay 的 `transition: transform 0.4s <easing>;`"
  );
  // 过渡简写只允许出现一个时间值（duration）；第二个即 delay
  const shorthand = coreRule.match(/transition:\s*transform[^;]*;/);
  assert.ok(shorthand, "未找到 .core 的 transition 声明");
  assert.equal(
    (shorthand[0].match(/\d+(\.\d+)?m?s/g) || []).length,
    1,
    `transition 简写不应含 delay：${shorthand[0]}`
  );
});

test("splash.html 核心圆点在动画结束前被点亮（早于 splash 关闭窗口）", () => {
  const m = html.match(/setTimeout\([\s\S]*?DURATION\s*-\s*(\d+)/);
  assert.ok(m, "未找到点亮核心圆点的定时器");
  const shownAt = SPLASH_MS - Number(m[1]);
  assert.ok(shownAt <= SPLASH_MS - 100, `点亮时刻 ${shownAt}ms 应在粒子段动画内`);
});

// ── 粒子沿四边真正铺满 ──
// 回归①：原 `t * w` / `t * h` 从 0 起步，粒子贴屏幕边缘（越出 margin 内缩框）。
// 回归②：`t = counts/perSide` 使 t 只到 5/6，每条边末端 1/6 永远没有粒子
//        （w=1200、margin=20 时上边最右只到 987px，右侧 213px 空白）。
// 直接从 splash.html 抽出 particlePosition 真实执行 —— 不是字符串匹配。
function loadParticlePosition() {
  const start = html.indexOf("function particlePosition");
  const end = html.indexOf("function createParticles");
  assert.ok(start > 0 && end > start, "未能在 splash.html 中定位 particlePosition");
  // eslint-disable-next-line no-new-func
  return new Function(
    html.slice(start, end) + "\nreturn particlePosition;"
  )();
}

test("粒子位置公式含两端：t∈[0,1] 时端点恰好落在 margin 内缩框上", () => {
  const particlePosition = loadParticlePosition();
  const w = 1200, h = 800, margin = 20;

  // 每条边的「起点 / 终点」坐标（含变化轴与固定轴）——穷举四边，避免断言互相掩盖
  const cases = [
    { side: 0, start: { x: margin, y: margin }, end: { x: w - margin, y: margin } },
    { side: 1, start: { x: w - margin, y: margin }, end: { x: w - margin, y: h - margin } },
    { side: 2, start: { x: margin, y: h - margin }, end: { x: w - margin, y: h - margin } },
    { side: 3, start: { x: margin, y: margin }, end: { x: margin, y: h - margin } },
  ];
  for (const c of cases) {
    assert.deepEqual(particlePosition(c.side, 0, w, h, margin), c.start, `side ${c.side} 起点`);
    assert.deepEqual(particlePosition(c.side, 1, w, h, margin), c.end, `side ${c.side} 终点`);
  }
});

test("每条边的粒子等距铺满整条边（末个粒子到达 w/h - margin，无 1/6 空白）", () => {
  const particlePosition = loadParticlePosition();
  const w = 1200, h = 800, margin = 20, perSide = 6;

  // 复刻 splash.html 的取点：t = i / (perSide - 1)，i ∈ [0, perSide)
  const sideCoords = (side) =>
    Array.from({ length: perSide }, (_, i) =>
      particlePosition(side, i / (perSide - 1), w, h, margin)
    );
  // side 0/2 沿上/下边 → 变化的是 x；side 1/3 沿右/左边 → 变化的是 y
  const alongX = [0, 2];
  const alongY = [1, 3];

  for (const side of alongX) {
    const xs = sideCoords(side).map((p) => p.x);
    assert.equal(xs[0], margin, `side ${side} 首粒子应贴左边内缩框`);
    assert.equal(xs[xs.length - 1], w - margin, `side ${side} 末粒子应到达右边内缩框`);
    const step = (w - 2 * margin) / (perSide - 1);
    for (let i = 1; i < xs.length; i++) {
      assert.ok(
        Math.abs(xs[i] - xs[i - 1] - step) < 1e-9,
        `side ${side} 第 ${i} 段间距 ${xs[i] - xs[i - 1]} ≠ ${step}`
      );
    }
  }
  for (const side of alongY) {
    const ys = sideCoords(side).map((p) => p.y);
    assert.equal(ys[0], margin, `side ${side} 首粒子应贴上边内缩框`);
    assert.equal(ys[ys.length - 1], h - margin, `side ${side} 末粒子应到达下边内缩框`);
  }

  // 反证：旧公式（除以 perSide）在同尺寸下末端差一整格，正是被修的空白
  const oldLast = ((perSide - 1) / perSide) * (w - 2 * margin) + margin;
  assert.ok(oldLast < w - margin - 150, "对照：旧公式末端确实差约一格");
});

test("createParticles 使用抽出的 particlePosition（公式不是死代码）", () => {
  assert.ok(html.includes("particlePosition(side, t, w, h, margin)"));
  assert.ok(html.includes("counts[side] / (perSide - 1)"));
  assert.ok(!html.includes("counts[side] / perSide"), "不应再用除以 perSide 的取点");
  assert.ok(!/\bt \* w\b/.test(html), "不应再使用贴边的 t * w");
  assert.ok(!/\bt \* h\b/.test(html), "不应再使用贴边的 t * h");
});

// ── UPG-DESK-DESIGN-003：字体自包含 + 音效有出口 + 减少动效覆盖粒子 ──
test("splash.html 自带 Instrument Sans（@font-face 指向真实分发的 woff2）", () => {
  const face = html.match(/@font-face \{[\s\S]*?\}/);
  assert.ok(face, "缺少 @font-face 声明（跳过提示会回落到 Segoe UI）");
  assert.ok(face[0].includes('font-family: "Instrument Sans"'));
  assert.ok(face[0].includes('url("./assets/fonts/instrument-sans-latin.woff2")'));
  assert.ok(face[0].includes('format("woff2")'));
  // 声明必须指向真实文件，否则打包后是 404 而不是「字稍微不同」
  const font = path.join(__dirname, "assets", "fonts", "instrument-sans-latin.woff2");
  assert.ok(fs.existsSync(font), "字体文件缺失：" + font);
  assert.ok(fs.statSync(font).size > 10240);
});

test("两段音效共用一个 AudioContext，并在 pagehide 关闭", () => {
  assert.ok(html.includes("var sharedCtx = null;"));
  assert.ok(html.includes("window.addEventListener('pagehide', closeAudioContext);"));
  assert.ok(html.includes("try { ctx.close(); } catch (e)"));
  // 只允许一处 new：两段音效各自 new 一个又不关，会一直占着音频线程
  assert.equal((html.match(/new Ctor\(\)/g) || []).length, 1);
  assert.ok(!html.includes("new (window.AudioContext || window.webkitAudioContext)()"));
  // 丝弦五声拨弦：经低通滤波自然衰减，不再使用生硬正弦滑频或 300Hz 连续蜂鸣
  assert.ok(html.includes("createBiquadFilter"));
  assert.ok(html.includes("exponentialRampToValueAtTime"));
  assert.ok(html.includes("pluckSilkString(c, 293.66"));
  assert.ok(html.includes("pluckSilkString(c, 587.33"));
});

// ── UPG-SPLASH-VIDEO-001：手写视觉由 1080p 视频承载（与工作台 preview 同一份素材）──
test("splash.html 用手写视频舞台承载「Heming」，素材真实存在", () => {
  assert.ok(html.includes('class="video-stage"'), "缺少视频舞台容器");
  assert.ok(html.includes('<video class="splash-video" id="splashVideo"'), "缺少视频节点");
  assert.ok(html.includes('src="./assets/splash-heming-1080p.webm"'));
  assert.ok(html.includes('src="./assets/splash-heming-1080p.mp4"'));
  assert.ok(
    html.indexOf('source src="./assets/splash-heming-1080p.webm"') <
      html.indexOf('source src="./assets/splash-heming-1080p.mp4"'),
    "VP9 WebM 必须排在 H.264 前",
  );
  // 素材必须随桌面包分发，否则打包后是黑屏而不是「稍后再播」
  for (const name of ["splash-heming-1080p.mp4", "splash-heming-1080p.webm"]) {
    const file = path.join(__dirname, "assets", name);
    assert.ok(fs.existsSync(file), "视频素材缺失：" + file);
    assert.ok(fs.statSync(file).size > 1024 * 1024, `视频素材过小，可能被占位文件顶替：${name}`);
  }
});

test("视频必须解包在 asar 外（Chromium 的 media 栈无法在 asar 里 seek）", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "package.json"), "utf8"));
  const unpack = pkg.build.asarUnpack || [];
  assert.ok(unpack.some((pattern) => pattern.startsWith("assets/")), "视频必须解包在 asar 外");
  assert.ok(unpack.includes("splash.html"), "splash.html 必须与视频保持同目录真实文件");
});

test("浅色正片叠底、暗色反相滤色——两套主题都不许出现白底方块", () => {
  assert.ok(html.includes("mix-blend-mode: multiply"));
  assert.ok(html.includes("filter: invert(1) brightness(0.92);"));
  assert.ok(html.includes("mix-blend-mode: screen;"));
  // 深色用户走的是 data-theme 与系统偏好两条路径，两条都要覆盖
  assert.ok(html.includes('html[data-theme="dark"] .splash-video'));
  assert.ok(html.includes("html:not([data-theme]) .splash-video"));
});

test("视频起不来时退回内嵌 SVG 运笔（不留一帧空画面）", () => {
  assert.ok(html.includes("videoEl.addEventListener('error', useWordmarkFallback);"));
  assert.ok(html.includes("playPromise.catch(useWordmarkFallback);"));
  assert.ok(html.includes("function useWordmarkFallback()"));
  assert.ok(html.includes("wordmark.classList.add('is-fallback')"));
  // 默认不可见：视觉交给视频，SVG 只是契约节点 + 兜底
  assert.match(html, /\.wordmark \{[\s\S]{0,300}opacity: 0;/);
  assert.ok(html.includes(".wordmark.is-fallback {"));
});

test("减少动效停在视频最后一帧，而不是黑场或空白", () => {
  const fn = html.slice(html.indexOf("function applyReducedMotion"));
  assert.ok(fn.includes("videoEl.pause();"));
  assert.ok(fn.includes("videoEl.currentTime = Math.max(0, videoEl.duration - 0.05);"));
  assert.ok(fn.includes("document.getElementById('sealDot').classList.add('visible');"));
});

test("减少动效也覆盖粒子，并支持运行中切换", () => {
  const media = html.slice(html.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(media.includes(".wordmark, .wordmark-dot, .core, .particle { transition: none !important;"));
  assert.ok(html.includes("html.is-reduced-motion .particle"));
  assert.ok(html.includes("reducedQuery.addEventListener('change'"));
  assert.ok(html.includes("document.documentElement.classList.add('is-reduced-motion')"));
  // 减少动效下跳过提示必须直接可见（此前只有 CSS 有，JS 分支没置类名）
  const fn = html.slice(html.indexOf("function applyReducedMotion"));
  assert.ok(fn.includes("document.getElementById('skip-hint').classList.add('visible');"));
});
