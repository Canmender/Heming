"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const htmlPath = path.join(__dirname, "..", "handoff", "splash.html");
const glyphsPath = "D:/Heming/packages/web/src/components/wordmarkGlyphs.ts";

const html = fs.readFileSync(htmlPath, "utf8");
const ts = fs.readFileSync(glyphsPath, "utf8");

// 1. splash.test.js 契约检查
assert.ok(html.includes('id="scene"'), "缺少 #scene");
assert.ok(html.includes("'particle'"), "缺少 particle");
assert.ok(html.includes('id="core"'), "缺少 #core");
assert.ok(html.includes("border-radius: 50%"), "缺少圆点样式");
assert.ok(html.includes("AudioContext"), "缺少 AudioContext");
assert.ok(html.includes("300"), "缺少 300Hz 聚拢音");
assert.ok(html.includes("prefers-reduced-motion"), "缺少 prefers-reduced-motion");
assert.ok(html.includes("1500"), "缺少 1500ms 粒子聚拢时长");
assert.ok(!html.includes("window.heming"), "不应引用 window.heming");
assert.ok(!html.includes("preview-bar"), "生产版不应包含 preview-bar");
assert.ok(html.includes('src="./assets/splash-heming-2160p.mp4"'), "应优先指向 ./assets/splash-heming-2160p.mp4");
assert.ok(html.includes('src="./assets/splash-heming-1080p.mp4"'), "应保留 ./assets/splash-heming-1080p.mp4 保底");
assert.ok(html.includes("videoEl.playbackRate = 1.0;"), "应以 1.0x 原速播放");

const coreRule = html.slice(html.indexOf(".core {"), html.indexOf(".core.visible"));
// 曲线可以写死 ease，也可以走 3.0 的 --m-ease-enter 令牌；但缩放必须是一段 400ms、无延迟的过渡，
// 否则「点亮核心」会落在关窗之后（曾经这里写成带 delay 的简写，圆点永远差半拍）。
assert.match(
  coreRule,
  /transition: transform (?:0\.4s ease|400ms var\(--m-ease-enter\));/,
  ".core 过渡应为 400ms 弹性曲线（旧 0.4s ease 或 3.0 的 --m-ease-enter）",
);
assert.ok(!/transition-delay/.test(coreRule), ".core 过渡不应含 delay");

const m = html.match(/setTimeout\([\s\S]*?DURATION\s*-\s*(\d+)/);
assert.ok(m && 1500 - Number(m[1]) <= 1400, "核心圆点点亮时刻应在 1400ms 内");

const start = html.indexOf("function particlePosition");
const end = html.indexOf("function createParticles");
assert.ok(start > 0 && end > start, "particlePosition 必须紧邻在 createParticles 之前");
assert.ok(html.includes("particlePosition(side, t, w, h, margin)"));
assert.ok(html.includes("counts[side] / (perSide - 1)"));
assert.ok(!html.includes("counts[side] / perSide"));

// 2. wordmark-drift.test.js 契约检查
const svgStart = html.indexOf('<svg class="wordmark"');
const svgEnd = html.indexOf("</svg>", svgStart);
const fromSplash = [...html.slice(svgStart, svgEnd).matchAll(/<path\s+d="([^"]+)"/g)].map((x) => x[1]);
const fromSource = [...ts.matchAll(/\bd:\s*"([^"]+)"/g)].map((x) => x[1]);
assert.deepEqual(fromSplash, fromSource, "wordmark path 必须与 wordmarkGlyphs.ts 逐字节一致");

// 3. UPG-DESK-BADGE-002 / DESIGN-003：句点、字体、减少动效双通道
assert.ok(html.includes('id="sealDot"'), "缺少落款朱砂句点 #sealDot");
assert.ok(html.includes(`<circle class="wordmark-dot" id="wordmark-dot" cx="371" cy="101" r="4" />`), "缺少手写 SVG 里的朱砂句点");
assert.ok(html.includes(".seal-dot.visible { opacity: 1; transform: scale(1); }"), "朱砂句点缺少点亮态");
// 句点必须与核心同拍点亮，且重播会复位
assert.ok(/getElementById\('core'\)\.classList\.add\('visible'\);[\s\S]{0,120}?getElementById\('sealDot'\)\.classList\.add\('visible'\);/.test(html), "句点应与核心同拍点亮");
assert.ok(html.includes("sealDot.classList.remove('visible')"), "重播应复位句点");
// 字体必须自带，否则拿在手边机器上会静默回落到 Segoe UI
assert.equal((html.match(/@font-face/g) || []).length, 3, "应有三个 @font-face");
assert.ok(html.includes('url("./assets/fonts/instrument-sans-latin.woff2")'), "字体应指向 ./assets/fonts（handoff 同级）");
// 减少动效两条通道：系统偏好 + 运行期切换
assert.ok(html.includes("html.is-reduced-motion .particle"), "缺少 html.is-reduced-motion 通道");
assert.ok(html.includes(".seal-dot { transition: none !important; }"), "减少动效下句点应免过渡");
assert.ok(html.includes("window.matchMedia('(prefers-reduced-motion: reduce)')"), "启动时应读取系统减少动效偏好");
// 音效只能有一个 AudioContext，并且有出口
assert.equal((html.match(/new Ctor\(\)/g) || []).length, 1, "两段音效共用一个 AudioContext");
assert.ok(html.includes("window.addEventListener('pagehide', closeAudioContext);"), "AudioContext 缺少关闭出口");

console.log("PASS: handoff/splash.html 通过全部 splash.test.js 与 wordmark-drift.test.js 契约校验！");
