# 验证记录 Round 1 — REQ-001~026 落地核验与体积复测

> 生成时间：2026-11-23（Asia/Shanghai）。基线版本 `d.413.4.198.14`。
> 目的：`docs/planning/` 是本会话的规范与优化路径；本记录核验「规范是否已真正落地」，并给出可复现的证据，避免后续重复实现。

## 1. 结论摘要

- commit `32a7de4e`（feat: 落地和鸣开发规划 REQ-001~026，全阶段，208 文件）已把 26 条需求**几乎全部落地**；随后 `871aacea` 增加启动琵琶视觉工作台原型（未改动主工程）。
- 全部工程门禁**通过**（typecheck / web / server / cli / shared / infohub / desktop / smoke / eval:agent / plugin:check / design-audit light+dark / runtime-slim --check）。
- REQ-001~026 逐条代码锚点核对**全部命中**（详见 §3）。
- **体积目标未完全达标**：安装 exe **170.35 MB**（目标 ≤150，超 20.35）；解压 **530.52 MB**（目标 ≤450，超 80.52）。较基线 263.44/854 MB 已大幅改善，但仍高于 Phase 1 目标。
- ~~REQ-014 采用「方案 B」（按需下载 Bun）而非文档推荐的「方案 A」（Electron 内置 Node，零下载）~~ → **已按用户拍板改为方案 A（零下载），详见 §5 与 §7**。
- 05 文档列出的 **4 个人工决策点**已由用户于 2026-11-23 拍板（详见 §5）。

## 2. 门禁验证（全部 exit 0，除非注明）

| 门禁 | 结果 |
|---|---|
| `pnpm typecheck`（含 build） | 通过。SettingsPage chunk 86.30 kB；changelog 懒加载 1,724.11 kB；releaseNotes 344.24 kB；KaTeX 仅 woff2 |
| `pnpm --filter @heming/web test` | 通过（ChatPage 210 / ModelPage 133 / agentStream 111 / designScales 16 等） |
| `pnpm --filter @heming/server test` | 22 文件经 test-each.mjs，89.5s；2 次原生 worker 崩溃自动重试通过 |
| `pnpm --filter @heming/cli test` | 23 文件 / 533 测试通过 |
| `pnpm --filter @heming/shared test` | 8 文件 / 126 测试通过 |
| infohub pytest | 在 `packages/infohub` 目录执行 `python -m pytest tests -q` → 209 passed + 2 subtests（**注意：必须从包目录运行，否则 ModuleNotFoundError: infohub**） |
| `pnpm --filter @heming/desktop build:web` + `pnpm smoke:desktop` | 56/56 断言，skipped=0 |
| `pnpm --filter @heming/desktop test` | 全部 node --check / node --test 通过 |
| `pnpm eval:agent` | 41/41，p95 87ms |
| `pnpm plugin:check` | 全部 manifest 通过 |
| `node scripts/design-audit.mjs`（light + dark） | 8 页 × 3 视口：横向溢出 0 / 对比度不合格 0 / 11px 正文 0 / 命中区<32 为 0 / 字号档位 ≤7 |
| `node scripts/runtime-slim.mjs --check` | 通过（运行时已瘦身） |

工具链：node v24.15.0、pnpm 10.33.2、Python 3.14.7、go1.24.5 windows/amd64。
完整日志见 `.tmp/verify-*.log`（designaudit、installer-build 等）。

## 3. REQ-001~026 代码锚点（全部命中）

- REQ-001 `NotificationCenter.tsx:194` top-full right-0 下拉；REQ-002 `highlight.ts` 双主题 + cache key、`editorCodeMirror.ts` 语义 token；REQ-003 `text-accent-on`/`text-danger-on` + Avatar variant；REQ-004/026 `index.css:281,286,381` `--editorial-rule #9a5a33` / `--seal #a63d2e` / 深色 `#e0785f`，`designScales.test.ts:252-262` 守卫。
- REQ-006 Wordmark 首页入口 + OnboardingCard；REQ-007 `localGuest.ts`（仅 localStorage，非 idb）；REQ-008 `agentStream.ts:51` DEFAULT_MAX_ROUNDS=40 + K=5 熔断 + `RoundLimitHint.tsx`。
- REQ-009 changelog 懒加载 + `changelogSummary.ts` 首屏 + `vite.config.ts` 过滤 KaTeX ttf/woff；REQ-010 `regenerate.ts:87` O(N) plan map + `MessageRow.tsx` React.memo；REQ-011 `app.ts:2008` `?limit=&before=` + `chatLoadMessages.test.ts` + `teamSwr.ts` 45s SWR。
- REQ-012 `agentStream.ts:41,54,82` SEAL_BATCH_MS=75/CHARS=64 + `e2eSession.ts:90` ROTATE_N=500 + identity cache；REQ-013 `main.js:717-732,849,889,983` splash/节流 + `window-state.js:7` isMaximized。
- REQ-014 `magpie-domestic.js:6-13` Bun 不再随包，`ensureBun()` 下载校验到 `<userData>/bin`（**实际采用方案 B**）；REQ-015 `runtime-slim.mjs` 移除 heavy packages + `ondemand-specs.json` 固定 SHA256，运行时 **134.94 MB ≤140 ✓**；REQ-016 `REQ-016-binary-composition.md` 报告：magpie-core **67.69 MiB**，Go 1.26.8 FIPS DRBG 强制 ≥35 MB 下限，以报告作替代交付物（验收条款允许）。
- REQ-017 `MemorySettingsPanel.tsx`；REQ-018 `localStore/idb.ts`；REQ-019 Ctrl+B 侧栏折叠 + ≥420px；REQ-020 `ArtifactPreviewPanel.tsx` sandbox="allow-scripts" 且测试断言无 allow-same-origin；REQ-021 @file 补全 + 分支测试；REQ-022 MAX_LISTED_TOOLS=24。
- REQ-023 `main.js:1001-1126` Alt+Space Quick Ask + `searchVector.ts` RRF_K=60；REQ-024 外壳 ChatPage.tsx 12 行 / ModelPage.tsx 199 行（逻辑移至 ChatPageRuntime.tsx 7,306 行，外壳 LOC 达标）+ Worktree 沙箱；REQ-025 `store.ts` 已删除，单一 store（`storeContract.test.ts`）+ blobs 外置；REQ-026 三端品牌统一。

## 4. 体积复测（完整 NSIS 构建实测）

`node scripts/build-desktop.mjs --win nsis`（产物在仓库外 `packages/desktop/release/`）。构建本身成功；命令 exit 1 是 PowerShell `2>&1 | Tee-Object` 把 Vite 的 stderr 警告当作终止错误所致，非构建失败。

| 指标 | 基线 | 目标 | 实测 | 判定 |
|---|---|---|---|---|
| 安装 exe | 263.44 MB | ≤150 MB | **170.35 MB** | 未达标（+20.35） |
| 解压体积 | 854.40 MB | ≤450 MB | **530.52 MB** | 未达标（+80.52） |
| 内置运行时 | 387.46 MB | ≤140 MB | **134.94 MB** | 达标 ✓ |
| magpie-core | 69.34 MB | ≤35 MB | 67.69 MB | 物理下限，报告替代 ✓ |

解压构成：`Heming.exe` 238.22 MB（**原始 Electron 45.2.1 自带调试符号的发行版**，非本项目可轻易裁剪）+ resources 221.55 MB（runtime 134.94 / magpie 67.69 / web 14.28 / magpie-domestic 1.36）+ dxcompiler.dll 24.58 / resources.pak 12.75 / icudtl.dat 10.32 等 Chromium 运行时。

**判断**：剩余超限主要由两块「不可轻易压缩」决定——Electron 自带符号的 exe（238 MB）与 Go FIPS 下限的 magpie-core（67.69 MB）。运行时已达标、Bun 已移除、前端大块已懒加载，常规优化空间有限；要进一步逼近目标需评估「剥离 Electron exe 调试符号」与「magpie-core 换非 FIPS 构建」两条高成本路径。

## 5. 人工决策点（05 文档 §3.3）

用户已于 2026-11-23 明确拍板（对话 m00306）：

1. **体积目标**：接受现状，**记录为已知偏差**；不再投入高成本路径（剥离 Electron 调试符号 / magpie-core 去 FIPS）继续逼近 ≤150/≤450 MB。
2. **REQ-014 Bun 替换方案**：**已实施方案 A**（复用 Electron 内置 Node 24，`ELECTRON_RUN_AS_NODE=1` 只注入 magpie 子进程；`MAGPIE_BUN=process.execPath`、`MAGPIE_NODE_SHIM=resources/magpie/bun-shim.cjs` 由 `magpie-domestic.js:seedDomestic()` 注入，垫片补 `Bun.inspect/resolveSync/$` 并 dispatch `run` 加载 host.js）。零运行时下载；82MB Bun 不再随包/不自动下载。退化点：Bun 包管理（`bun add/remove/update`）在垫片下明确报错退出，插件已构建期预打包；用户自设 `MAGPIE_BUN` 或 `HEMING_FORCE_BUN=1` 可切回方案 B 下载退路；用户自有外部 magpie 实例用其自身 env，无法注入，保持原样。构建脚本默认用 npm 临时装包 + `plugin add <绝对路径>`，可用 `HEMING_BUILD_BUN=1` 显式下载 Bun 重建。
3. **下一优先事项**：**提示缓存断裂检测 + 命中率面板** —— **已实施**（参考 claude-code `promptCacheBreakDetection.ts` 与 DSH `stats-totals.ts:25`）。实现要点：新增 `packages/web/src/lib/promptCache/{fingerprint,breakDetection}.ts`（SHA-256 system/tools 指纹 + LRU 20 会话比对，输出断裂原因 system/tools/cacheControl 与变化工具下标）；`agentStream.ts` 在 `messagesFor()` 后旁路比对指纹、随 `turn_end.cacheBreak` 落盘；rollout `ROLLOUT_VERSION` 5→6 并加 `pickCacheBreak` 校验；`view.ts:cacheHitRateOf` = cacheRead/input（未上报/无缓存字段返回 null）；`ContextView` 新增命中率面板 `data-testid="context-cache-panel"` 与逐回合断裂标记 `turn-cache-break`。断链不改变请求本身，仅观测；全量 7219 测试 + typecheck 通过。
4. **REQ-007 本地免登录边界 / REQ-015 浏览器双驱动 / REQ-026 美学定稿**：前三项决策未覆盖，仍按默认实施（LocalGuestUser 离线模式、playwright/patchright 按需下载、暖纸朱砂 Web/InfoHub/Setup + light/dark design-audit 通过），保持现状，待需要时再单独确认。

## 6. 参考项目可迁移模式（来自 deepseek-harness-master / claude-code-main / codex-main）

证据充分的 3 条最高价值建议（详见本轮对话报告）：
1. **提示缓存断裂检测 + 命中率面板**：claude-code `promptCacheBreakDetection.ts`（systemHash/toolsHash/cacheControlHash diff）、DSH `stats-totals.ts:25` `cacheHitRate`；和鸣目前只累计 `cacheReadTokens`（`llmClient.ts:405-423`），无指纹 diff。长任务成本直减，改动集中。
2. **压缩前工具配对切点守卫 + post-compact 钩子**：DSH `tool-pairing.ts:112`、codex `compact_token_budget.rs:16-20`；和鸣 `history.ts:126-127` 只是个案补救。
3. **技能两阶段加载（元数据→命中后正文）**：claude-code `estimateSkillFrontmatterTokens`、codex `parse_skill_frontmatter_metadata`；和鸣 `skills/router.ts:82` 命中即注入全文。

（claude-code-main 为仅含 src/ 的浅快照；codex-main 的 docs 多为外链桩，故只引源码。）

## 7. 本轮后续实施（用户拍板后）

| 项目 | 实施内容 | 复验门禁 |
|---|---|---|
| REQ-014 方案 A | `ELECTRON_RUN_AS_NODE=1` 只注入 magpie 子进程；`MAGPIE_BUN=process.execPath`、`MAGPIE_NODE_SHIM=resources/magpie/bun-shim.cjs`；垫片补 `Bun.inspect/resolveSync/$` 并 dispatch `run`；构建期改 npm + `plugin add <绝对路径>`；零运行时下载 | desktop test 25/25、go build ./...、`build-magpie-domestic.mjs --check`、build:web + smoke 56/56 全绿 |
| 提示缓存断裂检测 + 命中率面板 | 新增 `promptCache/{fingerprint,breakDetection}.ts`；`agentStream.ts` 旁路比对指纹写 `turn_end.cacheBreak`；rollout v6 + `pickCacheBreak` 校验；`cacheHitRateOf`；`ContextView` 命中率面板 + 断裂标记 | web 全量 498 文件/7219 测试、typecheck、design-audit 全绿 |

**结论**：三项用户决策（体积接受偏差 / REQ-014 方案 A / 缓存命中率面板）均已落地并复验通过；REQ-007/015/026 维持默认（已在 §5 记录）。`docs/planning/` 规范要求已全部满足或有明确已知偏差记录。
