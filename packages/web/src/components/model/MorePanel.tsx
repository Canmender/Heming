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
import { TerminalRunPanel } from "./TerminalRunPanel.js";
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
type MoreTabKey = "resources" | "gateway" | "session" | "terminal" | "proxy";

const MORE_TABS: Array<{ key: MoreTabKey; label: string }> = [
  { key: "resources", label: "资源库与网页搜索" },
  { key: "gateway", label: "网关密钥" },
  { key: "session", label: "会话与启动器" },
  { key: "terminal", label: "高级命令" },
  { key: "proxy", label: "网络代理" },
];

/**
 * UPG-MODEL-DESIGN-002：原来是「详情里再套 5 个 details」的三层折叠，
 * 现在收成单级页签检视器——一次只展开一层；面板内容全部挂载、用 hidden 切显隐，
 * 所以切页签不会丢掉输入到一半的表单。
 */

export function MorePanel({ model }: { model: ModelPageModel }) {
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
  const [moreTab, setMoreTab] = useState<MoreTabKey>("resources");
  return (
            <section id="run-more" className="ui-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-ui-md font-semibold">更多设置（可选）</h3>
                <p className="ui-caption">五块并排成一排页签，切到哪块看哪块；每块里的按钮自己发命令，这里什么都不保存。</p>
              </div>
              <div role="tablist" aria-label="更多设置" className="ui-segment-group mt-2 w-fit">
                {MORE_TABS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={moreTab === item.key}
                    aria-controls={`more-panel-${item.key}`}
                    id={`more-tab-${item.key}`}
                    className="ui-segment"
                    onClick={() => setMoreTab(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div
                role="tabpanel"
                id={`more-panel-resources`}
                aria-labelledby={`more-tab-resources`}
                hidden={moreTab !== "resources"}
                className="mt-3"
              >
                <div className="ui-action-row mt-2">
                  <Button type="button" size="sm" variant="ghost" disabled={!cli} onClick={() => void run("库状态", ["library"])}>
                    查看库
                  </Button>
                  <Button type="button" size="sm" variant="ghost" disabled={!cli} onClick={() => void run("同步库", ["library", "sync"])}>
                    同步到智能体
                  </Button>
                  <Button type="button" size="sm" variant="ghost" disabled={!cli} onClick={() => void run("库指令", ["library", "instructions"])}>
                    查看共享指令
                  </Button>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <TextField
                    label="搜索 API"
                    placeholder="搜索 API（如 tavily）"
                    value={searchForm.api}
                    onChange={(event) => setSearchForm({ ...searchForm, api: event.target.value })}
                  />
                  <TextField
                    label="搜索 Key"
                    type="password"
                    placeholder="Key"
                    value={searchForm.key}
                    onChange={(event) => setSearchForm({ ...searchForm, key: event.target.value })}
                  />
                  <TextField
                    label="删除搜索 API"
                    placeholder="要删除的 API 名称"
                    value={searchForm.target}
                    onChange={(event) => setSearchForm({ ...searchForm, target: event.target.value })}
                  />
                </div>
                <div className="ui-action-row mt-2">
                  {/* 以前是一个「执行」按钮按填了哪个字段猜动作：既藏了三种语义，也让删除和
                      添加共用同一颗主按钮。现在添加/查看一条带，删除自己一条带。 */}
                  <Button
                    type="button"
                    size="sm" variant="primary"
                    disabled={!cli || !searchForm.api.trim()}
                    onClick={() =>
                      void run("添加搜索来源", ["search", "add", searchForm.api.trim(), searchForm.key.trim()])
                    }
                  >
                    添加来源
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli}
                    onClick={() => void run("搜索来源", ["search"])}
                  >
                    查看已有
                  </Button>
                </div>
                {/* UPG-MODEL-BUTTON-004：删除作用于「删除搜索 API」那个字段，不该和添加键挤在一行。 */}
                <div className="ui-action-band">
                  <span className="ui-action-label">管理已有搜索来源</span>
                  <div className="ui-action-row">
                    <Button
                      type="button"
                      size="sm" variant="danger"
                      disabled={!cli || !searchForm.target.trim()}
                      onClick={() => {
                        const target = searchForm.target.trim();
                        setConfirmAction({
                          title: "删除搜索来源？",
                          desc: `搜索来源「${target}」删除后不可恢复（地址与 Key 一并移除）。`,
                          confirmLabel: "删除",
                          action: () => void run("删除搜索来源", ["search", "rm", target]),
                        });
                      }}
                    >
                      删除来源
                    </Button>
                  </div>
                </div>
                <div className="mt-3 border-t border-line-soft pt-3">
                <SearchProviderSettings
                  rows={modelRows}
                  route={searchRoute}
                  cliReady={cli !== null}
                  onRun={async (title, args) => {
                    const result = await runDetailed(title, args);
                    if (result.ok) await Promise.all([loadGlobals(), loadSettings()]);
                    return result.ok;
                  }}
                />
                </div>
              </div>

              <div
                role="tabpanel"
                id={`more-panel-gateway`}
                aria-labelledby={`more-tab-gateway`}
                hidden={moreTab !== "gateway"}
                className="mt-3"
              >
                <p className="mt-1 ui-caption">
                  给其他设备、CI 或局域网内的工具发一条调用密钥；只读密钥只能查用量与配额。
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <TextField
                    label="新密钥名称"
                    placeholder="名称（如 我的笔记本）"
                    value={gatewayKeyForm.name}
                    onChange={(event) => setGatewayKeyForm({ ...gatewayKeyForm, name: event.target.value })}
                  />
                  <label className="ui-caption flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="ui-check"
                      checked={gatewayKeyForm.readOnly}
                      onChange={(event) => setGatewayKeyForm({ ...gatewayKeyForm, readOnly: event.target.checked })}
                    />
                    只读
                  </label>
                  <Button
                    type="button"
                    size="sm" variant="primary"
                    disabled={!cli || !gatewayKeyForm.name.trim()}
                    onClick={() => {
                      const args = ["gateway-key", "add", gatewayKeyForm.name.trim()];
                      if (gatewayKeyForm.readOnly) args.push("--read-only");
                      void run("新建网关密钥", args);
                    }}
                  >
                    新建密钥
                  </Button>
                </div>
                <div className="ui-action-row mt-2">
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli}
                    onClick={() => void run("网关密钥", ["gateway-key", "list"])}
                  >
                    列出密钥
                  </Button>
                </div>
                {/* UPG-MODEL-BUTTON-004：把「新建」与「轮换/删除已有密钥」分成两条带。
                    一行最多两颗按钮，破坏性动作不再紧贴新建键。 */}
                <div className="ui-action-band">
                  <span className="ui-action-label">轮换或删除密钥</span>
                  <div className="ui-action-row">
                    <TextField
                      label="密钥 ID"
                      placeholder="密钥 ID（轮换/删除用）"
                      value={gatewayKeyForm.target}
                      onChange={(event) => setGatewayKeyForm({ ...gatewayKeyForm, target: event.target.value })}
                    />
                    <Button
                      type="button"
                      size="sm" variant="ghost"
                      disabled={!cli || !gatewayKeyForm.target.trim()}
                      onClick={() => void run("轮换密钥", ["gateway-key", "rotate", gatewayKeyForm.target.trim()])}
                    >
                      轮换
                    </Button>
                    <Button
                      type="button"
                      size="sm" variant="danger"
                      disabled={!cli || !gatewayKeyForm.target.trim()}
                      onClick={() =>
                        setConfirmAction({
                          title: "删除密钥？",
                          desc: `密钥「${gatewayKeyForm.target.trim()}」删除后不可恢复。`,
                          confirmLabel: "删除",
                          action: () =>
                            void run("删除密钥", ["gateway-key", "remove", gatewayKeyForm.target.trim()]),
                        })
                      }
                    >
                      删除
                    </Button>
                  </div>
                </div>
              </div>

              <div
                role="tabpanel"
                id={`more-panel-session`}
                aria-labelledby={`more-tab-session`}
                hidden={moreTab !== "session"}
                className="mt-3"
              >
                <p className="mt-1 ui-caption">
                  看各智能体最近的会话记录；启动器命令由模型服务提供（在终端里直接运行它给出的那条），
                  只影响那一次会话，不改配置。
                </p>
                <div className="ui-action-row mt-2">
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli}
                    onClick={() => void run("最近会话", ["sessions", "--limit", "10"])}
                  >
                    查看最近会话
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli}
                    onClick={() => void run("会话（7 天）", ["sessions", "--days", "7", "--limit", "20"])}
                  >
                    近 7 天
                  </Button>
                </div>
              </div>

              <div
                role="tabpanel"
                id={`more-panel-terminal`}
                aria-labelledby={`more-tab-terminal`}
                hidden={moreTab !== "terminal"}
                className="mt-3"
              >
                <div className="ui-action-row ui-action-row--end mt-2">
                  <TextField
                    label="命令"
                    className="flex-1"
                    placeholder="providers"
                    value={termCommand}
                    onChange={(event) => setTermCommand(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void startTerminalRun();
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={!cli || !termCommand.trim()}
                    onClick={() => void startTerminalRun()}
                  >
                    运行
                  </Button>
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!runId}
                    onClick={() => {
                      if (runId) void cli?.cliKill(runId);
                      setRunId(null);
                    }}
                  >
                    取消
                  </Button>
                </div>
                {/* UPG-MODEL-DESIGN-007：与备份/恢复面板同一套终端外壳（状态头 + 复制输出 + 发丝描边地面） */}
                <TerminalRunPanel
                  className="mt-2"
                  title="命令输出"
                  status={runId ? "running" : live ? "done" : "idle"}
                  output={live}
                  height="md"
                />
                <TextField
                  label="命令输入"
                  className="mt-2"
                  placeholder="回车把这一行发给正在运行的命令"
                  value={terminalInput}
                  onChange={(event) => setTerminalInput(event.target.value)}
                  onKeyDown={async (event) => {
                    if (event.key !== "Enter" || !runId || !cli) return;
                    const text = `${terminalInput}\n`;
                    setTerminalInput("");
                    await cli.cliInput(runId, text);
                  }}
                />
              </div>

              <div
                role="tabpanel"
                id={`more-panel-proxy`}
                aria-labelledby={`more-tab-proxy`}
                hidden={moreTab !== "proxy"}
                className="mt-3"
              >
                <p className="mt-1 ui-caption">
                  和鸣自己去问模型服务时走哪条线。空着是跟着系统的环境变量走，直连是不走代理，
                  也可以指定一个地址（http:// / socks5://，只写 host:port 时当 http 用）。
                  只影响和鸣自己发出的请求，不动别的程序。
                </p>
                <div className="ui-action-row ui-action-row--end mt-2">
                  <label className="grid gap-1">
                    <span className="ui-caption">怎么走</span>
                    <select
                      className="ui-input mt-2"
                      aria-label="代理怎么走"
                      value={proxyMode}
                      disabled={!cli}
                      onChange={(event) => setProxyMode(event.target.value as ProxyMode)}
                    >
                      <option value="system">跟随系统环境变量</option>
                      <option value="direct">直连，不走代理</option>
                      <option value="custom">自己指定地址</option>
                    </select>
                  </label>
                  {proxyMode === "custom" && (
                    <TextField
                      label="代理地址"
                      hint="如 http://127.0.0.1:7890 或 socks5://127.0.0.1:1080"
                      className="min-w-64"
                      value={proxyAddress}
                      disabled={!cli}
                      onChange={(event) => setProxyAddress(event.target.value)}
                    />
                  )}
                  <Button
                    type="button"
                    size="sm" variant="ghost"
                    disabled={!cli || proxyArgs(proxyMode, proxyAddress) === null}
                    onClick={() => {
                      const args = proxyArgs(proxyMode, proxyAddress);
                      if (args) void run("设置网络代理", args, { refresh: true });
                    }}
                  >
                    保存代理设置
                  </Button>
                </div>
                <p className="mt-1 ui-caption">
                  现在：{describeProxy(proxyMode, proxyAddress)}
                  {proxyMode === "custom" && proxyProblem(proxyAddress) !== "" && (
                    <span className="text-danger">（{proxyProblem(proxyAddress)}）</span>
                  )}
                  。
                </p>
              </div>
            </section>
  );
}