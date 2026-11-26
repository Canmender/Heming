/**
 * 「模型网关」浮窗：把多个来源合成为一条可用链路。
 *
 * 这里不重写模型管理逻辑——来源、账号、额度的读取与派生都在 `hooks/model/*`
 * 里（模型页与浮窗用同一份），浮窗只挑几块只读摘要来展示：
 * 复合网关说明、来源与账号计数、额度（复用 `MergedQuotaStrip` / `QuotaCards`）。
 * 要动配置就点「打开完整模型页」，那边有全套表单。
 */
import { useEffect } from "react";

import { useLlmStore } from "../../../store/llm.js";
import { useBlueprintStore } from "../../../store/blueprint.js";
import { useProviders } from "../../../hooks/model/useProviders.js";
import { useQuotaUsage } from "../../../hooks/model/useQuotaUsage.js";
import { MergedQuotaStrip } from "../../model/MergedQuotaStrip.js";
import { QuotaCards } from "../../model/QuotaCards.js";
import { ModalFrame } from "./ModalFrame.js";

export interface ModelGatewayModalProps {
  onClose: () => void;
  /** 外壳提供的「完整模型页」入口；缺省退回 `useUiStore.setPage("model")`。 */
  onOpenModelPage?: () => void;
}

export function ModelGatewayModal({ onClose, onOpenModelPage }: ModelGatewayModalProps) {
  const chooseProviders = useProviders();
  const { providers, accounts, pluginProviders, loadProviders, loadAccounts, loadPlugins } = chooseProviders;
  const quota = useQuotaUsage({ accounts, providers });
  const { mergedAccounts, keyQuotas, now, loadQuotas, loadHistory } = quota;
  const catalogModels = useLlmStore((state) => state.models);

  useEffect(() => {
    // 首屏先画缓存，再读真数据；两拨互不等待。
    void loadProviders();
    void loadAccounts();
    void loadPlugins();
    void loadQuotas();
    void loadHistory(7);
  }, [loadProviders, loadAccounts, loadPlugins, loadQuotas, loadHistory]);

  const openModelPage = () => {
    if (onOpenModelPage) {
      onOpenModelPage();
    } else {
      useBlueprintStore.getState().openOverlay("model");
    }
    onClose();
  };

  const hasQuota = mergedAccounts.length > 0 || keyQuotas.length > 0;

  return (
    <ModalFrame
      eyebrow="模型"
      title="模型网关"
      size="wide"
      onClose={onClose}
    >
      <section className="vm-section" aria-labelledby="vm-gateway-heading">
        <div className="vm-section__head">
          <h3 id="vm-gateway-heading" className="vm-section__title">
            复合网关
          </h3>
        </div>
        <div className="vm-summary" aria-label="网关概况">
          <div className="vm-summary__item">
            <div className="vm-summary__label">来源</div>
            <div className="vm-summary__value">{providers.length}</div>
          </div>
          <div className="vm-summary__item">
            <div className="vm-summary__label">订阅账号</div>
            <div className="vm-summary__value">{accounts.length}</div>
          </div>
          <div className="vm-summary__item">
            <div className="vm-summary__label">可用模型</div>
            <div className="vm-summary__value">{catalogModels.length}</div>
          </div>
          <div className="vm-summary__item">
            <div className="vm-summary__label">接入组件</div>
            <div className="vm-summary__value">{pluginProviders.size}</div>
          </div>
        </div>
      </section>

      <section className="vm-section" aria-labelledby="vm-sources-heading">
        <div className="vm-section__head">
          <h3 id="vm-sources-heading" className="vm-section__title">
            来源
          </h3>
        </div>
        {providers.length === 0 ? (
          <p className="vm-empty">还没接来源。打开完整模型页，在「来源」里加第一个。</p>
        ) : (
          <ul className="vm-list" aria-label="来源列表">
            {providers.map((provider) => (
              <li key={provider.id} className="vm-row">
                <span className="vm-row__main">
                  <span className="vm-name">{provider.id}</span>
                  <span className="vm-meta">
                    {provider.host || "本机"}
                    {provider.off ? " · 已停用" : ""}
                    {provider.fallback.length > 0 ? ` · 降级到 ${provider.fallback.join(" → ")}` : ""}
                  </span>
                </span>
                <span className="vm-meta">
                  {typeof provider.models === "number" ? `${provider.models} 个模型` : "模型数未知"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="vm-section" aria-labelledby="vm-quota-heading">
        <div className="vm-section__head">
          <h3 id="vm-quota-heading" className="vm-section__title">
            额度
          </h3>
        </div>
        {hasQuota ? (
          <>
            <MergedQuotaStrip groups={mergedAccounts} now={now} />
            <QuotaCards cards={keyQuotas} now={now} />
          </>
        ) : (
          <p className="vm-empty">还没有可读的额度读数。稍等一会儿再打开。</p>
        )}
      </section>

      <div className="vm-foot">
        <button type="button" className="vm-btn" onClick={onClose}>
          关闭
        </button>
        <button type="button" className="vm-btn vm-btn--primary" onClick={openModelPage}>
          打开完整模型页
        </button>
      </div>
    </ModalFrame>
  );
}
