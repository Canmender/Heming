# 02. 功能缺陷、用户体验摩擦点与市面智能体对标分析（R2）

> **调研基线**：`和鸣 (Heming)` 版本 `d.413.4.198.14` · Commit `20ea72d1` · 调研日期 `2026-11-22`  
> **关联文档**：[总览导航](./README.md) · [架构与性能分析](./01-architecture-and-performance.md) · [UI 与视觉审计](./03-ui-visual-design-audit.md) · [路线图与需求规格](./04-roadmap-and-requirements.md) · [智能体提示词与操作手册](./05-agent-prompts-and-handoff-guide.md)

---

## 一、产品定位与近期架构演进背景

`和鸣 (Heming)` 定位为「原生 Electron 桌面端 + React Web 端 + Express/SQLite 服务端 + `@heming/cli` 无头 CLI + 内置 `magpie` 网关」的混合桌面智能体工作台（`d:\Heming\README.md:1-47`、`d:\Heming\package.json:1-37`）。

在 `d.89–d.413` 近期迭代中，产品形态经历了明显的聚焦收敛：移除了早期自建多智能体名册、协作辩论页（`collab`）、独立记忆管理页（`memory`）与 IM 通话功能，收口为 **「唯一内置智能体『小鸣 / 和鸣』 + 按工作区分组的多会话 + 本地 Knowledge Vault + 插件/Skill/MCP 能力中心 + 团队名册/任务看板」**（`packages/web/src/App.tsx:118-132`、`packages/web/src/store/ui.ts:14-41`）。

这一收口使底层工程变得扎实，但也遗留了一批路由/文案断裂、本地单机门槛过高以及对比市面主流桌面智能体的交互缺口。

---

## 二、12 类已核实的功能缺陷与用户体验摩擦点

以下每一项均已在 `d:\Heming` 当前源码中逐行核实：

### 缺陷 A（严重）：首跑引导链路断裂与文案/路由错配
1. **默认落点与引导卡脱节**：登录后默认进入 `page: "chat"`（`packages/web/src/store/ui.ts:488-489`），此时无选中会话，`AssistantPage` 仅显示极简空白提示「开始新会话」（`packages/web/src/components/AssistantPage.tsx:53-76`）。而三步引导组件 `<OnboardingCard>` 仅挂载在 `HomePage`（`HomePage.tsx:291-294`），但 `HomePage` **未出现在侧栏常驻导航 `NAV_ITEMS` 中**（`SidebarNav.tsx:26-31` 仅列 `plugins`、`team`、`model`、`vault`），`TopBar` 中的 `<Wordmark>` 也无回主页点击动作（`TopBar.tsx:50`），用户几乎找不到主页入口。
2. **引导目标与指引文案指向已删除页面**：
   - `deriveOnboardingSteps`（`packages/web/src/lib/onboarding.ts:104-131`）第 1 步 `target` 仍设为 `"settings"`（L112，靠 `HomePage.tsx:239` 特判硬转 `"model"`），第 2 步描述仍写 `"在「智能体」页挑一个智能体，发第一句话"`（L117），第 3 步 `target` 设为 `"tasks"`（L128，靠 `LEGACY_ROUTES.tasks` `ui.ts:66-69` 重定向到团队看板）。
   - `ONBOARDING_HOW_TO`（`packages/web/src/components/ux/OnboardingCard.tsx:29-45`）的展开说明仍指示「去『智能体』页挑模型」「打开『对话』页，在左上角挑一个已绑定的智能体」「去『模型 → 智能体』里改」「打开『任务』页」，与现行版本彻底冲突；点击 `AssistantPage` 空态的「新建会话」会调用 `requestNewSessionPicker`（`AssistantPage.tsx:23,69`）跳到左侧边栏弹出菜单，视觉焦点突然横跳。

### 缺陷 B（严重）：强制云端账号门禁阻碍单机个人用户试用
- `AppShell`（`packages/web/src/App.tsx:528-557`）在 `!authUser` 时无条件阻断主界面并回落至 `LoginPage`（`packages/web/src/components/LoginPage.tsx:8-141`）。
- `LoginPage.tsx:8, 140` 明确提示「公开注册在服务端默认 403……账号由团队管理员开通」。对于无后台服务器、只想开箱体验本地智能体/知识库的个人桌面用户，直接被挡在门外。

### 缺陷 C（中-高）：长期/情景记忆「黑盒化」，UI 完全不可管理
- 记忆管理页在收口中被删除（`App.tsx:124`、`store/ui.ts:26-29`：「记忆默认全开、全部在后台自动运行，不再有界面」）。
- 检索全仓 `packages/web/src/components/**/*.tsx` 对 `memoryStore` 的引用，除 `ChatPage.tsx:3483, 3675-3693` 自动读写外，**Web/桌面 UI 中没有任何页面允许用户查看、搜索、编辑、置顶或删除已沉淀的记忆**（仅 `@heming/cli` 保留 `heming memory [list | add | forget]`，`packages/cli/src/index.ts:61-62`）。
- `ContextView.tsx:494-537` 仅被动展示最近几轮「召回/注入/裁掉」了哪些条目，用户发现错误记忆无法就地删改；`StorageUsageCard.tsx:30-34` 也刻意不提供清理入口。

### 缺陷 D（高）：核心状态与回滚检查点深陷浏览器 5MB `localStorage` 泥潭
- `packages/web/src/lib/memory/storage.ts:28-29` 将三层记忆存进 `localStorage`（单键上限 `KEY_SIZE_LIMIT = 1.2MB`）；`/rewind` 文件快照检查点（`packages/web/src/lib/fileEdit/rewindCheckpoints.ts:32-44`，单轮上限 1MB）、技能池、MCP 配置、插件与任务记录全部共用 Chromium 同源 ~5MB `localStorage`。
- `StorageUsageCard.tsx:20-23` 自述：「超配额时 `setItem` 抛 `QuotaExceededError`，各处的兜底都是静默不落」。长任务场景极易静默丢失记忆与回退检查点。

### 缺陷 E（高）：无界工具调用循环风险与不可达死代码
- `packages/web/src/lib/agentStream.ts:33-46, 1448, 2091-2094` 自 `d.350` 起取消了工具轮次上限，主循环写为 `for (let round = 0; ; round++)`（L1448），仅靠单次 180s 超时（`TOOL_CALL_TIMEOUT_MS = 180_000`，L203）与重复相同参数提示（L1908-1911）约束。若模型微调参数持续打转，缺少**硬性连续报错/最大安全轮次熔断器**，存在失控消耗 token 与 API 额度的风险。
- `agentStream.ts:1074-1076, 1313, 2193-2195` 中的 `maxRoundsHit` 与 `budgetHit` 永不置 `true`，但 `ChatPage.tsx:7003-7012` 仍挂载 `<RoundLimitHint>`（`components/RoundLimitHint.tsx:27-50`），形成不可达死分支。

### 缺陷 F（中）：缺少输入内联 `@文件` 补全与用户消息编辑/分叉
- **文件引用步骤冗长**：`FileRefPicker.tsx:11-17` 注释以「已有 `@智能体` mention」为由不做 `@文件`，但多智能体 `@mention` 已移除（`ChatPage.tsx:4572` 仅剩孤立注释），迫使用户每次点 `+` →「工作区文件」→ 弹窗勾选最多 3 个文件（`MAX_FILE_REFS = 3`，单文件 6000 字 / 总计 12000 字，`fileRefs.ts:26-32`）。
- **无用户输入就地编辑与对话分叉（Branching）**：`ChatPage.tsx:6525-6554` 仅允许对助手消息点击「重答（`regenerateFrom`）」，而 `regenerate.ts:9-14, 69-74` 会不可撤销地硬删除该轮及后续所有消息，且明确拒绝带附件消息重答。

### 缺陷 G（中）：系统提示词与工具发现存在隐性截断
- `coreTools.ts:36-56` 列出 16 个内置核心工具（含 `agent_team` 共 17 个），但 `runtimePrompt.ts:27` 的 `MAX_LISTED_TOOLS = 14`，导致「本轮可用工具」列表甚至在零第三方 MCP 时就会把末尾的 `workflow_run`/`agent_team` 折叠为「还有 N 个工具没有列出」（`runtimePrompt.ts:398-408`）。
- `agentStream.ts:57-60` 在总工具数超过 `TOOL_SEARCH_THRESHOLD = 20` 时仅暴露 20 个 schema，挂载 1–2 个常规 MCP 后部分核心工具被迫退化为先调 `tool_search` 才能使用。

### 缺陷 H（中）：缺乏交互式产物预览（Artifacts / Live Preview）与办公件交付
- 输出形态停留在对话流内 `MarkdownMessage.tsx` 与仅支持 ```` ```chart ```` JSON 围栏的 `ChatChart.tsx`（`ChatPage.tsx:6422-6447`）。右侧 `ProgressPanel.tsx`（`ChatPage.tsx:7489-7506`）仅承载进度/流程图/改动清单，缺少类似 Claude Artifacts / Windsurf Live Preview 的侧栏交互式 HTML/React/SVG/Mermaid/原型实时预览与一键导出交付体验。

### 缺陷 I（中）：缺少全局快捷随手问浮窗与并发任务沙箱隔离
- 桌面端虽有 `heming.pet` 桌宠，但点击对话不进主会话历史（`README.md:35`），缺少类似 Cherry Studio `Ctrl+E` 的全局热键迷你随手问/划词工具窗。
- `run_command` 直接在宿主工作区执行（依赖 HITL 确认与 `fileRoots` 边界），缺少 Git Worktree 或容器级隔离，无法安全让多个分支任务并发改动代码而不互相污染。

### 缺陷 J（中）：知识库缺乏本地向量 RAG 与切片引用能力
- `packages/web/src/lib/vault/search.ts:1-9` 仅支持关键词与 CJK 二元组词法匹配（`tag:`/`path:`/`file:`/`line:`），缺少本地 Embedding 向量索引、语义重排与 PDF/Office 长文档自动切片带页码引用；聊天附件 `parseDocument` 也仅截断前 N 字拼入消息（`ChatPage.tsx:5710-5737`）。

### 缺陷 K（低-中）：无障碍（a11y）、弹窗按键冲突与口径漂移
- `ChatPage.tsx:7044-7055` 输入区高度调节条缺少 `tabIndex={0}` 与 `onKeyDown` 键盘调节（而右侧 `ProgressPanel.tsx:236-247` 已规范实现）。
- `ChatPage.tsx:4671-4676` 会话内搜索（`Ctrl+F`）的 `Escape` 监听未判断 `hasOpenModal()` 或阻止冒泡，在弹出上层确认框按 `Esc` 时会误关底层搜索条。
- `README.md:21` 称「会话导出已在本版移除」，但 `ChatPage.tsx:7210-7227` 菜单仍保留「导出这段对话（Markdown / JSON）」；`lib/palette/pages.ts:12` 与 `store/ui.ts:4` 仍留有过期数量注释；`ContextSettingsCard.tsx:43` 上下文设置卡片固定按 `profiles[0]` 计算展示而非当前会话绑定模型。

### 缺陷 L（结构性阻滞）：巨型文件拖累体验迭代效率
- `ChatPage.tsx`（7,530 行）与 `ModelPage.tsx`（4,443 行）将连接、加密、状态、浮层和 UI 全混在一起，导致新增交互特性（对话分叉、`@file` 补全、Artifact 抽屉）耦合成本高、回归风险大。

---

## 三、市面主流智能体横向标杆调研

结合和鸣「原生桌面端 + 本地编程/办公智能体 + 知识库 + MCP 插件 + 团队协作」的复合定位，调研了 4 大阵营共 8 款代表性产品：

1. **Claude Desktop & Claude Code（Anthropic）**
   - **Artifacts**：将生成的 HTML/React/SVG/Mermaid/文档抽取到侧栏交互式预览画布并支持独立版本切换与分享（[instapods](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGmspw5y8vbqXnRN06vtk8yMTCenFgeECfwix-lFlyW-kWcMsUszwNQ88k4bU59-ympjIFlbDTuZUpOajW8cLsyysnicO-64jUEJt91Q-ZxYOetdjMHBBMpndyyVNRC9ua0rnpvpntIXVeHzQ==)、[contextbolt](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGF3--lMam96_Eo7xJw0eP9iE26Y3DCI-ebwvIVt88JXS1D7FFXCOdgG_ySs-ycBTch_qKWZC4Twc8KEZfd1-f1lUyAMJDbvs9Lbg-Trw4LALX0PxfwrJJ1-sUGtySiI8qYOstJ)）。
   - **Projects & Cowork**：Projects 提供持久化指令与文档容器；Cowork 支持桌面端多步后台代理任务（[memorybase](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGlOSIZ5M49XcNmvtGrXw6UHtApB9XqCWX8v6ATbXBckiF9D3hTBzTKusIfhYbi02efqjVPSSLt9tRIfxFr07cqtx66ShvbIMwKSF0Xb7Rd3u51NnKSGKB6JzAZa2ctTOJB8Px58nhL8oyA4eHExtP7WEt8)、[medium](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGLRMliiNolcGeD9v9mLPWQZ-p8s0bkvoOPIlEI_YGpwd74U79M8-S1lVZZPHo6klbD2tB66oCFlji9wXJox7I1qWqvsFKMHgZzIAOA9x-hGj2tGrTNChH8YLTdHD3rHQrahufn7dPkULtlKn03-IcYZhSC-oBxLz7IlGquxyJqVQph4OiEY9WDZgxHZK0Qpt5nZ4HMJ1PU_WJrr5w9jj3RRzQxfrkq4YlNr2HX5Z4DkvAkjg==)）。
   - **Claude Code `/rewind` & Hooks & Background**：`/rewind` 交互菜单区分**仅回滚对话 / 仅回滚代码 / 两者同时回滚**；支持 `PreToolUse`/`PostToolUse`/`Stop` 确定性 Hooks；支持 `Ctrl+B` 一键将阻塞任务切至后台并用 `/tasks` 巡检（[anthropic](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFeG91VMbCD-BZaS-n7s3r7K8NaGO6oHaJLYIgIL9tCzWGCHyM1YtjUqwazcR9hTZAs4aHMsLXcCUpxgm0Tsv6i2SjSQjqoK-UNXvn698evb25Lu8K0fqW2-Ce0fdOJpQuiXT46INvuMvFMO7TdxgbD58Do_iVs2m7aogP4i3oTAytt)、[uxdev](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFU8IGqokJ23vHMIlsPogxsxbkUPDAOGn87q8sF97hqX-j6a1tkPakJRhPuGfTOkPSnXxsRJZeSsjINKPcTtPCrGZfwQhLcFczmjN0tgXOvREotGqoOJXwJJ10TCZn5cSPOCSG-jy2m)、[aidonenow](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFyEtOKq2XnejsDkq4A7NaquuYgwelYzIJK_fi9w6ZZSZTilZVyFLluVexNRFWX0AlhPK0T9CVwDF3KZS5gJwKq34wXE6CAHe9z84zcjR7LslmAQ4etM83a6lBVMMdOwN-yCtk9jAtvkSmIXm3mf3V9)）。
2. **Cursor & Windsurf（Cascade）**
   - **Cursor Checkpoints & Steering & Background Agents**：内置自动状态检查点一键恢复；执行流中随时插话纠偏（Steering）；云端独立分支沙箱运行 Background Agents 并在完成后提 PR（[cursor](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGLE3wAAEXdrn2FYRjBP5mBItXStOZbCPZ1Sx4OHA0m5NIeO1sWbMvnWbBtWVtHtcstPIlP-5JE5tWqR1iZFDcLGD9pcq61ptwjg0JiztBAjuvG6os2K3E-tyMM0Squ51BI)、[madewithlove](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFS8aqDPKUd46BkcuXHi_uHuLJ-FCSDdXyPn06awkZOgng_CDRaHxsWoHgnNcYgzcEVnk_0j30LkayB2UpSJywICLDFr1LKZ-cdAxs3Vz4BgPpMMDJFKXFZonsXWmeEaMpv0Nvxqq7iMaGA8N7M1AtyUtE=)）。
   - **Windsurf Cascade Memories & Live Preview**：记忆支持自动捕获与手动管理，且在面板右上角提供**可视化记忆查看/编辑/清理入口**；规则支持 `Always On / Manual / Model Decision / Glob` 四模式；内置 **Live Preview** 窗格直接联动代码修改（[devin.ai](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGPqdB1sxJiN_Ssmja_nNZ5ZDmp9Eymy7Q7AZyl5dxXL2_5E4uKgH_abHYp3TkeFyKYrYuhkYrrDOa38ShWa2G3t7cYMIIztOpi-YR23DvL6TXRZcV3k7u1x_2h50ftweNI17UNyFSJ3jU0k8n4)、[skillwright](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFoAGELwUQMnNjRyPcj7PMX4k1R4hC4xorgTh1VG_7S2hVEcelPq3txNjPlXBw2z5GT3vDzv76yW_UBgj_HwbtPTJrRHLasMFjpFPKkA2sbSY4wG5yaLD4NaHyu9j9ALh0jWu6NqKmo)、[logrocket](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE80R0MMpvnLR9DaJWwojToe4oxQnUet99Y1pTCBZ4DRdunFTvW36_hUfReGMNt0B2nUc7xB-xWOgyCZdl9I1xxBf92rqDRKfFDnzQCtdglCuk-B8NvTB9hmuxVb4R8_CfLU6_Ry_uOySWsSMO__k1lb-KovoNsqOLeegwp71wS8zz0)）。
3. **OpenAI Codex Desktop / ChatGPT Canvas & OpenHands / Manus AI**
   - **Codex / Canvas**：局部划选改写、行级版本历史回退、以及基于独立 Git Worktree 的并行多智能体分支执行（[openai](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHoTATc1hZZc3Njx78YfS83gABphIfrar9HFJBiNhNogsCaYlrj-sWXytSrs1-BGSUbiRDymXYVQAd-OZdp_dN8S7wtJnybM9cOtspueX6otZPhqKJW7aWpGnsKhHblYHaCPzmOTwlPQ2ADVrwgAn1loPB13A==)、[chatgpt](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHSdubH8A1CcJXtfPwniEL0riSjnceMdiXA8jzZKRUr2Vr4_Qkfbx-hbyWEsyO2LjPmZUyMV9O2FGV2uPDkQx8m9P-Q4_ee6rAhDX7Q13eBwJXkeSStRA2ImawXm63niR5BFQatrCz-gbntFNFHYfs6Bm97uRe7p6CWFw==)）。
   - **OpenHands & Manus**：强调两阶段显式规划（`PLAN.md` 审阅后再执行）、容器/VM 强沙箱、内置实时浏览器/终端视口直播及事件流时间旅行回放（[openhands](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHUTMeJtcaCRfAbHVybyhfLZ1T5GKmT2ibOWOecsbxNE02IsfFMbu8H3ClF2qUCD_UqzLvj6vJincT1iuA9IwyyAgEdd1Pz10aeAjPxqOZwJfB-c3v4-40NM2-iLzZL50Gpf6TmhgsjMtWY09jH7wt8jVs6aj8E98xnaQ==)、[datacamp](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGNH5l8R15Sqly5IU8S-AwLiVHw7-1tgWggYj8NEjX9-aUpHqjg22WNp3fmuX3h_XHOygUhCFewj1D1cx-arVSDu9amk9R6DfukjtBMIInD1B1E-TzMbckVxilsNsV7jVCa)）。
4. **Cherry Studio / AnythingLLM / 国内桌面工作台（Kimi / Doubao Work）**
   - **Cherry Studio**：免服务器注册开箱即用；支持**编辑历史消息并生成对话分支**、**全局热键 Quick Assistant（`Ctrl+E`）与划词工具栏**、**向量化知识库 RAG（带引用来源与匹配度）**、代码/HTML/Markdown 预览（[github-cherry-1](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFX-xD8rPtE5VypACWLLolPxQJQ-TFOMlE0IvKtxAfVJ16KZgVNtWn29hVA1NfAw1WrweZ34oAzz1vYK9EHC0Aj6CMP6lwf5StJVwrXnQ-WzGre9UKrJQ8T_YCx-4HjAD_K-ylKZQaYuOU_0LY=)、[github-cherry-2](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFTGjiC3xGMkK1hxu65oZwSsm83cyMB0_J1GsYC8WEmq10Y5-YrgFl8cj8tPsi0h6Hu4lHnXnvm-Ie8wAFHuspkqhpiPNNEgJhXNU94YWdxEy2W145BCYq3aFwBkKz4ke365Yknb5JXcwNyb7wD5qThtL-UXcOZppFTG_kbuKZD-qywG1BfFWLyEqRzo6TQeFb00GOqHtA=)、[github-cherry-3](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQETMzu9x4FJpTdxJdNKoJFlUFnbo2is2_5PoTlwDY-hCf7hK_6jrRUtRnVFchHc1h8fl4uR2pnv8YdxMiN4zJap9quNi_GpK4VglxP7uqmisfWUKqfGxMiUiR_am3vEHapT1sYMEqorfvagXovh2FGDltVmzJk3m1srYWthNUYif8jingENoRHDksPP8Q0E8K80i2jCjTWFuAxbDMo=)）。
   - **AnythingLLM**：纯本地单包免登录，内建 `llama.cpp` 本地推理与多格式文档 RAG（[anythingllm](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEpf0eqCttaH6LBGXWZW961Lz0uVIW4Iryq3GoI44ut0P7-yJwpOtW-YX51A2tYWGoPcLbSpxz5kbfgqo00JIzSmx3vXvF1CO95SZI-dHg=)）。
   - **Kimi / Doubao Work**：任务导向目标模式、深度思考 vs 轻量模型自动路由，及直接交付可编辑办公产物（`.xlsx/.pptx/.docx/.pdf`）（[kimi](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEhoE4cV_89L561tgjhtmPx0jR2zuUcvPolpiHz0YTCfzQYm1wSIj8y4UOwHonzGs0tJFbYgcNBEut6W1Dz3fwpcTcPOoNVTiQw6cdeSJnvPd1BEVJsPu7WxxcB08GJqA==)、[pandaily](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF1UWzBG72GSQGrotY0-FE96mujLOx5GQUezQfM9ockrCvYhj-eXTla86hCNSb_PKdl8Hi8_IJnhNgjANb4vIcOinZ3wlvN2xfp7jZy22MW2sWEI-CJ30dBJNOb1gkmC1ZNrpSJPfZ8KngPz9o7hnJ2PPtEc1WcL9aPQcMRhDM4oHicBo_j7WuKTUmfnFRQzmURaaH_kgP0ijbZPisd)）。

---

## 四、10 维度核心对照矩阵与差距分析

| 评估维度 | 市面主流智能体标杆能力 | `和鸣 (Heming)` 现状与源码依据 | 差距等级与竞争定位判断 |
|---|---|---|---|
| **1. 上手与首跑体验** | **Cherry / AnythingLLM**：免注册本地直启；**Cursor / Claude**：即开即聊 + 一键导入项目规则 | 强依赖服务端登录且禁止公开注册（`LoginPage.tsx:8,140`、`App.tsx:528`）；默认落到空白 `AssistantPage`，引导卡藏在不可点击到达的 `HomePage` 且文案指向已删页面（`SidebarNav.tsx:26-31`、`OnboardingCard.tsx:29-45`） | **🔴 高差距**：单机开箱门槛高、引导断链，首跑流失率隐患极高 |
| **2. 任务规划与过程透明度** | **OpenHands / Claude Code**：`PLAN.md` 可审阅编辑 + 全流程轨迹回放 | ✅ **优势领先**：具备 `planMode`（`/plan` + `PlanReadyBar`，`ChatPage.tsx:6988`）、`todo_write` 实时清单、`ProgressPanel` 流程图及 `TrajectoryView` 轮次账本（含搜索/失败筛选）。短板：`MAX_LISTED_TOOLS=14` 会截断末尾核心工具（`runtimePrompt.ts:27`） | **🟡 小差距（优势项）**：规划与可观测性已属行业第一梯队 |
| **3. 流式控制与人机协同** | **Cursor / Claude Code**：运行中插话、消息编辑与对话分叉、Hooks | ✅ **护城河**：支持运行中 `steerQueues` 插话排队（`ChatPage.tsx:6895`）、极细粒度的三级安全作用域与目录前缀记住规则（`safetyScope.ts`、`ToolApprovalModal.tsx`）、`.heming/hooks.json`。短板：缺失用户消息编辑与对话分叉（`regenerate.ts:9-14` 硬删且拒带附件） | **🟡 中-小差距**：HITL 安全粒度领先多数竞品，缺分支试错交互 |
| **4. 上下文与记忆管理** | **Windsurf / Cherry Studio**：可视化记忆 CRUD、Glob 条件规则、本地向量 RAG | ✅ 动态模型窗口预算 + `/compact` + `ContextView` 召回诊断。短板：记忆 UI 被删（`App.tsx:124`）；记忆与检查点挤在 5MB `localStorage`（`storage.ts:29`）；Vault 仅词法匹配（`vault/search.ts`）；缺 `@file` 内联补全 | **🔴 高差距**：记忆黑盒化、5MB 配额瓶颈与缺乏向量 RAG 制约长期沉淀 |
| **5. 工具生态与沙箱隔离** | **OpenHands / Codex**：容器或 Git Worktree 沙箱并行执行 | ✅ 内置 Desktop/Scrapling/InfoHub 边车 + MCP Registry + `shell:false` + `agent_task` 并发子代理与 DAG `workflow_run`。短板：并发改动直接落在同一宿主工作区；>20 工具强制折叠进 `tool_search`（`agentStream.ts:57-60`） | **🟠 中差距**：本地工具丰富但缺乏 Worktree 隔离试错能力 |
| **6. 错误恢复与熔断自愈** | **OpenHands / Claude Code**：死循环检测熔断、步数/预算上限、`/rewind` 分离恢复 | ✅ 120s 流空闲/建连双超时、三级上下文收紧重试（`agentStream.ts:2120`）、进程树真杀、`TurnUndoBar` 与 `/rewind N`。短板：`for (let round = 0; ; round++)` 移除上限后缺少连续失败熔断（`agentStream.ts:1448`），`<RoundLimitHint>` 变死代码 | **🟠 中差距**：单次容错极强，但长循环防失控护栏缺失 |
| **7. 产物预览与输出可用性** | **Claude Artifacts / Windsurf / Kimi**：侧栏交互预览 + 一键导出办公文件 | 仅对话流内 Markdown + Shiki + 单一 `chart` 围栏图（`ChatChart.tsx`）；导出菜单与 `README.md:21` 声明相互矛盾 | **🔴 高差距**：缺少侧栏交互式 Artifacts / Live Preview 画布 |
| **8. 多模型、路由与成本控制** | **Cherry Studio / Doubao**：直连任意供应商 Key + 按任务路由 + 清晰计费 | ✅ 内置 `magpie` 7 档候选路由、测速、脱敏及 `ContextView` 真实 token/缓存明细（`llmRoute.ts`）。短板：未解耦直连常规供应商 Key 极简开跑路径；`ContextSettingsCard.tsx:43` 固定按 `profiles[0]` 计算而非当前会话模型 | **🟠 中差距**：路由内核强但零网关上手繁琐，缺单会话预算预警 |
| **9. 全局触达与快捷键** | **Cherry Studio / ChatGPT Desktop**：全局随手问（`Ctrl+E`）与划词工具；完整 a11y | 有 `heming.pet` 桌宠但不进主会话历史（`README.md:35`）；有 `Ctrl+K` 命令面板。短板：无全局随手问浮窗；输入调高条无键盘支持（`ChatPage.tsx:7044`）；`Ctrl+F` Esc 未避让模态框（`ChatPage.tsx:4671`） | **🟠 中差距**：应用内快捷键完善，跨应用桌面触达弱 |
| **10. 团队与跨端协同** | **Claude Team / Dify / Codex PR**：共享提示词/知识库/云端状态同步 | ✅ 团队名册、在线状态、看板、团队知识库及不泄正文摘要动向（`TeamPage.tsx`）。短板：记忆/技能/MCP/检查点全在单机 `localStorage`，换机缺私钥时历史密文显示「本机解不开这条消息」（`ChatPage.tsx:6436`） | **🟠 中差距**：隐私克制但跨设备迁移与配置漫游弱 |

**核心总结**：和鸣在 **HITL 三级安全域、文件写盘备份回滚、多候选路由、`ContextView`/`TrajectoryView` 透明观测与确定性 Eval** 上拥有比一般套壳软件更深的工程护城河；最需要补齐的是 **首跑闭环 + 单机免登录（Phase 0）、记忆 UI + 迁出 `localStorage`（Phase 2）、Artifacts 侧栏 + `@file` + 分叉 + 向量 RAG + 全局随手问（Phase 2–3）**。
