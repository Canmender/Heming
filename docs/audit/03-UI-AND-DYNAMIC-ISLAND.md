# 03 · 主界面失效、卡片缺失、灵动岛失效、UI 缺陷与冗余文案审查

> **对应问题**：`3、界面完全失效，没有卡片创建等一系列内容，顶部灵动岛完全失效，存在大量UI设计缺陷，无数不需要的解释文字`

---

## 一、P0 致命故障：为什么主界面完全失效、无法创建卡片

### 1.1 蓝图画桌 `.bp-desk` 高度塌陷为 `0px`，整张画布被裁剪消失
- **故障位置**：
  - [packages/web/src/components/v2/V2Shell.tsx:31-33](../../packages/web/src/components/v2/V2Shell.tsx)
  - [packages/web/src/styles/v2-shell.css:18-22](../../packages/web/src/styles/v2-shell.css)
  - [packages/web/src/styles/v2-blueprint.css:11-23](../../packages/web/src/styles/v2-blueprint.css)
- **代码证据**：
  ```css
  /* packages/web/src/styles/v2-shell.css:18-22 */
  .v2-stage {
    position: absolute;
    inset: 0;
    overflow: hidden;
    /* 缺失 display: flex！这是一个普通 block 容器！ */
  }
  ```
  ```css
  /* packages/web/src/styles/v2-blueprint.css:11-23 */
  .bp-desk {
    position: relative;
    flex: 1 1 auto; /* 父元素不是 flex，此规则完全无效！ */
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    /* 缺失 width: 100%; height: 100%！ */
  }
  ```
- **精确故障链路**：
  1. `.bp-desk` 内部的所有子元素（`.bp-grid`、`.bp-sr-only`、`.bp-world`、`.bp-titlebar`、`.bp-desk-empty`、`.bp-palette`、`.bp-menu`、`.bp-dossier-backdrop`）**全部是 `position: absolute` 或 `position: fixed`**，脱离文档流，贡献 `0px` 高度。
  2. `.v2-stage` 是 `display: block`，导致 `.bp-desk` 的 `flex: 1 1 auto` 彻底失效，`.bp-desk` 计算高度为 **`0px`**！
  3. `.bp-desk` 又设置了 `overflow: hidden`，将整张画布、网格、所有卡片、左上角缩放栏、空态提示**全部裁切为不可见**！
  4. 用户在屏幕上看到的背景色只是外层 `.v2-shell` 的底色；用户在空白处点击或**右键点击**，事件命中 `.v2-stage` 而不是 `0px` 高的 `.bp-desk`，因此 **`handleDeskContextMenu` 永远不会触发**，界面表现为「一片死寂，没有卡片，右键也无法建卡」！
  5. **为什么单测没发现**：`BlueprintDesk.test.tsx` 在 `jsdom` 中运行（不计算 CSS 布局），`BlueprintDesk.tsx:54` 遇到 `rect.height <= 0` 时直接兜底使用 `FALLBACK_SIZE = { w: 1280, h: 800 }`，单测还直接对 `blueprint-desk` 元素 `fireEvent.contextMenu`，完美绕过了这个致命 CSS Bug。
- **修复方案**：
  - `.v2-stage` 增加 `display: flex; flex-direction: column;`；
  - `.bp-desk` 显式增加 `width: 100%; height: 100%;`；
  - 并在桌面冒烟脚本中增加真机 `getBoundingClientRect().height > 400` 断言。

---

## 二、卡片创建与完整生命周期缺失（即使修好 `0px` 塌陷仍不可用）

| 编号 | 缺陷位置 | 现状问题 | 修复方案 |
|---|---|---|---|
| C-01 | [BlueprintDesk.tsx:548-579](../../packages/web/src/components/blueprint/BlueprintDesk.tsx) | **没有显式「+ 新建卡片」按钮**。左上角标题条只有缩放和「归位」，新用户完全不知道要右键空白处建卡 | 在画桌操作区（或顶栏/快捷工具处）增加清晰的「+ 新建卡片」按钮，同时保留右键与拖线悬空建卡 |
| C-02 | [BlueprintDesk.tsx:461-472](../../packages/web/src/components/blueprint/BlueprintDesk.tsx) + [v2Api.ts:423-429](../../packages/web/src/lib/v2Api.ts) | **建卡无法填标题/内容**。点选类型后直接落出一张写着 `"未命名工作项"`、`"验收："`、`"模块："` 的半截空卡 | 建卡时支持直接输入标题，或在卡片落地后自动聚焦标题内联编辑框 |
| C-03 | [DiveInDossier.tsx:124-175](../../packages/web/src/components/blueprint/DiveInDossier.tsx) + [BlueprintNodeCard.tsx:228-230](../../packages/web/src/components/blueprint/BlueprintNodeCard.tsx) | **全界面没有任何卡片编辑能力！** `DiveInDossier` 里标题、摘要、状态、负责人、截止日期全都是只读文本（`<h2>`/`<span>`）；且 `repo`/`rule`/`handoff` 三类卡连卷宗都打不开（`canDive = false`）。用户一旦建了一张 `"模块："` 卡片，**永远无法改名、改路径、改摘要、改状态** | ① 支持卡片标题/摘要/状态/负责人/截止日期/代码路径的可编辑表单；② 允许所有 5 类卡片打开详情/编辑面板（工作项/编审走双页卷宗，仓库/约定/交接走属性抽屉或简化卷宗） |
| C-04 | [v2Api.ts:177-291](../../packages/web/src/lib/v2Api.ts) | **本机后备后端纯内存存储，刷新/重启即全部丢失！** `createLocalBlueprintBackend` 只存在 JS 局部变量 `let nodes / let wires` 中，没有落盘 `localStorage` 或本地文件 | 接入 `localStorage`（或桌面端本地文件桥）做本机持久化，确保单机模式重启后卡片与连线不丢 |
| C-05 | [BlueprintWireLayer.tsx:74,84](../../packages/web/src/components/blueprint/BlueprintWireLayer.tsx) | **单击连线无确认直接删除**，误触率极高 | 改为选中连线后按 `Delete`/`Backspace` 断线，或保留 `Alt+点击` 快断，单击只做选中高亮 |

---

## 三、顶部灵动岛双端完全失效审查（形态 A 应用内 + 形态 B 桌面窗）

### 3.1 应用内顶部灵动岛（形态 A）的 6 处结构性失效

| 编号 | 缺陷位置 | 根因与现象 | 修复方案 |
|---|---|---|---|
| I-01 | [DynamicIslandPill.tsx:14-26](../../packages/web/src/components/island/DynamicIslandPill.tsx) | **主胶囊彻底不可点击！** 无进行中任务时（常态），渲染 `IslandDormantPill`（`<div role="img">`，`cursor: default`，没有 `onClick`）。用户点击顶部正中「和鸣」胶囊**没有任何反应** | 将顶中主胶囊本身设为交互按钮：点击主胶囊即可展开/收起「团队指挥舱」或状态面板，合并冗余的二级按钮 |
| I-02 | [v2-island-cabin.css:12-22](../../packages/web/src/styles/v2-island-cabin.css) | **指挥舱与触发按钮严重右偏错位！** `.island-cabin-layer` 写了 `position: absolute; top: 38px; left: 50%;`，却**漏写了 `transform: translateX(-50%)`！** 导致「指挥舱」按钮错位悬在主胶囊右下方，展开后的 `560px` 宽面板左边缘贴在屏幕正中，右侧直接冲出窗口边界被截断 | 合并单层定位容器，或在 `.island-cabin-layer` 补齐 `transform: translateX(-50%)`，并去掉叠床架屋的双胶囊结构 |
| I-03 | [DynamicIslandHost.tsx:223-245](../../packages/web/src/components/island/DynamicIslandHost.tsx) | **指挥舱点空白处无法收起**。仅给 `expanded` 挂了外部 `pointerdown` 收起，却漏掉了 `cabinOpen` | 给 `cabinOpen` 补充统一的外部点击收起与焦点归还 |
| I-04 | [store/blueprint.ts:119,617-624](../../packages/web/src/store/blueprint.ts) | **`notices` 是死状态，从未在灵动岛或任何 UI 中渲染！** 整个蓝图 store 里十几处 `pushNotice(...)`（连线失败、撞车告警、催办成功、落印解锁、好友申请）写入了 `state.notices`，但全仓**没有任何组件读取 `notices`**，用户操作反馈全部石沉大海 | 将蓝图状态提示统一接入顶部灵动岛的瞬时播报槽（Compact 胶囊），并自动定时收敛 |
| I-05 | [store/island.ts:381-384](../../packages/web/src/store/island.ts) + [ModelGatewayModal.tsx:41-48](../../packages/web/src/components/v2/modals/ModelGatewayModal.tsx) | **岛内与浮窗跳转按钮指向已死亡的 1.x 路由！** `nav:open-team` 调 `useUiStore.getState().setPage("team")`，`ModelGatewayModal`「打开完整模型页」调 `useUiStore.getState().setPage("model")`——但 2.0 的 `App.tsx` 已不再读取 `useUiStore.page`，点击后**浮窗关闭、页面毫无变化**，导致用户彻底无法配置模型供应商与 API Key | ① `nav:open-team` 改为展开右侧看板或打开 `team` 浮窗；② `ModelGatewayModal` 内直接承载完整的模型配置视图（或通过 `OverlayHost` 挂载 `ModelPage`） |
| I-06 | [v2-shell.css:25-34](../../packages/web/src/styles/v2-shell.css) + [index.css:3205-3219](../../packages/web/src/index.css) | **样式双系统打架**：`DynamicIslandHost` 使用 1.x 的 `.island-*`（`index.css` 中定义的 `--island-bg: #141517`），而 `IslandCabin` 使用 2.0 的 `.ic-*`（`v2-island-cabin.css` 中定义的 `--v2-island-bg: #1b1917`），两套底色、边框、圆角、高度都不一致，拼接痕迹极重 | 统一使用同一套灵动岛 token 与容器，由顶部一个主胶囊平滑变形展开，消除上下拼贴的两个孤立胶囊 |

---

### 3.2 桌面独立悬浮灵动岛（形态 B）的 3 处致命崩溃与协议断链

| 编号 | 缺陷位置 | 根因与现象 | 修复方案 |
|---|---|---|---|
| D-01 | [packages/desktop/island.html:417, 455](../../packages/desktop/island.html) | **致命 JS 语法陷阱导致运行即崩！** 外层定义了函数 `function activity() { ... }`，而 `render()` 第 417 行与点击回调第 455 行都写了 **`var activity = activity();`**！由于 `var` 函数作用域提升，`activity` 在调用前被遮蔽为 `undefined`，每次渲染和点击都必抛 **`TypeError: activity is not a function`**，桌面悬浮岛 100% 死亡 | 将两处局部变量改名（如 `var current = activity();`），并补充基于真实 DOM/jsdom 的 `island.html` 渲染与点击回归测试 |
| D-02 | [packages/web/src/store/island.ts:367-420](../../packages/web/src/store/island.ts) | **6 个 2.0 远程动作完全未实现**：`island-window.js` 与 `island.html` 支持发送 `nav:open-blueprint`、`nav:open-board`、`nav:open-dialogue`、`blueprint:nudge`、`blueprint:seal`、`radar:split-worktree`，但 Web 侧 `handleRemoteAction` 的 `switch` 里**一个都没写**，全部掉入 `default` 被静默丢弃 | 在 `handleRemoteAction` 补全全部 6 个 2.0 动作的分发，联动 `useBlueprintStore` |
| D-03 | [packages/web/src/lib/island/v2Pulse.ts:70-81](../../packages/web/src/lib/island/v2Pulse.ts) + [desktopBridge.ts:218-257](../../packages/web/src/lib/island/desktopBridge.ts) | **2.0 脉搏事件类型错配**：`island-window.js` 与 `island.html` 专门写了 `team-conflict`、`work-unlocked`、`work-submitted`、`friend-signal` 四套渲染器，但 `v2Pulse.ts` 全部映射成旧的 `kind: "team"`，且 `desktopBridge.ts` 未透传 `conflict`/`delivery`/`friend` 字段，导致桌面岛 2.0 专用 UI 成为死代码 | 统一两端 `IslandActivity` 联合类型与 `desktopBridge.ts` 序列化字段 |

---

## 四、其他严重 UI / 架构设计缺陷

| 编号 | 位置 | 缺陷描述 | 修复建议 |
|---|---|---|---|
| U-01 | [App.tsx:448-458](../../packages/web/src/App.tsx) + [main.js:902](../../packages/desktop/main.js) | **登录后缺失原生标题栏拖拽带**：`main.js` 启用了 `titleBarStyle: "hidden"` + 40px 高 `titleBarOverlay`（右上角最小化/最大化/关闭三键），但登录后 `V2Shell` 去掉了 `<TitleBar />`，全局没有任何 `-webkit-app-region: drag` 区域——**用户无法拖动窗口**，且右上角 Windows 原生三键直接悬盖在内容之上 | 在 `V2Shell` 顶部保留 40px 隐形拖拽条（`-webkit-app-region: drag`），灵动岛与顶部控件标 `no-drag` 并让出右侧 140px 原生窗口三键安全区 |
| U-02 | [store/blueprint.ts:222-226](../../packages/web/src/store/blueprint.ts) + [v2-floats.css:12-26](../../packages/web/src/styles/v2-floats.css) | **左右两个 300px 浮板默认同时展开**，在 1280px 屏幕上直接吃掉 636px 宽度，中间画桌只剩不到一半视野，且浮板 `top: 50%` 垂直居中压住画布卡片 | 默认收起为边缘悬浮球（或仅按需展开一个），打开时留足画布主视野 |
| U-03 | [FloatingDialoguePanel.tsx:1-6,102-103](../../packages/web/src/components/floats/FloatingDialoguePanel.tsx) | **左侧「和鸣对话」只是硬编码正则演示器**，不连模型、不连会话，与「展开会话」里的真实会话完全割裂 | 接入真实对话/智能体执行链，或统一入口避免一左一中两套割裂对话 |
| U-04 | [v2-tokens.css:76-78](../../packages/web/src/styles/v2-tokens.css) vs [index.css:94-98](../../packages/web/src/index.css) | **字号与设计系统撕裂**：1.x 刚把正文提到 `16px`/`14px`，2.0 `v2-tokens.css` 又把正文缩回 `13px`/`12px`/`11px`，叠加 `v2-modals.css:51-88` 强行覆盖 1.x 变量，造成大浮层（知识库/插件/会话）与主界面视觉风格割裂 | 统一一套字体、字号与颜色令牌，正文不低于 `14px` |
| U-05 | [TeamAndFriendsModal.tsx:336-358](../../packages/web/src/components/v2/modals/TeamAndFriendsModal.tsx) + [V2Modals.tsx:42-45](../../packages/web/src/components/v2/modals/V2Modals.tsx) | **团队列表无法点击切换团队**！`vm-team-row` 只是 `<li>` 没有 `onClick`，且 `V2Shell` 没传 `onSelectTeam`，多团队用户永远只能停在第一个团队 | 把团队行做成可点击切换按钮，并在 `useBlueprintStore` 增加 `switchTeam(teamId)` |
| U-06 | [V2Shell.tsx](../../packages/web/src/components/v2/V2Shell.tsx) | **无账号头像/登出入口**。登录进入 2.0 壳层后，`AccountMenu` 彻底消失，用户既看不到当前登录账号，也找不到「退出登录」按钮 | 在指挥舱头部或设置浮窗内恢复账号信息与退出登录入口 |

---

## 五、全界面「不需要的解释性废话文字」清退清单

当前 2.0 界面存在极严重的**文案过载（AI 自我解释症）**：几乎每个标题、分区、空态、右键菜单项、浮窗页眉和页脚都附带了一大段「教用户理解设计理念」或「重复按钮字面意思」的多余句子。以下按文件逐条列明，**全部建议直接删除或大幅精简**：

### 5.1 顶部灵动岛 & 指挥舱（[IslandCabin.tsx](../../packages/web/src/components/island/IslandCabin.tsx)）
| 行号 | 当前冗余解释文案 | 处理方式 |
|---|---|---|
| L246 | `点名字，画桌只亮他的卡` | **删除**（交互自明） |
| L249 | `还没有人入席。把画桌右下角的卡认领给自己，席位就出现了。` | 精简为 `暂无成员`（且原话“右下角的卡”本身就不准确） |
| L291 | `验收后同事务解锁下游` | **删除**（暴露后端事务术语） |
| L294 | `现在没有等验收的卡。` | 精简为 `无待验收` |
| L321 | `同一条路径被两个人改` | **删除**（重复「撞车」定义） |
| L324 | `眼下没有撞车。` | 精简为 `无冲突` |
| L358 | `都从这里挂载，不离开画桌` | **删除**（解释 UI 架构） |
| L362–367 | 6 个入口的副文案：`活记忆 · 工艺库` / `技能 · 工具连接` / `建队 · 好友 · 拉人入席` / `复合路由 · 配额` / `外观 · 岛 · 小组件` / `令牌 · MCP · 统一提交` | **删除或仅留图标+名称** |
| L386 | `合适的手感留在自己工具里` | **删除**（文艺抒情废话） |
| L440 | `每张卡都能追到人、追到文件、追到落印那一刻` | **删除**（页脚宣传口号） |

### 5.2 蓝图画桌、建卡菜单、右键菜单与卷宗
| 文件与行号 | 当前冗余解释文案 | 处理方式 |
|---|---|---|
| [BlueprintDesk.tsx:581](../../packages/web/src/components/blueprint/BlueprintDesk.tsx) | `桌上还是空的——右键空白处，放第一张卡。` | 精简为 `右键或点 + 新建卡片` |
| [CreateNodePalette.tsx:12-16](../../packages/web/src/components/blueprint/CreateNodePalette.tsx) | 5 条长说明：`需要有人认领并交付的一件事`、`把做完的东西摆上台面，验过才算数`、`几个人的手同时改的同一块代码`、`大家都得守的工程约定`、`把活交给下一个人接着干` | **全部删除**或压到 4 字以内标签，无需教学句子 |
| [CreateNodePalette.tsx:100](../../packages/web/src/components/blueprint/CreateNodePalette.tsx) | `↑↓ 选 · Enter 建 · Esc 收` | **删除**（通用快捷键常识） |
| [NodeContextMenu.tsx:128,139,151,165,175](../../packages/web/src/components/blueprint/NodeContextMenu.tsx) | 每个菜单项下面都硬塞一行副标题：`看工程记录与页边批注`、`已经在你手上`、`提醒 xxx`、`这条卡上还没有线`、`连同连线一起删掉` | **全部删除**，保持干净单行右键菜单（且「这个槽位上挂了 N 条」用词也不准确） |
| [DiveInDossier.tsx:188,204,216,219](../../packages/web/src/components/blueprint/DiveInDossier.tsx) | `批注落在这里`、`落笔在「意图 Diff」旁`、`页边还是白的`、`还没有实测凭证` / `还没有贴实测凭证`（两块空态还写重了） | 精简为 `暂无` 或直接留白 |

### 5.3 左右悬浮面板（对话板 & 看板）
| 文件与行号 | 当前冗余解释文案 | 处理方式 |
|---|---|---|
| [FloatingDialoguePanel.tsx:36](../../packages/web/src/components/floats/FloatingDialoguePanel.tsx) | `我能替你改这张桌：建卡、连线、分列、催办、落印，一句话的事。先点一张卡，我就跟着它说。` | **彻底删除** |
| [FloatingDialoguePanel.tsx:174](../../packages/web/src/components/floats/FloatingDialoguePanel.tsx) | `先点一张卡，我就跟着它说` | 精简为 `未选中卡片`（或未选中时不显示该栏） |
| [FloatingTeamBoard.tsx:341](../../packages/web/src/components/floats/FloatingTeamBoard.tsx) | `先在画桌上点一张卡，认领和派活都跟着它走。` | **删除**，未选中卡片时直接禁用「认领/派活」即可 |

### 5.4 大浮层与四个模态浮窗
| 文件与行号 | 当前冗余解释文案 | 处理方式 |
|---|---|---|
| [OverlayHost.tsx:34,39,44](../../packages/web/src/components/v2/OverlayHost.tsx) | `被验证过的坑、约定与手艺，留在这里等人再翻一次` / `本地插件、技能与工具连接，都从这一页管` / `桌边的短话不够用时，把整段会话摊开来说` | **全部删除**（仅保留标题） |
| [TeamAndFriendsModal.tsx:306,322,332,397,472,483,556](../../packages/web/src/components/v2/modals/TeamAndFriendsModal.tsx) | `建一个团队、把认识的人加进来；好友只用来找人，不发消息。`、`队名、目标、成员数；当前团队带朱砂记号`、`搜到人后可附一句备注，再递好友申请`、`别人递来的申请，和你在等回应的那些` 等 7 处副标题/提示 | **全部删除**，仅保留清晰分区标题与必要状态 |
| [ModelGatewayModal.tsx:56,65,68-71,99,129](../../packages/web/src/components/v2/modals/ModelGatewayModal.tsx) | `多个来源合成一条链路：一个不行，请求自动落到下一个。` + 整段 80 字「复合网关」介绍卡片 + `按链路顺序排；没额度的会自动往后让` + `同一家多个账号看合计，其余来源逐条列` | **全部删除**，直接展示来源配置与额度数据 |
| [OpenPlatformModal.tsx:186,205-207,269,303,374,391-395,408-411](../../packages/web/src/components/v2/modals/OpenPlatformModal.tsx) | 浮窗副标题 + 多处重复说明（`明文只在签发后显示一次` 连续重复写 3 次）+ 长段 curl 解释说明 | 每项规则只保留一次极简提示（≤10 字），去掉重复段落 |
| [SettingsModal.tsx:96,113,143,172,185](../../packages/web/src/components/v2/modals/SettingsModal.tsx) | `主题、灵动岛、工作区与启动提示音；改完立刻生效，和设置页共用同一份状态。`、`和设置页里的开关是同一份设置`、`关掉之后，启动时不再发出提示音。`（甚至提到了 2.0 已经不存在的「设置页」！） | **全部删除**，开关标签本身已表意清楚 |
| [ThemeModeCard.tsx:21-23,63-65](../../packages/web/src/components/settings/ThemeModeCard.tsx) | `深色只改配色，不改变任何功能与文案；与同一页的「主题色」可自由组合。` + `始终使用浅色界面` / `始终使用深色界面`（同义反复） | **全部删除**，只留 `跟随系统 / 浅色 / 深色` 三个选项 |
| [IslandSettingsCard.tsx:31-39,96-118](../../packages/web/src/components/settings/IslandSettingsCard.tsx) | 6 段冗长解释（其中还提到了 2.0 已废弃的「顶栏」字样） | 每项只留开关名与极短必要说明 |
| [LoginPage.tsx:148,159-161,176-178](../../packages/web/src/components/LoginPage.tsx) | `账号由团队管理员开通。`、`数据只保存在这台设备；团队看板与跨端同步不可用，之后可随时登录团队账号。` | 可精简为极短提示或去重 |

---

## 六、实测补充审查：主界面网格变长方形 & 灵动岛/界面观感落差

### 6.1 主界面网格变成 `1:5` 细长矩形（已修复）
- **现象**：进入主界面后，画桌底纹呈现竖长条状的 `40px × 200px` 长方形网格，且每 `40px` 就有一条深色主竖线，视觉杂乱。
- **根因**：
  - [v2-blueprint.css:35-45](../../packages/web/src/styles/v2-blueprint.css#L35-L45) 给 `.bp-grid` 声明了 **4 层** `background-image`：次级竖线（`to right`）、次级横线（`to bottom`）、主级竖线（`to right`）、主级横线（`to bottom`）。
  - 但 [geometry.ts:338-350](../../packages/web/src/components/blueprint/geometry.ts#L338-L350) 的 `gridBackground()` 仅返回了 **2 组** `backgroundSize`（`40px 40px, 200px 200px`）。
  - 按 CSS 背景多层配对规则，2 组尺寸会对 4 层图像循环展开为 `40px, 200px, 40px, 200px`——结果第 2 层（次级横线）被拉成 `200px`，第 3 层（深色主级竖线）反而每 `40px` 重复一次，整张画桌变成 `40×200` 竖长方形且竖线极重。
- **修复**：已修改 [geometry.ts:338-354](../../packages/web/src/components/blueprint/geometry.ts#L338-L354) 显式输出 4 组 `backgroundSize`（`minor, minor, major, major`）与 4 组 `backgroundPosition`，并同步更新 [geometry.test.ts:198-206](../../packages/web/src/components/blueprint/geometry.test.ts#L198-L206) 单元测试（35/35 通过），恢复标准 `40×40` 次级正方形与 `200×200`（5×5）主级正方形。

### 6.2 现有灵动岛与主界面观感低质根因（对照原型）
1. **灵动岛样式割裂**：本体吃 [index.css:3171-3297](../../packages/web/src/index.css#L3171-L3297) 的 1.x 冷黑变量（`#141517`、无磨砂、无外投影），无活动态退化成 `84×26px` 灰字小黑豆；点开 [IslandCabin.tsx](../../packages/web/src/components/island/IslandCabin.tsx) 后胶囊本身不形变，下方凭空断裂掉出 `560px` 实心黑盒并硬塞 6 个大区块。
2. **顶部拖拽带压死左上工具条**：[v2-shell.css:27-37](../../packages/web/src/styles/v2-shell.css#L27-L37) 的 `.v2-titlebar-drag`（`z-index: 61; height: 40px; app-region: drag`）盖住了 [v2-blueprint.css:588-601](../../packages/web/src/styles/v2-blueprint.css#L588-L601) 的 `.bp-titlebar`（`z-index: 6`），且 `.bp-titlebar` 外观仍是 `5px` 硬边框小方盒。
3. **左右贴边红黑块破坏通透感**：[v2-floats.css:439-487](../../packages/web/src/styles/v2-floats.css#L439-L487) 的左侧大红实心块（`46×46px`）与右侧纯黑竖条（`34×76px`）贴死屏幕边缘，与极净蓝图桌风格背道而驰。
4. **落地整改目标**：按 [workspace-redesign/README.md](../workspace-redesign/README.md) 统一切换为**极净双侧 + 暖宣纸/端砚磨砂流体灵动岛 + 左上多空间多看板胶囊（`z-index: 62; app-region: no-drag`）+ 底部四态智能体胶囊长条**。

---

## 七、验收标准

- [x] 画桌网格四层 `background-size` / `background-position` 一一对应，呈现标准正方形网格（不再是 `40×200` 长方形）。
- [ ] 真机启动登录后，蓝图画桌铺满视口（`height >= window.innerHeight - 40`），网格与「+ 新建卡片」按钮清晰可见。
- [ ] 右键空白处、点击「+ 新建卡片」、或从引脚拖线悬空松手均可建卡；建卡后可编辑标题/摘要/状态/路径；刷新/重启后本地卡片不丢失。
- [ ] 点击顶部正中灵动岛主胶囊即可平滑展开指挥舱，水平完全居中不超屏，点外部或 `Esc` 可收起；点击「模型网关」可完成完整模型配置。
- [ ] 最小化主窗口触发桌面独立悬浮灵动岛时，`island.html` 控制台零报错，点击动作可正确回传主窗口执行。
- [ ] 全界面移除上述冗余解释性文案，单屏除业务数据外无大段指导性说明文字。
