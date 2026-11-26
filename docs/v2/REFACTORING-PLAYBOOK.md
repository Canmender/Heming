# 和鸣 2.0 大规模重构实施手册（流程 · 提示词 · 要点 · 示例）

> **用途**：本手册专为**分阶段稳健推进大规模重构**编写。每个阶段均可独立验收、独立提交、随时回滚，并配有**可直接复制发给编程助手的工程提示词**与**关键代码示例**。  
> **前置必读**：[架构设计](./ARCHITECTURE.md) · [界面设计](./UI-DESIGN.md) · [组织协调与开放接口](./COORDINATION-AND-OPEN-API.md) · [复用与删除清单](./CODE-AUDIT-AND-CLEANUP.md)

---

## 0. 重构总览与执行节奏

```mermaid
flowchart LR
  M0["M0 · 洁净工作区与单体拆骨\n(3–5天)"] --> M1["M1 · 组织协调引擎 + 好友 + 开放接口\n(1–1.5周)"]
  M1 --> M2["M2 · UE蓝图共创桌 + 灵动岛 + 双悬浮球\n(1.5–2周)"]
  M2 --> M3["M3 · 和鸣对话操控画桌 + 模型/设置/团队浮窗\n(1周)"]
  M3 --> M4["M4 · MCP/CLI 外部统一提交 + 删旧壳 + 全量收口\n(1周)"]
```

### 全程不可突破的 5 条工程铁律
1. **每次开工前先建分支 / Worktree**：严禁在主分支直接做跨包大重构；每个里程碑（M0–M4）单独开分支合入。
2. **先拆后改，先有测试再删旧码**：拆大文件期间**保持 100% 行为等价、不夹带新需求**，跑通全量测试再开始写 2.0 新特性。
3. **版本与门禁纪律**：按 [VERSION-MANAGEMENT.md](../VERSION-MANAGEMENT.md) 每次合入前执行 `node scripts/bump-version.mjs`，并通过 `pnpm typecheck && pnpm test && pnpm smoke:desktop && pnpm design:audit`。
4. **隐私与 E2EE 不降级**：`L1` 态势信道绝不夹带源码正文；交接折笺与证据包正文必须过 `packages/agent-core/src/security/sensitive.ts` 脱敏门禁 + 团队加密。
5. **去 AI 味红线**：主界面、卡片、灵动岛、看板与对话回执禁用大模型名、`Agent`、`提示词`、`✨` 等字样。

---

## 阶段 M0：工作区大扫除与巨型单体拆骨

### 目标
1. 清理根目录与 `packages/web` 临时日志/目录，加固 `.gitignore`，归档膨胀的 `CHANGELOG.md`。
2. 删掉已退役的 `HomePage.tsx` 及 `components/home/*`、`HomeTeamUsage.tsx` 及其残留路由引用。
3. 拆解服务端 `sqliteStore.ts`（3,370 行）与 `app.ts`（2,511 行）为按域分文件的模块，**不改变任何现有 API 行为**。
4. 完成 `agentStream.ts` 核心循环向 `packages/agent-core/src/runtime/` 下沉，消除 `packages/cli` 反向依赖。

### 避坑要点
- 拆 `sqliteStore.ts` 时保留 `createSqliteStore()` 聚合导出，**所有现有测试零改动直接通过**。
- Windows 上服务端测试务必走 `pnpm --filter @heming/server test`（内部走 `scripts/test-each.mjs` 独立进程防原生崩溃）。
- 归档 `CHANGELOG.md` 前先检查 `scripts/build-changelog.mjs` 读取逻辑，避免构建失败。

### 可直接复制的执行提示词（Prompt · M0）

```text
请严格按照 docs/v2/CODE-AUDIT-AND-CLEANUP.md 与 docs/v2/REFACTORING-PLAYBOOK.md 的 M0 阶段执行工作区清理与模块化拆分：

【本次任务范围】
1. 清理根目录临时目录与日志（.tmp、.tmp-pipeline-live-*、pytest-of-ADMIN、*.log 及 packages/web/.tmp-*.log），并在 .gitignore 补充防污染规则。
2. 删除已退役的 HomePage.tsx、components/home/*、HomeTeamUsage.tsx 及对应测试，清理 App.tsx 中的懒加载残留，确保 Alt+1 仍落到主画布。
3. 将 packages/server/src/sqliteStore.ts 按领域拆分为 packages/server/src/store/{auth,team,tasks,knowledge,messages,files,plugins,index}.ts，保持对外 Store 接口与现有全部测试 100% 兼容。
4. 将 packages/server/src/app.ts 的路由按领域拆分为 packages/server/src/routes/*.ts，app.ts 仅负责中间件装配与路由挂载。

【硬性约束】
- 本阶段只做清理与纯结构拆分，不要新增 2.0 新功能或改动既有 API 语义。
- 不要修改 packages/agent-core 与 packages/desktop 的既有安全逻辑。
- 完成后运行 `pnpm typecheck` 与 `pnpm test`（全仓通过），输出清理前后文件行数对比表。
```

---

## 阶段 M1：好友系统、组织协调引擎与外部平台开放接口

### 目标
1. 在 `packages/shared/src/schemas/` 拆出并新增协议：`friend.ts`、`blueprint.ts`、`radar.ts`、`external.ts`、`proof.ts`。
2. 在服务端落地：
   - **好友/常用协作者系统**（`/api/friends/*` + 一键拉好友入队，严禁引入聊天 IM）；
   - **组织协调引擎**（DAG 依赖环检测与落印自动解锁、成员负荷计算、30m 催办冷却、Working-Set 撞车仲裁、团队约定四态治理）；
   - **外部智能体平台开放接口**（`/api/v2/external/*` + Scoped PAT 鉴权与 `Idempotency-Key` 幂等 + 统一交付 `POST /api/v2/external/work-items/:id/submit` + Webhook 签名出站）。

### 关键代码示例

#### 示例 1：DAG 依赖环检测与验收自动解锁（`packages/server/src/coordination/dag.ts`）

```ts
export interface DepEdge {
  upstreamId: string;
  downstreamId: string;
}

/** 连线前检测是否成环：若 downstreamId 可达 upstreamId 则构成环，拒绝连线返回 409。 */
export function wouldCreateCycle(edges: readonly DepEdge[], upstreamId: string, downstreamId: string): boolean {
  if (upstreamId === downstreamId) return true;
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.upstreamId) ?? [];
    list.push(e.downstreamId);
    adj.set(e.upstreamId, list);
  }
  const visited = new Set<string>();
  const stack = [downstreamId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (cur === upstreamId) return true;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const next of adj.get(cur) ?? []) stack.push(next);
  }
  return false;
}

/** 上游节点验收通过后，计算所有前置均已满足、应当自动解锁的下游工作项 ID。 */
export function findNewlyUnblocked(
  edges: readonly DepEdge[],
  acceptedId: string,
  isSatisfied: (id: string) => boolean,
): string[] {
  const candidates = new Set(edges.filter((e) => e.upstreamId === acceptedId).map((e) => e.downstreamId));
  const unlocked: string[] = [];
  for (const downstreamId of candidates) {
    const allUpstreams = edges.filter((e) => e.downstreamId === downstreamId).map((e) => e.upstreamId);
    if (allUpstreams.every((uid) => uid === acceptedId || isSatisfied(uid))) {
      unlocked.push(downstreamId);
    }
  }
  return unlocked;
}
```

#### 示例 2：外平台作用域令牌校验中间件（`packages/server/src/routes/externalAuth.ts`）

```ts
import crypto from "node:crypto";
import type { RequestHandler } from "express";
import type { ExternalTokenScope } from "@heming/shared";

export function hashPat(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function requireExternalScope(scope: ExternalTokenScope, lookupToken: (hash: string) => {
  teamId: string; userId: string; scopes: ExternalTokenScope[]; revokedAt?: string | null; expiresAt?: string | null;
} | null): RequestHandler {
  return (req, res, next) => {
    const auth = req.header("authorization") ?? "";
    if (!auth.startsWith("Bearer hmk_live_")) {
      res.status(401).json({ error: "missing_or_invalid_external_token" });
      return;
    }
    const record = lookupToken(hashPat(auth.slice("Bearer ".length).trim()));
    if (!record || record.revokedAt || (record.expiresAt && Date.parse(record.expiresAt) < Date.now())) {
      res.status(401).json({ error: "token_revoked_or_expired" });
      return;
    }
    if (!record.scopes.includes(scope)) {
      res.status(403).json({ error: "insufficient_scope", required: scope });
      return;
    }
    res.locals.externalAuth = record;
    next();
  };
}
```

### 可直接复制的执行提示词（Prompt · M1）

```text
请严格按照 docs/v2/COORDINATION-AND-OPEN-API.md 与 docs/v2/ARCHITECTURE.md 执行 M1 后端协同与开放接口建设：

【本次任务范围】
1. 在 packages/shared/src/schemas/ 新增并导出 friend、blueprint、radar、proof、external 五组严格 Zod schema（全部启用 .strict() 防止静默丢字段）。
2. 在 packages/server/src/store/ 实现 friendStore、blueprintStore、radarStore、externalTokenStore，并在 db.ts 中补齐幂等建表迁移。
3. 实现 packages/server/src/coordination/ 组织协调纯逻辑模块：
   - dag.ts（环检测 + 验收自动解锁计算）
   - workload.ts（成员有效负荷分与 ≥5 项过载提醒）
   - radarArbitrator.ts（同仓库同相对路径 ≥2 成员 editing 冲突检测 + 90s TTL 自动过期）
   - nudgePolicy.ts（30 分钟防骚扰冷却校验）
4. 挂载路由：/api/friends/*、/api/teams/:id/blueprint、/api/teams/:id/radar/*、/api/v2/external/*（含 Scoped PAT 鉴权、Idempotency-Key 幂等与统一交付 submit 接口）。
5. 为上述每个模块编写完整的离线单测（覆盖环检测、冲突触发与过期、越权 Scope 403、Token 吊销 401、验收解锁下游）。

【硬性约束】
- 严禁引入任何人类 IM 聊天表或接口；好友关系只服务于协作者名册与一键拉人入队。
- radar 信道只允许接收相对路径与分支名等 L1 元数据，服务端强制拒绝包含源码正文或超过 120 字摘要的字段。
- 完成后运行 `pnpm typecheck` 与 `pnpm --filter @heming/server test` 全绿。
```

---

## 阶段 M2：UE 蓝图共创桌 + 流体灵动岛 + 双悬浮球框架

### 目标
1. 以 [docs/v2/prototype/index.html](./prototype/index.html) 为视觉与交互真源，在 `packages/web/src/components/blueprint/` 构建真实的 React 蓝图引擎（直接复用 `graphViewport.ts` 视口数学与 `worktree/bridge.ts`）：
   - 5 类强类型蓝图节点（`work` / `review` / `repo` / `rule` / `handoff`）；
   - 4 种强类型引脚（`flow ▷` / `handoff ●` / `rule ◆` / `repo ◉`）及严格类型匹配校验；
   - 空白处右键创建菜单、卡片右键菜单、**悬空拖线自动过滤兼容节点建卡并连线**、点击连线/`Alt+点引脚`断线；
   - 仓库模块双线撞车报红 + 「✂ 分列 Worktree」调用真实桌面端 `worktree/bridge.ts`。
2. 升级 `packages/web/src/components/island/` 为顶部中央**流体灵动岛**（静默态 / 冲突分裂副泡 / 动态变形播报 / 展开团队指挥舱，内置「团队与好友 / 模型网关 / 设置 / 开放接口」四大预留入口）。
3. 实现右侧可拖拽的**悬浮团队看板**，收起态严格化为右缘**带未完计数红点的实体悬浮球**。
4. **彻底净空底边**：不渲染旧 `TopBar`、`Sidebar`、底部操控坞与左下角提示条。

### 关键代码示例：强类型引脚兼容校验（`packages/web/src/components/blueprint/pinRules.ts`）

```ts
export type BlueprintPinType = "flow" | "handoff" | "rule" | "repo";
export type BlueprintPinDir = "in" | "out";

export interface PinRef {
  nodeId: string;
  pinId: string;
  dir: BlueprintPinDir;
  type: BlueprintPinType;
}

/** UE 蓝图式强类型连线合法性判定：禁止自连、禁止同向相接、禁止跨类型相接。 */
export function canConnectPins(a: PinRef, b: PinRef): { ok: true } | { ok: false; reason: string } {
  if (a.nodeId === b.nodeId) return { ok: false, reason: "不能连接到同一张卡片" };
  if (a.dir === b.dir) return { ok: false, reason: "必须由输出引脚连向输入引脚" };
  if (a.type !== b.type) return { ok: false, reason: `引脚类型不匹配（需要 ${a.type}）` };
  return { ok: true };
}
```

### 避坑要点
- 拖线坐标计算必须经过 `graphViewport.ts` 的 `screenToWorld`，否则缩放非 `100%` 时引脚连线会偏移。
- 蓝图画桌坐标变更做 300ms 防抖再 `PATCH /api/teams/:id/blueprint`，避免拖动卡片时疯狂发 HTTP 请求。
- 严格遵守 Editorial Ink 3.5 色值表（无 `#ffffff`、无紫色），避免触发 `pnpm design:audit` 报错。

### 可直接复制的执行提示词（Prompt · M2）

```text
请以 docs/v2/UI-DESIGN.md 与 docs/v2/prototype/index.html 为视觉和交互基准，实现和鸣 2.0 主界面骨架（M2 阶段）：

【本次任务范围】
1. 新增 packages/web/src/components/blueprint/：
   - pinRules.ts（4 种强类型引脚定义与 canConnectPins 校验）
   - BlueprintCanvas.tsx（复用 graphViewport.ts 实现平移/缩放、双层网格、SVG 贝塞尔连线与点击断线）
   - BlueprintNodeCard.tsx（5 类卡片渲染、强类型引脚高亮/退暗、仓库模块双线撞车触发 worktree/bridge.ts）
   - BlueprintContextMenu.tsx（空白处右键建卡、卡片右键菜单、悬空拖线自动过滤兼容卡片并自动接通）
   - DiveInDossier.tsx（双击工作项/编审卡展开精装双页卷宗，支持朱砂页边批注与落印验收）
2. 升级 packages/web/src/components/island/ 为顶部中央流体灵动岛（含冲突分裂副气泡与展开团队指挥舱）。
3. 新增 packages/web/src/components/floating/FloatingTeamBoard.tsx 与 FloatingOrb.tsx：右侧悬浮看板支持拖动、按人聚光、认领/催办/派活/周报，点收起变为带未完计数红点的右侧悬浮球。
4. 在 App.tsx 接入新壳层（保留旧组件文件待 M4 统一删除，通过特性开关或直接切换默认入口验证）。

【硬性约束】
- 底部完全净空，禁止添加底部工具坞或左下角提示条。
- 严格执行去 AI 味规范：界面文案禁止出现大模型名、Agent、提示词、✨。
- 严格遵守 Editorial Ink 3.5 色彩红线（禁用 #fff/#ffffff 及紫色系）。
- 补齐 pinRules、BlueprintCanvas 与 FloatingTeamBoard 单测，跑通 `pnpm typecheck`、`pnpm --filter @heming/web test` 与 `pnpm design:audit`。
```

---

## 阶段 M3：左侧和鸣对话悬浮面板 + 四大预留功能浮窗打通

### 目标
1. 拆分 `ChatPageRuntime.tsx` 核心执行流为 `hooks/useExecutionRunner.ts`，封装左侧可拖拽、可收起为朱砂悬浮球的 **`FloatingDialoguePanel.tsx`**。
2. 扩展 `packages/web/src/lib/capability/teamTools.ts`，赋予和鸣对话面板**真实操作蓝图与团队的本地/云端工具**：
   - `blueprint_create_and_wire`（建卡并按强类型引脚连线）
   - `radar_split_worktree`（调用 `worktree/bridge.ts` 分列独立沙箱并重连路径引脚）
   - `team_nudge_member` / `team_review_approve` / `team_diagnose_blockers`
3. 从顶部灵动岛展开舱打通全部 **4 个预留管理浮窗**（均为居中轻量模态，关闭即回画桌）：
   - **团队与好友浮窗**（复用既有团队创建/发现/审批逻辑 + 接通 M1 `/api/friends/*` 加好友与一键拉好友入队）；
   - **复合模型网关浮窗**（拆分 `useModelPage.ts` 后直接复用 `components/model/*` 的 Magpie 多模型路由界面）；
   - **设置浮窗**（直接复用 `components/SettingsPage.tsx` 与 `components/settings/*`）；
   - **外部平台开放接口浮窗**（签发/吊销 Scoped PAT、复制 MCP 配置、复制 `heming submit` 命令、查看最近外平台交付日志）。

### 可直接复制的执行提示词（Prompt · M3）

```text
请执行和鸣 2.0 的 M3 阶段：打通左侧「和鸣对话悬浮面板」实操蓝图能力，以及灵动岛内的四大预留入口浮窗：

【本次任务范围】
1. 从 packages/web/src/components/chat/ChatPageRuntime.tsx 抽取无 UI 的 hooks/useExecutionRunner.ts，搭建左侧 FloatingDialoguePanel.tsx（支持拖拽、收为左侧悬浮球、自动绑定当前选中蓝图卡上下文）。
2. 在 packages/web/src/lib/capability/teamTools.ts 补充蓝图操控工具集（建卡连线、分列 Worktree、催办、落印验收、全队阻塞诊断），让对话面板执行后实时刷新蓝图桌与悬浮看板。
3. 在灵动岛展开舱接入 4 个模态浮窗并接通真实 API：
   - TeamAndFriendsModal.tsx（创建团队 / 发现团队 / 审批入队 / 搜索加好友 / 好友审批 / 一键拉好友入队）
   - ModelGatewayModal.tsx（拆分 useModelPage.ts 并复用 components/model/* 保留 Magpie 复合模型网关全部能力）
   - SettingsModal.tsx（直接复用 SettingsPage.tsx 内部设置卡）
   - OpenPlatformModal.tsx（生成/吊销 hmk_live_ 作用域令牌、复制 Cursor/Claude Code MCP 配置、展示统一提交接口示例与最近交付回执）

【硬性约束】
- 保持复合模型网关（Magpie）与所有本地安全授权（HITL）红线完整不丢失。
- 好友模块不提供私聊/群聊输入框，仅支持加好友与一键拉人入队。
- 完成后运行 `pnpm typecheck` 与 `pnpm --filter @heming/web test` 全绿。
```

---

## 阶段 M4：外部平台 MCP/CLI 统一提交 + 删旧壳 + 全仓真机收口

### 目标
1. 升级 `packages/cli/src/mcpServe.ts`，新增 9 个 `heming_*` 团队协同 MCP 工具与 `heming://team/conventions` 资源热订阅。
2. 在 `packages/cli` 新增 **`heming submit`** 命令：自动采本地 `git diff --stat`、实跑验证命令签发宿主凭证、过 `sensitive.ts` 脱敏门禁，统一推送至 `/api/v2/external/work-items/:id/submit`。
3. 升级 `packages/desktop/island-window.js` 与 `island-bridge.js`，在主窗最小化时把冲突、催办、外部平台新提交推送到系统桌面脉搏岛。
4. **彻底删除旧壳**：按 [CODE-AUDIT-AND-CLEANUP.md](./CODE-AUDIT-AND-CLEANUP.md) §3.2 删除 `TopBar.tsx`、`Sidebar.tsx`、`ChatPage.tsx`、`ChatPageRuntime.tsx`（确认全部逻辑已迁完）、旧 `TeamWorkspace.tsx` 及无用测试，确保代码库瘦身干净。
5. 扩展 `scripts/design-audit.mjs` 与 `packages/desktop/smoke/` 真机冒烟覆盖蓝图建卡、引脚连线、悬浮球切换、外部提交验收全链路。

### 可直接复制的执行提示词（Prompt · M4）

```text
请执行和鸣 2.0 收口阶段（M4）：打通外部平台 MCP/CLI 统一提交、升级桌面脉搏岛、清理全部旧 UI 壳层并跑通全仓门禁：

【本次任务范围】
1. 升级 packages/cli/src/mcpServe.ts：新增 --team / --server / HEMING_API_TOKEN 接入，暴露 heming_work_list / heming_work_claim / heming_radar_check / heming_radar_announce / heming_handoff_pull / heming_handoff_push / heming_work_submit / heming_conventions_search / heming_conventions_propose。
2. 新增 packages/cli/src/submit.ts 实现 `heming submit --work <id> --platform <name> --check <cmd>...`，自动采集 diff 统计、真实执行检查命令并经 sensitive.ts 脱敏后调用 /api/v2/external/work-items/:id/submit。
3. 升级 packages/desktop/island-window.js 响应团队冲突/催办/外平台交付事件，点桌面脉搏岛直接聚焦对应蓝图卡片。
4. 按 docs/v2/CODE-AUDIT-AND-CLEANUP.md §3.2 安全删除已退役的 TopBar.tsx、Sidebar.tsx、ChatPage.tsx、ChatPageRuntime.tsx 及旧 TeamWorkspace 视图碎片（保留 lib/team/ 纯函数），检查无任何死引用。
5. 更新 scripts/design-audit.mjs 增加去 AI 味关键词检查与零底部工具坞断言，补充 desktop smoke 用例。

【验收门禁（全部必须通过）】
- `pnpm typecheck`
- `pnpm test`
- `pnpm smoke:desktop`
- `pnpm design:audit`
- `git status` 检查确认工作区无临时日志与未归档垃圾文件。
```

---

## 附录 A：双智能体零冲突并行施工与合流指南

若你希望用**两个智能体并行开发**，直接使用已拆好的两个专属工作包文件夹：
- **智能体 A 专属文件夹**：[agent-a-backend-platform/](./agent-a-backend-platform/README.md)（提示词见 [PROMPT.md](./agent-a-backend-platform/PROMPT.md)）
- **智能体 B 专属文件夹**：[agent-b-frontend-desktop/](./agent-b-frontend-desktop/README.md)（提示词见 [PROMPT.md](./agent-b-frontend-desktop/PROMPT.md)）

### 1. 启动两条独立 Git Worktree（物理隔离，0 冲突）
```powershell
git worktree add .worktrees/v2-agent-a -b feat/v2-agent-a-backend
git worktree add .worktrees/v2-agent-b -b feat/v2-agent-b-frontend
```

### 2. 并行目录归属表（严格互斥，0% 重叠）

| 路径 | 智能体 A | 智能体 B | 合流阶段统一处理 |
|---|:---:|:---:|:---:|
| `packages/shared/**`、`packages/server/**`、`packages/agent-core/**`、`packages/cli/**` | **独占写入** | 严禁触碰 | — |
| 根目录 `.gitignore` 及根目录 `.tmp*` / `*.log` 清理 | **独占写入** | 严禁触碰 | — |
| `packages/web/**`、`packages/desktop/**`、`scripts/design-audit.mjs` | 严禁触碰 | **独占写入** | — |
| `package.json`、`pnpm-lock.yaml`、`CHANGELOG.md`、`docs/HANDOFF.md`、版本号 bump | 严禁触碰 | 严禁触碰 | **合流后执行** |

### 3. 双端完工后的 5 分钟合流收口步骤
```powershell
# 1. 先合入 A（后端与 @heming/shared 协议），再合入 B（前端与桌面壳）
git merge --no-ff feat/v2-agent-a-backend
git merge --no-ff feat/v2-agent-b-frontend

# 2. 把 packages/web/src/lib/v2Contract.ts 的本地类型替换为直接 re-export @heming/shared
# 3. 统一递增版本号并跑全仓四道门禁
node scripts/bump-version.mjs
pnpm typecheck && pnpm test && pnpm smoke:desktop && pnpm design:audit

# 4. 清理两个临时 worktree
git worktree remove .worktrees/v2-agent-a
git worktree remove .worktrees/v2-agent-b
```

---

## 附录 B：重构执行自查表（每合入一阶段勾一遍）

- [ ] 本阶段改动只落在计划文件内，无顺手夹带无关重构？
- [ ] `packages/shared` 新增 Schema 全部带 `.strict()` 且前后端共用同一类型？
- [ ] 是否经过 `sensitive.ts` 脱敏校验，确认 L1 态势通道无源码泄露？
- [ ] 复合模型网关（Magpie）、设置入口、加好友/建团队入口、外部平台 Token/MCP 入口均正常可达？
- [ ] 右侧悬浮看板与左侧和鸣对话面板均可正常拖拽并平滑收折为悬浮球？
- [ ] 工作区根与各子包下零 `.tmp*` / `*.log` 残留？
- [ ] `pnpm typecheck`、`pnpm test`、`pnpm smoke:desktop`、`pnpm design:audit` 全绿？
