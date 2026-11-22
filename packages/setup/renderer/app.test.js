"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const appSource = readFileSync(join(__dirname, "app.js"), "utf8");

// 不引入 jsdom：把 onKeyDown 抽出来在最小桩环境里执行，直接验证窗口级键盘处理。
function loadOnKeyDown(state, actions) {
  const match = /function onKeyDown\(event\) \{([\s\S]*?)\n  \}/.exec(appSource);
  assert.ok(match, "app.js 里应有 onKeyDown");
  // eslint-disable-next-line no-new-func
  const factory = new Function(
    "state",
    "beginInstall",
    "openInstalled",
    "retryInstall",
    "cancelInstall",
    "api",
    `return function onKeyDown(event) {${match[1]}\n  };`,
  );
  return factory(state, actions.beginInstall, actions.openInstalled, actions.retryInstall, actions.cancelInstall, actions.api);
}

function keyEvent(key, target) {
  let defaultPrevented = false;
  return {
    key,
    target,
    preventDefault() {
      defaultPrevented = true;
    },
    get defaultPrevented() {
      return defaultPrevented;
    },
  };
}

const focusedButton = {
  closest(selector) {
    return /button/.test(selector) ? { id: "btn-quit" } : null;
  },
};
const body = { closest: () => null };

function actions() {
  const calls = [];
  return {
    calls,
    beginInstall: () => calls.push("beginInstall"),
    openInstalled: () => calls.push("openInstalled"),
    retryInstall: () => calls.push("retryInstall"),
    cancelInstall: () => calls.push("cancelInstall"),
    api: { close: () => calls.push("close") },
  };
}

test("就绪页：焦点在「退出」等次要按钮时，Enter 不能被全局快捷键抢走", () => {
  const a = actions();
  loadOnKeyDown({ screen: "ready" }, a)(keyEvent("Enter", focusedButton));
  assert.deepEqual(a.calls, []);
});

test("完成页：焦点在「打开文件夹」时 Enter 应触发该按钮，而不是重复打开安装目标", () => {
  const a = actions();
  loadOnKeyDown({ screen: "done" }, a)(keyEvent("Enter", focusedButton));
  assert.deepEqual(a.calls, []);
});

test("错误页：焦点在「选择安装包 / 复制详情」时 Enter 不能触发重试", () => {
  const a = actions();
  loadOnKeyDown({ screen: "error" }, a)(keyEvent("Enter", focusedButton));
  assert.deepEqual(a.calls, []);
});

test("焦点不在交互控件上时，Enter 仍执行当前页主操作", () => {
  const a = actions();
  const event = keyEvent("Enter", body);
  loadOnKeyDown({ screen: "ready" }, a)(event);
  assert.deepEqual(a.calls, ["beginInstall"]);
  assert.equal(event.defaultPrevented, true);
});

test("Escape 行为不受影响：工作中取消，其余关闭窗口", () => {
  const working = actions();
  loadOnKeyDown({ screen: "work" }, working)(keyEvent("Escape", focusedButton));
  assert.deepEqual(working.calls, ["cancelInstall"]);
  const idle = actions();
  loadOnKeyDown({ screen: "ready" }, idle)(keyEvent("Escape", body));
  assert.deepEqual(idle.calls, ["close"]);
});
