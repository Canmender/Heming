/**
 * 模型页「路由」这一片的表单状态：来源分组、分组设置、路由规则、搜索来源、搜索路由。
 *
 * 从 `components/model/useModelPage.ts` 拆出来（见 docs/v2/CODE-AUDIT-AND-CLEANUP.md）。
 * 这片状态没有自己的读取器：表单是本地草稿，真正写进内核走的是 `run(...)` 发命令，
 * 所以拆出来的只是一组受控 state 与一张给人看的中文标签表。
 */
import { useState, type Dispatch, type SetStateAction } from "react";

import type { RouteStrategy } from "../../store/llm.js";
import type { SearchRoute } from "../../lib/magpieSearch.js";

/** 选路档的中文说法：与分组卡上的按钮文案同一套，浮窗与模型页不各说各的。 */
export const ROUTE_STRATEGY_LABELS: Record<RouteStrategy, string> = {
  order: "按列表顺序",
  smart: "智能分配",
  usage: "优先低用量",
  pace: "按额度节奏",
  weight: "按权重随机",
  fast: "优先快",
  rotate: "轮询",
};

/** 一个来源分组的手填表单。 */
export interface GroupForm {
  name: string;
  models: string;
  routing: string;
  target: string;
}

/** 路由规则的手填表单（可选）：把某一类请求先交给组里指定模型。 */
export interface RuleForm {
  group: string;
  use: string;
  tokens: string;
  folders: string;
  time: string;
  intent: string;
}

/** 搜索来源的手填表单。 */
export interface SearchForm {
  api: string;
  key: string;
  target: string;
}

export interface RoutingSlice {
  groupForm: GroupForm;
  setGroupForm: Dispatch<SetStateAction<GroupForm>>;
  groupSettings: Record<string, string>;
  setGroupSettings: Dispatch<SetStateAction<Record<string, string>>>;
  ruleForm: RuleForm;
  setRuleForm: Dispatch<SetStateAction<RuleForm>>;
  searchForm: SearchForm;
  setSearchForm: Dispatch<SetStateAction<SearchForm>>;
  searchRoute: SearchRoute;
  setSearchRoute: Dispatch<SetStateAction<SearchRoute>>;
}

/** 选路档的中文说明；未知值原样返回，别让浮窗上出现空标签。 */
export function routeStrategyLabel(strategy: string | undefined | null): string {
  if (!strategy) return "未设置";
  return ROUTE_STRATEGY_LABELS[strategy as RouteStrategy] ?? strategy;
}

export function useRouting(): RoutingSlice {
  const [groupForm, setGroupForm] = useState<GroupForm>({ name: "", models: "", routing: "smart", target: "" });
  const [groupSettings, setGroupSettings] = useState<Record<string, string>>({});
  const [ruleForm, setRuleForm] = useState<RuleForm>({
    group: "",
    use: "",
    tokens: "",
    folders: "",
    time: "",
    intent: "",
  });
  const [searchForm, setSearchForm] = useState<SearchForm>({ api: "", key: "", target: "" });
  const [searchRoute, setSearchRoute] = useState<SearchRoute>({ searcher: "", effort: "", first: "" });

  return {
    groupForm,
    setGroupForm,
    groupSettings,
    setGroupSettings,
    ruleForm,
    setRuleForm,
    searchForm,
    setSearchForm,
    searchRoute,
    setSearchRoute,
  };
}
