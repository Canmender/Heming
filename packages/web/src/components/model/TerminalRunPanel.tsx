import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "../ui/Button.js";
import { AlertIcon, CheckIcon, CopyIcon } from "../icons.js";

/**
 * 统一的终端运行面板（UPG-MODEL-DESIGN-007）。
 *
 * 起因：`ConsolePanel`（备份/恢复这类要口令的命令）和 `MorePanel` 的「高级命令」
 * 各写了一套终端 UI——同样的标题行、同样的 `<pre class="bg-console-bg">`，但一个
 * 用 `rounded-lg`、一个用 `rounded-xl`，都没有复制按钮；暗色下 `--console-bg`
 * （#0c0d0f）贴在 #151517 的卡片里几乎分辨不出边界。
 *
 * 这里收口成一套 `ui/terminal-run` 形态：
 * - 控制台地面 `.ui-terminal`：1px 墨色描边（暗色 22%）+ 顶部内高光，与卡片分层；
 * - 状态头：running 用 `.ui-spin`、done 用绿勾、error 用告警三角；
 * - 右上角带「复制输出」（成功后 1.6s 显示绿色勾 + 已复制），窄屏换行不挤；
 * - 输入/操作由调用方通过 `actions` / `children` 插槽传入，不写死命令语义。
 */
export type TerminalStatus = "idle" | "running" | "done" | "error";

export interface TerminalRunPanelProps {
  /** 面板标题，如「恢复备份」「命令输出」。 */
  title: string;
  status: TerminalStatus;
  /** 已剥掉 ANSI 的输出文本。 */
  output: string;
  /** 一句说明（可选）。 */
  hint?: ReactNode;
  /** 失败原因（可选；status=error 时优先展示）。 */
  error?: string | null;
  /** 标题右侧的操作按钮（可选）。 */
  actions?: ReactNode;
  /** 输出框下方的输入区（可选）。 */
  children?: ReactNode;
  /** 输出框高度档：默认 sm（11rem），md 为 14rem。 */
  height?: "sm" | "md";
  /** 空输出时的占位文案。 */
  placeholder?: string;
  className?: string;
}

const STATUS_TEXT: Record<TerminalStatus, string> = {
  idle: "待运行",
  running: "进行中…",
  done: "已完成",
  error: "失败",
};

export function TerminalRunPanel({
  title,
  status,
  output,
  hint,
  error,
  actions,
  children,
  height = "sm",
  placeholder = "（输出会出现在这里）",
  className = "",
}: TerminalRunPanelProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    if (!output || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={`ui-terminal-panel${className ? ` ${className}` : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-ui-sm font-semibold text-ink">
          <span className="min-w-0 truncate">{title}</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-normal text-muted">
            {status === "running" ? (
              <span aria-hidden="true" className="ui-spin" />
            ) : status === "done" ? (
              <CheckIcon width={14} height={14} aria-hidden="true" className="shrink-0 text-success" />
            ) : status === "error" ? (
              <AlertIcon width={14} height={14} aria-hidden="true" className="shrink-0 text-danger" />
            ) : null}
            <span className="text-ui-sm">{STATUS_TEXT[status]}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!output}
            onClick={() => void copy()}
            leadingIcon={
              copied ? (
                <CheckIcon width={14} height={14} aria-hidden="true" />
              ) : (
                <CopyIcon width={14} height={14} aria-hidden="true" />
              )
            }
          >
            {copied ? "已复制" : "复制输出"}
          </Button>
          {actions}
        </div>
      </div>
      {hint ? <div className="mt-1 text-ui-sm text-muted">{hint}</div> : null}
      {status === "error" && error ? (
        <p role="alert" className="mt-1 text-ui-sm text-danger">
          {error}
        </p>
      ) : null}
      <pre
        aria-label="命令输出"
        className={`ui-terminal mt-2 overflow-auto p-3 text-ui-sm ${height === "md" ? "h-56" : "h-44"}`}
      >
        {output || placeholder}
      </pre>
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}
