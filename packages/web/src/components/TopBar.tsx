import { useEffect } from "react";
import { FOCUS_RING_TIGHT } from "../lib/a11y/focus.js";
import { useUiStore } from "../store/ui.js";
import { IconButton } from "./ui/IconButton.js";
import { DynamicIslandHost } from "./island/DynamicIslandHost.js";
import { KeyboardIcon, MenuIcon, SearchIcon } from "./icons.js";
import { NotificationCenter } from "./NotificationCenter.js";
import { Wordmark } from "./Wordmark.js";

/**
 * 顶栏（d.147.4.86 起是唯一常驻的全局控件条；d.147.4.88 再瘦一圈）。
 *
 * 现在只留三件事：品牌（手写标志，点击回主页）、命令面板与快捷键帮助、通知中心。
 * 页面菜单在 d.147.4.89 退场——导航搬回常驻侧栏（插件/团队/模型/知识库/插件页）
 * 之后，顶栏再排一次同样的页面名只会让入口分叉。原来挂在这里的按钮各自回归属：
 * - 「会话进度」→ 会话页 header（Codex 式：面板开关挨着它要开的那个面板）；
 * - 账户头像 → 会话栏左下角（见 `AccountMenu`）。
 *
 * 顶栏越薄，内容越像内容：这是本轮「最大化简化」的落点。
 */
export function TopBar({
  onOpenSearch,
  onOpenShortcuts,
}: {
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
}) {
  /**
   * 桌面端顶栏复用 `.desktop-titlebar`（拖拽区 + 让开右侧窗口控件），
   * 浏览器端没有窗口壳，就退化成一条普通 h-10 顶栏——两种形态结构一致，
   * 只是类名不同（测试与设计审计都按 `[data-testid="topbar"]` 定位）。
   */
  const isDesktop = typeof window !== "undefined" && !!window.heming;

  /**
   * REQ-019：Ctrl/⌘+B 收起/展开常驻左栏。
   *
   * 监听放在顶栏而不是 App：顶栏常驻所有页面，离开任一面不会漏监听；App.tsx 不在
   * 本轮改动范围。输入中打字时让位（与 Alt+数字快捷键同一口径），避免把浏览器
   * 的粗体快捷键从编辑框里抢走。
   */
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== "b") return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable='true']")
      )
        return;
      event.preventDefault();
      useUiStore.getState().toggleSidebarCollapsed();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header
      data-testid="topbar"
      aria-label="顶栏"
      className={
        isDesktop
          ? "desktop-titlebar relative z-30 flex shrink-0 items-center border-b border-line-soft bg-subtle"
          : "relative z-30 flex h-10 shrink-0 items-center border-b border-line-soft bg-subtle px-3"
      }
    >
      <div
        className={
          isDesktop
            ? "flex h-full w-full items-center gap-2 px-3"
            : "flex w-full min-w-0 items-center gap-2"
        }
      >
        {/* 品牌位兼作回主页入口：整块退出桌面拖拽区，否则 `-webkit-app-region: drag`
            会吞掉点击（同右侧动作区的做法）。用产品的手写字样，不再排一行「和鸣」正文。
            底色调到与桌面标题栏 / 会话栏同色（light 下都是 `--subtle`），消掉接缝。 */}
        <button
          type="button"
          aria-label="返回主页"
          title="返回主页"
          onClick={() => useUiStore.getState().setPage("home")}
          className={`app-no-drag flex shrink-0 items-center rounded-md ${FOCUS_RING_TIGHT}`}
        >
          <Wordmark width={78} className="text-ink" />
        </button>

        {/* 灵动岛：绝对定位在标题栏正中，不参与左右两组的 flex 分配，
            所以 Wordmark 与 topbar-actions 的位置和宽度都不受影响。 */}
        <DynamicIslandHost />

        {/* 3.0：顶栏动作区默认 75% 不抢视线，hover/focus 才升到 100%；
          键盘用户靠 focus-within 亮起，不是只服务鼠标。 */}
      <div
        data-testid="topbar-actions"
        className="app-no-drag ml-auto flex items-center gap-1 opacity-75 transition-opacity duration-fast hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none"
      >
          {/* REQ-019：侧栏宽度开关。图标用菜单（不是浏览器常见的粗体 B），
              文案随状态翻转，读屏与 title 都能说清当前是收起还是展开。 */}
          <IconButton
            label={sidebarCollapsed ? "展开侧栏（Ctrl+B）" : "收起侧栏（Ctrl+B）"}
            aria-pressed={sidebarCollapsed}
            icon={<MenuIcon width={16} height={16} />}
            onClick={toggleSidebarCollapsed}
          />
          <IconButton
            label="打开命令面板"
            icon={<SearchIcon width={16} height={16} />}
            onClick={onOpenSearch}
          />
          <IconButton
            label="快捷键帮助"
            icon={<KeyboardIcon width={16} height={16} />}
            onClick={onOpenShortcuts}
          />
          {/* 通知中心自带触发按钮（aria-label「通知中心」）与浮层，直接复用。 */}
          <NotificationCenter />
        </div>
      </div>
    </header>
  );
}
