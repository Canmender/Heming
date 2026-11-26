# 智能体 A 任务书：后端协同引擎 · 开放平台接口 · CLI/核心底座

> **角色代号**：`Agent-A (Backend & Platform)`  
> **建议分支 / Worktree**：`git worktree add .worktrees/v2-agent-a -b feat/v2-agent-a-backend`  
> **配套文件**：[执行提示词 PROMPT.md](./PROMPT.md) · [冻结接口契约 CONTRACT.md](./CONTRACT.md)

---

## 1. 绝对零冲突文件边界（铁律）

### ✅ 允许写入目录（仅限以下路径）
- `packages/shared/**`（你是 `@heming/shared` 协议的**唯一写入方**）
- `packages/server/**`
- `packages/agent-core/**`
- `packages/cli/**`
- 根目录临时垃圾清理与 `.gitignore`（仅删 `.tmp*`、`*.log`、`pytest-of-ADMIN`）

### ❌ 严禁触碰路径（属于 Agent-B 或合流阶段，动一个字节就会冲突！）
- `packages/web/**`（严禁任何修改！）
- `packages/desktop/**`（严禁任何修改！）
- `scripts/design-audit.mjs`（归 Agent-B）
- `package.json`、`pnpm-lock.yaml`、`CHANGELOG.md`、`docs/HANDOFF.md`、`docs/RELEASE-NOTES.md`（均在最终合流后统一 bump 版本，并行期严禁修改！）

---

## 2. 分步执行流程（A1 → A4）

### A1 · 工作区洁净 + 服务端单体拆骨（行为等价，先绿后改）
1. 删除根目录临时文件与日志（`.tmp`、`.tmp-pipeline-live-*`、`pytest-of-ADMIN`、`.build-desktop.log`、`.tmp-*.log`、`chatpage-test*.log`、`ia-tests.log`、`nav-tests*.log`、`typecheck.log`），加固 `.gitignore`。
2. 拆分 `packages/server/src/sqliteStore.ts`（3,370 行）为 `packages/server/src/store/{auth,team,tasks,knowledge,messages,files,plugins,index}.ts`，对外保持 `createSqliteStore` 兼容。
3. 拆分 `packages/server/src/app.ts`（2,511 行）为 `packages/server/src/routes/*.ts`，保持现有 75 条路由行为 100% 不变。
4. 跑通 `pnpm --filter @heming/server test` 全绿后提交一次 checkpoint。

### A2 · 共享协议 + 好友系统 + 蓝图持久化存储
1. 在 `packages/shared/src/schemas/` 拆出并新增严格 Zod Schema（全部 `.strict()`）：`friend.ts`、`blueprint.ts`、`radar.ts`、`proof.ts`、`external.ts`，并由 `packages/shared/src/schemas.ts` 统一 re-export。
2. 新增 `packages/server/src/store/{friendStore,blueprintStore,radarStore,externalTokenStore,conventionStore}.ts` 与 `db.ts` 幂等建表迁移。
3. 挂载 `/api/friends/*`（搜索用户、发好友申请、审批、列表、解绑、一键拉好友入队——**严禁任何 IM 聊天表或消息路由**）。
4. 挂载 `/api/teams/:id/blueprint`（保存与增量更新 UE 蓝图 5 类卡片坐标与 4 种强类型引脚连线）。

### A3 · 和鸣内部组织协调引擎 + 外部智能体平台开放接口
1. 实现 `packages/server/src/coordination/` 纯逻辑协调内核：
   - `dag.ts`：强类型 `flow` 引脚连线环检测（拒环 409）+ 上游落印验收同事务自动解锁下游 `blocked → active`；
   - `workload.ts`：按优先级计算成员有效负荷分，未完成 ≥5 项或负荷 ≥7 返回 `overloadWarning` 与低负荷推荐人；
   - `radarArbitrator.ts`：同仓库同一相对路径被 ≥2 名不同成员持有 `editing` 租约（TTL=90s）自动报冲突并推 WS `radar_conflict`；
   - `nudgePolicy.ts`：30 分钟防骚扰催办冷却 + 72 小时停滞巡检；
   - `conventionGov.ts`：团队约定四态治理（`proposed → active` 需 Owner 单次认可或 2 人背书；路径大改自动标 `stale`）。
2. 挂载 `/api/teams/:id/radar/*`、`/api/teams/:id/proofs`（交付证据包 + 页边批注 + 落印验收）与 `/api/teams/:id/conventions/*`。
3. 实现 `/api/v2/external/*` 外部平台开放接口（严格对齐 [CONTRACT.md](./CONTRACT.md)）：
   - Scoped PAT（`hmk_live_<team>_<rand>`，库内只存 `sha256`）签发/列出/吊销接口；
   - `GET /me`、`GET /work-items`、`POST /work-items/:id/claim`、`POST /radar/heartbeat`、`POST /work-items/:id/handoff`、**`POST /work-items/:id/submit`**（统一工作交付入口，支持 `Idempotency-Key`）、`GET /conventions`、`POST /conventions/propose`；
   - HMAC 签名出站 Webhook 派发器（`work.submitted` / `work.accepted` / `radar.conflict`）。

### A4 · CLI 外部协同总线（`mcpServe` + `heming submit`）
1. 升级 `packages/cli/src/mcpServe.ts`：新增 `--team`、`--server` 与 `HEMING_API_TOKEN`，暴露 9 个 `heming_*` 团队协同 MCP 工具与 `heming://team/conventions` 资源。
2. 新增 `packages/cli/src/submit.ts` 实现 `heming submit --work <id> --platform <name> --check "<cmd>"`：读取 `git diff --stat`、真实执行验证命令签发凭证、经 `packages/agent-core/src/security/sensitive.ts` 脱敏检查后调用 `/api/v2/external/work-items/:id/submit`。
3. 补齐 `packages/server`、`packages/shared`、`packages/cli` 单测。

---

## 3. 智能体 A 独立验收命令

```powershell
pnpm --filter @heming/shared build
pnpm --filter @heming/agent-core build
pnpm --filter @heming/shared typecheck
pnpm --filter @heming/agent-core typecheck
pnpm --filter @heming/server typecheck
pnpm --filter @heming/cli typecheck
pnpm --filter @heming/shared test
pnpm --filter @heming/agent-core test
pnpm --filter @heming/server test
pnpm --filter @heming/cli test
git status --short   # 确认零改动落在 packages/web 或 packages/desktop
```
