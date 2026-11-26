/**
 * 模型页「来源」这一片的数据：来源列表、订阅账号、接入组件、自动收取开关。
 *
 * 从 `components/model/useModelPage.ts` 拆出来（那份文件 1,898 行、122 个 hooks，
 * 见 docs/v2/CODE-AUDIT-AND-CLEANUP.md）。拆的目的不是换行为，是让「来源」这段
 * 数据能被别的入口（例如灵动岛展开舱里的模型网关浮窗）单独用一次，而不必把整个
 * 模型页的状态机都挂起来。
 *
 * 三条约束，改这里时别破：
 * 1. 读取一律走 `cli.cli([...])`，失败时留住上一次的读数（一次超时不该把列表抹空）；
 * 2. 同一个键的加载同时只跑一份（`once`），首屏与「重读全部」撞车时复用前一份；
 * 3. 读失败的原因交给宿主注入的 `reportRead` 汇总，hook 自己不留第二份错误状态。
 */
import { useCallback, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";

import {
  getMagpieCliBridge,
  parseAccounts,
  parseProviders,
  type AccountRow,
  type MagpieCliBridge,
  type ProviderRow,
} from "../../lib/magpieCli.js";
import { parseDiscovery, type DiscoveryState } from "../../lib/discovery.js";
import { parsePluginProviders } from "../../lib/magpieDomestic.js";
import { readCache, writeCache } from "../../lib/pageCache.js";
import type { ReadSection } from "../../lib/readErrors.js";

/** 一次内核读取的结果（与 MagpieCliBridge 的回包同形，只取用到的字段）。 */
export interface ReadOutcome {
  ok: boolean;
  stderr?: string;
  error?: string;
}

/**
 * 宿主要不要共用同一套读取基建。
 *
 * 模型页把自己那一份（同一个 inflight 去重表、同一个 readErrors 汇总）注进来，
 * 于是拆分前后仍然是「一个加载器同时只跑一份、失败原因汇总到一处」。
 * 浮窗单用这份 hook 时什么都不传，hook 会在内部自建一份等价的基建。
 */
export interface ModelRuntime {
  cli: MagpieCliBridge | null;
  once: (key: string, run: () => Promise<void>) => Promise<void>;
  reportRead: (section: ReadSection, result: ReadOutcome) => void;
}

/**
 * 读取基建：宿主注入了就用宿主的，没注入就自建。
 *
 * `cli` 用 `undefined` 判「没注入」，这样宿主明确传 `null`（浏览器端没有内核）
 * 时不会被误判成没传而偷偷去取一个 bridge。
 */
export function useModelRuntime(given?: Partial<ModelRuntime>): ModelRuntime {
  const autoCli = useMemo<MagpieCliBridge | null>(() => getMagpieCliBridge(), []);
  const inflight = useRef(new Map<string, Promise<void>>());
  const once = useCallback((key: string, run: () => Promise<void>): Promise<void> => {
    const pending = inflight.current.get(key);
    if (pending) return pending;
    const task = run().finally(() => inflight.current.delete(key));
    inflight.current.set(key, task);
    return task;
  }, []);
  const ignoreRead = useCallback((_section: ReadSection, _result: ReadOutcome) => {
    // 浮窗自己不留「哪一段没读到」的清单：列表读失败时留空态文案即可。
  }, []);
  return {
    cli: given?.cli !== undefined ? given.cli : autoCli,
    once: given?.once ?? once,
    reportRead: given?.reportRead ?? ignoreRead,
  };
}

export interface UseProvidersOptions {
  /** 与宿主共用的读取基建。缺省自建一份。 */
  runtime?: Partial<ModelRuntime>;
}

export interface ProvidersSlice {
  providers: ProviderRow[];
  setProviders: Dispatch<SetStateAction<ProviderRow[]>>;
  accounts: AccountRow[];
  setAccounts: Dispatch<SetStateAction<AccountRow[]>>;
  pluginProviders: Set<string>;
  setPluginProviders: Dispatch<SetStateAction<Set<string>>>;
  discovery: DiscoveryState | null;
  setDiscovery: Dispatch<SetStateAction<DiscoveryState | null>>;
  loadProviders: () => Promise<void>;
  loadAccounts: () => Promise<void>;
  loadPlugins: () => Promise<void>;
  loadDiscovery: () => Promise<void>;
}

/**
 * 来源/账号这一片。
 *
 * 首屏先用上次读到的原话画一版（`readCache`），真正的读取回来再替换：
 * `providers` 要 600ms 上下、`accounts` 400ms 上下，每次打开都空等不划算。
 * 缓存里存的是内核原话，解析规则变了它跟着失效，不会出现「旧形状 + 新逻辑」。
 */
export function useProviders(options: UseProvidersOptions = {}): ProvidersSlice {
  const runtime = useModelRuntime(options.runtime);
  const { cli, once, reportRead } = runtime;

  const [providers, setProviders] = useState<ProviderRow[]>(() =>
    parseProviders(readCache("providers") || ""),
  );
  const [accounts, setAccounts] = useState<AccountRow[]>(() =>
    parseAccounts(readCache("accounts") || ""),
  );
  /** 已经接进来的国内端 agent id：决定点下去是直接登录还是先接进来。 */
  const [pluginProviders, setPluginProviders] = useState<Set<string>>(() => new Set());
  /** 自动收取本机登录的开关状态；空 = 这次没读到。 */
  const [discovery, setDiscovery] = useState<DiscoveryState | null>(null);

  const loadProviders = useCallback(
    () =>
      once("providers", async () => {
        if (!cli) return;
        const result = await cli.cli(["providers"]);
        reportRead("providers", result);
        // 读失败时留住上一次的读数：一次超时不该把已经看到的列表抹成空。
        if (!result.ok) return;
        setProviders(parseProviders(result.stdout || ""));
        // 留一份原话给下一次打开先画：读取本身要半秒多，页面不必空等。
        writeCache("providers", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  const loadAccounts = useCallback(
    () =>
      once("accounts", async () => {
        if (!cli) return;
        const result = await cli.cli(["accounts", "--json"]);
        reportRead("accounts", result);
        if (!result.ok) return;
        setAccounts(parseAccounts(result.stdout || ""));
        writeCache("accounts", result.stdout || "");
      }),
    [cli, once, reportRead],
  );

  const loadPlugins = useCallback(
    () =>
      once("plugins", async () => {
        if (!cli) return;
        const result = await cli.cli(["plugin", "list", "--json"]);
        setPluginProviders(parsePluginProviders(result.stdout || ""));
      }),
    [cli, once],
  );

  /**
   * 自动收取开关的状态。它是「订阅账号从哪来」的前提：关掉之后一个账号都不会出现，
   * 界面得说清这件事，否则用户只会以为账号丢了。
   */
  const loadDiscovery = useCallback(
    () =>
      once("discovery", async () => {
        if (!cli) return;
        const result = await cli.cli(["accounts", "discovery"]);
        setDiscovery(parseDiscovery(`${result.stdout || ""}${result.stderr || ""}`));
      }),
    [cli, once],
  );

  return {
    providers,
    setProviders,
    accounts,
    setAccounts,
    pluginProviders,
    setPluginProviders,
    discovery,
    setDiscovery,
    loadProviders,
    loadAccounts,
    loadPlugins,
    loadDiscovery,
  };
}
