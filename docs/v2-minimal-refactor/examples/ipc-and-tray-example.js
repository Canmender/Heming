"use strict";

/**
 * Heming Desktop 桌面常驻灵动岛与系统托盘参考实现（CommonJS）
 * 对应改造文件：
 *  - packages/desktop/island-window.js
 *  - packages/desktop/island-bridge.js
 *  - packages/desktop/main.js
 */

const ALLOWED_ISLAND_ACTIONS = new Set([
  "quick_add_card",
  "quick_ask_ai",
  "switch_target_board",
  "drop_files_to_board",
  "restore_main_window",
  "toggle_pin",
]);

const DEFAULT_DESKTOP_TARGET_BOARD = Object.freeze({
  id: "personal-default",
  name: "个人看板（默认）",
  scope: "personal",
});

/**
 * 1. island-window.js: shouldShowIsland 修复版
 *    核心变化：默认 showWhenDormant = true，主窗失焦/隐藏后即使处于 dormant 态仍保持常驻。
 */
function shouldShowIsland(state) {
  const {
    enabled = true,
    policy = "auto-handoff", // "always" | "auto-handoff" | "never"
    presentation = "dormant", // "dormant" | "active" | "expanded"
    showWhenDormant = true,
    mainWindowFocused = false,
  } = state || {};

  if (!enabled || policy === "never") return false;
  if (presentation === "dormant" && !showWhenDormant) return false;
  if (policy === "always") return true;
  if (policy === "auto-handoff") return !mainWindowFocused;
  return false;
}

/**
 * 2. island-bridge.js: 修复硬编码 mainWindowFocused: true 的状态同步器
 */
function createIslandBridgeController({ getMainWindow, ensureIslandWindow, hideIslandWindow, pushSnapshot }) {
  let latestSnapshot = {
    presentation: "dormant",
    targetBoard: { ...DEFAULT_DESKTOP_TARGET_BOARD },
    boards: [{ ...DEFAULT_DESKTOP_TARGET_BOARD }],
    primary: null,
  };
  let policy = "auto-handoff";
  let showWhenDormant = true;

  function isMainWindowFocused() {
    const win = getMainWindow();
    return Boolean(win && !win.isDestroyed() && win.isVisible() && win.isFocused());
  }

  function reconcileVisibility() {
    const visible = shouldShowIsland({
      enabled: true,
      policy,
      presentation: latestSnapshot.presentation,
      showWhenDormant,
      mainWindowFocused: isMainWindowFocused(),
    });

    if (visible) {
      ensureIslandWindow();
      pushSnapshot(latestSnapshot);
    } else {
      hideIslandWindow();
    }
    return visible;
  }

  function syncSnapshot(patch) {
    latestSnapshot = {
      ...latestSnapshot,
      ...patch,
      targetBoard: patch?.targetBoard || latestSnapshot.targetBoard || { ...DEFAULT_DESKTOP_TARGET_BOARD },
    };
    return reconcileVisibility();
  }

  function handleIslandAction(action, payload, handlers) {
    if (!ALLOWED_ISLAND_ACTIONS.has(action)) {
      throw new Error(`Blocked island action: ${String(action)}`);
    }
    const fn = handlers?.[action];
    if (typeof fn === "function") {
      return fn(payload, latestSnapshot);
    }
    return null;
  }

  return {
    reconcileVisibility,
    syncSnapshot,
    handleIslandAction,
    setPolicy(nextPolicy) {
      policy = nextPolicy;
      return reconcileVisibility();
    },
    setShowWhenDormant(flag) {
      showWhenDormant = Boolean(flag);
      return reconcileVisibility();
    },
  };
}

/**
 * 3. main.js: 应用级系统托盘与关闭最小化到托盘（closeToTray）
 */
function setupAppTrayAndCloseToTray({
  app,
  Tray,
  Menu,
  iconPath,
  getMainWindow,
  islandBridge,
  closeToTray = true,
  onQuickAddCard,
  onDestroyIsland,
}) {
  let isQuitting = false;

  const restoreMain = () => {
    const win = getMainWindow();
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    islandBridge.reconcileVisibility();
  };

  const tray = new Tray(iconPath);
  tray.setToolTip("鹤鸣 · 个人看板（默认）");
  tray.on("click", restoreMain);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "打开主工作台", click: restoreMain },
      {
        label: "快速记一张卡到「个人看板（默认）」",
        click: () => onQuickAddCard?.(DEFAULT_DESKTOP_TARGET_BOARD),
      },
      { type: "separator" },
      {
        label: "桌面灵动岛：主窗隐藏时自动常驻",
        type: "radio",
        checked: true,
        click: () => islandBridge.setPolicy("auto-handoff"),
      },
      {
        label: "桌面灵动岛：始终常驻桌面",
        type: "radio",
        click: () => islandBridge.setPolicy("always"),
      },
      { type: "separator" },
      {
        label: "退出鹤鸣",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ])
  );

  // 挂载主窗口事件：关闭时隐藏到托盘并拉起桌面灵动岛，不再销毁灵动岛
  function attachMainWindow(mainWindow) {
    mainWindow.on("close", (event) => {
      if (!isQuitting && closeToTray) {
        event.preventDefault();
        mainWindow.hide();
        islandBridge.reconcileVisibility();
      }
    });
    mainWindow.on("minimize", () => islandBridge.reconcileVisibility());
    mainWindow.on("hide", () => islandBridge.reconcileVisibility());
    mainWindow.on("blur", () => islandBridge.reconcileVisibility());
    mainWindow.on("focus", () => islandBridge.reconcileVisibility());
    mainWindow.on("show", () => islandBridge.reconcileVisibility());
  }

  app.on("before-quit", () => {
    isQuitting = true;
    onDestroyIsland?.();
    tray.destroy();
  });

  // 常驻托盘存在时，主窗隐藏/关闭不自动退出进程
  app.on("window-all-closed", (event) => {
    if (!isQuitting && closeToTray) {
      event?.preventDefault?.();
    } else if (process.platform !== "darwin") {
      app.quit();
    }
  });

  return { tray, attachMainWindow, restoreMain };
}

module.exports = {
  ALLOWED_ISLAND_ACTIONS,
  DEFAULT_DESKTOP_TARGET_BOARD,
  shouldShowIsland,
  createIslandBridgeController,
  setupAppTrayAndCloseToTray,
};
