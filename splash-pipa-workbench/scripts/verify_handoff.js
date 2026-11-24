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
assert.ok(html.includes('src="./assets/splash-heming-1080p.mp4"'), "应指向 ./assets/splash-heming-1080p.mp4");
assert.ok(html.includes("videoEl.playbackRate = 1.0;"), "应以 1.0x 原速播放");

const coreRule = html.slice(html.indexOf(".core {"), html.indexOf(".core.visible"));
assert.ok(coreRule.includes("transition: transform 0.4s ease;"), ".core 过渡不应含 delay");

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

console.log("PASS: handoff/splash.html 通过全部 splash.test.js 与 wordmark-drift.test.js 契约校验！");
