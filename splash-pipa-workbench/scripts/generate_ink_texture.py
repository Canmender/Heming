"""
从原始线稿提取高锐度、去底噪的单通道墨线密度纹理 (assets/pipa-girl-ink.png)，
供 Live2D 风格 WebGL ArtMesh 网格变形、屏幕空间导数锐化 (fwidth SDF) 与微风物理引擎使用。
同时智能擦除下音板孤立琴弦像素（保留手指轮廓），由动态矢量琴弦接管，消除拨弦震动时的静态重影。
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets", "source-pipa.jpg")
OUT_PNG = os.path.join(ROOT, "assets", "pipa-girl-ink.png")

STRINGS = [
    (381.0, 366.0),
    (392.2, 377.0),
    (402.2, 387.0),
    (412.0, 396.5),
]


def erase_isolated_lower_strings(arr: np.ndarray) -> np.ndarray:
    """仅擦除下音板 (y∈[534, 624]) 两侧均为白底的孤立琴弦像素，绝不伤及右手手指线条。"""
    out = arr.copy()
    y0, y1 = 534, 624
    for y in range(y0, y1 + 1):
        t = (y - 530.0) / (632.0 - 530.0)
        for x_start, x_end in STRINGS:
            cx = int(round(x_start + (x_end - x_start) * t))
            if out[y, cx - 4] > 205 and out[y, cx + 4] > 205:
                out[y, cx - 2 : cx + 3] = 255
    return out


def main():
    im = Image.open(SRC).convert("L")
    clean_arr = erase_isolated_lower_strings(np.array(im))
    im_clean = Image.fromarray(clean_arr, mode="L")

    w, h = im_clean.size
    up_w, up_h = int(w * 1.6), int(h * 1.6)
    im_up = im_clean.resize((up_w, up_h), Image.Resampling.LANCZOS)
    im_sharp = im_up.filter(ImageFilter.UnsharpMask(radius=1.2, percent=155, threshold=2))

    lum = np.array(im_sharp, dtype=np.float32)
    white_cut = 236.0
    black_cut = 45.0
    t = np.clip((white_cut - lum) / (white_cut - black_cut), 0.0, 1.0)
    alpha_u8 = np.round(np.power(t, 0.85) * 255.0).astype(np.uint8)

    Image.fromarray(alpha_u8, mode="L").save(OUT_PNG, format="PNG", optimize=True)
    size_kb = os.path.getsize(OUT_PNG) / 1024
    print(f"Generated crisp ink texture: {OUT_PNG} ({up_w}x{up_h}, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
