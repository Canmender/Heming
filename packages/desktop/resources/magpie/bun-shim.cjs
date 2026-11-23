"use strict";
/**
 * REQ-014 方案 A：Electron 内置 Node 的 Bun 兼容垫片。
 *
 * Go 核心（vendor/magpie-core/internal/plugin/bun.go:bunCommand）在检测到
 * MAGPIE_NODE_SHIM 后，把它作为 argv[1] 插到原本的 bun 命令前面。于是当
 * MAGPIE_BUN=process.execPath（Electron 可执行文件）且 magpie 子进程带有
 * ELECTRON_RUN_AS_NODE=1 时，实际执行的是：
 *
 *     <Electron.exe> <本文件> run <绝对路径>/host-<hash>.js
 *
 * 这里只补 host.js / pi.js 真正用到的三个 Bun 全局，其余代码本来就是 node:* 模块。
 * 插件包管理（add/remove/update）不支持，明确报错退出：国产 6 个插件是预打包的，
 * 运行时零下载；需要 Bun 的场景请用 HEMING_FORCE_BUN=1 或用户自有的 magpie。
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const { inspect } = require("node:util");

/** 只在没有真 Bun 时安装垫片；被真 Bun 直接执行时保持原样。 */
function installBunShim() {
  if (globalThis.Bun) return globalThis.Bun;
  globalThis.Bun = {
    inspect,
    resolveSync(name, fromDir) {
      const base = path.join(String(fromDir || process.cwd()), "__shim__.js");
      return createRequire(pathToFileURL(base)).resolve(name);
    },
    $() {
      throw new Error(
        "方案 A（Electron 内置 Node）不提供 Bun.$；" +
          "请在需要 shell 调用的插件中改用 node:child_process，或设置 HEMING_FORCE_BUN=1 使用 Bun。",
      );
    },
  };
  return globalThis.Bun;
}

/**
 * host.js / pi.js 是内核写到 <cacheDir>/plugin-host/ 的 .js ESM（只有 node:*
 * 导入与绝对路径 dynamic import，没有相对导入、没有 import.meta）。Node 默认把
 * .js 当 CommonJS，所以在该缓存目录里补一个 {"type":"module"} package.json：
 * 这样 host.js 和它动态导入的 pi.js 都按 ESM 解释，import.meta.url 与相对路径
 * 语义也保持不变。只在缺失时写、只写这个缓存目录，绝不碰用户配置目录。
 *
 * 若目标不在 plugin-host 缓存目录（或那里已有非 module 的 package.json），退化为
 * 复制到系统临时目录下的 .mjs 再导入，避免改写任何用户文件。
 */
function moduleUrlFor(target) {
  if (!target.endsWith(".js")) return pathToFileURL(target).href;

  const dir = path.dirname(target);
  if (path.basename(dir) === "plugin-host") {
    const pkg = path.join(dir, "package.json");
    if (!fs.existsSync(pkg)) {
      try {
        fs.writeFileSync(pkg, '{"type":"module"}\n', { flag: "wx" });
      } catch (err) {
        if (err && err.code !== "EEXIST") throw err;
      }
    }
    let type;
    try {
      type = JSON.parse(fs.readFileSync(pkg, "utf8")).type;
    } catch {
      /* 坏的 package.json 走下面的临时 .mjs 兜底 */
    }
    if (type === "module") return pathToFileURL(target).href;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "heming-node-shim-"));
  const copy = path.join(tmp, path.basename(target, ".js") + ".mjs");
  fs.copyFileSync(target, copy);
  return pathToFileURL(copy).href;
}

function fail(message) {
  console.error(`[bun-shim] ${message}`);
  process.exit(1);
}

async function main() {
  installBunShim();
  const subcommand = process.argv[2];
  const target = process.argv[3];

  switch (subcommand) {
    case "run": {
      if (!target) fail("缺少要运行的脚本路径（host.js）");
      const absolute = path.resolve(target);
      if (!fs.existsSync(absolute)) fail(`找不到要运行的脚本：${absolute}`);
      try {
        await import(moduleUrlFor(absolute));
      } catch (err) {
        console.error(`[bun-shim] 运行失败：${err && err.stack ? err.stack : String(err)}`);
        process.exit(1);
      }
      break;
    }
    case "add":
    case "remove":
    case "update":
      fail(
        `方案 A（Electron 内置 Node）不支持 bun ${subcommand}：插件已随包预置，运行时零下载。` +
          "如确需通过 Bun 管理插件包，请设置 HEMING_FORCE_BUN=1 或使用自有 magpie 实例。",
      );
      break;
    default:
      fail(`不支持的子命令：${subcommand ?? "(空)"}`);
  }
}

module.exports = { installBunShim, moduleUrlFor };

if (require.main === module) {
  main().catch((err) => {
    console.error(`[bun-shim] ${err && err.stack ? err.stack : String(err)}`);
    process.exit(1);
  });
}
