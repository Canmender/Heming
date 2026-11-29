/**
 * 纯大语言模型（LLM）日程识别器：直接调用用户配置的大模型 API 识别聊天中的日程与日志，
 * 不依赖 Python 内部规则或算法代码，并通过 onTrace 实时透出大模型操作过程。
 */

import type { EphemeralArrangedLogInput } from "./scheduleEngine.js";
import { assertAsciiApiKey } from "../apiModelClient.js";

export interface RawChatSnippet {
  source: "wechat" | "qq";
  originLabel: string;
  tsSec: number;
  text: string;
}

export type LlmScheduleTraceEvent =
  | {
      stage: "prompt_ready";
      endpoint: string;
      model: string;
      messageCount: number;
      promptPreview: string;
    }
  | {
      stage: "response_received";
      status: number;
      durationMs: number;
      reasoning?: string;
      rawContent: string;
    }
  | {
      stage: "parsed";
      count: number;
      titles: string[];
    };

export interface LlmExtractorConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  anchorDate?: string;
  onTrace?: (event: LlmScheduleTraceEvent) => void;
}

export function redactPiiText(text: string): string {
  let phoneIdx = 0;
  let idIdx = 0;
  let mailIdx = 0;
  return text
    .replace(/(?<!\d)(\d{17}[\dXx])(?!\d)/g, () => `<ID_${++idIdx}>`)
    .replace(/(?<!\d)(1[3-9]\d{9})(?!\d)/g, () => `<PHONE_${++phoneIdx}>`)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, () => `<EMAIL_${++mailIdx}>`);
}

function parseJsonArrayFromLlm(content: string): Array<Record<string, unknown>> {
  const trimmed = content.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const raw = fenced ? fenced[1]!.trim() : trimmed;
  const parsed = JSON.parse(raw) as unknown;
  if (Array.isArray(parsed)) return parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"));
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown }).items)) {
    return (parsed as { items: Array<Record<string, unknown>> }).items;
  }
  return [];
}

const WEEKDAY_NAMES = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"] as const;

/** 格式化本地实时日期时间（含星期与时区偏移），辅助大语言模型推算相对时间。 */
export function formatLocalDateTime(date: Date): {
  dateStr: string;
  timeStr: string;
  weekday: string;
  tzOffset: string;
} {
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const timeStr = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const weekday = WEEKDAY_NAMES[date.getDay()] ?? "星期一";
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const tzOffset = `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
  return { dateStr, timeStr, weekday, tzOffset };
}

/** 调用用户配置的 OpenAI 兼容大语言模型识别日程与结构化日志。 */
export async function extractSchedulesWithLlm(
  messages: readonly RawChatSnippet[],
  config: LlmExtractorConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<EphemeralArrangedLogInput[]> {
  if (!config.baseUrl.trim() || !config.model.trim()) {
    throw new Error("请先在「API 设置」中配置大模型接口地址与模型");
  }
  if (messages.length === 0) return [];

  const now = new Date();
  const live = formatLocalDateTime(now);
  const anchorDate = config.anchorDate ?? live.dateStr;
  const redactedLines = messages.map((m, i) => {
    const msgTime = m.tsSec > 0 ? formatLocalDateTime(new Date(m.tsSec * 1000)) : null;
    const msgStamp = msgTime ? `${msgTime.dateStr} ${msgTime.timeStr.slice(0, 5)}` : "未知时间";
    return `[${i}] (${m.originLabel} · ${msgStamp}) ${redactPiiText(m.text)}`;
  });

  const systemPrompt =
    "你是个人日程与日志分析助手。请结合当前实时日期时间与每条消息的发送时间，从脱敏聊天消息中识别真实有效的日程、截止事项、会议或待办，忽略广告和闲聊。" +
    "严格只输出 JSON 数组，每项包含字段：title(string), logSummary(string), startHour(0-23数字), durationMin(整数), priority(1-5整数), sourceIndex(整数)。";
  const userPrompt =
    `当前实时时间：${live.dateStr} ${live.timeStr}（${live.weekday}，时区 ${live.tzOffset}）\n` +
    `排程基准日期：${anchorDate}\n消息列表：\n${redactedLines.join("\n")}`;

  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const cleanKey = assertAsciiApiKey(config.apiKey);
  if (cleanKey) headers.Authorization = `Bearer ${cleanKey}`;

  config.onTrace?.({
    stage: "prompt_ready",
    endpoint,
    model: config.model,
    messageCount: messages.length,
    promptPreview: userPrompt.slice(0, 1200),
  });

  const startedAt = Date.now();
  const res = await fetchImpl(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      temperature: 0.1,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  const durationMs = Date.now() - startedAt;

  if (!res.ok) {
    throw new Error(`大模型日程识别失败（HTTP ${res.status}）`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  };
  const msgObj = data.choices?.[0]?.message;
  const content = msgObj?.content ?? "[]";
  const reasoning = typeof msgObj?.reasoning_content === "string" ? msgObj.reasoning_content : undefined;

  config.onTrace?.({
    stage: "response_received",
    status: res.status,
    durationMs,
    reasoning,
    rawContent: content.slice(0, 2000),
  });

  const rows = parseJsonArrayFromLlm(content);
  const dayStart = new Date(`${anchorDate}T00:00:00`);
  const baseMs = Number.isNaN(dayStart.getTime()) ? Date.now() : dayStart.getTime();

  const mapped = rows.map((row, idx) => {
    const srcIdx = Number(row.sourceIndex ?? 0);
    const origin = messages[srcIdx] ?? messages[0]!;
    const startHour = Math.max(6, Math.min(23, Number(row.startHour ?? 9 + idx)));
    const durationMin = Math.max(15, Number(row.durationMin ?? 60));
    const startAtMs = baseMs + startHour * 3600_000;
    return {
      logId: `llm_${Date.now()}_${idx}`,
      originLabel: origin.originLabel,
      title: String(row.title || "未命名日程").slice(0, 120),
      logSummary: String(row.logSummary || row.title || "").slice(0, 120),
      startAtMs,
      endAtMs: startAtMs + durationMin * 60_000,
      priority: Math.max(1, Math.min(5, Math.round(Number(row.priority ?? 3)))),
      source: origin.source,
    };
  });

  config.onTrace?.({
    stage: "parsed",
    count: mapped.length,
    titles: mapped.map((m) => m.title),
  });

  return mapped;
}
