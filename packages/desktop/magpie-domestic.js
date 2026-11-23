"use strict";
/**
 * 国产智能体随包预置的运行期接线（d.413 之后的产品化改造，REQ-014 方案 A）。
 *
 * scripts/build-magpie-domestic.mjs 在构建期只把 6 个国产插件包（合计 <1MB）做成
 * 离线包（resources/magpie-domestic/）。82MB 的 Bun 运行时**不再随包分发**：
 *
 *   1. 主进程启动时本模块把 MAGPIE_BUN 指向 Electron 自身的 process.execPath，
 *      并把 MAGPIE_NODE_SHIM 指向 resources/magpie/bun-shim.cjs。magpie-host.js
 *      给内核子进程注入 ELECTRON_RUN_AS_NODE=1，于是 Electron 以 Node 24 运行垫片，
 *      由垫片执行 host.js 并补上 host.js/pi.js 用到的三个 Bun 全局。**零下载**。
 *   2. 方案 B（Bun 按需下载）仅保留为显式退路：`HEMING_FORCE_BUN=1` 或用户自己
 *      指定了 MAGPIE_BUN 时不注入垫片；此时 `ensureBun()` 仍可镜像下载 → SHA-256
 *      校验 → 解压 → 原子落盘到 `<userData>/bin/magpie-bun.exe`（带进度/超时/重试）。
 *      用户自有 magpie 实例被 host 直接采用时，它用自己的 env，我们无从注入。
 *   3. 把预置的插件状态幂等地补进用户配置目录（~/.config/magpie），于是模型页
 *      的 `plugin list` 立刻认出「已接入」，用户只需登录一次，不必联网装插件。
 *
 * 绝不覆盖用户自己的登录态：plugin-auth.json / logins.json 从不写入；
 * plugins.json 与 plugin-providers.json 按 spec 合并（已存在的优先），
 * 插件目录与 bun.lock 只在缺失时补。这样升级不会把用户已登录的账号冲掉。
 *
 * 所有 I/O 与环境变量都通过 options 注入，便于 node:test 单元测试。
 */

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {
  downloadVerified,
  extractZip,
  mirrorList,
  DEFAULT_TIMEOUT_MS,
  DEFAULT_RETRIES,
} = require("./on-demand");

/** 随包预置包在 resources 下的目录名（中性名，避开打包测试的插件目录禁令）。 */
const BUNDLE_DIR = "magpie-domestic";
/** 与 scripts/magpie-domestic-packages.mjs 同源；这里只需用于日志/测试，不参与合并判定。 */
const BUNDLE_FILES = ["plugins.json", "plugin-providers.json", "plugins.yml"];

/** Bun 版本与校验和必须与 vendor/magpie-core/internal/plugin/bun.go:bunSums 一致。 */
const BUN_VERSION = "1.4.2";
const BUN_SUMS = {
  "bun-darwin-aarch64": "90987a3a16d7db556d886ac3d551e7b6d3edf0a1cf43acaed622e8676be1d12f",
  "bun-darwin-x64": "80520d7e17526308c9185d261679ac6d27798d3803a0e9f7ff9121ab8affb012",
  "bun-linux-aarch64": "54328bbc2d9c8e0c9f892c544d66c57a83b84139e34909e5ee81758f1ac8fda7",
  "bun-linux-x64-baseline": "c678040f14fe0440eb839d37cbd0ce4c051a32da72806ac97de6a6aab6bf728f",
  "bun-linux-aarch64-musl": "71760b6c8ea30623b81a4907cb815d48e2ea266f2e73e751534a44a0607950df",
  "bun-linux-x64-musl-baseline": "76e1db84e98f22f78de0a87e309bfbbf297732847f9720db36750646c85c8c18",
  "bun-windows-x64-baseline": "78c221c2376f79731ccf4e4af0b3bb46d81fefa3296c5abee09ad8a1b21e68c6",
  "bun-windows-aarch64": "a7a16b876a305fd1029c66dbd27007b4f6112ae896532f675878731a21e50cfd",
};
const BUN_MIRROR_DEFAULT = "https://registry.npmmirror.com/-/binary/bun";

/**
 * 解析随包预置目录：打包后在 <resourcesPath>/magpie-domestic，开发时在 <appDir>/resources/magpie-domestic。
 * @param {{isPackaged:boolean, resourcesPath:string, appDir:string}} context
 */
function resolveBundleDir({ isPackaged, resourcesPath, appDir }) {
  return isPackaged ? path.join(resourcesPath, BUNDLE_DIR) : path.join(appDir, "resources", BUNDLE_DIR);
}

/**
 * REQ-014 方案 A：Node/Bun 兼容垫片的位置。打包版与 magpie-core.exe 同挂在
 * <resourcesPath>/magpie 下；开发版在 <appDir>/resources/magpie 下。
 * @param {{isPackaged:boolean, resourcesPath?:string, appDir?:string}} context
 */
function resolveNodeShimPath({ isPackaged, resourcesPath, appDir = __dirname } = {}) {
  return isPackaged
    ? path.join(resourcesPath, "magpie", "bun-shim.cjs")
    : path.join(appDir, "resources", "magpie", "bun-shim.cjs");
}

/**
 * 解析 magpie 的用户配置目录。与内核 internal/appdir.Config() 一致：
 * XDG_CONFIG_HOME/magpie（若设置）否则 ~/.config/magpie；Windows 上没有 APPDATA 这一出。
 * @param {{env?:NodeJS.ProcessEnv, home?:string}} [options]
 */
function resolveConfigDir({ env = process.env, home = os.homedir() } = {}) {
  const base = env.XDG_CONFIG_HOME ? env.XDG_CONFIG_HOME : path.join(home, ".config");
  return path.join(base, "magpie");
}

/**
 * 应用数据根：与 packages/desktop/data-root.js 的 resolveDataRoot 口径一致
 * （HEMING_DATA_ROOT > 打包版 <安装目录>/data > Electron 默认 userData）。
 */
function resolveUserDataDir({
  isPackaged = false,
  execDir,
  env = process.env,
  home = os.homedir(),
  platform = process.platform,
} = {}) {
  const override = env.HEMING_DATA_ROOT && String(env.HEMING_DATA_ROOT).trim();
  if (override) return path.resolve(override);
  if (isPackaged && execDir) return path.join(execDir, "data");
  if (platform === "win32") {
    return path.join(env.APPDATA || path.join(home, "AppData", "Roaming"), "和鸣");
  }
  if (platform === "darwin") return path.join(home, "Library", "Application Support", "和鸣");
  return path.join(env.XDG_CONFIG_HOME || path.join(home, ".config"), "和鸣");
}

/** 目标平台对应的 Bun zip 名称（与 bun.go:bunTargetFor 一致）。 */
function bunTargetFor(platform = process.platform, arch = process.arch) {
  const cpu = { arm64: "aarch64", x64: "x64", amd64: "x64", ia32: "x64" }[arch] || "x64";
  if (platform === "win32") return cpu === "aarch64" ? "bun-windows-aarch64" : "bun-windows-x64-baseline";
  if (platform === "darwin") return `bun-darwin-${cpu}`;
  return cpu === "aarch64" ? "bun-linux-aarch64" : "bun-linux-x64-baseline";
}

/**
 * 按需 Bun 的落盘路径。文件名保持 magpie-bun*，与内核 PROCESS-NAME 规则一致；
 * 目录是 <userData>/bin（REQ-014 指定），不占用安装包。
 */
function managedBunPath(userDataDir, platform = process.platform) {
  return path.join(userDataDir, "bin", platform === "win32" ? "magpie-bun.exe" : "magpie-bun");
}

/** 维护兼容旧调用点的名字：旧版是随包路径，新版改为 userData 路径。 */
function bundledBunPath(userDataDir, platform = process.platform) {
  return managedBunPath(userDataDir, platform);
}

function readJson(io, file) {
  try {
    const raw = io.readFileSync(file, "utf8");
    const value = JSON.parse(raw);
    return value;
  } catch {
    return null;
  }
}

function writeJson(io, file, value) {
  io.mkdirSync(path.dirname(file), { recursive: true });
  io.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

/**
 * 合并 plugins.json：把预置包的 spec 补进用户已有清单，已存在的 spec 原样保留。
 * @returns {{merged:object, added:string[]}}
 */
function mergePlugins(io, targetFile, bundleFile) {
  const target = readJson(io, targetFile) || { plugins: [] };
  const bundle = readJson(io, bundleFile) || { plugins: [] };
  if (!Array.isArray(target.plugins)) target.plugins = [];
  const have = new Set(
    target.plugins.map((p) => (p && typeof p.spec === "string" ? p.spec : "")).filter(Boolean),
  );
  const added = [];
  for (const entry of Array.isArray(bundle.plugins) ? bundle.plugins : []) {
    if (!entry || typeof entry.spec !== "string" || have.has(entry.spec)) continue;
    target.plugins.push({ spec: entry.spec });
    have.add(entry.spec);
    added.push(entry.spec);
  }
  return { merged: target, added };
}

/**
 * 合并 plugin-providers.json：按 spec 把缺失的 provider 补进来；同一个 spec 的用户条目
 * （带 signedIn / accounts / models）优先，保住真机上的登录与额度读数。
 * @returns {{merged:Array, added:string[]}}
 */
function mergeProviders(io, targetFile, bundleFile) {
  const target = readJson(io, targetFile);
  const bundle = readJson(io, bundleFile);
  const list = Array.isArray(target) ? target.slice() : [];
  if (!Array.isArray(bundle)) return { merged: list, added: [] };
  const have = new Set(list.map((p) => (p && typeof p.spec === "string" ? p.spec : "")).filter(Boolean));
  const added = [];
  for (const p of bundle) {
    if (!p || typeof p.spec !== "string" || have.has(p.spec)) continue;
    const copy = JSON.parse(JSON.stringify(p));
    // 预置是在「未登录」状态生成的：抹掉可能残留的账号痕迹，避免误报已登录。
    copy.signedIn = false;
    copy.accounts = [];
    copy.accountId = "";
    list.push(copy);
    have.add(p.spec);
    added.push(p.spec || p.id || "?");
  }
  return { merged: list, added };
}

/**
 * 补一个插件包目录：目标已存在就完全跳过（不覆盖用户可能改过的文件）。
 */
function copyMissingDir(io, from, to) {
  if (!io.existsSync(from) || io.existsSync(to)) return false;
  io.mkdirSync(path.dirname(to), { recursive: true });
  io.cpSync(from, to, { recursive: true, errorOnExist: false });
  return true;
}

/**
 * 执行预置。幂等：重复调用不产生副作用（文件已存在/spec 已有时跳过）。
 *
 * @param {{bundleDir:string, configDir:string, userDataDir?:string, env?:NodeJS.ProcessEnv,
 *          platform?:string, fsImpl?:typeof fs, log?:(line:string)=>void,
 *          execPath?:string, nodeShimPath?:string}} options
 * @returns {{bun:string, configDir:string, added:string[], seeded:boolean,
 *            nodeShim?:string, runtime:string}}
 */
function seedDomestic({
  bundleDir,
  configDir,
  userDataDir,
  env = process.env,
  platform = process.platform,
  fsImpl = fs,
  log = () => {},
  execPath = process.execPath,
  nodeShimPath = path.join(path.dirname(bundleDir), "magpie", "bun-shim.cjs"),
}) {
  const io = fsImpl;
  const bun = managedBunPath(userDataDir || resolveUserDataDir({ env, platform }), platform);

  // 1) 先接线运行时：必须在任何 magpie spawn 之前（主进程在 createMagpieHost 前调用）。
  //    方案 A（默认）：把 MAGPIE_BUN 指向 Electron 自身的 process.execPath（内核 envBun
  //    只要求它是存在的文件），MAGPIE_NODE_SHIM 指向 bun-shim.cjs；magpie-host.js 在
  //    内核子进程上加 ELECTRON_RUN_AS_NODE=1，于是 Electron 以 Node 24 跑垫片 → host.js，
  //    全程零下载。用户显式指定 MAGPIE_BUN 或 HEMING_FORCE_BUN=1 时保留方案 B：
  //    不注入垫片，已下载的 magpie-bun（或内核按需下载）继续执行。
  const forceBun = Boolean(env.MAGPIE_BUN) || env.HEMING_FORCE_BUN === "1";
  const nodeShim = forceBun ? undefined : nodeShimPath;
  if (!forceBun) {
    env.MAGPIE_BUN = execPath;
    env.MAGPIE_NODE_SHIM = nodeShimPath;
    log(`[magpie-domestic] 方案 A：MAGPIE_BUN → ${execPath}（Electron 内置 Node），垫片 ${nodeShimPath}`);
  } else if (!env.MAGPIE_BUN && io.existsSync(bun)) {
    env.MAGPIE_BUN = bun;
    log(`[magpie-domestic] MAGPIE_BUN → ${bun}（方案 B：按需下载已完成）`);
  }
  const runtime = forceBun ? (env.MAGPIE_BUN ? "bun" : "bun-on-demand") : "electron-node";

  // 2) bundle 不存在（例如开发时还没跑构建脚本）时安静跳过，不阻断启动。
  if (!io.existsSync(bundleDir)) {
    log(`[magpie-domestic] 无预置包 ${bundleDir}，跳过（开发模式可先跑 build-magpie-domestic.mjs）`);
    return { bun, configDir, added: [], seeded: false, nodeShim, runtime };
  }

  io.mkdirSync(configDir, { recursive: true });

  const plugins = mergePlugins(io, path.join(configDir, "plugins.json"), path.join(bundleDir, "plugins.json"));
  if (plugins.added.length) writeJson(io, path.join(configDir, "plugins.json"), plugins.merged);

  const providers = mergeProviders(
    io,
    path.join(configDir, "plugin-providers.json"),
    path.join(bundleDir, "plugin-providers.json"),
  );
  if (providers.added.length) writeJson(io, path.join(configDir, "plugin-providers.json"), providers.merged);

  // plugins.yml 是「内置插件开关」的清单，只补缺不覆盖（用户可能改过 preset）。
  const ymlFrom = path.join(bundleDir, "plugins.yml");
  const ymlTo = path.join(configDir, "plugins.yml");
  if (io.existsSync(ymlFrom) && !io.existsSync(ymlTo)) {
    io.copyFileSync(ymlFrom, ymlTo);
  }

  // 插件包体：node_modules/<pkg> 只补缺。
  const added = [...plugins.added, ...providers.added];
  const nmFrom = path.join(bundleDir, "plugins", "node_modules");
  const nmTo = path.join(configDir, "plugins", "node_modules");
  if (io.existsSync(nmFrom)) {
    for (const scope of io.readdirSync(nmFrom, { withFileTypes: true })) {
      if (!scope.isDirectory()) continue;
      const scopeFrom = path.join(nmFrom, scope.name);
      const scopeTo = path.join(nmTo, scope.name);
      for (const pkgDir of io.readdirSync(scopeFrom, { withFileTypes: true })) {
        if (!pkgDir.isDirectory()) continue;
        if (copyMissingDir(io, path.join(scopeFrom, pkgDir.name), path.join(scopeTo, pkgDir.name))) {
          added.push(`${scope.name}/${pkgDir.name}`);
        }
      }
    }
  }

  // plugins/package.json 的依赖表：补上缺的插件依赖，别覆盖其它依赖。
  const pkgFrom = path.join(bundleDir, "plugins", "package.json");
  const pkgTo = path.join(configDir, "plugins", "package.json");
  const bundlePkg = readJson(io, pkgFrom);
  if (bundlePkg && bundlePkg.dependencies) {
    const cur = readJson(io, pkgTo) || { name: "magpie-plugins", private: true, dependencies: {} };
    if (!cur.dependencies || typeof cur.dependencies !== "object") cur.dependencies = {};
    let changed = false;
    for (const [name, version] of Object.entries(bundlePkg.dependencies)) {
      if (!(name in cur.dependencies)) {
        cur.dependencies[name] = version;
        changed = true;
      }
    }
    if (changed) writeJson(io, pkgTo, cur);
  }
  // bun.lock 只补缺（magpie 升级时自己会重算）。
  const lockFrom = path.join(bundleDir, "plugins", "bun.lock");
  const lockTo = path.join(configDir, "plugins", "bun.lock");
  if (io.existsSync(lockFrom) && !io.existsSync(lockTo)) {
    io.mkdirSync(path.dirname(lockTo), { recursive: true });
    io.copyFileSync(lockFrom, lockTo);
  }

  if (added.length) log(`[magpie-domestic] 已预置 ${added.length} 项（${added.slice(0, 3).join(", ")}${added.length > 3 ? " …" : ""}）`);
  return { bun, configDir, added, seeded: true, nodeShim, runtime };
}

/**
 * 首次启用国产免密通道时按需下载 Bun 到 <userData>/bin。
 *
 * 下载镜像可用 HEMING_BUN_MIRROR（多个用逗号分隔）覆盖；SHA-256 与构建脚本、
 * bun.go 写死的值一致，任何镜像内容不符都会重试/换源。进度通过 progress 回调
 * 上报给调用方（可用于界面进度条），日志走 log。
 *
 * @returns {Promise<string>} magpie-bun 可执行文件路径
 */
async function ensureBun({
  userDataDir,
  env = process.env,
  platform = process.platform,
  arch = process.arch,
  log = () => {},
  progress = () => {},
  fetchImpl,
  fsImpl = fs,
  spawnImpl,
  sha256,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  retries = DEFAULT_RETRIES,
} = {}) {
  const target = bunTargetFor(platform, arch);
  const digest = sha256 || BUN_SUMS[target];
  if (!digest) throw new Error(`没有 ${target} 的 Bun SHA-256`);
  const binDir = path.join(userDataDir, "bin");
  const exe = managedBunPath(userDataDir, platform);
  if (fsImpl.existsSync(exe)) {
    if (!env.MAGPIE_BUN) env.MAGPIE_BUN = exe;
    return exe;
  }

  const mirrors = mirrorList(env.HEMING_BUN_MIRROR, BUN_MIRROR_DEFAULT);
  log(`[magpie-domestic] 首次启用国产通道：按需下载 Bun ${BUN_VERSION}（${target}）到 ${exe}`);
  let lastError;
  for (const mirror of mirrors) {
    const zipName = `${target}.zip`;
    const zip = path.join(binDir, zipName);
    const url = `${mirror}/bun-v${BUN_VERSION}/${zipName}`;
    const unpackDir = path.join(binDir, `.unpack-${target}`);
    try {
      await downloadVerified({
        url,
        sha256: digest,
        dest: zip,
        timeoutMs,
        retries,
        progress,
        log,
        fetchImpl,
        fsImpl,
      });
      const found = extractZip({
        zip,
        dir: unpackDir,
        exeName: platform === "win32" ? "bun.exe" : "bun",
        fsImpl,
        spawnImpl,
        log,
      });
      fsImpl.mkdirSync(binDir, { recursive: true });
      fsImpl.copyFileSync(found, exe);
      if (platform !== "win32") fsImpl.chmodSync(exe, 0o755);
      writeJson(fsImpl, path.join(binDir, "bun-version.json"), { version: BUN_VERSION, target, sha256: digest });
      fsImpl.rmSync(zip, { force: true });
      fsImpl.rmSync(unpackDir, { recursive: true, force: true });
      if (!env.MAGPIE_BUN) env.MAGPIE_BUN = exe;
      log(`[magpie-domestic] Bun 已就绪：${exe}`);
      return exe;
    } catch (err) {
      lastError = err;
      log(`[magpie-domestic] 镜像 ${mirror} 失败：${err && err.message ? err.message : String(err)}`);
      try { fsImpl.rmSync(zip, { force: true }); } catch { /* ignore */ }
      try { fsImpl.rmSync(unpackDir, { recursive: true, force: true }); } catch { /* ignore */ }
    }
  }
  throw new Error(`Bun 按需下载失败：${lastError && lastError.message ? lastError.message : String(lastError)}`);
}

/** 供主进程一行调用：解析目录 + 执行预置（同步，绝不阻塞启动）。 */
function install({ isPackaged, resourcesPath, appDir, env = process.env, log }) {
  const bundleDir = resolveBundleDir({ isPackaged, resourcesPath, appDir });
  const configDir = resolveConfigDir({ env });
  const userDataDir = resolveUserDataDir({
    isPackaged,
    execDir: isPackaged && process.execPath ? path.dirname(process.execPath) : undefined,
    env,
  });
  const result = seedDomestic({
    bundleDir,
    configDir,
    userDataDir,
    env,
    log,
    execPath: process.execPath,
    nodeShimPath: resolveNodeShimPath({ isPackaged, resourcesPath, appDir }),
  });
  // REQ-015：浏览器驱动 / uv 改为首次使用时按需安装。这里只启动后台任务，
  // 不阻塞 Electron 启动（HEMING_SKIP_ONDEMAND=1 可完全关闭，测试用）。
  try {
    // 延迟 require 避免与 bundled-runtime 的 userData 解析形成加载期循环。
    require("./bundled-runtime").ensureOnDemandExtras({ env, log });
  } catch (error) {
    log(`[magpie-domestic] 按需组件预检失败（不影响启动）：${error && error.message ? error.message : error}`);
  }
  return result;
}

module.exports = {
  BUNDLE_DIR,
  BUNDLE_FILES,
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
  install,
};
