import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageShell } from "../layout/PageShell.js";
import { PageTabs } from "../layout/PageTabs.js";
import {
  AlertIcon,
  AssistantIcon,
  CheckIcon,
  ChevronIcon,
  ModelIcon,
  PlugIcon,
  RefreshIcon,
  TrashIcon,
  WorkflowIcon,
} from "../icons.js";
import { ConfirmDialog } from "../ConfirmDialog.js";
import { ModelTraceView } from "../ModelTraceView.js";
import { Button } from "../ui/Button.js";
import { EmptyState } from "../ui/EmptyState.js";
import { IconButton } from "../ui/IconButton.js";
import { SkeletonCard } from "../ui/Skeleton.js";
import { Stat } from "../ui/Stat.js";
import { TextAreaField, TextField } from "../ui/Field.js";
import { ModelUsageView } from "../ModelUsageView.js";
import { BackupPanel } from "./BackupPanel.js";
import { CloudSyncCard } from "./CloudSyncCard.js";
import { Avatar } from "../Avatar.js";
import { ModelCatalogPanel } from "./ModelCatalogPanel.js";
import { SubscriptionRow } from "./SubscriptionRow.js";
import { AccountFilterRow } from "./AccountFilterRow.js";
import {
  accountFilterEmptyText,
  filterAccounts,
  type AccountFilter,
} from "../../lib/accountFilter.js";
import { QUOTA_BADGE } from "./quotaBadge.js";
import { DomesticCard } from "./DomesticCard.js";
import { QuotaReminder } from "./QuotaReminder.js";
import { swapArgs, swapSuggestions, swapText, type SwapSuggestion } from "../../lib/swapAccount.js";
import { rankText } from "../../lib/quotaRank.js";
import {
  autoResetArgs,
  autoResetLevelText,
  parseAutoReset,
  parseResetLead,
  resetLeadArgs,
  resetLeadLabel,
  spendsExpiringResets,
  type AutoResetLevel,
} from "../../lib/autoReset.js";
import { capArgs, parseAccountCaps } from "../../lib/accountCap.js";
import { QuotaCards } from "./QuotaCards.js";
import { QuotaTrendCard } from "./QuotaTrendCard.js";
import { drawableRows, parseQuotaHistory, type QuotaHistoryRow } from "../../lib/quotaHistory.js";
import {
  cardSummary,
  cardTone,
  nonSubscriptionCards,
  parseQuotaCards,
  quotaKindLabel,
  type QuotaCard,
} from "../../lib/magpieQuotaCards.js";
import {
  discoveryArgs,
  discoveryText,
  parseDiscovery,
  type DiscoveryState,
} from "../../lib/discovery.js";
import { readCache, writeCache } from "../../lib/pageCache.js";
import { readFailureDetail, readFailureText, readFailuresText, setReadError, type ReadErrors, type ReadSection } from "../../lib/readErrors.js";
import { bulkModelTargets, bulkModelText, bulkWriteText, siblingTargets, type BulkModelOutcome } from "../../lib/bulkModel.js";
import { useLlmStore } from "../../store/llm.js";
import { fetchGatewayImageModels } from "../../lib/magpieClient.js";
import { useUiStore } from "../../store/ui.js";
import { ensureDesktopGateway } from "../../lib/magpieHost.js";
import {
  getMagpieCliBridge,
  parseAccounts,
  parseProviders,
  readProviderShow,
  stripAnsi,
  tailText,
  type AccountRow,
  type MagpieCliBridge,
  type MagpieCliEvent,
  type ProviderRow,
} from "../../lib/magpieCli.js";
import { agentSummary } from "../../lib/agentSummary.js";
import { isModelId, parseAgents, type LocalAgent } from "../../lib/magpieAgents.js";
import { engineText } from "../../lib/engineText.js";
import {
  buildModelRows,
  groupModelRows,
  isModelDisabled,
  parseDisabledModels,
  rowsForAgent,
  type DisabledPattern,
} from "../../lib/modelCatalog.js";
import { parseModelSpec } from "../../lib/modelSpec.js";
import {
  parseAgentVisibility,
  pickedOnlyArgs,
  visibilityOf,
  visibilitySummary,
  visibleArgs,
  sameVisibleRange,
  type AgentVisibility,
} from "../../lib/magpieVisible.js";
import { agentName, formatResetIn, latestReadAt } from "../../lib/magpieQuota.js";
import { agentQuotaMap, type AgentQuota } from "../../lib/agentQuota.js";
import { mergeAccounts } from "../../lib/mergedQuota.js";
import { MergedQuotaStrip } from "./MergedQuotaStrip.js";
import {
  balanceAlertText,
  reminderArgs,
  resetReminderText,
  usageAlertText,
} from "../../lib/magpieReminder.js";
import { parseHeaderLines } from "../../lib/magpieSourceHeaders.js";
import {
  describeShowFlags,
  headersToText,
  parseSourceShow,
  type SourceShowFlags,
} from "../../lib/magpieSourceShow.js";
import {
  GROUP_SETTING_FIELDS,
  GROUP_TEMPLATES,
  groupSetArgs,
  groupTemplateArgs,
} from "../../lib/magpieGroups.js";
import {
  SOURCE_TUNE_FIELDS,
  sourceTuneCommands,
  sourceTuneRejected,
  type SourceTuneKey,
} from "../../lib/magpieSourceTune.js";
import {
  SOURCE_MODELS_FIELDS,
  sourceModelsCommands,
  sourceModelsSummary,
  type SourceModelsKey,
} from "../../lib/magpieSourceModels.js";
import {
  SOURCE_PROFILE_FIELDS,
  sourceProfileCommand,
  sourceProfileRejected,
  type SourceProfileKey,
} from "../../lib/magpieSourceProfile.js";
import {
  SOURCE_WIRE_FIELDS,
  sourceWireCommand,
  type SourceWireKey,
} from "../../lib/magpieSourceWire.js";
import { describeProxy, parseProxy, proxyArgs, proxyProblem, type ProxyMode } from "../../lib/magpieProxy.js";
import { parseSearchRoute, type SearchRoute } from "../../lib/magpieSearch.js";
import { HEADER_PRESETS, applyHeaderPreset } from "../../lib/magpieHeaderPresets.js";
import {
  CHECKIN_SWITCHES,
  CHECKIN_VENDORS,
  checkinFailed,
  checkinSummary,
  checkinSwitchArgs,
  checkinSwitchState,
  DOMESTIC_AGENTS,
  DOMESTIC_GROUPS,
  DOMESTIC_KEY_NOTE,
  domesticPluginInstalled,
  parseCheckin,
  parsePluginProviders,
  parseSettingValues,
  type DomesticAgent,
} from "../../lib/magpieDomestic.js";
import {
  parseCompact,
  parseContextCap,
  parseSuffix,
  supportsContextCap,
  type CompactState,
  type ContextCapState,
  type SuffixState,
} from "../../lib/modelGlobals.js";
import { GlobalModelSettings } from "./GlobalModelSettings.js";
import { ImageModelSettings } from "./ImageModelSettings.js";
import { SearchProviderSettings } from "./SearchProviderSettings.js";
import { textSetting } from "../../lib/modelSettings.js";
import { supportsModelTier } from "../../lib/modelTier.js";
import {
  PROVIDER_MODELS_CHOICE_HINT,
  PROVIDER_MODELS_CHOICE_LABEL,
  addProviderModelArgs,
  parseProviderModels,
  providerModelLabel,
  providerModelsChoiceArgs,
  refreshProviderModelsArgs,
  removeProviderModelArgs,
  type ProviderModel,
} from "../../lib/providerModels.js";
import {
  checkApiKey,
  normalizeProviderUrl,
  providerTestVerdict,
} from "../../lib/settings/providerForm.js";
import {
  MAGPIE_PRESETS,
  defaultPlanOption,
  detectPlanFromShow,
  findPreset,
  parseShowUrls,
  planOptionOf,
  presetAddArgs,
  type PlanKind,
} from "../../lib/magpiePresets.js";
import { TABS, AGENT_CUSTOM, type TabKey } from "./modelPageBits.js";

// REQ-024: ModelPage state/effects/handlers moved verbatim into a hook; the returned
// object is the single model consumed by the extracted view components.
export function useModelPage() {
  const profiles = useLlmStore((s) => s.profiles);
  /** 网关目录：显示名、思考档、窗口、图片输入都来自这里（模型页以前忽略了它们）。 */
  const catalogModels = useLlmStore((s) => s.models);
  const refreshCatalog = useLlmStore((s) => s.refreshCatalog);
  const gatewayConfig = useLlmStore((s) => s.gateway);

  const cli = useMemo<MagpieCliBridge | null>(() => getMagpieCliBridge(), []);
  const [tab, setTab] = useState<TabKey>("sources");

  // 命令面板的二级视图入口（d.142）：见 store/ui.ts 的 `focus-tab`。
  const paletteIntent = useUiStore((s) => s.paletteIntent);
  const consumePaletteIntent = useUiStore((s) => s.consumePaletteIntent);
  useEffect(() => {
    if (paletteIntent?.kind !== "focus-tab") return;
    const { page, tab: want } = paletteIntent.data ?? {};
    if (page !== "model" || !want) return;
    if (!TABS.some((t) => t.key === want)) return;
    setTab(want as TabKey);
    consumePaletteIntent();
  }, [paletteIntent, consumePaletteIntent]);
  const [busy, setBusy] = useState<string | null>(null);
  const [output, setOutput] = useState<{ title: string; text: string; ok: boolean } | null>(null);
  /** 来源区的就地反馈：加完一个来源给一句话，用户还要继续加，所以不跳页。 */
  const [notice, setNoticeState] = useState<{ text: string; failed: boolean } | null>(null);
  /**
   * 提示条：普通消息与失败用两种颜色，别让「签到失败」长成完成的样子。
   * 保留 setNotice(字符串) 的老签名，新增的两步动作才传第二个参数。
   */
  const setNotice = useCallback((text: string, failed = false) => {
    setNoticeState({ text: engineText(text), failed });
  }, []);
  /**
   * 先用上一次读到的原话画一版。
   *
   * `providers` 要 600ms 上下、`accounts` 400ms 上下，每次打开都空等这半秒不划算；
   * 有缓存就先画出来，真正的读取一回来就把它替换掉。缓存里存的是内核原话，
   * 解析规则变了它会跟着失效，不会出现「旧形状 + 新逻辑」。
   */
  const [providers, setProviders] = useState<ProviderRow[]>(() =>
    parseProviders(readCache("providers") || ""),
  );
  const [accounts, setAccounts] = useState<AccountRow[]>(() =>
    parseAccounts(readCache("accounts") || ""),
  );
  /**
   * 订阅以外的额度（Key、套餐、钱包余额，内核 `quota --json`）。
   *
   * `accounts --json` 只讲订阅账号；按量付费的 Key 花到哪儿去了、还剩多少，
   * 原先页面上完全看不到，只能开终端敲命令。
   */
  const [quotaCards, setQuotaCards] = useState<QuotaCard[]>(() =>
    parseQuotaCards(readCache("quotas") || ""),
  );
  /**
   * 哪一段这次没读到、内核怎么说的。
   *
   * 读失败（内核没起来、缺运行文件、超时）与「真的没有」在界面上必须分开：
   * 前者要说「没读到」并给一句原因，否则用户会按「去登录一个账号」去修一个服务问题。
   */
  const [readErrors, setReadErrors] = useState<ReadErrors>({});
  /** 自动收取本机登录的开关状态；空 = 这次没读到。 */
  const [discovery, setDiscovery] = useState<DiscoveryState | null>(null);
  /** 额度走向：内核记下的历史读数（只在真有两条以上读数的窗口上画）。 */
  const [history, setHistory] = useState<QuotaHistoryRow[]>([]);
  /** 额度走向看几天（内核 `quota history --days n`，默认一周）。 */
  const [historyDays, setHistoryDays] = useState(7);
  /**
   * Codex 账号「重置谁花」（账号 → 档位）。
   *
   * 内核把这个开关存在 settings 里，但 `settings list --json` 与 `accounts --json` 都不报它，
   * 只能读 `quota auto-reset` 的散文输出：没读过就当作关闭，绝不替用户猜一个「开着」。
   */
  const [autoResetLevels, setAutoResetLevels] = useState<Map<string, AutoResetLevel>>(() => new Map());
  /**
   * 每个账号「用到百分之几就换下一个」（`provider account-cap`）：键是小写账号名。
   * 内核按 provider 报一遍所有账号的档位，所以读的时候按 agent 去重、合并成一张表。
   */
  const [accountCaps, setAccountCaps] = useState<Map<string, number>>(() => new Map());
  /** 同一家有几个人：只有这一家有第二份额度时，「用到多少换下一个」才有意义。 */
  const agentAccountCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of accounts) counts.set(row.agent, (counts.get(row.agent) ?? 0) + 1);
    return counts;
  }, [accounts]);
  /** 「快过期时提前多久花」（分钟，`quota auto-reset lead`）；null = 这次没读到。 */
  const [resetLead, setResetLead] = useState<number | null>(null);
  /** 订阅账号上正在跑的动作（`agent:user`；刷新全量时是 `refresh`）：只忙那一处。 */
  const [accountBusy, setAccountBusy] = useState<string | null>(null);
  /**
   * 已经接进来的国内端 agent id。WorkBuddy、Qoder 这些端的登录与额度由接入组件
   * 供给，内核自己的登录流只认 Claude/ChatGPT/Copilot/Gemini/Antigravity；
   * 这张表决定点下去是「直接登录」还是「先接进来再登录」，页面上不区分这两种情况。
   */
  const [pluginProviders, setPluginProviders] = useState<Set<string>>(() => new Set());
  /**
   * settings 的现值（key → value）：国内端的「每天自动签到」是四个厂商开关，
   * 读一次 `settings list --json` 就有全部，不必逐个 get。
   */
  const [settingValues, setSettingValues] = useState<Map<string, unknown>>(() => new Map());
  /**
   * 重置倒计时与「读数几分钟前」都要跟着时间走。集中一个时钟：
   * 每分钟跳一次，没有账号就不开定时器（不白跑）。
   */
  const [now, setNow] = useState(() => Date.now());
  /**
   * 「运行 → 本机智能体」每行贴的额度徽标（d.282）：和「来源 → 订阅账号」是同一份数据，
   * 这样选模型时就能看见「这个智能体的免费额度还剩多少」。
   */
  const agentQuotas = useMemo(() => agentQuotaMap(accounts, now), [accounts, now]);
  /** 同一家两三个账号的窗口合计：一个账号自己的已经在下面那行。 */
  const mergedAccounts = useMemo(() => mergeAccounts(accounts, now), [accounts, now]);
  /** 有账号用完、同门还有余量的：问一句要不要换过去（内核只替 Claude / Codex 换号）。 */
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
  /** 订阅以外（Key / 套餐 / 余额）的额度：订阅已经在「订阅账号」卡里按账号列过。 */
  const keyQuotas = useMemo(() => nonSubscriptionCards(quotaCards), [quotaCards]);
  /**
   * provider id → 这份额度（d.340）。
   *
   * 「已添加的来源」每一行本来就是那个 provider 的操作位（测试、换 Key、删除），
   * 额度写在那儿才挨着能动手的地方；所以额度卡只留没有来源行的那些（钱包余额、
   * 没有 Key 的套餐），同一个 provider 不再在两张卡里各说一遍。
   */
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
  /**
   * 账号列表的筛选项（`all` = 不筛）。
   *
   * 账号一多，真正要看的往往是「哪个快用完了」「哪个要重新登录」；筛完再刷新或
   * 切号时也留在这一档上，方便连续处理同一类账号。
   */
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const visibleAccounts = useMemo(
    () => filterAccounts(accounts, accountFilter),
    [accounts, accountFilter],
  );
  /** 本机智能体：ls 输出解析；改写会写入它们的配置文件，所以有二次确认。 */
  const [agents, setAgents] = useState<LocalAgent[]>(() =>
    parseAgents(readCache("agents") || ""),
  );
  const [agentConfirm, setAgentConfirm] = useState<{ id: string; name: string; model: string } | null>(
    null,
  );
  /** 每行待应用的模型输入（按智能体展示名索引，不持久化）。 */
  /**
   * 待确认的动作（审计 F4）：来源与搜索来源以前点一下就执行，而同一页的分组/密钥
   * 删除却是两步确认——同一件不可恢复的事有两套语言。现在统一走 ConfirmDialog。
   *
   * 不只有删除：订阅账号的「切到这个」会改写别的工具的登录状态，同样先问一句，
   * 但那不是破坏性操作，所以按钮用 `tone: "primary"` 而不是红的。
   */
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    desc: string;
    confirmLabel: string;
    tone?: "danger" | "primary";
    action: () => void;
  } | null>(null);
  const [agentModels, setAgentModels] = useState<Record<string, string>>({});
  /** 智能体模型选「自定义…」后手填的 provider/model。 */
  const [agentCustom, setAgentCustom] = useState<Record<string, string>>({});
  /** 「一次给多个工具设同一个模型」里挑的那个模型。 */
  const [bulkModel, setBulkModel] = useState("");
  const [loading, setLoading] = useState(true);
  /** 被 `model disable` 关掉的模型（glob 模式 + 当前命中）。 */
  const [disabledModels, setDisabledModels] = useState<DisabledPattern[]>([]);
  /** 全局模型设置（名字后缀 / 压缩窗口 / 窗口上限）。 */
  const [suffix, setSuffix] = useState<SuffixState>({ mode: "" });
  const [compact, setCompact] = useState<CompactState>({ fullContext: false });
  const [contextCap, setContextCap] = useState<ContextCapState>({});
  /** 内核认不认识 `model context-cap`：不认识就整块不摆，免得保存必报错。 */
  const [capSupported, setCapSupported] = useState(false);
  /** 看图模型 / 画图模型（`magpie settings` 的 vision、imageGen；空 = 自动或关掉）。 */
  const [visionModel, setVisionModel] = useState("");
  /** 看图模型描述图片时的思考档（`settings visionEffort`；空 = 用它自己的默认）。 */
  const [visionEffort, setVisionEffort] = useState("");
  const [imageGenModel, setImageGenModel] = useState("");
  /** 内核认不认识 `model tier`：不认识就不摆速度档，免得保存必报错。 */
  const [tierSupported, setTierSupported] = useState(false);
  /** 网关单独列出的画图模型（`/v1/models?kind=image`），给「画图模型」下拉用。 */
  const [drawerModels, setDrawerModels] = useState<{ id: string; name: string }[]>([]);
  /** 每个智能体被收窄到的来源（`magpie visible`；没出现的能看到全部）。 */
  const [visibility, setVisibility] = useState<AgentVisibility[]>([]);
  /** 展开「可见模型」的智能体 id。 */
  const [visibleOpen, setVisibleOpen] = useState<string | null>(null);
  /** 可见模型编辑中的勾选（agent id → 来源 id 列表）。 */
  const [visibleDraft, setVisibleDraft] = useState<Record<string, string[]>>({});
  /** 选中的厂商与地址类型（plan 是 planOptions 里的 id，普通地址默认）。 */
  const [presetKey, setPresetKey] = useState<{ id: string; plan: string; key: string } | null>(null);
  const [custom, setCustom] = useState({ open: false, id: "", url: "", key: "", models: "" });
  /** 自定义来源的保存前校验错误（就地显示，不弹窗、不清空已填内容）。 */
  const [customError, setCustomError] = useState<string | null>(null);
  /** 展开高级时按需读 `provider show` 的结果：chat 地址 + 普通/套餐。 */
  const [showCache, setShowCache] = useState<
    Record<
      string,
      { chat: string; plan: PlanKind; models: ProviderModel[]; note: string; flags: SourceShowFlags }
    >
  >({});
  const [showLoading, setShowLoading] = useState<string | null>(null);
  /** 来源的连通性测试结论，按来源 id 记：行上直接写「通过 · 1.2 秒」或「连不上」。 */
  const [testState, setTestState] = useState<
    Record<string, { state: "running" | "ok" | "bad"; label: string; detail: string }>
  >({});
  /** 正在一家一家测（「全部测一遍」按着的时候）：按钮要变成进行中，也不能重复点。 */
  const [testingEvery, setTestingEvery] = useState(false);
  /**
   * 来源区的搜索词：只筛「API Key 服务商」与「国产智能体」这两排卡片。
   * 已添加的来源、订阅账号都不动——那是每天要点的，藏起来会让人以为被删了。
   */
  const [sourceFilter, setSourceFilter] = useState("");
  // 网络代理（d.402）：三选一 + 一个地址。值来自设置里那份表，改完立刻重读。
  const [proxyMode, setProxyMode] = useState<ProxyMode>("system");
  const [proxyAddress, setProxyAddress] = useState("");
  /** 网页搜索交给谁、先问谁、想多深（`settings` 的三项）。 */
  const [searchRoute, setSearchRoute] = useState<SearchRoute>({ searcher: "", effort: "", first: "" });
  /** 名字 / 说明 / id 里任一处含这个词就算匹配（不区分大小写）；空搜索词一律算匹配。 */
  const matchesSourceFilter = (id: string, name: string, desc: string) => {
    const query = sourceFilter.trim().toLowerCase();
    if (query === "") return true;
    return [id, name, desc].some((text) => text.toLowerCase().includes(query));
  };
  const [live, setLive] = useState("");
  const liveRef = useRef("");
  const [runId, setRunId] = useState<string | null>(null);
  const [terminalInput, setTerminalInput] = useState("");
  const [groupForm, setGroupForm] = useState({ name: "", models: "", routing: "smart", target: "" });
  /** 组的设置项（会话亲和 / 是否列出 / 推理档 / 上下文 / 族），空字符串＝不改。 */
  const [groupSettings, setGroupSettings] = useState<Record<string, string>>({});
  /** 来源高级设置（只在展开某个来源时显示）。 */
  const [advancedProvider, setAdvancedProvider] = useState<string | null>(null);
  const [providerForm, setProviderForm] = useState({
    key: "",
    routing: "",
    fallback: "",
    modelsUrl: "",
    headerText: "",
    patience: "",
    errors: "",
    atOnce: "",
    rpm: "",
    queue: "",
    quotaRest: "",
    restCap: "",
    listed: "",
    refreshEvery: "",
    autoInclude: "",
    free: "",
    context: "",
    family: "",
    unmasked: "",
    userAgent: "",
    search: "",
    compaction: "",
  });
  /** 调流那几格各写各的：留空就是「这次不改」，不是「改回默认」。 */
  const tuneSetters: Record<SourceTuneKey, (value: string) => void> = {
    atOnce: (value) => setProviderForm({ ...providerForm, atOnce: value }),
    rpm: (value) => setProviderForm({ ...providerForm, rpm: value }),
    queue: (value) => setProviderForm({ ...providerForm, queue: value }),
    quotaRest: (value) => setProviderForm({ ...providerForm, quotaRest: value }),
    restCap: (value) => setProviderForm({ ...providerForm, restCap: value }),
  };
  /** 模型清单那几格同理：不选就是这次不改。 */
  const modelsSetters: Record<SourceModelsKey, (value: string) => void> = {
    listed: (value) => setProviderForm({ ...providerForm, listed: value }),
    refreshEvery: (value) => setProviderForm({ ...providerForm, refreshEvery: value }),
    autoInclude: (value) => setProviderForm({ ...providerForm, autoInclude: value }),
  };
  /** 「它是什么」那几格：算不算免费、上下文多大、族标签、原文发不发。 */
  const profileSetters: Record<SourceProfileKey, (value: string) => void> = {
    free: (value) => setProviderForm({ ...providerForm, free: value }),
    context: (value) => setProviderForm({ ...providerForm, context: value }),
    family: (value) => setProviderForm({ ...providerForm, family: value }),
    unmasked: (value) => setProviderForm({ ...providerForm, unmasked: value }),
  };
  /** 端的小开关：搜索、压缩、User-Agent，同样是「不选就不改」。 */
  const wireSetters: Record<SourceWireKey, (value: string) => void> = {
    userAgent: (value) => setProviderForm({ ...providerForm, userAgent: value }),
    search: (value) => setProviderForm({ ...providerForm, search: value }),
    compaction: (value) => setProviderForm({ ...providerForm, compaction: value }),
  };
  /** 每个来源「添加模型」输入框里的内容。 */
  const [modelAdd, setModelAdd] = useState<Record<string, string>>({});
  /** 路由分组规则（可选）：把某一类请求先交给组里指定模型。 */
  const [ruleForm, setRuleForm] = useState({
    group: "",
    use: "",
    tokens: "",
    folders: "",
    time: "",
    intent: "",
  });
  const [searchForm, setSearchForm] = useState({ api: "", key: "", target: "" });
  const [termCommand, setTermCommand] = useState("");
  /** 网关密钥（共享给其他设备/CI 用）的输入。 */
  const [gatewayKeyForm, setGatewayKeyForm] = useState({ name: "", readOnly: false, target: "" });

  useEffect(() => {
    void ensureDesktopGateway();
  }, []);

  useEffect(() => {
    if (!cli) {
      setLoading(false);
      return;
    }
    return cli.onCli((event: MagpieCliEvent) => {
      if (event.type === "start") {
        setRunId(event.runId);
        return;
      }
      if (event.type !== "stdout" && event.type !== "stderr") return;
      liveRef.current += event.text ?? "";
      setLive(engineText(tailText(stripAnsi(liveRef.current))));
    });
  }, [cli]);

  /**
   * 同一个加载器同时只跑一份。
   *
   * 每次加载都要起一个内核进程（实测 `providers` 629ms、`accounts` 425ms、
   * 其余 280–430ms），首屏与「刷新」撞在一起时重复起进程既慢又会让旧读数
   * 覆盖新读数。同键的并发请求直接复用前一份。
   */
  const inflight = useRef(new Map<string, Promise<void>>());
  const once = useCallback((key: string, run: () => Promise<void>): Promise<void> => {
    const pending = inflight.current.get(key);
    if (pending) return pending;
    const task = run().finally(() => inflight.current.delete(key));
    inflight.current.set(key, task);
    return task;
  }, []);

  /**
   * 记下这一段读失败的原因；读成功时把它抹掉。
   *
   * state 之外再留一份 ref：一批读完之后要立刻总结「哪几段没读到」，
   * 而那时 state 还没重新渲染，闭包里读到的是旧值。
   */
  const readErrorsRef = useRef<ReadErrors>({});
  const reportRead = useCallback((section: ReadSection, result: { ok: boolean; stderr?: string; error?: string }) => {
    const next = setReadError(
      readErrorsRef.current,
      section,
      result.ok ? null : readFailureDetail(result.stderr || "", result.error),
    );
    readErrorsRef.current = next;
    setReadErrors(next);
  }, []);

  const loadProviders = useCallback(
    () =>
      once("providers", async () => {
        if (!cli) return;
        const result = await cli.cli(["providers"]);
        reportRead("providers", result);
        // 读失败时留住上一次的读数：一次超时不该把已经看到的列表抹成空。
        if (!result.ok) return;
        setProviders(parseProviders(result.stdout || ""));
        // 留一份原话给下一次打开先画：读取本身要半秒多，页面不必空等。
        writeCache("providers", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  const loadAccounts = useCallback(
    () =>
      once("accounts", async () => {
        if (!cli) return;
        const result = await cli.cli(["accounts", "--json"]);
        reportRead("accounts", result);
        // 读失败时留住上一次的读数：一次超时不该把已经看到的列表抹成空。
        if (!result.ok) return;
        setAccounts(parseAccounts(result.stdout || ""));
        writeCache("accounts", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  const loadAgents = useCallback(
    () =>
      once("agents", async () => {
        if (!cli) return;
        const result = await cli.cli(["ls"]);
        reportRead("agents", result);
        // 读失败时留住上一次的读数：一次超时不该把已经看到的列表抹成空。
        if (!result.ok) return;
        writeCache("agents", result.stdout || "");
        setAgents(parseAgents(result.stdout || ""));
      }),
    [cli, once, reportRead],
  );

  const loadPlugins = useCallback(
    () =>
      once("plugins", async () => {
        if (!cli) return;
        const result = await cli.cli(["plugin", "list", "--json"]);
        setPluginProviders(parsePluginProviders(result.stdout || ""));
      }),
    [cli, once],
  );

  const loadSettings = useCallback(
    () =>
      once("settings", async () => {
        if (!cli) return;
        const result = await cli.cli(["settings", "list", "--json"]);
        const values = parseSettingValues(result.stdout || "");
        setSettingValues(values);
        // 看图/画图这三项本来各发一条 `settings get`，其实就在这份表里：
        // 一次读全，省下三个进程；值原样是字符串，取不到就是没设置。
        setVisionModel(textSetting(values, "vision"));
        setVisionEffort(textSetting(values, "visionEffort"));
        setImageGenModel(textSetting(values, "imageGen"));
        const proxy = parseProxy(textSetting(values, "proxy"));
        setProxyMode(proxy.mode);
        setProxyAddress(proxy.address);
        // 搜索交给谁这三项也在这份表里，一次读全。
        setSearchRoute(parseSearchRoute(values));
      }),
    [cli, once],
  );

  const loadDisabledModels = useCallback(
    () =>
      once("disabled", async () => {
        if (!cli) return;
        const result = await cli.cli(["model", "disabled"]);
        setDisabledModels(parseDisabledModels(result.stdout || ""));
      }),
    [cli, once],
  );

  const loadVisibility = useCallback(
    () =>
      once("visibility", async () => {
        if (!cli) return;
        const result = await cli.cli(["visible"]);
        setVisibility(parseAgentVisibility(result.stdout || ""));
      }),
    [cli, once],
  );

  /** 其余来源（Key/套餐/钱包）的额度：`accounts` 只讲订阅，这些只在这里出现。 */
  const loadQuotas = useCallback(
    () =>
      once("quotas", async () => {
        if (!cli) return;
        const result = await cli.cli(["quota", "--json"]);
        reportRead("quotas", result);
        // 读失败时留住上一次的读数：一次超时不该把已经看到的列表抹成空。
        if (!result.ok) return;
        setQuotaCards(parseQuotaCards(result.stdout || ""));
        writeCache("quotas", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  /**
   * 自动收取开关的状态。它是「订阅账号从哪来」的前提：关掉之后下拉里一个账号都不会出现，
   * 页面得说清这件事，否则用户只会以为账号丢了。
   */
  const loadDiscovery = useCallback(
    () =>
      once("discovery", async () => {
        if (!cli) return;
        const result = await cli.cli(["accounts", "discovery"]);
        setDiscovery(parseDiscovery(`${result.stdout || ""}${result.stderr || ""}`));
      }),
    [cli, once],
  );

  /**
   * 额度走向：内核记下的历史读数（`quota history --days n --json`，默认最近 7 天）。
   *
   * 与 `quota --json` 分开取：历史读的是本地记录，不必等厂商；
   * 它又只在真有历史时才画，所以放第二波、失败也不吵。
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

  /**
   * Codex 的「重置谁花」：内核只以散文报告（见 `lib/autoReset.ts`），读一次很便宜，放第二波。
   */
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

  /**
   * 每个账号「用到百分之几就换下一个」：内核按 provider 报告（带账号名与档位），
   * 所以按账号里的 agent 去重后各问一次，合并成一张表。
   */
  const capAgents = useMemo(
    () => [...new Set(accounts.map((row) => row.agent))].filter(Boolean).sort(),
    [accounts],
  );
  // 档位是按来源存的：同一批来源下多一个账号，答案不会变，不必再问一遍。
  // 这个键记的就是「上回问过的来源集合」，未变时 loadCaps 直接返回。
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

  const loadGlobals = useCallback(async () => {
    if (!cli) return;
    // 三条固定命令；窗口上限能不能设，先由 `model` 的 usage 说了算（内核不认识就别发）。
    const [suffix, compact, modelUsage] = await Promise.all([
      cli.cli(["model", "suffix"]),
      cli.cli(["model", "compact"]),
      cli.cli(["model"]),
    ]);
    setSuffix(parseSuffix(suffix.stdout || ""));
    setCompact(parseCompact(compact.stdout || ""));
    const usage = `${modelUsage.stdout || ""}${modelUsage.stderr || ""}`;
    setTierSupported(supportsModelTier(usage));
    const capSupported = supportsContextCap(usage);
    setCapSupported(capSupported);
    if (!capSupported) {
      setContextCap({});
      return;
    }
    const cap = await cli.cli(["model", "context-cap"]);
    setContextCap(parseContextCap(cap.stdout || ""));
  }, [cli]);

  /** 画图模型不在默认目录里：单独问一次网关的 `?kind=image`，问不到就当没有。 */
  const loadDrawers = useCallback(async () => {
    const list = await fetchGatewayImageModels(gatewayConfig).catch(() => []);
    setDrawerModels(list.map((model) => ({ id: model.id, name: model.name })));
  }, [gatewayConfig]);

  /**
   * 「来源」页专用的那几路（其余额度、额度走向、重置开关、接入组件表、自动收取）
   * 是否已经读过。首屏不读它们，进到「来源」再读一次（见下面的 effect）。
   */
  const sourcesWarm = useRef(false);

  /**
   * 把整页重读一遍。
   *
   * 页头那个按钮早先只重读「模型目录 + 来源 + 账号 + 禁用 + 可见 + 全局」，
   * 额度、走向、插件、设置都不在列表里：改完 Key 之后余额还是旧的，
   * 签到之后走向图也不动。既然有一个「刷新」，就不该只刷半页。
   *
   * 内核读用量有 1 分钟缓存，所以先让它现在就去问一遍厂商
   * （`quota refresh <provider>`），否则「重读全部」拿回的可能还是刚才那份；
   * 某个厂商问不到不影响别的，失败原因由各自的读取结果写进提示条。
   */
  const reloadAll = useCallback(async () => {
    if (!cli) return;
    const vendors = [
      ...new Set([...accounts.map((row) => row.agent), ...providers.map((row) => row.id)]),
    ].filter(Boolean);
    await Promise.all(
      vendors.map((vendor) => cli.cli(["quota", "refresh", vendor]).catch(() => undefined)),
    );
    await refreshCatalog().catch(() => {});
    // 整页重读把「来源」那几路也读了：进「来源」时不必再补一次。
    sourcesWarm.current = true;
    await Promise.all([
      loadProviders(),
      loadAccounts(),
      loadQuotas(),
      loadHistory(),
      loadAutoReset(),
      // 重读全部是显式动作：档位也重新问一遍，不受「来源集合没变」的跳过影响。
      loadCaps(true),
      loadAgents(),
      loadPlugins(),
      loadSettings(),
      loadDiscovery(),
      loadDisabledModels(),
      loadVisibility(),
      loadGlobals(),
      loadDrawers(),
    ]);
    setNow(Date.now());
    const failed = readFailuresText(readErrorsRef.current);
    setNotice(failed === "" ? "已重读全部：来源、账号、额度、走向与设置都按现在的样子更新了。" : `已重读，但${failed}`);
  }, [
    cli,
    accounts,
    providers,
    refreshCatalog,
    loadProviders,
    loadAccounts,
    loadQuotas,
    loadHistory,
    loadAutoReset,
    loadCaps,
    loadAgents,
    loadPlugins,
    loadSettings,
    loadDiscovery,
    loadDisabledModels,
    loadVisibility,
    loadGlobals,
    loadDrawers,
    setNotice,
  ]);

  /**
   * 执行一条内核命令并保留文本结果（可达性结论要用它说人话）。
   * 与 run 共用同一条 setBusy / output 通道，避免两套「正在运行」状态。
   */
  const runDetailed = useCallback(
    async (
      title: string,
      args: string[],
      opts: { refresh?: boolean } = {},
    ): Promise<{ ok: boolean; text: string }> => {
      if (!cli) {
        const text = "这个操作只在和鸣桌面端可用。";
        setOutput({ title, text, ok: false });
        return { ok: false, text };
      }
      setBusy(title);
      try {
        const result = await cli.cli(args);
        const text =
          [result.stdout, result.stderr, result.error]
            .filter((part) => part && part.trim())
            .join("\n")
            .trim() || "完成";
        setOutput({ title, text: stripAnsi(text), ok: result.ok });
        if (result.ok && opts.refresh) {
          await refreshCatalog().catch(() => {});
          await loadProviders();
          await loadAccounts();
          // 一条写命令也可能动到 Key、限额或登录态：余额卡与走向图跟着重读，不然它们是旧的。
          await Promise.all([loadQuotas(), loadHistory()]);
        }
        return { ok: result.ok, text };
      } catch (err) {
        const text = err instanceof Error ? err.message : String(err);
        setOutput({ title, text, ok: false });
        return { ok: false, text };
      } finally {
        setBusy(null);
      }
    },
    [cli, refreshCatalog, loadProviders, loadAccounts, loadQuotas, loadHistory],
  );

  const run = useCallback(
    async (title: string, args: string[], opts: { refresh?: boolean } = {}) =>
      (await runDetailed(title, args, opts)).ok,
    [runDetailed],
  );

  /**
   * 模型目录面板的写入口：与 runDetailed 同一条忙碌/输出通道，
   * 成功后顺手刷新被禁用清单（禁用/启用/改名都会影响它）。
   */
  const runModelCommand = useCallback(
    async (title: string, args: string[], opts: { refresh?: boolean } = {}) => {
      const result = await runDetailed(title, args, opts);
      if (result.ok && opts.refresh) await loadDisabledModels();
      return result;
    },
    [runDetailed, loadDisabledModels],
  );

  /**
   * 可勾的来源：已添加的来源 + 当前收窄里出现但没在来源列表里的名字（家族 / 路由组），
   * 这样界面上不会把智能体已经收窄到的家族弄丢。
   */
  const visibleOptionsOf = useCallback(
    (agent: LocalAgent): string[] => {
      const current = visibilityOf(visibility, agent.id ?? "");
      const ids = providers.map((provider) => provider.id);
      const extras = (current?.names ?? []).filter((name) => !ids.includes(name));
      return [...ids, ...extras];
    },
    [providers, visibility],
  );

  /** 正在编辑就用手上的勾选，否则用服务端现状；不受限 = 全勾。 */
  const visibleSelectionOf = useCallback(
    (agent: LocalAgent): string[] => {
      const agentId = agent.id ?? "";
      return (
        visibleDraft[agentId] ??
        visibilityOf(visibility, agentId)?.names ??
        providers.map((provider) => provider.id)
      );
    },
    [visibleDraft, visibility, providers],
  );

  /** 这个智能体被收窄到的名字；空 = 全部模型都看得到。 */
  const agentVisibleNames = useCallback(
    (agent: LocalAgent): string[] => visibilityOf(visibility, agent.id ?? "")?.names ?? [],
    [visibility],
  );

  /**
   * 勾选改过了还没保存？
   *
   * 勾选框是本地的草稿（`visibleDraft`），不点「保存可见范围」不会写进别人的配置。
   * 所以没改动时那个按钮就该是灰的：白发一条命令、还顺手把人家配置重写一遍，
   * 是这一页最容易让人误会的地方。
   */
  const visibleDirtyOf = useCallback(
    (agent: LocalAgent): boolean => {
      const agentId = agent.id ?? "";
      if (!(agentId in visibleDraft)) return false;
      const allIds = providers.map((provider) => provider.id);
      return !sameVisibleRange(agentVisibleNames(agent), visibleSelectionOf(agent), allIds);
    },
    [agentVisibleNames, providers, visibleDraft, visibleSelectionOf],
  );

  /** `magpie visible <agent> <names…|all>`：写完刷新可见范围（它也会改写智能体自己的配置）。 */
  const runVisibleCommand = async (agent: LocalAgent, args: string[]) => {
    if (!cli || !agent.id) return;
    const agentId = agent.id;
    const result = await runDetailed(`保存 ${agent.name} 的可见模型`, args);
    if (!result.ok) return;
    setVisibleDraft((current) => {
      const next = { ...current };
      delete next[agentId];
      return next;
    });
    await loadVisibility();
    await loadAgents();
  };

  const saveVisible = async (agent: LocalAgent) => {
    if (!cli || !agent.id) return;
    const { names } = visibleArgsOf(agent);
    await runVisibleCommand(agent, visibleArgs(agent.id, names));
  };

  /** 这一行勾选对应的 `visible` 参数：全勾时名字为空（内核写作 `all`）。 */
  const visibleArgsOf = (agent: LocalAgent): { names: string[]; everything: boolean } => {
    const all = providers.map((provider) => provider.id);
    const picked = visibleSelectionOf(agent);
    const everything =
      all.length > 0 && all.every((id) => picked.includes(id)) && picked.length === all.length;
    return { names: everything ? [] : picked, everything };
  };

  /**
   * 把这一行的勾选同样写给别的工具。
   *
   * 逐个发（内核一次只改一个工具自己的配置），一个失败不打断后面的；
   * 写完把那几行的草稿丢掉，让界面回到内核的真值上。
   */
  const applyVisibleToSiblings = async (agent: LocalAgent) => {
    if (!cli || !agent.id) return;
    const { names } = visibleArgsOf(agent);
    const others = siblingTargets(agent, agents);
    setBusy("统一可见范围");
    const outcome: BulkModelOutcome = { done: [], failed: [] };
    try {
      for (const other of others) {
        const otherId = other.id ?? "";
        if (!otherId) continue;
        const result = await cli.cli(visibleArgs(otherId, names));
        if (result.ok) {
          outcome.done.push(other.name);
        } else {
          outcome.failed.push({
            name: other.name,
            why: readFailureDetail(result.stderr || result.error || ""),
          });
        }
      }
      setVisibleDraft((current) => {
        const next = { ...current };
        for (const other of others) {
          if (other.id) delete next[other.id];
        }
        return next;
      });
      await loadVisibility();
      await loadAgents();
      const said = bulkWriteText(`已把这份可见范围写给 ${outcome.done.length} 个工具。`, outcome);
      setNotice(said.text, said.failed);
    } finally {
      setBusy(null);
    }
  };

  /** 改写别人的配置之前先确认，并点名会写到哪些工具。 */
  const confirmShareVisible = (agent: LocalAgent) => {
    const others = siblingTargets(agent, agents);
    setConfirmAction({
      title: `把 ${agent.name} 的这份勾选同样写给其它 ${others.length} 个工具？`,
      desc: `会覆盖 ${others.map((other) => other.name).join("、")} 自己的可见范围；想撤回就在各自的「可见模型」里点「恢复全部」。`,
      confirmLabel: "一起写",
      tone: "primary",
      action: () => void applyVisibleToSiblings(agent),
    });
  };

  const runTerminal = async (title: string, args: string[]) => {
    if (!cli) {
      setOutput({ title, text: "这个操作只在和鸣桌面端可用。", ok: false });
      return;
    }
    const result = await cli.openTerminal(args);
    setOutput({
      title,
      text: result.ok
        ? "已打开登录窗口：按提示在浏览器完成登录，完成后回到这里刷新即可。"
        : result.error || "无法打开登录窗口",
      ok: result.ok,
    });
    // 登录成功后账号列表会多一行（额度也要重读）：直接刷一次，不用用户再点。
    if (result.ok) await loadAccounts();
  };

  /** 失效的账号重新登录：与登录卡片同一条命令，只是从这一行发起。 */
  const reloginAccount = (row: AccountRow) => {
    void runTerminal(`登录 ${agentName(row.agent)}`, ["accounts", "add", row.agent]);
  };

  /**
   * 切换智能体自己的登录账号（`accounts switch <agent> <email>`）。
   *
   * 这会改写那个工具自己的登录状态，所以走二次确认；确认文案里说明「不切也能用上」，
   * 因为和鸣走网关时本来就按各账号剩余额度自动挑，别让人以为不切就白登录了。
   */
  const switchAccount = async (row: AccountRow) => {
    if (!cli || !row.user) return;
    setAccountBusy(`${row.agent}:${row.user}`);
    try {
      const result = await cli.cli(["accounts", "switch", row.agent, row.user]);
      await loadAccounts();
      setNow(Date.now());
      setNotice(
        result.ok
          ? `已把 ${agentName(row.agent)} 切到 ${row.label}。`
          : `切换失败：${(result.error || result.stderr || "").trim() || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`切换失败：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 花掉这个账号持有的一次额度重置（`quota reset`）。
   *
   * Codex 偶尔给账号几次「手动重置」：窗口用光了不必等到自然重置，用一次就让当前窗口从头开始。
   * 这个动作撤不回来，所以先确认，并且把「还剩几次、什么时候到期」写进确认框。
   */
  const spendReset = async (row: AccountRow) => {
    if (!cli) return;
    setAccountBusy(`${row.agent}:${row.user ?? ""}`);
    try {
      const args = ["quota", "reset", ...(row.user ? [row.user] : []), "--yes"];
      const result = await cli.cli(args);
      await Promise.all([loadAccounts(), loadQuotas()]);
      setNow(Date.now());
      setNotice(
        result.ok
          ? `${row.label} 的窗口已经重新开始，可以接着用了。`
          : `没能用掉这次重置：${engineText(tailText(stripAnsi(result.stderr || result.error || ""))) || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能用掉这次重置：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 打开 / 关掉「自动收取本机登录」。
   *
   * 关掉之后订阅账号会一起消失（内核不再把别家的登录当订阅供给），所以这里重读账号与额度，
   * 并在提示条里说清发生了什么——否则用户只会看到列表空了。
   */
  const toggleDiscovery = async () => {
    if (!cli) return;
    const next: DiscoveryState = discovery === "off" ? "on" : "off";
    setAccountBusy("discovery");
    try {
      const result = await cli.cli(discoveryArgs(next));
      setDiscovery(parseDiscovery(`${result.stdout || ""}${result.stderr || ""}`) ?? next);
      await Promise.all([loadAccounts(), loadQuotas()]);
      setNow(Date.now());
      setNotice(
        result.ok
          ? next === "on"
            ? "已打开自动收取：本机软件里登录的账号会重新出现。"
            : "已关掉自动收取：订阅账号不再自动出现，需要在这里手动登录。"
          : `没能改这个开关：${engineText(tailText(stripAnsi(result.stderr || result.error || ""))) || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能改这个开关：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  const confirmSpendReset = (row: AccountRow) => {
    const left = row.resets?.count ?? 0;
    const due = row.resets?.until ? formatResetIn(row.resets.until, now) : "";
    setConfirmAction({
      title: `用掉 ${row.label} 的一次重置？`,
      desc: `会把 ${agentName(row.agent)} 这个账号当前的额度窗口从头开始，换一次可用的量。这个动作撤不回来${
        left > 1 ? `；这个账号还剩 ${left} 次` : "；这个账号只剩这一次"
      }${due ? `，${due.replace("后重置", "后到期")}` : ""}。`,
      confirmLabel: "用掉一次",
      tone: "primary",
      action: () => void spendReset(row),
    });
  };

  /**
   * 改一个 Codex 账号的「重置谁花」（`quota auto-reset`）。
   *
   * 内核的重置次数会过期作废：周窗口用完、又没有别的账号能接时用掉一次，或者快过期时提前用掉，
   * 都比让它白白到期划算。只发档位命令、不碰窗口本身；改完重读一次，用内核的回答当准。
   */
  const changeAutoReset = async (row: AccountRow, level: AutoResetLevel) => {
    if (!cli || !row.user) return;
    setAccountBusy(`${row.agent}:${row.user}`);
    try {
      for (const args of autoResetArgs(row.user, level)) {
        const result = await cli.cli(args);
        if (!result.ok) {
          const why = tailText(stripAnsi((result.stderr || result.stdout || result.error || "").trim()));
          setNotice(`没能改这个设置：${why || "没有说明原因"}`, true);
          await loadAutoReset();
          return;
        }
      }
      await loadAutoReset();
      setNotice(
        level === "off"
          ? `${row.label} 的重置不再自己花，要用时点「用掉一次重置」。`
          : `已让 ${row.label} 自己花掉重置：${autoResetLevelText(level)}。`,
      );
    } catch (err) {
      setNotice(`没能改这个设置：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 改「用到多少换下一个」（`provider account-cap`）：内核按账号存百分比，`off` 是不设上限。
   * 只在同一家还别的账号时才有入口——一份额度设了上限会提前退出，没人接就等于是停用。
   */
  const changeCap = async (row: AccountRow, cap: number) => {
    if (!cli || !row.user) return;
    setAccountBusy(`${row.agent}:${row.user}`);
    try {
      const result = await cli.cli(capArgs(row.agent, row.user, cap));
      // 刚写过档位，来源集合没变也得重读，否则下拉还显示旧值。
      await loadCaps(true);
      setNotice(
        result.ok
          ? cap > 0
            ? `已记下：${row.label} 用到 ${cap}% 就换下一个账号。`
            : `已取消上限：${row.label} 会一直用到用光。`
          : `没能改上限：${engineText(tailText(stripAnsi((result.stderr || result.stdout || "").trim()))) || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能改上限：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 改「快过期时提前多久花」（`quota auto-reset lead`）。全局一项，只影响会「快过期就花」的账号。
   */
  const changeResetLead = async (minutes: number) => {
    if (!cli) return;
    setAccountBusy("reset-lead");
    try {
      const result = await cli.cli(resetLeadArgs(minutes));
      await loadAutoReset();
      setNotice(
        result.ok
          ? `已记下：一份重置在到期前 ${resetLeadLabel(minutes)}还没用上，就替你花掉。`
          : `没能改这个提前量：${engineText(tailText(stripAnsi(result.stderr || result.stdout || result.error || ""))) || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能改这个提前量：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  const confirmSwitchAccount = (row: AccountRow) => {
    if (!row.user) return;
    setConfirmAction({
      title: `把 ${agentName(row.agent)} 切到 ${row.label}？`,
      desc: "切换会改写这个智能体自己的登录状态：之后它直接花这个账号的额度。只是换一个账号，随时可以再切回来。",
      confirmLabel: "切换",
      tone: "primary",
      action: () => void switchAccount(row),
    });
  };

  /**
   * 换到还有额度的那个账号（`accounts switch <agent> next`）。
   *
   * 只在 Claude / Codex 上出现：内核只替「登录态存得下来」的智能体换号。
   * 换号会改写这个工具自己的登录，所以先问一句，和「切到这个」同一套确认。
   */
  const swapAccount = async (agent: string) => {
    if (!cli) return;
    setAccountBusy(`swap:${agent}`);
    try {
      const result = await cli.cli(swapArgs(agent));
      if (!result.ok) {
        const why = tailText(stripAnsi((result.stderr || result.stdout || result.error || "").trim()));
        setNotice(`没能换过去：${why}`, true);
        return;
      }
      await Promise.all([loadAccounts(), loadQuotas(), loadHistory()]);
      setNow(Date.now());
      setNotice(`已把 ${agentName(agent)} 换到还有额度的那个账号。`);
    } catch (err) {
      setNotice(`没能换过去：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  const confirmSwapAccount = (hint: SwapSuggestion) => {
    setConfirmAction({
      title: `把 ${agentName(hint.agent)} 换到还有额度的那个？`,
      desc: `${swapText(hint, agentName)}。换过去会改写这个智能体自己的登录状态：之后它直接花那个账号的额度，随时可以再切回来。`,
      confirmLabel: "换过去",
      tone: "primary",
      action: () => void swapAccount(hint.agent),
    });
  };

  /**
   * 给账号起名字（`accounts alias <agent> <email> <name>`；空名字 = `--clear`）。
   *
   * 同一个人常在两三个软件里各登录一次，列表里全是邮箱时分不清「哪个是工作号」，
   * 起个名字只改和鸣这边显示的那一行，不动任何登录状态。
   */
  const renameAccount = async (row: AccountRow, name: string) => {
    if (!cli || !row.user) return;
    setAccountBusy(`${row.agent}:${row.user}`);
    try {
      const args = name
        ? ["accounts", "alias", row.agent, row.user, name]
        : ["accounts", "alias", row.agent, row.user, "--clear"];
      const result = await cli.cli(args);
      await loadAccounts();
      setNotice(
        result.ok
          ? name
            ? `已把它叫作「${name}」。`
            : "已清掉这个名字，改回显示账号本身。"
          : `没能改名：${(result.error || result.stderr || "").trim() || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能改名：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 从列表里移除一个账号（`accounts forget <agent> <email>`）。
   *
   * 内核的行为要说清楚：它删掉的是「和鸣记住的这份登录」，如果那个软件此刻正登录在
   * 这个账号上，它会被退出登录（内核会先把它切到别的账号）。所以走二次确认、文案直说。
   */
  const forgetAccount = async (row: AccountRow) => {
    if (!cli || !row.user) return;
    setAccountBusy(`${row.agent}:${row.user}`);
    try {
      const result = await cli.cli(["accounts", "forget", row.agent, row.user]);
      await Promise.all([loadAccounts(), loadQuotas()]);
      setNotice(
        result.ok
          ? `已移除 ${row.label}，它不再占额度。`
          : `没能移除：${(result.error || result.stderr || "").trim() || "没有说明原因"}`,
        !result.ok,
      );
    } catch (err) {
      setNotice(`没能移除：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  const confirmForgetAccount = (row: AccountRow) => {
    if (!row.user) return;
    setConfirmAction({
      title: `移除 ${row.label}？`,
      desc: `只会去掉和鸣记住的这份登录。${agentName(row.agent)} 如果此刻正登录在这个账号上，它会被退出登录（有别的账号时先切过去）。之后想用可以再登录一次。`,
      confirmLabel: "移除",
      tone: "danger",
      action: () => void forgetAccount(row),
    });
  };

  /**
   * 「今日签到」：WorkBuddy、Qoder、Trae CN、MiniMax Code 的每日免费额度要点一下才到账。
   * 内核按账号挨个点（`accounts checkin --json`），结果只有「领到 / 今天签过 /
   * 不能参加 / 要验证码」几种，翻成一句话写进提示条；签完顺手重读额度。
   */
  const checkinNow = async () => {
    if (!cli) return;
    setAccountBusy("checkin");
    try {
      const result = await cli.cli(["accounts", "checkin", "--json"]);
      const entries = parseCheckin(result.stdout || "");
      if (!result.ok && entries.length === 0) {
        const why = tailText(stripAnsi((result.stderr || result.error || "").trim()));
        setNotice(`签到失败：${why || "没有说明原因"}`, true);
        return;
      }
      setNotice(checkinSummary(entries), checkinFailed(entries));
      await loadAccounts();
      setNow(Date.now());
    } catch (err) {
      setNotice(`签到失败：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 「每天自动签到」：把四个厂商开关写进 settings，内核按北京时间每天自己领一次。
   *
   * 每日免费额度只在当天有效，靠人记得点按钮拿不全；这四个开关就是内核给
   * 这件事留的常开状态（`workbuddyCheckin`/`qoderCheckin`/`traeCheckin`/
   * `minimaxCheckin`）。逐个写、谁失败就停下来说清楚，不谎报全部打开。
   */
  const toggleAutoCheckin = async () => {
    if (!cli) return;
    const enable = checkinSwitchState(settingValues) !== "on";
    setAccountBusy("checkin-switch");
    try {
      let why = "";
      for (const args of checkinSwitchArgs(enable)) {
        const result = await cli.cli(args);
        if (!result.ok) {
          why = tailText(stripAnsi((result.stderr || result.stdout || result.error || "").trim()));
          break;
        }
      }
      await loadSettings();
      if (why) {
        setNotice(`没能改自动签到：${why}`, true);
        return;
      }
      setNotice(
        enable
          ? `已开启每天自动签到：${CHECKIN_VENDORS} 到点自己领，不用再点。`
          : "已关掉每天自动签到；每日额度要手动点「今日签到」。",
      );
    } catch (err) {
      setNotice(`没能改自动签到：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 额度提醒（d.283）：写的是内核 settings 的 `usageAlert` / `resetReminder`，
   * 值就是数字本身；成功后重读一次设置，失败把内核原话放进提示条。
   */
  const setReminder = async (
    key: "usageAlert" | "resetReminder" | "balanceAlert",
    value: number,
  ) => {    if (!cli) return;
    setAccountBusy(`reminder:${key}`);
    try {
      const result = await cli.cli(reminderArgs(key, value));
      if (!result.ok) {
        const why = tailText(stripAnsi((result.stderr || result.stdout || result.error || "").trim()));
        setNotice(`没能改提醒：${why}`, true);
        return;
      }
      await loadSettings();
      if (value <= 0) {
        setNotice("已关掉这条提醒。");
        return;
      }
      setNotice(
        key === "balanceAlert"
          ? `已记下：${balanceAlertText(value)}。`
          : `已记下：额度${key === "usageAlert" ? usageAlertText(value) : resetReminderText(value)}。`,
      );
    } catch (err) {
      setNotice(`没能改提醒：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      setAccountBusy(null);
    }
  };

  /**
   * 国内端的两步走：先装社区插件，再登录。
   *
   * 内核自己的登录流只认 Claude/ChatGPT/Copilot/Gemini/Antigravity（国内端是
   * 搬到插件上的内置端），所以没装插件时 `accounts add workbuddy` 只会答
   * 「magpie can't sign in to …」——那不是一个用户能自己解开的错，先把插件装上。
   * 装插件失败就把内核的原话写进提示条，不假装已经装好。
   */
  const prepareDomestic = async (item: DomesticAgent) => {
    if (!cli) return;
    const key = `domestic:${item.agent}`;
    setAccountBusy(key);
    try {
      // plugin list 的 provider id 与卡片 agent id 不一定同一个（小米 agent=mimo、
      // 订阅 id=mimo-app），一个包还会服务两个站；交给 helper 一并认，别重复装。
      if (!domesticPluginInstalled(item, pluginProviders)) {
        const result = await cli.cli(["plugin", "add", item.pkg]);
        if (!result.ok) {
          const why = tailText(stripAnsi((result.stderr || result.stdout || result.error || "").trim()));
          setNotice(`没能接入 ${item.label}：${why || "没有说明原因"}`, true);
          return;
        }
        await loadPlugins();
        setNotice(`已把 ${item.label} 接进和鸣，接着登录一次就好。`);
      }
    } finally {
      setAccountBusy(null);
    }
    await runTerminal(`登录 ${item.label}`, ["accounts", "add", item.agent]);
    // 刚登录完，额度缓存可能还是空的：现在就问一次厂商，卡片上立刻有数。
    // 用订阅 id（accountId），不是 agent 名——小米的 "mimo" 会打到别的 provider 上。
    try {
      await cli.cli(["quota", "refresh", item.accountId]);
      await loadAccounts();
    } catch {
      // 刷新失败不影响登录本身，下一次「重读全部」会补上。
    }
  };

  useEffect(() => {
    if (!cli) return;
    let alive = true;
    void (async () => {
      // 第一波：两个分区都要用的四样（来源名、本机智能体、禁用名单、可见范围）。齐了就撤骨架，
      // 不让「额度」「画图模型」「插件表」这些慢一步的东西把整页拖住。
      await Promise.all([loadProviders(), loadAgents(), loadDisabledModels(), loadVisibility()]);
      if (alive) setLoading(false);
      // 第二波：账号与全局设置，边显示边补。
      await Promise.all([
        loadAccounts(),
        loadGlobals(),
        loadDrawers(),
        loadSettings(),
      ]);
    })();
    return () => {
      alive = false;
    };
  }, [
    cli,
    loadProviders,
    loadAccounts,
    loadAgents,
    loadDisabledModels,
    loadVisibility,
    loadGlobals,
    loadSettings,
    loadDrawers,
  ]);

  /**
   * 来源那几路（额度、走向、插件、账号发现）进页面就读——d.357 之后「来源」就是落地页，
   * 不再有「先落在别处、点进来才读」这一段。读过只标记一次，重渲染与切页签都不再打一遍；
   * 要重读走页头的「重读全部」。读之前先按上次缓存画，不闪空。
   */
  useEffect(() => {
    if (!cli || tab !== "sources" || sourcesWarm.current) return;
    sourcesWarm.current = true;
    void Promise.all([
      loadQuotas(),
      loadHistory(),
      loadAutoReset(),
      loadCaps(),
      loadPlugins(),
      loadDiscovery(),
    ]);
  }, [cli, tab, loadQuotas, loadHistory, loadAutoReset, loadCaps, loadPlugins, loadDiscovery]);

  // 换了天数就重读：内核按天数现查，不重读等于选择器没生效。
  useEffect(() => {
    if (!cli || !sourcesWarm.current) return;
    void loadHistory(historyDays);
  }, [cli, historyDays, loadHistory]);

  // 账号变了（登录完、自动收取到新账号）也要重读档位：它是按账号存的。
  // 来源集合没变时 loadCaps 自己会跳过——同一批来源多一个账号，答案是一样的。
  useEffect(() => {
    if (!cli || !sourcesWarm.current) return;
    void loadCaps();
  }, [cli, loadCaps]);

  useEffect(() => {
    if (accounts.length === 0) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [accounts.length]);

  /** 目录行：以网关给的模型为准，目录补全显示名/思考档/窗口/图片输入。 */
  const modelRows = useMemo(
    () => buildModelRows(profiles, catalogModels),
    [profiles, catalogModels],
  );
  const modelGroups = useMemo(() => groupModelRows(modelRows), [modelRows]);

  const addPreset = async () => {
    if (!presetKey || !presetKey.key.trim()) return;
    // 保存前先做格式校验：把「地址当 Key」「带 Bearer 前缀」这类错挡在发请求之前。
    if (checkApiKey(presetKey.key).error) return;
    const preset = findPreset(presetKey.id);
    const option = planOptionOf(preset, presetKey.plan);
    const added = await runDetailed(
      "添加来源",
      presetAddArgs(presetKey.id, presetKey.plan, presetKey.key),
      { refresh: true },
    );
    if (!added.ok) return;
    const id = presetKey.id;
    setPresetKey(null);
    const base = `已添加 ${preset?.name ?? id}${option && option.kind === "coding" ? `（${option.label}）` : ""}。`;
    // 保存成功不等于能用：紧接着测一次连通性，把结论写在同一句提示里（d.138）。
    setNotice(`${base}正在测试连通性…`);
    const tested = await runDetailed("测试来源", ["provider", "test", id]);
    setNotice(
      `${base}${providerTestVerdict(tested.ok, tested.text)}可以接着添加其他来源，或去「模型」看新出现的模型。`,
    );
  };

  const addCustom = async () => {
    const id = custom.id.trim();
    if (!id) return;
    // 地址自动补 scheme / 去尾斜杠；补不了才报错，且只报在表单里，不清空已填内容。
    const urlCheck = normalizeProviderUrl(custom.url);
    if (urlCheck.error) {
      setCustomError(urlCheck.error);
      return;
    }
    const keyCheck = custom.key.trim() ? checkApiKey(custom.key) : null;
    if (keyCheck?.error) {
      setCustomError(keyCheck.error);
      return;
    }
    setCustomError(null);
    const args = ["provider", "add", id, `url=${urlCheck.url}`];
    if (custom.key.trim()) args.push(`key=${custom.key.trim()}`);
    if (custom.models.trim()) args.push(`models=${custom.models.trim()}`);
    const added = await runDetailed("添加自定义来源", args, { refresh: true });
    if (!added.ok) return;
    setCustom({ open: false, id: "", url: "", key: "", models: "" });
    const base = `已添加 ${id}。`;
    setNotice(`${base}正在测试连通性…`);
    const tested = await runDetailed("测试来源", ["provider", "test", id]);
    setNotice(
      `${base}${providerTestVerdict(tested.ok, tested.text)}可以接着添加其他来源，或去「模型」看新出现的模型。`,
    );
  };

  /** 已经为「收起时也看得出改过」读过 show 的来源：每家读一次就够。 */
  const flagsWarm = useRef(new Set<string>());

  /** 读一次来源详情，写进 showCache：地址、普通/套餐、以及它的模型清单。 */
  const readShowIntoCache = useCallback(
    async (id: string) => {
      if (!cli) return;
      const text = await readProviderShow(cli, id);
      const plan = detectPlanFromShow(text) ?? "normal";
      const chat = parseShowUrls(text).chat;
      const { models, note } = parseProviderModels(text);
      const flags = parseSourceShow(text);
      setShowCache((current) => ({ ...current, [id]: { chat, plan, models, note, flags } }));
    },
    [cli],
  );

  /**
   * 首屏把每个来源的现状读一遍：收起时也要看得出「这家改过」。
   *
   * 请求头、算免费、原文照发这些只写在 `provider show` 里；以前要点开「高级」才读，
   * 于是收起的行上永远看不出这家跟默认有什么不同。一家读一次（`flagsWarm` 记着），
   * 一条一条来，不跟首屏那几路抢。
   */
  useEffect(() => {
    if (!cli || providers.length === 0) return;
    let cancelled = false;
    void (async () => {
      for (const row of providers) {
        if (cancelled) return;
        if (flagsWarm.current.has(row.id)) continue;
        flagsWarm.current.add(row.id);
        await readShowIntoCache(row.id).catch(() => {});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cli, providers, readShowIntoCache]);

  /** 展开某个来源的高级设置：顺带读一次详细地址，判断它是普通还是套餐地址。 */
  const toggleAdvanced = async (id: string) => {
    if (advancedProvider === id) {
      setAdvancedProvider(null);
      return;
    }
    setAdvancedProvider(id);
    // 备用链现在就在行上看得见，把已有的值填进输入框：改一处比重打一串省事。
    const chain = providers.find((row) => row.id === id)?.fallback ?? [];
    setProviderForm((current) => ({ ...current, fallback: chain.join(", ") }));
    if (showCache[id] || !cli) return;
    setShowLoading(id);
    try {
      await readShowIntoCache(id);
    } finally {
      setShowLoading(null);
    }
  };

  /** 改来源的模型清单之后重读一次：清单、地址与套餐徽标都跟着变。 */
  const runProviderModels = async (id: string, title: string, args: string[]) => {
    const result = await runDetailed(title, args);
    if (result.ok) {
      await readShowIntoCache(id).catch(() => {});
      await loadProviders();
    }
    return result;
  };

  /**
   * 点一下「测试」就在这里给结论，不用去下面翻输出。
   *
   * 原来点完只是把内核输出塞进页面底部的终端面板：想知道「通不通」得自己找那句话，
   * 测三个来源就要来回看三次。结论写回行上，失败时把原因挂在悬停里。
   */
  const testProvider = async (id: string) => {
    const startedAt = Date.now();
    setTestState((current) => ({ ...current, [id]: { state: "running", label: "正在测…", detail: "正在向这个来源发一个很小的请求。" } }));
    const result = await runDetailed(`测试 ${id}`, ["provider", "test", id]);
    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    setTestState((current) => ({
      ...current,
      [id]: {
        state: result.ok ? "ok" : "bad",
        label: result.ok ? `通过 · ${seconds} 秒` : "连不上",
        detail: providerTestVerdict(result.ok, result.text),
      },
    }));
    return result;
  };

  /**
   * 全部测一遍：一家一家测，结论照旧写在各自的行上，最后报个数。
   *
   * 换机器、换网络之后，「到底哪几家还能用」是常问的；一家一家点要来回找按钮。
   * 串行发——内核的 `provider test` 会真的发一个小请求，几路同时打出去既慢又容易
   * 被对端限流，反而看不出真实结论。
   */
  const testEveryProvider = async () => {
    if (!cli || testingEvery || providers.length === 0) return;
    setTestingEvery(true);
    let ok = 0;
    try {
      for (const row of providers) {
        const result = await testProvider(row.id);
        if (result.ok) ok += 1;
      }
    } finally {
      setTestingEvery(false);
    }
    const failed = providers.length - ok;
    setNotice(
      failed === 0
        ? `全部测过：${ok} 家都通。`
        : `全部测过：${ok} 家通，${failed} 家连不上（原因在各自那行上）。`,
    );
  };

  const startTerminalRun = async () => {
    const args = termCommand.trim().split(/\s+/).filter(Boolean);
    if (!args.length || !cli) return;
    liveRef.current = "";
    setLive("");
    const started = await cli.cliStart(args);
    if (!started.ok) setOutput({ title: "命令", text: started.error || "执行失败", ok: false });
  };

  const agentModelOf = (agent: LocalAgent) => agentModels[agent.name] ?? "";
  const setAgentModelInput = (name: string, value: string) =>
    setAgentModels((current) => ({ ...current, [name]: value }));
  /** 智能体实际要写入的模型：选「自定义…」时取手填值。 */
  const agentEffectiveModel = (agent: LocalAgent) => {
    const value = agentModelOf(agent);
    return value === AGENT_CUSTOM ? (agentCustom[agent.name] ?? "").trim() : value;
  };
  /**
   * 选中的模型和它现在用的不是同一个、才需要写（d.339）。
   * 顺着「可见模型」那条规矩：没改动就不亮按钮，省掉一次没有意义的二次确认。
   * 注意 `agent.model` 来自 `magpie ls`，它写的是这个工具此刻真正在用的模型。
   */
  const agentDirtyOf = (agent: LocalAgent) => {
    const pending = agentEffectiveModel(agent).trim();
    if (!pending) return false;
    return pending !== agent.model.trim();
  };
  /**
   * 它现在是不是「没被模型服务写过」（d.345）。
   *
   * `magpie ls` 对没配过模型的工具报 `—`，空的也算。这种情况下「恢复默认」什么都不会改变，
   * 按下去只是把「本来就没有」再确认一遍，所以按钮该灰着。
   */
  const agentIsDefault = (agent: LocalAgent) => {
    const current = agent.model.trim();
    return !current || current === "—";
  };
  /**
   * 下拉里显示什么：挑过就用挑的，没挑过就显示它现在用的那个模型（d.339）。
   *
   * 以前没挑过一律显示「选择模型…」，看上去像这个工具还没配模型；
   * 但当前模型其实写在下面那行小字里——同一个事实不该分两处看。
   * 只在当前模型确实在可选项里时才回填：被「可见模型」挡在外面的那种不回填，
   * 否则下拉里会多出一个它其实选不了的选项。
   */
  const agentSelectValue = (agent: LocalAgent) => {
    const draft = agentModelOf(agent);
    if (draft) return draft;
    const current = agent.model.trim();
    if (!current) return "";
    const options = rowsForAgent(modelRows, agentVisibleNames(agent));
    return options.some((row) => row.id === current) ? current : "";
  };
  /**
   * 「智能体」顶部那句待办汇总（d.343）。
   *
   * 只数能改写的工具（有 id 的）：改了没写进配置的下次启动不生效，
   * 还没配模型的仍在用它自己的默认。两类都为 0 时 `agentSummary` 给空串，页面不多一行。
   */
  const agentCounts = (() => {
    const writable = agents.filter((agent) => agent.id);
    return {
      total: writable.length,
      dirty: writable.filter((agent) => agentDirtyOf(agent)).length,
      unset: writable.filter((agent) => !agentModelOf(agent) && !isModelId(agent.model.trim())).length,
    };
  })();
  const agentSummaryText = agentSummary(agentCounts);

  /** 能被改写的工具（有 id 的），「一次性设成同一个模型」只对它们生效。 */
  const bulkAgents = useMemo(() => bulkModelTargets(agents), [agents]);

  /**
   * 逐个写：内核没有通配符，`<agent> <model>` 一次只动一个工具自己的配置。
   * 一个失败不打断后面的，最后用一句话说清成败。
   */
  const applyBulkModel = async (model: string) => {
    if (!cli) return;
    setBusy("统一设置模型");
    const outcome: BulkModelOutcome = { done: [], failed: [] };
    try {
      for (const agent of bulkAgents) {
        const agentId = agent.id ?? "";
        if (!agentId) continue;
        const result = await cli.cli([agentId, model]);
        if (result.ok) {
          outcome.done.push(agent.name);
        } else {
          outcome.failed.push({
            name: agent.name,
            why: readFailureDetail(result.stderr || result.error || ""),
          });
        }
      }
      await loadAgents();
      const said = bulkModelText(model, outcome);
      setNotice(said.text, said.failed);
      if (said.failed) setBulkModel("");
    } finally {
      setBusy(null);
    }
  };

  /** 写 N 个配置文件之前先确认一次，并点名会写到哪些工具。 */
  const confirmBulkModel = (model: string) => {
    const names = bulkAgents.map((agent) => agent.name);
    setConfirmAction({
      title: `把 ${names.length} 个工具都设成 ${model}？`,
      desc: `会依次写入 ${names.join("、")} 自己的配置文件（下一次启动生效）。想撤回就逐个点「恢复默认」。`,
      confirmLabel: "全部写入",
      tone: "primary",
      action: () => void applyBulkModel(model),
    });
  };

  /** 当前选中的厂商与地址类型（普通/套餐），添加前要问清楚。 */
  const activePreset = presetKey ? findPreset(presetKey.id) : undefined;
  const activePlan = presetKey ? planOptionOf(activePreset, presetKey.plan) : undefined;
  /** 粘贴 Key 的即时校验结果：明确错用就地报错，可疑格式只提示。 */
  const presetKeyCheck = presetKey ? checkApiKey(presetKey.key) : null;
  /** 自定义地址的即时规范化结果：能补 scheme 就补，补不了就地报错。 */
  const customUrlCheck = custom.url.trim() ? normalizeProviderUrl(custom.url) : null;
  const customKeyCheck = custom.key.trim() ? checkApiKey(custom.key) : null;

  return {
    profiles, catalogModels, refreshCatalog, gatewayConfig, cli, tab,
    setTab, paletteIntent, consumePaletteIntent, busy, setBusy, output,
    setOutput, notice, setNoticeState, setNotice, providers, setProviders,
    accounts, setAccounts, quotaCards, setQuotaCards, readErrors, setReadErrors,
    discovery, setDiscovery, history, setHistory, historyDays, setHistoryDays,
    autoResetLevels, setAutoResetLevels, accountCaps, setAccountCaps, agentAccountCounts, resetLead,
    setResetLead, accountBusy, setAccountBusy, pluginProviders, setPluginProviders, settingValues,
    setSettingValues, now, setNow, agentQuotas, mergedAccounts, swapHints,
    accountRank, capOf, keyQuotas, quotaByProvider, orphanQuotas, accountFilter,
    setAccountFilter, visibleAccounts, agents, setAgents, agentConfirm, setAgentConfirm,
    confirmAction, setConfirmAction, agentModels, setAgentModels, agentCustom, setAgentCustom,
    bulkModel, setBulkModel, loading, setLoading, disabledModels, setDisabledModels,
    suffix, setSuffix, compact, setCompact, contextCap, setContextCap,
    capSupported, setCapSupported, visionModel, setVisionModel, visionEffort, setVisionEffort,
    imageGenModel, setImageGenModel, tierSupported, setTierSupported, drawerModels, setDrawerModels,
    visibility, setVisibility, visibleOpen, setVisibleOpen, visibleDraft, setVisibleDraft,
    presetKey, setPresetKey, custom, setCustom, customError, setCustomError,
    showCache, setShowCache, showLoading, setShowLoading, testState, setTestState,
    testingEvery, setTestingEvery, sourceFilter, setSourceFilter, proxyMode, setProxyMode,
    proxyAddress, setProxyAddress, searchRoute, setSearchRoute, matchesSourceFilter, live,
    setLive, liveRef, runId, setRunId, terminalInput, setTerminalInput,
    groupForm, setGroupForm, groupSettings, setGroupSettings, advancedProvider, setAdvancedProvider,
    providerForm, setProviderForm, tuneSetters, modelsSetters, profileSetters, wireSetters,
    modelAdd, setModelAdd, ruleForm, setRuleForm, searchForm, setSearchForm,
    termCommand, setTermCommand, gatewayKeyForm, setGatewayKeyForm, inflight, once,
    readErrorsRef, reportRead, loadProviders, loadAccounts, loadAgents, loadPlugins,
    loadSettings, loadDisabledModels, loadVisibility, loadQuotas, loadDiscovery, loadHistory,
    loadAutoReset, capAgents, capAgentsKey, capsLoaded, loadCaps, loadGlobals,
    loadDrawers, sourcesWarm, reloadAll, runDetailed, run, runModelCommand,
    visibleOptionsOf, visibleSelectionOf, agentVisibleNames, visibleDirtyOf, runVisibleCommand, saveVisible,
    visibleArgsOf, applyVisibleToSiblings, confirmShareVisible, runTerminal, reloginAccount, switchAccount,
    spendReset, toggleDiscovery, confirmSpendReset, changeAutoReset, changeCap, changeResetLead,
    confirmSwitchAccount, swapAccount, confirmSwapAccount, renameAccount, forgetAccount, confirmForgetAccount,
    checkinNow, toggleAutoCheckin, setReminder, prepareDomestic, modelRows, modelGroups,
    addPreset, addCustom, flagsWarm, readShowIntoCache, toggleAdvanced, runProviderModels,
    testProvider, testEveryProvider, startTerminalRun, agentModelOf, setAgentModelInput, agentEffectiveModel,
    agentDirtyOf, agentIsDefault, agentSelectValue, agentCounts, agentSummaryText, bulkAgents,
    applyBulkModel, confirmBulkModel, activePreset, activePlan, presetKeyCheck, customUrlCheck,
    customKeyCheck
  };
}

export type ModelPageModel = ReturnType<typeof useModelPage>;