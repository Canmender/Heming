# 01 · 硬编码与开箱预留内容审查与根除方案

> **对应问题**：`1、存在硬编码的情况，打开就有预留内容，不需要这个`  
> **补充产品红线（2026-11-26 确认）**：和鸣定位为**纯联网团队协作产品**，**不再设置「本地工作台 / 离线单机模式 / 本机草图」**。登录页直接移除离线入口，蓝图画桌直接对接云端真实团队数据，断网时展示重连提示而非灌入本地假草图。  
> **目标状态**：应用首次打开或刚建空团队时，界面保持**绝对干净的空态**，不出现任何预置假卡片、假队友、假对话欢迎语、假知识库欢迎文档或硬编码环境地址。

---

## 一、开箱即见的预留假数据（P0，用户打开即看到）

### 1.1 蓝图共创桌自动灌入 8 张示例卡 + 9 条假连线 + 4 个虚构成员

- **触发位置**：
  - [packages/web/src/store/blueprint.ts](../../packages/web/src/store/blueprint.ts) 第 `41`、`262–280`、`303–319` 行
  - [packages/web/src/lib/blueprint/seed.ts](../../packages/web/src/lib/blueprint/seed.ts) 全文（第 `1–167` 行）
- **代码证据**：
  ```ts
  // packages/web/src/store/blueprint.ts:262-279
  if (!context) {
    // 没有团队：本机草图，示例卡摆上，界面上明确标注「本机草图」。
    const local = createLocalBlueprintBackend({ seed: sampleBlueprint(LOCAL_TEAM_ID) });
    backend = local;
    const snapshot = await local.load(LOCAL_TEAM_ID);
    set({
      ...
      teamName: "本机草图",
      members: SAMPLE_MEMBERS.map((member) => ({ ...member, online: member.userId === "member-you" })),
      nodes: snapshot.nodes,
      wires: snapshot.wires,
      ...
      selectedNodeId: snapshot.nodes.find((node) => node.kind === "work")?.id ?? null,
    });
  }
  ```
  而在第 `303–319` 行，当远端 2.0 端点不可用时，**再次**把 `sampleBlueprint(context.teamId)` 与 `SAMPLE_MEMBERS` 灌进画桌。
- **用户可见现象**：
  - 一进入主界面，画桌就被塞满 8 张虚构卡片（`RULE-01 合流前必须跑全量测试`、`#H-01 会话刷新这条线的接力`、`#W-01 会话续期在弱网下不再掉登录`、`#W-02 蓝图连线的前端校验与后端同口径`、`#W-03 外部平台统一提交入口`、`#R-01 验收：续期链路的弱网回归`、`REPO-01 src/lib/session/`、`REPO-02 packages/server/src/blueprint`）与 9 条假连线。
  - 右侧悬浮团队看板、顶部指挥舱的「席位负荷」与「待落印」区自动出现 4 个假人：**`我`、`林晚`、`周叙`、`沈迟`**，还带假的在线状态与假的待验收/撞车计数。
  - 左上角默认选中 `#W-01`，左侧对话板直接绑定 `#W-01`，右侧看板也显示当前选中 `#W-01`。
- **根除方案**：
  1. **直接删除生产路径对 `seed.ts` 的引用**：删除 `packages/web/src/lib/blueprint/seed.ts`（或仅保留在测试夹具中，严禁被 `store/blueprint.ts` 导入）。
  2. **`useBlueprintStore.init()` 改为真实空初始态**：
     - 无团队 / 本机模式：`createLocalBlueprintBackend()` 不传 `seed`（初始 `nodes: []`、`wires: []`），`members` 仅从 `useAuthStore.getState().user` 构造当前真实登录用户（1 人），`selectedNodeId: null`，`teamName` 改为 `"个人桌面"`（去掉「本机草图」字样）。
     - 远端 2.0 接口不可用时：降级至本机持久化存储（`localStorage`），读取用户自己的本地数据，空就是空，绝不回填假卡。
  3. **同步清理 `BlueprintNodeCard.tsx:235`** 的 `{node.meta?.sample ? <span className="bp-card-sketch">草图</span> : null}` 标记。
  4. **清理 `FloatingTeamBoard.tsx:71–78`** 中硬编码的 `member-you` 占位成员回退逻辑，统一读取 `useAuthStore.getState().user`。

---

### 1.2 左侧「和鸣对话」浮板硬编码预留开场白 + 假正则对话

- **触发位置**：
  - [packages/web/src/components/floats/FloatingDialoguePanel.tsx](../../packages/web/src/components/floats/FloatingDialoguePanel.tsx) 第 `18`、`32–38`、`81`、`102–103` 行
  - [packages/web/src/lib/floats/intents.ts](../../packages/web/src/lib/floats/intents.ts) 第 `31` 行
- **代码证据**：
  ```ts
  // packages/web/src/components/floats/FloatingDialoguePanel.tsx:32-38
  const INITIAL_MESSAGES: readonly DialogueMessage[] = [
    {
      id: "fl-msg-0",
      role: "heming",
      text: "我能替你改这张桌：建卡、连线、分列、催办、落印，一句话的事。先点一张卡，我就跟着它说。",
    },
  ];
  ```
  且 `UNKNOWN_REPLY` 与输入框 `placeholder` 硬编码了示例卡号 `#W-01`、`#R-01` 和示例任务名 `"建一张工作卡 会话续期"`。
- **用户可见现象**：
  - 打开软件，左侧浮板里永远先躺着一条和鸣自说自话的「欢迎介绍消息」；
  - 随便发一句自然语言，立即回复硬编码的拒答模板：`这句我还接不住，试试：建一张工作卡 会话续期、把 #W-01 连到 #R-01，或者说「全队诊断」。`
- **根除方案**：
  1. 删除 `INITIAL_MESSAGES`，初始消息列表为 `[]`（干净空白）。
  2. 移除硬编码 `#W-01` / `#R-01` / `会话续期` 占位文案。
  3. 后续应接入真实智能体对话链（复用 `useChatStore` / `agentStream` + 蓝图工具集），不再用静态正则 `parseIntent` 冒充对话。

---

### 1.3 知识库首次启动自动写入硬编码「欢迎使用知识库」与规则文档

- **触发位置**：
  - [packages/desktop/main.js](../../packages/desktop/main.js) 第 `76`、`2018` 行
  - [packages/desktop/data-root.js](../../packages/desktop/data-root.js) 第 `104–112` 行（`seedWikiRules`）
  - [packages/desktop/vault-fs.js](../../packages/desktop/vault-fs.js) 第 `191–210`、`331` 行（`ensureStandardVault` 写入 `首页.md`、`schema.md`、`index.md`、`log.md`）
  - [packages/web/src/lib/vault/standard.ts](../../packages/web/src/lib/vault/standard.ts) 第 `136`、`308` 行（Web 侧双写副本）
- **用户可见现象**：
  - 每次初始化或打开知识库，磁盘上都会被自动灌入 `首页.md`（标题 `# 欢迎使用知识库` + 20 行教程文案）、`schema.md`、`llm-wiki.md` 等预留文档。
- **根除方案**：
  - 默认只创建空目录结构（必要时仅建空文件夹），**不自动写入「欢迎使用知识库」等教学 Markdown 文档**；如需模板初始化，改为用户主动点击「初始化标准目录」时按需生成。

---

### 1.4 离线单机身份与固定默认卡标题硬编码

- **触发位置**：
  - [packages/web/src/lib/localGuest.ts](../../packages/web/src/lib/localGuest.ts) 第 `23–28` 行：`displayName: "本地用户"`
  - [packages/web/src/lib/v2Api.ts](../../packages/web/src/lib/v2Api.ts) 第 `423–429` 行：`DEFAULT_NODE_TITLE`（`"未命名工作项"`、`"验收："`、`"模块："`、`"约定："`、`"交接："`）
  - [packages/web/src/components/blueprint/BlueprintDesk.tsx](../../packages/web/src/components/blueprint/BlueprintDesk.tsx) 第 `467–472` 行：新建卡片时不让用户输入标题，直接落成 `"验收："`、`"模块："` 这类半截占位标题。
- **根除方案**：
  - 新建卡片时弹出内联标题输入（或建卡后立即进入标题聚焦编辑态），不再生成半截占位标题。

---

## 二、硬编码配置、IP、端口与示例路径清查（P1）

| 位置 | 硬编码内容 | 问题说明 | 修复建议 |
|---|---|---|---|
| [packages/desktop/secure-origins.js:8](../../packages/desktop/secure-origins.js) | `const APP_DEFAULT_URL = "http://47.92.39.184";` | 裸写公网 IP 且为明文 HTTP | 统一收敛到单一配置文件 / 构建期环境变量 `HEMING_API_ORIGIN` |
| [packages/desktop/app-protocol.js:128](../../packages/desktop/app-protocol.js) | `const DEFAULT_API_ORIGIN = "http://47.92.39.184";` | 与 `secure-origins.js`、`package.json` 三处重复硬编码同一 IP | 抽取单一真源模块引用，避免改一处漏两处 |
| [packages/desktop/package.json:147](../../packages/desktop/package.json) | `"url": "http://47.92.39.184/updates"` | 更新源 IP 写死在打包清单 | 改为域名或由发版脚本从环境注入 |
| [packages/web/src/components/island/IslandCabin.tsx:55](../../packages/web/src/components/island/IslandCabin.tsx) | `curl -X POST http://127.0.0.1:3000/api/v2/external/...` | **与下方端口矛盾**：这里写死 `3000` 端口，环境变量写 `HEMING_OPEN_TOKEN` | 统一读取当前运行时 `API_BASE`（与 `lib/api.ts` 一致），不再写死端口 |
| [packages/web/src/components/v2/modals/OpenPlatformModal.tsx:40-54](../../packages/web/src/components/v2/modals/OpenPlatformModal.tsx) | `http://127.0.0.1:8686/api/v2/external/...` + `HEMING_TOKEN` | **端口和变量名都与 `IslandCabin.tsx` 打架**（一边 `3000` + `HEMING_OPEN_TOKEN`，一边 `8686` + `HEMING_TOKEN`） | 抽成公共函数 `buildExternalDocs(apiBase, teamId)`，与 `packages/cli` 实际读取的环境变量名对齐 |
| [packages/web/src/components/v2/modals/SettingsModal.tsx:128](../../packages/web/src/components/v2/modals/SettingsModal.tsx) | `placeholder="D:\\项目\\示例"` | 写死 Windows 假路径，且缺少原生目录选择按钮（`window.heming.pickDirectory` 已有却未接入！） | 接入 `window.heming.pickDirectory` 选择目录按钮，输入框仅作展示/手动补充 |
| [packages/web/src/components/v2/modals/TeamAndFriendsModal.tsx:368,378](../../packages/web/src/components/v2/modals/TeamAndFriendsModal.tsx) | `placeholder="例如：周三晚班"` / `"例如：把登录改造收尾"` | 写死虚构示例队名与目标 | 改为极简占位符 `"输入团队名称"` / `"目标（可选）"` |
| [packages/web/src/components/blueprint/fixtures.ts](../../packages/web/src/components/blueprint/fixtures.ts) | 含 `林晚`、`周叙` 等测试数据 | 命名在 `src/components/blueprint/` 生产目录内，易被误导入 | 重命名为 `BlueprintDesk.test-fixtures.ts` 或移入 `__tests__/` 目录，并加 eslint/构建禁令防止生产代码引用 |

---

## 三、验收标准

- [ ] 清除本地存储后全新启动应用（含离线单机模式 & 刚建空团队模式）：蓝图画桌节点数为 `0`，连线数为 `0`，无任何 `sample-*` 节点或 `林晚`/`周叙`/`沈迟` 假成员。
- [ ] 打开左侧对话浮板时消息区为空，无自动预置的欢迎消息。
- [ ] 打开知识库时不自动生成「欢迎使用知识库」教学文章。
- [ ] 全仓非测试源码中 `git grep -E "sampleBlueprint|SAMPLE_MEMBERS|INITIAL_MESSAGES|林晚|周叙|沈迟"` 结果为 `0` 条。
