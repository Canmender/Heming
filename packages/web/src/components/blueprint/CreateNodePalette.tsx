/**
 * 新建卡浮层：空白右键时列五类；拖线悬空松手时只列「吃得下这个引脚」的类型。
 * 键盘：↑↓ 换选项、Enter 落子、Esc 关掉。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { PIN_TYPE_LABEL } from "../../lib/v2Contract.js";
import type { BlueprintNodeKind, BlueprintPinType } from "../../lib/v2Contract.js";
import { KIND_LABEL } from "../../lib/blueprint/derive.js";

const KIND_DESC: Record<BlueprintNodeKind, string> = {
  work: "需要有人认领并交付的一件事",
  review: "把做完的东西摆上台面，验过才算数",
  repo: "几个人的手同时改的同一块代码",
  rule: "大家都得守的工程约定",
  handoff: "把活交给下一个人接着干",
};

const ALL_KINDS: BlueprintNodeKind[] = ["work", "review", "repo", "rule", "handoff"];

export interface CreateNodePaletteProps {
  /** 屏幕坐标（相对画桌）；卡片落点由调用方再做 12px 偏移。 */
  position: { x: number; y: number };
  /** 可建的类型；由 creatableKindsForPin 或五类全开。 */
  kinds: readonly BlueprintNodeKind[];
  /** 从引脚拖出来时引脚的类型，用于文案与空态。 */
  pinType: BlueprintPinType | null;
  onCreate: (kind: BlueprintNodeKind) => void;
  onClose: () => void;
}

function matches(kind: BlueprintNodeKind, query: string): boolean {
  if (!query) return true;
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${KIND_LABEL[kind]}${KIND_DESC[kind]}${kind}`.toLowerCase().includes(needle);
}

export function CreateNodePalette({ position, kinds, pinType, onCreate, onClose }: CreateNodePaletteProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const options = useMemo(() => {
    const allowed = kinds.length > 0 ? kinds : ALL_KINDS;
    return allowed.filter((kind) => matches(kind, query));
  }, [kinds, query]);

  useEffect(() => {
    setActive((current) => (current >= options.length ? Math.max(0, options.length - 1) : current));
  }, [options.length]);

  const emptyText = pinType
    ? `没有能吃${PIN_TYPE_LABEL[pinType]}的卡片类型`
    : "没有这种卡片——换个词试试";

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (options.length === 0 ? 0 : (current + 1) % options.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (options.length === 0 ? 0 : (current - 1 + options.length) % options.length));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const kind = options[active];
      if (kind) onCreate(kind);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  const left = Math.max(12, Math.min(position.x, (typeof window === "undefined" ? 1024 : window.innerWidth) - 288));
  const top = Math.max(12, Math.min(position.y, (typeof window === "undefined" ? 800 : window.innerHeight) - 320));

  return (
    <div
      className="bp-palette"
      data-testid="node-palette"
      role="dialog"
      aria-label={pinType ? `悬空建卡，接${PIN_TYPE_LABEL[pinType]}` : "新建卡片"}
      style={{ left, top }}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="bp-palette-head">
        <span className="bp-palette-title">{pinType ? `悬空建卡 · 接${PIN_TYPE_LABEL[pinType]}` : "新建卡片"}</span>
        <span className="bp-palette-hint">↑↓ 选 · Enter 建 · Esc 收</span>
      </div>
      <input
        ref={inputRef}
        className="bp-palette-search"
        type="text"
        value={query}
        placeholder="找一种卡…"
        aria-label="搜索卡片类型"
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="bp-palette-list" role="list" aria-label="卡片类型">
        {options.map((kind, index) => (
          <button
            key={kind}
            type="button"
            className={`bp-palette-option${index === active ? " is-active" : ""}`}
            aria-label={`新建${KIND_LABEL[kind]}：${KIND_DESC[kind]}`}
            onMouseEnter={() => setActive(index)}
            onClick={() => onCreate(kind)}
          >
            <span className="bp-palette-option-name">{KIND_LABEL[kind]}</span>
            <span className="bp-palette-option-desc">{KIND_DESC[kind]}</span>
          </button>
        ))}
        {options.length === 0 ? (
          <p className="bp-palette-empty" role="status">
            {emptyText}
          </p>
        ) : null}
      </div>
    </div>
  );
}
