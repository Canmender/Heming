# 发现与决策

## 需求
- 用户目标（2026-11-24）：按 `D:\Heming\docs\levelup\01-agent-upgrade-plan.md` 从 P0 起推进 P0→P1→P2 全部阶段实施，每项带可验证测试/评测门禁，遵守六条架构红线。用户明确选择「从 P0 起推进全部阶段」（允许改业务源码）。

## 研究发现
- **P0-A Cache-Safe**：system 拼装链 `ChatPageRuntime.tsx:3107 buildSystemPrompt` → `:3270 buildRuntimeSection` → `context.ts:275 buildAgentContext` → `agentStream.ts:1093` prompt → `:1271` unshift system；d.350 已取消工具结果截断，故 spill 必须 flag 化（默认关、生产开）才能不破坏既有「超长结果原样」断言。
- **P0-B CAS**：写盘链 `fileEdit/tools.ts buildFileToolBridge → execute → runPatch/runRead；toolOps.ts runWrite/runEdit`。`FileFsBridge.read` 不返回 mtime/hash，故观测账本放在渲染层 `observations.ts`（进程内 Map，FNV-1a hash），只认 `file_read` 为观测，写盘成功登记新观测。
- **P0-C ExecPolicy**：工作区 glob `echo ok*` 会放过 `echo ok && rm -rf /`；Web 闸门 `gate.ts`、CLI 闸门 `tooling.ts`、evals 闸门 `runner/gate.ts` 三处都要接。full 档 dangerAuto 会放行 danger，硬保护必须落在 ExecPolicy 里而非只靠 policy。
- **P0-D Worktree**：Desktop 主进程已实现六方法（`file-fs.js:1750/1814/1848/1878/1957` + `preload.js:683-701`），web 侧此前零接入。diff 上限 4MB/20 文件，`truncated===true` 时补丁不完整，必须拒绝 merge。evals 夹具的 `shell:true`/`allow_danger:true` 必须写在用例顶层，放 `setup` 下会判 danger 拒绝。
- **P1/P2 纯逻辑底座**：`agentProtocol.ts`（Thread/Turn/Item + zod）只在本地事件链使用，云端 WS 仍只有密文信封；`@heming/agent-core` 提供 SessionLog（可插拔 codec、AAD=threadId+seq、崩溃 Repair）、Durable Inbox（steer/followup 双车道）、ActivationPool（6 槽/maxDepth 2）、sandboxPolicy（无 provider 绝不裸奔）、Ralph 有界 RoundReport。34 用例全绿。
- **P1 生产接线**：Cache-Safe 的 `<heming-context-update>` 会随每轮动态段变化，因此旧 ChatPage 测试对 system[0] 的断言必须改成「system + 所有 user 行」合并视图；skill_load 正文与局部 AGENTS.md 也走这个动态段，绝不进 system。SessionLog 桌面桥用 node:crypto/AES-GCM 只写密文 JSONL 到 userData/sessions，renderer 无密钥；`main.test.js` 用源码正则核对 IPC 通道，新增通道必须同时改 main.js/preload.js。`onTurnItem` 最终只在 `settle()` 发一次 agentMessage——在 no-tools 分支用 roundText 发会漏（d.362 路径不进那个分支）。
- **P2 安全**：Guardian 无模型/抛错/空理由/连续 3 次拒绝一律 ask；ExecPolicy 的 ask 不是批准，full 档 dangerAuto 必须被敏感路径硬保护压住。RolloutItem v7 只加标量遥测；脱敏导出绝不携带正文/参数/路径用户名。

## 技术决策
| 决策 | 理由 |
|------|------|
| 按 P0→P1→P2 顺序实施全部阶段 | 用户 2026-11-24 明确选择 |
| 规划文件放 `docs/levelup/implementation/` | 与三份设计文档同目录，不污染业务源码 |
| `<heming-context-update>` 附到最新 user 行尾，不独立成 system 消息 | 保持模型消息角色配对合法，system 前缀跨轮逐字节稳定（KV Cache 友好） |
| spill/pruner 与 CAS 均 flag 化（默认关、生产开） | 不破坏既有 d.350「超长结果原样」与历史单测行为 |
| CAS 只认 `file_read` 为观测，写工具内部「先读一眼」不算 | 否则门禁会被工具自己伪造的观测绕过 |
| ExecPolicy 按 shell 原子段拆解取最严；ask 不是批准 | 复合命令可绕过 glob 前缀匹配；full 档 dangerAuto 必须被硬保护覆盖 |
| Worktree 分支/路径/patch 一律主进程生成，渲染层只做探测与开关 | 最小侵入，浏览器端绝不造假桥；diff truncated 时拒绝合并 |
| 不修改 `evals/baselines/` | 文档 7.6：baselines 由人工复核冻结，新增用例无需重冻 |

## 遇到的问题
| 问题 | 解决方案 |
|------|---------|
| Hindsight `list_knowledge_pages` 返回 401 API key required | 本机未配置 token；不依赖记忆，从代码与文档取证 |
| `pwsh` workdir 指向未创建目录导致 ENOENT | 先在已存在目录建目录再以新目录为 workdir |
| matchLevel4 首测误断言三级为 null（第 4 级也会命中单窗口） | 删除该断言，只测第 4 级命中与原文保留 |
| `gate.test.ts` 报 `ReferenceError: policy is not defined` | 两个新用例各自 new FakeStorage + HitlPolicyStore |
| cas-001 fixture 已存在未读，file_write 被 CAS 拒 | 脚本先 `file_read` 再写，未读目标改到另一个 fixture 文件 |
| execpolicy-001 `shell:true`/`allow_danger:true` 放 setup 下被拒 | 移到用例顶层 |

## 资源
- 设计文档：`D:\Heming\docs\levelup\01-agent-upgrade-plan.md`（377 行）、`README.md`
- 实施计划：`D:\Heming\docs\levelup\implementation\task_plan.md`
- 测试命令：`pnpm --filter @heming/web exec vitest run <相对路径>`；eval `pnpm eval:agent -- --filter cas-001`
