import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SYSTEM_AGENT, SYSTEM_AGENT_ID } from "@heming/shared";
import { FOCUS_RING } from "../lib/a11y/focus.js";
import { setDraft } from "../lib/drafts.js";
import { startNewConversationIn } from "../lib/newConversation.js";
import { chatExamplesFor } from "../lib/onboarding.js";
import { useChatStore } from "../store/chat.js";
import { useUiStore } from "../store/ui.js";
import { ChatPage } from "./ChatPage.js";
import { ArrowUpIcon, RefreshIcon } from "./icons.js";
import { Button } from "./ui/Button.js";
import { ChatEmptyState } from "./ux/ChatEmptyState.js";

/**
 * 会话页：只剩「对话本体」。
 *
 * 导航轨删除后，会话列表搬到常驻侧栏（`Sidebar`），页面顶部那条「与 X 的会话 / 模型绑定」
 * 元信息条也去掉了——ChatPage 自己的极简顶栏本来就带智能体名与通道状态，两条叠在一起
 * 是同一件事说两遍。本页现在只负责：有选中会话就渲染对话；没有就给问候语 + 可点示例 + 就地输入栏。
 *
 * 无会话态不再要求用户先去左栏点「新对话」：输入第一句就地建会话并发送。页面自己不放
 * 「新建会话」主按钮——那个入口只有侧栏栏头一颗（见 `ConversationRail`）。
 */
export function AssistantPage() {
  const conversations = useChatStore((s) => s.conversations);
  const workspaceReady = useChatStore((s) => s.workspaceReady);
  const workspaceError = useChatStore((s) => s.workspaceError);
  const loadWorkspace = useChatStore((s) => s.loadWorkspace);
  const activeConversationId = useUiStore((s) => s.activeConversationId);
  const pageView = useUiStore((s) => s.pageView);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const examples = useMemo(() => chatExamplesFor(), []);

  // 旧导航意图（tasks / chat）已没有对应视图可切：读走即清，避免残留意图被别的页面消费。
  useEffect(() => {
    if (pageView) useUiStore.getState().consumePageView();
  }, [pageView]);

  const retryLoad = useCallback(() => {
    void loadWorkspace().catch(() => {});
  }, [loadWorkspace]);

  /**
   * 发送第一句：先建会话并选中，再把这句话交给 ChatPage 既有的发送链路。
   *
   * `startNewConversationIn` 固化了「切页 → 打开会话」的顺序；`openConversation` 会清掉
   * 旧的投递槽，所以任务投递必须在它之后写。用 `taskDraft` 这个一次性投递槽是为了复用
   * ChatPage 的 E2E/WS 发送（连接未就绪时它会先把文字放进输入区，连上再发），而不是在
   * 这里另起一套发送链路。`taskId` 传空串：这不是任务区记录，流式收尾不会去改不存在的任务。
   */
  const sendFirstMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const chat = useChatStore.getState();
      const active = chat.conversations.find((c) => c.id === useUiStore.getState().activeConversationId);
      // 落点：当前会话的工作区 → 默认（最近使用）工作区 → 未分组。
      const workspace = active?.workspace?.trim() || chat.workspaces[0]?.path || null;
      await startNewConversationIn(workspace);
      const convId = useUiStore.getState().activeConversationId;
      if (!convId) throw new Error("没有拿到新会话 id");
      setDraft(convId, text);
      useUiStore.getState().setTaskDraft({
        taskId: "",
        conversationId: convId,
        text,
        mentions: [{ agentId: SYSTEM_AGENT_ID, name: SYSTEM_AGENT.name }],
      });
      setInput("");
    } catch (err) {
      setSendError(`发送失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSending(false);
    }
  }, [input, sending]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendFirstMessage();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 中文输入法组字中的 Enter 只是确认候选，不能当发送；Shift+Enter 换行。
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendFirstMessage();
    }
  };

  const pickExample = (text: string) => {
    setInput(text);
    setSendError(null);
    inputRef.current?.focus();
  };

  /** 首载失败的提示文案：只在还没成功过时提示（成功过的后台刷新失败不提示）。 */
  const loadFailure = !workspaceReady && workspaceError ? `会话列表加载失败：${workspaceError}` : null;
  const activeConv = conversations.find((c) => c.id === activeConversationId);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-surface">
      {/* 视觉上不再有厚页头（复刻 ChatGPT / Claude 的极简对话布局）；h1 保留给读屏与设计审计。 */}
      <h1 className="sr-only">会话</h1>
      {loadFailure ? (
        <div
          role="alert"
          className="ui-alert ui-alert-danger mx-3 mt-3 flex flex-wrap items-center gap-2"
        >
          <span className="min-w-0 flex-1">{loadFailure}</span>
          <Button
            type="button"
            size="md"
            variant="ghost"
            leadingIcon={<RefreshIcon width={14} height={14} />}
            onClick={retryLoad}
          >
            重试
          </Button>
        </div>
      ) : null}
      {activeConv ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <ChatPage />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 justify-center overflow-y-auto px-6 py-8">
          <div className="ui-chat-col">
            <ChatEmptyState examples={examples} onPick={pickExample} />
            {/* UPG-CHAT-DESIGN-003：空状态输入框与会话页的 composer 用同一个壳
                （20px 圆角 + 发丝描边 + 同一列宽），发出第一句时不横跳也不换形。 */}
            <form onSubmit={onSubmit} className="ui-composer-shell p-2">
              <label htmlFor="assistant-instant-input" className="sr-only">
                输入第一条消息
              </label>
              <textarea
                id="assistant-instant-input"
                ref={inputRef}
                value={input}
                rows={2}
                placeholder="输入第一句话，回车即开始对话…"
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
                className={`w-full resize-none bg-transparent px-2 py-1 text-ui-body leading-6 text-ink outline-hidden placeholder:text-muted ${FOCUS_RING}`}
              />
              <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
                <span className="text-ui-sm text-muted">发出第一句即自动新建会话</span>
                {/* UPG-CHAT-MOTION-005：异步提交必须把 busy 传给 Button，
                    这样按钮内是转圈而不是「变灰但看不出在干嘛」，宽度也不会跳。
                    UPG-CHAT-BUTTON-007：这里与会话页的圆形发送键对齐（40×40，粗指针 44），
                    首句发出去切到会话页时 CTA 不换形。 */}
                <button
                  type="submit"
                  aria-label="发送"
                  disabled={!input.trim() || sending}
                  className={`ui-composer-btn ui-composer-send inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10 ${FOCUS_RING}`}
                >
                  {sending ? (
                    <span className="ui-spin" aria-hidden="true" />
                  ) : (
                    <ArrowUpIcon width={16} height={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </form>
            {sendError ? (
              <p role="alert" className="ui-alert ui-alert-danger ui-enter-pop ui-drop-enter mt-2">
                {sendError}
              </p>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
