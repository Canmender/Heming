/**
 * 团队指挥舱：从顶部灵动岛向下展开的整块协作面板。
 *
 * 为什么放在岛里而不是单开一页：v2 没有主导航，团队的全部调度入口都在岛上——
 * 席位负荷看谁手上压着活、待落印队列处理最后一道验收、撞车区直接分列工作树，
 * 四个外围入口（团队与好友 / 模型网关 / 设置 / 开放平台）从这里挂载。
 *
 * 视觉：深色端砚底 + 宣纸字，和岛本体同一族；不用气泡、不用渐变、不加发光。
 * 数据全部来自 store/blueprint（画桌状态），所以舱里点「落印」画桌会同步变。
 */
import { useCallback, useMemo, useState } from "react";
import { KIND_LABEL, seatLoads, type MemberSeatLoad } from "../../lib/blueprint/derive.js";
import { getThemeMode, setThemeMode, watchThemeMode, type ThemeMode } from "../../lib/theme.js";
import { useThemeStore } from "../../store/theme.js";
import { useIslandPreferences, useIslandStore } from "../../store/island.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import "../../styles/v2-island-cabin.css";

const THEME_MODES: { id: ThemeMode; label: string }[] = [
  { id: "system", label: "跟随系统" },
  { id: "light", label: "明" },
  { id: "dark", label: "暗" },
];

/** 复制到剪贴板：没有公共工具，按仓库既有写法直接用 clipboard API 并吞掉失败。 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function buildMcpConfig(teamId: string): string {
  return [
    "{",
    '  "mcpServers": {',
    '    "heming-team": {',
    '      "command": "heming",',
    '      "args": ["mcp", "serve"],',
    '      "env": {',
    `        "HEMING_TEAM_ID": "${teamId}",`,
    '        "HEMING_OPEN_TOKEN": "hmk_live_<在开放平台签发的令牌>"',
    "      }",
    "    }",
    "  }",
    "}",
  ].join("\n");
}

function buildSubmitExample(teamId: string): string {
  return [
    "# 统一提交：外部编辑器做完一项，把凭证交回来等落印",
    `curl -X POST http://127.0.0.1:3000/api/v2/external/work-items/<nodeId>/submit \\`,
    '  -H "Authorization: Bearer hmk_live_<令牌>" \\',
    '  -H "Content-Type: application/json" \\',
    '  -H "Idempotency-Key: $(uuidgen)" \\',
    `  -d '{"teamId":"${teamId}","intentSummary":"改了什么、为什么","touchedFiles":[{"path":"src/app.ts","mode":"editing"}]}'`,
  ].join("\n");
}

/**
 * 内联剪刀图标：替掉字符剪刀（U+2702），审计按 Extended_Pictographic 数 emoji 会判红。
 * 14px 落在图标栅格上，颜色跟按钮文字，纯装饰对读屏隐藏。
 */
function ScissorsIcon() {
  return (
    <svg
      className="ic-split-icon"
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="3.2" cy="12" r="2.2" />
      <circle cx="12.8" cy="12" r="2.2" />
      <path d="M4.9 10.5 12.4 2.4M11.1 10.5 3.6 2.4" />
    </svg>
  );
}

/** 花名册上还没认领任何卡的人，照样占一个席位（0 负荷）。 */
function emptyLoad(userId: string, displayName: string): MemberSeatLoad {
  return {
    userId,
    displayName,
    open: 0,
    active: 0,
    handoffReady: 0,
    inReview: 0,
    blocked: 0,
    total: 0,
  };
}

export function IslandCabin({ onClose }: { onClose: () => void }) {
  const teamId = useBlueprintStore((s) => s.teamId);
  const teamName = useBlueprintStore((s) => s.teamName);
  const localOnly = useBlueprintStore((s) => s.localOnly);
  const members = useBlueprintStore((s) => s.members);
  const nodes = useBlueprintStore((s) => s.nodes);
  const conflicts = useBlueprintStore((s) => s.conflicts);
  const spotlightUserId = useBlueprintStore((s) => s.spotlightUserId);
  const setSpotlight = useBlueprintStore((s) => s.setSpotlight);
  const openModal = useBlueprintStore((s) => s.openModal);
  const openOverlay = useBlueprintStore((s) => s.openOverlay);
  const preferences = useIslandPreferences();
  const accent = useThemeStore((t) => t.accent);

  const [themeMode, setMode] = useState<ThemeMode>(() => getThemeMode());
  const [hint, setHint] = useState<string | null>(null);

  const loads = useMemo(() => seatLoads(nodes), [nodes]);
  /** 席位 = 团队花名册 ∪ 画桌上出现过的认领人；没有认领人就还没有席位。 */
  const seats = useMemo(() => {
    const byUser = new Map(loads.map((load) => [load.userId, load] as const));
    const rows = members.map((member) => {
      const load = byUser.get(member.userId);
      byUser.delete(member.userId);
      return { load: load ?? emptyLoad(member.userId, member.displayName), online: member.online };
    });
    for (const rest of byUser.values()) rows.push({ load: rest, online: false });
    return rows.sort((a, b) => b.load.open - a.load.open);
  }, [members, loads]);

  const pendingSeals = useMemo(() => nodes.filter((node) => node.status === "in_review"), [nodes]);
  const maxOpen = useMemo(() => Math.max(1, ...seats.map((seat) => seat.load.open)), [seats]);
  const onlineCount = members.filter((member) => member.online).length;
  const overloaded = seats.filter((seat) => seat.load.open >= 5).length;

  const flash = useCallback((text: string) => {
    setHint(text);
    window.setTimeout(() => setHint((current) => (current === text ? null : current)), 2600);
  }, []);

  const toggleSpotlight = useCallback(
    (userId: string) => {
      setSpotlight(spotlightUserId === userId ? null : userId);
    },
    [setSpotlight, spotlightUserId],
  );

  const nudgeSeat = useCallback(
    async (load: MemberSeatLoad) => {
      const target = nodes.find(
        (node) => node.ownerId === load.userId && (node.status === "active" || node.status === "changes_needed"),
      );
      if (target === undefined) {
        flash(`${load.displayName} 手上没有进行中的卡`);
        return;
      }
      const result = await useBlueprintStore.getState().nudge(target.id);
      flash(result.ok ? `已催办 ${load.displayName}：${target.code}` : result.message);
    },
    [flash, nodes],
  );

  const seal = useCallback(
    async (nodeId: string) => {
      const result = await useBlueprintStore.getState().reviewNode(nodeId, "accept");
      flash(
        result.ok
          ? result.unlockedNodeIds.length > 0
            ? `已落印，解锁 ${result.unlockedNodeIds.length} 张下游卡`
            : "已落印"
          : result.message,
      );
    },
    [flash],
  );

  const splitWorktree = useCallback(
    async (repoNodeId: string) => {
      const result = await useBlueprintStore.getState().splitWorktree(repoNodeId);
      flash(result.ok ? `已分列：${result.branch}` : result.message);
    },
    [flash],
  );

  const copy = useCallback(
    async (label: string, text: string) => {
      const ok = await copyText(text);
      flash(ok ? `已复制${label}` : "复制失败：请手动选中文本");
    },
    [flash],
  );

  const chooseTheme = useCallback(
    (next: ThemeMode) => {
      setMode(next);
      setThemeMode(next);
      watchThemeMode({ accent });
    },
    [accent],
  );

  const pickRepoFor = useCallback(
    (filePath: string) => {
      return nodes.find((node) => {
        if (node.kind !== "repo") return false;
        const path = typeof node.meta?.path === "string" ? node.meta.path : "";
        return path.length > 0 && (filePath.startsWith(path) || path.startsWith(filePath));
      });
    },
    [nodes],
  );

  return (
    <div
      className="island-cabin"
      role="dialog"
      aria-modal={false}
      aria-label="团队指挥舱"
      data-testid="island-cabin"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="ic-head">
        <div className="ic-head-main">
          <span className="ic-eyebrow">团队指挥舱</span>
          <h2 className="ic-title">
            {teamName}
            {localOnly ? <em className="ic-tag">本机草图</em> : null}
          </h2>
          <p className="ic-sub">
            {members.length > 0 ? `在线 ${onlineCount}/${members.length}` : "还没有队友"}
            {overloaded > 0 ? ` · ${overloaded} 人手里压着 5 张以上` : ""}
            {conflicts.length > 0 ? ` · ${conflicts.length} 处撞车` : ""}
            {pendingSeals.length > 0 ? ` · ${pendingSeals.length} 张等落印` : ""}
          </p>
        </div>
        <button type="button" className="ic-close" onClick={onClose} aria-label="收起指挥舱">
          收起
        </button>
      </header>

      <div className="ic-body">
        <section className="ic-block" aria-label="席位负荷">
          <div className="ic-block-head">
            <h3 className="ic-block-title">席位负荷</h3>
            <span className="ic-block-note">点名字，画桌只亮他的卡</span>
          </div>
          {seats.length === 0 ? (
            <p className="ic-empty">还没有人入席。把画桌右下角的卡认领给自己，席位就出现了。</p>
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
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="ic-block" aria-label="待落印">
          <div className="ic-block-head">
            <h3 className="ic-block-title">待落印</h3>
            <span className="ic-block-note">验收后同事务解锁下游</span>
          </div>
          {pendingSeals.length === 0 ? (
            <p className="ic-empty">现在没有等验收的卡。</p>
          ) : (
            <ul className="ic-list">
              {pendingSeals.slice(0, 4).map((node) => (
                <li key={node.id} className="ic-row">
                  <span className="ic-row-main">
                    <b className="ic-code">{node.code}</b>
                    {node.title}
                  </span>
                  <span className="ic-row-meta">{node.ownerName || "未认领"}</span>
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
          )}
        </section>

        <section className="ic-block" aria-label="撞车">
          <div className="ic-block-head">
            <h3 className="ic-block-title">撞车</h3>
            <span className="ic-block-note">同一条路径被两个人改</span>
          </div>
          {conflicts.length === 0 ? (
            <p className="ic-empty">眼下没有撞车。</p>
          ) : (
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
          )}
        </section>

        <section className="ic-block" aria-label="外围入口">
          <div className="ic-block-head">
            <h3 className="ic-block-title">外围入口</h3>
            <span className="ic-block-note">都从这里挂载，不离开画桌</span>
          </div>
          <div className="ic-entries">
            {[
              { key: "knowledge", label: "脉络", hint: "活记忆 · 工艺库", run: () => openOverlay("knowledge") },
              { key: "plugins", label: "插件", hint: "技能 · 工具连接", run: () => openOverlay("plugins") },
              { key: "team", label: "团队与好友", hint: "建队 · 好友 · 拉人入席", run: () => openModal("team") },
              { key: "model", label: "模型网关", hint: "复合路由 · 配额", run: () => openModal("model") },
              { key: "settings", label: "设置", hint: "外观 · 岛 · 小组件", run: () => openModal("settings") },
              { key: "openPlatform", label: "开放平台", hint: "令牌 · MCP · 统一提交", run: () => openModal("openPlatform") },
            ].map((entry) => (
              <button
                key={entry.key}
                type="button"
                className="ic-entry"
                onClick={entry.run}
                aria-label={`打开${entry.label}`}
              >
                <span className="ic-entry-label">{entry.label}</span>
                <span className="ic-entry-hint">{entry.hint}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="ic-block" aria-label="外部编辑器接入">
          <div className="ic-block-head">
            <h3 className="ic-block-title">外部编辑器接入</h3>
            <span className="ic-block-note">合适的手感留在自己工具里</span>
          </div>
          <div className="ic-copy-row">
            <button type="button" className="ic-copy" onClick={() => void copy(" MCP 配置", buildMcpConfig(teamId))}>
              复制 MCP 配置
            </button>
            <button
              type="button"
              className="ic-copy"
              onClick={() => void copy("提交示例", buildSubmitExample(teamId))}
            >
              复制统一提交示例
            </button>
            <button type="button" className="ic-copy" onClick={() => openModal("openPlatform")}>
              去签发令牌
            </button>
          </div>
        </section>

        <section className="ic-block ic-block-inline" aria-label="主题与动效">
          <div className="ic-block-head">
            <h3 className="ic-block-title">主题与动效</h3>
          </div>
          <div className="ic-switches">
            <div className="ic-choice" role="group" aria-label="明暗">
              {THEME_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className="ic-choice-btn"
                  aria-pressed={themeMode === mode.id}
                  onClick={() => chooseTheme(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ic-choice-btn"
              aria-pressed={preferences.dndMode}
              onClick={() =>
                useIslandStore.getState().updatePreferences({
                  dndMode: !preferences.dndMode,
                })
              }
            >
              {preferences.dndMode ? "勿扰" : "通知正常"}
            </button>
          </div>
        </section>
      </div>

      <footer className="ic-foot">
        <span className="ic-foot-note">每张卡都能追到人、追到文件、追到落印那一刻</span>
        <span className="ic-flash" role="status" aria-live="polite">
          {hint}
        </span>
      </footer>
    </div>
  );
}
