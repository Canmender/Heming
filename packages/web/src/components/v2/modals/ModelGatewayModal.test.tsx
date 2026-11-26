/**
 * 模型网关浮窗：用拆出来的模型域 hooks 驱动，复用额度面板，自己不重写模型管理逻辑。
 * 这里把 hooks 全部换成桩，顺便验证浮窗只渲染不擅自发网络请求。
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

vi.mock("../../../hooks/model/useProviders.js", () => ({ useProviders: vi.fn() }));
vi.mock("../../../hooks/model/useQuotaUsage.js", () => ({ useQuotaUsage: vi.fn() }));

import { useProviders } from "../../../hooks/model/useProviders.js";
import { useQuotaUsage } from "../../../hooks/model/useQuotaUsage.js";
import { useBlueprintStore } from "../../../store/blueprint.js";
import { ModelGatewayModal } from "./ModelGatewayModal.js";

const provider = {
  id: "deepseek",
  kind: "api",
  host: "api.deepseek.com",
  models: 5,
  fallback: ["backup/model"],
  off: false,
  usedBy: [],
  raw: "",
};

const disabledProvider = {
  id: "old-box",
  kind: "local",
  host: "",
  models: null,
  fallback: [],
  off: true,
  usedBy: [],
  raw: "",
};

const mergedAgent = {
  agent: "claude",
  label: "本机订阅",
  accounts: 2,
  windows: [
    {
      name: "week",
      accounts: 2,
      unknown: 0,
      left: 62,
      tone: "ok",
      text: "平均剩 62%",
      detail: "",
      resetsAt: null,
    },
  ],
};

function mockHooks(overrides?: {
  mergedAccounts?: unknown[];
  keyQuotas?: unknown[];
  providers?: unknown[];
}) {
  (useProviders as Mock).mockReturnValue({
    providers: overrides?.providers ?? [provider],
    accounts: [{}],
    pluginProviders: new Map([["plugin-a", {}]]),
    loadProviders: vi.fn(),
    loadAccounts: vi.fn(),
    loadPlugins: vi.fn(),
  });
  (useQuotaUsage as Mock).mockReturnValue({
    mergedAccounts: overrides?.mergedAccounts ?? [mergedAgent],
    keyQuotas: overrides?.keyQuotas ?? [],
    now: Date.now(),
    loadQuotas: vi.fn(),
    loadHistory: vi.fn(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockHooks();
});

afterEach(() => {
  useBlueprintStore.setState({ overlay: null, modal: null });
});

describe("ModelGatewayModal", () => {
  it("直接渲染用量概况与复用来的额度面板（账号合计）", () => {
    render(<ModelGatewayModal onClose={() => {}} />);

    expect(screen.getByRole("heading", { name: "复合网关" })).toBeInTheDocument();
    expect(screen.getByLabelText("网关概况")).toBeInTheDocument();

    const quotaList = screen.getByRole("list", { name: "账号合计" });
    expect(quotaList).toBeInTheDocument();
    expect(screen.getAllByText("本机订阅").length).toBeGreaterThan(0);
  });

  it("来源列表标出降级链、停用状态与未知模型数", () => {
    mockHooks({ providers: [provider, disabledProvider] });
    render(<ModelGatewayModal onClose={() => {}} />);

    const sources = screen.getByRole("list", { name: "来源列表" });
    expect(screen.getByText("deepseek")).toBeInTheDocument();
    expect(screen.getByText(/降级到 backup\/model/)).toBeInTheDocument();
    expect(screen.getByText(/已停用/)).toBeInTheDocument();
    expect(screen.getByText("模型数未知")).toBeInTheDocument();
    expect(sources).toBeInTheDocument();
  });

  it("额度为空的来源给一句中文空态", () => {
    mockHooks({ mergedAccounts: [], keyQuotas: [] });
    render(<ModelGatewayModal onClose={() => {}} />);
    expect(screen.getByText(/还没有可读的额度读数/)).toBeInTheDocument();
  });

  it("只读渲染，不擅自请求网络", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<ModelGatewayModal onClose={() => {}} />);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("挂载时通过 hooks 触发各来源的读取，而不是自己发请求", () => {
    const loadProviders = vi.fn();
    (useProviders as Mock).mockReturnValue({
      providers: [provider],
      accounts: [],
      pluginProviders: new Map(),
      loadProviders,
      loadAccounts: vi.fn(),
      loadPlugins: vi.fn(),
    });
    render(<ModelGatewayModal onClose={() => {}} />);
    expect(loadProviders).toHaveBeenCalled();
  });

  it("点「打开完整模型页」先交回外壳，再关掉浮窗", () => {
    const onClose = vi.fn();
    const onOpenModelPage = vi.fn();
    render(<ModelGatewayModal onClose={onClose} onOpenModelPage={onOpenModelPage} />);

    fireEvent.click(screen.getByRole("button", { name: "打开完整模型页" }));
    expect(onOpenModelPage).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("外壳没给入口时打开完整模型浮层，不报错", () => {
    const onClose = vi.fn();
    render(<ModelGatewayModal onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "打开完整模型页" }));
    expect(useBlueprintStore.getState().overlay).toBe("model");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("点「关闭」只关浮窗", () => {
    const onClose = vi.fn();
    render(<ModelGatewayModal onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
