/**
 * 多空间（个人空间 + 多团队）× 多看板 + 底部智能体胶囊 状态中枢示例。
 *
 * 落地目标：
 * - 空间/看板部分可并入 `packages/web/src/store/blueprint.ts` 或独立为 `store/workspace.ts`
 * - 底部胶囊部分落地为 `packages/web/src/store/agentCapsule.ts`
 *
 * 纪律：纯联网团队模式，不包含任何本地工作台 / 硬编码演示卡片。
 */
import { create } from "zustand";

/* ── 共享领域类型（落地到 packages/shared） ───────────────────────────── */

export type SpaceKind = "personal" | "team";
export type SpaceAccent = "sage" | "cinnabar" | "amber" | "slate";

export interface BoardPreviewNode {
  x: number;
  y: number;
  status: "todo" | "doing" | "done" | "blocked";
}

export interface BoardSummaryDTO {
  id: string;
  spaceId: string;
  name: string;
  nodeCount: number;
  wireCount: number;
  updatedAt: number;
  previewNodes: BoardPreviewNode[];
}

export interface SpaceDTO {
  id: string;
  kind: SpaceKind;
  name: string;
  accent: SpaceAccent;
  memberCount: number;
  onlineCount: number;
  pendingSeals: number;
  boards: BoardSummaryDTO[];
}

/* ── 空间与多看板 Store ──────────────────────────────────────────────── */

interface WorkspaceStoreState {
  loading: boolean;
  spaces: SpaceDTO[];
  activeSpaceId: string | null;
  activeBoardId: string | null;
  switcherOpen: boolean;
  exposeOpen: boolean;

  fetchSpaces: (apiBase?: string) => Promise<void>;
  switchBoard: (spaceId: string, boardId: string) => Promise<void>;
  createBoard: (spaceId: string, name: string) => Promise<BoardSummaryDTO | null>;
  createTeam: (name: string, accent?: SpaceAccent) => Promise<SpaceDTO | null>;
  setSwitcherOpen: (open: boolean) => void;
  setExposeOpen: (open: boolean) => void;
}

export const useWorkspaceStore = create<WorkspaceStoreState>((set, get) => ({
  loading: false,
  spaces: [],
  activeSpaceId: null,
  activeBoardId: null,
  switcherOpen: false,
  exposeOpen: false,

  fetchSpaces: async (apiBase = "") => {
    set({ loading: true });
    try {
      const res = await fetch(`${apiBase}/api/v2/spaces`, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        spaces: SpaceDTO[];
        activeSpaceId?: string;
        activeBoardId?: string;
      };
      const firstSpace = data.spaces[0] ?? null;
      const activeSpaceId = data.activeSpaceId ?? firstSpace?.id ?? null;
      const space = data.spaces.find((s) => s.id === activeSpaceId) ?? firstSpace;
      const activeBoardId = data.activeBoardId ?? space?.boards[0]?.id ?? null;
      set({ spaces: data.spaces, activeSpaceId, activeBoardId, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  switchBoard: async (spaceId, boardId) => {
    set({
      activeSpaceId: spaceId,
      activeBoardId: boardId,
      switcherOpen: false,
      exposeOpen: false,
    });
    // 落地时在此联动加载蓝图快照：
    // await useBlueprintStore.getState().loadBoardSnapshot(boardId);
  },

  createBoard: async (spaceId, rawName) => {
    const name = rawName.trim();
    if (!name) return null;
    const res = await fetch(`/api/v2/spaces/${encodeURIComponent(spaceId)}/boards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return null;
    const board = (await res.json()) as BoardSummaryDTO;
    set((s) => ({
      spaces: s.spaces.map((sp) =>
        sp.id === spaceId ? { ...sp, boards: [...sp.boards, board] } : sp,
      ),
    }));
    await get().switchBoard(spaceId, board.id);
    return board;
  },

  createTeam: async (rawName, accent = "cinnabar") => {
    const name = rawName.trim();
    if (!name) return null;
    const res = await fetch("/api/v2/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, accent }),
    });
    if (!res.ok) return null;
    const team = (await res.json()) as SpaceDTO;
    set((s) => ({ spaces: [...s.spaces, team] }));
    if (team.boards[0]) {
      await get().switchBoard(team.id, team.boards[0].id);
    }
    return team;
  },

  setSwitcherOpen: (open) => set({ switcherOpen: open, ...(open ? { exposeOpen: false } : {}) }),
  setExposeOpen: (open) => set({ exposeOpen: open, ...(open ? { switcherOpen: false } : {}) }),
}));

/* ── 底部智能体胶囊 Store ────────────────────────────────────────────── */

export interface CapsuleReceiptItem {
  nodeId: string;
  code: string;
  title: string;
}

export interface CapsuleMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  contextCode?: string;
  receipts?: CapsuleReceiptItem[];
  undoToken?: string;
  undone?: boolean;
}

export interface CapsuleToast {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AgentCapsuleState {
  sheetOpen: boolean;
  working: boolean;
  workingStep: string;
  /** 用户通过「拖卡投喂」显式锁定的节点，优先于画桌当前选中态。 */
  pinnedNodeId: string | null;
  /** 蓝图卡片拖拽经过胶囊磁吸热区时由画桌写入。 */
  dropHoverNodeId: string | null;
  messages: CapsuleMessage[];
  toast: CapsuleToast | null;

  setSheetOpen: (open: boolean) => void;
  setWorking: (working: boolean, step?: string) => void;
  setPinnedNodeId: (nodeId: string | null) => void;
  setDropHoverNodeId: (nodeId: string | null) => void;
  pushMessage: (msg: CapsuleMessage) => void;
  patchMessage: (id: string, patch: Partial<CapsuleMessage>) => void;
  clearMessages: () => void;
  showToast: (toast: CapsuleToast | null) => void;
}

export const useAgentCapsuleStore = create<AgentCapsuleState>((set) => ({
  sheetOpen: false,
  working: false,
  workingStep: "",
  pinnedNodeId: null,
  dropHoverNodeId: null,
  messages: [],
  toast: null,

  setSheetOpen: (open) => set({ sheetOpen: open }),
  setWorking: (working, step = "") => set({ working, workingStep: step }),
  setPinnedNodeId: (nodeId) => set({ pinnedNodeId: nodeId }),
  setDropHoverNodeId: (nodeId) => set({ dropHoverNodeId: nodeId }),
  pushMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  patchMessage: (id, patch) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    })),
  clearMessages: () => set({ messages: [], sheetOpen: false }),
  showToast: (toast) => set({ toast }),
}));
