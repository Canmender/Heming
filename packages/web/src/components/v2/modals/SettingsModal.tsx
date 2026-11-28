/**
 * 「设置」浮窗：账号、主题、灵动岛、默认数据目录与云端协作上传、启动提示音。
 */
import { useEffect, useState } from "react";

import { BOOT_SOUND_KEY } from "../../BootWave.js";
import { ThemeModeCard } from "../../settings/ThemeModeCard.js";
import { IslandSettingsCard } from "../../settings/IslandSettingsCard.js";
import { getCloudSyncState, setAutoCloudSync, uploadLocalDataToCloud } from "../../../lib/cloudSync.js";
import { useAuthStore } from "../../../store/auth.js";
import { ModalFrame } from "./ModalFrame.js";
import { shortError } from "./errors.js";

export interface SettingsModalProps {
  onClose: () => void;
}

interface DataRootInfo {
  path: string;
  isInstallDir: boolean;
}

function getDataRootBridge(): {
  getDataRoot?: () => Promise<DataRootInfo>;
  openDataRoot?: () => Promise<boolean>;
} | null {
  if (typeof window === "undefined") return null;
  return (window as Window & {
    heming?: {
      getDataRoot?: () => Promise<DataRootInfo>;
      openDataRoot?: () => Promise<boolean>;
    };
  }).heming ?? null;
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
  const [dataRoot, setDataRoot] = useState<DataRootInfo | null>(null);
  const [syncState, setSyncState] = useState(() => getCloudSyncState());
  const [syncBusy, setSyncBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [bootSound, setBootSound] = useState<boolean>(() => readBootSound());
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    const bridge = getDataRootBridge();
    if (!bridge?.getDataRoot) return;
    let alive = true;
    void bridge.getDataRoot().then((info) => {
      if (alive && info?.path) setDataRoot(info);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const handleUploadCloud = async () => {
    setSyncBusy(true);
    setNotice(null);
    try {
      const res = await uploadLocalDataToCloud();
      setSyncState(getCloudSyncState());
      setNotice({
        tone: "ok",
        text: res.teamSynced
          ? "已上传到云端并与团队画桌同步。"
          : "已上传到云端，可在其它设备登录协作。",
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: shortError(error, "上传云端失败，请检查网络连接或登录状态。"),
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const toggleAutoSync = () => {
    const next = !syncState.auto;
    setAutoCloudSync(next);
    setSyncState((cur) => ({ ...cur, auto: next }));
    if (next) window.dispatchEvent(new Event("online"));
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

  const bridge = getDataRootBridge();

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

      <section className="vm-section" aria-labelledby="vm-storage-heading">
        <div className="vm-section__head">
          <h3 id="vm-storage-heading" className="vm-section__title">
            数据存储与云端协作
          </h3>
        </div>

        <div className="vm-card vm-card--flat">
          <div className="vm-inline">
            <span className="vm-row__main">
              <span className="vm-name">默认数据目录（安装目录）</span>
              <span className="vm-meta">{dataRoot?.path ?? "本地应用数据目录"}</span>
            </span>
            {bridge?.openDataRoot ? (
              <button
                type="button"
                className="vm-btn vm-btn--small"
                onClick={() => void bridge.openDataRoot?.()}
              >
                打开目录
              </button>
            ) : null}
          </div>

          <div className="vm-inline" style={{ marginTop: 10 }}>
            <span className="vm-row__main">
              <span className="vm-name">云端协作同步</span>
              <span className="vm-meta">
                {syncState.lastAt
                  ? `上次上传：${formatDay(syncState.lastAt)}`
                  : "联网后可上传画桌与配置到云端协作"}
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={syncState.auto}
              aria-label="联网自动协作同步"
              className="vm-btn vm-btn--small"
              onClick={toggleAutoSync}
            >
              {syncState.auto ? "自动同步：开" : "自动同步：关"}
            </button>
            <button
              type="button"
              className="vm-btn vm-btn--primary vm-btn--small"
              onClick={() => void handleUploadCloud()}
              disabled={syncBusy || !user}
            >
              {syncBusy ? "上传中…" : "上传到云端"}
            </button>
          </div>
        </div>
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
  return new Date(time).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
