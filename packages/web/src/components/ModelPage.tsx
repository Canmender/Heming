import { PageShell } from "./layout/PageShell.js";
import { PageTabs } from "./layout/PageTabs.js";
import { AlertIcon, CheckIcon, RefreshIcon } from "./icons.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { Button } from "./ui/Button.js";
import { useModelPage } from "./model/useModelPage.js";
import { SourceSetupPanel } from "./model/SourceSetupPanel.js";
import { RunPanel } from "./model/RunPanel.js";
import { TABS, type TabKey } from "./model/modelPageBits.js";

/**
 * 模型页（d.104，d.357 收成两个分区）：加来源 → 选模型 → 看它怎么跑。
 *
 * 设计参考（magpie 的路由/供应商页，以及与用户几轮反馈）：
 * - 只保留两个大分区：来源（模型从哪来）/ 运行（模型怎么跑）；其余能力都折进这两处；
 * - 加来源用卡片：订阅点一下去登录，厂商点一下只填一个 Key；
 * - 模型与账号用行卡片（头像 + 名称 + 说明 + 状态），比表格更像「在选东西」；
 * - 不出现服务状态、地址、端口与启停按钮；也不出现第三方产品名；
 * - 动效克制：卡片 200ms 抬起、分区切换 300ms 淡入，尊重「减少动态效果」。
 */

// REQ-024: the 4,443-line page is now a thin shell; state/handlers live in
// model/useModelPage.ts and the four big view blocks in model/*Panel.tsx.
export function ModelPage() {
  const model = useModelPage();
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
    <PageShell
      title="模型"
      subtitle="所有模型在一个地方：在「来源」里加，在「运行」里看它怎么跑。"
      width="wideFull"
      actions={
        <Button
          type="button"
          size="md" variant="ghost"
          onClick={async () => {
            setBusy("refresh");
            try {
              await reloadAll();
            } finally {
              setBusy(null);
            }
          }}
          busy={busy === "refresh"}
          disabled={busy === "refresh"}
          title="来源、订阅账号、其余额度、额度走向、插件与设置都按现在的情况重读一遍"
        >
          <RefreshIcon width={14} height={14} />
          {busy === "refresh" ? "重读中…" : "重读全部"}
        </Button>
      }
      // 一级页签走 PageShell.tabs + PageTabs（下划线式，与插件页、团队页同一套结构与位置）。
      // 位置由 PageShell 统一给（紧贴页头、与页头同左基线），页面不再自己摆。
      tabs={
        <PageTabs
          label="模型页分区"
          idPrefix="model"
          // 浏览器端没有 CLI 时「来源」进不去，页签与图标一起隐藏（不然点进去是空页）。
          items={TABS.filter((item) => cli !== null || item.key !== "sources")}
          active={tab}
          onChange={(key) => setTab(key as TabKey)}
        />
      }
    >
      {!cli && (
        <div role="status" className="ui-alert ui-alert-info mb-4">
          <AlertIcon width={14} height={14} className="mt-0.5 shrink-0" />
          {/* 12px 文本要求 ≥4.5:1，原先 --muted 在 --subtle 底上只有 4.02；这里用 --body 提到达标。 */}
          <span className="text-body">
            浏览器端只能查看可用模型。添加来源、登录账号与路由维护请打开和鸣桌面端——模型能力运行在你的电脑上。
          </span>
        </div>
      )}

      {/* 提示条放在分区之外：页头的「重读全部」、签到底部的开关都会写它，
          只在「来源」里显示会让在别的分区操作的人什么都看不到。 */}
      {notice && (
        <div
          role="status"
          className={`ui-alert ${notice.failed ? "ui-alert-danger" : "ui-alert-success"} ui-panel-enter mb-4 items-center justify-between`}
        >
          <span className="flex items-center gap-2 text-ui-sm">
            {notice.failed ? (
              <AlertIcon width={14} height={14} className="shrink-0" />
            ) : (
              <CheckIcon width={14} height={14} className="shrink-0" />
            )}
            {notice.text}
          </span>
          <Button type="button" size="sm" variant="ghost" onClick={() => setNoticeState(null)}>
            关闭
          </Button>
        </div>
      )}

      {/* 页签面板：id / aria-labelledby 与 PageTabs 的 `model-*` 约定对齐（tab↔panel 双向可达）。
          UPG-MODEL-MOTION-004：去掉 key={tab} + 300ms rta-enter 的整树卸载/重挂，
          切换连续性改由 PageTabs 的 FLIP 下划线指示条承担；面板容器保持挂载。 */}
      <div
        role="tabpanel"
        id={`model-${tab}-panel`}
        aria-labelledby={`model-${tab}-tab`}
      >

        {/* ── 来源 ───────────────────────────────────────────── */}
        {tab === "sources" && <SourceSetupPanel model={model} />}
        {tab === "run" && <RunPanel model={model} />}
      </div>

      {confirmAction && (
        <ConfirmDialog
          title={confirmAction.title}
          onCancel={() => setConfirmAction(null)}
          footer={
            <>
              <Button
                type="button"
                size="md" variant="ghost" className="text-muted"
                onClick={() => setConfirmAction(null)}
              >
                取消
              </Button>
              <Button
                type="button"
                size="md" variant={confirmAction.tone === "primary" ? "primary" : "danger"}
                onClick={() => {
                  const pending = confirmAction;
                  setConfirmAction(null);
                  pending.action();
                }}
              >
                {confirmAction.confirmLabel}
              </Button>
            </>
          }
        >
          <p className="ui-body-sm text-muted">{confirmAction.desc}</p>
        </ConfirmDialog>
      )}

      {output && (
        <div
          role={output.ok ? "status" : "alert"}
          className={`ui-panel-enter mt-4 block ${output.ok ? "ui-alert ui-alert-info" : "ui-alert ui-alert-danger"}`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-ui-sm font-semibold">
              {output.ok ? (
                <CheckIcon width={14} height={14} className="shrink-0" />
              ) : (
                <AlertIcon width={14} height={14} className="shrink-0" />
              )}
              {output.title}
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOutput(null)}>
              关闭
            </Button>
          </div>
          <pre className="mt-1 max-h-64 w-full overflow-auto whitespace-pre-wrap text-ui-sm">{output.text}</pre>
        </div>
      )}
    </PageShell>
  );
}

/* 统计卡已抽到 ui/Stat.tsx（d.138）：此前这里的数字是 26px/p-4，首页同名卡片是
   20px/p-3，同一套「数字卡」两个页面不一样大。 */
