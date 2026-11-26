# 和鸣 2.0 全仓代码复用、改造与删除清理审计清单

> **审计基准**：基于 `d.416.4.199.15` 真实源码扫描（覆盖全部 8 个 workspace 包与根目录）  
> **核心原则**：**底座资产全量复用、单体债趁机拆清、退役外壳坚决删除、工作区零垃圾残留**，确保大规模重构期间 `pnpm typecheck` 与 `pnpm test` 始终可控可回滚。

---

## 1. 高价值核心资产：直接复用（Keep & Reuse）

这些模块工程质量极高、测试完备，**严禁推倒重写**，在 2.0 中原样复用或仅做轻薄接口适配：

| 模块路径 | 真实价值与现状 | 2.0 中的角色 |
|---|---|---|
| `packages/agent-core/src/*` | `safeEditTransaction.ts`、`hitl/*`、`fileEdit/*`、`security/sensitive.ts`、`sandboxPolicy.ts`、`agentCoordination.ts`、`bridge/*`、`context/*` | **本地执行与安全内核**（桌面端、CLI 与统一提交工具共用，DLP 脱敏直接复用 `sensitive.ts`） |
| `packages/desktop/magpie-cli.js` + `http-bridge.js` | 已内置并验证过的本地复合模型网关启停、探活、防抢端口与回环反代 | **复合模型网关底座**（完全保留，支撑多模型路由与交叉复核） |
| `packages/web/src/components/model/*` | `ModelPage.tsx`、`ProviderList.tsx`、`RoutingPanel.tsx`、`ModelCatalogPanel.tsx`、`RunPanel.tsx`、`ModelTracePanel.tsx`、`QuotaCards.tsx` | **复合模型网关设置界面**（保留全部业务组件，从顶中灵动岛「模型网关」以模态浮窗打开） |
| `packages/desktop/file-fs.js` + `shell-run.js` + `child-kill.js` + `export-fs.js` | 原子写盘、软链越界拦截、UTF-8→GBK 解码、进程树真杀、备份撤销 | **本机 IO 与命令实测凭证底座**（Proof Bundle 宿主实测直接调 `shell-run.js`） |
| `packages/desktop/island-window.js` + `island-bridge.js` + `island-preload.js` | 已跑通的桌面级灵动岛独立窗口与 IPC 通道 | **升级为系统级团队脉搏岛**（后台推送冲突、催办、交接与落印提醒） |
| `packages/web/src/components/island/*` | `DynamicIslandHost.tsx`、`DynamicIslandPill.tsx`、`IslandCompactView.tsx`、`IslandExpandedView.tsx` | **作为 2.0 顶部流体灵动岛的直接基础演进**（叠加分裂冲突副泡与团队指挥舱） |
| `packages/web/src/lib/worktree/bridge.ts` | 已存在的 Git Worktree 桥接逻辑 | **防撞车「✂ 一键分列 Worktree」核心执行器** |
| `packages/web/src/components/graphViewport.ts` | 已存在并带单测的画布视口缩放/平移数学工具 | **直接复用为蓝图共创桌坐标转换引擎**（`screenToWorld` / 平移 / 鼠标中心缩放） |
| `packages/web/src/lib/e2eSession.ts` + `lib/secureStorage.ts` | 端到端加密与前向保密基础设施 | **扩展为 Team E2EE Room（交接折笺与证据包加密）** |
| `packages/web/src/components/SettingsPage.tsx` + `components/settings/*` | `ThemeModeCard`、`IslandSettingsCard`、`MemorySettingsPanel`、`HitlPolicyCard`、`FileEditCard`、`KeyStorageCard` | **系统设置浮窗直接复用**（去掉左侧页面框架，保留所有设置子卡） |
| `packages/server/src/auth.ts` + `ws.ts` + `events.ts` + `presence.ts` + `teamSignals.ts` + `teamTx.ts` | 认证、JWT 刷新、WS 广播、在线态与定向信号已稳定 | **云端协同总线底座**（直接新增 `radar_conflict`、`blueprint_patch` 等信号类型） |
| `packages/cli/src/mcpServe.ts` + `mcpWatch.ts` + `run.ts` + `rewind.ts` | 稳定的 MCP stdio 服务端与资源变更推送 | **升级为外部智能体平台 MCP 团队总线**（新增 9 个 `heming_*` 团队协同工具） |
| `evals/` + `scripts/design-audit.mjs` + `scripts/release.mjs` | 离线/真模型评测框架、设计红线审计脚本与发版门禁 | **重构全程防退化守门员**（补入组织协调与去 AI 味门禁） |

---

## 2. 核心改造与拆分清单（Refactor & Decouple）

以下文件体积过大或职责混杂，必须在 **M0–M1 阶段** 拆干净再往上叠 2.0 功能，严禁继续往巨型文件里塞代码：

| 现存大文件（当前行数） | 问题诊断 | 目标拆分结构 |
|---|---|---|
| `packages/web/src/components/chat/ChatPageRuntime.tsx`（**7,742 行**） | 单人聊天画布、工具轨迹、附件、HITL、状态管理全部揉死在一起 | 拆为 4 块：<br>1. `hooks/useExecutionRunner.ts`（执行循环与流控，供「和鸣对话浮板」与「潜入卷宗」共用）<br>2. `components/blueprint/BlueprintCanvas.tsx`（UE 蓝图画桌与强类型引脚连线）<br>3. `components/blueprint/DiveInDossier.tsx`（双击潜入精装工坊与编审落印）<br>4. `components/floating/FloatingDialoguePanel.tsx`（左侧可收为悬浮球的和鸣对话板） |
| `packages/server/src/sqliteStore.ts`（**3,370 行**） | 账号、会话、团队、知识库、文件、插件全部塞在单文件 | 按域拆为 `packages/server/src/store/`：`authStore.ts`、`teamStore.ts`、`friendStore.ts`、`blueprintStore.ts`、`radarStore.ts`、`externalTokenStore.ts`、`memoryStore.ts`、`envelopeStore.ts` |
| `packages/server/src/app.ts`（**2,511 行**） | 75 个路由全堆在单一 Express 文件 | 按域拆为 `packages/server/src/routes/`：`auth.ts`、`friends.ts`、`teams.ts`、`blueprint.ts`、`radar.ts`、`externalV2.ts`、`files.ts`、`e2e.ts` |
| `packages/web/src/lib/agentStream.ts`（**2,764 行**） | CLI 与 Web 共享运行时逻辑却留在 web 包内，造成 CLI 反向依赖 | 将纯协议与循环控制下沉至 `packages/agent-core/src/runtime/`，web 只留轻量浏览器适配层 |
| `packages/web/src/index.css`（**4,062 行**） | 历次迭代样式层层叠加，难以维护 | 拆分为 `styles/tokens.css`（Editorial Ink 3.5）、`styles/blueprint.css`、`styles/island.css`、`styles/floating.css` |
| `packages/web/src/components/model/useModelPage.ts`（**1,898 行**） | 122 个 hooks 集中于单个文件 | 拆为 `useProviders.ts`、`useRouting.ts`、`useQuotaUsage.ts`，供复合模型网关浮窗按需加载 |
| `packages/shared/src/schemas.ts`（**1,317 行**） | 所有协议类型挤在一起 | 拆分为 `schemas/{auth,friend,team,blueprint,radar,external,proof,memory}.ts` 并由 `schemas.ts` 统一 re-export（保持零破坏导入） |
| `packages/web/src/lib/capability/teamTools.ts`（**1,967 行**） | 团队工具定义集中，需扩展蓝图建卡/连线/分列 Worktree/落印工具 | 拆为 `teamTools/{tasks,coordination,blueprint,external}.ts`，直接赋能左侧「和鸣对话悬浮面板」操控画桌 |

---

## 3. 明确直接删除清单（Delete Safely）

以下文件属于**已退役页面、将被新架构彻底替代的旧壳层、或历史残留**。执行删除前按顺序移除 `App.tsx` 引用并清理对应测试：

### 3.1 立即删除（M0 清理即可安全删，无业务依赖）
- **已退役主页**：
  - `packages/web/src/components/HomePage.tsx` + `HomePage.test.tsx`
  - `packages/web/src/components/home/NeedsAttention.tsx`（及 `.test.tsx`）
  - `packages/web/src/components/home/RecentConversations.tsx`（及 `.test.tsx`）
  - `packages/web/src/components/home/TeamActivityCard.tsx`
  - `packages/web/src/components/home/UsageCard.tsx`
  - `packages/web/src/components/HomeTeamUsage.tsx`（及 `.test.tsx`）
- **旧版独立冗余页（已在前序版本合并或退役的残留）**：
  - `packages/web/src/components/AssistantPage.tsx` + `AssistantPage.test.tsx`（若仍被路由引用先摘除）
  - `packages/web/src/components/InterfacesPage.tsx` + `InterfacesPage*.test.tsx`（MCP 管理收口进「设置 / 外部平台接入」）
  - `packages/web/src/components/SkillsPage.tsx`（团队工艺与约定收口进蓝图约定卡与插件管理）

### 3.2 新壳切换完成后删除（M2 蓝图桌 + 灵动岛 + 双悬浮球上线后删）
- **传统三栏 SaaS 外壳**：
  - `packages/web/src/components/TopBar.tsx`（被顶部「流体灵动岛」彻底取代）
  - `packages/web/src/components/Sidebar.tsx`（被全屏蓝图画桌 + 灵动岛 + 左右悬浮球彻底取代）
  - `packages/web/src/components/ChatPage.tsx`（单栏聊天主外壳，核心执行逻辑已抽入 `FloatingDialoguePanel` 与 `DiveInDossier`）
  - `packages/web/src/components/team/TeamWorkspace.tsx`、`TeamTaskBoard.tsx`、`TeamPlanPanel.tsx`（被「蓝图共创桌 + 悬浮团队看板 + 灵动岛团队与好友浮窗」取代；其中纯函数 `lib/team/weeklyReport.ts`、`lib/team/teamSummary.ts`、`lib/team/teamSignals.ts` **必须保留复用**！）

### 3.3 保持下沉为可选插件（不进主仓默认界面，不删除插件源码）
- `plugin-kit/plugins/` 中的桌宠（`heming.pet`）、InfoHub QQ/微信采集桥、定时自动化模块保留在 `plugin-kit/` 中按需安装，主界面默认不挂载。
- `services/agent-pipeline/` 保留为可选后端异步回归/覆盖率检验服务，不强绑定桌面端启动。

---

## 4. 工作区垃圾清理与 `.gitignore` 加固清单

经扫描，当前仓库根目录与 `packages/web/` 存在大量测试运行残留日志和临时目录（合计超过 3 MB），同时 `CHANGELOG.md` 已膨胀至 1.68 MB（18,794 行）。重构开工前请先执行一次彻底大扫除：

### 4.1 立即清理的临时文件与目录

| 路径（相对仓库根） | 类型 | 说明与处理 |
|---|---|---|
| `.tmp/`、`.tmp-pipeline-live-*`（5 个目录）、`pytest-of-ADMIN/` | 临时目录 | 测试运行残留，**直接删除** |
| `.heming-cleanup-plan/`、`.heming-cli-boundary/`、`.heming-core-opt/` | 历史规划临时目录 | 若无未合入内容，**归档或删除** |
| `.build-desktop.log`、`.tmp-alltests*.log`、`.tmp-dist.log`、`.tmp-fail3.log`、`chatpage-test*.log`、`ia-tests.log`、`nav-tests*.log`、`typecheck.log` | 根目录日志（12 个） | **直接删除** |
| `packages/web/.tmp-*.log`（约 10 个） | Web 子包测试日志 | **直接删除** |
| `CHANGELOG.md`（1,685 KB） | 膨胀历史日志 | 将 `d.1`–`d.400` 归档至 `docs/archive/CHANGELOG-v1.md`，保留 `d.401+` 于根 `CHANGELOG.md`（同步检查 `scripts/build-changelog.mjs` 兼容性） |

### 4.2 一键清理命令（Windows PowerShell，先预览再删）

```powershell
# 1. 预览将被删除的临时目录与日志（只看不删）
Get-ChildItem -Force -Path `
  ".tmp", ".tmp-pipeline-live-*", "pytest-of-ADMIN", `
  ".build-desktop.log", ".tmp-*.log", "chatpage-test*.log", `
  "ia-tests.log", "nav-tests*.log", "typecheck.log", `
  "packages/web/.tmp-*.log" -ErrorAction SilentlyContinue | Select-Object FullName

# 2. 确认无误后执行清理
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue `
  ".tmp", ".tmp-pipeline-live-*", "pytest-of-ADMIN", `
  ".build-desktop.log", ".tmp-*.log", "chatpage-test*.log", `
  "ia-tests.log", "nav-tests*.log", "typecheck.log", `
  "packages/web/.tmp-*.log"
```

### 4.3 必须补充到 `.gitignore` 的防污染规则

```gitignore
# 重构与测试临时产物（防止再次污染工作区）
.tmp/
.tmp-*
*.log
pytest-of-*/
packages/**/.tmp-*
```

---

## 5. 重构期间“工作区洁净”铁律

1. **禁止在根目录落地任何临时日志或调试脚本**；临时分析脚本统一放 `scripts/tmp/`（被 `.gitignore` 忽略）或系统临时目录。
2. **每完成一个小里程碑（M0/M1/M2/M3/M4）必须清理对应废弃旧文件**，严禁“新旧两套页面长期并存”。
3. **每次改动先跑 4 道门禁**：`pnpm typecheck` → `pnpm test` → `pnpm smoke:desktop` → `pnpm design:audit`，全绿后再进下一阶段。
