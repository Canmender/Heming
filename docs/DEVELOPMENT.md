# 开发指南

## 1. 环境要求

| 工具 | 版本/说明 |
| --- | --- |
| Node.js | `>= 24`（使用内置 `node:sqlite`） |
| pnpm | `>= 10` |
| Git | 需要 worktree/submodule 相关能力 |
| Python | 可选；InfoHub 与 agent-pipeline 各自要求 Python ≥ 3.11 |
| Windows | 主发布平台；桌面冒烟必须在真实 Electron 上跑 |

Windows PowerShell 下不要用默认 `bash` 执行本仓命令；本机环境可能把 `bash` 解析成 WSL。需要跨平台 shell 时显式选用 PowerShell。

## 2. 首次安装

```powershell
pnpm install
pnpm -r build
```

根 `typecheck` / `test` 会先构建 workspace，避免 `shared/dist` 缺失导致消费包类型失败。

## 3. 本地启动

### 3.1 服务端 + 浏览器前端

```powershell
# 终端 1
pnpm --filter @heming/server dev

# 终端 2
pnpm --filter @heming/web dev
```

- 服务端默认 `http://127.0.0.1:8787`。
- Vite 默认 `http://127.0.0.1:5173`，`/api` 与 WebSocket 代理到 8787。
- 如果 8787 被占用，可设置 `HEMING_DEV_API` 指向其它服务端。

### 3.2 桌面开发

```powershell
$env:HEMING_DEV_URL = "http://localhost:5173"
pnpm --filter @heming/desktop dev
```

桌面主进程默认加载内嵌生产产物；设置 `HEMING_DEV_URL` 后才加载 Vite。浏览器端没有 Electron 桥时，本地文件、命令、安全存储等能力会按设计降级或 no-op。

### 3.3 桌面安装版

```powershell
pnpm dist:desktop
```

该命令先构建桌面 web 产物并跑桌面冒烟，再调用 electron-builder。需要较长时间，且会下载/使用较大的 Electron/NSIS 资源。具体发布细节见 [OPERATIONS](OPERATIONS.md)。

## 4. 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm typecheck` | 构建后检查全部 workspace 包 |
| `pnpm test` | 构建后跑全部 workspace 测试 |
| `pnpm --filter @heming/web test` | Web 测试 |
| `pnpm --filter @heming/server test` | 服务端测试（每文件独立进程） |
| `pnpm --filter @heming/desktop test` | 桌面 Node 测试 |
| `pnpm smoke:desktop` | 真 Electron 冒烟 |
| `pnpm design:audit` | 视觉/对比度/断点审计 |
| `pnpm eval:agent` | 离线确定性智能体评测 |
| `pnpm eval:bench` | 基准评测 |
| `pnpm docs:check` | 检查文档本地链接 |
| `pnpm version:show` | 查看当前版本与最近包 |
| `pnpm version:bump` | 按规则递增版本 |

## 5. 包内开发规则

### 5.1 共享协议

- 新 REST/WS/IPC 可序列化结构优先加到 `packages/shared/src`。
- 使用 Zod 做边界校验；不要让 server 和 web 各写一份字段类型。
- 修改 schema 后同时更新消费方与契约测试；能向后兼容时不要直接改旧字段语义。

### 5.2 服务端

- 路由只做鉴权、取数、调用 store/业务函数、返回响应和广播。
- SQLite 变更必须幂等：新库建全表，旧库用 `PRAGMA table_info` 补列，不能假设用户会清库。
- 事务覆盖多表写入；错误统一返回 JSON。
- 新增 HTTP 写入后，判断是否需要通过 `events.ts` / WebSocket 广播。

### 5.3 Web

- 页面级重组件使用懒加载；首屏壳与登录页保持同步加载。
- 大幅面画桌/智能体运行时的性能逻辑放到 `src/lib`，组件层只组织交互。
- 浏览器端不得直接依赖 `node:*`；Node 能力必须放在 desktop/agent-core 桥接层。
- 新交互优先补组件测试；状态逻辑优先抽纯函数测试。

### 5.4 Agent Core

- 保持零 React、DOM、Zustand 依赖。
- 宿主差异通过 `host.ts` 或显式参数注入。
- 文件编辑、HITL、安全、上下文预算等核心规则放这里，web/CLI 只负责适配。

### 5.5 Desktop

- 任何新 IPC：先在主进程注册，再在 preload 暴露最小接口，最后更新 `web/src/types/heming.d.ts`。
- IPC 必须经过来源校验；文件路径必须经过路径守卫；秘密不得以明文落到普通存储。
- 窗口关闭、子进程、定时器、WebSocket、文件监听都要有清理路径。
- 能写成纯 Node 模块的优先写纯模块，便于 `node --test`。

## 6. 测试与提交门禁

### 6.1 日常改动

```powershell
pnpm --filter @heming/web test
pnpm --filter @heming/server test
pnpm --filter @heming/desktop test
pnpm docs:check
```

### 6.2 合并前

```powershell
pnpm typecheck
pnpm test
pnpm design:audit
pnpm smoke:desktop
pnpm eval:agent
pnpm docs:check
```

若完整测试过重，至少保证：改动包的类型检查 + 直接相关测试 + 文档链接检查；涉及桌面 IPC/打包时再跑桌面冒烟。

## 7. 新增功能的最小流程

1. 在 `shared` 定义协议/DTO。
2. 在 server 实现持久化与接口，或用纯函数内核。
3. 在 web 接 API/WS/本地 store，补 UI 与降级路径。
4. 桌面能力走 IPC 白名单，并补 preload 类型。
5. 补单测、契约测试和必要的冒烟。
6. 更新 [CODE-MAP](CODE-MAP.md) / [DATA-AND-API](DATA-AND-API.md) / 本指南。
7. 运行 `pnpm docs:check`。
8. 按仓库规则 bump 版本。

## 8. 版本与发布

### 8.1 版本格式

用户可见版本是 5 段：`d.特性.破坏性.修订.构建`。

- `node scripts/version.mjs` / `pnpm version:show`：查看当前版本。
- `node scripts/bump-version.mjs auto <fix|feature|breaking|build>`：按规则 bump。
- 根 `package.json`、桌面包、安装包、变更日志和更新清单需要保持一致。

### 8.2 变更日志

- 历史大日志：`CHANGELOG.md`。
- 生成 Web 内置更新日志：`node scripts/build-changelog.mjs`。
- 用户版发布说明可选文件：`docs/RELEASE-NOTES.md`；缺失时脚本会跳过，不会伪造发布说明。
- `scripts/release.mjs` 封装门禁、版本、日志、打包/部署/上传，默认模式只做本地门禁与证据打印；带部署参数时才连接服务器。

### 8.3 提交前自检

- 不改生成文件（`packages/web/src/generated/*`）的手写内容；改源文件后重新生成。
- 不提交 `node_modules`、`dist`、`web-dist`、`release`、`runtime`、Python 缓存或本地数据库。
- 新增环境变量时同步 [OPERATIONS](OPERATIONS.md)。
- 新增或移动文档时同步 [INDEX](INDEX.md) 并跑 `pnpm docs:check`。

## 9. 排障

| 现象 | 优先检查 |
| --- | --- |
| `bash` 命令出现 WSL 错误 | 显式使用 PowerShell |
| Web 页面白屏且控制台报 `node:fs` | 是否从浏览器包误引了 agent-core 的 Node bridge |
| 登录后立即掉线 | token、server health、WS 首帧鉴权与 nginx Upgrade |
| 桌面本地能力 no-op | 是否运行在浏览器；preload 是否加载；IPC 是否被来源校验拒绝 |
| 数据库锁或迁移失败 | `HEMING_DB_PATH`、WAL、busy_timeout、是否有旧进程占用 |
| 打包后页面仍旧 | 是否重新执行 `build:web` / `dist:desktop`，而非直接启动旧产物 |
| 更新提示“已是最新”但无新包 | `latest.yml` 是否存在、更新源 URL 与版本是否匹配 |
