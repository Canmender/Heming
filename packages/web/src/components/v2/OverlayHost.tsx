/**
 * 三块大浮层：脉络（知识库）、插件、和鸣会话。
 *
 * v2 没有主导航，这几处不再是「页面」，而是从团队指挥舱或桌边对话板挂载的整块浮层：
 * 内容仍是各自既有的组件（原样复用，不重写），外面套一层纸卡与统一的键盘约定——
 * 打开即聚焦、Esc 关闭、Tab 在卡内循环、关闭后焦点回到原处。
 */
import { Suspense, lazy, useCallback, useEffect, useRef } from "react";
import { SYSTEM_AGENT_ID } from "@heming/shared";
import { useBlueprintStore } from "../../store/blueprint.js";
import { useChatStore } from "../../store/chat.js";
import { useUiStore } from "../../store/ui.js";
import "../../styles/v2-shell.css";

const KnowledgePage = lazy(() =>
  import("../knowledge/KnowledgePage.js").then((module) => ({ default: module.KnowledgePage })),
);
const PluginsPage = lazy(() =>
  import("../PluginsPage.js").then((module) => ({ default: module.PluginsPage })),
);
const ConversationSurface = lazy(() =>
  import("../chat/ConversationSurface.js").then((module) => ({
    default: module.ConversationSurface,
  })),
);
const ModelPage = lazy(() =>
  import("../ModelPage.js").then((module) => ({ default: module.ModelPage })),
);

const FOCUSABLE =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

const OVERLAY_COPY = {
  knowledge: { eyebrow: "脉络", title: "团队活记忆与工艺库" },
  plugins: { eyebrow: "插件", title: "能力与外部接入" },
  conversation: { eyebrow: "会话", title: "和鸣会话" },
  model: { eyebrow: "模型", title: "模型网关" },
} as const;

export function OverlayHost() {
  const overlay = useBlueprintStore((state) => state.overlay);
  const closeOverlay = useBlueprintStore((state) => state.closeOverlay);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<Element | null>(null);

  /**
   * 会话浮层落在一段真实会话上：桌上还没有选中会话时，先跟内置助手开一段。
   * 失败就安静留白——浮层里还有「重试」与新建入口，不在这里报错打断。
   */
  useEffect(() => {
    if (overlay !== "conversation") return;
    if (useUiStore.getState().activeConversationId) return;
    let cancelled = false;
    void useChatStore
      .getState()
      .openAgent(SYSTEM_AGENT_ID)
      .then((id) => {
        if (!cancelled && !useUiStore.getState().activeConversationId) {
          useUiStore.getState().focusConversation(id);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [overlay]);

  useEffect(() => {
    if (overlay === null) return;
    restoreRef.current = document.activeElement;
    const frame = window.requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      const restore = restoreRef.current;
      if (restore instanceof HTMLElement) restore.focus();
    };
  }, [overlay]);


  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlay();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (panel === null) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [closeOverlay],
  );

  if (overlay === null) return null;
  const copy = OVERLAY_COPY[overlay];
  const wide = overlay === "conversation" || overlay === "model";

  return (
    <div className="v2-overlay-layer" data-testid={`${overlay}-overlay`}>
      <div className="v2-overlay-veil" aria-hidden="true" onClick={closeOverlay} />
      <div
        ref={panelRef}
        className={wide ? "v2-overlay-panel v2-overlay-panel--wide" : "v2-overlay-panel"}
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        onKeyDown={onKeyDown}
      >
        <header className="v2-overlay-head">
          <div>
            <span className="v2-eyebrow">{copy.eyebrow}</span>
            <h2 className="v2-overlay-title">{copy.title}</h2>
          </div>
          <button
            type="button"
            className="v2-overlay-close"
            onClick={closeOverlay}
            aria-label={`收起${copy.eyebrow}`}
          >
            收起
          </button>
        </header>
        <div className={wide ? "v2-overlay-body v2-overlay-body--conversation" : "v2-overlay-body"}>
          <Suspense fallback={<p className="v2-overlay-loading">正在翻开这一页…</p>}>
            {overlay === "knowledge" ? (
              <KnowledgePage />
            ) : overlay === "plugins" ? (
              <PluginsPage />
            ) : overlay === "model" ? (
              <ModelPage />
            ) : (
              <ConversationSurface />
            )}
          </Suspense>
        </div>
      </div>
    </div>
  );
}
