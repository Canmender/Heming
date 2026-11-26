/**
 * 和鸣 2.0 HTTP 路由：好友、蓝图、雷达、工程约定、外部交付。
 *
 * 全部按 docs/v2/agent-a/CONTRACT.md 与 agent-b/CONTRACT.md 的 URL / 字段名 / 错误码实现；
 * 校验统一用共享的 strict schema，鉴权复用 v1 会话或 scoped PAT。
 */
import { createHash, createHmac } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { publishBroadcast } from "../events.js";
import { userIdFromToken } from "../auth.js";
import type { Store } from "../sqliteStore.js";
import {
  ConventionCreateBodySchema, ConventionReviewBodySchema,
  CreateNodeBodySchema, ExternalSubmitBodySchema, FriendRequestCreateBodySchema,
  FriendReviewBodySchema, HandoffBodySchema, InviteFriendBodySchema,
  MarginaliaInputSchema, PatchNodeBodySchema, PIN_SLOTS, RadarHeartbeatBodySchema,
  WireEndpointsSchema, WorkItemStatusSchema,
  type ConventionStatus, type ExternalTokenScope, type WsServerEvent,
} from "@heming/shared";
import {
  detectRadarConflicts, findNewlyUnblocked, memberLoads, nudgeAllowed,
  nudgeRetryAfterSec, nextConventionStatus, overloadWarning, pinCompatible, wouldCreateCycle,
  NUDGE_COOLDOWN_MS, RADAR_LEASE_TTL_MS,
} from "./coordination.js";
import type { MemberBrief, V2Store } from "./store.js";

export interface V2RouteOptions {
  store: Store;
  v2: V2Store;
  nowMs?: () => number;
}

const ps = (req: Request, key: string): string => String(req.params[key] ?? "");

const bearer = (req: Request): string => {
  const raw = req.header("authorization") ?? "";
  return raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
};

const invalid = (res: Response, error: unknown): void => {
  res.status(422).json({ error: "invalid_body", detail: String(error).slice(0, 500) });
};

type Handler = (req: Request, res: Response) => void | Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res)).catch(next);
};

/** 出站 Webhook（内存配置；进程重启后需重新配置，不存密钥到库）。 */
const webhooks = new Map<string, { url: string; secret: string; events: string[] }>();

export function createV2Router(opts: V2RouteOptions): Router {
  const { store, v2 } = opts;
  const router = Router();
  const nowMs = opts.nowMs ?? (() => Date.now());

  function authOnly(req: Request, res: Response, next: NextFunction): void {
    const uid = userIdFromToken(store, bearer(req));
    if (!uid) { res.status(401).json({ error: "unauthorized" }); return; }
    (req as Request & { userId: string }).userId = uid;
    next();
  }

  interface Ctx { teamId: string; uid: string; members: MemberBrief[]; isOwner: boolean }
  function ctx(req: Request, res: Response): Ctx | null {
    const uid = (req as Request & { userId?: string }).userId;
    if (!uid) { res.status(401).json({ error: "unauthorized" }); return null; }
    const teamId = ps(req, "id");
    const team = store.getWorkspaceTeam(teamId, uid);
    if (!team) { res.status(404).json({ error: "not_found" }); return null; }
    const members: MemberBrief[] = team.members.map((m) => ({
      userId: m.user.id, displayName: m.user.displayName, role: m.role,
    }));
    const me = members.find((m) => m.userId === uid);
    if (!me) { res.status(403).json({ error: "forbidden" }); return null; }
    return { teamId, uid, members, isOwner: me.role === "owner" };
  }

  function emit(c: Ctx, event: object, excludeUid?: string): void {
    publishBroadcast({
      userIds: c.members.filter((m) => m.userId !== excludeUid).map((m) => m.userId),
      event: event as unknown as WsServerEvent,
    });
  }

  function dispatch(c: Ctx, eventName: string, payload: object): void {
    const hook = webhooks.get(c.teamId);
    if (!hook || !hook.events.includes(eventName)) return;
    const body = JSON.stringify({ event: eventName, teamId: c.teamId, ...payload });
    const signature = createHmac("sha256", hook.secret).update(body).digest("hex");
    void fetch(hook.url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-heming-signature": `sha256=${signature}` },
      body,
    }).catch(() => { /* 出站通知失败不能影响交付本身 */ });
  }

  async function patAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    const found = v2.tokenBySecret(bearer(req));
    if (!found) { res.status(401).json({ error: "unauthorized" }); return; }
    (req as Request & { pat: { teamId: string; userId: string; scopes: ExternalTokenScope[] } }).pat = found;
    next();
  }
  const needScope = (scope: ExternalTokenScope) => (req: Request, res: Response, next: NextFunction): void => {
    const pat = (req as Request & { pat?: { scopes: ExternalTokenScope[] } }).pat;
    if (!pat || !pat.scopes.includes(scope)) { res.status(403).json({ error: "forbidden" }); return; }
    next();
  };
  const patCtx = (req: Request): { teamId: string; userId: string; scopes: ExternalTokenScope[] } =>
    (req as Request & { pat: { teamId: string; userId: string; scopes: ExternalTokenScope[] } }).pat;

  /* ─────────────── 好友（无 IM） ─────────────── */

  router.get("/api/friends/search", authOnly, wrap((req, res) => {
    const q = String(req.query.q ?? "").trim();
    const kw = q.toLowerCase();
    const users = store.listTeamMembers().map((m) => m.user)
      .filter((u) => !kw || u.username.toLowerCase().includes(kw) || u.displayName.toLowerCase().includes(kw))
      .slice(0, 20)
      .map((u) => ({ id: u.id, username: u.username, displayName: u.displayName }));
    res.json({ users });
  }));

  router.post("/api/friends/requests", authOnly, wrap((req, res) => {
    const parsed = FriendRequestCreateBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const uid = (req as Request & { userId: string }).userId;
    const result = v2.createFriendRequest(uid, parsed.data.toUserId, parsed.data.note ?? "");
    if (result === "self") { res.status(422).json({ error: "cannot_friend_self" }); return; }
    if (result === "exists") {
      const existing = v2.listFriendRequests(uid).outgoing.find((r) => r.fromUserId === uid && r.toUserId === parsed.data.toUserId);
      res.json({ request: existing ? { ...existing, note: existing.note ?? "" } : null });
      return;
    }
    const to = store.findUserById(parsed.data.toUserId);
    const from = store.findUserById(uid);
    const team = v2.listFriendRequests(uid).outgoing.find((r) => r.id === result.id);
    res.status(201).json({
      request: {
        ...result,
        fromDisplayName: from?.displayName ?? uid,
        toDisplayName: to?.displayName ?? parsed.data.toUserId,
        ...(team?.note ? { note: team.note } : {}),
      },
    });
    const c = ctx(req, res);
    if (c) emit(c, { type: "friend_signal", kind: "request", fromDisplayName: from?.displayName ?? uid });
  }));

  router.get("/api/friends/requests", authOnly, wrap((req, res) => {
    const uid = (req as Request & { userId: string }).userId;
    const decorate = (r: ReturnType<typeof v2.listFriendRequests>["incoming"][number]) => ({
      ...r,
      fromDisplayName: store.findUserById(r.fromUserId)?.displayName ?? r.fromUserId,
      toDisplayName: store.findUserById(r.toUserId)?.displayName ?? r.toUserId,
      note: r.note,
    });
    const list = v2.listFriendRequests(uid);
    res.json({ incoming: list.incoming.map(decorate), outgoing: list.outgoing.map(decorate) });
  }));

  router.post("/api/friends/requests/:id/review", authOnly, wrap((req, res) => {
    const parsed = FriendReviewBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const uid = (req as Request & { userId: string }).userId;
    const updated = v2.reviewFriendRequest(ps(req, "id"), uid, parsed.data.decision);
    if (!updated) { res.status(404).json({ error: "not_found" }); return; }
    res.json({
      ok: true as const,
      request: { ...updated, fromDisplayName: store.findUserById(updated.fromUserId)?.displayName ?? updated.fromUserId },
    });
  }));

  router.get("/api/friends", authOnly, wrap((req, res) => {
    const uid = (req as Request & { userId: string }).userId;
    const shared = (other: string) => {
      const mine = new Set(store.listWorkspaceTeams(uid).map((t) => t.id));
      return store.listWorkspaceTeams(other).filter((t) => mine.has(t.id)).length;
    };
    res.json({ friends: v2.listFriends(uid, shared, () => false, (id) => {
      const u = store.findUserById(id);
      return u ? { username: u.username, displayName: u.displayName } : undefined;
    }) });
  }));

  router.delete("/api/friends/:userId", authOnly, wrap((req, res) => {
    const uid = (req as Request & { userId: string }).userId;
    res.json({ ok: v2.removeFriend(uid, ps(req, "userId")) });
  }));

  router.post("/api/teams/:id/members/invite-friend", authOnly, wrap((req, res) => {
    const parsed = InviteFriendBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    if (!c.isOwner) { res.status(403).json({ error: "forbidden" }); return; }
    if (!v2.friendPair(c.uid, parsed.data.friendUserId)) { res.status(422).json({ error: "not_a_friend" }); return; }
    const user = store.findUserById(parsed.data.friendUserId);
    if (!user) { res.status(404).json({ error: "not_found" }); return; }
    res.json({ ok: true, member: { userId: user.id, displayName: user.displayName, role: "member" } });
  }));

  /* ─────────────── 蓝图 / 工作项 ─────────────── */

  router.get("/api/teams/:id/blueprint", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    const nodes = v2.listNodes(c.teamId);
    const conflicts = detectRadarConflicts(v2.listLeases(c.teamId));
    res.json({ nodes, wires: v2.listWires(c.teamId), conflicts, memberLoads: memberLoads(nodes, c.members) });
  }));

  router.post("/api/teams/:id/blueprint/nodes", authOnly, wrap((req, res) => {
    const parsed = CreateNodeBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const owner = parsed.data.ownerId ? c.members.find((m) => m.userId === parsed.data.ownerId) : undefined;
    const ownerName = parsed.data.ownerName ?? owner?.displayName ?? store.findUserById(c.uid)?.displayName ?? c.uid;
    const node = v2.insertNode(c.teamId, parsed.data, ownerName);
    const warning = overloadWarning(memberLoads(v2.listNodes(c.teamId), c.members));
    res.status(201).json({ node, ...(warning ? { overloadWarning: warning } : {}) });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "node", entityId: node.id });
  }));

  router.patch("/api/teams/:id/blueprint/nodes/:nodeId", authOnly, wrap((req, res) => {
    const parsed = PatchNodeBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const node = v2.patchNode(c.teamId, ps(req, "nodeId"), parsed.data);
    if (!node) { res.status(404).json({ error: "not_found" }); return; }
    res.json({ node });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "node", entityId: node.id }, c.uid);
  }));

  router.delete("/api/teams/:id/blueprint/nodes/:nodeId", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    const result = v2.deleteNode(c.teamId, ps(req, "nodeId"));
    if (!result) { res.status(404).json({ error: "not_found" }); return; }
    res.json(result);
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "node", entityId: ps(req, "nodeId") }, c.uid);
  }));

  router.post("/api/teams/:id/blueprint/wires", authOnly, wrap((req, res) => {
    const parsed = WireEndpointsSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const nodes = v2.listNodes(c.teamId);
    const wires = v2.listWires(c.teamId);
    if (!nodes.some((n) => n.id === parsed.data.fromNode) || !nodes.some((n) => n.id === parsed.data.toNode)) {
      res.status(404).json({ error: "not_found" }); return;
    }
    if (!pinCompatible(nodes, parsed.data.fromNode, parsed.data.fromPin, parsed.data.toNode, parsed.data.toPin, PIN_SLOTS)) {
      res.status(422).json({ error: "pin_type_mismatch" }); return;
    }
    if (wouldCreateCycle(wires, parsed.data.fromNode, parsed.data.toNode)) {
      res.status(409).json({ error: "dependency_cycle" }); return;
    }
    const wire = v2.insertWire(c.teamId, parsed.data);
    const conflicts = detectRadarConflicts(v2.listLeases(c.teamId));
    res.status(201).json({ wire, conflicts });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "wire", entityId: wire.id }, c.uid);
  }));

  router.delete("/api/teams/:id/blueprint/wires/:wireId", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    const ok = v2.deleteWire(c.teamId, ps(req, "wireId"));
    if (!ok) { res.status(404).json({ error: "not_found" }); return; }
    const conflicts = detectRadarConflicts(v2.listLeases(c.teamId));
    res.json({ ok: true, conflicts });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "wire", entityId: ps(req, "wireId") }, c.uid);
  }));

  router.post("/api/teams/:id/work-items/:nodeId/nudge", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    const last = v2.lastNudgeAt(c.teamId, ps(req, "nodeId"), c.uid);
    if (!nudgeAllowed(last, nowMs())) {
      res.status(429).json({ error: "nudge_cooldown", retryAfterSec: nudgeRetryAfterSec(last, nowMs()) });
      return;
    }
    const nudgeCount = v2.bumpNudge(c.teamId, ps(req, "nodeId"), c.uid);
    res.json({ ok: true, nudgeCount });
  }));

  router.post("/api/teams/:id/work-items/:nodeId/review", authOnly, wrap((req, res) => {
    const parsed = z.object({
      decision: z.enum(["accept", "reject"]),
      marginalia: z.array(MarginaliaInputSchema).optional(),
    }).strict().safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const node = v2.listNodes(c.teamId).find((n) => n.id === ps(req, "nodeId"));
    if (!node || node.kind !== "work" || !node.status) { res.status(404).json({ error: "not_found" }); return; }
    const owner = c.members.find((m) => m.userId === c.uid);
    if (!c.isOwner && node.ownerId !== c.uid) { res.status(403).json({ error: "forbidden" }); return; }
    if (parsed.data.decision === "accept" && !c.isOwner && owner?.role !== "owner") {
      res.status(403).json({ error: "forbidden" }); return;
    }
    const status = parsed.data.decision === "accept" ? "accepted" : "changes_needed";
    if (!WorkItemStatusSchema.safeParse(status).success) { res.status(422).json({ error: "invalid_body" }); return; }
    v2.setNodeStatus(c.teamId, node.id, status);
    const unlocked = parsed.data.decision === "accept" ? findNewlyUnblocked(v2.listNodes(c.teamId), v2.listWires(c.teamId), node.id) : [];
    for (const id of unlocked) v2.setNodeStatus(c.teamId, id, "active");
    if (parsed.data.marginalia?.length) v2.saveHandoff(c.teamId, node.id, c.uid, JSON.stringify(parsed.data.marginalia));
    res.json({ ok: true, status, unlockedNodeIds: unlocked });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "node", entityId: node.id }, c.uid);
    if (unlocked.length) emit(c, { type: "work_unlocked", teamId: c.teamId, unlockedNodeIds: unlocked, byNodeId: node.id });
    dispatch(c, parsed.data.decision === "accept" ? "work.accepted" : "work.rejected", { nodeId: node.id });
  }));

  /* ─────────────── 防撞车雷达 ─────────────── */

  router.post("/api/teams/:id/radar/heartbeat", authOnly, wrap((req, res) => {
    const parsed = RadarHeartbeatBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const lease = v2.putLease({
      ...{ ...parsed.data, files: parsed.data.touchedFiles }, teamId: c.teamId, userId: c.uid,
      displayName: store.findUserById(c.uid)?.displayName ?? c.uid,
    }, RADAR_LEASE_TTL_MS);
    const conflicts = detectRadarConflicts(v2.listLeases(c.teamId));
    res.json({ leaseId: lease.leaseId, expiresAt: lease.expiresAt, conflicts });
    if (conflicts.length) emit(c, { type: "radar_conflict", teamId: c.teamId, conflicts });
  }));

  router.get("/api/teams/:id/radar/leases", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    res.json({ leases: v2.listLeases(c.teamId), conflicts: detectRadarConflicts(v2.listLeases(c.teamId)) });
  }));

  /* ─────────────── 团队工程约定 ─────────────── */

  router.get("/api/teams/:id/conventions", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    const raw = req.query.status;
    const status = typeof raw === "string" && ["proposed", "vouched", "active", "stale", "archived"].includes(raw)
      ? raw as ConventionStatus : undefined;
    res.json({ items: v2.listConventions(c.teamId, status).map(withVouchCount) });
  }));

  router.post("/api/teams/:id/conventions", authOnly, wrap((req, res) => {
    const parsed = ConventionCreateBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const item = v2.insertConvention(c.teamId, c.uid, parsed.data);
    res.status(201).json({ item: withVouchCount(item) });
    emit(c, { type: "blueprint_updated", teamId: c.teamId, actorId: c.uid, kind: "node", entityId: item.id }, c.uid);
  }));

  router.post("/api/teams/:id/conventions/:cid/review", authOnly, wrap((req, res) => {
    const parsed = ConventionReviewBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    const current = v2.listConventions(c.teamId).find((x) => x.id === ps(req, "cid"));
    if (!current) { res.status(404).json({ error: "not_found" }); return; }
    const next = nextConventionStatus(current.status, parsed.data.decision, current.vouches, c.uid, c.isOwner);
    if (!next) { res.status(409).json({ error: "invalid_transition" }); return; }
    const item = v2.updateConvention(c.teamId, current.id, {
      status: next, ...(parsed.data.decision === "vouch" ? { vouchBy: c.uid } : {}),
    });
    res.json({ item: item ? withVouchCount(item) : null });
    if (next === "active") dispatch(c, "convention.activated", { conventionId: current.id });
  }));

  /* ─────────────── 外部令牌（登录态） ─────────────── */

  router.get("/api/teams/:id/external-tokens", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    res.json({ tokens: v2.listTokens(c.teamId) });
  }));

  router.post("/api/teams/:id/external-tokens", authOnly, wrap((req, res) => {
    const parsed = z.object({ label: z.string().min(1).max(80), scopes: z.array(z.enum([
      "work_items:read", "work_items:write", "conventions:read", "conventions:write", "radar:write",
    ])).min(1) }).strict().safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    if (!c.isOwner) { res.status(403).json({ error: "forbidden" }); return; }
    const { token, dto } = v2.createToken(c.teamId, parsed.data.label, parsed.data.scopes, c.uid);
    res.status(201).json({ tokenId: dto.id, rawToken: token, prefix: dto.prefix, scopes: dto.scopes, item: dto });
  }));

  router.delete("/api/teams/:id/external-tokens/:tokenId", authOnly, wrap((req, res) => {
    const c = ctx(req, res); if (!c) return;
    if (!c.isOwner) { res.status(403).json({ error: "forbidden" }); return; }
    res.json({ ok: v2.revokeToken(c.teamId, ps(req, "tokenId")) });
  }));

  router.post("/api/teams/:id/webhooks", authOnly, wrap((req, res) => {
    const parsed = z.object({ url: z.url(), secret: z.string().min(16), events: z.array(z.string()).min(1) }).strict().safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const c = ctx(req, res); if (!c) return;
    if (!c.isOwner) { res.status(403).json({ error: "forbidden" }); return; }
    webhooks.set(c.teamId, parsed.data);
    res.json({ ok: true });
  }));

  /* ─────────────── 外部平台统一交付 ─────────────── */

  router.get("/api/v2/external/me", patAuth, wrap((req, res) => {
    const pat = patCtx(req);
    const user = store.findUserById(pat.userId);
    res.json({ ok: true, teamId: pat.teamId, userId: pat.userId, displayName: user?.displayName ?? pat.userId, scopes: pat.scopes });
  }));

  router.get("/api/v2/external/work-items", patAuth, needScope("work_items:read"), wrap((req, res) => {
    const pat = patCtx(req);
    const statusRaw = typeof req.query.status === "string" ? req.query.status.split(",") : [];
    const mine = req.query.mine === "1";
    const items = v2.listNodes(pat.teamId).filter((n) => n.kind === "work")
      .filter((n) => (statusRaw.length === 0 || (n.status && statusRaw.includes(n.status))))
      .filter((n) => (!mine || n.ownerId === pat.userId));
    res.json({ workItems: items });
  }));

  router.get("/api/v2/external/work-items/:id", patAuth, needScope("work_items:read"), wrap((req, res) => {
    const pat = patCtx(req);
    const node = v2.listNodes(pat.teamId).find((n) => n.id === ps(req, "id"));
    if (!node) { res.status(404).json({ error: "not_found" }); return; }
    res.json({
      workItem: node,
      contract: { goal: node.title, requiredChecks: [], forbiddenPaths: [], crossReview: false },
      handoff: v2.getHandoff(pat.teamId, node.id),
    });
  }));

  router.post("/api/v2/external/work-items/:id/claim", patAuth, needScope("work_items:write"), wrap((req, res) => {
    const pat = patCtx(req);
    const node = v2.listNodes(pat.teamId).find((n) => n.id === ps(req, "id"));
    if (!node || node.kind !== "work") { res.status(404).json({ error: "not_found" }); return; }
    if (node.ownerId && node.ownerId !== pat.userId) { res.status(409).json({ error: "already_claimed" }); return; }
    const key = req.header("idempotency-key");
    if (key) {
      const cached = v2.getIdempotency(`claim:${key}`, pat.teamId);
      if (cached) { res.json(cached); return; }
    }
    const updated = v2.patchNode(pat.teamId, node.id, { ownerId: pat.userId, status: "active" });
    const response = { ok: true, workItem: updated };
    if (key) v2.setIdempotency(`claim:${key}`, pat.teamId, response);
    res.json(response);
  }));

  router.post("/api/v2/external/radar/heartbeat", patAuth, needScope("radar:write"), wrap((req, res) => {
    const parsed = RadarHeartbeatBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const pat = patCtx(req);
    const lease = v2.putLease({
      ...{ ...parsed.data, files: parsed.data.touchedFiles }, teamId: pat.teamId, userId: pat.userId,
      displayName: store.findUserById(pat.userId)?.displayName ?? pat.userId,
    }, RADAR_LEASE_TTL_MS);
    const conflicts = detectRadarConflicts(v2.listLeases(pat.teamId));
    res.json({ leaseId: lease.leaseId, expiresAt: lease.expiresAt, conflicts });
  }));

  router.get("/api/v2/external/radar/leases", patAuth, needScope("radar:write"), wrap((req, res) => {
    const pat = patCtx(req);
    const leases = v2.listLeases(pat.teamId);
    res.json({ leases, conflicts: detectRadarConflicts(leases) });
  }));

  router.post("/api/v2/external/work-items/:id/handoff", patAuth, needScope("work_items:write"), wrap((req, res) => {
    const parsed = HandoffBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const pat = patCtx(req);
    const node = v2.listNodes(pat.teamId).find((n) => n.id === ps(req, "id"));
    if (!node) { res.status(404).json({ error: "not_found" }); return; }
    const id = v2.saveHandoff(pat.teamId, node.id, pat.userId, JSON.stringify(parsed.data));
    v2.patchNode(pat.teamId, node.id, { status: "handoff_ready" });
    res.json({ ok: true, handoffId: id });
  }));

  router.post("/api/v2/external/work-items/:id/submit", patAuth, needScope("work_items:write"), wrap((req, res) => {
    const parsed = ExternalSubmitBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const pat = patCtx(req);
    const node = v2.listNodes(pat.teamId).find((n) => n.id === ps(req, "id") && n.kind === "work");
    if (!node) { res.status(404).json({ error: "not_found" }); return; }
    const rawKey = req.header("idempotency-key") ?? createHash("sha256").update(JSON.stringify(parsed.data)).digest("hex");
    const key = `submit:${rawKey}`;
    const cached = v2.getIdempotency(key, pat.teamId);
    if (cached) { res.json(cached); return; }

    const allChecksPassed = parsed.data.verificationReceipts.length > 0
      && parsed.data.verificationReceipts.every((r) => r.exitCode === 0);
    const redlines = String(node.meta?.forbiddenPaths ?? "").split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    const touched = parsed.data.intentGroups.flatMap((g) => g.files.map((f) => f.path))
      .filter((p) => redlines.some((prefix) => p === prefix || p.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)));
    if (touched.length) { res.status(422).json({ error: "contract_violation", forbiddenPathsTouched: touched }); return; }

    const proof = v2.saveProof(pat.teamId, node.id, pat.userId, parsed.data);
    v2.setNodeStatus(pat.teamId, node.id, "in_review");
    const response = {
      ok: true, proofId: proof.id, workItemStatus: "in_review",
      contractCheck: { allRequiredChecksPassed: allChecksPassed, forbiddenPathsTouched: [] },
      notifiedReviewers: [] as string[], blueprintNodeId: node.id,
    };
    v2.setIdempotency(key, pat.teamId, response);
    res.json(response);
    const members = store.getWorkspaceTeam(pat.teamId, pat.userId)?.members.map((m) => m.user.id) ?? [];
    publishBroadcast({
      userIds: members,
      event: {
        type: "work_submitted", teamId: pat.teamId, nodeId: node.id, proofId: proof.id,
        sourcePlatform: parsed.data.sourcePlatform, actorName: store.findUserById(pat.userId)?.displayName ?? pat.userId,
      } as unknown as WsServerEvent,
    });
  }));

  router.get("/api/v2/external/conventions", patAuth, needScope("conventions:read"), wrap((req, res) => {
    const pat = patCtx(req);
    const items = v2.listConventions(pat.teamId, "active");
    const paths = typeof req.query.paths === "string" ? req.query.paths.split(",").filter(Boolean) : [];
    res.json({
      items: items.filter((c) => paths.length === 0 || c.anchorPaths.some((p) => paths.some((q) => p === q || p.startsWith(q))))
        .map(withVouchCount),
    });
  }));

  router.post("/api/v2/external/conventions/propose", patAuth, needScope("conventions:write"), wrap((req, res) => {
    const parsed = ConventionCreateBodySchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const pat = patCtx(req);
    const item = v2.insertConvention(pat.teamId, pat.userId, parsed.data);
    res.status(201).json({ item: withVouchCount(item) });
  }));

  router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ error: "internal", detail: error instanceof Error ? error.message.slice(0, 300) : undefined });
  });

  return router;
}

function withVouchCount(item: import("@heming/shared").TeamConventionDTO) {
  return { ...item, vouchCount: item.vouches.length };
}

