"use strict";
/**
 * 国产智能体随包预置（magpie-domestic.js）的守卫测试。
 *
 * 分两层：
 *   1) 纯逻辑：用内存 fs 注入 seedDomestic，验证幂等合并、绝不覆盖登录态；
 *   2) 接线：读 main.js / package.json，钉住「预置在主进程启动、构建清单齐全」。
 * 这样既测行为，又防「改了忘了接线」——这是发布版曾整段丢桥的教训（见 magpie-wiring.test.js）。
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const path = require("node:path");

const {
  BUNDLE_DIR,
  resolveBundleDir,
  resolveConfigDir,
  bundledBunPath,
  seedDomestic,
} = require("./magpie-domestic");

const WORKBUDDY = "@magpie-community/opencode-workbuddy-auth";
const QODER = "@magpie-community/opencode-qoder-auth";

/** 一个足够 seedDomestic 用的最小内存 fs。 */
function memFs(seed = {}) {
  const files = new Map(Object.entries(seed)); // path -> string | Buffer
  const dirs = new Set(["/"]);
  const asPath = (p) => String(p).replace(/\\/g, "/");
  return {
    files,
    existsSync(p) {
      p = asPath(p);
      if (files.has(p) || dirs.has(p)) return true;
      // 目录可由「某个文件的父路径」推断存在，但子路径不因父目录存在就算存在。
      return [...files.keys()].some((f) => f.startsWith(p + "/"));
    },
    mkdirSync(p) {
      dirs.add(asPath(p));
    },
    readFileSync(p, enc) {
      const v = files.get(asPath(p));
      if (v === undefined) throw new Error(`ENOENT ${p}`);
      return enc ? String(v) : v;
    },
    writeFileSync(p, v) {
      files.set(asPath(p), v);
    },
    copyFileSync(from, to) {
      files.set(asPath(to), files.get(asPath(from)));
    },
    cpSync(from, to) {
      const f = asPath(from);
      const t = asPath(to);
      for (const [p, v] of files) {
        if (p === f || p.startsWith(f + "/")) files.set(t + p.slice(f.length), v);
      }
    },
    readdirSync(p, opts) {
      const dir = asPath(p);
      const names = new Map();
      for (const f of files.keys()) {
        if (!f.startsWith(dir + "/")) continue;
        const rest = f.slice(dir.length + 1);
        const name = rest.split("/")[0];
        if (!name) continue;
        names.set(name, rest.includes("/"));
      }
      return [...names].map(([name, isDir]) =>
        opts && opts.withFileTypes ? { name, isDirectory: () => isDir } : name,
      );
    },
  };
}

function bundle() {
  return {
    "plugins.json": JSON.stringify({ plugins: [{ spec: WORKBUDDY }, { spec: QODER }] }),
    "plugin-providers.json": JSON.stringify([
      { id: "workbuddy", spec: WORKBUDDY, name: "WorkBuddy", signedIn: true, accountId: "旧", accounts: [{ key: "workbuddy" }] },
      { id: "qoder", spec: QODER, name: "Qoder", signedIn: true, accounts: [{ key: "qoder" }] },
    ]),
    "plugins.yml": "preset: all\n",
    "plugins/package.json": JSON.stringify({ name: "magpie-plugins", private: true, dependencies: { [WORKBUDDY]: "^0.2.37", [QODER]: "^0.2.2" } }),
    "plugins/bun.lock": "lockfileVersion: 2\n",
    [`plugins/node_modules/${WORKBUDDY}/index.mjs`]: "// wb",
    [`plugins/node_modules/${WORKBUDDY}/package.json`]: JSON.stringify({ name: WORKBUDDY }),
    [`plugins/node_modules/${QODER}/index.mjs`]: "// qd",
  };
}

function makeBundleFs() {
  const seed = {};
  for (const [p, v] of Object.entries(bundle())) seed[`/b/${p}`] = v;
  seed["/b/bun/magpie-bun.exe"] = "BUN";
  return memFs(seed);
}

test("目录解析：打包/开发两态与 XDG 规则", () => {
  assert.equal(BUNDLE_DIR, "magpie-domestic");
  assert.equal(resolveBundleDir({ isPackaged: true, resourcesPath: "/app/resources", appDir: "/app" }), path.join("/app/resources", "magpie-domestic"));
  assert.equal(resolveBundleDir({ isPackaged: false, resourcesPath: "", appDir: "/src" }), path.join("/src", "resources", "magpie-domestic"));
  assert.equal(resolveConfigDir({ env: { XDG_CONFIG_HOME: "/xdg" }, home: "/home/u" }), path.join("/xdg", "magpie"));
  assert.equal(resolveConfigDir({ env: {}, home: "/home/u" }), path.join("/home/u", ".config", "magpie"));
  assert.equal(bundledBunPath("/b", "win32"), path.join("/b", "bun", "magpie-bun.exe"));
  assert.equal(bundledBunPath("/b", "linux"), path.join("/b", "bun", "magpie-bun"));
});

test("首启预置：设 MAGPIE_BUN、合并插件/ provider、清掉预置条目的登录痕迹", () => {
  const io = makeBundleFs();
  const env = {};
  const r = seedDomestic({ bundleDir: "/b", configDir: "/cfg", env, platform: "win32", fsImpl: io });

  assert.equal(env.MAGPIE_BUN, path.join("/b", "bun", "magpie-bun.exe"));
  assert.equal(r.seeded, true);
  const plugins = JSON.parse(io.files.get("/cfg/plugins.json"));
  assert.deepEqual(plugins.plugins.map((p) => p.spec), [WORKBUDDY, QODER]);
  const providers = JSON.parse(io.files.get("/cfg/plugin-providers.json"));
  assert.equal(providers.length, 2);
  for (const p of providers) {
    assert.equal(p.signedIn, false, "预置条目不能标记已登录");
    assert.deepEqual(p.accounts, []);
    assert.equal(p.accountId, "");
  }
  assert.ok(io.files.has(`/cfg/plugins/node_modules/${WORKBUDDY}/index.mjs`));
  assert.ok(io.files.has(`/cfg/plugins/node_modules/${QODER}/index.mjs`));
  assert.ok(io.files.has("/cfg/plugins/bun.lock"));
  assert.ok(io.files.has("/cfg/plugins.yml"));
});

test("绝不覆盖用户既有登录态：plugin-auth.json 从不写，已登录 provider 原样保留", () => {
  const io = makeBundleFs();
  // 用户已经登录 WorkBuddy：plugin-auth.json 有内容，provider 带真实账号。
  io.files.set("/cfg/plugin-auth.json", JSON.stringify({ workbuddy: { type: "oauth", access: "SECRET" } }));
  const authedProvider = { id: "workbuddy", spec: WORKBUDDY, name: "WorkBuddy", signedIn: true, accountId: "林", accounts: [{ key: "workbuddy", type: "oauth" }] };
  io.files.set("/cfg/plugin-providers.json", JSON.stringify([authedProvider]));
  io.files.set("/cfg/plugins.json", JSON.stringify({ plugins: [{ spec: WORKBUDDY, on: true }] }));
  io.files.set(`/cfg/plugins/node_modules/${WORKBUDDY}/index.mjs`, "USER-EDITED");

  seedDomestic({ bundleDir: "/b", configDir: "/cfg", env: {}, fsImpl: io });

  assert.equal(io.files.get("/cfg/plugin-auth.json"), JSON.stringify({ workbuddy: { type: "oauth", access: "SECRET" } }));
  const providers = JSON.parse(io.files.get("/cfg/plugin-providers.json"));
  const wb = providers.find((p) => p.spec === WORKBUDDY);
  assert.equal(wb.signedIn, true, "用户已登录条目不能被抹成未登录");
  assert.equal(wb.accountId, "林");
  assert.equal(io.files.get(`/cfg/plugins/node_modules/${WORKBUDDY}/index.mjs`), "USER-EDITED", "已存在插件目录不被覆盖");
  const plugins = JSON.parse(io.files.get("/cfg/plugins.json"));
  assert.equal(plugins.plugins.length, 2, "Qoder spec 应补进来");
  assert.ok(plugins.plugins.some((p) => p.spec === WORKBUDDY && p.on === true), "已有 spec 的字段保留");
});

test("幂等：重复执行不再产生变更", () => {
  const io = makeBundleFs();
  const env = {};
  seedDomestic({ bundleDir: "/b", configDir: "/cfg", env, fsImpl: io });
  const snapshot = [...io.files.entries()].sort();
  const second = seedDomestic({ bundleDir: "/b", configDir: "/cfg", env, fsImpl: io });
  assert.deepEqual(second.added, []);
  assert.deepEqual([...io.files.entries()].sort(), snapshot);
});

test("bundle 缺失时安静跳过，不动 env", () => {
  const io = memFs();
  const env = {};
  const r = seedDomestic({ bundleDir: "/missing", configDir: "/cfg", env, fsImpl: io });
  assert.equal(r.seeded, false);
  assert.equal(env.MAGPIE_BUN, undefined);
});

test("已设 MAGPIE_BUN 时不覆盖（用户自定义优先）", () => {
  const io = makeBundleFs();
  const env = { MAGPIE_BUN: "/my/own/bun.exe" };
  seedDomestic({ bundleDir: "/b", configDir: "/cfg", env, fsImpl: io });
  assert.equal(env.MAGPIE_BUN, "/my/own/bun.exe");
});

test("接线：main.js 在任何 magpie host 之前调用预置，且早于 createMagpieCli", () => {
  const main = readFileSync(join(__dirname, "main.js"), "utf8");
  assert.match(main, /require\("\.\/magpie-domestic"\)/);
  const seedAt = main.indexOf("installMagpieDomestic(");
  const hostAt = main.indexOf("createMagpieHost({");
  const cliAt = main.indexOf("createMagpieCli(");
  assert.ok(seedAt > 0, "main.js 必须调用 installMagpieDomestic");
  assert.ok(seedAt < hostAt, "预置必须早于 createMagpieHost（MAGPIE_BUN 要被子进程继承）");
  assert.ok(seedAt < cliAt, "预置必须早于 createMagpieCli");
});

test("接线：package.json 的构建/打包清单齐全", () => {
  const pkg = JSON.parse(readFileSync(join(__dirname, "package.json"), "utf8"));
  assert.ok(pkg.build.files.includes("magpie-domestic.js"), "build.files 缺 magpie-domestic.js");
  const extra = pkg.build.extraResources.find((e) => e.from === "resources/magpie-domestic");
  assert.ok(extra, "extraResources 缺 resources/magpie-domestic");
  assert.equal(extra.to, "magpie-domestic");
  assert.match(pkg.scripts["magpie:domestic"], /build-magpie-domestic\.mjs/);
  assert.match(pkg.scripts.test, /node --test magpie-domestic\.test\.js/);
});
