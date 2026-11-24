import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { XIcon } from "../icons.js";

/**
 * 逗号分隔的「多值输入」升级成「已选芯片 + 目录自动补全」（UPG-MODEL-SELECT-004）。
 *
 * 原来这几处都要求用户**背下并手敲** `provider/model1,provider/model2`：
 * 路由分组模型列表、规则里的「先交给」、来源的模型列表与备用模型、模型的思考档。
 * 而 `modelRows` 其实早就在页面里拉好了——只是没人拿它来帮用户回忆。
 *
 * 这里做四件事，且不动数据结构（`value` 仍是那条逗号字符串，自由文本照原样保存）：
 * 1. 把已敲的内容解析成芯片，每个芯片带移除键（删一个不用在长串里找逗号）；
 * 2. 聚焦时按「最后一个逗号之后的那截」过滤目录，给候选列表；
 * 3. 上下键 + 回车可直接选，选中后追加到串尾（去重）；
 * 4. 目录里没有的 id 也不拦——芯片照旧显示，凭 `title` 说明是自定义 id。
 */

export interface TokenSuggestion {
  /** 存进逗号串里的值（模型 id、思考档名）。 */
  value: string;
  /** 候选行里显示的主文本，默认与 `value` 相同。 */
  label?: string;
  /** 候选行右侧的次要说明（来源名、显示名）。 */
  hint?: string;
}

export interface TokenPickerFieldProps {
  /** 可见标签；同时作为输入框的可访问名。 */
  label: string;
  /** 逗号分隔的原始文本（唯一真相来源，自由文本不丢）。 */
  value: string;
  onChange: (next: string) => void;
  /** 目录候选项；由调用方用 `modelRows` / 思考档集合生成。 */
  suggestions: TokenSuggestion[];
  placeholder?: string;
  hint?: ReactNode;
  /** 追加在字段容器上的布局类（宽、跨列等）。 */
  className?: string;
  /** 最多显示几条候选。 */
  maxSuggestions?: number;
}

/** 把逗号串解析成去空的 token 列表（保留顺序、去重）。 */
export function tokenList(value: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of value.split(",")) {
    const token = part.trim();
    if (!token || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens;
}

/** 往逗号串里追加一个 token（已存在就不动，结果统一成 `, ` 分隔）。 */
export function appendToken(value: string, token: string): string {
  const tokens = tokenList(value);
  if (!tokens.includes(token)) tokens.push(token);
  return tokens.join(", ");
}

/** 从逗号串里删掉一个 token。 */
export function removeToken(value: string, token: string): string {
  return tokenList(value)
    .filter((item) => item !== token)
    .join(", ");
}

export function TokenPickerField({
  label,
  value,
  onChange,
  suggestions,
  placeholder,
  hint,
  className = "",
  maxSuggestions = 6,
}: TokenPickerFieldProps) {
  const reactId = useId();
  const inputId = `token-${reactId}`;
  const listId = `${inputId}-list`;
  const hintId = `${inputId}-hint`;
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);

  const tokens = useMemo(() => tokenList(value), [value]);
  // 正在敲的那一截：最后一个逗号之后的内容（逗号串「边打边补全」的自然切片）。
  const fragment = (value.split(",").pop() ?? "").trim();
  const options = useMemo(() => {
    const taken = new Set(tokens);
    const needle = fragment.toLowerCase();
    return suggestions
      .filter((item) => !taken.has(item.value))
      .filter((item) => {
        if (!needle) return true;
        const label = (item.label ?? item.value).toLowerCase();
        return item.value.toLowerCase().includes(needle) || label.includes(needle);
      })
      .slice(0, maxSuggestions);
  }, [suggestions, tokens, fragment, maxSuggestions]);
  const open = focused && options.length > 0;

  const commit = (token: string) => {
    // 选候选时把「正在敲的那一截」换掉，而不是当成一个 token 留在串里。
    const parts = value.split(",");
    parts.pop();
    onChange(appendToken(parts.join(","), token));
    setActive(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current <= 0 ? options.length - 1 : current - 1));
    } else if (event.key === "Enter" && active >= 0 && active < options.length) {
      event.preventDefault();
      commit(options[active].value);
    } else if (event.key === "Escape") {
      setFocused(false);
      setActive(-1);
    }
  };

  return (
    <div className={`relative ${className}`.trim()}>
      <label htmlFor={inputId} className="ui-caption block">
        {label}
      </label>
      {tokens.length > 0 ? (
        <ul aria-label={`${label}已选`} className="mt-1.5 flex flex-wrap gap-1">
          {tokens.map((token) => {
            const known = suggestions.some((item) => item.value === token);
            return (
              <li key={token} className="ui-chip ui-chip--plain" title={known ? token : `自定义 id：${token}`}>
                <span className="max-w-[16rem] truncate">{token}</span>
                <button
                  type="button"
                  aria-label={`移除 ${token}`}
                  className="ui-hit ml-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  onClick={() => onChange(removeToken(value, token))}
                >
                  <XIcon width={12} height={12} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${inputId}-opt-${active}` : undefined}
        aria-describedby={hint ? hintId : undefined}
        autoComplete="off"
        className="mt-1 block w-full ui-input"
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setActive(-1);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${label}候选项`}
          className="ui-float absolute inset-x-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg p-1"
        >
          {options.map((item, index) => (
            <li key={item.value}>
              <button
                type="button"
                id={`${inputId}-opt-${index}`}
                role="option"
                aria-selected={index === active}
                className={`flex min-h-9 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-ui-sm transition-colors duration-fast motion-reduce:transition-none ${
                  index === active ? "bg-subtle-3 text-ink" : "text-body hover:bg-subtle-2"
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => commit(item.value)}
              >
                <span className="min-w-0 flex-1 truncate">{item.label ?? item.value}</span>
                {item.hint ? <span className="shrink-0 text-ui-sm text-muted">{item.hint}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {hint ? (
        <p id={hintId} className="ui-caption mt-1">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
