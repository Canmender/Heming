import { describe, expect, it } from "vitest";

import type { BlueprintNodeDTO, RadarConflictDTO, WorkItemStatus } from "../../lib/v2Contract.js";
import { blueprintWeeklyMarkdown } from "./report.js";

const NOW = Date.UTC(2026, 10, 26, 9, 0, 0);
const HOUR = 3_600_000;
const DAY = 86_400_000;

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
    updatedAt: new Date(NOW - HOUR).toISOString(),
    ...extra,
  };
}

const MEMBERS = [
  { userId: "member-you", displayName: "我" },
  { userId: "member-lin", displayName: "林晚" },
  { userId: "member-shen", displayName: "沈迟" },
];

describe("blueprintWeeklyMarkdown", () => {
  it("空桌只留一句可报的动静，不硬凑小节", () => {
    const md = blueprintWeeklyMarkdown({ teamName: "本机草图", members: [], nodes: [], now: NOW });

    expect(md).toContain("# 团队看板 · 本周周报");
    expect(md).toContain("团队：本机草图｜窗口：最近 7 天");
    expect(md).toContain("本周还没有可报的动静");
    expect(md).not.toContain("## 本周落印");
  });

  it("只把窗口内落的印算进本周，旧印不进清单", () => {
    const md = blueprintWeeklyMarkdown({
      teamName: "本机草图",
      members: MEMBERS,
      now: NOW,
      nodes: [
        node("w1", "#W-01", "会话续期", "accepted", {
          ownerId: "member-lin",
          ownerName: "林晚",
          updatedAt: new Date(NOW - HOUR).toISOString(),
        }),
        node("w2", "#W-02", "席位上限", "accepted", {
          ownerId: "member-lin",
          ownerName: "林晚",
          updatedAt: new Date(NOW - 10 * DAY).toISOString(),
        }),
      ],
    });

    expect(md).toContain("## 本周落印（1）");
    expect(md).toContain("- `#W-01` 会话续期 · 林晚");
    expect(md).not.toContain("#W-02");
  });

  it("在办、被卡住、按人分组各自成节，仓库卡不冒充未完成任务", () => {
    const md = blueprintWeeklyMarkdown({
      teamName: "本机草图",
      members: MEMBERS,
      now: NOW,
      nodes: [
        node("w1", "#W-01", "会话续期", "active", { ownerId: "member-lin", ownerName: "林晚" }),
        node("r1", "#R-01", "看板评审", "in_review", {
          kind: "review",
          ownerId: "member-you",
          ownerName: "我",
        }),
        node("w3", "#W-03", "剪贴板回退", "blocked", { ownerId: "member-shen", ownerName: "沈迟" }),
        node("w4", "#W-04", "离线草稿", "unclaimed"),
        node("repo1", "REPO-01", "session 模块", "blocked", { kind: "repo" }),
      ],
    });

    expect(md).toContain("## 在办（2）");
    expect(md).toContain("- `#W-01` 会话续期 · 林晚 · 进行中");
    expect(md).toContain("## 被卡住（2）");
    expect(md).toContain("## 按人分组的未完成");
    expect(md).toContain("### 林晚（1 件）");
    expect(md).toContain("### 我（1 件）");
    expect(md).toContain("### 待认领（1 件）");
    const groups = md.slice(md.indexOf("## 按人分组的未完成"));
    expect(groups).not.toContain("REPO-01");
  });

  it("只有真撞车（≥2 人）才写撞车提醒", () => {
    const conflicts: RadarConflictDTO[] = [
      {
        repoFingerprint: "repo-a",
        filePath: "packages/web/src/lib/session/a.ts",
        actors: [
          { userId: "member-lin", displayName: "林晚", branch: "feat/session", clientKind: "web" },
          { userId: "member-shen", displayName: "沈迟", branch: "fix/session", clientKind: "desktop" },
        ],
      },
      {
        repoFingerprint: "repo-b",
        filePath: "packages/web/src/lib/alone.ts",
        actors: [{ userId: "member-you", displayName: "我", branch: "main", clientKind: "web" }],
      },
    ];
    const md = blueprintWeeklyMarkdown({
      teamName: "本机草图",
      members: MEMBERS,
      nodes: [node("w1", "#W-01", "会话续期", "active", { ownerId: "member-lin", ownerName: "林晚" })],
      conflicts,
      now: NOW,
    });

    expect(md).toContain("## 撞车提醒");
    expect(md).toContain("- `packages/web/src/lib/session/a.ts`：林晚、沈迟 同时改这里");
    expect(md).not.toContain("along.ts");
  });

  it("每份清单最多 8 条，多出来的收口成还有 N 条", () => {
    const nodes = Array.from({ length: 10 }, (_, index) =>
      node(`w${index}`, `#W-${String(index + 1).padStart(2, "0")}`, `任务 ${index + 1}`, "active", {
        ownerId: "member-lin",
        ownerName: "林晚",
      }),
    );
    const md = blueprintWeeklyMarkdown({ teamName: "本机草图", members: MEMBERS, nodes, now: NOW });

    expect(md).toContain("## 在办（10）");
    expect(md).toContain("- …还有 2 条没列");
    expect(md).toContain("### 林晚（10 件）");
  });

  it("回看天数夹在 1–30 天，队伍名空着时用本机草图", () => {
    const empty = { teamName: "", members: [], nodes: [], now: NOW };
    expect(blueprintWeeklyMarkdown({ ...empty, days: 99 })).toContain("最近 30 天");
    expect(blueprintWeeklyMarkdown({ ...empty, days: 0 })).toContain("最近 1 天");
    expect(blueprintWeeklyMarkdown({ ...empty, days: undefined })).toContain("最近 7 天");
    expect(blueprintWeeklyMarkdown(empty)).toContain("团队：本机草图");
  });
});
