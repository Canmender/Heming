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


// REQ-024: module-level constants/helpers moved verbatim out of ModelPage.tsx.
export type TabKey = "sources" | "run";

/**
 * 两个分区（d.357）：来源（模型从哪来）与运行（模型怎么跑）。
 * 原来单独的「模型」「智能体」两个页签并了进来——同一件事别分在四个地方找：
 * 可用模型回到「来源」末尾，本机智能体回到「运行」里。
 * 图标与全站同一套描边（icons.tsx），尺寸统一 14px；「来源」在浏览器端没有 CLI 时会被过滤掉。
 */
export const TABS: { key: TabKey; label: string; icon: ReactNode }[] = [
  { key: "sources", label: "来源", icon: <PlugIcon width={14} height={14} /> },
  { key: "run", label: "运行", icon: <WorkflowIcon width={14} height={14} /> },
];

/**
 * 运行页上那排「跳到哪一块」（d.398）：轨迹、智能体、路由分组、用量、备份与同步、更多。
 *
 * 只做「滚到那儿」，不做筛选——每块本来就在页上，这排只是省得一路滚。
 * id 由下面各块的容器提供（`run-trace` / `run-agents` / …），改 id 时两边一起改。
 */
/**
 * 来源页顶上那排「跳到哪一块」：这一页比运行页还长（工具条 + 四张卡 + 模型清单）。
 * 标签刻意用短词（订阅 / 国产端 / 已添加 / 模型清单）：全称与页内标题同字，
 * getByText 会撞成「Found multiple elements」，既有用例会挂。
 */
export const SOURCE_ANCHORS: { id: string; label: string }[] = [
  { id: "source-presets", label: "服务商" },
  { id: "source-subs", label: "订阅" },
  { id: "source-domestic", label: "国产端" },
  { id: "source-added", label: "已添加" },
  { id: "source-models", label: "模型清单" },
];

export const RUN_ANCHORS = [
  { id: "run-trace", label: "轨迹" },
  { id: "run-agents", label: "智能体" },
  { id: "run-groups", label: "路由分组" },
  { id: "run-usage", label: "用量" },
  { id: "run-backup", label: "备份与同步" },
  { id: "run-more", label: "更多" },
] as const;

/** 滚到运行页的某一块；被测环境没有 scrollIntoView 时静默跳过，不让点击抛错。 */
export function jumpTo(id: string): void {
  const target = document.getElementById(id);
  if (target && typeof target.scrollIntoView === "function") {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

/**
 * 智能体模型下拉的「自定义…」值：给不在网关目录里的模型留一个出口，
 * 不让下拉把「模型列表没刷新」变成「无法选」。
 */
export const AGENT_CUSTOM = "__custom__";

export const SUBSCRIPTIONS = [
  { agent: "claude", label: "Claude", desc: "Pro / Max / Team" },
  { agent: "codex", label: "ChatGPT", desc: "Plus / Pro / Business" },
  { agent: "copilot", label: "Copilot", desc: "GitHub 账号" },
  { agent: "gemini", label: "Gemini", desc: "Code Assist" },
  { agent: "antigravity", label: "Antigravity", desc: "Google 账号" },
];

/** 来源行的计划徽标（UPG-MODEL-BADGE-002）：普通地址保持中性 chip，Coding Plan 用语义 chip 强调（它不是错误，不用红）。 */
export const PLAN_BADGE: Record<PlanKind, { label: string; className: string }> = {
  normal: { label: "普通地址", className: "ui-chip--plain" },
  coding: { label: "Coding Plan", className: "ui-chip--accent" },
};

/**
 * 智能体名字旁边那一小枚「剩 18%」（d.282）：这里只说「还剩多少」，不说订的是哪家——
 * 悬停里才展开每个账号、每个窗口。读不到额度时不贴，免得每行都挂一个问号。
 * 配色在 model/quotaBadge.ts，和国内端卡片共用。
 */
export function AgentQuotaChip({ quota }: { quota: AgentQuota | undefined }) {
  if (!quota) return null;
  return (
    <span className={`ui-chip shrink-0 ${QUOTA_BADGE[quota.tone]}`} title={quota.detail}>
      {quota.label}
    </span>
  );
}

/**
 * 选路策略的界面文案（d.140 · 审计 S1-9）。
 *
 * CLI 里是 smart/order/rotate… 这类短值，直接当 <option> 文案等于把命令行摊给用户；
 * 选项显示中文、提交仍走原值，命令输出与后端协议完全不变。
 */
export const ROUTING_LABEL: Record<string, string> = {
  smart: "智能分配",
  order: "按列表顺序",
  rotate: "轮询",
  usage: "优先低用量",
  pace: "按额度节奏",
  weight: "按权重随机",
  free: "优先免费",
  fast: "优先快",
  cheap: "优先便宜",
  drain: "先耗完再切换",
  expiring: "先到期先用",
};

/** 账号排名那句的色调：最紧的已经见底就红，偏紧就黄，都还宽裕就不额外强调。 */
export const RANK_TONE: Record<"danger" | "warn" | "muted", string> = {
  danger: "text-danger",
  warn: "text-warn",
  muted: "",
};

export const GROUP_ROUTING = [
  "smart",
  "order",
  "rotate",
  "usage",
  "pace",
  "weight",
  "free",
  "fast",
  "cheap",
  "drain",
  "expiring",
];