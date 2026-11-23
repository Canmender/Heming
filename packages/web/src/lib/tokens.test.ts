import { describe, it, expect } from "vitest";
import { ACCENT, DESIGN_TOKENS, GROUNDS, HAIRLINE, MOTION } from "./tokens.js";

describe("DESIGN_TOKENS（Editorial Ink 2.5）", () => {
  it("分割线为浅灰，不是黑色", () => {
    expect(DESIGN_TOKENS.line).toBe("#e6e6e6");
    expect(DESIGN_TOKENS.lineSoft).toBe("#ececec");
    expect(DESIGN_TOKENS.line).not.toBe("#000000");
  });
  it("静止态阴影改为 1px 发丝描边，不再有模糊投影", () => {
    expect(DESIGN_TOKENS.shadowCard).toContain("color-mix");
    expect(DESIGN_TOKENS.shadowCard).not.toContain("rgba(0, 0, 0");
    expect(DESIGN_TOKENS.shadowFloat).not.toContain("0 4px 14px");
  });
});

describe("三层底色与朱砂强调色", () => {
  it("三层平底色使用暖纸/松烟墨，低饱和无紫", () => {
    expect(GROUNDS.main).toBe("#f7f6f2");
    expect(GROUNDS.alt).toBe("#efede7");
    expect(GROUNDS.dark).toBe("#141517");
  });
  it("朱砂强调在暗底上换提亮变体，保证 WCAG AA", () => {
    expect(ACCENT.light).toBe("#a63d2e");
    expect(ACCENT.dark).toBe("#e0785f");
    expect(ACCENT.dark).not.toBe(ACCENT.light);
  });
  it("描边用 9–22% 墨的透明混色，不写死灰阶", () => {
    expect(HAIRLINE.line).toBeGreaterThanOrEqual(8);
    expect(HAIRLINE.line).toBeLessThanOrEqual(14);
    expect(HAIRLINE.border).toBe(9);
  });
});

describe("非对称零回弹动效", () => {
  it("入场慢于出场、按压最短，缓动无回弹（control point 无 >1）", () => {
    expect(parseInt(MOTION.in)).toBeGreaterThan(parseInt(MOTION.out));
    expect(parseInt(MOTION.press)).toBeLessThan(parseInt(MOTION.out));
    expect(MOTION.ease).toContain("0.8");
    expect(MOTION.ease).not.toMatch(/1\.\d/); // 无 overshoot
  });
});
