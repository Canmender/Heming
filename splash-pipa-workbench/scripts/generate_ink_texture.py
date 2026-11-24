"""
从原始高清线稿 (assets/source-pipa.jpg, 765x1024) 提取 1.6x 超采样 (1224x1638)、
去底噪、底部裙摆柔和收笔渐隐的单通道静态墨线密度纹理 (assets/pipa-girl-ink.png)，
用于开屏动画左侧静止的高清琵琶少女渲染（WebGL fwidth SDF 锐化 + 浅/深色 --ink 主题自适应）。
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets", "source-pipa.jpg")
OUT_PNG = os.path.join(ROOT, "assets", "pipa-girl-ink.png")


def main():
    im = Image.open(SRC).convert("L")
    w, h = im.size
    up_w, up_h = int(w * 1.6), int(h * 1.6)
    im_up = im.resize((up_w, up_h), Image.Resampling.LANCZOS)
    im_sharp = im_up.filter(ImageFilter.UnsharpMask(radius=1.2, percent=165, threshold=2))

    lum = np.array(im_sharp, dtype=np.float32)
    white_cut = 236.0
    black_cut = 46.0
    t = np.clip((white_cut - lum) / (white_cut - black_cut), 0.0, 1.0)
    alpha = np.power(t, 0.84)

    # 底部裙摆柔和渐隐收笔（对齐参考图效果）
    fade_start = int(up_h * 0.925)
    ramp = np.linspace(1.0, 0.0, up_h - fade_start, dtype=np.float32)
    alpha[fade_start:, :] *= np.power(ramp, 1.25)[:, None]

    alpha_u8 = np.round(alpha * 255.0).astype(np.uint8)
    Image.fromarray(alpha_u8, mode="L").save(OUT_PNG, format="PNG", optimize=True)
    size_kb = os.path.getsize(OUT_PNG) / 1024
    print(f"Generated static crisp ink texture: {OUT_PNG} ({up_w}x{up_h}, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
