import { useRef, useState, type ReactNode } from "react";
import type { InstalledPlugin } from "../../lib/plugins/index.js";
import { MoreIcon } from "../icons.js";
import { Button } from "../ui/Button.js";
import { IconButton } from "../ui/IconButton.js";
import { MenuPopover } from "../ui/MenuPopover.js";
import {
  contributionCountsOf,
  contributionText,
  isPartiallyDisabled,
  partialDisabledTitle,
  permissionText,
  permissionViewOf,
} from "./viewModel.js";
import {
  CHIP,
  HINT,
  PLUGIN_CARD,
  Switch,
  formatAt,
} from "./shared.js";

/** 菜单行（与聊天页 MenuPopover 的菜单项同一套几何：36px 行高、13px 字）。 */
const MENU_ITEM =
  "flex min-h-9 w-full items-center rounded-md px-2.5 py-1 text-left text-ui-sm text-body transition-colors duration-fast hover:bg-subtle-2 hover:text-ink motion-reduce:transition-none";

/**
 * 插件卡（d.64 · T2）：在原有安装/更新/停用/卸载/详情之外，
 * 补「贡献」行（技能 N · 服务 N · 命令 N）与「权限」摘要（主机数 / 风险上限）。
 *
 * 2026-11 UI/UX 轮：左侧图标砖 + 状态点给出「一眼可见的启停」，描述限两行，
 * 底部按「时间 / 动作」分组；可访问名、贡献与权限原文保持不变。
 *
 * 停用插件照常显示声明贡献：停用是「现在不生效」，不是「没装」；
 * 权限摘要对 v1/v2 旧包明说「未声明」，避免让用户以为旧包也受新权限约束。
 */
export function PluginCard({
  plugin,
  highlighted,
  onDetail,
  onToggle,
  onRemove,
  onGoSkills,
  onGoInterfaces,
  onOpenPage,
  meta,
}: {
  plugin: InstalledPlugin;
  highlighted: boolean;
  onDetail: () => void;
  onToggle: (next: boolean) => void;
  onRemove: () => void;
  onGoSkills: () => void;
  onGoInterfaces: () => void;
  /**
   * 打开插件自己的页面（d.124）；没声明页面或页面当前不可用时省略。
   * 跳转由调用方（插件页）按注册表投影执行，卡片只负责一个按钮。
   */
  onOpenPage?: () => void;
  /**
   * 统一单元列表的状态元信息（UPG-PLG-DESIGN-003）：来源 / 健康度 / 修复 / 只读。
   * 由 `UnitListView` 按来源裁剪后传入，渲染在卡头这一行，不再在卡片上方单独挂浮条。
   */
  meta?: ReactNode;
}) {
  const manifest = plugin.manifest;
  const counts = contributionCountsOf(plugin);
  const permission = permissionViewOf(manifest);
  const skillNames = manifest.contributions.skills.map((skill) => skill.name);
  const partiallyDisabled = isPartiallyDisabled(plugin);
  const initial = Array.from(manifest.name)[0]?.toUpperCase() ?? "?";
  /** 清单声明的页面（每插件最多 1 个）；没有就没有「打开页面」入口。 */
  const page = manifest.contributions.page;
  /** UPG-PLG-BUTTON-003：同类动作收进「更多」，卡面上只留主次两颗。 */
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <section
      data-plugin-id={manifest.id}
      data-enabled={plugin.enabled}
      role="region"
      aria-label={`插件 ${manifest.name}`}
      className={`${PLUGIN_CARD} plugin-card p-4 ui-locate ${highlighted ? "ui-locate--on" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="plugin-icon-tile h-10 w-10 text-ui-md">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-ui-md font-semibold">{manifest.name}</span>
            <span className={CHIP}>v{manifest.version}</span>
            <span className="ic-state" data-state={plugin.enabled ? (partiallyDisabled ? "warn" : "on") : "off"}>
              <span aria-hidden="true" className="ic-state__dot" />
              {plugin.enabled ? "已启用" : "已停用"}
            </span>
            {partiallyDisabled && (
              <span className={CHIP} title={partialDisabledTitle(plugin)}>
                部分停用
              </span>
            )}
            {meta}
          </div>
          <div className={`mt-0.5 ${HINT}`}>
            {manifest.id}
            {manifest.author ? ` · ${manifest.author}` : ""} · {counts.skills} 个技能 ·{" "}
            {counts.servers} 台 MCP 服务
          </div>
        </div>
        <Switch
          label={`启用插件 ${manifest.name}`}
          checked={plugin.enabled}
          onChange={onToggle}
        />
      </div>

      <p className="mt-2 line-clamp-2 break-words ui-body-sm text-muted">
        {manifest.description || "暂无描述"}
      </p>

      {/* 贡献与权限：统一能力中枢的两条摘要，点详情看完整清单 */}
      <dl className="mt-2 grid gap-x-4 gap-y-1 ui-caption sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="inline text-muted">贡献：</dt>
          <dd className="inline">
            {contributionText(counts)}
            {page ? " · 页面 1" : ""}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="inline text-muted">权限：</dt>
          <dd className="inline">{permissionText(permission)}</dd>
        </div>
      </dl>

      <div className="mt-2 flex flex-wrap gap-1">
        {skillNames.map((name) => (
          <span key={`skill:${name}`} className={CHIP}>
            {name}
          </span>
        ))}
        {manifest.contributions.mcpServers.map((server) => (
          <span key={`server:${server.key}`} className={CHIP} title={server.url}>
            MCP · {server.name}
          </span>
        ))}
        {counts.commands > 0 && (
          <span className={CHIP} title="安装后出现在命令面板">
            命令 · {counts.commands}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line-soft pt-2.5 ui-caption">
        <span className="text-muted">安装于 {formatAt(plugin.installedAt)}</span>
        <span className="text-muted">· 更新于 {formatAt(plugin.updatedAt)}</span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {page && onOpenPage ? (
            <Button
              type="button"
              aria-label={`打开插件页面 ${manifest.name}`}
              onClick={onOpenPage}
              size="sm" variant="primary"
            >
              打开页面
            </Button>
          ) : null}
          <Button
            type="button"
            aria-label={`查看插件详情 ${manifest.name}`}
            onClick={onDetail}
            size="sm" variant={page && onOpenPage ? "ghost" : "primary"}
          >
            详情
          </Button>
          <span className="relative">
            <IconButton
              ref={moreTriggerRef}
              label={`更多操作 ${manifest.name}`}
              icon={<MoreIcon width={16} height={16} />}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              onClick={() => setMoreOpen((open) => !open)}
            />
            {moreOpen ? (
              <MenuPopover
                label={`插件操作 ${manifest.name}`}
                onClose={() => setMoreOpen(false)}
                returnFocusTo={moreTriggerRef}
                align="end"
                className="w-44"
                testId="plugin-card-more-menu"
              >
                {manifest.contributions.mcpServers.length > 0 && (
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => {
                      setMoreOpen(false);
                      onGoInterfaces();
                    }}
                  >
                    查看 MCP 服务
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className={MENU_ITEM}
                  onClick={() => {
                    setMoreOpen(false);
                    onGoSkills();
                  }}
                >
                  查看技能
                </button>
                <div className="my-1 border-t border-line-soft" />
                <button
                  type="button"
                  role="menuitem"
                  aria-label={`卸载插件 ${manifest.name}`}
                  className={`${MENU_ITEM} text-danger hover:bg-danger-soft hover:text-danger`}
                  onClick={() => {
                    setMoreOpen(false);
                    onRemove();
                  }}
                >
                  卸载
                </button>
              </MenuPopover>
            ) : null}
          </span>
        </div>
      </div>
    </section>
  );
}
