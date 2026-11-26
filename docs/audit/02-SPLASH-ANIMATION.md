# 02 · 开屏动画完全失效根因分析与全量播放改造方案

> **对应问题**：`2、开屏动画完全失效，我需要全量播放`  
> **素材实测**：
> - `packages/desktop/assets/splash-heming-1080p.mp4`：`4.13 MB`，`1920×1080 @ 60fps`，编码 **`H.264 (avc1)`**，时长 **`4.733s`**
> - `packages/desktop/assets/splash-heming-1080p.webm`：`8.67 MB`，`1920×1080 @ 60fps`，编码 **`VP9`**，时长 **`4.734s`**

---

## 一、导致开屏动画「完全失效」的 5 重叠加根因

当前开屏链路由 `main.js` → `splash-config.js` → `splash-lifecycle.js` → `splash.html` → `BootWave.tsx` 五个模块串联，**每一环都存在阻断性缺陷**，叠加后导致真机上开屏动画几乎完全看不到：

### 根因 1（最直接）：非首次启动被强制截断到 500ms（视频还没起播就被关窗）
- **位置**：
  - [packages/desktop/main.js:888, 1032](../../packages/desktop/main.js)
  - [packages/desktop/splash-config.js:28-36](../../packages/desktop/splash-config.js)
  - [packages/desktop/splash-lifecycle.js:116-124](../../packages/desktop/splash-lifecycle.js)
- **代码证据**：
  ```js
  // packages/desktop/main.js:888 & 1032
  const firstLaunch = !hasSavedWindowState(stateFile);
  ...
  createSplashWindow(win, currentTheme, !firstLaunch);
  ```
  ```js
  // packages/desktop/splash-config.js:31-36
  const FAST_SPLASH_CLOSE_MS = 500;
  const FAST_SPLASH_MAX_MS = 600;
  function fastSplashCloseDelayMs(elapsedMs) {
    const elapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
    return Math.max(0, Math.min(FAST_SPLASH_MAX_MS, FAST_SPLASH_CLOSE_MS - elapsed));
  }
  ```
  ```js
  // packages/desktop/splash-lifecycle.js:119
  const delay = reduced ? 0 : fast ? fastSplashCloseDelayMs(elapsed) : splashCloseDelayMs(elapsed);
  ```
- **后果**：只要 `window-state.json` 存在（即**除极首次安装外的每一次启动**），`fast` 恒为 `true`。窗口加载与视频解码通常已消耗 300–500ms，主窗口 `did-finish-load` 一到，`FAST_SPLASH_CLOSE_MS - elapsed <= 0`，**splash 窗口瞬间关闭，4.73s 的视频连 1 秒都播不出来**。

---

### 根因 2（打包版致命）：`app.asar` 内加载 `splash.html`，相对路径 `./assets/*.mp4` 无法被 Chromium media 栈播放
- **位置**：
  - [packages/desktop/main.js:772-775](../../packages/desktop/main.js)
  - [packages/desktop/splash.html:205-208](../../packages/desktop/splash.html)
  - [packages/desktop/package.json:28-30](../../packages/desktop/package.json)
- **代码证据**：
  ```js
  // packages/desktop/main.js:772-775
  splash.loadFile(path.join(__dirname, "splash.html"), { ... })
  ```
  ```html
  <!-- packages/desktop/splash.html:205-208 -->
  <video class="splash-video" id="splashVideo" muted playsinline preload="auto">
    <source src="./assets/splash-heming-1080p.mp4" type="video/mp4" />
    <source src="./assets/splash-heming-1080p.webm" type="video/webm" />
  </video>
  ```
- **后果**：
  - 打包后 `splash.html` 位于 `resources/app.asar/splash.html`，尽管 `package.json` 配了 `"asarUnpack": ["assets/**/*"]` 把视频解包到了 `resources/app.asar.unpacked/assets/`，但 HTML 中的相对路径 `./assets/splash-heming-1080p.mp4` 仍解析为 `file:///.../resources/app.asar/assets/...`。
  - Electron 的 Node `fs` 会透明重定向 asar 解包文件，但 **Chromium 渲染进程的 `file://` `<video>` 媒体加载器不会重定向到 `app.asar.unpacked`**，导致打包版直接加载/range 请求失败，画面静止或黑/白屏。

---

### 根因 3（编解码器 + 错误兜底失效）：H.264 MP4 排在首位，且 `videoEl.addEventListener('error')` 捕获不到 `<source>` 失败
- **位置**：[packages/desktop/splash.html:205-208, 477, 484-490](../../packages/desktop/splash.html)
- **问题分析**：
  1. Electron 官方预编译二进制**默认不内置专有编解码器 H.264（avc1）**，只内置开源的 **VP8/VP9/AV1（WebM）**。当前把 `H.264 MP4` 排在第一个 `<source>`，Chromium 必须先尝试探测/失败再切换至 8.67 MB 的 `.webm`，造成额外首帧延迟或直接解码异常。
  2. HTML 标准规定：当 `<video>` 使用子元素 `<source>` 且所有 `<source>` 均加载失败时，`error` 事件触发在**最后一个 `<source>` 元素**上且**不冒泡**，`videoEl.addEventListener('error', useWordmarkFallback)` 根本不会被触发。
  3. inline `<script>` 在文档解析期、且窗口尚处于 `show: false` 时就同步调用 `videoEl.play()`，此时视频未缓冲、窗口不可见，容易卡帧或起播时机漂移。

---

### 根因 4（后半段声波揭示永远被提前杀死）：`BootWave.tsx` 的 `SKIP_AFTER_MS = 3000ms` 定时自杀
- **位置**：[packages/web/src/components/BootWave.tsx:34, 328](../../packages/web/src/components/BootWave.tsx)
- **代码证据**：
  ```ts
  // packages/web/src/components/BootWave.tsx:34 & 328
  export const SKIP_AFTER_MS = 3000;
  ...
  capRef.current = window.setTimeout(finish, SKIP_AFTER_MS);
  ```
- **后果**：
  - 完整开屏前两段（手写 + 粒子）耗时 `3250 + 1500 + 200 = 4950ms`。
  - 但主窗口在后台 100ms 左右就挂载了 `BootWave`，并立即启动 `3000ms` 倒计时。
  - **在 `3000ms` 时（开屏视频还差 1.95 秒才播完），`BootWave` 自动调用 `finish()` 卸载自身！**
  - 等到 `4950ms` splash 关闭并向主窗口执行 `window.heming.__startBootWave()` 时，`BootWave` 早已销毁，**声波扩散揭示段永远不会播放**。

---

### 根因 5（时间轴盲算与视觉割裂）：关闭时机靠盲算 `Date.now()`，而非视频真实的 `ended` 事件
- **位置**：[packages/desktop/splash-lifecycle.js:50, 116-124](../../packages/desktop/splash-lifecycle.js)、[packages/desktop/splash.html:491-495](../../packages/desktop/splash.html)
- **问题分析**：
  - `splashStartedAt = now()` 在 `new BrowserWindow()` 瞬间就开始计时，此时 `splash.html` 尚未加载、1080p 视频尚未解码出第一帧。
  - 如果首帧解码耗时 1.2s，则视频才播到 `3.5s` 时，主进程的 `4950ms` 定时器就已经把窗口强行关掉，**尾部粒子聚拢与收笔被生生腰斩**。
  - 此外 `splash.html` 内部在 1080p 视频之上又用 `setTimeout(..., 3250)` 叠加了一套 DOM 粒子（`.particle`）与 `.core`，但 1080p 成片本身 `3.25s–4.75s` 已经包含完整动效，两者叠在一起还会因视频解码延迟导致错拍。

---

## 二、全量播放改造方案（确保每次启动完整丝滑播放）

### 2.1 移除非首次启动的 500ms 截断，默认全量播放
- **修改 [packages/desktop/main.js:1032](../../packages/desktop/main.js)**：
  - 不再根据 `!firstLaunch` 传 `fast = true`，改为**每次启动默认 `fast = false`（全量播放）**。
  - 如需给自动化测试跳过，保留 `HEMING_NO_SPLASH=1` 环境变量即可；如未来要给用户「快速启动」选项，应在设置中显式开关，默认关闭。
- **修改 [packages/desktop/splash-lifecycle.js](../../packages/desktop/splash-lifecycle.js)**：
  - 将 `LOAD_WATCHDOG_MS` 从 `8000ms` 调整为 `12000ms`（避免低配机视频解码略慢时被看门狗腰斩）。

### 2.2 修复打包版视频路径解析 + 优先 VP9 WebM
1. **打包资源位置调整**：
   - 将 `splash.html` 及其视频素材统一放进 `extraResources`（例如 `resources/splash/`），或在 `package.json` 的 `asarUnpack` 中**同时解包 `splash.html` 与 `assets/**/*`**，并在 `main.js` 中用：
     ```js
     const splashBase = app.isPackaged
       ? path.join(process.resourcesPath, "app.asar.unpacked")
       : __dirname;
     splash.loadFile(path.join(splashBase, "splash.html"), { query: { theme } });
     ```
   - 这样无论开发态还是打包态，`splash.html` 与 `./assets/splash-heming-1080p.webm` 都在**真实文件系统**中同目录解析，彻底规避 Chromium media 栈无法读取 `app.asar` 的限制。
2. **调换 `<source>` 顺序，VP9 WebM 优先**：
   ```html
   <video class="splash-video" id="splashVideo" muted playsinline preload="auto">
     <source src="./assets/splash-heming-1080p.webm" type="video/webm" />
     <source src="./assets/splash-heming-1080p.mp4" type="video/mp4" />
   </video>
   ```
   并在**最后一个 `<source>`** 上同时监听 `error`，确保解码失败时兜底逻辑真正触发。
   > **体积优化提示**：确认 Electron 统一走 VP9 `.webm` 后，可压低 `.webm` 码率（当前 4.7s 占 8.67 MB，约 15 Mbps 过高；CRF 26–28 下可压至 ~1.5–2 MB 且画质无肉眼差异），并可将 Electron 无法解码的 H.264 `.mp4` 从安装包剔除，顺带减小安装包体积约 10 MB。

### 2.3 改为事件驱动（`video.ended`）而非盲算定时器
1. 在 `splash.html` 中增加轻量 `splash-preload.js`（或通过 `ipcRenderer.send("splash:video-ended")` / `splash:video-ready`）：
   - 等待 `splashVideo` 触发 `canplay` / `playing` 后再由主进程 `splash.show()`（彻底消除黑屏/白屏首帧）；
   - 当视频真实触发 `ended` 事件后，停顿 `GAP_MS (200ms)`，发送 `splash:done` 给主进程；
   - 主进程收到 `splash:done` **且** 主窗口已 `did-finish-load` 时，关闭 `splash` 窗口并调用 `signalBootWave()`；
   - 保留 `12000ms` 兜底看门狗，防止极端显卡驱动异常导致卡死。
2. 清理 `splash.html` 内与视频重影错拍的冗余 DOM 粒子层：若 1080p 成片已包含完整动画，仅在视频加载失败进入 SVG 兜底时才启用 DOM 粒子。
3. 移除 `splash.html` 中不需要的 `skip-hint` 或仅在用户配置可跳过时按需显示（若用户明确要全量播放，也应避免鼠标误点一下窗口就把开屏直接跳过——建议至少保留 `Esc` 跳过，移除 `mouseDown` 误触跳过或改为明确要求）。

### 2.4 修复 `BootWave.tsx` 3 秒提前自杀 Bug
- **修改 [packages/web/src/components/BootWave.tsx](../../packages/web/src/components/BootWave.tsx)**：
  - 当存在原生 splash（`typeof window.heming?.__onBootReady === "function"`）时，**禁止挂载 `SKIP_AFTER_MS = 3000ms` 定时器**！
  - 在原生 splash 模式下，`BootWave` 只听 `window.heming.__onBootReady` 信号，并保留远宽于视频时长的兜底 `FALLBACK_MS = 12000ms`，确保 4.75s 开屏视频完整播完后，无缝衔接 1.3s 声波扩散揭示主界面。

---

## 三、验收标准

- [ ] 连续重启打包版应用 5 次（非首次启动），**每一次**均完整播放 4.73s 1080p 开屏动画 + 1.3s 声波扩散揭示，无闪烁、无 500ms 截断、无黑帧。
- [ ] 在无 H.264 专有解码器的标准 Electron 45 中，首帧在 200ms 内通过 VP9 `.webm` 起播并顺滑跑至 `ended`。
- [ ] 主窗口 `BootWave` 在 `splash` 关闭瞬间才开始扩散，绝不在第 3 秒提前卸载。
- [ ] 系统异常或视频缺失时，12s 看门狗与 SVG 兜底仍能保证顺利进入主界面。
