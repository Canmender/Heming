# 03 · 后续优化安排与落地路线图

本文档给出从基础设施改造到智能排程闭环的分阶段实施计划、量化验收指标与风险控制措施。

---

## 一、分阶段实施路线图

### Phase 0：契约对齐与三灵动岛壳层（预计 1–2 周）

- **前端壳层**：改造 [V2Shell.tsx](../../packages/web/src/components/v2/V2Shell.tsx) 与 [v2-shell.css](../../packages/web/src/styles/v2-shell.css)，将顶部单一 `.v2-island-anchor` 升级为三岛容器（参考 [ThreeIslandsBar.tsx](./code/ThreeIslandsBar.tsx)），保证 `40px` 窗口拖拽带与右侧 `140px` 原生三键不冲突。
- **状态与契约**：在 `packages/web/src/store/` 中接入 [types_and_contracts.ts](./code/types_and_contracts.ts) 的 `node.meta` 读写辅助函数与**个人隐私面板内置双计划板（日计划 `personal-daily-plan` / 周计划 `personal-weekly-plan`）**初始化及不可删除/重命名守卫；将原 `V2Modals` 中的设置、API 配置入口平滑收拢到右岛「设置」。
- **验收门禁**：`pnpm typecheck` 通过；`prefers-reduced-motion` 与无障碍键盘导航（`Tab` / `Esc`）正常。

### Phase 1：InfoHub 阅后即焚聊天采集与 LLM 日志编排（预计 2–3 周）

- **采集与销毁闭环**：
  - 跟进微信 4.0+ `xwechat_files` 多版本内存特征与 QQNT `nt_msg.db` 只读副本机制，严格按水位线（`SyncCursor`）增量读取至临时沙盒。
  - 集成 [chat_schedule_pipeline.py](./code/chat_schedule_pipeline.py) 的 `run_ephemeral_log_sync` 流水线：识别 → PII 脱敏 → LLM 分析生成结构化日志 → 编排完成 → `finally` 强制删除 QQ/微信原始消息与临时解密目录。
  - 在 [infohub-bridge.js](../../packages/desktop/infohub-bridge.js) 与 [bridge.py](../../packages/infohub/infohub/bridge.py) 注册 `schedule.sync_ephemeral_logs` 方法。
- **手动触发与 HITL 闭环**：在左岛「个人」面板提供「更新日志（阅后即焚）」手动触发按钮、显示上次更新时间与清理状态，支持用户按需再次更新。

### Phase 2：大学课表多通道识别与单双周展开（预计 1–2 周）

- **解析器集成**：将 [timetable_parser.py](./code/timetable_parser.py) 并入 `packages/infohub/infohub/timetable.py`，注册 `timetable.import` 与 `timetable.expand` 桥方法。
- **VLM 截图识别**：对接用户在「设置岛」配置的视觉大模型（如 GPT-4o / Qwen-VL / Gemini / GLM-4V），内置课表结构化 Prompt 与单双周校验器。
- **高校模板库**：预置常见高校节次作息模板（8 节/10 节/12 节制）与学期第 1 周基准日选择器，支持 WakeUp 导出 JSON 与 `.ics` 一键导入。

### Phase 3：流程图（`BlueprintDesk`）联动双层排程引擎（预计 2–3 周）

- **前端实时引擎**：集成 [scheduler_engine.ts](./code/scheduler_engine.ts)，在画布拖拽、连接 `flow` 依赖线或点击「一键排程」时提供 `< 16ms` 本地重排与时间冲突雷达高亮。
- **后端精确求解**：在 Python InfoHub 侧引入 `ortools`（可选依赖，缺失时自动降级到内置贪心求解），处理跨周、可拆分长任务与多软约束（减少上下文切换、优先上午深度工作）。
- **画桌呈现**：在卡片左下角增加紧凑时间块胶囊（如 `周四 14:00–15:30`），锁定课程与固定会议显示锁形角标；支持“按日分组框”一键整理。

### Phase 4：主动式桌面常驻与个性化进化（长期演进）

- **桌面常驻联动**：主窗最小化至托盘后，桌面悬浮灵动岛在课前 15 分钟 / 聊天新紧急截止时间到来时主动轻微呼吸提示，支持一键「延后 1 小时重排」。
- **精力曲线与耗时校准**：记录用户实际勾选完成卡片的耗时与原预估耗时偏差，动态修正后续 LLM 耗时估计与排程偏好时段。
- **团队跨人排程**：当卡片拖入中岛「团队」后，支持结合团队成员公开的忙碌时段（仅同步忙碌/空闲掩码，不泄露个人隐私详情）推荐最佳会议或联调窗口。

---

## 二、量化评测与质量门禁

| 维度 | 评测方法 | 目标指标 |
| --- | --- | --- |
| **课表识别准确率** | 构建 20 张典型高校教务截图评测集（含单双周、合并单元格、跨节连堂） | 课程名/星期/节次/单双周字段完全匹配率 `>= 94%` |
| **聊天日程抽取质量** | 构建 100 段脱敏真实/合成 QQ 与微信多轮对话样本 | 有效日程召回率 `>= 88%`，营销/闲聊误报率 `<= 5%` |
| **排程正确性** | 单元测试覆盖成环、不可拆分溢出、课表硬锚点碰撞 | 硬约束冲突率 `0%`；TS 启发式 100 节点求解耗时 `<= 10ms` |
| **阅后即焚零留存** | 单元测试 + 文件系统断言检查 `temp_dir` 与原始消息缓冲 | 编排后临时目录清理率 `100%`；二次手动更新不重复编排历史消息 |
| **内置双计划板保护** | Store 单测 + E2E 交互校验 | 「日计划」「周计划」不可删除/重命名；流水线自动更新后保留用户已编辑（`schedUserEdited=true`）卡片 |
| **工程门禁** | 每次合入必跑 | `pnpm typecheck`、`pnpm test`、`pnpm docs:check`、`pytest` 全部通过 |

---

## 三、合规、隐私与工程风险对策

| 风险项 | 应对策略 |
| --- | --- |
| **微信/QQ 客户端更新导致数据库结构或密钥偏移变化** | 保留 `infohub` 模块选装热更新机制；支持 WakeUp/ICS 手动导入与 UI Automation 轻量监听作为兜底 |
| **云端 LLM 调用泄露聊天隐私** | 1. 严格执行本地 PII 脱敏后再外发；2. 支持在「设置岛」配置本地 Ollama / vLLM 地址实现 100% 离线抽取；3. 仅抽取用户勾选白名单的群/联系人 |
| **桌面打包体积膨胀（OR-Tools 等 Python 依赖）** | 保持 InfoHub 为选装 Python 引擎；`chat_schedule_pipeline.py` 采用“优先 OR-Tools、无则降级纯标准库贪心”的零强依赖设计 |
| **三灵动岛在小屏笔记本上拥挤重叠** | 在 `@media (max-width: 1100px)` 下自动收缩折叠态文案（仅保留图标+关键数字徽标），展开态锚定安全边距避免溢出视口 |
