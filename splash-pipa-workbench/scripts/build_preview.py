"""
单一真源构建脚本：同时生成
1. preview/splash-combined.html  —— 浏览器本地预览版（带「切换深/浅色 (T)」「重播开屏 (R)」调试按钮）
2. handoff/splash.html           —— 生产就绪版（可直接覆盖 packages/desktop/splash.html，无预览控件，视频路径指向 ./assets/）

时间轴（1.0x 原速 4.75s 1080p 60fps 开屏）：
- 0 ~ 3250ms      (WRITE_MS = 3250) : 1080p 60fps 视频以 1.0x 原速书写 + 起笔音 playWriteSound()
- 3250 ~ 4750ms   (SPLASH_MS = 1500): 视频完成落笔定格，24 颗粒子从四边聚拢 + 聚集音 playGatherSound()，4650ms 点亮 #core
- 4750 ~ 4950ms   (GAP_MS = 200)    : 200ms 静默停顿
- 4950 ~ 6250ms   (WAVE_MS = 1300)  : 主进程关闭 splash 并触发 Web 端 BootWave 声波揭示主界面
"""
import os

ROOT = os.path.join(os.path.dirname(__file__), "..")
PREVIEW_HTML = os.path.join(ROOT, "preview", "splash-combined.html")
HANDOFF_DIR = os.path.join(ROOT, "handoff")
HANDOFF_HTML = os.path.join(HANDOFF_DIR, "splash.html")


def render_html(is_preview: bool) -> str:
    video_prefix = "../assets" if is_preview else "./assets"

    preview_css = """
  /* ---- 预览控制条（生产版已剔除） ----
     UPG-SPLASH-SELECT-001 / BUTTON-001：预览控件也按产品口径做几何与态——
     主题从「单键循环」改成 系统/浅色/深色 分段控件，另加「减弱动态」开关，
     按钮 36px 高 / 13px / 500 / 圆角 8，150ms 悬停抬升与 90ms 按压。 */
  .preview-bar {
    position: fixed;
    right: 16px;
    bottom: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 20;
    padding: 8px 10px;
    border: 1px solid var(--line-strong);
    border-radius: 12px;
    background: var(--surface);
  }
  .seg {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: var(--subtle);
  }
  .seg-btn {
    position: relative;
    height: 28px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 180ms cubic-bezier(.22, 1, .36, 1), color 180ms cubic-bezier(.22, 1, .36, 1);
  }
  .seg-btn::after { content: ""; position: absolute; inset: -6px; }
  .seg-btn:hover { color: var(--ink); }
  .seg-btn[aria-checked="true"] {
    background: var(--surface);
    color: var(--ink);
    box-shadow: 0 1px 2px var(--ink-soft);
  }
  .switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: color 180ms cubic-bezier(.2, .8, .2, 1);
  }
  .switch::after { content: ""; position: absolute; inset: -8px -4px; }
  .switch:hover { color: var(--ink); }
  .switch-track {
    position: relative;
    display: inline-block;
    width: 40px;
    height: 24px;
    border-radius: 999px;
    background: var(--line-strong);
    transition: background-color 180ms cubic-bezier(.2, .8, .2, 1);
  }
  .switch-knob {
    position: absolute;
    left: 3px;
    top: 3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--surface);
    box-shadow: 0 1px 2px var(--ink-soft);
    transition: transform 180ms cubic-bezier(.2, .8, .2, 1);
  }
  .switch[aria-checked="true"] .switch-track { background: var(--seal); }
  .switch[aria-checked="true"] .switch-knob { transform: translateX(16px); }
  .switch:active .switch-knob { transform: scaleX(1.22); }
  .switch[aria-checked="true"]:active .switch-knob { transform: translateX(16px) scaleX(1.22); }
  .pv-btn {
    position: relative;
    height: 36px;
    padding: 0 14px;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 150ms cubic-bezier(.2, .8, .2, 1), transform 150ms cubic-bezier(.2, .8, .2, 1);
  }
  .pv-btn::after { content: ""; position: absolute; inset: -4px; }
  .pv-btn:hover { transform: translateY(-1px); background: var(--subtle); }
  .pv-btn:active { transform: translateY(1px) scale(.985); }
  .ui-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 16px;
    height: 16px;
    margin-left: 6px;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--subtle);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1;
    color: var(--muted);
  }
  .preview-bar :is(.seg-btn, .switch, .pv-btn):focus-visible {
    outline: 2px solid var(--seal);
    outline-offset: 2px;
    transition-duration: 0s;
  }
  @media (prefers-reduced-motion: reduce) {
    .seg-btn, .switch, .switch-track, .switch-knob, .pv-btn { transition: none !important; }
    .pv-btn:hover, .pv-btn:active { transform: none; }
    .switch:active .switch-knob, .switch[aria-checked="true"]:active .switch-knob { transform: none; }
  }""" if is_preview else ""

    preview_dom = """
<div class="preview-bar" role="group" aria-label="开屏预览控制">
  <div class="seg" role="radiogroup" aria-label="主题">
    <button type="button" class="seg-btn" role="radio" aria-checked="true" data-theme-mode="system">系统</button>
    <button type="button" class="seg-btn" role="radio" aria-checked="false" data-theme-mode="light">浅色</button>
    <button type="button" class="seg-btn" role="radio" aria-checked="false" data-theme-mode="dark">深色</button>
  </div>
  <button type="button" class="switch" id="btnReduced" role="switch" aria-checked="false"><span class="switch-track"><span class="switch-knob"></span></span><span>减弱动态</span></button>
  <button type="button" class="pv-btn" id="btnReplay">重播开屏<kbd class="ui-kbd">R</kbd></button>
</div>""" if is_preview else ""

    preview_js = """
  // 主题从「单键循环」改成 系统/浅色/深色 分段控件；再补一个「减弱动态」开关，
  // 让验收人不必去改系统设置就能看到 reduced-motion 分支。
  var themeButtons = Array.prototype.slice.call(document.querySelectorAll('.seg-btn'));
  function applyThemeMode(mode) {
    if (mode === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', mode);
    themeButtons.forEach(function (btn) {
      btn.setAttribute('aria-checked', String(btn.getAttribute('data-theme-mode') === mode));
    });
  }
  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { applyThemeMode(btn.getAttribute('data-theme-mode')); });
  });
  applyThemeMode(document.documentElement.getAttribute('data-theme') || 'system');

  var reducedBtn = document.getElementById('btnReduced');
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncReduced() {
    var on = document.documentElement.classList.contains('is-reduced-motion');
    reducedBtn.setAttribute('aria-checked', String(on));
    reducedBtn.setAttribute('title', on ? '恢复动效（只影响本次预览）' : '减弱动态（只影响本次预览）');
  }
  reducedBtn.addEventListener('click', function () {
    document.documentElement.classList.toggle('is-reduced-motion');
    syncReduced();
    startSequence();
  });
  if (prefersReduced.matches) document.documentElement.classList.add('is-reduced-motion');
  if (typeof prefersReduced.addEventListener === 'function') {
    prefersReduced.addEventListener('change', function () {
      if (prefersReduced.matches) document.documentElement.classList.add('is-reduced-motion');
      syncReduced();
      startSequence();
    });
  }
  syncReduced();

  document.getElementById('btnReplay').addEventListener('click', startSequence);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'r' || e.key === 'R') startSequence();
    if (e.key === 't' || e.key === 'T') {
      var mode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyThemeMode(mode);
    }
  });""" if is_preview else ""

    return f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>和鸣</title>
<script>
  // REQ-005: 主题必须在首帧前定下来，否则暗色用户会看到一帧白底黑字闪屏。
  // 优先级：主进程注入的 ?theme=dark|light（记忆主题）> 系统 prefers-color-scheme。
  // 没有显式参数时不写 data-theme，交给下方 @media 规则跟随系统。
  (function () {{
    var param = new URLSearchParams(location.search).get("theme");
    if (param === "dark" || param === "light") {{
      document.documentElement.setAttribute("data-theme", param);
    }}
  }})();
</script>
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}

  /* 字体（UPG-SPLASH-DESIGN-001）：三份 woff2 与 packages/web/src/assets/fonts 同源，
     由本脚本按 video_prefix 指向 ../assets/fonts（预览）或 ./assets/fonts（生产版）。
     handoff 覆盖 packages/desktop/splash.html 时，必须把 assets/fonts 一并复制过去，
     否则会静默回退到系统字体（字体不缺失不会报错，只会看起来"不是和鸣"）。 */
  @font-face {{
    font-family: "Instrument Sans";
    src: url("{video_prefix}/fonts/instrument-sans-latin.woff2") format("woff2");
    font-weight: 400 700;
    font-style: normal;
    font-display: swap;
  }}
  @font-face {{
    font-family: "DM Mono";
    src: url("{video_prefix}/fonts/dm-mono-400-latin.woff2") format("woff2");
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }}
  @font-face {{
    font-family: "DM Mono";
    src: url("{video_prefix}/fonts/dm-mono-500-latin.woff2") format("woff2");
    font-weight: 500;
    font-style: normal;
    font-display: swap;
  }}
  html, body {{
    width: 100%;
    height: 100%;
    font-family: var(--font-body);
  }}

  /* 浅色为默认值；暗色覆盖见下方 [data-theme] 与 @media。
     Editorial Ink 2.5：暖纸地面 + 朱砂印记，与 packages/desktop/splash.html 同源
     （两处令牌要一起改；本文件由 scripts/build_preview.py 生成，改生成器而不是直接改产物）。 */
  html {{
    --splash-bg: #fbfaf7;
    --ink: #1a1a1a;
    --ink-soft: rgba(26, 26, 26, 0.22);
    --seal: #a63d2e;
    --surface: #ffffff;
    --subtle: #f7f6f2;
    --muted: #6f6f6f;
    --line-strong: rgba(26, 26, 26, 0.22);

    /* 字体栈（UPG-SPLASH-DESIGN-001）：主 Web 的同名可变字重 woff2，随 assets/fonts 走；
       不再用 -apple-system / Segoe UI 这类系统栈做首选。 */
    --font-body: "Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
    --font-mono: "DM Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

    /* 动效令牌（UPG-SPLASH-MOTION-001）：与 packages/web/src/lib/tokens.ts 的 MOTION
       同源，两条曲线就是「进入」与「机械」两档；不再散落写 ease / 自定义贝塞尔。 */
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
    --muted: #9aa0a8;
    --line-strong: #6b707a;
  }}
  @media (prefers-color-scheme: dark) {{
    html:not([data-theme]) {{
      --splash-bg: #16171a;
      --ink: #f2f4f7;
      --ink-soft: rgba(242, 244, 247, 0.22);
      --seal: #e0785f;
      --surface: #1a1b1f;
      --subtle: #111214;
      --muted: #9aa0a8;
      --line-strong: #6b707a;
    }}
  }}

  body {{
    background: var(--splash-bg);
    color: var(--ink);
    overflow: hidden;
  }}

  .scene {{
    position: relative;
    width: 100%;
    height: 100%;
    isolation: isolate;
  }}

  /* ---- 1080p 60fps 原速（4.75s）开屏视频舞台 ---- */
  .video-stage {{
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(94vw, calc(94vh * 16 / 9), 1520px);
    aspect-ratio: 16 / 9;
    pointer-events: none;
  }}
  .splash-video {{
    width: 100%;
    height: 100%;
    display: block;
    object-fit: contain;
    /* 浅色模式：纯白底正片叠底完全透明，保留锐利墨黑线稿 */
    mix-blend-mode: multiply;
  }}
  /* 深色模式：反相 + 滤色混合，原纯白底变为纯黑后在 #16171a 上 100% 隐形，墨线化为月白线 */
  html[data-theme="dark"] .splash-video {{
    filter: invert(1) brightness(0.92);
    mix-blend-mode: screen;
  }}
  @media (prefers-color-scheme: dark) {{
    html:not([data-theme]) .splash-video {{
      filter: invert(1) brightness(0.92);
      mix-blend-mode: screen;
    }}
  }}

  /* 手写「Heming」契约守卫节点：path 数据与 packages/web/src/components/wordmarkGlyphs.ts 逐字节一致
     （wordmark-drift.test.js 断言）。视觉上已由 1080p 视频承载，此处保持隐藏。 */
  .wordmark {{
    position: absolute;
    left: 0;
    top: 0;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
    fill: none;
    stroke: var(--ink);
  }}
  .wordmark.fading {{ opacity: 0; transition: opacity 200ms var(--m-ease-enter); }}
  /* UPG-SPLASH-BADGE-001：朱砂句点契约节点。手写视觉由 1080p 视频承载、本 SVG 仍隐藏，
     但句点要留在标记里——handoff 版覆盖 packages/desktop/splash.html 时靠它续命
     （那个文件已有 .wordmark-dot 的同名规则与 #wordmark-dot 圆点）。 */
  .wordmark-dot {{ fill: var(--seal); stroke: none; }}

  /* ---- 粒子与核心圆点（严格对齐 splash.test.js 断言） ---- */
  .particle {{
    position: absolute;
    width: 2px; height: 2px;
    background: var(--ink);
    border-radius: 50%;
    transition: transform 1.5s var(--m-ease-enter);
  }}
  /* UPG-SPLASH-BADGE-001：焦点盘去掉径向光晕（基准 §5.1 明令禁用），
     改成 32px 纯色平面圆盘——视频是高对比墨画，光晕只会把交界糊掉。 */
  .core {{
    position: absolute;
    left: 50%; top: 50%;
    width: 32px; height: 32px;
    background: var(--ink);
    border-radius: 50%;
    transform: translate(-50%, -50%) scale(0);
    transition: transform 400ms var(--m-ease-enter);
  }}
  .core.visible {{ transform: translate(-50%, -50%) scale(1); }}

  /* UPG-SPLASH-BADGE-001：落款朱砂句点。位置取自 1080p 视频最后一帧的收笔处
     （整幅 1920×1080 里墨迹最右端约 [0.951, 0.506]），以视频舞台百分比定位；
     与核心同拍点亮，减少动效下静态可见。 */
  .seal-dot {{
    position: absolute;
    left: 96.2%;
    top: 51%;
    width: 12px; height: 12px;
    margin: -6px 0 0 -6px;
    border-radius: 50%;
    background: var(--seal);
    opacity: 0;
    transform: scale(.6);
    transition: opacity 200ms var(--m-ease-enter), transform 200ms var(--m-ease-enter);
  }}
  .seal-dot.visible {{ opacity: 1; transform: scale(1); }}

  /* UPG-SPLASH-MOTION-001：减少动效下不做位移/缩放过渡，粒子与核心直接落位；
     同时覆盖系统偏好与工坊「减弱动态」开关（html.is-reduced-motion）两条路径。 */
  @media (prefers-reduced-motion: reduce) {{
    .particle, .core, .wordmark.fading, .seal-dot {{ transition: none !important; }}
  }}
  html.is-reduced-motion .particle,
  html.is-reduced-motion .core,
  html.is-reduced-motion .wordmark.fading,
  html.is-reduced-motion .seal-dot {{ transition: none !important; }}{preview_css}
</style>
</head>
<body>
<div class="scene" id="scene">
  <div class="video-stage" id="videoStage">
    <video class="splash-video" id="splashVideo" muted playsinline preload="auto">
      <source src="{video_prefix}/splash-heming-1080p.mp4" type="video/mp4" />
      <source src="{video_prefix}/splash-heming-1080p.webm" type="video/webm" />
    </video>
    <div class="seal-dot" id="sealDot" aria-hidden="true"></div>
  </div>

  <!-- 手写「Heming」：path 数据与 packages/web/src/components/wordmarkGlyphs.ts 逐字节一致 -->
  <svg class="wordmark" id="wordmark" viewBox="0 0 400 150" aria-hidden="true">
    <path d="M 55 23 C 53 47, 48 75, 44 99" />
    <path d="M 109 23 C 107 47, 102 75, 98 99" />
    <path d="M 49 65 C 63 62, 85 60, 101 59" />
    <path d="M 165 92 C 161 96, 149 99, 137 97 C 126 95, 121 88, 122 80 C 123 70, 133 63, 147 62 C 159 61, 167 67, 168 73 C 169 76, 169 77, 169 79 C 155 80, 139 80, 124 81" />
    <path d="M 187 101 L 187 73 C 187 63, 192 59, 197 59 C 202 59, 207 63, 207 73 L 207 101 L 207 73 C 207 63, 212 59, 217 59 C 222 59, 227 63, 227 73 L 227 101 L 227 73 C 227 63, 232 59, 237 59 C 242 59, 247 63, 247 73 L 247 101" />
    <path d="M 269 65 C 268 77, 267 89, 266 101" />
    <path d="M 269 49 L 269 53" />
    <path d="M 287 101 L 287 73 C 287 63, 292 59, 297 59 C 302 59, 307 63, 307 73 L 307 101" />
    <path d="M 327 65 C 335 55, 353 57, 354 71 C 355 85, 343 95, 331 93 C 322 91, 320 83, 324 77" />
    <path d="M 354 71 C 356 89, 356 107, 351 119 C 345 131, 329 129, 331 117 C 333 107, 345 105, 353 111" />
    <circle class="wordmark-dot" id="wordmark-dot" cx="371" cy="101" r="4" />
  </svg>
  <div class="core" id="core"></div>
</div>{preview_dom}

<script>
  var PARTICLE_COUNT = 24;
  var DURATION = 1500;          // 粒子聚拢段时长（与 splash-config.js 的 SPLASH_MS 一致）
  var WRITE_SEGMENT_MS = 3250;  // 1.0x 原速视频前半段（3250 + 1500 = 4750ms，与视频总长 4.75s 严丝合缝）

  /* ---- 粒子段（函数签名与位置完全遵循 splash.test.js 契约） ---- */

  /** 粒子在边上的位置：t∈[0,1] 沿该边铺满，端点恰好落在 margin 内缩框上。 */
  function particlePosition(side, t, w, h, margin) {{
    if (side === 0) return {{ x: t * (w - 2 * margin) + margin, y: margin }};
    if (side === 1) return {{ x: w - margin, y: t * (h - 2 * margin) + margin }};
    if (side === 2) return {{ x: t * (w - 2 * margin) + margin, y: h - margin }};
    return {{ x: margin, y: t * (h - 2 * margin) + margin }};
  }}

  function createParticles() {{
    var scene = document.getElementById('scene');
    var w = window.innerWidth, h = window.innerHeight, margin = 20;
    var perSide = Math.ceil(PARTICLE_COUNT / 4);
    var counts = [0, 0, 0, 0];
    var particles = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {{
      var p = document.createElement('div');
      p.className = 'particle';
      var side = i % 4;
      var t = perSide > 1 ? counts[side] / (perSide - 1) : 0;
      counts[side]++;
      var pos = particlePosition(side, t, w, h, margin);
      p.style.left = pos.x + 'px';
      p.style.top = pos.y + 'px';
      scene.appendChild(p);
      particles.push({{ el: p, x: pos.x, y: pos.y }});
    }}
    return particles;
  }}

  /* 粒子聚拢只跑一次 rAF（时间轴由 CSS transition 承担）；重播前必须取消，
     否则上一轮的 rAF 会去改已经被 remove() 的元素（UPG-SPLASH-MOTION-001）。 */
  var particleRaf = 0;

  function animateParticles(particles) {{
    var w = window.innerWidth, h = window.innerHeight;
    var cx = w / 2, cy = h / 2;
    particleRaf = requestAnimationFrame(function () {{
      particleRaf = 0;
      particles.forEach(function (p) {{
        p.el.style.transform = 'translate(' + (cx - p.x) + 'px,' + (cy - p.y) + 'px)';
      }});
    }});
    timers.push(setTimeout(function () {{
      document.getElementById('core').classList.add('visible');
      document.getElementById('sealDot').classList.add('visible');
    }}, DURATION - 100));
  }}

  /* ---- 音效 ----
     整页共用一个 AudioContext：两段音效各自 new 一个又不关，每点一次「重播开屏」就多占一条
     音频流，连着听几遍会越来越闷。pagehide 时统一关闭（与 packages/desktop/splash.html 同构）。 */
  var sharedCtx = null;

  function audioContext() {{
    if (sharedCtx) return sharedCtx;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    sharedCtx = new Ctor();
    return sharedCtx;
  }}

  function closeAudioContext() {{
    var ctx = sharedCtx;
    sharedCtx = null;
    if (!ctx) return;
    try {{ ctx.close(); }} catch (e) {{ /* 已关闭 */ }}
  }}

  window.addEventListener('pagehide', closeAudioContext);

  /** 自动播放策略：新建的 AudioContext 常处于 suspended，必须先 resume 才会出声。 */
  function readyAudio() {{
    var ctx = audioContext();
    if (!ctx) return Promise.resolve(null);
    if (!ctx.resume) return Promise.resolve(ctx);
    return ctx.resume().then(function () {{ return ctx; }}).catch(function () {{ return null; }});
  }}

  /** 音效1：粒子段「聚集」音（300Hz 正弦，80ms 淡入，1.2s 收干净）。 */
  function playGatherSound() {{
    readyAudio().then(function (c) {{
      if (!c) return;
      var now = c.currentTime;
      var osc = c.createOscillator(), gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = 300;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.10, now + 0.08);
      gain.gain.linearRampToValueAtTime(0, now + 1.2);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    }}).catch(function () {{ /* 音频不可用静默 */ }});
  }}

  /** 音效3：手写段「起笔」音（220→440Hz 上滑 1.2s + 笔尖落纸的极短噪声爆）。 */
  function playWriteSound() {{
    readyAudio().then(function (c) {{
      if (!c) return;
      var now = c.currentTime;

      // 上滑正弦：比聚集音更轻（峰值 0.06），避免开场过响
      var osc = c.createOscillator(), gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(440, now + 1.2);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
      gain.gain.linearRampToValueAtTime(0, now + 1.2);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 1.2);

      // 笔尖落纸：8ms 低通噪声爆
      var len = Math.floor(c.sampleRate * 0.008);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = buf;
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      var ng = c.createGain();
      ng.gain.value = 0.03;
      src.connect(lp); lp.connect(ng); ng.connect(c.destination);
      src.start(now);
    }}).catch(function () {{ /* 音频不可用静默 */ }});
  }}

  /* ---- 编排 ---- */

  var timers = [];
  var videoEl = document.getElementById('splashVideo');

  function startSequence() {{
    timers.forEach(clearTimeout);
    timers = [];
    if (particleRaf) {{ cancelAnimationFrame(particleRaf); particleRaf = 0; }}
    document.querySelectorAll('.particle').forEach(function (el) {{ el.remove(); }});
    var core = document.getElementById('core');
    core.classList.remove('visible');
    // 清掉上一轮「减少动效」写的 inline transition，否则切回正常动效后核心永远不做缩放。
    core.style.removeProperty('transition');
    var sealDot = document.getElementById('sealDot');
    sealDot.classList.remove('visible');
    sealDot.style.removeProperty('transition');

    // 系统偏好 OR 预览控制条上的「减弱动态」开关（只影响本次预览，不改系统设置）。
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.classList.contains('is-reduced-motion');
    if (reduced) {{
      // 立即静音：减少动效不该还在放上一轮的余音（关掉共享 ctx，下次正常播放会重建）。
      closeAudioContext();
      videoEl.pause();
      if (isFinite(videoEl.duration) && videoEl.duration > 0) {{
        videoEl.currentTime = Math.max(0, videoEl.duration - 0.05);
      }}
      core.style.transition = 'none';
      core.classList.add('visible');
      sealDot.style.transition = 'none';
      sealDot.classList.add('visible');
      return;
    }}

    videoEl.pause();
    videoEl.currentTime = 0;
    videoEl.playbackRate = 1.0;
    var playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {{
      playPromise.catch(function () {{}});
    }}

    playWriteSound();
    timers.push(setTimeout(function () {{
      var particles = createParticles();
      animateParticles(particles);
      playGatherSound();
    }}, WRITE_SEGMENT_MS));
  }}{preview_js}

  startSequence();
</script>
</body>
</html>
'''


def main():
    os.makedirs(HANDOFF_DIR, exist_ok=True)
    with open(PREVIEW_HTML, "w", encoding="utf-8") as f:
        f.write(render_html(is_preview=True))
    with open(HANDOFF_HTML, "w", encoding="utf-8") as f:
        f.write(render_html(is_preview=False))
    print(f"Generated preview: {PREVIEW_HTML} ({os.path.getsize(PREVIEW_HTML)/1024:.1f} KB)")
    print(f"Generated handoff: {HANDOFF_HTML} ({os.path.getsize(HANDOFF_HTML)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
