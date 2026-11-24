"use strict";

const { splashBackgroundColor } = require("./title-bar");

// 启动动画时间轴（不可跳过，总长 1.9s——UPG-DESK-MOTION-002 从 4.5s 压缩而来）：
//   0 ──620ms──> 手写段「Heming」（splash.html 自播）
//   620 ──640ms──> 粒子聚拢段（splash.html 自播）
//   1260 ──90ms──> 静默间隔
//   1350 ──550ms──> 声波扩散段（web 端 BootWave 揭示主界面）
//                      1900ms
const WRITE_MS = 620;
const SPLASH_MS = 640;
const GAP_MS = 90;
const WAVE_MS = 550;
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

// REQ-013：非首次启动（或用户开了减弱动态）不播完整的 1.9s 时间轴。
// 主窗口 did-finish-load 后只留一段最短过渡；上限 600ms，实际基准 500ms。
// 首次启动仍走上面的 splashCloseDelayMs()（1.26s 手写+粒子段完整保留）。
const FAST_SPLASH_CLOSE_MS = 500;
const FAST_SPLASH_MAX_MS = 600;
function fastSplashCloseDelayMs(elapsedMs) {
  const elapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  return Math.max(0, Math.min(FAST_SPLASH_MAX_MS, FAST_SPLASH_CLOSE_MS - elapsed));
}

// 主窗口加载既未 did-finish-load 也未 did-fail-load 时的硬上限：
// 超时即关闭 splash 露出主窗口，杜绝 splash 永久遮挡。
const LOAD_WATCHDOG_MS = 8000;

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

// splash 窗口配置：铺满传入的显示器工作区（用 workArea 的 x/y/width/height，兼容多显示器
// 与主屏不在原点的情况；调用方传「主窗口所在显示器」的工作区，见 main.js），
// 无边框透明置顶，show:false —— 先隐藏创建，待 splash.html 加载完成后再 show()，
// 避免白屏闪烁。
// REQ-005：底色跟随主题（浅色 #ffffff / 暗色 #16171a），由调用方传入
// theme("light"|"dark"|"system") 与 systemDark；默认浅色保持既有行为与测试不变。
function splashWindowOptions(workArea, theme = "light", systemDark = false) {
  const area = workArea || { x: 0, y: 0, width: 800, height: 600 };
  return {
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    show: false,
    backgroundColor: splashBackgroundColor(theme, systemDark),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    // backgroundThrottling:false —— splash 是覆盖整个工作区的 alwaysOnTop 窗口，
    // 开启节流时它自身会被判定为「不可见」而暂停 rAF/定时器，粒子聚拢动画直接卡住。
    webPreferences: { offscreen: false, backgroundThrottling: false },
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
