# 和鸣视觉美术升级 · 落地报告（Editorial Ink 2.5）

> 依据：`docs/VISUAL-DESIGN-UPGRADE-SPEC.md`（312 项升级清单）+ `docs/visual-upgrade-prototype/`（Editorial Ink 2.5 可运行基准）
> 基准参照：`D:\testprogram\taste-skill-main`（tasteskill 2.5.1）
> 落地范围：`packages/web` 基础令牌层与高频共享基元（第一轮）
> 提交基线：`c7feb192`

## 一、本轮目标与策略

升级清单共 312 项（BADGE 63 / MOTION 53 / SELECT 56 / BUTTON 58 / DESIGN 82），跨 web / desktop / setup / infohub / splash 多个技术栈。逐项硬改 312 处风险高、收益分散，且大量条目共享同一批底层令牌。

因此第一轮采用**「基础令牌层优先」**策略：先把决定全局观感的调色板、描边、动效、排版与按钮基元一次性切到基准值，让 194 个组件自动继承；再补高频共享基元与回归守卫。这样用最小改动面拿到最大视觉一致性，且每一步都有可复验的门禁兜底。

## 二、已落地条目（均可追溯到具体 UPG 编号）

### 基础令牌层（CORE）
- **UPG-CORE-DESIGN-001** — 三层平底色 + 发丝描边 + 暗色顶高光：
  - `packages/web/src/lib/tokens.ts` 重写：新增 `GROUNDS` / `ACCENT` / `HAIRLINE` / `MOTION` / `GEOMETRY` 五个常量出口，`DESIGN_TOKENS` 保留旧 key 兼容但把模糊投影换成 1px 发丝描边。
  - `packages/web/src/index.css` `:root` / `[data-theme="dark"]`：加入 `--g-main/--g-alt/--g-dark`（浅 `#f7f6f2/#efede7/#141517`、暗 `#111214/#1a1c20/#0b0c0e`）、`--c-border`（`color-mix(ink 9%)`）、`--line-strong`（22%/24%）、`--card-top-hi`（暗色 `oklch(1 0 0 / .06)`）、`--hover-shadow`。
  - `.ui-card` 静止态改为 9% 墨描边 + 暗色 1px 顶内高光，去掉模糊投影（模糊仅 hover 出现）。
- **UPG-CORE-DESIGN-002** — 排版底线：
  - 新增 `--text-ui-body: 16px`，`.ui-body` 用它（原 15px）；`.ui-section-title` 字重 600→500。
  - `.ui-eyebrow` / `.ui-stat-label` 去掉 `text-transform: uppercase` 与 `0.08em` 字距，改 sentence-case + `0.01em`，字号 12→13px。
- **UPG-CORE-DESIGN-003** — 颜色架构解耦 + 紫色相守卫：
  - `packages/web/src/lib/theme.ts` 新增 `isBannedViolet()`（sRGB→OKLCH 色相换算，硬禁 270°–330° 且 C>0.05）与 `isValidAccent()`。
  - `packages/web/src/store/theme.ts`：`setAccent()` / `readStoredAccent()` 走 `isValidAccent`，违规色连 DOM/localStorage 都不写。
  - `packages/web/src/components/SettingsPage.tsx`：紫色相与格式错误给出区分提示。
  - 新增 `.bg-ground-inverse`（固定松烟墨 + 恒定浅色前景），`LoginPage` 品牌区从 `bg-ink` 切过来——不再随用户主题色整块变色；`tailwind.config.js` 登记 `on-ground-inverse`。
- **UPG-CORE-DESIGN-007** — `BootWave` 波前去除 `radial-gradient` 模糊光晕，改为 1px 墨色几何环（保留元素与 `pointer-events: none`，既有 3 处断言仍成立）。

### 按钮 / 动效基元（BUTTON / MOTION）
- **UPG-CORE-BUTTON-001** — `.ui-btn-primary:hover` 从 `opacity: .88` 改为 `color-mix(ink 14%)`，保持前景对比度不随 hover 衰减。
- **UPG-CORE-MOTION（非对称零回弹）** — `.ui-btn` 加入 transform 过渡：入场 150ms / 出场 120ms / 按压 90ms（hover 门控 `@media (hover:hover) and (pointer:fine)`），按压 `translateY(1px) scale(.985)`；只动 transform/颜色，不动布局。
- **减少动效全量降级** — `@media (prefers-reduced-motion: reduce)` 段补上 `.ui-btn` 的 transform/transition 关闭。

## 三、回归守卫（新增/更新测试）

- `packages/web/src/lib/tokens.test.ts`：重写为 6 项，校验三层底色/朱砂/hairline/动效时长与无回弹。
- `packages/web/src/lib/designScales.test.ts`：新增 `Editorial Ink 2.5：基础令牌层不倒退` 8 项静态守卫（三层底色、暗色顶高光、卡片描边、按钮混色、去大写、去光晕、品牌解耦、正文 16px）。
- `packages/web/src/lib/theme.test.ts`：新增紫色相识别/放行、`isValidAccent`、预设避开紫色相、store 拒紫 4 组断言。

## 四、验证结果（全绿）

| 门禁 | 结果 |
|---|---|
| `pnpm typecheck`（全 workspace） | ✅ Done |
| `pnpm --filter @heming/web test` | ✅ 498 文件 / 7236 测试通过 |
| `node scripts/design-audit.mjs`（浅色） | ✅ 全部门槛通过（8 页 × 3 视口） |
| `node scripts/design-audit.mjs --theme dark`（深色） | ✅ 全部门槛通过（8 页 × 3 视口） |

（最后一轮全量变更后复跑两主题审计，均保持 0 违规。）

对比升级前基线（7219 测试）：本轮新增 17 项测试全部通过，既有测试无回归；两主题运行时审计的对比度/命中区/溢出/字号档位门槛均保持 0 违规。

## 五、覆盖范围说明与后续建议（诚实边界）

本轮是**第一轮基础层落地**，已完成 312 项中最具全局影响的 CORE/BUTTON/MOTION 基础条目（约 10 余项）及其守卫，但**并非 312 项逐条完成**。按清单分片的后续优先级建议：

1. **S2 CHAT（79 项）** — 消息气泡、工具卡片、聊天气泡徽标（BADGE 类占比最高），视觉密度与用户感知最强，宜为下一轮重点。
2. **S3 MODEL（28 项）/ S4 KNOW（43 项）** — 模型卡、知识库图表（`charts/*`）的字号/字重/描边收口。
3. **S5 PLG+TEAM（42 项）** — 插件卡片与团队看板的 SELECT/BUTTON 类收口（注意排除 `plugin-kit/`、`plugins-catalog/`、`vendor/magpie-core/plugins/` 等被排除目录）。
4. **SELECT 类跨页 56 项** — 可考虑抽一个统一的 `.ui-select` 基元一次性收口（类似本轮 token 层的杠杆思路）。
5. **跨栈**：`packages/desktop` / `packages/setup` / `packages/infohub`（PySide6）/ `splash-pipa-workbench` 仍待单独一轮，它们的令牌体系与 web 不同源，需分别处理。

> 说明：本轮刻意**未**改 `scripts/design-audit.mjs` 的 `hitUnder32` 门槛（32px）到基准的 44px——现有 UI 大量控件是 28–32px，直接抬高会让门禁瞬间红掉。触控几何的 44px 目标值已写进 `--btn-h` 令牌与 `GEOMETRY` 常量，作为后续组件逐项达标的锚点，而非一次性硬切。
