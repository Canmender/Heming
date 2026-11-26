# 灵动岛与主界面视觉重构施工包（`island-and-ui-overhaul/`）

> **目的**：集中收纳「灵动岛重做 + 主界面视觉提纯 + 网格与层级修复」的**设计规格文档、可直接迁移的代码示例、以及可一键复制执行的分阶段工程提示词**。  
> **配套前置目录**：[系统审查 `audit/`](../audit/README.md) · [登录重构 `login-redesign/`](../login-redesign/README.md) · [极净双侧主工作台 `workspace-redesign/`](../workspace-redesign/README.md)

---

## 一、目录清单

| 文件 | 类别 | 内容 |
|---|---|---|
| [01-DYNAMIC-ISLAND-OVERHAUL.md](01-DYNAMIC-ISLAND-OVERHAUL.md) | 工程文档 | 灵动岛与指挥舱视觉/交互重构规格（剥离 1.x 冷黑样式、宣纸/端砚磨砂玻璃、团队态 vs 个人态自适应、指挥舱瘦身、桌面端 `island.html` 报错修复） |
| [02-MAIN-UI-VISUAL-OVERHAUL.md](02-MAIN-UI-VISUAL-OVERHAUL.md) | 工程文档 | 主界面视觉提纯规格（网格 `40×200` 长方形根因与正方形修复、消灭左右贴边红黑块、修复 `z-index: 61` 拖拽带压死左上按钮、蓝图卡片去厚重化） |
| [03-ENGINEERING-PROMPTS.md](03-ENGINEERING-PROMPTS.md) | 工程提示词 | 5 套可直接复制给编程智能体执行的分阶段施工 Prompt（带精确文件路径、视觉红线与验收命令） |
| [examples/DynamicIslandPill.example.tsx](examples/DynamicIslandPill.example.tsx) | 代码示例 | 新版流体灵动岛胶囊组件（React + TS，支持团队脉搏/头像叠层与个人私密静默态） |
| [examples/IslandCabin.example.tsx](examples/IslandCabin.example.tsx) | 代码示例 | 瘦身版灵动岛协同舱组件（React + TS，零冗长解释文案、团队/个人双态） |
| [examples/v2-island-overhaul.css](examples/v2-island-overhaul.css) | 代码示例 | 新版灵动岛 + 协同舱 + 卡片去重样式表（严格遵循 `v2-tokens.css` 五档字号与两条动效曲线） |

---

## 二、改造前后核心对照

| 区域 | 改造前（现行 `packages/web`） | 改造后（目标态） |
|---|---|---|
| **顶部灵动岛胶囊** | `index.css` 1.x 冷黑 `#141517`、无外影、`84×26px` 灰字小黑豆 | `v2-tokens.css` 暖宣纸/端砚磨砂玻璃、`36px` 饱满胶囊、实时团队在线数+头像叠层（个人板收敛为私密同步态） |
| **灵动岛展开舱** | 胶囊不动，下面断出 `560px` 纯黑大表单硬塞 6 大块 | `420px` 轻盈居中磨砂舱，聚焦「在线席位 / 待落印 / 撞车」高频协同，低频配置收入二级浮窗 |
| **左右屏幕边缘** | 左 `46×46px` 实心红块 + 右 `34×76px` 纯黑竖条 | **100% 留白（0 像素常驻控件）**，蓝图画桌横向铺满 |
| **内置智能体入口** | 左侧悬浮窗 + 玩具正则 `parseIntent` | 底部正中悬浮四态胶囊长条（`Ctrl+J`、点卡即绑、拖卡投喂、向上生长回执、后台脉搏态） |
| **左上角控件** | `5px` 硬方盒 `.bp-titlebar`（`z-index: 6` 被 `z-index: 61` 拖拽带压死） | 双段胶囊 `[ ● 空间 / 看板 ▾ ]` + `[ ⊞ ]` + `[ ＋ 建卡 ]`（`z-index: 62; app-region: no-drag`） |
| **画桌网格与卡片** | `40×200` 竖长方形密线网格 + 卡片顶部 `6px` 黑粗条 | 标准 `40×40` / `200×200` 正方形轻网（已修复 `geometry.ts`）+ `12px` 圆角轻描边卡片 |
