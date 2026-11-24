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
import { TokenPickerField } from "./TokenPickerField.js";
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
export function RoutingPanel({ model }: { model: ModelPageModel }) {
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
            <details id="run-groups" className="ui-disclosure ui-card p-4 lg:col-span-2">
              <summary className="cursor-pointer text-ui-md font-semibold"><ChevronIcon width={14} height={14} className="ui-disclosure-chevron" />路由分组（可选）</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <TextField
                  label="分组名称"
                  placeholder="分组名"
                  value={groupForm.name}
                  onChange={(event) => setGroupForm({ ...groupForm, name: event.target.value })}
                />
                <TokenPickerField
                  label="分组模型列表"
                  placeholder="provider/model,provider/model2"
                  hint="从目录里挑，或直接敲自定义 id；逗号分隔"
                  value={groupForm.models}
                  onChange={(models) => setGroupForm({ ...groupForm, models })}
                  suggestions={modelRows.map((row) => ({
                    value: row.id,
                    label: row.id,
                    hint: row.name || row.provider,
                  }))}
                />
                <label className="grid gap-1">
                  <span className="ui-caption">分组选路策略</span>
                  <select
                    className="ui-input"
                    value={groupForm.routing}
                    onChange={(event) => setGroupForm({ ...groupForm, routing: event.target.value })}
                  >
                    {GROUP_ROUTING.map((routing) => (
                      <option key={routing} value={routing}>
                        {ROUTING_LABEL[routing] ?? routing}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="ui-action-row mt-2">
                <Button
                  type="button"
                  size="sm" variant="primary"
                  disabled={!cli || !groupForm.name.trim() || !groupForm.models.trim()}
                  onClick={() =>
                    void run("保存分组", [
                      "group",
                      "add",
                      groupForm.name.trim(),
                      `models=${groupForm.models.trim()}`,
                      `routing=${groupForm.routing}`,
                    ])
                  }
                >
                  保存分组
                </Button>
                <Button
                  type="button"
                  size="sm" variant="ghost"
                  disabled={!cli}
                  onClick={() => void run("分组清单", ["groups"])}
                >
                  看分组清单
                </Button>
              </div>
              {/* UPG-MODEL-BUTTON-004：保存与「管理已有分组」拆成两条带 —— 一行最多两颗按钮，
                  破坏性的删除不再贴着主推进的保存键。 */}
              <div className="ui-action-band">
                <span className="ui-action-label">管理已有分组</span>
                <div className="ui-action-row">
                  <TextField
                    label="分组 ID"
                    placeholder="分组名（查看/删除用）"
                    value={groupForm.target}
                    onChange={(event) => setGroupForm({ ...groupForm, target: event.target.value })}
                  />
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli || !groupForm.target.trim()}
                    onClick={() => void run("分组详情", ["group", groupForm.target.trim()])}
                  >
                    详情
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="danger"
                    disabled={!cli || !groupForm.target.trim()}
                    onClick={() =>
                      setConfirmAction({
                        title: "删除分组？",
                        desc: `分组「${groupForm.target.trim()}」删除后不可恢复。`,
                        confirmLabel: "删除",
                        action: () => void run("删除分组", ["group", "rm", groupForm.target.trim()]),
                      })
                    }
                  >
                    删除
                  </Button>
                </div>
              </div>
              <p className="ui-caption mt-1">
                「看分组清单」会把你自己建的组和 magpie 自己找到的组一起列出来（结果在页面底部）。
              </p>

              <div className="mt-3 border-t border-line pt-3">
                <div className="text-ui-sm font-semibold">按模板建组（可选）：不必自己想填哪些模型</div>
                <div className="ui-action-row mt-2">
                  {GROUP_TEMPLATES.map((template) => (
                    <Button
                      key={template.kind}
                      type="button"
                      size="sm" variant="ghost"
                      disabled={!cli}
                      onClick={() =>
                        void run(
                          `按模板建组 ${template.label}`,
                          groupTemplateArgs(template.kind, groupForm.name),
                        )
                      }
                    >
                      {template.label}
                    </Button>
                  ))}
                </div>
                <p className="ui-caption mt-1">
                  {GROUP_TEMPLATES.map((template) => `${template.label}：${template.desc}`).join("；")}。
                  建出来的组 id 是 {GROUP_TEMPLATES.map((template) => template.id).join(" / ")}
                  ，名字被占用时内核会自己编号，不会替换现有分组；用的都是你已经接上的模型。
                </p>
              </div>

              <div className="mt-3 border-t border-line pt-3">
                <div className="text-ui-sm font-semibold">
                  组的设置（可选）：改的是上面「分组 ID」填的那个组
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {GROUP_SETTING_FIELDS.map((field) =>
                    field.options ? (
                      <label key={field.key} className="grid gap-1">
                        <span className="ui-caption">{field.label}</span>
                        <select
                          className="ui-input"
                          aria-label={field.label}
                          value={groupSettings[field.key] ?? ""}
                          onChange={(event) =>
                            setGroupSettings({ ...groupSettings, [field.key]: event.target.value })
                          }
                        >
                          <option value="">不改（{field.hint}）</option>
                          {field.options.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <TextField
                        key={field.key}
                        label={field.label}
                        hint={field.hint}
                        placeholder={field.placeholder}
                        value={groupSettings[field.key] ?? ""}
                        onChange={(event) =>
                          setGroupSettings({ ...groupSettings, [field.key]: event.target.value })
                        }
                      />
                    ),
                  )}
                </div>
                <div className="ui-action-row mt-2">
                  <Button
                    type="button"
                    size="sm" variant="primary"
                    disabled={!cli || groupSetArgs(groupForm.target, groupSettings) === null}
                    onClick={() => {
                      const args = groupSetArgs(groupForm.target, groupSettings);
                      if (args) void run("改分组设置", args);
                    }}
                  >
                    应用设置
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={Object.keys(groupSettings).length === 0}
                    onClick={() => setGroupSettings({})}
                  >
                    清空选择
                  </Button>
                  <span className="ui-caption">
                    只发你改过的那几项，留「不改」的不会发给内核——空值等于把设置清回默认，那是另一件事。
                  </span>
                </div>
              </div>

              <div className="mt-3 border-t border-line pt-3">
                <div className="text-ui-sm font-semibold">规则（可选）：把某类请求先交给组里的指定模型</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <TextField
                    label="规则分组"
                    placeholder="分组名"
                    value={ruleForm.group}
                    onChange={(event) => setRuleForm({ ...ruleForm, group: event.target.value })}
                  />
                  <TokenPickerField
                    label="规则模型"
                    placeholder="先交给：provider/model"
                    hint="从目录里挑，或直接敲自定义 id"
                    value={ruleForm.use}
                    onChange={(use) => setRuleForm({ ...ruleForm, use })}
                    suggestions={modelRows.map((row) => ({
                      value: row.id,
                      label: row.id,
                      hint: row.name || row.provider,
                    }))}
                  />
                  <TextField
                    label="规则 token 阈值"
                    placeholder="够长才用：如 150k（可留空）"
                    value={ruleForm.tokens}
                    onChange={(event) => setRuleForm({ ...ruleForm, tokens: event.target.value })}
                  />
                  <TextField
                    label="规则文件夹"
                    placeholder="项目文件夹（逗号分隔，可留空）"
                    value={ruleForm.folders}
                    onChange={(event) => setRuleForm({ ...ruleForm, folders: event.target.value })}
                  />
                  <TextField
                    label="规则时段"
                    placeholder="时段（如 14:00-18:00，可留空）"
                    value={ruleForm.time}
                    onChange={(event) => setRuleForm({ ...ruleForm, time: event.target.value })}
                  />
                  <TextField
                    label="规则意图"
                    placeholder="意图（如 一个简单问题，可留空）"
                    value={ruleForm.intent}
                    onChange={(event) => setRuleForm({ ...ruleForm, intent: event.target.value })}
                  />
                </div>
                <div className="ui-action-row mt-2">
                  <Button
                    type="button"
                    size="sm" variant="primary"
                    disabled={!cli || !ruleForm.group.trim() || !ruleForm.use.trim()}
                    onClick={() => {
                      const args = ["group", "rule", "add", ruleForm.group.trim(), `use=${ruleForm.use.trim()}`];
                      if (ruleForm.tokens.trim()) args.push(`tokens=${ruleForm.tokens.trim()}`);
                      if (ruleForm.folders.trim()) args.push(`folders=${ruleForm.folders.trim()}`);
                      if (ruleForm.time.trim()) args.push(`time=${ruleForm.time.trim()}`);
                      if (ruleForm.intent.trim()) args.push(`intent=${ruleForm.intent.trim()}`);
                      void run("保存规则", args);
                    }}
                  >
                    保存规则
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli || !ruleForm.group.trim()}
                    onClick={() => void run("查看规则", ["group", "rule", ruleForm.group.trim()])}
                  >
                    查看规则
                  </Button>
                </div>
              </div>
            </details>
  );
}