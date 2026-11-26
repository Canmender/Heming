import { describe, expect, it } from "vitest";

import type { BlueprintNodeDTO, BlueprintWireDTO, WorkItemStatus } from "../v2Contract.js";
import {
  FLOAT_INTENT_UNKNOWN,
  blueprintDiagnosis,
  cleanQuery,
  findNodeByQuery,
  findWireEndpoints,
  parseIntent,
  resolveNudgeTargets,
} from "./intents.js";

function node(
  id: string,
  code: string,
  title: string,
  status: WorkItemStatus,
  extra: Partial<BlueprintNodeDTO> = {},
): BlueprintNodeDTO {
  return {
    id,
    teamId: "local-desk",
    kind: "work",
    code,
    title,
    summary: "",
    ownerId: null,
    ownerName: "待认领",
    status,
    x: 0,
    y: 0,
    updatedAt: "2026-11-26T08:00:00.000Z",
    ...extra,
  };
}

const NODES: BlueprintNodeDTO[] = [
  node("w1", "#W-01", "会话续期", "active", { ownerId: "member-lin", ownerName: "林晚" }),
  node("w2", "#W-02", "席位上限", "in_review", { ownerId: "member-zhou", ownerName: "周叙" }),
  node("w3", "#W-03", "剪贴板回退", "blocked", { ownerId: "member-shen", ownerName: "沈迟" }),
  node("w4", "#W-04", "离线草稿", "unclaimed"),
  node("r1", "#R-01", "看板评审", "in_review", {
    kind: "review",
    ownerId: "member-you",
    ownerName: "我",
  }),
  node("repo1", "REPO-01", "session 模块", "blocked", { kind: "repo" }),
];

const WIRES: BlueprintWireDTO[] = [
  {
    id: "wire-1",
    fromNode: "w1",
    fromPin: "repo_out",
    toNode: "repo1",
    toPin: "repo_in",
    type: "repo",
  },
  {
    id: "wire-2",
    fromNode: "w3",
    fromPin: "repo_out",
    toNode: "repo1",
    toPin: "repo_in",
    type: "repo",
  },
];

describe("parseIntent", () => {
  it("建卡按卡种映射到蓝图卡类型，标题去掉句尾标点", () => {
    expect(parseIntent("建一张工作卡 会话续期")).toEqual({
      kind: "create",
      nodeKind: "work",
      title: "会话续期",
    });
    expect(parseIntent("新建一张编审卡 看板复核")).toEqual({
      kind: "create",
      nodeKind: "review",
      title: "看板复核",
    });
    expect(parseIntent("开一张规则卡 提交前跑测试")).toEqual({
      kind: "create",
      nodeKind: "rule",
      title: "提交前跑测试",
    });
    expect(parseIntent("加一张仓库卡 会话模块")).toEqual({
      kind: "create",
      nodeKind: "repo",
      title: "会话模块",
    });
    expect(parseIntent("添一张交接卡 晚班交接。")).toEqual({
      kind: "create",
      nodeKind: "handoff",
      title: "晚班交接",
    });
  });

  it("建卡没给标题就认不出，不凭空造一张卡", () => {
    expect(parseIntent("建一张工作卡")).toBeNull();
    expect(FLOAT_INTENT_UNKNOWN).toContain("建一张工作卡");
  });

  it("连线支持把字句、连接 A 和 B、连接 A B 三种说法", () => {
    expect(parseIntent("把 #W-01 连到 #R-01")).toEqual({
      kind: "connect",
      fromQuery: "#W-01",
      toQuery: "#R-01",
    });
    expect(parseIntent("连接 #W-01 和 #R-01")).toEqual({
      kind: "connect",
      fromQuery: "#W-01",
      toQuery: "#R-01",
    });
    expect(parseIntent("连接 #W-01 #R-01")).toEqual({
      kind: "connect",
      fromQuery: "#W-01",
      toQuery: "#R-01",
    });
  });

  it("分列支持正向、反向与省略目标", () => {
    expect(parseIntent("分列 REPO-01")).toEqual({ kind: "split", targetQuery: "REPO-01" });
    expect(parseIntent("分列工作树")).toEqual({ kind: "split", targetQuery: "" });
    expect(parseIntent("把 REPO-01 分列 worktree")).toEqual({
      kind: "split",
      targetQuery: "REPO-01",
    });
  });

  it("落印支持落印、验收通过与把字句", () => {
    expect(parseIntent("落印 #R-01")).toEqual({ kind: "accept", targetQuery: "#R-01" });
    expect(parseIntent("验收通过 R-01")).toEqual({ kind: "accept", targetQuery: "R-01" });
    expect(parseIntent("把 #R-01 落印")).toEqual({ kind: "accept", targetQuery: "#R-01" });
  });

  it("催办认人名或卡号", () => {
    expect(parseIntent("催办 林晚")).toEqual({ kind: "nudge", targetQuery: "林晚" });
    expect(parseIntent("催一下 #W-01")).toEqual({ kind: "nudge", targetQuery: "#W-01" });
  });

  it("诊断句式不带目标也能认出来", () => {
    expect(parseIntent("全队诊断")).toEqual({ kind: "diagnose" });
    expect(parseIntent("现在有什么堵着？")).toEqual({ kind: "diagnose" });
    expect(parseIntent("诊断一下")).toEqual({ kind: "diagnose" });
  });

  it("认不出的句子返回 null", () => {
    expect(parseIntent("今天天气不错")).toBeNull();
    expect(parseIntent("   ")).toBeNull();
  });

  it("cleanQuery 去掉引号与句尾标点", () => {
    expect(cleanQuery("「#W-01」")).toBe("#W-01");
    expect(cleanQuery("会话续期。")).toBe("会话续期");
  });
});

describe("findNodeByQuery", () => {
  it("卡号大小写与井号不敏感，标题可模糊匹配", () => {
    expect(findNodeByQuery(NODES, "#W-01")?.id).toBe("w1");
    expect(findNodeByQuery(NODES, "w01")?.id).toBe("w1");
    expect(findNodeByQuery(NODES, "会话续期")?.id).toBe("w1");
    expect(findNodeByQuery(NODES, "看板")?.id).toBe("r1");
    expect(findNodeByQuery(NODES, "查无此卡")).toBeNull();
  });
});

describe("resolveNudgeTargets", () => {
  it("按人名找该人手上正在动的卡", () => {
    expect(resolveNudgeTargets(NODES, "林晚").map((item) => item.id)).toEqual(["w1"]);
    expect(resolveNudgeTargets(NODES, "沈迟").map((item) => item.id)).toEqual(["w3"]);
  });

  it("直接给卡号就催那一张，查无此人则催不到", () => {
    expect(resolveNudgeTargets(NODES, "#W-03").map((item) => item.id)).toEqual(["w3"]);
    expect(resolveNudgeTargets(NODES, "查无此人")).toEqual([]);
  });
});

describe("findWireEndpoints", () => {
  it("工作卡到编审卡接执行流，类型与引脚由 checkWire 判", () => {
    const from = NODES[0] as BlueprintNodeDTO;
    const to = NODES[4] as BlueprintNodeDTO;
    expect(findWireEndpoints(NODES, WIRES, from, to)).toEqual({
      fromNode: "w1",
      fromPin: "flow_out",
      toNode: "r1",
      toPin: "flow_in",
      type: "flow",
    });
  });

  it("同一张卡与没有输出引脚的仓库卡都接不上", () => {
    const work = NODES[0] as BlueprintNodeDTO;
    const review = NODES[4] as BlueprintNodeDTO;
    const repo = NODES[5] as BlueprintNodeDTO;
    expect(findWireEndpoints(NODES, WIRES, work, work)).toBeNull();
    expect(findWireEndpoints(NODES, WIRES, repo, review)).toBeNull();
  });
});

describe("blueprintDiagnosis", () => {
  it("只报桌上真有的事：被卡住、无人认领、撞车、待落印", () => {
    const lines = blueprintDiagnosis({ nodes: NODES, wires: WIRES });

    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe("被卡住 2 张：`#W-03`、`REPO-01`。");
    expect(lines[1]).toBe("无人认领 1 张：`#W-04`。");
    expect(lines[2]).toBe("两处以上撞车的路径：session 模块。");
    expect(lines[3]).toBe("还没落印的编审卡 1 张：`#R-01`。");
  });

  it("没有数据被裁掉时不出现编造的条目，空桌只回一句", () => {
    expect(blueprintDiagnosis({ nodes: [], wires: [] })).toEqual([
      "桌上没有堵点：没有卡住、没有悬空、没有两处撞车。",
    ]);
    const unclaimedOnly = blueprintDiagnosis({
      nodes: [node("w9", "#W-09", "无主草稿", "unclaimed")],
      wires: [],
    });
    expect(unclaimedOnly).toHaveLength(1);
    expect(unclaimedOnly[0]).toContain("无人认领 1 张");
  });
});
