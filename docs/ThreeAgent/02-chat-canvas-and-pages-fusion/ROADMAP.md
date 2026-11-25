# Agent 2 技术路线图：Step 0 → Phase 1 → Phase 2 与量化验收（d.415.4.198.14）

> **合流基准**：`d.415.4.198.14` 全仓 `pnpm typecheck` 与既有单测已全绿；本包路线以**零回归、按阶推进、步步实跑验证**为准则。

---

## 一、Step 0：基线死链与告警清理（保持全绿）

> 注意：旧版中的 `teamSignals.test.ts` 与 `island/adapters.ts` TS2339 已在今日基线修复并全绿，Step 0 **不重复改动**这两处。

1. **S0-1 清理 `CommandPalette` 死链接 `new-task`**：
   - 编辑 `packages/web/src/lib/palette/actions.ts`（删除 `"new-task"` 联合类型与菜单项）、`packages/web/src/components/CommandPalette.tsx:400-403`（仅删 `case "new-task":` 4 行，不改样式），同步更新 `palette.test.ts`。
2. **S0-2 消除 `plugins` 与 `collab` 重复路由**：
   - 编辑 `scripts/design-audit.mjs:103` 移除 `["协作", "collab"]`；编辑 `packages/web/src/store/ui.ts:454` 从 `SESSION_PAGE_IDS` 移除 `"collab"`（保留 `Page` 联合类型字面量 `"collab"` 并在 `resolvePage` 折叠至 `"chat"` / `"plugins"`），同步更新 `store/ui.test.ts:120-122`。
3. **S0-3 消除 `vite.config.ts:7` JSON import 告警**：
   - 将 `import appPkg from "../desktop/package.json";` 改为 `import appPkg from "../desktop/package.json" with { type: "json" };`。

**Step 0 快验命令**：
```powershell
pnpm --filter @heming/web typecheck
pnpm --filter @heming/web test src/lib/palette/palette.test.ts src/store/ui.test.ts src/lib/tokens.test.ts
```

---

## 二、Phase 1：一问一答主画布极简化（核心面 ① 底座）

按**顶栏 → 横幅与 QuickAsk → 输入岛与时间轴 → 消息行与菜单**四步落盘：

1. **P1-1 `OrchestrationBar` 12+ → 4 项与零噪音**
   - 修改 `OrchestrationBar.tsx` 隐去 `toolsCount === 0` / `tasksCount === 0` 胶囊；
   - 修改 `ChatPageRuntime.tsx:6548-6695`：隐去 `connState === "open"` 绿胶囊、隐藏常态 `Worktree 沙箱` 按钮、合并「会话进度」+「产物预览」为单一工作台开关；
   - 同步更新 `OrchestrationBar.test.tsx` 与 `ChatPage.test.tsx`。
2. **P1-2 8+ 横幅收敛 + 灵动岛分流 + `QuickAsk` 消费**
   - 将 `.ui-composer-shell` 内的 `JobReadyBar` / `PlanReadyBar` / `GoalBar` / `RoundLimitHint` / `SubagentRuns` / `JobPanel` 全部移出 `.ui-composer-shell` 外，进入单槽位优先级仲裁器（常态 0、有事 ≤1、超限 `+N 项`）；
   - 合并后台任务条并推状态入 `useIslandStore`；`ResumeBar` 仅留 `interrupted`；移除 `ContextMeter` `/compact` 催促；
   - 在 `App.tsx` / `ChatPageRuntime.tsx` 消费 `QUICK_ASK_TRANSFER_EVENT` 与 `QUICK_ASK_PENDING_KEY`（使用真实 `HybridHit.rel` / `line` / `page` / `snippet`）。
3. **P1-3 `36px` 遮罩 + 一体化输入岛 + `1.5px` 时间轴**
   - `ChatPageRuntime.tsx:6824` `data-testid="message-list"` 挂 `.ui-chat-scroll-fade`；
   - `ChatPageRuntime.tsx:7612` `data-testid="composer-actions"` 去掉 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`；
   - 安全范围 `"auto"` 收起文本仅留图标；合并 `TurnProgressLine` 与 `conversation-meter` 为单行；
   - `AgentStreamBubble.tsx` `ToolTraceList` 改 `.ui-tool-timeline` + `tabular-nums`；`ReasoningBlock` / `ToolTraceGroup` 接 `.ui-collapsible`。
4. **P1-4 消息行 `ui-reveal` + `+` 菜单 7→3 + `/` 命令 10→3–4**
   - `ChatPageRuntime.tsx:6919-6970` `edit-resend` 改 `group/msg` + `ui-reveal`；`MessageRow.tsx` 去用户气泡顶部时间占行、助手操作条移底水平 `ui-reveal`；
   - `+` 菜单合并图片/文件，删 `EmojiPicker` 与 `exportConversation`；`slashCommands.ts` 保留 `/plan`、`/goal`、`/rewind`、`/init`（+ 自定义），同步更新 `slashCommands.test.ts`、`SlashCommandMenu.test.tsx`、`statusReport.ts/.test.ts`、`ChatPage.test.tsx`。

**Phase 1 快验命令**：
```powershell
pnpm --filter @heming/web typecheck
pnpm --filter @heming/web test src/components/chat/ src/components/ChatPage.test.tsx src/components/AgentStreamBubble.test.tsx src/lib/agentRuntime/slashCommands.test.ts src/components/SlashCommandMenu.test.tsx src/lib/designScales.test.ts
```

---

## 三、Phase 2：7+N → 3 核心面大融合 × 团队去轮询 × 设置/模型瘦身

1. **P2-1 三核心面路由与主画布吞并**
   - 修改 `App.tsx`、`SidebarNav.tsx`、`Sidebar.tsx`、`store/ui.ts`、`lib/palette/pages.ts`：默认入口切至 `"chat"`；`App.tsx` 主视图挂 `key={currentPage}` + `.ui-page-enter`（严禁用 `<ViewTransition>`）；单机模式隐藏 `"team"`；`resolvePage` 兼容全部旧路由；
   - `AssistantPage.tsx` 吸收原 `HomePage` 有效提示为输入区上方 `≤1` 条轻胶囊，退役 4 张统计卡与 `MyTasksDialog` 中转阻断（与 Agent 1 协同收敛 `ConversationRail.tsx` 的 `WorkspacePickerMenu`）。
2. **P2-2 团队大盘纯 WS 去轮询 + 500ms GET 去重**
   - 删除 `TeamPage.tsx`（`ROSTER_POLL_MS` / `FEED_POLL_MS` / `SYNC_POLL_MS`）与 `TeamWorkspace.tsx`（`WORKSPACE_POLL_MS`）4 个 `setInterval` 及 `window.focus` 三连拉，改 `subscribeTeamSignals` + `visibilitychange` 30s 节流 + 重连补偿；
   - `lib/api.ts` + `store/chat.ts` 落地 `500ms` GET 去重 / in-flight 合并 / 写失效；
   - `TeamTaskBoard.tsx` 去常驻提示与列副标题，卡片底部 `tabular-nums`，接通 `taskSessionMap` 跳转主画布（严守 `UPG-TEAM-*` 全断言）。
3. **P2-3 核心面 ③（脑库与系统：设置/模型/能力瘦身）**
   - `KnowledgePage.tsx` 退回阅读态（保 `beforeunload`），规则后台默认应用；
   - `PluginsPage.tsx` / `SkillsPage.tsx` / `InterfacesPage.tsx` 收口单一「我的能力」开关列表；
   - `ModelPage.tsx` / `model/*` 保留来源 4 常规动作 + 3 档 `AutoPilotPreset` 模板卡，其余 20+ 旋钮与 `MorePanel` 5 Tab、`RoutingPanel` 6 字段规则表折入「开发者高级抽屉」，守住 `providerFormSetters.ts` 与 `modelPanelProps.test.ts`；
   - `SettingsPage.tsx` 15 张卡合并为 4–5 核心项（保 `HitlPolicy.floor <= write` 与 `RollbackList`），同步更新 `lib/settings/registry.ts` 与 `registry.test.ts`。

**Phase 2 快验命令**：
```powershell
pnpm --filter @heming/web typecheck
pnpm --filter @heming/web test src/App.test.tsx src/components/Sidebar.test.tsx src/components/HomePage.test.tsx src/components/AssistantPage.test.tsx src/components/TeamPage.test.tsx src/components/team/ src/components/ModelPage.test.tsx src/components/model/ src/components/SettingsPage.test.tsx src/lib/settings/registry.test.ts
```

---

## 四、三路合流与终极量化验收门禁

1. **推荐合流顺序**：`Agent 3` → `Agent 1` → `Agent 2`（先落后台契约与 3.0 `.ui-*` CSS 基元，最后由 Agent 2 在主画布完整验收并清理 `CommandPalette.tsx:400-403`）。
2. **最终全量验收命令（`D:\Heming` 根目录，全部 `EXIT 0` 才算完工）**：
   ```powershell
   pnpm typecheck
   pnpm --filter @heming/web test
   pnpm design:audit
   ```
3. **量化通过标准**：
   - `pnpm typecheck` 与 `pnpm --filter @heming/web test`（含 `designScales.test.ts`、`modelPanelProps.test.ts`、`registry.test.ts`、`OrchestrationBar.test.tsx`）全部 0 失败；
   - `pnpm design:audit` 路由不再重复扫 `collab`，零横向溢出、零对比度不达标、零 `11px` 正文、首页首屏挂载无 5ms 重复 GET 双请求；
   - 主界面顶栏 ≤4 项核心控件、输入框上方常态 0 横幅、团队页 0 个 `setInterval` 轮询。

---

## 五、分阶段回滚预案

| 阶段 | 风险点 | 最小化回滚手段 |
| :--- | :--- | :--- |
| **Step 0** | 旧快捷键或旧测试引用 `"new-task"` / `"collab"` | 保留 `Page` 联合类型与 `resolvePage` 折叠映射，仅回滚 `actions.ts` 或对应测试断言。 |
| **Phase 1** | `ChatPageRuntime.tsx` / `ChatPage.test.tsx` 断言大面积适配失败 | 按「顶栏 → 横幅 → 输入岛/时间轴 → 菜单/命令」逐子提交拆分；若 Agent 1 `.ui-*` 类尚未合流，先保留语义类名与基础 Tailwind 布局类确保可用性不降级。 |
| **Phase 2** | 500ms GET 缓存引起写后读脏数据 / `ModelPage` 闭环测试失败 | 立即检查写路径 `method !== "GET"` 清空逻辑与 `clearApiGetCacheForTests()`；`ModelPage` 若有遗漏字段触发 `modelPanelProps.test.ts`，只删未使用解构或将逻辑收敛至高级抽屉子组件。 |
