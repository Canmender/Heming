import { create } from "zustand";

export interface CapsuleReceiptItem {
  id: string;
  label: string;
  detail?: string;
  nodeId?: string;
  undoToken?: string;
}

export interface CapsuleMessage {
  id: string;
  role: "user" | "heming";
  text: string;
  receipts?: CapsuleReceiptItem[];
}

interface CapsuleToast {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AgentCapsuleState {
  sheetOpen: boolean;
  working: boolean;
  workingStep: string;
  pinnedNodeId: string | null;
  dropHoverNodeId: string | null;
  focusRequest: number;
  messages: CapsuleMessage[];
  toast: CapsuleToast | null;

  setSheetOpen: (open: boolean) => void;
  setWorking: (working: boolean, step?: string) => void;
  setPinnedNodeId: (nodeId: string | null) => void;
  setDropHoverNodeId: (nodeId: string | null) => void;
  requestFocus: () => void;
  pushMessage: (message: CapsuleMessage) => void;
  clearMessages: () => void;
  showToast: (toast: CapsuleToast | null) => void;
  resetForTests: () => void;
}

export const useAgentCapsuleStore = create<AgentCapsuleState>()((set) => ({
  sheetOpen: false,
  working: false,
  workingStep: "",
  pinnedNodeId: null,
  dropHoverNodeId: null,
  focusRequest: 0,
  messages: [],
  toast: null,

  setSheetOpen: (sheetOpen) => set({ sheetOpen }),
  setWorking: (working, step = "") => set({ working, workingStep: step }),
  setPinnedNodeId: (pinnedNodeId) => set({ pinnedNodeId }),
  setDropHoverNodeId: (dropHoverNodeId) => set({ dropHoverNodeId }),
  requestFocus: () => set((state) => ({ focusRequest: state.focusRequest + 1 })),
  pushMessage: (message) => set((state) => ({ messages: [...state.messages, message].slice(-20) })),
  clearMessages: () => set({ messages: [] }),
  showToast: (toast) => set({ toast }),
  resetForTests: () =>
    set({
      sheetOpen: false,
      working: false,
      workingStep: "",
      pinnedNodeId: null,
      dropHoverNodeId: null,
      focusRequest: 0,
      messages: [],
      toast: null,
    }),
}));

/** 画桌拖卡投喂：胶囊外扩热区，不靠 DnD 库。 */
export function isOverAgentCapsuleDropzone(x: number, y: number): boolean {
  const dropzone = document.querySelector<HTMLElement>("[data-agent-capsule-dropzone='true']");
  if (!dropzone) return false;
  const rect = dropzone.getBoundingClientRect();
  return (
    x >= rect.left - 36 &&
    x <= rect.right + 36 &&
    y >= rect.top - 40 &&
    y <= rect.bottom + 24
  );
}
