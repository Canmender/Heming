# 和鸣（Heming）交接文档

> **维护规则**：本文件只记录**当前现状、架构红线、工作约定与下一步**。逐轮变更流水只写 [CHANGELOG.md](../CHANGELOG.md)，**禁止往本文顶部堆叠历史小节**；历史规格与旧审计均保留在 Git 提交历史中。
> **当前版本**：`d.416.4.199.15`（2026-11-25）

---

## 1. 项目定位与架构红线

**和鸣（Heming）**：原生电脑端（Electron）智能体应用平台 = 云端服务器（团队名册 + 团队动向摘要）+ 桌面/网页客户端。定位为个人智能体工作台与全站团队协作视图。

不可违背的架构红线：
1. **智能体本地驱动**：系统提示词、本机 LLM Key/网关（magpie）直连供应商、文件读写与命令执行均在本机完成；个人数据（Key、记忆、知识库、本地文件、备份）**不出设备**。
2. **E2E 绝不降级明文**：智能体消息与附件走端到端加密（服务端只见信封）；无安全上下文时**拒绝发送，绝不降级明文**。
3. **团队动向仅白名单摘要**：只上传任务标题/状态与日程摘要；对话正文、提示词、工具参数、任务结果、智能体轨迹与附件一律不出本机。团队页只列真实成员，智能体不是团队成员。
4. **无人类 IM**：人类私聊、群聊与语音/视频通话已自 `d.54` 起全面移除，仅保留唯一内置智能体「和鸣」。
5. **Editorial Ink 3.0 视觉红线**：暖纸/端砚双主题体系（`--ground-*` / `--subtle-2/3/4`），品牌色锁定朱砂（`#a63d2e` / `#e0785f`），严禁纯白 `#ffffff`（尤其 `splash.html`）与紫色系回流。

---

## 2. 当前状态

| 项 | 状态 |
|---|---|
| 当前版本 | `d.416.4.199.15`（2026-11-25） |
| 里程碑基线 | 四路并行施工合流完成：Editorial Ink 3.0 与灵动岛、一问一答主画布与 3 核心面融合、后台静默引擎与安全事务、开屏恢复 6.25s 全长度时间轴 |
| 工程构成 | 8 个 workspace 包：`agent-core`、`cli`、`desktop`、`infohub`、`server`、`setup`、`shared`、`web` |
| 门禁实况 | 全仓 `pnpm typecheck` 8 工程全绿；Web 546 文件 / 7998 测试全绿；Desktop `node --test` 与 `verify_handoff.js` 全绿 |

---

## 3. 仓库结构与关键文件

- `packages/agent-core/`：跨端共享的智能体内核（bridge、context、fileEdit、hitl、security、safeEditTransaction）。
- `packages/web/`：React + Vite 渲染层主应用（主画布 `components/chat/`、模型页 `components/model/`、知识库 `components/knowledge/`、团队 `components/team/`、运行时 `lib/agentStream.ts` 等）。
- `packages/desktop/`：Electron 主进程与本地桥（`main.js`、`file-fs.js`、`vault-fs.js`、`plugin-host.js`、`shell-run.js`、`splash*`）。
- `packages/server/`：云端服务（`app.ts`、`sqliteStore.ts`、`ws.ts`、名册/动向/文件库/E2E 信封）。
- `packages/cli/`：命令行与 MCP 服务入口（`heming run`、`heming mcp serve`、`heming rewind`）。
- `packages/shared/`：前后端共享 Zod Schema 与协议常量（`schemas.ts`）。
- `packages/setup/`：自绘 Electron 安装器外壳与 NSIS 封装。
- `packages/infohub/`：PySide6 本地信息中枢边车（QQ/微信归档与议程）。
- `plugin-kit/`：插件标准、示例、脚手架与第一方插件源码（`plugins/`）。
- `evals/` & `splash-pipa-workbench/`：智能体离线/真实模型评测框架与开屏动画工作台。
- `scripts/`：版本管理、发版（`release.mjs`）、编码检查（`check-source-encoding.mjs`）、运行时设计审计（`design-audit.mjs`）等。
- `docs/`：精简后的 14 份核心文档，总览见 [INDEX.md](INDEX.md)。

---

## 4. 工作方式与发版约定

1. **5 段版本号**：`d.特性.破坏性.修订.构建`，每次修改/修复均需通过 `node scripts/bump-version.mjs` 递增，详见 [VERSION-MANAGEMENT.md](VERSION-MANAGEMENT.md)。
2. **发布说明同步**：用户版说明写入 [RELEASE-NOTES.md](RELEASE-NOTES.md)，构建前由 `scripts/build-changelog.mjs` 生成前端变更日志。
3. **部署与更新**：裸机部署与自动更新源约定见 [deploy.md](deploy.md)，自动化发版入口为 `node scripts/release.mjs`。
4. **发版前门禁**：必须依次通过全仓 `pnpm typecheck`、`pnpm test`、`pnpm smoke:desktop` 与 `pnpm design:audit`。

---

## 5. 下一步优化方向

1. **P0 — 超大单体与巨型 Hook 拆分**：拆分 `ChatPageRuntime.tsx`（7,742 行 / 248 hooks）、`useModelPage.ts`（1,898 行 / 122 hooks）与 `index.css`（4,062 行）。
2. **P0 — 完成 `@heming/agent-core` 下沉与 CLI 依赖解耦**：第一批已把 57 处 web 相对导入与 desktop 直引收敛到 `packages/cli/src/hostRuntime.ts`，并加 `dependencyBoundary.test.ts` 守卫；剩余工作是把 `agentStream.ts` / `llmClient.ts` / `runtimePrompt.ts` 等运行时真源逐批下沉 core，届时适配层相应缩小。
3. **P1 — 服务端与桌面端大文件模块化**：拆分 `sqliteStore.ts`（3,370 行）、`app.ts`（2,511 行）、`file-fs.js`（2,464 行）、`main.js`（2,369 行）、`plugin-host.js`（2,315 行）、`plugins/store.ts`（2,798 行）、`e2eSession.ts`（2,365 行）。
4. **P1 — 清理退役页面与类型债**：清理 `App.tsx` 中已退役的 `HomePage` 懒加载与路由残留；收敛 `MarkdownMessage.tsx` 的 15 处 `any`。
5. **P2 — 仓库卫生与变更日志归档**：清理根目录临时日志与工作目录（`.tmp-*.log`、`chatpage-test*.log`、`.tmp-pipeline-live-*` 等）并完善 `.gitignore`；将 1.72 MB 的 `CHANGELOG.md` 早期版本归档。

---

## 6. 已知技术债与风险

- **巨型文件集中度高**：Web、Server、Desktop 头部 10 个文件合计接近 3 万行源码，影响编译增量速度与多 Agent 并行修改边界。
- **CLI 跨包反向依赖**：`packages/cli` 尚未完全切换至 `@heming/agent-core`，存在跨包编译与边界漂移风险。
- **局部类型松散**：`MarkdownMessage.tsx` 存在 15 处 `any` 类型断言。
- **Windows 下 Server 测试 Worker 偶发崩溃**：`packages/server` 在 Windows 并发跑测时偶发原生退出码 `0xC0000409`，当前由 `scripts/test-each.mjs` 逐文件独立进程 + 有界重试兜底。
- **`CHANGELOG.md` 体积膨胀**：当前已达 1.72 MB（18,794 行），解析与全文检索开销持续上升。

---

## 7. 快速上手与门禁命令

```powershell
# 版本与变更日志
node scripts/version.mjs
node scripts/build-changelog.mjs

# 类型检查、构建与全量测试
pnpm typecheck
pnpm test
pnpm --filter @heming/web test

# 本地开发
pnpm --filter @heming/server dev
pnpm --filter @heming/web dev
$env:HEMING_DEV_URL="http://localhost:5173"; pnpm --filter @heming/desktop dev

# 桌面端冒烟、打包与设计门禁
pnpm smoke:desktop
pnpm dist:desktop
pnpm design:audit

# 智能体评测（CI 夜间评测需在 GitHub Secrets 配置 HEMING_EVAL_API_KEY）
pnpm eval:agent
pnpm eval:bench
```
