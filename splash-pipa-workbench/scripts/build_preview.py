"""
生成自包含的桌面端开屏融合原型 preview/splash-combined.html。
使用用户提供的原版 30 帧 GIF 动画经 1.6x 超分锐化去底后的精灵图集 (assets/pipa-anim-atlas.png)，
通过 WebGL 屏幕空间导数锐化 (fwidth SDF) + 浅/深色主题 (--ink) 实时着色，
与和鸣原有的「手写 Heming -> 24 粒子聚拢 -> 核心圆点 #core -> BootWave 声波」完美融合。
"""
import base64
import os

ROOT = os.path.join(os.path.dirname(__file__), "..")
ATLAS_PATH = os.path.join(ROOT, "assets", "pipa-anim-atlas.png")
OUT_HTML = os.path.join(ROOT, "preview", "splash-combined.html")

with open(ATLAS_PATH, "rb") as f:
    b64_atlas = base64.b64encode(f.read()).decode("ascii")

html = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>和鸣</title>
<script>
  // REQ-005: 主题必须在首帧前定下来，否则暗色用户会看到一帧白底黑字闪屏。
  (function () {{
    var param = new URLSearchParams(location.search).get("theme");
    if (param === "dark" || param === "light") {{
      document.documentElement.setAttribute("data-theme", param);
    }}
  }})();
</script>
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: 100%; height: 100%; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }}

  html {{
    --splash-bg: #ffffff;
    --ink: #1a1a1a;
    --ink-soft: rgba(26, 26, 26, 0.22);
    --ink-shadow: rgba(26, 26, 26, .3);
  }}
  html[data-theme="dark"] {{
    --splash-bg: #16171a;
    --ink: #e8eaed;
    --ink-soft: rgba(232, 234, 237, 0.22);
    --ink-shadow: rgba(232, 234, 237, .3);
  }}
  @media (prefers-color-scheme: dark) {{
    html:not([data-theme]) {{
      --splash-bg: #16171a;
      --ink: #e8eaed;
      --ink-soft: rgba(232, 234, 237, 0.22);
      --ink-shadow: rgba(232, 234, 237, .3);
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
  }}

  /* ---- 琵琶少女原版逐帧动画舞台 (360:640 = 9:16) ---- */
  .pipa-stage {{
    position: absolute;
    left: 50%;
    top: 46%;
    transform: translate(-50%, -50%) scale(0.985);
    height: min(70vh, 640px);
    aspect-ratio: 360 / 640;
    opacity: 0;
    transition: opacity 0.65s ease, transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }}
  .pipa-stage.visible {{
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }}
  .pipa-canvas {{
    width: 100%;
    height: 100%;
    display: block;
  }}
  .pipa-overlay-svg {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }}

  /* 拨弦点的声波涟漪环（在粒子汇聚完成时触发，衔接 BootWave） */
  .pluck-ring {{
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.3;
    opacity: 0;
    transform-origin: 181px 368px;
  }}
  .pipa-stage.plucked .pluck-ring-1 {{
    animation: pluckRipple 1.05s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }}
  .pipa-stage.plucked .pluck-ring-2 {{
    animation: pluckRipple 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.14s forwards;
  }}
  @keyframes pluckRipple {{
    0% {{ opacity: 0.68; transform: scale(0.2); }}
    100% {{ opacity: 0; transform: scale(3.6); }}
  }}

  /* ---- 手写段「Heming」：置于人物下方，path 与 wordmarkGlyphs.ts 逐字节一致 ---- */
  .wordmark {{
    position: absolute;
    left: 50%;
    top: calc(46% + min(35vh, 320px) + 10px);
    transform: translate(-50%, 0);
    width: min(260px, 34vw);
    height: auto;
    opacity: 1;
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }}
  .wordmark.fading {{ opacity: 0; transition: opacity 200ms ease; }}

  /* ---- 粒子与核心圆点（严格对齐 splash.test.js 断言） ---- */
  .particle {{
    position: absolute;
    width: 2px; height: 2px;
    background: var(--ink);
    border-radius: 50%;
    transition: transform 1.5s cubic-bezier(0.22, 0.61, 0.36, 1);
  }}
  .core {{
    position: absolute;
    left: 50%; top: 50%;
    width: 32px; height: 32px;
    background: var(--ink);
    border-radius: 50%;
    transform: translate(-50%, -50%) scale(0);
    transition: transform 0.4s ease;
    box-shadow: 0 0 20px var(--ink-shadow);
  }}
  .core.visible {{ transform: translate(-50%, -50%) scale(1); }}

  /* ---- 预览控制栏（正式合入 packages/desktop/splash.html 时移除此块） ---- */
  .preview-bar {{
    position: fixed;
    right: 16px;
    bottom: 16px;
    display: flex;
    gap: 8px;
    z-index: 20;
  }}
  .preview-bar button {{
    padding: 6px 12px;
    font-size: 12px;
    border-radius: 999px;
    border: 1px solid var(--ink-soft);
    background: var(--splash-bg);
    color: var(--ink);
    cursor: pointer;
  }}
  .preview-bar button:hover {{
    border-color: var(--ink);
  }}
</style>
</head>
<body>
<div class="scene" id="scene">
  <div class="pipa-stage" id="pipaStage">
    <canvas class="pipa-canvas" id="pipaCanvas" width="576" height="1024"></canvas>
    <svg class="pipa-overlay-svg" id="pipaSvg" viewBox="0 0 360 640" aria-hidden="true">
      <circle class="pluck-ring pluck-ring-1" cx="181" cy="368" r="16" />
      <circle class="pluck-ring pluck-ring-2" cx="181" cy="368" r="16" />
    </svg>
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
  </svg>
  <div class="core" id="core"></div>
</div>

<div class="preview-bar">
  <button id="btnTheme">切换深/浅色 (T)</button>
  <button id="btnReplay">重播开屏 (R)</button>
</div>

<script>
  var ATLAS_DATA_URI = "data:image/png;base64,{b64_atlas}";

  var PARTICLE_COUNT = 24;
  var DURATION = 1500;      // 粒子聚拢段时长（与 splash-config.js 的 SPLASH_MS 一致）
  var WRITE_SEGMENT_MS = 1500;
  var DRAW_MS = 1250;
  var HOLD_MS = 150;
  var LETTER_GAP_MS = 55;
  var STROKE_LETTERS = [
    'H', 'H', 'H',
    'e',
    'm',
    'i', 'i',
    'n',
    'g', 'g',
  ];

  // 拨弦点在 360x640 坐标系中的位置
  var PLUCK_VB = {{ x: 181, y: 368 }};

  function getPluckViewportPoint() {{
    var svg = document.getElementById('pipaSvg');
    var rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) {{
      return {{ x: window.innerWidth / 2, y: window.innerHeight / 2 }};
    }}
    return {{
      x: rect.left + (PLUCK_VB.x / 360) * rect.width,
      y: rect.top + (PLUCK_VB.y / 640) * rect.height
    }};
  }}

  /* ============================================================================
   * 原版 30 帧 GIF 超分精灵图集 WebGL SDF 锐化播放器
   * - 6x5 网格共 30 帧（原始总时长 3000ms，与 WRITE_MS + SPLASH_MS 完全一致）
   * - 片元着色器使用 fwidth 屏幕空间自适应导数锐化线条边缘，任意高分屏下清晰不糊
   * - 实时读取 CSS --ink 变量着色，无缝适配浅色 (#1a1a1a) / 深色 (#e8eaed) 主题
   * ============================================================================ */
  var PipaFramePlayer = (function () {{
    var COLS = 6, ROWS = 5, TOTAL_FRAMES = 30;
    var FRAME_MS = 100; // 30 * 100ms = 3000ms
    var gl = null, prog = null, texReady = false;
    var uFrameOffsetLoc = null, uFrameScaleLoc = null, uInkColorLoc = null;
    var animStartAt = null;

    function parseInkRGB() {{
      var raw = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1a1a1a';
      if (raw.charAt(0) === '#') {{
        var hex = raw.slice(1);
        if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
        var num = parseInt(hex, 16);
        return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
      }}
      return [0.1, 0.1, 0.1];
    }}

    function syncResize(canvas) {{
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var tw = Math.max(1, Math.round(rect.width * dpr));
      var th = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {{
        canvas.width = tw;
        canvas.height = th;
      }}
    }}

    /** 前 3000ms 正向播完 0..29 帧；超出 3000ms 后采用无缝往返 (Ping-Pong) 循环避免跳帧 */
    function computeFrameIndex(elapsedMs) {{
      var step = Math.floor(elapsedMs / FRAME_MS);
      if (step < TOTAL_FRAMES) return step;
      var cycle = (TOTAL_FRAMES - 1) * 2; // 58
      var pos = step % cycle;
      return pos < TOTAL_FRAMES ? pos : cycle - pos;
    }}

    function init(canvas) {{
      gl = canvas.getContext('webgl', {{ alpha: true, antialias: true, premultipliedAlpha: true }});
      if (!gl) return;
      gl.getExtension('OES_standard_derivatives');

      var vsSrc = [
        'attribute vec2 a_pos;',
        'varying vec2 v_localUv;',
        'void main() {{',
        '  gl_Position = vec4(a_pos, 0.0, 1.0);',
        '  v_localUv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);',
        '}}'
      ].join('\\n');

      var fsSrc = [
        '#extension GL_OES_standard_derivatives : enable',
        'precision highp float;',
        'varying vec2 v_localUv;',
        'uniform sampler2D u_tex;',
        'uniform vec2 u_frameOffset;',
        'uniform vec2 u_frameScale;',
        'uniform vec3 u_inkColor;',
        'void main() {{',
        '  vec2 uv = u_frameOffset + clamp(v_localUv, 0.001, 0.999) * u_frameScale;',
        '  float rawA = texture2D(u_tex, uv).r;',
        '  #ifdef GL_OES_standard_derivatives',
        '    float fw = max(0.03, fwidth(rawA) * 0.82);',
        '    float sharpA = smoothstep(0.33 - fw, 0.33 + fw, rawA);',
        '    float a = mix(rawA, sharpA, 0.76);',
        '  #else',
        '    float a = smoothstep(0.16, 0.56, rawA);',
        '  #endif',
        '  // 画幅左右与底边轻柔羽化，使披散长发、广袖和裙摆自然融入开屏背景，无生硬方框边界',
        '  float edgeX = smoothstep(0.0, 0.035, v_localUv.x) * smoothstep(1.0, 0.965, v_localUv.x);',
        '  float edgeY = smoothstep(1.0, 0.94, v_localUv.y);',
        '  a *= edgeX * edgeY;',
        '  gl_FragColor = vec4(u_inkColor * a, a);',
        '}}'
      ].join('\\n');

      function compile(type, src) {{
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      }}
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      var quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      var aPos = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      uFrameOffsetLoc = gl.getUniformLocation(prog, 'u_frameOffset');
      uFrameScaleLoc = gl.getUniformLocation(prog, 'u_frameScale');
      uInkColorLoc = gl.getUniformLocation(prog, 'u_inkColor');
      gl.uniform2f(uFrameScaleLoc, 1.0 / COLS, 1.0 / ROWS);

      var tex = gl.createTexture();
      var img = new Image();
      img.onload = function () {{
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        texReady = true;
      }};
      img.src = ATLAS_DATA_URI;

      function tick(now) {{
        if (animStartAt === null) animStartAt = now;
        if (texReady) {{
          syncResize(canvas);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

          var fIdx = computeFrameIndex(Math.max(0, now - animStartAt));
          var col = fIdx % COLS;
          var row = Math.floor(fIdx / COLS);
          gl.uniform2f(uFrameOffsetLoc, col / COLS, row / ROWS);

          var rgb = parseInkRGB();
          gl.uniform3f(uInkColorLoc, rgb[0], rgb[1], rgb[2]);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }}
        requestAnimationFrame(tick);
      }}
      requestAnimationFrame(tick);
    }}

    return {{
      start: function () {{ init(document.getElementById('pipaCanvas')); }},
      resetClock: function () {{ animStartAt = performance.now(); }}
    }};
  }})();

  /* ---- 手写段 ---- */
  function buildSchedule(lengths, totalMs, gapMs) {{
    var sumLen = lengths.reduce(function (a, b) {{ return a + b; }}, 0) || 1;
    var gaps = 0;
    for (var i = 1; i < STROKE_LETTERS.length; i++) {{
      if (STROKE_LETTERS[i] !== STROKE_LETTERS[i - 1]) gaps += gapMs;
    }}
    var drawBudget = Math.max(1, totalMs - gaps);
    var out = [];
    var cursor = 0;
    for (var j = 0; j < lengths.length; j++) {{
      if (j > 0 && STROKE_LETTERS[j] !== STROKE_LETTERS[j - 1]) cursor += gapMs;
      var dur = (lengths[j] / sumLen) * drawBudget;
      out.push({{ start: cursor, end: cursor + dur, len: lengths[j] }});
      cursor += dur;
    }}
    return out;
  }}

  function runWrite(onDone) {{
    var paths = Array.prototype.slice.call(document.querySelectorAll('#wordmark path'));
    var lengths = paths.map(function (p) {{ return p.getTotalLength(); }});
    var schedule = buildSchedule(lengths, DRAW_MS, LETTER_GAP_MS);
    paths.forEach(function (p, i) {{
      p.style.strokeDasharray = String(lengths[i]);
      p.style.strokeDashoffset = String(lengths[i]);
    }});
    var t0 = null;
    function tick(now) {{
      if (t0 === null) t0 = now;
      var t = now - t0;
      for (var i = 0; i < paths.length; i++) {{
        var s = schedule[i];
        var prog = t <= s.start ? 0 : t >= s.end ? 1 : (t - s.start) / (s.end - s.start);
        paths[i].style.strokeDashoffset = String(s.len * (1 - prog));
      }}
      if (t < DRAW_MS) requestAnimationFrame(tick);
      else onDone();
    }}
    requestAnimationFrame(tick);
  }}

  /* ---- 粒子段（函数签名与位置完全遵循 splash.test.js 契约） ---- */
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

  function animateParticles(particles) {{
    var target = getPluckViewportPoint();
    var core = document.getElementById('core');
    core.style.left = target.x + 'px';
    core.style.top = target.y + 'px';
    requestAnimationFrame(function () {{
      particles.forEach(function (p) {{
        p.el.style.transform = 'translate(' + (target.x - p.x) + 'px,' + (target.y - p.y) + 'px)';
      }});
    }});
    setTimeout(function () {{
      core.classList.add('visible');
      document.getElementById('pipaStage').classList.add('plucked');
      playPipaPluckSound();
    }}, DURATION - 100);
  }}

  /* ---- 音效 ---- */
  function playGatherSound() {{
    try {{
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume().then(function () {{
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 300;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.2);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 1.2);
      }}).catch(function () {{}});
    }} catch (e) {{}}
  }}

  function playWriteSound() {{
    try {{
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume().then(function () {{
        var now = ctx.currentTime;
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(440, now + 1.2);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.15);
        gain.gain.linearRampToValueAtTime(0, now + 1.2);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
      }}).catch(function () {{}});
    }} catch (e) {{}}
  }}

  function playPipaPluckSound() {{
    try {{
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume().then(function () {{
        var now = ctx.currentTime;
        [293.66, 440.0, 587.33].forEach(function (freq, idx) {{
          var osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.04);
          gain.gain.setValueAtTime(0, now + idx * 0.04);
          gain.gain.linearRampToValueAtTime(0.08 / (idx + 1), now + idx * 0.04 + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.04 + 0.85);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + idx * 0.04);
          osc.stop(now + idx * 0.04 + 0.9);
        }});
      }}).catch(function () {{}});
    }} catch (e) {{}}
  }}

  /* ---- 编排 ---- */
  var timers = [];
  function startSequence() {{
    timers.forEach(clearTimeout);
    timers = [];
    document.querySelectorAll('.particle').forEach(function (el) {{ el.remove(); }});
    var stage = document.getElementById('pipaStage');
    var wordmark = document.getElementById('wordmark');
    var core = document.getElementById('core');

    stage.classList.remove('visible', 'plucked');
    wordmark.classList.remove('fading');
    core.classList.remove('visible');
    PipaFramePlayer.resetClock();

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {{
      stage.classList.add('visible');
      core.style.transition = 'none';
      core.classList.add('visible');
      wordmark.style.display = 'none';
      return;
    }}

    requestAnimationFrame(function () {{
      stage.classList.add('visible');
    }});
    playWriteSound();
    runWrite(function () {{
      timers.push(setTimeout(function () {{
        wordmark.classList.add('fading');
      }}, HOLD_MS));
      var remainingWrite = Math.max(0, WRITE_SEGMENT_MS - DRAW_MS);
      timers.push(setTimeout(function () {{
        var particles = createParticles();
        animateParticles(particles);
        playGatherSound();
      }}, remainingWrite));
    }});
  }}

  document.getElementById('btnTheme').addEventListener('click', function () {{
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
  }});
  document.getElementById('btnReplay').addEventListener('click', startSequence);
  window.addEventListener('keydown', function (e) {{
    if (e.key === 'r' || e.key === 'R') startSequence();
    if (e.key === 't' || e.key === 'T') document.getElementById('btnTheme').click();
  }});

  PipaFramePlayer.start();
  startSequence();
</script>
</body>
</html>
'''

with open(OUT_HTML, "w", encoding="utf-8") as f:
    f.write(html)
print("Generated 30-frame GIF super-res preview:", OUT_HTML, f"({os.path.getsize(OUT_HTML)/1024:.1f} KB)")
