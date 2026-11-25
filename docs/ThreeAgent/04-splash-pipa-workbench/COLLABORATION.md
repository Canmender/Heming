# Agent 4 协作规范、文件边界与跨智能体契约（COLLABORATION）

> **⚠ 2026-11-25 变更通告（优先级高于本文后面的 1.9s 描述）**：用户明确要求「开屏动画统一为全长度，不要缩短」，上一轮 `UPG-DESK-MOTION-002` 的 1.9s 压缩已被推翻。现行口径为 `WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`（splash 可见 4950ms，非首次启动仍走 ≤600ms 快路径）。本文后文凡出现 620 / 640 / 90 / 550 / 1900 或「锁定 1.9s」字样，均属该轮压缩期的历史记录，以 `packages/desktop/splash-config.js` 与 `REPORT.md` 第 6 节为准。

> **四路并行协作铁律**：和鸣现已升级为 **四智能体并行施工（Agent 1 / Agent 2 / Agent 3 / Agent 4）**。**Agent 4** 独占「开屏动画工作台 → 桌面闪屏 → Web 波纹与手写字标」全链路，实现与 Agent 1/2/3 **物理文件 100% 互斥、零重叠编辑**。任何跨边界调整一律通过第 3 节稳定契约或群聊 `@coordinator` 协调。

---

## 一、Agent 4 独占可改文件白名单

Agent 4 **只能**新建、修改或清理以下路径（含明确列出的对应测试文件）：

### 1.1 开屏动画独立工作台（`splash-pipa-workbench/**`）
- `splash-pipa-workbench/HANDOFF.md`（注意：需保留 `shard6Visual.test.ts:857-869` 校验的关键段落）
- `splash-pipa-workbench/scripts/build_preview.py`
- `splash-pipa-workbench/scripts/verify_handoff.js`
- `splash-pipa-workbench/preview/splash-combined.html`（由 `build_preview.py` 生成）
- `splash-pipa-workbench/handoff/splash.html`（由 `build_preview.py` 生成）
- `splash-pipa-workbench/` 下冗余中间废料的清理（严禁误删 `assets/fonts/*.woff2`、`assets/splash-heming-1080p.mp4`、`assets/splash-heming-1080p.webm` 及被测试守卫引用的文件）

### 1.2 桌面端闪屏模块（`packages/desktop/splash*`）
- `packages/desktop/splash-config.js`（维持 1.9s 时间轴契约，仅允许补充注释或向后兼容只读常量）
- `packages/desktop/splash-lifecycle.js` & `packages/desktop/splash-lifecycle.test.js`
- `packages/desktop/splash.html` & `packages/desktop/splash.test.js`

### 1.3 Web 端开屏衔接波纹与手写字标（已从 Agent 1 正式移交 Agent 4 独占）
- `packages/web/src/components/BootWave.tsx` & `packages/web/src/components/BootWave.test.tsx`
- `packages/web/src/components/WordmarkWrite.tsx` & `packages/web/src/components/WordmarkWrite.test.tsx`

---

## 二、严禁触碰文件黑名单（越界红线）

### 2.1 属于 Agent 1（视觉底座、灵动岛与全局外壳）—— 严禁修改
- `packages/web/src/index.css`
- `packages/web/src/lib/tokens.ts` & `tokens.test.ts`
- `packages/web/src/lib/motion/**` & `packages/web/src/components/ui/**`
- `packages/web/src/components/TopBar.tsx`、`AccountMenu.tsx`、`NotificationCenter.tsx`、`ToolApprovalModal.tsx`、`CommandPalette.tsx`
- `packages/web/src/components/assistant/ConversationRail.tsx`
- `packages/web/src/components/island/**`、`store/island.ts`、`lib/island/**`

### 2.2 属于 Agent 2（一问一答主画布、路由与业务页面）—— 严禁修改
- `packages/web/src/App.tsx` & `App.test.tsx`（含 L150 `HAS_NATIVE_SPLASH` 与 L251–257 `<BootWave />` 挂载点，Agent 4 必须保持 `BootWaveProps` 100% 向后兼容）
- `packages/web/src/components/Sidebar*.tsx`、`HomePage.tsx`、`AssistantPage.tsx`、`ChatPage*.tsx`、`components/chat/**`
- `packages/web/src/components/team/**`、`components/model/**`、`components/settings/**`、`components/plugins/**`、`KnowledgePage.tsx`

### 2.3 属于 Agent 3（桌面主进程/预加载/底层包/核心引擎）—— 严禁修改
- `packages/desktop/main.js` & `main.test.js`（由 Agent 3 独占；Agent 4 只读对齐生命周期接口）
- `packages/desktop/preload.js` & `preload.test.js`
- `packages/desktop/title-bar.js` & `title-bar.test.js`（`splashBackgroundColor` 等函数只读对齐）
- `packages/desktop/package.json` & `package-files.test.js`
- `packages/desktop/quick-ask.html`、`island*`、`file-fs.js`、`shell-run.js`、`magpie-*`
- `packages/agent-core/**`、`packages/shared/**`、`packages/cli/**`、`packages/server/**`、`packages/setup/**`
- `packages/web/src/lib/agent*`、`lib/llm*`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`

### 2.4 全局只读守卫与字形真源（禁止改动）
- `packages/web/src/components/wordmarkGlyphs.ts`（`WORDMARK_STROKES` 10 笔字形真源；`packages/desktop/wordmark-drift.test.js` 强校验 `splash.html` 与 `setup/renderer/wordmark.js` 同其逐字节一致）
- `packages/desktop/wordmark-drift.test.js`
- `packages/web/src/lib/shard6Visual.test.ts`（跨栈视觉守卫，只读参考，严禁通过改写断言凑绿）
- `packages/web/src/lib/designScales.test.ts`（全仓尺度与 Anti-Slop 守卫，只读）

---

## 三、跨智能体核心接口契约

### 契约 1：Agent 1 Editorial Ink 3.0 色彩与动效 Token 契约（单向对齐）
Agent 4 在自包含静态 HTML（`splash.html`、`build_preview.py`）与 Web 组件（`BootWave.tsx`、`WordmarkWrite.tsx`）中**同源消费** Agent 1 定义的 Editorial Ink 3.0 Token，不反向修改 `index.css` 或 `tokens.ts`：

| 语义层 | 浅色（宣纸 Xuan Paper） | 深色（端砚 Duan Inkstone） | Web CSS 变量 / 桌面自包含映射 |
| :--- | :--- | :--- | :--- |
| **闪屏主纸底** | `#fbfaf7`（`--panel` / `SPLASH_BACKGROUND_LIGHT`） | `#16171a`（`--surface` / `SPLASH_BACKGROUND_DARK`） | `--splash-bg`（注意：`packages/desktop/splash.html` **严禁出现 `#ffffff`**） |
| **主地面 / 次表面** | `#f7f6f2`（`--subtle`）、`oklch(0.958 0.006 85)`（`--subtle-2`） | `#111214`（`--subtle`）、`oklch(0.222 0.007 255)`（`--subtle-2`） | `BootWave.tsx` 揭示遮罩用 `var(--surface, #ffffff)`（随主题自动切换） |
| **墨色 / 弱化字** | `#1a1a1a` / `#6f6f6f` | `#f2f4f7` / `#9aa0a8` | `--ink` / `--muted` |
| **品牌朱砂印** | `#a63d2e` | `#e0785f` | `--seal`（`.wordmark-dot` / `.seal-dot` / `focus-visible`） |
| **线框与发丝边** | `color-mix(in oklab, var(--ink) 11% / 22%, transparent)` | 同左自动适配 | `.core` 1px 发丝环：`color-mix(in oklab, var(--ink) 14%, transparent)` |
| **Motion 3.0 曲线** | `cubic-bezier(.22, 1, .36, 1)`（入场 `snappy` 兜底）<br>`cubic-bezier(.2, .8, .2, 1)`（机械交互） | 同左 | Web `BootWave` / `WordmarkWrite` 可优先消费 `var(--ease-spring-snappy, cubic-bezier(.22, 1, .36, 1))`；桌面 `splash.html` 守卫保留具体曲线字面量 |
| **字体栈** | `"Instrument Sans"` + `"DM Mono"`（Latin woff2）+ 系统 CJK | 同左 | `packages/desktop/assets/fonts/*.woff2` 与 `splash-pipa-workbench/assets/fonts/*.woff2` |

### 契约 2：Agent 3 `packages/desktop/main.js` / `preload.js` / `title-bar.js` 生命周期契约（只读消费）
`main.js`（L699–825）与 `preload.js`（L15–35）已冻结以下跨进程协议，Agent 4 修改 `splash-lifecycle.js` 与 `splash.html` 时必须保持 100% 兼容：

1. **配置导出（`splash-config.js` → `main.js:13`, `main.test.js:8-17`）**：
   - 必须保留导出：`WRITE_MS = 620`、`SPLASH_MS = 640`、`GAP_MS = 90`、`WAVE_MS = 550`、`BOOT_TOTAL_MS = 1900`、`LOAD_WATCHDOG_MS = 8000`、`ERR_ABORTED = -3`、`FAST_SPLASH_CLOSE_MS = 500`、`FAST_SPLASH_MAX_MS = 600`、`splashCloseDelayMs`、`fastSplashCloseDelayMs`、`isFatalLoadFailure`、`shouldShowSplash`、`splashWindowOptions`。
2. **生命周期函数签名（`splash-lifecycle.js` → `main.js:722`）**：
   - `attachSplashLifecycle({ splash, mainWin, now, setTimer, clearTimer, reducedMotion?, fast?, onBootDone? })`
   - 返回值必须保持 `{ abort, setReducedMotion, skip, notifyBootDone }` 且导出 `BOOT_WAVE_SNIPPET`。
   - **关键约束**：`main.js` 会在 `did-finish-load` 触发 `closeSplash()` 后立刻注入 `window.heming.__startBootWave()`；`preload.js` 缓冲该信号并在 `window.heming.__onBootReady(cb)` 注册时同步/异步回调；`main.js:746-758` 直接监听 splash `before-input-event` 触发 `lifecycle.skip()`；`main.js:763-766` 执行 `matchMedia('(prefers-reduced-motion: reduce)').matches` 回填 `lifecycle.setReducedMotion(...)`；`main.js:772-775` 以 `?theme=light|dark` 加载 `splash.html`。
3. **原生底色同步（`title-bar.js:86-88` → `main.js:821`）**：
   - `splashBackgroundColor(theme, systemDark)` 返回 `#fbfaf7`（浅色）或 `#16171a`（深色），`packages/desktop/splash.html` 的 `--splash-bg` 必须与之一致。

### 契约 3：Agent 2 `App.tsx` 组件挂载契约（`BootWave.tsx` & `WordmarkWrite.tsx`）
`packages/web/src/App.tsx:251-257` 固定调用：
```tsx
{!bootDone && (
  <BootWave
    onDone={handleBootDone}
    writeFirst={!HAS_NATIVE_SPLASH}
    ripplePlacement={bootRipplePlacement}
  />
)}
```
- `BootWaveProps`（`onDone: () => void`、`writeFirst?: boolean`、`ripplePlacement?: "center" | "right"`）及导出常量 `SKIP_AFTER_MS = 1500`、`BOOT_SOUND_KEY = "heming.boot.sound.v1"`、`FEATHER_BANDS`、`FEATHER_SPAN_PCT`、`revealMaskImage`、`easeOutCubic` 严禁破坏。
- `WordmarkWrite` 的导出常量 `WRITE_DRAW_MS = 500`、`WRITE_HOLD_MS = 120`、`WRITE_FADE_MS = 150`、`WRITE_TOTAL_MS`、`LETTER_GAP_MS = 45`、`buildWriteSchedule`、`strokeProgress` 严禁破坏。

---

## 四、四智能体合流顺序与防冲突检查

1. **推荐合流顺序**：**`Agent 3 → Agent 1 → Agent 4 → Agent 2`**
   - **第 1 顺位（Agent 3）**：先稳定 `main.js` / `preload.js` / `title-bar.js` / `@heming/agent-core` 底层协议；
   - **第 2 顺位（Agent 1）**：先合入 Editorial Ink 3.0 CSS 变量（`--subtle-2/3/4`、`--shell-top-hi`、`--ease-spring-snappy` 等），供 Agent 4 的 `BootWave.tsx` / `WordmarkWrite.tsx` 直接消费；
   - **第 3 顺位（Agent 4）**：合入开屏工作台、桌面闪屏与 Web 衔接波纹/手写字标（独立文件，与 Agent 1/2/3 零重叠）；
   - **第 4 顺位（Agent 2）**：合入主画布与页面融合，完成全仓最终联调。
2. **并行期开发自检**：Agent 4 在独立 Worktree 开发时，由于 `BootWave.tsx` 对 Agent 1 新增 CSS 变量采用 `var(--ease-spring-snappy, cubic-bezier(0.22, 1, 0.36, 1))` 优雅回退，**无需阻塞等待 Agent 1 合入**即可跑通全部桌面 + Web 单测。
3. **合流前自证**：合并前必须执行 `git diff --name-only`，核对所有变更文件 100% 属于本协作文档第 1 节白名单。
