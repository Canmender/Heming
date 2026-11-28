# 02 · 悬浮灵动岛、弹簧物理引擎与桌面常驻托盘改造指南

本文档针对 `packages/web` 灵动岛组件与 `packages/desktop` Electron 壳层，修复「主窗最小化/关闭后灵动岛消失」「休眠态不可见」「文字拉伸形变」等核心缺陷，并落地**默认绑定「个人看板（默认）」**的桌面常驻体验。

---

## 1. 现状诊断（现有代码精确位置）

| 缺陷 | 现有代码位置 | 根因分析 |
| --- | --- | --- |
| 桌面常驻默认不拉起 | `packages/desktop/island-bridge.js` L331–L335 | `syncSnapshot` 中把 `mainWindowFocused` 硬编码为 `true`，导致默认 `auto-handoff` 模式下判断主窗聚焦而直接跳过 `ensureWindow()` |
| 休眠态自动隐藏 | `packages/desktop/island-window.js` L165–L172 | `shouldShowIsland` 在 `presentation === "dormant"` 时固定返回 `false` |
| 空任务时 DOM 自我隐藏 | `packages/desktop/island.html` L418–L422 & L55 | `!snapshot.primary` 直接隐藏根节点；且 CSS 试图过渡 `height: 32px -> auto`（浏览器无法插值 `auto`） |
| 关主窗即杀岛并退出 | `packages/desktop/main.js` L1405 & L2379–L2381 | 主窗 `closed` 时直接销毁灵动岛；`window-all-closed` 直接 `app.quit()`；缺少应用级 `Tray` 与 `closeToTray` |
| Web 端灵动岛底色被浅色覆盖 | `packages/web/src/styles/v2-island.css` L15–L20 | 用浅色半透明背景覆盖了 `v2-tokens.css` L28 的深黑曜石 `--v2-island-bg: #1b1917` |
| 展开形变拉伸文字 | `packages/web/src/lib/motion/useFlipMorph.ts` L89–L95 | 使用非等比 `scale(sx, sy)` 做 FLIP 变形，导致内部字体与图标被拉扁/拉长 |

---

## 2. 核心形态与交互约束

1. **悬浮四圆角灵动岛（严禁刘海）**：
   - 顶部固定留白 `top: 12px`，四边独立大圆角（折叠态 `border-radius: 999px`，展开态 `24px`），黑曜石底色 `#1B1917`。
   - **四合一布局**：
     - 左侧：当前看板切换器（`个人看板（默认）` / 多个人看板 / 团队看板）+ 新建看板。
     - 中间：当前状态微指示（如框选/传卡提示、桌面常驻快速提问或状态胶囊）。
     - 右侧：当前看板协作成员 & AI 角色头像（**按住直接拖到画布卡片盖章**；**单击聚光灯高亮**该成员相关卡片）+ `+` 好友/团队入口 + 「桌面常驻」一键最小化到托盘按钮。
2. **桌面常驻默认归属**：
   - 桌面常驻灵动岛在无活跃任务（`dormant`）时**保持悬浮胶囊可见**，默认绑定 **「个人看板（默认）」**（严禁称作「个人知识库」）。
   - 鼠标移入桌面灵动岛自动弹簧展开：支持**快速记一张卡 / 快捷问 AI**、**切换投递目标看板**、以及**拖入文字或文件直接生成卡片**到对应看板；移出自动回弹收起。

---

## 3. 逐文件改造清单

### 3.1 `packages/web/src/lib/motion/useFlipMorph.ts` → 替换为速度守恒 JS 弹簧引擎

- **废弃** `scale(sx, sy)` 变形方案。
- 改为基于 `requestAnimationFrame` 的**一阶物理弹簧插值**（`stiffness = 0.19`, `damping = 0.72`），直接插值容器的 `width`、`height`、`borderRadius`，内容层通过 `overflow: hidden` + 独立淡入淡出（`opacity` `140ms`）衔接。
- **可打断性**：在展开中途移出鼠标或切换态时，保留当前 `velocity`，向新目标平滑折返，无瞬间跳变。完整参考实现见 [store-and-api-migration.ts](examples/store-and-api-migration.ts)。

### 3.2 `packages/web/src/styles/v2-island.css` & `DynamicIslandHost.tsx`

1. 删除 `v2-island.css` L15–L20 的浅色覆盖，恢复 `#1B1917` 黑曜石基底、暖白字色 `#F5F2EB` 与柔和内高光描边 `rgba(255,255,255,0.08)`。
2. 在 `DynamicIslandHost.tsx` 中集成 4 种展开面板（同容器弹簧变形，不额外弹 Modal）：
   - `boards`：个人私密看板列表 + 团队协作看板列表 + 新建按钮。
   - `transfer`：画布拖拽卡片靠近顶部（`clientY < 130`）时自动弹开，展示其它看板作为投放槽（显示「松手复制到…」/ 按住 `Shift` 显示「松手移动到…」）。
   - `social`：点击 `+` 展开好友搜索、好友申请审批、一键邀请好友进当前团队。
   - `quick`：一键点击「桌面常驻」通知 Electron 隐藏主窗并确保桌面灵动岛处于可见状态。

### 3.3 `packages/desktop/island-window.js`

1. `shouldShowIsland(state)` 改造：
   - 新增配置项 `showWhenDormant: true`（默认开启）。
   - 当 `policy === "always"`，或 `policy === "auto-handoff" && !mainWindowFocused` 时，即使 `presentation === "dormant"` 也返回 `true`。
2. 扩展 IPC 动作白名单（允许桌面岛直接写回个人/团队看板）：
   - 新增：`quick_add_card`、`quick_ask_ai`、`switch_target_board`、`drop_files_to_board`、`restore_main_window`。

### 3.4 `packages/desktop/island-bridge.js`

1. 修复 L331–L335 的 `mainWindowFocused: true` 硬编码：
   - 改为读取真实主窗口状态：`const focused = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && mainWindow.isFocused());`
2. 监听主窗 `minimize`、`hide`、`blur`、`focus`、`show` 事件，实时调用 `reconcileVisibility()` 同步桌面岛显隐。
3. 在 `snapshot` 中注入 `targetBoard: { id, name, scope }`（默认 `{ id: "personal-default", name: "个人看板（默认）", scope: "personal" }`）与 `boards` 列表，供桌面岛快速切换投递目标。

### 3.5 `packages/desktop/island.html`

1. 移除 L418–L422 `!snapshot.primary` 时隐藏根节点的逻辑；无任务时渲染极简常驻胶囊（绿点 + `个人看板（默认）` + 快捷 `+`）。
2. 移除 `height: auto` CSS 过渡，接入与 Web 端同参数的 JS 弹簧尺寸驱动，并调用 `window.islandAPI.resize(w, h)` 同步无边框透明窗口边界。
3. 增加 `mouseenter` 展开、`mouseleave`（非输入焦点时）延迟 `220ms` 收起，以及 `dragover`/`drop` 文件与纯文本接收槽。

### 3.6 `packages/desktop/main.js`

1. **应用级系统托盘（`Tray`）**：
   - 在 `app.whenReady()` 创建全局 `Tray`，右键菜单提供：「显示主工作台」「切换桌面灵动岛」「新建卡片到个人看板」「退出鹤鸣」。
2. **关闭主窗最小化到托盘（`closeToTray`）**：
   - 主窗 `close` 事件中，若 `!app.isQuitting && config.closeToTray !== false`，执行 `e.preventDefault(); mainWindow.hide();`，并立即触发 `islandBridge.onMainWindowHidden()` 拉起桌面灵动岛。
   - 移除 L1405 在主窗关闭时销毁灵动岛的逻辑，改为仅在 `before-quit` 时清理。
   - 修改 L2379–L2381 的 `window-all-closed`：存在常驻托盘时不调用 `app.quit()`。
   - 完整参考代码见 [ipc-and-tray-example.js](examples/ipc-and-tray-example.js)。

---

## 4. 验收检查点

- [ ] 主窗点击关闭或「桌面常驻」后，进程退至托盘，桌面顶部悬浮四圆角灵动岛常驻可见且默认显示「个人看板（默认）」。
- [ ] 悬停桌面灵动岛平滑弹簧展开，输入一句话回车即可落卡到「个人看板（默认）」，重新打开主窗立即可见该卡片。
- [ ] 拖入一段文字或本地文件到桌面灵动岛，自动创建卡片并支持切换目标看板。
- [ ] 灵动岛展开/收起及中途打断全程无文字拉伸、无瞬跳。
