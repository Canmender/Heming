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


// REQ-024: extracted verbatim from ModelPage.tsx (identical DOM + handlers).
export function AgentPanel({ model }: { model: ModelPageModel }) {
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
            <section id="run-agents" aria-label="智能体" className="space-y-4">
              <div className="ui-alert ui-alert-warn block p-4">
                <div className="flex items-start gap-2">
                  <AlertIcon width={14} height={14} className="mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="ui-section-title">改模型会写入本机其他工具的配置</div>
                    <p className="mt-1 ui-caption">
                      这里给本机安装的 Claude Code、Codex 等选模型；模型服务会把网关地址与模型写进它们自己的配置文件。
                      已打开的会话保持原模型，下次启动生效；「恢复默认」会撤掉模型服务写入的内容。
                    </p>
                  </div>
                </div>
              </div>

              <div className="ui-card p-4">
                <div className="flex items-center justify-between">
                  <h2 className="ui-section-title">本机智能体（{agents.length}）</h2>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli}
                    onClick={() => void loadAgents()}
                  >
                    重新检测
                  </Button>
                </div>
                {agentSummaryText && (
                  <p
                    role="status"
                    className={`mt-1 ui-caption ${agentCounts.dirty > 0 ? "text-warn" : ""}`}
                  >
                    {agentSummaryText}
                  </p>
                )}
                {bulkAgents.length > 1 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-subtle px-3 py-2.5">
                    <span className="ui-caption">一次给这 {bulkAgents.length} 个工具设同一个模型</span>
                    <select
                      className="ui-input w-52"
                      aria-label="统一设置的模型"
                      value={bulkModel}
                      disabled={!cli || busy !== null}
                      onChange={(event) => setBulkModel(event.target.value)}
                    >
                      <option value="">选择模型…</option>
                      {groupModelRows(modelRows).map((group) => (
                        <optgroup key={group.provider} label={group.provider}>
                          {group.rows.map((row) => (
                            <option
                              key={row.id}
                              value={row.id}
                              disabled={isModelDisabled(row, disabledModels)}
                            >
                              {row.name ? `${row.name}（${row.id}）` : row.id}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm" variant="ghost"
                      disabled={!cli || busy !== null || !isModelId(bulkModel)}
                      onClick={() => confirmBulkModel(bulkModel.trim())}
                    >
                      统一应用
                    </Button>
                  </div>
                )}
                <ul className="mt-2 divide-y divide-line">
                  {agents.map((agent) => (
                    <li key={`${agent.name}-${agent.configPath}`} className="py-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <Avatar name={agent.name} />
                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-ui-md font-semibold">{agent.name}</span>
                            <AgentQuotaChip quota={agent.id ? agentQuotas.get(agent.id) : undefined} />
                          </span>
                          <span className="block truncate ui-caption" title={agent.configPath}>
                            {agent.model}
                            {agent.detail ? ` · ${agent.detail}` : ""}
                            {agentVisibleNames(agent).length > 0
                              ? ` · 下拉只列它看得到的 ${rowsForAgent(modelRows, agentVisibleNames(agent)).length} 个模型`
                              : ""}
                          </span>
                        </span>
                        {agent.id ? (
                          <span className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <select
                              className="ui-input w-52"
                              aria-label={`${agent.name} 模型`}
                              value={agentSelectValue(agent)}
                              onChange={(event) => setAgentModelInput(agent.name, event.target.value)}
                            >
                              <option value="">选择模型…</option>
                              {groupModelRows(rowsForAgent(modelRows, agentVisibleNames(agent))).map(
                                (group) => (
                                  <optgroup key={group.provider} label={group.provider}>
                                    {group.rows.map((row) => (
                                      <option
                                        key={row.id}
                                        value={row.id}
                                        disabled={isModelDisabled(row, disabledModels)}
                                      >
                                        {row.name ? `${row.name}（${row.id}）` : row.id}
                                      </option>
                                    ))}
                                  </optgroup>
                                ),
                              )}
                              <option value={AGENT_CUSTOM}>自定义…</option>
                            </select>
                            {agentModelOf(agent) === AGENT_CUSTOM && (
                              <TextField
                                label={`${agent.name} 自定义模型`}
                                className="w-48"
                                placeholder="provider/model"
                                value={agentCustom[agent.name] ?? ""}
                                onChange={(event) =>
                                  setAgentCustom((current) => ({ ...current, [agent.name]: event.target.value }))
                                }
                              />
                            )}
                            <Button
                              type="button"
                              size="sm" variant="primary"
                              disabled={!cli || !isModelId(agentEffectiveModel(agent)) || !agentDirtyOf(agent)}
                              title={agentDirtyOf(agent) ? "把这次选的模型写进它自己的配置，下次启动生效" : "和它现在用的模型一样，不用再写一次"}
                              onClick={() => {
                                const model = agentEffectiveModel(agent).trim();
                                if (!agent.id || !model) return;
                                setAgentConfirm({ id: agent.id, name: agent.name, model });
                              }}
                            >
                              应用
                            </Button>
                            <Button
                              type="button"
                              size="sm" variant="ghost"
                              disabled={!cli || agentIsDefault(agent)}
                              title={agentIsDefault(agent) ? "它现在没有用模型服务写入的模型，不用恢复" : "撤掉模型服务写进它配置里的模型，回到它自己的默认"}
                              onClick={() => {
                                if (!agent.id) return;
                                setAgentConfirm({ id: agent.id, name: agent.name, model: "default" });
                              }}
                            >
                              恢复默认
                            </Button>
                          </span>
                        ) : (
                          <span className="shrink-0 ui-caption">只读（没有对应的模型命令）</span>
                        )}
                      </div>
                      {agent.id && (
                        <details className="ui-disclosure mt-2">
                          <summary className="cursor-pointer ui-caption">
                            <ChevronIcon width={12} height={12} className="ui-disclosure-chevron" />
                            可见模型 · {visibilitySummary(visibilityOf(visibility, agent.id))}
                            {visibleDirtyOf(agent) && (
                              // UPG-MODEL-BADGE-004：未保存不靠文字颜色——warn chip 自带 6px 状态点。
                              <span className="ui-chip ui-chip--warn ml-1">改过没保存</span>
                            )}
                          </summary>
                          <div className="mt-2 rounded-lg border border-line bg-subtle px-3 py-2">
                            <p className="ui-caption">
                              只勾选要让 {agent.name} 看到的来源；全勾或不勾都等于「全部模型」。
                            </p>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                              {visibleOptionsOf(agent).map((option) => (
                                <label key={option} className="flex items-center gap-2 ui-caption">
                                  <input
                                    type="checkbox"
                                    className="ui-check"
                                    aria-label={`${agent.name} 可见 ${option}`}
                                    checked={visibleSelectionOf(agent).includes(option)}
                                    disabled={!cli}
                                    onChange={(event) =>
                                      setVisibleDraft((current) => {
                                        const agentId = agent.id ?? "";
                                        const base = current[agentId] ?? visibleSelectionOf(agent);
                                        const next = event.target.checked
                                          ? [...new Set([...base, option])]
                                          : base.filter((item) => item !== option);
                                        return { ...current, [agentId]: next };
                                      })
                                    }
                                  />
                                  {option}
                                </label>
                              ))}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <label className="flex items-center gap-2 ui-caption">
                                <input
                                  type="checkbox"
                                  className="ui-check"
                                  aria-label={`${agent.name} 只显示挑过的模型`}
                                  checked={visibilityOf(visibility, agent.id)?.pickedOnly ?? false}
                                  disabled={!cli || busy !== null}
                                  onChange={(event) =>
                                    void runVisibleCommand(
                                      agent,
                                      pickedOnlyArgs(agent.id ?? "", event.target.checked),
                                    )
                                  }
                                />
                                只显示逐个挑过的模型（以后新出现的模型不自动露出来）
                              </label>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Button
                                type="button"
                                size="sm" variant="primary"
                                disabled={!cli || busy !== null || !visibleDirtyOf(agent)}
                                title={
                                  visibleDirtyOf(agent)
                                    ? "把这次勾选写进这个工具自己的配置"
                                    : "还没有改动"
                                }
                                onClick={() => void saveVisible(agent)}
                              >
                                保存可见范围
                              </Button>
                              <Button
                                type="button"
                                size="sm" variant="ghost"
                                disabled={!cli || busy !== null}
                                onClick={() =>
                                  void runVisibleCommand(agent, ["visible", agent.id ?? "", "all"])
                                }
                              >
                                恢复全部
                              </Button>
                              {visibleDirtyOf(agent) && siblingTargets(agent, agents).length > 0 && (
                                <Button
                                  type="button"
                                  size="sm" variant="ghost"
                                  disabled={!cli || busy !== null}
                                  title="把这行勾选同样写进其它已经接好的工具，只是也写一遍"
                                  onClick={() => confirmShareVisible(agent)}
                                >
                                  同样写给其它 {siblingTargets(agent, agents).length} 个
                                </Button>
                              )}
                              {visibleDirtyOf(agent) && (
                                <span className="ui-caption text-warn">改过了，点「保存可见范围」才生效</span>
                              )}
                            </div>
                          </div>
                        </details>
                      )}
                    </li>
                  ))}
                  {agents.length === 0 && (
                    <li className="py-2 ui-caption">
                      {readErrors.agents ? (
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="min-w-0 text-danger">
                            {readFailureText("agents", readErrors.agents)}
                          </span>
                          <button
                            type="button"
                            className="ui-link shrink-0"
                            disabled={!cli}
                            onClick={() => void loadAgents()}
                          >
                            <RefreshIcon width={14} height={14} aria-hidden="true" />
                            重新检测
                          </button>
                        </span>
                      ) : (
                        "没有检测到本机智能体。装一个 Claude Code / Codex 之类的工具后点「重新检测」。"
                      )}
                    </li>
                  )}
                </ul>

                {agentConfirm && (
                  <div role="alert" className="ui-alert ui-alert-warn ui-panel-enter mt-3 block">
                    <div className="flex items-start gap-2">
                      <AlertIcon width={14} height={14} className="mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-ui-sm font-semibold">
                          {agentConfirm.model === "default"
                            ? `恢复 ${agentConfirm.name} 原来的模型？`
                            : `把 ${agentConfirm.name} 的模型改成 ${agentConfirm.model}？`}
                        </div>
                        <p className="mt-1 ui-caption">
                          会写入该工具自己的配置文件（下一次启动生效）。确认前请先关掉正在运行的会话。
                        </p>
                        <div className="mt-2 flex gap-2">
                          <Button
                            type="button"
                            size="sm" variant="primary"
                            onClick={() => {
                              const target = agentConfirm;
                              setAgentConfirm(null);
                              void run(
                                target.model === "default" ? "恢复默认" : "设置模型",
                                [target.id, target.model],
                              ).then(() => void loadAgents());
                            }}
                          >
                            确认写入
                          </Button>
                          <Button
                            type="button"
                            size="sm" variant="ghost"
                            onClick={() => setAgentConfirm(null)}
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
  );
}