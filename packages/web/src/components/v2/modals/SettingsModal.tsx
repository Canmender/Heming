/**
 * 「设置」浮窗：把设置页里已经导出的设置卡原样搬进来，不复制一份设置逻辑。
 *
 * 主题明暗、灵动岛偏好共用同一个 store（`store/theme.ts` / `store/island.ts`），
 * 工作区共用 `store/chat.ts`，启动提示音写 `BOOT_SOUND_KEY`——设置页改和这里改是同一份状态，
 * 都即时生效，不新增重复开关。
 */
import { useEffect, useState } from "react";

import { BOOT_SOUND_KEY } from "../../BootWave.js";
import { ThemeModeCard } from "../../settings/ThemeModeCard.js";
import { IslandSettingsCard } from "../../settings/IslandSettingsCard.js";
import { useChatStore } from "../../../store/chat.js";
import { useAuthStore } from "../../../store/auth.js";
import { ModalFrame } from "./ModalFrame.js";
import { shortError } from "./errors.js";

export interface SettingsModalProps {
  onClose: () => void;
}

function pickDirectoryBridge(): ((title?: string) => Promise<string | null>) | null {
  if (typeof window === "undefined") return null;
  const bridge = (window as Window & {
    heming?: { pickDirectory?: (title?: string) => Promise<string | null> };
  }).heming;
  return typeof bridge?.pickDirectory === "function" ? bridge.pickDirectory : null;
}

/** 启动提示音：设置页读的是同一把 localStorage 钥匙，缺省为开。 */
function readBootSound(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(BOOT_SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const workspaces = useChatStore((state) => state.workspaces);
  const workspaceReady = useChatStore((state) => state.workspaceReady);
  const workspaceError = useChatStore((state) => state.workspaceError);
  const loadWorkspaces = useChatStore((state) => state.loadWorkspaces);
  const addWorkspace = useChatStore((state) => state.addWorkspace);
  const removeWorkspace = useChatStore((state) => state.removeWorkspace);

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [bootSound, setBootSound] = useState<boolean>(() => readBootSound());
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!workspaceReady) void loadWorkspaces();
  }, [workspaceReady, loadWorkspaces]);

  const handleAdd = async () => {
    const path = draft.trim();
    if (!path) {
      setNotice({ tone: "error", text: "先填一个文件夹路径。" });
      return;
    }
    setBusy(true);
    try {
      await addWorkspace(path);
      setDraft("");
      setNotice({ tone: "ok", text: `工作区「${path}」已加上。` });
    } catch (error) {
      setNotice({ tone: "error", text: shortError(error, "这个文件夹没加上，检查路径后再试。") });
    } finally {
      setBusy(false);
    }
  };

  const handlePick = async () => {
    const pick = pickDirectoryBridge();
    if (!pick) return;
    try {
      const picked = await pick("选择工作区文件夹");
      if (picked) setDraft(picked);
    } catch {
      setNotice({ tone: "error", text: "没有取得文件夹路径，请手动填写。" });
    }
  };

  const handleRemove = async (path: string) => {
    setBusy(true);
    try {
      await removeWorkspace(path);
      setNotice({ tone: "ok", text: `工作区「${path}」已移除。` });
    } catch (error) {
      setNotice({
        tone: "error",
        text: shortError(error, "这个工作区没移除：下面还挂着会话，或稍后再试。"),
      });
    } finally {
      setBusy(false);
    }
  };

  const toggleBootSound = () => {
    const next = !bootSound;
    setBootSound(next);
    try {
      if (next) window.localStorage.removeItem(BOOT_SOUND_KEY);
      else window.localStorage.setItem(BOOT_SOUND_KEY, "off");
    } catch {
      // 隐私模式写不了盘：这次会话内仍然按刚选的状态生效。
    }
  };

  return (
    <ModalFrame
      eyebrow="设置"
      title="设置"
      onClose={onClose}
    >
      {notice ? (
        <p className={`vm-notice vm-notice--${notice.tone}`} role="status">
          {notice.text}
        </p>
      ) : null}

      <section className="vm-section" aria-labelledby="vm-account-heading">
        <div className="vm-section__head">
          <h3 id="vm-account-heading" className="vm-section__title">账号</h3>
        </div>
        <div className="vm-card vm-card--flat vm-inline">
          <span className="vm-row__main">
            <span className="vm-name">{user?.displayName ?? "未登录"}</span>
            <span className="vm-meta">{user?.username ?? ""}</span>
          </span>
          <button type="button" className="vm-btn" onClick={logout} disabled={!user}>
            退出登录
          </button>
        </div>
      </section>

      <ThemeModeCard />
      <IslandSettingsCard />

      <section className="vm-section" aria-labelledby="vm-workspace-heading">
        <div className="vm-section__head">
          <h3 id="vm-workspace-heading" className="vm-section__title">
            工作区与文件根
          </h3>
        </div>

        <div className="vm-inline">
          <label className="vm-field vm-field--grow">
            <span className="vm-visually-hidden">工作区文件夹路径</span>
            <input
              className="vm-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                void handleAdd();
              }}
              placeholder="选择或输入文件夹路径"
              aria-label="工作区文件夹路径"
            />
          </label>
          {pickDirectoryBridge() ? (
            <button type="button" className="vm-btn" onClick={() => void handlePick()} disabled={busy}>
              选择文件夹…
            </button>
          ) : null}
          <button type="button" className="vm-btn vm-btn--primary" onClick={() => void handleAdd()} disabled={busy}>
            添加工作区
          </button>
        </div>

        {workspaceError ? (
          <p className="vm-notice vm-notice--error" role="status">
            {workspaceError}
          </p>
        ) : null}
        {workspaces.length === 0 ? (
          <p className="vm-empty">还没有工作区</p>
        ) : (
          <ul className="vm-list" aria-label="工作区列表">
            {workspaces.map((workspace) => (
              <li key={workspace.path} className="vm-row">
                <span className="vm-row__main">
                  <span className="vm-name">{workspace.path}</span>
                  <span className="vm-meta">最近更新：{formatDay(workspace.updatedAt)}</span>
                </span>
                <button
                  type="button"
                  className="vm-btn vm-btn--small"
                  onClick={() => void handleRemove(workspace.path)}
                  disabled={busy}
                  aria-label={`移除工作区 ${workspace.path}`}
                >
                  移除
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="vm-section" aria-labelledby="vm-sound-heading">
        <div className="vm-section__head">
          <h3 id="vm-sound-heading" className="vm-section__title">
            启动提示音
          </h3>
        </div>
        <div className="vm-card vm-card--flat vm-inline">
          <button
            type="button"
            role="switch"
            aria-checked={bootSound}
            aria-label="启动时播放提示音"
            className="vm-btn vm-btn--small"
            onClick={toggleBootSound}
          >
            {bootSound ? "已开启" : "已关闭"}
          </button>
        </div>
      </section>

      <div className="vm-foot">
        <button type="button" className="vm-btn" onClick={onClose}>
          关闭
        </button>
      </div>
    </ModalFrame>
  );
}

function formatDay(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "未知";
  return new Date(time).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}
