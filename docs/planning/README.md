# 和鸣（Heming）项目调研、发展规划与改进需求总览

> **调研基线**：版本 `d.413.4.198.14` · Git Commit `20ea72d1`（`main`） · 调研日期 `2026-11-22`  
> **基准声明**：本套规划与需求文档中的所有代码路径、符号名、行号、磁盘体积与测试基线均基于 `d:\Heming` 源码与构建产物的实地查验及外部竞品实证。

---

## 一、文档架构导航表

| 文档名称 | 核心定位 | 覆盖范围 | 主要适用角色 |
|---|---|---|---|
| **[README.md](./README.md)**（本文件） | 调研基线说明、三大方向一页纸总览与快速操作入口 | 总览与导读 | 全体成员、项目负责人、刚接手的智能体 |
| **[01-architecture-and-performance.md](./01-architecture-and-performance.md)** | 全仓模块拓扑、磁盘/前端包体详测、6 大热路径性能瓶颈与轻量化/高性能改进方案 | **R1**（代码能力、架构、轻量化与性能） | 架构师、性能与打包优化研发智能体 |
| **[02-features-ux-and-market-benchmark.md](./02-features-ux-and-market-benchmark.md)** | 12 类核实功能/UX 缺陷、8 款市面主流智能体实证调研与 10 维差距矩阵 | **R2**（功能缺陷、竞品对标与用户体验） | 产品负责人、体验交互研发智能体 |
| **[03-ui-visual-design-audit.md](./03-ui-visual-design-audit.md)** | UI/视觉资产盘点、P0 暗色/视口崩溃缺陷、P1 窄窗布局与 P2 跨包品牌美学统一方案 | **R3**（UI 设计、无障碍与美术视觉） | UI/视觉设计师、前端样式与桌面壳智能体 |
| **[04-roadmap-and-requirements.md](./04-roadmap-and-requirements.md)** | Phase 0–3 演进路线图 + `REQ-001` 至 `REQ-026` 完整可执行需求规格（含依据、规范与验收标准） | **R4**（发展规划与可执行改进需求） | 研发统筹、QA 审校者、所有下游执行智能体 |
| **[05-agent-prompts-and-handoff-guide.md](./05-agent-prompts-and-handoff-guide.md)** | `Prompt A` ~ `Prompt F` 自包含工程提示词包 + 阶段门禁、验证命令与 4 项人工决策拍板指南 | **R4**（智能体派发提示词与用户操作手册） | **项目推进操作人（直接复制派发智能体）** |

---

## 二、三大调研核心结论一页纸总览

### 1. R1：代码能力、架构与轻量化/性能评估
- **工程底盘扎实**：拥有严格的 TypeScript、Electron 沙箱与 `TRUSTED_CHANNELS` fail-closed 白名单、独立 `widget://` origin、E2E `hasSubtle()` 防降级、CLI/Web 同源 Agent 编排核（复用率高）及完整的确定性 Eval（`pnpm eval:agent`）与真机冒烟（`pnpm smoke:desktop`）。
- **包体轻量化空间巨大**：桌面安装包实测 **263.44 MB**（解压 **854.40 MB**），主要被五套并行运行时推高——`runtime/python` 338.41 MB（含重型浏览器驱动 `playwright` 104.76 MB + `patchright` 17.21 MB、`numpy` 39.81 MB、`pip`、`posthog`；注：`bundled-runtime.js` 已对两者共用的 `89.2 MB node.exe` 去重）+ `magpie-bun.exe` 82.11 MB（仅跑 6 个 <1MB 的 `.mjs` 插件）+ `magpie-core.exe` 69.34 MB + `uv/uvx` 49.05 MB；前端产物 **14.94 MB** 中 `SettingsPage` 因静态引入近 2 万行变更日志膨胀至 **2,087.1 KB（~2.04 MiB / 2.09 MB）**，KaTeX 冗余 `.ttf/.woff` 占 **797.6 KB**。通过复用内置 Node、按需拉取工具链与日志拆包，目标将安装包压至 **≤150 MB**、解压 **≤450 MB**。
- **热路径延迟瓶颈明确**：① 流式输出逐 token 触发 `loadIdentity`（3 次 `importKey`）+ DPAPI `flushChains()` IPC 落盘；② 每次发信前无条件全量拉取会话历史（服务端未暴露 `limit`）并阻塞等待 2 个无缓存团队 HTTP 接口；③ 7,530 行的 `ChatPage.tsx` 未做 `MessageRow` `React.memo` 隔离，打字即触发全列表重渲染与 `O(N²)` `planRegenerate`；④ 40+ 键挤占 5MB `localStorage` 且 Electron 永久关闭 `backgroundThrottling: false` 并锁定 4.5s 开屏时间轴。

### 2. R2：功能缺陷与市面主流智能体差距
- **和鸣真实护城河**：在 **HITL 三级安全域与目录前缀记住**、**文件写盘备份与 `/rewind`**、**运行中 `steerQueues` 插话**、**并发子代理与 DAG 工作流**、**动态上下文预算与 `ContextView` / `TrajectoryView` 可观测性** 上，已处于同类桌面智能体第一梯队。
- **高差距短板与产品断层**：
  1. **首跑闭环断裂**：强制服务端账号登录且禁止注册（`LoginPage.tsx:8, 140`），登录后落入空 `AssistantPage` 挡住输入框，三步引导卡藏在侧栏不可直达的 `HomePage` 且文案仍指向已删的「智能体/任务」页；
  2. **长期记忆「黑盒化」与容量危机**：记忆管理 UI 被删导致用户无法纠偏错误记忆，且三层记忆与 `/rewind` 检查点受限 5MB `localStorage` 易静默丢数；
  3. **长循环与交互标准件缺失**：`agentStream.ts:1448` 无限 `for (round=0;;)` 缺连续报错熔断（导致 `<RoundLimitHint>` 变死代码）；对比 Claude Artifacts / Cursor / Windsurf / Cherry Studio，缺失 **侧栏交互式 Artifacts/Live Preview**、**`@文件` 内联自动补全**、**用户消息编辑与对话分叉（Branching）**、**本地向量 RAG** 与 **全局随手问热键浮窗**。

### 3. R3：UI 设计与美术视觉现状评估
- **工程化守卫到位但存在 4 类 P0 破坏性缺陷**：虽已有 `designScales.test.ts` 与 `design-audit.mjs`，但静态/首屏门禁未覆盖动态弹层、高亮引擎与类名拼写，导致：
  1. `NotificationCenter` 浮层仍用旧左下角定位（`bottom-0 left-full`），点击顶栏铃铛后直接飞出视口右上角；
  2. 暗色模式下 Shiki（写死 `github-light`）、CodeMirror（亮色 `defaultHighlightStyle`）、7 处 `bg-ink/bg-danger/avatar + text-white`、桌面原生 `title-bar.js` 与 `splash.html` 均出现严重对比度崩塌或闪白（低至 1.2:1–2.3:1）；
  3. 全仓存在无效类名 `bg-subtle-1`、`text-heming-accent` 与无效 CSS 变量 `--heming-warn`/`--heming-line-soft`，且 `TextAreaField` 被 `.ui-input` 的 `h-8` 压扁为单行；
  4. 缺少鼠标回「主页」入口、1024px 视口下「知识库」四栏挤压至 ~244px 编辑器宽、且 `WikiGraphView` 残留被禁的 `#8b5cf6` AI 紫。
- **跨包品牌美学升级方向**：`packages/setup` 安装器具备极高水准的「纸面 `#f5f2ea` + 墨线 + 朱砂印 `#a63d2e` + 宋体」东方编辑部气质，而 Web 主端退化为冷白灰、`infohub` GUI 停留在 `#2f6fed` SaaS 蓝。建议通过 **「和鸣暖纸朱砂编辑部美学」** 打通三端视觉 DNA，并对 `PluginsPage` / `SettingsPage` 实施 De-boxing 降框与宽屏双栏重构。

---

## 三、用户后续操作快速入口

### 推荐阅读顺序
1. **快速了解全貌**：阅读本总览（3 分钟）→ 浏览 [04-roadmap-and-requirements.md](./04-roadmap-and-requirements.md) 第 1 节的四阶段规划表；
2. **深入了解技术与体验细节**：按需查阅 [01 架构与性能](./01-architecture-and-performance.md)、[02 功能与竞品](./02-features-ux-and-market-benchmark.md)、[03 UI 与视觉审计](./03-ui-visual-design-audit.md)；
3. **直接派发智能体落地改进**：打开 **[05-agent-prompts-and-handoff-guide.md](./05-agent-prompts-and-handoff-guide.md)**，按推荐顺序复制 `Prompt A` → `Prompt B` → `Prompt C` / `Prompt D` → `Prompt E` → `Prompt F` 分批交给下游研发智能体执行，每批结束后对照「用户后续操作手册」跑通对应门禁命令即可验收。
