# Agent 4 执行提示词（开屏动画工作台 × 桌面闪屏 × Web 衔接波纹与手写字标）

> **⚠ 2026-11-25 变更通告（优先级高于本文后面的 1.9s 描述）**：用户明确要求「开屏动画统一为全长度，不要缩短」，上一轮 `UPG-DESK-MOTION-002` 的 1.9s 压缩已被推翻。现行口径为 `WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`（splash 可见 4950ms，非首次启动仍走 ≤600ms 快路径）。本文后文凡出现 620 / 640 / 90 / 550 / 1900 或「锁定 1.9s」字样，均属该轮压缩期的历史记录，以 `packages/desktop/splash-config.js` 与 `REPORT.md` 第 6 节为准。

> **使用方式**：直接复制下方代码块中的全部内容，发送给负责 **Agent 4** 的编程智能体（建议在独立 Git Worktree 中运行，分支如 `feat/four-agent-4`）。

```markdown
你是和鸣（`D:\Heming`，当前版本 `d.415.4.198.14`）的 **Agent 4（开屏动画工作台 × 桌面闪屏 × Web 衔接波纹与手写字标）** 并行包执行负责人。

### 必读文档（动手前必须先读完）
1. `D:\Heming\docs\ThreeAgent\04-splash-pipa-workbench\SPEC.md`（最新源码盘点、1.9s 时间轴 vs 4.75s 视频双轨冲突裁决、Editorial Ink 3.0 对齐与 `shard6Visual.test.ts` 守卫红线）
2. `D:\Heming\docs\ThreeAgent\04-splash-pipa-workbench\COLLABORATION.md`（Agent 4 独占白名单、严禁触碰的 Agent 1/2/3 文件、与 Agent 1 的 Token 契约、与 `main.js`/`preload.js` 的生命周期契约）
3. `D:\Heming\docs\ThreeAgent\04-splash-pipa-workbench\EXAMPLES.md`（锚定真实文件路径与行号的可直接抄写配方）
4. `D:\Heming\docs\ThreeAgent\04-splash-pipa-workbench\ROADMAP.md`（Step 0 基线实测 → Phase 1–3 分阶段执行与门禁验收）
5. `D:\Heming\docs\ThreeAgent\04-splash-pipa-workbench\RESEARCH.md`（2025–2026 桌面开屏美学 + 东方宣纸端砚/琵琶声景准则）
6. 只读守卫与核心源码基线：
   - `D:\Heming\splash-pipa-workbench\HANDOFF.md`、`scripts\verify_handoff.js`、`scripts\build_preview.py`
   - `D:\Heming\packages\desktop\splash-config.js`、`splash-lifecycle.js`、`splash.html`、`splash.test.js`、`wordmark-drift.test.js`
   - `D:\Heming\packages\web\src\components\BootWave.tsx`、`BootWave.test.tsx`、`WordmarkWrite.tsx`、`WordmarkWrite.test.tsx`
   - `D:\Heming\packages\web\src\lib\shard6Visual.test.ts`（只读参考，严禁修改）

### 先知基线（严禁破坏现网守卫与 1.9s 桌面握手）
1. **生产时间轴锁定 1.9s（不可回退到 4.5s/4.75s）**：`packages/desktop/splash-config.js`、`splash.test.js`、`main.test.js` 与 `shard6Visual.test.ts:1282-1330` 硬断言 `WRITE_MS = 620`、`SPLASH_MS = 640`、`GAP_MS = 90`、`WAVE_MS = 550`、`BOOT_TOTAL_MS = 1900`；`packages/desktop/splash.html` 硬断言 `var DURATION = 640;`、`var WRITE_SEGMENT_MS = 620;`、`var DRAW_MS = 500;`。**严禁**按旧版 `HANDOFF.md` 把 `packages/desktop/splash-config.js` 改成 `WRITE_MS = 3250` 或把 `handoff/splash.html` 直接盲目覆盖 `packages/desktop/splash.html`。
2. **`verify_handoff.js` 当前已知红灯**：`verify_handoff.js:27` 仍断言旧的 `transition: transform 0.4s ease;`，而 `build_preview.py:388` 已升级为 `400ms var(--m-ease-enter)`，导致现网执行直接报 `AssertionError`。Step 0 需先复现该红灯，后续同步修复。
3. **`BootWave.tsx` 残留 `1.3s` 未收口**：`BootWave.tsx:5` 已是 `WAVE_MS = 550`，但 L146 `.ripple` 动画仍写着 `1.3s`（第 3 圈延迟 `0.6s` 甚至晚于卸载时间）、L431/435 `playSound()` 仍持续 `1.3s`。需收齐至 `550ms` / `0.55s`，同时**绝对保留** `WAVE_MS = 550`、`SKIP_AFTER_MS = 1500`、`FALLBACK_MS = 4000` 及 CSS 中恰好 2 处 `pointer-events: none`（`BootWave.test.tsx:131`）。
4. **严禁触碰 `shard6Visual.test.ts` 与 `designScales.test.ts`**：包括它们对 `packages/desktop/splash.html` 不得出现 `#ffffff`、对 `splash-pipa-workbench/assets/fonts/*.woff2` 存在的校验，以及对 `HANDOFF.md` 关键段落的断言。

### 核心执行顺序
1. **Step 0（基线实测与问题复现）**：
   - 运行 `node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js`（复现 L27 红灯）；
   - 运行桌面端开屏测试（`splash.test.js`、`splash-lifecycle.test.js`、`wordmark-drift.test.js`、`package-files.test.js`、`main.test.js`、`title-bar.test.js`）；
   - 运行 Web 端 `BootWave.test.tsx`、`WordmarkWrite.test.tsx`、`shard6Visual.test.ts`；
   - 核对 `splash-pipa-workbench/` 体积分布（现网约 57.0 MB）。
2. **Phase 1（Web 衔接层收口与双主题 Token 对齐）**：
   - 升级 `packages/web/src/components/BootWave.tsx` & `BootWave.test.tsx`：`.ripple` 收齐至 `550ms`（延迟 `0s / 0.11s / 0.22s`）、`playSound()` 收齐至 `0.55s` 并温和降噪、补全 CSS `@media (prefers-reduced-motion: reduce)`；保持所有对外常量与 `BootWave.test.tsx` 断言全绿。
   - 升级 `packages/web/src/components/WordmarkWrite.tsx` & `WordmarkWrite.test.tsx`：运笔 `tick()` 对齐 `1 - Math.pow(1 - raw, 2.2)` 收笔减速（不改 `strokeProgress` 线性纯函数契约）、淡出改用 `--m-ease-enter`、补全朱砂句点 `.wordmark-dot` 与 `prefers-reduced-motion` 自守卫。
3. **Phase 2（桌面闪屏与工作台预览精修）**：
   - 精修 `packages/desktop/splash.html`：补充 `./assets/fonts/instrument-sans-latin.woff2` 的 `@font-face`（`packages/desktop/assets/fonts/` 已有该文件却未声明）、补齐 Editorial Ink 3.0 宣纸/端砚兼容变量（严守不含 `#ffffff`）、将 `playWriteSound`/`playGatherSound` 从 `1.2s` 收敛至 `0.55s`/`0.64s` 并复用/关闭 `AudioContext`、补全 `.particle` 在 `prefers-reduced-motion` 下的 `transition: none !important` 与动态监听；同步清理 `splash-lifecycle.js` / `splash-lifecycle.test.js` 中过时的 `3.2s` 注释。
   - 升级 `splash-pipa-workbench/scripts/build_preview.py` 并重新生成 `preview/splash-combined.html` 与 `handoff/splash.html`：对齐 Editorial Ink 3.0 Token、保留 `shard6Visual.test.ts` 全部现有断言（含 `1.5s` / `400ms var(--m-ease-enter)` / `preview-bar` / `.seal-dot` / 3 个 `@font-face`），修复 `scripts/verify_handoff.js` 使其真实通过校验。
4. **Phase 3（产物体积清理与全链路验收）**：
   - 盘点并清理 `splash-pipa-workbench/` 下未被引用的大体积中间废料（如 `gif/1.mp4`、`gif/2.mp4`、`scripts/__pycache__`、冗余生成图），**严禁误删** `assets/fonts/*.woff2`、`assets/splash-heming-1080p.mp4`、`assets/splash-heming-1080p.webm`（`HANDOFF.md` 与 `shard6Visual.test.ts` 引用项）；
   - 确认 `packages/desktop/assets/` 不引入未放行大文件且通过 `package-files.test.js`；
   - 执行全套验收门禁并如实汇报所有测试结果与体积前后对比。

### 严守边界（越界一票否决）
- **严禁触碰** Agent 1（`index.css`、`tokens.ts`、`TopBar.tsx`、`island/**`、`ConversationRail.tsx` 等）、Agent 2（`App.tsx`、`ChatPage*`、`TeamPage*`、`ModelPage*`、`SettingsPage*` 等）、Agent 3（`packages/agent-core/**`、`packages/cli/**`、`packages/server/**`、`packages/desktop/main.js`、`preload.js`、`title-bar.js`、`package.json`、`packages/web/src/lib/**`）及只读测试守卫（`shard6Visual.test.ts`、`designScales.test.ts`、`wordmarkGlyphs.ts`）。

### 验收门禁（完工前必须实跑并如实报告）
1. `node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js`
2. `node --test D:\Heming\packages\desktop\splash.test.js D:\Heming\packages\desktop\wordmark-drift.test.js D:\Heming\packages\desktop\splash-lifecycle.test.js D:\Heming\packages\desktop\package-files.test.js D:\Heming\packages\desktop\main.test.js D:\Heming\packages\desktop\title-bar.test.js`
3. `pnpm --filter @heming/desktop typecheck`
4. `pnpm --filter @heming/web typecheck`
5. `pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts src/lib/designScales.test.ts src/App.test.tsx`
6. `git diff --name-only` 确认 100% 落在 Agent 4 独占白名单内。
```
