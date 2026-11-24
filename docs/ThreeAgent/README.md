# 和鸣（Heming）三路并行施工总控台（Three-Agent Execution Hub）

> **设计目标**：将「Editorial Ink 3.0 视觉质感 × 一问一答界面大融合 × 后台静默自愈引擎」拆分为 **3 个文件写入互不重叠、契约清晰对齐的独立施工包**，让 3 名编程智能体可同时在独立 Git Worktree / 分支中零冲突并行推进。  
> **目录性质**：本目录仅包含施工指令与接口契约；**严禁在此阶段直接修改业务源码**。

---

## 一、三路并行总览表

| 施工包目录 | 智能体角色 | 核心职责与交付物 | 包内文件用途 |
| :--- | :--- | :--- | :--- |
| **`01-visual-motion-and-island/`** | **Agent 1**<br>视觉质感 × 动效底座 × 灵动岛与外壳极简化 | 1. **Step 0**：修复 `island/adapters.ts` 与 `TurnProgress.conversationId` 对接红灯；<br>2. **Editorial Ink 3.0 & Motion 3.0**：同步 `index.css`（OKLCH 暖/暗校准、`linear()` 曲线、`@starting-style`、`interpolate-size`、`text-autospace`、四级 `reduced-motion`）与 `lib/tokens.ts`（`SUBTLE_TONES_3`/`MOTION_3`），守卫 Neon 4 条裁减红线；<br>3. **零依赖微交互**：新增 `useFlipMorph.ts` 与 `RollingNumber.tsx`；<br>4. **灵动岛 3.0 与外壳瘦身**：升级 `TopBar.tsx` + `components/island/*`、`ConversationRail` 释放朱砂预算、`AccountMenu` 去重复设置、`NotificationCenter` 清废弃 `staff`、`BootWave` 缩至 `≤400ms`、`ToolApprovalModal` `3px` 危险竖条、`CommandPalette` 质感升级。 | • **`PROMPT.md`**：直接复制发给 Agent 1 的标准化提示词<br>• **`SPEC.md`**：完整可执行规格书与 CSS/TS 配方<br>• **`FILE-BOUNDARY.md`**：独占白名单、禁改黑名单与 3 项契约 |
| **`02-chat-canvas-and-pages-fusion/`** | **Agent 2**<br>一问一答主画布 × 页面大融合 × 团队与设置瘦身 | 1. **Step 0**：修 `teamSignals.test.ts` TS2339、删 `new-task` 死链接与 `collab` 重复路由、修 `vite.config.ts` JSON import 告警；<br>2. **主对话区极简化**：`OrchestrationBar` 12+ → 4 项、8 类 `ComposerBanner` 收敛进岛、`36px` 渐隐遮罩 + 一体化 `20px` 悬浮输入岛、`1.5px` 工具时间轴、「编辑重发」改 hover、`+` 菜单 7→3 项、`/` 命令 10→3–4 个、消费 `QUICK_ASK_TRANSFER_EVENT`；<br>3. **7+N → 3 核心面大融合**：主画布吸收 `HomePage`/`MyTasksDialog`；团队大盘去 4 个 `setInterval` + 500ms GET 去重消灭首页并发双请求；设置页 15 卡 → 4–5 项、模型页 20+ 旋钮收敛为一键来源 + 3 档模板。 | • **`PROMPT.md`**：直接复制发给 Agent 2 的标准化提示词<br>• **`SPEC.md`**：减法 5 问门禁、完整融合规格与 TSX 示例<br>• **`FILE-BOUNDARY.md`**：独占白名单（含 `App.tsx`）、禁改黑名单与跨组契约 |
| **`03-silent-engine-and-core-fusion/`** | **Agent 3**<br>后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉 | 1. **Step 0**：修 `cli/src/tooling.ts` / `tooling.test.ts` TS2345 与 `run.test.ts:154` 安全拦截顺序冲突，补充 `TurnProgress.conversationId?: string`；<br>2. **Zero-Config Auto-Pilot**：拆除 `llmRoute.ts` × `agentStream.ts` **18 倍**嵌套重试风暴为单层 `MAX_ASKS = 6`；实现视觉/轻模型自动分流、429 同池切号、`llmMask` 公网默认脱敏；<br>3. **后台静默压缩 & Cache-Safe**：80% 水位后台预压缩、移除 `manualCompact.ts` 双写负担、锁死静态 `systemPrompt` + 核心工具表、接通 `attribution.ts` 零模型调用溯源；<br>4. **`SafeEditTransaction` & 下沉 `@heming/agent-core`**：Worktree `sessions.json` 落盘与启动 GC、`shell:run` 统一 `cwd`、接入 `guardian.ts`、切断 CLI 对 `evals/runner/` 反向依赖。 | • **`PROMPT.md`**：直接复制发给 Agent 3 的标准化提示词<br>• **`SPEC.md`**：底层引擎重构规格与状态机设计<br>• **`FILE-BOUNDARY.md`**：独占白名单（零 `.tsx`/CSS 修改）、禁改黑名单与类型契约 |

---

## 二、如何同时调用三个智能体（零冲突并行指南）

### 2.1 推荐启动方式（3 个独立 Worktree / 分支并发）
1. 为 3 名智能体各自检出独立 Git Worktree（或独立分支），避免构建缓存与本地文件互踩：
   ```powershell
   git worktree add ..\Heming-agent1 -b feat/three-agent-1
   git worktree add ..\Heming-agent2 -b feat/three-agent-2
   git worktree add ..\Heming-agent3 -b feat/three-agent-3
   ```
2. 打开 3 个对话窗口，分别将其工作区指向对应的 Worktree，并**原样复制**对应目录下的 `PROMPT.md` 代码块内容发给各自智能体：
   - 窗口 1 → [`01-visual-motion-and-island/PROMPT.md`](./01-visual-motion-and-island/PROMPT.md)
   - 窗口 2 → [`02-chat-canvas-and-pages-fusion/PROMPT.md`](./02-chat-canvas-and-pages-fusion/PROMPT.md)
   - 窗口 3 → [`03-silent-engine-and-core-fusion/PROMPT.md`](./03-silent-engine-and-core-fusion/PROMPT.md)

### 2.2 零文件重叠保障与唯一接缝
- **99% 目录物理隔离**：
  - **Agent 1** 独占 `index.css`、`lib/tokens.ts`、`lib/motion/**`、`components/ui/{Dialog,MenuPopover,RollingNumber,TabIndicator}.tsx`、`TopBar.tsx`、`components/island/**`、`store/island.ts`、`lib/island/**`、`ConversationRail.tsx`、`AccountMenu.tsx`、`NotificationCenter.tsx`、`BootWave.tsx`、`ToolApprovalModal.tsx`；
  - **Agent 2** 独占 `App.tsx`、`Sidebar*.tsx`、`HomePage.tsx`、`AssistantPage.tsx`、`ChatPage*.tsx`、`components/chat/**`、`AgentStreamBubble.tsx`、`MessageRow.tsx`、`components/team/**`、`components/model/**`、`components/settings/**`、`components/plugins/**`、`KnowledgePage.tsx`、`lib/palette/{actions,pages}.ts`、`lib/team/{teamSignals.test.ts,teamIslandAdapter.ts}`、`lib/api.ts`、`store/{ui,chat}.ts`；
  - **Agent 3** 独占 `packages/agent-core/**`、`packages/cli/**`、`packages/desktop/{file-fs,shell-run}.js`、`lib/agentStream.ts`、`lib/agentRuntime/{turnProgress,upstreamRetry,cacheSafeContext}.ts`、`lib/llm*`、`lib/modelAutoPilot.ts`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/{attribution,runRecorder}.ts`、`lib/agentContext/**`（**零 `.tsx` / CSS 修改**）。
- **唯一行段隔离接缝（提前约定，合流零冲突）**：
  - **`packages/web/src/components/CommandPalette.tsx`**：Agent 1 仅改 JSX 视觉壳与选中行样式（L576–645 区间）；Agent 2 仅清理 `runAction` 内已失效的 4 行 `case "new-task":` 分支（L400–403 区间，因 `lib/palette/actions.ts` 移除 `"new-task"` 后必需清理）。行段完全不重叠，合并时各自保留即可。

---

## 三、跨智能体共享契约速查表

| 契约名称 | 定义方 | 消费方 | 关键符号 / 约定（严禁单方面改名） |
| :--- | :--- | :--- | :--- |
| **`TurnProgress.conversationId`** | **Agent 3**<br>(`lib/agentRuntime/turnProgress.ts`) | **Agent 1** (`lib/island/adapters.ts`)<br>**Agent 2** (`ChatPageRuntime.tsx`) | `TurnProgress` 新增可选 `conversationId?: string`，并在 `recordTurnProgress` / `hydrateTurnSummaries` 写入；`adapters.ts` 做非空窄化守卫。 |
| **`useIslandStore` & `IslandActivity`** | **Agent 1**<br>(`store/island.ts`, `lib/island/types.ts`) | **Agent 2** (`ChatPageRuntime.tsx`, `teamSignals.ts`)<br>**Agent 3** (`onAutoFailover`) | 保持 `upsertActivity(activity, now?)`、`dismissActivity(id)`、`useIslandSnapshot()` 与 7 类 `IslandActivity`（`hitl` / `team` / `model-alert` / `turn-progress` / `turn-undo` / `context-warn` / `job-ready`）不变；严禁低优活动压制 P0 HITL。 |
| **Editorial Ink 3.0 `.ui-*` 类名与原语** | **Agent 1**<br>(`index.css`, `lib/tokens.ts`, `lib/motion/`, `components/ui/`) | **Agent 2** (`App.tsx`, `ChatPageRuntime.tsx`, `AgentStreamBubble.tsx`, `HomePage.tsx`, `Stat.tsx`) | `.ui-page-enter`（替代 `<ViewTransition>`）、`.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline` / `.ui-tool-node` / `.ui-tool-node__dot`、`.ui-collapsible[data-open="true"]`、`.ui-specular-card` / `.ui-specular-rim`、`.ui-scroll-hairline`、`.markdown-body.is-streaming`、`<RollingNumber />`、`useFlipMorph`、`SUBTLE_TONES_3`、`MOTION_3`。 |
| **`AutoPilotPreset`** | **Agent 3**<br>(`lib/modelAutoPilot.ts`, `llmRoute.ts`) | **Agent 2** (`ModelPage.tsx`, `RoutingPanel.tsx`) | `AutoPilotPreset = "balanced" \| "frugal" \| "resilient"` 与 `AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy>`；切号轻通知走 `TriggerDeps.onAutoFailover?: (info: AutoFailoverNotice) => void`。 |
| **`SafeEditTransaction`** | **Agent 3**<br>(`@heming/agent-core` & Web 重导出) | **Agent 2** (`ChatPageRuntime.tsx`, `TurnUndoBar.tsx`) | `mode: "none" \| "worktree" \| "checkpoint"`、`effectiveCwd()`、`ensureIsolated()`、`commit()`（「合入」）、`rollback()`（「撤回」）、`summary()`；保持 `HitlPolicy.floor` 仅允许 `["read", "write"]`。 |
| **`TurnAttributionSource`** | **Agent 3**<br>(`lib/memory/attribution.ts`, `agentStream.ts`) | **Agent 2** (`MessageRow.tsx`, `MarkdownMessage.tsx`) | `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void` 零模型调用输出 `{ id, kind, title, hits, layer?, path?, line?, excerpt? }` 供角标渲染。 |
| **`QUICK_ASK_TRANSFER_EVENT`** | **既有底座**<br>(`lib/vault/quickAskBridge.ts`) | **Agent 2** (`App.tsx`, `ChatPage.tsx`) | 事件载荷 `{ question: string; hits: HybridHit[] }` 与 `QUICK_ASK_PENDING_KEY` 保持不变，Agent 2 仅补齐主画布消费端。 |

---

## 四、合流与总验收顺序

### 4.1 推荐合流顺序（降低跨包构建与类型阻塞）
1. **先合入 Agent 3（`03-silent-engine-and-core-fusion`）**：先打通 `@heming/agent-core` 构建、`@heming/cli` 红灯止血，并落下 `TurnProgress.conversationId`、`AutoPilotPreset`、`SafeEditTransaction`、`TurnAttributionSource` 等底层契约。
2. **再合入 Agent 1（`01-visual-motion-and-island`）**：落下 `index.css` 3.0 Token 与 `.ui-*` 基元、`RollingNumber` / `useFlipMorph`、灵动岛 3.0 与全局外壳减法，并验证 `adapters.ts` 与 Agent 3 的 `TurnProgress` 类型合流全绿。
3. **最后合入 Agent 2（`02-chat-canvas-and-pages-fusion`）**：直接在已有 3.0 `.ui-*` 类名与 Agent 3 后台接口之上完成主画布与 3 核心面融合验收，并在 `CommandPalette.tsx` 仅做 4 行死分支清理收口。

> 注：三路开发期可**完全并行**（各自跑通己方独立测试）；按 `Agent 3 → Agent 1 → Agent 2` 顺序合入主分支可让每一步合并后仓库都处于可编译状态。

### 4.2 最终统一验收命令（在 `D:\Heming` 根目录全量跑绿）
```powershell
pnpm typecheck
pnpm --filter @heming/cli test
pnpm --filter @heming/agent-core test
pnpm --filter @heming/web test
pnpm design:audit
```

- **通过标准**：上述 5 项命令全部退出码 `0`；`designScales.test.ts` 与 `tokens.test.ts` 全过；`pnpm design:audit` 无超时、无横向溢出、无对比度不合格、无 `11px` 正文残留；人工走查首屏直入极简一问一答主画布与顶栏居中静默灵动岛。
