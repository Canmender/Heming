# 和鸣文档导航

> 本文是文档总入口。**代码是事实源**；当文档与代码不一致时，以当前工作区代码和 `packages/shared` 中的 schema 为准，并顺手修正文档。

## 先读什么

| 目标 | 阅读顺序 | 预计时间 |
| --- | --- | --- |
| 第一次接触项目 | [README](../README.md) → 本文 → [ARCHITECTURE](ARCHITECTURE.md) | 15 分钟 |
| 准备改代码 | [CODE-MAP](CODE-MAP.md) → [DEVELOPMENT](DEVELOPMENT.md) → 对应包 README | 30 分钟 |
| 排查接口/数据问题 | [DATA-AND-API](DATA-AND-API.md) → 对应源码与测试 | 20 分钟 |
| 打包、部署、回滚 | [OPERATIONS](OPERATIONS.md) → [DEVELOPMENT](DEVELOPMENT.md#版本与发布) | 15 分钟 |
| 理解 2.0 产品设计 | [v2-minimal-refactor/README](v2-minimal-refactor/README.md) | 30 分钟 |

## 稳定文档（现状）

| 文档 | 回答的问题 |
| --- | --- |
| [ARCHITECTURE](ARCHITECTURE.md) | 系统由哪些进程/包组成？启动、登录、对话、协作、桌面常驻怎么流转？ |
| [CODE-MAP](CODE-MAP.md) | 每块代码在哪里？各目录负责什么？改一个功能应该先看哪些文件？ |
| [DEVELOPMENT](DEVELOPMENT.md) | 如何安装、启动、测试、加接口、做 schema 迁移、发版？ |
| [DATA-AND-API](DATA-AND-API.md) | 数据存哪、谁拥有、HTTP/WS/IPC 边界是什么？ |
| [OPERATIONS](OPERATIONS.md) | 环境变量、桌面打包、服务部署、更新、备份与排障怎么做？ |

## 包级入口

| 包/服务 | README | 主要职责 |
| --- | --- | --- |
| `packages/shared` | [README](../packages/shared/README.md) | 协议、DTO、Zod schema |
| `packages/server` | [README](../packages/server/README.md) | REST + WebSocket + SQLite |
| `packages/web` | [README](../packages/web/README.md) | React 界面、画桌、智能体运行时 |
| `packages/desktop` | [README](../packages/desktop/README.md) | Electron 主进程、本地能力、灵动岛、自动更新 |
| `packages/agent-core` | [README](../packages/agent-core/README.md) | 无 React/DOM 的智能体核心逻辑 |
| `packages/cli` | [README](../packages/cli/README.md) | 无头运行、MCP、会话与团队提交 |
| `packages/setup` | [README](../packages/setup/README.md) | 自绘安装器 |
| `packages/infohub` | [README](../packages/infohub/README.md) | 本地聊天归档、日程、简报 |
| `services/agent-pipeline` | [README](../services/agent-pipeline/README.md) | Python 多智能体流水线 |

## 设计资料（目标/方案，不等同于现状）

| 资料 | 状态 | 用途 |
| --- | --- | --- |
| [v2-minimal-refactor](v2-minimal-refactor/README.md) | 已落地并持续演进 | 2.0 画桌、灵动岛、个人/团队看板的实施指南与规则 |
| [06-minimal-unified-spec](06-minimal-unified-spec.md) | 设计定稿 | 极简画桌最终交互规范 |
| [05-lego-ux-research](05-lego-ux-research.md) | 调研资料 | 乐高式组合交互研究 |
| [docs/1](1/README.md) | 历史设计资料 | 早期 2.0 专项改造方案 |
| [docs/archive](archive/README-2026-11-28.md) | 历史快照 | 2026-11-28 前的根 README，仅用于追溯，不作维护依据 |

## 文档维护规则

1. **先改代码与测试，再改文档**；不要把尚未实现的方案写成现状。
2. 新增/修改 HTTP、WS、IPC 或持久化字段时，同步更新 [DATA-AND-API](DATA-AND-API.md)。
3. 新增顶层目录、包或重要功能域时，同步更新 [CODE-MAP](CODE-MAP.md)。
4. 新增命令、环境变量、发布步骤时，同步更新 [DEVELOPMENT](DEVELOPMENT.md) 或 [OPERATIONS](OPERATIONS.md)。
5. 提交前运行 `pnpm docs:check`；本地链接必须可解析。
6. 历史文档只归档、不改写成“当前事实”；需要新结论时写进稳定文档。
