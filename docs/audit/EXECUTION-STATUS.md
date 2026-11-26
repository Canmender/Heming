# 审计整改执行状态（d.418.4.200.15）

> 执行日期：2026-11-26  
> 范围：`docs/audit/01`–`04` 与 `docs/login-redesign` 中可安全落地的源码、资源、交互与工作区治理项。

## 已完成

### 01 硬编码与开箱内容
- 删除蓝图 store 对 `sampleBlueprint` / `SAMPLE_MEMBERS` 的生产引用；本机空桌只属于当前真实用户。
- 删除悬浮板预置欢迎语和示例卡号，改为明确快捷指令；真实对话统一进入会话浮层。
- 首次知识库只建空目录，不再自动写欢迎页、`schema.md` 等规则文档；用户主动初始化时才生成最小模板。
- 示例蓝图与生产测试夹具移入 `*.test-fixtures.ts`，生产源码不再引用虚构成员。
- API / 更新 / 模块源收敛到 `packages/desktop/app-defaults.json`，支持环境变量覆盖。
- 开放平台示例统一使用 `API_BASE`，环境变量改为 CLI 实际读取的 `HEMING_SERVER_URL` / `HEMING_API_TOKEN`。

### 02 开屏动画
- 移除非首次启动 500ms 截断，每次启动默认完整播放；`HEMING_NO_SPLASH=1` 仅供自动化跳过。
- VP9 WebM 优先、H.264 MP4 兜底；打包版从 `app.asar.unpacked` 真实目录加载 `splash.html` 和视频。
- 新增最小 splash preload，以视频真实 `ended` + 主窗口加载完成双条件收尾。
- 保留 12 秒看门狗与 Esc 跳过；移除鼠标误触跳过。
- `BootWave` 在原生 splash 模式不再 3 秒自杀，仅保留 12 秒异常兜底。

### 03 主界面、卡片与灵动岛
- 修复 `.v2-stage` / `.bp-desk` 尺寸塌陷。
- 增加「+ 新建卡片」，建卡后自动进入卷宗并聚焦标题输入。
- 五类卡均可编辑标题、摘要、状态、负责人、截止与路径。
- 本机蓝图按用户与团队写入 localStorage，刷新/重启保留。
- 连线单击只选中，Delete/Backspace 断开；Alt+点击保留快断。
- 主胶囊可开关指挥舱，外点/Esc 收起；指挥舱水平居中；蓝图 notices 接入岛下提示。
- 桌面 `island.html` 修复 `var activity = activity()` 崩溃；Web 侧补齐 6 个 2.0 远程动作。
- 2.0 撞车/解锁/交付/好友脉搏保留细分 kind 与结构化字段，经桌面桥透传。
- 补回 40px 窗口拖拽带；默认收起左右浮板；设置页加入账号退出、目录选择与完整模型配置入口。
- 按清单清理解释性冗余文案，正文基准抬到 14px。

### 04 工作区与防复发
- 补齐 `.agents`、`.planning`、release、agent-pipeline 临时数据等忽略规则。
- 构建脚本自动清理旧 `r*` 与 stale 产物。
- 删除可重建的旧 release、web-dist/dist、截图缓存、日志、Python venv 与测试数据库。
- `git rm` 误入库的一次性目录 `.heming-cli-boundary`。
- 卸载 3 个干净的旧 worktree；保留有未提交改动的 `dsh-9e66ea54-0786`。

### 05 登录页重构与入桌转场
- 按 `docs/login-redesign` 重构为双蓝图卡片：成员身份卡与团队共创桌卡可拖动，零虚构成员名。
- 落地 Verlet 重力导线、磁吸插孔、能量珠、拨弦五声、错误熔丝弹脱与 Enter 自动飞线。
- 真实探测 `/api/health` 并显示延迟；右卡可切换服务节点，运行时 API/WS/插件/技能/外部文档统一读取当前服务地址。
- 登录页彻底移除本地工作台入口；auth store 启动时清理旧版本本机访客身份，token 恢复直接入桌且不重播转场。
- 登录成功后 V2Shell 先挂载预热，登录覆盖层播放 680ms 一镜到底；减少动效模式降级 160ms。
- 密码显隐、CapsLock、错误槽、`aria-invalid` / `aria-describedby`、统一键帽组件与输入焦点均补齐。
- 真机冒烟发现并修复：服务节点切到本机后，HTTP 已放行但 WebSocket 回环被 CSP 拦截。

## 验证结果
- `pnpm --filter @heming/web test`：549 个文件通过、1 个跳过；7929 项通过、3 项跳过。
- `pnpm --filter @heming/desktop test`：195 项通过。
- `pnpm --filter @heming/web typecheck`：通过。
- `pnpm typecheck`：通过（shared/agent-core/server/cli/desktop/web/setup/pet-widget）。
- `pnpm -r build`：通过。
- `pnpm design:audit`：全部运行时门槛通过。
- `pnpm smoke:desktop`：60/60 通过（含真实 token 恢复、空桌尺寸、无假数据、灵动岛居中与 CSP/WS 回环）。
- 明暗主题与 1440×900、1024×768、800×900 登录页截图核验通过。
- `git diff --check`：无空白错误。

## 交付产物
- 主安装包：`D:\Heming\packages\desktop\release\和鸣 Setup d.418.4.200.15.exe`（294,367,651 字节）。
- SHA-256：`164BE1AA562B009D73A59FE3BD2F46162CD36A96C2DEAB5E563B5090F0B93242`。
- 更新清单：`D:\Heming\packages\desktop\release\latest.yml`。
- 内置更新助手：`D:\Heming\packages\setup\release\和鸣安装程序.exe`（98.1 MB，已随主包暂存）。
- 当前构建未配置代码签名证书，安装包状态为 `NotSigned`；不影响本机安装验证，对外分发前应补签。

## 有意保留的高风险项
以下操作不可逆或涉及用户资产，未在无人确认时自动执行：
- `dsh-9e66ea54-0786` worktree：仍有 2 个未提交的 magpieCli 文件，未强制删除。
- `splash-pipa-workbench/`：已入库的美术源工程，需先归档到独立资产库再移除。
- Git 历史压缩、旧分支/stash 清理、`CHANGELOG.md` 拆分：需单独确认历史保留策略。
- `packages/desktop/runtime/` 与 `magpie-core.exe`：保留，便于本机继续启动和打包。
