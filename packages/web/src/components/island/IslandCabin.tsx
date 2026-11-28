/**
 * 轻量协同舱：只承接高频协同，不再把低配配置塞进同一个黑盒。
 *
 * 团队态：在线席位、待落印、撞车；个人态：私密与画桌统计。
 * 低频入口沉到底栏四枚按钮，具体内容留给各自浮窗。
 */
import { useCallback, useMemo, useState } from "react";
import type { IslandPresence } from "./DynamicIslandPill.js";
import { KIND_LABEL, seatLoads, type MemberSeatLoad } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import type { WorkspaceTeam } from "@heming/shared";
import "../../styles/v2-island-cabin.css";

function ScissorsIcon() {
  return (
    <svg className="ic-split-icon" viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="3.2" cy="12" r="2.2" />
      <circle cx="12.8" cy="12" r="2.2" />
      <path d="M4.9 10.5 12.4 2.4M11.1 10.5 3.6 2.4" />
    </svg>
  );
}

function emptyLoad(userId: string, displayName: string): MemberSeatLoad {
  return { userId, displayName, open: 0, active: 0, handoffReady: 0, inReview: 0, blocked: 0, total: 0 };
}

export interface IslandCabinProps {
  onClose: () => void;
  presence: IslandPresence;
  personalBoards?: Array<{ id: string; name: string }>;
  activeBoardId?: string;
  activeBoardScope?: "personal" | "team";
  teams?: WorkspaceTeam[];
  onSelectPersonalBoard?: (boardId: string) => void;
  onCreatePersonalBoard?: (name: string) => void;
  onSelectTeam?: (teamId: string) => void;
}

export function IslandCabin({
  onClose,
  presence,
  personalBoards,
  activeBoardId,
  activeBoardScope,
  teams,
  onSelectPersonalBoard,
  onCreatePersonalBoard,
  onSelectTeam,
}: IslandCabinProps) {
  const members = useBlueprintStore((s) => s.members);
  const nodes = useBlueprintStore((s) => s.nodes);
  const conflicts = useBlueprintStore((s) => s.conflicts);
  const spotlightUserId = useBlueprintStore((s) => s.spotlightUserId);
  const followedUserId = useBlueprintStore((s) => s.followedUserId);
  const setFollowedUser = useBlueprintStore((s) => s.setFollowedUser);
  const setSpotlight = useBlueprintStore((s) => s.setSpotlight);
  const openModal = useBlueprintStore((s) => s.openModal);

  const [hint, setHint] = useState<string | null>(null);
  const [newBoardName, setNewBoardName] = useState("");

  const loads = useMemo(() => seatLoads(nodes), [nodes]);
  const seats = useMemo(() => {
    const byUser = new Map(loads.map((load) => [load.userId, load] as const));
    const rows = members.map((member) => {
      const load = byUser.get(member.userId);
      byUser.delete(member.userId);
      return { load: load ?? emptyLoad(member.userId, member.displayName), online: member.online };
    });
    for (const rest of byUser.values()) rows.push({ load: rest, online: false });
    return rows.sort((a, b) => b.load.open - a.load.open);
  }, [loads, members]);

  const pendingSeals = useMemo(() => nodes.filter((node) => node.status === "in_review"), [nodes]);
  const maxOpen = useMemo(() => Math.max(1, ...seats.map((seat) => seat.load.open)), [seats]);
  const isTeam = presence.kind === "team";

  const flash = useCallback((text: string) => {
    setHint(text);
    window.setTimeout(() => setHint((current) => (current === text ? null : current)), 2600);
  }, []);

  const toggleSpotlight = useCallback((userId: string) => {
    setSpotlight(spotlightUserId === userId ? null : userId);
  }, [setSpotlight, spotlightUserId]);

  const nudgeSeat = useCallback(async (load: MemberSeatLoad) => {
    const target = nodes.find(
      (node) => node.ownerId === load.userId && (node.status === "active" || node.status === "changes_needed"),
    );
    if (!target) {
      flash(`${load.displayName} 手上没有进行中的卡`);
      return;
    }
    const result = await useBlueprintStore.getState().nudge(target.id);
    flash(result.ok ? `已催办 ${load.displayName}：${target.code}` : result.message);
  }, [flash, nodes]);

  const seal = useCallback(async (nodeId: string) => {
    const result = await useBlueprintStore.getState().reviewNode(nodeId, "accept");
    flash(result.ok
      ? result.unlockedNodeIds.length > 0
        ? `已落印，解锁 ${result.unlockedNodeIds.length} 张下游卡`
        : "已落印"
      : result.message);
  }, [flash]);

  const splitWorktree = useCallback(async (repoNodeId: string) => {
    const result = await useBlueprintStore.getState().splitWorktree(repoNodeId);
    flash(result.ok ? `已分列：${result.branch}` : result.message);
  }, [flash]);

  const pickRepoFor = useCallback((filePath: string) => {
    return nodes.find((node) => {
      if (node.kind !== "repo") return false;
      const path = typeof node.meta?.path === "string" ? node.meta.path : "";
      return path.length > 0 && (filePath.startsWith(path) || path.startsWith(filePath));
    });
  }, [nodes]);

  return (
    <div
      className="island-cabin"
      role="dialog"
      aria-modal={false}
      aria-label={isTeam ? "团队协同舱" : "个人同步舱"}
      data-testid="island-cabin"
      data-kind={presence.kind}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="ic-head">
        <div className="ic-head-main">
          <span className="ic-eyebrow">{isTeam ? "协同舱" : "个人看板"}</span>
          <h2 className="ic-title">{presence.spaceName}</h2>
          <p className="ic-sub">
            {isTeam
              ? `在线 ${presence.onlineCount}/${presence.memberCount}`
              : `${presence.cardCount} 张卡 · 仅你可见`}
            {isTeam && pendingSeals.length > 0 ? ` · ${pendingSeals.length} 待印鉴` : ""}
            {isTeam && conflicts.length > 0 ? ` · ${conflicts.length} 处撞车` : ""}
          </p>
        </div>
        <button type="button" className="ic-close" onClick={onClose} aria-label="收起协同舱">
          收起
        </button>
      </header>

      <div className="ic-body">
        {personalBoards !== undefined ? (
          <section className="ic-block" aria-label="切换看板">
            <div className="ic-block-head">
              <h3 className="ic-block-title">看板</h3>
              <span className="ic-block-note">个人与团队</span>
            </div>
            <div className="island-board-list">
              {personalBoards.map((board) => {
                const active = activeBoardScope === "personal" && activeBoardId === board.id;
                return (
                  <button
                    key={board.id}
                    type="button"
                    className={`island-board-item${active ? " is-active" : ""}`}
                    onClick={() => onSelectPersonalBoard?.(board.id)}
                  >
                    <span>{board.name}</span>
                    <small>{active ? "当前" : "个人"}</small>
                  </button>
                );
              })}
              {(teams ?? []).map((team) => {
                const active = activeBoardScope === "team" && activeBoardId === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    className={`island-board-item${active ? " is-active" : ""}`}
                    onClick={() => onSelectTeam?.(team.id)}
                  >
                    <span>{team.name}</span>
                    <small>{active ? "当前" : "团队"}</small>
                  </button>
                );
              })}
            </div>
            {onCreatePersonalBoard ? (
              <form
                className="island-new-board"
                onSubmit={(event) => {
                  event.preventDefault();
                  const trimmed = newBoardName.trim();
                  if (!trimmed) return;
                  onCreatePersonalBoard(trimmed);
                  setNewBoardName("");
                }}
              >
                <input
                  value={newBoardName}
                  placeholder="新建个人看板…"
                  aria-label="新建个人看板名称"
                  onChange={(event) => setNewBoardName(event.target.value)}
                />
                <button type="submit">新建</button>
              </form>
            ) : null}
          </section>
        ) : null}
        {isTeam ? (
          <section className="ic-block" aria-label="在线席位">
            <div className="ic-block-head">
              <h3 className="ic-block-title">在线席位</h3>
              <span className="ic-block-note">点名字聚焦</span>
            </div>
            {seats.length === 0 ? (
              <p className="ic-empty">协同平稳，暂无在线席位</p>
            ) : (
              <ul className="ic-seats">
                {seats.map(({ load: seat, online }) => {
                  const lit = spotlightUserId === seat.userId;
                  return (
                    <li key={seat.userId} className="ic-seat" data-lit={lit ? "true" : "false"}>
                      <button
                        type="button"
                        className="ic-seat-name"
                        aria-pressed={lit}
                        aria-label={`聚焦 ${seat.displayName}`}
                        onClick={() => toggleSpotlight(seat.userId)}
                      >
                        <span className="ic-seat-dot" data-online={online ? "true" : "false"} aria-hidden="true" />
                        {seat.displayName}
                      </button>
                      <span className="ic-seat-bar" aria-hidden="true">
                        <i style={{ width: `${Math.round((seat.open / maxOpen) * 100)}%` }} />
                      </span>
                      <span className="ic-seat-count">
                        未完成 {seat.open} · 待验收 {seat.inReview}
                        {seat.blocked > 0 ? ` · 卡住 ${seat.blocked}` : ""}
                      </span>
                      <button
                        type="button"
                        className="ic-seat-nudge"
                        onClick={() => void nudgeSeat(seat)}
                        aria-label={`催办 ${seat.displayName}`}
                      >
                        催办
                      </button>
                      <button
                        type="button"
                        className="ic-seat-follow"
                        aria-pressed={followedUserId === seat.userId}
                        aria-label={`${followedUserId === seat.userId ? "停止跟随" : "跟随"} ${seat.displayName}`}
                        onClick={() => {
                          setSpotlight(seat.userId);
                          setFollowedUser(followedUserId === seat.userId ? null : seat.userId);
                        }}
                      >
                        {followedUserId === seat.userId ? "停止" : "跟随"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <section className="ic-block ic-personal-state" aria-label="个人同步">
            <div>
              <span className="ic-personal-mark">私</span>
              <div>
                <h3 className="ic-block-title">个人私密</h3>
                <p className="ic-empty">仅你可见 · {presence.cardCount} 张卡</p>
              </div>
            </div>
            <p className="ic-personal-note">画桌改动即时保存；团队协同从顶部灵动岛进入。</p>
          </section>
        )}

        {isTeam && pendingSeals.length > 0 ? (
          <section className="ic-block" aria-label="待落印">
            <div className="ic-block-head">
              <h3 className="ic-block-title">待落印</h3>
              <span className="ic-block-note">{pendingSeals.length}</span>
            </div>
            <ul className="ic-list">
              {pendingSeals.slice(0, 4).map((node) => (
                <li key={node.id} className="ic-row">
                  <span className="ic-row-main">
                    <b className="ic-code">{node.code}</b>
                    {node.title}
                  </span>
                  <span className="ic-row-meta">{node.ownerName || "待认领"}</span>
                  <button
                    type="button"
                    className="ic-seal"
                    onClick={() => void seal(node.id)}
                    aria-label={`落印 ${node.code}`}
                  >
                    落印
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {isTeam && conflicts.length > 0 ? (
          <section className="ic-block" aria-label="撞车">
            <div className="ic-block-head">
              <h3 className="ic-block-title">撞车</h3>
              <span className="ic-block-note">{conflicts.length}</span>
            </div>
            <ul className="ic-list">
              {conflicts.slice(0, 4).map((conflict) => {
                const repo = pickRepoFor(conflict.filePath);
                return (
                  <li key={`${conflict.repoFingerprint}:${conflict.filePath}`} className="ic-row ic-row-conflict">
                    <span className="ic-row-main">
                      <b className="ic-path">{conflict.filePath}</b>
                      {conflict.actors.map((actor) => `${actor.displayName}·${actor.branch}`).join(" / ")}
                    </span>
                    {repo !== undefined ? (
                      <button
                        type="button"
                        className="ic-split"
                        onClick={() => void splitWorktree(repo.id)}
                        aria-label={`分列工作树 ${repo.code}`}
                      >
                        <ScissorsIcon />
                        分列
                      </button>
                    ) : (
                      <span className="ic-row-meta">{KIND_LABEL.repo}卡未建</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>

      <footer className="ic-foot">
        <span className="ic-flash" role="status" aria-live="polite">{hint}</span>
        <nav className="ic-actions" aria-label="协同舱入口">
          <button type="button" onClick={() => { onClose(); useBlueprintStore.getState().openOverlay("knowledge"); }}>脉络</button>
          <button type="button" aria-label="团队与好友" onClick={() => openModal("team")}>团队</button>
          <button type="button" aria-label="模型网关" onClick={() => openModal("model")}>模型</button>
          <button type="button" onClick={() => openModal("openPlatform")}>开放平台</button>
          <button type="button" onClick={() => openModal("settings")}>设置</button>
        </nav>
      </footer>
    </div>
  );
}
