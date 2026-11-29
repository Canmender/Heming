/**
 * 和鸣 2.0 流程图联动启发式排程引擎（零外部依赖，可在浏览器 / Electron 渲染层毫秒级运行）。
 *
 * 职责：
 * 1. 读取 BlueprintDesk 中的卡片与 flow 连线（fromNode -> toNode）；
 * 2. 执行 Kahn 拓扑排序并检测依赖环；
 * 3. 将课表（course_anchor）与锁定会议（fixed_event）作为硬时间锚点切分空闲槽；
 * 4. 按「拓扑序 + EDF 截止时间 + 优先级」将弹性任务填入空闲槽（支持可拆分任务）。
 */

export interface SchedulableNode {
  id: string;
  title: string;
  durationMin: number;
  priority: 1 | 2 | 3 | 4 | 5;
  locked: boolean;
  splittable: boolean;
  fixedStartMs?: number;
  fixedEndMs?: number;
  deadlineMs?: number;
}

export interface DependencyEdge {
  fromNode: string;
  toNode: string;
}

export interface TimeWindow {
  startMs: number;
  endMs: number;
}

export interface ScheduledSlot {
  nodeId: string;
  title: string;
  startMs: number;
  endMs: number;
  locked: boolean;
  partIndex: number;
  partCount: number;
}

export interface ScheduleResult {
  ok: boolean;
  cycleNodeIds: string[];
  slots: ScheduledSlot[];
  unscheduledNodeIds: string[];
  conflicts: Array<{ nodeId: string; reason: string }>;
}

const MIN_CHUNK_MS = 30 * 60_000;
const MS_PER_MIN = 60_000;

/** Kahn 拓扑排序：返回有序节点 ID 列表与环路节点（若存在）。 */
export function topologicalSortNodes(
  nodes: SchedulableNode[],
  edges: DependencyEdge[],
): { order: string[]; cycleNodeIds: string[] } {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const id of nodeIds) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  for (const edge of edges) {
    if (!nodeIds.has(edge.fromNode) || !nodeIds.has(edge.toNode)) continue;
    if (edge.fromNode === edge.toNode) {
      return { order: [], cycleNodeIds: [edge.fromNode] };
    }
    adj.get(edge.fromNode)!.push(edge.toNode);
    inDegree.set(edge.toNode, (inDegree.get(edge.toNode) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    order.push(cur);
    for (const nxt of adj.get(cur) ?? []) {
      const nextDeg = (inDegree.get(nxt) ?? 0) - 1;
      inDegree.set(nxt, nextDeg);
      if (nextDeg === 0) queue.push(nxt);
    }
  }

  if (order.length < nodeIds.size) {
    const inOrder = new Set(order);
    return {
      order,
      cycleNodeIds: [...nodeIds].filter((id) => !inOrder.has(id)),
    };
  }
  return { order, cycleNodeIds: [] };
}

/** 从可用工作窗中扣除已占用的硬时间块，输出升序空闲槽。 */
export function subtractBusyWindows(
  workWindows: TimeWindow[],
  busyWindows: TimeWindow[],
): TimeWindow[] {
  let free = [...workWindows].sort((a, b) => a.startMs - b.startMs);

  for (const busy of busyWindows) {
    const next: TimeWindow[] = [];
    for (const slot of free) {
      if (busy.endMs <= slot.startMs || busy.startMs >= slot.endMs) {
        next.push(slot);
        continue;
      }
      if (busy.startMs > slot.startMs) {
        next.push({ startMs: slot.startMs, endMs: busy.startMs });
      }
      if (busy.endMs < slot.endMs) {
        next.push({ startMs: busy.endMs, endMs: slot.endMs });
      }
    }
    free = next;
  }
  return free.filter((w) => w.endMs - w.startMs >= 15 * MS_PER_MIN);
}

/** 执行流程图依赖感知排程。 */
export function computeFlowSchedule(
  nodes: SchedulableNode[],
  edges: DependencyEdge[],
  workWindows: TimeWindow[],
): ScheduleResult {
  const { order, cycleNodeIds } = topologicalSortNodes(nodes, edges);
  if (cycleNodeIds.length > 0) {
    return {
      ok: false,
      cycleNodeIds,
      slots: [],
      unscheduledNodeIds: nodes.map((n) => n.id),
      conflicts: cycleNodeIds.map((nodeId) => ({
        nodeId,
        reason: "流程图存在前置依赖环，无法生成排程",
      })),
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const preds = new Map<string, string[]>();
  for (const edge of edges) {
    if (!preds.has(edge.toNode)) preds.set(edge.toNode, []);
    preds.get(edge.toNode)!.push(edge.fromNode);
  }

  const slots: ScheduledSlot[] = [];
  const busy: TimeWindow[] = [];
  const finishTime = new Map<string, number>();
  const conflicts: Array<{ nodeId: string; reason: string }> = [];

  // 1. 先放置所有锁定硬锚点（课表、固定会议）
  for (const node of nodes) {
    if (node.locked && node.fixedStartMs !== undefined && node.fixedEndMs !== undefined) {
      slots.push({
        nodeId: node.id,
        title: node.title,
        startMs: node.fixedStartMs,
        endMs: node.fixedEndMs,
        locked: true,
        partIndex: 0,
        partCount: 1,
      });
      busy.push({ startMs: node.fixedStartMs, endMs: node.fixedEndMs });
      finishTime.set(node.id, node.fixedEndMs);
    }
  }

  let freeSlots = subtractBusyWindows(workWindows, busy);
  const unscheduledNodeIds: string[] = [];

  // 2. 按拓扑序 + EDF + 优先级对弹性任务排程
  const flexOrder = order
    .map((id) => nodeMap.get(id)!)
    .filter((n) => !n.locked)
    .sort((a, b) => {
      const idxDiff = order.indexOf(a.id) - order.indexOf(b.id);
      if (idxDiff !== 0) return idxDiff;
      const ddlA = a.deadlineMs ?? Number.MAX_SAFE_INTEGER;
      const ddlB = b.deadlineMs ?? Number.MAX_SAFE_INTEGER;
      if (ddlA !== ddlB) return ddlA - ddlB;
      return b.priority - a.priority;
    });

  for (const task of flexOrder) {
    const earliestStartMs = Math.max(
      0,
      ...(preds.get(task.id) ?? []).map((pid) => finishTime.get(pid) ?? 0),
    );
    const neededMs = Math.max(15, task.durationMin) * MS_PER_MIN;

    if (!task.splittable) {
      const hitIdx = freeSlots.findIndex(
        (w) => Math.max(w.startMs, earliestStartMs) + neededMs <= w.endMs,
      );
      if (hitIdx === -1) {
        unscheduledNodeIds.push(task.id);
        continue;
      }
      const startMs = Math.max(freeSlots[hitIdx].startMs, earliestStartMs);
      const endMs = startMs + neededMs;
      slots.push({
        nodeId: task.id,
        title: task.title,
        startMs,
        endMs,
        locked: false,
        partIndex: 0,
        partCount: 1,
      });
      finishTime.set(task.id, endMs);
      if (task.deadlineMs !== undefined && endMs > task.deadlineMs) {
        conflicts.push({ nodeId: task.id, reason: "排程结束时间晚于截止时间" });
      }
      freeSlots = subtractBusyWindows(freeSlots, [{ startMs, endMs }]);
    } else {
      let remaining = neededMs;
      const allocated: TimeWindow[] = [];
      for (const w of freeSlots) {
        if (remaining <= 0) break;
        const startMs = Math.max(w.startMs, earliestStartMs);
        const avail = w.endMs - startMs;
        if (avail < Math.min(MIN_CHUNK_MS, remaining)) continue;
        const take = Math.min(avail, remaining);
        allocated.push({ startMs, endMs: startMs + take });
        remaining -= take;
      }
      if (remaining > 0) {
        unscheduledNodeIds.push(task.id);
        continue;
      }
      allocated.forEach((seg, idx) => {
        slots.push({
          nodeId: task.id,
          title: task.title,
          startMs: seg.startMs,
          endMs: seg.endMs,
          locked: false,
          partIndex: idx,
          partCount: allocated.length,
        });
      });
      const lastEnd = allocated[allocated.length - 1].endMs;
      finishTime.set(task.id, lastEnd);
      if (task.deadlineMs !== undefined && lastEnd > task.deadlineMs) {
        conflicts.push({ nodeId: task.id, reason: "拆分排程最终结束晚于截止时间" });
      }
      freeSlots = subtractBusyWindows(freeSlots, allocated);
    }
  }

  slots.sort((a, b) => a.startMs - b.startMs);
  return {
    ok: unscheduledNodeIds.length === 0 && conflicts.length === 0,
    cycleNodeIds: [],
    slots,
    unscheduledNodeIds,
    conflicts,
  };
}
