# 智能体 B 任务书：UE 蓝图共创桌 · 流体灵动岛 · 双悬浮球 · 桌面壳

> **角色代号**：`Agent-B (Frontend Blueprint & Desktop)`  
> **建议分支 / Worktree**：`git worktree add .worktrees/v2-agent-b -b feat/v2-agent-b-frontend`  
> **配套文件**：[执行提示词 PROMPT.md](./PROMPT.md) · [冻结接口契约 CONTRACT.md](./CONTRACT.md) · [可交互视觉参考 ../prototype/index.html](../prototype/index.html)

---

## 1. 绝对零冲突文件边界（铁律）

### ✅ 允许写入目录（仅限以下路径）
- `packages/web/**`（及清理 `packages/web/.tmp-*.log`）
- `packages/desktop/**`（升级 `island-window.js` / `island-bridge.js` / `smoke/`）
- `scripts/design-audit.mjs`（升级 2.0 视觉与去 AI 味门禁）

### ❌ 严禁触碰路径（属于 Agent-A 或合流阶段，动一个字节就会冲突！）
- `packages/shared/**`（严禁任何修改！并行阶段请在 `packages/web/src/lib/v2Contract.ts` 定义与 `CONTRACT.md` 完全一致的本地类型与适配层，合流后一步切到 `@heming/shared`）
- `packages/server/**`（严禁任何修改！）
- `packages/agent-core/**`（严禁任何修改！）
- `packages/cli/**`（严禁任何修改！）
- 根目录 `.gitignore`、`package.json`、`pnpm-lock.yaml`、`CHANGELOG.md`、`docs/HANDOFF.md`（均在最终合流后统一处理！）

---

## 2. 必须复用的既有代码 vs. 可直接删除的旧壳

### 直接复用（禁止重写！）
- `packages/web/src/components/graphViewport.ts` → 蓝图桌平移/缩放与 `screenToWorld` 坐标引擎
- `packages/web/src/lib/worktree/bridge.ts` → 仓库模块卡「✂ 分列 Worktree」真执行器
- `packages/web/src/components/model/*` → 复合模型网关（Magpie）浮窗直接挂载复用（同步拆分 `useModelPage.ts` 为 `useProviders` / `useRouting` / `useQuotaUsage`）
- `packages/web/src/components/SettingsPage.tsx` & `components/settings/*` → 设置浮窗直接复用
- `packages/web/src/components/island/*` + `packages/desktop/island-window.js` → 流体灵动岛与系统桌面脉搏岛演进底座
- `packages/web/src/lib/team/{weeklyReport,teamSummary,teamSignals}.ts` → 周报与实时信号纯函数
- `packages/web/src/lib/e2eSession.ts` → 端到端加密

### 直接删除（保持工作区洁净）
- **B1 立即删**：`packages/web/.tmp-*.log`、已退役 `HomePage.tsx`、`components/home/*`、`HomeTeamUsage.tsx`、`AssistantPage.tsx`、`InterfacesPage.tsx`、`SkillsPage.tsx` 及对应旧测试与 `App.tsx` 死引用。
- **B4 新壳切完后删**：`TopBar.tsx`、`Sidebar.tsx`、`ChatPage.tsx`、`ChatPageRuntime.tsx`（先抽取 `hooks/useExecutionRunner.ts` 再删）、旧 `TeamWorkspace.tsx` 静态卡片墙。

---

## 3. 分步执行流程（B1 → B4）

### B1 · 删退役页 + 建本地契约适配层 + 拆出执行 Hook
1. 删除 `packages/web/.tmp-*.log` 与退役页面 `HomePage` / `components/home/*` / `HomeTeamUsage` 等，确保 `pnpm --filter @heming/web typecheck` 绿。
2. 严格按 [CONTRACT.md](./CONTRACT.md) 创建 `packages/web/src/lib/v2Contract.ts` 与 `packages/web/src/lib/v2Api.ts`（走真实 `/api/...` 路径，服务端未升级时提供可控的内存 fallback 以便独立运行与单测全绿）。
3. 从 `ChatPageRuntime.tsx` 抽离无 UI 的 `packages/web/src/hooks/useExecutionRunner.ts`；将 `index.css` 拆出 `styles/tokens.css`（Editorial Ink 3.5）、`styles/blueprint.css`、`styles/island.css`、`styles/floating.css`。

### B2 · UE 蓝图共创桌（右键建卡 + 4 种强类型引脚 + 双击潜入）
1. 实现 `packages/web/src/components/blueprint/`：
   - `pinRules.ts`（`flow ▷` / `handoff ●` / `rule ◆` / `repo ◉` 类型定义与防乱连校验）；
   - `BlueprintCanvas.tsx`（复用 `graphViewport.ts`、双层工程网格、SVG 贝塞尔连线、点击断线 / `Alt+点引脚` 断线）；
   - `BlueprintNodeCard.tsx`（5 类卡片、仅指定引脚可拉线、拖线时兼容引脚高亮/不兼容退暗、仓库模块 ≥2 线自动报红并提供「✂ 分列 Worktree」）；
   - `BlueprintContextMenu.tsx`（空白处右键可搜索创建 5 类卡、卡片右键管理、**悬空拖线松手自动过滤兼容节点并建卡自动连线**）；
   - `DiveInDossier.tsx`（双击工作项或编审卡潜入精装双页卷宗，含意图 Diff、本地实测凭证、页边批注与朱砂方印落印动效）。

### B3 · 顶部流体灵动岛 + 双悬浮面板/悬浮球（极净底边）
1. 升级 `packages/web/src/components/island/` 为顶部中央**流体灵动岛**（静默态 + 冲突分裂副泡 + 动态变形播报 + 展开团队指挥舱）。
2. 实现右侧 `FloatingTeamBoard.tsx`（可拖拽、按人聚光高亮画桌卡片、认领上桌、催办、派活、周报），收起化为右缘带未完计数红点的**悬浮球**（`FloatingOrb.tsx`）。
3. 实现左侧 `FloatingDialoguePanel.tsx`（接 `useExecutionRunner.ts` 与 `teamTools`，可拖拽、自动绑定选中蓝图卡上下文、直接通过对话操控蓝图建卡连线/分列 Worktree/催办/落印验收），收起化为左缘朱砂印**悬浮球**。
4. **底部彻底净空**：严禁放底部操控坞与左下角提示条！

### B4 · 四大预留系统入口浮窗 + 桌面脉搏岛 + 删旧壳 + 审计门禁
1. 从灵动岛展开舱接入 4 个轻量模态浮窗：
   - `TeamAndFriendsModal.tsx`（创建团队、发现并申请入队、搜索加好友、好友审批、一键拉好友入队，严禁私聊）；
   - `ModelGatewayModal.tsx`（拆 `useModelPage.ts` 并复用 `components/model/*` 的 Magpie 复合模型网关）；
   - `SettingsModal.tsx`（复用 `SettingsPage.tsx` 设置卡）；
   - `OpenPlatformModal.tsx`（签发/吊销 `hmk_live_` 令牌、复制 Cursor/Claude Code MCP 配置、`heming submit` 示例、查看外部提交日志）。
2. 升级 `packages/desktop/island-window.js` 与 `island-bridge.js` 支持后台团队冲突/外部交付脉冲提醒。
3. 清理旧 `TopBar`/`Sidebar`/`ChatPage`/`ChatPageRuntime`/旧 `TeamWorkspace`，更新 `scripts/design-audit.mjs` 加入去 AI 味与零底栏检查。

---

## 4. 智能体 B 独立验收命令

```powershell
pnpm --filter @heming/web typecheck
pnpm --filter @heming/web test
pnpm --filter @heming/desktop test
pnpm design:audit
git status --short   # 确认零改动落在 packages/shared、packages/server、packages/agent-core 或 packages/cli
```
