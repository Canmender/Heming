#!/usr/bin/env python3
"""生成自绘安装器的品牌素材（可选开发工具，需要 Pillow）。

产物提交到 `packages/setup/build/`（electron-builder 的 buildResources 目录）：

- splash.bmp   900×620，portable 外壳在自解压期间显示的静态图
               （NSIS BgImage 只认 BMP/JPG，不能用 PNG，也不支持动画；
               真正的动画在 Electron 窗口里，见 renderer/）
- icon.ico     安装程序自身的图标（多尺寸）

口径（Editorial Ink 2.5）：纸白、墨黑、朱砂，发丝线，不用渐变/高光/投影，
品牌字标走宋体系（simsun.ttc），界面小字仍用黑体。
对比度（sRGB，WCAG 2.1）：
  MUTE   #6e695e on #f5f2ea = 4.88:1
  FAINT  #6f6a5e on #f5f2ea = 4.81:1
  SEAL   #a63d2e on #f5f2ea = 5.64:1
改素材后重跑本脚本并重新出包。
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "packages" / "setup" / "build"

# 与 packages/setup/renderer/styles.css 同一套取值
PAPER = "#f5f2ea"
INK = "#1a1a1a"
MUTE = "#6e695e"
FAINT = "#6f6a5e"
LINE = "#d9d3c4"
SEAL = "#a63d2e"
ON_SEAL = "#fbfaf7"

# 品牌字标走宋体系（与渲染层 --font-display 一致），界面小字仍用黑体
FONT_SERIF = "C:/Windows/Fonts/simsun.ttc"
FONT_UI = "C:/Windows/Fonts/msyh.ttc"

SS = 4  # 超采样倍数：先画大图再缩小，细线和文字边缘更干净

W, H = 900, 620


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def text_w(draw: ImageDraw.ImageDraw, text: str, f: ImageFont.FreeTypeFont) -> int:
    box = draw.textbbox((0, 0), text, font=f)
    return box[2] - box[0]


def seal_stamp(draw: ImageDraw.ImageDraw, x: int, y: int, side: int) -> None:
    """朱砂印章方块：实底 + 纸色宋体「和」（与 renderer 的 .seal 同一口径）。"""
    draw.rectangle((x, y, x + side - 1, y + side - 1), fill=SEAL)
    f = font(FONT_SERIF, max(8, int(side * 0.62)))
    box = draw.textbbox((0, 0), "和", font=f)
    draw.text(
        (
            x + (side - (box[2] - box[0])) / 2 - box[0],
            y + (side - (box[3] - box[1])) / 2 - box[1],
        ),
        "和",
        font=f,
        fill=ON_SEAL,
    )


def make_splash() -> Image.Image:
    img = Image.new("RGB", (W * SS, H * SS), PAPER)
    d = ImageDraw.Draw(img)

    # 内嵌一圈发丝线：印刷品式的「纸边」，比纯色背景多一层收口
    inset = 26 * SS
    d.rectangle((inset, inset, W * SS - inset - 1, H * SS - inset - 1), outline=LINE, width=max(1, SS // 2))

    # 左上角：朱砂印章 + 品牌名 + 角色说明
    seal_x, seal_y, seal = 58 * SS, 54 * SS, 34 * SS
    seal_stamp(d, seal_x, seal_y, seal)

    f_brand = font(FONT_SERIF, 22 * SS)
    d.text((seal_x + seal + 14 * SS, seal_y + 1 * SS), "和鸣", font=f_brand, fill=INK)
    f_role = font(FONT_UI, 9 * SS)
    d.text((seal_x + seal + 15 * SS, seal_y + 26 * SS), "安装程序", font=f_role, fill=MUTE)

    # 中央：一句状态文案（自解压只要一两秒，不装作在算进度）
    f_center = font(FONT_SERIF, 26 * SS)
    text = "正在准备安装"
    tw = text_w(d, text, f_center)
    cx, cy = (W * SS - tw) / 2, H * SS / 2 - 26 * SS
    d.text((cx, cy), text, font=f_center, fill=INK)

    # 中心文案下面一条短线，右端一点朱砂
    line_y = int(H * SS / 2 + 18 * SS)
    line_x0, line_x1 = int(W * SS / 2 - 60 * SS), int(W * SS / 2 + 60 * SS)
    d.line((line_x0, line_y, line_x1, line_y), fill=LINE, width=max(1, SS))
    d.rectangle((line_x1 - 3 * SS, line_y - 3 * SS, line_x1, line_y), fill=SEAL)

    # 底部：一行定位语 + 右侧字标
    f_small = font(FONT_UI, 10 * SS)
    d.text((inset + 32 * SS, H * SS - inset - 40 * SS), "本机 AI 工作站 · 数据留在设备上", font=f_small, fill=MUTE)

    f_word = font(FONT_UI, 8 * SS)
    word = "H E M I N G"
    ww = text_w(d, word, f_word)
    d.text((W * SS - inset - 32 * SS - ww, H * SS - inset - 38 * SS), word, font=f_word, fill=FAINT)

    return img.resize((W, H), Image.LANCZOS)


def make_icon(size: int = 1024) -> Image.Image:
    big = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    radius = int(size * 0.22)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=INK)
    f = font(FONT_SERIF, int(size * 0.62))
    box = d.textbbox((0, 0), "和", font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    d.text(((size - w) / 2 - box[0], (size - h) / 2 - box[1] - size * 0.015), "和", font=f, fill=PAPER)
    # 右下角朱砂印（与桌面 icon.ico 同一处收口）
    stamp = int(size * 0.11)
    margin = int(size * 0.135)
    d.rectangle((size - margin - stamp, size - margin - stamp, size - margin - 1, size - margin - 1), fill=SEAL)
    return big


def main() -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    splash = make_splash()
    splash.save(BUILD / "splash.bmp")
    make_icon().save(
        BUILD / "icon.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print("已生成：")
    for name in ("splash.bmp", "icon.ico"):
        p = BUILD / name
        print(f"  {p}  {p.stat().st_size} bytes")


if __name__ == "__main__":
    main()
