import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  TokenPickerField,
  appendToken,
  removeToken,
  tokenList,
  type TokenSuggestion,
} from "./TokenPickerField.js";

const SUGGESTIONS: TokenSuggestion[] = [
  { value: "mock/mock-model", label: "mock/mock-model", hint: "工作号" },
  { value: "mock/mock-model-2", label: "mock/mock-model-2", hint: "小号" },
  { value: "other/model", label: "other/model", hint: "别家" },
];

function Harness({
  initial = "",
  suggestions = SUGGESTIONS,
}: {
  initial?: string;
  suggestions?: TokenSuggestion[];
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <TokenPickerField
        label="备用模型"
        placeholder="额度用完/故障时改用"
        value={value}
        onChange={setValue}
        suggestions={suggestions}
      />
      <output data-testid="raw">{value}</output>
    </>
  );
}

describe("TokenPickerField · 逗号串解析", () => {
  it("解析时去空、去重，并保持顺序", () => {
    expect(tokenList(" a/m , b/m ,, a/m ")).toEqual(["a/m", "b/m"]);
    expect(tokenList("")).toEqual([]);
  });

  it("追加与移除都只动一个 token，分隔统一成逗号加空格", () => {
    expect(appendToken("a/m,b/m", "c/m")).toBe("a/m, b/m, c/m");
    expect(appendToken("a/m, b/m", "b/m")).toBe("a/m, b/m");
    expect(removeToken("a/m, b/m, c/m", "b/m")).toBe("a/m, c/m");
  });
});

describe("TokenPickerField · 已选芯片与自动补全（UPG-MODEL-SELECT-004）", () => {
  it("已敲的内容变成可单独移除的芯片，原始逗号串仍是真相来源", () => {
    render(<Harness initial="mock/mock-model, custom/xx" />);
    const input = screen.getByLabelText("备用模型") as HTMLInputElement;
    expect(input).toHaveValue("mock/mock-model, custom/xx");

    const chips = within(screen.getByRole("list", { name: "备用模型已选" })).getAllByRole("listitem");
    expect(chips).toHaveLength(2);
    expect(chips[0]).toHaveTextContent("mock/mock-model");
    // 目录里没有的 id 也照旧显示，只是标明「自定义」。
    expect(chips[1]).toHaveAttribute("title", "自定义 id：custom/xx");

    fireEvent.click(screen.getByLabelText("移除 mock/mock-model"));
    expect(screen.getByTestId("raw")).toHaveTextContent("custom/xx");
    expect(input).toHaveValue("custom/xx");
  });

  it("聚焦后按最后一截过滤目录，点候选直接追加（含去重）", () => {
    render(<Harness />);
    const input = screen.getByLabelText("备用模型") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "mock/mock-model, oth" } });

    const list = screen.getByRole("listbox", { name: "备用模型候选项" });
    const options = within(list).getAllByRole("option");
    // 已在串里的 mock/mock-model 不再出现在候选里；只剩匹配「oth」的那条。
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("other/model");

    fireEvent.click(options[0]);
    expect(screen.getByTestId("raw")).toHaveTextContent("mock/mock-model, other/model");
  });

  it("上下键走位、回车选中，Escape 收起候选", () => {
    render(<Harness />);
    const input = screen.getByLabelText("备用模型") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "mock" } });

    const list = screen.getByRole("listbox", { name: "备用模型候选项" });
    const options = within(list).getAllByRole("option");
    expect(options).toHaveLength(2);

    fireEvent.keyDown(input, { key: "ArrowDown" });
    // 无障碍名是两段文本拼起来的（「mock/mock-model」+「工作号」），用列表内索引更稳。
    expect(within(list).getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByTestId("raw")).toHaveTextContent("mock/mock-model-2");

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox", { name: "备用模型候选项" })).toBeNull();
  });
});
