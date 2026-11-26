# 和鸣重构分阶段工程提示词（可直接复制执行）

> 使用方式：按顺序每次复制**一个阶段**交给编程智能体执行；每个阶段都有明确的文件范围、设计红线与自动化验收命令，避免一次改动过大导致失控。

---

## Prompt 1 · 重构顶部灵动岛与协同舱（解决「灵动岛丑、展开断层、黑盒臃肿」）

```text
请根据以下规格文档和代码示例，重构和鸣桌面端/Web 端的顶部流体灵动岛与协同舱：
- 规格文档：docs/island-and-ui-overhaul/01-DYNAMIC-ISLAND-OVERHAUL.md
- 代码参考：docs/island-and-ui-overhaul/examples/DynamicIslandPill.example.tsx、IslandCabin.example.tsx、v2-island-overhaul.css

执行范围：
1. 剥离 packages/web/src/index.css（约 L3162-L3580）中 1.x 冷黑 --island-* 样式对 v2 灵动岛的覆盖，统一改为 packages/web/src/styles/v2-tokens.css 的宣纸/端砚半透明磨砂玻璃体系。
2. 升级 packages/web/src/components/island/DynamicIslandPill.tsx 与 DynamicIslandHost.tsx：
   - 胶囊高度统一为 36px、圆角 999px、带柔和投影；
   - 团队看板态展示「状态灯 + 在线人数 + 待印鉴/协同态 + 最多 3 枚头像叠层」；
   - 个人看板态自动收敛为「黛青灯 + 个人私密 · 云端已同步」，不出现团队元素。
3. 瘦身 packages/web/src/components/island/IslandCabin.tsx 与 packages/web/src/styles/v2-island-cabin.css：
   - 宽度收至 420px，居中对齐（left: 50%; transform: translateX(-50%)）；
   - 只保留高频协同（在线席位/聚焦/催办、待落印>0时显示、撞车>0时显示）+ 底栏轻入口（团队/模型/开放平台/设置）；
   - 删除所有冗余解释文案（如“点名字，画桌只亮他的卡”“验收后同事务解锁下游”等）。
4. 顺手修复 packages/desktop/island.html 中 `var activity = activity();` 的变量提升 TypeError。

硬性红线：
- 禁止使用 #ffffff、#000000、紫色渐变、emoji（如 ✨）或任何未纳入 v2-tokens.css 五档 --v2-text-* 的字号字面量。
- 禁止保留任何“本机 / 本地工作台”标签。

完成后执行验收：
pnpm --filter @heming/web exec vitest run src/components/island/
pnpm --filter @heming/web run typecheck
```

---

## Prompt 2 · 清空左右边缘 + 落地左上多看板切换器 & 底部智能体四态胶囊

```text
请根据以下规格与参考代码，将主工作台重构为「极净双侧 + 左上多空间多看板 + 底部智能体四态胶囊」架构：
- 规格文档：docs/workspace-redesign/README.md、01-AGENT-CAPSULE-SPEC.md、02-MULTI-SPACE-BOARD-SPEC.md
- 参考代码：docs/workspace-redesign/examples/space-board.store.ts、AgentCapsuleBar.tsx、SpaceBoardSwitcher.tsx、V2Shell.example.tsx、v2-capsule-and-switcher.css

执行范围：
1. 修改 packages/web/src/components/v2/V2Shell.tsx：
   - 彻底移除 <FloatingDialoguePanel /> 与 <FloatingTeamBoard />，删除 packages/web/src/styles/v2-floats.css，确保视口左右两侧 0 像素常驻控件。
   - 挂载左上 <SpaceBoardSwitcher />（z-index: 62，显式声明 -webkit-app-region: no-drag; app-region: no-drag，避免被 .v2-titlebar-drag 拦截点击）、居中 <BoardExposeOverlay />、底部 <AgentCapsuleBar />。
2. 在 packages/web/src/store/ 新增或扩展多空间/多看板状态（个人空间 + 多团队 × 多看板），移除 LOCAL_TEAM_ID / localOnly / sampleBlueprint 等本地草图与硬编码示例数据；新建空白看板打开必须为 0 卡片。
3. 在 packages/web/src/components/capsule/AgentCapsuleBar.tsx 实现四态胶囊（idle / focused / sheet / working-mini）：
   - 支持 Ctrl/Cmd+J 唤起、Esc 折叠且不中断后台执行；
   - 自动绑定画桌选中卡片为 #CODE 挂签；
   - 支持斜杠指令（/建卡、/拆解、/整理、/体检、/切板）与真实画桌动作回执（定位 + 撤销）。
4. 同步在 packages/server 补齐 /api/v2/spaces、/api/v2/teams、/api/v2/spaces/:spaceId/boards、/api/v2/boards/:boardId/snapshot 端点（兼容旧版团队默认看板映射）。

完成后执行验收：
pnpm --filter @heming/web exec vitest run src/components/v2/ src/components/blueprint/
pnpm --filter @heming/web run typecheck
```

---

## Prompt 3 · 蓝图画桌提纯 + 卡片轻量化 + 「拖卡投喂」联动

```text
请根据 docs/island-and-ui-overhaul/02-MAIN-UI-VISUAL-OVERHAUL.md 与 docs/workspace-redesign/01-AGENT-CAPSULE-SPEC.md，完成蓝图画桌与卡片的视觉与交互提纯：

执行范围：
1. 移除 BlueprintDesk.tsx 中旧版 .bp-titlebar（5px 硬方盒工具条），把缩放读数与「归位」收至画桌右下角极轻半透明胶囊（opacity 0.65，hover 1）。
2. 保持 geometry.ts 中 4 层正方形网格（确保 background-image 层数与 backgroundSize 项数严格一致，绝不回归 40×200 长方形）；优化空桌提示为居中微印「空」+ 一行轻提示。
3. 优化 BlueprintNodeCard.tsx 与 v2-blueprint.css：
   - 弱化顶部 6px 实心黑粗条（收细至 3px 或改为左上类型色标微点）；
   - 卡片圆角升级为 12px，选中态使用朱砂描边 + 柔环并同步点亮相连贝塞尔线；
   - 卡片拖拽过程检测 [data-agent-capsule-dropzone] 磁吸热区：进入热区时触发底部胶囊虚线高亮，松手时卡片弹回原位并将卡片绑定至底部智能体胶囊并聚焦输入框。

完成后执行验收：
pnpm --filter @heming/web exec vitest run src/components/blueprint/
pnpm --filter @heming/web run build
```

---

## Prompt 4 · 开屏全量播放 + 蓝图插线登录 + 680ms 一镜到底入桌转场

```text
请根据以下规格文档，修复开屏动画失效并重构登录界面及登录入桌转场：
- 开屏规格：docs/audit/02-SPLASH-ANIMATION.md
- 登录规格：docs/login-redesign/01-PATCH-LOGIN-SPEC.md
- 转场规格：docs/login-redesign/02-LOGIN-TO-MAIN-TRANSITION.md
- 交互参考：docs/login-redesign/prototype.html

执行范围：
1. 修复 packages/desktop/main.js 与 splash.html：
   - 取消非首次启动的 500ms 截断，确保每次冷启动全量播放 4.73s 开屏动画；
   - 将 .webm (VP9) 放在 <source> 首位并修复 app.asar 解包路径，确保视频正常解码不静默回退；
   - 同步调整 BootWave.tsx 兜底超时避免提前掐断开屏。
2. 按「方案 1 Pro · 蓝图插线入桌」重构 packages/web/src/components/LoginPage.tsx 与 v2-login.css：
   - 纯联网账号登录（严禁出现“本地工作台 / 离线体验”入口）；
   - 实现 Verlet 重力物理导线、双卡拖拽、琵琶拨弦彩蛋、空表单排斥、错误密码熔丝弹脱与回车自动射入插槽；
   - 登录成功后按 5 节拍 680ms「一镜到底」空间转场平滑切入主蓝图画桌（支持 prefers-reduced-motion 降级）。

完成后执行验收：
pnpm --filter @heming/web exec vitest run src/components/LoginPage
pnpm --filter @heming/web run typecheck
```

---

## Prompt 5 · 根除开箱硬编码预留内容 + 工作区 9.35 GB 清理加固

```text
请严格按照以下两份审查文档，彻底清理开箱硬编码预留数据与工作区构建垃圾：
- 硬编码清单：docs/audit/01-HARDCODED-CONTENT.md
- 工作区清理手册：docs/audit/04-WORKSPACE-CLEANUP.md

执行范围：
1. 删除 packages/web/src/lib/blueprint/seed.ts 中的 sampleBlueprint / SAMPLE_MEMBERS 注入路径、FloatingDialoguePanel 的预设对话、以及知识库自动写入的「# 欢迎使用知识库」硬编码引导文件；统一端口配置，消除 3000 vs 8686 硬编码分歧。
2. 按 04-WORKSPACE-CLEANUP.md 的 L0–L3 清单清理 packages/desktop/release、packages/setup/release、.agents/worktrees、.tmp 等非源码产物（不删除源码、不删未合并分支）。
3. 补齐根目录 .gitignore（加入 .agents/worktrees/、.tmp/、packages/*/release/ 等），避免工作区再次膨胀。

完成后执行验收：
git status
pnpm --filter @heming/web exec vitest run
```
