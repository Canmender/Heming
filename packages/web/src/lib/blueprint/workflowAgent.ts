/**
 * 和鸣工作流智能体内核：直接服务于当前画桌卡片、连线、便签与分组。
 *
 * - 支持通过 OpenAI function calling 直接创建、编辑、删除、连线、贴便签、分组与排布卡片；
 * - 使用胶囊绑定的快速模型（`CAPSULE_MODEL_AGENT_ID`），缺省回落首个可用模型；
 * - 离线或未配置模型时优雅降级到本地体检与清晰引导。
 */
import { PIN_SLOTS, type BlueprintNodeDTO, type BlueprintWireDTO, type WorkItemStatus } from "../v2Contract.js";
import { statusLabel } from "./derive.js";
import { framesFromNodes } from "./frames.js";
import { createStickyNoteItem, isStickyCard, isStickyColor, parseStickyNotes, serializeStickyNotes } from "./stickyNotes.js";
import { CARD_COLORS, isCardColor } from "./cardColors.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { useLlmStore, type LlmProfile } from "../../store/llm.js";
import type { CapsuleMessage, CapsuleReceiptItem } from "../../store/agentCapsule.js";

export const CAPSULE_MODEL_AGENT_ID = "heming.capsule";

export interface BoardHealthReport {
  summary: string;
  issues: Array<{ label: string; nodeId?: string; detail: string }>;
}

export function resolveCapsuleProfile(): LlmProfile | null {
  const state = useLlmStore.getState();
  const boundId = state.bindings[CAPSULE_MODEL_AGENT_ID];
  const matched = boundId ? state.profiles.find((p) => p.id === boundId) : undefined;
  const profile = matched ?? state.profiles[0];
  if (!profile || !profile.baseUrl) return null;
  return profile;
}

export function diagnoseBoard(
  nodes: readonly BlueprintNodeDTO[],
  wires: readonly BlueprintWireDTO[],
): BoardHealthReport {
  if (nodes.length === 0) {
    return { summary: "画桌还是空的，右键空白处或直接告诉我你想建什么卡片。", issues: [] };
  }

  const connectedIds = new Set<string>();
  for (const w of wires) {
    connectedIds.add(w.fromNode);
    connectedIds.add(w.toNode);
  }

  const issues: BoardHealthReport["issues"] = [];
  const orphans = nodes.filter((n) => nodes.length > 1 && !isStickyCard(n) && !connectedIds.has(n.id));
  const blocked = nodes.filter((n) => n.status === "blocked" || n.status === "changes_needed");
  const unclaimed = nodes.filter((n) => !isStickyCard(n) && !n.ownerId && (!n.ownerName || n.ownerName === "待认领"));
  const now = Date.now();
  const overdue = nodes.filter((n) => {
    if (!n.dueLabel || n.status === "accepted") return false;
    const t = Date.parse(n.dueLabel.replace(" ", "T"));
    return !Number.isNaN(t) && t < now;
  });

  for (const n of blocked) {
    issues.push({ label: `阻塞 · ${n.code}`, nodeId: n.id, detail: `${n.title}（${statusLabel(n.status) ?? "阻塞"}）` });
  }
  for (const n of overdue) {
    issues.push({ label: `已逾期 · ${n.code}`, nodeId: n.id, detail: `${n.title}（截止 ${n.dueLabel}）` });
  }
  for (const n of orphans.slice(0, 5)) {
    issues.push({ label: `孤立卡 · ${n.code}`, nodeId: n.id, detail: `${n.title} 尚未接入上下游连线` });
  }
  if (unclaimed.length > 0) {
    issues.push({
      label: `${unclaimed.length} 张待认领`,
      nodeId: unclaimed[0]?.id,
      detail: unclaimed.slice(0, 3).map((n) => n.code).join("、") + (unclaimed.length > 3 ? " 等" : ""),
    });
  }

  const doneCount = nodes.filter((n) => n.status === "accepted").length;
  const summary =
    issues.length === 0
      ? `画桌健康：共 ${nodes.length} 张卡、${wires.length} 条线，已完成 ${doneCount} 张，无阻塞或孤立风险。`
      : `体检完成：共 ${nodes.length} 张卡（已完成 ${doneCount}），发现 ${issues.length} 项待关注。`;

  return { summary, issues };
}

interface GatewayToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

interface GatewayChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: GatewayToolCall[];
  tool_call_id?: string;
}

const BLUEPRINT_TOOLS = [
  {
    type: "function",
    function: {
      name: "create_cards",
      description: "在画桌上创建一张或多张万能卡、便签卡、待办卡或资料卡，并可选连线到已有卡片。",
      parameters: {
        type: "object",
        properties: {
          cards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                cardType: { type: "string", enum: ["universal", "sticky", "todo", "resource"], description: "卡片类型：universal 万能卡、sticky 便签、todo 待办、resource 资料" },
                title: { type: "string", description: "卡片标题、便签内容或待办内容" },
                summary: { type: "string", description: "可选摘要" },
                stickyColor: { type: "string", enum: ["butter", "peach", "mint", "sky", "lilac"] },
                cardColor: { type: "string", enum: CARD_COLORS.map((color) => color.id), description: "万能卡或待办卡颜色" },
                status: { type: "string", enum: ["todo", "in_progress", "in_review", "accepted", "blocked", "changes_needed"] },
                ownerName: { type: "string" },
                dueLabel: { type: "string" },
                connectFromCode: { type: "string", description: "可选上游卡片编号（如 W-01）" },
              },
              required: ["title"],
            },
          },
        },
        required: ["cards"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_cards",
      description: "按卡片编号（code）或 ID 更新卡片的标题、摘要、状态、负责人、截止时间、位置或便签颜色。可一次批量更新多张卡。",
      parameters: {
        type: "object",
        properties: {
          updates: {
            type: "array",
            items: {
              type: "object",
              properties: {
                code: { type: "string", description: "卡片编号如 W-01 或 ID" },
                title: { type: "string" },
                summary: { type: "string" },
                status: { type: "string", enum: ["todo", "in_progress", "in_review", "accepted", "blocked", "changes_needed"] },
                ownerName: { type: "string" },
                dueLabel: { type: "string" },
                x: { type: "number", description: "画桌世界坐标 X" },
                y: { type: "number", description: "画桌世界坐标 Y" },
                stickyColor: { type: "string", enum: ["butter", "peach", "mint", "sky", "lilac"], description: "便签卡颜色" },
                cardColor: { type: "string", enum: CARD_COLORS.map((color) => color.id), description: "万能卡或待办卡颜色" },
              },
              required: ["code"],
            },
          },
        },
        required: ["updates"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_cards",
      description: "删除指定编号（code）或 ID 的卡片。",
      parameters: {
        type: "object",
        properties: {
          codes: { type: "array", items: { type: "string" } },
        },
        required: ["codes"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "connect_cards",
      description: "在卡片之间建立连线。",
      parameters: {
        type: "object",
        properties: {
          edges: {
            type: "array",
            items: {
              type: "object",
              properties: {
                fromCode: { type: "string" },
                toCode: { type: "string" },
                label: { type: "string" },
              },
              required: ["fromCode", "toCode"],
            },
          },
        },
        required: ["edges"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "disconnect_wire",
      description: "断开两张卡片之间的连线，或断开某张卡片的全部连线。",
      parameters: {
        type: "object",
        properties: {
          fromCode: { type: "string" },
          toCode: { type: "string" },
          nodeCode: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "attach_sticky_note",
      description: "给指定万能卡贴上一张便签，或更新、移除其已有便签。",
      parameters: {
        type: "object",
        properties: {
          cardCode: { type: "string", description: "目标万能卡编号或 ID" },
          text: { type: "string", description: "便签内容" },
          color: { type: "string", enum: ["butter", "peach", "mint", "sky", "lilac"] },
          action: { type: "string", enum: ["add", "remove", "update"], description: "默认 add；update 需要 noteId" },
          noteId: { type: "string", description: "更新或移除时指定便签 ID；移除省略时移除最近一张" },
        },
        required: ["cardCode"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "group_cards",
      description: "将多张卡片归入一个命名分组框。",
      parameters: {
        type: "object",
        properties: {
          codes: { type: "array", items: { type: "string" } },
          title: { type: "string" },
        },
        required: ["codes"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "layout_board",
      description: "自动整理并重新排布当前画桌上的卡片位置，避免重叠。",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "diagnose_board",
      description: "检查画桌上的孤立卡、阻塞卡、逾期卡与待认领卡。",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "focus_card",
      description: "选中并聚焦视角到指定卡片，可选打开详单。",
      parameters: {
        type: "object",
        properties: {
          code: { type: "string" },
          openDossier: { type: "boolean" },
        },
        required: ["code"],
      },
    },
  },
] as const;

let receiptSeq = 0;
function nextReceiptId(): string {
  receiptSeq += 1;
  return `rcp-${Date.now().toString(36)}-${receiptSeq.toString(36)}`;
}

function findNodeByRef(nodes: readonly BlueprintNodeDTO[], ref: string): BlueprintNodeDTO | undefined {
  const key = ref.trim();
  if (!key) return undefined;
  const normalized = key.replace(/^#/, "").toLowerCase();
  return (
    nodes.find((n) => n.id === key) ??
    nodes.find((n) => n.code.replace(/^#/, "").toLowerCase() === normalized) ??
    nodes.find((n) => n.title.toLowerCase() === normalized)
  );
}

function findFreeSpot(nodes: readonly BlueprintNodeDTO[], indexOffset = 0): { x: number; y: number } {
  const count = nodes.length + indexOffset;
  return {
    x: 160 + (count % 4) * 310,
    y: 140 + Math.floor(count / 4) * 240,
  };
}

async function executeToolCall(
  name: string,
  rawArgs: string,
  receipts: CapsuleReceiptItem[],
  onStep?: (step: string) => void,
): Promise<string> {
  let args: Record<string, unknown> = {};
  try {
    args = rawArgs ? (JSON.parse(rawArgs) as Record<string, unknown>) : {};
  } catch {
    return JSON.stringify({ ok: false, error: "参数 JSON 解析失败" });
  }

  const store = useBlueprintStore.getState();

  if (name === "create_cards") {
    const cards = Array.isArray(args.cards) ? args.cards : [];
    const created: Array<{ id: string; code: string; title: string }> = [];
    for (let i = 0; i < cards.length; i += 1) {
      const item = cards[i] as Record<string, unknown>;
      const title = typeof item.title === "string" && item.title.trim() ? item.title.trim() : "新工作卡";
      const isSticky = item.cardType === "sticky";
      const isTodo = item.cardType === "todo";
      const isResource = item.cardType === "resource";
      onStep?.(`正在创建「${title}」…`);
      const currentNodes = useBlueprintStore.getState().nodes;
      const upstream = typeof item.connectFromCode === "string"
        ? findNodeByRef(currentNodes, item.connectFromCode)
        : undefined;
      const spot = upstream
        ? { x: Math.round(upstream.x + 320), y: Math.round(upstream.y + i * 140) }
        : findFreeSpot(currentNodes, 0);
      const member = typeof item.ownerName === "string"
        ? store.members.find((m) => m.displayName.includes(item.ownerName as string) || m.userId === item.ownerName)
        : undefined;
      const meta: Record<string, string | number | boolean> | undefined = isSticky
        ? { cardType: "sticky", stickyColor: isStickyColor(item.stickyColor) ? item.stickyColor : "butter" }
        : isTodo
          ? { cardType: "todo", ...(isCardColor(item.cardColor) ? { cardColor: item.cardColor } : {}) }
          : isResource
            ? { cardType: "resource" }
            : (isCardColor(item.cardColor) ? { cardColor: item.cardColor } : undefined);
      const node = await store.createNode({
        kind: "work",
        title: isSticky ? "便签" : title,
        summary: isSticky ? title : (typeof item.summary === "string" ? item.summary.trim() : ""),
        x: spot.x,
        y: spot.y,
        ...(typeof item.status === "string" ? { status: item.status as WorkItemStatus } : {}),
        ...(member ? { ownerId: member.userId, ownerName: member.displayName } : {}),
        ...(typeof item.dueLabel === "string" && item.dueLabel.trim() ? { dueLabel: item.dueLabel.trim() } : {}),
        ...(meta ? { meta } : {}),
      });
      if (!node) continue;
      if (upstream && !isSticky) {
        const out = PIN_SLOTS[upstream.kind].find((p) => p.dir === "out");
        const input = PIN_SLOTS.work.find((p) => p.dir === "in" && p.type === out?.type);
        if (out && input) {
          await store.connect({
            fromNode: upstream.id,
            fromPin: out.id,
            toNode: node.id,
            toPin: input.id,
            type: out.type,
            meta: { fromSide: "right", toSide: "left" },
          });
        }
      }
      created.push({ id: node.id, code: node.code, title: isSticky ? title : node.title });
      receipts.push({
        id: nextReceiptId(),
        label: isSticky ? `新建便签 ${node.code}` : isTodo ? `新建待办 ${node.code}` : isResource ? `新建资料卡 ${node.code}` : `新建卡 ${node.code}`,
        detail: isSticky ? title : node.title,
        nodeId: node.id,
        undoToken: node.id,
      });
    }
    return JSON.stringify({ ok: true, created });
  }

  if (name === "update_cards") {
    const updates = Array.isArray(args.updates) ? args.updates : [];
    const updated: string[] = [];
    for (const raw of updates) {
      const item = raw as Record<string, unknown>;
      const code = typeof item.code === "string" ? item.code : "";
      const node = findNodeByRef(useBlueprintStore.getState().nodes, code);
      if (!node) continue;
      onStep?.(`正在更新 ${node.code}…`);
      const patch: Record<string, unknown> = {};
      if (typeof item.title === "string") patch.title = item.title;
      if (typeof item.summary === "string") patch.summary = item.summary;
      if (typeof item.status === "string") patch.status = item.status;
      if (typeof item.dueLabel === "string") patch.dueLabel = item.dueLabel;
      if (typeof item.x === "number" && Number.isFinite(item.x)) patch.x = item.x;
      if (typeof item.y === "number" && Number.isFinite(item.y)) patch.y = item.y;
      if (isStickyCard(node) && isStickyColor(item.stickyColor)) {
        patch.meta = { ...(node.meta ?? {}), cardType: "sticky", stickyColor: item.stickyColor };
      }
      else if (isCardColor(item.cardColor) && node.meta?.cardType !== "resource") {
        patch.meta = { ...(node.meta ?? {}), cardColor: item.cardColor };
      }
      if (typeof item.ownerName === "string") {
        const member = store.members.find((m) => m.displayName.includes(item.ownerName as string) || m.userId === item.ownerName);
        if (member) {
          patch.ownerId = member.userId;
          patch.ownerName = member.displayName;
        } else {
          patch.ownerName = item.ownerName;
        }
      }
      if (Object.keys(patch).length > 0 && await store.updateNode(node.id, patch)) {
        updated.push(node.code);
        receipts.push({
          id: nextReceiptId(),
          label: `已更新 ${node.code}`,
          detail: typeof patch.title === "string" ? patch.title : node.title,
          nodeId: node.id,
        });
      }
    }
    return JSON.stringify({ ok: true, updated });
  }

  if (name === "delete_cards") {
    const codes = Array.isArray(args.codes) ? args.codes : [];
    const deleted: string[] = [];
    for (const ref of codes) {
      if (typeof ref !== "string") continue;
      const node = findNodeByRef(useBlueprintStore.getState().nodes, ref);
      if (!node) continue;
      onStep?.(`正在删除 ${node.code}…`);
      await store.deleteNode(node.id);
      {
        deleted.push(node.code);
        receipts.push({ id: nextReceiptId(), label: `已删除 ${node.code}`, detail: node.title });
      }
    }
    return JSON.stringify({ ok: true, deleted });
  }

  if (name === "connect_cards") {
    const edges = Array.isArray(args.edges) ? args.edges : [];
    const connected: Array<{ from: string; to: string }> = [];
    const currentNodes = useBlueprintStore.getState().nodes;
    for (const raw of edges) {
      const edge = raw as Record<string, unknown>;
      const from = typeof edge.fromCode === "string" ? findNodeByRef(currentNodes, edge.fromCode) : undefined;
      const to = typeof edge.toCode === "string" ? findNodeByRef(currentNodes, edge.toCode) : undefined;
      if (!from || !to || from.id === to.id) continue;
      const out = PIN_SLOTS[from.kind].find((p) => p.dir === "out");
      const input = PIN_SLOTS[to.kind].find((p) => p.dir === "in" && p.type === out?.type);
      if (!out || !input) continue;
      onStep?.(`正在连线 ${from.code} → ${to.code}…`);
      const res = await store.connect({
        fromNode: from.id,
        fromPin: out.id,
        toNode: to.id,
        toPin: input.id,
        type: out.type,
        ...(typeof edge.label === "string" && edge.label.trim() ? { label: edge.label.trim() } : {}),
        meta: { fromSide: "right", toSide: "left" },
      });
      if (res.ok) {
        connected.push({ from: from.code, to: to.code });
        receipts.push({
          id: nextReceiptId(),
          label: `已连线 ${from.code} → ${to.code}`,
          detail: typeof edge.label === "string" ? edge.label : `${from.title} → ${to.title}`,
          nodeId: to.id,
        });
      }
    }
    return JSON.stringify({ ok: true, connected });
  }

  if (name === "disconnect_wire") {
    const state = useBlueprintStore.getState();
    const nodeCode = typeof args.nodeCode === "string" ? args.nodeCode : "";
    if (nodeCode) {
      const target = findNodeByRef(state.nodes, nodeCode);
      if (!target) return JSON.stringify({ ok: false, error: "未找到卡片" });
      await store.disconnectAll(target.id);
      return JSON.stringify({ ok: true, disconnectedAllFor: target.code });
    }
    const from = typeof args.fromCode === "string" ? findNodeByRef(state.nodes, args.fromCode) : undefined;
    const to = typeof args.toCode === "string" ? findNodeByRef(state.nodes, args.toCode) : undefined;
    if (!from || !to) return JSON.stringify({ ok: false, error: "未找到起止卡片" });
    const wire = state.wires.find((w) => w.fromNode === from.id && w.toNode === to.id);
    if (!wire) return JSON.stringify({ ok: false, error: "两张卡之间没有连线" });
    await store.disconnect(wire.id);
    return JSON.stringify({ ok: true, disconnected: `${from.code} -> ${to.code}` });
  }

  if (name === "attach_sticky_note") {
    const cardCode = typeof args.cardCode === "string" ? args.cardCode : "";
    const target = findNodeByRef(useBlueprintStore.getState().nodes, cardCode);
    if (!target) return JSON.stringify({ ok: false, error: `未找到卡片 ${cardCode}` });
    const existing = parseStickyNotes(target.meta);
    const action = args.action === "remove" || args.action === "update" ? args.action : "add";

    if (action === "remove") {
      const noteId = typeof args.noteId === "string" ? args.noteId : "";
      const next = noteId ? existing.filter((n) => n.id !== noteId) : existing.slice(1);
      if (noteId && next.length === existing.length) {
        return JSON.stringify({ ok: false, error: `未找到便签 ${noteId}` });
      }
      const ok = await store.updateNode(target.id, {
        meta: { ...(target.meta ?? {}), stickyNotesJson: serializeStickyNotes(next) },
      });
      if (ok) {
        receipts.push({
          id: nextReceiptId(),
          label: `已移除 ${target.code} 的便签`,
          detail: `剩余 ${next.length} 张`,
          nodeId: target.id,
        });
      }
      return JSON.stringify({ ok, remaining: next.length });
    }

    if (action === "update") {
      const noteId = typeof args.noteId === "string" ? args.noteId : "";
      const index = existing.findIndex((note) => note.id === noteId);
      if (index < 0) return JSON.stringify({ ok: false, error: `未找到便签 ${noteId}` });
      const text = typeof args.text === "string" ? args.text.trim() : existing[index].text;
      if (!text) return JSON.stringify({ ok: false, error: "便签内容不能为空" });
      const color = isStickyColor(args.color) ? args.color : existing[index].color;
      const next = existing.map((note, i) => (i === index ? { ...note, text, color } : note));
      onStep?.(`正在更新 ${target.code} 的便签…`);
      const ok = await store.updateNode(target.id, {
        meta: { ...(target.meta ?? {}), stickyNotesJson: serializeStickyNotes(next) },
      });
      if (ok) {
        receipts.push({
          id: nextReceiptId(),
          label: `已更新便签到 ${target.code}`,
          detail: text,
          nodeId: target.id,
        });
      }
      return JSON.stringify({ ok, cardCode: target.code, noteId });
    }

    const text = typeof args.text === "string" ? args.text.trim() : "";
    if (!text) return JSON.stringify({ ok: false, error: "便签内容不能为空" });
    const color = isStickyColor(args.color) ? args.color : "butter";
    const note = createStickyNoteItem(text, color);
    const next = [note, ...existing];
    onStep?.(`正在为 ${target.code} 贴上便签…`);
    const ok = await store.updateNode(target.id, {
      meta: { ...(target.meta ?? {}), stickyNotesJson: serializeStickyNotes(next) },
    });
    if (ok) {
      receipts.push({
        id: nextReceiptId(),
        label: `已贴便签到 ${target.code}`,
        detail: text,
        nodeId: target.id,
      });
    }
    return JSON.stringify({ ok, cardCode: target.code, noteId: note.id });
  }

  if (name === "group_cards") {
    const codes = Array.isArray(args.codes) ? args.codes : [];
    const currentNodes = useBlueprintStore.getState().nodes;
    const ids = codes
      .filter((c): c is string => typeof c === "string")
      .map((c) => findNodeByRef(currentNodes, c)?.id)
      .filter((id): id is string => Boolean(id));
    if (ids.length < 2) return JSON.stringify({ ok: false, error: "成组至少需要 2 张卡片" });
    store.selectMany(ids);
    const title = typeof args.title === "string" && args.title.trim() ? args.title.trim() : undefined;
    const ok = await store.groupSelectedNodes(title);
    if (ok) {
      receipts.push({
        id: nextReceiptId(),
        label: title ? `已成组「${title}」` : "已成组",
        detail: `${ids.length} 张卡片`,
        nodeId: ids[0],
      });
    }
    return JSON.stringify({ ok, count: ids.length });
  }

  if (name === "layout_board") {
    const snapshot = [...useBlueprintStore.getState().nodes];
    onStep?.("正在整理画桌布局…");
    for (let index = 0; index < snapshot.length; index += 1) {
      const node = snapshot[index];
      if (!node) continue;
      await store.updateNode(node.id, {
        x: 120 + (index % 4) * 310,
        y: 120 + Math.floor(index / 4) * 250,
      });
    }
    return JSON.stringify({ ok: true, count: snapshot.length });
  }

  if (name === "diagnose_board") {
    const state = useBlueprintStore.getState();
    const report = diagnoseBoard(state.nodes, state.wires);
    for (const issue of report.issues.slice(0, 6)) {
      receipts.push({
        id: nextReceiptId(),
        label: issue.label,
        detail: issue.detail,
        ...(issue.nodeId ? { nodeId: issue.nodeId } : {}),
      });
    }
    return JSON.stringify(report);
  }

  if (name === "focus_card") {
    const code = typeof args.code === "string" ? args.code : "";
    const target = findNodeByRef(useBlueprintStore.getState().nodes, code);
    if (!target) return JSON.stringify({ ok: false, error: `未找到卡片 ${code}` });
    store.select(target.id);
    store.requestFocusNode(target.id);
    if (args.openDossier) store.openDossier(target.id);
    receipts.push({ id: nextReceiptId(), label: `定位 ${target.code}`, detail: target.title, nodeId: target.id });
    return JSON.stringify({ ok: true, code: target.code });
  }

  return JSON.stringify({ ok: false, error: `未知工具 ${name}` });
}

export async function runBlueprintAgent(
  prompt: string,
  options: {
    selectedNodes?: readonly BlueprintNodeDTO[];
    history?: readonly CapsuleMessage[];
    signal?: AbortSignal;
    onStep?: (step: string) => void;
  } = {},
): Promise<{ text: string; receipts: CapsuleReceiptItem[]; hasModel: boolean }> {
  const profile = resolveCapsuleProfile();
  const state = useBlueprintStore.getState();

  if (!profile) {
    const health = diagnoseBoard(state.nodes, state.wires);
    return {
      text: `${health.summary}\n当前尚未连接可用模型，请先在下方胶囊的模型选择器中选择或配置模型，之后即可直接通过自然语言建卡、改卡、连线、贴便签或整理画桌。`,
      receipts: health.issues.slice(0, 4).map((issue) => ({
        id: nextReceiptId(),
        label: issue.label,
        detail: issue.detail,
        ...(issue.nodeId ? { nodeId: issue.nodeId } : {}),
      })),
      hasModel: false,
    };
  }

  const frames = framesFromNodes(state.nodes);
  const frameByNode = new Map<string, string>();
  for (const frame of frames) {
    for (const id of frame.nodeIds) frameByNode.set(id, frame.title);
  }

  const nodeLines = state.nodes.slice(0, 60).map((n) => {
    const stickies = parseStickyNotes(n.meta);
    const frameTitle = frameByNode.get(n.id);
    const cardType = isStickyCard(n) ? "便签卡" : "万能卡";
    return `- ${n.code} (${cardType})「${n.title}」状态:${statusLabel(n.status) ?? "待办"} 负责人:${n.ownerName || "待认领"}${n.dueLabel ? ` 截止:${n.dueLabel}` : ""}${frameTitle ? ` 分组:${frameTitle}` : ""}${stickies.length ? ` 附着便签:${stickies.length}张` : ""}${n.summary ? ` 摘要:${n.summary.slice(0, 60)}` : ""}`;
  });

  const codeById = new Map(state.nodes.map((n) => [n.id, n.code]));
  const wireLines = state.wires.slice(0, 60).map((w) => {
    return `- ${codeById.get(w.fromNode) ?? w.fromNode} -> ${codeById.get(w.toNode) ?? w.toNode}${w.meta?.label ? ` (${w.meta.label})` : ""}`;
  });

  const selectedList = options.selectedNodes ?? [];
  const selectedText = selectedList.length > 0
    ? selectedList.map((n) => `${n.code}「${n.title}」`).join("、")
    : "无";

  const memberText = state.members.length > 0
    ? state.members.map((m) => m.displayName).join("、")
    : "无";

  const systemPrompt = [
    "你是「和鸣」画桌智能体，拥有直接创建、编辑、删除、连线、贴便签、建待办、建资料卡、分组、整理和体检卡片的工具能力。",
    "当用户要求对画桌或卡片进行任何操作时，请直接调用对应工具完成操作，然后再用简洁中文总结实际完成的结果。",
    "用户会用自然语言描述目标；不要要求用户记忆命令，直接调用工具完成，再用一句话回报实际结果。",
    "",
    `当前画桌共 ${state.nodes.length} 张卡、${state.wires.length} 条连线。`,
    `团队成员：${memberText}`,
    `当前选中/绑定上下文：${selectedText}`,
    "卡片列表：",
    nodeLines.join("\n") || "（空画桌）",
    "连线列表：",
    wireLines.join("\n") || "（无连线）",
  ].join("\n");

  const recentMessages: GatewayChatMessage[] = (options.history ?? [])
    .slice(-6)
    .map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.text,
    }));

  const messages: GatewayChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...recentMessages,
    { role: "user", content: prompt },
  ];

  const base = profile.baseUrl!.replace(/\/+$/, "");
  const url = base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
  const receipts: CapsuleReceiptItem[] = [];

  for (let round = 0; round < 4; round += 1) {
    if (options.signal?.aborted) break;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(profile.apiKey ? { Authorization: `Bearer ${profile.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: profile.model,
          temperature: 0.25,
          max_tokens: 1000,
          messages,
          tools: BLUEPRINT_TOOLS,
          tool_choice: "auto",
        }),
        signal: options.signal,
      });
    } catch {
      return {
        text: "API 设置连接失败，请检查模型配置或网络后重试。",
        receipts,
        hasModel: true,
      };
    }

    if (!res.ok) {
      return {
        text: `模型请求返回错误（${res.status}），可在胶囊模型选择器中切换其他模型重试。`,
        receipts,
        hasModel: true,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: GatewayToolCall[];
        };
      }>;
    };

    const msg = data.choices?.[0]?.message;
    if (!msg) break;

    const toolCalls = msg.tool_calls;
    if (!toolCalls || toolCalls.length === 0) {
      const content = msg.content?.trim();
      return {
        text: content || (receipts.length > 0 ? "已完成画桌操作。" : "已处理。"),
        receipts,
        hasModel: true,
      };
    }

    messages.push({
      role: "assistant",
      content: msg.content ?? null,
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      if (options.signal?.aborted) break;
      const result = await executeToolCall(tc.function.name, tc.function.arguments, receipts, options.onStep);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: result,
      });
    }
  }

  return {
    text: receipts.length > 0 ? `已完成 ${receipts.length} 项画桌操作。` : "已处理完成。",
    receipts,
    hasModel: true,
  };
}
