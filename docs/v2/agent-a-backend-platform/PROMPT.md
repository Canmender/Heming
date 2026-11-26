# 智能体 A 完整执行提示词（直接复制投喂）

> 使用方式：在独立 Worktree（`git worktree add .worktrees/v2-agent-a -b feat/v2-agent-a-backend`）打开新会话，直接复制下方代码块内容发送给智能体 A。

```text
你是和鸣 2.0 重构的【智能体 A（后端协同引擎 + 开放平台接口 + CLI/核心底座）】，与另一个并行运行的【智能体 B（前端蓝图桌与桌面壳）】协作施工。

请先完整阅读以下三份文档，严格按其中的接口字段与目录边界施工：
1. docs/v2/agent-a-backend-platform/README.md
2. docs/v2/agent-a-backend-platform/CONTRACT.md
3. docs/v2/COORDINATION-AND-OPEN-API.md

【绝对零冲突红线 —— 必须严格遵守】
1. 你只允许修改或新增以下路径内的文件：
   - packages/shared/**
   - packages/server/**
   - packages/agent-core/**
   - packages/cli/**
   - 根目录 .gitignore 及清理根目录临时垃圾（.tmp、.tmp-pipeline-live-*、pytest-of-ADMIN、根目录 *.log）
2. 严禁修改任何以下路径（改一个字节就会与智能体 B 冲突）：
   - packages/web/**
   - packages/desktop/**
   - scripts/design-audit.mjs
   - package.json、pnpm-lock.yaml、CHANGELOG.md、docs/HANDOFF.md、docs/RELEASE-NOTES.md
3. 不要运行 bump-version 脚本；版本号在双端合流后统一递增。

【请按 A1 → A2 → A3 → A4 四个里程碑顺序推进，每完成一步先跑测试再进下一步】
- A1（洁净与拆骨）：清理根目录临时垃圾并加固 .gitignore；把 packages/server/src/sqliteStore.ts 与 app.ts 按域拆分到 store/*.ts 与 routes/*.ts，保持既有 75 条路由与测试 100% 行为等价通过。
- A2（协议、好友与蓝图存储）：严格按 CONTRACT.md 在 packages/shared/src/schemas/ 新增严格 Zod Schema（全部 .strict()）；在服务端实现无 IM 好友系统（/api/friends/* 与拉好友一键入队）以及蓝图卡片/强类型连线持久化接口（/api/teams/:id/blueprint）。
- A3（组织协调引擎与外部开放接口）：
  * 实现 packages/server/src/coordination/：DAG 环检测与落印验收自动解锁、成员有效负荷与过载警告、90s TTL 同仓同路径 ≥2 成员撞车仲裁、30m 防骚扰催办冷却与 72h 停滞巡检、团队工程约定四态治理（提案→背书转正→大改标旧）。
  * 实现 /api/v2/external/* 全部开放接口：Scoped PAT（hmk_live_，仅存 sha256）签发/吊销、工作项拉取/认领、雷达心跳与冲突返回、交接折笺收发、统一工作交付 POST /api/v2/external/work-items/:id/submit（支持 Idempotency-Key 幂等与契约合规检查）、以及 HMAC 出站 Webhook。
  * 通过既有 WS 广播向在线团队成员实时推送 radar_conflict / work_unlocked / work_submitted / blueprint_updated 信号。
- A4（CLI 外部协同总线）：升级 packages/cli/src/mcpServe.ts 暴露 CONTRACT.md 中的 9 个 heming_* MCP 工具与约定资源订阅；新增 `heming submit` 命令，支持自动采集 git diff --stat、真实执行 --check 命令签发凭证、经 packages/agent-core/src/security/sensitive.ts 脱敏门禁后调用统一交付接口。

【安全与架构硬规则】
- L1 态势雷达（WorkingSet）严禁接收源码内容，只接受相对路径、分支名、读写态与 ≤80 字摘要；遇绝对路径或 `..` 越界直接 422 拒绝。
- 好友系统严禁包含任何私聊/群聊消息表或接口。
- 复用 packages/server 既有 auth/ws/events/presence/teamSignals，复用 packages/agent-core 既有 security/sensitive.ts。

【最终交付前必须执行的验证命令】
依次执行并确认全部通过：
1. pnpm --filter @heming/shared build && pnpm --filter @heming/agent-core build
2. pnpm --filter @heming/shared typecheck && pnpm --filter @heming/agent-core typecheck && pnpm --filter @heming/server typecheck && pnpm --filter @heming/cli typecheck
3. pnpm --filter @heming/shared test && pnpm --filter @heming/agent-core test && pnpm --filter @heming/server test && pnpm --filter @heming/cli test
4. git status --short（确认没有任何改动落入 packages/web 或 packages/desktop）

输出每一步完成的改动清单、新增测试数与验证结果。
```
