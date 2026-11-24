import type { SourceTuneKey } from "../../lib/magpieSourceTune.js";
import type { SourceModelsKey } from "../../lib/magpieSourceModels.js";
import type { SourceProfileKey } from "../../lib/magpieSourceProfile.js";
import type { SourceWireKey } from "../../lib/magpieSourceWire.js";

/**
 * 来源「高级设置」里那几格草稿值。
 *
 * UPG-MODEL-DESIGN-003：这些 setter 以前写成 `setProviderForm({ ...providerForm, key: value })`，
 * 同一个 tick 里连改两格时第二格会带着第一格的**旧快照**覆盖回去——两次 setState 只生效一次。
 * 现在统一走函数式更新，并且独立成一个可单测的小模块（不必挂载整个 useModelPage）。
 */
export type ProviderFormState = {
  key: string;
  routing: string;
  fallback: string;
  modelsUrl: string;
  headerText: string;
  patience: string;
  errors: string;
  atOnce: string;
  rpm: string;
  queue: string;
  quotaRest: string;
  restCap: string;
  listed: string;
  refreshEvery: string;
  autoInclude: string;
  free: string;
  context: string;
  family: string;
  unmasked: string;
  userAgent: string;
  search: string;
  compaction: string;
};

export const EMPTY_PROVIDER_FORM: ProviderFormState = {
  key: "",
  routing: "",
  fallback: "",
  modelsUrl: "",
  headerText: "",
  patience: "",
  errors: "",
  atOnce: "",
  rpm: "",
  queue: "",
  quotaRest: "",
  restCap: "",
  listed: "",
  refreshEvery: "",
  autoInclude: "",
  free: "",
  context: "",
  family: "",
  unmasked: "",
  userAgent: "",
  search: "",
  compaction: "",
};

export const SOURCE_TUNE_KEYS: readonly SourceTuneKey[] = ["atOnce", "rpm", "queue", "quotaRest", "restCap"];
export const SOURCE_MODELS_KEYS: readonly SourceModelsKey[] = ["listed", "refreshEvery", "autoInclude"];
export const SOURCE_PROFILE_KEYS: readonly SourceProfileKey[] = ["free", "context", "family", "unmasked"];
export const SOURCE_WIRE_KEYS: readonly SourceWireKey[] = ["userAgent", "search", "compaction"];

export type FieldSetters<K extends string> = Record<K, (value: string) => void>;

type ProviderFormUpdater = (updater: (current: ProviderFormState) => ProviderFormState) => void;

/**
 * 按 key 批量生成「写入一格草稿」的 setter。**一律用函数式更新**：同一 tick 连改多格不丢改动。
 * 值没变时原样返回同一个对象，避免多余渲染。
 */
export function createFieldSetters<K extends keyof ProviderFormState & string>(
  keys: readonly K[],
  setState: ProviderFormUpdater,
): FieldSetters<K> {
  const setters = {} as FieldSetters<K>;
  for (const key of keys) {
    setters[key] = (value: string) => {
      setState((current) => (current[key] === value ? current : { ...current, [key]: value }));
    };
  }
  return setters;
}
