/**
 * 和鸣 2.0 协同数据持久化。
 *
 * 与 v1 库同目录的 heming-v2.db：新表不侵入 v1 的 sqliteStore，
 * 老库升级不会因为 DDL 失败把服务端起不来；测试传 ":memory:" 即完全隔离。
 */
import { createHash, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { openDb } from "../db.js";
import type {
  BlueprintNodeDTO, BlueprintWireDTO, ConventionStatus, ExternalTokenDTO,
  ExternalTokenScope, FriendDTO, FriendRequestDTO, ProofBundleDTO, RadarConflictDTO,
  WorkingSetLeaseDTO, CreateNodeInput, PatchNodeInput, WireEndpoints, ExternalSubmitInput,
} from "@heming/shared";

const now = () => new Date().toISOString();

export interface MemberBrief {
  userId: string;
  displayName: string;
  role: string;
}

export interface V2Store {
  close(): void;
  /* friends */
  createFriendRequest(from: string, to: string, note: string): FriendRequestDTO | "self" | "exists";
  listFriendRequests(userId: string): { incoming: FriendRequestDTO[]; outgoing: FriendRequestDTO[] };
  reviewFriendRequest(id: string, actor: string, decision: "accept" | "reject"): FriendRequestDTO | null;
  listFriends(userId: string, sharedTeamCount: (uid: string) => number, online: (uid: string) => boolean, userBrief?: (uid: string) => { username: string; displayName: string } | undefined): FriendDTO[];
  removeFriend(a: string, b: string): boolean;
  friendPair(a: string, b: string): boolean;
  /* blueprint */
  listNodes(teamId: string): BlueprintNodeDTO[];
  nextNodeCode(teamId: string, kind: string): string;
  insertNode(teamId: string, input: CreateNodeInput, ownerName: string): BlueprintNodeDTO;
  patchNode(teamId: string, nodeId: string, patch: PatchNodeInput): BlueprintNodeDTO | null;
  deleteNode(teamId: string, nodeId: string): { ok: true; removedWireIds: string[] } | null;
  listWires(teamId: string): BlueprintWireDTO[];
  insertWire(teamId: string, endpoints: WireEndpoints): BlueprintWireDTO;
  deleteWire(teamId: string, wireId: string): boolean;
  bumpNudge(teamId: string, nodeId: string, actor: string): number;
  lastNudgeAt(teamId: string, nodeId: string, actor: string): number | null;
  setNodeStatus(teamId: string, nodeId: string, status: string): BlueprintNodeDTO | null;
  /* radar */
  putLease(lease: Omit<WorkingSetLeaseDTO, "leaseId" | "createdAt" | "expiresAt">, ttlMs: number): WorkingSetLeaseDTO;
  listLeases(teamId: string): WorkingSetLeaseDTO[];
  /* conventions */
  listConventions(teamId: string, status?: ConventionStatus): import("@heming/shared").TeamConventionDTO[];
  insertConvention(teamId: string, author: string, input: { category: string; title: string; bodyCiphertext: string; anchorPaths: string[]; repoFingerprint?: string }): import("@heming/shared").TeamConventionDTO;
  updateConvention(teamId: string, id: string, patch: { status?: ConventionStatus; vouchBy?: string }): import("@heming/shared").TeamConventionDTO | null;
  /* external tokens */
  createToken(teamId: string, label: string, scopes: ExternalTokenScope[], actor: string): { token: string; dto: ExternalTokenDTO };
  listTokens(teamId: string): ExternalTokenDTO[];
  revokeToken(teamId: string, id: string): boolean;
  tokenBySecret(secret: string): { teamId: string; userId: string; scopes: ExternalTokenScope[] } | null;
  /* proofs + idempotency */
  saveProof(teamId: string, nodeId: string, authorId: string, input: ExternalSubmitInput): ProofBundleDTO;
  getProof(teamId: string, id: string): ProofBundleDTO | null;
  getIdempotency(key: string, teamId: string): unknown | undefined;
  setIdempotency(key: string, teamId: string, response: unknown): void;
  saveHandoff(teamId: string, nodeId: string, authorId: string, body: string): string;
  getHandoff(teamId: string, nodeId: string): { authorId: string; body: string; createdAt: string } | null;
}

export function createV2Store(dbPath: string): V2Store {
  const db: DatabaseSync = openDb(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS v2_friend_requests (
      id TEXT PRIMARY KEY, from_user_id TEXT NOT NULL, to_user_id TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL, reviewed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS v2_friendships (
      user_a TEXT NOT NULL, user_b TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (user_a, user_b)
    );
    CREATE TABLE IF NOT EXISTS v2_blueprint_nodes (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, kind TEXT NOT NULL, code TEXT NOT NULL,
      title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', owner_id TEXT, owner_name TEXT NOT NULL,
      status TEXT, due_label TEXT, nudge_count INTEGER NOT NULL DEFAULT 0,
      x REAL NOT NULL, y REAL NOT NULL, meta TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_v2_nodes_team ON v2_blueprint_nodes(team_id);
    CREATE TABLE IF NOT EXISTS v2_blueprint_wires (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, from_node TEXT NOT NULL, from_pin TEXT NOT NULL,
      to_node TEXT NOT NULL, to_pin TEXT NOT NULL, type TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS v2_radar_leases (
      lease_id TEXT PRIMARY KEY, team_id TEXT NOT NULL, user_id TEXT NOT NULL, display_name TEXT NOT NULL,
      repo_fingerprint TEXT NOT NULL, branch TEXT NOT NULL, client_kind TEXT NOT NULL,
      work_item_id TEXT, intent_summary TEXT NOT NULL, files TEXT NOT NULL,
      created_at TEXT NOT NULL, expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_v2_leases_team ON v2_radar_leases(team_id);
    CREATE TABLE IF NOT EXISTS v2_conventions (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, category TEXT NOT NULL, title TEXT NOT NULL,
      body_ciphertext TEXT NOT NULL, anchor_paths TEXT NOT NULL, repo_fingerprint TEXT,
      status TEXT NOT NULL, author_id TEXT NOT NULL, vouches TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS v2_external_tokens (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, label TEXT NOT NULL, scopes TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE, prefix TEXT NOT NULL, created_by TEXT NOT NULL,
      created_at TEXT NOT NULL, revoked_at TEXT
    );
    CREATE TABLE IF NOT EXISTS v2_proofs (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, node_id TEXT NOT NULL, author_id TEXT NOT NULL,
      source_platform TEXT NOT NULL, summary TEXT NOT NULL, intent_groups TEXT NOT NULL,
      receipts TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS v2_idempotency (
      key TEXT NOT NULL, team_id TEXT NOT NULL, response TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (key, team_id)
    );
    CREATE TABLE IF NOT EXISTS v2_nudges (
      team_id TEXT NOT NULL, node_id TEXT NOT NULL, actor_id TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS v2_handoffs (
      id TEXT PRIMARY KEY, team_id TEXT NOT NULL, node_id TEXT NOT NULL, author_id TEXT NOT NULL,
      body TEXT NOT NULL, created_at TEXT NOT NULL
    );
  `);

  const json = <T>(text: string, fallback: T): T => {
    try { return JSON.parse(text) as T; } catch { return fallback; }
  };

  function friendRequest(row: Record<string, unknown>): FriendRequestDTO {
    return {
      id: String(row.id), fromUserId: String(row.from_user_id), toUserId: String(row.to_user_id),
      note: String(row.note ?? ""), status: String(row.status) as FriendRequestDTO["status"],
      createdAt: String(row.created_at), reviewedAt: row.reviewed_at == null ? null : String(row.reviewed_at),
    };
  }
  function node(row: Record<string, unknown>): BlueprintNodeDTO {
    const out: BlueprintNodeDTO = {
      id: String(row.id), teamId: String(row.team_id), kind: String(row.kind) as BlueprintNodeDTO["kind"],
      code: String(row.code), title: String(row.title), summary: String(row.summary ?? ""),
      ownerId: row.owner_id == null ? null : String(row.owner_id), ownerName: String(row.owner_name),
      x: Number(row.x), y: Number(row.y), updatedAt: String(row.updated_at),
      meta: json(String(row.meta ?? "{}"), {}),
    };
    if (row.status != null) out.status = String(row.status) as BlueprintNodeDTO["status"];
    if (row.due_label != null) out.dueLabel = String(row.due_label);
    if (row.nudge_count != null) out.nudgeCount = Number(row.nudge_count);
    return out;
  }
  function wire(row: Record<string, unknown>): BlueprintWireDTO {
    return {
      id: String(row.id), fromNode: String(row.from_node), fromPin: String(row.from_pin),
      toNode: String(row.to_node), toPin: String(row.to_pin), type: String(row.type) as BlueprintWireDTO["type"],
    };
  }
  function lease(row: Record<string, unknown>): WorkingSetLeaseDTO {
    return {
      leaseId: String(row.lease_id), teamId: String(row.team_id), userId: String(row.user_id),
      displayName: String(row.display_name), repoFingerprint: String(row.repo_fingerprint),
      branch: String(row.branch), clientKind: String(row.client_kind) as WorkingSetLeaseDTO["clientKind"],
      intentSummary: String(row.intent_summary), files: json(String(row.files), []),
      createdAt: String(row.created_at), expiresAt: String(row.expires_at),
      ...(row.work_item_id != null ? { workItemId: String(row.work_item_id) } : {}),
    };
  }
  function convention(row: Record<string, unknown>): import("@heming/shared").TeamConventionDTO {
    return {
      id: String(row.id), teamId: String(row.team_id), category: String(row.category),
      title: String(row.title), bodyCiphertext: String(row.body_ciphertext),
      anchorPaths: json(String(row.anchor_paths), []),
      status: String(row.status) as import("@heming/shared").ConventionStatus,
      authorId: String(row.author_id), vouches: json(String(row.vouches), []),
      createdAt: String(row.created_at), updatedAt: String(row.updated_at),
      ...(row.repo_fingerprint != null ? { repoFingerprint: String(row.repo_fingerprint) } : {}),
    };
  }
  function proof(row: Record<string, unknown>): ProofBundleDTO {
    return {
      id: String(row.id), teamId: String(row.team_id), nodeId: String(row.node_id),
      authorId: String(row.author_id), sourcePlatform: String(row.source_platform),
      summary: String(row.summary), intentGroups: json(String(row.intent_groups), []),
      verificationReceipts: json(String(row.receipts), []),
      status: String(row.status) as ProofBundleDTO["status"], createdAt: String(row.created_at),
    };
  }

  return {
    close: () => db.close(),
    createFriendRequest(from, to, note) {
      if (from === to) return "self";
      const pending = db.prepare("SELECT id FROM v2_friend_requests WHERE from_user_id = ? AND to_user_id = ? AND status = 'pending'").get(from, to);
      if (pending) return "exists";
      const id = `fr_${randomUUID()}`;
      db.prepare("INSERT INTO v2_friend_requests (id, from_user_id, to_user_id, note, status, created_at) VALUES (?,?,?,?,'pending',?)")
        .run(id, from, to, note, now());
      return friendRequest(db.prepare("SELECT * FROM v2_friend_requests WHERE id = ?").get(id) as Record<string, unknown>);
    },
    listFriendRequests(userId) {
      const incoming = (db.prepare("SELECT * FROM v2_friend_requests WHERE to_user_id = ? ORDER BY created_at DESC").all(userId) as Record<string, unknown>[]).map(friendRequest);
      const outgoing = (db.prepare("SELECT * FROM v2_friend_requests WHERE from_user_id = ? ORDER BY created_at DESC").all(userId) as Record<string, unknown>[]).map(friendRequest);
      return { incoming, outgoing };
    },
    reviewFriendRequest(id, actor, decision) {
      const row = db.prepare("SELECT * FROM v2_friend_requests WHERE id = ?").get(id) as Record<string, unknown> | undefined;
      if (!row || row.to_user_id !== actor || row.status !== "pending") return null;
      const at = now();
      db.prepare("UPDATE v2_friend_requests SET status = ?, reviewed_at = ? WHERE id = ?").run(decision, at, id);
      if (decision === "accept") {
        const a = String(row.from_user_id) < String(row.to_user_id) ? String(row.from_user_id) : String(row.to_user_id);
        const b = a === String(row.from_user_id) ? String(row.to_user_id) : String(row.from_user_id);
        db.prepare("INSERT OR IGNORE INTO v2_friendships (user_a, user_b, created_at) VALUES (?,?,?)").run(a, b, at);
      }
      return friendRequest(db.prepare("SELECT * FROM v2_friend_requests WHERE id = ?").get(id) as Record<string, unknown>);
    },
    listFriends(userId, sharedTeamCount, online, userBrief) {
      const rows = db.prepare("SELECT user_a, user_b FROM v2_friendships WHERE user_a = ? OR user_b = ?").all(userId, userId) as Array<{ user_a: string; user_b: string }>;
      return rows.map((r) => {
        const uid = r.user_a === userId ? r.user_b : r.user_a;
        const u = userBrief?.(uid);
        return {
          userId: uid, username: u?.username ?? uid, displayName: u?.displayName ?? uid,
          online: online(uid), sharedTeamCount: sharedTeamCount(uid),
        };
      });
    },
    removeFriend(a, b) {
      const x = a < b ? a : b; const y = a < b ? b : a;
      return db.prepare("DELETE FROM v2_friendships WHERE user_a = ? AND user_b = ?").run(x, y).changes > 0;
    },
    friendPair(a, b) {
      const x = a < b ? a : b; const y = a < b ? b : a;
      return !!db.prepare("SELECT 1 FROM v2_friendships WHERE user_a = ? AND user_b = ?").get(x, y);
    },

    listNodes(teamId) {
      return (db.prepare("SELECT * FROM v2_blueprint_nodes WHERE team_id = ? ORDER BY rowid ASC").all(teamId) as Record<string, unknown>[]).map(node);
    },
    nextNodeCode(teamId, kind) {
      const prefix = kind === "work" ? "W" : kind === "review" ? "R" : kind === "repo" ? "REPO" : kind === "rule" ? "C" : "H";
      const rows = db.prepare("SELECT code FROM v2_blueprint_nodes WHERE team_id = ? AND code LIKE ?").all(teamId, `#${prefix}-%`) as Array<{ code: string }>;
      let max = 0;
      for (const r of rows) { const n = Number(r.code.split("-").pop()); if (Number.isFinite(n)) max = Math.max(max, n); }
      return `#${prefix}-${String(max + 1).padStart(2, "0")}`;
    },
    insertNode(teamId, input, ownerName) {
      const id = `n_${randomUUID()}`;
      db.prepare(`INSERT INTO v2_blueprint_nodes
        (id, team_id, kind, code, title, summary, owner_id, owner_name, status, due_label, x, y, meta, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(id, teamId, input.kind, this.nextNodeCode(teamId, input.kind), input.title, input.summary ?? "",
          input.ownerId ?? null, ownerName, input.kind === "work" ? "unclaimed" : null,
          input.dueLabel ?? null, input.x, input.y, JSON.stringify(input.meta ?? {}), now());
      return node(db.prepare("SELECT * FROM v2_blueprint_nodes WHERE id = ?").get(id) as Record<string, unknown>);
    },
    patchNode(teamId, nodeId, patch) {
      const current = db.prepare("SELECT * FROM v2_blueprint_nodes WHERE id = ? AND team_id = ?").get(nodeId, teamId) as Record<string, unknown> | undefined;
      if (!current) return null;
      const merged = { ...node(current), ...patch };
      db.prepare(`UPDATE v2_blueprint_nodes SET title=?, summary=?, owner_id=?, status=?, due_label=?, x=?, y=?, meta=?, updated_at=? WHERE id=?`)
        .run(merged.title, merged.summary, merged.ownerId, merged.status ?? null, merged.dueLabel ?? null,
          merged.x, merged.y, JSON.stringify(merged.meta ?? {}), now(), nodeId);
      return node(db.prepare("SELECT * FROM v2_blueprint_nodes WHERE id = ?").get(nodeId) as Record<string, unknown>);
    },
    deleteNode(teamId, nodeId) {
      const found = db.prepare("SELECT 1 FROM v2_blueprint_nodes WHERE id = ? AND team_id = ?").get(nodeId, teamId);
      if (!found) return null;
      const wires = db.prepare("SELECT id FROM v2_blueprint_wires WHERE team_id = ? AND (from_node = ? OR to_node = ?)").all(teamId, nodeId, nodeId) as Array<{ id: string }>;
      db.prepare("DELETE FROM v2_blueprint_wires WHERE team_id = ? AND (from_node = ? OR to_node = ?)").run(teamId, nodeId, nodeId);
      db.prepare("DELETE FROM v2_blueprint_nodes WHERE id = ? AND team_id = ?").run(nodeId, teamId);
      return { ok: true as const, removedWireIds: wires.map((w) => w.id) };
    },
    listWires(teamId) {
      return (db.prepare("SELECT * FROM v2_blueprint_wires WHERE team_id = ?").all(teamId) as Record<string, unknown>[]).map(wire);
    },
    insertWire(teamId, endpoints) {
      const id = `w_${randomUUID()}`;
      db.prepare("INSERT INTO v2_blueprint_wires (id, team_id, from_node, from_pin, to_node, to_pin, type) VALUES (?,?,?,?,?,?,?)")
        .run(id, teamId, endpoints.fromNode, endpoints.fromPin, endpoints.toNode, endpoints.toPin, endpoints.type);
      return wire(db.prepare("SELECT * FROM v2_blueprint_wires WHERE id = ?").get(id) as Record<string, unknown>);
    },
    deleteWire(teamId, wireId) {
      return db.prepare("DELETE FROM v2_blueprint_wires WHERE id = ? AND team_id = ?").run(wireId, teamId).changes > 0;
    },
    bumpNudge(teamId, nodeId, actor) {
      db.prepare("UPDATE v2_blueprint_nodes SET nudge_count = COALESCE(nudge_count,0) + 1, updated_at = ? WHERE id = ? AND team_id = ?").run(now(), nodeId, teamId);
      db.prepare("INSERT INTO v2_nudges (team_id, node_id, actor_id, created_at) VALUES (?,?,?,?)").run(teamId, nodeId, actor, now());
      return Number((db.prepare("SELECT nudge_count FROM v2_blueprint_nodes WHERE id = ?").get(nodeId) as { nudge_count: number }).nudge_count);
    },
    lastNudgeAt(teamId, nodeId, actor) {
      const row = db.prepare("SELECT created_at FROM v2_nudges WHERE team_id = ? AND node_id = ? AND actor_id = ? ORDER BY created_at DESC LIMIT 1").get(teamId, nodeId, actor) as { created_at: string } | undefined;
      return row ? Date.parse(row.created_at) : null;
    },
    setNodeStatus(teamId, nodeId, status) {
      db.prepare("UPDATE v2_blueprint_nodes SET status = ?, updated_at = ? WHERE id = ? AND team_id = ?").run(status, now(), nodeId, teamId);
      return this.patchNode(teamId, nodeId, { status: status as import("@heming/shared").WorkItemStatus });
    },

    putLease(input, ttlMs) {
      const leaseId = `lease_${randomUUID()}`;
      const created = now();
      const expires = new Date(Date.now() + ttlMs).toISOString();
      db.prepare("INSERT INTO v2_radar_leases (lease_id, team_id, user_id, display_name, repo_fingerprint, branch, client_kind, work_item_id, intent_summary, files, created_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
        .run(leaseId, input.teamId, input.userId, input.displayName, input.repoFingerprint, input.branch,
          input.clientKind, input.workItemId ?? null, input.intentSummary, JSON.stringify(input.files), created, expires);
      return lease(db.prepare("SELECT * FROM v2_radar_leases WHERE lease_id = ?").get(leaseId) as Record<string, unknown>);
    },
    listLeases(teamId) {
      return (db.prepare("SELECT * FROM v2_radar_leases WHERE team_id = ? AND expires_at > ? ORDER BY created_at DESC").all(teamId, now()) as Record<string, unknown>[]).map(lease);
    },

    listConventions(teamId, status) {
      const rows = status
        ? db.prepare("SELECT * FROM v2_conventions WHERE team_id = ? AND status = ?").all(teamId, status)
        : db.prepare("SELECT * FROM v2_conventions WHERE team_id = ?").all(teamId);
      return (rows as Record<string, unknown>[]).map(convention);
    },
    insertConvention(teamId, author, input) {
      const id = `conv_${randomUUID()}`; const at = now();
      db.prepare("INSERT INTO v2_conventions (id, team_id, category, title, body_ciphertext, anchor_paths, repo_fingerprint, status, author_id, vouches, created_at, updated_at) VALUES (?,?,?,?,?,?,?,'proposed',?,'[]',?,?)")
        .run(id, teamId, input.category, input.title, input.bodyCiphertext, JSON.stringify(input.anchorPaths), input.repoFingerprint ?? null, author, at, at);
      return convention(db.prepare("SELECT * FROM v2_conventions WHERE id = ?").get(id) as Record<string, unknown>);
    },
    updateConvention(teamId, id, patch) {
      const row = db.prepare("SELECT * FROM v2_conventions WHERE id = ? AND team_id = ?").get(id, teamId) as Record<string, unknown> | undefined;
      if (!row) return null;
      const vouches: string[] = json(String(row.vouches), []);
      if (patch.vouchBy && !vouches.includes(patch.vouchBy)) vouches.push(patch.vouchBy);
      db.prepare("UPDATE v2_conventions SET status = ?, vouches = ?, updated_at = ? WHERE id = ?")
        .run(patch.status ?? String(row.status), JSON.stringify(vouches), now(), id);
      return convention(db.prepare("SELECT * FROM v2_conventions WHERE id = ?").get(id) as Record<string, unknown>);
    },

    createToken(teamId, label, scopes, actor) {
      const secret = `hmk_live_${randomUUID().replaceAll("-", "")}`;
      const id = `tok_${randomUUID()}`;
      const hash = createHash("sha256").update(secret).digest("hex");
      db.prepare("INSERT INTO v2_external_tokens (id, team_id, label, scopes, token_hash, prefix, created_by, created_at) VALUES (?,?,?,?,?,?,?,?)")
        .run(id, teamId, label, JSON.stringify(scopes), hash, secret.slice(0, 18), actor, now());
      return {
        token: secret,
        dto: {
          id, teamId, label, scopes, prefix: secret.slice(0, 18), createdBy: actor,
          createdAt: now(), revokedAt: null,
        } satisfies ExternalTokenDTO,
      };
    },
    listTokens(teamId) {
      return (db.prepare("SELECT * FROM v2_external_tokens WHERE team_id = ?").all(teamId) as Record<string, unknown>[]).map((r) => ({
        id: String(r.id), teamId: String(r.team_id), label: String(r.label),
        scopes: json(String(r.scopes), []), prefix: String(r.prefix), createdBy: String(r.created_by),
        createdAt: String(r.created_at), revokedAt: r.revoked_at == null ? null : String(r.revoked_at),
      }));
    },
    revokeToken(teamId, id) {
      return db.prepare("UPDATE v2_external_tokens SET revoked_at = ? WHERE id = ? AND team_id = ? AND revoked_at IS NULL").run(now(), id, teamId).changes > 0;
    },
    tokenBySecret(secret) {
      const hash = createHash("sha256").update(secret).digest("hex");
      const row = db.prepare("SELECT * FROM v2_external_tokens WHERE token_hash = ? AND revoked_at IS NULL").get(hash) as Record<string, unknown> | undefined;
      if (!row) return null;
      return { teamId: String(row.team_id), userId: String(row.created_by), scopes: json(String(row.scopes), []) };
    },

    saveProof(teamId, nodeId, authorId, input) {
      const id = `prf_${randomUUID()}`;
      db.prepare("INSERT INTO v2_proofs (id, team_id, node_id, author_id, source_platform, summary, intent_groups, receipts, status, created_at) VALUES (?,?,?,?,?,?,?,?,'in_review',?)")
        .run(id, teamId, nodeId, authorId, input.sourcePlatform, input.summary,
          JSON.stringify(input.intentGroups), JSON.stringify(input.verificationReceipts), now());
      return proof(db.prepare("SELECT * FROM v2_proofs WHERE id = ?").get(id) as Record<string, unknown>);
    },
    getProof(teamId, id) {
      const row = db.prepare("SELECT * FROM v2_proofs WHERE id = ? AND team_id = ?").get(id, teamId) as Record<string, unknown> | undefined;
      return row ? proof(row) : null;
    },
    getIdempotency(key, teamId) {
      const row = db.prepare("SELECT response FROM v2_idempotency WHERE key = ? AND team_id = ?").get(key, teamId) as { response: string } | undefined;
      return row ? json(row.response, null) : undefined;
    },
    setIdempotency(key, teamId, response) {
      db.prepare("INSERT OR IGNORE INTO v2_idempotency (key, team_id, response, created_at) VALUES (?,?,?,?)")
        .run(key, teamId, JSON.stringify(response), now());
    },
    saveHandoff(teamId, nodeId, authorId, body) {
      const id = `hnd_${randomUUID()}`;
      db.prepare("INSERT INTO v2_handoffs (id, team_id, node_id, author_id, body, created_at) VALUES (?,?,?,?,?,?)")
        .run(id, teamId, nodeId, authorId, body, now());
      return id;
    },
    getHandoff(teamId, nodeId) {
      const row = db.prepare("SELECT author_id, body, created_at FROM v2_handoffs WHERE team_id = ? AND node_id = ? ORDER BY created_at DESC LIMIT 1").get(teamId, nodeId) as
        | { author_id: string; body: string; created_at: string } | undefined;
      return row ? { authorId: row.author_id, body: row.body, createdAt: row.created_at } : null;
    },
  };
}
