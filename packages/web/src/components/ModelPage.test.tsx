import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ModelPage } from "./ModelPage.js";
import { useLlmStore, DEFAULT_GATEWAY, type LlmProfile } from "../store/llm.js";
import { DOMESTIC_AGENTS } from "../lib/magpieDomestic.js";

/**
 * 模型页（d.103）：加来源 → 看模型，五个分区。
 *
 * 页面只负责「把该调的调对、把结果说清楚」；来源/账号/路由的语义由模型服务负责，
 * 不在前端重复验证。
 */

type CliCall = string[];
type CliReply = { ok: boolean; stdout: string; stderr: string };
function installBridge(
  overrides: Record<string, unknown> = {},
  // 值可以是固定回复，也可以是函数：需要在同一条命令上模拟「第二次读到的和第一次不同」时用它。
  replies: Record<string, CliReply | (() => CliReply)> = {},
) {
  const calls: CliCall[] = [];
  const listeners: ((event: Record<string, unknown>) => void)[] = [];
  const cli = vi.fn(async (args: string[]) => {
    calls.push(args);
    const reply = replies[args.join(" ")];
    if (reply) return typeof reply === "function" ? reply() : reply;
    // `settings get` 打的是 JSON：没设置过的键回 `""`，别让它变成 "ok"。
    if (args[0] === "settings" && args[1] === "get") {
      return { ok: true, stdout: '""', stderr: "" };
    }
    if (args[0] === "providers") {
      return {
        ok: true,
        stdout: "  mock custom  mock  127.0.0.1:39001  ● •••••••  1 models  ",
        stderr: "",
      };
    }
    if (args[0] === "ls") {
      return {
        ok: true,
        stdout:
          "  Claude Code       —  ·  effort —                         ~/.claude/settings.json\n" +
          "  Codex             space-bunny  ·  effort high            ~/.codex/config.toml\n",
        stderr: "",
      };
    }
    if (args[0] === "accounts") {
      return {
        ok: true,
        // 与内核 `accounts --json` 的真实字段一致：额度在 windows 里，没有 allowance
        stdout: JSON.stringify([
          {
            agent: "claude",
            user: "work@example.com",
            alias: "工作号",
            plan: "Max",
            active: true,
            on: true,
            windows: [{ name: "5 hours", used: 82, remaining: 18, display: "82% used" }],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      };
    }
    return { ok: true, stdout: "ok", stderr: "" };
  });
  const bridge = {
    status: vi.fn(async () => ({ available: true, running: true, version: "test", port: 3425 })),
    start: vi.fn(),
    stop: vi.fn(),
    gateway: vi.fn(),
    cli,
    cliStart: vi.fn(async (args: string[]) => {
      calls.push(args);
      return { ok: true };
    }),
    cliBegin: vi.fn(async (args: string[]) => {
      calls.push(args);
      return { ok: true, runId: "cli-1" };
    }),
    backupInfo: vi.fn(async () => ({
      dir: "D:/backups",
      files: [
        { name: "model-20261108.backup", path: "D:/backups/model-20261108.backup", size: 2048, mtime: Date.now() },
      ],
    })),
    backupPick: vi.fn(async () => null),
    cliInput: vi.fn(async () => true),
    cliKill: vi.fn(async () => true),
    openTerminal: vi.fn(async () => ({ ok: true })),
    onCli: vi.fn((callback: (event: Record<string, unknown>) => void) => {
      listeners.push(callback);
      return () => {};
    }),
    ...overrides,
  };
  (window as unknown as { __heming_magpie?: unknown }).__heming_magpie = bridge;
  const emit = (event: Record<string, unknown>) => listeners.forEach((fn) => fn(event));
  return { bridge, calls, emit };
}

const profile = (model: string): LlmProfile => ({
  id: model,
  label: model,
  provider: "openai",
  baseUrl: DEFAULT_GATEWAY.baseUrl,
  apiKey: DEFAULT_GATEWAY.key,
  model,
});

beforeEach(() => {
  localStorage.clear();
  useLlmStore.setState({
    gateway: { ...DEFAULT_GATEWAY, source: "desktop" },
    models: [],
    profiles: [profile("deepseek/deepseek-chat"), profile("openai/gpt-4o")],
    bindings: {},
    prompts: {},
    routes: [],
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      if (String(input).endsWith("/api/hello")) {
        return new Response(JSON.stringify({ name: "gateway", version: "1" }), { status: 200 });
      }
      // 画图模型要单独问 ?kind=image：默认没有，测试里需要时再覆盖 fetch。
      if (String(input).includes("kind=image")) {
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ data: [{ id: "deepseek/deepseek-chat" }, { id: "openai/gpt-4o" }] }),
        { status: 200 },
      );
    }),
  );
});

afterEach(() => {
  delete (window as unknown as { __heming_magpie?: unknown }).__heming_magpie;
  vi.unstubAllGlobals();
});

describe("ModelPage · 结构与主路径", () => {
  it("两个分区（来源 / 运行）；默认落在来源，可用模型与统计同屏，不出现服务启停或第三方名称", async () => {
    installBridge();
    render(<ModelPage />);
    expect(screen.getByRole("heading", { name: "模型" })).toBeInTheDocument();
    for (const label of ["来源", "运行"]) {
      expect(screen.getByRole("tab", { name: label })).toBeInTheDocument();
    }
    expect(await screen.findByText("deepseek/deepseek-chat")).toBeInTheDocument();
    expect(screen.getByText("openai/gpt-4o")).toBeInTheDocument();
    // 内置能力：不提供启停/地址/第三方品牌（magpie 是内置内核的名字，正文里可以出现）
    expect(screen.queryByRole("button", { name: /启动|停止|重启/ })).toBeNull();
    expect(screen.queryByText(/magpie-core/i)).toBeNull();
    expect(screen.queryByText(/网关地址/)).toBeNull();
  });

  it("搜索只留下匹配的模型", async () => {
    installBridge();
    render(<ModelPage />);
    const search = await screen.findByLabelText("搜索模型");
    fireEvent.change(search, { target: { value: "gpt" } });
    expect(screen.getByText("openai/gpt-4o")).toBeInTheDocument();
    expect(screen.queryByText("deepseek/deepseek-chat")).toBeNull();
  });

  it("视觉规范：Tab 统一带图标；折叠区用统一 Chevron（不再是浏览器原生三角）", async () => {
    installBridge();
    render(<ModelPage />);
    for (const label of ["来源", "运行"]) {
      const tab = screen.getByRole("tab", { name: label });
      expect(tab.querySelector("svg"), `${label} tab 缺图标`).not.toBeNull();
    }
    // 折叠区的翻页箭头走 icons.tsx 的 ChevronIcon（带统一类名），CSS 负责展开旋转
    const summary = (await screen.findByText(/已禁用的模型/)).closest("summary");
    expect(summary?.querySelector("svg.ui-disclosure-chevron")).not.toBeNull();
    // 统计卡走统一卡片基元（阴影/圆角由 token 提供，不再各写 bg-surface + 任意 shadow）
    expect(screen.getAllByText("可用模型").some((el) => el.closest(".ui-card") !== null)).toBe(true);
  });

  it("视觉规范：分区切换走全站标准页签（下划线式），不再是贴左缘的药丸分段控件", () => {
    installBridge();
    const { container } = render(<ModelPage />);
    // 页签栏与设置页 / 插件页 / 记忆页 / 团队页共用 PAGE_TABLIST（role=tablist 也在同一处）
    const tablist = screen.getByRole("tablist", { name: "模型页分区" });
    expect(tablist.className).not.toContain("ui-segment-group");
    for (const label of ["来源", "运行"]) {
      const tab = screen.getByRole("tab", { name: label });
      // pageTabClass 的下划线特征：-mb-px 让选中项的 2px 下划线压住内容区分隔线
      expect(tab.className, `${label} 页签缺标准页签下划线样式`).toContain("-mb-px");
      expect(tab.className, `${label} 页签缺标准页签下划线样式`).toContain("border-b-2");
      // 图标是既定设计（d.125），换样式不丢
      expect(tab.querySelector("svg"), `${label} 页签缺图标`).not.toBeNull();
    }
    // 一级切换栏不再使用药丸式分段控件（页内的二级筛选不在此断言内）
    expect(container.querySelector(".ui-segment-group")).toBeNull();
  });

  it("页签行落在页头正下方（PageShell.tabs 槽），与插件/团队页同一位置", () => {
    installBridge();
    render(<ModelPage />);
    const tablist = screen.getByRole("tablist", { name: "模型页分区" });
    const row = tablist.parentElement as HTMLElement;
    // PageShell 统一给的通栏行：与页头同左右内边距；页签的 -mb-px 压住本行底边
    expect(row.className).toContain("border-line-soft");
    expect(row.className).toContain("px-6");
    expect(row.className).toContain("max-[1199px]:px-4");
    // 内容面板与页签配对（同一套 tabpanel 契约，三页一致）
    const panel = screen.getByRole("tabpanel");
    const selected = screen.getByRole("tab", { name: "来源" });
    expect(selected).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", selected.id);
  });

  it("浏览器没有命令桥：提示只能在桌面端添加，但仍可看模型", () => {
    render(<ModelPage />);
    expect(screen.getByRole("status")).toHaveTextContent(/请打开和鸣桌面端/);
    expect(screen.getByText("deepseek/deepseek-chat")).toBeInTheDocument();
  });
});

describe("ModelPage · 添加来源", () => {
  it("点服务商卡片只填一个 Key 就能保存，留在来源页并给出成功提示", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(screen.getByRole("button", { name: /DeepSeek/ }));
    fireEvent.change(screen.getByLabelText("API Key"), { target: { value: "sk-x" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "add", "deepseek", "sk-x"]));
    // 用户还要接着加别的来源，所以不跳页，只在顶部说一句
    await waitFor(() => expect(screen.getByText(/已添加 DeepSeek/)).toBeInTheDocument());
    expect(screen.getByRole("tab", { name: "来源" })).toHaveAttribute("aria-selected", "true");
  });

  it("普通地址不传 region；选 Coding Plan 才传 region=coding 并给出提示条", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(screen.getByRole("button", { name: /智谱 GLM/ }));
    fireEvent.change(screen.getByLabelText("API Key"), { target: { value: "sk-glm" } });

    // 默认普通地址：没有地址类型提示条
    expect(screen.queryByText(/只接受 Coding Plan 的 Key/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Coding Plan" }));
    expect(screen.getByText(/只接受 Coding Plan 的 Key/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "add",
        "zhipu",
        "sk-glm",
        "region=coding",
      ]),
    );
  });

  it("miniMax 的 Coding Plan 与普通地址同一个：不传 region", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 国产智能体里也有两张 MiniMax Code 的卡（国内站/国际站），这里点的是预设那张
    fireEvent.click(screen.getByRole("button", { name: /^MiniMax官方 API$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Coding Plan Key" }));
    fireEvent.change(screen.getByLabelText("API Key"), { target: { value: "sk-cp-1" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "add", "minimax", "sk-cp-1"]),
    );
  });

  it("订阅卡片走登录窗口", async () => {
    const { bridge } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(screen.getByRole("button", { name: /Claude/ }));
    await waitFor(() =>
      expect(bridge.openTerminal).toHaveBeenCalledWith(["accounts", "add", "claude"]),
    );
  });

  it("已添加来源可删除：先确认再执行（不可恢复）", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("mock")).toBeInTheDocument();
    // 审计 F4：行内删除不再是「点一下就删」的 danger 按钮，先出确认框。
    fireEvent.click(screen.getByRole("button", { name: "删除来源 mock" }));
    expect(calls).not.toContainEqual(["provider", "rm", "mock"]);
    const dialog = screen.getByRole("dialog", { name: "删除来源？" });
    expect(dialog.textContent).toContain("不可恢复");
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "rm", "mock"]));
  });

  it("停用的来源：行上说「已停用」，按钮变成「启用」并把它开回来", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  mock custom  mock  127.0.0.1:39001  ● •••••••  1 models  magpie provider on mock  ← Claude Code",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("已停用")).toBeInTheDocument();
    // 停着的时候不该再出现「停用」：一个按钮只有一种意思。
    expect(screen.queryByRole("button", { name: "停用" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "启用" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "on", "mock"]));
  });

  it("谁在用这一家：说明里的「← Claude Code, Codex」写在行上，删之前看得见", async () => {
    installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout: "  mock custom  mock  127.0.0.1:39001  ● •••••••  1 models  ← Claude Code, Codex",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // UPG-MODEL-BADGE-005：裸文本 "← Claude Code、Codex" 换成矢量箭头 + 两个 chip。
    expect(await screen.findByText("Claude Code")).toBeInTheDocument();
    expect(screen.getByText("Codex")).toBeInTheDocument();
  });

  it("收起时也看得出这家改过：show 里有的才标，没设过的不标", async () => {
    installBridge(
      {},
      {
        "provider show mock": {
          ok: true,
          stdout:
            "  chat       https://api.example.com/v1\n" +
            "  free yes        counts as free when routing\n" +
            "  header     X-Trace: abc\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 不点「高级」也读：总共一家，读一次就够。
    const badge = await screen.findByTitle(/这家跟默认不一样/);
    expect(badge).toHaveTextContent("改过");
    expect(badge).toHaveAttribute("title", expect.stringContaining("算免费"));
  });

  it("没设过的来源不挂「改过」：空 show 就是一个字都不多说", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("mock")).toBeInTheDocument();
    // 等首屏那几路读完，再确认行上没有这个标。
    await waitFor(() => expect(screen.queryByText("改过")).toBeNull());
  });

  it("停用来源：Key 与记录都留着，只发 provider off", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("mock")).toBeInTheDocument();
    expect(screen.queryByText("已停用")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "停用" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "off", "mock"]));
    // 不是删除：命令里没有 rm。
    expect(calls.some((call) => call[1] === "rm")).toBe(false);
  });

  it("加一个其他地址：收在来源列表那张卡里，不再单独占一张卡", async () => {
    const { calls } = installBridge({}, {});
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    // 入口就在「已添加的来源」卡头：不用先滚到页面底部找另一张卡。
    const toggle = await screen.findByRole("button", { name: "加一个其他地址" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    // 没点开之前不铺表单：一进去看到的是已有什么，而不是待填的四个框。
    expect(screen.queryByLabelText("接口地址")).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "收起这一栏" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    fireEvent.change(screen.getByLabelText("来源名称"), { target: { value: "relay" } });
    fireEvent.change(screen.getByLabelText("接口地址"), {
      target: { value: "relay.example.com/v1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "add", "relay", "url=https://relay.example.com/v1"]),
    );
    // 旧的那张「其他地址」卡已经不存在了，同一个意思只留一处。
    expect(screen.queryByText("其他地址")).toBeNull();
  });

  it("展开高级时读详细地址：Coding Plan 来源显示套餐徽标", async () => {
    installBridge(
      {},
      {
        "provider show mock": {
          ok: true,
          stdout: "  chat       https://open.bigmodel.cn/api/coding/paas/v4\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("mock")).toBeInTheDocument();
    // 详细地址在读出来之后，行上的徽标按套餐类型显示成 Coding Plan。
    // 不再断言「读之前是普通地址」：首屏的 flagsWarm 已经会把 show 读回来，
    // 那个中间态什么时候消失取决于调度，拿它做断言会偶发失败。
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    await waitFor(() => expect(screen.getByText("Coding Plan")).toBeInTheDocument());
  });
});

describe("ModelPage · 账号与更多", () => {
  it("来源页按内核字段展示账号：计划、状态与窗口额度", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("工作号")).toBeInTheDocument();
    // 计划徽标 + 状态徽标（active && on = 在用）
    expect(screen.getByText("Max")).toBeInTheDocument();
    expect(screen.getByText("在用")).toBeInTheDocument();
    // 窗口名中文化，结论按剩余百分比；厂商原话留在右侧小字里
    expect(screen.getByText("5 小时")).toBeInTheDocument();
    expect(screen.getByText("剩 18%")).toBeInTheDocument();
    expect(screen.getByText("82% used")).toBeInTheDocument();
  });

  it("账号多了就把「最宽裕」与「最紧」写成一句话", async () => {
    installBridge(
      {},
      {
        "accounts --json": {
          ok: true,
          stdout: JSON.stringify([
            {
              agent: "claude",
              user: "work@example.com",
              alias: "工作号",
              plan: "Max",
              active: true,
              on: true,
              windows: [{ name: "5 hours", used: 18, remaining: 82, display: "18% used" }],
            },
            {
              agent: "codex",
              user: "me@example.com",
              alias: "个人",
              active: true,
              on: false,
              windows: [{ name: "week", used: 94, remaining: 6, display: "94% used" }],
            },
          ]),
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(
      await screen.findByText("最宽裕的是 Claude 工作号（剩 82%）；最紧的是 ChatGPT 个人（剩 6%）"),
    ).toBeInTheDocument();
  });

  it("自动收取的状态写在账号卡底部：关掉时说清账号为什么是空的", async () => {
    const { calls } = installBridge(
      {},
      {
        "accounts discovery": {
          ok: true,
          stdout:
            "account discovery is off: magpie reads none of your agents' sign-ins and serves no subscription; API-key providers work as before",
          stderr: "",
        },
        "accounts discovery on": {
          ok: true,
          stdout:
            "account discovery is on: magpie reads your agents' sign-ins and serves them as subscriptions",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    expect(await screen.findByText(/已关掉自动收取：订阅账号不会自己出现/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "打开自动收取" }));

    await waitFor(() => expect(calls).toContainEqual(["accounts", "discovery", "on"]));
    expect(await screen.findByText(/本机那些软件里已经登录的账号会自动收进来/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "关掉自动收取" })).toBeInTheDocument();
  });

  it("手上有可重置次数时，行上就能花掉一次（先问一句，再说结果）", async () => {
    const until = new Date(Date.now() + 3 * 3600_000).toISOString();
    const { calls } = installBridge(
      {},
      {
        "accounts --json": {
          ok: true,
          stdout: JSON.stringify([
            {
              agent: "codex",
              user: "gpt@example.com",
              alias: "码号",
              plan: "Plus",
              active: true,
              on: true,
              windows: [{ name: "week", used: 100, remaining: 0, display: "100% used" }],
              resets: { count: 2, until },
              readAt: new Date().toISOString(),
            },
          ]),
          stderr: "",
        },
        "quota reset gpt@example.com --yes": { ok: true, stdout: "✓ spent", stderr: "" },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("码号");

    fireEvent.click(screen.getByRole("button", { name: "用掉一次重置" }));
    const dialog = await screen.findByRole("dialog", { name: "用掉 码号 的一次重置？" });
    // 确认框要说清「还剩几次」和「什么时候到期」，因为这一步撤不回来。
    expect(dialog.textContent).toContain("还剩 2 次");
    expect(calls.filter((args) => args[0] === "quota" && args[1] === "reset")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "用掉一次" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["quota", "reset", "gpt@example.com", "--yes"]),
    );
    expect(await screen.findByText(/码号 的窗口已经重新开始/)).toBeInTheDocument();
  });

  it("重置快到期时可以让它自己花掉：只开一档时把另一档显式关掉", async () => {
    const until = new Date(Date.now() + 3 * 3600_000).toISOString();
    const { calls } = installBridge(
      {},
      {
        "accounts --json": {
          ok: true,
          stdout: JSON.stringify([
            {
              agent: "codex",
              user: "gpt@example.com",
              alias: "码号",
              plan: "Plus",
              active: true,
              on: true,
              windows: [{ name: "week", used: 40, remaining: 60, display: "40% used" }],
              resets: { count: 2, until },
              readAt: new Date().toISOString(),
            },
          ]),
          stderr: "",
        },
        "quota auto-reset": {
          ok: true,
          stdout: "● gpt@example.com  uses a reset by itself before one expires\n",
          stderr: "",
        },
        "quota auto-reset gpt@example.com week on": { ok: true, stdout: "✓", stderr: "" },
        "quota auto-reset gpt@example.com expiring off": { ok: true, stdout: "✓", stderr: "" },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("码号");

    // 内核此刻说的是「快过期才花」，下拉就得停在这一档，而不是页面自己猜的「不自己花」。
    const select = await screen.findByLabelText<HTMLSelectElement>("码号 的重置怎么花");
    await waitFor(() => expect(select.value).toBe("expiring"));

    fireEvent.change(select, { target: { value: "week" } });
    await waitFor(() =>
      expect(calls).toContainEqual(["quota", "auto-reset", "gpt@example.com", "week", "on"]),
    );
    // 只发 week on 会变成两档都开：另一档必须显式关掉。
    expect(calls).toContainEqual(["quota", "auto-reset", "gpt@example.com", "expiring", "off"]);
    expect(await screen.findByText(/码号 自己花掉重置：周额度用完就花/)).toBeInTheDocument();
  });

  it("有人选了「快过期就花」时，额度提醒卡里就能调提前多久", async () => {
    const until = new Date(Date.now() + 3 * 3600_000).toISOString();
    const { calls } = installBridge(
      {},
      {
        "accounts --json": {
          ok: true,
          stdout: JSON.stringify([
            {
              agent: "codex",
              user: "gpt@example.com",
              alias: "码号",
              plan: "Plus",
              active: true,
              on: true,
              windows: [{ name: "week", used: 40, remaining: 60, display: "40% used" }],
              resets: { count: 2, until },
              readAt: new Date().toISOString(),
            },
          ]),
          stderr: "",
        },
        "quota auto-reset": {
          ok: true,
          stdout: "● gpt@example.com  uses a reset by itself before one expires\n",
          stderr: "",
        },
        "quota auto-reset lead": {
          ok: true,
          stdout: "a reset about to expire unused is used 30m before it expires (the default)\n",
          stderr: "",
        },
        "quota auto-reset lead 2h": { ok: true, stdout: "✓", stderr: "" },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("码号");

    const lead = await screen.findByLabelText<HTMLSelectElement>("重置快过期时提前多久花");
    await waitFor(() => expect(lead.value).toBe("30"));
    expect([...lead.options].map((option) => option.textContent)).toContain("30 分钟（默认）");

    fireEvent.change(lead, { target: { value: "120" } });
    await waitFor(() =>
      expect(calls).toContainEqual(["quota", "auto-reset", "lead", "2h"]),
    );
    expect(await screen.findByText(/一份重置在到期前 2 小时还没用上/)).toBeInTheDocument();
  });

  it("没人会在快过期时花重置，就不摆这个提前量", async () => {
    installBridge(
      {},
      {
        "accounts --json": {
          ok: true,
          stdout: JSON.stringify([
            {
              agent: "codex",
              user: "gpt@example.com",
              alias: "码号",
              plan: "Plus",
              active: true,
              on: true,
              windows: [{ name: "week", used: 40, remaining: 60, display: "40% used" }],
              resets: { count: 2 },
              readAt: new Date().toISOString(),
            },
          ]),
          stderr: "",
        },
        "quota auto-reset": {
          ok: true,
          stdout: "● gpt@example.com  uses a reset by itself when its week runs out\n",
          stderr: "",
        },
        "quota auto-reset lead": {
          ok: true,
          stdout: "a reset about to expire unused is used 30m before it expires (the default)\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("码号");
    // 等这一轮读完之后再断言「没有」，否则断言的是「还没读到」。
    await waitFor(() => expect(screen.getByLabelText("额度快用完时提醒")).toBeInTheDocument());
    expect(screen.queryByLabelText("重置快过期时提前多久花")).not.toBeInTheDocument();
  });

  it("同一家两个账号时，先把两份读成一行（平均剩多少）", async () => {
  installBridge(
    {},
    {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            agent: "claude",
            user: "work@example.com",
            alias: "工作号",
            plan: "Max",
            active: true,
            on: true,
            windows: [{ name: "5 hours", used: 80, remaining: 20, display: "80% used" }],
            readAt: new Date().toISOString(),
          },
          {
            agent: "claude",
            user: "home@example.com",
            alias: "家里号",
            plan: "Max",
            active: true,
            on: false,
            windows: [{ name: "5 hours", used: 20, remaining: 80, display: "20% used" }],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      },
    },
  );
  render(<ModelPage />);
  fireEvent.click(screen.getByRole("tab", { name: "来源" }));
  expect(await screen.findByText("工作号")).toBeInTheDocument();

  const merged = screen.getByLabelText("账号合计");
  expect(merged.textContent).toContain("Claude");
  expect(merged.textContent).toContain("2 个账号");
  expect(merged.textContent).toContain("5 小时 平均剩 50%");
  // 明细行还在：合计是合计，各账号各写各的
  expect(screen.getByText("家里号")).toBeInTheDocument();
});

it("账号可以就地改名：回车写 accounts alias，列表立刻换名字", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("工作号")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "改名" }));
    const input = screen.getByLabelText("账号名字");
    fireEvent.change(input, { target: { value: "小号" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() =>
      expect(calls.some((args) => args.join(" ") === "accounts alias claude work@example.com 小号")).toBe(true),
    );
    // 回车与失焦都提交时也只发一次
    expect(calls.filter((args) => args[1] === "alias")).toHaveLength(1);
    // 只改名，不碰登录状态（`accounts --json` 是重读列表，不算）
    expect(
      calls.some((args) => args[0] === "accounts" && ["switch", "forget", "add", "checkin"].includes(args[1] ?? "")),
    ).toBe(false);
    expect(await screen.findByText(/已把它叫作「小号」/)).toBeInTheDocument();
  });

  it("改名时按 Esc 不改：一个命令都不发", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("工作号")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "改名" }));
    const input = screen.getByLabelText("账号名字");
    fireEvent.change(input, { target: { value: "不想保存" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(screen.queryByLabelText("账号名字")).toBeNull();
    expect(calls.some((args) => args[1] === "alias")).toBe(false);
  });

  it("移除账号要二次确认，并说清那个软件可能被退出登录", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("工作号")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "移除" }));
    const dialog = await screen.findByRole("dialog", { name: "移除 工作号？" });
    expect(within(dialog).getByText(/会被退出登录/)).toBeInTheDocument();
    expect(calls.some((args) => args[1] === "forget")).toBe(false);

    fireEvent.click(within(dialog).getByRole("button", { name: "移除" }));
    await waitFor(() =>
      expect(calls.some((args) => args.join(" ") === "accounts forget claude work@example.com")).toBe(true),
    );
  });

  it("找服务商：按名字把两排卡片筛掉，清掉搜索词就都回来", async () => {
    installBridge();
    render(<ModelPage />);
    expect(await screen.findByText("通义千问")).toBeInTheDocument();
    expect(screen.getByText("Trae CN")).toBeInTheDocument();

    const search = screen.getByLabelText("找服务商");
    fireEvent.change(search, { target: { value: "trae" } });
    // 服务商那一排里没有对得上 trae 的，只留国产端的 Trae CN
    expect(screen.queryByText("通义千问")).not.toBeInTheDocument();
    expect(screen.getByText("Trae CN")).toBeInTheDocument();
    expect(screen.getByText(/服务商里没有对得上「trae」的/)).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "通义" } });
    expect(screen.getByText("通义千问")).toBeInTheDocument();
    expect(screen.queryByText("Trae CN")).not.toBeInTheDocument();
    expect(screen.getByText(/国产智能体里没有对得上「通义」的/)).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByText("通义千问")).toBeInTheDocument();
    expect(screen.getByText("Trae CN")).toBeInTheDocument();
  });

  it("来源页列出国产智能体：点一下就接入并登录，两步合成一次点击", async () => {
    const { bridge, calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("国产智能体")).toBeInTheDocument();
    expect(screen.getByText("WorkBuddy")).toBeInTheDocument();
    expect(screen.getByText("Qoder CN")).toBeInTheDocument();
    // 同一个包的两个站分两组列：Trae CN 与 MiniMax Code 也在这张表里了
    expect(screen.getByText("国内站")).toBeInTheDocument();
    expect(screen.getByText("国际站")).toBeInTheDocument();
    expect(screen.getByText("Trae CN")).toBeInTheDocument();
    expect(screen.getByText("MiniMax Code（国际）")).toBeInTheDocument();
    // 还没接进来的端一律写「接入」：接入与登录是同一次点击里的事，不摆两步
    expect(screen.getAllByText("接入").length).toBe(DOMESTIC_AGENTS.length);

    fireEvent.click(screen.getByText("WorkBuddy"));
    await waitFor(() =>
      expect(calls).toContainEqual(["plugin", "add", "@magpie-community/opencode-workbuddy-auth"]),
    );
    await waitFor(() =>
      expect(bridge.openTerminal).toHaveBeenCalledWith(["accounts", "add", "workbuddy"]),
    );
    expect(await screen.findByText(/已把 WorkBuddy 接进和鸣/)).toBeInTheDocument();
  });

  it("来源页分区清楚：服务商、订阅与账号、其余额度、额度走向各在一张卡里", async () => {
    const now = Date.now();
    const at = (hoursAgo: number): string => new Date(now - hoursAgo * 3600_000).toISOString();
    installBridge({}, {
      "quota --json": {
        ok: true,
        stdout: JSON.stringify([
          { provider: "deepseek", name: "DeepSeek", kind: "balance", windows: [], balance: "¥2.60", last: true },
        ]),
        stderr: "",
      },
      "quota history --days 7 --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            provider: "claude",
            user: "work@example.com",
            lines: [{ name: "5 hours", points: [
              { at: at(4), left: 96 }, { at: at(2), left: 64 }, { at: at(0), left: 30 },
            ] }],
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("工作号");

    // 找服务商工具条、服务商、订阅与账号、其余额度、额度走向各是一张独立卡，不再全塞进一张巨型卡。
    const toolbar = screen.getByText("找服务商").closest(".ui-card") as HTMLElement;
    const presets = screen.getByRole("heading", { name: "API Key 服务商" }).closest(".ui-card") as HTMLElement;
    const accounts = screen.getByRole("heading", { name: "订阅账号" }).closest(".ui-card") as HTMLElement;
    const orphans = screen.getByRole("heading", { name: "其余来源的额度" }).closest(".ui-card") as HTMLElement;
    const trend = screen.getByRole("heading", { name: "额度走向" }).closest(".ui-card") as HTMLElement;

    expect(toolbar).not.toBeNull();
    // 五张卡彼此独立：谁也不是谁的外层卡。
    const all = [toolbar, presets, accounts, orphans, trend];
    for (let i = 0; i < all.length; i++) {
      for (let j = 0; j < all.length; j++) {
        if (i !== j) expect(all[i].contains(all[j])).toBe(false);
      }
    }

    // UPG-MODEL-DESIGN-002：订阅账号、借用本机登录 + 国产端、已添加来源
    // 从「一张卡里叠三层」拆成三个用发丝线分隔的平级分区，互不嵌套。
    expect(within(accounts).getByLabelText("订阅账号列表")).toBeInTheDocument();
    expect(within(accounts).queryByText("国产智能体")).toBeNull();
    const domestic = document.getElementById("source-domestic") as HTMLElement;
    expect(domestic).not.toBeNull();
    expect(within(domestic).getByText("国产智能体")).toBeInTheDocument();
    expect(within(domestic).getByText("借一个本机已登录的账号")).toBeInTheDocument();
    const added = document.getElementById("source-added") as HTMLElement;
    expect(added).not.toBeNull();
    expect(within(added).getByText(/已添加的来源/)).toBeInTheDocument();
    expect(within(added).getByText("mock")).toBeInTheDocument();
    // 三个分区彼此不嵌套，也不套成「卡里卡」。
    expect(accounts.contains(domestic)).toBe(false);
    expect(accounts.contains(added)).toBe(false);
    expect(domestic.contains(added)).toBe(false);
    expect(domestic.closest(".ui-card")).toBeNull();
    expect(added.closest(".ui-card")).toBeNull();
    // 额度走向是独立卡，不再内嵌在账号卡里。
    expect(within(accounts).queryByText("额度走向")).toBeNull();
    expect(within(trend).getByText("额度走向")).toBeInTheDocument();
    // 预热功能已删掉，来源页不再有它。
    expect(screen.queryByText("额度窗口预热")).toBeNull();
  });

  it("有账号时国产智能体也一直看得见，不用先点开什么", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 以前这段挂在「再加一个账号」的折叠里：有账号就默认收起，国产端卡片跟着藏起来。
    // 现在不管有没有账号，借账号的标题与国产端卡片都直接摊在页面上。
    expect(await screen.findByText("借一个本机已登录的账号")).toBeInTheDocument();
    expect(screen.getByText("国产智能体")).toBeInTheDocument();
    expect(screen.getByText("WorkBuddy")).toBeInTheDocument();
    expect(screen.queryByText("再加一个账号")).toBeNull();
  });

  it("一个账号都没有时，借账号标题与国产端也同样摊开", async () => {
    installBridge({}, {
      "accounts --json": { ok: true, stdout: "[]", stderr: "" },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("借一个本机已登录的账号")).toBeInTheDocument();
    expect(screen.getByText("国产智能体")).toBeInTheDocument();
    expect(screen.getByText(/还没有账号。下面这些软件里已经登录的订阅/)).toBeInTheDocument();
  });

  it("MiMo Code 的插件已装（provider id 是 mimo-app），点一下不该再装一遍", async () => {
    const { bridge, calls } = installBridge({}, {
      "plugin list --json": {
        ok: true,
        stdout: JSON.stringify({ plugins: [], loaded: [], providers: [{ id: "mimo-app" }], middleware: [] }),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 小米卡的 agent 叫 mimo，但插件声明的 provider id 是 mimo-app；
    // 旧代码拿 agent 去比，永远判定「没装」，每次都重复 plugin add。
    fireEvent.click(await screen.findByText("MiMo Code"));
    await waitFor(() =>
      expect(bridge.openTerminal).toHaveBeenCalledWith(["accounts", "add", "mimo"]),
    );
    expect(calls).not.toContainEqual([
      "plugin", "add", "@magpie-community/opencode-mimo-auth",
    ]);
  });

  it("小米的额度刷新用的是订阅 id mimo-app，不是同名的按量 provider mimo", async () => {
    const { bridge, calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByText("MiMo Code"));
    await waitFor(() =>
      expect(calls).toContainEqual(["quota", "refresh", "mimo-app"]),
    );
    expect(bridge.openTerminal).toHaveBeenCalledWith(["accounts", "add", "mimo"]);
  });

  it("插件已经装过时，点国内端直接登录，不再装一遍", async () => {
    const { bridge, calls } = installBridge({}, {
      "plugin list --json": {
        ok: true,
        stdout: JSON.stringify({ plugins: [], loaded: [], providers: [{ id: "qoder" }], middleware: [] }),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByText("Qoder"));
    await waitFor(() => expect(bridge.openTerminal).toHaveBeenCalledWith(["accounts", "add", "qoder"]));
    expect(calls).not.toContainEqual(["plugin", "add", "@magpie-community/opencode-qoder-auth"]);
  });

  it("今日签到：走 accounts checkin，把领到多少写进提示条", async () => {
    const { calls } = installBridge({}, {
      "accounts checkin --json": {
        ok: true,
        stdout: JSON.stringify([
          { user: "a@example.com", by: "", outcome: "claimed", credit: 100, streak: 3 },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByRole("button", { name: "今日签到" }));
    await waitFor(() => expect(calls).toContainEqual(["accounts", "checkin", "--json"]));
    expect(await screen.findByText(/已签到 \+100 · 连续 3 天/)).toBeInTheDocument();
  });

  it("签到失败用告警色，不冒充完成", async () => {
    installBridge({}, {
      "accounts checkin --json": {
        ok: true,
        stdout: JSON.stringify([{ by: "plugin:qoder", outcome: "failed", msg: "timeout" }]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByRole("button", { name: "今日签到" }));
    const notice = await screen.findByRole("status");
    expect(notice).toHaveTextContent(/签到失败：timeout/);
    expect(notice).toHaveClass("ui-alert-danger");
  });

  it("内核的英文拒绝在提示条里说成中文，且不再出现外部引擎名", async () => {
    installBridge({}, {
      "accounts checkin --json": {
        ok: false,
        stdout: "",
        stderr: "magpie can't sign in to workbuddy accounts",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByRole("button", { name: "今日签到" }));
    const notice = await screen.findByRole("status");
    expect(notice).toHaveTextContent(/不能直接登录 workbuddy 的账号/);
    expect(notice.textContent ?? "").not.toMatch(/magpie/i);
  });

  it("每天自动签到：把四个厂商开关一起打开，并说清覆盖哪几家", async () => {
    const { calls } = installBridge({}, {
      "settings list --json": {
        ok: true,
        stdout: JSON.stringify([
          { key: "workbuddyCheckin", value: false },
          { key: "qoderCheckin", value: false },
          { key: "traeCheckin", value: false },
          { key: "minimaxCheckin", value: false },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText(/打开后和鸣每天自动领/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "开启自动签到" }));
    for (const key of ["workbuddyCheckin", "qoderCheckin", "traeCheckin", "minimaxCheckin"]) {
      await waitFor(() => expect(calls).toContainEqual(["settings", "set", key, "on"]));
    }
    expect(await screen.findByText(/已开启每天自动签到/)).toBeInTheDocument();
  });

  it("自动签到已经开着时，按钮是「关掉」并把四个开关关回去", async () => {
    const { calls } = installBridge({}, {
      "settings list --json": {
        ok: true,
        stdout: JSON.stringify([
          { key: "workbuddyCheckin", value: true },
          { key: "qoderCheckin", value: true },
          { key: "traeCheckin", value: true },
          { key: "minimaxCheckin", value: true },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    fireEvent.click(await screen.findByRole("button", { name: "关掉自动签到" }));
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "workbuddyCheckin", "off"]));
    expect(await screen.findByText(/已关掉每天自动签到/)).toBeInTheDocument();
  });

  it("本机装过的国内端在卡片上标出来", async () => {
    installBridge({}, {
      ls: {
        ok: true,
        stdout: "WorkBuddy    glm-5.3-flash  ~/.workbuddy/models.json\nQoder    auto  ~/.qoder/settings.json",
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    const chips = await screen.findAllByText("本机已装");
    expect(chips.length).toBe(2);
  });

  it("智能体分区把订阅额度贴在名字旁边，悬停能看每个窗口", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    const chip = await screen.findByText("剩 18%");
    expect(chip).toBeInTheDocument();
    expect(chip.getAttribute("title")).toContain("5 小时");
    expect(chip.getAttribute("title")).toContain("工作号");
  });

  it("额度提醒改的是内核设置：选一档就写 settings set，并说清提醒什么", async () => {
    const { calls } = installBridge({}, {
      "settings list --json": {
        ok: true,
        stdout: JSON.stringify([
          { key: "usageAlert", value: 0 },
          { key: "resetReminder", value: 0 },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("额度提醒");
    fireEvent.change(screen.getByLabelText("额度快用完时提醒"), { target: { value: "80" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "usageAlert", "80"]));
    expect(await screen.findByText(/已记下：额度窗口用到 80%/)).toBeInTheDocument();
  });

  it("一家两份额度时，能说清这份用到几成就换下一个", async () => {
    const { calls } = installBridge({}, {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            agent: "claude",
            user: "work@example.com",
            alias: "工作号",
            plan: "Max",
            active: true,
            on: true,
            windows: [{ name: "5 hours", used: 60, remaining: 40, display: "60% used" }],
            readAt: new Date().toISOString(),
          },
          {
            agent: "claude",
            user: "backup@example.com",
            alias: "备用号",
            plan: "Pro",
            active: false,
            on: false,
            windows: [{ name: "5 hours", used: 10, remaining: 90, display: "10% used" }],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      },
      "provider account-cap claude": {
        ok: true,
        stdout:
          "work@example.com · capped at 80% of each usage window\nbackup@example.com · no cap: used to 100%",
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    // 内核说这个账号已经设到 80%：下拉就停在这一档，而不是装作没设过
    const select = await screen.findByLabelText<HTMLSelectElement>("工作号 用到多少换下一个");
    await waitFor(() => expect(select.value).toBe("80"));
    expect(screen.getByLabelText<HTMLSelectElement>("备用号 用到多少换下一个").value).toBe("0");

    fireEvent.change(select, { target: { value: "70" } });
    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "account-cap",
        "claude",
        "work@example.com",
        "70",
      ]),
    );
    expect(await screen.findByText(/已记下：工作号 用到 70% 就换下一个账号/)).toBeInTheDocument();
  });

  it("同一家只有一个账号时，不摆「用到多少换下一个」：设了上限没人接", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("工作号");
    expect(screen.queryByLabelText("工作号 用到多少换下一个")).toBeNull();
  });

  it("同一批来源下账号刷新，不再重问一遍「用到多少换下一个」", async () => {
    const account = (user: string, alias: string) => ({
      agent: "claude",
      user,
      alias,
      plan: "Max",
      active: true,
      on: true,
      windows: [{ name: "5 hours", used: 40, remaining: 60, display: "40% used" }],
      readAt: new Date().toISOString(),
    });
    let reads = 0;
    const { calls } = installBridge({}, {
      // 第一次读到 1 个账号，签到之后读到 2 个——来源还是同一家。
      "accounts --json": () => {
        reads += 1;
        const rows = reads === 1 ? [account("work@example.com", "工作号")] : [
          account("work@example.com", "工作号"),
          account("backup@example.com", "备用号"),
        ];
        return { ok: true, stdout: JSON.stringify(rows), stderr: "" };
      },
      "accounts checkin --json": {
        ok: true,
        stdout: JSON.stringify([{ user: "work@example.com", outcome: "claimed", credit: 100 }]),
        stderr: "",
      },
      "provider account-cap claude": {
        ok: true,
        stdout: "work@example.com · capped at 80% of each usage window",
        stderr: "",
      },
    });
    const capReads = () =>
      calls.filter((args) => args[0] === "provider" && args[1] === "account-cap" && args.length === 3)
        .length;

    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("工作号");
    await waitFor(() => expect(capReads()).toBe(1));

    fireEvent.click(screen.getByRole("button", { name: "今日签到" }));
    // 名单确实换成了两个账号，但来源没变：档位是按来源存的，不重问。
    expect(await screen.findByText("备用号")).toBeInTheDocument();
    expect(capReads()).toBe(1);
  });

  it("多出一家来源的账号，档位会补问那一家", async () => {
    const base = {
      plan: "Max",
      active: true,
      on: true,
      windows: [{ name: "5 hours", used: 40, remaining: 60, display: "40% used" }],
      readAt: new Date().toISOString(),
    };
    let reads = 0;
    const { calls } = installBridge({}, {
      "accounts --json": () => {
        reads += 1;
        const rows =
          reads === 1
            ? [{ agent: "claude", user: "work@example.com", alias: "工作号", ...base }]
            : [
                { agent: "claude", user: "work@example.com", alias: "工作号", ...base },
                { agent: "codex", user: "gpt@example.com", alias: "个人号", ...base },
              ];
        return { ok: true, stdout: JSON.stringify(rows), stderr: "" };
      },
      "accounts checkin --json": {
        ok: true,
        stdout: JSON.stringify([{ user: "work@example.com", outcome: "claimed", credit: 100 }]),
        stderr: "",
      },
      "provider account-cap codex": {
        ok: true,
        stdout: "gpt@example.com · no cap: used to 100%",
        stderr: "",
      },
    });

    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("工作号");
    fireEvent.click(screen.getByRole("button", { name: "今日签到" }));
    await screen.findByText("个人号");
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "account-cap", "codex"]),
    );
  });

  it("一家用完、同门还有余量时，卡片里问一句要不要换过去", async () => {
    const { calls } = installBridge({}, {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            agent: "claude",
            user: "used@example.com",
            alias: "用完的",
            plan: "Max",
            active: true,
            on: true,
            windows: [{ name: "5 hours", used: 100, remaining: 0, display: "100% used" }],
            readAt: new Date().toISOString(),
          },
          {
            agent: "claude",
            user: "fresh@example.com",
            alias: "还有的",
            plan: "Max",
            active: false,
            on: false,
            windows: [{ name: "5 hours", used: 20, remaining: 80, display: "20% used" }],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    const hint = await screen.findByLabelText("换到还有额度的账号");
    expect(hint).toHaveTextContent("Claude 有 1 个账号用完了，另有 1 个还有余量");

    fireEvent.click(within(hint).getByRole("button", { name: "换过去" }));
    const dialog = await screen.findByRole("dialog", {
      name: "把 Claude 换到还有额度的那个？",
    });
    expect(dialog).toHaveTextContent(/会改写这个智能体自己的登录状态/);
    expect(calls).not.toContainEqual(["accounts", "switch", "claude", "next"]);

    fireEvent.click(within(dialog).getByRole("button", { name: "换过去" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["accounts", "switch", "claude", "next"]),
    );
    expect(await screen.findByText(/已把 Claude 换到还有额度的那个账号/)).toBeInTheDocument();
  });

  it("账号多了以后能只看快用完的那几个，看完再回到全部", async () => {
    const rows = [
      ...[1, 2, 3, 4].map((n) => ({
        agent: "claude",
        user: `ready${n}@example.com`,
        alias: `宽裕的 ${n}`,
        plan: "Max",
        active: n === 1,
        on: n === 1,
        windows: [{ name: "5 hours", used: 30, remaining: 70, display: "30% used" }],
        readAt: new Date().toISOString(),
      })),
      {
        agent: "codex",
        user: "tight@example.com",
        alias: "快用完的",
        plan: "Plus",
        active: false,
        on: false,
        windows: [{ name: "week", used: 88, remaining: 12, display: "88% used" }],
        readAt: new Date().toISOString(),
      },
      {
        agent: "gemini",
        user: "gone@example.com",
        alias: "失效的",
        active: true,
        on: true,
        lapsed: "登录过期了",
        windows: [],
        readAt: new Date().toISOString(),
      },
    ];
    installBridge({}, { "accounts --json": { ok: true, stdout: JSON.stringify(rows), stderr: "" } });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    const bar = await screen.findByRole("group", { name: "按状态筛选账号" });
    expect(within(bar).getByRole("button", { name: /^全部/ })).toHaveTextContent("6");
    expect(within(bar).getByRole("button", { name: /^要重新登录/ })).toHaveTextContent("1");
    expect(within(bar).getByRole("button", { name: /^快用完/ })).toHaveTextContent("1");
    expect(within(bar).getByRole("button", { name: /^还有余量/ })).toHaveTextContent("4");

    fireEvent.click(within(bar).getByRole("button", { name: /^快用完/ }));
    const list = screen.getByLabelText("订阅账号列表");
    expect(within(list).getByText("快用完的")).toBeInTheDocument();
    expect(within(list).queryByText("失效的")).toBeNull();
    expect(within(list).queryByText("宽裕的 1")).toBeNull();
    expect(within(bar).getByRole("button", { name: /^快用完/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(within(bar).getByRole("button", { name: /^全部/ }));
    expect(within(screen.getByLabelText("订阅账号列表")).getByText("失效的")).toBeInTheDocument();
  });

  it("账号不到六个时不摆筛选项：一眼看完的东西不用分类", async () => {
    installBridge({}, {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            agent: "claude",
            user: "a@example.com",
            alias: "甲",
            active: true,
            on: true,
            windows: [{ name: "5 hours", used: 10, remaining: 90, display: "10% used" }],
            readAt: new Date().toISOString(),
          },
          {
            agent: "claude",
            user: "b@example.com",
            alias: "乙",
            active: false,
            on: false,
            windows: [{ name: "5 hours", used: 95, remaining: 5, display: "95% used" }],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    const list = await screen.findByLabelText("订阅账号列表");
    expect(within(list).getByText("甲")).toBeInTheDocument();
    expect(within(list).getByText("乙")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "按状态筛选账号" })).toBeNull();
  });

  it("筛着筛着这一类没了，就说清楚并给一条「看全部」的路", async () => {
    const tight = [
      ...[1, 2].map((n) => ({
        agent: "claude",
        user: `ready${n}@example.com`,
        alias: `宽裕的 ${n}`,
        active: true,
        on: n === 1,
        windows: [{ name: "5 hours", used: 20, remaining: 80, display: "20% used" }],
        readAt: new Date().toISOString(),
      })),
      ...[3, 4].map((n) => ({
        agent: "codex",
        user: `mid${n}@example.com`,
        alias: `一般的 ${n}`,
        active: false,
        on: false,
        windows: [{ name: "week", used: 60, remaining: 40, display: "60% used" }],
        readAt: new Date().toISOString(),
      })),
      {
        agent: "codex",
        user: "tight@example.com",
        alias: "快用完的",
        active: false,
        on: false,
        windows: [{ name: "week", used: 88, remaining: 12, display: "88% used" }],
        readAt: new Date().toISOString(),
      },
      {
        agent: "qoder",
        user: "q@example.com",
        alias: "国内号",
        active: true,
        on: true,
        windows: [{ name: "Month", used: 20, remaining: 80, display: "20% used" }],
        readAt: new Date().toISOString(),
      },
    ];
    // 同一份夹具对象：重读一次之后「快用完的」不再紧张，分类就空了。
    const accountsReply = { ok: true, stdout: JSON.stringify(tight), stderr: "" };
    installBridge({}, { "accounts --json": accountsReply });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    const bar = await screen.findByRole("group", { name: "按状态筛选账号" });
    fireEvent.click(within(bar).getByRole("button", { name: /^快用完/ }));
    expect(within(screen.getByLabelText("订阅账号列表")).getByText("快用完的")).toBeInTheDocument();

    accountsReply.stdout = JSON.stringify(
      tight.map((row) => ({
        ...row,
        windows: [{ name: "week", used: 20, remaining: 80, display: "20% used" }],
      })),
    );
    fireEvent.click(screen.getByRole("button", { name: /重读全部/ }));

    expect(
      await screen.findByText(/这个筛选下没有快用完的账号/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "看全部" }));
    expect(within(screen.getByLabelText("订阅账号列表")).getByText("国内号")).toBeInTheDocument();
  });

  it("余额提醒也走同一个设置：选一个数额就写 balanceAlert，并说清按各自币种算", async () => {
    const { calls } = installBridge({}, {
      "settings list --json": {
        ok: true,
        stdout: JSON.stringify([
          { key: "usageAlert", value: 0 },
          { key: "resetReminder", value: 0 },
          { key: "balanceAlert", value: 0 },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    const select = (await screen.findByLabelText("余额快用完时提醒")) as HTMLSelectElement;
    expect(select.value).toBe("0");

    fireEvent.change(select, { target: { value: "5" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "balanceAlert", "5"]));
    expect(await screen.findByText(/已记下：余额低到 5 或更少时提醒一次/)).toBeInTheDocument();
  });

  it("国内端登录之后，额度写在它自己的卡片上，不用去上面的列表里找", async () => {
    installBridge({}, {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            agent: "workbuddy",
            user: "me@example.com",
            alias: "腾讯号",
            plan: "免费",
            active: true,
            on: true,
            windows: [
              { name: "Month", used: 3000, remaining: 7000, amount: 3000, limit: 10000, unit: "credits", display: "" },
            ],
            readAt: new Date().toISOString(),
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 同一句会在两处出现：订阅账号那一行按窗口报，国内端卡片报它自己最紧的窗口；
    // 两处说的是同一句话，才算「一个数字，不打架」。
    const shown = await screen.findAllByText("剩 7,000 点");
    expect(shown.length).toBeGreaterThanOrEqual(2);
    expect(shown.some((node) => node.closest("button") !== null)).toBe(true);
    // 有额度时右侧就让给徽标，不再重复「已登录」；悬停里能读到是哪个账号。
    const inCard = shown.find((node) => node.closest("button") !== null)!;
    expect(inCard.getAttribute("title")).toContain("腾讯号");
  });

  it("上次读到的来源先画出来，不等这一次的读取", async () => {
    // 真机上 `providers` 要 600ms 上下：打开页面时先拿上次的原话画一版，读回来再替换。
    // 这里让这一次的读取永远不返回，看首屏是否还画得出来。
    vi.stubEnv("MODE", "production");
    localStorage.setItem(
      "heming.modelpage.v2.providers",
      JSON.stringify({
        at: Date.now(),
        text: "  cached custom  cached  https://cache.example  ● •••••••  2 models  ",
      }),
    );
    const calls: string[][] = [];
    const cli = vi.fn(async (args: string[]) => {
      calls.push(args);
      if (args[0] === "providers") return new Promise(() => {});
      return { ok: true, stdout: "ok", stderr: "" };
    });
    installBridge({ cli });

    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("cached")).toBeInTheDocument();

    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it("上次读到的智能体列表也先画出来", async () => {
    vi.stubEnv("MODE", "production");
    localStorage.setItem(
      "heming.modelpage.v2.agents",
      JSON.stringify({
        at: Date.now(),
        text: "  Cached Agent       —  ·  effort —   ~/.cached/settings.json\n",
      }),
    );
    const cli = vi.fn(async (args: string[]) => {
      if (args[0] === "ls") return new Promise(() => {});
      return { ok: true, stdout: "ok", stderr: "" };
    });
    installBridge({ cli });

    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    expect(await screen.findByText("Cached Agent")).toBeInTheDocument();

    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it("首屏不等额度：订阅账号还在读的时候，模型列表已经能用了", async () => {
    // 内核每条命令都要起一个进程（实测 280–630ms）；额度这类慢一步的东西
    // 不该把整页拖住，所以这里让它永远不返回，看首屏还出不出得来。
    const hanging = vi.fn(async (args: string[]) => {
      calls.push(args);
      if (args[0] === "accounts" || args[0] === "quota") return new Promise(() => {});
      if (args[0] === "providers") {
        return { ok: true, stdout: "  mock custom  mock  127.0.0.1:39001  ● •••••••  1 models  ", stderr: "" };
      }
      if (args[0] === "ls") return { ok: true, stdout: "  Claude Code       —  ·  effort —   ~/.claude/settings.json\n", stderr: "" };
      return { ok: true, stdout: "ok", stderr: "" };
    });
    const { calls } = installBridge({ cli: hanging });
    render(<ModelPage />);
    expect(await screen.findByText("deepseek/deepseek-chat")).toBeInTheDocument();
    expect(screen.queryByTestId("page-fallback")).not.toBeInTheDocument();
    // 慢的那些确实发出去了，只是没挡住首屏。
    expect(calls.some((call) => call[0] === "accounts")).toBe(true);
  });

  it("已经知道有哪些模型时，不再先摆骨架等来源读完", async () => {
    // 模型清单来自本地 store，来源那几条命令还没回来时它就已经能画了。
    // 骨架只该留给「什么都不知道」的那一屏，否则每次打开都白等半秒。
    const cli = vi.fn(async (args: string[]) => {
      if (args[0] === "providers") return new Promise(() => {});
      return { ok: true, stdout: "ok", stderr: "" };
    });
    installBridge({ cli });

    render(<ModelPage />);
    expect(await screen.findByText("deepseek/deepseek-chat")).toBeInTheDocument();
    expect(screen.queryByLabelText("正在读取模型")).not.toBeInTheDocument();
  });

  it("来源页把 Key 与套餐的余额也列出来：订阅之外的额度不再只有终端里看得到", async () => {    installBridge({}, {
      "quota --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            provider: "deepseek",
            name: "DeepSeek",
            kind: "balance",
            windows: [],
            balance: "¥2.60",
            last: true,
          },
          { provider: "claude", name: "Claude", kind: "subscription", windows: [] },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("其余来源的额度")).toBeInTheDocument();
    expect(await screen.findByText("¥2.60")).toBeInTheDocument();
    // 订阅在「订阅账号」卡里按账号列，这里不再重复一遍。
    const list = screen.getByLabelText("其余来源的额度");
    expect(within(list).queryByText("Claude")).not.toBeInTheDocument();
    expect(within(list).getByText("DeepSeek")).toBeInTheDocument();
  });

  it("来源行能动手的地方就写着它的额度，同一份额度不再在两张卡里各说一遍", async () => {
    installBridge({}, {
      "quota --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            provider: "mock",
            name: "Mock",
            kind: "plan",
            plan: "Coding",
            windows: [
              { name: "5 hours", used: 70, remaining: 30, display: "70% used" },
            ],
            last: true,
          },
          {
            provider: "deepseek",
            name: "DeepSeek",
            kind: "balance",
            windows: [],
            balance: "¥2.60",
            last: true,
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    // 有来源行的那一份，额度就写在那一行里。
    const row = (await screen.findByText("mock")).closest("li")!;
    expect(within(row).getByText("剩 30%")).toBeInTheDocument();
    // 没有来源行的（钱包余额）才留在「其余来源的额度」里，且不再重复 mock。
    const list = await screen.findByLabelText("其余来源的额度");
    expect(within(list).getByText("DeepSeek")).toBeInTheDocument();
    expect(within(list).queryByText("Mock")).not.toBeInTheDocument();
  });

  it("来源页把额度走向收成一句话：最急的那份写在标题下，想看曲线再展开", async () => {
    const now = Date.now();
    const hour = 60 * 60 * 1000;
    const at = (hoursAgo: number): string => new Date(now - hoursAgo * hour).toISOString();
    installBridge({}, {
      "quota history --days 7 --json": {
        ok: true,
        stdout: JSON.stringify([
          {
            provider: "claude",
            user: "work@example.com",
            lines: [
              {
                name: "5 hours",
                points: [
                  { at: at(4), left: 96 },
                  { at: at(3), left: 80 },
                  { at: at(2), left: 64 },
                  { at: at(1), left: 46 },
                  { at: at(0), left: 30 },
                ],
              },
            ],
          },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    // 收起来时只留一句结论：曲线本身不在 DOM 里。
    expect(await screen.findByText("额度走向")).toBeInTheDocument();
    expect(screen.getByText(/Claude work@example\.com（5 小时）照这个速度/)).toBeInTheDocument();
    expect(screen.queryByLabelText("额度走向")).toBeNull();
    const toggle = screen.getByRole("button", { name: "展开走向" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);
    const trend = await screen.findByLabelText("额度走向");
    expect(within(trend).getByText("剩 30%")).toBeInTheDocument();
    expect(within(trend).getByText(/^5 小时：照这个速度，/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "收起走向" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "收起走向" }));
    expect(screen.queryByLabelText("额度走向")).toBeNull();
  });

  it("额度走向能换天数：选了 30 天就拿 30 天去问内核", async () => {
    const now = Date.now();
    const hour = 60 * 60 * 1000;
    const points = [
      { at: new Date(now - 4 * hour).toISOString(), left: 96 },
      { at: new Date(now - 3 * hour).toISOString(), left: 80 },
      { at: new Date(now - 2 * hour).toISOString(), left: 64 },
      { at: new Date(now - 1 * hour).toISOString(), left: 46 },
      { at: new Date(now).toISOString(), left: 30 },
    ];
    const { calls } = installBridge({}, {
      "quota history --days 7 --json": {
        ok: true,
        stdout: JSON.stringify([{ provider: "claude", lines: [{ name: "5 hours", points }] }]),
        stderr: "",
      },
      "quota history --days 30 --json": {
        ok: true,
        stdout: JSON.stringify([{ provider: "claude", lines: [{ name: "week", points }] }]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    const select = await screen.findByLabelText<HTMLSelectElement>("额度走向看几天");
    expect(select.value).toBe("7");

    fireEvent.change(select, { target: { value: "30" } });
    await waitFor(() => expect(calls).toContainEqual(["quota", "history", "--days", "30", "--json"]));
    // 换档之后画的是 30 天那份：窗口名从「5 小时」变成「每周」。
    expect(await screen.findByText(/（每周）/)).toBeInTheDocument();
    expect(select.value).toBe("30");
  });

  it("没有历史读数时整张「额度走向」卡都不出现", async () => {
    installBridge({}, {
      "quota history --days 7 --json": { ok: true, stdout: "[]", stderr: "" },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    expect(await screen.findByText("订阅账号")).toBeInTheDocument();
    expect(screen.queryByText("额度走向")).not.toBeInTheDocument();
  });

  it("国内端的登录失效时，卡片直接说「重新登录」，不装作还有额度", async () => {    installBridge({}, {
      "accounts --json": {
        ok: true,
        stdout: JSON.stringify([
          { agent: "qoder", user: "me@example.com", alias: "阿里号", active: false, on: false, lapsed: "token expired" },
        ]),
        stderr: "",
      },
    });
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    const name = await screen.findByText("Qoder");
    const card = name.closest("button");
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText("登录已失效")).toBeInTheDocument();
    expect(within(card as HTMLElement).getByText("重新登录")).toBeInTheDocument();
  });

  it("来源页顶上有「跳到哪一块」：六块都在页上，点了不报错也不换页签", async () => {
    installBridge();
    render(<ModelPage />);
    const nav = screen.getByRole("navigation", { name: "跳到来源页的某一块" });
    for (const label of ["服务商", "订阅", "国产端", "已添加", "模型清单"]) {
      expect(within(nav).getByRole("button", { name: label })).toBeInTheDocument();
    }
    // “可用模型”那一段只在有来源时才有内容，桥里没有来源时它不渲染，所以只查前四个。
    const present = ["source-presets", "source-subs", "source-domestic", "source-added"];
    const missing = present.filter((id) => document.getElementById(id) === null);
    expect(missing).toEqual([]);
    // 点了就只是滚过去：不切页签（来源还是当前页签）。
    fireEvent.click(within(nav).getByRole("button", { name: "模型清单" }));
    expect(screen.getByRole("tab", { name: "来源" })).toHaveAttribute("aria-selected", "true");
  });

  it("从常见客户端抄一份请求头：只填进草稿，保存时才发出去", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    // 先自己写一行，抄预设时不该被盖掉。
    const box = screen.getByLabelText("自定义请求头") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "X-Title: 我自己的" } });
    fireEvent.change(screen.getByLabelText("抄一份常见客户端的请求头"), {
      target: { value: "Cherry Studio" },
    });

    // 抄进来的两份头都在草稿里，自己的那行没被盖。
    expect((screen.getByLabelText("自定义请求头") as HTMLTextAreaElement).value).toBe(
      "X-Title: 我自己的\nHTTP-Referer: https://cherry-ai.com",
    );
    // 抄的时候什么都没发。
    expect(calls.some((call) => call[0] === "provider" && call[1] === "set")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "set",
        "mock",
        "header.X-Title=我自己的",
        "header.HTTP-Referer=https://cherry-ai.com",
      ]),
    );
  });

  it("网页搜索用谁：选中就保存，清空就清回默认", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("网页搜索用谁（可选）").closest("summary") as HTMLElement);

    // 没设置过时，一句话说清「和鸣自己挑、先问来源自己的搜索、思考档用默认」。
    expect(
      screen.getByText(/现在：和鸣自己挑一个会搜网的模型；先问来源自己的搜索；思考档按它自己的默认。/),
    ).toBeTruthy();

    // 先问谁：先问搜索 API。
    fireEvent.change(screen.getByLabelText("先问谁"), { target: { value: "api" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "searchFirst", "api"]));

    // 搜网用谁：不叫模型去搜，只走搜索 API。
    fireEvent.change(screen.getByLabelText("搜网用谁"), { target: { value: "off" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "searcher", "off"]));

    // 思考档：挑一个就发，选回「用它自己的默认」就 reset（settings set 不收空值）。
    fireEvent.change(screen.getByLabelText("搜索时想多深"), { target: { value: "high" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "searcherEffort", "high"]));
    fireEvent.change(screen.getByLabelText("搜索时想多深"), { target: { value: "" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "reset", "searcherEffort"]));
  });

  it("网络代理：跟随环境发 reset，直连发 direct，自定义发地址", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    // UPG-MODEL-DESIGN-002：更多设置已收成单级页签，直接切到「网络代理」。
    fireEvent.click(screen.getByRole("tab", { name: "网络代理" }));

    // 默认是「跟随系统」：这时保存＝把 proxy 清回默认值，不是发一个空串。
    expect(screen.getByText(/现在：跟着系统的环境变量走/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "保存代理设置" }));
    await waitFor(() => expect(calls).toContainEqual(["settings", "reset", "proxy"]));

    // 直连。
    fireEvent.change(screen.getByLabelText("代理怎么走"), { target: { value: "direct" } });
    fireEvent.click(screen.getByRole("button", { name: "保存代理设置" }));
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "proxy", "direct"]));

    // 自定义：地址不合法时按钮是死的，填对了才发。
    fireEvent.change(screen.getByLabelText("代理怎么走"), { target: { value: "custom" } });
    const button = screen.getByRole("button", { name: "保存代理设置" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("代理地址"), { target: { value: "http://127.0.0.1:7890" } });
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "proxy", "http://127.0.0.1:7890"]));
  });

  it("运行页的可选设置收成单级页签：一次只看一块，切页签不丢输入", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));

    // UPG-MODEL-DESIGN-002：原来是「详情里再套 5 个 details」的三层折叠，
    // 现在是单级页签检视器——一排页签 + 一个可见面板。
    const tablist = screen.getByRole("tablist", { name: "更多设置" });
    expect(tablist).toBeTruthy();
    const tabNames = screen
      .getAllByRole("tab")
      .map((tab) => tab.textContent)
      .filter((name) => ["资源库与网页搜索", "网关密钥", "会话与启动器", "高级命令", "网络代理"].includes(name ?? ""));
    expect(tabNames).toEqual(["资源库与网页搜索", "网关密钥", "会话与启动器", "高级命令", "网络代理"]);

    // 默认停在「资源库与网页搜索」，其余面板挂在 DOM 里但 hidden。
    const current = screen.getByRole("tab", { name: "资源库与网页搜索" });
    expect(current).toHaveAttribute("aria-selected", "true");
    const resourcesPanel = document.getElementById("more-panel-resources");
    const gatewayPanel = document.getElementById("more-panel-gateway");
    expect(resourcesPanel).not.toBeNull();
    expect(resourcesPanel).not.toHaveAttribute("hidden");
    expect(gatewayPanel).toHaveAttribute("hidden");

    fireEvent.click(screen.getByRole("tab", { name: "网关密钥" }));
    expect(screen.getByRole("tab", { name: "网关密钥" })).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("more-panel-gateway")).not.toHaveAttribute("hidden");
    expect(screen.getByRole("tab", { name: "资源库与网页搜索" })).toHaveAttribute("aria-selected", "false");
  });

  it("高级命令在「运行」里：流式输出写进面板", async () => {
    const { bridge, calls, emit } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("高级命令"));
    fireEvent.change(screen.getByLabelText("命令"), { target: { value: "providers" } });
    fireEvent.click(screen.getByRole("button", { name: "运行" }));
    await waitFor(() => expect(bridge.cliStart).toHaveBeenCalledWith(["providers"]));
    emit({ runId: "cli-1", type: "start", args: ["providers"] });
    emit({ runId: "cli-1", type: "stdout", text: "line one\n" });
    await waitFor(() => expect(screen.getByLabelText("命令输出")).toHaveTextContent("line one"));
    expect(calls).toContainEqual(["providers"]);
  });
});

describe("ModelPage · 高级表单（来源 / 分组规则 / 模型目录）", () => {
  it("来源高级：更新 Key 与保存设置都走对应命令", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.change(screen.getByLabelText("更新 Key"), { target: { value: "sk-new" } });
    fireEvent.click(screen.getByRole("button", { name: "更新 Key" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "key", "mock", "sk-new"]));

    fireEvent.change(screen.getByLabelText("来源分发策略"), { target: { value: "rotate" } });
    fireEvent.change(screen.getByLabelText("错误处理"), { target: { value: "pass" } });
    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "set", "mock", "routing=rotate", "errors=pass"]),
    );
  });

  it("自定义请求头：一行一个，值留空就是删掉这个头", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    fireEvent.change(screen.getByLabelText("自定义请求头"), {
      target: { value: "X-Trace: abc\nX-Old:" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "set",
        "mock",
        "header.X-Trace=abc",
        "header.X-Old=",
      ]),
    );
  });

  it("自定义请求头：看不懂的那行点出来，看得懂的照发", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    fireEvent.change(screen.getByLabelText("自定义请求头"), {
      target: { value: "X-Trace: abc\n这不是头" },
    });
    expect(screen.getByText(/这几行看不懂/)).toHaveTextContent("这不是头");
    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "set", "mock", "header.X-Trace=abc"]),
    );
  });

  it("来源高级里的可选设置收成单级页签：请求、调流、清单、画像、开关", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    // 不再叠三层折叠：一排页签 + 一个可见面板，一次只看一块。
    const tablist = screen.getByRole("tablist", { name: "mock 的可选设置" });
    expect(tablist).not.toBeNull();
    expect(within(tablist).getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "请求",
      "调流",
      "清单",
      "画像",
      "开关",
    ]);
    expect(screen.getByRole("tab", { name: "请求" })).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("provider-mock-flow")).toHaveAttribute("hidden");
    fireEvent.click(screen.getByRole("tab", { name: "调流" }));
    expect(document.getElementById("provider-mock-flow")).not.toHaveAttribute("hidden");
    expect(document.getElementById("provider-mock-request")).toHaveAttribute("hidden");
  });

  it("调流：只发填过的项，一项一条命令，留空的不动", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "调流" }));

    // 一项都没填时不给按：留空是「这次不改」，不是「改回默认」。
    expect(screen.getByRole("button", { name: "保存调流" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("每分钟请求"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("同时用几个账号"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("排队"), { target: { value: "20:30" } });
    fireEvent.click(screen.getByRole("button", { name: "保存调流（3 项）" }));

    await waitFor(() => expect(calls).toContainEqual(["provider", "at-once", "mock", "3"]));
    expect(calls).toContainEqual(["provider", "rpm", "mock", "20"]);
    expect(calls).toContainEqual(["provider", "queue", "mock", "20", "30"]);
    // 没填的两项一条都不发。
    expect(calls.some((call) => call[0] === "provider" && call[1] === "quota-rest")).toBe(false);
    expect(calls.some((call) => call[0] === "provider" && call[1] === "rest-cap")).toBe(false);
  });

  it("调流：看不懂的那格点出来，能看懂的先发", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "调流" }));

    fireEvent.change(screen.getByLabelText("每分钟请求"), { target: { value: "二十" } });
    fireEvent.change(screen.getByLabelText("排队"), { target: { value: "5" } });
    expect(screen.getByText(/这几格看不懂/)).toHaveTextContent("每分钟请求");

    fireEvent.click(screen.getByRole("button", { name: "保存调流" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "queue", "mock", "5"]));
    expect(calls.some((call) => call[0] === "provider" && call[1] === "rpm")).toBe(false);
  });

  it("清单规矩：列不列、多久刷、新模型怎么收，一项一条命令", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "清单" }));

    // 三项都没选时不给按：不选就是这次不改。
    expect(screen.getByRole("button", { name: "保存清单规矩" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("列给智能体"), { target: { value: "no" } });
    fireEvent.change(screen.getByLabelText("多久自己刷一次清单"), { target: { value: "6h" } });
    fireEvent.change(screen.getByLabelText("新模型自动收"), {
      target: { value: "claude-*, gpt-4o*" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存清单规矩（3 项）" }));

    await waitFor(() => expect(calls).toContainEqual(["provider", "listed", "mock", "no"]));
    expect(calls).toContainEqual(["provider", "refresh-every", "mock", "6h"]);
    expect(calls).toContainEqual([
      "provider",
      "auto-include",
      "mock",
      "claude-*",
      "gpt-4o*",
    ]);
  });

  it("清单规矩：填 none 就是清空自动收的规则", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "清单" }));

    fireEvent.change(screen.getByLabelText("新模型自动收"), { target: { value: "none" } });
    fireEvent.click(screen.getByRole("button", { name: "保存清单规矩（1 项）" }));

    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "auto-include", "mock", "none"]),
    );
    // 另外两项没选，一条都不发。
    expect(calls.some((call) => call[0] === "provider" && call[1] === "listed")).toBe(false);
    expect(calls.some((call) => call[0] === "provider" && call[1] === "refresh-every")).toBe(false);
  });

  it("端的小开关：没选就不发，选了就合成一条 provider set", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "开关" }));

    // 三格都是「不改」时不给按。
    expect(screen.getByRole("button", { name: "保存这几项" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("网页搜索由谁做"), { target: { value: "yes" } });
    fireEvent.change(screen.getByLabelText("上下文压缩由谁做"), { target: { value: "native" } });
    fireEvent.click(screen.getByRole("button", { name: "保存这几项" }));

    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "set", "mock", "search=yes", "compaction=native"]),
    );
  });
  it("它是什么：四项合成一条 provider set，看不懂的窗口不发", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.click(screen.getByRole("tab", { name: "画像" }));

    // 一项都没选时不给按。
    expect(screen.getByRole("button", { name: "保存这些设置" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("这个来源怎么算钱"), { target: { value: "yes" } });
    fireEvent.change(screen.getByLabelText("上下文带宽"), { target: { value: "272k" } });
    fireEvent.change(screen.getByLabelText("族标签"), { target: { value: "fast" } });
    fireEvent.change(screen.getByLabelText("原文照发"), { target: { value: "yes" } });
    fireEvent.click(screen.getByRole("button", { name: "保存这些设置" }));

    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "set",
        "mock",
        "free=yes",
        "context=272k",
        "family=fast",
        "unmasked=yes",
      ]),
    );

    // 窗口写错：当场点出来，一条都不发。
    calls.length = 0;
    fireEvent.change(screen.getByLabelText("上下文带宽"), { target: { value: "很多" } });
    expect(screen.getByText(/这几格看不懂/)).toHaveTextContent("上下文带宽");
    expect(screen.getByRole("button", { name: "保存这些设置" })).toBeDisabled();
    expect(calls.some((call) => call[1] === "set")).toBe(false);
  });

  it("读回来源现状：设过什么写在折叠里，能一把拉下来改", async () => {
    const { calls } = installBridge(
      {},
      {
        "provider show mock": {
          ok: true,
          stdout:
            "  chat       https://api.mock.test/v1\n" +
            "  unmasked   yes  Settings' redaction leaves its requests as written\n" +
            "  free       yes  counted free by Free first and Cheapest routing\n" +
            "  header     X-Trace: abc\n" +
            "  refresh    every 6h  the gateway fetches its list by itself\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    // 一句话说清现在设了什么（读的是 provider show，不是猜）。
    expect(await screen.findByText("现在设着：请求头 X-Trace；算免费；原文照发；每 6h 刷清单")).toBeInTheDocument();

    // 拉下来改：一行一个填进多行框，再保存就是同一份内容。
    fireEvent.click(screen.getByRole("button", { name: "拉下来改" }));
    const input = screen.getByLabelText("自定义请求头") as HTMLTextAreaElement;
    expect(input.value).toBe("X-Trace: abc");
    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "set", "mock", "header.X-Trace=abc"]),
    );
  });

  it("保存来源设置之后，余额卡与走向图也跟着重读（写命令会动到 Key 和限额）", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    fireEvent.change(screen.getByLabelText("来源分发策略"), { target: { value: "rotate" } });
    fireEvent.change(screen.getByLabelText("错误处理"), { target: { value: "pass" } });
    calls.length = 0;
    fireEvent.click(screen.getByRole("button", { name: "保存请求设置" }));

    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "set", "mock", "routing=rotate", "errors=pass"]),
    );
    expect(calls).toContainEqual(["quota", "--json"]);
    expect(calls).toContainEqual(["quota", "history", "--days", "7", "--json"]);
  });

  it("来源是落地页：额度、插件、账号那几路进页面就读，且只读一遍", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    await screen.findByText(/deepseek\/deepseek-chat/);

    // d.357：来源并成落地页之后，它要用的几路不再等「点进来源」——页面本身就是来源。
    for (const args of [
      ["quota", "--json"],
      ["quota", "auto-reset"],
      ["plugin", "list", "--json"],
      ["accounts", "discovery"],
    ]) {
      await waitFor(() => expect(calls).toContainEqual(args));
    }
    // 读一次就够：重渲染不该再打一遍（sourcesWarm 记着）
    expect(calls.filter((args) => args[0] === "quota" && args[1] === "--json")).toHaveLength(1);
  });

  it("页头重读之后在「来源 / 运行」之间来回切，不会把同几路再读一遍", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    await screen.findByText(/deepseek\/deepseek-chat/);

    fireEvent.click(screen.getByRole("button", { name: /重读全部/ }));
    await waitFor(() => expect(calls).toContainEqual(["quota", "--json"]));

    calls.length = 0;
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("订阅账号");
    expect(calls).not.toContainEqual(["quota", "--json"]);
    expect(calls).not.toContainEqual(["plugin", "list", "--json"]);
  });

  it("页头那个按钮真的重读整页：额度、走向、插件、设置都在里面", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    await screen.findByText(/deepseek\/deepseek-chat/);

    calls.length = 0;
    fireEvent.click(screen.getByRole("button", { name: /重读全部/ }));

    await waitFor(() => expect(calls).toContainEqual(["quota", "history", "--days", "7", "--json"]));
    for (const args of [
      ["providers"],
      ["accounts", "--json"],
      ["quota", "--json"],
      ["plugin", "list", "--json"],
      ["settings", "list", "--json"],
      ["ls"],
      ["accounts", "discovery"],
    ]) {
      expect(calls).toContainEqual(args);
    }
    expect(await screen.findByText(/已重读全部：来源、账号、额度、走向与设置/)).toBeInTheDocument();
  });

  it("重读全部会先向各家重新问一遍额度，不吃内核那一分钟缓存", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    await screen.findByText(/deepseek\/deepseek-chat/);

    calls.length = 0;
    fireEvent.click(screen.getByRole("button", { name: /重读全部/ }));

    // 订阅账号（claude）与 Key 的 provider（mock）都要问；问完才去读额度。
    await waitFor(() => expect(calls).toContainEqual(["quota", "refresh", "mock"]));
    expect(calls).toContainEqual(["quota", "refresh", "claude"]);
    expect(calls.findIndex((args) => args[0] === "quota" && args[1] === "refresh")).toBeLessThan(
      calls.findIndex((args) => args[0] === "quota" && args[1] === "--json"),
    );
  });

  it("订阅账号卡里不再有第二个「刷新」：整页只有页头一个重读入口", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "来源" }));
    expect(await screen.findByText("订阅账号")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "刷新额度" })).toBeNull();
    // 签到是另一件事，留着。
    expect(screen.getByRole("button", { name: "今日签到" })).toBeInTheDocument();
  });

  it("重读时有一段没读到，提示条就把那一段说出来", async () => {
    installBridge({}, { "quota --json": { ok: false, stdout: "", stderr: "读额度超时\n" } });
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: /重读全部/ }));

    expect(await screen.findByText("已重读，但其余额度这次没读到。")).toBeInTheDocument();
  });

  it("备用链直接写在来源行上，高级里能改也能清掉", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  mock custom  mock  127.0.0.1:39001  ● •••••••  1 models  \n" +
            "  ⤷ openrouter/deepseek-v3 → moonshot/kimi-k2  \n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));

    // 行上就有：不用展开高级才知道塌了会走谁。
    // UPG-MODEL-BADGE-005：裸文本 "→" 换成矢量箭头 + 路径 chip。
    expect(await screen.findByText("备用")).toBeInTheDocument();
    expect(screen.getByText("openrouter/deepseek-v3")).toBeInTheDocument();
    expect(screen.getByText("moonshot/kimi-k2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "高级" }));
    expect(await screen.findByLabelText("备用模型")).toHaveValue(
      "openrouter/deepseek-v3, moonshot/kimi-k2",
    );

    fireEvent.click(screen.getByRole("button", { name: "清掉备用" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "fallback", "mock", "none"]),
    );
  });

  it("点「测试」就在行上给结论：通过带耗时，失败写「连不上」", async () => {
    installBridge(
      {},
      { "provider test mock": { ok: true, stdout: "✓ mock · 1 model", stderr: "" } },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");

    fireEvent.click(screen.getByRole("button", { name: "测试" }));
    const passed = await screen.findByRole("status");
    expect(passed.textContent).toMatch(/^通过 · \d\.\d 秒$/);
    expect(passed.getAttribute("title")).toMatch(/连通正常/);
    expect(passed.className).toContain("text-success");
  });

  it("测试失败时行上写「连不上」，原因挂在悬停里", async () => {
    installBridge(
      {},
      { "provider test mock": { ok: false, stdout: "", stderr: "401 Unauthorized" } },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");

    fireEvent.click(screen.getByRole("button", { name: "测试" }));
    const failed = await screen.findByRole("status");
    expect(failed.textContent).toBe("连不上");
    expect(failed.getAttribute("title")).toContain("401 Unauthorized");
    expect(failed.className).toContain("text-danger");
  });

  it("全部测一遍：一家一家真的测，最后报「几家通、几家连不上」", async () => {
    const { calls } = installBridge(
      {},
      { "provider test mock": { ok: false, stdout: "", stderr: "401 Unauthorized" } },
    );
    render(<ModelPage />);
    await screen.findByText("mock");

    fireEvent.click(screen.getByRole("button", { name: "全部测一遍" }));
    expect(
      await screen.findByText("全部测过：0 家通，1 家连不上（原因在各自那行上）。"),
    ).toBeInTheDocument();
    expect(calls).toContainEqual(["provider", "test", "mock"]);
    // 告警条自己也是 role=status，所以按文案找那一格，而不是假定只有一格。
    expect(
      (await screen.findAllByRole("status")).some((el) => el.textContent === "连不上"),
    ).toBe(true);
  });

  it("全部测一遍：都通的时候就说都通，不说「0 家连不上」", async () => {
    installBridge(
      {},
      { "provider test mock": { ok: true, stdout: "✓ mock · 1 model", stderr: "" } },
    );
    render(<ModelPage />);
    await screen.findByText("mock");

    fireEvent.click(screen.getByRole("button", { name: "全部测一遍" }));
    expect(await screen.findByText("全部测过：1 家都通。")).toBeInTheDocument();
  });

  it("运行页顶上有「跳到哪一块」：每块都在页上，点了不报错也不换页签", async () => {
    installBridge({}, {});
    render(<ModelPage />);
    await screen.findByText("mock");

    fireEvent.click(screen.getByRole("tab", { name: "运行" }));

    const nav = await screen.findByRole("navigation", { name: "跳到运行页的某一块" });
    const labels = ["轨迹", "智能体", "路由分组", "用量", "备份与同步", "更多"];
    for (const label of labels) {
      expect(within(nav).getByRole("button", { name: label })).toBeInTheDocument();
    }

    // 每个按钮指向的那一块确实在页上——id 与 RUN_ANCHORS 对得上，才叫「跳得到」。
    for (const id of ["run-trace", "run-agents", "run-groups", "run-usage", "run-backup", "run-more"]) {
      expect(document.getElementById(id)).not.toBeNull();
    }

    // jsdom 里没有 scrollIntoView；点一下只该静默跳过，不该抛错，也不该切走页签。
    fireEvent.click(within(nav).getByRole("button", { name: "用量" }));
    expect(screen.getByRole("tab", { name: "运行" })).toHaveAttribute("aria-selected", "true");
  });

  it("来源模型清单：显示这个来源暴露的模型，增删与整套切换都走 provider models", async () => {
    const { calls } = installBridge(
      {},
      {
        "provider show mock": {
          ok: true,
          stdout:
            "  chat       https://api.mock.test/v1\n" +
            "  models     2 exposed of 2 from api.mock.test · fetched Nov 13\n" +
            "             mock/mock-model  Mock 一号\n" +
            "             mock/mock-mini   Mock Mini\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "来源" }));
    await screen.findByText("mock");
    fireEvent.click(screen.getByRole("button", { name: "高级" }));

    expect(await screen.findByText("Mock 一号")).toBeInTheDocument();
    expect(screen.getByText(/2 exposed of 2 from api.mock.test/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "移除模型 mock/mock-mini" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "models", "mock", "-mock/mock-mini"]),
    );

    fireEvent.change(screen.getByLabelText("添加模型"), {
      target: { value: "mock/mock-large" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加模型" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "models", "mock", "+mock/mock-large"]),
    );

    fireEvent.click(screen.getByRole("button", { name: "每个系列只要最新" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "models", "mock", "best"]));

    fireEvent.click(screen.getByRole("button", { name: "重新读取" }));
    await waitFor(() => expect(calls).toContainEqual(["provider", "refresh", "mock"]));
  });

  it("全局模型设置：后缀、压缩窗口、窗口上限各走一条命令", async () => {
    const { calls } = installBridge(
      {},
      {
        "model suffix": { ok: true, stdout: 'on · agents\' lists name a model with its provider\n', stderr: "" },
        "model compact": {
          ok: true,
          stdout:
            "on · Codex, Claude Code and Grok Build compact at 200K on a longer window · magpie model compact off\n",
          stderr: "",
        },
        "model context-cap": {
          ok: true,
          stdout: "off · every model takes its own window · magpie model context-cap <size>\n",
          stderr: "",
        },
        // 裸 `model` 打 usage：里面有没有 `model context-cap` 这一行，决定摆不摆那块。
        model: {
          ok: true,
          stdout:
            "magpie model name <provider/model>             the name the model goes by\n" +
            "magpie model context-cap <size>                no model is told a longer window\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    const summary = await screen.findByText(/全局模型设置 · 压缩到 200K/);
    fireEvent.click(summary);
    expect(screen.getByText(/名字后缀 · 带来源（「Sol · OpenAI」）/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("模型名字后缀"), { target: { value: "off" } });
    fireEvent.click(screen.getByRole("button", { name: "保存后缀" }));
    await waitFor(() => expect(calls).toContainEqual(["model", "suffix", "off"]));

    fireEvent.change(screen.getByLabelText("压缩窗口"), { target: { value: "on" } });
    fireEvent.change(screen.getByLabelText("压缩到（如 500k）"), { target: { value: "500k" } });
    fireEvent.click(screen.getByRole("button", { name: "保存压缩" }));
    await waitFor(() => expect(calls).toContainEqual(["model", "compact", "500k"]));

    fireEvent.change(screen.getByLabelText("窗口上限（如 200k，或 all）"), {
      target: { value: "200k" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存上限" }));
    await waitFor(() => expect(calls).toContainEqual(["model", "context-cap", "200k"]));

    fireEvent.click(screen.getByRole("button", { name: "关掉上限" }));
    await waitFor(() => expect(calls).toContainEqual(["model", "context-cap", "off"]));
  });

  it("内核不认识窗口上限时，这一块不摆，也不发那条注定失败的命令", async () => {
    const { calls } = installBridge(
      {},
      {
        "model suffix": { ok: true, stdout: "on · agents' lists name a model with its provider\n", stderr: "" },
        "model compact": { ok: true, stdout: "off · every window is whole\n", stderr: "" },
        // 真实内核（heming.d.107）的 usage：没有任何 context-cap 字样。
        model: {
          ok: false,
          stdout: "",
          stderr:
            'magpie: unknown command "context-cap"\n' +
            "usage:\n" +
            "  magpie model name <provider/model>             the name the model goes by\n",
        },
      },
    );
    render(<ModelPage />);
    const summary = await screen.findByText(/全局模型设置/);
    fireEvent.click(summary);
    expect(screen.queryByLabelText("窗口上限（如 200k，或 all）")).toBeNull();
    expect(screen.queryByRole("button", { name: "关掉上限" })).toBeNull();
    // 后缀与压缩仍然在：不因为一块不认得就整块收起。
    expect(screen.getByLabelText("模型名字后缀")).toBeInTheDocument();
    expect(calls).not.toContainEqual(["model", "context-cap"]);
  });

  it("看图与画图模型：读现在的选择，换看图模型、关掉画图模型", async () => {
    const { calls } = installBridge(
      {},
      {
        // 看图 / 画图这两项现在从这份表里读，不再各发一条 `settings get`。
        "settings list --json": {
          ok: true,
          stdout: JSON.stringify([
            { key: "vision", type: "string", value: "", default: "" },
            { key: "visionEffort", type: "string", value: "", default: "" },
            { key: "imageGen", type: "string", value: "relay/relay-draw", default: "" },
          ]),
          stderr: "",
        },
      },
    );
    useLlmStore.setState({
      models: [
        {
          id: "deepseek/deepseek-chat",
          name: "DeepSeek Chat",
          ownedBy: "deepseek",
          reasoningLevels: ["low", "high"],
          vision: true,
        },
      ],
    });
    render(<ModelPage />);

    fireEvent.click(await screen.findByText("看图与画图模型"));
    const vision = screen.getByLabelText("看图模型") as HTMLSelectElement;
    await waitFor(() => expect(vision.value).toBe(""));
    await waitFor(() => expect(screen.getByLabelText("画图模型")).toHaveValue("relay/relay-draw"));

    fireEvent.change(vision, { target: { value: "deepseek/deepseek-chat" } });
    await waitFor(() => expect(calls).toContainEqual(["settings", "set", "vision", "deepseek/deepseek-chat"]));

    // 思考档的选项来自选中的看图模型（上面的 reasoningLevels），清空写 reset。
    const effort = screen.getByLabelText("看图模型的思考档") as HTMLSelectElement;
    await waitFor(() => expect(Array.from(effort.options).map((o) => o.value)).toEqual(["", "low", "high"]));
    fireEvent.change(effort, { target: { value: "high" } });
    await waitFor(() =>
      expect(calls).toContainEqual(["settings", "set", "visionEffort", "high"]),
    );

    fireEvent.click(screen.getByRole("button", { name: "关掉" }));
    await waitFor(() => expect(calls).toContainEqual(["settings", "reset", "imageGen"]));
  });

  it("看图与画图的那三项不另外发命令，一次 settings list 就够了", async () => {
    const { calls } = installBridge(
      {},
      {
        "settings list --json": {
          ok: true,
          stdout: JSON.stringify([
            { key: "vision", type: "string", value: "deepseek/deepseek-chat", default: "" },
            { key: "visionEffort", type: "string", value: "high", default: "" },
            { key: "imageGen", type: "string", value: "", default: "" },
          ]),
          stderr: "",
        },
      },
    );
    render(<ModelPage />);

    fireEvent.click(await screen.findByText("看图与画图模型"));
    await waitFor(() =>
      expect(screen.getByLabelText("看图模型")).toHaveValue("deepseek/deepseek-chat"),
    );
    await waitFor(() => expect(screen.getByLabelText("看图模型的思考档")).toHaveValue("high"));

    const perSettingGets = calls.filter(
      (args) => args[0] === "settings" && args[1] === "get",
    );
    expect(perSettingGets).toEqual([]);
  });

  it("模型速度档：内核支持时才摆出来，选了值才发 model tier", async () => {
    const { calls } = installBridge(
      {},
      {
        model: {
          ok: true,
          stdout: "usage:\n  magpie model tier <provider/model>   how fast the model answers\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.change(screen.getByLabelText("模型速度档"), { target: { value: "fast" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["model", "tier", "deepseek/deepseek-chat", "fast"]),
    );
  });

  it("内核不认识 model tier 时，编辑器里没有速度档", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    // 默认 mock 的裸 `model` 只回 "ok"，探测不到 `magpie model tier`。
    await waitFor(() => expect(screen.getByLabelText("上下文窗口")).toBeTruthy());
    expect(screen.queryByLabelText("模型速度档")).toBeNull();
  });

  it("智能体下拉只列它看得到的模型", async () => {
    useLlmStore.setState({
      profiles: [profile("deepseek/deepseek-chat"), profile("relay/relay-chat")],
    });
    installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  deepseek  deepseek  api.deepseek.com  ● sk-…  2 models\n" +
            "  relay custom  relay  relay.test        ● sk-…  1 models\n",
          stderr: "",
        },
        visible: {
          ok: true,
          stdout: "  claude        relay        1 shown, 1 not\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    const select = (await screen.findByLabelText("Claude Code 模型")) as HTMLSelectElement;
    const values = [...select.options].map((option) => option.value);
    expect(values).toContain("relay/relay-chat");
    expect(values).not.toContain("deepseek/deepseek-chat");
    expect(screen.getByText(/下拉只列它看得到的 1 个模型/)).toBeInTheDocument();
  });

  it("一次给多个工具设同一个模型：先点名会写到谁，再逐个写入", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));

    const select = await screen.findByLabelText<HTMLSelectElement>("统一设置的模型");
    expect(calls).not.toContainEqual(["claude", "deepseek/deepseek-chat"]);
    fireEvent.change(select, { target: { value: "deepseek/deepseek-chat" } });
    fireEvent.click(screen.getByRole("button", { name: "统一应用" }));

    // 写别人的配置文件之前先问一次，并把会写到的工具点名
    const dialog = await screen.findByRole("dialog", {
      name: "把 2 个工具都设成 deepseek/deepseek-chat？",
    });
    expect(dialog.textContent).toContain("Claude Code、Codex");
    expect(calls).not.toContainEqual(["claude", "deepseek/deepseek-chat"]);

    fireEvent.click(within(dialog).getByRole("button", { name: "全部写入" }));
    await waitFor(() => {
      expect(calls).toContainEqual(["claude", "deepseek/deepseek-chat"]);
      expect(calls).toContainEqual(["codex", "deepseek/deepseek-chat"]);
    });
    expect(
      await screen.findByText(/已把 2 个工具都设成 deepseek\/deepseek-chat，下次启动它们时生效/),
    ).toBeInTheDocument();
  });

  it("统一设置里有工具写不进去时，点出是哪个、带上内核原话", async () => {
    installBridge(
      {},
      {
        "codex deepseek/deepseek-chat": {
          ok: false,
          stdout: "",
          stderr: "codex: 配置文件是只读的",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));

    const select = await screen.findByLabelText<HTMLSelectElement>("统一设置的模型");
    fireEvent.change(select, { target: { value: "deepseek/deepseek-chat" } });
    fireEvent.click(screen.getByRole("button", { name: "统一应用" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "全部写入" }));

    expect(await screen.findByText(/1 个设好了，1 个没成（Codex）：codex: 配置文件是只读的/)).toBeInTheDocument();
  });

  it("只显示挑过的模型：已开启时取消就发 --show-new", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  deepseek  deepseek  api.deepseek.com  ● sk-…  2 models\n" +
            "  relay custom  relay  relay.test        ● sk-…  1 models\n",
          stderr: "",
        },
        visible: {
          ok: true,
          stdout: "  claude        deepseek, relay · only models picked   12 shown, 3 not\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    const picked = await screen.findByLabelText("Claude Code 只显示挑过的模型");
    expect(picked).toBeChecked();
    fireEvent.click(picked);
    await waitFor(() => expect(calls).toContainEqual(["visible", "claude", "--show-new"]));
  });

  it("分组规则：把「够长的请求」先交给指定模型", async () => {    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("路由分组（可选）"));
    fireEvent.change(screen.getByLabelText("规则分组"), { target: { value: "daily" } });
    fireEvent.change(screen.getByLabelText("规则模型"), { target: { value: "mock/mock-model" } });
    fireEvent.change(screen.getByLabelText("规则 token 阈值"), { target: { value: "150k" } });
    fireEvent.click(screen.getByRole("button", { name: "保存规则" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "group",
        "rule",
        "add",
        "daily",
        "use=mock/mock-model",
        "tokens=150k",
      ]),
    );
  });

  it("按模板建组：不用自己想该填哪些模型", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("路由分组（可选）"));
    fireEvent.click(screen.getByRole("button", { name: "先用便宜的" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["group", "template", "thrifty"]),
    );
  });

  it("组的设置：只发改过的那几项，留「不改」的不发", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("路由分组（可选）"));
    const apply = screen.getByRole("button", { name: "应用设置" });
    expect(apply).toBeDisabled();
    fireEvent.change(screen.getByLabelText("分组 ID"), { target: { value: "fleet" } });
    fireEvent.change(screen.getByLabelText("会话亲和"), { target: { value: "session" } });
    fireEvent.change(screen.getByLabelText("上下文带宽"), { target: { value: "272k" } });
    fireEvent.click(apply);
    await waitFor(() =>
      expect(calls).toContainEqual(["group", "set", "fleet", "stays=session", "context=272k"]),
    );
  });

  it("看分组清单：一条命令把你自己建的组和 magpie 找到的组都列出来", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("路由分组（可选）"));
    fireEvent.click(screen.getByRole("button", { name: "看分组清单" }));
    await waitFor(() => expect(calls).toContainEqual(["groups"]));
  });

  it("模型目录按来源分组，显示名与能力摘要来自网关目录", async () => {
    installBridge();
    useLlmStore.setState({
      models: [
        {
          id: "deepseek/deepseek-chat",
          name: "DeepSeek Chat",
          ownedBy: "deepseek",
          contextWindow: 128000,
          maxOutputTokens: 8192,
          reasoningLevels: ["low", "high"],
          vision: true,
        },
      ],
    });
    render(<ModelPage />);
    // 显示名优先，模型 ID 降为副行；两者都还在，方便核对写给命令的是哪个。
    expect(await screen.findByText("DeepSeek Chat")).toBeInTheDocument();
    expect(screen.getByText("deepseek/deepseek-chat")).toBeInTheDocument();
    expect(screen.getByText("思考 low/high · 窗口 128K · 输出 8.2K · 图片输入")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "deepseek" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "openai" })).toBeInTheDocument();
  });

  it("编辑模型：显示名走 model name，思考档与窗口走 model spec", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.change(screen.getByLabelText("模型显示名"), { target: { value: "DeepSeek Chat" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["model", "name", "deepseek/deepseek-chat", "DeepSeek Chat"]),
    );

    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.change(screen.getByLabelText("思考档"), { target: { value: "low,high" } });
    fireEvent.change(screen.getByLabelText("上下文窗口"), { target: { value: "128k" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "model",
        "spec",
        "deepseek/deepseek-chat",
        "--context",
        "128k",
        "--reasoning",
        "low,high",
      ]),
    );
  });

  it("测试模型走 provider test（来源 + 模型短名）", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "测试模型 deepseek/deepseek-chat" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "test", "deepseek", "deepseek-chat"]),
    );
  });

  it("内核没起来时说「没读到」，不说成「还没有来源」——点重读就能接着看", async () => {
    const replies: Record<string, { ok: boolean; stdout: string; stderr: string }> = {
      providers: { ok: false, stdout: "", stderr: "模型服务没有启动\n" },
    };
    installBridge({}, replies);
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "来源" }));

    expect(await screen.findByText(/这次没读到来源：模型服务没有启动/)).toBeInTheDocument();
    expect(screen.queryByText(/还没有来源/)).not.toBeInTheDocument();

    // 服务起来之后点「重新读一次」，那一行自己换成真来源。
    replies.providers = {
      ok: true,
      stdout: "  relay custom  relay  127.0.0.1:39001  ● •••••••  1 models  ",
      stderr: "",
    };
    fireEvent.click(screen.getByRole("button", { name: "重新读一次" }));

    expect(await screen.findByText(/relay/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/这次没读到来源/)).not.toBeInTheDocument());
  });

  it("账号读不到时，卡片说「没读到」并给原因，而不是让人去登录一个账号", async () => {
    installBridge(
      {},
      { "accounts --json": { ok: false, stdout: "", stderr: "没有运行文件\n" } },
    );
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "来源" }));

    expect(await screen.findByText(/这次没读到订阅账号：没有运行文件/)).toBeInTheDocument();
    expect(screen.queryByText(/还没有账号/)).not.toBeInTheDocument();
  });

  it("账号读不到但上次的读数还在时，卡片顶上先说「这次没读到，下面是上次的读数」", async () => {
    vi.stubEnv("MODE", "production");
    localStorage.setItem(
      "heming.modelpage.v2.accounts",
      JSON.stringify({
        at: Date.now(),
        text: JSON.stringify([
          { agent: "claude", user: "old@example.com", alias: "旧号", active: true, on: true, windows: [] },
        ]),
      }),
    );
    installBridge({}, { "accounts --json": { ok: false, stdout: "", stderr: "连不上\n" } });
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "来源" }));

    expect(await screen.findByText("这次没读到，下面是上次的读数")).toBeInTheDocument();
    // 上一次的行照常画着，用户知道这是旧读数而不是空账号。
    expect(screen.getByText("旧号")).toBeInTheDocument();
  });

  it("其余额度读不到时，那张卡还在，并说明这次没读到", async () => {
    installBridge({}, { "quota --json": { ok: false, stdout: "", stderr: "读额度超时\n" } });
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "来源" }));

    expect(await screen.findByRole("heading", { name: "其余来源的额度" })).toBeInTheDocument();
    expect(screen.getByText(/这次没读到其余额度：读额度超时/)).toBeInTheDocument();
  });

  it("读取现在的设置：把 model spec 里的值填进编辑器，并标出哪些是你设的", async () => {
    installBridge(
      {},
      {
        "model spec deepseek/deepseek-chat": {
          ok: true,
          stdout: [
            "deepseek/deepseek-chat",
            "  context    200000             yours · --context auto goes back to the vendor's list",
            "  max output 8192               the vendor's list / models.dev",
            "  vision     off                yours · --vision auto goes back to the vendor's list",
            "  reasoning  low,high           yours · --reasoning auto goes back to the vendor's list",
          ].join("\n"),
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.click(screen.getByRole("button", { name: "读取现在的设置" }));
    await waitFor(() =>
      expect(screen.getByLabelText("上下文窗口")).toHaveValue("200000"),
    );
    expect(screen.getByLabelText("最大输出")).toHaveValue("8192");
    expect(screen.getByLabelText("思考档")).toHaveValue("low,high");
    expect(screen.getByLabelText("接受图片输入")).not.toBeChecked();
    expect(screen.getByText("你自己设过：窗口、图片输入、思考档")).toBeInTheDocument();
  });

  it("测试全部模型：先确认，再逐个真的测，最后报通过几个", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "测试全部模型" }));
    expect(screen.getByText(/每个模型都会真的发一次请求/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "开始测试" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "test", "openai", "gpt-4o"]),
    );
    expect(calls).toContainEqual(["provider", "test", "deepseek", "deepseek-chat"]);
    expect(await screen.findByText("测试完 2 个模型：2 个通过。")).toBeInTheDocument();
  });

  it("目录带价格时，一行里看得到每 100 万 token 的价钱", async () => {
    installBridge();
    useLlmStore.setState({
      models: [
        {
          id: "deepseek/deepseek-chat",
          name: "DeepSeek Chat",
          ownedBy: "deepseek",
          reasoningLevels: [],
          vision: false,
          priceIn: 0.15,
          priceOut: 0.6,
          priceCacheRead: 0.003,
        },
      ],
    });
    render(<ModelPage />);
    expect(await screen.findByText("$0.15 入 / $0.6 出 · 每 1M token")).toBeInTheDocument();
  });

  it("改价格写 model price 的四个数；格式不对不发命令，先说清楚", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.change(screen.getByLabelText("价格（入,出,缓存读,缓存写）"), {
      target: { value: "0.15,0.6" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(screen.getByText("价格要写 4 个数：入,出,缓存读,缓存写")).toBeInTheDocument();
    expect(calls.some((call) => call[0] === "model" && call[1] === "price")).toBe(false);

    fireEvent.change(screen.getByLabelText("价格（入,出,缓存读,缓存写）"), {
      target: { value: "0.15,0.6,0.003,0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(calls).toContainEqual([
        "model",
        "price",
        "deepseek/deepseek-chat",
        "0.15,0.6,0.003,0",
      ]),
    );
  });

  it("按 Codex / Claude Code 的方式各问一次模型", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.click(screen.getByRole("button", { name: "按 Codex 测试 deepseek/deepseek-chat" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["provider", "test", "deepseek", "--as", "codex", "deepseek-chat"]),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "按 Claude Code 测试 deepseek/deepseek-chat" }),
    );
    await waitFor(() =>
      expect(calls).toContainEqual([
        "provider",
        "test",
        "deepseek",
        "--as",
        "claude-code",
        "deepseek-chat",
      ]),
    );
  });

  it("复制模型 ID 进剪贴板，按钮当场说已复制", async () => {
    installBridge();
    const writeText = vi.fn(async () => {});
    Object.assign(navigator, { clipboard: { writeText } });
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "复制模型 ID deepseek/deepseek-chat" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("deepseek/deepseek-chat"));
    expect(screen.getByRole("button", { name: "复制模型 ID deepseek/deepseek-chat" })).toHaveTextContent(
      "已复制",
    );
  });

  it("禁用模型要先确认，确认后才执行 model disable", async () => {
    const { calls } = installBridge(
      {},
      {
        "model disabled": {
          ok: true,
          stdout: "no model is disabled · magpie model disable <model> turns one off",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(await screen.findByRole("button", { name: "编辑模型 deepseek/deepseek-chat" }));
    fireEvent.click(screen.getByRole("button", { name: "禁用模型" }));
    expect(screen.getByText(/禁用后，请求经过和鸣网关时不再交给/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "禁用" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["model", "disable", "deepseek/deepseek-chat"]),
    );
  });

  it("已禁用的模型列出来，启用同样要确认", async () => {
    const { calls } = installBridge(
      {},
      {
        "model disabled": {
          ok: true,
          stdout: "  deepseek/* · deepseek/deepseek-chat",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    expect(await screen.findByText("deepseek/*")).toBeInTheDocument();
    expect(screen.getByText("现在关掉：deepseek/deepseek-chat")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "启用模型 deepseek/*" }));
    fireEvent.click(screen.getByRole("button", { name: "启用" }));
    await waitFor(() => expect(calls).toContainEqual(["model", "enable", "deepseek/*"]));
  });
});

describe("ModelPage · 智能体改模型", () => {
  it("顶部一句话就说清还有几件事没做：没落盘的、没配模型的", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    // 默认夹具里 Claude Code 还没配模型（—），Codex 已经在用 space-bunny。
    expect(await screen.findByText("1 个还没配模型。")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Claude Code 模型"), {
      target: { value: "deepseek/deepseek-chat" },
    });
    // 挑了还没应用：改成「改了没写进去」，未配模型那条随之消失。
    expect(
      await screen.findByText("1 个工具改了还没写进去。"),
    ).toBeInTheDocument();
  });

  it("没挑过时下拉就显示它现在用的模型；没改动时「应用」灰着", async () => {
    installBridge(
      {},
      {
        // Codex 此刻用的就是目录里有的这个模型。
        ls: {
          ok: true,
          stdout:
            "  Claude Code       —  ·  effort —   ~/.claude/settings.json\n" +
            "  Codex             openai/gpt-4o  ·  effort high   ~/.codex/config.toml\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    const select = (await screen.findByLabelText("Codex 模型")) as HTMLSelectElement;
    // 不再显示「选择模型…」：那个事实本来只写在小字里
    expect(select.value).toBe("openai/gpt-4o");
    const apply = screen.getAllByRole("button", { name: "应用" })[1]!;
    expect(apply).toBeDisabled();
    expect(apply).toHaveAttribute("title", "和它现在用的模型一样，不用再写一次");

    // 挑同一个也不亮；挑另一个才亮，点下去照样要确认
    fireEvent.change(select, { target: { value: "openai/gpt-4o" } });
    expect(screen.getAllByRole("button", { name: "应用" })[1]!).toBeDisabled();
    fireEvent.change(select, { target: { value: "deepseek/deepseek-chat" } });
    await waitFor(() => expect(screen.getAllByRole("button", { name: "应用" })[1]!).toBeEnabled());
  });

  it("没被模型服务写过的工具，「恢复默认」是灰的：按下去什么都不会变", async () => {
    installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    await screen.findByText("Claude Code");
    const buttons = screen.getAllByRole("button", { name: "恢复默认" });
    // 默认夹具：Claude Code 是 —（没配过），Codex 已经在用 space-bunny。
    expect(buttons[0]).toBeDisabled();
    expect(buttons[0]).toHaveAttribute("title", "它现在没有用模型服务写入的模型，不用恢复");
    expect(buttons[1]).toBeEnabled();
  });

  it("列出本机智能体；应用与恢复默认都要二次确认", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    expect(await screen.findByText("Claude Code")).toBeInTheDocument();
    expect(screen.getByText(/space-bunny/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Claude Code 模型"), {
      target: { value: "deepseek/deepseek-chat" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "应用" })[0]!);
    expect(screen.getByText(/把 Claude Code 的模型改成/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确认写入" }));
    await waitFor(() =>
      expect(calls).toContainEqual(["claude", "deepseek/deepseek-chat"]),
    );

    fireEvent.click(screen.getAllByRole("button", { name: "恢复默认" })[1]!);
    expect(screen.getByText(/恢复 Codex 原来的模型/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确认写入" }));
    await waitFor(() => expect(calls).toContainEqual(["codex", "default"]));
  });

  it("可见模型：显示收窄情况，勾选来源后保存，勾空则恢复全部", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  deepseek  deepseek  api.deepseek.com  ● sk-…  2 models\n" +
            "  relay custom  relay  relay.test        ● sk-…  1 models\n",
          stderr: "",
        },
        visible: {
          ok: true,
          stdout: "  claude        deepseek, relay        12 shown, 3 not\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    expect(
      await screen.findByText(/收窄到 deepseek、relay · 12 个可见，3 个被挡住/),
    ).toBeInTheDocument();

    // 勾掉 relay：只让 Claude Code 看到 deepseek
    fireEvent.click(screen.getByLabelText("Claude Code 可见 relay"));
    fireEvent.click(screen.getAllByRole("button", { name: "保存可见范围" })[0]!);
    await waitFor(() => expect(calls).toContainEqual(["visible", "claude", "deepseek"]));

    // 两个都不勾：内核里「空名单」就是「全部」，与已经保存的样子等价，
// 所以这次不需要保存（按钮是灰的），别白发一条命令去重写别人的配置。
    fireEvent.click(screen.getByLabelText("Claude Code 可见 deepseek"));
    fireEvent.click(screen.getByLabelText("Claude Code 可见 relay"));
    expect(screen.getAllByRole("button", { name: "保存可见范围" })[0]).toBeDisabled();
    expect(screen.getAllByRole("button", { name: "保存可见范围" })[0]).toHaveAttribute(
      "title",
      "还没有改动",
    );
  });

  it("勾选一改就说明「改过没保存」，保存之后这句话消失", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  deepseek  deepseek  api.deepseek.com  ● sk-…  2 models\n" +
            "  relay custom  relay  relay.test        ● sk-…  1 models\n",
          stderr: "",
        },
        visible: {
          ok: true,
          stdout: "  claude        deepseek, relay        12 shown, 3 not\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    await screen.findByText(/收窄到 deepseek、relay/);

    // 还没动勾选：没有这句提示，按钮说明是「还没有改动」。
    expect(screen.queryByText("改过了，点「保存可见范围」才生效")).toBeNull();
    expect(screen.queryByText(/改过没保存/)).toBeNull();

    // 勾掉一个来源：折叠标题与按钮旁都立刻说清「改了但没保存」。
    fireEvent.click(screen.getByLabelText("Claude Code 可见 relay"));
    expect(screen.getByText("改过了，点「保存可见范围」才生效")).toBeInTheDocument();
    expect(screen.getByText(/改过没保存/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "保存可见范围" })[0]!);
    await waitFor(() => expect(calls).toContainEqual(["visible", "claude", "deepseek"]));
    await waitFor(() => expect(screen.queryByText("改过了，点「保存可见范围」才生效")).toBeNull());
  });

  it("这份勾选也能一次写给别的工具：先点名，再逐个写", async () => {
    const { calls } = installBridge(
      {},
      {
        providers: {
          ok: true,
          stdout:
            "  deepseek  deepseek  api.deepseek.com  ● sk-…  2 models\n" +
            "  relay custom  relay  relay.test        ● sk-…  1 models\n",
          stderr: "",
        },
        visible: {
          ok: true,
          stdout: "  claude        deepseek, relay        12 shown, 3 not\n",
          stderr: "",
        },
      },
    );
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    await screen.findByText(/收窄到 deepseek、relay/);

    // 没有改动就不给这个出口：写别人的配置总得先有一份值得抄的勾选
    expect(screen.queryByRole("button", { name: /同样写给其它/ })).toBeNull();

    fireEvent.click(screen.getByLabelText("Claude Code 可见 relay"));
    const share = screen.getByRole("button", { name: "同样写给其它 1 个" });
    fireEvent.click(share);

    const dialog = await screen.findByRole("dialog", {
      name: "把 Claude Code 的这份勾选同样写给其它 1 个工具？",
    });
    expect(dialog.textContent).toContain("覆盖 Codex");
    expect(calls).not.toContainEqual(["visible", "codex", "deepseek"]);

    fireEvent.click(within(dialog).getByRole("button", { name: "一起写" }));
    await waitFor(() => expect(calls).toContainEqual(["visible", "codex", "deepseek"]));
    expect(await screen.findByText(/已把这份可见范围写给 1 个工具/)).toBeInTheDocument();
    // 来源那一行自己还是「改过没保存」：抄给别人不等于替自己保存
    expect(screen.getByText("改过了，点「保存可见范围」才生效")).toBeInTheDocument();
  });
});

describe("ModelPage · 网关密钥与会话", () => {
  it("新建网关密钥与查看会话都走对应命令", async () => {
    const { calls } = installBridge();
    render(<ModelPage />);
    fireEvent.click(screen.getByRole("tab", { name: "运行" }));
    fireEvent.click(screen.getByText("网关密钥"));
    fireEvent.change(screen.getByLabelText("新密钥名称"), { target: { value: "笔记本" } });
    fireEvent.click(screen.getByRole("button", { name: "新建密钥" }));
    await waitFor(() => expect(calls).toContainEqual(["gateway-key", "add", "笔记本"]));

    fireEvent.click(screen.getByText("会话与启动器"));
    fireEvent.click(screen.getByRole("button", { name: "查看最近会话" }));
    await waitFor(() => expect(calls).toContainEqual(["sessions", "--limit", "10"]));
  });
});

