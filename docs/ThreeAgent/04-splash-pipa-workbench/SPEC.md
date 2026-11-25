# Agent 4 可执行规格书：开屏全链路闭环（SPEC）

> **⚠ 2026-11-25 变更通告（优先级高于本文后面的 1.9s 描述）**：用户明确要求「开屏动画统一为全长度，不要缩短」，上一轮 `UPG-DESK-MOTION-002` 的 1.9s 压缩已被推翻。现行口径为 `WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`（splash 可见 4950ms，非首次启动仍走 ≤600ms 快路径）。本文后文凡出现 620 / 640 / 90 / 550 / 1900 或「锁定 1.9s」字样，均属该轮压缩期的历史记录，以 `packages/desktop/splash-config.js` 与 `REPORT.md` 第 6 节为准。

> **基线仓库**：`D:\Heming`（`d.415.4.198.14` · Electron `^45.2.1` + React `19.3.1` + Vitest `^5.0.5` + Node `v24.15.0`）  
> **范围**：`splash-pipa-workbench/**` + `packages/desktop/splash*` + `packages/web/src/components/{BootWave,WordmarkWrite}.{tsx,test.tsx}`  
> **实测基线声明**：以下所有行号、文件字节数与红绿状态均由本轮实读与实测命令直接验证（桌面开屏 6 个测试文件 **102/102 PASS**；Web `BootWave` + `WordmarkWrite` + `shard6Visual` **90/90 PASS**；`verify_handoff.js` **FAIL at L27**）。

---

## 第一部分：最新开屏全链路现状盘点表

### 1.1 模块盘点与实测健康度

| 模块 / 文件 | 行数 / 体积 | 当前实现与已落地能力 | 现存差距 / 隐患 / 冲突 |
| :--- | :--- | :--- | :--- |
| **`packages/desktop/splash-config.js`** | 102 行 | 1.9s 时间轴（`WRITE_MS=620`、`SPLASH_MS=640`、`GAP_MS=90`、`WAVE_MS=550`、`BOOT_TOTAL_MS=1900`）；`FAST_SPLASH_CLOSE_MS=500`；`LOAD_WATCHDOG_MS=8000`；`splashWindowOptions` 跟随主题底色。 | **无需改常量**。注意与工作台 `HANDOFF.md` 中旧的 4.75s（`WRITE_MS=3250`）提案冲突，**必须以现网 1.9s 为准**。 |
| **`packages/desktop/splash-lifecycle.js`**<br>`splash-lifecycle.test.js` | 194 行<br>521 行 | 四条必关路径、重载重发信号、减弱动态提前收尾、`fast` 模式与 `skip()`、幂等 `onBootDone`。 | 注释与测试描述多处残留旧版 `3.2s` / `4.5s`（如 `splash-lifecycle.js:117,145`、`splash-lifecycle.test.js:173,181,193,391,394,408,502`），逻辑已用 `WRITE_MS+SPLASH_MS+GAP_MS=1350ms` 但文案误导。 |
| **`packages/desktop/splash.html`**<br>`splash.test.js` | 362 行<br>151 行 | 内联 SVG 逐笔 `stroke-dashoffset`（`WRITE_SEGMENT_MS=620`, `DRAW_MS=500`, `1 - (1-raw)^2.2`）+ 24 粒子（`DURATION=640`）+ 32px 平面 `.core` + `.wordmark-dot` + `.skip-hint`（`400ms` 淡入）；亮/暗主题 `#fbfaf7`/`#16171a`；`wordmark-drift.test.js` 通过。 | 1. `.skip-hint`（L103）引用 `"Instrument Sans"` 却**未声明 `@font-face`**（而 `packages/desktop/assets/fonts/` 已有 3 个 woff2）；<br>2. 音效 `playGatherSound` / `playWriteSound`（L266–331）仍各持续 **`1.2s`** 并各自 `new AudioContext()` 且无关闭清理，远超 `620ms`/`640ms` 窗口；<br>3. `@media (prefers-reduced-motion: reduce)`（L114）遗漏 `.particle`，且缺少 `matchMedia` `change` 监听与路径在降级态的显式固化。 |
| **`packages/web/src/components/BootWave.tsx`**<br>`BootWave.test.tsx` | 437 行<br>640 行 | `WAVE_MS=550`、`SKIP_AFTER_MS=1500`、`FALLBACK_MS=4000`；`revealMaskImage` 羽化带；`.boot-wave-front` 1px 墨环；StrictMode 双跑保护；`writeFirst` 串联 `WordmarkWrite`；`ripplePlacement="right"`；`BOOT_SOUND_KEY` 开关。 | 1. **L146–150 残留 `1.3s`**：`.ripple` 动画仍写 `1.3s ease-out forwards`，延迟 `0s / 0.3s / 0.6s`——第 3 圈延迟 `600ms` 晚于 `WAVE_MS=550ms` 卸载时刻，实际根本放不出来；<br>2. **L431, L435 残留 `1.3s`**：`playSound()` 持续 `1.3s`（超出遮罩寿命 2.4 倍），未调 `ctx.resume()` 也未在收尾关闭 `AudioContext`；<br>3. **L169–172 JSDoc** 仍写 `1.3s` / `3s`；CSS 缺少 `@media (prefers-reduced-motion: reduce)` 对 `.ripple` 与 `.boot-wave-skip-hint` 的显式兜底；<br>4. 音频增益偏尖（`440Hz + 880Hz`, `0.12`），可温和收敛。 |
| **`packages/web/src/components/WordmarkWrite.tsx`**<br>`WordmarkWrite.test.tsx` | 186 行<br>143 行 | `WRITE_DRAW_MS=500`、`WRITE_HOLD_MS=120`、`WRITE_FADE_MS=150`、`WRITE_TOTAL_MS=770`、`LETTER_GAP_MS=45`；与 `wordmarkGlyphs.ts` 同源 10 笔绘制；jsdom 退化保护。 | 1. **缺少收笔减速**：L150 直接使用线性 `strokeProgress`，未对齐 `splash.html:200` 的 `1 - Math.pow(1 - raw, 2.2)` ease-out 笔势；<br>2. **缺少朱砂句点**：未渲染与 `splash.html:136` 一致的 `.wordmark-dot`（`cx="371" cy="101" r="4"`）；<br>3. **缺少独立 `prefers-reduced-motion` 自守卫**（被单独调用时仍跑完 770ms）；L91 淡出用通用 `ease` 而非 `--m-ease-enter`；L112 JSDoc 仍写旧的 `150ms 后 200ms`。 |
| **`splash-pipa-workbench/`**（工作台全目录） | **57.0 MB**<br>(57,002,344 B) | `scripts/build_preview.py`（623 行）单一真源生成 `preview/splash-combined.html`（23.0 KB）与 `handoff/splash.html`（15.8 KB）；1080p 原速 `4.75s` 琵琶少女 + 手写视频方案；`preview-bar` 三态主题分段控件 + 减弱动态开关 + `R` 重播，已过 `shard6Visual.test.ts:691-870`。 | 1. **`scripts/verify_handoff.js` FAIL**：L27 断言 `transition: transform 0.4s ease;`，与 `build_preview.py:388` 的 `400ms var(--m-ease-enter)` 冲突；<br>2. **产物体积臃肿**：`gif/1.mp4`（12.46 MB）+ `gif/2.mp4`（11.36 MB）+ `Gemini_Generated_*` + `promo-*` + `__pycache__` 占去约 39+ MB 冗余空间；<br>3. **与生产版分裂**：工作台 `handoff/splash.html` 走 4.75s 视频、`1500ms` 粒子、`#sealDot`，缺少 `.skip-hint` 与 `1.9s` 契约，直接覆盖 `packages/desktop/splash.html` 会炸毁 `splash.test.js`、`main.test.js`、`shard6Visual.test.ts`；<br>4. 音效同样是 `1.2s` 双长音，且 Token 停留在 Editorial Ink 2.5（缺 `--subtle-2/3/4` 等 3.0 语义）。 |

---

## 第二部分：核心架构裁决 —— 1.9s 生产时间轴与工作台双轨协调

### 2.1 为什么严禁把 `packages/desktop/splash-config.js` 回退到 4.75s 视频版？
实测源码证实，主工程 `packages/desktop/splash.test.js:36-43`、`main.test.js:88-114` 与 `packages/web/src/lib/shard6Visual.test.ts:1282-1330` 明确把 **1.9s 启动时间轴（`UPG-DESK-MOTION-002`）** 设为不可退让的硬红线：
- `WRITE_MS = 620`（手写段，其中运笔 `DRAW_MS = 500`）
- `SPLASH_MS = 640`（粒子聚拢段）
- `GAP_MS = 90`（静默间距；`splash.html` 总可见地板 `1350ms`）
- `WAVE_MS = 550`（Web 端 `BootWave` 声波揭示）
- `BOOT_TOTAL_MS = 1900`（重复启动走 `FAST_SPLASH_CLOSE_MS = 500` ≤ `600ms`）

**裁决**：
1. **`packages/desktop/splash.html` 与 `splash-config.js` 坚决锁定 1.9s 轻量 SVG + 粒子方案**（安装包零视频负担，冷启 1.35s 内进主界面，满足 `splash.test.js` + `shard6Visual.test.ts` 全部守卫）。
2. **`splash-pipa-workbench/` 定位为「品牌开屏高保真工作台与规范预览实验室」**：
   - 必须**继续守住** `shard6Visual.test.ts:691-870` 对 `build_preview.py`、`preview/splash-combined.html`、`handoff/splash.html`、`HANDOFF.md` 与 `assets/fonts/*.woff2` 的全部既有断言（如 `1.5s` / `400ms var(--m-ease-enter)` / `4.13 MB` / `8.67 MB` 等）；
   - 同时在 `HANDOFF.md` 与 `build_preview.py` 中明确标注：**主仓库桌面端现行采用 1.9s 极速 SVG 契约（`packages/desktop/splash.html`），`splash-pipa-workbench/handoff/splash.html` 对应 4.75s 品牌宣发视频模式**，避免后续开发者误操作直接覆盖导致红灯；
   - 修复 `scripts/verify_handoff.js` 对 `.core`（`400ms var(--m-ease-enter)`）的过时断言，并补充对 `packages/desktop/splash.html` 1.9s 生产契约的校验能力（或双模式校验）。

---

## 第三部分：各环节技术规格

### 3.1 `BootWave.tsx` 残留 `1.3s` 涟漪与音效收口规格
1. **CSS 波纹与节拍收齐（`BootWave.tsx:141-154`）**：
   - `.boot-wave .ripple` 动画时长从 `1.3s ease-out forwards` 收敛为 **`550ms var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1)) forwards`**（或保留 `cubic-bezier(0.22, 1, 0.36, 1)` 兜底）；
   - 三圈波纹延迟从 `0s` / `0.3s` / `0.6s` 收敛为 **`0s` / `0.11s` / `0.22s`**（保证第 3 圈在 `550ms` 遮罩卸载前有 `330ms` 完整扩散可视期，不再被中途截断）；
   - 在 `STYLES` 末尾补充 `@media (prefers-reduced-motion: reduce)` 规则：`.boot-wave .ripple { animation: none !important; opacity: 0; }` 与 `.boot-wave-skip-hint { transition: none !important; }`；
   - **绝对守卫**：`STYLES` 中 `pointer-events: none` 必须保持**恰好 2 处**（`.boot-wave-front` 与 `.boot-wave-skip-hint`，`BootWave.test.tsx:131` 硬断言 `toHaveLength(2)`）；严禁改动 `WAVE_MS = 550`、`SKIP_AFTER_MS = 1500`、`FALLBACK_MS = 4000`、`SKIP_HINT_DELAY_MS = 300`、`background: var(--surface, #ffffff)`。
2. **音效收敛与资源安全（`BootWave.tsx:417-437`）**：
   - `playSound()` 包络时长从 `1.3` 收敛为 **`0.55`**（与 `WAVE_MS = 550ms` 同拍收尾）；
   - 采用更柔和的五声和鸣泛音（例如 `440Hz` 基频 + `660Hz` 纯五度轻泛音或 `880Hz` 极轻泛音，总增益峰值从 `0.12` 收敛至 `0.075`，并在 `0.06s` 快速淡入、`0.55s` 指数/线性落零），消除尖锐电子感；
   - 增加 `ctx.resume()` 兼容并在 `osc.onended` 后调用 `ctx.close().catch(() => {})` 释放音频句柄。

### 3.2 `WordmarkWrite.tsx` 笔势、句点与降级规格
1. **保持外部契约不变**：`WRITE_DRAW_MS = 500`、`WRITE_HOLD_MS = 120`、`WRITE_FADE_MS = 150`、`WRITE_TOTAL_MS = 770`、`LETTER_GAP_MS = 45` 与 `strokeProgress(t, timing)` 线性纯函数（`WordmarkWrite.test.tsx:66-72`）保持原样。
2. **收笔减速对齐桌面端**：在 `tick()`（`L149-152`）中对 `raw = strokeProgress(t, schedule[i])` 施加与 `packages/desktop/splash.html:200` 一致的 ease-out 阻尼：`const prog = raw >= 1 ? 1 : 1 - Math.pow(1 - raw, 2.2);`。
3. **品牌朱砂句点与淡出曲线**：
   - `.wordmark-write` 淡出过渡改为 `transition: opacity ${WRITE_FADE_MS}ms var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1));`；
   - SVG 内补齐 `<circle className="wordmark-dot" cx="371" cy="101" r="4" />`（写完运笔时与停顿同步点亮，`fill: var(--seal, #a63d2e)`；不影响 `querySelectorAll("path")` 10 笔断言）。
4. **独立 `prefers-reduced-motion` 自守卫**：组件内部检测 `window.matchMedia?.("(prefers-reduced-motion: reduce)").matches`，若为真则跳过 rAF 逐笔描边，直接将笔画置为完成态（`strokeDashoffset = "0"`）+ 句点可见，并在微任务/立即回调 `onDone()`。

### 3.3 Editorial Ink 3.0 宣纸 / 端砚双主题质感对齐
1. **`packages/desktop/splash.html`**：
   - **字体自包含补全**：声明 `@font-face` 指向 `./assets/fonts/instrument-sans-latin.woff2`（`packages/desktop/assets/fonts/` 已有该文件），并在 `body` 与 `.skip-hint` 使用 `--font-body`，确保 Windows/macOS 下提示文字不再静默回退 `Segoe UI`；
   - **宣纸/端砚兼容变量**：保留 `--splash-bg: #fbfaf7` / `#16171a`、`--ink`、`--muted`、`--seal`（严禁出现 `#ffffff`，满足 `shard6Visual.test.ts:462`），补充 `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`、`--m-ease: cubic-bezier(.2, .8, .2, 1)` 与 `--subtle-2`（OKLCH 宣纸 `oklch(0.958 0.006 85)` / 端砚 `oklch(0.222 0.007 255)`）供细节框线/微调使用；
   - **保留守卫字面量**：`.particle` 保留 `transition: transform 640ms cubic-bezier(0.22, 0.61, 0.36, 1);`（`shard6Visual.test.ts:1303`）、`.core` 保留 `transition: transform 0.4s cubic-bezier(.22, 1, .36, 1);` 与 `border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);`（`splash.test.js:57` & `shard6Visual.test.ts:108`）。
2. **`splash-pipa-workbench/scripts/build_preview.py`（& `preview/` / `handoff/`）**：
   - 在不打破 `shard6Visual.test.ts:691-870` 的前提下，同步注入 Editorial Ink 3.0 OKLCH 令牌（`--subtle-2: oklch(0.958 0.006 85)` / `oklch(0.222 0.007 255)`、`--shell-top-hi` 给 `.preview-bar` 与 `.seg-btn[aria-checked="true"]` 顶部 1px 高光、`--ease-spring-snappy` 别名），以及端砚暗色下更透亮的 `--splash-bg: #16171a` + 细腻发丝环。

### 3.4 动效精致化、声景收敛与 `prefers-reduced-motion` 完整降级
1. **桌面 `splash.html` 声景收口**：
   - `playWriteSound()`（L291）与 `playGatherSound()`（L266）时长从 `1.2s` 收敛至 `0.55s`（`WRITE_SEGMENT_MS=620` 内结束）与 `0.62s`（`DURATION=640` 内结束），音量温和收敛（`0.06` / `0.10`），共用单个懒创建 `AudioContext` 并在窗口卸载/完成时关闭，保留 `300`（`300Hz` 聚拢音）与 `AudioContext` 守卫关键字；
   - `prefers-reduced-motion` 降级：CSS `@media (prefers-reduced-motion: reduce)` 补全 `.particle` 到 `transition: none !important` 列表；JS 在 `reduced` 为真时不播音频，且注册 `matchMedia(...).addEventListener("change", ...)` 响应运行期系统偏好变化。
2. **工作台 `build_preview.py` 音效与降级**：
   - `playWriteSound()` / `playGatherSound()` 增加 `ctx` 复用与 `ended` 清理，且在 `reduced` 分支下彻底不播放音效；`.preview-bar` 在 `prefers-reduced-motion: reduce` 或 `html.is-reduced-motion` 下同时禁用所有控件过渡。

### 3.5 `verify_handoff.js`、产物体积清理与构建门禁
1. **修复 `verify_handoff.js`**：
   - 修复 L27 过时断言（允许 `transition: transform (0\.4s ease|400ms var\(--m-ease-enter\))`），补充校验 `.seal-dot`、`@font-face`、`.wordmark-dot` 与 `prefers-reduced-motion`（同时校验 `html.is-reduced-motion`）；
   - 可增设 `--target=desktop` 参数或独立函数校验 `packages/desktop/splash.html` 的 1.9s 契约。
2. **产物体积瘦身（`splash-pipa-workbench/` 57.0 MB → 目标 ≤ 15 MB）**：
   - 清理未入生产链路的原始录屏与实验图集：`gif/1.mp4`（12.46 MB）、`gif/2.mp4`（11.36 MB）、`scripts/__pycache__/`、`Gemini_Generated_Image_*.jpg`（1.72 MB）、`assets/Gemini_Generated_Gif_*.gif`（2.80 MB）以及冗余推广草图（清理前需逐项核对确认未被 `shard6Visual.test.ts` 或 `HANDOFF.md` 引用）；
   - **强制保留**：`assets/fonts/*.woff2`（59.9 KB，被 `shard6Visual.test.ts:851` 强检查）、`assets/splash-heming-1080p.mp4`（4.33 MB）与 `assets/splash-heming-1080p.webm`（9.09 MB，被 `HANDOFF.md` 与预览页引用）、`assets/wordmark-heming.svg`、`scripts/*.py`（除 `__pycache__`）。
   - **`packages/desktop/assets/` 红线**：保持当前轻量结构（仅 `widget-tray*.png` + `fonts/*.woff2`，总计 ~61 KB），禁止将数 MB 视频塞入 Electron ASAR 拖慢安装包与冷启。
