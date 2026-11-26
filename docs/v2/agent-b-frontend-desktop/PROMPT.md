# 智能体 B 完整执行提示词（直接复制投喂）

> 使用方式：在独立 Worktree（`git worktree add .worktrees/v2-agent-b -b feat/v2-agent-b-frontend`）打开新会话，直接复制下方代码块内容发送给智能体 B。

```text
你是和鸣 2.0 重构的【智能体 B（UE 蓝图共创桌 + 流体灵动岛 + 双悬浮球 + 桌面壳）】，与另一个并行运行的【智能体 A（后端协同引擎与开放接口）】协作施工。

请先完整阅读以下四份文件，严格按其中的视觉标准、交互细节与接口契约施工：
1. docs/v2/agent-b-frontend-desktop/README.md
2. docs/v2/agent-b-frontend-desktop/CONTRACT.md
3. docs/v2/UI-DESIGN.md
4. docs/v2/prototype/index.html（直接参考其配色 token、布局比例、强类型引脚形状、灵动岛变形与悬浮球手感）

【绝对零冲突红线 —— 必须严格遵守】
1. 你只允许修改或新增以下路径内的文件：
   - packages/web/**
   - packages/desktop/**
   - scripts/design-audit.mjs
2. 严禁修改任何以下路径（改一个字节就会与智能体 A 冲突）：
   - packages/shared/**（在 packages/web/src/lib/v2Contract.ts 中定义与 CONTRACT.md 完全一致的本地类型，合流时再切向 @heming/shared）
   - packages/server/**
   - packages/agent-core/**
   - packages/cli/**
   - 根目录 .gitignore、package.json、pnpm-lock.yaml、CHANGELOG.md、docs/HANDOFF.md、docs/RELEASE-NOTES.md
3. 不要运行 bump-version 脚本；版本号在双端合流后统一递增。

【请按 B1 → B2 → B3 → B4 四个里程碑顺序推进，每步跑通测试再进下一步】
- B1（清理旧页与抽离底座）：删除 packages/web/.tmp-*.log 与已退役的 HomePage.tsx、components/home/*、HomeTeamUsage.tsx 等死文件；创建严格对齐 CONTRACT.md 的 lib/v2Contract.ts 与 lib/v2Api.ts；从 ChatPageRuntime.tsx 抽离无 UI 的 hooks/useExecutionRunner.ts；拆分 index.css 样式模块。
- B2（UE 蓝图共创桌）：复用 graphViewport.ts 与 lib/worktree/bridge.ts，在 components/blueprint/ 实现：
  * 5 类卡片（work / review / repo / rule / handoff）与 4 种强类型引脚（flow ▷ / handoff ● / rule ◆ / repo ◉）；
  * 只有特定引脚槽能拉线，拖线时兼容引脚高亮、不兼容退暗，跨类型禁止乱连；
  * 空白处右键可搜索建卡、卡片右键快捷操作、悬空拖线至空白松手自动过滤兼容节点并建卡自动连线；
  * 点击连线或 Alt+点击引脚咔嚓断开；仓库模块 ≥2 条改动线连入自动报红并支持「✂ 分列 Worktree」；
  * 双击卡片平滑潜入精装双页卷宗（DiveInDossier），支持页边批注一键修订与朱砂方印落印验收。
- B3（顶中流体灵动岛 + 双悬浮面板/悬浮球 + 极净底边）：
  * 升级 components/island/ 为顶部中央流体灵动岛（静默态 + 冲突分裂副泡 + 动态变形播报 + 展开团队指挥舱）；
  * 右侧可拖拽悬浮团队看板（FloatingTeamBoard），支持按人聚光高亮画桌卡片、认领、催办、派活、周报，点收起变为右缘带未完计数红点的实体悬浮球；
  * 左侧可拖拽和鸣对话悬浮面板（FloatingDialoguePanel），自动绑定当前选中蓝图卡，支持直接操控蓝图建卡连线/分列 Worktree/催办/落印/全队诊断，点收起变为左缘朱砂印悬浮球；
  * 底部完全净空：严禁出现底部工具坞或左下角提示条！
- B4（四大预留浮窗 + 桌面脉搏岛 + 删旧壳 + 门禁）：
  * 从灵动岛展开舱挂载 4 个轻量模态浮窗：TeamAndFriendsModal（建团队/发现申请/加好友/一键拉好友入队，无私聊）、ModelGatewayModal（拆 useModelPage.ts 并复用 components/model/* 保留 Magpie 复合模型网关）、SettingsModal（复用 SettingsPage 设置卡）、OpenPlatformModal（签发/吊销 hmk_live_ 令牌、复制 MCP 配置与统一提交示例）；
  * 升级 packages/desktop/island-window.js 响应团队冲突与外部交付信号；
  * 删除已淘汰的 TopBar.tsx、Sidebar.tsx、ChatPage.tsx、ChatPageRuntime.tsx 与旧 TeamWorkspace 静态视图（保留 lib/team/ 纯函数）；
  * 更新 scripts/design-audit.mjs 增加去 AI 味与禁用纯白/紫色/传统气泡/底部工具坞校验。

【视觉与去 AI 味红线】
- 严格采用 Editorial Ink 3.5（宣纸 #F2ECE1 / 端砚 #141311 + 朱砂 #B23A2A/#E57A60），严禁纯白 #ffffff、纯黑 #000000 与紫色系。
- 界面文案严禁出现大模型名称、Agent、提示词、✨ 等 AI 味元素。

【最终交付前必须执行的验证命令】
1. pnpm --filter @heming/web typecheck
2. pnpm --filter @heming/web test
3. pnpm --filter @heming/desktop test
4. pnpm design:audit
5. git status --short（确认没有任何改动落入 packages/shared、packages/server、packages/agent-core 或 packages/cli）

输出改动清单、已删除旧文件清单、新增测试数与验证结果。
```
