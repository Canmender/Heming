# 和鸣（Heming）最终 Top 10 最重要最好用功能权威白皮书

> **权威结论声明**：本白皮书为和鸣产品委员会经两轮交叉调研（第 1 轮全球 18 项前沿功能雷达与 10 项初案提案 + 第 2 轮三路独立侦察：**高频留存实证线**、**桌面端独占超能力线**、**魔鬼代言人淘汰线**）后做出的**最终淘汰与终选拍板文档**。  
> **红线约束**：本阶段仅沉淀产品定案与工程复用设计，**严禁修改任何业务源码**；所有能力均严格遵守和鸣四大产品底线：**唯一内置智能体「和鸣」**、**E2E 本地隐私优先**、**`magpie` 统一网关出口**、**去 IM 化团队边界与 Editorial Ink 3.0 克制美学**。

---

## 一、多轮调研与淘汰复盘账本（Elimination Ledger）

2025–2026 年 AI 桌面工具退订潮给出了一致实证：**Demo 期炫技的弹窗、长篇大论的“自我感动日报”、黑盒高耗的自动后台动作，往往在 3–7 天内被用户关闭甚至引发卸载**；真正决定 Day 30 / Day 90 留存的，是「**全局热键零切窗进入、本地批处理与系统级跨应用不可替代性、异步可控待拍板、账目透明与秒级可逆**」。

据此，产品委员会对第 1 轮提案 `P01–P10` 进行了冷酷减法，并从第 2 轮侦察中提拔 5 项高留存真刚需补位上位：

| 处置类别 | 原提案 / 候选能力 | 最终裁决 | 核心淘汰 / 合并 / 上位依据（实证与红线） | 归属去向 |
| :--- | :--- | :--- | :--- | :--- |
| **淘汰** | **P06 · 无 Bot 实时系统录音会议纪要** | **踢出核心 Top 10** | 1. **OS 权限与稳定性雷区**：macOS/Windows 系统音频回环权限易被系统更新静默吊销（录成空文件）；<br/>2. **合规与包体积黑洞**：多方通话未全员告知存在 CIPA 等隐私合规诉讼风险，且捆绑端侧流式 ASR 属 L5 工程黑洞。 | 降级为未来可选插件：仅支持拖入**本地已有的录音文件**离线转写，不进核心主干。 |
| **淘汰** | **P09 · 每日工作胶片（Daily Work Filmstrip）** | **淘汰** | 典型“开发者自我感动”功能：Rewind/Limitless 实证用户下班只想关机，根本不看横向长卷回放，3 天即吃灰。 | 砍掉胶片 UI；需要复盘时直接用极简 `/daily` 按需生成脱敏文字简报。 |
| **淘汰** | **P10 · 被动本地记忆偶遇弹窗（Vault Serendipity）** | **淘汰弹窗形态** | 主动插话推荐旧笔记信噪比极低，且纯向量检索易误推“已被新决策推翻的旧结论”（Mem.ai 教训），很快被用户静音。 | 转为**可控记忆面板 + `@Vault` 显式精确溯源**（并入 **#10**）。 |
| **淘汰** | **P01（部分）· 屏幕顶边 24px 常驻拖放热区** | **淘汰顶边热区** | Windows 无物理刘海，屏幕顶边高频承载浏览器/IDE 标签页与窗口关闭按钮，常驻顶部拖拽热区极易导致日常误触（NotchNook 高频差评）。 | 拖拽投喂区收回至**按热键才出现的浮窗内部**（并入 **#1 QuickAsk 2.0**）。 |
| **合并降噪** | **P02 · 自由生成 HTML/JSX 微应用（Artifacts）** | **降维并入对话卡片** | 实证显示大模型实时吐完整 HTML/JSX 延迟高、易错位且“用户不想帮 AI 调前端样式”，多数对比场景不如秒出的 Markdown 表格高效。 | 禁用自由长 HTML 生成，降维为**固定轻量 Schema 对比/表单卡**，复用 `ArtifactPreviewPanel.tsx` 与 `widgetTheme.ts`。 |
| **合并降噪** | **P08 · 独立心流结界（Flow Shield）** | **并入灵动岛静音档** | 单一“免打扰开关”不足以占用 Top 10 独立席位，容易造成状态入口碎片化。 | 原生收编为 **#2 灵动岛** 的「静音蓄水档」（蓄积 P1/P2，只放行 P0 审批）。 |
| **合并降噪** | **P04 · 剪贴板后台常驻嗅探第六感** | **改为热键按需读取** | 后台常驻监听剪贴板极易引发用户“被窥探密码/凭证”的隐私焦虑与脉冲视觉噪音。 | 取消后台轮询监听，改为**按下全局热键瞬间按需读取剪贴板/当前窗口**（并入 **#1 QuickAsk 2.0**）。 |
| **合并降噪** | **P03（部分）· 《单向街》长文版编辑部晨报** | **砍掉长文，保留队列** | 冗长晨报容易沦为“又一份未读邮件”；但夜间/后台异步执行长任务是高频硬刚需。 | 保留异步队列底座，简报硬性瘦身为 **≤3 条待拍板清单**（升级为 **#3**）。 |
| **补位上位** | **全局热键微指令 + 选窗直诊（QuickAsk 2.0）** | **升为 `#1` 入口** | 日均触发 10–30 次的最高频零切窗肌肉记忆入口（Raycast/Wispr 实证），网页 AI 无法直接读取任意桌面窗口 UIA 语义。 | 独立占 **#1**。 |
| **补位上位** | **批量本地文件语义整理 + 零泄密表格工作室** | **升为 `#4` 护城河** | 网页上传受限且发票/合同/财报不能出本机；结合内置 CPython + 本地 Ollama 是桌面端绝对降维打击（Claude Cowork 实证周省 3–5 小时）。 | 独立占 **#4**。 |
| **补位上位** | **透明成本/缓存仪 + 独立 `/rewind` 时光机** | **升为 `#6` 信任底座** | 2025–2026 退订潮首要原因就是“计费黑盒/缓存失效突扣费”与“改坏不敢放权”，透明度与秒退能力直接决定用户敢不敢重度使用。 | 独立占 **#6**。 |
| **补位上位** | **Magpie 智能路由、多号容错与 PII 脱敏网关** | **升为 `#8` 本地枢纽** | 桌面端独占本地代理优势：429 限流无感切号、轻活走 Ollama 零花费、敏感字段出站前本机掩码，省钱又保命。 | 独立占 **#8**。 |
| **补位上位** | **跨应用结构化工作流宏 + 独立同行预检 & 溯源脑库** | **升为 `#9`、`#10`** | 将已打包的 `scrapling`（16 工具）+ `windows-mcp`（20 工具）串联成可靠自动流；交付前跨模型低误报预检 + 精确文件/行号/页码溯源彻底消灭审核税。 | 独立占 **#9** 与 **#10**。 |

---

## 二、和鸣最终 Top 10 最重要最好用功能（`#1`–`#10` 精排）

---

### `#1` 全局热键零摩擦微指令 + 按需选窗直诊（QuickAsk 2.0）

- **核心定位与使用频次**
  - **定位**：和鸣面向全操作系统的第一肌肉记忆入口——在任意软件（IDE、浏览器、Word、终端、微信/飞书文档）中按下全局热键即呼即用，完成局部改写、报错直诊、当前窗口上下文提问或文件投喂，用完即走。
  - **频次**：**10–30 次/天**（全产品最高频触发入口）。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **消灭最大时间黑洞**：日常 70% 的 AI 交互都在重复「选中/截图 → `Alt+Tab` 切进 AI 窗口 → 粘贴 → 写前缀背景 → 等结果 → 复制回去覆盖」。Raycast Quick Actions 与 Superhuman 案例实证，把这套 6 步动作压缩成 1 个全局热键，单周即可省下 3–4 小时碎片切换摩擦。
  - **桌面端不可替代性**：网页版 ChatGPT/Claude 受浏览器沙箱隔离，既无法跨应用原位回填文本，也看不见当前 VS Code 报错弹窗或桌面软件的界面控件树；QuickAsk 2.0 通过系统级按需读取，实现真正的“你在哪干活，和鸣就在哪接手”。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **零后台窃听，按需唤醒**：平时屏幕上无任何悬浮球或划词浮条。仅当用户按下全局热键（默认 `Alt+Space`，支持自定义）时，屏幕中央浮出一枚轻量宣纸微窗（端砚深色模式同步），1px `--c-border` 描边，无多余 Chrome。
  - **三源上下文按需单键挂载**：唤醒瞬间在本地自动预读三类上下文徽标（**未按热键绝不读取**）：
    1. `[当前窗口]`：通过 UIA 树抓取前台窗口标题与可见文本/报错摘要；
    2. `[剪贴板]`：仅在用户按热键这一刻读取一次剪贴板（本地正则自动跳过密钥/Token 格式，不自动上云）；
    3. `[浮窗内拖放区]`：浮窗底部预留 44px 虚线发丝投喂区（取代易误触的屏幕顶边热区），把文件/URL 拖进浮窗即可附带上下文。
  - **单键直达与原地回填**：支持快捷动作芯片（`直诊报错` / `润色并回写` / `查 Vault` / `转入主会话`），按 `Esc` 秒隐归还焦点给原应用，不留历史垃圾窗口。
- **复用和鸣真实底层模块**
  - `packages/desktop/quickAsk.js` & `packages/desktop/quick-ask.html`（已具备独立沙箱化浮窗、`alwaysOnTop`、`globalShortcut` 与最小白名单 IPC `quickask:query / results / transfer / close`）
  - `packages/desktop/preload.js` 暴露的 `window.__heming_quickAsk` 与 `packages/web/src/lib/vault/quickAskBridge.ts`（主窗混合检索转发桥）
  - `packages/desktop/bundled-runtime.js` 内置的 `windows-mcp`（只读白名单工具 `Snapshot` / `Screenshot`，定义于 `packages/web/src/lib/mcp/presets.ts`）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：扩展 `quickAsk.js` 支持热键触发瞬间读取一次 `clipboard` 与前台窗口只读 `Snapshot` 上下文，并在 `quick-ask.html` 增加单文件/URL 拖放槽与「复制 / 转入主会话」双按钮。
  - **避坑红线**：**严禁后台轮询监听剪贴板**；**严禁 Hook 鼠标划词弹气泡**；回填目标应用前若涉及自动按键粘贴（`Type`/`Click`），必须由用户显式点按触发，绝不静默覆盖原窗口内容。

---

### `#2` 松烟墨双形态灵动岛（Dynamic Island：跨窗状态中枢 + 岛内 HITL Diff 审批 + 心流静音档）

- **核心定位与使用频次**
  - **定位**：跨页面、跨应用统一的智能体在场脉搏与微型决策闸门——把原本散落在对话页的横幅、审批弹窗、后台任务进度与心流静音收拢为一枚「平时如砚边一点墨，有事则化岛而鸣」的物理锚点。
  - **频次**：**全天候持续在场**，单日主动交互 **8–20 次/天**。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **解决“离开窗口即失明”**：用户派智能体翻 30 个文件或跑单测后，90% 会切去 IDE 或浏览器继续工作。如果没有跨窗状态中枢，用户要么干等焦虑，要么忘了审批导致后台卡死。
  - **就地审批防心流打断**：在灵动岛内直接预览截断 Diff 并点「允许 / 拒绝」，省去了切回主窗口、找对话、关模态框的重度上下文切换，是支撑“多任务并行而不乱”的关键交互支架。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **双形态互斥接力**：主窗聚焦时嵌在 `40px` 顶栏正中央（高 `28px` 形态 A，不增加顶栏高度）；主窗失焦或最小化且存在活跃任务时，平滑接力为桌面置顶透明悬浮胶囊（形态 B，默认 `focusable: false` 与透明区鼠标穿透，绝不打断 IDE 打字）。同一时刻屏幕最多只存在一个灵动岛。
  - **松烟墨材质 + `<3%` 朱砂预算**：采用 `--g-dark` 反相墨色底面与 1px 顶部高光，数字跳变全程使用 `tabular-nums`；日常运行仅显示左槽状态脉搏 + 右槽单指标（如 `轮次 3 · shell_run`）。
  - **岛内 HITL Diff 审批（P0 最高优）**：遇到写文件或执行命令待确认时，温柔展开显示风险标签、文件路径与 3–5 行核心 Diff，提供「允许此项 / 拒绝 / 进主窗看全量」三键裁决。
  - **原生心流静音档（原 P08 收编）**：点击胶囊右侧静音铃铛进入「心流蓄水模式」，岛体缩为安静微点，拦截所有 P1/P2 普通进度与团队通知并在后台蓄水，仅在遭遇 P0 阻塞审批时以极轻朱砂点提示，出关后一次性呈递折叠摘要。
- **复用和鸣真实底层模块**
  - `docs/levelup/03-dynamic-island-design.md` 完整工程设计规范（`useIslandStore`、`PriorityScheduler` P0–P4 仲裁、`lib/island/adapters.ts`）
  - `packages/web/src/components/TopBar.tsx`、`packages/desktop/title-bar.js`
  - `packages/desktop/plugin-host.js` / `plugin-window.js`（已验证的 Electron 透明穿透 `setIgnoreMouseEvents` 与多屏 DPI 钳制经验）
  - `packages/web/src/store/hitl.ts`（`useHitlStore`）、`packages/web/src/lib/hitl/preview.ts`、`packages/web/src/lib/fileEdit/patchPreview.ts`、`packages/desktop/notify-bridge.js`（与系统通知互斥去重）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：先上线形态 A（顶栏居中 `28px` 胶囊 + P0 HITL 岛内审批 + 心流静音开关），再跟进形态 B 桌面独立悬浮窗（独立最小权限 `island-preload.js`，仅发 `decision intent` 回主窗）。
  - **避坑红线**：**绝不悬停即炸开**（Hover 需 `280ms` 去抖且仅预览 Compact，Expanded 必须点击或 P0 触发）；**禁止大面积渐变、霓虹与磨砂玻璃滥用**；**禁止同时弹出灵动岛与 Windows 托盘重复通知**。

---

### `#3` 异步后台任务队列 + ≤3 条待拍板简报（Async Queue & Actionable Briefing）

- **核心定位与使用频次**
  - **定位**：把人类从“盯着流式输出一行行干等”解放为“同时派发多条后台工单、只看结论和待拍板动作的总编/Tech Lead”。
  - **频次**：**3–8 次/天**（长耗时调研、多文件重构、夜间/午休后台任务）。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **消除等待摩擦**：Claude Code `Ctrl+B` + `/tasks` 与 Cursor Cloud Agents 实证表明，把 5–20 分钟的检索、脚本验证、多文档汇总转为后台异步队列，重度用户周均节省高达数小时至十余小时，留存粘性显著高于纯同步对话产品。
  - **克制信息过载**：上一轮提出的“《单向街》长文晨报”之所以被降噪，是因为人一旦连续 3 天收到 800 字 AI 日报就会直接忽略。唯有把交付物压缩成 **≤3 条「可执行/待拍板卡片」**，用户才会每天点开。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **一键转后台（Send to Queue）**：对话执行超过预设时长或派发子任务时，支持随时「转入后台继续」，主会话立即可开新话题，互不阻塞。
  - **首页/队列极简简报（硬限 ≤3 条）**：在 `HomePage` 既有待处理区只展示高信噪比行动卡片，每条严格限定「**1 句结论 + 影响面数字 + 1 个拍板按钮**」（如：`[夜班测试] 跑通 42/43 用例，1 处边界补丁已备好 → [看 Diff 合入]` / `[竞品抓取] 定价页 2 处变更 → [写入 Vault]` / `[失败告警] 接口超时已重试 2 次 → [重试/放弃]`），绝不展示长篇过程日志。
  - **诚实断电恢复**：应用重启或异常中断后，明确标注「被中断的后台任务与已执行步数」，绝不静默消失或伪造“已完成”。
- **复用和鸣真实底层模块**
  - `packages/web/src/lib/agentRuntime/subagentJobs.ts`（已实现全局并发上限 `SUBAGENT_MAX_ACTIVE = 5` 的队列、中断恢复元数据落盘与未交付缓冲 `takeUndeliveredJobs`）
  - `packages/web/src/components/PendingJobBadge.tsx`、`packages/web/src/components/SubagentRuns.tsx`、`packages/web/src/components/home/NeedsAttention.tsx`
  - `services/agent-pipeline/`（可结合 `DESIGN.md` 中的异步任务编排、步数预算与持久化能力做长任务下沉）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：打通 `subagentJobs.ts` 的「主对话一键后台化」入口，并将 `NeedsAttention.tsx` 改造为严格最多显示 3 条的「待拍板行动简报」（超出折叠进任务抽屉）。
  - **避坑红线**：**严禁把后台流水账直接倾倒进首页**；**严禁未经 HITL 在后台静默修改主工作区关键文件**（写任务必须进 Worktree 或挂起待拍板）；遵守 `subagentJobs.ts` 既定红线——敏感结论文本不写入明文 `localStorage`。

---

### `#4` 批量本地文件语义整理与零泄密表格工作室（Batch Local File & Zero-Leak Tabular Studio）

- **核心定位与使用频次**
  - **定位**：网页版 AI 绝对干不了的桌面端核心护城河——直接接管本地文件夹中的数十至数百份发票、合同、PDF 论文、日志与万行级 CSV/Excel 表格，在**数据零出域 / 可预览可回滚**的前提下批量清洗、归类与可视化。
  - **频次**：**2–5 次/天**（周均 10+ 次高频刚需批处理）。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **真实生产力 ROI 极高**：Claude Cowork 实测显示，知识工作者用 AI 批处理本地目录（整理 Downloads、发票 PDF 抽字段入 Excel、大日志过滤）日均节省 30–60 分钟。
  - **企业与合规硬需求**：财务报表、HR 名单、客户合同、未脱敏业务日志**物理上不能上传公网 SaaS**。和鸣内置独立 CPython 运行时与本地 Ollama 回环连接，让敏感表格清洗与可视化完全在用户硬盘和本机内存内闭环完成。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **批次工作单（Dry-Run Preview First）**：拖入文件夹或选定目录（通过 `pickRoot` 授权）后，和鸣先在对话流生成一张固定结构的「**批处理预演表**」（原路径 → 目标文件名/分类/提取字段），支持逐行取消勾选，**确认后再落盘**。
  - **零泄密表格实验室**：面对十万行 CSV/Excel，由和鸣生成并调用本机内置 CPython 脚本完成清洗、透视与异常值统计（**原始明细行不塞进云端 LLM 上下文**，仅把 Schema 与脱敏样本送给模型推理脚本），随后调用本地图表引擎直接在宣纸画布输出 `tabular-nums` 统计卡片与导出 `.html` 报告。
  - **极密文件全离线档**：勾选「纯本机模式」时，OCR/摘要/命名全部路由给本机 Ollama，断网或内网环境照常运行。
- **复用和鸣真实底层模块**
  - `packages/desktop/preload.js` 暴露的 `window.__heming_files`（`file:pick-root`、`glob`、`grep`、`read`、`write`、`image`、`undo`、`backups`、`reveal`）与 `packages/web/src/lib/fileEdit/tools.ts`（含 `file_undo`）
  - `packages/desktop/bundled-runtime.js` 自包含 CPython 3.12（`packages/desktop/runtime/python/python.exe`）与 `window.__heming_shell`（`shell-run.js` 受限工作区命令执行）
  - `packages/desktop/chart-fs.js`（`window.__heming_chart`，固定安全写盘 `~/Heming/charts/*.html`）与 `packages/desktop/export-fs.js`
  - `packages/desktop/vault-fs.js`（`window.__heming_vault`）与本机 Ollama（配合 `magpie` 网关）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：推出「目录语义整理（预演表确认 + 一键应用 + `file_undo` 批量撤回）」与「本地 CSV/Excel 自动生成 Python 清洗脚本 + 图表导出」两个开箱即用工作流。
  - **避坑红线**：**严禁未经过 Dry-Run 预演直接批量重命名或删除本地文件**；**严禁把超长表格原文直接拼入云端 Prompt**（防止泄密与爆 Context）；严格受 `path-guard.js` 路径沙箱与 `isTrustedSender` 校验保护，禁止目录穿越。

---

### `#5` Git Worktree 平行宇宙对比与原子合入（Worktree Split-Reality Preview）

- **核心定位与使用频次**
  - **定位**：把极客且易错的 `git worktree` 命令包装成直观的“方案试衣间”——同一复杂需求同时在两个隔离分支工作树里试跑（甚至绑定两家不同模型 PK），跑完单测与构建后同屏比对真实 Diff，满意哪套一键合入，另一套瞬间销毁零残留。
  - **频次**：**1–3 次/天**（研发重构、高歧义架构改造、多文风/多方案对比）。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **消除“改坏主分支”恐惧**：单线 Coding Agent 最大的心理阻力在于“放手让它改 8 个文件，改错了还得手动 `git reset` 擦屁股”。Worktree 隔离让用户敢于把更大胆的重构任务交给和鸣。
  - **全网最低落地成本的王牌 ROI**：和鸣底层最难的 Git Worktree 创建、Diff 采集、应用补丁合入与沙箱清理 IPC **已经在源码中全部实现**，补上双栏 UI 即可立刻转化为强传播力的差异化杀手锏。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **手动按需触发（严防默认双倍烧钱）**：绝不在每次普通对话默认开双分支（避免双倍 Token 与耗时）。仅在用户输入栏点击「开启双宇宙对照（Split-Reality）」，或面对高歧义任务点击和鸣提议按钮时才创建双工作树。
  - **宣纸双栏对比卡**：跑完各自隔离验证后，同屏并排展示固定 Schema 对比卡：**宇宙甲 vs 宇宙乙**（改动文件数、增删行数、单测/构建 PASS 状态、核心策略差异摘要、模型标识），点击行内文件展开统一 Diff。
  - **原子裁决**：单选「采纳宇宙乙并清理甲」瞬间合入当前主工作区；或点「全部丢弃」，主目录毫发无伤。
- **复用和鸣真实底层模块**
  - `packages/desktop/preload.js` 已完整暴露 `window.__heming_worktrees`（`check` / `create` / `diff` / `merge` / `discard` / `list`），后端对应 `packages/desktop/file-fs.js`（已内置 `isTrustedSender` 与随机分支名保护）
  - `packages/web/src/lib/worktree/bridge.ts`（前端桥接层）
  - `packages/desktop/shell-run.js`（在各自 Worktree 目录下执行真实 `test` / `build` 自证）与 `packages/web/src/lib/agentRuntime/subagent.ts`
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：基于 `lib/worktree/bridge.ts` 先上线「单宇宙隔离试跑 → Diff 验收 → 合入/丢弃」闭环，紧接着开放「双宇宙同屏对比 + 双模型 PK」。
  - **避坑红线**：**禁止默认全量自动双跑**（Token 成本翻倍且拖慢简单任务）；非 Git 目录通过 `worktree:check` 自动优雅隐藏开关；所有孤立未合入的工作树必须在列表可随时清理，防止磁盘泄露。

---

### `#6` 透明成本/缓存仪 + 独立时光机回滚（Transparent Cost/Cache Meter & `/rewind`）

- **核心定位与使用频次**
  - **定位**：用户的“预算仪表盘与防翻车后悔药”——实时看清上下文占用、Prompt 缓存命中率与断裂元凶，并在任意轮次发现方向跑偏时，独立于 Git 一键把**文件状态 + 对话历史**同步秒退回任意历史检查点。
  - **频次**：上下文/费用日均关注 **5–10 次**；时光机回滚 **1–3 次/天**。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **直击 2025–2026 退订潮核心痛点**：Cursor / Claude Code 社区大量复盘指出，用户弃坑的首要原因并非模型不聪明，而是“Prompt Cache 悄然失效导致账单突然翻倍”以及“AI 连续改错 3 轮后找不到干净退路”。
  - **透明与可逆 = 信任复利**：当用户随时看得到“为什么这轮变贵 / 上下文何时该压缩”，且随时有“一键退回第 3 轮前”的确定性兜底，才会放心把复杂长程任务托付给和鸣。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **静默态克制，临界态亮灯**：遵循既有设计口径——上下文 `<30%` 或 `<1500 tokens` 时静默隐身；到达 `80%` 预警时在输入栏或灵动岛以 `tabular-nums` 温和提示 `上下文 82% · 点击 /compact 释放`，展开浮层即可看到**本次会话估算消耗、缓存命中率与缓存断裂警示**（如：`第 6 轮因动态加载工具导致前缀缓存失效`）。
  - **时间轴一键时光机（`/rewind`）**：输入 `/rewind` 或点击消息旁回溯节点，展示最近检查点清单（含每轮改动文件列表、已执行过的外部命令诚实提示），确认后**同步回滚本地文件内容与对话边界**，并把当时的提问自动填回输入框供微调重发。
- **复用和鸣真实底层模块**
  - `packages/web/src/lib/agentContext/contextMeter.ts` & `packages/web/src/components/ContextMeter.tsx`（已有 `quiet / ok / warn / full` 四级阈值逻辑）
  - `packages/web/src/lib/promptCache/breakDetection.ts` & `fingerprint.ts`（已移植 `systemHash / toolsHash / cacheControlHash` 逐回合断链检测，直接定位工具变化导致的缓存失效）
  - `packages/web/src/lib/fileEdit/rewindCheckpoints.ts`（已实现每轮写前快照、对话边界 `afterMessageId` 与 `commands` 记录）
  - `packages/web/src/components/TurnUndoBar.tsx` & `packages/web/src/components/RollbackList.tsx` & `packages/web/src/components/SessionChangesBar.tsx`
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：将 `breakDetection.ts` 采集的 `cacheBreak` 原因接进 `ContextMeter.tsx` 悬停/点击明细卡，并在消息时间轴上为 `rewindCheckpoints.ts` 增加可视化「回到此轮前」快捷入口。
  - **避坑红线**：**诚实报告边界绝不欺骗用户**——对于 `run_command` 等绕过 `file_write/edit/patch` 的副作用及超过 `200k` 字符/二进制文件，必须按 `rewindCheckpoints.ts` 既定口径如实列出命令清单与跳过原因，绝不谎称“已全部无损撤销”；用量数字明确标注估算口径，不假称精确账单。

---

### `#7` 对话蒸馏工坊：一键铸造个人与团队技能（Conversation-to-Skill Forge）

- **核心定位与使用频次**
  - **定位**：把用户在对话里历经 10–20 轮才调通的复杂工作流，一键蒸馏为结构化、带参数槽位与权限标注的 `SKILL.md` 实体技能，并支持一键绑定 `/命令` 或晋升到团队共享规范库。
  - **频次**：个人铸造 **2–5 次/周**；已铸造技能复用 **5–15 次/天**。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **打通长期程序性记忆复利**：95% 的用户不会从零手写 `SKILL.md` 或 `.heming/commands/*.md`。如果每次遇到类似周报汇总、发版前检查、财报清洗都要重新“从头教 AI 一遍”，工具永远只是临时聊天框；一旦用户在和鸣里攒出 10 个顺手的专属 `/命令` 与团队技能，迁移成本与黏性将呈指数级上升。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **去繁就简，拒绝“玄学炼丹”**：砍掉夸张的动画仪式，在多轮成功对话底部提供克制的「沉淀为技能」按钮。
  - **四步自动化蒸馏卡**：点击后后台自动完成——① **剪枝去错**（剔除中途报错与无效试错回合）；② **参数抽提**（将硬编码路径/日期/URL 转为 `{{target_dir}}` 等变量）；③ **安全标定**（自动标注所需工具权限，严禁夹带密钥与个人隐私）；④ **一键落盘与绑定 `/命令`**（同时写入 `SKILL.md` 与可选 `.heming/commands/<slug>.md`）。
  - **个人 → 团队共享晋升**：遵循和鸣「个人试错私密留存，确认脱敏后晋升团队」边界，支持一键发布至团队知识/技能共享区（`doc/rule/skill`），供同组人只读订阅复用。
- **复用和鸣真实底层模块**
  - `packages/web/src/lib/skills/markdown.ts`（`parseSkillMarkdown`、`skillToMarkdown` 往返保真）、`packages/web/src/lib/skills/store.ts`（`SkillPool`）& `router.ts`
  - `packages/web/src/lib/agentRuntime/customCommands.ts`（`.heming/commands/<name>.md` 自动映射为 `/name`）
  - `packages/web/src/lib/memory/review.ts`（`containsSensitive` 敏感信息拦截逻辑参考）
  - `packages/web/src/lib/team/teamKnowledgeShare.ts` & `docs/levelup/02-team-optimization-plan.md` 规划的团队 `doc/rule/skill` 晋升与订阅通道
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：在会话动作条新增「导出为技能/命令」，调用轻量总结流生成可编辑 `SKILL.md` 预览卡（含 `triggers` 与安全声明），保存即刻在 `/` 面板与技能池生效。
  - **避坑红线**：**落盘前必须过敏感凭证拦截（`containsSensitive`）**，防止把对话里的临时 API Key、内部地址或私人信息蒸馏进技能模板；晋升团队库前必须经过人工 Diff 预览确认。

---

### `#8` Magpie 智能模型路由、多号无感容错与出站 PII 脱敏网关

- **核心定位与使用频次**
  - **定位**：和鸣独有的本地 AI 交通枢纽——所有模型请求统一走本地 `magpie` 网关，按任务复杂度与隐私等级自动分流（本地 Ollama / 快速低价模型 / 旗舰推理模型），遭遇 `429` 限流无感切号，并在请求出站前完成本地敏感信息掩码。
  - **频次**：**每次 LLM 调用 100% 经过（日均几十至数百次无感护航）**。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **网页端绝对做不到的“不断流 + 省钱 + 保隐私”**：网页端只要触发厂商 Rate Limit 就当场报错中断，且用户无法在发往云端前统一清洗手机号、身份证号、API Key、内部 IP。桌面端本地网关把这三大顽疾一次性透明解决，长任务运行成功率与用户安心感飙升。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **三档意图分流开关**：「智能路由（默认）/ 纯本地绝密（仅 Ollama）/ 旗舰强制」，无需用户在 20 个模型下拉框里每次手动挑。
  - **无感容错与轻微脉动提示**：主账号或某通道触发 `429`/超时时，网关在毫秒级切到备用账号/同级模型续跑，灵动岛仅在必要时轻闪一次 `已切换备用通道 · 任务继续`，绝不中断当前长流。
  - **出站 PII 本地掩码芯片**：发送含代码配置或业务文档的请求前，本地正则/轻量分类器自动将 `sk-...`、`Bearer`、银行卡/手机号/内网凭证替换为可逆占位符（如 `[[MASK_SECRET_1]]`），云端模型返回后再在本地还原展示给用户，**真实密钥全程不离本机**。
- **复用和鸣真实底层模块**
  - `packages/desktop/magpie-proxy.js`（监听回环 `127.0.0.1`，反代转发至 `127.0.0.1:3425` 上游并自动剔除浏览器 Origin/Referer 痕迹与管理 widget 白名单）
  - `packages/desktop/magpie-host.js`、`packages/desktop/magpie-domestic.js`、`packages/desktop/magpie-cli.js`
  - `packages/desktop/preload.js` 暴露的 `window.__heming_magpie` 与 `packages/desktop/secret-store.js`
  - `packages/web/src/lib/magpieHost.ts`、`packages/web/src/lib/magpieCli.ts`
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：在 `magpie` 网关请求前层挂载可配置的出站脱敏中间件（先覆盖高确定性密钥/Token/常见 PII 正则 + 本地占位符回填），并在客户端重试策略补齐 `429` 账号池自动轮转与任务级快/强模型路由标签。
  - **避坑红线**：**严格坚持「`magpie` 单一模型出口」架构**，禁止业务代码绕过 `magpie` 直连外部模型；出站脱敏占位符必须与 `promptCache` 前缀稳定性兼容（只替换用户动态消息体，绝不随意扰动系统前缀导致缓存断裂）。

---

### `#9` 跨应用结构化工作流宏（Scrapling + Windows-MCP 自动化流水线）

- **核心定位与使用频次**
  - **定位**：打破“网页归网页、桌面软件归桌面软件”的孤岛——用自然语言把高韧性网页抓取（含登录态/反爬页）与 Windows 原生桌面 UIA 操作连成可重复执行的跨应用自动化流水线，高危写步骤由 HITL 兜底把关。
  - **频次**：**3–6 次/天**（竞品/行业情报采集入表、跨系统数据搬运、常规桌面重复操作）。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **告别脆弱的纯视觉点击**：业界多数桌面自动化依赖高频截屏 + 坐标点击，分辨率一变或窗口稍微偏移就点歪，且每步传大图极贵极慢。和鸣已将自包含的 `scrapling`（16 个 MCP 工具）与 `windows-mcp`（20 个 MCP 工具，基于 Windows UI Automation 结构化树）打进安装包开箱即用，速度更快、准确率更高、且可自然沉淀为 **#7** 的可复用技能。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **步骤可视、只读先行**：规划阶段用简洁序号列出流水线步骤（例如：`1. Scrapling 只读抓取竞品价目页 → 2. 本地解析对比增量 → 3. [需审批] 填入本地 Excel 并发送团队待办`）。
  - **UIA 语义优先，截图兜底**：优先通过 `Snapshot` 读写桌面控件语义树，仅在自定义绘制界面时补充局部截图。
  - **写操作自动停在 HITL 闸门**：所有只读抓取自动放行；一旦涉及 `Click` / `Type` / `PowerShell` / 网页表单提交等副作用操作，自动暂停并通过 **#2 灵动岛** 或主窗确认卡等待人类点击放行。
- **复用和鸣真实底层模块**
  - `packages/desktop/bundled-runtime.js`（打包自包含 CPython 3.12 + `windows-mcp` + `scrapling`，`runtime/python/python.exe` 零用户配置开箱即用）
  - `packages/web/src/lib/mcp/presets.ts`（`SYSTEM_MCP_SERVERS` 唯一事实来源：已严格区分只读白名单 `safeTools`，明确将 `Click/Type/PowerShell/Registry` 与 `browser_actions/evaluate` 隔离在人工审批之外）
  - `packages/desktop/mcp-stdio.js`（`window.__mcp_stdio` stdio 子进程管理与取消通道）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：打通“预置高价值宏模板”（如 `Scrapling 抓网页正文 → 写入 Vault 指定目录`、`抓取数据 → 本地 Python 清洗入表`），并支持与 **#7** 联动把跑通的宏保存为 `/命令`。
  - **避坑红线**：**绝不放宽 `presets.ts` 的 `safeTools` 只读白名单**——`Process`、`Clipboard`、`PowerShell`、`Registry`、`Click`、`Type` 及 `browser_actions` 必须永久受控于用户显式启用与 HITL 审批；外部网页抓取内容进入上下文时必须维持 Prompt Injection 隔离边界。

---

### `#10` 交付前独立同行预检 + 可控溯源脑库（Pre-Flight Independent Critic & Grounded Vault）

- **核心定位与使用频次**
  - **定位**：解决 AI 交付的最后一公里信任难题——交付代码修改或重要报告前，可选触发跨模型独立 Critic 做低误报“上线前预检”；日常问答与写作则依托**用户完全可见可编辑的记忆面板**与 **`@Vault` 精确溯源**（精确到文件路径、行号或文档页码），消灭二次核对幻觉的时间黑洞。
  - **频次**：交付预检 **5–12 次/天**；`@Vault` 精准查证 **5–10 次/天**。
- **为什么最重要最好用（Day 30/90 留存逻辑）**
  - **解决“AI 审 AI 盲区”与“审核税”**：同模型自审往往会为自己的错误辩护；CodeRabbit / BugBot 实证表明，独立模型仅针对**逻辑缺陷、安全漏洞、边界遗漏、遗漏需求**做高信噪比预检（克制代码风格废话挑刺），才能真正减少人类返工。
  - **可控记忆 + 精确溯源取代伪被动弹窗**：拒绝第 1 轮“被动偶遇弹窗”的噪音设计；人类只需要两件事——随时打开面板删改和鸣“记错了什么（并标明新决策覆盖旧决策）”，以及用 `@Vault` 提问时每条结论后面跟着可点击直达原文行号/页码的真实锚点。
- **具体交互体验（Editorial Ink 3.0 极简克制）**
  - **交付前独立 Critic 胶囊**：完成一轮重要改写或准备交付 `TeamTask` 时，显示克制的「同行预检」触发器；后台由异构模型仅输出 **≤3 条阻断/高风险隐患**（带 `[一键定位修复]` 或 `[忽略]`），无问题时直接呈现干净的绿色自证印记，绝不啰嗦吹毛求疵。
  - **透明记忆工作台**：在记忆区清晰展示“最近提取与即将应用的记忆条目 + 来源会话”，支持一键编辑、置顶或作废旧决策（时序覆盖标记，避免新旧冲突）。
  - **`@Vault` 实体锚点引用**：在对话输入 `@Vault` 或指定本地目录回答时，输出中的每处引用呈现为轻量宣纸芯片（如 `[合同_v3.pdf · P.12]` / `[auth.ts#L48-L62]`），点击直接调用本地预览或 `reveal` 打开定位原文。
- **复用和鸣真实底层模块**
  - `packages/web/src/lib/memory/`（`recall.ts` BM25+MMR 召回、`recallLog.ts` 可解释召回日志、`explain.ts`、`review.ts` 复盘报告 `ReviewReport`、`vaultMemory.ts`、`store.ts`）
  - `packages/desktop/vault-fs.js` & `packages/desktop/vault-watch.js`（本地加密/沙箱 Vault 读写与文件变更监听）与 `packages/desktop/wiki-fs.js`
  - `packages/desktop/magpie-proxy.js`（支撑独立 Critic 跨模型调用）与 `packages/web/src/lib/team/`（团队任务交付门禁 `verificationSummary` 联动）
- **MVP 最小可行切入点与避坑红线**
  - **MVP 切入点**：先在 `memory/` 面板开放基于 `recallLog.ts` 与 `explain.ts` 的“本轮到底召回了哪几条记忆”透明侧抽屉 + 人工编辑/作废；同时在交付/合并 Worktree 前增加可选的一键跨模型 `Pre-Flight Critic`（硬限只报高置信度缺陷）。
  - **避坑红线**：**Critic 严禁搞“低价值风格挑刺”**（高误报会逼用户一周内关掉预检）；**严禁未经过用户确认直接脏改写 Vault 正式笔记**（遵守和鸣 Vault 写入隔离原则，草稿或建议走 Diff 确认或受控 `inbox`）。

---

## 三、Top 10 总览决策矩阵与分批落地路线图

### 3.1 分批演进路线图（Mermaid）

```mermaid
flowchart LR
    W1["Wave 1 · 立即上线 (1-2 周)<br/>高频入口与信任底座"] --> W2["Wave 2 · 核心护城河 (3-5 周)<br/>桌面端降维与异步协同"] --> W3["Wave 3 · 生态飞轮 (6-8 周)<br/>自动化宏与自进化复利"]

    subgraph Wave1["Wave 1 · 高复用快赢"]
        F1["#1 QuickAsk 2.0 (热键+选窗)"]
        F6["#6 透明成本仪 + /rewind"]
        F5["#5 Worktree 平行宇宙对比"]
    end

    subgraph Wave2["Wave 2 · 桌面独占壁垒"]
        F2["#2 双形态松烟墨灵动岛"]
        F3["#3 异步队列 + ≤3条待拍板"]
        F4["#4 批量本地文件与零泄密表格"]
        F8["#8 Magpie 智能路由与脱敏"]
    end

    subgraph Wave3["Wave 3 · 复利与闭环"]
        F7["#7 对话蒸馏工坊 (Skill/团队晋升)"]
        F9["#9 Scrapling + Windows-MCP 宏"]
        F10["#10 独立预检 + 可控溯源脑库"]
    end

    F1 --> F2
    F5 --> F10
    F6 --> F8
    F4 --> F9
    F3 --> F7
```

### 3.2 Top 10 决策总表

| 排名 | 功能名称 | 触发频次 | 网页替代性 | 复用现有代码程度 | 预计工期 | 推荐批次 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **`#1`** | **QuickAsk 2.0（全局热键微指令 + 按需选窗直诊）** | **10–30 次/天**（最高频） | **极低**（网页无全局热键/跨窗 UIA/原地回填） | **极高**（`quickAsk.js` / `quickAskBridge.ts` / `windows-mcp`） | `1–1.5 周` | **Wave 1 立即上线** |
| **`#2`** | **松烟墨双形态灵动岛（跨窗中枢 + HITL + 静音档）** | **全天在场**（8–20 次/天交互） | **极低**（网页切出标签即失联） | **高**（`levelup/03` 详设 + `TopBar` + `plugin-window` + `hitl`） | `2–3 周` | **Wave 2 核心护城河**（形态 A 可随 W1 轻先导） |
| **`#3`** | **异步后台任务队列 + ≤3 条待拍板简报** | **3–8 次/天** | **中低**（网页难保本机目录长跑与多端统一待批） | **高**（`subagentJobs.ts` / `NeedsAttention.tsx` / `agent-pipeline`） | `2 周` | **Wave 2 核心护城河** |
| **`#4`** | **批量本地文件语义整理与零泄密表格工作室** | **2–5 次/天**（周 10+ 次） | **极低**（网页无海量本地读写/内置 CPython/本地脱敏） | **极高**（`__heming_files` / `file_undo` / 内置 CPython / `chart-fs.js`） | `2 周` | **Wave 2 核心护城河** |
| **`#5`** | **Git Worktree 平行宇宙对比与原子合入** | **1–3 次/天** | **零**（网页无法多分支本地沙箱跑真实单测） | **极高**（`__heming_worktrees` 6 个 IPC 已全量就绪） | `1 周` | **Wave 1 立即上线** |
| **`#6`** | **透明成本/缓存仪 + 独立 `/rewind` 时光机** | **日均盯盘 5–10 次 / 回滚 1–3 次** | **低**（网页无本地文件检查点原子同步回退） | **极高**（`contextMeter` / `breakDetection` / `rewindCheckpoints` / `TurnUndoBar`） | `1 周` | **Wave 1 立即上线** |
| **`#7`** | **对话蒸馏工坊：一键铸造个人与团队技能** | **铸造 2–5 次/周 · 复用 5–15 次/天** | **中低**（网页缺本地 `.heming/commands` 与团队共享晋升） | **高**（`lib/skills/markdown.ts` / `customCommands.ts` / `teamKnowledgeShare.ts`） | `1.5–2 周` | **Wave 3 生态飞轮** |
| **`#8`** | **Magpie 智能路由、多号容错与出站 PII 脱敏网关** | **100% 请求经过** | **零**（网页无法在本机回环统一路由、切号与脱敏） | **极高**（`magpie-proxy.js` `127.0.0.1:3425` / `magpie-host.js` / `secret-store.js`） | `1.5–2 周` | **Wave 2 核心护城河** |
| **`#9`** | **跨应用结构化工作流宏（Scrapling + Windows-MCP）** | **3–6 次/天** | **零**（网页无内置反爬抓取与桌面 UIA 联动） | **极高**（`bundled-runtime.js` 已内置 16+20 工具与只读白名单） | `2 周` | **Wave 3 生态飞轮** |
| **`#10`** | **交付前独立同行预检 + 可控溯源脑库** | **预检 5–12 次/天 · 溯源 5–10 次/天** | **低**（网页缺本地实时监听 Vault 行号/页码锚点） | **高**（`lib/memory/*` / `vault-fs.js` / `vault-watch.js` / `magpie`） | `2 周` | **Wave 3 生态飞轮** |

---

> **委员会执行寄语**：Wave 1（`#1`、`#5`、`#6`）均站在和鸣**已落地 70%–90% 底层源码**之上，可在极短工期内立刻交付可见的用户口碑与信任飞跃；Wave 2（`#2`、`#3`、`#4`、`#8`）正式筑起网页 AI 无法逾越的原生桌面壁垒；Wave 3（`#7`、`#9`、`#10`）完成个人技能复利、跨应用自动化与团队级交付闭环，让和鸣真正成为“用过就回不去”的下一代桌面智能体工作台。
