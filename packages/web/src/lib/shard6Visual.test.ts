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

// 安装器（packages/setup）也是自包含页面：样式与主进程底色都在仓库里，直接读文件断言。
function setupText(rel: string): string {
  const candidates = [
    join(process.cwd(), "..", "..", "packages", "setup", rel),
    join(process.cwd(), "..", "setup", rel),
  ];
  for (const path of candidates) {
    try {
      return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    } catch {
      // 继续尝试下一个候选路径
    }
  }
  throw new Error(`找不到 packages/setup/${rel}`);
}

function setupBytes(rel: string): number {
  const candidates = [
    join(process.cwd(), "..", "..", "packages", "setup", rel),
    join(process.cwd(), "..", "setup", rel),
  ];
  for (const path of candidates) {
    try {
      return readFileSync(path).length;
    } catch {
      // 继续尝试下一个候选路径
    }
  }
  throw new Error(`找不到 packages/setup/${rel}`);
}

describe("Editorial Ink 2.5：安装器纸面、暗色与字体（UPG-SETUP-BADGE-001、SETUP-DESIGN-001）", () => {
  const css = () => setupText("renderer/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");

  it("品牌：朱砂方印 26×26，标签全部抬到 13px 地板，印章改实描边", () => {
    const style = css();
    // .brand-mark 从实心墨块变成 26×26 的朱砂描边方印（对齐 .ui-seal-stamp）
    expect(style).toMatch(/\.brand-mark \{[\s\S]{0,360}width: 26px;\s*height: 26px;/);
    expect(style).toMatch(/\.brand-mark \{[\s\S]{0,460}border: 1px solid var\(--seal\);/);
    expect(style).toMatch(/\.brand-mark \{[\s\S]{0,560}border-radius: 2px;/);
    expect(style).toMatch(/\.brand-mark \{[\s\S]{0,620}color: var\(--seal\);/);
    expect(style).not.toMatch(/\.brand-mark \{[\s\S]{0,200}background: var\(--ink\);/);
    // 10–10.5px 的「大字距全大写标签」全部消失
    expect(style).not.toContain("letter-spacing: 0.3em");
    expect(style).not.toContain("letter-spacing: 0.26em");
    expect(style).not.toContain("letter-spacing: 0.34em");
    expect(style).not.toContain("letter-spacing: 0.24em");
    // 标签地板：brand-kind / step-label / fact dt / note-sig / footline 都是 13px
    for (const rule of [".brand-kind {", ".step-label {", ".fact dt {", ".note-sig {", ".footline {"]) {
      expect(style).toMatch(new RegExp(`${rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]{0,320}font-size: 13px;`));
    }
    // 整份样式表没有低于 13px 的字号
    const sizes = [...style.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
    // 印章：box-shadow 描边换成 1px 实描边，印面文字用 --on-seal（暗色下反成近墨色）
    expect(style).not.toContain("box-shadow: 0 0 0 1px rgba(166, 61, 46, 0.15)");
    expect(style).toContain("border: 1px solid color-mix(in oklab, var(--seal) 25%, transparent);");
    expect(style).toMatch(/\.seal \{[\s\S]{0,320}color: var\(--on-seal\);/);
  });

  it("暗色：跟随系统 + data-theme 出口，首帧窗口底色同步", () => {
    const style = css();
    expect(style).toContain(':root[data-theme="dark"] {');
    expect(style).toContain("@media (prefers-color-scheme: dark) {");
    expect(style).toContain(':root:not([data-theme="light"]) {');
    // 两份暗色变量必须一模一样：亮/暗底座、朱砂、印面字、窗口悬停底
    for (const token of [
      "--paper: #111214;",
      "--paper-raised: #1a1b1f;",
      "--ink: #f2f4f7;",
      "--muted: #9aa0a8;",
      "--seal: #e0785f;",
      "--on-seal: #101010;",
    ]) {
      expect(style.split(token).length - 1).toBe(2);
    }
    // 硬编码的亮色 rgba 只允许存在于亮色令牌定义里，别处一律走令牌（暗色下要翻成白描）
    expect(style.split("rgba(22, 22, 22").length - 1).toBe(2);
    expect(style).toContain("border: 1px solid var(--rule-soft);");
    expect(style).toContain("background: var(--hover-fill);");
    // 主进程首帧底色：跟随 nativeTheme，不会在暗色系统上闪一下纸白
    const main = setupText("main.js");
    expect(main).toMatch(/const \{[^}]*nativeTheme[^}]*\} = require\("electron"\);/);
    expect(main).toContain('backgroundColor: nativeTheme.shouldUseDarkColors ? "#111214" : "#f5f2ea",');
    expect(main).not.toContain('backgroundColor: "#f5f2ea",');
  });

  it("排版与字体：lede 15px、headline 36px、数字收到 38px，woff2 随安装器打包", () => {
    const style = css();
    expect(style).toMatch(/body \{[\s\S]{0,200}font-size: 14px;/);
    expect(style).toMatch(/\.lede \{[\s\S]{0,240}font-size: 15px;/);
    expect(style).toMatch(/\.lede \{[\s\S]{0,300}line-height: 1\.65;/);
    expect(style).toMatch(/\.headline \{[\s\S]{0,320}font-size: 36px;/);
    expect(style).toMatch(/\.headline \{[\s\S]{0,400}font-weight: 500;/);
    expect(style).toContain("letter-spacing: -0.025em;");
    // 72px 的数字比标题还大：收到 38px，让 headline 当主角
    expect(style).not.toContain("font-size: 72px");
    expect(style).toMatch(/\.metric-value \{ font-size: 38px;/);
    // 字体：与主 Web 同一份 woff2，三处 @font-face + 两个字族前置
    expect(style.split("@font-face {").length - 1).toBe(3);
    expect(style).toContain('src: url("./fonts/instrument-sans-latin.woff2") format("woff2");');
    expect(style).toContain('src: url("./fonts/dm-mono-400-latin.woff2") format("woff2");');
    expect(style).toContain('src: url("./fonts/dm-mono-500-latin.woff2") format("woff2");');
    expect(style).toContain('--font-body: "Instrument Sans",');
    expect(style).toContain('--font-mono: "DM Mono",');
    for (const file of ["instrument-sans-latin.woff2", "dm-mono-400-latin.woff2", "dm-mono-500-latin.woff2"]) {
      expect(setupBytes(`renderer/fonts/${file}`)).toBeGreaterThan(10000);
    }
  });
});

describe("Editorial Ink 2.5：安装器按钮与选择（UPG-SETUP-BUTTON-001、SETUP-SELECT-001）", () => {
  it("按钮：窗口键 36 视觉 / 44 命中 + 矢量图标，次级键 36 高，主键 15px 与真箭头", () => {
    const style = setupText("renderer/styles.css");
    const html = setupText("renderer/index.html");

    // 窗口按钮：36×36 视觉 + 外扩 4px 的命中区，图标换成 1.5px 描边 SVG
    expect(style).toMatch(/\.win-button \{\n  position: relative;\n  width: 36px;\n  height: 36px;/);
    expect(style).toMatch(/\.win-button::after \{\n  content: "";\n  position: absolute;\n  inset: -4px;\n\}/);
    expect(style).toMatch(/\.win-button svg path,[\s\S]{0,200}stroke-width: 1\.5;/);
    expect(html).not.toContain("&#215;");
    expect(html).not.toContain(">&#8212;</button>");
    expect((html.match(/<svg viewBox="0 0 24 24"/g) ?? []).length).toBe(3);

    // 次级按钮：从零内边距的下划线文字变成 36px 高的可点方块，命中区 44
    expect(style).toMatch(/\.text-button \{\n  appearance: none;\n  position: relative;[\s\S]{0,400}min-height: 36px;/);
    expect(style).toMatch(/\.text-button \{[\s\S]{0,700}padding: 0 14px;/);
    expect(style).toMatch(/\.text-button \{[\s\S]{0,900}font-size: 14px;\n  font-weight: 500;/);
    expect(style).toMatch(/\.text-button::after \{\n  content: "";\n  position: absolute;\n  inset: -4px;/);
    expect(style).not.toContain("text-decoration: underline;");
    // 文字动作变体：44px 命中区 + 只在悬停时画出的下划线
    expect(style).toMatch(/\.text-button\.is-link \{\n  min-height: 44px;/);
    expect(style).toContain("background-size: 0% 1px;");
    expect(style).toContain("background-size: calc(100% - 0.8em) 1px;");
    expect(html).toContain('<button class="text-button is-link" id="btn-quit" type="button">退出</button>');
    expect(html).toContain('<button class="text-button is-link" id="btn-cancel" type="button">取消</button>');

    // 主按钮：15px/500、8px 圆角、-1px 悬停、按下回弹、内联 SVG 箭头
    expect(style).toMatch(/\.primary-button \{[\s\S]{0,600}border-radius: 8px;/);
    expect(style).toMatch(/\.primary-button \{[\s\S]{0,800}font-size: 15px;\n  font-weight: 500;/);
    expect(style).toContain("letter-spacing: 0.02em;");
    expect(style).toContain("transform: translateY(-1px);");
    expect(style).toContain("transform: translateY(1px) scale(0.985);");
    expect(style).not.toContain('content: "\\2192"');
    expect((html.match(/class="m-arrow"/g) ?? []).length).toBe(3);
    expect(style).toMatch(/\.primary-button:hover \.m-arrow \.m-arrow-head \{\n  transform: translateX\(3px\);/);

    // 禁用态不再用「浅底 + 纸白字」（1.32:1）：换成有对比度的成对令牌，亮暗各一份
    expect(style.split("--btn-disabled-bg:").length - 1).toBe(3);
    expect(style).toContain("--btn-disabled-bg: #e3ded1;");
    expect(style).toContain("--btn-disabled-ink: #5a554c;");
    expect(style).toContain("--btn-disabled-bg: #2f3136;");
    expect(style).toContain("--btn-disabled-ink: #9aa0a8;");
    expect(style).toMatch(/\.primary-button\[disabled\] \{[\s\S]{0,120}background: var\(--btn-disabled-bg\);/);
  });

  it("选择：勾选框 20×20 朱砂实底，安装位置整行可点，明暗开关可记住", () => {
    const style = setupText("renderer/styles.css");
    const html = setupText("renderer/index.html");
    const js = setupText("renderer/app.js");

    // 勾选框：20×20 / 6px 圆角 / 48%→64% 墨边框 / 朱砂底 + 两段式勾
    expect(style).toMatch(/\.check \{\n  position: relative;[\s\S]{0,300}min-height: 44px;/);
    expect(style).toMatch(/\.check-box \{\n  flex: 0 0 auto;\n  width: 20px;\n  height: 20px;\n  border: 1px solid color-mix\(in oklab, var\(--ink\) 48%, transparent\);/);
    expect(style).toContain("border-radius: 6px;");
    expect(style).toContain(".check:hover .check-box {");
    expect(style).toContain("color-mix(in oklab, var(--ink) 64%, transparent)");
    expect(style).toMatch(/\.check input:checked \+ \.check-box \{\n  background: var\(--seal\);\n  border-color: var\(--seal\);/);
    expect(style).toMatch(/\.check input:checked \+ \.check-box::after \{\n  opacity: 1;\n  transform: rotate\(42deg\) scale\(1\);/);
    expect(style).toContain("border-right: 2px solid var(--on-seal);");
    expect(style).toMatch(/\.check input:focus-visible \+ \.check-box \{[\s\S]{0,120}outline: 2px solid var\(--seal\);/);

    // 安装位置：整行是一个 role=button，点哪里都能换目录
    expect(style).toMatch(/\.path-row \{[\s\S]{0,600}min-height: 48px;/);
    expect(style).toMatch(/\.path-row \{[\s\S]{0,900}border-radius: 8px;\n  cursor: pointer;/);
    expect(html).toContain('<div class="path-row" id="path-row" role="button" tabindex="0" aria-label="更改安装位置">');
    expect(js).toContain('$("path-row").addEventListener("click", chooseDirectory);');
    expect(js).toContain('if (event.key !== "Enter" && event.key !== " ") return;');
    // 内层「更改…」的 click 冒泡到整行，只绑定一次，不重复弹框
    expect(js).not.toContain('$("btn-choose").addEventListener("click", chooseDirectory);');

    // 标题栏明暗开关：默认跟随系统，手动切过就记住
    expect(html).toContain('id="btn-theme"');
    expect(html).toContain('aria-pressed="false"');
    expect(js).toContain('const THEME_KEY = "heming.setup.theme";');
    expect(js).toContain('document.documentElement.dataset.theme = theme;');
    expect(js).toContain('$("btn-theme").addEventListener("click", toggleTheme);');
    expect(js).toContain("initTheme();");

    // 换屏改成 180ms 纯透明度；减少动效里位移动画归零
    expect(style).toMatch(/\.screen\.is-current \{\n  display: block;\n  animation: screen-in 180ms/);
    expect(style).toMatch(/@keyframes screen-in \{\n  from \{ opacity: 0; \}/);
    expect(style).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,400}\.text-button,[\s\S]{0,200}transition: none;/);
  });
});

describe("Editorial Ink 2.5：安装器动效（UPG-SETUP-MOTION-001）", () => {
  it("落章：过冲曲线（y2 = 1.2）换成项目入场曲线，起手幅度也收小", () => {
    const style = setupText("renderer/styles.css");

    // 基准 §3.2 禁止带过冲的弹性曲线；落章改成 280ms 的 ease-out 收笔
    expect(style).toContain("animation: seal-stamp 280ms cubic-bezier(0.22, 1, 0.36, 1) both;");
    expect(style).not.toContain("0.3, 1.2");
    expect(style).not.toMatch(/cubic-bezier\(\s*0?\.2,\s*0?\.8,\s*0?\.3,\s*1\.2\s*\)/);
    // 起手不再是 1.35 倍 + 12°，改成 1.16 倍 + 10°，落定仍是 -6°
    expect(style).toMatch(/@keyframes seal-stamp \{\n  from \{ opacity: 0; transform: rotate\(-10deg\) scale\(1\.16\); \}/);
    expect(style).toContain("to { opacity: 1; transform: rotate(-6deg) scale(1); }");
  });

  it("进度与预取走合成层；波浪能暂停，系统偏好运行期生效", () => {
    const style = setupText("renderer/styles.css");
    const html = setupText("renderer/index.html");
    const js = setupText("renderer/app.js");

    // 进度：width 动画（触发布局）改成 transform: scaleX(var(--p))
    expect(style).toMatch(/\.progress-fill \{\n  display: block;\n  width: 100%;\n  height: 100%;\n  background: var\(--ink\);\n  transform: scaleX\(var\(--p, 0\)\);\n  transform-origin: left center;/);
    expect(style).toMatch(/\.prefetch-fill \{\n  display: block;\n  width: 100%;[\s\S]{0,200}transform: scaleX\(var\(--p, 0\)\);/);
    expect(style).not.toContain("transition: width 240ms");
    // 不确定态自己带动画：减少动效时停在一条短段上，不能被 scaleX(0) 藏掉
    expect(style).toMatch(/\.progress\.indeterminate \.progress-fill \{[\s\S]{0,300}transform: none;/);

    // JS 侧只写自定义属性，不再碰 width
    expect(js).not.toContain("style.width =");
    expect(js).toContain('fill.style.setProperty("--p", String(clamped / 100));');
    expect(js).toContain('fill.style.removeProperty("--p");');
    expect(js).toContain('fill.style.setProperty("--p", "1");');

    // 波浪：1.5s 位移漂移换成 2.8s 只改透明度的呼吸，并给一个能停的开关
    expect(style).toContain("animation: dot-pulse 2.8s ease-in-out infinite;");
    expect(style).not.toContain("dot-drift");
    expect(style).toContain(".wave.is-paused .dot {\n  animation-play-state: paused;\n}");
    expect(style).toMatch(/\.wave-pause \{\n  position: relative;[\s\S]{0,400}min-height: 32px;/);
    expect(style).toMatch(/\.wave-pause::after \{\n  content: "";\n  position: absolute;\n  inset: -6px;/);
    expect(html).toContain('id="btn-wave-pause"');
    expect(js).toContain("function setWavePaused(paused) {");
    expect(js).toContain('$("btn-wave-pause").addEventListener("click", () => setWavePaused(!wavesPaused));');

    // 减少动效不再只在启动读一次：系统在安装途中改变也要跟着停/恢复
    expect(js).toContain('const query = window.matchMedia("(prefers-reduced-motion: reduce)");');
    expect(js).toContain('query.addEventListener("change"');
    expect(js).toContain("watchMotionPreference();");
    // 只恢复「因为系统偏好被停下」的那一次，不动用户自己按的暂停
    expect(js).toContain("} else if (pausedByPreference) {");
  });
});

// ── Shard 6 · 桌面标题栏与闪屏纸面（UPG-DESK-DESIGN-002 / DESIGN-003）──
// title-bar.js 是纯 Node 模块（不 require electron），闪屏是自包含 HTML，同样直接读文件断言。
function desktopText(rel: string): string {
  const candidates = [
    join(process.cwd(), "..", "..", "packages", "desktop", rel),
    join(process.cwd(), "..", "desktop", rel),
  ];
  for (const path of candidates) {
    try {
      return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    } catch {
      // 继续尝试下一个候选路径
    }
  }
  throw new Error(`找不到 packages/desktop/${rel}`);
}

describe("Editorial Ink 2.5：桌面标题栏令牌与闪屏纸面（UPG-DESK-DESIGN-002、DESIGN-003）", () => {
  it("标题栏：暖纸三档 + 墨色符号，旧冷灰 #fafafa/#666666/#e8eaed 清零", () => {
    const js = desktopText("title-bar.js");
    // 浅色：标题栏取 --panel、窗口取 --subtle、符号取 --muted
    expect(js).toContain('const TITLE_BAR_COLOR = "#fbfaf7";');
    expect(js).toContain('const WINDOW_BACKGROUND = "#f7f6f2";');
    expect(js).toContain('const TITLE_BAR_SYMBOL_COLOR = "#6f6f6f";');
    // 暗色：标题栏取 --surface、窗口取 --subtle、符号取 --ink（不再是偏蓝的 #e8eaed）
    expect(js).toContain('const TITLE_BAR_COLOR_DARK = "#16171a";');
    expect(js).toContain('const WINDOW_BACKGROUND_DARK = "#111214";');
    expect(js).toContain('const TITLE_BAR_SYMBOL_COLOR_DARK = "#f2f4f7";');
    // 旧 Tailwind 遗留中性灰不再作为取值出现（注释里可以提到旧值，但不能出现在引号里被使用）
    expect(js).not.toMatch(/"(?:#fafafa|#666666|#e8eaed)"/);
  });

  it("闪屏：纯白底换成暖纸，补 13px 跳过提示（400ms 淡入，减少动效静态可见）", () => {
    const js = desktopText("title-bar.js");
    const html = splashHtml();

    // 首帧底色与网页 --panel 对齐，冷白 #ffffff 清零
    expect(js).toContain('const SPLASH_BACKGROUND_LIGHT = "#fbfaf7";');
    expect(html).not.toContain("#ffffff");
    expect(html).toContain("--splash-bg: #fbfaf7;");
    expect(html).toContain("--muted: #6f6f6f;");
    // 暗色：地面 --surface、墨色 --ink、弱化 --muted
    expect(html).toContain("--splash-bg: #16171a;");
    expect(html).toContain("--ink: #f2f4f7;");
    expect(html).toContain("--muted: #9aa0a8;");

    // 跳过提示：13px 地板、底部居中、200ms 入场曲线、400ms 后淡入
    expect(html).toContain('<div class="skip-hint" id="skip-hint">点击或按 Esc 跳过</div>');
    expect(html).toMatch(/\.skip-hint \{[\s\S]{0,420}font-size: 13px;/);
    expect(html).toMatch(
      /\.skip-hint \{[\s\S]{0,540}transition: opacity 200ms cubic-bezier\(\.2, \.8, \.2, 1\);/,
    );
    expect(html).toContain("var SKIP_HINT_DELAY_MS = 400;");
    expect(html).toContain("document.getElementById('skip-hint').classList.add('visible');");
    // 减少动效：提示静态可见（不依赖 400ms 定时器）
    expect(html).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,500}\.skip-hint \{ opacity: 1; transition: none !important; \}/,
    );
  });
});
