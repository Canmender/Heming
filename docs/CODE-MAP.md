# 和鸣代码地图

> 用来回答“功能在哪里、改哪里、测试在哪里”。不是逐文件 API 手册；遇到具体实现仍以源码为准。

## 1. 顶层目录

| 路径 | 职责 | 是否提交 |
| --- | --- | --- |
| `packages/` | 主产品 TypeScript/Electron 包 | 是 |
| `services/agent-pipeline/` | Python 多智能体流水线 | 是 |
| `packages/infohub/` | Python 本地信息中枢 | 是 |
| `evals/` | 智能体确定性评测、夹具、基线 | 用例/基线是，报告否 |
| `scripts/` | 构建、发版、评测、设计审计、版本工具 | 是 |
| `deploy/` | nginx、systemd、裸机安装脚本 | 是 |
| `vendor/` | 内置第三方源码/构建输入 | 是（按来源） |
| `data/` | 本地服务端 SQLite 运行数据 | 否 |
| `docs/` | 文档 | 是 |
| `.github/workflows/` | CI 门禁 | 是 |
| `packages/desktop/runtime/` | 打包用 Python/MCP 运行时 | 否 |
| `packages/desktop/web-dist/`、`release/` | 可重建产物 | 否 |

## 2. 入口速查

| 入口 | 文件 | 说明 |
| --- | --- | --- |
| Web 启动 | `packages/web/src/main.tsx` | 主题、安全存储预热、React 挂载 |
| Web 根组件 | `packages/web/src/App.tsx` | 登录恢复、转场、V2Shell |
| 服务端启动 | `packages/server/src/index.ts` | SQLite、seed、HTTP、WS、优雅关闭 |
| REST 路由 | `packages/server/src/app.ts` | 账号、团队、会话、文件、E2E 等 |
| 2.0 REST 路由 | `packages/server/src/v2/routes.ts` | 好友、蓝图、雷达、约定、外部令牌/Webhook |
| WebSocket | `packages/server/src/ws.ts` | 首帧鉴权、消息广播、presence |
| 共享协议 | `packages/shared/src/index.ts` | 全部 schema/DTO 的公开 barrel |
| 桌面主进程 | `packages/desktop/main.js` | 窗口、托盘、协议、本地能力、更新、magpie |
| 桌面 preload | `packages/desktop/preload.js` | 渲染层可见的受控 API |
| CLI | `packages/cli/src/index.ts` | argv/env/stdout/stderr/SIGINT 与命令分发 |
| 智能体核心 | `packages/agent-core/src/index.ts` | web/CLI 共用的非 UI 核心 |
| 安装器 | `packages/setup/main.js` | 自绘安装流程与内层 NSIS 调用 |
| InfoHub | `packages/infohub/infohub/__main__.py` | Python CLI/UI 入口 |
| Agent Pipeline | `services/agent-pipeline/src/agent_pipeline/runner.py` | Python CLI/HTTP 服务入口 |

## 3. `packages/shared`

| 文件 | 责任 |
| --- | --- |
| `schemas.ts` | 旧版 REST/WS 核心 DTO、Zod 校验、团队/任务/文件/会话协议 |
| `agentProtocol.ts` | 本地 agent 事件协议：thread/turn/item、seq、审批请求、stream envelope |
| `v2.ts` | 2.0 冻结协议：画板节点/连线、好友、租约、约定、交付、外部 token |
| `moduleCatalog.ts` | 模块目录与安装信息 |
| `skillHub.ts` | 技能市场来源、技能详情、下载/注册状态 |
| `index.ts` | 统一导出入口 |

改协议时：先改这里，再改 server/web/cli 的消费端与测试。不要让 web/server 各自定义一份重复 DTO。

## 4. `packages/server`

| 文件/目录 | 责任 |
| --- | --- |
| `index.ts` | 启动、端口、数据库、seed、WS、关闭顺序 |
| `app.ts` | Express app 与所有 v1 REST 路由；错误 JSON 兜底 |
| `db.ts` | SQLite schema、幂等迁移、WAL/busy_timeout |
| `sqliteStore.ts` | 账号/会话/消息/文件/团队等持久化与业务查询 |
| `auth.ts` | 密码 hash、token 签发/校验、鉴权中间件 |
| `ws.ts` | `/api/ws` 首帧鉴权、用户/会话广播、在线状态 |
| `events.ts` | HTTP 写操作到 WS 广播的解耦总线 |
| `presence.ts` | 多 socket 在线计数 |
| `obs.ts` | 健康/指标与 token 保护 |
| `seed.ts` | 环境变量播种用户 |
| `teamCounts.ts` / `teamSignals.ts` / `teamUsage.ts` | 团队统计、动向、用量 |
| `skillHub.ts` | 技能市场服务端代理/缓存 |
| `zip.ts` / `textClip.ts` | 文件打包与文本裁剪 |
| `v2/routes.ts` | 2.0 协作 API 与 Webhook 入口 |
| `v2/store.ts` | `v2_*` 表、事务与持久化 |
| `v2/coordination.ts` | 纯函数协作内核（无 HTTP/SQLite） |

测试在源文件旁：`*.test.ts` 或 `scripts/test-each.mjs` 驱动的分文件测试。

## 5. `packages/web`

### 5.1 根与壳层

| 路径 | 责任 |
| --- | --- |
| `App.tsx` / `main.tsx` | 启动、登录恢复、转场、全局服务初始化 |
| `components/v2/V2Shell.tsx` | 当前 2.0 主壳：画桌 + 灵动岛 + 胶囊 + 四个浮窗；不再承载旧整页路由 |
| `components/v2/OverlayHost.tsx` | 全局浮层 |
| `components/layout/` | 页面容器、页签布局 |
| `components/login/` | 蓝图插线登录、服务健康探测、物理导线 |
| `components/island/` | 应用内灵动岛、指挥舱、卡片、展开/收起视图 |
| `components/capsule/` | 顶部/侧边智能体胶囊 |
| `components/blueprint/` | 画桌、通用卡片、连线层、卷宗、几何与测试夹具 |
| `components/a11y/` | 全局焦点样式 |
| `components/ui/` | Button、Dialog、Field、Menu、Switch、Tab 等基础件 |

### 5.2 组件目录（区分当前入口与保留实现）

当前 `App.tsx` 只挂载 `V2Shell`、`BlueprintDesk`、`DynamicIslandHost`、`AgentCapsuleBar`、`OverlayHost`、`V2Modals` 和 `RegistryInstallCard`。下表其余整页组件仍在源码/测试中，但当前未接入主路由；不要把“代码存在”误写成“用户可达”。

| 目录 | 责任 |
| --- | --- |
| `components/chat/` | 对话表面、消息、轨迹、上下文、编排条、附件预览（保留实现，当前未挂主路由） |
| `components/assistant/` | 会话侧栏、工作区对话框、标题 |
| `components/model/` | 模型来源、账号、额度、路由、运行、控制台、趋势（保留实现；当前模型入口走 `ModelGatewayModal`） |
| `components/knowledge/` | 知识库编辑器、文件树、搜索、反链、图谱、每日笔记、团队知识（保留实现；画桌可通过 overlay 打开 KnowledgePage） |
| `components/team/` | 团队任务板、计划、动向、日程（保留实现；当前团队入口主要走 `TeamAndFriendsModal`） |
| `components/settings/` | 主题、灵动岛、记忆等设置（当前设置入口走 `SettingsModal`） |
| `components/skills/` | 技能市场 |
| `components/mcp/` | 系统能力状态 |
| `components/progress/` | 长任务进度 |
| `components/ux/` | 空态、输入提示、引导、未绑定模型提示 |

### 5.3 `src/lib` 功能域

| 功能域 | 责任 |
| --- | --- |
| `agentRuntime` | 一轮/多轮智能体循环、流、恢复、目标、计划、子代理、自定义命令、运行状态 |
| `agentContext` | 预算、压缩、历史、上下文指标、缓存安全上下文 |
| `hitl` | 风险分类、审批策略、钩子、预览、审计、安全范围 |
| `fileEdit` | 文件读取/编辑/补丁、路径与根限制、差异、回滚、观察、工具 |
| `memory` | 记忆抽取、召回、写入、审查、导出、用量、Vault 记忆 |
| `skills` | 内置技能、渐进披露、路由、市场客户端、存储 |
| `mcp` | JSON-RPC、stdio/HTTP 客户端、发现、运行时、配置与预置 |
| `capability` | 内置/插件/团队能力注册与提供者 |
| `registry` | 模块/能力目录、安装预览与运行时 |
| `pipeline` | 外部流水线审批桥与客户端 |
| `rollout` | 交付证据、fork、日志、配对、遥测导出 |
| `tasks` | 任务 fork、重跑、模板与状态 |
| `progress` | 长任务进度模型与 hook |
| `promptCache` | 提示缓存指纹与断点检测 |
| `team` | 团队任务、摘要、共享、知识、信号、评审、日程、选择与提示 |
| `blueprint` | 画板派生、分组、个人看板、工作流智能体 |
| `island` | 岛适配器、状态调度、撤销、脉冲、桌面桥 |
| `vault` | Vault 读写、解析、搜索、图谱、模板、每日笔记、快速提问 |
| `wiki` | Wiki 索引、布局、查询与工具 |
| `knowledge`/`docs` | 文档解析与知识页辅助 |
| `charts` | 图表规格、渲染、导出、工具 |
| `export` | 会话/文件导出 |
| `webtools` | HTTP/搜索/JSON/计算/日期/编码/网络策略 |
| `shell` | 命令作业桥、限制、面板与监视 |
| `worktree` | Git worktree 桥 |
| `selfEdit` | 自我修改守卫、快照、合并、工具 |
| `todo` | 待办存储与工具 |
| `tone` | 去 AI 味检测与工具 |
| `markdown` | Markdown 块、高亮与缓存 |
| `format` | 日期时间与 token 格式化 |
| `settings` | provider 表单与设置注册表 |
| `palette` | 命令面板动作、页面、最近项、搜索 |
| `workspace` | 工作区分组与新建会话 |
| `spill` | 长工具结果落盘/取回 |
| `vision` | 图像历史 |
| `audio` | 界面音效 |
| `motion` | 弹簧与 FLIP morph |
| `a11y` | 焦点辅助 |
| `ui` | 页签与样式工具 |
| `localStore` | IndexedDB 封装 |
| `e2e` | E2E 加密信封缓存 |
| `infohub` | InfoHub 客户端与 store |
| `chat` | 会话搜索 |

### 5.4 Store 与样式

| 路径 | 责任 |
| --- | --- |
| `store/auth.ts` | token 恢复、登录/登出 |
| `store/chat.ts` | 会话与消息状态 |
| `store/blueprint.ts` | 画布节点、连线、选择、分组、个人/团队切换 |
| `store/island.ts` | 岛状态与动作 |
| `store/agentCapsule.ts` | 胶囊状态 |
| `store/hitl.ts` | 审批队列与策略 |
| `store/llm.ts` | 模型配置与连接 |
| `store/ui.ts` | 页面、浮层、命令面板 |
| `store/notifications.ts` | 通知中心 |
| `store/registry.ts` | 模块/注册表缓存 |
| `store/tokenUsage.ts` | token 用量 |
| `store/theme.ts` | 主题模式 |
| `store/workspace.ts` | 工作区/会话分组 |
| `styles/v2-*.css` | 2.0 壳、画桌、岛、登录、弹窗、令牌 |
| `styles/ui-*.css` | 布局、控件、动效基础件 |

## 6. `packages/agent-core`

| 目录/文件 | 责任 |
| --- | --- |
| `sessionLog.ts` | 加密会话日志 |
| `durableInbox.ts` | 持久收件箱 |
| `agentCoordination.ts` | 多 agent 协作 |
| `sandboxPolicy.ts` | 沙箱策略 |
| `ralphLoop.ts` | 长循环/自检循环 |
| `safeEditTransaction.ts` | 安全编辑事务 |
| `host.ts` | 宿主注入接口 |
| `fileEdit/` | 与 CLI/web 共用的文件编辑、路径、差异、限制 |
| `hitl/` | 风险分类、策略、执行闸门、工作区规则 |
| `context/` | token 预算与缓存安全上下文 |
| `security/` | 敏感信息识别与 LLM 脱敏 |
| `bridge/` | Node 文件、工具、shell 桥 |

边界：core 不得出现 `window`、React、Zustand；所有宿主差异通过参数/接口注入。

## 7. `packages/desktop`

| 模块 | 文件 | 责任 |
| --- | --- | --- |
| 主进程 | `main.js` | 生命周期、窗口、托盘、协议、IPC 注册、magpie |
| preload | `preload.js` | 暴露 `window.__heming_*` 受控 API |
| 协议/安全 | `app-protocol.js`, `secure-origins.js`, `csp-report.js` | `app://`/`widget://`、CSP、来源校验 |
| 数据根 | `data-root.js`, `app-config.js`, `app-defaults.json` | 安装目录数据根、迁移、默认 API/更新地址 |
| 本地文件 | `file-fs.js`, `path-guard.js`, `vault-fs.js`, `wiki-fs.js`, `chart-fs.js`, `export-fs.js` | 工作区文件、Vault、Wiki、图表、导出 |
| 命令/进程 | `shell-run.js`, `child-kill.js`, `mcp-stdio.js` | 命令执行、子进程回收、stdio MCP |
| 秘密/日志 | `secret-store.js`, `sessionlog-store.js`, `crash-log.js` | safeStorage、加密会话日志、崩溃日志 |
| magpie | `magpie-host.js`, `magpie-proxy.js`, `magpie-cli.js`, `magpie-domestic.js`, `bundled-runtime.js`, `local-runtime.js` | 本机模型网关与运行时 |
| 窗口/岛 | `island-window.js`, `island-bridge.js`, `island-preload.js`, `island.html`, `splash-*`, `quickAsk.js` | 灵动岛、开屏、快速提问 |
| 更新 | `auto-update.js`, `update-helper.js` | 更新检查、安装助手 |
| 模块/插件 | `module-*.js`, `plugin-*.js` | 模块下载/存储与历史插件包/窗口能力 |
| 测试 | `*.test.js`, `smoke/` | Node 单测与真实 Electron 冒烟 |

## 8. `packages/cli`

| 文件 | 责任 |
| --- | --- |
| `index.ts` | CLI 入口，仅做 I/O 和退出码 |
| `args.ts` / `config.ts` | 参数解析与模型配置 |
| `run.ts` / `hostRuntime.ts` | 智能体运行循环与宿主 |
| `tooling.ts` / `toolBridge.ts` / `shellBridge.ts` | 工具执行与桥 |
| `approvals.ts` | 终端审批 |
| `sessions.ts` / `rewind.ts` / `memory.ts` | 会话、回滚、长期记忆 |
| `commands.ts` / `projectRules.ts` / `workspaceRules.ts` | 自定义命令与规则 |
| `mcp.ts` / `mcpServe.ts` / `mcpClient.ts` / `mcpCatalog.ts` | MCP 服务端/客户端/目录 |
| `subagent.ts` / `teamBridge.ts` / `toolHooks.ts` | 子代理、团队提交、钩子 |
| `events.ts` / `stdin.ts` / `contextBudget.ts` | 事件流、stdin、上下文预算 |

## 9. `packages/setup`

| 路径 | 责任 |
| --- | --- |
| `main.js` / `preload.js` | 安装器 Electron 主进程与桥 |
| `lib/args.js` | 安装参数 |
| `lib/config.js` / `paths.js` | 配置与路径 |
| `lib/download.js` / `feed.js` / `installer.js` | 下载、更新源、内层安装器 |
| `lib/pipeline.js` / `capture.js` / `log.js` | 安装阶段、输出捕获、日志 |
| `lib/eta.js` / `dir-stats.js` / `format.js` | 进度、体积、格式化 |
| `renderer/` | 自绘安装界面 |

## 10. Python 与服务

| 路径 | 责任 |
| --- | --- |
| `packages/infohub/infohub/sync.py` | QQ/微信同步编排 |
| `.../store.py` | InfoHub SQLite、FTS5、同步状态 |
| `.../agenda.py` | 日程识别、去重、ICS |
| `.../kb.py` | Obsidian 归档、媒体与索引 |
| `.../voice.py` | 语音留存与转写 |
| `.../agent.py` / `digest.py` / `daily.py` | 流水线、简报、每日通知 |
| `.../llm.py` / `push.py` / `wecom_bot.py` | 模型、推送、企微机器人 |
| `.../sources/` | 微信、QQNT、QCE、媒体源 |
| `.../ui/` | PySide6 界面 |
| `services/agent-pipeline/src/agent_pipeline/` | 计划/执行/反思/评审/摘要与 HTTP 服务 |
| `services/agent-pipeline/prometheus/` | 指标配置 |

## 11. 测试与门禁

| 命令 | 覆盖 |
| --- | --- |
| `pnpm typecheck` | 先构建 workspace，再检查全部包 |
| `pnpm test` | 构建后跑全部 workspace 测试 |
| `pnpm --filter @heming/web test` | Web 组件/运行时/样式单测 |
| `pnpm --filter @heming/server test` | 服务端分文件测试 |
| `pnpm --filter @heming/desktop test` | 桌面 Node 测试 |
| `pnpm smoke:desktop` | 真 Electron + preload + IPC 冒烟 |
| `pnpm design:audit` | 视觉断点/CSP/对比度等审计 |
| `pnpm eval:agent` | 确定性智能体评测 |
| `pnpm docs:check` | 文档本地链接检查 |

## 12. 常见改动的第一落点

| 要改什么 | 先看哪里 |
| --- | --- |
| 新增 REST 字段 | `shared/src/*` → `server/src/app.ts` 或 `server/src/v2/routes.ts` → web 消费端 → 双端测试 |
| 新增画布手势/卡片 | `web/src/components/blueprint/` → `web/src/store/blueprint.ts` → `v2-blueprint.css` |
| 新增桌面能力 | `desktop/main.js` 注册 IPC → `desktop/preload.js` 白名单 → `web/src/types/heming.d.ts` → 实际使用方 |
| 新增智能体工具 | `web/src/lib/agentRuntime` / `agent-core` → HITL 分类/策略 → 工具面板与测试 |
| 新增模型能力 | `web/src/lib/agentRuntime` 或 `store/llm.ts` → `desktop/magpie-*` → 模型页/测试 |
| 新增团队能力 | `shared/src/v2.ts` → `server/src/v2/` → `web/src/lib/team` / `v2Api.ts` |
| 新增 InfoHub 能力 | `packages/infohub/infohub/` → README/配置 → Python 测试 |
| 新增发布步骤 | `scripts/release.mjs` / `deploy/` → `docs/OPERATIONS.md` |
