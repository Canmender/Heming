import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = "packages/cli/src";
const CORE = new Set([
  "/fileEdit/paths.js",
  "/fileEdit/ruleTargets.js",
  "/agentContext/tokens.js",
  "/hitl/workspaceRules.js",
]);
const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "hostRuntime.ts");
let changed = 0;
for (const name of files) {
  const file = join(dir, name);
  let src = readFileSync(file, "utf8");
  const before = src;
  src = src.replace(/"\.\.\/\.\.\/\.\.\/packages\/web\/src\/lib([^"\n]+)"/g, (full, tail) =>
    CORE.has(tail) ? '"@heming/agent-core"' : '"./hostRuntime.js"',
  );
  src = src.replace(/"\.\.\/\.\.\/\.\.\/packages\/web\/src\/store\/llm\.js"/g, '"./hostRuntime.js"');
  if (name === "shellBridge.ts") {
    src = src.replace(
      'import { createRequire } from "node:module";\nimport { createShellBridgeFromDesktop, type DesktopShellModuleLike } from "@heming/agent-core";\nimport type { ShellBridge } from "./hostRuntime.js";\n\nconst requireDesktop = createRequire(import.meta.url);\nconst desktopShell = requireDesktop("../../desktop/shell-run.js") as DesktopShellModuleLike;\n',
      'import { createShellBridgeFromDesktop } from "@heming/agent-core";\nimport { loadDesktopShellModule, type ShellBridge } from "./hostRuntime.js";\n',
    );
    src = src.replace("desktop: desktopShell,", "desktop: loadDesktopShellModule(),");
  }
  if (src !== before) {
    writeFileSync(file, src);
    changed += 1;
    console.log("rewrote " + file);
  }
}
console.log("total files changed: " + changed);
