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
const { readFileSync, mkdtempSync, writeFileSync, existsSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const path = require("node:path");
const { createHash } = require("node:crypto");

// 测试环境绝不触发真实按需下载（REQ-015 后台预检由 install() 启动）。
process.env.HEMING_SKIP_ONDEMAND = "1";

const {
  BUNDLE_DIR,
  BUN_VERSION,
  BUN_SUMS,
  resolveBundleDir,
  resolveNodeShimPath,
  resolveConfigDir,
  resolveUserDataDir,
  bunTargetFor,
  managedBunPath,
  bundledBunPath,
  seedDomestic,
  ensureBun,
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
  return memFs(seed);
}

test("目录解析：打包/开发两态与 XDG 规则", () => {
  assert.equal(BUNDLE_DIR, "magpie-domestic");
  assert.equal(resolveBundleDir({ isPackaged: true, resourcesPath: "/app/resources", appDir: "/app" }), path.join("/app/resources", "magpie-domestic"));
  assert.equal(resolveBundleDir({ isPackaged: false, resourcesPath: "", appDir: "/src" }), path.join("/src", "resources", "magpie-domestic"));
  assert.equal(resolveNodeShimPath({ isPackaged: true, resourcesPath: "/app/resources" }), path.join("/app/resources", "magpie", "bun-shim.cjs"));
  assert.equal(resolveNodeShimPath({ isPackaged: false, appDir: "/src" }), path.join("/src", "resources", "magpie", "bun-shim.cjs"));
  assert.equal(resolveConfigDir({ env: { XDG_CONFIG_HOME: "/xdg" }, home: "/home/u" }), path.join("/xdg", "magpie"));
  assert.equal(resolveConfigDir({ env: {}, home: "/home/u" }), path.join("/home/u", ".config", "magpie"));
  assert.equal(resolveUserDataDir({ env: { HEMING_DATA_ROOT: "/data" } }), path.resolve("/data"));
  assert.equal(resolveUserDataDir({ isPackaged: true, execDir: "/app", env: {} }), path.join("/app", "data"));
  assert.equal(managedBunPath("/ud", "win32"), path.join("/ud", "bin", "magpie-bun.exe"));
  assert.equal(managedBunPath("/ud", "linux"), path.join("/ud", "bin", "magpie-bun"));
  assert.equal(bundledBunPath("/ud", "win32"), managedBunPath("/ud", "win32"));
  assert.equal(bunTargetFor("win32", "x64"), "bun-windows-x64-baseline");
});

test("首启预置：方案 A 注入 Electron Node + 垫片，合并插件/provider、清掉登录痕迹", () => {
  const io = makeBundleFs();
  // 即使旧版留下过按需下载的 Bun，主路径也不用它：零下载。
  io.files.set("/ud/bin/magpie-bun.exe", "BUN");
  const env = {};
  const r = seedDomestic({
    bundleDir: "/b",
    configDir: "/cfg",
    userDataDir: "/ud",
    env,
    platform: "win32",
    fsImpl: io,
    execPath: "/app/Heming.exe",
    nodeShimPath: "/app/resources/magpie/bun-shim.cjs",
  });

  assert.equal(env.MAGPIE_BUN, "/app/Heming.exe");
  assert.equal(env.MAGPIE_NODE_SHIM, "/app/resources/magpie/bun-shim.cjs");
  assert.equal(r.runtime, "electron-node");
  assert.equal(r.nodeShim, "/app/resources/magpie/bun-shim.cjs");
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

test("bundle 缺失时仍注入方案 A 运行时，但不写配置", () => {
  const io = memFs();
  const env = {};
  const r = seedDomestic({
    bundleDir: "/missing",
    configDir: "/cfg",
    env,
    fsImpl: io,
    execPath: "/app/Heming.exe",
    nodeShimPath: "/shim/bun-shim.cjs",
  });
  assert.equal(r.seeded, false);
  assert.equal(env.MAGPIE_BUN, "/app/Heming.exe");
  assert.equal(env.MAGPIE_NODE_SHIM, "/shim/bun-shim.cjs");
  assert.equal(io.files.size, 0);
});

test("基础包没有随包 Bun：主路径零下载，默认指向 Electron + 同目录垫片", () => {
  const io = makeBundleFs();
  const env = {};
  const r = seedDomestic({ bundleDir: "/b", configDir: "/cfg", userDataDir: "/ud", env, fsImpl: io });
  assert.equal(env.MAGPIE_BUN, process.execPath);
  assert.equal(env.MAGPIE_NODE_SHIM, path.join(path.dirname("/b"), "magpie", "bun-shim.cjs"));
  assert.equal(r.runtime, "electron-node");
});

test("HEMING_FORCE_BUN=1：走方案 B 退路，用已下载的 userData Bun 且不注入垫片", () => {
  const io = makeBundleFs();
  io.files.set("/ud/bin/magpie-bun.exe", "BUN");
  const env = { HEMING_FORCE_BUN: "1" };
  const r = seedDomestic({ bundleDir: "/b", configDir: "/cfg", userDataDir: "/ud", env, platform: "win32", fsImpl: io });
  assert.equal(env.MAGPIE_BUN, path.join("/ud", "bin", "magpie-bun.exe"));
  assert.equal(env.MAGPIE_NODE_SHIM, undefined);
  assert.equal(r.runtime, "bun");
});

test("已设 MAGPIE_BUN 时不覆盖，也不接管垫片（用户自有 magpie 优先）", () => {
  const io = makeBundleFs();
  const env = { MAGPIE_BUN: "/my/own/bun.exe" };
  const r = seedDomestic({ bundleDir: "/b", configDir: "/cfg", env, fsImpl: io });
  assert.equal(env.MAGPIE_BUN, "/my/own/bun.exe");
  assert.equal(env.MAGPIE_NODE_SHIM, undefined);
  assert.equal(r.runtime, "bun");
});

/** 造一个带 getReader 的假 fetch 响应，避免网络依赖。 */
function fakeFetch(payload, onCall) {
  return async (url, options) => {
    if (onCall) onCall(url, options);
    const buf = Buffer.from(payload);
    let sent = false;
    return {
      ok: true,
      status: 200,
      headers: { get: (k) => (k.toLowerCase() === "content-length" ? String(buf.length) : null) },
      body: {
        getReader() {
          return {
            async read() {
              if (sent) return { done: true };
              sent = true;
              return { done: false, value: buf };
            },
          };
        },
      },
    };
  };
}

test("ensureBun：镜像下载 → SHA-256 校验 → 解压落盘 → 注入 MAGPIE_BUN（含进度回调）", async () => {
  const root = mkdtempSync(join(tmpdir(), "heming-bun-ok-"));
  try {
    const payload = "fake-bun-zip";
    const sha256 = createHash("sha256").update(payload).digest("hex");
    const target = bunTargetFor("win32", "x64");
    const urls = [];
    const progress = [];
    const exe = await ensureBun({
      userDataDir: root,
      env: {},
      platform: "win32",
      arch: "x64",
      log: () => {},
      progress: (p) => progress.push(p.percent),
      sha256,
      fetchImpl: fakeFetch(payload, (url) => urls.push(url)),
      spawnImpl: (cmd, args) => {
        assert.equal(args[0], "-xf");
        // 模拟 tar 解压：在 unpack 目录里造出 bun.exe。
        const dir = args[3];
        const { mkdirSync, writeFileSync: w } = require("node:fs");
        mkdirSync(dir, { recursive: true });
        w(join(dir, "bun.exe"), "FAKE-BUN");
        return { status: 0 };
      },
      timeoutMs: 5000,
      retries: 2,
    });
    assert.equal(exe, path.join(root, "bin", "magpie-bun.exe"));
    assert.ok(existsSync(exe));
    assert.ok(progress.includes(100), `进度回调应报到 100%：${progress}`);
    assert.equal(urls[0], `https://registry.npmmirror.com/-/binary/bun/bun-v${BUN_VERSION}/${target}.zip`);
    assert.equal(existsSync(join(root, "bin", `${target}.zip`)), false, "下载完应清掉 zip");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("ensureBun：校验和不符 → 重试 → 换镜像，全部失败则报错且不落盘", async () => {
  const root = mkdtempSync(join(tmpdir(), "heming-bun-bad-"));
  try {
    const env = { HEMING_BUN_MIRROR: "https://bad.example/bun,https://evil.example/bun" };
    const seen = [];
    const expected = BUN_SUMS[bunTargetFor("win32", "x64")];
    await assert.rejects(
      ensureBun({
        userDataDir: root,
        env,
        platform: "win32",
        arch: "x64",
        log: () => {},
        fetchImpl: fakeFetch("tampered", (url) => seen.push(url)),
        timeoutMs: 5000,
        retries: 2,
      }),
      /下载失败|SHA-256|Bun 按需下载失败/,
    );
    assert.equal(seen.length, 4, "两个镜像各重试两次");
    assert.ok(seen[0].startsWith("https://bad.example/bun/"));
    assert.ok(seen[2].startsWith("https://evil.example/bun/"));
    assert.equal(expected.length, 64);
    assert.equal(existsSync(path.join(root, "bin", "magpie-bun.exe")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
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
  assert.ok(pkg.build.files.includes("on-demand.js"), "build.files 缺按需下载助手 on-demand.js");
  const extra = pkg.build.extraResources.find((e) => e.from === "resources/magpie-domestic");
  assert.ok(extra, "extraResources 缺 resources/magpie-domestic");
  assert.equal(extra.to, "magpie-domestic");
  const shimResource = pkg.build.extraResources.find((e) => e.from === "resources/magpie");
  assert.ok(shimResource, "extraResources 缺 resources/magpie（垫片与 magpie-core 同目录）");
  assert.ok(shimResource.filter.includes("bun-shim.cjs"), "打包过滤器缺 bun-shim.cjs");
  assert.match(pkg.scripts["magpie:domestic"], /build-magpie-domestic\.mjs/);
  assert.match(pkg.scripts.test, /node --test magpie-domestic\.test\.js/);
  assert.match(pkg.scripts.test, /node --test bun-shim\.test\.js/);
});
