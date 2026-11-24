# 和鸣（Heming）桌面端开屏动画 —— 最终技术交接文档（1080p 60fps 原速 4.75 秒版）

> 本目录为桌面端开屏动画的独立交付工作区，**未修改现有主工程代码**。
> 生产就绪的 `handoff/splash.html` 已预先通过主仓库 `splash.test.js` 与 `wordmark-drift.test.js` 全部契约校验，主要开发智能体可先读第 3 节的「六个坑」，再按第 4 节的 3 步清单完成对接。

---

## 1. 交付文件清单

```text
D:\Heming\splash-pipa-workbench\
├── HANDOFF.md                               # 本文档（交接指南与单测校验清单）
├── handoff/
│   └── splash.html                          # 【生产就绪】可直接覆盖 packages/desktop/splash.html（10.5 KB，已移除调试栏）
├── assets/
│   ├── splash-heming-1080p.mp4              # 【主视频】1920x1080 60fps H.264，已裁除前2帧闪屏与白底提纯（4.13 MB，4.75s）
│   ├── splash-heming-1080p.webm             # 【备源视频】1920x1080 60fps VP9，Electron/Chromium 全平台内置解码兜底（8.67 MB，可只发 mp4）
│   └── fonts/                               # 【必须一起发布】Instrument Sans 可变字重 + DM Mono 400/500 三份 woff2
│       ├── instrument-sans-latin.woff2      # 30,092 B，font-weight 400 700
│       ├── dm-mono-400-latin.woff2          # 14,820 B
│       └── dm-mono-500-latin.woff2          # 14,988 B
├── preview/
│   └── splash-combined.html                 # 浏览器本地预览版（带深/浅色切换 T、重播 R 按钮）
└── scripts/
    ├── build_preview.py                     # 单一真源生成 preview/splash-combined.html 与 handoff/splash.html
    └── verify_handoff.js                    # 对 handoff/splash.html 执行主仓库单测契约校验的脚本
```

---

## 2. 1.0x 原速（4.75 秒）开屏时间轴设计

保持 `SPLASH_MS = 1500`（粒子聚拢段）与 `GAP_MS = 200`、`WAVE_MS = 1300` 不变，仅将 `WRITE_MS` 调整为 **`3250`**，使整个开屏时间轴与 `4.75s` 原速视频严丝合缝：

| 时间段 | 常量 | 画面与声音表现 |
| :--- | :--- | :--- |
| **`0 ~ 3250ms`** | `WRITE_MS = 3250` | 1080p 60fps 视频以 **`1.0x` 原速**流畅播放（左侧琵琶少女 + 右侧 `Heming` 一笔一划写出）+ 起笔音 `playWriteSound()` |
| **`3250 ~ 4750ms`** | `SPLASH_MS = 1500` | 视频完成落笔并定格在完成态；同时 24 颗 `.particle` 从屏幕四边向中心聚拢 + 聚集音 `playGatherSound()`，在 `4650ms`（`DURATION - 100`）点亮 `#core` 核心圆点 |
| **`4750 ~ 4950ms`** | `GAP_MS = 200` | 200ms 静默停顿（`splash.html` 总可见时长 = `4950ms`，安全小于 `LOAD_WATCHDOG_MS = 8000ms`） |
| **`4950 ~ 6250ms`** | `WAVE_MS = 1300` | 主进程关闭 splash 窗口并触发 Web 端 `BootWave` 声波揭示主界面 |

### 关键工程处理
* **消除前 2 帧闪屏**：原 `gif/1.mp4` 第 0、1 帧带有完整 `Heming` 字样，转码时已通过 `trim=start_frame=2,setpts=PTS-STARTPTS` 精确裁除。
* **Electron 全平台解码兼容**：原 HEVC（H.265）已转为 H.264（`yuv420p` + `faststart`）主源 + VP9 WebM 备源，杜绝缺少 HEVC 扩展的 Windows 机器黑屏。
* **浅色 / 深色双主题无缝去底融合**：离线已将视频背景提纯为纯白 `#FFFFFF` 并锐化线条；浅色模式使用 `mix-blend-mode: multiply`，深色模式使用 `filter: invert(1) brightness(0.92); mix-blend-mode: screen;`，双主题下均无任何矩形边界。

---

## 3. 接入前必读：六个坑（先读这段再动手）

1. **字体必须连同 `assets/fonts/` 一起复制。** 页面用的是 `Instrument Sans`（可变字重）与 `DM Mono`，`@font-face` 指向 `./assets/fonts/*.woff2`。少拷这个目录**不会报错**——浏览器只会静默回退到系统字体，看起来「不是和鸣」，而且很难排查。
2. **朱砂句点的位置依赖这版视频。** `.seal-dot` 的 `left: 96.2% / top: 51%` 是从当前 1080p 视频**最后一帧**量出来的（手写墨迹收笔处在整幅画面的 `[0.951, 0.506]`，用 ffmpeg 抽帧 + Pillow 像素包围盒算得）。**视频一旦重新生成，这两个百分比必须重测**，否则句点会飘到空白处。
3. **减少动效有两条路径，都要覆盖。** 系统 `prefers-reduced-motion: reduce` 与工坊控制条上的「减弱动态」开关（`html.is-reduced-motion`）都会走同一条门闩：视频 `pause()` + 跳到 `duration` 定格在完成态、粒子与核心盘静态可见、句点静态可见、所有过渡关闭。不是「把动画删掉」，而是「直接给完成态」。
4. **主题滤镜只作用在 `<video>` 上。** 深色模式靠 `filter: invert(1) brightness(0.92); mix-blend-mode: screen` 把白底墨画反相融合，这个滤镜**不能**提到 `.video-stage` 上——提上去会把 `.seal-dot`（朱砂）和 `.core`（墨盘）一起反色，句点会变成青色。
5. **打包体积要有交代。** 主视频 mp4 4.13 MB、备源 webm 8.67 MB；`packages/desktop/package.json` 的 `files` 必须放行 `.mp4`/`.webm`（以及 `assets/fonts/*.woff2`）。只想控制体积就只发 mp4（H.264 `yuv420p` + `faststart` 已就绪），删掉 webm 并相应删掉 `<source>` 那一行。
6. **旧版描述已全部失效。** 规范文档与更早的交接稿里提到的 `PipaFramePlayer`、`ATLAS_DATA_URI`、3 MB base64 图集、WebGL 失败兜底、`.pluck-ring` 无限动画——视频版里**这些代码都不存在**，不要照着那些段落去改；现在的等价风险只有「动效曲线散落」「减少动效只认系统偏好」「重播遗留 rAF」三条，已在 `UPG-SPLASH-MOTION-001` / `UPG-SPLASH-BADGE-001` 里处理完。

---

## 4. 主开发智能体接入步骤（3 步完成）

### 第 1 步：复制生产文件与视频资源
```powershell
Copy-Item "D:\Heming\splash-pipa-workbench\handoff\splash.html" "D:\Heming\packages\desktop\splash.html" -Force
Copy-Item "D:\Heming\splash-pipa-workbench\assets\splash-heming-1080p.mp4" "D:\Heming\packages\desktop\assets\splash-heming-1080p.mp4" -Force
Copy-Item "D:\Heming\splash-pipa-workbench\assets\splash-heming-1080p.webm" "D:\Heming\packages\desktop\assets\splash-heming-1080p.webm" -Force
Copy-Item "D:\Heming\splash-pipa-workbench\assets\fonts" "D:\Heming\packages\desktop\assets\fonts" -Recurse -Force
```
> 注：请确认 `packages/desktop/package.json` 的打包 `files` 配置已包含 `assets/**`（如只包含特定后缀，请放行 `.mp4`/`.webm`，或仅保留 `.mp4` 主源以控制安装包体积）。

### 第 2 步：更新 `packages/desktop/splash-config.js` 的 `WRITE_MS`
将 `packages/desktop/splash-config.js` 第 11 行修改为 `3250`（其余常量与 `splashCloseDelayMs` 逻辑自动联动，无需改动）：
```diff
- const WRITE_MS = 1500;
+ const WRITE_MS = 3250;
  const SPLASH_MS = 1500;
  const GAP_MS = 200;
  const WAVE_MS = 1300;
  const BOOT_TOTAL_MS = WRITE_MS + SPLASH_MS + GAP_MS + WAVE_MS; // 6250ms (splash 可见 4950ms)
```
> 注：`packages/desktop/splash-lifecycle.test.js` 是从 `splash-config.js` 动态读取 `WRITE_MS + SPLASH_MS + GAP_MS` 的，改完后自动适配；若仓库内另有测试硬编码了 `WRITE_MS === 1500` 或 `BOOT_TOTAL_MS === 4500`，同步更新对应期望值即可。

### 第 3 步：运行桌面端测试校验
```powershell
cd D:\Heming
node --test packages/desktop/splash.test.js packages/desktop/wordmark-drift.test.js packages/desktop/splash-lifecycle.test.js packages/desktop/package-files.test.js
```

---

## 5. 本地预览与自检
* **本地预览（1.0x 原速 4.75s）**：双击打开 `D:\Heming\splash-pipa-workbench\preview\splash-combined.html`（按 `R` 重播，按 `T` 切换深/浅色）。
* **运行交接契约自检**：
  ```powershell
  node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js
  ```
