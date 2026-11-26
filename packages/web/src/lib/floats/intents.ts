/**
 * 悬浮对话板的本地意图解析（纯函数）。
 *
 * 这里刻意不做语义理解、不碰模型：只认编辑部写在桌上的几种句式，认了就返回一条
 * 结构化的意图，交给 `runDialogueIntent` 落成 store 动作；认不出来返回 null，
 * 由组件用「这句我还接不住」如实回话。这样每条指令的后果都可以在单测里固定住。
 *
 * 依赖边界：只吃 `v2Contract` 的类型与 `blueprint/derive` 的校验函数，不读 store。
 */
import type {
  BlueprintNodeDTO,
  BlueprintNodeKind,
  BlueprintWireDTO,
  RadarConflictDTO,
  WireEndpoints,
  WorkItemStatus,
} from "../v2Contract.js";
import { PIN_SLOTS } from "../v2Contract.js";
import { checkWire, repoCollisionWires } from "../blueprint/derive.js";

/** 对话板能接住的六类动作。 */
export type FloatIntent =
  | { kind: "create"; nodeKind: BlueprintNodeKind; title: string }
  | { kind: "connect"; fromQuery: string; toQuery: string }
  | { kind: "split"; targetQuery: string }
  | { kind: "nudge"; targetQuery: string }
  | { kind: "accept"; targetQuery: string }
  | { kind: "diagnose" };

/** 认不出时的回话开头（组件会在后面补例句）。 */
export const FLOAT_INTENT_UNKNOWN = "这句我还接不住，试试：建一张工作卡 会话续期";

const CREATE_KINDS: Record<string, BlueprintNodeKind> = {
  工作: "work",
  编审: "review",
  规则: "rule",
  约定: "rule",
  仓库: "repo",
  交接: "handoff",
};

/** 催办只对「手上正在动」的卡有意义：已落印的不催，等验收的不催。 */
const NUDGEABLE_STATUSES: ReadonlySet<WorkItemStatus> = new Set<WorkItemStatus>([
  "active",
  "handoff_ready",
  "changes_needed",
]);

const CREATE_RE =
  /^(?:新建|建|开|加|添)(?:一|1)?张\s*(工作|编审|规则|约定|仓库|交接)(?:(?:模块)?卡|项|折笺)?\s*[：:，,、-]?\s*(.+)$/;

const CONNECT_PREFIX_RE =
  /^(?:把|将)\s*(.+?)\s*(?:连接到|连到|接到|接上|连上|连去|连给|→|->)\s*(.+)$/;

const CONNECT_PLAIN_RE = /^(?:连接|连线)\s*(.+?)\s+(?:到|和|与)\s*(.+)$/;

const CONNECT_PAIR_RE = /^(?:连接|连线)\s*(.+?)\s+(.+)$/;

const SPLIT_RE = /^(?:分列|拆分列|拆开)\s*(?:worktree|work\s*tree|工作树)?\s*[：:，,]?\s*(.*)$/i;

const SPLIT_REVERSE_RE = /^(?:把|将)\s*(.+?)\s*(?:分列|拆分列)\s*(?:worktree|work\s*tree|工作树)?\s*$/i;

const ACCEPT_RE = /^(?:落印|验收通过|盖章|通过验收)\s*[：:，,]?\s*(.*)$/;

const ACCEPT_REVERSE_RE = /^(?:把|将)\s*(.+?)\s*(?:落印|验收通过|盖章)\s*$/;

const NUDGE_RE = /^(?:催办|催一下|催|提醒)\s*[：:，,]?\s*(.+)$/;

const DIAGNOSE_RE = /^(?:全队诊断|现在有什么堵着|有什么堵着|哪里堵着|看看堵点|堵点|诊断一下|诊断)[？?。！!\s]*$/;

/** 去掉引号与句尾标点：用户口语里的「把 『#W-01』 连到…」和「…连到 #R-01。」等价。 */
export function cleanQuery(text: string): string {
  return text
    .trim()
    .replace(/^[「『“"'（(]+/, "")
    .replace(/[」』”"'）)]+$/, "")
    .replace(/[。.,，；;！!？?]+$/, "")
    .trim();
}

/** 匹配卡用：大小写、井号、连字符、空白都不参与比较。 */
export function normalizeQuery(text: string): string {
  return text.toLowerCase().replace(/[#＃\s\-_—·、，。,.：:;；]/g, "");
}

/**
 * 按卡号或标题模糊找卡。
 * 优先精确卡号（`#W-01` / `w01` / `W-01` 都算同一张），其次精细标题，最后是包含匹配。
 */
export function findNodeByQuery(
  nodes: readonly BlueprintNodeDTO[],
  query: string,
): BlueprintNodeDTO | null {
  const wanted = normalizeQuery(query);
  if (!wanted) return null;
  const byCode = nodes.find((node) => normalizeQuery(node.code) === wanted);
  if (byCode) return byCode;
  const byTitle = nodes.find((node) => normalizeQuery(node.title) === wanted);
  if (byTitle) return byTitle;
  return (
    nodes.find(
      (node) =>
        normalizeQuery(node.title).includes(wanted) || normalizeQuery(node.code).includes(wanted),
    ) ?? null
  );
}

/**
 * 解析一句对话指令；认不出返回 null。
 */
export function parseIntent(raw: string): FloatIntent | null {
  const text = raw.trim();
  if (!text) return null;

  if (DIAGNOSE_RE.test(text)) return { kind: "diagnose" };

  const created = CREATE_RE.exec(text);
  if (created) {
    const nodeKind = CREATE_KINDS[created[1]];
    const title = cleanQuery(created[2]);
    // 「建一张工作卡」没给标题时正则会把「卡」当标题吞掉：那不是卡名，按认不出处理。
    const isBareSuffix = title === "卡" || title === "项" || title === "折笺";
    if (nodeKind && title && !isBareSuffix) return { kind: "create", nodeKind, title };
  }

  const connect =
    CONNECT_PREFIX_RE.exec(text) ?? CONNECT_PLAIN_RE.exec(text) ?? CONNECT_PAIR_RE.exec(text);
  if (connect) {
    const fromQuery = cleanQuery(connect[1]);
    const toQuery = cleanQuery(connect[2]);
    if (fromQuery && toQuery) return { kind: "connect", fromQuery, toQuery };
  }

  const split = SPLIT_RE.exec(text) ?? SPLIT_REVERSE_RE.exec(text);
  if (split) {
    return { kind: "split", targetQuery: cleanQuery(split[1] ?? "") };
  }

  const accepted = ACCEPT_RE.exec(text) ?? ACCEPT_REVERSE_RE.exec(text);
  if (accepted) {
    return { kind: "accept", targetQuery: cleanQuery(accepted[1] ?? "") };
  }

  const nudged = NUDGE_RE.exec(text);
  if (nudged) {
    const targetQuery = cleanQuery(nudged[1]);
    if (targetQuery) return { kind: "nudge", targetQuery };
  }

  return null;
}

/**
 * 「催办 <人名或卡号>」落到哪张卡：
 * - 卡号/标题能直接对上 → 就催这张；
 * - 对不上再按人名找：优先他手上正在动的卡，其次其余未落印的卡，一次只催最靠前的一张。
 */
export function resolveNudgeTargets(
  nodes: readonly BlueprintNodeDTO[],
  query: string,
): BlueprintNodeDTO[] {
  const direct = findNodeByQuery(nodes, query);
  if (direct) return [direct];

  const wanted = normalizeQuery(query);
  if (!wanted) return [];
  const owned = nodes.filter(
    (node) => node.ownerName !== "" && normalizeQuery(node.ownerName).includes(wanted),
  );
  const nudgeable = owned.filter((node) => node.status && NUDGEABLE_STATUSES.has(node.status));
  const pool = nudgeable.length > 0 ? nudgeable : owned.filter((node) => node.status !== "accepted");
  const sorted = [...pool].sort((a, b) => {
    const rank = (status: WorkItemStatus | undefined): number =>
      status === "active" ? 0 : status === "changes_needed" ? 1 : status === "handoff_ready" ? 2 : 3;
    return rank(a.status) - rank(b.status) || a.code.localeCompare(b.code, "zh");
  });
  return sorted.slice(0, 1);
}

/**
 * 两张卡之间第一条合法连线：找 from 的输出槽与 to 的输入槽，用 `checkWire` 判类型/成环/重复。
 * 找不到返回 null（对话板上如实说「这两张卡接不上」，不硬塞一条线）。
 */
export function findWireEndpoints(
  nodes: readonly BlueprintNodeDTO[],
  wires: readonly BlueprintWireDTO[],
  from: BlueprintNodeDTO,
  to: BlueprintNodeDTO,
): WireEndpoints | null {
  if (from.id === to.id) return null;
  for (const fromPin of PIN_SLOTS[from.kind]) {
    if (fromPin.dir !== "out") continue;
    for (const toPin of PIN_SLOTS[to.kind]) {
      if (toPin.dir !== "in" || toPin.type !== fromPin.type) continue;
      const draft: WireEndpoints = {
        fromNode: from.id,
        fromPin: fromPin.id,
        toNode: to.id,
        toPin: toPin.id,
        type: fromPin.type,
      };
      if (checkWire(nodes, wires, draft).ok) return draft;
    }
  }
  return null;
}

export interface BlueprintDiagnosisInput {
  nodes: readonly BlueprintNodeDTO[];
  wires: readonly BlueprintWireDTO[];
  conflicts?: ReadonlyArray<RadarConflictDTO>;
}

function codeSummary(nodes: readonly BlueprintNodeDTO[], max = 4): string {
  const codes = nodes.slice(0, max).map((node) => `\`${node.code}\``);
  if (nodes.length > max) codes.push(`等 ${nodes.length} 张`);
  return codes.join("、");
}

/**
 * 「全队诊断 / 现在有什么堵着」的本地诊断：只用桌上现有数据，每类堵点一句话，不编造。
 */
export function blueprintDiagnosis(input: BlueprintDiagnosisInput): string[] {
  const { nodes, wires } = input;
  const lines: string[] = [];

  const blocked = nodes.filter((node) => node.status === "blocked");
  if (blocked.length > 0) {
    lines.push(`被卡住 ${blocked.length} 张：${codeSummary(blocked)}。`);
  }

  const unclaimed = nodes.filter(
    (node) =>
      (node.kind === "work" || node.kind === "review") &&
      (node.ownerId === null || node.status === "unclaimed"),
  );
  if (unclaimed.length > 0) {
    lines.push(`无人认领 ${unclaimed.length} 张：${codeSummary(unclaimed)}。`);
  }

  const collisionTitles: string[] = [];
  for (const [nodeId] of repoCollisionWires(nodes, wires)) {
    const node = nodes.find((item) => item.id === nodeId);
    if (node) collisionTitles.push(node.title || node.code);
  }
  const conflictPaths = (input.conflicts ?? [])
    .filter((conflict) => conflict.actors.length >= 2)
    .map((conflict) => conflict.filePath);
  const collisionPaths = [...new Set([...collisionTitles, ...conflictPaths])];
  if (collisionPaths.length > 0) {
    const shown = collisionPaths.slice(0, 4).join("、");
    const more = collisionPaths.length > 4 ? ` 等 ${collisionPaths.length} 处` : "";
    lines.push(`两处以上撞车的路径：${shown}${more}。`);
  }

  const reviews = nodes.filter((node) => node.kind === "review" && node.status !== "accepted");
  if (reviews.length > 0) {
    lines.push(`还没落印的编审卡 ${reviews.length} 张：${codeSummary(reviews)}。`);
  }

  if (lines.length === 0) {
    lines.push("桌上没有堵点：没有卡住、没有悬空、没有两处撞车。");
  }
  return lines;
}
