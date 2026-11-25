# Agent 4 调研与设计准则精粹（RESEARCH）

> **来源整合**：融合 2025–2026 一流桌面端产品（Apple macOS / Linear / Raycast / Craft）的「克制、高速、可打断」开屏美学，与和鸣 **Editorial Ink 3.0（宣纸 × 端砚 × 朱砂 × 东方琵琶声景）** 工程落地规范。

---

## 一、2025–2026 顶级桌面软件开屏哲学

| 标杆产品 | 核心开屏哲学 | 对和鸣的直接启发 |
| :--- | :--- | :--- |
| **Apple / macOS Native** | **Zero Flash Before First Frame**：开屏窗口必须与用户主题色同步，在主界面后台就绪前承担平稳过渡，绝不允许先闪一帧冷白。 | `main.js` 先 `show:false` 创建主窗与 splash，`?theme=light|dark` + `splashBackgroundColor()` 同步宣纸 `#fbfaf7` / 端砚 `#16171a`，杜绝暗色用户白闪。 |
| **Linear** | **Fast, Purposeful, Interruptible**：日常冷启必须克制在 2 秒以内；重复启动几乎无感（≤ 500ms）；任何装饰都必须允许 Esc/点击瞬间跳过。 | 锁定 **`1.9s`** 首次时间轴（`620 + 640 + 90 + 550`）与 `FAST_SPLASH_CLOSE_MS = 500`；`splash.html` 与 `BootWave.tsx` 均配备 `.skip-hint` + `Esc/Enter/Space/Click` 即刻揭开。 |
| **Raycast** | **Earned Brand Signature, No Heavy Media Tax**：品牌记忆点来自精密的几何、字体与微声效，而不是塞入数十 MB 动画资源拖累安装包体积。 | 桌面 ASAR 中绝不打入 `mp4/webm` 视频（保留 `4.75s` 视频在 `splash-pipa-workbench` 作为宣传与高保真预览实验），生产安装包仅带 `10KB` 级自包含 `splash.html` + `60KB` `woff2` 字体。 |
| **Craft** | **Tactile Paper & Editorial Restraint**：材质感来自纸面色温、发丝边框与恰到好处的标点落印，而不是 CSS blur 光晕或花哨弹性果冻。 | 禁用 `radial-gradient` / `box-shadow` 发光圆盘；32px 平面墨盘 + `1px` 发丝环 + 收笔朱砂句点 `#a63d2e` / `#e0785f`。 |

---

## 二、东方水墨 × 琵琶声景与 Editorial Ink 3.0 契合原则

### 2.1 双主题材质：宣纸（Xuan Paper）与端砚（Duan Inkstone）
1. **浅色宣纸（`H ≈ 85°`）**：
   - 开屏底色 `#fbfaf7`（`--panel`）与主窗底色 `#f7f6f2`（`--subtle`）同属微暖象牙纸阶梯；工作台控件次层升阶为 `oklch(0.958 0.006 85)` 消除冷灰脏感；
   - **红线**：`packages/desktop/splash.html` 严禁退回 `#ffffff` 纯白（`shard6Visual.test.ts:462`）。
2. **深色端砚（`H ≈ 255°`）**：
   - 底色 `#16171a`（`--splash-bg`）与主界 `#111214`（`--subtle`）呈青墨石质感，墨线翻转为月白 `#f2f4f7`，朱砂印调整为柔和暖朱 `#e0785f`；
   - 工作台 1080p 视频在深色下使用 `filter: invert(1) brightness(0.92); mix-blend-mode: screen;`（且滤镜严格限制在 `<video>` 上，不连累 `.seal-dot` 反色成青色）。

### 2.2 运笔动力学与粒子收束
- **一笔一划的阻尼笔势**：毛笔/硬笔书写在起笔匀速、收笔自然驻笔减速，采用 `1 - Math.pow(1 - raw, 2.2)`，并在字母间保留 `45ms` 抬手呼吸隙（`WORDMARK_STROKES` 10 笔与 `wordmarkGlyphs.ts` 单一真源逐字节同步）。
- **克制波纹（No Overshoot / No Prolonged Tail）**：`BootWave` 的三圈水墨声波与揭示遮罩必须在 `550ms` 内同拍收束（`0s / 0.11s / 0.22s`），消除此前 `1.3s` 动画尾巴被卸载截断的视觉割裂。

### 2.3 琵琶意象极简声景（Web Audio 零资产合成）
1. **起笔音（`splash.html`）**：`220Hz → 440Hz` 轻盈上滑（峰值增益 `≤ 0.06`）叠加 `8ms` `2400Hz` 低通白噪模拟笔尖触纸，总长收进 `0.55s`。
2. **聚拢音（`splash.html`）**：`300Hz` 纯正弦（增益 `≤ 0.10`）随粒子向心收拢在 `0.62s` 内归零。
3. **声波揭示音（`BootWave.tsx`）**：`440Hz + 660Hz` 纯五度微泛音（峰值增益 `≤ 0.075`）于 `0.55s` 随波纹消散，彻底结束此前 `1.3s` 音画脱节与持续占用 `AudioContext` 的问题；支持 `BOOT_SOUND_KEY`（`localStorage` `"off"`）及 `prefers-reduced-motion` 自动静音。

---

## 三、无障碍与防卡死刚性底线

1. **双路径 `prefers-reduced-motion` 直达完成态**：
   - 不是把页面隐藏成空白，而是**直接呈现静态品牌完成态**（完整 `Heming` 字标 + 朱砂句点 + `.core` + `.skip-hint`）并**立即静音、零运行中 CSS/rAF 动画**；
   - `main.js` 异步查询到 `reducedMotion === true` 时立刻触发 `lifecycle.setReducedMotion(true)` 放行主界面；`BootWave.tsx` 首帧立即调用 `finish()`。
2. **全链路防白板死锁**：
   - `LOAD_WATCHDOG_MS = 8000`、`SKIP_AFTER_MS = 1500`、`FALLBACK_MS = 4000` 与 `StrictMode` `startedRef/finishedRef` 分离机制，确保任何网络异常或开发模式双跑都不会把用户锁死在开屏遮罩下。
