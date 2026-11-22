/**
 * 本地单机模式（REQ-007）的共享基元。
 *
 * 桌面端没有团队账号时，用户可以选择「离线使用本地工作台」：这里给出一个受限的
 * 本机身份（id=local-guest），以及一组 `heming.localGuest.*` 命名空间下的
 * localStorage 读写。Phase-0 不引入 IndexedDB（REQ-018 的 idb.ts），只用本机
 * 同步存储，刷新后仍在。
 *
 * 设计约束：
 * - 这个模块**不 import 任何 store**（避免 auth/chat 循环依赖），只依赖 shared 类型。
 * - "是否处于单机模式" 由 `isLocalGuestActive()` 单点判定：identity 存在且没有
 *   真实 token。因此真实登录用户的路径永远不会被这里的数据影响。
 * - 进入单机模式的入口由 LoginPage 的 `isDesktop()` 守卫；本模块不做 UI 决策。
 */
import { SYSTEM_AGENT, type Conversation, type Message, type User, type Workspace } from "@heming/shared";

/** 受限的本机身份：满足 User 契约，额外带 localGuest 标记供全链路识别。 */
export type LocalGuestUser = User & { localGuest: true };

export const LOCAL_GUEST_ID = "local-guest";

/** 单例身份常量：不写进 schema，避免把单机模式泄漏到服务端契约里。 */
export const LOCAL_GUEST_USER: LocalGuestUser = {
  id: LOCAL_GUEST_ID,
  username: LOCAL_GUEST_ID,
  displayName: "本地用户",
  localGuest: true,
};

export function isLocalGuest(user: User | null | undefined): user is LocalGuestUser {
  return !!user && (user as Partial<LocalGuestUser>).localGuest === true;
}

/** 仅有本地桌面壳（Electron）才有 heming 注入；浏览器里不显示单机入口。 */
export function isDesktop(): boolean {
  return typeof window !== "undefined" && !!(window as Window & { heming?: unknown }).heming;
}

const PREFIX = "heming.localGuest.";
const KEY_IDENTITY = `${PREFIX}identity`;
const KEY_WORKSPACES = `${PREFIX}workspaces`;
const KEY_CONVERSATIONS = `${PREFIX}conversations`;
const messagesKey = (convId: string): string => `${PREFIX}messages.${convId}`;

/** token 的 key 与 lib/api.ts 保持一致（import api.js 会把整个网络层拉进来，故直接读字符串）。 */
const KEY_REAL_TOKEN = "heming.token";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: T): T {
  const s = storage();
  if (!s) return fallback;
  try {
    const raw = s.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(key, JSON.stringify(value));
  } catch {
    /* 隐私模式/配额满：单机数据写不进去，但不应让界面崩掉 */
  }
}

export function removeKey(key: string): void {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(key);
  } catch {
    /* 同上 */
  }
}

// —— 身份 ——

export function readGuestIdentity(): LocalGuestUser | null {
  const value = readJson<LocalGuestUser | null>(KEY_IDENTITY, null);
  return isLocalGuest(value) ? value : null;
}

export function saveGuestIdentity(): void {
  writeJson(KEY_IDENTITY, LOCAL_GUEST_USER);
}

export function clearGuestIdentity(): void {
  removeKey(KEY_IDENTITY);
}

/** 是否应该走离线旁路：有本机身份且没有真实 token（双条件，fail-closed）。 */
export function isLocalGuestActive(): boolean {
  if (readGuestIdentity() === null) return false;
  try {
    return !window.localStorage.getItem(KEY_REAL_TOKEN);
  } catch {
    return false;
  }
}

// —— 工作区 ——

export function loadGuestWorkspaces(): Workspace[] {
  const list = readJson<Workspace[]>(KEY_WORKSPACES, []);
  return Array.isArray(list) ? list : [];
}

export function saveGuestWorkspaces(list: Workspace[]): void {
  writeJson(KEY_WORKSPACES, list);
}

// —— 会话 ——

export function loadGuestConversations(): Conversation[] {
  const list = readJson<Conversation[]>(KEY_CONVERSATIONS, []);
  return Array.isArray(list) ? list : [];
}

export function saveGuestConversations(list: Conversation[]): void {
  writeJson(KEY_CONVERSATIONS, list);
}

/** 造一段本机会话；字段与服务端口径一致（agent 恒为内置智能体）。 */
export function createGuestConversation(options: {
  fresh?: boolean;
  title?: string;
  workspace?: string;
  existing?: Conversation[];
}): Conversation {
  const { fresh, title, workspace, existing = [] } = options;
  if (!fresh && !title && !workspace) {
    const reusable = existing.find((c) => c.agent.id === SYSTEM_AGENT.id);
    if (reusable) return reusable;
  }
  return {
    type: "agent",
    id: crypto.randomUUID(),
    agent: SYSTEM_AGENT,
    unreadCount: 0,
    ...(title ? { title: title.slice(0, 80) } : {}),
    ...(workspace ? { workspace } : {}),
  };
}

// —— 消息 ——

export function loadGuestMessages(convId: string): Message[] {
  const list = readJson<Message[]>(messagesKey(convId), []);
  return Array.isArray(list) ? list : [];
}

/** 整段覆盖写入（与 store.setMessages 的合并语义配套，由调用方给出最终列表）。 */
export function saveGuestMessages(convId: string, messages: Message[]): void {
  writeJson(messagesKey(convId), messages);
}

export function removeGuestMessages(convId: string): void {
  removeKey(messagesKey(convId));
}
