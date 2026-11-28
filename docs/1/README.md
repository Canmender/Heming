> **文档定位**：2.0 早期专项设计资料，保留用于理解设计演进。当前实现请看 [ARCHITECTURE](../ARCHITECTURE.md) 与 [CODE-MAP](../CODE-MAP.md)。

# 和鸣 2.0 体验与核心能力专项改造文档

本目录针对当前代码审查中暴露的 4 大核心问题，给出完整的问题定位、架构方案、接口契约、验收标准与可交互原型示例。

## 问题总览与文档索引

| 序号 | 核心问题 | 现状根因与改造要点 | 专项文档 |
| --- | --- | --- | --- |
| 01 | **卡片无法连线、类型单一、缺少内嵌制作人** | 端口常显带短标签；确立「人走内嵌、事走连线」：9 类卡片（含制作人/里程碑/交付物/智能体），选人创建制作人卡、常态零占位、拖入父卡即内嵌；5 类纯业务连线支持双向拖拽、卡片级磁吸、点击连线与**悬空放线自动建卡** | [01-blueprint-wiring.md](./01-blueprint-wiring.md) |
| 02 | **灵动岛动画生硬、桌面不显示、后台不留存** | 修复 `island-bridge.js` 硬编码与 `dormant` 隐藏 Bug；增加系统托盘与关闭留存后台；升级有机弹簧过冲 + 分批去模糊浮现动效；桌面常驻态内置 6 大技能（快问和鸣、速记落卡、专注计时、剪贴速存、HITL 审批、贴边休眠） | [02-dynamic-island-desktop.md](./02-dynamic-island-desktop.md) |
| 03 | **个人无法建多私密看板；团队协作弱、加好友/建队失效** | 个人空间支持多私密看板（新建/切换/重命名/删除）及个人↔团队自由切换；修复后端好友通知、搜索过滤与 `invite-friend` 未落库 Bug；顶栏显式「团队与好友」入口与建队错误反馈 | [03-multi-board-and-team-collab.md](./03-multi-board-and-team-collab.md) |
| 04 | **整体动画效果差** | 统一 Motion 4.0 弹簧曲线令牌；`rAF` 可打断视口平滑运镜、卡片入场与拖拽抬升、画线与磁吸脉冲、无拉伸灵动岛形变及 `prefers-reduced-motion` 完整兜底 | [04-motion-and-animation.md](./04-motion-and-animation.md) |

## 示例与契约

- **交互原型（可直接用浏览器打开体验）**：[examples/interactive-workbench.html](./examples/interactive-workbench.html)
- **接口与 IPC 契约示例**：[examples/api-and-ipc-contracts.md](./examples/api-and-ipc-contracts.md)
- **示例使用说明**：[examples/README.md](./examples/README.md)

## 建议实施顺序与里程碑

```mermaid
flowchart LR
  M1["M1: 卡片连线与端口重构\n(Web Blueprint)"] --> M2["M2: 个人多看板与团队/好友闭环\n(Server V2 + Web Store/UI)"]
  M2 --> M3["M3: 灵动岛强化与桌面后台留存\n(Electron Main + Island + Web)"]
  M3 --> M4["M4: 动效系统统一升级与回归验收\n(CSS Motion + Viewport RAF)"]
```

1. **M1（最高频核心交互）**：先让画桌卡片「看得见端口、拖得顺、点得连、吸得准」。
2. **M2（空间与协同数据闭环）**：修通后端好友与团队入库 Bug，开放个人多私密看板和显式团队协作入口。
3. **M3（桌面端体验闭环）**：修好桌面灵动岛显示链路与系统托盘后台留存，增强应用内与桌面端灵动岛辨识度与快捷能力。
4. **M4（质感收口）**：统一弹簧动效曲线、视口缓动与无拉伸岛形变，并保证 `prefers-reduced-motion` 完整降级。

## 全局验收红线

- **视觉一致性**：延续 Editorial Ink 3.5（宣纸 `#F2ECE1` / 端砚 `#141311` / 朱砂 `#B23A2A` / 松烟墨岛 `#1B1917`），不用纯黑纯白或紫色渐变。
- **不破坏既有安全边界**：Electron IPC 仍走 `secureIpc` / `islandIpc` 白名单门面；桌面悬浮岛在无交互时必须自动恢复鼠标穿透（`setIgnoreMouseEvents(true, { forward: true })`）。
- **测试覆盖**：每项改造须补充对应单元测试（`packages/server`、`packages/desktop`、`packages/web`），并保持 `pnpm typecheck` 与 `pnpm test` 全绿。
