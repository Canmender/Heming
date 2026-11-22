/**
 * REQ-024：ChatPage 主壳。实现按职责拆到 chat/ChatPageRuntime.tsx 与
 * chat/ChatPrimitives.tsx；这里只保留对外的组件入口和历史导出，
 * 让现有调用方 / 测试无需改 import 路径。
 */
import type { JSX } from "react";
import { ChatPageRuntime } from "./chat/ChatPageRuntime.js";

export { NO_E2E_NOTICE, HITL_APPROVAL_TIMEOUT_MS } from "./chat/ChatPageRuntime.js";
export { convLabel, clampComposerHeight, historyToolText, StreamTail } from "./chat/ChatPrimitives.js";

export function ChatPage({ hitlTimeoutMs }: { hitlTimeoutMs?: number } = {}): JSX.Element {
  return <ChatPageRuntime hitlTimeoutMs={hitlTimeoutMs} />;
}