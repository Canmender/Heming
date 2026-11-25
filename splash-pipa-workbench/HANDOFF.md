# 和鸣（Heming）桌面端开屏动画 —— 最终技术交接文档（1080p 60fps 原速 4.75 秒版）

> **版本边界（先读这三条，再看后面的步骤）**
> 1. **生产版**是 `packages/desktop/splash.html`：**6.25 秒**（4.75 秒画面 + 0.2 秒静默 + 1.3 秒揭示），画面就是这一支 1080p 视频——`assets/splash-heming-1080p.mp4` 以 `1.0x` 原速播完手写与起势，再叠 DOM 粒子与朱砂句点。内嵌的 SVG 字形改作**契约节点 + 解码失败兜底**（默认 `opacity: 0`）。时间轴令牌在 `packages/desktop/splash-config.js`：`WRITE_MS = 3250`、`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`BOOT_TOTAL_MS = 6250`。
> 2. **本工作台的 `handoff/splash.html` 是同一版画面的参考件**，与生产版共用同一组时间轴数值（`3250 / 1500 / 200 / 1300`）与同一套标记，区别只有：没有「点击或按 Esc 跳过」提示、没有主进程的 `?theme=` 注入、保留工坊控制条之外的调试痕迹。它用来对照动效节奏与调色，**已通过**主仓库 `splash.test.js` 与 `wordmark-drift.test.js` 的契约校验，但那两套测试只守「标记与函数契约」，不守时长。
> 3. 两版共享同一套 Editorial Ink 令牌与同一个「减少动效」门闩；改令牌要两处一起改（本目录产物由 `scripts/build_preview.py` 生成，改生成器而不是改产物）。

---

## 1. 交付文件清单

```text
D:\Heming\splash-pipa-workbench\
├── HANDOFF.md                               # 本文档（交接指南与单测校验清单）
├── handoff/
│   └── splash.html                          # 【4.75s 参考版】1080p 视频驱动，无调试栏（16.6 KB）
├── assets/
│   ├── splash-heming-1080p.mp4              # 【主视频】1920x1080 60fps H.264，已裁除前2帧闪屏与白底提纯（4.13 MB，4.75s）
│   ├── splash-heming-1080p.webm             # 【备源视频】1920x1080 60fps VP9，Electron/Chromium 全平台内置解码兜底（8.67 MB，可只发 mp4）
│   └── fonts/                               # 【必须一起发布】Instrument Sans 可变字重 + DM Mono 400/500 三份 woff2
│       ├── instrument-sans-latin.woff2      # 30,092 B，font-weight 400 700
│       ├── dm-mono-400-latin.woff2          # 14,820 B
│       └── dm-mono-500-latin.woff2          # 14,988 B
├── preview/
│   └── splash-combined.html                 # 浏览器本地预览版（主题三档 + 减弱动态开关 + 重播 R，23.6 KB）
└── scripts/
    ├── build_preview.py                     # 单一真源生成 preview/splash-combined.html 与 handoff/splash.html
    └── verify_handoff.js                    # 对 handoff/splash.html 执行主仓库单测契约校验的脚本
```

---

## 2. 两条时间轴（不要混用）

### 2.1 生产版（随桌面端发布，6.25 秒，1080p 视频驱动）

| 时间段 | 常量 | 画面与声音 |
| :--- | :--- | :--- |
| `0 ~ 3250ms` | `WRITE_MS = 3250` | 1080p 60fps 视频以 **`1.0x` 原速**播出（琵琶少女 + `Heming` 一笔一划）+ 起笔音 `playWriteSound()`（1.2s） |
| `3250 ~ 4750ms` | `SPLASH_MS = 1500` | 视频落笔定格；24 颗粒子从四边聚拢、朱砂句点与核心圆点同拍点亮（`4650ms`）+ 聚集音 `playGatherSound()`（1.2s） |
| `4750 ~ 4950ms` | `GAP_MS = 200` | 静默停顿（splash 可见总时长 `4950ms`） |
| `4950 ~ 6250ms` | `WAVE_MS = 1300` | 主进程关窗并触发 Web 端 `BootWave` 波纹揭示主界面（`BOOT_TOTAL_MS = 6250`） |

> 主进程侧的关窗时机由 `splash-lifecycle.js` 的 `splashCloseDelayMs(elapsed)` 计算，热路径是 `WRITE_MS + SPLASH_MS + GAP_MS = 4950ms`。**不要**为了「启动更快」把 `WRITE_MS` 改回 620——那会把 4.75 秒的画面压成 0.62 秒，用户根本看不到落笔（非首次启动另有 `fastSplashCloseDelayMs()` 的 ≤600ms 过渡，不该走这条路）。

### 2.2 工作台参考版（4.75 秒，1080p 视频）

与生产版完全同一组数值（`SPLASH_MS = 1500`、`GAP_MS = 200`、`WAVE_MS = 1300`、`WRITE_MS = 3250`），因此整条时间轴与 `4.75s` 原速视频严丝合缝：

| 时间段 | 常量 | 画面与声音表现 |
| :--- | :--- | :--- |
| **`0 ~ 3250ms`** | `WRITE_MS = 3250` | 1080p 60fps 视频以 **`1.0x` 原速**流畅播放（左侧琵琶少女 + 右侧 `Heming` 一笔一划写出）+ 起笔音 `playWriteSound()` |
| **`3250 ~ 4750ms`** | `SPLASH_MS = 1500` | 视频完成落笔并定格在完成态；同时 24 颗 `.particle` 从屏幕四边向中心聚拢 + 聚集音 `playGatherSound()`，在 `4650ms`（`DURATION - 100`）点亮 `#core` 核心圆点 |
| **`4750 ~ 4950ms`** | `GAP_MS = 200` | 200ms 静默停顿（`splash.html` 总可见时长 = `4950ms`，安全小于 `LOAD_WATCHDOG_MS = 8000ms`） |
| **`4950 ~ 6250ms`** | `WAVE_MS = 1300` | 主进程关闭 splash 窗口并触发 Web 端 `BootWave` 声波揭示主界面 |

### 2.3 关键工程处理
* **消除前 2 帧闪屏**：原 `gif/1.mp4` 第 0、1 帧带有完整 `Heming` 字样，转码时已通过 `trim=start_frame=2,setpts=PTS-STARTPTS` 精确裁除。
* **Electron 全平台解码兼容**：原 HEVC（H.265）已转为 H.264（`yuv420p` + `faststart`）主源 + VP9 WebM 备源，杜绝缺少 HEVC 扩展的 Windows 机器黑屏。
* **浅色 / 深色双主题无缝去底融合**：离线已将视频背景提纯为纯白并锐化线条；浅色模式使用 `mix-blend-mode: multiply`，深色模式使用 `filter: invert(1) brightness(0.92); mix-blend-mode: screen;`，双主题下均无任何矩形边界。
* **音效只开一个 `AudioContext`**：两段音效共用 `sharedCtx`，`pagehide` 时统一 `close()`；各自 new 一个又不关，会把音频线程堆住（听起来越来越闷）。

---

## 3. 接入前必读：六个坑（先读这段再动手）

1. **字体必须连同 `assets/fonts/` 一起复制。** 页面用的是 `Instrument Sans`（可变字重）与 `DM Mono`，`@font-face` 指向 `./assets/fonts/*.woff2`。少拷这个目录**不会报错**——浏览器只会静默回退到系统字体，看起来「不是和鸣」，而且很难排查。字体源目录：`"D:\Heming\splash-pipa-workbench\assets\fonts"`。
2. **朱砂句点的位置依赖这版视频。** `.seal-dot` 的 `left: 96.2% / top: 51%` 是从当前 1080p 视频**最后一帧**量出来的（手写墨迹收笔处在整幅画面的 `[0.951, 0.506]`，用 ffmpeg 抽帧 + Pillow 像素包围盒算得）。**视频一旦重新生成，这两个百分比必须重测**，否则句点会飘到空白处。
3. **减少动效有两条路径，都要覆盖。** 系统 `prefers-reduced-motion: reduce` 与工坊控制条上的「减弱动态」开关（`html.is-reduced-motion`）都会走同一条门闩：视频 `pause()` + 跳到 `duration` 定格在完成态、粒子与核心盘静态可见、句点静态可见、所有过渡关闭、音频立即静音。不是「把动画删掉」，而是「直接给完成态」。
4. **主题滤镜只作用在 `<video>` 上。** 深色模式靠 `filter: invert(1) brightness(0.92); mix-blend-mode: screen` 把白底墨画反相融合，这个滤镜**不能**提到 `.video-stage` 上——提上去会把 `.seal-dot`（朱砂）和 `.core`（墨盘）一起反色，句点会变成青色。
5. **打包体积与 asar 解包都要交代。** 主视频 mp4 4.13 MB、备源 webm 8.67 MB；`packages/desktop/package.json` 的 `files` 放行 `assets/**/*`（含 `.mp4`/`.webm` 与 `assets/fonts/*.woff2`），并且**必须**在 `build.asarUnpack` 里加上 `assets/**/*`：Chromium 的 media 栈要在文件里做 range 请求，而 asar 不支持 seek，视频留在 asar 内会静默只剩最后一帧（`splash.test.js` 的「视频必须解包在 asar 外」就是守这条）。只想控制体积就只发 mp4（H.264 `yuv420p` + `faststart` 已就绪），但 webm 是缺少 H.264 解码器机器上的兜底。
6. **旧版描述已全部失效。** 规范文档与更早的交接稿里提到的 `PipaFramePlayer`、`ATLAS_DATA_URI`、3 MB base64 图集、WebGL 失败兜底、`.pluck-ring` 无限动画——生产版里**这些代码都不存在**；本文件早期版本里「生产版是纯 CSS 绘制、handoff 不能覆盖」的说法同样失效：现在两版画面同源，差别只在跳过提示与调试痕迹。真正要守的只有「动效曲线散落」「减少动效只认系统偏好」「重播遗留 rAF」「视频进了 asar」四条，已在 `UPG-SPLASH-MOTION-001` / `UPG-SPLASH-BADGE-001` / `UPG-SPLASH-VIDEO-001` 里处理完。

---

## 4. 主开发智能体接入步骤（对照与回归，不覆盖生产文件）

### 第 1 步：把参考版放到独立位置对照
```powershell
# 只复制到一个临时目录看效果，不要覆盖 packages/desktop/splash.html
Copy-Item "D:\Heming\splash-pipa-workbench\handoff\splash.html" "$env:TEMP\heming-splash-ref.html" -Force
Copy-Item "D:\Heming\splash-pipa-workbench\assets" "$env:TEMP\assets" -Recurse -Force
```
> 参考版依赖同级 `assets/`（视频 + 字体），必须一起搬，否则视频黑屏、字体静默回落。

### 第 2 步：改时间轴前先读 `splash-config.js` 的注释
生产值就是工作台的全长度数值，两版一致，**不要**再把它们压回 620/640/90/550：
```diff
- const WRITE_MS = 620;    // 旧压缩版：0.62s 手写段，用户看不到落笔
- const SPLASH_MS = 640;   // 旧压缩版：粒子段
- const GAP_MS = 90;       // 旧压缩版：静默
- const WAVE_MS = 550;     // 旧压缩版：Web 端波纹
- const BOOT_TOTAL_MS = WRITE_MS + SPLASH_MS + GAP_MS + WAVE_MS; // 1900ms
+ const WRITE_MS = 3250;   // 生产版：手写段，与 4.75s 原速画面一致
+ const SPLASH_MS = 1500;  // 粒子段
+ const GAP_MS = 200;      // 静默
+ const WAVE_MS = 1300;    // Web 端波纹
+ const BOOT_TOTAL_MS = WRITE_MS + SPLASH_MS + GAP_MS + WAVE_MS; // 6250ms (splash 可见 4950ms)
```
> `splash-lifecycle.test.js` 从 `splash-config.js` 动态读取 `WRITE_MS + SPLASH_MS + GAP_MS`，改完自动适配；`splash.test.js` 与 `main.test.js` 里有对 `6250` 的显式断言，改总量会红。

### 第 3 步：运行桌面端与 Web 端测试校验
```powershell
cd D:\Heming
node --test packages/desktop/splash.test.js packages/desktop/wordmark-drift.test.js packages/desktop/splash-lifecycle.test.js packages/desktop/package-files.test.js
node splash-pipa-workbench/scripts/verify_handoff.js
pnpm --filter @heming/web exec vitest run src/components/BootWave.test.tsx src/components/WordmarkWrite.test.tsx src/lib/shard6Visual.test.ts
```

---

## 5. 本地预览与自检
* **本地预览（1.0x 原速 4.75s）**：双击打开 `D:\Heming\splash-pipa-workbench\preview\splash-combined.html`（按 `R` 重播，按 `T` 切换深/浅色，右下角可切「系统/浅色/深色」与「减弱动态」）。
* **重新生成预览与参考版**：
  ```powershell
  python D:\Heming\splash-pipa-workbench\scripts\build_preview.py
  ```
* **运行交接契约自检**（句点 / 字体 / 减少动效双通道 / 单一 AudioContext / 时间轴常量）：
  ```powershell
  node D:\Heming\splash-pipa-workbench\scripts\verify_handoff.js
  ```
