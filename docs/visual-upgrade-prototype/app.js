/**
 * 和鸣 Heming — Editorial Ink 2.5 Visual & Interaction Upgrade Prototype
 * Standalone Runtime State Machine (100% compatible with both HTTP and file://)
 */
(function () {
  'use strict';

  var SPEC_REGISTRY = {
    'UPG-CORE-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/icons.tsx (L1-L248)',
      before: '多处组件散落手写内联 <svg> 与不一的描边粗细，缺乏统一的矢量线性图标基准。',
      after: '统一采用 @iconify-json/lucide 规范 16-24px、stroke-width: 1.5、圆角端点矢量图标。'
    },
    'UPG-CORE-BADGE-002': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/Avatar.tsx & AccountMenu.tsx (L12-L89)',
      before: '使用单色字母圆圈替代真实第三方品牌图标，且头像色板未避开禁用紫色区间。',
      after: '第三方模型采用真实全彩 SVG + .ic-tile 浅色保护底板；用户头像收敛至 5 个安全 OKLCH 色相。'
    },
    'UPG-CORE-BADGE-003': {
      cat: 'UI 标志',
      src: 'packages/web/src/index.css & CommandPalette.tsx (L145-L212)',
      before: '标签胶囊混用 10px/11px 字号与 rounded-sm 方角，未读状态缺乏 6px 语义圆点。',
      after: '统一为 .ui-chip (22px 高、6px 圆角、13px/500 字阶、内嵌 1px 描边与 6px 语义状态圆点)。'
    },
    'UPG-CORE-BADGE-004': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/Wordmark.tsx & TopBar.tsx (L18-L94)',
      before: '顶栏与登录页品牌字标笔画对比度在暗色下不足，印章缺少光学描边补偿。',
      after: '引入朱砂印章标识 (--seal: #a63d2e 浅 / #e0785f 深) 与高对比度字标锁合设计。'
    },
    'UPG-CORE-BADGE-005': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/ui/Kbd.tsx (L1-L34)',
      before: '快捷键提示仅使用扁平边框，字号跌破 13px 且无物理键帽立体底唇。',
      after: '升级为 .ui-kbd (min-width: 22px, height: 22px, 5px 圆角, 13px 字号, inset 0 -1px 0 底部键帽立体唇影)。'
    },
    'UPG-CORE-MOTION-001': {
      cat: '动画效果',
      src: 'packages/web/src/index.css (L215-L310)',
      before: '大量使用 transition-all 与对称 ease 曲线，触屏设备误触发悬停抬升，减弱动效模式未覆盖。',
      after: '建立非对称零回弹曲线 --m-ease: cubic-bezier(.2,.8,.2,1) (150ms 入 / 120ms 出 / 90ms 按压) 及 @media (hover:hover) 门控。'
    },
    'UPG-CORE-MOTION-002': {
      cat: '动画效果',
      src: 'packages/web/src/components/ui/Dialog.tsx (L28-L114)',
      before: '全局弹窗与浮层生硬瞬时挂载卸载，缺少柔和入场与快速收起过渡。',
      after: '弹窗采用 200ms --m-ease-enter (cubic-bezier(.22,1,.36,1)) 入场与 120ms 快速关闭，零弹跳过冲。'
    },
    'UPG-CORE-MOTION-003': {
      cat: '动画效果',
      src: 'packages/web/src/components/ui/Switch.tsx (L14-L62)',
      before: 'Switch 使用 transition-all 与 left 属性触发布局重排，按压时无触感反馈。',
      after: '改为 GPU transform: translateX(16px) 滑块位移，并在 :active 按压态叠加 scaleX(1.22) 触感拉伸。'
    },
    'UPG-CORE-MOTION-004': {
      cat: '动画效果',
      src: 'packages/web/src/components/layout/PageTabs.tsx (L20-L85)',
      before: '分页标签切换时背景跳变，无连贯指示器滑行轨迹。',
      after: '注入 .m-tab-ind 底层胶囊，通过 240ms cubic-bezier(.65,0,.35,1) 执行 FLIP 平滑位移缩放。'
    },
    'UPG-CORE-SELECT-001': {
      cat: '选择选项',
      src: 'packages/web/src/components/ui/ (Select, Checkbox, RadioGroup)',
      before: '核心 UI 库缺失标准无障碍 Select/Combobox、Checkbox 与 SegmentedControl 原语。',
      after: '补齐 44px 高无障碍 Combobox (role="combobox")、20x20px .m-check 与 .ui-slider__seg 分段控制器。'
    },
    'UPG-CORE-SELECT-002': {
      cat: '选择选项',
      src: 'packages/web/src/components/ui/Switch.tsx (L22-L58)',
      before: 'Switch 关态轨道对比度仅 1.43:1，远低于 WCAG 3:1 控制件非文本对比度标准。',
      after: '升级为 40x24px .m-switch，关态轨道采用 48% ink + bg 混合，确保对比度 >= 3.3:1。'
    },
    'UPG-CORE-SELECT-004': {
      cat: '选择选项',
      src: 'packages/web/src/lib/ui/tabStyles.ts & index.css (L312-L368)',
      before: '系统存在 tabStyles、.ui-segment、.plugin-segment 三套相互竞争的标签切换样式。',
      after: '统一收敛至 .tabs[role="tablist"] (36px 高胶囊 + FLIP 指示器) 与 .ui-slider__seg 分段控件。'
    },
    'UPG-CORE-SELECT-005': {
      cat: '选择选项',
      src: 'packages/web/src/components/CommandPalette.tsx (L88-L164)',
      before: '命令面板与选择器缺少瞬时焦点环与 2px 左侧朱砂选中指示条。',
      after: '焦点态 0s 瞬时呈现 2px solid var(--action) + 4px 20% 柔光环，选中项左缘标注 2px 朱砂竖条。'
    },
    'UPG-CORE-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/web/src/components/ui/Button.tsx & index.css (L240-L295)',
      before: '主按钮悬停仅简单降低透明度 opacity: 0.88，高度停留在 28-32px，缺少异步忙碌旋转环。',
      after: '升级至 44px 标准高度 (紧凑型 36px)，悬停向墨色混色 15% 并上浮 -1px，按压 90ms 下沉 +1px scale(.985)。'
    },
    'UPG-CORE-BUTTON-002': {
      cat: '老式按钮',
      src: 'packages/web/src/components/ui/Dialog.tsx & IconButton.tsx (L35-L78)',
      before: '弹窗右上角关闭按钮仅 20-22px 裸按钮，移动端触控极易误触。',
      after: '统一封装为 IconButton，视觉 36x36px 并通过 ::after 伪元素扩展至 44x44px 无障碍触控热区。'
    },
    'UPG-CORE-BUTTON-003': {
      cat: '老式按钮',
      src: 'packages/web/src/components/Sidebar.tsx & SidebarNav.tsx (L42-L130)',
      before: '侧边栏导航项与会话列表项高度参差不齐，激活态缺乏清晰线框与快捷键提示。',
      after: '统一 40px 最小行高、1px 墨线激活态与右侧 .ui-kbd 立体键帽提示。'
    },
    'UPG-CORE-BUTTON-004': {
      cat: '老式按钮',
      src: 'packages/web/src/components/TopBar.tsx (L28-L112)',
      before: '顶栏品牌按钮与全局切换控件缺乏按压反馈与 aria-pressed 状态同步。',
      after: '顶栏全局控制胶囊统一 36px 高度、完备 aria-pressed 状态与 90ms 触感按压反馈。'
    },
    'UPG-CORE-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/web/src/index.css & lib/tokens.ts (L15-L120)',
      before: '静止态卡片滥用 shadow-card 模糊阴影，tokens.ts 硬编码亮色色值，暗色卡片层次粘连。',
      after: '确立宣纸浅色 (#f7f6f2/#ffffff) 与端砚深色 (#111214/#16171a) 三层基底，静止零阴影 + 暗色 1px 顶部内高光。'
    },
    'UPG-CORE-DESIGN-004': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/TopBar.tsx & layout/PageShell.tsx (L1-L95)',
      before: '顶栏使用半透明毛玻璃 backdrop-filter，不同页面左右边距与最大宽度不一致。',
      after: '顶栏改为纯色不透明基底 (--bg) + 1px 底部墨线，禁用 backdrop-filter，全局对齐等宽网格边距。'
    },
    'UPG-CORE-DESIGN-005': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/ui/Dialog.tsx & SectionCard.tsx (L1-L110)',
      before: '弹窗遮罩使用模糊滤镜，且卡片内部出现 3-4 层嵌套边框盒。',
      after: '遮罩采用扁平 --scrim，严格执行两层容器上限 (Card > Inset Panel，内圆角 = 外圆角 - 间距)。'
    },
    'UPG-SET-BADGE-004': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/UpdateMotion.tsx (L24-L96)',
      before: '更新动效层硬编码浅色朱砂 #a63d2e 与 #f5f2ea，深色模式下对比度跌破 3:1。',
      after: '绑定语义令牌 --seal (浅色 #a63d2e / 深色 #e0785f)，深色对比度提升至 >= 4.6:1。'
    },
    'UPG-SET-MOTION-002': {
      cat: '动画效果',
      src: 'packages/web/src/components/UpdateMotion.tsx (L52-L118)',
      before: '更新进度条通过 width 百分比与 left 属性过渡，每帧触发浏览器布局重排。',
      after: '全面替换为 GPU 合成层 transform: scaleX(var(--p)) + transform-origin: left center。'
    },
    'UPG-SET-MOTION-003': {
      cat: '动画效果',
      src: 'packages/web/src/components/UpdateMotion.tsx (L120-L168)',
      before: '朱砂印章落印动画使用 cubic-bezier(0.18, 0.9, 0.24, 1.2) 过冲弹跳曲线。',
      after: '遵循零回弹铁律，改为 240ms --m-ease-enter: cubic-bezier(.22, 1, .36, 1) 沉稳落印。'
    },
    'UPG-CHAT-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx (L4120-L4195)',
      before: '输入台安全域与智能体标识混用裸 Unicode 字符 (⚠, ⛨, ▾, ✓) 与杂乱内联样式。',
      after: '智能体标识统一为 24x24px .ui-agent 墨色四角星芒圆盘，安全域采用标准 Lucide 矢量护盾与 .ui-chip。'
    },
    'UPG-CHAT-BADGE-002': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/AgentStreamBubble.tsx & TurnProgressLine.tsx (L34-L142)',
      before: '流式推理气泡状态胶囊尺寸不一，缺少呼吸圆点与等宽数字对齐。',
      after: '统一采用 22px 高 .ui-chip--live 配合 1.6s 呼吸圆点及 font-variant-numeric: tabular-nums。'
    },
    'UPG-CHAT-BADGE-003': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx (L4250-L4290)',
      before: '模型切换触发器使用裸文本三角字符 ▾，缺乏胶囊语义边界。',
      after: '升级为标准 .ui-chip 模型铭牌与矢量 Lucide 箭头。'
    },
    'UPG-CHAT-BADGE-005': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx (L4380-L4435)',
      before: '发送按钮与停止按钮使用临时手绘 SVG 箭头与方块。',
      after: '采用标准 Lucide 矢量箭头 svg.m-arrow，悬停时箭头向右平滑位移 3px。'
    },
    'UPG-CHAT-MOTION-001': {
      cat: '动画效果',
      src: 'packages/web/src/components/TurnProgressLine.tsx (L18-L76)',
      before: '轮次进度条使用 width 过渡与全屏粗糙 animate-pulse 骨架。',
      after: '轮次进度条升级为 transform: scaleX() 零重排合成动画，支持一键重放与减弱动效瞬时完成。'
    },
    'UPG-CHAT-MOTION-005': {
      cat: '动画效果',
      src: 'packages/web/src/components/FileEditCard.tsx & ChatPageRuntime.tsx (L95-L180)',
      before: '代码变更应用按钮与输入台按钮缺乏非对称悬停、按压下沉与异步旋转状态机。',
      after: '实现 .ui-diff__apply 完整状态机：静止 -> 悬停 -1px -> 90ms 按压 -> .ui-spin 旋转 -> 翠绿“已应用变更”。'
    },
    'UPG-CHAT-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/web/src/components/FileEditCard.tsx & ChangeDiffDialog.tsx (L64-L152)',
      before: '代码差异卡片上的“应用”按钮仅 24px 高，点击后无加载反馈或直接跳变导致布局抖动。',
      after: '采用 36px 高 .ui-diff__apply 异步状态机按钮，内置 12px .ui-spin 旋转环，切换完成态零布局偏移。'
    },
    'UPG-CHAT-BUTTON-004': {
      cat: '老式按钮',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx & ToolApprovalModal.tsx (L4360-L4450)',
      before: '发送按钮与工具审批按钮尺寸不统一，缺乏明确的主次按钮配对规范。',
      after: '严格遵循一对主次按钮规范 (.btn--primary + .btn--secondary)，保证紧凑栏 36px / 弹窗主操作 44px 高度。'
    },
    'UPG-CHAT-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/ChatChart.tsx & lib/charts/theme.ts (L18-L96)',
      before: 'ChatChart 硬编码亮色奶油背景 #F0EFEB 与禁用字体 Inter，在深色模式下形成刺眼白块。',
      after: '图表完全接入 var(--card)、var(--ink)、var(--seal) 与中文字体栈，浅色宣纸与深色端砚无缝自适应。'
    },
    'UPG-CHAT-DESIGN-002': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx & AssistantPage.tsx (L3890-L4110)',
      before: '会话流大量使用 12px 灰字标签与 14px/15px 正文，违反 16px 正文与 13px 标签红线。',
      after: '正文统一提升至 16px (line-height: 1.55, 86% ink)，所有辅助标签严格 >= 13px/500。'
    },
    'UPG-CHAT-DESIGN-003': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/ToolApprovalModal.tsx (L1-L138)',
      before: '工具审批弹窗缺乏标准 role="dialog" / aria-modal="true" 属性与键盘 Esc 关闭能力。',
      after: '重构为无障碍 ToolApprovalModal (role="dialog", aria-modal="true", 扁平 --scrim 遮罩, 支持按钮与 Esc 键关闭)。'
    },
    'UPG-CHAT-DESIGN-004': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/chat/ChatPageRuntime.tsx (L4010-L4350)',
      before: '输入台容器使用 rounded-[24px] 浮夸阴影，内部堆叠多达 3-4 层带边框子面板。',
      after: '收敛至两层扁平结构 (Card > Textarea/Toolbar)，1px 墨线描边，静止态零模糊阴影。'
    },
    'UPG-MODEL-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/model/ProviderList.tsx (L85-L176)',
      before: '模型供应商列表使用单色首字母圆圈代替 Claude、Gemini、DeepSeek、Qwen 真实标志。',
      after: '全量替换为本地真实全彩品牌 SVG，置于 40x40px .ic-tile 保护底板上（深色模式下保持 94% 浅色底板）。'
    },
    'UPG-MODEL-BADGE-002': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/model/quotaBadge.tsx & modelPageBits.tsx (L12-L88)',
      before: '配额与路由状态徽标各自手写圆角与背景色，缺乏统一的圆点语法。',
      after: '全面统一为 .ui-chip / .ui-chip--live / .ui-chip--accent 规范。'
    },
    'UPG-MODEL-BADGE-003': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/ModelTraceView.tsx (L142-L210)',
      before: '路由拓扑中心节点仅用简陋圆圈包裹裸汉字“鸣”，缺乏网关核心枢纽的视觉庄重感。',
      after: '设计朱砂印泥核心印章节点 (.trace-hub-seal + 宋体“鸣”字)，明确区分客户端、网关枢纽与模型节点。'
    },
    'UPG-MODEL-MOTION-001': {
      cat: '动画效果',
      src: 'packages/web/src/components/ModelTraceView.tsx (L190-L285)',
      before: 'ModelTraceView 中的 SVG <animateMotion> 数据包无限循环流动，无任何暂停按钮，违反 >5s 循环铁律。',
      after: '配备实心 32px .loop-pause 暂停圆盘（通过 inset: -6px 提供 44x44px 触控热区），点击切换 aria-pressed 并暂停/恢复 SVG 动画。'
    },
    'UPG-MODEL-MOTION-005': {
      cat: '动画效果',
      src: 'packages/web/src/components/model/SourceSetupPanel.tsx & MergedQuotaStrip.tsx (L45-L140)',
      before: '供应商卡片悬停无门控，配额进度条使用 width 跳变且无平滑过渡。',
      after: '卡片悬停通过 @media (hover:hover) 门控上浮 -2px，配额条采用 transform: scaleX() 420ms 平滑过渡。'
    },
    'UPG-MODEL-SELECT-001': {
      cat: '选择选项',
      src: 'packages/web/src/components/model/RoutingPanel.tsx & ProviderList.tsx (L60-L240)',
      before: '12 个模型管理文件散布 32+ 处未样式化的原生 OS <select>，高度与焦点环完全失控。',
      after: '核心选择器升级为 44px 无障碍 Combobox (role="combobox" + role="listbox" + role="option")，其余原生 select 统一接入 .field-select。'
    },
    'UPG-MODEL-SELECT-003': {
      cat: '选择选项',
      src: 'packages/web/src/components/model/AccountFilterRow.tsx & ModelTraceView.tsx (L28-L115)',
      before: '账号过滤与拓扑视图切换存在 4 种互不兼容的胶囊/下划线选择样式。',
      after: '统一为 FLIP 滑动胶囊标签栏 (.tabs[role="tablist"]) 与 44px 标准表单选择框。'
    },
    'UPG-MODEL-BUTTON-003': {
      cat: '老式按钮',
      src: 'packages/web/src/components/ModelPage.tsx & ProviderList.tsx (L110-L260)',
      before: '模型页操作按钮高度仅 28-30px，且使用 mt-5 硬编码对齐表单行。',
      after: '工具栏与表单操作按钮统一 44px (.btn)，卡片内紧凑操作按钮统一 36px (.btn--sm)。'
    },
    'UPG-MODEL-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/model/SectionCard.tsx vs ui/SectionCard.tsx (L1-L74)',
      before: 'model/SectionCard 与 ui/SectionCard 重复定义，且嵌套 3-4 层带框 <details> 手风琴。',
      after: '合并为单一扁平 .card 容器（1px 9% 墨线描边、静止零阴影、深色 1px 顶部内高光）。'
    },
    'UPG-MODEL-DESIGN-004': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/ModelTraceView.tsx (L80-L188)',
      before: 'ModelTraceView 写死 960px 宽度并通过 zoom: fit 缩放，在窄屏与移动端引发横向溢出或字号缩水。',
      after: '采用响应式 SVG viewBox 弹性拓扑画布，在 1440px 桌面与 390px 移动端均保持 0 横向溢出。'
    },
    'UPG-KNOW-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/knowledge/FileTree.tsx (L48-L132)',
      before: '知识库文件树混用字符箭头 ▶/▼ 与非标准文件夹图标。',
      after: '统一使用 Lucide 1.5px 描边矢量文件夹图标与旋转箭头 .filetree-chevron。'
    },
    'UPG-KNOW-MOTION-001': {
      cat: '动画效果',
      src: 'packages/web/src/components/knowledge/FileTree.tsx (L60-L115)',
      before: '文件夹展开/收起时箭头生硬切换字符，缺乏旋转过渡。',
      after: '文件夹箭头通过 transform: rotate(90deg) 在 150ms --m-ease 下平滑旋转。'
    },
    'UPG-KNOW-MOTION-003': {
      cat: '动画效果',
      src: 'packages/web/src/components/knowledge/KnowledgePage.tsx (L140-L230)',
      before: '目录树与背链抽屉切换忽略 prefers-reduced-motion 设置。',
      after: '全量接入减弱动效开关，开启后所有旋转与位移瞬时完成。'
    },
    'UPG-KNOW-SELECT-002': {
      cat: '选择选项',
      src: 'packages/web/src/components/knowledge/SearchPanel.tsx & TagPanel.tsx (L42-L128)',
      before: '知识库过滤面板使用浏览器默认复选框，尺寸过小且无自定义选中动效。',
      after: '升级为 20x20px .m-check (6px 圆角，选中态朱砂填充，勾号在 160ms 内从 scale(.7) 缩放至 scale(1))。'
    },
    'UPG-KNOW-SELECT-003': {
      cat: '选择选项',
      src: 'packages/web/src/components/knowledge/KnowledgePage.tsx & GraphPane.tsx (L185-L290)',
      before: '编辑器模式与图谱范围切换使用零散按钮拼凑，缺少 radiogroup 无障碍语义。',
      after: '重构为 .ui-slider__seg (role="radiogroup" + role="radio" + aria-checked="true|false")。'
    },
    'UPG-KNOW-DESIGN-003': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/knowledge/KnowledgePage.tsx (L90-L210)',
      before: '知识库三栏壳层内部存在重复状态栏与多层嵌套边框盒。',
      after: '精简为 Card > Inset Panel 两层结构，统一 16px 阅读字阶与 13px 元信息标签。'
    },
    'UPG-PLG-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/plugins/PluginCard.tsx & shared.tsx (L15-L98)',
      before: '宿主侧状态徽标硬编码浅色背景与深色文字，切换至深色主题后对比度严重失效。',
      after: '采用 color-mix(in oklab, ...) 语义令牌驱动的 .ui-chip，在浅色宣纸与深色端砚下均保持清晰对比。'
    },
    'UPG-TEAM-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/web/src/components/team/TeamTaskPanel.tsx & TeamTaskBoard.tsx (L38-L124)',
      before: '团队看板任务状态标签使用 10-11px 全大写字母与刺眼高饱和背景。',
      after: '升级为 13px sentence-case .ui-chip (.ui-chip--live 进行中 / .ui-chip--ok 已完成)。'
    },
    'UPG-TEAM-SELECT-001': {
      cat: '选择选项',
      src: 'packages/web/src/components/team/TeamTaskPanel.tsx (L112-L178)',
      before: '任务卡片通过盲点单个状态按钮循环切换 status (todo -> doing -> done)，用户无法预知下一状态。',
      after: '废除盲点循环按钮，升级为显式三态分段状态选择器 (role="radiogroup"：待办 / 进行中 / 已完成)。'
    },
    'UPG-TEAM-SELECT-002': {
      cat: '选择选项',
      src: 'packages/web/src/components/TeamPage.tsx (L64-L118)',
      before: '“仅看在线成员”过滤开关使用低对比度手写胶囊，无 role="switch" 语义。',
      after: '采用标准 40x24px .m-switch (role="switch", aria-checked, 关态对比度 >= 3.3:1)。'
    },
    'UPG-TEAM-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/web/src/components/team/TeamTaskPanel.tsx & TeamPlanPanel.tsx (L145-L220)',
      before: '团队任务面板底部堆叠 4-5 个微型 24px 按钮，主次操作毫无区分。',
      after: '收敛操作按钮层级，采用显式分段状态选择器与标准 36px/44px 按钮体系。'
    },
    'UPG-TEAM-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/web/src/components/team/TeamWorkspace.tsx & TeamTaskPanel.tsx (L50-L195)',
      before: '团队工作区卡片内嵌带框列、列内嵌带框任务卡、任务卡内再嵌带框子栏（4 层套盒）。',
      after: '严格限制为 .card > .inset-panel.task-item 两层架构，利用底色阶差 (--card vs --surface-alt) 替代多重线框。'
    },
    'UPG-DESK-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/desktop/quick-ask.html (L42-L118)',
      before: '随手问浮窗顶栏使用冷蓝色圆点与 10px 快捷键徽标，与主应用品牌脱节。',
      after: '顶栏圆点升级为朱砂印泥色 (.status-dot--seal)，快捷键升级为 13px 立体键帽 .ui-kbd。'
    },
    'UPG-DESK-MOTION-001': {
      cat: '动画效果',
      src: 'packages/desktop/quick-ask.html (L14-L88)',
      before: '随手问浮窗缺少平滑状态过渡与减弱动效适配。',
      after: '接入 --m-ease 非对称过渡与 prefers-reduced-motion / data-reduced-motion 零动效保护。'
    },
    'UPG-DESK-SELECT-001': {
      cat: '选择选项',
      src: 'packages/desktop/quick-ask.html (L120-L195)',
      before: '随手问输入框字号仅 14px，焦点态使用刺眼亮蓝 #2563eb 外发光。',
      after: '输入框升级至 44px 高、16px 字号基准，焦点态 0s 瞬时呈现朱砂焦点环 (2px solid var(--action) + 4px 20% 柔光)。'
    },
    'UPG-DESK-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/desktop/quick-ask.html (L65-L115)',
      before: '随手问窗口操作按钮高度仅 23px，字号 11px，触控与点击体验局促。',
      after: '全面升级至 36px 标准紧凑按钮 (.btn--sm) 与 14px/500 字号，支持 -1px 悬停抬升与 90ms 按压下沉。'
    },
    'UPG-DESK-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/desktop/quick-ask.html & main.js (L7-L165)',
      before: 'quick-ask.html 硬编码冷灰底色 #f6f7f9 与亮蓝 #2563eb，不支持端砚深色主题同步。',
      after: '迁移至宣纸浅色 (#f7f6f2/#1a1a1a) 与端砚深色 (#111214/#f2f4f7) 语义令牌体系。'
    },
    'UPG-SETUP-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/setup/renderer/index.html & styles.css (L28-L140)',
      before: '安装器步骤标签与印章使用低于 12px 的小字，深色下朱砂印章对比度不足。',
      after: '所有版本与步骤徽标提升至 >=13px .ui-chip，印章采用高对比度 --seal 令牌。'
    },
    'UPG-SETUP-MOTION-001': {
      cat: '动画效果',
      src: 'packages/setup/renderer/styles.css & app.js (L145-L260)',
      before: '安装器落印动画使用 cubic-bezier(0.2, 0.8, 0.3, 1.2) 弹跳过冲，进度条使用 width 动画。',
      after: '落印动画改为 240ms cubic-bezier(.22, 1, .36, 1) 零过冲落定，进度条改为 GPU transform: scaleX()。'
    },
    'UPG-SETUP-SELECT-001': {
      cat: '选择选项',
      src: 'packages/setup/renderer/index.html & styles.css (L85-L170)',
      before: '安装选项使用未样式化的原生复选框，点击热区局促。',
      after: '升级为 20x20px .m-check 矢量缩放复选框，配合整行 label 触控热区。'
    },
    'UPG-SETUP-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/setup/renderer/index.html & styles.css (L175-L240)',
      before: '安装器按钮缺乏统一高度与按压反馈。',
      after: '统一接入 .btn--primary / .btn--secondary 按钮体系与 0s 瞬时焦点环。'
    },
    'UPG-SETUP-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/setup/renderer/styles.css & main.js (L1-L120)',
      before: '安装器仅支持单一亮色硬编码皮肤，且多处说明文字仅 11-12px。',
      after: '支持宣纸浅色与端砚深色双主题，正文 >= 16px、辅助说明 >= 13px。'
    },
    'UPG-INFO-BADGE-001': {
      cat: 'UI 标志',
      src: 'packages/infohub/infohub/ui/main_window.py & theme.py (L45-L190)',
      before: 'PySide6 资讯中心来源徽标仅 9px 字号，且混用退役蓝色 #2f6fed。',
      after: '来源徽标升级为 13px .ui-chip--info (--info: #2f6feb) 与 .ui-chip--accent 朱砂标签。'
    },
    'UPG-INFO-MOTION-001': {
      cat: '动画效果',
      src: 'packages/infohub/infohub/ui/main_window.py & agent_dialog.py (L110-L245)',
      before: '资讯刷新与智能体问答缺乏平滑加载指示器。',
      after: '统一采用 12px .ui-spin 线性旋转环与非对称过渡反馈。'
    },
    'UPG-INFO-SELECT-001': {
      cat: '选择选项',
      src: 'packages/infohub/infohub/ui/settings.py & theme.py (L60-L185)',
      before: 'Qt 下拉框与复选框缺乏统一的宣纸墨韵边框与焦点高亮。',
      after: '对齐 44px 选择控件高度、22% 墨色描边与朱砂焦点环。'
    },
    'UPG-INFO-BUTTON-001': {
      cat: '老式按钮',
      src: 'packages/infohub/infohub/ui/theme.py & main_window.py (L80-L170)',
      before: '顶栏平铺多个无边框扁平小按钮，主次操作难以辨识。',
      after: '收敛为清晰的 .btn--primary 与 .btn--secondary 按钮层级。'
    },
    'UPG-INFO-DESIGN-001': {
      cat: 'UI 设计',
      src: 'packages/infohub/infohub/ui/main_window.py & agent_dialog.py (L195-L340)',
      before: '使用 HTML4 <table bgcolor> 渲染对话气泡与资讯摘要，嵌套多层线框且无深色模式。',
      after: '全面迁移至两层扁平宣纸/端砚卡片架构，正文 16px，行宽控制在 62ch 舒适阅读区间。'
    },
    'UPG-SPLASH-BADGE-001': {
      cat: 'UI 标志',
      src: 'splash-pipa-workbench/preview/splash-combined.html (L40-L135)',
      before: '启动画境预览栏印章与角标字号偏小，深色对比度未校准。',
      after: '统一采用 --seal 朱砂印章令牌与 >=13px 清晰铭牌。'
    },
    'UPG-SPLASH-MOTION-001': {
      cat: '动画效果',
      src: 'splash-pipa-workbench/preview/splash-combined.html (L180-L310)',
      before: 'WebGL 琵琶序列帧循环缺少减弱动效静帧回退与暂停控制。',
      after: '在 prefers-reduced-motion 或 data-reduced-motion="true" 下自动锁定静态宣纸定帧。'
    },
    'UPG-SPLASH-SELECT-001': {
      cat: '选择选项',
      src: 'splash-pipa-workbench/preview/splash-combined.html (L90-L160)',
      before: '工作台预览切换控件缺乏 aria-pressed / aria-selected 无障碍状态。',
      after: '补齐无障碍角色属性与 0s 瞬时朱砂焦点环。'
    },
    'UPG-SPLASH-BUTTON-001': {
      cat: '老式按钮',
      src: 'splash-pipa-workbench/preview/splash-combined.html (L65-L125)',
      before: '预览控制栏使用 24px 简易按钮，无触感按压反馈。',
      after: '升级至 36px 标准紧凑按钮 (.btn--sm)，支持 90ms scale(.985) 按压反馈。'
    },
    'UPG-SPLASH-DESIGN-001': {
      cat: 'UI 设计',
      src: 'splash-pipa-workbench/preview/splash-combined.html & HANDOFF.md (L1-L95)',
      before: '启动屏工作台背景色与主应用宣纸色板存在色差，WebGL 失败时无优雅降级。',
      after: '统一对齐 --g-main (#f7f6f2 / #111214) 宣纸/端砚基底，并提供纯 CSS/SVG 静态降级画面。'
    }
  };

  var rootHtml = document.documentElement;

  /* ========================================================================
     1. Screen Switcher ([data-screen="workspace|models|team|micro"])
     ======================================================================== */
  var screenTabs = Array.prototype.slice.call(document.querySelectorAll('.screen-switcher [data-screen]'));
  var screenPanels = Array.prototype.slice.call(document.querySelectorAll('[data-screen-panel]'));

  function switchScreen(targetScreen) {
    screenTabs.forEach(function (tab) {
      var isMatch = tab.getAttribute('data-screen') === targetScreen;
      tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      tab.classList.toggle('is-active', isMatch);
    });

    screenPanels.forEach(function (panel) {
      var isMatch = panel.getAttribute('data-screen-panel') === targetScreen;
      if (isMatch) {
        panel.removeAttribute('hidden');
        panel.classList.add('is-active');
      } else {
        panel.setAttribute('hidden', '');
        panel.classList.remove('is-active');
      }
    });

    // Re-align FLIP tab indicator when switching to Screen 2
    if (targetScreen === 'models') {
      updateFlipTabIndicator();
    }
  }

  screenTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-screen');
      if (target) switchScreen(target);
    });
  });

  /* ========================================================================
     2. Theme Toggle ([data-theme-toggle]) — Light Paper <-> Dark Inkstone
     ======================================================================== */
  var themeToggleBtn = document.querySelector('[data-theme-toggle]');
  var themeLabel = document.querySelector('[data-theme-label]');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var current = rootHtml.getAttribute('data-theme') || 'light';
      var next = current === 'light' ? 'dark' : 'light';
      rootHtml.setAttribute('data-theme', next);
      document.body.setAttribute('data-theme', next);
      themeToggleBtn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      if (themeLabel) {
        themeLabel.textContent = next === 'dark' ? '端砚深色' : '宣纸浅色';
      }
    });
  }

  /* ========================================================================
     3. Reduced Motion Toggle ([data-reduced-motion-toggle])
     ======================================================================== */
  var motionToggleBtn = document.querySelector('[data-reduced-motion-toggle]');
  var motionLabel = document.querySelector('[data-motion-label]');

  if (motionToggleBtn) {
    motionToggleBtn.addEventListener('click', function () {
      var isReduced = rootHtml.getAttribute('data-reduced-motion') === 'true';
      var next = !isReduced;
      rootHtml.setAttribute('data-reduced-motion', next ? 'true' : 'false');
      document.body.setAttribute('data-reduced-motion', next ? 'true' : 'false');
      motionToggleBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      if (motionLabel) {
        motionLabel.textContent = next ? '减弱动效: 开' : '标准动效';
      }
      syncSvgAnimations();
    });
  }

  /* ========================================================================
     4. Spec Inspector Toggle ([data-spec-inspector-toggle]) & Pill Injection
     ======================================================================== */
  var inspectorToggleBtn = document.querySelector('[data-spec-inspector-toggle]');
  var inspectorLabel = document.querySelector('[data-inspector-label]');
  var inspectorDrawer = document.getElementById('spec-inspector-drawer');

  function showSpecDetail(specId) {
    var entry = SPEC_REGISTRY[specId];
    if (!entry) return;
    var elId = document.getElementById('insp-id');
    var elCat = document.getElementById('insp-cat');
    var elSrc = document.getElementById('insp-src');
    var elBefore = document.getElementById('insp-before');
    var elAfter = document.getElementById('insp-after');

    if (elId) elId.textContent = specId;
    if (elCat) elCat.textContent = entry.cat;
    if (elSrc) elSrc.textContent = entry.src;
    if (elBefore) elBefore.textContent = entry.before;
    if (elAfter) elAfter.textContent = entry.after;
  }

  function injectSpecPills() {
    var annotated = Array.prototype.slice.call(document.querySelectorAll('[data-spec-id]'));
    annotated.forEach(function (el) {
      if (el.querySelector('.spec-pill-badge')) return;
      var raw = (el.getAttribute('data-spec-id') || '').trim();
      if (!raw) return;
      var ids = raw.split(/\s+/);
      var firstId = ids[0];
      if (!firstId) return;

      // Avoid injecting child button inside interactive button/input elements
      if (el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.tagName === 'SELECT') {
        el.addEventListener('click', function () {
          if (rootHtml.getAttribute('data-spec-inspector') === 'true') {
            showSpecDetail(firstId);
          }
        });
        return;
      }

      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'spec-pill-badge';
      pill.textContent = ids.length > 1 ? firstId + ' +' + (ids.length - 1) : firstId;
      pill.setAttribute('aria-label', '查看规范条目 ' + raw);
      pill.addEventListener('click', function (ev) {
        ev.stopPropagation();
        showSpecDetail(firstId);
      });
      el.insertBefore(pill, el.firstChild);
    });
  }

  injectSpecPills();

  if (inspectorToggleBtn) {
    inspectorToggleBtn.addEventListener('click', function () {
      var isOn = rootHtml.getAttribute('data-spec-inspector') === 'true';
      var next = !isOn;
      rootHtml.setAttribute('data-spec-inspector', next ? 'true' : 'false');
      document.body.setAttribute('data-spec-inspector', next ? 'true' : 'false');
      inspectorToggleBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      if (inspectorLabel) {
        inspectorLabel.textContent = next ? '设计标注: 开' : '设计标注: 关';
      }
      if (inspectorDrawer) {
        if (next) {
          inspectorDrawer.removeAttribute('hidden');
        } else {
          inspectorDrawer.setAttribute('hidden', '');
        }
      }
    });
  }

  /* ========================================================================
     5. Custom Controls: Switch ([role="switch"])
     ======================================================================== */
  var switches = Array.prototype.slice.call(document.querySelectorAll('[role="switch"]'));
  switches.forEach(function (sw) {
    sw.addEventListener('click', function () {
      var checked = sw.getAttribute('aria-checked') === 'true';
      sw.setAttribute('aria-checked', checked ? 'false' : 'true');
    });
  });

  /* ========================================================================
     6. Custom Controls: RadioGroup / Segmented Controls ([role="radiogroup"])
     ======================================================================== */
  var radioGroups = Array.prototype.slice.call(document.querySelectorAll('[role="radiogroup"]'));
  radioGroups.forEach(function (group) {
    var radios = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
    radios.forEach(function (radio) {
      radio.addEventListener('click', function () {
        radios.forEach(function (r) {
          var active = r === radio;
          r.setAttribute('aria-checked', active ? 'true' : 'false');
          r.classList.toggle('is-on', active);
        });

        // If inside a Kanban task card, update task chip & counter
        var taskCard = radio.closest('[data-task-card]');
        if (taskCard) {
          var newStatus = radio.getAttribute('data-task-status') || 'todo';
          taskCard.setAttribute('data-status', newStatus);
          var chip = taskCard.querySelector('[data-task-chip]');
          if (chip) {
            chip.className = 'ui-chip';
            if (newStatus === 'doing') {
              chip.classList.add('ui-chip--live');
              chip.textContent = '进行中';
            } else if (newStatus === 'done') {
              chip.classList.add('ui-chip--ok');
              chip.textContent = '已完成';
            } else {
              chip.textContent = '待办';
            }
          }
          updateKanbanSummary();
        }
      });
    });
  });

  function updateKanbanSummary() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-task-card]'));
    var doneCount = cards.filter(function (c) {
      return c.getAttribute('data-status') === 'done';
    }).length;
    var badge = document.getElementById('kanban-done-count');
    if (badge) {
      badge.textContent = '已完成 ' + doneCount + ' / ' + cards.length;
    }
  }

  /* ========================================================================
     7. Custom Accessible Combobox ([role="combobox"] + [role="listbox"])
     ======================================================================== */
  var comboWrap = document.getElementById('gateway-combobox');
  var comboBtn = document.getElementById('gateway-combo-btn');
  var comboValue = document.getElementById('gateway-combo-value');
  var comboListbox = document.getElementById('gateway-combo-listbox');

  if (comboBtn && comboListbox) {
    var comboOptions = Array.prototype.slice.call(comboListbox.querySelectorAll('[role="option"]'));

    function setComboOpen(open) {
      comboBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        comboListbox.removeAttribute('hidden');
      } else {
        comboListbox.setAttribute('hidden', '');
      }
    }

    comboBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var isOpen = comboBtn.getAttribute('aria-expanded') === 'true';
      setComboOpen(!isOpen);
    });

    comboOptions.forEach(function (opt) {
      opt.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var val = opt.getAttribute('data-value') || opt.textContent.trim();
        comboOptions.forEach(function (o) {
          var isSel = o === opt;
          o.setAttribute('aria-selected', isSel ? 'true' : 'false');
          o.classList.toggle('is-selected', isSel);
        });
        if (comboValue) {
          comboValue.textContent = val;
        }
        setComboOpen(false);
      });
    });

    document.addEventListener('click', function (ev) {
      if (comboWrap && !comboWrap.contains(ev.target)) {
        setComboOpen(false);
      }
    });
  }

  /* ========================================================================
     8. FLIP Sliding Pill Tabs ([role="tablist"] + .m-tab-ind)
     ======================================================================== */
  var flipTablist = document.getElementById('model-flip-tablist');
  var flipIndicator = flipTablist ? flipTablist.querySelector('.m-tab-ind') : null;
  var flipTabs = flipTablist ? Array.prototype.slice.call(flipTablist.querySelectorAll('[role="tab"]')) : [];
  var traceFilterBadge = document.getElementById('trace-filter-badge');

  function updateFlipTabIndicator() {
    if (!flipTablist || !flipIndicator) return;
    var activeTab = flipTablist.querySelector('[role="tab"][aria-selected="true"]') || flipTabs[0];
    if (!activeTab) return;
    var parentRect = flipTablist.getBoundingClientRect();
    var tabRect = activeTab.getBoundingClientRect();
    if (parentRect.width === 0 || tabRect.width === 0) return;

    var offsetX = tabRect.left - parentRect.left - 4;
    var offsetY = tabRect.top - parentRect.top - 4;
    flipIndicator.style.width = tabRect.width + 'px';
    flipIndicator.style.transform = 'translate(' + offsetX + 'px, ' + offsetY + 'px)';
  }

  flipTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      flipTabs.forEach(function (t) {
        var isSel = t === tab;
        t.setAttribute('aria-selected', isSel ? 'true' : 'false');
        t.classList.toggle('is-active', isSel);
      });
      updateFlipTabIndicator();
      if (traceFilterBadge) {
        traceFilterBadge.textContent = '当前视图：' + tab.textContent.trim();
      }
    });
  });

  window.addEventListener('resize', updateFlipTabIndicator);
  setTimeout(updateFlipTabIndicator, 50);

  /* ========================================================================
     9. Async Diff Apply State Machine ([data-async-apply])
     ======================================================================== */
  var asyncApplyBtn = document.querySelector('[data-async-apply]');
  if (asyncApplyBtn) {
    var applyLabel = asyncApplyBtn.querySelector('.ui-diff__apply-label');
    var applyTimer = null;

    asyncApplyBtn.addEventListener('click', function () {
      if (asyncApplyBtn.getAttribute('aria-busy') === 'true') return;
      if (applyTimer) clearTimeout(applyTimer);

      // Step 1: Enter loading/wait state immediately
      asyncApplyBtn.setAttribute('data-state', 'wait');
      asyncApplyBtn.setAttribute('aria-busy', 'true');
      asyncApplyBtn.classList.remove('is-done');
      asyncApplyBtn.classList.add('is-wait');
      if (applyLabel) {
        applyLabel.textContent = '正在应用变更...';
      }

      // Step 2: Transition to green Applied pill
      applyTimer = setTimeout(function () {
        asyncApplyBtn.setAttribute('data-state', 'done');
        asyncApplyBtn.setAttribute('aria-busy', 'false');
        asyncApplyBtn.classList.remove('is-wait');
        asyncApplyBtn.classList.add('is-done');
        if (applyLabel) {
          applyLabel.textContent = '✓ 已应用变更';
        }
      }, 220);
    });
  }

  /* ========================================================================
     10. Loop Pause Disc ([data-loop-pause]) for ModelTraceView SVG Loop
     ======================================================================== */
  var loopPauseBtn = document.querySelector('[data-loop-pause]');
  var traceCard = document.getElementById('model-trace-card');
  var traceLiveChip = document.getElementById('trace-live-chip');
  var traceSvg = traceCard ? traceCard.querySelector('.trace-svg') : null;

  function syncSvgAnimations() {
    if (!traceSvg) return;
    var isPaused =
      (loopPauseBtn && loopPauseBtn.getAttribute('aria-pressed') === 'true') ||
      rootHtml.getAttribute('data-reduced-motion') === 'true';

    if (typeof traceSvg.pauseAnimations === 'function' && typeof traceSvg.unpauseAnimations === 'function') {
      try {
        if (isPaused) {
          traceSvg.pauseAnimations();
        } else {
          traceSvg.unpauseAnimations();
        }
      } catch (e) {
        // Ignore if SVG not attached
      }
    }
  }

  if (loopPauseBtn) {
    loopPauseBtn.addEventListener('click', function () {
      var paused = loopPauseBtn.getAttribute('aria-pressed') === 'true';
      var next = !paused;
      loopPauseBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      loopPauseBtn.setAttribute('data-paused', next ? 'true' : 'false');
      if (traceCard) {
        traceCard.classList.toggle('is-paused', next);
      }
      if (traceLiveChip) {
        traceLiveChip.textContent = next ? '拓扑动画已暂停' : '实时数据包流转中';
      }
      syncSvgAnimations();
    });
  }

  /* ========================================================================
     11. ToolApprovalModal ([data-open-modal="tool-approval"] & [data-close-modal])
     ======================================================================== */
  var modalScrim = document.getElementById('tool-approval-modal');
  var openModalBtns = Array.prototype.slice.call(document.querySelectorAll('[data-open-modal="tool-approval"]'));
  var closeModalBtns = Array.prototype.slice.call(document.querySelectorAll('[data-close-modal]'));
  var lastFocusedBeforeModal = null;

  function openApprovalModal() {
    if (!modalScrim) return;
    lastFocusedBeforeModal = document.activeElement;
    modalScrim.removeAttribute('hidden');
    var firstBtn = modalScrim.querySelector('[data-close-modal]');
    if (firstBtn) firstBtn.focus();
  }

  function closeApprovalModal() {
    if (!modalScrim || modalScrim.hasAttribute('hidden')) return;
    modalScrim.setAttribute('hidden', '');
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
  }

  openModalBtns.forEach(function (btn) {
    btn.addEventListener('click', openApprovalModal);
  });

  closeModalBtns.forEach(function (btn) {
    btn.addEventListener('click', closeApprovalModal);
  });

  if (modalScrim) {
    modalScrim.addEventListener('click', function (ev) {
      if (ev.target === modalScrim) {
        closeApprovalModal();
      }
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      closeApprovalModal();
      if (comboBtn && comboBtn.getAttribute('aria-expanded') === 'true') {
        comboBtn.setAttribute('aria-expanded', 'false');
        if (comboListbox) comboListbox.setAttribute('hidden', '');
      }
    }
  });

  /* ========================================================================
     12. Knowledge FileTree Folder Rotate(90deg) Disclosure & Micro Replays
     ======================================================================== */
  var folderToggleBtn = document.getElementById('btn-folder-toggle');
  var folderChildren = document.getElementById('filetree-children-list');
  if (folderToggleBtn && folderChildren) {
    var chevron = folderToggleBtn.querySelector('.filetree-chevron');
    folderToggleBtn.addEventListener('click', function () {
      var expanded = folderToggleBtn.getAttribute('aria-expanded') === 'true';
      var next = !expanded;
      folderToggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
      if (chevron) chevron.classList.toggle('is-open', next);
      if (next) {
        folderChildren.removeAttribute('hidden');
      } else {
        folderChildren.setAttribute('hidden', '');
      }
    });
  }

  // Stream Progress Bar Replay (Screen 1)
  var replayStreamBtn = document.getElementById('btn-replay-stream');
  var streamBar = document.getElementById('stream-progress-bar');
  var streamLabel = document.getElementById('stream-progress-label');
  if (replayStreamBtn && streamBar) {
    replayStreamBtn.addEventListener('click', function () {
      streamBar.style.setProperty('--p', '0.18');
      if (streamLabel) streamLabel.textContent = '18% · 正在解析 AST 与令牌...';
      setTimeout(function () {
        streamBar.style.setProperty('--p', '0.62');
        if (streamLabel) streamLabel.textContent = '62% · 正在渲染宣纸图表...';
      }, 180);
      setTimeout(function () {
        streamBar.style.setProperty('--p', '1');
        if (streamLabel) streamLabel.textContent = '100% · 4/4 阶段完成';
      }, 420);
    });
  }

  // Setup Seal Stamp Replay (Screen 4)
  var replayStampBtn = document.getElementById('btn-replay-stamp');
  var sealStamp = document.getElementById('setup-seal-stamp');
  var setupFill = document.getElementById('setup-progress-fill');
  var setupPctLabel = document.getElementById('setup-pct-label');
  if (replayStampBtn && sealStamp && setupFill) {
    replayStampBtn.addEventListener('click', function () {
      sealStamp.classList.remove('is-stamped');
      setupFill.style.setProperty('--p', '0.25');
      if (setupPctLabel) setupPctLabel.textContent = '进度 25% · 正在写入运行时...';
      setTimeout(function () {
        setupFill.style.setProperty('--p', '1');
        sealStamp.classList.add('is-stamped');
        if (setupPctLabel) setupPctLabel.textContent = '进度 100% · 已完成落印';
      }, 240);
    });
  }

  // QuickAsk Demo Actions (Screen 4)
  var quickAskInput = document.getElementById('quickask-demo-input');
  var quickAskClear = document.getElementById('btn-quickask-clear');
  var quickAskRun = document.getElementById('btn-quickask-run');
  if (quickAskClear && quickAskInput) {
    quickAskClear.addEventListener('click', function () {
      quickAskInput.value = '';
      quickAskInput.focus();
    });
  }
  if (quickAskRun && quickAskInput) {
    quickAskRun.addEventListener('click', function () {
      quickAskRun.textContent = '✓ 已发送至工作台';
      setTimeout(function () {
        quickAskRun.textContent = '发送提问';
      }, 1200);
    });
  }

  // Provider Ping Calibration Feedback (Screen 2)
  var pingBtns = Array.prototype.slice.call(document.querySelectorAll('[data-provider-ping]'));
  pingBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var orig = btn.textContent;
      btn.textContent = '✓ 14ms 正常';
      setTimeout(function () {
        btn.textContent = orig;
      }, 1000);
    });
  });
})();
