# 和鸣系统架构

> 本文描述**当前工作区可运行的代码**。具体文件位置见 [CODE-MAP](CODE-MAP.md)，接口与数据细节见 [DATA-AND-API](DATA-AND-API.md)。

## 1. 一句话架构

和鸣是一个以 **Electron 桌面壳 + React 渲染层** 为交互主体、以 **本地智能体运行时 + 受控本地工具** 为执行能力、以 **Node/Express/WebSocket/SQLite 服务端** 为账号与团队协作平面的桌面智能体平台。

```text
┌──────────────────────────── Electron 桌面进程 ────────────────────────────┐
│ main.js: 窗口 / 托盘 / 灵动岛 / 协议 / 自动更新 / 本地桥                       │
│        │ preload.js: 受限 IPC 门面（文件、密钥、命令、MCP、知识库、岛）       │
│        ▼                                                                  │
│ ┌──────────────────────── React 渲染进程（packages/web）────────────────┐ │
│ │ 当前入口：App / V2Shell / BlueprintDesk / 灵动岛 / 四个浮窗             │ │
│ │ 旧整页：对话、模型、知识库、团队等仍在源码中，但未挂到当前 App 路由       │ │
│ │                                                                       │ │
│ │ 智能体运行时：会话循环 / 上下文 / 工具 / HITL / 记忆 / 子代理 / 轨迹      │ │
│ │ 本地能力：文件编辑 / 命令 / MCP / Vault / Wiki / 图表 / 任务 / 检查点     │ │
│ └───────────────────────────────┬───────────────────────────────────────┘ │
└─────────────────────────────────┼─────────────────────────────────────────┘
                                  │ HTTP + WebSocket
                                  ▼
┌──────────────────────────── Node 服务端（packages/server）────────────────┐
│ Express REST / WebSocket Hub / Presence / Metrics                         │
│ 账号会话 / 助手会话 / 文件 / 团队 / 任务 / 知识库 / 2.0 协作协议            │
│ SQLite（node:sqlite，WAL）                                                 │
└───────────────────────────────┬───────────────────────────────────────────┘
                                  │ 本机进程（可选）
                                  ▼
┌────────────── OpenAI 兼容 API / Python 服务 / 外置 MCP ────────────────────┐
│ 模型：用户自填 API；agent-pipeline / infohub：Python 独立能力               │
└───────────────────────────────────────────────────────────────────────────┘
```

## 2. 进程与部署形态

| 形态 | 组成 | 说明 |
| --- | --- | --- |
| 浏览器开发 | `@heming/web` + `@heming/server` | Vite 将 `/api` 代理到 8787；适合快速改 UI/API |
| 桌面开发 | Vite + `@heming/desktop` + 可选服务端 | Electron 加载 Vite 页面；本地能力由 preload/IPC 提供 |
| 桌面安装版 | Electron + 内嵌 web 产物 + 本地运行时 | 页面走 `app://heming`；服务端仍可指向自建/云端地址 |
| 云端服务 | `packages/server/dist` + 反向代理 | 账号、会话、团队、团队看板和 2.0 协作数据 |
| 独立 Python 能力 | `packages/infohub` / `services/agent-pipeline` | 不被 pnpm workspace 编译；各自有 Python 运行方式 |

## 3. 包依赖方向

```text
shared  ←  server
   ↑       ↑
   │       └── web ──→ agent-core
   │              ↑
   └── agent-core ┘
          ↑
         cli

desktop 只通过 preload / HTTP / WS 使用上述能力，不反向依赖业务 UI 内部实现。
setup 是独立 Electron 安装器，不依赖主应用包。
```

约定：

- `@heming/shared` 只放可序列化协议、DTO 和 Zod schema，不放业务实现。
- `@heming/agent-core` 零 React / DOM / Zustand 依赖，供 web 与 CLI 共用。
- `@heming/server` 不依赖 web/desktop；服务端只信 shared schema 与 SQLite store。
- `@heming/web` 负责产品交互与智能体编排；浏览器环境不直接使用 Node 内置模块。
- `@heming/desktop` 负责系统权限边界，不承载业务规则；敏感能力必须经 preload 白名单 IPC。

## 4. 关键运行链路

### 4.1 启动与登录

1. `packages/web/src/main.tsx` 在渲染前读取主题，并以 300ms 上限预热安全存储。
2. `App.tsx` 恢复 token；无 token 显示登录页，有 token 但网络失败显示重连面板。
3. 登录成功后只挂载 `V2Shell + BlueprintDesk`；登录层执行 680ms（减少动效时 160ms）转场后卸载。
4. `V2Shell` 内可见入口只有画桌、顶部灵动岛、智能体胶囊和按需浮窗；团队、API 设置、设置、开放平台由 `V2Modals` 提供。
5. 桌面端启动时由 `main.js` 建立数据根、协议处理、窗口、托盘、灵动岛和自动更新；页面加载完成后才能使用本地桥。

### 4.2 智能体对话

1. 用户在 `ConversationSurface` 输入消息；会话、模型、工具与审批状态分别由 Zustand store 管理。
2. `lib/agentRuntime` 组织本轮上下文、系统提示、工具列表、历史与预算。
3. 模型请求直接发往用户配置的 OpenAI 兼容 API；流式事件进入本地 agent 协议。
4. 工具调用先经过 HITL 策略与执行闸门，再交由文件、命令、MCP 或网页能力执行。
5. 工具结果回灌模型；最终回答与关键会话记录落库。工具轨迹、进度和差异作为可恢复事件呈现。
6. 云端只保存会话消息和必要数据；模型密钥、MCP 请求头、E2E 身份等由桌面安全存储保护。

### 4.3 个人画桌与团队协作

- **个人画板**：清单与快照保存在本机 `localStorage`，键按用户隔离；旧 `local-desk` 会迁入 `personal-default`。
- **团队画板**：节点、连线、快照、雷达租约、约定、交付与外部令牌由服务端 `v2_*` 表持久化。
- **画布交互**：`BlueprintDesk` 负责框选、平移、建卡、拖拽、吸附、分组；`store/blueprint.ts` 负责状态与持久化。
- **协作内核**：`server/src/v2/coordination.ts` 是纯函数，负责成环检测、引脚兼容、解锁、负荷、撞车、催办冷却和约定状态机。
- **跨板传递**：复制/移动卡片时剥离目标画板不存在的分组与外部连线，避免悬空关系。

### 4.4 灵动岛与桌面常驻

1. 主进程 `island-window.js` 创建置顶透明岛窗，`island-bridge.js` 同步主窗焦点、活动与快照。
2. 主窗关闭时，有托盘则隐藏到后台；无托盘仍保留原退出兜底。
3. 灵动岛可处于 `auto / always / off`；静息态默认展示当前个人看板与待命信息。
4. 岛与主窗通过受限 IPC 交换动作；浏览器端没有桌面桥时保持 no-op。

### 4.5 知识库与信息中枢

- **Wiki/Vault**：桌面主进程管理真实 Markdown 文件与目录监听，web 负责解析、搜索、图谱和编辑体验。
- **InfoHub**：独立 Python 程序采集本机 QQ/微信数据，生成日程、简报与 Obsidian 归档；桌面通过桥启动/调用。
- **agent-pipeline**：独立 Python 服务，负责 Plan → Execute → Reflect → Critic → Summarize 与对抗迭代；默认不随主应用启动。

## 5. 数据归属

| 数据 | 所有者 | 位置 |
| --- | --- | --- |
| 账号、token 摘要、会话、消息、团队、任务、团队知识库 | 服务端 | `HEMING_DB_PATH` 指向的 SQLite |
| 团队 2.0 蓝图/约定/租约/交付 | 服务端 | 同一 SQLite 的 `v2_*` 表 |
| 个人画板、个人偏好、智能体设置、记忆索引 | 渲染层 | `localStorage` / IndexedDB（设备本地） |
| 模型 Key、MCP headers、E2E 身份 | 桌面安全存储 | Electron `safeStorage` 加密后的本机数据 |
| Wiki/Vault 文档、会话日志、导出、图表 | 桌面用户数据根 | 安装目录 `data/` 或 `HEMING_DATA_ROOT` |
| InfoHub 归档、日程、简报 | InfoHub | `packages/infohub/data/` 或配置目录 |
| 构建产物、运行时、安装包 | 构建机 | `dist/`、`web-dist/`、`release/`、`runtime/` |

## 6. 安全边界

- **服务端**：默认只监听 `127.0.0.1`；生产由 nginx 终止外部流量。REST 错误统一 JSON；WebSocket 必须首帧鉴权。
- **桌面**：页面使用 `app://` 安全协议；IPC 通过 `secure-origins.js` 校验发送方来源；危险 IPC 不走任意字符串通道。
- **文件与命令**：工作区根外写入、删除/改名、危险命令与 MCP 工具均受 HITL 和执行策略约束。
- **网络**：网页抓取限制内网/本机地址；外部模型地址需要显式配置；CSP 在桌面和 nginx 两侧分别设置。
- **秘密**：token 只存摘要；模型 Key、MCP 请求头与 E2E 身份使用 Electron safeStorage 加密。

## 7. 当前边界与技术债

- `packages/desktop` 仍保留部分历史插件/Widget 传输代码；`scripts/build-pet-widget.mjs` 也标注为历史遗留，不参与当前 workspace/CI/发布。
- `packages/web/src/components` 中仍有聊天、模型、知识库、团队等旧整页组件和对应测试；当前 `App.tsx` 不挂载它们。新增入口前应先确认是恢复旧页面，还是把能力收进画桌/浮窗。
- 个人画板是设备本地数据，换设备不会自动同步；团队画板才走服务端。
- 浏览器模式只能使用服务端与浏览器可用的能力；模型配置、文件桥、命令执行等桌面能力需要安装桌面版。
- 桌面安装包未签名时，Windows 可能显示安全提示；正式分发需补签名与更新密钥。
- 构建产物和运行时目录体积大，不能提交；发布前以 `pnpm typecheck`、测试、`docs:check` 和桌面冒烟为准。

## 8. 继续阅读

- 文件级地图：[CODE-MAP](CODE-MAP.md)
- 数据、HTTP、WS、IPC：[DATA-AND-API](DATA-AND-API.md)
- 开发与门禁：[DEVELOPMENT](DEVELOPMENT.md)
- 部署与排障：[OPERATIONS](OPERATIONS.md)
