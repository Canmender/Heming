// build-setup.mjs 顶层就会打包，故用源码抽取测试其 spawn 规格构造。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./build-setup.mjs", import.meta.url), "utf8");
const cmdArg = source.match(/function cmdArg\(value\) \{[\s\S]*?\n\}/);
const spawnSpec = source.match(/function builderSpawnSpec\(binPath, args, isWindows = process\.platform === "win32"\) \{[\s\S]*?\n\}/);
assert.ok(cmdArg, "未找到 cmdArg");
assert.ok(spawnSpec, "未找到 builderSpawnSpec");
const builderSpawnSpec = new Function("process", `${cmdArg[0]}\n${spawnSpec[0]}\nreturn builderSpawnSpec;`)({
  env: {},
  platform: "win32",
});

test("Windows：含空格的 checker 路径与 --config 参数各自加引号，交给 cmd.exe 逐字执行", () => {
  const spec = builderSpawnSpec(
    "C:\\Program Files\\Heming\\.bin\\electron-builder.CMD",
    ["--win", "portable", "--config.directories.output=C:\\Users\\John Doe\\Heming\\release"],
    true,
  );
  assert.equal(spec.file, "cmd.exe");
  assert.deepEqual(spec.args.slice(0, 3), ["/d", "/s", "/c"]);
  // cmd.exe /d /s /c 会剥掉最外层首尾各一个引号，外层必须再套一对引号以保留内部路径引号。
  assert.equal(
    spec.args[3],
    '""C:\\Program Files\\Heming\\.bin\\electron-builder.CMD" "--win" "portable" "--config.directories.output=C:\\Users\\John Doe\\Heming\\release""',
  );
  assert.equal(spec.options.windowsVerbatimArguments, true);
});

test("POSIX：仍直接 spawn 可执行文件，不经过 shell", () => {
  const spec = builderSpawnSpec("/usr/bin/electron-builder", ["--win"], false);
  assert.equal(spec.file, "/usr/bin/electron-builder");
  assert.deepEqual(spec.args, ["--win"]);
  assert.equal(spec.options.windowsVerbatimArguments, undefined);
});
