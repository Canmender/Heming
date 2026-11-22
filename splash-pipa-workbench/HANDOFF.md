# 和鸣（Heming）桌面端开屏融合方案 —— 技术对接文档（原版 30 帧 GIF 超分锐化 + 主题自适应版）

> 本目录为桌面端开屏动画的独立原型与资产工作区，**未修改现有主工程代码**。主要开发智能体可直接按本文档将成果接入 `packages/desktop/splash.html`。

---

## 1. 目录结构与交付物

```text
D:\Heming\splash-pipa-workbench\
├── HANDOFF.md                                                  # 本文档（接入规范与测试约束清单）
├── assets/
│   ├── Gemini_Generated_Gif_6mhucy6mhucy6mhu.gif               # 用户提供的原版 30 帧琵琶少女动画（360x640, 3000ms）
│   ├── pipa-anim-atlas.png                                     # 1.6x 超分锐化去底后的 30 帧单通道墨线密度精灵图集（6x5 网格, 3456x5120）
│   ├── source-pipa.jpg                                         # 静态高分原画参考（765x1024）
│   ├── pipa-girl-ink.png                                       # 静态单通道墨线纹理备份
│   └── pipa-girl.svg                                           # 静态矢量备份（fill-rule="nonzero"）
├── preview/
│   └── splash-combined.html                                    # 独立可运行预览页（双击即可在浏览器查看完整融合效果）
└── scripts/
    ├── generate_gif_atlas.py                                   # 将 30 帧 GIF 超分锐化去底并打包为 pipa-anim-atlas.png
    ├── build_preview.py                                        # 将精灵图集与 WebGL SDF 播放器内联打包进 splash-combined.html
    ├── generate_ink_texture.py                                 # 静态纹理生成脚本（备用）
    └── trace_svg.py                                            # 静态 SVG 矢量化脚本（备用）
```

---

## 2. 核心技术方案

1. **原版 30 帧逐帧动画直驱（拒绝静态网格拉扯）**：
   - 直接采用用户提供的 `Gemini_Generated_Gif_6mhucy6mhucy6mhu.gif`（共 30 帧，每帧 `100ms`，总长恰为 **3000ms**），与桌面端 `splash-config.js` 的 `WRITE_MS (1500ms) + SPLASH_MS (1500ms) = 3000ms` 时间轴严丝合缝。
   - 前 `3000ms` 正向播放 `0..29` 帧；若主窗口加载较慢超出 `3000ms`，`PipaFramePlayer` 自动切入无缝往返（Ping-Pong `0 -> 29 -> 28 -> ... -> 0`）循环，彻底消除首尾跳帧。
2. **1.6x Lanczos 超分 + WebGL `fwidth` 屏幕空间导数锐化（彻底解决 360×640 原图模糊）**：
   - 离线阶段（`scripts/generate_gif_atlas.py`）：对 GIF 全部 30 帧分别做 `1.6x` Lanczos 超采样（单帧升至 `576×1024`）、像素阶梯平滑、`UnsharpMask(radius=1.15, percent=215)` 强力锐化（强化眼睫毛、发丝、琴弦等 1px 细线），并滤除 GIF 256 色抖动白底噪点，拼合为 `6×5` 单通道墨线密度图集 `pipa-anim-atlas.png`。
   - 渲染阶段（WebGL `PipaFramePlayer`）：启用 `GL_OES_standard_derivatives`，利用 `fwidth(rawA)` + `smoothstep` 在屏幕物理像素空间做 **1 像素级 SDF 边缘锐化**，并按 `window.devicePixelRatio` 高分屏渲染；画幅左右与底边做 `3.5%` 柔性羽化，使披散长发、广袖与裙摆自然融入背景。
3. **100% 跟随浅色 / 深色主题（`--ink`）**：
   - 片元着色器每帧读取 CSS `--ink` 变量传入 `u_inkColor`，浅色模式为 `#1a1a1a` 墨线（白底 `#ffffff`），深色模式自动变为 `#e8eaed` 月白线（深灰底 `#16171a`）。
4. **双动画无缝融合时间轴**：
   - **阶段一（0 ~ 1500ms）**：琵琶少女逐帧动画淡入并播放前半段（第 1~15 帧），同时人物下方同步手写「Heming」（`#wordmark`）并播放起笔音 `playWriteSound()`。
   - **阶段二（1500 ~ 3000ms）**：琵琶少女继续播放后半段（第 16~30 帧），`#wordmark` 淡出，24 颗 `.particle` 从屏幕四边飞向她**右手拨弦点**（`360×640` 坐标系中的 `(181, 368)`）并播放聚拢音 `playGatherSound()`。
   - **阶段三（2900 ~ 3200ms → BootWave）**：在 `DURATION - 100` 时刻于拨弦点点亮核心圆点 `#core`、扩散双层声波涟漪 `.pluck-ring` 并奏响五声音阶琵琶泛音 `playPipaPluckSound()`，紧接着由主进程关闭 splash、触发 Web 端 `BootWave` 声波揭开主界面。

---

## 3. 主开发智能体接入清单

### 3.1 合入 `packages/desktop/splash.html`

1. `preview/splash-combined.html` 已经完全按照 `packages/desktop/splash.html` 的生产结构编写，只需：
   - 移除 `<div class="preview-bar">...</div>` 及其 `.preview-bar` CSS 样式；
   - 移除脚本底部的 `btnTheme`、`btnReplay` 与 `keydown` 预览快捷键监听；
   - 将其余内容直接替换至 `packages/desktop/splash.html`（或将 `pipa-anim-atlas.png` 放入 `packages/desktop/assets/` 并把 `ATLAS_DATA_URI` 指向本地相对路径 `"./assets/pipa-anim-atlas.png"`）。
2. 运行测试验证：
   ```powershell
   node --test packages/desktop/splash.test.js packages/desktop/wordmark-drift.test.js packages/desktop/splash-lifecycle.test.js
   ```
   （当前 `preview/splash-combined.html` 已预先通过 `splash.test.js` 与 `wordmark-drift.test.js` 的全部断言校验。）

---

## 4. 预览与二次生成命令

- **直接预览**：双击打开 `D:\Heming\splash-pipa-workbench\preview\splash-combined.html`（按 `T` 切换深/浅色主题，按 `R` 重播开屏动画）。
- **重新构建图集与预览页**：
  ```powershell
  python D:\Heming\splash-pipa-workbench\scripts\generate_gif_atlas.py
  python D:\Heming\splash-pipa-workbench\scripts\build_preview.py
  ```
