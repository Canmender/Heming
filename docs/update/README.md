# 和鸣 2.0 演进套件：三灵动岛 · 本地聊天日程 · 大学课表 · 流程图深度融合

> **归档日期**：2026-11-29  
> **适用基线**：`d.419.4.214.15`（`V2Shell + BlueprintDesk + InfoHub`）

本目录沉淀了面向和鸣下一阶段演进的**联网技术调研、系统融合与改进策略、可运行/可集成基本代码骨架**以及**分阶段优化路线图**。所有方案均以和鸣现有的**流程图（`BlueprintDesk`）根本系统**与 **Electron ↔ InfoHub stdio 本地桥**为底座，保持向后兼容，不引入外部端口监听与隐私外泄风险。

---

## 目录导航

| 类型 | 文件 | 核心内容 |
| --- | --- | --- |
| **总览** | [README.md](./README.md) | 套件索引与仓库现状 → 目标架构映射 |
| **联网调研** | [01-research-chat-schedule-timetable.md](./01-research-chat-schedule-timetable.md) | 本地 QQ/微信聊天获取、LLM 日程识别与 OR-Tools 排程算法、大学课表识别与单双周解析 |
| **改进策略** | [02-architecture-and-improvement-strategy.md](./02-architecture-and-improvement-strategy.md) | 顶部三灵动岛（个人/团队/设置）、InfoHub 深度融合、与流程图（`BlueprintDesk`）双向联动设计 |
| **优化安排** | [03-optimization-roadmap.md](./03-optimization-roadmap.md) | Phase 0–4 分阶段里程碑、评测指标、合规与工程风险对策 |
| **基本代码** | [code/types_and_contracts.ts](./code/types_and_contracts.ts) | 三灵动岛状态、日程候选、课表模型与 `BlueprintNodeDTO.meta` 双向映射 |
| **基本代码** | [code/ThreeIslandsBar.tsx](./code/ThreeIslandsBar.tsx) | 左「个人」· 中「团队」· 右「设置」三灵动岛 React 组件骨架 |
| **基本代码** | [code/scheduler_engine.ts](./code/scheduler_engine.ts) | 零依赖 TypeScript 流程图拓扑依赖感知启发式排程引擎 |
| **基本代码** | [code/timetable_parser.py](./code/timetable_parser.py) | 大学课表解析器（单双周表达式、节次作息展开、ICS/WakeUp JSON、VLM Prompt 与自测） |
| **基本代码** | [code/chat_schedule_pipeline.py](./code/chat_schedule_pipeline.py) | InfoHub 聊天本地 PII 脱敏、会话聚类、LLM 抽取 Prompt 与 OR-Tools CP-SAT / 贪心求解器 |

---

## 仓库现状 → 目标架构映射

| 模块 | 现状文件（已验证） | 当前缺口 | 升级目标 |
| --- | --- | --- | --- |
| **顶部壳层与灵动岛** | [V2Shell.tsx](../../packages/web/src/components/v2/V2Shell.tsx)<br>[DynamicIslandHost.tsx](../../packages/web/src/components/island/DynamicIslandHost.tsx)<br>[v2-shell.css](../../packages/web/src/styles/v2-shell.css) | 顶部正中仅单颗四合一灵动岛，个人看板、团队协作与系统设置混杂；缺乏课程表与聊天日程专用入口 | 拆分为**左「个人」· 中「团队」· 右「设置」**三颗独立黑曜石四圆角悬浮岛（保留 40px 拖拽带与右侧 140px 原生三键留白） |
| **本地聊天采集与日程** | [infohub-bridge.js](../../packages/desktop/infohub-bridge.js)<br>[bridge.py](../../packages/infohub/infohub/bridge.py)<br>[agenda.py](../../packages/infohub/infohub/agenda.py) | 已具备 QQNT/微信只读采集与 stdio 桥，但 `agenda.py` 以正则为主、无耗时/依赖估计、未直连 `BlueprintDesk` 排程 | 升级为**规则预筛 + 本地 PII 脱敏 + LLM Structured Output** 漏斗，桥新增 `schedule.*` 与 `timetable.*` 方法 |
| **大学课表融入** | 无 | 尚未支持高校课表导入、单双周计算与固定时间硬锚点 | 支持 **ICS / WakeUp JSON / VLM 截图识别 / 通用教务模板** 四通道导入，自动展开为不可侵犯的时间块 |
| **流程图与排程联动** | [v2.ts](../../packages/shared/src/v2.ts)<br>[blueprint.ts](../../packages/web/src/store/blueprint.ts) | `BlueprintNodeDTO` 仅有 `dueLabel` 字符串，无结构化时间块、耗时、优先级与排程求解器 | 复用 `meta` 标量键值挂载排程元数据；`flow` 连线自动转为拓扑前置依赖；TS 启发式 + Python CP-SAT 双层求解 |
