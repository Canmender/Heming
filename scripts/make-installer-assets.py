#!/usr/bin/env python3
"""生成 Windows 安装器品牌素材（可选开发工具，需要 Pillow）。

产物直接提交到 `packages/desktop/build/`（electron-builder 的 buildResources 目录）：
- icon.ico                   应用 / 安装器 / 卸载器图标（多尺寸）
- installerSidebar.bmp       安装向导左侧 164×314
- uninstallerSidebar.bmp     卸载向导左侧 164×314
- installerHeader.bmp        向导页右上 150×57

口径（Editorial Ink 2.5）：墨黑 / 暖纸 / 朱砂三色，品牌字用宋体系（simsun.ttc）
而不是黑体，不用渐变 / 高光 / 投影，避免和系统向导控件的观感打架。
对比度（sRGB，WCAG 2.1）：
  MUTE_ON_DARK  #9aa0a8 on #1a1a1a = 6.60:1
  MUTE_ON_LIGHT #6f6f6f on #ffffff = 5.02:1
  SEAL          #a63d2e on #f5f2ea = 5.64:1

改素材时重跑本脚本（改完记得重新出包）。
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "packages" / "desktop" / "build"

# 与 packages/web/src/lib/tokens.ts / packages/setup/renderer/styles.css 同一套取值
INK = "#1a1a1a"
PAPER = "#f5f2ea"
WHITE = "#ffffff"
SEAL = "#a63d2e"
MUTE_ON_DARK = "#9aa0a8"
MUTE_ON_LIGHT = "#6f6f6f"
HAIRLINE = "#3a3b40"

# 品牌字标走宋体系（报纸感），界面小字仍用黑体
FONT_SERIF = "C:/Windows/Fonts/simsun.ttc"
FONT_UI = "C:/Windows/Fonts/msyh.ttc"

SS = 4  # 超采样倍数：先画大图再缩小，圆角/文字边缘更干净


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def text_w(draw: ImageDraw.ImageDraw, text: str, f: ImageFont.FreeTypeFont) -> int:
    box = draw.textbbox((0, 0), text, font=f)
    return box[2] - box[0]


def seal_stamp(draw: ImageDraw.ImageDraw, x: int, y: int, side: int) -> None:
    """朱砂印章方块：实底 + 纸色宋体「和」，缩到小尺寸仍是一个干净的色块。"""
    draw.rectangle((x, y, x + side - 1, y + side - 1), fill=SEAL)
    f = font(FONT_SERIF, max(8, int(side * 0.66)))
    box = draw.textbbox((0, 0), "和", font=f)
    draw.text(
        (
            x + (side - (box[2] - box[0])) / 2 - box[0],
            y + (side - (box[3] - box[1])) / 2 - box[1],
        ),
        "和",
        font=f,
        fill=PAPER,
    )


def make_icon(size: int = 1024) -> Image.Image:
    big = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    radius = int(size * 0.22)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=INK)
    # 「和」占画布约 62%，视觉重心略上移（汉字字形下缘更重）；宋体字标是品牌口径
    f = font(FONT_SERIF, int(size * 0.62))
    box = d.textbbox((0, 0), "和", font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    d.text(((size - w) / 2 - box[0], (size - h) / 2 - box[1] - size * 0.015), "和", font=f, fill=PAPER)
    # 右下角一枚朱砂印：0.11 边长的直角方块，16px 尺寸下收缩成约 2px 的色点
    stamp = int(size * 0.11)
    margin = int(size * 0.135)
    d.rectangle((size - margin - stamp, size - margin - stamp, size - margin - 1, size - margin - 1), fill=SEAL)
    return big


def make_sidebar(uninstall: bool) -> Image.Image:
    w, h = 164 * SS, 314 * SS
    img = Image.new("RGB", (w, h), INK)
    d = ImageDraw.Draw(img)
    pad = 20 * SS

    f_brand = font(FONT_SERIF, 30 * SS)
    d.text((pad, 26 * SS), "和鸣", font=f_brand, fill=WHITE)

    f_small = font(FONT_UI, 8 * SS)
    d.text((pad + SS, 70 * SS), "H E M I N G", font=f_small, fill=MUTE_ON_DARK)

    if uninstall:
        lines = [("卸载后，你的本机数据", WHITE), ("与设置仍会保留。", WHITE)]
        y = 228 * SS
        for text, color in lines:
            d.text((pad, y), text, font=font(FONT_UI, 10 * SS), fill=color)
            y += 16 * SS
    else:
        d.text((pad, 236 * SS), "本机 AI 工作站", font=font(FONT_UI, 11 * SS), fill=WHITE)
        d.text((pad, 256 * SS), "数据留在设备上", font=font(FONT_UI, 9 * SS), fill=MUTE_ON_DARK)

    # 右下角朱砂印（印刷品式角标），与「和鸣」字标形成对角收口
    stamp = 18 * SS
    seal_stamp(d, (164 - 20) * SS - stamp, 262 * SS, stamp)

    # 底部细线收口（让出角标位置）
    d.line((pad, 292 * SS, (164 - 20) * SS - stamp - 6 * SS, 292 * SS), fill=HAIRLINE, width=max(1, SS))
    return img.resize((164, 314), Image.LANCZOS)


def make_header() -> Image.Image:
    # MUI 页头图固定 150×57，显示在右上；底色必须和向导页头的白色一致
    w, h = 150 * SS, 57 * SS
    img = Image.new("RGB", (w, h), WHITE)
    d = ImageDraw.Draw(img)
    f_brand = font(FONT_SERIF, 21 * SS)
    f_small = font(FONT_UI, 6 * SS)
    right = (150 - 8) * SS

    brand = "和鸣"
    bw = text_w(d, brand, f_brand)
    d.text((right - bw, 10 * SS), brand, font=f_brand, fill=INK)

    # 页头是白底：弱化文字必须用 MUTE_ON_LIGHT（5.02:1），旧的 #9a9b9f 只有 2.73:1
    small = "H E M I N G"
    sw = text_w(d, small, f_small)
    d.text((right - sw, 37 * SS), small, font=f_small, fill=MUTE_ON_LIGHT)

    return img.resize((150, 57), Image.LANCZOS)


def main() -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    icon = make_icon()
    icon.save(
        BUILD / "icon.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    make_sidebar(uninstall=False).save(BUILD / "installerSidebar.bmp")
    make_sidebar(uninstall=True).save(BUILD / "uninstallerSidebar.bmp")
    make_header().save(BUILD / "installerHeader.bmp")
    print("已生成：")
    for name in ("icon.ico", "installerSidebar.bmp", "uninstallerSidebar.bmp", "installerHeader.bmp"):
        p = BUILD / name
        print(f"  {p}  {p.stat().st_size} bytes")


if __name__ == "__main__":
    main()
