import type { PluginInstallPreview, PluginServerDiff } from "../../lib/plugins/index.js";

/**
 * 插件页共用的小组件与样式常量（d.64 · T2）。
 * 只放无业务判断的展示件；任何「贡献/权限」口径都在 `viewModel.ts`。
 */

export const PLUGIN_CARD = "ui-card";
export const HINT = "ui-caption";
export const ERROR_TEXT = "ui-body-sm text-danger";
export const OK_TEXT = "ui-body-sm text-muted";
export const CHIP = "ui-chip";

/** ISO 时间 → 本地「YYYY-MM-DD HH:mm」；缺失或非法返回「—」。 */
export function formatAt(at: string | undefined): string {
  if (!at) return "—";
  const ms = Date.parse(at);
  if (!Number.isFinite(ms)) return "—";
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** 本机数据占用 → 人类可读体积；0 表示「无数据」。 */
export function fmtBytes(bytes: number): string {
  if (bytes <= 0) return "无数据";
  if (bytes < 1024) return `约 ${bytes} B`;
  if (bytes < 1024 * 1024) return `约 ${(bytes / 1024).toFixed(1)} KB`;
  return `约 ${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * 开关统一走 ui/Switch：这里不再保留第四份拷贝。
 * 原来的插件版少了 aria-disabled 与 32×48 命中区，禁用态也用 opacity-40；
 * 统一后行为/样式/读屏语义与设置页、技能页完全一致。
 */
export { Switch } from "../ui/Switch.js";

/**
 * UPG-PLG-BADGE-002：清单差异徽标不再写死亮色粉彩（emerald/amber/red-50 在暗色下
 * 是一块刺眼的亮底），改用全站统一的 `.ui-chip` 22px 几何 + 语义变体，
 * 前缀 +/~/− 保留（它是扫码时的第一眼线索），数字走 tabular-nums。
 */
const DIFF_CHIP_TONE = {
  add: "ui-chip--ok",
  change: "ui-chip--warn",
  remove: "ui-chip--danger",
} as const;
const DIFF_CHIP_PREFIX = { add: "+", change: "~", remove: "-" } as const;

export function DiffChips({
  items,
  tone,
  label,
}: {
  items: string[];
  tone: keyof typeof DIFF_CHIP_TONE;
  label: string;
}) {
  if (items.length === 0) return null;
  return (
    <>
      {items.map((name) => (
        <span
          key={`${label}:${name}`}
          className={`ui-chip ui-numeric ${DIFF_CHIP_TONE[tone]}`}
          title={`${label}：${name}`}
        >
          {DIFF_CHIP_PREFIX[tone]} {name}
        </span>
      ))}
    </>
  );
}

export function DiffLine({
  label,
  diff,
}: {
  label: string;
  diff: { added: string[]; changed: string[]; removed: string[]; unchanged: unknown[] };
}) {
  const total = diff.added.length + diff.changed.length + diff.removed.length + diff.unchanged.length;
  return (
    <div>
      <div className="text-ui-sm text-body">
        <span className="font-semibold">{label}</span>
        {total === 0 ? (
          <span className="ml-1">无</span>
        ) : (
          <span className="ml-1">
            新增 {diff.added.length} · 变更 {diff.changed.length} · 移除 {diff.removed.length} · 不变{" "}
            {diff.unchanged.length}
          </span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-1">
        <DiffChips items={diff.added} tone="add" label={`新增${label}`} />
        <DiffChips items={diff.changed} tone="change" label={`变更${label}`} />
        <DiffChips items={diff.removed} tone="remove" label={`移除${label}`} />
      </div>
    </div>
  );
}

export function serverDiffLine(diff: PluginServerDiff): {
  added: string[];
  changed: string[];
  removed: string[];
  unchanged: string[];
} {
  return {
    added: diff.added.map((item) => item.name),
    changed: diff.changed.map((item) => item.name),
    removed: diff.removed.map((item) => item.name),
    unchanged: diff.unchanged.map((item) => item.name),
  };
}

export function hasPreviewChanges(preview: PluginInstallPreview): boolean {
  return (
    preview.skills.added.length > 0 ||
    preview.skills.changed.length > 0 ||
    preview.skills.removed.length > 0 ||
    preview.servers.added.length > 0 ||
    preview.servers.changed.length > 0 ||
    preview.servers.removed.length > 0
  );
}
