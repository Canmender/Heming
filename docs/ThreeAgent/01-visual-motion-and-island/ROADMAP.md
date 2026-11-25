# Agent 1 施工技术路线与验收预案（ROADMAP）

> **执行准则**：每完成一个阶段即跑一次定向校验，不把未验证的变更带入下一阶段；严守 `COLLABORATION.md` 白名单与 `SPEC.md` 过时作废项决议。

---

## 阶段总览（Step 0 → Phase 3）

```
[Step 0] 基线复核 & 测试护城河 ──▶ [Phase 1] Editorial Ink 3.0 & Motion 3.0 底座
                                              │
[Phase 3] 量化门禁 & 回滚收口 ◀── [Phase 2] 灵动岛 3.0 升级 & 外壳去噪
```

---

## Step 0：全绿基线复核与测试护城河补齐

> **实时校准**：`pnpm typecheck` 与 `island/adapters.ts` 今日已全绿（`turnProgress.ts:18` 已提供 `conversationId: string`），**本步不再改写 `turnProgress.ts` 或伪造 TS 编译修补**。

1. **基线命令核对**：
   ```powershell
   pnpm --filter @heming/web typecheck
   pnpm --filter @heming/web exec vitest run src/lib/tokens.test.ts src/lib/designScales.test.ts src/lib/shard6Visual.test.ts src/lib/island/ src/components/island/
   ```
2. **清理现网唯一 stderr 警告**：修复 `packages/web/src/components/island/DynamicIslandHost.test.tsx:139-147` 主题观察器测试用例未包裹 `act(...)` 的 React 警告。
3. **补齐灵动岛测试护城河**：
   - 新增 `packages/web/src/store/island.test.ts`：覆盖 P0 > P1 > P2 > P3 仲裁、`shouldAutoExpand` 克制规则（同会话/模态阻塞不弹、跨页 P0 弹）、`pruneExpired` TTL 过期清理、`upsertActivity` 原地合并与 `handleRemoteAction`；
   - 新增 `packages/web/src/lib/island/adapters.test.ts`：覆盖 `syncTurnProgress`（含空串防护）、`syncHitl` 去重与跨页触发、`syncJobReady`、`syncModelAlerts`。

**退出门禁**：Step 0 新增测试全部 PASS，0 `act(...)` stderr 警告。

---

## Phase 1：Editorial Ink 3.0 Token 与 Motion 3.0 底座

1. **Token 双源同步升级**：
   - 修改 `packages/web/src/index.css`：校准 `:root` 与 `[data-theme="dark"]` 的 OKLCH `--subtle-2/3/4`；新增 `--shell-top-hi`、3 条解析 `linear()` 弹簧、6 档 `--dur-*`；补全 `@layer base` 排版规则；原地升级 L1180 `.ui-composer-shell`；追加 `.ui-page-enter`、`.ui-dialog-*`、`.ui-popover-surface`、`.ui-collapsible`、`.ui-scroll-hairline`、`.ui-chat-scroll-fade`、`.ui-tool-timeline`、`.markdown-body.is-streaming` 与 `prefers-reduced-motion` 兜底；
   - 修改 `packages/web/src/lib/tokens.ts` & `tokens.test.ts`：保留 2.5 常量原值，追加 `SUBTLE_TONES_3` 与 `MOTION_3` 并补充 CSS 同源校验测试。
2. **零依赖微交互组件落盘**：
   - 新增 `packages/web/src/lib/motion/useFlipMorph.ts` + `useFlipMorph.test.ts`；
   - 新增 `packages/web/src/components/ui/RollingNumber.tsx` + `RollingNumber.test.tsx`。
3. **浮层与指示条基元升级**：
   - 升级 `Dialog.tsx`（保留 `ui-overlay-shadow`）、`MenuPopover.tsx`（保留 `ui-menu-pop` 并加 `data-placement`/`data-align`）、`TabIndicator.tsx`（加 `ResizeObserver`，保持 `--tab-w` 无单位数值）。

**Phase 1 定向验收**：
```powershell
pnpm --filter @heming/web typecheck && pnpm --filter @heming/web exec vitest run src/lib/tokens.test.ts src/lib/designScales.test.ts src/lib/motion/ src/components/ui/Dialog.test.tsx src/components/ui/MenuPopover.test.tsx src/components/ui/TabIndicator.test.tsx src/components/ui/RollingNumber.test.tsx
```

---

## Phase 2：灵动岛 3.0 升级与全局外壳极简化

### 2A. 灵动岛 3.0（严格增量，不推翻 P0–P2）
1. 在 `DynamicIslandHost.tsx` 的 `.island-cluster` 接入 `useFlipMorph`（`morphRadius: true`）；
2. 在 `index.css` `UPG-ISLAND-001` 段清理 `.island-body`（L3413/3417）`filter: blur(2px)`，为 `.island-expanded` 补 `@starting-style`，为非 dormant 的 `.island-dot--accent`/`.island-dot--danger` 补呼吸轻脉（`reduced-motion` 停止）。

### 2B. 全局外壳与安全弹窗去噪
1. **`TopBar.tsx`**：右侧 `topbar-actions` 降噪为静默 `opacity-75 hover:opacity-100 focus-within:opacity-100`；
2. **`ConversationRail.tsx`**：展开态与收起态「新对话」主按钮改为轮廓抬升键（保留 `WorkspacePickerMenu`）；组折叠保留卸载语义以过 `ConversationRail.test.tsx:114-120`，展开加轻量入场；
3. **`AccountMenu.tsx`**：移除弹层重复「设置」项（清理无用 import）；
4. **`NotificationCenter.tsx` & `NotificationCenter.test.tsx`**：移除 `FILTERS` 中 `staff` 筛选按钮并对齐测试；
5. **`ToolApprovalModal.tsx`**：`danger` 卡片去大面积红底，改为 `border-line border-l-[3px] border-l-danger`；
6. **`CommandPalette.tsx`（仅改 L583/610/641–643）**：接入 `.ui-dialog-panel`、底线改 `border-line-soft`、选中项加 `border-l-2 border-l-accent`。

> **边界移交说明**：原 `BootWave.{tsx,test.tsx}` 已连同 `WordmarkWrite.{tsx,test.tsx}`、`packages/desktop/splash*`、`splash-pipa-workbench/**` 正式移交给 **Agent 4**，列入 Agent 1 严禁触碰黑名单。

**Phase 2 定向验收**：
```powershell
pnpm --filter @heming/web exec vitest run src/components/TopBar.test.tsx src/components/assistant/ConversationRail.test.tsx src/components/NotificationCenter.test.tsx src/components/BootWave.test.tsx src/components/ToolApprovalModal.test.tsx src/components/CommandPalette.test.tsx src/components/island/ src/store/island.test.ts src/lib/island/ src/lib/designScales.test.ts src/lib/shard6Visual.test.ts
```

---

## Phase 3：全量门禁验收与回滚预案

### 3.1 最终验收命令（`D:\Heming` 根目录执行）
1. **类型检查（必跑且必须全绿）**：
   ```powershell
   pnpm --filter @heming/web typecheck
   pnpm typecheck
   ```
2. **全量 Web 单元测试（必跑且必须全绿）**：
   ```powershell
   pnpm --filter @heming/web test
   ```
3. **跨栈桌面测试校验（确保未误伤 `BootWave` / `splash` 契约）**：
   ```powershell
   node --test packages/desktop/splash.test.js packages/desktop/island-window.test.js packages/desktop/island-bridge.test.js
   ```
4. **运行时视觉审计（需本机 Chrome 与先构建 `packages/server/dist`）**：
   ```powershell
   pnpm design:audit
   ```
   - 通过标准：`横向溢出 = 0`、`对比度不合格 = 0`、`11px 正文残留 = 0`、`reduced-motion` 下运行中动画 `= 0`（`shard6Visual.test.ts:649`）。若缺少前置构建/Chrome，必须在交付汇报中如实标注。

### 3.2 分层回滚预案
- **单组件回归**（如 `ConversationRail` / `NotificationCenter` 触发旧断言失败）：仅 `git checkout -- <对应单文件>` 隔离回退，不影响 3.0 CSS Token 底座；
- **动效兼容问题**（如 Windows 特定 GPU 驱动下 `@starting-style` / `interpolate-size` 闪烁）：因 `Dialog` / `MenuPopover` 同时保留了既有 `.ui-enter-pop` / `.ui-menu-pop` 类名，可直接在 `index.css` 注释或回退新增 `.ui-dialog-*` / `.ui-popover-surface` / `.ui-collapsible` 规则，零 TSX 回改代价；
- **边界越界检测**：合流前执行 `git diff --name-only`，确认改动文件 100% 落在 `COLLABORATION.md` 第一节白名单内（严禁包含 Agent 2 / Agent 3 / Agent 4 黑名单文件）。
