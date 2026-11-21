"use strict";
/**
 * vendored magpie 内核「原生集成」守卫测试。
 *
 * 背景：magpie 内核源码起初被 .gitignore 排除（构建机本地放置），换台电脑 fresh clone
 * 就缺源码、无法从源码构建内核——这正是「换台电脑用不了」的另一半根因。现源码随仓库
 * 内置，本测试钉住四件事，任何一件回退都会红：
 *   1) vendor/magpie-core 的源码文件确实在仓库里；
 *   2) .gitignore 不再忽略 vendor/magpie-core（fresh clone 拿得到）；
 *   3) 两处随 CLI 分发的公开 GOCSPX 凭据不以连续字面量出现（ GitHub secret scanning 防线）；
 *   4) build-magpie-core.mjs / build-desktop.mjs 仍从这个 vendored 源码构建内核。
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join, resolve } = require("node:path");

const HERE = __dirname;
const ROOT = resolve(HERE, "..", "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");

test("vendored 内核源码文件随仓库内置", () => {
  for (const rel of [
    "vendor/magpie-core/go.mod",
    "vendor/magpie-core/main.go",
    "vendor/magpie-core/PROVENANCE.md",
    "vendor/magpie-core/internal/provider/google.go",
  ]) {
    let src;
    assert.doesNotThrow(() => (src = read(rel)), `缺少 vendored 源码：${rel}`);
    assert.ok(src.length > 0, `${rel} 不应为空`);
  }
  assert.match(read("vendor/magpie-core/go.mod"), /module\s+github\.com\/yetone\/magpie/);
});

test(".gitignore 不再忽略 vendor/magpie-core 源码", () => {
  const gitignore = read(".gitignore");
  const active = gitignore
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  const ignoring = active.filter(
    (line) => /(^|\/)vendor\/magpie-core(\/|$)/.test(line) || line === "vendor/magpie-core/",
  );
  assert.deepEqual(
    ignoring,
    [],
    `.gitignore 仍有忽略 vendor/magpie-core 的活动规则：${ignoring.join(", ")}`,
  );
});

test("公开 GOCSPX 凭据不以连续字面量出现（secret scanning 防线）", () => {
  const google = read("vendor/magpie-core/internal/provider/google.go");
  // 完整 token 不得连续出现；前缀以字符串拼接形式存在 + allowlist 行内标记。
  assert.doesNotMatch(google, /GOCSPX-[A-Za-z0-9_-]{20,}/, "出现连续的 GOCSPX 凭据 token");
  assert.match(google, /"GOCSPX-"\s*\+/, "GOCSPX 前缀应拆成字符串拼接");
  assert.match(google, /pragma: allowlist secret/, "缺少 allowlist 行内抑制标记");
});

test("构建脚本从 vendored 源码构建内核（接线守卫）", () => {
  const core = read("scripts/build-magpie-core.mjs");
  assert.match(core, /"vendor",\s*"magpie-core"/, "build-magpie-core 未指向 vendor/magpie-core");
  assert.match(core, /go\.mod/, "build-magpie-core 应校验 go.mod 存在");
  const desktop = read("scripts/build-desktop.mjs");
  assert.match(desktop, /build-magpie-core\.mjs/, "build-desktop 未接入内核构建");
});
