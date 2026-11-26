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
import { ModalFrame } from "./ModalFrame.js";
import { shortError } from "./errors.js";

export interface SettingsModalProps {
  onClose: () => void;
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
      subtitle="主题、灵动岛、工作区与启动提示音；改完立刻生效，和设置页共用同一份状态。"
      onClose={onClose}
    >
      {notice ? (
        <p className={`vm-notice vm-notice--${notice.tone}`} role="status">
          {notice.text}
        </p>
      ) : null}

      <ThemeModeCard />
      <IslandSettingsCard />

      <section className="vm-section" aria-labelledby="vm-workspace-heading">
        <div className="vm-section__head">
          <h3 id="vm-workspace-heading" className="vm-section__title">
            工作区与文件根
          </h3>
          <span className="vm-section__hint">会话按这里的文件夹分组；路径可直接填绝对路径</span>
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
              placeholder="D:\\项目\\示例"
              aria-label="工作区文件夹路径"
            />
          </label>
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
          <p className="vm-empty">还没有工作区。加一个文件夹，会话会按它分组。</p>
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
          <span className="vm-section__hint">和设置页里的开关是同一份设置</span>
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
          <span className="vm-meta">关掉之后，启动时不再发出提示音。</span>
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
