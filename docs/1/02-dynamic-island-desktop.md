# 专项二：灵动岛丝滑动效与最小化后桌面常驻技能

## 1. 现状问题诊断

| 问题现象 | 对应代码位置 | 根因分析 |
| --- | --- | --- |
| 桌面切走后完全不显示灵动岛 | `packages/desktop/island-window.js` L165–L172 | `shouldShowIsland` 在 `presentation === "dormant"` 时硬返回 `false` |
| 有活动也不一定创建桌面岛窗口 | `packages/desktop/island-bridge.js` L331–L335 | `syncSnapshot` 硬编码 `mainWindowFocused: true`，在默认 `auto-handoff` 下提前 `return` |
| 桌面岛无静息常驻形态 | `packages/desktop/island.html` L418–L422 | `!snapshot.primary` 直接 `root.hidden = true` |
| 关闭主窗直接退出，后台不留存 | `packages/desktop/main.js` L1405, L2379–L2381 | 无应用级 `Tray` 托盘，主窗 `closed` 即 `islandBridge.destroy()` + `app.quit()` |
| 灵动岛动画生硬、有拉伸感 | `packages/web/src/lib/motion/useFlipMorph.ts` L89–L95<br>`packages/desktop/island.html` L55 | Web 端非等比 `scale(sx, sy)` 拉伸文字；桌面端对 `height: 32px -> auto` 过渡失效导致闪跳 |
| 最小化到桌面后技能太少 | `packages/desktop/island.html` | 桌面窗只能看极少数活动提示，缺少随时可用的桌面高频技能 |

---

## 2. 灵动岛丝滑动效方案（无拉伸、有机弹性）

告别生硬的 `height: auto` 跳变与非等比 `scale` 拉伸，采用 **三段式有机弹簧形变**：

1. **悬停微吸（Micro-Breath）**：
   - 指针悬停在收起胶囊上时，胶囊以 `220ms cubic-bezier(0.22, 1.28, 0.36, 1)` 轻微向外呼吸扩展（`scale(1.035)` + 顶部微高光流光扫过），反馈柔和灵动。
2. **展开形变（Liquid Spring Morph）**：
   - **外壳层**：宽度、圆角（`24px → 26px`）与内部抽屉（`grid-template-rows: 0fr → 1fr`）同步以 `380ms cubic-bezier(0.18, 1.18, 0.28, 1)` 弹性展开，带极克制的 3% 过冲回弹（overshoot），绝不拉伸任何文字。
   - **内容层（Staggered Blur-Reveal）**：展开内容以 `opacity: 0 → 1` + `translateY(-8px) → 0` + `filter: blur(4px) → blur(0)` 在 `260ms` 内分批（技能条 → 交互面板 → 底栏，间隔 `35ms`）浮现；收起时内容在 `120ms` 内先轻柔淡出，外壳再弹性回缩，彻底消除“内容被压扁或硬切”的生硬感。
3. **窗口最小化接力动效（Minimize-to-Island Handoff）**：
   - 主窗口最小化/关闭到托盘时，主窗向顶部灵动岛锚点做 `scale(0.88) translateY(-28px)` 吸入收口，同时桌面灵动岛触发一次朱砂微脉冲回弹（`island-catch` 关键帧），形成“主窗收进灵动岛”的连贯物理因果。

---

## 3. 最小化后桌面常驻技能体系（Desktop Persistent Skills）

主窗口最小化或关闭留存系统托盘后，桌面顶部常驻的灵动岛成为**全桌面随时可用的轻量化 AI 与看板指挥中枢**，内置 6 大桌面常驻技能：

| 技能 | 常驻胶囊态表现 | 展开后桌面直接操作（无需打开主窗口） | 对应 IPC 动作 |
| --- | --- | --- | --- |
| **1. 快问和鸣（Quick Ask）** | 胶囊显示智能体呼吸光点 | 岛内直接输入问题或指令，回车即得流式回复，或一键转为画桌卡片 | `island:quick-ask` |
| **2. 速记落卡（Quick Capture）** | 显示当前目标看板名与卡数 | 在桌面随时输入标题（可选类型：工作项/制作人/灵感），直接写入当前私密或团队看板 | `blueprint:quick-create` |
| **3. 专注计时（Focus Timer）** | **胶囊右侧实时跳动倒计时**（如 `24:59`）与进度微条 | 一键启停 25 分钟番茄专注 / 暂停 / 重置，倒计时结束轻脉冲提醒 | 本地状态 + `island:sync-snapshot` |
| **4. 剪贴板速存（Clip to Card）** | — | 一键将刚复制的文本/报错/链接存成画桌卡片（带自动截断摘要） | `blueprint:clip-card` |
| **5. 实时审批与协同（HITL / Team）** | P0 待审批或好友/撞车时脉冲变朱砂色 | 在桌面直接允许/拒绝智能体工具调用、同意好友申请、落印验收 | `hitl:decide` / `blueprint:seal` |
| **6. 贴边休眠与主窗唤回** | 支持双击或点击「贴边」收成顶部极细微条，悬停自动滑出 | 一键「唤回主窗口」或切换「自动接管 / 始终常驻 / 关闭」 | `window:show-main` / `island:set-preferences` |

---

## 4. 后台常驻与系统托盘机制（`packages/desktop/main.js`）

1. **应用级系统托盘（`Tray`）**：
   - 应用启动即挂载主托盘图标；单击/双击恢复主窗口；右键菜单提供「打开主窗 / 桌面灵动岛模式 / 快问和鸣 / 退出和鸣」。
2. **关闭拦截留存后台**：
   - `mainWindow.on("close")` 在 `!isQuitting && closeToTray` 时执行 `event.preventDefault(); mainWindow.hide(); islandBridge.refresh();`，主进程与桌面灵动岛继续在后台提供服务。
   - 仅当用户在托盘选择「退出和鸣」或 `Ctrl+Q` 触发 `before-quit` 时才销毁岛窗与托盘并退出。
3. **修复 `island-bridge.js` 核心 Bug**：
   - `syncSnapshot` 中改为实时读取 `mainWindow.isFocused()`、`mainWindow.isMinimized()`、`mainWindow.isVisible()`，彻底移除写死的 `mainWindowFocused: true`。
   - `shouldShowIsland` 支持 `showWhenDormant: true`（默认开启），保证无活动时桌面顶部也有精简常驻灵动岛。

---

## 5. 验收标准

- [ ] 灵动岛展开/收起全程具备有机弹簧过冲感、内容分批去模糊浮现，文字零拉伸、零闪跳。
- [ ] 点击关闭/最小化主窗口后，主窗收进后台系统托盘，桌面顶部灵动岛自动接管并有平滑承接动效。
- [ ] 在桌面常驻态下，无需打开主窗口即可直接使用：**快问和鸣、速记落卡、番茄专注计时（胶囊实时跳秒）、剪贴板速存、HITL 审批、贴边休眠、一键唤回主窗**。
- [ ] 多屏切换时桌面岛 ≤ 150ms 跟随鼠标落到新屏顶部居中，非交互区保持鼠标穿透。
