# 和鸣（Heming）四路并行施工总控台（Four-Agent Execution Hub）

> **目录保留说明**：为避免破坏现有引用路径，总控目录名仍保留 `docs/ThreeAgent/`，内部施工体系已正式升级为 **四智能体物理互斥并行（Agent 1 / Agent 2 / Agent 3 / Agent 4）**。  
> **最新基线声明（2026-11-25 · `d.415.4.198.14`）**：  
> 本文档及四个子施工包均已基于今日最新真实源码与实测基线完成校准：全仓 **`pnpm typecheck` 8 工程全绿（exit 0）**；**灵动岛 P0/P1/P2**、`BootWave` 与开屏 **6.25s** 全长度时间轴（d.416 起由 1.9s 恢复为与工作台 1:1，见 `04-splash-pipa-workbench/REPORT.md` 第 6 节）、`QuickAsk` 检索范围筛选、信息中枢/安装器/团队看板/模型页 **第 92–120 轮视觉升级**，以及 `asyncCompaction` / `cacheSafeContext` / `execPolicy` / `guardian` / `cas` / `streamingPatch` / `sessionlog-store` / `agentProtocol` / `teamSignals` / `packages/agent-core` 等能力均已入库。  
> **严禁修改业务源码声明**：本总控台及四个子目录仅含施工规格、边界与契约文档，建包与边界对齐阶段严禁改动任何业务源码。

---

## 一、四文件夹统一结构（每包 6 份标准文档）

每个子目录均配齐统一 6 份标准文档：**`PROMPT.md`**（一键复制启动词）、**`COLLABORATION.md`**（独占白名单、禁碰黑名单、跨组契约与合流顺序）、**`SPEC.md`**（现状盘点、过时作废项与精准增量规格）、**`EXAMPLES.md`**（锚定真实行号的抄写配方）、**`RESEARCH.md`**（美学/动效/架构调研精华）与 **`ROADMAP.md`**（Step 0 → Phase 3 门禁与回滚预案）。

| 目录 | 智能体角色 | 职责定位与核心增量 | 独占写入白名单（100% 物理互斥） |
| :--- | :--- | :--- | :--- |
| **`01-visual-motion-and-island/`** | **Agent 1**<br>视觉质感 × 动效底座 × 灵动岛 3.0 与外壳极简化 | 1. **Step 0**：清 `DynamicIslandHost.test.tsx` `act()` 告警，补 `store/island.test.ts` & `lib/island/adapters.test.ts`；<br>2. **Editorial Ink 3.0 & Motion 3.0**：同步 `index.css`（OKLCH 暖纸/端砚 `--subtle-2/3/4`、`--shell-top-hi`、3 条 `linear()`、`@starting-style`、`interpolate-size`、`text-autospace`、原地升级 `.ui-composer-shell`、4 级 `reduced-motion`）与 `tokens.ts`（`SUBTLE_TONES_3`/`MOTION_3`），严守 Neon 4 条红线；<br>3. **原语与灵动岛 3.0**：新增 `useFlipMorph.ts` & `RollingNumber.tsx`，升级 `Dialog`/`MenuPopover`/`TabIndicator`，`DynamicIslandHost` 接 `useFlipMorph` 并清 `.island-body` 模糊；<br>4. **外壳去噪**：`TopBar` 降噪、`ConversationRail`（含 `WorkspacePickerMenu`）去重色保卸载、`AccountMenu` 去重设置、`NotificationCenter` 清废弃 `staff`、`ToolApprovalModal` `3px` 危险竖条、`CommandPalette` 视觉壳。**（`BootWave`/`WordmarkWrite` 已正式移交 Agent 4）** | `index.css`、`lib/tokens.ts` & `.test.ts`、`lib/motion/**`、`components/ui/{Dialog,MenuPopover,RollingNumber,TabIndicator}.tsx`、`TopBar.tsx`、`components/island/**`、`store/island.ts` & `.test.ts`、`lib/island/**`、`ConversationRail.tsx`（含 `WorkspacePickerMenu`）、`AccountMenu.tsx`、`NotificationCenter.tsx`、`ToolApprovalModal.tsx`、`CommandPalette.tsx`（仅 L583/610/641–643） |
| **`02-chat-canvas-and-pages-fusion/`** | **Agent 2**<br>一问一答主画布 × 页面大融合 × 团队与设置瘦身 | 1. **Step 0**：清 `new-task` 死链、`collab` 重复路由（`design-audit.mjs:103` / `store/ui.ts:454`）与 `vite.config.ts:7` JSON import 告警；<br>2. **主对话区极简化**：`OrchestrationBar` 12+→4 项、`.ui-composer-shell` 内 8 类横幅收敛进单槽+推岛、消费 `QUICK_ASK_TRANSFER_EVENT`、`.ui-chat-scroll-fade`、拆 `composer-actions:7612` 错位边框、`.ui-tool-timeline` + `.ui-collapsible`、`edit-resend` 改 `ui-reveal`、`+` 菜单 7→3、`/` 命令 10→3–4；<br>3. **7+N → 3 核心面融合**：`App.tsx` `.ui-page-enter` 默认落 `chat`；团队去 4 个 `setInterval` + `window.focus` 三连拉 + `500ms` GET 去重，保留第 119/120 轮看板骨架；`KnowledgePage` 阅读态 + 3 组右上角抽屉（能力 / `AutoPilotPreset` 3 档 / 4–5 项设置同步 `registry.ts`）。 | `App.tsx`、`Sidebar*.tsx`、`HomePage.tsx`、`AssistantPage.tsx`、`ChatPage*.tsx`、`components/chat/**`、`AgentStreamBubble.tsx`、`MarkdownMessage.tsx`、`MessageRow.tsx`、`components/team/**`、`components/model/**`、`components/settings/**`、`components/plugins/**`、`SettingsPage.tsx`、`ModelPage.tsx`、`PluginsPage.tsx`、`KnowledgePage.tsx`、`TeamPage.tsx`、`TeamBoardPage.tsx`、`lib/palette/**`、`lib/api.ts`、`store/{ui,chat}.ts`、`vite.config.ts`、`scripts/design-audit.mjs`（仅清 `collab`）、`CommandPalette.tsx`（仅 L400–403） |
| **`03-silent-engine-and-core-fusion/`** | **Agent 3**<br>后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉 | 1. **Step 0**：全绿基线复核与契约冻结；<br>2. **单层 Auto-Pilot 与默认脱敏**：拆 `agentStream.ts` × `llmRoute.ts` **3×6=18x** 重试风暴为单层、修单候选透传、视觉/轻模型自动分流、`llmMask` 公网默认脱敏；<br>3. **静默引擎与前缀缓存**：`history.ts` 摘 `manualCompact.ts` 双写、`contextMeter.ts` 去催促文案、`agentStream.ts` 工具表稳定防缓存断裂、`attribution.ts` 输出 `TurnAttributionSource[]`；<br>4. **安全事务与核心下沉**：`guardian.ts` 接 `hitl/gate.ts`、`WORKTREE_SESSIONS` `sessions.json` GC + `shell/tool.ts` 统管 `cwd`、接 `agentProtocol`/`agentCoordination`/`ralphLoop`、切断 CLI 对 `evals/runner/` 与 `web/src/lib/` 反向依赖并下沉 `@heming/agent-core`（**零 `.tsx`/CSS 改动**）。 | `packages/agent-core/**`、`packages/shared/**`、`packages/cli/**`、`packages/server/**`、`packages/desktop/**`（**除 `splash*` 归 Agent 4 外**）、`lib/agentStream.ts`、`lib/agentContext/**`、`lib/agentRuntime/**`、`lib/llm*`、`lib/swapAccount.ts`、`lib/modelAutoPilot.ts`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`、`lib/mcp/**`、`lib/team/**` |
| **`04-splash-pipa-workbench/`** | **Agent 4**<br>开屏动画工作台 × 桌面闪屏 × Web 波纹与手写字标 | 1. **Step 0**：实测开屏基线（`packages/desktop` 102/102 PASS、Web 90/90 PASS），复现并定位 `verify_handoff.js:27` 红灯及 `splash-pipa-workbench/` 57.0 MB 体积清单；<br>2. **Web 开屏衔接收口（原 Agent 1 移交）**：将 `BootWave.tsx:146` `.ripple` 与 `L431/435` `playSound()` 从 `1.3s` 收齐至 `550ms` / `0.55s` 并关闭 `AudioContext`；`WordmarkWrite.tsx` 补收笔减速、`.wordmark-dot` 朱砂句点与独立 `reduced-motion` 守卫；<br>3. **桌面闪屏与工作台精修**：`packages/desktop/splash.html` 补 `Instrument Sans` `@font-face`、对齐 Editorial Ink 3.0 宣纸/端砚变量（禁 `#ffffff`）、收敛音效时长与 `.particle` 降级、校准 `splash-lifecycle*.js` 过时注释；修复 `build_preview.py` 与 `verify_handoff.js`；<br>4. **安全瘦身**：清理 `gif/1.mp4`、`gif/2.mp4` 等冗余中间体（严禁删 `assets/fonts/*.woff2` 与守卫引用文件）。 | `splash-pipa-workbench/**`、`packages/desktop/splash*`（`splash-config.js`、`splash-lifecycle.js`、`splash-lifecycle.test.js`、`splash.html`、`splash.test.js`）、`packages/web/src/components/BootWave.{tsx,test.tsx}`、`packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` |

### 唯一行段隔离接缝与只读守卫提醒
- **`CommandPalette.tsx`（Agent 1 & Agent 2 唯一共享文件）**：Agent 2 仅清理 **L400–403** `case "new-task":`；Agent 1 仅改 **L583 / L610 / L641–643** 视觉壳，行段物理隔离。
- **`ConversationRail.tsx` & `WorkspacePickerMenu`**：`WorkspacePickerMenu` 位于 `ConversationRail.tsx:63,804,873`，独占归属 Agent 1。
- **开屏全链路边界移交**：`BootWave.{tsx,test.tsx}` 与 `WordmarkWrite.{tsx,test.tsx}` 已由 Agent 1 正式移交 Agent 4，与 `splash-pipa-workbench/**`、`packages/desktop/splash*` 共同实现四智能体物理边界 **100% 互斥**。
- **全局只读守卫与字形真源**：`packages/web/src/lib/designScales.test.ts`、`packages/web/src/lib/tokens.test.ts`、`packages/web/src/lib/shard6Visual.test.ts`（含 `splash.html` 禁 `#ffffff` 与 `HANDOFF.md` 关键段落）、`packages/web/src/components/wordmarkGlyphs.ts` 与 `packages/desktop/wordmark-drift.test.js` 均为全仓防线，严禁通过改写守卫凑绿。

---

## 二、四路 `git worktree` 并行启动命令

在 `D:\Heming` 根目录一键检出 4 个独立分支与工作树，开启 4 个并行窗口并**原样复制**各自目录 `PROMPT.md` 内容发送即可同时施工：

```powershell
git worktree add ..\Heming-agent1 -b feat/four-agent-1
git worktree add ..\Heming-agent2 -b feat/four-agent-2
git worktree add ..\Heming-agent3 -b feat/four-agent-3
git worktree add ..\Heming-agent4 -b feat/four-agent-4
```

- 窗口 1（Agent 1）→ [`01-visual-motion-and-island/PROMPT.md`](./01-visual-motion-and-island/PROMPT.md)
- 窗口 2（Agent 2）→ [`02-chat-canvas-and-pages-fusion/PROMPT.md`](./02-chat-canvas-and-pages-fusion/PROMPT.md)
- 窗口 3（Agent 3）→ [`03-silent-engine-and-core-fusion/PROMPT.md`](./03-silent-engine-and-core-fusion/PROMPT.md)
- 窗口 4（Agent 4）→ [`04-splash-pipa-workbench/PROMPT.md`](./04-splash-pipa-workbench/PROMPT.md)

---

## 三、跨智能体共享契约速查表

| 契约名称 | 定义方 | 消费方 | 关键符号 / 现网状态（严禁单方面破坏） |
| :--- | :--- | :--- | :--- |
| **`TurnProgress.conversationId`** | **Agent 3**（已落盘）<br>`lib/agentRuntime/turnProgress.ts:18` | **Agent 1**（`lib/island/adapters.ts`）<br>**Agent 2**（`ChatPageRuntime.tsx`） | 现网已声明为必填 `conversationId: string` 并编译全绿，各方只读对齐。 |
| **`useIslandStore` & `IslandActivity`** | **Agent 1**<br>`store/island.ts`, `lib/island/types.ts` | **Agent 2**（`ChatPageRuntime.tsx`, `appPresence.ts`）<br>**Agent 3**（`onAutoFailover`） | 保持 `upsertActivity(activity, now?)`、`dismissActivity(id)`、`useIslandSnapshot()`、`handleRemoteAction()` 与 7 成员联合类型不变；P0 HITL 不可被压制。 |
| **Editorial Ink 3.0 `.ui-*` 与 Token** | **Agent 1**<br>`index.css`, `lib/tokens.ts`, `lib/motion/`, `components/ui/` | **Agent 2**（主画布与 3 核心面）<br>**Agent 4**（开屏双主题 & `BootWave`/`WordmarkWrite`） | 含 `--subtle-2/3/4`（宣纸 H=85° / 端砚 H=255°）、`--shell-top-hi`、`--ease-spring-snappy`（兜底 `cubic-bezier(.22, 1, .36, 1)`）、`--dur-*`、`.ui-page-enter`、`.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline`、`.ui-collapsible`、`.ui-specular-*`、`<RollingNumber />`、`useFlipMorph`、`SUBTLE_TONES_3`、`MOTION_3`。Agent 4 消费宣纸 `#fbfaf7`/端砚 `#16171a`、朱砂 `#a63d2e`/`#e0785f` 与字体栈，不反改 `index.css`。 |
| **1.9s 开屏时间轴与桌面生命周期契约** | **Agent 3**（`main.js`, `preload.js`, `title-bar.js`）↔ **Agent 4**（`splash-config.js`, `splash-lifecycle.js`, `splash.html`） | **Agent 1 / Agent 2**（只读对齐） | 锁定 `WRITE_MS=620`、`SPLASH_MS=640`、`GAP_MS=90`、`WAVE_MS=550`、`BOOT_TOTAL_MS=1900`、`FAST_SPLASH_CLOSE_MS=500`；保持 `attachSplashLifecycle`（返回 `{ abort, setReducedMotion, skip, notifyBootDone }`）、`BOOT_WAVE_SNIPPET`、`window.heming.__startBootWave`/`__onBootReady` 与 `splashBackgroundColor()` 一致。 |
| **`BootWave` & `WordmarkWrite` 挂载契约** | **Agent 4**<br>`BootWave.tsx`, `WordmarkWrite.tsx` | **Agent 2**（`App.tsx:251-257`） | 保持 `BootWaveProps`（`onDone`、`writeFirst?`、`ripplePlacement?`）及导出常量 `SKIP_AFTER_MS=1500`、`FALLBACK_MS=4000`、`WAVE_MS=550`、`WRITE_*_MS`、`buildWriteSchedule`、`strokeProgress` 不变；`splash.html` 严禁出现 `#ffffff`。 |
| **`AutoPilotPreset` & `AutoFailoverNotice`** | **Agent 3**<br>`lib/modelAutoPilot.ts`, `llmRoute.ts` | **Agent 2**（`ModelPage.tsx`, `RoutingPanel.tsx`）<br>**Agent 1**（岛通知投影） | `AutoPilotPreset = "balanced" \| "frugal" \| "resilient"` 与策略映射；无感切号轻通知走 `TriggerDeps.onAutoFailover?: (info: AutoFailoverNotice) => void`。 |
| **`SafeEditTransaction`** | **Agent 3**<br>`@heming/agent-core` & Web 重导出 | **Agent 2**（`ChatPageRuntime.tsx`, `TurnUndoBar.tsx`） | `mode: "none" \| "worktree" \| "checkpoint"`、`effectiveCwd()`、`ensureIsolated()`、`commit()`（「合入」）、`rollback()`（「撤回」）、`summary()`；保持 `HitlPolicy.floor` 夹紧 `["read", "write"]`。 |
| **`TurnAttributionSource`** | **Agent 3**<br>`lib/memory/attribution.ts`, `agentStream.ts` | **Agent 2**（`MessageRow.tsx`, `MarkdownMessage.tsx`） | `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void` 零模型调用输出溯源数组。 |
| **`QUICK_ASK_TRANSFER_EVENT`** | **既有底座**（已落盘）<br>`lib/vault/quickAskBridge.ts` | **Agent 2**（`App.tsx`, `ChatPage.tsx`） | 事件载荷与 `QUICK_ASK_PENDING_KEY` 保持不变，消费端按 `HybridHit` 字段注入主画布。 |

---

## 四、推荐合流顺序与全仓验收门禁

### 4.1 推荐合流顺序：**`Agent 3 → Agent 1 → Agent 4 → Agent 2`**
1. **第 1 顺位（Agent 3）**：先落地 `@heming/agent-core`、拆除 `18x` 重试风暴，并冻结 `AutoPilotPreset`、`SafeEditTransaction`、`TurnAttributionSource` 与桌面 `main.js`/`preload.js` 底层契约；
2. **第 2 顺位（Agent 1）**：落地 Editorial Ink 3.0 Token 与 `.ui-*` 基元、`useFlipMorph` / `RollingNumber`、灵动岛 3.0 与外壳去噪；
3. **第 3 顺位（Agent 4）**：合入开屏工作台、桌面闪屏与 `BootWave`/`WordmarkWrite` 全链路闭环（与 Agent 1/2/3 **零文件写重叠**，开发期凭 CSS 变量回退即可独立并行验收，合入顺序亦可根据进度灵活提前或延后）；
4. **第 4 顺位（Agent 2）**：消费 Agent 1 的 3.0 `.ui-*` 类、Agent 3 的静默引擎契约与 Agent 4 的 `<BootWave />` 契约，完成主画布与 3 核心面最终联调，并在 `CommandPalette.tsx` 仅合入 L400–403 清理。

### 4.2 全仓最终统一验收命令（在 `D:\Heming` 根目录执行）

#### A. 全仓类型、核心包与全量 Web/Server 门禁
```powershell
pnpm typecheck
pnpm --filter @heming/agent-core test
pnpm --filter @heming/cli test
pnpm --filter @heming/web test
pnpm --filter @heming/server test
pnpm design:audit
```

#### B. 开屏全链路专项门禁（Agent 4 交接与跨栈守卫）
```powershell
node splash-pipa-workbench/scripts/verify_handoff.js
node --test packages/desktop/splash.test.js packages/desktop/wordmark-drift.test.js packages/desktop/splash-lifecycle.test.js packages/desktop/package-files.test.js packages/desktop/main.test.js packages/desktop/title-bar.test.js
pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts
```

- **通过标准**：上述全部命令退出码 `0`（`pnpm typecheck` 8 工程全绿、`verify_handoff.js` 与 `packages/desktop` 6 套开屏测试全绿、`designScales.test.ts` / `tokens.test.ts` / `shard6Visual.test.ts` 全过、`pnpm design:audit` 无超时/横向溢出/对比度错误/`11px` 正文残留）。
