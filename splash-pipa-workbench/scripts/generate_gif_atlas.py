"""
将用户提供的 30 帧真实动画 (assets/Gemini_Generated_Gif_6mhucy6mhucy6mhu.gif, 360x640, 3000ms)
通过 1.6x Lanczos 超分 (576x1024/帧) + 细线对比度增强 (UnsharpMask) + 去底提纯，
打包为单通道墨线密度精灵图集 (assets/pipa-anim-atlas.png, 6x5 网格 = 3456x5120)，
供 WebGL 屏幕空间导数锐化 (fwidth SDF) 与浅/深色主题 (--ink) 实时着色渲染。
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
GIF_PATH = os.path.join(ROOT, "assets", "Gemini_Generated_Gif_6mhucy6mhucy6mhu.gif")
OUT_ATLAS = os.path.join(ROOT, "assets", "pipa-anim-atlas.png")

COLS = 6
ROWS = 5
FW = 576   # 360 * 1.6
FH = 1024  # 640 * 1.6


def process_frame(frame_im: Image.Image) -> Image.Image:
    gray = frame_im.convert("L")
    # 1.6x Lanczos 超采样
    up = gray.resize((FW, FH), Image.Resampling.LANCZOS)
    # 极轻微抗锯齿平滑消除 360x640 像素阶梯，随后强力 UnsharpMask 恢复并强化细线（眼睫毛、琴弦、发丝）
    smooth = up.filter(ImageFilter.GaussianBlur(radius=0.48))
    sharp = smooth.filter(ImageFilter.UnsharpMask(radius=1.15, percent=215, threshold=1))

    arr = np.array(sharp, dtype=np.float32)
    # GIF 白底为 254；240 以上完全归零（透明），82 以下满墨色，保留所有细微线条
    white_cut = 240.0
    black_cut = 82.0
    t = np.clip((white_cut - arr) / (white_cut - black_cut), 0.0, 1.0)
    # 幂次曲线增强中间调细线对比度，并做 16 阶量化以显著降低无损 PNG 体积
    ink = np.power(t, 0.78)
    ink_q = (np.round(ink * 15.0) * 17.0).astype(np.uint8)
    return Image.fromarray(ink_q, mode="L")


def main():
    im = Image.open(GIF_PATH)
    n = getattr(im, "n_frames", 1)
    assert n == 30, f"期望 30 帧 GIF，实际 {n} 帧"

    atlas = Image.new("L", (FW * COLS, FH * ROWS), 0)
    for i in range(n):
        im.seek(i)
        cell = process_frame(im)
        c = i % COLS
        r = i // COLS
        atlas.paste(cell, (c * FW, r * FH))

    atlas.save(OUT_ATLAS, format="PNG", optimize=True)
    size_kb = os.path.getsize(OUT_ATLAS) / 1024
    print(f"Generated 30-frame super-res ink atlas: {OUT_ATLAS} ({FW*COLS}x{FH*ROWS}, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
