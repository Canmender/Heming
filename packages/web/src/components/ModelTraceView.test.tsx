import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ModelTraceView } from "./ModelTraceView.js";
import { useLlmStore, DEFAULT_GATEWAY } from "../store/llm.js";

/** 实时链路节点图（d.104）：节点/连线/状态色/筛选/详情/空态。 */

const snapshot = {
  seq: 5,
  now: "2026-11-08T02:00:00Z",
  routes: [
    {
      id: 1,
      seq: 5,
      time: "2026-11-08T02:00:00Z",
      agent: "claude",
      model: "deepseek/deepseek-chat",
      provider: "deepseek",
      order: [
        { id: "k1", provider: "deepseek", name: "DeepSeek", who: "工作号", kind: "key", model: "deepseek-chat" },
      ],
      tries: [{ id: "k1", done: true, status: 200, ms: 900 }],
      done: true,
      status: 200,
      ms: 1200,
      tokens: 320,
    },
    {
      id: 2,
      seq: 6,
      time: "2026-11-08T02:00:03Z",
      agent: "codex",
      model: "gpt-4o",
      provider: "openai",
      order: [
        { id: "a2", provider: "openai", name: "OpenAI", who: "备用号", kind: "account", model: "gpt-4o" },
      ],
      tries: [{ id: "a2", done: false }],
      done: false,
    },
  ],
};

/** jsdom 的 matchMedia 默认不匹配任何媒体查询，这里按需返回指定查询结果。 */
function mockMatchMedia(mobile = false, reduced = false) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width") ? mobile : query.includes("prefers-reduced-motion") ? reduced : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function mockFetch(body: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" },
        }),
    ),
  );
}

beforeEach(() => {
  useLlmStore.setState({ gateway: { ...DEFAULT_GATEWAY, source: "desktop" } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ModelTraceView", () => {
  it("画出客户端/账号节点与状态色；进行中的连线有流动效果", async () => {
    mockFetch(snapshot);
    render(<ModelTraceView />);
    expect(await screen.findByRole("img", { name: "路由节点图" })).toBeInTheDocument();
    expect(screen.getByText(/模型服务正在做的决定/)).toBeInTheDocument();
    expect(screen.getAllByText("claude").length).toBeGreaterThan(0);
    expect(screen.getAllByText("工作号").length).toBeGreaterThan(0);
    // 进行中的连线带 rta-flow；完成的没有
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).not.toBeNull();
    expect(screen.getByTestId("trace-edge-1").querySelector(".rta-flow")).toBeNull();
    // 最近请求记录
    expect(screen.getByText("最近请求是怎么走的")).toBeInTheDocument();
    // 统计大数字
    expect(screen.getByText("请求")).toBeInTheDocument();
    expect(screen.getByText("改道")).toBeInTheDocument();
  });

  it("点最近请求打开详情；关闭收回", async () => {
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    fireEvent.click(screen.getByText(/由 工作号 回答/));
    expect(screen.getByText("请求详情")).toBeInTheDocument();
    expect(screen.getByText(/落点：工作号/)).toBeInTheDocument();
    expect(screen.getByText(/token：320/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(screen.queryByText("请求详情")).not.toBeInTheDocument();
  });

  it("按状态筛选：只看进行中，再切回全部", async () => {
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    fireEvent.click(screen.getByRole("button", { name: "进行中" }));
    expect(screen.getByTestId("trace-edge-2")).toBeInTheDocument();
    expect(screen.queryByTestId("trace-edge-1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "全部" }));
    expect(screen.getByTestId("trace-edge-1")).toBeInTheDocument();
  });

  it("换过账号的请求：详情里说清「试过谁、为什么没成」", async () => {
    mockFetch({
      seq: 9,
      now: "2026-11-08T02:00:09Z",
      routes: [
        {
          id: 9,
          seq: 9,
          time: "2026-11-08T02:00:09Z",
          agent: "claude",
          model: "gpt-4o",
          provider: "openai",
          order: [
            { id: "a1", provider: "openai", name: "OpenAI", who: "主号", kind: "account", model: "gpt-4o" },
            { id: "a2", provider: "openai", name: "OpenAI", who: "备用号", kind: "account", model: "gpt-4o" },
          ],
          tries: [
            { id: "a1", done: true, status: 429, fail: "额度用完", error: "insufficient_quota" },
            { id: "a2", done: true, status: 200, ttft: 320, ms: 1400 },
          ],
          done: true,
          status: 200,
          ms: 1800,
        },
      ],
    });
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    const rowButtons = screen.getAllByRole("button", { name: /由 备用号 回答/ });
    fireEvent.click(rowButtons[rowButtons.length - 1]!);
    expect(screen.getByText("试过谁、为什么没成")).toBeInTheDocument();
    expect(screen.getByText("主号：没成 —— 额度用完（insufficient_quota）")).toBeInTheDocument();
    expect(screen.getByText("备用号：答上了（首字 320ms，共 1400ms）")).toBeInTheDocument();
  });

  it("没有请求时给引导，不伪造节点", async () => {
    mockFetch({ seq: 0, now: "2026-11-08T02:00:00Z", routes: [] });
    render(<ModelTraceView />);
    expect(await screen.findByText("还没有请求经过")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "路由节点图" })).toBeNull();
  });

  it("读不到路由记录：显示错误而不是空图", async () => {
    mockFetch({ error: "no" }, 403);
    render(<ModelTraceView />);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/HTTP 403/));
  });
});

describe("ModelTraceView · 循环动效暂停盘（UPG-MODEL-MOTION-001）", () => {
  it("暂停/继续按钮是带 aria-pressed 的 32px 暂停盘，不是文字按钮", async () => {
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    const btn = screen.getByRole("button", { name: "暂停实时动画" });
    expect(btn).toHaveClass("ui-pause");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    const resume = screen.getByRole("button", { name: "继续实时动画" });
    expect(resume).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/已暂停/)).toBeInTheDocument();
  });

  it("点暂停后流光/呼吸点/沿路径运动全部停下，再点恢复", async () => {
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    // 初始：进行中连线带流光与 SMIL 动画
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).not.toBeNull();
    expect(screen.getByTestId("trace-edge-2").querySelector("animateMotion")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "暂停实时动画" }));
    // 暂停：所有循环类移除
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).toBeNull();
    expect(screen.getByTestId("trace-edge-2").querySelector("animateMotion")).toBeNull();
    expect(document.querySelectorAll(".rta-live-dot").length).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "继续实时动画" }));
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).not.toBeNull();
    expect(screen.getByTestId("trace-edge-2").querySelector("animateMotion")).not.toBeNull();
  });

  it("小屏（<640px）自动冻结循环动效，给出小屏提示", async () => {
    mockMatchMedia(true, false);
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).toBeNull();
    expect(screen.getByTestId("trace-edge-2").querySelector("animateMotion")).toBeNull();
    expect(screen.getByText(/小屏已冻结动画/)).toBeInTheDocument();
  });

  it("系统减少动效时同样冻结循环，但轮询状态文案不变", async () => {
    mockMatchMedia(false, true);
    mockFetch(snapshot);
    render(<ModelTraceView />);
    await screen.findByRole("img", { name: "路由节点图" });
    expect(screen.getByTestId("trace-edge-2").querySelector(".rta-flow")).toBeNull();
    expect(screen.getByTestId("trace-edge-2").querySelector("animateMotion")).toBeNull();
  });
});
