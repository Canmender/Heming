# 底部内置智能体胶囊长条：工程与交互规格

> **目标组件**：`packages/web/src/components/capsule/AgentCapsuleBar.tsx`  
> **参考实现**：[examples/AgentCapsuleBar.tsx](examples/AgentCapsuleBar.tsx) · [examples/v2-capsule-and-switcher.css](examples/v2-capsule-and-switcher.css)  
> **退役组件**：直接删除 `FloatingDialoguePanel.tsx`、`FloatingTeamBoard.tsx` 及其对应的 `v2-floats.css`（确保视口左右两侧 0 像素常驻控件）。

---

## 1. 状态机定义

底部胶囊围绕 3 个正交状态位驱动，覆盖全部四种视觉形态：

```ts
export type CapsuleMode =
  | "idle"          // 静默轻态：460px × 46px 胶囊，距底 18px
  | "focused"       // 输入聚焦态：平滑扩至 600px，支持键入 / 唤起斜杠条
  | "sheet"         // 向上生长态：上方展开对话与画桌执行回执（max-height: 48vh）
  | "working-mini"; // 后台脉搏态：执行期间用户按 Esc/点画桌后收束至 356px
```

| 当前状态 | 触发动作 | 目标状态 | 视觉与焦点行为 |
|---|---|---|---|
| `idle` | 点击输入框 / `Ctrl+J` / `⌘J` | `focused` | 宽度 `460px → 600px`（`--v2-ease`），聚焦 `<input>` |
| `focused` | 输入 `/` 或点 `/` 键 | `focused` + `slashOpen` | 胶囊正上方 `8px` 滑出指令条，`↑↓` 移动、`Enter` 选中 |
| `focused` | 回车发送指令 | `sheet` + `working: true` | 向上展开悬浮舱，朱砂印点切换为旋转细环 |
| `sheet` (`working: true`) | 按 `Esc` 或点击画桌空白处 | `working-mini` | 折叠上方舱门，收束为 `356px` 脉搏条显示当前工具步骤，**不中断执行** |
| `working-mini` | 点击「查看」/ `Ctrl+J` | `sheet` | 恢复展开舱查看实时输出 |
| `working-mini` | 任务完成 | `idle` + 单行完成气泡 | 画桌新卡落位，胶囊上方弹出 3.6s 自动消失的回执气泡（含「定位/查看」） |
| `sheet` (`working: false`) | 按 `Esc` 或点击画桌 | `idle` | 折叠舱门，保留会话历史，胶囊右侧出现带朱砂小点的「上展」图标 |

---

## 2. 上下文自动绑定与「拖卡投喂」协议

### 2.1 点选即绑定
- 订阅 `useBlueprintStore((s) => s.selectedNodeId)`（后续扩展为 `selectedNodeIds: string[]`）。
- 选中卡片时，胶囊左侧自动显示 `#W-02 ×` 朱砂挂签；点击 `×` 仅解除本次上下文绑定，或同步取消卡片选中。
- 发送消息时，自动把当前 `boardId`、`spaceId` 和 `contextNodeIds` 随 Prompt 一同注入智能体上下文，**不要求用户口述卡片名**。

### 2.2 拖卡投喂（Blueprint Desk → Capsule）
蓝图画桌拖拽卡片时，通过轻量 DOM 事件（或 Zustand `dragFeedNodeId`）与底部胶囊联动，无需引入重型 DnD 库：

1. 卡片 `pointermove` 时，读取 `[data-agent-capsule-dropzone]` 的 `getBoundingClientRect()`。
2. 指针落入外扩热区（左右 `+36px`、上 `+40px`、下 `+24px`）时，调用 `useAgentCapsuleStore.getState().setDropHover(nodeId)`：
   - 胶囊切入 `.v2-capsule--drop-target`（朱砂虚线框 + `scale(1.03)`）；
   - 拖动中的卡片透明度降至 `0.72` 并轻微缩小；
   - 输入框 placeholder 动态变为 `松手绑定 #W-02 并向和鸣发令…`。
3. 若在热区内 `pointerup`：
   - **不提交卡片新坐标**（卡片以 `--v2-spring` 弹回原位）；
   - 锁定 `pinnedNodeIds = [nodeId]`，调用 `focusInput()` 自动进入输入态。

---

## 3. 斜杠指令与画桌真实动作（非玩具正则）

旧版 `FloatingDialoguePanel.tsx` 内置的正则 `parseIntent` 必须移除。新版按两级路由执行：

1. **确定性画桌指令（前端直连 `useBlueprintStore` / 后端 API，零模型延迟）**：
   - `/建卡 <标题>`：调用 `useBlueprintStore.getState().createNode(...)` 在视口中心落卡，若当前有绑定卡片则自动连出一条上游线。
   - `/整理`：执行分层拓扑排布（`autoLayoutNodes`），并批量提交坐标 patch。
   - `/切板`：直接打开 `BoardExposeOverlay`。
2. **智能体推理与工具指令（走 `useChatStore` + `agent-core` 流式工具调用）**：
   - `/拆解`、`/体检` 及所有自然语言指令，均发送到真实 Agent 流式通道，允许 Agent 调用画桌工具（`board_create_nodes`、`board_connect_wires`、`board_audit`）。
   - 工具每落地一批画桌变更，先保存变更前快照 `undoSnapshot`，在对话舱内渲染**结构化执行回执卡**（显示 `#编号` + 标题 + `定位` + `撤销`），禁止仅输出长段纯文本。

---

## 4. 样式红线与无障碍规范

- **严格对齐 `v2-tokens.css`**：
  - 全部字号必须使用 `--v2-text-display` / `--v2-text-title` / `--v2-text-body` / `--v2-text-small` / `--v2-text-micro`（禁止手写 `13px` / `15px` 等散落字面量）。
  - 动效曲线仅使用 `--v2-ease`（展开/收起/宽度形变）与 `--v2-spring`（卡片落位/挂签弹出）。
  - 零纯白 `#ffffff`、零纯黑 `#000000`、零紫色渐变、零多余解释文案。
- **层级秩序（`z-index`）**：
  - 蓝图画桌：`0`
  - 标题栏拖拽带（`.v2-titlebar-drag`）：`61`
  - 顶部左上切换器 & 顶部正中灵动岛：`62`
  - 底部智能体胶囊及向上展开舱：`65`
  - 全景概览 / 大浮层（`BoardExposeOverlay` / `OverlayHost`）：`80`
- **桌面端 Electron 兼容**：
  - 左上角切换胶囊与 `+ 建卡` 位于顶部 40px 拖拽带内，必须显式声明 `-webkit-app-region: no-drag; app-region: no-drag;`，确保按钮可点击而空白区域仍可拖拽窗口。
