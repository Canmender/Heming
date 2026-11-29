# 01 · 联网技术调研：本地聊天记录获取、智能排程算法与大学课表识别

> 本文基于 2025–2026 年开源社区与商业产品生态调研，结合和鸣现有 `packages/infohub` 与 `BlueprintDesk` 架构给出技术选型结论。

---

## 一、本地 QQ 与微信聊天记录获取调研

### 1.1 微信 PC 端演进与开源生态现状

Windows 微信 PC 客户端经历了 **3.x（`WeChat.exe`）** 到 **4.0+（`Weixin.exe`）** 的底层架构重构，直接决定了本地数据库获取的技术路径：

| 维度 | 微信 PC 3.x | 微信 PC 4.0+（`Weixin.exe`） |
| --- | --- | --- |
| **数据目录** | `Documents\WeChat Files\{wxid}\` | `xwechat_files\{wxid}_{hash}\`（含 `db_storage/`、`message/`、`contact/`、`session/`） |
| **加密标准** | SQLCipher 3（AES-128-CBC + HMAC-SHA1） | **SQLCipher 4**（AES-256-CBC + HMAC-SHA256，Page Size = 4096，KDF 256,000 次） |
| **正文压缩** | 明文或简单编码 | 大量消息体与 XML 使用 **zstd（魔数 `0x28 B5 2F FD`）** 压缩 |
| **内存密钥驻留** | 登录后长期驻留内存，偏移特征相对稳定 | 明文 Passphrase 驻留窗口缩短或封装在对象中，需启动/重登窗口期扫描或 Hook `setCipherConfig` |

#### 主流开源项目与演进对比

1. **PyWxDump（历史参照与合规警示）**：曾是 GitHub 最知名的微信信息提取与解密工具（`bias`/`info` 偏移扫描 + `decrypt` SQLCipher 解密 + Web UI）。**2025 年 10 月因收到合规函，原作者已清空核心代码与提交历史**，社区仅存第三方历史分支，依赖旧版偏移维护成本高且存在合规风险。
2. **WeFlow / WeChatDataAnalysis（`hicccc77/WeFlow`）**：Electron + React + Node.js 本地优先方案，支持微信 4.0 `xwechat_files` 目录下的 `message_N.db`、`contact.db` 解密浏览，内置 `5031` 端口本地 HTTP API 供外部 AI 工具调用，并支持 HTML/JSON/Markdown/CSV 导出。
3. **sjzar/chatlog**：CLI 与大模型检索优先（Local First），强调全文检索与 LLM 工具对接，配合重登内存扫描或 `wx_key` 提取 `passphrase`。
4. **MemoTrace（原 `LC044/WeChatMsg`）**：偏重个人记忆归档、年度报告统计与多格式导出。
5. **Windows UI Automation（`pywinauto` / UIA 控件树监听）**：免数据库解密、抗加密升级的轻量方案，但**只能采集当前可见/活动窗口消息**，无法回溯历史消息，适合作为“实时新消息弹窗捕获”的辅助兜底，不适合全量日程回溯。

### 1.2 QQ（NTQQ）本地数据库获取调研

腾讯桌面端全面切换至基于 Electron + Node.js addons（`wrapper.node`）的 **NTQQ** 架构后，旧版 QQ `Msg3.0.db` 提取工具已失效：

1. **文件结构**：位于 `Documents\Tencent Files\{account}\nt_qq\nt_db\nt_msg.db`。文件头部包含 **1024 字节自定义头（`SQLite header 3\x00`）**，其后为标准 SQLCipher 页（4096 字节/页，SQLCipher 4 预留 80 字节 / SQLCipher 3 预留 48 字节）。
2. **密钥与消息体**：
   - 登录打开数据库时底层调用 `nt_sqlite3_key_v2` 传入密钥；社区工具如 `Windows_NTQQ_DB_Decrypt_Tool`、`QQBackup/nt_msg_db_util` 多通过 Hook 或调试捕获参数。
   - 消息内容字段经过 **Protobuf 序列化**，解密 SQLite 后还需按 Protobuf Wire Format 反序列化文本、@提及、图片、文件与时间戳。
3. **和鸣 InfoHub 现有实现优势**：
   - 核对源码 `packages/infohub/infohub/sources/qqnt.py` 可见，和鸣已实现**零注入、不 Hook、不写 QQ 原文件**的只读内存扫描 + 页 1 结构校验（`verify_key`）+ WAL 合并 + 临时目录解密即删机制，并有 `qq_qce.py` 导出兜底；`wechat.py` 已支持 `db_storage` 定位与 `zstd` 解压。

### 1.3 安全、隐私与合规红线

- **个人设备自用边界**：仅限用户本人设备与本人登录账号的个人记忆归档与日程辅助，严禁用于监控他人或批量商业爬取。
- **零端口暴露原则**：坚持 `Electron 主进程 ↔ python -m infohub.bridge` 的 **stdio 管道通信**（不采用 WeFlow 式的本机 HTTP `5031` 端口），进程退出即通道销毁，规避本机跨站/恶意进程窃取风险。
- **只读副本与密钥保护**：源数据库一律只读复制至临时沙盒并合并 WAL 后解密，归档库以 `mode=ro` 打开；敏感 API Key 由 Electron `safeStorage` 加密存储。
- **LLM 前置本地脱敏**：聊天记录发往云端大模型前，必须在本地剥离手机号、身份证号、银行卡号、邮箱及真实微信号/QQ号。

---

## 二、日程识别与自动排程算法/系统调研

### 2.1 从非结构化聊天到结构化日程（LLM Structured Output）

对比和鸣现有 `packages/infohub/infohub/agenda.py`（正则规则抽取 `EventDraft`）：
- **正则方案局限**：依赖固定动词词典（`_ACTION`、`_STRONG`），无法理解跨多轮对话的上下文（如 A 问“周三下午开会吗？”，B 答“改到周四两点半，大概一小时”），也无法估算任务耗时（`duration_minutes`）、识别是否可拆分（`splittable`）以及前置依赖关系。
- **LLM Structured Output 方案**：
  1. **会话窗口聚类**：按同一会话 + 时间间隔（如 `<= 10 分钟`）或引用回复链将零散消息聚合为“对话片段（Thread Chunk）”。
  2. **本地规则预筛**：过滤广告/福利群营销噪声（延续 `MARKETING_HINTS`）与纯闲聊，仅将含时间词/动作意图/待办线索的片段送入 LLM，大幅降低 Token 消耗。
  3. **JSON Schema 强约束输出**：要求模型输出 `title`、`schedule_kind`（`fixed_event` | `flexible_task` | `deadline`）、`start_at`、`end_at`、`duration_minutes`、`deadline_at`、`priority`（1–5）、`splittable`、`dependencies_hint`、`confidence`（0–1）与 `source_quote`（原文依据）。

### 2.2 商业智能排程系统机制拆解

| 产品 | 核心哲学 | 关键机制 | 对和鸣的启发 |
| --- | --- | --- | --- |
| **Motion** | 激进流体全自动重排 | 把日历视为动态执行流水线；新会议插入或任务超时时，实时重算所有未完成弹性任务的时间块 | 适合**一键自动重排**按钮：用户拖入新卡片或临时开会时，自动顺延后续弹性任务 |
| **Reclaim.ai** | 防御式时间块（Time Blocking） | 区分“固定日程”与“Smart Tasks / Smart Habits”；优先保护专注块（Deep Work），低优先级任务被高优会议挤压时自动让位 | 适合和鸣的**课表/硬会议保护**与**高优先级任务防碎片化** |
| **SkedPal** | 时间地图与软偏好 | 允许为不同类型任务定义偏好的时间段（如上午写代码、晚上看文献） | 可作为 Phase 4 个人偏好配置，结合精力曲线加权 |

### 2.3 自动排程算法选型：双层混合引擎

1. **前端毫秒级实时引擎（TypeScript 启发式：`拓扑排序 + EDF + 优先级贪心`）**
   - **适用场景**：用户在 `BlueprintDesk` 拖拽卡片、连线建立前置依赖后，需要 `< 16ms` 即时重算排程预览与冲突高亮。
   - **算法流程**：Kahn 拓扑排序（同时检测依赖环）→ 固定日程/课表占坑并切分空闲时间窗（Free Slots）→ 按 `拓扑序 -> 截止时间（EDF）-> 优先级` 贪心填入空闲槽（支持可拆分任务跨槽填充）。
2. **后端精确全局优化引擎（Python `Google OR-Tools CP-SAT`）**
   - **适用场景**：每日晨间规划、导入全学期课表后的一周重排、多约束复杂依赖求解。
   - **数学建模**：
     - 将时间轴离散为 `15 分钟` 槽位（`slot = 0..671` 表示未来 7 天）。
     - 固定日程/课表设为不可移动的 `FixedIntervalVar`；弹性任务设为 `IntervalVar(start, duration, end)`；可拆分任务拆为多个 `OptionalIntervalVar` 并约束总时长。
     - **硬约束**：`AddNoOverlap`（全日程互斥）、工作/学习作息边界约束、流程图前置依赖约束 `end(predecessor) <= start(successor)`、截止时间约束 `end <= deadline`。
     - **软目标函数**：最小化逾期惩罚（Lateness）+ 最小化任务碎片化切换惩罚 + 偏好时段奖励。

---

## 三、大学课表识别与导入调研

### 3.1 四条导入通道技术对比

| 通道 | 原理 | 准确率 | 覆盖率 | 在和鸣中的定位 |
| --- | --- | --- | --- | --- |
| **标准 `.ics`（iCalendar）** | 解析 `BEGIN:VEVENT`、`DTSTART`、`DTEND`、`RRULE` | 极高（99%+） | 中等 | **首选直导通道**，兼容多数海外高校与导出工具 |
| **WakeUp 课表 JSON / 分享导出** | 解析 WakeUp 导出 JSON（含课程表结构、节次时间表、周次/单双周字段） | 极高（99%+） | 极高（国内高校） | **国内大学生首选通道**，生态成熟 |
| **VLM 多模态截图识别** | 将教务系统/微信群课表截图送入 VLM（GPT-4o / Qwen-VL / GLM-4V / Gemini），配合结构化 Prompt 直接输出 JSON | 高（92%–97%） | 100%（任意截图） | **通用兜底通道**，彻底解决传统 OCR 无法理解合并单元格与无框线表格的痛点 |
| **教务系统 DOM 抓取** | 内嵌 WebView 登录后按正方/强智/URP/青果模板解析 HTML | 高 | 中（受验证码/VPN限制） | 后续可选增强，前期不强依赖 |

### 3.2 核心业务难点与解析规范

1. **单双周与离散周次表达式**：
   - 教务课表常见写法：`1-16周`、`1-16周(单)`、`2-18周(双)`、`1-4,6-12周(单),15周`。
   - 必须通过确定性正则解析器将其统一展开为**整数周次集合 `Set<int>`**，避免交由前端临时字符串判断。
2. **节次作息模板（Section-to-Time Mapping）**：
   - 课表通常记录“第 1-2 节”“第 3-4 节”，需由用户一次性选定（或从预设模板加载）本校的**节次起止时间表**（如 `08:00-08:45`、`08:55-09:40`）与**第 1 周周一日期（`semesterStartMonday`）**。
3. **排程属性**：
   - 展开后的每一节具体课程均标记为 `kind: "course_anchor"`、`locked: true`（不可被智能排程移动的硬时间锚点），与聊天提取的弹性任务天然隔离。
