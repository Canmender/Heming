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

// 启动闪屏同样是自包含原生页（UPG-DESK-BADGE-002 / DESK-MOTION-002）。
function splashHtml(): string {
  const candidates = [
    join(process.cwd(), "..", "..", "packages", "desktop", "splash.html"),
    join(process.cwd(), "..", "desktop", "splash.html"),
  ];
  for (const path of candidates) {
    try {
      const raw = readFileSync(path, "utf8");
      return raw.replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, "");
    } catch {
      // 继续尝试下一个候选路径
    }
  }
  throw new Error("找不到 packages/desktop/splash.html");
}

describe("Editorial Ink 2.5：启动闪屏印章与动效（UPG-DESK-BADGE-002、MOTION-002）", () => {
  it("标志：去掉发光圆盘，核心墨盘收小 + 发丝环，手写字补朱砂句点", () => {
    const html = splashHtml();
    // 基准明令禁止 radial glow：旧的光晕变量与 box-shadow 必须消失
    expect(html).not.toContain("--ink-shadow");
    expect(html).not.toContain("box-shadow: 0 0 20px");
    // 亮/暗两套朱砂
    expect(html).toContain("--seal: #a63d2e;");
    expect(html).toContain("--seal: #e0785f;");
    // 32px 平面墨盘 + 1px 发丝环
    expect(html).toMatch(/\.core \{[\s\S]{0,220}width: 32px; height: 32px;/);
    expect(html).toContain("border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);");
    // 句点：CSS 用 --seal，SVG 里真的有一枚 4px 圆点
    expect(html).toContain(".wordmark-dot {");
    expect(html).toMatch(/\.wordmark-dot \{[\s\S]{0,120}fill: var\(--seal\);/);
    expect(html).toContain(
      '<circle class="wordmark-dot" id="wordmark-dot" cx="371" cy="101" r="4" />',
    );
    // 写完后点亮句点（与核心圆点同一时刻）
    expect(html).toContain("document.getElementById('wordmark-dot').classList.add('visible');");
  });

  it("动效：入场曲线替换通用 ease，逐笔 ease-out，减少动效保留品牌", () => {
    const html = splashHtml();
    // 通用 `ease` 换成项目入场曲线
    expect(html).toContain("transition: opacity 200ms cubic-bezier(.22, 1, .36, 1);");
    expect(html).toContain("transition: transform 0.4s cubic-bezier(.22, 1, .36, 1);");
    // 逐笔进度 ease-out（收笔减速）
    expect(html).toContain("var prog = raw >= 1 ? 1 : 1 - Math.pow(1 - raw, 2.2);");
    // 减少动效：不再 display:none 抹掉手写字，句点静态可见
    expect(html).not.toContain("document.getElementById('wordmark').style.display = 'none';");
    expect(html).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,260}\.wordmark-dot \{ opacity: 1; \}/,
    );
  });
});

describe("Editorial Ink 2.5：随手问按钮几何与结果选择（UPG-DESK-BUTTON-001、SELECT-001）", () => {
  it("按钮：关闭键 32×32 + 44 命中区 + 矢量叉，主键 44px，次级键 36px", () => {
    const html = quickAskHtml();
    // 关闭键：32×32 视觉 + ::after 撑到 44×44；不再是 16px 字号字形
    expect(html).toMatch(/header button \{[\s\S]{0,300}width: 32px; height: 32px;/);
    expect(html).toContain('header button::after { content: ""; position: absolute; inset: -6px; }');
    expect(html).not.toContain("font-size: 16px; line-height: 1");
    // 矢量 X：16px viewBox 24、1.5px 描边
    expect(html).toMatch(/<svg width="16" height="16" viewBox="0 0 24 24"[\s\S]{0,120}stroke-width="1\.5"/);
    expect(html).not.toMatch(/aria-label="收起">×</);
    // 主键：44px 高、15px/500
    expect(html).toMatch(/button\.primary \{[\s\S]{0,220}height: 44px; min-width: 92px;/);
    expect(html).toMatch(/button\.primary \{[\s\S]{0,420}font-size: 15px; font-weight: 500;/);
    expect(html).not.toContain("min-height: 40px; min-width: 76px;");
    // 次级键（转入主会话）：36px 高、14px、实底 --surface
    expect(html).toMatch(/\.hit-actions button \{[\s\S]{0,200}min-height: 36px;/);
    expect(html).toMatch(/\.hit-actions button \{[\s\S]{0,320}font-size: 14px; font-weight: 500;/);
    expect(html).toContain("background: var(--surface); color: var(--text);");
  });

  it("选择：结果列表是 listbox/option，上下键走位 + 回车转入 + 朱砂锚点", () => {
    const html = quickAskHtml();
    // 输入地板：继承 13px → 15px；焦点环 0s 硬描边
    expect(html).toContain("font-family: inherit; font-size: 15px; line-height: 1.5;");
    expect(html).toMatch(/textarea:focus \{[\s\S]{0,200}outline: 2px solid var\(--action\);/);
    expect(html).toContain("transition-duration: 0s;");
    expect(html).not.toContain("box-shadow: 0 0 0 2px color-mix");
    // 语义：listbox + option + 视觉隐藏标签
    expect(html).toContain('role="listbox" aria-label="检索结果"');
    expect(html).toContain('card.setAttribute("role", "option");');
    expect(html).toContain('aria-controls="results"');
    expect(html).toContain('<label class="sr-only" for="question">要检索的问题</label>');
    // 选中态：--subtle-3 底 + 2px 朱砂左锚点
    expect(html).toMatch(/\.hit\[aria-selected="true"\] \{[\s\S]{0,160}background: var\(--subtle-3\);/);
    expect(html).toContain("box-shadow: inset 2px 0 0 var(--seal);");
    // 键盘：上下键 + Enter 转入 + aria-activedescendant
    expect(html).toContain('if (event.key === "ArrowDown" || event.key === "ArrowUp") {');
    expect(html).toContain("setActive(activeIndex + (event.key === \"ArrowDown\" ? 1 : -1));");
    expect(html).toContain('input.setAttribute("aria-activedescendant", el.id);');
    expect(html).toContain("function transferHit(index) {");
    expect(html).toContain("if (activeIndex >= 0 && optionEls[activeIndex]) { transferHit(activeIndex); return; }");
  });
});
