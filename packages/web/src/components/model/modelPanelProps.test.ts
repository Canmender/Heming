import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UPG-MODEL-DESIGN-003：8 个面板以前逐个从 `model` 解构 **229 个** 字段（其中大部分从没用过），
 * 每个文件顶部还有 ~214 行完全相同的 import。这里把「解构里不许有没人用的名字」钉成守卫，
 * 防止新面板照抄巨型样板、也防止老面板回潮。
 */
const PANELS = [
  "ModelTracePanel.tsx",
  "ModelUsagePanel.tsx",
  "RunPanel.tsx",
  "SourceSetupPanel.tsx",
  "ProviderList.tsx",
  "AgentPanel.tsx",
  "RoutingPanel.tsx",
  "MorePanel.tsx",
] as const;

const PANEL_DIR_CANDIDATES = [
  join(process.cwd(), "src", "components", "model"),
  join(process.cwd(), "packages", "web", "src", "components", "model"),
];

const readPanel = (file: string) => {
  for (const dir of PANEL_DIR_CANDIDATES) {
    try {
      return readFileSync(join(dir, file), "utf8").replace(/\r\n/g, "\n");
    } catch {
      // 换下一个候选目录（vitest 的 cwd 可能是包目录，也可能是仓库根）
    }
  }
  throw new Error(`找不到面板源码：${file}（试过 ${PANEL_DIR_CANDIDATES.join(" / ")}）`);
};

/** 字符串先于注释剥：文件里有 `https://`、`**\/*.ts` 这类字面量，先剥注释会把后半文件吃掉。 */
const stripNoise = (text: string) =>
  text
    .replace(/`(?:[^`\\]|\\.)*`/g, (literal) => {
      const interpolations = literal.match(/\$\{[\s\S]*?\}/g) ?? [];
      return interpolations.map((piece) => piece.slice(2, -1)).join(" ");
    })
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");

const destructuredNames = (source: string): { names: string[]; rest: string } | null => {
  const block = source.match(/const \{([\s\S]*?)\} = model;/);
  if (!block) return null;
  const names = [...new Set(block[1].split(/[,\s]+/).filter((token) => /^[A-Za-z_$][\w$]*$/.test(token)))];
  const rest = stripNoise(source.slice(block.index! + block[0].length));
  return { names, rest };
};

describe("model 面板的 model 解构（UPG-MODEL-DESIGN-003）", () => {
  it("8 个面板都不再从 model 解构没用到的字段", () => {
    const offenders: string[] = [];
    for (const file of PANELS) {
      const parsed = destructuredNames(readPanel(file));
      if (!parsed) continue;
      const unused = parsed.names.filter(
        (name) => !new RegExp(`\\b${name.replace(/\$/g, "\\$")}\\b`).test(parsed.rest),
      );
      if (unused.length > 0) offenders.push(`${file}: ${unused.join(", ")}`);
    }
    expect(offenders).toEqual([]);
  });

  it("没有面板再解构上百个字段（原来每个都是 229 个）", () => {
    const counts = PANELS.map((file) => {
      const parsed = destructuredNames(readPanel(file));
      return { file, count: parsed ? parsed.names.length : 0 };
    });
    const oversized = counts.filter((row) => row.count > 80);
    expect(oversized).toEqual([]);
    expect(counts.reduce((sum, row) => sum + row.count, 0)).toBeLessThan(200);
  });

  it("零 props 的两个容器面板（Trace / Run）不再解构 model", () => {
    expect(destructuredNames(readPanel("ModelTracePanel.tsx"))).toBeNull();
    expect(destructuredNames(readPanel("RunPanel.tsx"))).toBeNull();
  });

  it("会把 providerForm 交给来源高级设置的面板仍然拿到它（别把真用到的删掉）", () => {
    const providerList = readPanel("ProviderList.tsx");
    for (const name of ["providerForm", "setProviderForm", "tuneSetters", "modelsSetters", "profileSetters", "wireSetters"]) {
      expect(providerList).toContain(name);
    }
  });
});
