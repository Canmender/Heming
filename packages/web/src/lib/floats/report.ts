/**
 * 悬浮看板的「本周周报」成稿（纯函数）。
 *
 * 与 `lib/team/weeklyReport.ts` 的分工：那份吃 1.x 团队任务快照，这份只吃 2.0 蓝图卡的
 * 本地快照（`BlueprintNodeDTO[]`），不需要任何网络/服务端依赖，悬浮看板点「本周周报」
 * 时现场算一遍即可。
 *
 * 口径：
 * - 「本周落印」按自然时间窗（默认 7 天）看 `updatedAt`，已落的印不再等；
 * - 「在办 / 被卡住 / 按人分组」看的是此刻的桌面状态，不按窗口过滤（它们本来就该一直可见）；
 * - 每份清单最多 8 条，多的用「还有 N 条」收口——周报要能扫完，不是全量台账；
 * - 没有可写的事就只留一句「本周还没有可报的动静」，不硬凑小节。
 */
import type { BlueprintNodeDTO, RadarConflictDTO, WorkItemStatus } from "../v2Contract.js";
import { STATUS_LABEL } from "../blueprint/derive.js";

/** 每份清单最多列几条。 */
export const BLUEPRINT_REPORT_MAX_ITEMS = 8;
/** 默认回看天数。 */
export const BLUEPRINT_REPORT_DEFAULT_DAYS = 7;

const DAY_MS = 86_400_000;
const UNCLAIMED_KEY = "__unclaimed";

const WORKING_STATUSES: ReadonlySet<WorkItemStatus> = new Set<WorkItemStatus>([
  "active",
  "handoff_ready",
  "changes_needed",
  "in_review",
]);

/** 同一份清单里的排序：越需要动作的越靠前，其次按卡号。 */
const STATUS_RANK: Record<WorkItemStatus, number> = {
  blocked: 0,
  changes_needed: 1,
  active: 2,
  in_review: 3,
  handoff_ready: 4,
  unclaimed: 5,
  accepted: 6,
};

export interface BlueprintWeeklyMember {
  userId: string;
  displayName: string;
}

export interface BlueprintWeeklyInput {
  teamName: string;
  members: ReadonlyArray<BlueprintWeeklyMember>;
  nodes: ReadonlyArray<BlueprintNodeDTO>;
  /** 雷达冲突（可选）：只列「≥2 个人同时改同一文件」的真撞车。 */
  conflicts?: ReadonlyArray<RadarConflictDTO>;
  /** 固定「现在」给测试；缺省 `Date.now()`。 */
  now?: number;
  /** 回看天数，夹在 1–30，默认 7。 */
  days?: number;
}

function clampDays(days: number | undefined): number {
  if (days === undefined || !Number.isFinite(days)) return BLUEPRINT_REPORT_DEFAULT_DAYS;
  return Math.min(30, Math.max(1, Math.round(days)));
}

function timeOf(iso: string | undefined): number | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : time;
}

function dayText(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}-${day}`;
}

function rankOf(node: BlueprintNodeDTO): number {
  return node.status ? STATUS_RANK[node.status] : STATUS_RANK.unclaimed;
}

function sortNodes(nodes: BlueprintNodeDTO[]): BlueprintNodeDTO[] {
  return [...nodes].sort((a, b) => rankOf(a) - rankOf(b) || a.code.localeCompare(b.code, "zh"));
}

function codeSummary(nodes: readonly BlueprintNodeDTO[], max = 4): string {
  const codes = nodes.slice(0, max).map((node) => `\`${node.code}\``);
  if (nodes.length > max) codes.push(`等 ${nodes.length} 张`);
  return codes.join("、");
}

function nodeLine(node: BlueprintNodeDTO, owner: string, withStatus: boolean): string {
  const status = withStatus && node.status ? ` · ${STATUS_LABEL[node.status]}` : "";
  return `- \`${node.code}\` ${node.title} · ${owner}${status}`;
}

function cappedLines(lines: string[], total: number): string[] {
  if (total > BLUEPRINT_REPORT_MAX_ITEMS) {
    return [...lines, `- …还有 ${total - BLUEPRINT_REPORT_MAX_ITEMS} 条没列`];
  }
  return lines;
}

/**
 * 生成悬浮看板可复制的 Markdown 周报。
 * 传入的数据全部来自 `useBlueprintStore`，函数本身不读 store、不访问时钟以外的外部环境。
 */
export function blueprintWeeklyMarkdown(input: BlueprintWeeklyInput): string {
  const now = typeof input.now === "number" && Number.isFinite(input.now) ? input.now : Date.now();
  const days = clampDays(input.days);
  const cutoff = now - days * DAY_MS;
  const nodes = [...input.nodes];

  const nameOf = (node: BlueprintNodeDTO): string => {
    const member = node.ownerId ? input.members.find((item) => item.userId === node.ownerId) : undefined;
    return member?.displayName ?? node.ownerName ?? "待认领";
  };

  const sealed = nodes
    .filter((node) => {
      if (node.status !== "accepted") return false;
      const time = timeOf(node.updatedAt);
      return time !== null && time >= cutoff;
    })
    .sort((a, b) => (timeOf(b.updatedAt) ?? 0) - (timeOf(a.updatedAt) ?? 0));

  const working = sortNodes(nodes.filter((node) => node.status !== undefined && WORKING_STATUSES.has(node.status)));
  const blocked = sortNodes(nodes.filter((node) => node.status === "blocked"));

  const groups = new Map<string, { name: string; nodes: BlueprintNodeDTO[] }>();
  for (const node of nodes) {
    if (node.status === "accepted") continue;
    // 只有工作项与编审卡有「未完成」的概念；规则/仓库/交接卡不冒充任务清单。
    if (node.kind !== "work" && node.kind !== "review") continue;
    const key = node.ownerId ?? UNCLAIMED_KEY;
    const name = node.ownerId ? nameOf(node) : "待认领";
    const group = groups.get(key) ?? { name, nodes: [] };
    group.nodes.push(node);
    groups.set(key, group);
  }
  const openGroups = [...groups.values()]
    .map((group) => ({ ...group, nodes: sortNodes(group.nodes) }))
    .sort((a, b) => b.nodes.length - a.nodes.length || a.name.localeCompare(b.name, "zh"));

  const conflictLines: string[] = [];
  for (const conflict of input.conflicts ?? []) {
    if (conflict.actors.length < 2) continue;
    const names = conflict.actors.map((actor) => actor.displayName).join("、");
    conflictLines.push(`- \`${conflict.filePath}\`：${names} 同时改这里`);
  }
  const conflictTotal = (input.conflicts ?? []).filter((conflict) => conflict.actors.length >= 2).length;

  const header = [
    "# 团队看板 · 本周周报",
    "",
    `团队：${input.teamName || "个人桌面"}｜窗口：最近 ${days} 天（${dayText(cutoff)} ~ ${dayText(now)}）`,
    "",
  ];

  const hasAnything =
    sealed.length > 0 ||
    working.length > 0 ||
    blocked.length > 0 ||
    openGroups.length > 0 ||
    conflictLines.length > 0;
  if (!hasAnything) {
    return `${header.join("\n")}本周还没有可报的动静\n`;
  }

  const out: string[] = [...header];

  const pushSection = (title: string, total: number, lines: string[]): void => {
    out.push(`## ${title}（${total}）`);
    out.push(...(total === 0 ? ["- 无"] : cappedLines(lines, total)));
    out.push("");
  };

  pushSection(
    "本周落印",
    sealed.length,
    sealed.map((node) => nodeLine(node, nameOf(node), false)),
  );
  pushSection(
    "在办",
    working.length,
    working.map((node) => nodeLine(node, nameOf(node), true)),
  );
  pushSection(
    "被卡住",
    blocked.length,
    blocked.map((node) => nodeLine(node, nameOf(node), false)),
  );

  out.push("## 按人分组的未完成");
  if (openGroups.length === 0) {
    out.push("- 无");
  } else {
    for (const group of openGroups) {
      out.push(`### ${group.name}（${group.nodes.length} 件）`);
      out.push(
        ...cappedLines(
          group.nodes.map((node) => nodeLine(node, group.name, true)),
          group.nodes.length,
        ),
      );
    }
  }
  out.push("");

  if (conflictTotal > 0) {
    out.push("## 撞车提醒");
    out.push(...cappedLines(conflictLines, conflictTotal));
    out.push("");
  }

  return `${out.join("\n").trimEnd()}\n`;
}
