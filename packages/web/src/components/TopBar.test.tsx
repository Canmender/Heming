import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TopBar } from "./TopBar.js";
import { useUiStore } from "../store/ui.js";

/**
 * 顶栏品牌位：既是回主页入口（可点、非拖拽区、有可访问名），
 * 也是与桌面标题栏同色的那一截（无可见接缝）。
 */
vi.mock("./NotificationCenter.js", () => ({
  NotificationCenter: () => <div data-testid="notification-center" />,
}));

beforeEach(() => {
  window.heming = undefined;
  useUiStore.setState({ page: "model", sidebarCollapsed: false });
});

afterEach(() => {
  cleanup();
  window.heming = undefined;
});

describe("TopBar 品牌位", () => {
  it("手写字样包在「返回主页」按钮里，且不参与桌面拖拽", () => {
    render(<TopBar onOpenSearch={vi.fn()} onOpenShortcuts={vi.fn()} />);

    const home = screen.getByRole("button", { name: "返回主页" });
    expect(home).toHaveClass("app-no-drag");
    expect(home.querySelector("svg")).not.toBeNull();
    // 桌面标题栏底色与侧栏都是 bg-subtle（--subtle），浏览器形态也一样。
    expect(screen.getByTestId("topbar")).toHaveClass("bg-subtle");
    expect(screen.getByTestId("topbar")).not.toHaveClass("bg-surface");
  });

  it("点品牌回到一问一答主画布（旧「返回主页」已折叠）", () => {
    render(<TopBar onOpenSearch={vi.fn()} onOpenShortcuts={vi.fn()} />);

    expect(useUiStore.getState().page).toBe("model");
    fireEvent.click(screen.getByRole("button", { name: "返回主页" }));
    // d.02 §4.1：按钮文案沿用，落点改成 chat
    expect(useUiStore.getState().page).toBe("chat");
  });

  it("桌面形态同样是同色底、同颗非拖拽按钮", () => {
    (window as unknown as { heming: unknown }).heming = { platform: "win32" };
    render(<TopBar onOpenSearch={vi.fn()} onOpenShortcuts={vi.fn()} />);

    const topbar = screen.getByTestId("topbar");
    expect(topbar).toHaveClass("desktop-titlebar");
    expect(topbar).toHaveClass("bg-subtle");
    expect(screen.getByRole("button", { name: "返回主页" })).toHaveClass("app-no-drag");
  });
});

describe("TopBar 侧栏开关（REQ-019）", () => {
  it("按钮切换收起状态，文案随状态翻转", () => {
    render(<TopBar onOpenSearch={vi.fn()} onOpenShortcuts={vi.fn()} />);
    const button = screen.getByRole("button", { name: "收起侧栏（Ctrl+B）" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);
    expect(screen.getByRole("button", { name: "展开侧栏（Ctrl+B）" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("Ctrl+B 切换；输入框里打字不劫持", () => {
    render(<TopBar onOpenSearch={vi.fn()} onOpenShortcuts={vi.fn()} />);
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);

    const input = document.createElement("input");
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: "b", ctrlKey: true });
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);
    input.remove();
  });
});
