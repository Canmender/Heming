"use strict";

const { splashBackgroundColor } = require("./title-bar");

// 启动动画时间轴（不可跳过，总长 6.25s——与工作台 1080p 原速版 1:1 对齐，不再压缩）：
//   0 ──3250ms──> 手写段「Heming」（splash.html 自播；工作台视频的 0~3250ms）
//   3250 ──1500ms──> 粒子聚拢段（splash.html 自播；工作台的 3250~4750ms）
//   4750 ──200ms──> 静默间隔
//   4950 ──1300ms──> 声波扩散段（web 端 BootWave 揭示主界面）
//                      6250ms
// 画面本身仍是工作台那支 4.75s（3250 + 1500）的完整长度，另加静默与揭示两段。
const WRITE_MS = 3250;
const SPLASH_MS = 1500;
const GAP_MS = 200;
const WAVE_MS = 1300;
const BOOT_TOTAL_MS = WRITE_MS + SPLASH_MS + GAP_MS + WAVE_MS;

// 主窗口 did-finish-load 之后还需等多久才关闭 splash。
// 远端可能在 ~86ms 就加载完，若立刻关闭会截断手写段与粒子段（用户几乎看不到前两段动画），
// 故以「splash 已可见时长」倒推剩余等待：保证 splash 至少完整播满前两段 + 静默。
// 下限 200ms：远端加载本就慢（已等够）时也留一小段静默，避免 splash 与波纹硬切。
const SPLASH_CLOSE_MIN_MS = 200;
function splashCloseDelayMs(elapsedMs) {
  const elapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  return Math.max(SPLASH_CLOSE_MIN_MS, BOOT_TOTAL_MS - WAVE_MS - elapsed);
}

// 兼容旧测试/旧调用保留快速路径常量；正式启动不再使用 fast 截断，每次完整播放。
const FAST_SPLASH_CLOSE_MS = 500;
const FAST_SPLASH_MAX_MS = 600;
function fastSplashCloseDelayMs(elapsedMs) {
  const elapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  return Math.max(0, Math.min(FAST_SPLASH_MAX_MS, FAST_SPLASH_CLOSE_MS - elapsed));
}

// 主窗口加载既未 did-finish-load 也未 did-fail-load 时的硬上限：
// 超时即关闭 splash 露出主窗口，杜绝 splash 永久遮挡。
const LOAD_WATCHDOG_MS = 12000;

// Chromium 的 net error code：ERR_ABORTED。用户/代码发起的新导航会取消在途请求，
// 此时也会抛 did-fail-load(-3)，但它不是「页面加载失败」。
const ERR_ABORTED = -3;

// did-fail-load 是否算「主页面加载失败」（决定要不要立刻收掉 splash 露出错误页）。
// 子 frame 失败不算（页面里的 iframe/子帧挂掉不代表主页面没加载出来）；ERR_ABORTED 不算。
function isFatalLoadFailure(errorCode, isMainFrame) {
  if (!isMainFrame) return false;
  return errorCode !== ERR_ABORTED;
}

// 是否显示启动动画 splash。
// HEMING_NO_SPLASH=1 时跳过（E2E/无头环境）；其余情况（含未设置）均显示。
function shouldShowSplash(env) {
  const e = env || process.env;
  return e.HEMING_NO_SPLASH !== "1";
}

// splash 窗口配置：真全屏铺满传入显示器的完整 bounds（覆盖任务栏，兼容多显示器）。
// 不使用 transparent: true：splash.html 自身为不透明暖纸/深墨底，Windows 上 transparent: true
// 会阻止真全屏并在高 DPI 下导致窗口缩水偏移。
function splashWindowOptions(displayBounds, theme = "light", systemDark = false) {
  const area = displayBounds || { x: 0, y: 0, width: 800, height: 600 };
  return {
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    show: false,
    backgroundColor: splashBackgroundColor(theme, systemDark),
    frame: false,
    fullscreen: true,
    transparent: false,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    // backgroundThrottling:false —— splash 是覆盖全屏的 alwaysOnTop 窗口，
    // 开启节流时它自身会被判定为「不可见」而暂停 rAF/定时器，粒子聚拢动画直接卡住。
    webPreferences: {
      offscreen: false,
      backgroundThrottling: false,
      preload: require("node:path").join(__dirname, "splash-preload.js"),
      contextIsolation: true,
      sandbox: true,
    },
  };
}

module.exports = {
  WRITE_MS,
  SPLASH_MS,
  GAP_MS,
  WAVE_MS,
  BOOT_TOTAL_MS,
  LOAD_WATCHDOG_MS,
  ERR_ABORTED,
  FAST_SPLASH_CLOSE_MS,
  FAST_SPLASH_MAX_MS,
  splashCloseDelayMs,
  fastSplashCloseDelayMs,
  isFatalLoadFailure,
  shouldShowSplash,
  splashWindowOptions,
};
