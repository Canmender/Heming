"use strict";
/**
 * electron-builder afterPack 钩子：
 * 针对 Apple Silicon (arm64) 未购买 Apple 开发者证书场景，
 * 在 macOS 打包机上自动清除扩展属性并执行 ad-hoc 深度签名（codesign --force --deep --sign -），
 * 避免 arm64 macOS 弹出“无法打开应用”或“已损坏”。
 */
const { execFileSync } = require("node:child_process");
const path = require("node:path");

exports.default = async function afterMacPack(context) {
  if (context.electronPlatformName !== "darwin") return;
  if (process.platform !== "darwin") {
    console.log("[after-mac-pack] 非 macOS 宿主机，跳过 codesign");
    return;
  }
  const productName = context.packager?.appInfo?.productFilename || "和鸣";
  const appPath = path.join(context.appOutDir, `${productName}.app`);
  console.log(`[after-mac-pack] 清除扩展属性并执行 ad-hoc 签名: ${appPath}`);
  execFileSync("xattr", ["-cr", appPath], { stdio: "inherit" });
  execFileSync("codesign", ["--force", "--deep", "--sign", "-", appPath], { stdio: "inherit" });
};
