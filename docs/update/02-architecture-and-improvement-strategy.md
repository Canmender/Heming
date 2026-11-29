# 02 · 改进策略与系统融合架构（三灵动岛 · 聊天日程 · 课表 · 流程图）

本文档定义如何将**顶部三灵动岛（个人 / 团队 / 设置）**、**InfoHub 本地聊天 LLM 日程分析**、**大学课表识别**与和鸣根本系统——**流程图（`BlueprintDesk`）**无缝融合，且完全向后兼容现有 `packages/shared/src/v2.ts` 协议。

---

## 一、总体架构图

```mermaid
flowchart LR
  User["用户手动触发<br/>「更新日志」"] --> Read["1. InfoHub 临时沙盒<br/>按水位线增量读取 QQ/微信"]
  TT["大学课表<br/>(VLM 截图 / WakeUp JSON / ICS)"] --> Solver
  Flow["BlueprintDesk 流程图<br/>(卡片 + flow 连线)"] -->|flow 前置依赖 / 成环校验| Solver

  subgraph Core["和鸣阅后即焚智能编排中枢"]
    Read --> PII["2. 本地 PII 脱敏 + 会话聚类"]
    PII --> LLM["3. LLM 分析生成结构化日志"]
    LLM --> Solver["4. 双层排程引擎<br/>结合课表与流程图完成编排"]
    Solver --> Purge["5. 立即彻底删除 QQ/微信<br/>原始消息与临时解密库<br/>(仅保留水位线与 SHA-256 指纹)"]
  end

  subgraph UI["V2Shell 顶部三灵动岛 + 画桌"]
    I1["左岛：个人<br/>看板/课表/更新日志"]
    I2["中岛：团队<br/>协作/印章/P0 抢占"]
    I3["右岛：设置<br/>模型/数据源/托盘"]
    Desk["BlueprintDesk 画桌<br/>编排日志卡片 + 冲突雷达"]
  end

  Solver -->|编排结果写回 node.meta| Desk
  I1 <--> Desk
  I2 <--> Desk
  I3 -.-> Core
```

---

## 二、策略一：顶部三灵动岛架构（左至右：个人 · 团队 · 设置）

### 2.1 布局与视觉红线（基于 `V2Shell.tsx` 与 `v2-shell.css`）

现状中，[V2Shell.tsx](../../packages/web/src/components/v2/V2Shell.tsx) 顶部仅有一条居中的 `.v2-island-anchor`（`width: min(100%, 1000px)`），且 [v2-shell.css](../../packages/web/src/styles/v2-shell.css) 预留了 `.v2-titlebar-drag`（`height: 40px`，右侧 `right: 140px` 让给 Windows 原生最小化/最大化/关闭三键）。

改造后采用**左、中、右三颗独立悬浮黑曜石四圆角胶囊**，严格遵守以下约束：
- **配色与材质**：黑曜石底色 `#1B1917`、暖白文字 `#F5F2EB`、朱砂提醒 `#C84B31`、柔和内高光 `rgba(255,255,255,0.08)`，顶部固定 `top: 12px`，折叠态 `border-radius: 999px`，展开态 `22px`。
- **互斥展开与窗口拖拽带保留**：三颗岛之间保留安全间隙（可继续触发 `.v2-titlebar-drag` 拖动窗口），右侧预留 `>= 148px` 不遮挡原生三键；任一时刻仅允许 1 颗岛处于展开面板态（点击另一颗或按 `Esc` 自动切换/收起）。
- **物理弹簧动画**：沿用 JS 一阶弹簧插值（`width` / `height` / `borderRadius`），**严禁**使用非等比 `scale(sx, sy)` 导致文字拉伸。

### 2.2 三岛职责分工

| 位置 | 名称 | 折叠态胶囊内容 | 展开态核心功能 |
| --- | --- | --- | --- |
| **左岛** | **个人** | 当前个人看板名 + 今日待确认日志数徽标（如 `3`）+ 下节课倒计时（如 `高数 14:00`） | 1. 个人多看板切换与新建<br>2. **手动触发「更新日志」**（显示上次更新时间与“原始消息零留存已清理”状态提示）及待确认日志审阅<br>3. **课表导入**（截图/WakeUp/ICS）与今日课程概览<br>4. **一键智能排程**（按流程图依赖重排弹性卡片）<br>5. 拖卡靠近顶部时的个人看板投放槽 |
| **中岛** | **团队** | 团队空间名 + 在线人数 + 成员/AI 头像叠层（或 P0 HITL 抢占态） | 1. 团队空间切换与创建<br>2. 成员/AI 印章拖入画布卡片盖章、单击聚光灯高亮<br>3. 实时活动与团队待验收（`in_review`）提醒<br>4. 好友搜索/邀请与团队看板跨板投放槽 |
| **右岛** | **设置** | 极简齿轮图标 + 模型/InfoHub 健康指示点 | 1. 模型 API Base URL / Key / 模型选择（含 VLM 识图模型）<br>2. InfoHub 数据源路径、自动同步周期与 **PII 脱敏/白名单会话**配置<br>3. 课表学期第 1 周日期与高校节次作息模板配置<br>4. 桌面常驻灵动岛策略（`auto / always / off`）与关闭最小化到托盘 |

---

### 2.3 个人隐私面板内置双计划板（日计划 · 周计划）

在左岛「个人」管理的个人隐私看板列表顶部，系统强制内置两个**特殊只读元信息面板**（随 `loadOrMigratePersonalBoards` 自动初始化并置顶）：

| 看板 ID | 显示名称 | 系统属性 | 写回与编辑规则 |
| --- | --- | --- | --- |
| `personal-daily-plan` | **日计划** | `isSystemBuiltIn: true`<br>不可删除、不可重命名、不可修改面板配置 | 整条流水线完成后自动写入**今日编排日志 + 今日课表硬锚点**；用户可在画桌内自由调整卡片时间、增删或连线 |
| `personal-weekly-plan` | **周计划** | `isSystemBuiltIn: true`<br>不可删除、不可重命名、不可修改面板配置 | 整条流水线完成后自动按**周一至周日磨砂泳道**更新本周任务与课表；用户可在画桌内自由调整卡片与依赖 |

- **双层锁定防误删**：UI 层对内置面板隐藏删除/重命名按钮并标注「内置」；Store 层（`deletePersonalBoard` / `renamePersonalBoard`）对内置 ID 直接拦截返回拒绝错误。
- **用户手工编辑保护**：用户在「日计划」「周计划」中手动修改过的卡片，自动写入 `meta.schedUserEdited = true`；下次用户再次点击「更新日志」触发整条流水线时，仅增量合并新生成的日志，**绝不覆盖用户已手工调整的卡片**。

---

## 三、策略二：InfoHub 深度融入和鸣内部（阅后即焚 / 零留存工作流）

核心原则：**不持久化聊天原文库**。每次由用户在左岛「个人」手动点击「更新日志」时，才触发一次完整的“提取 → 分析 → 编排 → 焚毁”闭环；下一次更新完全由用户主动触发。

1. **五步阅后即焚闭环（`try / finally` 强保证）**
   - **Step 1 增量读取**：仅按本地水位线（`last_sync_ts`）从 QQ/微信数据库只读副本读取增量消息至临时沙盒目录，并通过不可逆 `SHA-256` 指纹跳过已处理消息。
   - **Step 2 降噪与脱敏**：规则过滤营销群，按 10 分钟窗口聚类对话片段，并在本地将手机号、身份证、邮箱替换为占位符（如 `<PHONE_1>`）。
   - **Step 3 LLM 日志分析**：调用模型抽取结构化日志信息（标题、类型、预估耗时、截止时间、优先级、提炼摘要）。
   - **Step 4 编排落库**：结合大学课表硬锚点与 `BlueprintDesk` 流程图依赖完成时间编排，将日志卡片写入个人看板。
   - **Step 5 立即彻底销毁**：在 `finally` 块中强制清空内存中的原始消息列表，并调用 `shutil.rmtree` 彻底删除临时解密库与缓存目录，仅持久化更新后的水位线（`SyncCursor`）与编排好的日志。

2. **轻量化内置架构（零 Python 依赖即可开箱）**
   - **主进程纯 Node.js 内置引擎**（[local-schedule-engine.js](../../packages/desktop/local-schedule-engine.js)，约 12 KB，零第三方包）：直接在 Electron 主进程内置 `timetable.import`、`timetable.expand`、`schedule.optimize`、`schedule.sync_ephemeral_logs` 四项核心能力，用户安装和鸣即可直接解析课表、运行流程图排程与阅后即焚编排，无需下载或安装 Python 运行时。
   - **Python InfoHub 依赖瘦身**（[pyproject.toml](../../packages/infohub/pyproject.toml)）：将 `PySide6-Essentials`、`sherpa-onnx`、`Pillow`、`pilk`、`wecom-aibot-python-sdk` 全部拆入可选依赖（`optional-dependencies`），核心采集仅保留 `wechatauto-replica`、`zstandard`、`cryptography`。
   - **stdio 零端口桥接**：在 [infohub-bridge.js](../../packages/desktop/infohub-bridge.js) 中优先由内置 Node 引擎处理排程/课表请求，仅原始 QQ/微信数据库解密才按需拉起轻量化 Python 子进程。

---

## 三、策略三：与和鸣「流程图（`BlueprintDesk`）」根本系统的深度融合

和鸣的核心壁垒是 `BlueprintDesk` 的**万能卡片 + 四边智能连线 + 磨砂分组框 + 冲突雷达**。聊天日程与课表不能做成孤立的“第二个日历 App”，而必须**双向融入流程图**：

### 3.1 向后兼容的数据映射（零破坏 `v2.ts` Strict Schema）

[packages/shared/src/v2.ts](../../packages/shared/src/v2.ts) 中 `BlueprintNodeSchema` 是 `.strict()` 的，但提供了 `meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))`。因此所有日程与课表字段均以扁平标量键存入 `node.meta`（完整类型与转换见 [types_and_contracts.ts](./code/types_and_contracts.ts)）：

- `schedSource`: `"manual" | "wechat" | "qq" | "timetable"`
- `schedKind`: `"fixed_event" | "flexible_task" | "deadline" | "course_anchor"`
- `schedStartAt` / `schedEndAt`: ISO 时间戳或 Epoch 毫秒数（`number`）
- `schedDurationMin`: 预估耗时分钟数（`number`）
- `schedPriority`: `1..5`（`number`）
- `schedSplittable`: `boolean`（是否允许排程引擎拆分为多个专注块）
- `schedLocked`: `boolean`（课表与已锁定会议设为 `true`，排程器禁止移动）
- `schedCourseCode`: 课程编码（仅课表卡片）
- `schedOriginLabel`: 来源会话标签（如 `"微信 · 科研小分队"`，仅作来源标识）
- `schedLogSummary`: LLM 提炼后的结构化日志摘要（**不保存、不回查任何 QQ/微信原始聊天正文**）
- `schedUserEdited`: `boolean`（用户在「日计划」「周计划」中手工修改过该卡片时置 `true`，二次更新时受保护不被覆盖）

### 3.2 正向联动：流程图拓扑 → 约束排程输入

1. **连线即前置依赖**：用户在 `BlueprintDesk` 中用 `flow` 连线连接 `卡片 A → 卡片 B`（例如“整理文献 → 写开题报告 → 找导师面谈”），排程引擎自动提取偏序约束：`end(A) <= start(B)`。
2. **复用成环检测**：复用 `packages/web/src/lib/blueprint/derive.ts` 与 `packages/server/src/v2/coordination.ts` 的 DAG 校验，若存在环则阻止排程并高亮冲突连线。
3. **分组框即时间上下文**：磨砂分组框（`MinimalFrame`）可用于承载“本周核心”“周一至周五泳道”或“来自聊天 · 待排程”，点击框右上角「排程本组」即可局部重排。

### 3.3 反向联动：课表与聊天 → 流程图画布呈现

1. **大学课表作为“硬锚点参照带”**：导入课表后，在个人画板生成或更新只读锁定的课表分组框（或在时间轴视图中作为不可侵犯的灰墨底色区块），所有弹性任务卡片在自动排程时自动绕开上课时间与课间缓冲。
2. **聊天日志卡片自动入组（零原文留存）**：从 QQ/微信分析编排出的日志卡片落入「来自聊天 · 日志」磨砂分组框，底部仅显示来源标签（如 `微信 · 计科2301班`）与提炼后的日志摘要；原始聊天消息与临时解密文件在编排完成瞬间已销毁，不在画桌或本地库留存。
3. **冲突雷达复用**：当某张手动画定时间的卡片与课表时间重叠、或违反了 `flow` 连线的前置顺序（前置任务结束晚于后置任务开始）时，直接复用现有的朱砂色（`#C84B31`）冲突高亮与灵动岛告警。
4. **个人 → 团队一键流转**：用户在「个人岛」审阅聊天提取的任务并初步排好前后依赖后，可直接将卡片甩入中间「团队岛」的团队投放槽，自动剥离个人本地分组后转为团队协作流程图节点。
