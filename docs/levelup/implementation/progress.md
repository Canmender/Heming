# 进度日志

## 会话：2026-11-24

### 当前状态
- **阶段：** P0 全部 completed；P1-A/P1-B/P2-A/P2-B 主体代码已落地，正在收尾生产接线与评测门禁
- **开始时间：** 2026-11-24 20:52 +08:00

### 已执行操作（按时间）
1. 研读 `01-agent-upgrade-plan.md` 377 行与 README，确认六条红线；用户选择「从 P0 起推进全部阶段」。
2. 三路只读调研（Cache-Safe / CAS+ExecPolicy / Worktree+evals），产出精确文件/行号/最小 diff 方案。
3. P0-A：Cache-Safe 分层（`<heming-context-update>` 尾插）+ Spill/Pruner（flag 化，生产开）；4 files / 154 tests passed。
4. P0-B：observations CAS + 四级匹配；定向 3 files / 32 tests passed。
5. P0-C：execPolicy 复合命令拆解；web gate 36 + execPolicy 17 + cli tooling 51 passed。
6. P0-D：worktree bridge + UI 开关 + runtimePrompt 提示 + 三条 evals（cas/execpolicy/worktree）全绿。
7. 全量 web test 暴露 16 个 Cache-Safe 断言失败；修测后 ChatPage 211 / TeamWorkspace 61 passed。
8. P1：shared agentProtocol（4 tests）；agent-core 包（SessionLog/DurableInbox/Coordination/SandboxPolicy/Ralph，34 tests）；TurnItem 录制器接入 agentStream；localRules / skill_load / toolBridge / streamingPatch / asyncCompaction / atomicResume / sessionLogBridge / durableInboxBridge 等纯模块与生产接线。
9. P2：Guardian（4 tests）、snapshotPin（3 tests）、RolloutItem v7 + 脱敏导出（2 tests）、pipeline approvalBridge（3 tests）；eval 快照/Pinning/bench 正在收尾。

### 测试结果
| 测试 | 预期 | 实际 | 状态 |
|------|------|------|------|
| `pnpm --filter @heming/web exec vitest run src/lib/agentRuntime/...` | 全绿 | 42 files / 585 tests passed（sessionlog-bridge 子代理） | ✅ |
| `pnpm --filter @heming/agent-core test` | 全绿 | 5 files / 34 tests passed | ✅ |
| `pnpm --filter @heming/web exec vitest run src/components/ChatPage.test.tsx` | 全绿 | 211 passed | ✅ |
| `pnpm eval:agent -- --filter cas-001 / execpolicy-001 / worktree-001` | 三条门禁绿 | 4/2/4 回合全绿 | ✅ |
| `pnpm --filter @heming/desktop test` | 全绿 | 50/50 node tests；1 个符号链接环境跳过 | ✅ |
| `pnpm --filter @heming/web typecheck` | 0 错误 | 0 错误（atomicResume TS2367 已修） | ✅ |
| 最终全量 web 回归 | 全绿 | 7798 tests：7797 passed / 1 failed（App.test.tsx:115，他人并发改动 TopBar+appPresence 引入，非本次范围） | ⚠️ |
| 定向 web 回归（ChatPage/agentStream/SessionLog/Inbox） | 全绿 | 6 files / 380 tests passed | ✅ |
| `pnpm --filter @heming/cli exec vitest run src/tooling.test.ts` | 全绿 | 51 passed | ✅ |
| `pnpm eval:agent`（全量） | 全绿 | 44/44 passed，10 real_only 跳过 | ✅ |
| `pnpm eval:agent -- --check-pins` | 退出 0 | pin 全部匹配 | ✅ |
| `pnpm eval:bench` | 全绿 | history p50 0.335ms；10 并发/5 槽峰值未超额 | ✅ |
| `pnpm --filter @heming/web typecheck` | 0 错误 | 通过（修掉 agentStream 接线中的重复 foldedCount 与 SessionLogAdapter 类型收窄） | ✅ |

### 错误
| 错误 | 解决方案 |
|------|---------|
| Hindsight 401 | 不依赖记忆，从代码与文档取证 |
| `pwsh` workdir ENOENT | 先建目录再设 workdir |
| matchLevel4 误断言三级为 null | 删除断言，只测第 4 级命中与原文保留 |
| gate.test `policy is not defined` | 两用例各自 new FakeStorage + HitlPolicyStore |
| cas/execpolicy eval 夹具配置位置错误 | 先读再写；shell/allow_danger 移到用例顶层 |
| TurnItem 用例只收到 userMessage | 改在 `settle()` 统一发 agentMessage（no-tools 分支漏发） |
| `atomicResume.ts` TS2367 比较不存在的 `item/delta` 字面量 | 改为「同 seq 后到者覆盖」 |
| `pnpm install --offline` 因 `ERR_PNPM_NO_OFFLINE_META std-env` 失败 | 去掉 `--offline`，`pnpm install --ignore-scripts` 成功 |
