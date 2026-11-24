/**
 * 「灵动岛」设置卡（文档 03 §7.4 / §9 P2 验收）。
 *
 * 作用域：应用内形态 A 的总开关 + 桌面形态 B 的接管策略 + 动效与勿扰偏好。
 * 偏好真源是 `store/island.ts`（localStorage 落盘），桌面主进程只拿其中
 * `desktopMode` 决定何时接管，不重复维护配置。
 */
import type { KeyboardEvent } from "react";

import { useIslandStore } from "../../store/island.js";
import type { DesktopIslandMode, IslandPreferences } from "../../lib/island/types.js";

/** 单选组内用方向键在选项间移动（ARIA radiogroup 的键盘约定，Tab 只停在选中项）。 */
function handleRadioArrowKeys(event: KeyboardEvent<HTMLButtonElement>) {
  if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return;
  event.preventDefault();
  const group = event.currentTarget.parentElement;
  const options = group
    ? Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
    : [];
  const index = options.indexOf(event.currentTarget);
  const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
  const next = options[(index + delta + options.length) % options.length];
  if (next) {
    next.focus();
    next.click();
  }
}

const DESKTOP_MODES: { id: DesktopIslandMode; label: string; hint: string }[] = [
  { id: "auto-handoff", label: "自动接管", hint: "主窗失焦或最小化时，桌面岛接管显示" },
  { id: "always-on", label: "常驻", hint: "始终在桌面顶部显示（主窗前台时也不收起）" },
  { id: "off", label: "关闭", hint: "只保留应用内顶栏胶囊" },
];

const MOTION_STYLES: { id: IslandPreferences["motionStyle"]; label: string; hint: string }[] = [
  { id: "editorial", label: "克制", hint: "240ms 展开、160ms 收起，不做弹簧回弹" },
  { id: "spring", label: "弹性", hint: "带一点过冲的弹簧曲线（≤4.1%）" },
];

const ISLAND_DEFAULTS: IslandPreferences = {
  enabledInApp: true,
  desktopMode: "auto-handoff",
  motionStyle: "editorial",
  autoExpandHitlOnDesktop: true,
  dndMode: false,
};

function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-line-soft bg-surface px-3 py-2">
      <div className="min-w-0">
        <div className="ui-body-sm font-medium">{label}</div>
        <div className="mt-0.5 ui-caption">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`ui-hit mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
          checked ? "border-ink bg-ink" : "border-line bg-subtle-2"
        }`}
      >
        <span
          className={`mx-0.5 inline-block h-4 w-4 rounded-full transition-transform ${
            checked ? "translate-x-5 bg-surface" : "translate-x-0 bg-muted"
          }`}
        />
      </button>
    </div>
  );
}

export function IslandSettingsCard() {
  const preferences = useIslandStore((state) => state.preferences);
  const updatePreferences = useIslandStore((state) => state.updatePreferences);
  const isDesktop = typeof window !== "undefined" && !!window.heming;

  return (
    <section aria-label="灵动岛" className="ui-card max-w-full p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="ui-section-title">灵动岛</span>
      </div>
      <div className="mt-1 ui-caption">
        顶栏正中的胶囊会实时显示当前轮次、审批与团队动态；桌面端可额外用一块透明悬浮岛接管。
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <SwitchRow
          label="应用内灵动岛"
          hint="关闭后顶栏不再显示胶囊，桌面悬浮岛也不再生效。"
          checked={preferences.enabledInApp}
          onChange={(next) => updatePreferences({ enabledInApp: next })}
        />
        <SwitchRow
          label="审批到达时自动展开"
          hint="仅桌面端生效：待审批到达且主窗不在当前会话时，岛自动展开到操作区。"
          checked={preferences.autoExpandHitlOnDesktop}
          onChange={(next) => updatePreferences({ autoExpandHitlOnDesktop: next })}
        />
        <SwitchRow
          label="勿扰模式"
          hint="除待审批外都不自动展开、不弹卡片，只保留顶栏静态小记号。"
          checked={preferences.dndMode}
          onChange={(next) => updatePreferences({ dndMode: next })}
        />
      </div>

      <div className="mt-4">
        <div className="ui-body-sm font-medium">桌面悬浮岛</div>
        <div className="mt-0.5 ui-caption">
          {isDesktop ? "主窗失焦时由桌面岛接替显示；透明区域完全穿透。" : "当前是浏览器端，仅应用内胶囊可用。"}
        </div>
        <div role="radiogroup" aria-label="桌面悬浮岛" className="mt-2 grid gap-2 sm:grid-cols-3">
          {DESKTOP_MODES.map((item) => {
            const checked = preferences.desktopMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={`桌面悬浮岛 ${item.label}`}
                tabIndex={checked ? 0 : -1}
                onClick={() => updatePreferences({ desktopMode: item.id })}
                onKeyDown={handleRadioArrowKeys}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  checked ? "border-ink bg-subtle-2" : "border-line bg-surface hover:bg-subtle"
                }`}
              >
                <span className="block ui-body-sm">{item.label}</span>
                <span className="mt-0.5 block ui-caption">{item.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <div className="ui-body-sm font-medium">展开动效</div>
        <div role="radiogroup" aria-label="展开动效" className="mt-2 grid gap-2 sm:grid-cols-2">
          {MOTION_STYLES.map((item) => {
            const checked = preferences.motionStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={`展开动效 ${item.label}`}
                tabIndex={checked ? 0 : -1}
                onClick={() => updatePreferences({ motionStyle: item.id })}
                onKeyDown={handleRadioArrowKeys}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  checked ? "border-ink bg-subtle-2" : "border-line bg-surface hover:bg-subtle"
                }`}
              >
                <span className="block ui-body-sm">{item.label}</span>
                <span className="mt-0.5 block ui-caption">{item.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line-soft bg-subtle px-3 py-2">
        <div className="min-w-0">
          <div className="ui-body-sm font-medium">恢复默认</div>
          <div className="ui-caption">应用内开启、桌面自动接管、克制动效、勿扰关闭</div>
        </div>
        <button
          type="button"
          onClick={() => updatePreferences({ ...ISLAND_DEFAULTS })}
          className="inline-flex h-9 items-center rounded-lg border border-line px-3 ui-body-sm hover:bg-subtle-2"
        >
          恢复默认
        </button>
      </div>
    </section>
  );
}
