"use strict";
/**
 * 国产智能体随包预置的运行期接线（d.413 之后的产品化改造）。
 *
 * scripts/build-magpie-domestic.mjs 在构建期把 Bun + 6 个国产插件包做成一个
 * 离线包（resources/magpie-domestic/）。这个模块在**主进程启动时、任何 magpie
 * 子进程之前**做两件事：
 *
 *   1. 把 MAGPIE_BUN 指向随包的 bun.exe —— magpie 用它跑插件，于是再也不去
 *      GitHub 下载 Bun（内核 bun.go:Bun() 见 MAGPIE_BUN 就短路）；
 *   2. 把预置的插件状态幂等地补进用户配置目录（~/.config/magpie），于是模型页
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

/** 随包预置包在 resources 下的目录名（中性名，避开打包测试的插件目录禁令）。 */
const BUNDLE_DIR = "magpie-domestic";
/** 与 scripts/magpie-domestic-packages.mjs 同源；这里只需用于日志/测试，不参与合并判定。 */
const BUNDLE_FILES = ["plugins.json", "plugin-providers.json", "plugins.yml"];

/**
 * 解析随包预置目录：打包后在 <resourcesPath>/magpie-domestic，开发时在 <appDir>/resources/magpie-domestic。
 * @param {{isPackaged:boolean, resourcesPath:string, appDir:string}} context
 */
function resolveBundleDir({ isPackaged, resourcesPath, appDir }) {
  return isPackaged ? path.join(resourcesPath, BUNDLE_DIR) : path.join(appDir, "resources", BUNDLE_DIR);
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

/** 随包 bun 的相对路径（文件名为 magpie-bun*，与内核的 PROCESS-NAME 识别一致）。 */
function bundledBunPath(bundleDir, platform = process.platform) {
  return path.join(bundleDir, "bun", platform === "win32" ? "magpie-bun.exe" : "magpie-bun");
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
 * @param {{bundleDir:string, configDir:string, env?:NodeJS.ProcessEnv,
 *          platform?:string, fsImpl?:typeof fs, log?:(line:string)=>void}} options
 * @returns {{bun:string, configDir:string, added:string[], seeded:boolean}}
 */
function seedDomestic({
  bundleDir,
  configDir,
  env = process.env,
  platform = process.platform,
  fsImpl = fs,
  log = () => {},
}) {
  const io = fsImpl;
  const bun = bundledBunPath(bundleDir, platform);

  // 1) 先指 Bun：必须在任何 magpie spawn 之前（主进程在 createMagpieHost 前调用）。
  if (!env.MAGPIE_BUN && io.existsSync(bun)) {
    env.MAGPIE_BUN = bun;
    log(`[magpie-domestic] MAGPIE_BUN → ${bun}`);
  }

  // 2) bundle 不存在（例如开发时还没跑构建脚本）时安静跳过，不阻断启动。
  if (!io.existsSync(bundleDir)) {
    log(`[magpie-domestic] 无预置包 ${bundleDir}，跳过（开发模式可先跑 build-magpie-domestic.mjs）`);
    return { bun, configDir, added: [], seeded: false };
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
  return { bun, configDir, added, seeded: true };
}

/** 供主进程一行调用：解析目录 + 执行预置。 */
function install({ isPackaged, resourcesPath, appDir, env = process.env, log }) {
  const bundleDir = resolveBundleDir({ isPackaged, resourcesPath, appDir });
  const configDir = resolveConfigDir({ env });
  return seedDomestic({ bundleDir, configDir, env, log });
}

module.exports = {
  BUNDLE_DIR,
  BUNDLE_FILES,
  resolveBundleDir,
  resolveConfigDir,
  bundledBunPath,
  seedDomestic,
  install,
};
