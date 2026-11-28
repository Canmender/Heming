# 运行、打包与部署

## 1. 运行形态

| 形态 | 入口 | 需要 |
| --- | --- | --- |
| 浏览器开发 | `pnpm --filter @heming/server dev` + `pnpm --filter @heming/web dev` | Node 24、pnpm 10 |
| 桌面开发 | `HEMING_DEV_URL=http://localhost:5173 pnpm --filter @heming/desktop dev` | 浏览器开发链 + Electron |
| 桌面安装版 | `pnpm dist:desktop` | Electron Builder、NSIS、可选二进制镜像 |
| 自绘安装器 | `pnpm dist:setup` | 内层 NSIS 安装包作为 payload |
| 云端 API | `packages/server/dist/index.js` | Node 24、可写 SQLite 目录 |
| InfoHub | `python -m infohub` | Python ≥ 3.11、本机 QQ/微信数据权限 |
| agent-pipeline | `python -m agent_pipeline.runner serve` | Python、可选模型 Key |

## 2. 环境变量

### 2.1 服务端

| 变量 | 默认 | 用途 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | 监听地址；裸机部署通常保持回环 |
| `PORT` | `8787` | API 端口 |
| `HEMING_DB_PATH` | `./data/heming.db` | SQLite 路径 |
| `HEMING_SEED_USERS` | 空 | 启动播种账号，格式由 `seed.ts` 解析 |
| `HEMING_ALLOW_REGISTER` | 关 | 是否开放注册 |
| `HEMING_FILE_QUOTA_MB` | 代码默认 | 单用户文件配额 |
| `HEMING_TEAM_ACTIVITY_RETENTION_DAYS` | 不清理 | 团队动向保留天数 |
| `HEMING_METRICS_TOKEN` | 空 | 指标端点保护 token |
| `HEMING_SKILL_HUB` / `HEMING_SKILL_HUB_BASE` / `HEMING_SKILL_HUB_ALLOW_HTTP` | 代码默认 | 技能市场来源与传输策略 |

### 2.2 桌面与 Web 构建

| 变量 | 用途 |
| --- | --- |
| `HEMING_DEV_URL` | 桌面开发时加载 Vite 地址 |
| `HEMING_WEB_URL` | 桌面加载自定义 web 地址；也参与默认 API origin |
| `HEMING_API_ORIGIN` | 桌面 API 来源覆盖 |
| `VITE_API_BASE` | Web 构建时注入 API 绝对地址；留空为同源 |
| `HEMING_DEV_API` | Vite 开发代理目标，默认 `http://127.0.0.1:8787` |
| `HEMING_DATA_ROOT` | 打包版数据根覆盖；默认 `<安装目录>/data` |
| `HEMING_WIKI_DIR` | Wiki 目录覆盖 |
| `HEMING_CRASH_DIR` | 崩溃日志目录覆盖 |
| `HEMING_VAULTS_FILE` | Vault 清单文件覆盖 |
| `HEMING_CSP_MODE` / `HEMING_CSP_CONNECT` | 桌面 CSP 模式与额外连接源 |
| `HEMING_SKIP_SMOKE` | 跳过桌面冒烟（仅本地/特殊场景） |
| `HEMING_ALLOW_DEV_PLUGIN_KEYS` | 开发插件签名钥匙放行，仅开发使用 |

### 2.3 打包与发布

| 变量 | 用途 |
| --- | --- |
| `ELECTRON_BUILDER_BINARIES_MIRROR` | 国内 Electron Builder 二进制镜像 |
| `HEMING_RELEASE_DIR` | 桌面安装包输出目录 |
| `HEMING_UPDATE_URL` | 自动更新源 |
| `HEMING_UPDATE_FEED` | 更新源别名/构建期覆盖 |
| `HEMING_UPDATE_HOST` / `HEMING_UPDATE_DIR` / `HEMING_UPDATE_SSH_PWD` / `HEMING_PYTHON` | 更新源上传参数 |
| `HEMING_GO` / `HEMING_GOPROXY` / `HEMING_MAGPIE_CORE_VERSION` | magpie 核心构建 |
| `HEMING_BUN_MIRROR` / `HEMING_MAGPIE_CORE` / `HEMING_NPM_REGISTRY` | 国产智能体运行时构建 |
| `HEMING_MODULE_SIGNING_KEY` | 模块包签名 |
| `HEMING_ELECTRON_DIST` / `HEMING_ELECTRON_BUILDER` | 安装器/Electron 构建定位 |

### 2.4 评测与 Python 服务

| 变量 | 用途 |
| --- | --- |
| `HEMING_EVAL_API_KEY` | nightly 真实模型评测；缺失时 job 应显示 skipped |
| `AGENT_PIPELINE_*` | agent-pipeline 配置；详见其 README |
| InfoHub 配置 | 主要写 `packages/infohub/config.json`，不要提交；详见其 README |

## 3. 桌面打包

```powershell
# 可选：国内网络设置镜像
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"

pnpm dist:desktop
```

服务端单独出包：

```powershell
pnpm dist:server
```

产物在 `packages/server/release/heming-server-<版本>.tar.gz`，可直接交给 `deploy/install-app.sh`。

桌面打包流程：

1. `build:web` 生成 `packages/desktop/web-dist`。
2. `smoke:desktop` 用真实 Electron 走 preload/IPC 链路。
3. electron-builder 生成 NSIS 安装包与更新清单。
4. 产物默认在 `packages/desktop/release/`，可用 `HEMING_RELEASE_DIR` 覆盖。

注意：

- 不能直接运行 electron-builder 跳过 `build:web`，否则安装包可能带旧页面。
- `latest.yml` 缺失时客户端可能永远提示“已是最新”。
- 未签名的 Windows 包会触发系统安全提示；正式分发应配置签名。
- 页面、desktop 主进程或 preload 改动后需要重新打包才进入安装版。

## 4. 云服务部署

仓库提供 `deploy/` 裸机部署资产：

| 文件 | 用途 |
| --- | --- |
| `deploy/provision.sh` | 首次准备用户、目录、Node/pnpm、systemd 基础环境 |
| `deploy/install-app.sh` | 解包、安装生产依赖、落地 nginx/systemd、自检 |
| `deploy/heming-api.service` | API systemd 单元 |
| `deploy/nginx-heming.conf` | 静态站、API 反代、WebSocket、更新目录 |

典型发布：

```bash
deploy/install-app.sh /root/heming-d.x.y.z.w.tar.gz d.x.y.z.w
```

部署契约：

- 云端不现场编译；部署包必须携带 `packages/server/dist`、`packages/shared/dist`、`packages/web/dist`。
- API 默认只监听 `127.0.0.1:8787`，外部流量走 nginx。
- `/api/ws` 必须使用 HTTP/1.1 并透传 Upgrade/Connection。
- `/updates/` 必须优先于静态页 fallback，不能让 `latest.yml` 被 `index.html` 吃掉。
- SQLite 与上传文件在 `/var/lib/heming`；升级和回滚不能覆盖该目录。
- `/opt/heming/keep` 保留历史部署包，回滚用旧包重放 `install-app.sh`。

## 5. 更新与回滚

### 5.1 桌面自动更新

1. `scripts/build-desktop.mjs` 生成安装包与 `latest.yml`。
2. 更新源由 `HEMING_UPDATE_URL` 指向。
3. 客户端 `auto-update.js` 检查并下载；安装助手负责替换。
4. 更新前确认版本号、签名、更新清单和下载地址可达。

### 5.2 服务端回滚

1. 在 `/opt/heming/keep` 找到目标版本包。
2. 重新执行 `deploy/install-app.sh <旧包> <旧版本>`。
3. 若数据库已执行不兼容迁移，需使用部署前备份；本仓迁移应先保证向后兼容。

## 6. 备份

| 数据 | 备份对象 |
| --- | --- |
| 云端账号/会话/团队 | `HEMING_DB_PATH` 所在目录 + 上传文件目录 |
| 桌面 Vault/Wiki/日志 | 安装目录 `data/` 或 `HEMING_DATA_ROOT` |
| InfoHub | `packages/infohub/data/` 与本地配置 |
| 发布包 | `/opt/heming/keep` 与本机构建机 release 目录 |
| 更新源 | 安装包、`latest.yml`、模块/引擎包 |

SQLite 备份建议在低写入窗口进行，至少同时保留 `.db`、`-wal`、`-shm` 的一致快照，或使用 SQLite backup API。

## 7. 排障顺序

### 7.1 页面打不开

1. 服务端 `GET /api/health` 是否正常。
2. Vite/nginx 是否将 `/api` 代理到正确端口。
3. 浏览器控制台是否有 CSP、证书或混合内容错误。
4. 桌面是否加载了 `app://`/Vite 正确地址。
5. 是否误把浏览器包引到 `node:*` 模块。

### 7.2 登录失败

1. `HEMING_SEED_USERS` 或注册开关。
2. `HEMING_DB_PATH` 是否可写。
3. token 是否过期、session 表是否迁移。
4. WS 是否首帧 auth；nginx 是否透传 Upgrade。
5. 登录页 API 地址覆盖是否指向错误节点。

### 7.3 数据库锁

1. 是否有旧服务进程占用同一数据库。
2. WAL 文件是否在可写目录。
3. 是否把数据库放到网络盘/同步盘。
4. 看 `busy_timeout` 与长事务；不要用清库规避迁移问题。

### 7.4 桌面能力失效

1. 是否在浏览器而非 Electron。
2. preload 是否加载成功。
3. IPC 发送方是否通过 `secure-origins`。
4. 是否缺少主进程注册或 web 类型声明。
5. 路径是否在工作区根内、是否被 HITL/命令策略拦截。

### 7.5 打包/更新失败

1. 是否先跑 `build:web`。
2. 镜像、网络、磁盘空间是否足够。
3. `latest.yml`、版本号、更新 URL 是否一致。
4. 安装包是否被杀毒/签名策略拦截。
5. 是否把 `release/`、`runtime/` 等大目录误提交或误打进部署包。

## 8. 发布前检查清单

- [ ] `pnpm typecheck`
- [ ] `pnpm test` 或受影响包的测试
- [ ] `pnpm docs:check`
- [ ] 涉及 UI：`pnpm design:audit`
- [ ] 涉及桌面：`pnpm smoke:desktop`
- [ ] 涉及智能体：`pnpm eval:agent`
- [ ] 版本号已 bump，CHANGELOG 有记录
- [ ] 安装包/服务端产物来自同一版本
- [ ] 更新清单、备份与回滚包就位
