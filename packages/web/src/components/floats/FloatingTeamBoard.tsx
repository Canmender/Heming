/**
 * 右侧悬浮的团队看板：按人看席位的开放量、就地催办/派活、认领选中卡、一键出本周周报。
 *
 * 数据全部来自 `useBlueprintStore`，不发任何请求；收起后变回贴右缘的「看板」实体球。
 * 拖拽走 `useFloatDrag`（offset 落 store，便于切换页面后还留在原处）。
 */
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import type { TeamMemberBrief } from "../../lib/v2Api.js";
import type { BlueprintNodeDTO, WorkItemStatus } from "../../lib/v2Contract.js";
import { seatLoads } from "../../lib/blueprint/derive.js";
import type { MemberSeatLoad } from "../../lib/blueprint/derive.js";
import { blueprintWeeklyMarkdown } from "../../lib/floats/report.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { useAuthStore } from "../../store/auth.js";
import { useFloatDrag } from "./useFloatDrag.js";
import "../../styles/v2-floats.css";

const PANEL_RIGHT = 18;
const PANEL_TOP = "50%";

const NUDGEABLE_STATUSES: ReadonlySet<WorkItemStatus> = new Set<WorkItemStatus>([
  "active",
  "changes_needed",
  "handoff_ready",
]);

const STATUS_PRIORITY: WorkItemStatus[] = ["active", "changes_needed", "handoff_ready"];

interface SeatRow {
  member: TeamMemberBrief;
  load: MemberSeatLoad;
}

function emptySeatLoad(userId: string, displayName: string): MemberSeatLoad {
  return { userId, displayName, open: 0, active: 0, handoffReady: 0, inReview: 0, blocked: 0, total: 0 };
}

/** 席位按成员表走；成员表为空（只连了本机后端）时退回卡片上的 ownerName。 */
function buildSeatRows(members: readonly TeamMemberBrief[], nodes: readonly BlueprintNodeDTO[]): SeatRow[] {
  const loads = seatLoads(nodes);
  const byUser = new Map(loads.map((load) => [load.userId, load]));
  if (members.length === 0) {
    return loads.map((load) => ({
      member: { userId: load.userId, displayName: load.displayName, role: "member", online: false },
      load,
    }));
  }
  return members.map((member) => ({
    member,
    load:
      byUser.get(member.userId) ?? emptySeatLoad(member.userId, member.displayName),
  }));
}

/** 「催办」落到他手上最该动的那张卡：进行中优先，其次待修订、可交接。 */
function pickNudgeTarget(
  nodes: readonly BlueprintNodeDTO[],
  userId: string,
): BlueprintNodeDTO | null {
  const owned = nodes.filter(
    (node) => node.ownerId === userId && node.status && NUDGEABLE_STATUSES.has(node.status),
  );
  for (const status of STATUS_PRIORITY) {
    const match = owned.find((node) => node.status === status);
    if (match) return match;
  }
  return null;
}

/** 认领与派活都要求「自己」是当前真实登录用户，不再回退到占位成员。 */
function resolveSelf(members: readonly TeamMemberBrief[]): TeamMemberBrief {
  const user = useAuthStore.getState().user;
  const self = user ? members.find((member) => member.userId === user.id) : undefined;
  const owner = members.find((member) => member.role === "owner");
  return (
    self ??
    (user
      ? { userId: user.id, displayName: user.displayName, role: "owner", online: true }
      : owner ?? members[0] ?? { userId: "local-user", displayName: "本地用户", role: "owner", online: true })
  );
}

export function TeamBoardOrb(): ReactElement {
  const nodes = useBlueprintStore((state) => state.nodes);
  const setBoardExpanded = useBlueprintStore((state) => state.setBoardExpanded);
  const openCount = useMemo(
    () => seatLoads(nodes).reduce((sum, seat) => sum + seat.open, 0),
    [nodes],
  );
  const label = openCount > 0 ? `展开团队看板，还有 ${openCount} 件没做完` : "展开团队看板";

  return (
    <button
      type="button"
      className="fl-orb fl-orb-board fl-orb-breathe"
      data-testid="team-board-orb"
      aria-label={label}
      aria-expanded={false}
      onClick={() => setBoardExpanded(true)}
    >
      <span className="fl-orb-label">看板</span>
      {openCount > 0 ? (
        <span className="fl-orb-count" aria-hidden="true">
          {openCount > 99 ? "99+" : openCount}
        </span>
      ) : null}
    </button>
  );
}

export function FloatingTeamBoard(): ReactElement {
  const nodes = useBlueprintStore((state) => state.nodes);
  const members = useBlueprintStore((state) => state.members);
  const teamName = useBlueprintStore((state) => state.teamName);
  const localOnly = useBlueprintStore((state) => state.localOnly);
  const conflicts = useBlueprintStore((state) => state.conflicts);
  const selectedNodeId = useBlueprintStore((state) => state.selectedNodeId);
  const spotlightUserId = useBlueprintStore((state) => state.spotlightUserId);
  const boardExpanded = useBlueprintStore((state) => state.boardExpanded);
  const boardOffset = useBlueprintStore((state) => state.boardOffset);
  const setSpotlight = useBlueprintStore((state) => state.setSpotlight);
  const setBoardExpanded = useBlueprintStore((state) => state.setBoardExpanded);
  const updateNode = useBlueprintStore((state) => state.updateNode);
  const nudgeNode = useBlueprintStore((state) => state.nudge);

  const { panelRef, handleProps, dragging } = useFloatDrag("board");
  const [hint, setHint] = useState<string | null>(null);
  const [rowHints, setRowHints] = useState<Record<string, string>>({});
  const [reportOpen, setReportOpen] = useState(false);

  const rows = useMemo(() => buildSeatRows(members, nodes), [members, nodes]);
  const onlineCount = useMemo(() => members.filter((member) => member.online).length, [members]);
  const selectedNode = useMemo(
    () => (selectedNodeId ? (nodes.find((node) => node.id === selectedNodeId) ?? null) : null),
    [nodes, selectedNodeId],
  );
  const self = useMemo(() => resolveSelf(members), [members]);
  const report = useMemo(
    () => blueprintWeeklyMarkdown({ teamName, members, nodes, conflicts }),
    [teamName, members, nodes, conflicts],
  );

  const setRowHint = useCallback((userId: string, text: string) => {
    setRowHints((prev) => ({ ...prev, [userId]: text }));
  }, []);

  const confirmOwner = useCallback(
    (nodeId: string, member: TeamMemberBrief): boolean => {
      const after = useBlueprintStore.getState().nodes.find((node) => node.id === nodeId);
      return after?.ownerId === member.userId;
    },
    [],
  );

  const claimSelected = useCallback(async () => {
    if (!selectedNode) {
      setHint("未选中卡片");
      return;
    }
    try {
      await updateNode(selectedNode.id, { ownerId: self.userId, ownerName: self.displayName });
      setHint(
        confirmOwner(selectedNode.id, self)
          ? `认下了：${selectedNode.code} · ${selectedNode.title}`
          : `没认下来：${selectedNode.code} 还在别人名下，再看一眼桌上。`,
      );
    } catch (error) {
      setHint(`没认下来：${error instanceof Error ? error.message : "桌上没接住"}`);
    }
  }, [confirmOwner, selectedNode, self, updateNode]);

  const nudgeRow = useCallback(
    async (row: SeatRow) => {
      const target = pickNudgeTarget(nodes, row.member.userId);
      if (!target) {
        setRowHint(row.member.userId, "他手上没有正在动的卡");
        return;
      }
      try {
        const result = await nudgeNode(target.id);
        setRowHint(
          row.member.userId,
          result.ok
            ? `已催办 ${target.code}（第 ${result.nudgeCount} 次）`
            : result.message,
        );
      } catch (error) {
        setRowHint(
          row.member.userId,
          `没催成：${error instanceof Error ? error.message : "桌上没接住"}`,
        );
      }
    },
    [nudgeNode, nodes, setRowHint],
  );

  const assignRow = useCallback(
    async (row: SeatRow) => {
      if (!selectedNode) {
        setRowHint(row.member.userId, "未选中卡片");
        return;
      }
      try {
        await updateNode(selectedNode.id, {
          ownerId: row.member.userId,
          ownerName: row.member.displayName,
        });
        setRowHint(
          row.member.userId,
          confirmOwner(selectedNode.id, row.member)
            ? `派给了 ${row.member.displayName}：${selectedNode.code}`
            : "没派出去，再看一眼桌上",
        );
      } catch (error) {
        setRowHint(
          row.member.userId,
          `没派成：${error instanceof Error ? error.message : "桌上没接住"}`,
        );
      }
    },
    [confirmOwner, selectedNode, setRowHint, updateNode],
  );

  const toggleSpotlight = useCallback(
    (userId: string) => {
      setSpotlight(spotlightUserId === userId ? null : userId);
    },
    [setSpotlight, spotlightUserId],
  );

  const copyReport = useCallback(async () => {
    try {
      const clipboard = navigator.clipboard;
      if (!clipboard || typeof clipboard.writeText !== "function") {
        throw new Error("这台机器没有剪贴板");
      }
      await clipboard.writeText(report);
      setHint("周报已复制，可以直接贴进周会材料。");
    } catch (error) {
      setHint(`复制没成：${error instanceof Error ? error.message : "剪贴板不可用"}`);
    }
  }, [report]);

  if (!boardExpanded) return <TeamBoardOrb />;

  return (
    <div
      ref={panelRef}
      className="fl-panel fl-board"
      data-testid="floating-team-board"
      data-dragging={dragging ? "true" : undefined}
      data-offset={`${boardOffset.x},${boardOffset.y}`}
      style={{
        right: PANEL_RIGHT,
        top: PANEL_TOP,
        transform: `translateY(-50%) translate(${boardOffset.x}px, ${boardOffset.y}px)`,
      }}
      role="region"
      aria-label="团队看板"
    >
      <div className="fl-head" data-testid="team-board-drag" {...handleProps} title="按住拖动看板">
        <h2 className="fl-head-title">团队看板</h2>
        <span className="fl-head-sub">
          {teamName || "个人桌面"} · {onlineCount} 人在线{localOnly ? " · 本机" : ""}
        </span>
        <button
          type="button"
          className="fl-head-collapse"
          aria-label="收起团队看板"
          aria-expanded={true}
          onClick={() => setBoardExpanded(false)}
        >
          收起
        </button>
      </div>

      <div className="fl-board-body">
        <ul className="fl-seats" aria-label="按人分的席位">
          {rows.map((row) => {
            const lit = spotlightUserId === row.member.userId;
            return (
              <li
                key={row.member.userId}
                className="fl-seat"
                data-spotlit={lit ? "true" : undefined}
                data-online={row.member.online ? "true" : "false"}
              >
                <div className="fl-seat-top">
                  <button
                    type="button"
                    className="fl-seat-name"
                    aria-label={row.member.displayName}
                    aria-pressed={lit}
                    title={lit ? "取消聚焦" : "聚焦"}
                    onClick={() => toggleSpotlight(row.member.userId)}
                  >
                    <span
                      className="fl-seat-dot"
                      data-online={row.member.online ? "true" : "false"}
                      aria-hidden="true"
                    />
                    {row.member.displayName}
                  </button>
                  <span className="fl-seat-counts">
                    未完成 {row.load.open} · 待验收 {row.load.inReview} · 卡住 {row.load.blocked}
                  </span>
                </div>
                <div className="fl-seat-actions">
                  <button
                    type="button"
                    className="fl-chip"
                    aria-label={`催办 ${row.member.displayName}`}
                    onClick={() => void nudgeRow(row)}
                  >
                    催办
                  </button>
                  <button
                    type="button"
                    className="fl-chip"
                    aria-label={`派活给 ${row.member.displayName}`}
                    onClick={() => void assignRow(row)}
                  >
                    派活
                  </button>
                </div>
                {rowHints[row.member.userId] ? (
                  <p className="fl-hint" role="status">
                    {rowHints[row.member.userId]}
                  </p>
                ) : null}
              </li>
            );
          })}
          {rows.length === 0 ? <li className="fl-empty">暂无成员</li> : null}
        </ul>

        <section className="fl-board-actions" aria-label="看板动作">
          <p className="fl-board-bound">
            {selectedNode ? (
              <>
                当前选中 <code className="fl-code">{selectedNode.code}</code> {selectedNode.title}
              </>
            ) : (
              "未选中卡片"
            )}
          </p>
          <div className="fl-action-row">
            <button type="button" className="fl-button" disabled={!selectedNode} onClick={() => void claimSelected()}>
              认领
            </button>
            <button
              type="button"
              className="fl-button"
              aria-expanded={reportOpen}
              aria-controls="fl-board-report"
              onClick={() => setReportOpen((open) => !open)}
            >
              本周周报
            </button>
            <button type="button" className="fl-button" onClick={() => void copyReport()}>
              复制周报
            </button>
          </div>
          <p className="fl-hint" role="status" data-testid="board-hint">
            {hint ?? ""}
          </p>
          {reportOpen ? (
            <pre className="fl-report" id="fl-board-report" data-testid="board-report-preview">
              {report}
            </pre>
          ) : null}
        </section>
      </div>
    </div>
  );
}
