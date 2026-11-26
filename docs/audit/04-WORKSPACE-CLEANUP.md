# 04 · 工作区极度臃肿盘点与分级清理指南

> **对应问题**：`4、工作区极度臃肿，写好该如何清理`  
> **实测基线**：`D:\Heming` 当前总占用约 **`9.35 GB`（~9,572 MB）**，其中 **`~7.0 GB+`（超过 74%）为历史打包残留、废弃 worktree、截图缓存、日志、测试数据库与可重建产物**。

---

## 一、工作区占用全量实测盘点

| 路径 | 实测大小 | Git 状态 | 问题诊断 | 清理级别 |
|---|---:|---|---|---|
| `packages/desktop/release/` | **3,574.8 MB** | ignored | 堆积了 6 轮旧构建：`r1` (923 MB)、`r5` (725 MB)、`r6` (725 MB)、`win-unpacked` (639 MB) 及两份安装包 `d.416` / `d.417` (共 561 MB) | **L0 立即删** |
| `.agents/`（含 `worktrees/`） | **2,522.9 MB** | **未进 `.gitignore`!** | 4 个旧 Agent worktree 副本：`v2-agent-a` (1,288.6 MB)、`dsh-9e66ea54-0786` (1,182.2 MB)、`plugin-studio` (25.6 MB)、`plugin-video-editor` (25.3 MB) + 2 个测试日志 | **L1 核验后清理** |
| `node_modules/` | **1,479.0 MB** | ignored | pnpm 工作区依赖（正常运行必需，仅深度重置时重装） | 保留 |
| `.git/` | **621.3 MB** | 版本库 | 含 9 个分支（多个废弃旧分支）、1 条旧 stash、及历史提交中曾经入库的数十 MB 视频/GIF 二进制 | **L3 分支清理 + GC** |
| `packages/setup/release/` | **407.7 MB** | ignored | 旧安装引导程序 `win-unpacked` (309.6 MB) + `和鸣安装程序 d.415.4.198.14.exe` (98.1 MB) | **L0 立即删** |
| `.tmp/` | **280.9 MB** | ignored | 25+ 个历史视觉审计截图目录（`audit-*-shots`、`island-shots-*`、`backups`、`shots`）与临时日志 | **L0 立即删** |
| `plugin-kit/plugins/` | **153.5 MB** | 混合 | 内含独立 `node_modules`（`workflow-kit` 85.1 MB、`studio` 31.4 MB、`video-editor` 11.6 MB）、`pet-widget/dist` (10.3 MB) 及 `screenshots` (4.9 MB) | **L2 按需清理** |
| `packages/desktop/runtime/` | **137.5 MB** | ignored | 打包期内置 Python 运行时，可由 `scripts/prepare-runtime.mjs` 重建 | **L2 仅打包前建** |
| `packages/desktop/resources/` | **69.1 MB** | 混合 | `magpie-core.exe` (67.7 MB) + `magpie-domestic` (1.4 MB)，均可由构建脚本重建 | **L2 按需重建** |
| `services/agent-pipeline/` | **59.8 MB** | 混合 | `.venv` (56.8 MB) + `pytest-of-ADMIN` (0.9 MB) + 散落未清理的 `live3.db`、`live4.db`、`agent-pipeline.db`、`runs.jsonl`、5 个 `tmp*` 目录 | **L0 删垃圾 / L2 删 venv** |
| `vendor/magpie-core/` | **28.1 MB** | tracked (1,911 文件) | 随仓内嵌的 Go 源码（编译 `magpie-core.exe` 用） | 保留（可考虑独立子仓） |
| `splash-pipa-workbench/` | **27.3 MB** | **tracked (54 文件)** | 开屏动画制作工作台（30+ 张宣传海报 PNG、字体、脚本，且**重复存了一份 13.4 MB 的 MP4/WebM 视频**） | **L4 移出主仓** |
| `packages/desktop/web-dist/` + `packages/web/dist/` | **24.2 MB** | ignored | 前端构建产物（两份各 12.1 MB），执行构建即可秒级生成 | **L0 立即删** |
| `.superpowers/` + `.taste-skill/` | **25.1 MB** | ignored | 历史会话下载的外部技能/参考目录（12.7 MB + 12.4 MB），非项目源码 | **L1 删除** |
| `plugins-catalog/` | **5.0 MB** | ignored | 本地模拟发布的插件目录产物 | **L1 删除** |
| 根目录散落日志与临时文件 | **~4.5 MB** | 混合 | 12 个 `.log` 文件（2.3 MB）、`agent-pipeline.db`、`runs.jsonl`、`comtypes-gen-*.lock`、`findings.md`、`progress.md`、`task_plan.md`、`DESKTOP-RELAY-HANDOFF.md`、`pytest-of-ADMIN/`、`5 个 .tmp-pipeline-live-*`、`.worktrees/`（5 个空目录）、`.heming-cleanup-plan/`、`.heming-core-opt/` | **L0 立即删** |
| `.heming-cli-boundary/` | **0.2 MB** | **tracked (4 文件)** | 历史重构草稿（`findings.md`、`progress.md`、`rewrite.mjs`、`task_plan.md`）被误提交进了 Git！ | **L3 `git rm`** |
| `CHANGELOG.md` | **1.69 MB** | tracked | 单文件 1.69 MB（近两万行），严重拖慢 IDE 索引与 git diff | **L3 按版本归档** |

> 另外发现 `packages/web/src/components/` 中仍遗留部分 1.x 旧组件（如 `SidebarNav.tsx`、`InterfacesPage.tsx`、`SkillsPage.tsx` 及 `team/*` 旧看板）尚未按 `docs/v2/CODE-AUDIT-AND-CLEANUP.md` 执行清退。

---

## 二、分级清理方案（从零风险到深度瘦身）

### L0 · 零风险立即清理（可立刻释放 **~4.28 GB**）
全部为 100% 可重生的构建产物、截图、日志与测试残留，**不影响任何源码与正常开发**。

```powershell
# 在仓库根目录 D:\Heming 执行
# 第 1 步：预览（只看不删）
$L0Targets = @(
  "packages\desktop\release",
  "packages\setup\release",
  "packages\desktop\web-dist",
  "packages\web\dist",
  ".tmp",
  ".tmp-pipeline-live-*",
  "pytest-of-ADMIN",
  ".worktrees",
  ".build-desktop.log",
  ".tmp-*.log",
  "chatpage-test*.log",
  "ia-tests.log",
  "nav-tests*.log",
  "typecheck.log",
  "agent-pipeline.db",
  "runs.jsonl",
  "comtypes-gen-*.lock",
  "services\agent-pipeline\pytest-of-ADMIN",
  "services\agent-pipeline\tmp*",
  "services\agent-pipeline\live*.db",
  "services\agent-pipeline\agent-pipeline.db",
  "services\agent-pipeline\runs.jsonl",
  "services\agent-pipeline\.coverage"
)
Get-Item -Force -Path $L0Targets -ErrorAction SilentlyContinue | Select-Object FullName

# 第 2 步：确认无误后执行删除
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue -Path $L0Targets
```

---

### L1 · 清理废弃 Worktree 与历史会话目录（可再释放 **~2.55 GB**）

先核对 `.agents/worktrees/` 中 4 个 worktree 是否有未合入/需保留的改动：
- `v2-agent-a`（分支 `feat/v2-agent-a-backend`，1.29 GB）：已合并至 `0bea9d0a`（可确认后删除）
- `dsh-9e66ea54-0786`（1.18 GB）：早期 setup 性能调整分支，确认已合入主干后删除
- `plugin-studio`（25.6 MB）与 `plugin-video-editor`（25.3 MB）：若仍需独立维护，**只保留 Git 分支即可，不必在工作区常驻检出目录**（分支对象在 `.git` 里完好无损）。

```powershell
# 1. 先检查每个 worktree 是否有未提交改动
git worktree list
foreach ($wt in "v2-agent-a","dsh-9e66ea54-0786","plugin-studio","plugin-video-editor") {
  Write-Host "=== $wt ==="
  git -C ".agents/worktrees/$wt" status --short
}

# 2. 确认干净（或已提交到各自远程/分支）后，用标准 git worktree remove 卸载
git worktree remove --force .agents/worktrees/v2-agent-a
git worktree remove --force .agents/worktrees/dsh-9e66ea54-0786
git worktree remove --force .agents/worktrees/plugin-studio
git worktree remove --force .agents/worktrees/plugin-video-editor
git worktree prune

# 3. 清理 .agents 残余日志与历史会话临时目录
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue `
  ".agents", ".superpowers", ".taste-skill", ".heming-cleanup-plan", ".heming-core-opt", `
  "plugins-catalog", "findings.md", "progress.md", "task_plan.md", "DESKTOP-RELAY-HANDOFF.md"
```

---

### L2 · 按需清理可重建的插件依赖与 Python 环境（可再释放 **~320 MB**）
若当前仅开发主应用（`web` + `desktop` + `server`），不需要同时开发 `plugin-kit` 下的 4 个插件或跑 `agent-pipeline`：

```powershell
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue `
  "plugin-kit\plugins\workflow-kit\node_modules", `
  "plugin-kit\plugins\studio\node_modules", `
  "plugin-kit\plugins\video-editor\node_modules", `
  "plugin-kit\plugins\pet-widget\dist", `
  "services\agent-pipeline\.venv"
```
> 注：`packages/desktop/runtime/`（137.5 MB）与 `packages/desktop/resources/magpie/magpie-core.exe`（67.7 MB）在日常前端/桌面开发中若无需跑内置 Python MCP 或网关，也可清理，打包前用 `scripts/prepare-runtime.mjs` 与 `scripts/build-magpie-core.mjs` 重建即可。

---

### L3 · 清理被误提交进 Git 的垃圾文件、废弃分支与膨胀日志（需要一次干净的 Git Commit）

1. **移除误入版本库的临时目录**：
   ```powershell
   git rm -r .heming-cli-boundary
   ```
2. **清理已过期的本地分支与旧 Stash**（执行前先确认无需保留）：
   ```powershell
   # 先查看各分支与 main 的差异
   git branch -vv
   git stash list

   # 确认不需要的旧分支（d.140 / d.147 / 11-13 wip）
   git branch -D merge/uiux-56 refactor/minimal-app refactor/single-agent wip/uiux-2026-11-13
   git branch -d feat/v2-agent-a-backend dsh-9e66ea54-0786   # 若已合入 main
   # 旧 stash@{0} (feat/d103-plugin-system) 如确认废弃：
   git stash drop stash@{0}
   ```
3. **压缩本地 `.git` 对象库**：
   ```powershell
   git reflog expire --expire=now --all
   git gc --prune=now --aggressive
   ```
4. **拆分 `CHANGELOG.md`（1.69 MB）**：
   - 将 `d.1–d.400` 归档至 `docs/archive/CHANGELOG-v1.md`，根目录 `CHANGELOG.md` 仅保留 `d.401+`（需同步核对 `scripts/build-changelog.mjs` 与 `changelog-sync.test.js`）。
5. **清退 1.x 废弃前端页面**：
   - 在清理完 `App.tsx` / `CommandPalette` / `useUiStore` 残余引用后，按 `docs/v2/CODE-AUDIT-AND-CLEANUP.md` §3 删除已退役的旧壳与旧页面组件（`SidebarNav`、`InterfacesPage`、`SkillsPage` 等）。

---

### L4 · 移出与主仓解耦的 27.3 MB 设计工作台
- `splash-pipa-workbench/`（54 个文件、27.3 MB）是生成开屏视频和宣传海报的离线美术工作台，其中还**重复提交了与 `packages/desktop/assets/` 一模一样的 13.4 MB 视频**。
- **建议**：打包归档到独立美术资产库或云盘后，从主仓 `git rm -r splash-pipa-workbench` 移除；主仓只保留最终交付到 `packages/desktop/assets/` 的精简版成片。

---

## 三、`.gitignore` 必须立即补齐的防污染规则

经检查，现有 `.gitignore` 存在明显漏洞（例如 `.agents/`、`.heming-cli-boundary/`、`packages/setup/release/`、`services/agent-pipeline/live*.db` 均未忽略）。请在 `.gitignore` 末尾补充：

```gitignore
# Agent 并行 worktree 与临时日志（2.5GB 膨胀元凶）
/.agents/
/.heming-cli-boundary/

# 打包与安装程序产物
packages/setup/release/
packages/desktop/release/

# 测试与联调临时文件（覆盖子目录）
.tmp-*
packages/**/.tmp-*
services/agent-pipeline/tmp*/
services/agent-pipeline/*.db
services/agent-pipeline/runs.jsonl
services/agent-pipeline/.venv/
```

---

## 四、清理收益预估

| 阶段 | 释放空间 | 清理后工作区总大小 |
|---|---:|---:|
| 清理前基线 | — | **~9.35 GB** |
| 完成 L0（零风险缓存/旧打包/日志） | **-4.28 GB** | **~5.07 GB** |
| 完成 L1（4 个旧 worktree + 会话目录） | **-2.55 GB** | **~2.52 GB** |
| 完成 L2（按需清理插件依赖 + venv） | **-0.32 GB** | **~2.20 GB** |
| 完成 L3 + L4（Git GC + 移出工作台） | **-0.25 ~ 0.40 GB** | **~1.80 GB**（其中 `node_modules` 占 1.48 GB，纯源码 < 100 MB） |

---

## 五、防复发纪律

1. **禁止在仓库内建无清理期限的 worktree**：并行任务合流后第一时间执行 `git worktree remove` + `git worktree prune`。
2. **`scripts/build-desktop.mjs` 打包前自动清理旧 `release/r*` 目录**，只保留最近 1 次构建产物。
3. **禁止在根目录运行 `pytest` / `vitest ... > xxx.log`**，所有临时日志统一输出到 `.tmp/` 或系统 `$env:TEMP`。
4. **任何美术素材/源工程（PSD、原始高码率视频、批量海报）禁止提交进代码主仓**，主仓只入库压缩后的最终运行时资源。
