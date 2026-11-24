import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Shard 6（跨栈视觉）的第一批守卫：桌面端「随手问」浮窗是自包含 HTML，
// 不能 import 主 Web 的令牌模块，所以这里直接读文件断言（UPG-DESK-BADGE-001 / DESK-MOTION-001）。
function quickAskHtml(): string {
  const candidates = [
    join(process.cwd(), "..", "..", "packages", "desktop", "quick-ask.html"),
    join(process.cwd(), "..", "desktop", "quick-ask.html"),
  ];
  for (const path of candidates) {
    try {
      const raw = readFileSync(path, "utf8");
      return raw.replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, "");
    } catch {
      // 继续尝试下一个候选路径
    }
  }
  throw new Error("找不到 packages/desktop/quick-ask.html");
}

describe("Editorial Ink 2.5：随手问浮窗品牌与动效（UPG-DESK-BADGE-001、MOTION-001）", () => {
  it("品牌标记与键帽：蓝点药丸换成方印 + 13px 键帽", () => {
    const html = quickAskHtml();
    // 旧 Tailwind 蓝调与旧几何必须彻底消失
    expect(html).not.toContain("#2563eb");
    expect(html).not.toContain("#60a5fa");
    expect(html).not.toContain('class="dot"');
    expect(html).not.toContain("font-size: 10px");
    expect(html).not.toContain("font-size: 11px");
    // 20px 朱砂描边方印「问」
    expect(html).toContain(".qa-seal {");
    expect(html).toContain('class="qa-seal" aria-hidden="true">问</span>');
    expect(html).toMatch(/\.qa-seal \{[\s\S]{0,220}width: 20px; height: 20px;/);
    expect(html).toMatch(/\.qa-seal \{[\s\S]{0,320}border: 1px solid var\(--seal\)/);
    // 键帽：Alt+Space / Esc 变成 <kbd class="qa-kbd">
    expect(html).toContain(".qa-kbd {");
    expect(html).toContain('data-qa-shortcut');
    expect(html).toContain('<kbd class="qa-kbd">Esc</kbd>');
    expect(html).toMatch(/\.qa-kbd \{[\s\S]{0,260}height: 22px;/);
    expect(html).toMatch(/\.qa-kbd \{[\s\S]{0,460}font-size: 13px;/);
    // 小标签按 .ui-chip 规格：22px / 6px 圆角 / 13px·500 / 4% 墨底 + 11% 内描边 + 6px 语义点
    expect(html).toMatch(/\.hit-badge \{[\s\S]{0,320}height: 22px;/);
    expect(html).toMatch(/\.hit-badge \{[\s\S]{0,320}border-radius: 6px;/);
    expect(html).toMatch(/\.hit-badge \{[\s\S]{0,420}font-size: 13px;/);
    expect(html).toMatch(/\.hit-badge \{[\s\S]{0,520}inset 0 0 0 1px color-mix\(in oklab, var\(--ink\) 11%, transparent\)/);
    expect(html).toMatch(/\.hit-badge::before \{[\s\S]{0,180}width: 6px; height: 6px;/);
    // 桌面原生页自包含：亮/暗两套 Editorial Ink 令牌内联在这份文件里
    expect(html).toContain("--action: #a63d2e;");
    expect(html).toMatch(/@media \(prefers-color-scheme: dark\) \{[\s\S]{0,240}--bg: #111214;/);
  });

  it("动效：入场错峰 / 内联转圈 / 加载语义 / 减少动效降级", () => {
    const html = quickAskHtml();
    expect(html).toContain("--m-in: 150ms;");
    expect(html).toContain("--m-ease-enter: cubic-bezier(.22, 1, .36, 1);");
    // 命中卡 200ms 入场 + 每项 20ms 错峰（最多 4 项）
    expect(html).toMatch(/\.hit \{[\s\S]{0,320}animation: qa-hit-in 200ms var\(--m-ease-enter\) both;/);
    expect(html).toContain("animation-delay: calc(var(--qa-i, 0) * 20ms);");
    expect(html).toContain("@keyframes qa-hit-in {");
    expect(html).toContain('card.style.setProperty("--qa-i", String(Math.min(index, 3)));');
    // 12px 内联转圈 + 700ms 节拍
    expect(html).toMatch(/\.qa-spin \{[\s\S]{0,260}width: 12px; height: 12px;/);
    expect(html).toContain("animation: qa-spin 700ms linear infinite;");
    // 加载态：.is-loading + aria-busy + spinner 同时开关，文案不换字
    expect(html).toContain("function setLoading(loading) {");
    expect(html).toContain('askButton.classList.toggle("is-loading", !!loading);');
    expect(html).toContain('askButton.setAttribute("aria-busy", loading ? "true" : "false");');
    expect(html).toContain("setLoading(true);");
    expect(html).toContain('<span class="qa-spin" aria-hidden="true" hidden></span><span>检索</span>');
    // 焦点环 0s 出现（不跟着过渡淡入）
    expect(html).toContain("outline: 2px solid var(--action); outline-offset: 2px;");
    // 减少动效：位移/循环动画全关
    expect(html).toContain("@media (prefers-reduced-motion: reduce) {");
    expect(html).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,200}\.hit, \.qa-spin \{ animation: none; \}/);
  });
});
