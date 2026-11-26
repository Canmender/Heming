/**
 * 把 `parseIntent` 认出的意图落成 store 动作，并把真实结果写成一句编辑部口吻的回话。
 *
 * 约定：
 * - 每个动作都等 Promise（createNode / connect / nudge / reviewNode / splitWorktree 都可能被后端拒绝），
 *   失败时把 store 给出的 message 原样带回，不吞成「操作成功」；
 * - 目标卡优先按用户说的卡号/标题找，没点名就用当前选中的卡；
 * - 回话里不出现「模型 / 智能体 / 提示词」这类词，主语是「我」，说的是桌上发生了什么。
 */
import type {
  BlueprintNodeDTO,
  BlueprintWireDTO,
  CreateNodeInput,
  WireEndpoints,
} from "../../lib/v2Contract.js";
import { PIN_TYPE_LABEL, nextNodeCode } from "../../lib/v2Contract.js";
import { KIND_LABEL, nodeById, repoCollisionWires } from "../../lib/blueprint/derive.js";
import {
  blueprintDiagnosis,
  findNodeByQuery,
  findWireEndpoints,
  resolveNudgeTargets,
  type FloatIntent,
} from "../../lib/floats/intents.js";
import { useBlueprintStore } from "../../store/blueprint.js";

/** 意图执行只需要 store 的这几样东西；留成依赖是为了单测能塞一份假桌子。 */
export type FloatIntentStore = Pick<
  ReturnType<typeof useBlueprintStore.getState>,
  | "nodes"
  | "wires"
  | "conflicts"
  | "selectedNodeId"
  | "createNode"
  | "connect"
  | "nudge"
  | "reviewNode"
  | "splitWorktree"
>;

export interface FloatIntentDeps {
  /** 默认读全局 store；单测可给一份快照。 */
  store?: () => FloatIntentStore;
}

const NEW_CARD_GAP_X = 340;

function resolveTarget(
  nodes: readonly BlueprintNodeDTO[],
  selectedNodeId: string | null,
  query: string,
): BlueprintNodeDTO | null {
  if (query) return findNodeByQuery(nodes, query);
  return selectedNodeId ? (nodeById(nodes, selectedNodeId) ?? null) : null;
}

/** 新卡的落点：跟着选中卡往右放；没有选中就放到全桌最右侧。 */
export function nextCardPosition(
  nodes: readonly BlueprintNodeDTO[],
  selected: BlueprintNodeDTO | null,
): { x: number; y: number } {
  if (selected) return { x: selected.x + NEW_CARD_GAP_X, y: selected.y };
  if (nodes.length === 0) return { x: 320, y: 220 };
  let right = Number.NEGATIVE_INFINITY;
  let sumY = 0;
  for (const node of nodes) {
    right = Math.max(right, node.x);
    sumY += node.y;
  }
  return { x: right + NEW_CARD_GAP_X, y: Math.round(sumY / nodes.length) };
}

/**
 * 「分列」没点名时落到哪张仓库卡：优先被卡住/有撞车的，其次最近更新的。
 * 只选 repo 卡，别的卡没有工作树。
 */
export function pickSplitRepo(
  nodes: readonly BlueprintNodeDTO[],
  wires: readonly BlueprintWireDTO[],
): BlueprintNodeDTO | null {
  const repos = nodes.filter((node) => node.kind === "repo");
  if (repos.length === 0) return null;
  const collided = repoCollisionWires(nodes, wires);
  const rank = (node: BlueprintNodeDTO): number => {
    if (node.status === "blocked") return 0;
    if (collided.has(node.id)) return 1;
    return 2;
  };
  const sorted = [...repos].sort((a, b) => {
    const byRank = rank(a) - rank(b);
    if (byRank !== 0) return byRank;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });
  return sorted[0] ?? null;
}

function connectReply(
  from: BlueprintNodeDTO,
  to: BlueprintNodeDTO,
  endpoints: WireEndpoints,
): string {
  return `连上了：${from.code} → ${to.code}（${PIN_TYPE_LABEL[endpoints.type]}）。`;
}

export async function executeFloatIntent(
  intent: FloatIntent,
  store: FloatIntentStore,
): Promise<string> {
  const { nodes, wires } = store;

  switch (intent.kind) {
    case "create": {
      const selected = store.selectedNodeId ? (nodeById(nodes, store.selectedNodeId) ?? null) : null;
      const position = nextCardPosition(nodes, selected);
      const input: CreateNodeInput = {
        kind: intent.nodeKind,
        title: intent.title,
        x: position.x,
        y: position.y,
      };
      const created = await store.createNode(input);
      if (!created) return `没建成：${KIND_LABEL[intent.nodeKind]}卡没落到桌上，稍后再试。`;
      return `建好了：${KIND_LABEL[intent.nodeKind]}卡 ${created.code} · ${created.title}。`;
    }

    case "connect": {
      const from = findNodeByQuery(nodes, intent.fromQuery);
      if (!from) return `桌上找不到「${intent.fromQuery}」，说卡号或标题都行。`;
      const to = findNodeByQuery(nodes, intent.toQuery);
      if (!to) return `桌上找不到「${intent.toQuery}」，说卡号或标题都行。`;
      if (from.id === to.id) return "同一张卡不能连自己。";
      const endpoints = findWireEndpoints(nodes, wires, from, to);
      if (!endpoints) {
        return `${from.code} 和 ${to.code} 之间没有对得上的引脚（也可能成了环、或这条线已经有了）。`;
      }
      const result = await store.connect(endpoints);
      return result.ok ? connectReply(from, to, endpoints) : `没连成：${result.message}`;
    }

    case "split": {
      const target = intent.targetQuery
        ? findNodeByQuery(nodes, intent.targetQuery)
        : store.selectedNodeId
          ? (nodeById(nodes, store.selectedNodeId) ?? null)
          : pickSplitRepo(nodes, wires);
      if (!target) return "先在画桌上点一张仓库卡，或直接说「分列 REPO-01」。";
      if (target.kind !== "repo") return `分列只对仓库卡有用，${target.code} 不是仓库卡。`;
      const result = await store.splitWorktree(target.id);
      return result.ok
        ? `已分列 ${target.code}：分支 ${result.branch}，路径 ${result.path}。`
        : `没分列成：${result.message}`;
    }

    case "nudge": {
      const targets = resolveNudgeTargets(nodes, intent.targetQuery);
      const target = targets[0];
      if (!target) return `桌上找不到「${intent.targetQuery}」名下的卡。`;
      const result = await store.nudge(target.id);
      if (!result.ok) return `没催成：${result.message}`;
      return `催了 ${target.ownerName || "对方"} 一次：${target.code}（第 ${result.nudgeCount} 次）。`;
    }

    case "accept": {
      const target = resolveTarget(nodes, store.selectedNodeId, intent.targetQuery);
      if (!target) return "先在画桌上点一张卡，或直接说「落印 #W-01」。";
      if (target.status === "accepted") return `${target.code} 已经落过印了。`;
      const result = await store.reviewNode(target.id, "accept");
      if (!result.ok) return `没落成：${result.message}`;
      return result.unlockedNodeIds.length > 0
        ? `落印了：${target.code}，顺手解开 ${result.unlockedNodeIds.length} 张下游卡。`
        : `落印了：${target.code}。`;
    }

    case "diagnose": {
      const lines = blueprintDiagnosis({ nodes, wires, conflicts: store.conflicts });
      return lines.join("\n");
    }
  }
}

/** 解析 → 执行 → 回一句话；任何异常都折成可读的一句话，绝不让对话板崩掉。 */
export async function runDialogueIntent(
  intent: FloatIntent,
  deps: FloatIntentDeps = {},
): Promise<string> {
  const store = (deps.store ?? (() => useBlueprintStore.getState()))();
  try {
    return await executeFloatIntent(intent, store);
  } catch (error) {
    const detail = error instanceof Error && error.message ? error.message : "桌上没接住";
    return `这一步没做成：${detail}。`;
  }
}

/** 给「建卡」回话时补卡号用（store 里已有 nextNodeCode，纯粹导出方便组件复用）。 */
export { nextNodeCode };
