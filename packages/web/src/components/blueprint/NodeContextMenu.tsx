/**
 * 卡片右键菜单：潜入工坊 / 认领到我 / 催办 / 断开全部连线 / 删除（两步确认）。
 * 键盘：Esc 收起、↑↓ 在菜单项之间走；关闭后焦点由画桌还给触发卡。
 */
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { NUDGE_COOLDOWN_MS } from "../../lib/v2Contract.js";
import type { BlueprintNodeDTO } from "../../lib/v2Contract.js";
import { wiresTouchingNode } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";

export interface NodeContextMenuProps {
  position: { x: number; y: number };
  node: BlueprintNodeDTO;
  onClose: () => void;
}

function menuItems(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]'));
}

export function NodeContextMenu({ position, node, onClose }: NodeContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const members = useBlueprintStore((state) => state.members);
  const wires = useBlueprintStore((state) => state.wires);
  const nudgedAt = useBlueprintStore((state) => state.nudgedAt);

  const currentMember = members.find((member) => member.role === "owner") ?? members[0] ?? null;
  const isMine = Boolean(currentMember && node.ownerId === currentMember.userId);
  const canDive = node.kind === "work" || node.kind === "review";
  const wireCount = wiresTouchingNode(wires, node.id).length;
  const lastNudgeAt = nudgedAt[node.id] ?? 0;
  const cooling = lastNudgeAt > 0 && Date.now() - lastNudgeAt < NUDGE_COOLDOWN_MS;

  useEffect(() => {
    const first = menuItems(menuRef.current)[0];
    first?.focus();
  }, []);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = menuItems(menuRef.current).filter((item) => !item.disabled);
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex =
      event.key === "ArrowDown"
        ? (currentIndex + 1 + items.length) % items.length
        : (currentIndex - 1 + items.length) % items.length;
    items[nextIndex]?.focus();
  };

  const handleDive = () => {
    useBlueprintStore.getState().openDossier(node.id);
    onClose();
  };

  const handleClaim = async () => {
    if (!currentMember) return;
    await useBlueprintStore.getState().updateNode(node.id, {
      ownerId: currentMember.userId,
      ownerName: currentMember.displayName,
    });
    onClose();
  };

  const handleNudge = async () => {
    const result = await useBlueprintStore.getState().nudge(node.id);
    if (result.ok) {
      setMessage(`已催 ${node.ownerName || "负责人"}，第 ${result.nudgeCount} 次`);
    } else {
      setMessage(result.message);
    }
  };

  const handleDisconnectAll = async () => {
    await useBlueprintStore.getState().disconnectAll(node.id);
    onClose();
  };

  const handleDelete = () => {
    if (!armed) {
      setArmed(true);
      return;
    }
    void useBlueprintStore.getState().deleteNode(node.id);
    onClose();
  };

  const left = Math.max(8, Math.min(position.x, (typeof window === "undefined" ? 1024 : window.innerWidth) - 272));
  const top = Math.max(8, Math.min(position.y, (typeof window === "undefined" ? 800 : window.innerHeight) - 336));

  return (
    <div
      ref={menuRef}
      className="bp-menu"
      data-testid="node-context-menu"
      role="menu"
      aria-label={`${node.code} ${node.title} 的操作`}
      style={{ left, top }}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={handleKeyDown}
    >
      <p className="bp-menu-title">
        {node.code} · {node.title}
      </p>
      <div className="bp-menu-sep" aria-hidden="true" />

      <button
        type="button"
        role="menuitem"
        className="bp-menu-item"
        disabled={!canDive}
        onClick={handleDive}
      >
        <span className="bp-menu-item-label">潜入工坊</span>
        <span className="bp-menu-item-hint">{canDive ? "看工程记录与页边批注" : "只有工作项和编审能潜入"}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="bp-menu-item"
        disabled={isMine || !currentMember}
        onClick={() => void handleClaim()}
      >
        <span className="bp-menu-item-label">认领到我</span>
        <span className="bp-menu-item-hint">{isMine ? "已经在你手上" : `当前：${node.ownerName || "待认领"}`}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="bp-menu-item"
        disabled={cooling}
        onClick={() => void handleNudge()}
      >
        <span className="bp-menu-item-label">催办</span>
        <span className="bp-menu-item-hint">
          {cooling ? "30 分钟内已催过" : node.ownerName ? `提醒 ${node.ownerName}` : "还没有负责人"}
        </span>
      </button>

      <div className="bp-menu-sep" aria-hidden="true" />

      <button
        type="button"
        role="menuitem"
        className="bp-menu-item"
        disabled={wireCount === 0}
        onClick={() => void handleDisconnectAll()}
      >
        <span className="bp-menu-item-label">断开全部连线</span>
        <span className="bp-menu-item-hint">{wireCount === 0 ? "这条卡上还没有线" : `这个槽位上挂了 ${wireCount} 条`}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="bp-menu-item bp-menu-item--danger"
        onClick={handleDelete}
      >
        <span className="bp-menu-item-label">{armed ? "确认删除" : "删除"}</span>
        <span className="bp-menu-item-hint">{armed ? "再点一次就删了" : "连同连线一起删掉"}</span>
      </button>

      {message ? (
        <p className="bp-menu-error" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
