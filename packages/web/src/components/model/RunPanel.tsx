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
import type { ModelPageModel } from "./useModelPage.js";
import { TABS, SOURCE_ANCHORS, RUN_ANCHORS, jumpTo, AGENT_CUSTOM, SUBSCRIPTIONS, PLAN_BADGE, AgentQuotaChip, ROUTING_LABEL, RANK_TONE, GROUP_ROUTING, type TabKey } from "./modelPageBits.js";
import { ModelTracePanel } from "./ModelTracePanel.js";
import { AgentPanel } from "./AgentPanel.js";
import { RoutingPanel } from "./RoutingPanel.js";
import { ModelUsagePanel } from "./ModelUsagePanel.js";
import { MorePanel } from "./MorePanel.js";

// REQ-024: extracted verbatim from ModelPage.tsx (identical DOM + handlers).
export function RunPanel({ model }: { model: ModelPageModel }) {
  const {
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
    customKeyCheck,
  } = model;
  return (
          <section aria-label="运行" className="space-y-4">
            {/* 运行页已经把轨迹、智能体、路由分组、用量、备份与同步都放在一页上（d.398）：
                内容够长之后，先给一排「跳到哪一块」，省得一路滚。 */}
            <nav aria-label="跳到运行页的某一块" className="flex flex-wrap items-center gap-2">
              {RUN_ANCHORS.map((anchor) => (
                <button
                  key={anchor.id}
                  type="button"
                  className="ui-filter-chip"
                  onClick={() => jumpTo(anchor.id)}
                >
                  {anchor.label}
                </button>
              ))}
            </nav>
        <ModelTracePanel model={model} />
        <AgentPanel model={model} />
        {/* UPG-MODEL-DESIGN-008：修掉 lg 网格的孤儿格——
            用量是整页最宽的可视化，跨两栏；路由与「备份/同步」并排；更多设置再跨两栏收尾。 */}
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <ModelUsagePanel model={model} />
          </div>
          <RoutingPanel model={model} />
          <div id="run-backup" className="space-y-4">
            <BackupPanel />

            <CloudSyncCard />
          </div>
          <div className="lg:col-span-2">
            <MorePanel model={model} />
          </div>
        </div>
      </section>
  );
}