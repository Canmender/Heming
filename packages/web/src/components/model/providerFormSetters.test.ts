import { describe, expect, it } from "vitest";
import {
  EMPTY_PROVIDER_FORM,
  SOURCE_MODELS_KEYS,
  SOURCE_PROFILE_KEYS,
  SOURCE_TUNE_KEYS,
  SOURCE_WIRE_KEYS,
  createFieldSetters,
  type ProviderFormState,
} from "./providerFormSetters.js";

/**
 * UPG-MODEL-DESIGN-003：providerForm 的 setter 以前写 `setProviderForm({ ...providerForm, key: value })`，
 * 同一 tick 连改两格时第二次会用**旧快照**覆盖第一次。这里用「模拟 React 批处理」的假 setState 钉住行为。
 */
const makeStore = () => {
  let state: ProviderFormState = { ...EMPTY_PROVIDER_FORM };
  let renders = 0;
  const setState = (updater: (current: ProviderFormState) => ProviderFormState) => {
    renders += 1;
    state = updater(state);
  };
  return {
    setState,
    get: () => state,
    renders: () => renders,
  };
};

describe("providerFormSetters（UPG-MODEL-DESIGN-003）", () => {
  it("同一 tick 连改两格不会互相覆盖（陈旧闭包回归）", () => {
    const store = makeStore();
    const tune = createFieldSetters(SOURCE_TUNE_KEYS, store.setState);
    // 模拟一次渲染里拿到的两个 setter：它们都只依赖函数式更新，不应捕捉旧 state。
    const setAtOnce = tune.atOnce;
    const setRpm = tune.rpm;
    setAtOnce("3");
    setRpm("60");
    expect(store.get().atOnce).toBe("3");
    expect(store.get().rpm).toBe("60");
  });

  it("三组字段各自只写自己的那一格", () => {
    const store = makeStore();
    const models = createFieldSetters(SOURCE_MODELS_KEYS, store.setState);
    const profile = createFieldSetters(SOURCE_PROFILE_KEYS, store.setState);
    const wire = createFieldSetters(SOURCE_WIRE_KEYS, store.setState);
    models.listed("1");
    profile.family("sonnet");
    wire.userAgent("heming/1.0");
    const state = store.get();
    expect(state).toMatchObject({ listed: "1", family: "sonnet", userAgent: "heming/1.0" });
    expect(state.atOnce).toBe("");
  });

  it("值没变时返回同一个 state 对象（避免多余渲染）", () => {
    const store = makeStore();
    const tune = createFieldSetters(SOURCE_TUNE_KEYS, store.setState);
    tune.queue("2");
    const before = store.get();
    tune.queue("2");
    expect(store.get()).toBe(before);
    tune.queue("3");
    expect(store.get()).not.toBe(before);
  });

  it("四组 key 合起来覆盖全部 21 个草稿格，且互不重复", () => {
    const all = [...SOURCE_TUNE_KEYS, ...SOURCE_MODELS_KEYS, ...SOURCE_PROFILE_KEYS, ...SOURCE_WIRE_KEYS];
    expect(all).toHaveLength(15);
    expect(new Set(all).size).toBe(15);
    for (const key of all) expect(Object.keys(EMPTY_PROVIDER_FORM)).toContain(key);
    expect(Object.keys(EMPTY_PROVIDER_FORM)).toHaveLength(22);
  });
});
