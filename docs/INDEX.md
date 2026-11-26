# 和鸣文档索引

> 历史规格、单次审计、旧调研与已完成施工包均已保留在 Git 提交历史中，工作树只保留当前生效的核心文档。

## 1. 接手与运维

| 文档 | 用途 |
|---|---|
| [../README.md](../README.md) | 项目定位、核心能力清单与目录概览 |
| [HANDOFF.md](HANDOFF.md) | 新会话接手必读：当前基线、架构红线、技术债、下一步优化与常用命令 |
| [RELEASE-NOTES.md](RELEASE-NOTES.md) | 用户版发布说明真源（`scripts/build-changelog.mjs` 构建期依赖，勿删） |
| [VERSION-MANAGEMENT.md](VERSION-MANAGEMENT.md) | 5 段版本号规则、bump 脚本、发布顺序与打包注意事项 |
| [deploy.md](deploy.md) | 裸机部署、两套产物、自动更新源、安装包体积与备份回滚 |

## 2. 功能与能力说明

| 文档 | 主题 |
|---|---|
| [PLUGINS.md](PLUGINS.md) | 插件（能力包）实现说明：清单字段、权限声明、安装事务与界面插件 |
| [KNOWLEDGE.md](KNOWLEDGE.md) | 知识库：多库、双链与反链、与 Obsidian 互通、记忆双向绑定与安全边界 |
| [CHARTS.md](CHARTS.md) | 图表能力：图型、视觉语法、围栏块与导出 |
| [LESS-AI-TONE.md](LESS-AI-TONE.md) | 去 AI 味：11 条统计验证规则、白名单与信息守恒 |
| [WEB-SCRAPING.md](WEB-SCRAPING.md) | 网页抓取：Scrapling 工具的三层启用策略 |
| [SELF-EDIT.md](SELF-EDIT.md) | 自我修改：`self_*` 工具、护栏、审计与快照回滚 |
| [PET.md](PET.md) | 桌宠（界面插件 `heming.pet`）：安装使用、运行时边界与排查 |
| [SKILL-HUB.md](SKILL-HUB.md) | 技能社区：服务端代理契约、安装流程与安全上限 |
| [STREAMING.md](STREAMING.md) | 流式输出与响应链路的差距对照与演进说明 |

## 3. 插件开发入口（`plugin-kit/`）

| 文档 | 用途 |
|---|---|
| [../plugin-kit/README.md](../plugin-kit/README.md) | 插件工具包总入口（标准接口、编写指南、菜谱、FAQ、示例与脚手架） |
| [../plugin-kit/plugins/README.md](../plugin-kit/plugins/README.md) | 仓库内第一方插件源码（InfoHub 采集桥、桌宠、自动化与信息中枢、工作流引擎） |

## 4. 和鸣 2.0 团队协同重构蓝图（`v2/`）

| 文档 | 用途 |
|---|---|
| [v2/ARCHITECTURE.md](v2/ARCHITECTURE.md) | 2.0 系统架构：本地执行+云端协同分层、L0/L1/L2 隐私与 Team E2EE、领域数据模型与实时时序 |
| [v2/FEATURES.md](v2/FEATURES.md) | 2.0 功能规格：工作项契约、防撞车雷达、交接笺、证据化验收、团队活记忆、去 AI 味规范与减法清单 |
| [v2/UI-DESIGN.md](v2/UI-DESIGN.md) | 2.0 界面与交互设计：UE 蓝图共创桌（右键建卡+强类型引脚）、顶部流体灵动岛、双悬浮面板/悬浮球与极净底边 |
| [v2/COORDINATION-AND-OPEN-API.md](v2/COORDINATION-AND-OPEN-API.md) | 2.0 组织协调引擎、好友与团队预留入口、复合模型网关预留，以及外部智能体平台 REST/MCP 统一交付接口规范 |
| [v2/CODE-AUDIT-AND-CLEANUP.md](v2/CODE-AUDIT-AND-CLEANUP.md) | 全仓代码复用、大单体拆分、退役文件直接删除清单，以及工作区垃圾清理脚本与 `.gitignore` 加固 |
| [v2/REFACTORING-PLAYBOOK.md](v2/REFACTORING-PLAYBOOK.md) | M0–M4 大规模重构分阶段实施手册：详细流程、避坑要点、核心代码示例与可直接复制执行的工程提示词 |
| [v2/agent-a-backend-platform/README.md](v2/agent-a-backend-platform/README.md) | **双智能体并行包 A**：后端协同引擎 + 开放平台接口 + CLI/核心底座（独占 `shared`/`server`/`agent-core`/`cli`） |
| [v2/agent-b-frontend-desktop/README.md](v2/agent-b-frontend-desktop/README.md) | **双智能体并行包 B**：UE 蓝图共创桌 + 流体灵动岛 + 双悬浮球 + 桌面壳（独占 `web`/`desktop`/`design-audit`） |
| [v2/prototype/index.html](v2/prototype/index.html) | 2.0 高保真可交互原型（蓝图桌 + 流体灵动岛 + 悬浮球看板 + 和鸣对话面板 + 团队/好友/模型/设置/开放接口浮窗） |

## 5. 系统问题审查与整改文档（`audit/`）

| 文档 | 用途 |
|---|---|
| [audit/README.md](audit/README.md) | 审查总览、核心根因汇总与 P0/P1/P2 修复优先级路线图 |
| [audit/01-HARDCODED-CONTENT.md](audit/01-HARDCODED-CONTENT.md) | 硬编码与开箱预留内容全量清查（示例蓝图/假成员/欢迎语/硬编码地址）与根除方案 |
| [audit/02-SPLASH-ANIMATION.md](audit/02-SPLASH-ANIMATION.md) | 开屏动画完全失效的 5 重根因分析与全量播放改造方案 |
| [audit/03-UI-AND-DYNAMIC-ISLAND.md](audit/03-UI-AND-DYNAMIC-ISLAND.md) | 蓝图画桌 `0px` 塌陷、卡片创建/编辑缺失、顶部灵动岛双端失效、UI 缺陷与冗余解释文案清退清单 |
| [audit/04-WORKSPACE-CLEANUP.md](audit/04-WORKSPACE-CLEANUP.md) | 工作区 9.35 GB 臃肿全量盘点、L0–L4 分级清理命令与 `.gitignore` 防污染加固 |

## 6. 登录界面重构方案（`login-redesign/`）

| 文档 | 用途 |
|---|---|
| [login-redesign/README.md](login-redesign/README.md) | 定案总览：方案 1「蓝图插线入桌」+ 三幕式启动全链路 |
| [login-redesign/01-PATCH-LOGIN-SPEC.md](login-redesign/01-PATCH-LOGIN-SPEC.md) | 蓝图插线登录工程与交互规格（Verlet 重力物理导线、双卡拖拽、琵琶拨弦、排斥/熔丝错误态） |
| [login-redesign/02-LOGIN-TO-MAIN-TRANSITION.md](login-redesign/02-LOGIN-TO-MAIN-TRANSITION.md) | 登录成功 → 进入主页面 `680ms`「一镜到底」空间转场动画规格与时间轴 |
| [login-redesign/prototype.html](login-redesign/prototype.html) | 全链路实玩原型（含物理插线登录 + 登录成功后自动播放完整入桌转场 + 退回重播） |

## 7. 主工作台重构方案（`workspace-redesign/`）

| 文档 | 用途 |
|---|---|
| [workspace-redesign/README.md](workspace-redesign/README.md) | 极净双侧工作台总览与文件索引（含 `examples/` React/TS/Zustand/CSS 示例代码） |
| [workspace-redesign/01-AGENT-CAPSULE-SPEC.md](workspace-redesign/01-AGENT-CAPSULE-SPEC.md) | 底部智能体胶囊长条工程规格（四态状态机、拖卡投喂、斜杠指令与回执撤销） |
| [workspace-redesign/02-MULTI-SPACE-BOARD-SPEC.md](workspace-redesign/02-MULTI-SPACE-BOARD-SPEC.md) | 多团队 × 多看板 × 个人看板数据模型、服务端 API 契约与灵动岛自适应切换 |
| [workspace-redesign/prototype.html](workspace-redesign/prototype.html) | 可交互高保真原型（零左右侧边栏 + 蓝图画桌连线 + 底部智能体胶囊 + 顶部灵动岛 + 看板全景） |

## 8. 灵动岛与主界面视觉重构施工包（`island-and-ui-overhaul/`）

| 文档 | 用途 |
|---|---|
| [island-and-ui-overhaul/README.md](island-and-ui-overhaul/README.md) | 改造前后对照总览与文件导航（含 `examples/` React/TS/CSS 参考代码） |
| [island-and-ui-overhaul/01-DYNAMIC-ISLAND-OVERHAUL.md](island-and-ui-overhaul/01-DYNAMIC-ISLAND-OVERHAUL.md) | 灵动岛与协同舱视觉/交互重构规格（剥离 1.x 冷黑样式、磨砂流体胶囊、团队/个人双态与舱体瘦身） |
| [island-and-ui-overhaul/02-MAIN-UI-VISUAL-OVERHAUL.md](island-and-ui-overhaul/02-MAIN-UI-VISUAL-OVERHAUL.md) | 主界面视觉提纯规格（网格 `40×200` 长方形修复、清空左右侧边块、拖拽带层级与蓝图卡片轻量化） |
| [island-and-ui-overhaul/03-ENGINEERING-PROMPTS.md](island-and-ui-overhaul/03-ENGINEERING-PROMPTS.md) | 5 套可直接复制执行的分阶段工程提示词（带精确文件范围、红线约束与验收命令） |
