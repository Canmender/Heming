/**
 * 左上角：多空间（个人空间 + 多团队）× 多看板切换器 + 看板全景概览（参考实现）。
 *
 * 落地目标：
 * - `packages/web/src/components/workspace/SpaceBoardSwitcher.tsx`
 * - `packages/web/src/components/workspace/BoardExposeOverlay.tsx`
 */
import { useEffect, useState } from "react";
import { useWorkspaceStore } from "./space-board.store.js";
import "./v2-capsule-and-switcher.css";

export interface SpaceBoardSwitcherProps {
  onCreateCard: () => void;
}

export function SpaceBoardSwitcher({ onCreateCard }: SpaceBoardSwitcherProps) {
  const {
    spaces,
    activeSpaceId,
    activeBoardId,
    switcherOpen,
    setSwitcherOpen,
    setExposeOpen,
    switchBoard,
    createBoard,
    createTeam,
  } = useWorkspaceStore();

  const [hoverSpaceId, setHoverSpaceId] = useState<string | null>(activeSpaceId);

  useEffect(() => {
    if (switcherOpen) setHoverSpaceId(activeSpaceId);
  }, [activeSpaceId, switcherOpen]);

  // Ctrl/Cmd + E 打开或关闭看板全景
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        const cur = useWorkspaceStore.getState().exposeOpen;
        setExposeOpen(!cur);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setExposeOpen]);

  const activeSpace = spaces.find((s) => s.id === activeSpaceId) ?? spaces[0] ?? null;
  const activeBoard =
    activeSpace?.boards.find((b) => b.id === activeBoardId) ?? activeSpace?.boards[0] ?? null;
  const previewSpace = spaces.find((s) => s.id === hoverSpaceId) ?? activeSpace;

  const handleCreateBoard = async (spaceId: string) => {
    const name = window.prompt("新看板名称（空白画桌）", "新蓝图看板");
    if (name) await createBoard(spaceId, name);
  };

  const handleCreateTeam = async () => {
    const name = window.prompt("新团队名称", "新协同团队");
    if (name) await createTeam(name);
  };

  return (
    <>
      <header className="v2-topbar-left">
        <button
          type="button"
          className="v2-pill-btn"
          aria-expanded={switcherOpen}
          onClick={() => setSwitcherOpen(!switcherOpen)}
        >
          <span className={`v2-space-dot v2-space-dot--${activeSpace?.accent ?? "sage"}`} />
          <span>{activeSpace?.name ?? "个人空间"}</span>
          <span className="v2-seg-sep">/</span>
          <span className="v2-board-label">{activeBoard?.name ?? "未选择看板"}</span>
        </button>

        <button
          type="button"
          className="v2-pill-btn v2-pill-btn--icon"
          title="看板全景 (Ctrl+E)"
          aria-label="看板全景"
          onClick={() => setExposeOpen(true)}
        >
          ⊞
        </button>

        <button
          type="button"
          className="v2-pill-btn v2-pill-btn--cinnabar"
          onClick={onCreateCard}
        >
          ＋ 建卡
        </button>
      </header>

      {switcherOpen && previewSpace && (
        <div className="v2-switcher-pop" role="menu" aria-label="切换空间与看板">
          <div className="v2-switcher-grid">
            <div className="v2-switcher-col v2-switcher-col--spaces">
              <div className="v2-switcher-heading">空间</div>
              {spaces.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className={`v2-switcher-item ${sp.id === previewSpace.id ? "v2-switcher-item--active" : ""}`}
                  onMouseEnter={() => setHoverSpaceId(sp.id)}
                  onClick={() => {
                    if (sp.boards[0]) void switchBoard(sp.id, sp.boards[0].id);
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                    <span className={`v2-space-dot v2-space-dot--${sp.accent}`} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {sp.name}
                    </span>
                  </span>
                  <span className="v2-switcher-count">{sp.boards.length}</span>
                </button>
              ))}
              <button
                type="button"
                className="v2-switcher-item v2-switcher-item--create"
                onClick={() => void handleCreateTeam()}
              >
                ＋ 新建团队
              </button>
            </div>

            <div className="v2-switcher-col">
              <div className="v2-switcher-heading">{previewSpace.name} · 看板</div>
              {previewSpace.boards.map((bd) => {
                const isCur = previewSpace.id === activeSpaceId && bd.id === activeBoardId;
                return (
                  <button
                    key={bd.id}
                    type="button"
                    className={`v2-switcher-item ${isCur ? "v2-switcher-item--active" : ""}`}
                    onClick={() => void switchBoard(previewSpace.id, bd.id)}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {bd.name}
                    </span>
                    <span className="v2-switcher-count">{bd.nodeCount} 卡</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="v2-switcher-item v2-switcher-item--create"
                onClick={() => void handleCreateBoard(previewSpace.id)}
              >
                ＋ 新建空白看板
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 看板全景概览弹窗（复用 v2-shell.css 的 .v2-overlay-* 外壳）。 */
export function BoardExposeOverlay() {
  const {
    spaces,
    activeSpaceId,
    activeBoardId,
    exposeOpen,
    setExposeOpen,
    switchBoard,
    createBoard,
    createTeam,
  } = useWorkspaceStore();

  useEffect(() => {
    if (!exposeOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExposeOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [exposeOpen, setExposeOpen]);

  if (!exposeOpen) return null;

  return (
    <div className="v2-overlay-layer" role="dialog" aria-modal="true" aria-label="全部空间与看板">
      <div className="v2-overlay-veil" onClick={() => setExposeOpen(false)} />
      <div className="v2-overlay-panel">
        <div className="v2-overlay-head">
          <div>
            <h2 className="v2-overlay-title">全部空间与看板</h2>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="v2-pill-btn"
              onClick={async () => {
                const name = window.prompt("新团队名称", "新协同团队");
                if (name) await createTeam(name);
              }}
            >
              ＋ 新建团队
            </button>
            <button
              type="button"
              className="v2-overlay-close"
              onClick={() => setExposeOpen(false)}
            >
              关闭 Esc
            </button>
          </div>
        </div>

        <div className="v2-overlay-body" style={{ display: "flex", flexDirection: "column", gap: 20, paddingTop: 16 }}>
          {spaces.map((sp) => (
            <section key={sp.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span className={`v2-space-dot v2-space-dot--${sp.accent}`} />
                <strong>{sp.name}</strong>
                <span style={{ fontSize: "var(--v2-text-micro)", color: "var(--v2-muted)" }}>
                  {sp.kind === "personal" ? "个人私密" : `${sp.memberCount} 成员`}
                </span>
              </div>

              <div className="v2-expose-grid">
                {sp.boards.map((bd) => {
                  const isActive = sp.id === activeSpaceId && bd.id === activeBoardId;
                  return (
                    <button
                      key={bd.id}
                      type="button"
                      className={`v2-expose-card ${isActive ? "v2-expose-card--active" : ""}`}
                      onClick={() => void switchBoard(sp.id, bd.id)}
                    >
                      <div className="v2-expose-thumb">
                        {bd.previewNodes.length === 0 ? (
                          <span
                            style={{
                              position: "absolute",
                              inset: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "var(--v2-text-micro)",
                              color: "var(--v2-muted)",
                            }}
                          >
                            空白画桌
                          </span>
                        ) : (
                          bd.previewNodes.slice(0, 8).map((n, idx) => (
                            <span
                              key={idx}
                              className={`v2-expose-node ${n.status === "doing" ? "v2-expose-node--doing" : ""}`}
                              style={{
                                left: Math.max(6, Math.min(148, (n.x / 1000) * 165)),
                                top: Math.max(6, Math.min(60, (n.y / 520) * 70)),
                              }}
                            />
                          ))
                        )}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: "var(--v2-text-small)" }}>{bd.name}</div>
                      <div style={{ fontSize: "var(--v2-text-micro)", color: "var(--v2-muted)" }}>
                        {bd.nodeCount} 张卡片 · {bd.wireCount} 条连线
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="v2-expose-card"
                  style={{
                    borderStyle: "dashed",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: 126,
                    color: "var(--v2-ink-soft)",
                  }}
                  onClick={async () => {
                    const name = window.prompt("新看板名称（空白画桌）", "新蓝图看板");
                    if (name) await createBoard(sp.id, name);
                  }}
                >
                  ＋ 新建空白看板
                </button>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
