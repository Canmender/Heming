# 多团队 × 多看板 × 个人看板：数据模型与交互规格

> **定位红线**：纯联网团队协同产品，**不设「本地工作台 / 本机草图 / 离线游客」模式**。登录即连通云端账户，所有个人看板与团队看板均以服务端为唯一真源。  
> **参考实现**：[examples/space-board.store.ts](examples/space-board.store.ts) · [examples/SpaceBoardSwitcher.tsx](examples/SpaceBoardSwitcher.tsx)

---

## 1. 领域模型：空间（Space）→ 看板（Board）→ 节点与连线

将旧版「单 `teamId` 直接对应一张画桌」升级为二级结构，同时用统一模型承载「个人空间」与「多个团队空间」：

```ts
export type SpaceKind = "personal" | "team";

export interface SpaceDTO {
  id: string;
  kind: SpaceKind;
  name: string;
  /** 空间标识点色值（从 Editorial Ink 预设色板选取，禁止荧光/紫色）。 */
  accent: "sage" | "cinnabar" | "amber" | "slate";
  memberCount: number;
  onlineCount: number;
  pendingSeals: number;
  boards: BoardSummaryDTO[];
}

export interface BoardSummaryDTO {
  id: string;
  spaceId: string;
  name: string;
  nodeCount: number;
  wireCount: number;
  updatedAt: number;
  /** 供全景概览渲染微缩画桌的轻量坐标（最多返回 12 个节点）。 */
  previewNodes: Array<{
    x: number;
    y: number;
    status: "todo" | "doing" | "done" | "blocked";
  }>;
}
```

### 空白态强约束
- 用户注册后，系统自动拥有 1 个默认**个人空间**（内含 0 或 1 张**完全空白**的看板），以及已加入/创建的多个**团队空间**。
- 无论新建个人看板还是团队看板，`nodes: []`、`wires: []`，**严禁**任何前端或后端注入示例卡片、假成员或欢迎语。

---

## 2. 服务端接口契约（`packages/server` 增量扩展）

| 方法与路径 | 用途 | 请求 / 响应要点 |
|---|---|---|
| `GET /api/v2/spaces` | 获取当前账号的全部空间（含个人空间 + 所有团队）及各空间下看板摘要 | 返回 `{ spaces: SpaceDTO[], activeSpaceId, activeBoardId }` |
| `POST /api/v2/teams` | 创建新团队（自动附带一张空白初始看板） | Body: `{ name, accent? }` → 返回新 `SpaceDTO` |
| `POST /api/v2/spaces/:spaceId/boards` | 在个人空间或指定团队下新建一张空白看板 | Body: `{ name }` → 返回新 `BoardSummaryDTO` |
| `PATCH /api/v2/boards/:boardId` | 重命名或归档看板 | Body: `{ name?, archived? }` |
| `GET /api/v2/boards/:boardId/snapshot` | 拉取指定看板的完整蓝图快照 | 返回 `BlueprintSnapshotDTO`（替代旧版按 `teamId` 查单桌） |

> **向后兼容策略**：旧版 `GET /api/v2/teams/:teamId/blueprint` 可在服务端重定向/映射到该团队的默认首张看板，平稳完成前后端切换。

---

## 3. UI 呈现与切换路径

### 3.1 左上角双段胶囊（常驻主锚点）
位于 `top: 10px; left: 14px`（与顶部 40px 窗口拖拽带水平对齐，设置 `app-region: no-drag`）：
- **双段胶囊 `[ ● 空间名 / 看板名 ▾ ]`**：
  - 点击展开双列浮层：左列悬停/点击切换「个人空间 / 各团队」+ `＋ 新建团队`，右列展示该空间下全部看板及卡片计数 + `＋ 新建空白看板`。
- **全景按钮 `[ ⊞ ]`**（快捷键 `Ctrl+E` / `⌘E`）：
  - 打开居中 `BoardExposeOverlay`，按「个人空间」和各「团队」分组铺开带**实时微缩节点图**的看板卡片，一秒看清跨团队全部画桌，点击即刻切入。
- **新建卡片按钮 `[ ＋ 建卡 ]`**：
  - 直接在当前画桌视口中心创建卡片并进入标题编辑态（补齐审计指出的「缺少显式建卡入口」问题）。

### 3.2 顶部正中灵动岛的自适应联动
切板时，顶部灵动岛根据当前 `activeSpace.kind` 自动变形，无需额外开关：

| 当前空间类型 | 灵动岛静默胶囊 | 展开协同舱内容 |
|---|---|---|
| **团队空间（`team`）** | `● 3 人在线 · 1 待印鉴` + 头像叠层 | 团队成员在线席位、负责卡片、待印鉴交接、撞车雷达、团队设置入口 |
| **个人空间（`personal`）** | `● 个人私密 · 已同步` | 云端同步状态、看板统计、一键跳转到团队看板（彻底隐藏无关的团队成员与催办按钮） |

---

## 4. 对既有代码的影响清单（落地时按此清理）

1. **`packages/web/src/components/v2/V2Shell.tsx`**：
   - 删除 `<FloatingDialoguePanel />` 与 `<FloatingTeamBoard />`；
   - 挂载 `<SpaceBoardSwitcher />`、`<BoardExposeOverlay />`、`<AgentCapsuleBar />`。
2. **`packages/web/src/store/blueprint.ts`**：
   - 移除 `LOCAL_TEAM_ID`、`localOnly`、`sampleBlueprint` 等本地草图和硬编码分支；
   - 增加 `activeSpaceId` / `activeBoardId` / `switchBoard(spaceId, boardId)`，切板时同步清空 `selectedNodeId` 与 `pending` 连线并重置视口平移。
3. **`packages/web/src/styles/v2-island-cabin.css`**：
   - 修复 `.island-cabin-layer` 缺少 `transform: translateX(-50%)` 导致的居中偏移问题，并吸纳原右侧团队看板的核心成员席位视图。
