/**
 * 模型页「额度」这一片：其余来源的额度卡、额度走向、重置开关、换号上限。
 *
 * 从 `components/model/useModelPage.ts` 拆出来（见 docs/v2/CODE-AUDIT-AND-CLEANUP.md）。
 * 拆出的目的：灵动岛展开舱的模型网关浮窗也要展示「多个来源合起来还剩多少」，
 * 但不需要订阅账号的登录/切号动作；把「读额度 + 算合计」独立成一份，
 * 浮窗与模型页看到的是同一套读数口径。
 *
 * 口径仍以 `components/model/` 下现有的卡片组件为准：
 * 「订阅账号」按账号列在来源里，这里只管订阅以外的（Key、套餐、钱包余额），
 * 汇总时再用 `agentQuotaMap` / `mergeAccounts` 把账号那部分并进来。
 */
import { useCallback, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";

import { parseAccountCaps } from "../../lib/accountCap.js";
import { agentQuotaMap, type AgentQuota } from "../../lib/agentQuota.js";
import {
  parseAutoReset,
  parseResetLead,
  type AutoResetLevel,
} from "../../lib/autoReset.js";
import { mergeAccounts, type MergedAgent } from "../../lib/mergedQuota.js";
import { nonSubscriptionCards, parseQuotaCards, type QuotaCard } from "../../lib/magpieQuotaCards.js";
import { drawableRows, parseQuotaHistory, type QuotaHistoryRow } from "../../lib/quotaHistory.js";
import { rankText } from "../../lib/quotaRank.js";
import { swapSuggestions, type SwapSuggestion } from "../../lib/swapAccount.js";
import { readCache, writeCache } from "../../lib/pageCache.js";
import type { AccountRow, ProviderRow } from "../../lib/magpieCli.js";
import { useModelRuntime, type ModelRuntime } from "./useProviders.js";

export interface UseQuotaUsageOptions {
  /** 订阅账号：合计、换号提示都从这份来。浮窗里由 `useProviders` 提供。 */
  accounts: readonly AccountRow[];
  /** 已添加的来源：用来区分「已经有来源行的额度」与「只剩额度卡的那些」。 */
  providers?: readonly ProviderRow[];
  /** 与宿主共用的读取基建。缺省自建一份。 */
  runtime?: Partial<ModelRuntime>;
}

export interface QuotaUsageSlice {
  quotaCards: QuotaCard[];
  setQuotaCards: Dispatch<SetStateAction<QuotaCard[]>>;
  history: QuotaHistoryRow[];
  setHistory: Dispatch<SetStateAction<QuotaHistoryRow[]>>;
  historyDays: number;
  setHistoryDays: Dispatch<SetStateAction<number>>;
  autoResetLevels: Map<string, AutoResetLevel>;
  setAutoResetLevels: Dispatch<SetStateAction<Map<string, AutoResetLevel>>>;
  resetLead: number | null;
  setResetLead: Dispatch<SetStateAction<number | null>>;
  accountCaps: Map<string, number>;
  setAccountCaps: Dispatch<SetStateAction<Map<string, number>>>;
  /** 重置倒计时与「读数几分钟前」共用一个时钟。 */
  now: number;
  setNow: Dispatch<SetStateAction<number>>;
  agentQuotas: Map<string, AgentQuota>;
  mergedAccounts: MergedAgent[];
  swapHints: SwapSuggestion[];
  accountRank: ReturnType<typeof rankText>;
  capOf: (row: AccountRow) => number;
  keyQuotas: QuotaCard[];
  quotaByProvider: Map<string, QuotaCard>;
  orphanQuotas: QuotaCard[];
  loadQuotas: () => Promise<void>;
  loadHistory: (days?: number) => Promise<void>;
  loadAutoReset: () => Promise<void>;
  capAgents: string[];
  capAgentsKey: string;
  capsLoaded: RefObject<string | null>;
  loadCaps: (force?: boolean) => Promise<void>;
}

export function useQuotaUsage(options: UseQuotaUsageOptions): QuotaUsageSlice {
  const { accounts, providers = [], runtime: given } = options;
  const runtime = useModelRuntime(given);
  const { cli, once, reportRead } = runtime;

  /**
   * 订阅以外的额度（Key、套餐、钱包余额，内核 `quota --json`）。
   * `accounts --json` 只讲订阅账号；按量付费的 Key 花到哪儿去了、还剩多少，
   * 原先在界面上完全看不到。
   */
  const [quotaCards, setQuotaCards] = useState<QuotaCard[]>(() =>
    parseQuotaCards(readCache("quotas") || ""),
  );
  /** 额度走向：内核记下的历史读数（只在真有两条以上读数的窗口上画）。 */
  const [history, setHistory] = useState<QuotaHistoryRow[]>([]);
  /** 额度走向看几天（内核 `quota history --days n`，默认一周）。 */
  const [historyDays, setHistoryDays] = useState(7);
  /**
   * Codex 账号「重置谁花」（账号 → 档位）。内核只以散文报告，
   * 没读过就当作关闭，绝不替用户猜一个「开着」。
   */
  const [autoResetLevels, setAutoResetLevels] = useState<Map<string, AutoResetLevel>>(() => new Map());
  /** 「快过期时提前多久花」（分钟，`quota auto-reset lead`）；null = 这次没读到。 */
  const [resetLead, setResetLead] = useState<number | null>(null);
  /**
   * 每个账号「用到百分之几就换下一个」（`provider account-cap`）：键是小写账号名。
   * 内核按 provider 报一遍所有账号的档位，所以按 agent 去重、合并成一张表。
   */
  const [accountCaps, setAccountCaps] = useState<Map<string, number>>(() => new Map());
  /**
   * 重置倒计时与「读数几分钟前」都要跟着时间走。集中一个时钟；
   * 定时器由宿主（模型页）按「有没有账号」决定开不开。
   */
  const [now, setNow] = useState(() => Date.now());

  /** 「运行」页每行贴的额度徽标：与「来源 → 订阅账号」是同一份数据。 */
  const agentQuotas = useMemo(() => agentQuotaMap(accounts, now), [accounts, now]);
  /** 同一家两三个账号的窗口合计：一个账号自己的已经在来源里列过。 */
  const mergedAccounts = useMemo(() => mergeAccounts(accounts, now), [accounts, now]);
  /** 有账号用完、同门还有余量的：问一句要不要换过去。 */
  const swapHints = useMemo(() => swapSuggestions(accounts), [accounts]);
  /** 哪个账号最宽裕、哪个最紧：账号多时不必自己一行行扫进度条。 */
  const accountRank = useMemo(() => rankText(accounts), [accounts]);
  /**
   * 一个账号的「用到多少换下一个」：内核报的是账号本身的名字，有些人给账号起了别名，
   * 所以先按账号名找、再按别名找；两处都没有就是不设上限。
   */
  const capOf = (row: AccountRow): number => {
    const direct = accountCaps.get((row.user ?? "").toLowerCase());
    if (direct !== undefined) return direct;
    return (row.alias ? accountCaps.get(row.alias.toLowerCase()) : undefined) ?? 0;
  };
  /** 订阅以外（Key / 套餐 / 余额）的额度：订阅已经在来源里按账号列过。 */
  const keyQuotas = useMemo(() => nonSubscriptionCards(quotaCards), [quotaCards]);
  /** provider id → 这份额度：额度写在该来源行旁边，额度卡只留没有来源行的。 */
  const quotaByProvider = useMemo(() => {
    const map = new Map<string, QuotaCard>();
    for (const card of keyQuotas) map.set(card.provider, card);
    return map;
  }, [keyQuotas]);
  /** 没有对应来源行的额度卡（钱包余额、没有 Key 的套餐）。 */
  const orphanQuotas = useMemo(
    () => keyQuotas.filter((card) => !providers.some((provider) => provider.id === card.provider)),
    [keyQuotas, providers],
  );

  /** 其余来源的额度：`accounts` 只讲订阅，这些只在这里出现。 */
  const loadQuotas = useCallback(
    () =>
      once("quotas", async () => {
        if (!cli) return;
        const result = await cli.cli(["quota", "--json"]);
        reportRead("quotas", result);
        if (!result.ok) return;
        setQuotaCards(parseQuotaCards(result.stdout || ""));
        writeCache("quotas", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  /**
   * 额度走向：内核记下的历史读数（`quota history --days n --json`）。
   * 天数由用户选（7/14/30），所以去重键里带上天数：同一档并发只发一条，换档照常重读。
   */
  const loadHistory = useCallback(
    (days: number = historyDays) =>
      once(`history:${days}`, async () => {
        if (!cli) return;
        const result = await cli.cli(["quota", "history", "--days", String(days), "--json"]);
        setHistory(drawableRows(parseQuotaHistory(result.stdout || "")));
      }),
    [cli, once, historyDays],
  );

  /** Codex 的「重置谁花」：内核只以散文报告，读一次很便宜，放第二波。 */
  const loadAutoReset = useCallback(
    () =>
      once("autoReset", async () => {
        if (!cli) return;
        const [levels, lead] = await Promise.all([
          cli.cli(["quota", "auto-reset"]),
          cli.cli(["quota", "auto-reset", "lead"]),
        ]);
        setAutoResetLevels(parseAutoReset(`${levels.stdout || ""}${levels.stderr || ""}`));
        setResetLead(parseResetLead(`${lead.stdout || ""}${lead.stderr || ""}`));
      }),
    [cli, once],
  );

  /** 每个账号「用到百分之几就换下一个」：按账号里的 agent 去重后各问一次。 */
  const capAgents = useMemo(
    () => [...new Set(accounts.map((row) => row.agent))].filter(Boolean).sort(),
    [accounts],
  );
  // 档位是按来源存的：同一批来源下多一个账号，答案不会变，不必再问一遍。
  const capAgentsKey = capAgents.join(",");
  const capsLoaded = useRef<string | null>(null);
  const loadCaps = useCallback(
    (force = false) => {
      if (cli && !force && capsLoaded.current === capAgentsKey) return Promise.resolve();
      return once("caps", async () => {
        if (!cli) return;
        if (capAgents.length === 0) {
          capsLoaded.current = capAgentsKey;
          setAccountCaps(new Map());
          return;
        }
        const results = await Promise.all(
          capAgents.map((agent) => cli.cli(["provider", "account-cap", agent])),
        );
        const merged = new Map<string, number>();
        for (const result of results) {
          for (const [key, value] of parseAccountCaps(`${result.stdout || ""}${result.stderr || ""}`)) {
            merged.set(key, value);
          }
        }
        capsLoaded.current = capAgentsKey;
        setAccountCaps(merged);
      });
    },
    [capAgents, capAgentsKey, cli, once],
  );

  return {
    quotaCards,
    setQuotaCards,
    history,
    setHistory,
    historyDays,
    setHistoryDays,
    autoResetLevels,
    setAutoResetLevels,
    resetLead,
    setResetLead,
    accountCaps,
    setAccountCaps,
    now,
    setNow,
    agentQuotas,
    mergedAccounts,
    swapHints,
    accountRank,
    capOf,
    keyQuotas,
    quotaByProvider,
    orphanQuotas,
    loadQuotas,
    loadHistory,
    loadAutoReset,
    capAgents,
    capAgentsKey,
    capsLoaded,
    loadCaps,
  };
}

/** 兼容别名：浮窗只读额度时用这个名字读起来更直白。 */
export type { ModelRuntime } from "./useProviders.js";

