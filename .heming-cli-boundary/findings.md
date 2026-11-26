# 发现记录：CLI 宿主边界

## 基线（2026-11-25）
- `packages/cli/src` 48 个 TS 文件中 22 个含跨包相对导入，共 57 处 `../../../packages/web/src/...`。
- `packages/cli/src/shellBridge.ts` 另有一处 `createRequire(... "../../desktop/shell-run.js")` 直引桌面模块。
- `@heming/agent-core` 已有真源：`fileEdit/paths.ts`、`fileEdit/ruleTargets.ts`、`context/tokens.ts`、`hitl/workspaceRules.ts`，web 侧对应文件已是同路径重导出；CLI 可直接改从 core 取。
- 其余 40 处集中在 web 运行时（agentStream / llmClient / runtimePrompt / 工具实现 / hooks / projectRules 等），CLI 与桌面共用同一套循环，语义必须原样复用，适合先经单一适配层收敛。
- `docs/HANDOFF.md` §5 P0-2 明确要求「消除跨包相对导入并加静态依赖守卫」；§4 要求每次修改 bump 版本、同步发布说明。

## 实施结果
- 业务文件跨包相对导入 57 → 0；全部集中到 `packages/cli/src/hostRuntime.ts`（26 条 web/desktop 说明符）。
- `shellBridge.ts` 不再持有桌面模块，`loadDesktopShellModule()` 惰性装载，避免轻量命令加载命令桥。
- 静态守卫覆盖 48 个 CLI TS 文件（排除自身与适配层），并反向断言适配层仍引用三处真源。
- 守卫 RED 复核：注入违规导入后精确失败并列出文件与路径，恢复后全绿。
- 版本 d.416.4.198.15 → d.416.4.199.15；CHANGELOG / RELEASE-NOTES / HANDOFF / 前端生成数据同步。

## 约束
- 不改 web 真源、不改 agentStream/runtimePrompt 等行为敏感文件；适配层只重导出。
- 工作树另有 275 个 docs 删除（非本任务），一律不碰、不提交。
