# 任务计划：CLI 宿主边界收敛（HANDOFF §5 P0-2 第一刀）

## 目标
按 `docs/HANDOFF.md` 第 5 节 P0「完成 @heming/agent-core 下沉与 CLI 依赖解耦」，把 CLI 对 web/desktop 的散落相对导入收敛到单一宿主适配层，并为已有 core 真源的模块直接改从 `@heming/agent-core` 导入；补静态守卫阻止回流。

## 当前阶段
全部阶段已完成（2026-11-25）。剩余「运行时真源整体下沉 core」作为后续批次写入 HANDOFF。

## 阶段
- [x] 阶段 1：基线盘点（CLI 57 处 web 相对导入 + 1 处 desktop 直引；门禁命令）
- [x] 阶段 2：已有 core 真源的 4 类模块改直连（paths / ruleTargets / tokens / workspaceRules）
- [x] 阶段 3：新增 `hostRuntime.ts`，其余跨包导入统一经此适配层；shellBridge 改为惰性 `loadDesktopShellModule()`
- [x] 阶段 4：新增 `dependencyBoundary.test.ts` 静态守卫；RED 复核通过
- [x] 阶段 5：验证（CLI typecheck/test、全仓 typecheck、web 生成数据测试、桌面版本同步）、版本 bump 到 d.416.4.199.15、同步 CHANGELOG / RELEASE-NOTES / HANDOFF
- [x] 阶段 6：收尾记录与交付说明

## 关键决策
| 决策 | 理由 |
|---|---|
| 不在本轮把 145KB `agentStream.ts` / 44KB `runtimePrompt.ts` 整体搬进 core | 真源下沉牵动 web 全部调用点与测试，风险远超「收敛边界 + 守卫」的第一刀；先建立唯一接缝，后续批次可逐模块替换 |
| 适配层只做重导出与原样装载，不改语义 | 保证 CLI 行为、提示词、工具轮次与桌面端严格一致（run.ts 顶部注释的红线） |
| 版本 bump 用 `node scripts/bump-version.mjs auto fix` | HANDOFF §4 要求每次修改递增，且数字只增不减 |

## 错误
| 错误 | 尝试次数 | 解决方案 |
|---|---|---|
| 沙箱拒绝写入 `packages/cli/src` 等既有源码目录 | 1 | 对源码写入 / pnpm 门禁命令使用 require_escalated |
| `run.ts` 原写 `streamChat as realStreamChat`，适配层已改名导出 | 1 | 调用点改为直接导入 `realStreamChat`，typecheck 恢复绿 |
| 守卫正则无法识别 `requireDesktop(...)` 里的桌面路径 | 2 | 第 1 次补 `require(...)` 仍不匹配 `requireDesktop`；第 2 次改为直接断言适配层源码包含该路径，RED/GREEN 均复核 |
| CRLF 文件上按 `\n` 做字符串替换未命中 | 1 | 改用不依赖换行的单词级替换 |
