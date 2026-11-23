"use strict";
/**
 * REQ-014 方案 A 的运行时垫片守卫测试：用真实 Node 执行 bun-shim.cjs，
 * 验证 run 派发、Bun 全局垫片和 .js ESM 处理，确保零下载路径能跑 host.js。
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const SHIM = resolve(__dirname, "resources", "magpie", "bun-shim.cjs");
const shim = require(SHIM);

function runShim(args, options = {}) {
  return spawnSync(process.execPath, [SHIM, ...args], {
    encoding: "utf8",
    windowsHide: true,
    ...options,
  });
}

function withTemp(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("Bun 垫片：inspect / resolveSync 走 Node，Bun.$ 明确报错", () => {
  const original = globalThis.Bun;
  delete globalThis.Bun;
  try {
    withTemp("heming-shim-global-", (dir) => {
      const pkgDir = join(dir, "node_modules", "demo-pkg");
      mkdirSync(pkgDir, { recursive: true });
      writeFileSync(join(pkgDir, "package.json"), JSON.stringify({ name: "demo-pkg", main: "index.js" }));
      writeFileSync(join(pkgDir, "index.js"), "module.exports = 42;\n");

      const bun = shim.installBunShim();
      assert.ok(bun, "installBunShim 应返回安装的全局");
      assert.equal(globalThis.Bun, bun);
      assert.match(bun.inspect({ a: 1 }), /a: 1/);
      assert.equal(bun.resolveSync("demo-pkg", dir), join(pkgDir, "index.js"));
      assert.throws(() => bun.$`echo hi`, /方案 A|HEMING_FORCE_BUN/);

      // 真 Bun 已在时不能被覆盖。
      const real = { mark: "real" };
      globalThis.Bun = real;
      shim.installBunShim();
      assert.equal(globalThis.Bun, real);
    });
  } finally {
    if (original === undefined) delete globalThis.Bun;
    else globalThis.Bun = original;
  }
});

test("moduleUrlFor：.mjs 原样返回；plugin-host 缓存目录补 type:module；其它目录不写用户文件", () => {
  withTemp("heming-shim-urls-", (dir) => {
    const mjs = join(dir, "plugin.mjs");
    writeFileSync(mjs, "export const ok = true;\n");
    assert.equal(shim.moduleUrlFor(mjs), pathToFileURL(mjs).href);

    const cache = join(dir, "plugin-host");
    mkdirSync(cache, { recursive: true });
    const host = join(cache, "host-abc.js");
    writeFileSync(host, "export const ok = true;\n");
    const hostUrl = shim.moduleUrlFor(host);
    assert.equal(hostUrl, pathToFileURL(host).href);
    assert.deepEqual(JSON.parse(readFileSync(join(cache, "package.json"), "utf8")), { type: "module" });

    // 已有用户 package.json 时只复制成临时 .mjs，绝不改写。
    const userDir = join(dir, "user-plugin");
    mkdirSync(userDir, { recursive: true });
    const userJs = join(userDir, "index.js");
    writeFileSync(userJs, "export const ok = true;\n");
    const pkg = join(userDir, "package.json");
    writeFileSync(pkg, JSON.stringify({ name: "user-plugin", type: "commonjs" }));
    const userUrl = shim.moduleUrlFor(userJs);
    assert.match(userUrl, /\.mjs$/);
    assert.notEqual(resolve(new URL(userUrl).pathname.replace(/^\/(\w:)/, "$1")), userJs);
    assert.equal(readFileSync(pkg, "utf8"), JSON.stringify({ name: "user-plugin", type: "commonjs" }));
    assert.equal(readFileSync(new URL(userUrl), "utf8"), "export const ok = true;\n");
  });
});

test("run 派发：真实 Node 以 ESM 加载 host.js 风格的脚本，并能用 Bun 垫片", () => {
  withTemp("heming-shim-run-", (dir) => {
    const cache = join(dir, "plugin-host");
    mkdirSync(cache, { recursive: true });
    const target = join(cache, "host-test.js");
    const marker = join(dir, "ran.txt");
    writeFileSync(
      target,
      `import { writeFileSync } from "node:fs";\n` +
        `writeFileSync(${JSON.stringify(marker)}, globalThis.Bun.inspect({ ok: true }));\n` +
        `console.log("SHIM-RUN-OK");\n`,
    );

    const r = runShim(["run", target], { cwd: dir });
    assert.equal(r.status, 0, `run 应成功：${r.stderr}`);
    assert.match(r.stdout, /SHIM-RUN-OK/);
    assert.match(readFileSync(join(dir, "ran.txt"), "utf8"), /ok: true/);
    assert.deepEqual(JSON.parse(readFileSync(join(cache, "package.json"), "utf8")), { type: "module" });
  });
});

test("包管理子命令优雅降级：add/remove/update 明确报错并非零退出", () => {
  for (const sub of ["add", "remove", "update"]) {
    const r = runShim([sub, "@magpie-community/opencode-workbuddy-auth@latest"]);
    assert.notEqual(r.status, 0, `${sub} 应失败`);
    assert.match(r.stderr, new RegExp(`不支持 bun ${sub}`));
    assert.match(r.stderr, /HEMING_FORCE_BUN|零下载/);
  }
});

test("缺少脚本/未知子命令时也明确报错", () => {
  assert.match(runShim(["run"]).stderr, /缺少要运行的脚本/);
  assert.match(runShim(["run", join(tmpdir(), "__heming_no_such_host__.js")]).stderr, /找不到要运行的脚本/);
  assert.match(runShim(["nope"]).stderr, /不支持的子命令/);
});
