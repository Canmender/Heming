"""
将用户提供的 16:9 横版开屏动图 (gif/Gemini_Generated_Gif_19wmb019wmb019wm.gif, 640x360, 30帧)
自动剔除第 0 帧（AI 生成首帧闪现完整字样的参考帧），提取第 1~29 帧（共 29 帧，2900ms），
进行 1.5x Lanczos 超分 (960x540/帧) + 细线对比度强化 (UnsharpMask) + 去白底噪点，
打包为 5x6 单通道墨线密度精灵图集 (assets/splash-gif-atlas.png, 4800x3240)，
供 WebGL fwidth SDF 锐化与浅/深色主题 (--ink) 实时着色渲染。
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
GIF_PATH = os.path.join(ROOT, "gif", "Gemini_Generated_Gif_19wmb019wmb019wm.gif")
OUT_ATLAS = os.path.join(ROOT, "assets", "splash-gif-atlas.png")

COLS = 5
ROWS = 6
FW = 960   # 640 * 1.5
FH = 540   # 360 * 1.5


def process_frame(frame_im: Image.Image) -> Image.Image:
    gray = frame_im.convert("L")
    up = gray.resize((FW, FH), Image.Resampling.LANCZOS)
    smooth = up.filter(ImageFilter.GaussianBlur(radius=0.45))
    sharp = smooth.filter(ImageFilter.UnsharpMask(radius=1.15, percent=215, threshold=1))

    arr = np.array(sharp, dtype=np.float32)
    # 240 以上白底归零（全透明），80 以下满墨色，保留所有细微发丝与飞白笔触
    white_cut = 240.0
    black_cut = 80.0
    t = np.clip((white_cut - arr) / (white_cut - black_cut), 0.0, 1.0)
    ink = np.power(t, 0.78)
    ink_q = (np.round(ink * 15.0) * 17.0).astype(np.uint8)
    return Image.fromarray(ink_q, mode="L")


def main():
    im = Image.open(GIF_PATH)
    n = getattr(im, "n_frames", 1)
    assert n >= 2, f"GIF 帧数不足: {n}"

    # 跳过 Frame 0（完成态闪屏帧），取 Frame 1..n-1 共 29 帧
    valid_indices = list(range(1, n))
    atlas = Image.new("L", (FW * COLS, FH * ROWS), 0)

    for slot, frame_idx in enumerate(valid_indices):
        im.seek(frame_idx)
        cell = process_frame(im)
        c = slot % COLS
        r = slot // COLS
        atlas.paste(cell, (c * FW, r * FH))

    atlas.save(OUT_ATLAS, format="PNG", optimize=True)
    size_kb = os.path.getsize(OUT_ATLAS) / 1024
    print(f"Generated 29-frame 16:9 ink atlas: {OUT_ATLAS} ({FW*COLS}x{FH*ROWS}, {size_kb:.1f} KB)")

    tmp_dir = os.path.join(ROOT, "assets", "_tmp_gif_check")
    if os.path.isdir(tmp_dir):
        shutil.rmtree(tmp_dir)


if __name__ == "__main__":
    main()
