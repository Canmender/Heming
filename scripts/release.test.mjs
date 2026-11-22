// 发布脚本的 shell 引用测试：release.mjs 顶层会执行 CLI，故用源码抽取法测纯函数。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./release.mjs", import.meta.url), "utf8");
const fn = source.match(/function shellQuote\(value[^)]*\) \{[\s\S]*?\n\}/);
assert.ok(fn, "未找到 shellQuote");
const shellQuote = new Function(`${fn[0]}\nreturn shellQuote;`)();

test("Windows cmd.exe：所有值都加引号，& 不再被解释", () => {
  assert.equal(shellQuote("C:\\my&build\\heming.tar.gz", true), '"C:\\my&build\\heming.tar.gz"');
  assert.equal(shellQuote("C:\\my build\\heming.tar.gz", true), '"C:\\my build\\heming.tar.gz"');
});

test("Windows cmd.exe：含 % 的路径无法在引号内可靠转义，明确报错", () => {
  assert.throws(() => shellQuote("C:\\%TEMP%\\python.exe", true), /无法安全引用含 %/);
});

test("Windows cmd.exe：嵌入的引号被剥离，不能闭合引号后注入命令", () => {
  assert.equal(shellQuote('C:\\a"&calc.exe&"b.exe', true), '"C:\\a&calc.exe&b.exe"');
});

test("Windows cmd.exe：结尾反斜杠翻倍，不会吃掉闭合引号", () => {
  assert.equal(shellQuote("C:\\dir\\", true), '"C:\\dir\\\\"');
});

test("POSIX sh：单引号包裹，嵌入单引号以 '\\'' 转义", () => {
  assert.equal(shellQuote("/tmp/a&b/x.tar.gz", false), "'/tmp/a&b/x.tar.gz'");
  assert.equal(shellQuote("/tmp/a'b/x", false), "'/tmp/a'\\''b/x'");
});
