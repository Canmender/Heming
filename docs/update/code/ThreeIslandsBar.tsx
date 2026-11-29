import React, { useEffect, useState } from "react";
import type {
  IslandSlot,
  ScheduleCandidate,
  SystemPersonalBoardKind,
} from "./types_and_contracts.js";

export interface PersonalBoardSummary {
  id: string;
  name: string;
  cardCount: number;
  isSystemBuiltIn?: boolean;
  systemKind?: SystemPersonalBoardKind;
}

export interface TeamSummary {
  id: string;
  name: string;
  onlineCount: number;
  pendingReviewCount: number;
}

export interface NextCourseHint {
  courseName: string;
  timeRange: string;
  classroom?: string;
}

export interface ThreeIslandsBarProps {
  personalBoards: PersonalBoardSummary[];
  activePersonalBoardId: string;
  pendingCandidates: ScheduleCandidate[];
  lastSyncedAtLabel: string | null;
  lastSyncPurged: boolean;
  nextCourse: NextCourseHint | null;
  activeTeam: TeamSummary | null;
  infohubHealthy: boolean;
  llmConfigured: boolean;
  onSelectPersonalBoard: (boardId: string) => void;
  onSyncInfohub: () => void;
  onApproveCandidate: (candidate: ScheduleCandidate) => void;
  onDismissCandidate: (candidateId: string) => void;
  onOpenTimetableImport: () => void;
  onRunAutoSchedule: () => void;
  onOpenTeamModal: () => void;
  onOpenModelSettings: () => void;
  onOpenInfohubSettings: () => void;
  onToggleDesktopTray: () => void;
}

/**
 * 顶部三灵动岛组件骨架（左：个人 · 中：团队 · 右：设置）。
 *
 * 布局约束：
 * - 固定于顶部 top: 12px，左右留白避开右侧 140px Windows 原生三键；
 * - 任一时刻仅允许一颗岛处于展开状态（互斥展开），按 Esc 立即收起；
 * - 黑曜石底色 #1B1917、暖白文字 #F5F2EB、朱砂提醒 #C84B31。
 */
export function ThreeIslandsBar({
  personalBoards,
  activePersonalBoardId,
  pendingCandidates,
  lastSyncedAtLabel,
  lastSyncPurged,
  nextCourse,
  activeTeam,
  infohubHealthy,
  llmConfigured,
  onSelectPersonalBoard,
  onSyncInfohub,
  onApproveCandidate,
  onDismissCandidate,
  onOpenTimetableImport,
  onRunAutoSchedule,
  onOpenTeamModal,
  onOpenModelSettings,
  onOpenInfohubSettings,
  onToggleDesktopTray,
}: ThreeIslandsBarProps) {
  const [activeSlot, setActiveSlot] = useState<IslandSlot | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveSlot(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleSlot = (slot: IslandSlot) => {
    setActiveSlot((prev) => (prev === slot ? null : slot));
  };

  const activeBoard =
    personalBoards.find((b) => b.id === activePersonalBoardId) ?? personalBoards[0];

  const pillBaseStyle: React.CSSProperties = {
    background: "#1B1917",
    color: "#F5F2EB",
    border: "1px solid rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
    height: 36,
    padding: "0 14px",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
    fontSize: 12.5,
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
    pointerEvents: "auto",
  };

  const panelStyle: React.CSSProperties = {
    position: "absolute",
    top: 44,
    background: "#1B1917",
    color: "#F5F2EB",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: 20,
    padding: 16,
    width: 340,
    boxShadow: "0 16px 40px rgba(0, 0, 0, 0.28)",
    pointerEvents: "auto",
    zIndex: 70,
  };

  return (
    <div
      data-testid="three-islands-bar"
      style={{
        position: "absolute",
        top: 12,
        left: 16,
        right: 148,
        zIndex: 62,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        pointerEvents: "none",
      }}
    >
      {/* 左岛：个人（个人看板、聊天日程同步、大学课表、一键智能排程） */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          aria-expanded={activeSlot === "personal"}
          onClick={() => toggleSlot("personal")}
          style={pillBaseStyle}
        >
          <span>个人 · {activeBoard?.name ?? "个人看板（默认）"}</span>
          {pendingCandidates.length > 0 && (
            <span
              style={{
                background: "#C84B31",
                color: "#F5F2EB",
                borderRadius: 999,
                padding: "1px 7px",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {pendingCandidates.length}
            </span>
          )}
          {nextCourse && (
            <span style={{ opacity: 0.72, fontSize: 11.5 }}>
              {nextCourse.courseName} {nextCourse.timeRange}
            </span>
          )}
        </button>

        {activeSlot === "personal" && (
          <div style={{ ...panelStyle, left: 0 }} role="dialog" aria-label="个人灵动岛面板">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <strong>个人工作台</strong>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={onSyncInfohub}>
                  更新日志（阅后即焚）
                </button>
                <button type="button" onClick={onOpenTimetableImport}>
                  导入课表
                </button>
                <button type="button" onClick={onRunAutoSchedule}>
                  一键排程
                </button>
              </div>
            </div>

            <div style={{ fontSize: 11, opacity: 0.68, marginBottom: 12 }}>
              {lastSyncedAtLabel
                ? `上次更新：${lastSyncedAtLabel} · ${lastSyncPurged ? "原始聊天已清除" : "待清理"}`
                : "点击「更新日志」按需采集 QQ/微信，编排完成后自动清除原始消息"}
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, opacity: 0.65, marginBottom: 6 }}>
                个人隐私面板（日计划 / 周计划为系统内置，不可删除或重命名）
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {personalBoards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    data-system-builtin={board.isSystemBuiltIn ? "true" : "false"}
                    onClick={() => onSelectPersonalBoard(board.id)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 999,
                      border:
                        board.id === activePersonalBoardId
                          ? "1px solid #C84B31"
                          : "1px solid rgba(255,255,255,0.14)",
                      background: board.isSystemBuiltIn ? "rgba(200,75,49,0.12)" : "transparent",
                      color: "#F5F2EB",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    {board.isSystemBuiltIn && (
                      <span style={{ fontSize: 10, color: "#C84B31", fontWeight: 600 }}>内置</span>
                    )}
                    <span>
                      {board.name} ({board.cardCount})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, opacity: 0.65, marginBottom: 6 }}>
                已分析日志待入画桌 ({pendingCandidates.length})
              </div>
              {pendingCandidates.length === 0 ? (
                <div style={{ fontSize: 12, opacity: 0.6 }}>
                  暂无待入桌日志，点击右上「更新日志（阅后即焚）」按需更新
                </div>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                  {pendingCandidates.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      style={{
                        padding: 8,
                        borderRadius: 10,
                        background: "rgba(255,255,255,0.05)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{item.title}</div>
                        <div style={{ fontSize: 11, opacity: 0.68 }}>
                          {item.originLabel} · {item.durationMin}m · {item.logSummary}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                        <button type="button" onClick={() => onApproveCandidate(item)}>
                          落卡
                        </button>
                        <button type="button" onClick={() => onDismissCandidate(item.id)}>
                          忽略
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 中岛：团队（团队切换、成员印章、实时协作状态） */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          aria-expanded={activeSlot === "team"}
          onClick={() => toggleSlot("team")}
          style={pillBaseStyle}
        >
          <span>团队 · {activeTeam ? activeTeam.name : "未进入团队"}</span>
          {activeTeam && (
            <span style={{ opacity: 0.72, fontSize: 11.5 }}>
              {activeTeam.onlineCount} 在线
              {activeTeam.pendingReviewCount > 0 ? ` · ${activeTeam.pendingReviewCount} 待验收` : ""}
            </span>
          )}
        </button>

        {activeSlot === "team" && (
          <div
            style={{ ...panelStyle, left: "50%", transform: "translateX(-50%)" }}
            role="dialog"
            aria-label="团队灵动岛面板"
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <strong>团队共创</strong>
              <button type="button" onClick={onOpenTeamModal}>
                管理团队与好友
              </button>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              拖拽个人画桌卡片至此胶囊可将任务流转至团队流程图；在团队画桌可拖拽成员头像为卡片盖章。
            </div>
          </div>
        )}
      </div>

      {/* 右岛：设置（模型、InfoHub 数据源与脱敏、桌面常驻） */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          aria-expanded={activeSlot === "settings"}
          onClick={() => toggleSlot("settings")}
          style={pillBaseStyle}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: infohubHealthy && llmConfigured ? "#4ADE80" : "#C84B31",
            }}
          />
          <span>设置</span>
        </button>

        {activeSlot === "settings" && (
          <div style={{ ...panelStyle, right: 0, width: 280 }} role="dialog" aria-label="设置灵动岛面板">
            <div style={{ fontWeight: 600, marginBottom: 10 }}>系统与隐私设置</div>
            <div style={{ display: "grid", gap: 8 }}>
              <button type="button" onClick={onOpenModelSettings}>
                模型 API 与 VLM 识图配置 {llmConfigured ? "（已就绪）" : "（待配置）"}
              </button>
              <button type="button" onClick={onOpenInfohubSettings}>
                InfoHub 聊天源与 PII 脱敏 {infohubHealthy ? "（正常）" : "（未启动）"}
              </button>
              <button type="button" onClick={onToggleDesktopTray}>
                切换桌面常驻灵动岛 / 托盘模式
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
