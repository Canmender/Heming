#!/usr/bin/env node
/**
 * 构建「国产智能体随包预置」（d.413 之后的产品化改造）。
 *
 * 背景：国产智能体（WorkBuddy / Qoder / Trae CN / MiniMax Code / MiMo / ZCode）
 * 的账号与额度由社区插件提供，内核自身的登录流已退休这些端。旧做法是在模型页
 * 点「接入」时联网 `plugin add`——构建机在境内既拉不动 GitHub 上的 Bun，用户机器
 * 也未必能连 npm，换台电脑就用不了。
 *
 * 这个脚本在**构建期**只把 6 个国产插件包（合计 <1MB）做成一个离线包：
 *   1. 默认用本机 npm（镜像可配）把 6 个插件装进临时配置目录；
 *   2. 用随包的 magpie-core.exe + 临时配置目录，对每个插件目录 `plugin add <绝对路径>`
 *      （内核 store.go:IsPath 分支不需要 Bun），让 magpie 自己生成
 *      plugins.json / plugin-providers.json / plugins/ 这套状态；再把临时绝对路径
 *      改回 `<pkg>@latest`，随包分发的清单保持可移植。
 *   3. 把这些状态放进 packages/desktop/resources/magpie-domestic/，随安装包分发。
 *
 * 运行时零下载（REQ-014 方案 A）：packages/desktop/magpie-domestic.js 把
 * MAGPIE_BUN 指向 Electron 的 process.execPath，MAGPIE_NODE_SHIM 指向
 * resources/magpie/bun-shim.cjs；magpie-host.js 给内核子进程加
 * ELECTRON_RUN_AS_NODE=1，由 Electron 内置 Node 24 跑垫片 + host.js。
 * 82MB 的 Bun 绝不随包分发；旧方案 B 仅保留为显式退路
 * （HEMING_FORCE_BUN=1 / 用户自设 MAGPIE_BUN），本脚本也能用
 * HEMING_BUILD_BUN=1 在构建期重新下载 Bun 做 `plugin add`。
 *
 * 用法：
 *   node scripts/build-magpie-domestic.mjs            # 按需构建（清单/产物齐全则跳过）
 *   node scripts/build-magpie-domestic.mjs --force    # 强制重建
 *   node scripts/build-magpie-domestic.mjs --check    # 只检查产物是否齐全（打包前置用）
 *
 * 环境变量：
 *   HEMING_BUN_MIRROR     Bun 下载镜像前缀（仅 HEMING_BUILD_BUN=1 时；缺省 https://registry.npmmirror.com/-/binary/bun）
 *   HEMING_BUILD_BUN      =1 时构建期下载 Bun 走旧 plugin add 流程（默认不需要）
 *   HEMING_MAGPIE_CORE    覆盖 magpie-core 可执行文件位置
 *   HEMING_NPM_REGISTRY   传给 npm 的 registry（缺省沿用本机 / npm 官方）
 */

import { spawnSync } from "node:child_process";
import {
  createHash,
  randomUUID,
} from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  copyFileSync,
  cpSync,
  writeFileSync,
} from "node:fs";
import { tmpdir, homedir } from "node:os";
import { dirname, join, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

import { DOMESTIC_PLUGIN_PACKAGES } from "./magpie-domestic-packages.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CORE_DIR = join(ROOT, "packages", "desktop", "resources", "magpie");
const CORE_NAME = process.platform === "win32" ? "magpie-core.exe" : "magpie-core";
const CORE = process.env.HEMING_MAGPIE_CORE?.trim() || join(CORE_DIR, CORE_NAME);
const OUT_DIR = join(ROOT, "packages", "desktop", "resources", "magpie-domestic");
const MANIFEST = join(OUT_DIR, "manifest.json");

const BUN_VERSION = "1.4.2";
const BUN_MIRROR =
  process.env.HEMING_BUN_MIRROR?.trim().replace(/\/$/, "") ||
  "https://registry.npmmirror.com/-/binary/bun";

// 与 vendor/magpie-core/internal/plugin/bun.go:42-53 的 bunSums 对齐（SHA-256）。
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

function bunTarget() {
  const arch = { arm64: "aarch64", x64: "x64", amd64: "x64", ia32: "x64" }[process.arch];
  if (!arch) throw new Error(`Bun 没有 ${process.arch} 架构的构建`);
  if (process.platform === "win32") {
    return arch === "aarch64" ? "bun-windows-aarch64" : "bun-windows-x64-baseline";
  }
  if (process.platform === "darwin") return `bun-darwin-${arch}`;
  if (process.platform === "linux") return arch === "aarch64" ? "bun-linux-aarch64" : "bun-linux-x64-baseline";
  throw new Error(`Bun 不支持 ${process.platform}`);
}

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

/** 递归找一个目录下第一个叫 exeName 的文件（Bun 解压后带一层版本目录）。 */
function findExe(dir, exeName) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findExe(full, exeName);
      if (found) return found;
    } else if (entry.name === exeName) {
      return full;
    }
  }
  return null;
}

/** 下载 Bun zip → 校验 SHA-256 → 解压 → 返回 exe 路径。 */
function obtainBun(work) {
  const target = bunTarget();
  const want = BUN_SUMS[target];
  if (!want) throw new Error(`没有 ${target} 的 Bun 校验和`);
  const zip = join(work, `${target}.zip`);
  const url = `${BUN_MIRROR}/bun-v${BUN_VERSION}/${target}.zip`;

  // 镜像被系统 CA 拦住时 Node 的 fetch 常失败，交给 curl/powershell 更稳；这里统一用 curl。
  console.log(`[magpie-domestic] 下载 Bun ${BUN_VERSION} (${target}) …`);
  console.log(`[magpie-domestic]   ${url}`);
  const dl = spawnSync(
    process.platform === "win32" ? "curl.exe" : "curl",
    ["-fsSL", "--retry", "3", "--connect-timeout", "20", "-o", zip, url],
    { stdio: "inherit" },
  );
  if (dl.error || dl.status !== 0) throw new Error(`Bun 下载失败：${dl.error?.message ?? `curl exit ${dl.status}`}`);

  const got = sha256(zip);
  if (got !== want) {
    throw new Error(`Bun 校验和不符：期望 ${want}，实际 ${got}（镜像内容可能被篡改或版本不对）`);
  }
  console.log("[magpie-domestic]   SHA-256 校验通过");

  const unzipDir = join(work, "bun-unzip");
  mkdirSync(unzipDir, { recursive: true });
  // tar 在 Win10 1809+ / macOS / Linux 都能解 zip（bsdtar / GNU tar 均可）。
  const uz = spawnSync("tar", ["-xf", zip, "-C", unzipDir], { stdio: "inherit" });
  if (uz.error || uz.status !== 0) throw new Error(`Bun 解压失败：${uz.error?.message ?? `tar exit ${uz.status}`}`);

  const exeName = process.platform === "win32" ? "bun.exe" : "bun";
  const exe = findExe(unzipDir, exeName);
  if (!exe) throw new Error(`解压后找不到 ${exeName}`);
  return { exe, target, sha256: want };
}

/** 把 `plugin add <绝对路径>` 留下的临时路径改回 npm spec，产物才能跨机器用。 */
function rewriteLocalSpecs(configDir) {
  const installed = new Map(
    DOMESTIC_PLUGIN_PACKAGES.map((pkg) => [
      join(configDir, "plugins", "node_modules", pkg).replace(/[\\/]+/g, "\\").toLowerCase(),
      `${pkg}@latest`,
    ]),
  );
  const fix = (spec) => {
    if (typeof spec !== "string") return spec;
    const normalized = spec.replace(/^file:\/\//, "").replace(/[\\/]+/g, "\\").toLowerCase();
    for (const [abs, npmSpec] of installed) {
      if (normalized === abs || normalized.includes(abs)) return npmSpec;
    }
    return spec;
  };
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    for (const [key, item] of Object.entries(value)) {
      if (key === "spec" && typeof item === "string") value[key] = fix(item);
      else if (key === "prefer" && item && typeof item === "object") {
        for (const id of Object.keys(item)) item[id] = fix(item[id]);
      } else visit(item);
    }
  };
  for (const name of ["plugins.json", "plugin-providers.json"]) {
    const file = join(configDir, name);
    const data = readJson(file);
    if (!data) continue;
    visit(data);
    writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  }
}

/** 让 magpie 用临时配置目录把 6 个插件装一遍，返回临时配置目录。 */
function installPlugins(work) {
  if (!existsSync(CORE)) throw new Error(`找不到 magpie-core：${CORE}（先跑 build-magpie-core.mjs）`);
  const configHome = join(work, "config");
  const cacheHome = join(work, "cache");
  const configDir = join(configHome, "magpie");
  const pluginDir = join(configDir, "plugins");
  mkdirSync(pluginDir, { recursive: true });
  mkdirSync(cacheHome, { recursive: true });

  const env = {
    ...process.env,
    XDG_CONFIG_HOME: configHome,
    XDG_CACHE_HOME: cacheHome,
  };
  if (process.env.HEMING_NPM_REGISTRY?.trim()) env.npm_config_registry = process.env.HEMING_NPM_REGISTRY.trim();

  // 显式退路：HEMING_BUILD_BUN=1 才下载构建期专用的 Bun 走旧流程。
  if (process.env.HEMING_BUILD_BUN === "1") {
    const bun = obtainBun(work);
    env.MAGPIE_BUN = bun.exe;
    for (const pkg of DOMESTIC_PLUGIN_PACKAGES) {
      const spec = `${pkg}@latest`;
      console.log(`[magpie-domestic] Bun 安装插件 ${spec} …`);
      const r = spawnSync(CORE, ["plugin", "add", spec], { env, stdio: "inherit" });
      if (r.error || r.status !== 0) {
        throw new Error(`插件安装失败 ${spec}：${r.error?.message ?? `exit ${r.status}`}`);
      }
    }
    return { configDir, env, runtime: "bun-build" };
  }

  // REQ-014 方案 A 默认构建路径：npm 拉包（可走镜像），shim 不支持 add/remove，
  // 所以让 magpie 用 `plugin add <绝对路径>` 直接读本地目录，不调用 Bun。
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const specs = DOMESTIC_PLUGIN_PACKAGES.map((pkg) => `${pkg}@latest`);
  console.log(`[magpie-domestic] npm 临时安装 ${specs.length} 个插件（不下载/分发 Bun）…`);
  const installed = spawnSync(
    npm,
    ["install", "--ignore-scripts", "--no-save", "--no-package-lock", "--no-audit", "--no-fund", "--prefix", pluginDir, ...specs],
    { env, stdio: "inherit" },
  );
  if (installed.error || installed.status !== 0) {
    throw new Error(`npm 安装插件失败：${installed.error?.message ?? `exit ${installed.status}`}`);
  }
  for (const pkg of DOMESTIC_PLUGIN_PACKAGES) {
    const abs = join(pluginDir, "node_modules", pkg);
    if (!existsSync(abs)) throw new Error(`npm 安装后找不到插件目录：${abs}`);
    console.log(`[magpie-domestic] 从本地目录登记插件 ${pkg} …`);
    const r = spawnSync(CORE, ["plugin", "add", abs], { env, stdio: "inherit" });
    if (r.error || r.status !== 0) {
      throw new Error(`插件安装失败 ${pkg}：${r.error?.message ?? `exit ${r.status}`}`);
    }
  }
  rewriteLocalSpecs(configDir);
  return { configDir, env, runtime: "electron-node" };
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function check() {
  const manifest = readJson(MANIFEST);
  const problems = [];
  if (!manifest) problems.push(`缺 ${MANIFEST}`);
  // REQ-014：基础包里绝不能再出现 82MB 的 Bun；运行时走方案 A 的 Electron Node。
  if (existsSync(join(OUT_DIR, "bun"))) problems.push("预置包里仍有 bun/（REQ-014 禁止随包分发）");
  // 方案 A：垫片必须随包，且与 magpie-core.exe 同在 resources/magpie/ 下。
  const shim = join(ROOT, "packages", "desktop", "resources", "magpie", "bun-shim.cjs");
  if (!existsSync(shim)) problems.push(`缺运行时垫片 ${shim}（方案 A 必需）`);
  const providers = readJson(join(OUT_DIR, "plugin-providers.json"));
  const plugins = readJson(join(OUT_DIR, "plugins.json"));
  const specs = Array.isArray(plugins?.plugins) ? plugins.plugins.map((p) => p.spec) : [];
  for (const pkg of DOMESTIC_PLUGIN_PACKAGES) {
    if (!specs.some((s) => typeof s === "string" && s.startsWith(pkg))) problems.push(`plugins.json 缺 ${pkg}`);
    if (!existsSync(join(OUT_DIR, "plugins", "node_modules", pkg))) problems.push(`缺插件目录 ${pkg}`);
    if (!Array.isArray(providers) || !providers.some((p) => p.spec?.startsWith(pkg))) {
      problems.push(`plugin-providers.json 缺 ${pkg}`);
    }
  }
  if (manifest && JSON.stringify(manifest.packages) !== JSON.stringify([...DOMESTIC_PLUGIN_PACKAGES])) {
    problems.push("manifest 的插件清单与源码清单不一致（magpie-domestic-packages.mjs）");
  }
  if (problems.length) {
    for (const p of problems) console.error(`[magpie-domestic] ${p}`);
    console.error("[magpie-domestic] 预置包不齐全，运行 node scripts/build-magpie-domestic.mjs");
    return 1;
  }
  console.log(`[magpie-domestic] 已就绪：${OUT_DIR}（方案 A：Electron 内置 Node + bun-shim，零下载）`);
  return 0;
}

function build() {
  const work = join(tmpdir(), `heming-domestic-${process.pid}-${randomUUID().slice(0, 8)}`);
  mkdirSync(work, { recursive: true });
  try {
    const { configDir, runtime } = installPlugins(work);

    rmSync(OUT_DIR, { recursive: true, force: true });
    // 注意：Bun（HEMING_BUILD_BUN=1 时）只在构建期临时目录里用，绝不拷进 OUT_DIR。

    for (const name of ["plugins.json", "plugin-providers.json", "plugins.yml"]) {
      const from = join(configDir, name);
      if (existsSync(from)) copyFileSync(from, join(OUT_DIR, name));
    }
    if (existsSync(join(configDir, "plugins"))) {
      cpSync(join(configDir, "plugins"), join(OUT_DIR, "plugins"), { recursive: true });
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      runtime: { mode: runtime, shim: "resources/magpie/bun-shim.cjs" },
      packages: [...DOMESTIC_PLUGIN_PACKAGES],
    };
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
    console.log(`[magpie-domestic] 已生成预置包：${OUT_DIR}`);
    return check();
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function main(argv) {
  if (argv.includes("--check")) return check();
  if (argv.includes("--force")) return build();
  if (check() === 0) {
    console.log("[magpie-domestic] 已是最新；--force 可重建");
    return 0;
  }
  return build();
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (err) {
  console.error(`[magpie-domestic] ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
