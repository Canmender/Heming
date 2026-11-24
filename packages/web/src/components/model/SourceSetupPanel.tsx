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
import { ProviderList } from "./ProviderList.js";

// REQ-024: extracted verbatim from ModelPage.tsx (identical DOM + handlers).
export function SourceSetupPanel({ model }: { model: ModelPageModel }) {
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
          <section aria-label="来源" className="space-y-4">
            {/* 顶部工具条：搜索与「跳到哪一块」放在一起——先看清这一页有哪几块，再往下找。 */}
            <div className="ui-card p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <TextField
                  label="找服务商"
                  hint="只筛「API Key 服务商」与「国产智能体」这两排卡片；已经添加的来源不受影响。"
                  placeholder="qwen / 通义 / 智谱 / trae"
                  className="min-w-[220px] flex-1"
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                />
                <nav aria-label="跳到来源页的某一块" className="flex flex-wrap items-center gap-2">
                  {SOURCE_ANCHORS.map((anchor) => (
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
              </div>
            </div>

            {/* ① API Key 服务商：选厂商 → 地址类型（普通 / Coding Plan）→ 填一个 Key。 */}
            <section id="source-presets" aria-label="API Key 服务商" className="ui-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="ui-section-title">API Key 服务商</h2>
                <span className="ui-caption">Coding Plan 请选套餐类型，否则会提示余额为 0</span>
              </div>
              {!cli && (
                // 无桌面桥时下面所有入口都点不动：先说明「为什么」，不摆一排灰按钮让人反复点（F-03）。
                <div role="note" className="ui-alert ui-alert-muted mt-2">
                  <AlertIcon width={14} height={14} className="mt-0.5 shrink-0" />
                  <span>
                    浏览器预览下不能添加来源：保存 Key、登录订阅账号与维护自定义地址，都需要桌面版的文件/密钥桥。
                  </span>
                </div>
              )}
              {cli && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {MAGPIE_PRESETS.filter((preset) => matchesSourceFilter(preset.id, preset.name, preset.desc)).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={presetKey?.id === preset.id}
                    className={`ui-card ui-card-interactive px-3 py-2.5 text-left disabled:opacity-50 ${
                      presetKey?.id === preset.id
                        ? "border-ink bg-info-soft"
                        : ""
                    }`}
                    disabled={!cli}
                    onClick={() =>
                      setPresetKey({ id: preset.id, plan: defaultPlanOption(preset).id, key: "" })
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Avatar name={preset.name} />
                      <span className="min-w-0">
                        <span className="block truncate text-ui-md font-semibold">{preset.name}</span>
                        <span className="block truncate ui-caption">{preset.desc}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              )}
              {MAGPIE_PRESETS.every((preset) => !matchesSourceFilter(preset.id, preset.name, preset.desc)) && (
                <p className="mt-3 ui-caption">服务商里没有对得上「{sourceFilter.trim()}」的；清掉搜索词就都回来。</p>
              )}

              {presetKey && activePreset && activePlan && (
                <div className="ui-panel-enter mt-3 rounded-lg border border-line bg-subtle p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-ui-sm font-semibold">
                      添加 {activePreset.name}
                      <span className={`ui-chip ${PLAN_BADGE[activePlan.kind].className}`}>
                        {activePlan.label}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm" variant="ghost"
                      onClick={() => setPresetKey(null)}
                    >
                      取消
                    </Button>
                  </div>

                  {activePreset.planOptions.length > 1 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="ui-caption">地址类型</span>
                      <div role="group" aria-label="地址类型" className="ui-segment-group">
                        {activePreset.planOptions.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={activePlan.id === option.id}
                            className="ui-segment"
                            onClick={() =>
                              setPresetKey((current) =>
                                current ? { ...current, plan: option.id } : current,
                              )
                            }
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <TextField
                      label="API Key"
                      type="password"
                      className="flex-1"
                      placeholder={
                        activePlan.kind === "coding"
                          ? `粘贴 ${activePlan.label} 的 Key`
                          : "粘贴 API Key"
                      }
                      value={presetKey.key}
                      error={presetKeyCheck?.error ?? null}
                      hint={
                        !presetKeyCheck?.error && presetKeyCheck?.warning
                          ? presetKeyCheck.warning
                          : undefined
                      }
                      onChange={(event) => {
                        const key = event.target.value;
                        setPresetKey((current) => (current ? { ...current, key } : current));
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") void addPreset();
                      }}
                    />
                    <Button
                      type="button"
                      size="md"
                      variant="primary"
                      disabled={!presetKey.key.trim() || Boolean(presetKeyCheck?.error)}
                      onClick={() => void addPreset()}
                    >
                      保存
                    </Button>
                  </div>
                  <p className="mt-2 ui-caption">
                    {activePlan.hint ?? "保存后会自动读取这个 Key 能用的模型。"}
                  </p>
                  {activePlan.kind === "coding" && (
                    <div role="note" className="ui-alert ui-alert-info mt-2">
                      <AlertIcon width={14} height={14} className="mt-0.5 shrink-0" />
                      <span>
                        {activePlan.notice ??
                          "该地址只接受 Coding Plan 的 Key；普通按量 Key 会报「余额为 0」。"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </section>

            {cli && (
            <>
            {/* ② 订阅账号 + 国产智能体 + 已添加来源：都是「登录/添加账号」这条线，放一张卡里连续看。 */}
            <section id="source-subs" aria-label="订阅账号" className="ui-card p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="ui-section-title">订阅账号</h2>
                  <div className="flex items-center gap-2">
                    <span className={`ui-caption ${readErrors.accounts ? "text-danger" : ""}`}>
                      {readErrors.accounts
                        ? "这次没读到，下面是上次的读数"
                        : latestReadAt(accounts, now) ||
                          (accounts.length > 1 ? "多个账号自动分担" : "每分钟自动重读")}
                    </span>
                    {accounts.length > 0 && (
                      <Button
                        type="button"
                        size="sm" variant="ghost"
                        leadingIcon={<CheckIcon width={14} height={14} />}
                        busy={accountBusy === "checkin"}
                        onClick={() => void checkinNow()}
                        title="WorkBuddy、Qoder、Trae CN、MiniMax Code 的每日免费额度要点一下才到账"
                      >
                        今日签到
                      </Button>
                    )}
                  </div>
                </div>
                <MergedQuotaStrip groups={mergedAccounts} now={now} />

                {accountRank && (
                  <p className={`mt-2 ui-caption ${RANK_TONE[accountRank.tone]}`}>{accountRank.text}</p>
                )}

                {swapHints.length > 0 && (
                  <ul className="mt-2 space-y-1.5" aria-label="换到还有额度的账号">
                    {swapHints.map((hint) => (
                      <li
                        key={hint.agent}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-subtle px-3 py-2"
                      >
                        <span className="ui-caption">{swapText(hint, agentName)}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          busy={accountBusy === `swap:${hint.agent}`}
                          onClick={() => confirmSwapAccount(hint)}
                        >
                          换过去
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}

                <AccountFilterRow rows={accounts} value={accountFilter} onChange={setAccountFilter} />
                <ul className="mt-3 space-y-2" aria-label="订阅账号列表">
                  {visibleAccounts.map((row, index) => (
                    <SubscriptionRow
                      key={`${row.agent}-${row.user ?? ""}-${index}`}
                      row={row}
                      now={now}
                      busy={accountBusy === `${row.agent}:${row.user}`}
                      onSwitch={confirmSwitchAccount}
                      onRelogin={reloginAccount}
                      onRename={renameAccount}
                      onForget={confirmForgetAccount}
                      onSpendReset={confirmSpendReset}
                      autoReset={autoResetLevels.get((row.user ?? "").toLowerCase()) ?? "off"}
                      onAutoReset={changeAutoReset}
                      cap={capOf(row)}
                      onCapChange={
                        (agentAccountCounts.get(row.agent) ?? 0) > 1 ? changeCap : undefined
                      }
                    />
                  ))}
                  {accounts.length === 0 && (
                    <li className="rounded-xl border border-dashed border-line px-3 py-2.5 ui-caption">
                      {readErrors.accounts ? (
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 text-danger">
                            {readFailureText("accounts", readErrors.accounts)}
                          </span>
                          <button
                            type="button"
                            className="ui-link shrink-0"
                            disabled={!cli}
                            onClick={() => void loadAccounts()}
                          >
                            <RefreshIcon width={14} height={14} aria-hidden="true" />
                            重新读一次
                          </button>
                        </span>
                      ) : (
                        <>
                          还没有账号。下面这些软件里已经登录的订阅可以直接借给和鸣用：点一个登录，
                          它的额度、重置时间与余额会显示在这里。
                        </>
                      )}
                    </li>
                  )}
                  {accounts.length > 0 && visibleAccounts.length === 0 && (
                    <li className="rounded-xl border border-dashed border-line px-3 py-2.5 ui-caption">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0">{accountFilterEmptyText(accountFilter)}</span>
                        <button
                          type="button"
                          className="ui-link shrink-0"
                          onClick={() => setAccountFilter("all")}
                        >
                          看全部
                        </button>
                      </span>
                    </li>
                  )}
                </ul>
            </section>

            {/* ② 借用本机登录 + 国产智能体：与上面的账号列表平级，用发丝线分隔，不再「卡里套盒」。 */}
            <section id="source-domestic" aria-label="借用本机登录与国产智能体" className="mt-4 border-t border-line pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="ui-section-title">借一个本机已登录的账号</h2>
                  <span className="ui-caption">选一个登录，额度、重置时间与余额就出现在上面</span>
                </div>
                <p className="mt-1 ui-caption">
                  这些软件里已经登录的订阅可以直接借给和鸣用：选一个登录，额度、重置时间与余额就会出现在上面。
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {SUBSCRIPTIONS.map((item) => (
                      <button
                        key={item.agent}
                        type="button"
                        className="ui-card ui-card-interactive flex items-center gap-2 px-3 py-2 text-left disabled:opacity-50"
                        disabled={!cli}
                        onClick={() =>
                          void runTerminal(`登录 ${item.label}`, ["accounts", "add", item.agent])
                        }
                      >
                        <Avatar name={item.label} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-ui-md font-semibold">{item.label}</span>
                          <span className="block ui-caption">{item.desc}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-0.5 text-ui-xs text-muted">
                          登录
                          <ChevronIcon width={14} height={14} />
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 border-t border-line-soft pt-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-ui-md font-semibold">国产智能体</h3>
                      <span className="ui-caption">接上这些软件里已经登录的账号，额度就写在卡片上</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-ui-md font-semibold">每天自动签到</span>
                        <span className="block ui-caption">
                          {checkinSwitchState(settingValues) === "on"
                            ? `${CHECKIN_VENDORS} 到点自己领，不用再点。`
                            : `打开后和鸣每天自动领 ${CHECKIN_VENDORS} 的免费额度。`}
                        </span>
                      </span>
                      <Button
                        size="sm"
                        variant={checkinSwitchState(settingValues) === "on" ? "ghost" : "primary"}
                        busy={accountBusy === "checkin-switch"}
                        onClick={() => void toggleAutoCheckin()}
                      >
                        {checkinSwitchState(settingValues) === "on"
                          ? "关掉自动签到"
                          : checkinSwitchState(settingValues) === "mixed"
                            ? "补齐自动签到"
                            : "开启自动签到"}
                      </Button>
                    </div>
                    <div className="mt-2 grid gap-3">
                      {DOMESTIC_GROUPS.map((group) => ({
                        ...group,
                        items: group.items.filter((item) =>
                          matchesSourceFilter(item.agent, item.label, item.desc),
                        ),
                      }))
                        .filter((group) => group.items.length > 0)
                        .map((group) => (
                        <div key={group.site} className="grid gap-2">
                          <div className="ui-micro">{group.title}</div>
                          {group.items.map((item) => (
                            <DomesticCard
                              key={item.agent}
                              item={item}
                              signedIn={accounts.filter((row) => row.agent === item.agent).length}
                              lapsed={accounts.filter((row) => row.agent === item.agent && row.lapsed).length}
                              quota={agentQuotas.get(item.agent) ?? null}
                              local={agents.some((agent) => agent.id === item.agent)}
                              busy={accountBusy === `domestic:${item.agent}`}
                              onPress={prepareDomestic}
                            />
                          ))}
                        </div>
                      ))}
                      {sourceFilter.trim() !== "" &&
                        DOMESTIC_GROUPS.every((group) =>
                          group.items.every((item) => !matchesSourceFilter(item.agent, item.label, item.desc)),
                        ) && (
                        <p className="ui-caption">
                          国产智能体里没有对得上「{sourceFilter.trim()}」的；清掉搜索词就都回来。
                        </p>
                      )}
                    </div>
                    <p className="mt-2 ui-caption">
                      {DOMESTIC_KEY_NOTE}
                      {DOMESTIC_AGENTS.filter((item) => item.risk).map((item) => (
                        <span key={item.agent} className="mt-1 block">
                          {item.label}：{item.risk}
                        </span>
                      ))}
                    </p>
                  </div>
            </section>

            {/* ③ 已添加的来源：第三块平级分区，只隔一条发丝线。 */}
            <section id="source-added" aria-label="已添加的来源" className="mt-4 border-t border-line pt-4">
        <ProviderList model={model} />
            </section>

            {/* ③ 其余来源的额度：没有对应来源行的 Key / 套餐 / 钱包余额，单独一张卡，别混进账号列表。 */}
            {(orphanQuotas.length > 0 || readErrors.quotas) && (
              <section aria-label="其余额" className="ui-card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="ui-section-title">其余来源的额度</h2>
                    <span className="ui-caption">没有对应来源行的 Key、套餐与钱包余额</span>
                  </div>
                  {orphanQuotas.length > 0 ? (
                    <QuotaCards cards={orphanQuotas} now={now} />
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="ui-caption text-danger">
                        {readFailureText("quotas", readErrors.quotas ?? "")}
                      </span>
                      <button
                        type="button"
                        className="ui-link shrink-0"
                        disabled={!cli}
                        onClick={() => void loadQuotas()}
                      >
                        <RefreshIcon width={14} height={14} aria-hidden="true" />
                        重新读一次
                      </button>
                    </div>
                  )}
              </section>
              )}

              {/* ④ 额度走向：收起时只占一行，想看曲线再展开，单独一张卡。 */}
              {history.length > 0 && (
                <QuotaTrendCard
                  rows={history}
                  now={now}
                  days={historyDays}
                  onDaysChange={setHistoryDays}
                />
              )}

            </>
            )}

            <section id="source-models" aria-label="可用模型" className="space-y-4">
              {loading && modelRows.length === 0 ? (
                <div className="space-y-2" role="status" aria-busy="true" aria-label="正在读取模型">
                  {[0, 1].map((index) => (
                    // 骨架与真实内容同形同尺寸：一块 ui-card（rounded-xl）里三行列表，
                    // 不再是三条 h-14/rounded-2xl 的色块（审计 F2「骨架与内容形状不符」）。
                    <SkeletonCard key={index} lines={3} />
                  ))}
                </div>
              ) : profiles.length === 0 ? (
                <>
                  {/* 浏览器端最常见的就是这一屏：整页只有 h1，读屏拿不到「可用模型」这一段的大纲，
                      运行时审计也会判成「只有一级标题」。EmptyState 的标题是 <p>（基元不在这里改），
                      所以补一个只给辅助技术的 h2——视觉上不重复，语义上这段有名字。 */}
                  <h2 className="sr-only">可用模型</h2>
                  <EmptyState
                    icon={<ModelIcon width={20} height={20} />}
                    title="还没有可用的模型"
                    desc="在「API Key 服务商」「订阅账号」或「国产智能体」里加一个，它的模型会自动出现在这里。"
                    framed
                  />
                </>
              ) : (
                <ModelCatalogPanel
                  rows={modelRows}
                  disabled={disabledModels}
                  cliReady={cli !== null}
                  onRun={runModelCommand}
                  onReadSpec={async (id) => {
                    if (!cli) return null;
                    const result = await cli.cli(["model", "spec", id]);
                    return result.ok ? parseModelSpec(result.stdout) : null;
                  }}
                  tierSupported={tierSupported}
                />
              )}
              {profiles.length > 0 && (
                <GlobalModelSettings
                  suffix={suffix}
                  compact={compact}
                  contextCap={contextCap}
                  capSupported={capSupported}
                  cliReady={cli !== null}
                  onRun={async (title, args) => {
                    const result = await runDetailed(title, args);
                    if (result.ok) await Promise.all([loadGlobals(), loadSettings()]);
                    return result.ok;
                  }}
                />
              )}
              {profiles.length > 0 && (
                <ImageModelSettings
                  rows={modelRows}
                  drawers={drawerModels}
                  vision={visionModel}
                  visionEffort={visionEffort}
                  imageGen={imageGenModel}
                  cliReady={cli !== null}
                  onRun={async (title, args) => {
                    const result = await runDetailed(title, args);
                    if (result.ok) await Promise.all([loadGlobals(), loadSettings()]);
                    return result.ok;
                  }}
                />
              )}
            </section>

          </section>
  );
}