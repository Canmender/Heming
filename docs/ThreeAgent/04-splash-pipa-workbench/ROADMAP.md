# Agent 4 施工技术路线与验收预案（ROADMAP）

> **⚠ 2026-11-25 变更通告（优先级高于本文后面的 1.9s 描述）**：用户明确要求「开屏动画统一为全长度，不要缩短」，上一轮 `UPG-DESK-MOTION-002` 的 1.9s 压缩已被推翻。现行口径为 `WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`（splash 可见 4950ms，非首次启动仍走 ≤600ms 快路径）。本文后文凡出现 620 / 640 / 90 / 550 / 1900 或「锁定 1.9s」字样，均属该轮压缩期的历史记录，以 `packages/desktop/splash-config.js` 与 `REPORT.md` 第 6 节为准。

> **执行准则**：每完成一个阶段即跑对应定向门禁；严守 `COLLABORATION.md` 白名单与 `SPEC.md` 守卫红线，**禁止修改 `shard6Visual.test.ts`、`designScales.test.ts`、`wordmarkGlyphs.ts` 或 Agent 1/2/3 的任何文件**。

---

## 阶段总览（Step 0 → Phase 3）

```
[Step 0] 实测基线 & 复现 verify_handoff 红灯 ──▶ [Phase 1] BootWave/WordmarkWrite 收口 & 3.0 对齐
                                                          │
[Phase 3] 工作台瘦身清理 & 全链路门禁 ◀── [Phase 2] desktop/splash.html & workbench 预览精修
```

---

## Step 0：实测开屏全套单测与 `verify_handoff.js` 基线

1. **复现交接脚本红灯**：
   ```powershell
   node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js
   ```
   - 预期实测现状：在 `verify_handoff.js:27` 报 `AssertionError [ERR_ASSERTION]: .core 过渡不应含 delay`（因 `handoff/splash.html` 已升级为 `400ms var(--m-ease-enter)`）。
2. **实测桌面端开屏全链路单测**：
   ```powershell
   node --test D:\Heming\packages\desktop\splash.test.js D:\Heming\packages\desktop\wordmark-drift.test.js D:\Heming\packages\desktop\splash-lifecycle.test.js D:\Heming\packages\desktop\package-files.test.js D:\Heming\packages\desktop\main.test.js D:\Heming\packages\desktop\title-bar.test.js
   ```
   - 预期实测基线：`102/102` tests PASS。
3. **实测 Web 端波纹/字标与跨栈视觉守卫**：
   ```powershell
   pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts
   ```
   - 预期实测基线：`3` 个文件 `90/90` tests PASS。
4. **盘点工作台体积基线**：记录 `D:\Heming\splash-pipa-workbench` 总字节数（现网 `57,002,344` bytes ≈ `57.0 MB`）及大文件清单。

**退出门禁**：完整留存 Step 0 基线数据，确认无未预期隐藏红灯。

---

## Phase 1：同步 `BootWave` 残留 `1.3s`、`WordmarkWrite` 与双主题 Token

1. **改造 `packages/web/src/components/BootWave.tsx` & `BootWave.test.tsx`**：
   - 将 L146–150 `.ripple` 动画从 `1.3s` 收齐为 `550ms`（延迟 `0s / 0.11s / 0.22s`），缓动对接 `var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1))`；
   - 补充 `@media (prefers-reduced-motion: reduce)` CSS 禁用 `.ripple` 与 `.boot-wave-skip-hint` 过渡；
   - 将 L417–437 `playSound()` 收齐至 `0.55s`，改用温和泛音（`440Hz + 660Hz`, `0.075` 峰值）并自动 `close()` `AudioContext`；
   - 清理 L169–172 JSDoc 旧时间说明；保留 `WAVE_MS = 550`、`SKIP_AFTER_MS = 1500`、`FALLBACK_MS = 4000` 及恰好 2 处 `pointer-events: none`；
   - 在 `BootWave.test.tsx` 新增 `550ms` 波纹时长与 `reduced-motion` CSS 断言。
2. **改造 `packages/web/src/components/WordmarkWrite.tsx` & `WordmarkWrite.test.tsx`**：
   - 在 `tick()` 中对齐 `1 - Math.pow(1 - raw, 2.2)` 收笔减速（不改 `strokeProgress` 线性纯函数）；
   - `.wordmark-write` 淡出使用 `var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1))`；
   - 补齐朱砂句点 `<circle className="wordmark-dot" cx="371" cy="101" r="4" />` 与 `prefers-reduced-motion` 自守卫；
   - 在 `WordmarkWrite.test.tsx` 增加朱砂句点与 `prefers-reduced-motion` 立即完成单测。

**Phase 1 定向验收**：
```powershell
pnpm --filter @heming/web typecheck && pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts src/lib/designScales.test.ts src/App.test.tsx
```

---

## Phase 2：桌面闪屏精修与工作台预览 / `verify_handoff.js` 修复

1. **精修 `packages/desktop/splash.html` & `splash.test.js`**：
   - 顶部 CSS 补充 `./assets/fonts/instrument-sans-latin.woff2` 的 `@font-face` 与 Editorial Ink 3.0 兼容变量（`--subtle-2`、`--m-ease-enter`，严守不含 `#ffffff`）；
   - 将 `playWriteSound()` / `playGatherSound()` 收敛至 `0.55s` / `0.62s`，共用单个 `AudioContext` 并在 `pagehide` 关闭；
   - 在 `@media (prefers-reduced-motion: reduce)` 补全 `.particle`，并在 JS 增加 `motionQuery.addEventListener('change', ...)`；
   - 在 `packages/desktop/splash.test.js` 补充对 `@font-face` 与音效时长收敛的断言。
2. **清理生命周期过时注释**：
   - 将 `packages/desktop/splash-lifecycle.js`（L117, L145）与 `splash-lifecycle.test.js`（L173, L181, L193, L391, L394, L408, L502）中的旧 `3.2s`/`4.5s` 描述校准为 `1.35s`（`WRITE_MS + SPLASH_MS + GAP_MS`）。
3. **升级工作台生成器并修复 `verify_handoff.js`**：
   - 更新 `splash-pipa-workbench/scripts/build_preview.py`（补入 `--subtle-2`、`--shell-top-hi`、`.core` 1px 发丝环、预览音效收敛与 `reduced` 下静音），运行 `python D:\Heming\splash-pipa-workbench\scripts\build_preview.py` 重新生成 `preview/splash-combined.html` 与 `handoff/splash.html`；
   - 修复 `splash-pipa-workbench/scripts/verify_handoff.js:27` 过时断言并补充 `.seal-dot` / `@font-face` / `is-reduced-motion` 校验；
   - 在 `splash-pipa-workbench/HANDOFF.md` 补充 1.9s 生产版与 4.75s 视频工作台版本的边界说明（**保留** `shard6Visual.test.ts:857-869` 校验的全部原段落与数字）。

**Phase 2 定向验收**：
```powershell
python D:\Heming\splash-pipa-workbench\scripts\build_preview.py
node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js
node --test D:\Heming\packages\desktop\splash.test.js D:\Heming\packages\desktop\wordmark-drift.test.js D:\Heming\packages\desktop\splash-lifecycle.test.js D:\Heming\packages\desktop\package-files.test.js
pnpm --filter @heming/web exec vitest run src/lib/shard6Visual.test.ts
```

---

## Phase 3：产物体积清理与全链路验收

1. **安全清理 `splash-pipa-workbench/` 冗余废料**：
   - 先用只读检索确认无任何代码/测试引用后，移除原始录屏与生成中间体：`gif/1.mp4`、`gif/2.mp4`、`scripts/__pycache__/`、`Gemini_Generated_Image_*.jpg`、`assets/Gemini_Generated_Gif_*.gif` 等；
   - **严禁删除** `assets/fonts/*.woff2`、`assets/splash-heming-1080p.mp4`、`assets/splash-heming-1080p.webm`、`assets/wordmark-heming.svg` 及所有 `scripts/*.py` / `*.js`；
   - 核验 `packages/desktop/assets/` 维持轻量（仅 `widget-tray*.png` + `fonts/*.woff2`），`package-files.test.js` 全绿。
2. **最终全链路验收门禁（全部实跑并 exit 0）**：
   ```powershell
   node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js
   node --test D:\Heming\packages\desktop\splash.test.js D:\Heming\packages\desktop\wordmark-drift.test.js D:\Heming\packages\desktop\splash-lifecycle.test.js D:\Heming\packages\desktop\package-files.test.js D:\Heming\packages\desktop\main.test.js D:\Heming\packages\desktop\title-bar.test.js
   pnpm --filter @heming/desktop typecheck
   pnpm --filter @heming/web typecheck
   pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts src/lib/designScales.test.ts src/App.test.tsx
   git diff --name-only
   ```
3. **回滚预案**：
   - 若 `shard6Visual.test.ts` 任意字符守卫报错：立即比对 `git diff` 核查是否误改了受保护的字面量（如 `#ffffff`、`1.5s`、`4.13 MB`、`HANDOFF.md` 关键句）；
   - 若某项单测异常，可按文件粒度执行 `git checkout -- <受影响文件>` 隔离恢复，不影响其他 3 名智能体工作区。
