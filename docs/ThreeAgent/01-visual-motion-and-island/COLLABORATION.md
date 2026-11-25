# Agent 1 协作规范、文件边界与稳定接口契约（COLLABORATION）

> **并行协作铁律**：和鸣四路并行（Agent 1 / Agent 2 / Agent 3 / Agent 4）各自在独立 Git Worktree / 分支并行施工。**除约定行段接缝外，任何文件仅归单一 Agent 拥有写权限**，跨组需求一律通过第 4 节稳定契约对接。

---

## 一、Agent 1 独占可改文件白名单

Agent 1 **只能**新建或修改以下路径（含同目录对应的 `.test.ts` / `.test.tsx` 单元测试）：

### 1.1 Editorial Ink 3.0 Token、Motion 3.0 底座与通用 UI 原语
- `packages/web/src/index.css`
- `packages/web/src/lib/tokens.ts`
- `packages/web/src/lib/tokens.test.ts`
- `packages/web/src/lib/motion/useFlipMorph.ts`（新增，含 `useFlipMorph.test.ts`）
- `packages/web/src/components/ui/RollingNumber.tsx`（新增，含 `RollingNumber.test.tsx`）
- `packages/web/src/components/ui/Dialog.tsx`（含 `Dialog.test.tsx`）
- `packages/web/src/components/ui/MenuPopover.tsx`（含 `MenuPopover.test.tsx`）
- `packages/web/src/components/ui/TabIndicator.tsx`（仅增强 `ResizeObserver` 与 3.0 曲线兼容，不改外部 Props；含 `TabIndicator.test.tsx`）

### 1.2 应用内灵动岛 3.0（基于既有 P0–P2 骨架增量升级）
- `packages/web/src/store/island.ts`（含新增 `packages/web/src/store/island.test.ts`）
- `packages/web/src/lib/island/adapters.ts`（含新增 `packages/web/src/lib/island/adapters.test.ts`）
- `packages/web/src/lib/island/types.ts`（仅允许向后兼容扩展，禁止删除或破坏已有 7 成员联合类型字段）
- `packages/web/src/lib/island/scheduler.ts`
- `packages/web/src/lib/island/labels.ts`
- `packages/web/src/components/island/**`（`DynamicIslandHost.tsx`、`DynamicIslandHost.test.tsx`、`DynamicIslandPill.tsx`、`IslandCompactView.tsx`、`IslandExpandedView.tsx`、`cards/*.tsx`）

### 1.3 全局外壳与安全弹窗极简化
- `packages/web/src/components/TopBar.tsx`（含 `TopBar.test.tsx`）
- `packages/web/src/components/assistant/ConversationRail.tsx`（仅「新对话」去重色降噪与分组展开入场微调；含 `ConversationRail.test.tsx` 验证）
- `packages/web/src/components/AccountMenu.tsx`
- `packages/web/src/components/NotificationCenter.tsx`（含 `NotificationCenter.test.tsx`）
- `packages/web/src/components/ToolApprovalModal.tsx`（含 `ToolApprovalModal.test.tsx`）
- `packages/web/src/components/CommandPalette.tsx`（**严格限行段 L575–645 视觉壳与选中态样式**，见第 3 节接缝约定）

> 注：原开屏衔接组件 `BootWave.{tsx,test.tsx}` 与 `WordmarkWrite.{tsx,test.tsx}` 已正式移交 **Agent 4（`04-splash-pipa-workbench`）**，不再属于 Agent 1 可改白名单（见 §2.3）。

---

## 二、严禁触碰文件黑名单（越界红线）

### 2.1 属于 Agent 2（一问一答主画布 × 页面融合 × 团队/设置/模型瘦身）—— 严禁修改
- `packages/web/src/App.tsx`、`App.test.tsx`
- `packages/web/src/components/Sidebar.tsx`、`SidebarNav.tsx`
- `packages/web/src/components/HomePage.tsx`、`AssistantPage.tsx`
- `packages/web/src/components/ChatPage.tsx`、`packages/web/src/components/chat/**`（含 `ChatPageRuntime.tsx`、`OrchestrationBar.tsx`、`ComposerBanner.tsx`、`MessageRow.tsx` 等）
- `packages/web/src/components/AgentStreamBubble.tsx`、`MarkdownMessage.tsx`、`components/ui/Stat.tsx`
- `packages/web/src/components/team/**`、`components/model/**`、`components/settings/**`、`components/plugins/**`
- `packages/web/src/components/SettingsPage.tsx`、`ModelPage.tsx`、`PluginsPage.tsx`、`KnowledgePage.tsx`、`TeamPage.tsx`
- `packages/web/src/lib/palette/actions.ts`、`packages/web/src/lib/palette/pages.ts`
- `packages/web/src/lib/team/teamSignals.test.ts`
- `packages/web/vite.config.ts`

### 2.2 属于 Agent 3（后台静默引擎 × 安全事务 × Auto-Pilot × 桌面/CLI/Server）—— 严禁修改
- `packages/agent-core/**`、`packages/shared/**`、`packages/cli/**`、`packages/server/**`
- `packages/desktop/**`（除 `splash*` 归属 Agent 4 外，其余如 `quick-ask.html`、`island-window.js`、`island-bridge.js`、`island-preload.js`、`island.html`、`sessionlog-store.js` 等均归 Agent 3 或只读对齐，严禁越界修改）
- `packages/setup/**`
- `packages/web/src/lib/agentStream.ts`、`lib/agentContext/**`、`lib/agentRuntime/**`（含已声明 `conversationId: string` 的 `turnProgress.ts`）
- `packages/web/src/lib/llm*`、`lib/swapAccount.ts`、`lib/modelAutoPilot.ts`
- `packages/web/src/lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`、`lib/mcp/**`、`lib/team/**`

### 2.3 属于 Agent 4（开屏动画工作台 × 桌面闪屏 × Web 波纹与手写字标）—— 严禁修改
- `splash-pipa-workbench/**`
- `packages/desktop/splash*`（含 `splash-config.js`、`splash-lifecycle.js`、`splash-lifecycle.test.js`、`splash.html`、`splash.test.js`）
- `packages/web/src/components/BootWave.tsx`、`packages/web/src/components/BootWave.test.tsx`（**已正式从 Agent 1 移交给 Agent 4**）
- `packages/web/src/components/WordmarkWrite.tsx`、`packages/web/src/components/WordmarkWrite.test.tsx`

### 2.4 只读回归守卫文件（禁止通过删改守卫来“凑绿”）
- `packages/web/src/lib/designScales.test.ts`
- `packages/web/src/lib/shard6Visual.test.ts`

---

## 三、唯一行段隔离接缝（`CommandPalette.tsx`）

`packages/web/src/components/CommandPalette.tsx` 是全仓唯一由 Agent 1 与 Agent 2 共同编辑的文件，按物理行段严格隔离：

| 负责人 | 允许修改行段（基线 `d.415.4.198.14`） | 修改内容 | 禁止触碰 |
| :--- | :--- | :--- | :--- |
| **Agent 2** | **L400–403**（`runAction` switch） | 清理 `actions.ts` 删除 `"new-task"` 后的失效 `case "new-task":` 分支 | 禁止改动 L570+ JSX 外框与列表视觉类 |
| **Agent 1** | **L583 / L610 / L641–643**（JSX 渲染区） | 外框加 `.ui-dialog-panel`、输入底线 `border-line-strong → border-line-soft`、选中项加 `border-l-2 border-l-accent`（未选中补 `border-l-2 border-l-transparent`） | 禁止改动 `PALETTE_VIEWS`、`runAction`、`execute` 等逻辑 |

---

## 四、跨 Agent 的 4 个稳定接口契约

### 契约 1：`useIslandStore` 状态投递与快照订阅（Agent 1 提供 → Agent 2 / Agent 3 消费）
定义于 `packages/web/src/store/island.ts`（**禁止改名或删除既有导出**）：

```ts
// 投递与清理（供 Agent 2 投影 ComposerBanner / TeamSignals，Agent 3 投影后台通知）
upsertActivity: (activity: IslandActivity, now?: number) => void;
dismissActivity: (id: string) => void;

// 状态订阅与远程动作派发
useIslandSnapshot: () => IslandSnapshot;
useIslandPreferences: () => IslandPreferences;
handleRemoteAction: (action: IslandRemoteAction) => void;
```

- **使用约定**：所有跨模块往灵动岛投递活动，必须走 `useIslandStore.getState().upsertActivity(...)` 与 `dismissActivity(id)`，由 `lib/island/scheduler.ts` 做 P0–P4 优先级仲裁，严禁绕过调度器直改 `snapshot`。

### 契约 2：`IslandActivity` 7 成员契约 & `TurnProgress.conversationId` 对账（今日已同步对齐）
1. **Agent 3 侧现状（`packages/web/src/lib/agentRuntime/turnProgress.ts:16-18`）**：
   - `TurnProgress` 已稳定声明必填字段 **`conversationId: string`**，当前 `pnpm typecheck` 与 `lib/island/adapters.ts:174-204` 编译全绿；
   - **禁止** Agent 1 退回旧方案去修改 `turnProgress.ts`，在 `adapters.ts` 中保持对空字符串防御或按现有结构消费即可。
2. **Agent 1 侧维护（`packages/web/src/lib/island/types.ts:42-133`）**：
   - 保持 7 成员可辨识联合类型字段完整不变：`"hitl"`（P0）、`"team"`（P1）、`"model-alert"`（P1）、`"turn-progress"`（P2）、`"turn-undo"`（P3）、`"context-warn"`（P3）、`"job-ready"`（P3），同时保持与桌面端 `packages/desktop/island-window.js` / `lib/island/desktopBridge.ts` 的脱敏字段同步。

### 契约 3：Editorial Ink 3.0 CSS Token、类名与微交互原语契约（Agent 1 提供 → Agent 2 消费）
Agent 1 在 `index.css`、`lib/tokens.ts`、`lib/motion/`、`components/ui/` 中保证以下稳定导出，供 Agent 2 主画布与页面融合直接挂载：

| 类别 | 稳定符号 / 类名 / 变量 | 消费方（Agent 2）用法 |
| :--- | :--- | :--- |
| **CSS 变量** | `--subtle-2/3/4`（OKLCH 暖/暗校准）、`--shell-top-hi`、`--ease-spring-snappy/smooth/gentle`、`--dur-page-enter/stream-fade/popover-in/popover-out/collapse/island-morph` | 直接引用语义变量，不在组件硬编码毫秒或 `linear()` |
| **切页 & 流式** | `.ui-page-enter`、`.markdown-body.is-streaming` | `App.tsx` 主内容槽挂 `.ui-page-enter`（严禁用 `<ViewTransition>`） |
| **主对话区** | `.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline`、`.ui-tool-node`、`.ui-tool-node__dot` | `ChatPageRuntime.tsx` 与 `AgentStreamBubble.tsx` 直接挂载 |
| **折叠 & 卡片** | `.ui-collapsible`（配合 `data-open="true\|false"`）、`.ui-specular-card`、`.ui-specular-rim`、`.ui-scroll-hairline` | 供 `ReasoningBlock`、`ToolTraceGroup`、`Stat`、页头滚动发丝线复用 |
| **TS/TSX 原语** | `SUBTLE_TONES_3`、`MOTION_3`（`lib/tokens.ts`）；`useFlipMorph`（`lib/motion/useFlipMorph.ts`）；`<RollingNumber />`（`components/ui/RollingNumber.tsx`） | 供数字计数、页签滑块与灵动岛形变复用 |

### 契约 4：顶栏品牌与启动时间轴跨栈契约（只读守卫）
1. **`TopBar.tsx` 品牌断言（`App.test.tsx:110-118`）**：顶栏左端 `<button aria-label="返回主页">` 内部渲染 `<Wordmark />`（`aria-label="Heming"`）且 `textContent` 不含 `"和鸣"`（灵动岛 Dormant 胶囊内合法带有 `"和鸣"`）。修改 `TopBar.tsx` 时不得改变该结构。
2. **启动时间轴（`BootWave.tsx` ↔ `packages/desktop/splash-config.js` ↔ `splash.test.js`，全链路由 Agent 4 独占维护）**：桌面端锁定 `WRITE(620) + SPLASH(640) + GAP(90) + WAVE(550) = 1900ms`。`BootWave.tsx` 与桌面闪屏均由 **Agent 4** 闭环负责，Agent 1 保持只读对齐，严禁修改开屏文件。

---

## 五、四路合流顺序与防冲突检查

1. **推荐合流顺序**：**`Agent 3 → Agent 1 → Agent 2`**（**`Agent 4` 开屏全链路文件完全物理隔离，可与前三路独立并行合入或作为收尾统一联调**）
   - Agent 3 先落地底层与运行时接口（确保 `@heming/agent-core` / `@heming/cli` / 服务端契约就绪）；
   - Agent 1 第二顺位合入，提供全部 Editorial Ink 3.0 `.ui-*` 基元、`RollingNumber`、`useFlipMorph` 与灵动岛 3.0；
   - Agent 2 最后合入主业务面，直接在 3.0 `.ui-*` 类与 Agent 3 后端接口之上完成主画布与页面融合，并仅保留 `CommandPalette.tsx` L400–403 清理；
   - Agent 4 独占 `splash-pipa-workbench/**`、`packages/desktop/splash*`、`BootWave.{tsx,test.tsx}` 与 `WordmarkWrite.{tsx,test.tsx}`，与 Agent 1/2/3 零文件写冲突。
2. **开发期验证**：Agent 1 在各自 Worktree 内独立完成全部本域单测与全仓 `pnpm typecheck` 验证即可合入，无需等待其他 Agent；合流后由总控台统一运行全量门禁。
