"""
单独生成高清手写「Heming」字样图片（数据与 packages/web/src/components/wordmarkGlyphs.ts 逐字节一致）：
1. assets/wordmark-heming-white-bg.png          (2400x900, 白底 #ffffff + 墨黑 #1a1a1a)
2. assets/wordmark-heming-dark-bg.png           (2400x900, 深色底 #16171a + 月白 #e8eaed)
3. assets/wordmark-heming-transparent-ink.png   (2400x900, 透明底 RGBA + 墨黑 #1a1a1a)
4. assets/wordmark-heming-transparent-light.png (2400x900, 透明底 RGBA + 月白 #e8eaed)
5. assets/wordmark-heming.svg                   (原生矢量 SVG)
"""
import os
import numpy as np
from PIL import Image
from generate_promo_poster import WORDMARK_PATHS, render_wordmark_alpha, compose_rgb

ROOT = os.path.join(os.path.dirname(__file__), "..")
ASSETS_DIR = os.path.join(ROOT, "assets")


def compose_rgba(alpha: np.ndarray, ink_rgb) -> Image.Image:
    h, w = alpha.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = ink_rgb[0]
    rgba[..., 1] = ink_rgb[1]
    rgba[..., 2] = ink_rgb[2]
    rgba[..., 3] = np.round(alpha * 255.0).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def main():
    W = 2400
    alpha = render_wordmark_alpha(W, stroke_vb=3.0)
    H = alpha.shape[0]  # 900

    # 1. 纯白底墨黑字
    im_white = compose_rgb(alpha, (255, 255, 255), (26, 26, 26))
    p_white = os.path.join(ASSETS_DIR, "wordmark-heming-white-bg.png")
    im_white.save(p_white, format="PNG", optimize=True)
    print(f"Saved: {p_white} ({W}x{H}, {os.path.getsize(p_white)/1024:.1f} KB)")

    # 2. 深色底月白字
    im_dark = compose_rgb(alpha, (22, 23, 26), (232, 234, 237))
    p_dark = os.path.join(ASSETS_DIR, "wordmark-heming-dark-bg.png")
    im_dark.save(p_dark, format="PNG", optimize=True)
    print(f"Saved: {p_dark} ({W}x{H}, {os.path.getsize(p_dark)/1024:.1f} KB)")

    # 3. 透明底墨黑字 (RGBA)
    im_trans_ink = compose_rgba(alpha, (26, 26, 26))
    p_trans_ink = os.path.join(ASSETS_DIR, "wordmark-heming-transparent-ink.png")
    im_trans_ink.save(p_trans_ink, format="PNG", optimize=True)
    print(f"Saved: {p_trans_ink} ({W}x{H}, {os.path.getsize(p_trans_ink)/1024:.1f} KB)")

    # 4. 透明底月白字 (RGBA)
    im_trans_light = compose_rgba(alpha, (232, 234, 237))
    p_trans_light = os.path.join(ASSETS_DIR, "wordmark-heming-transparent-light.png")
    im_trans_light.save(p_trans_light, format="PNG", optimize=True)
    print(f"Saved: {p_trans_light} ({W}x{H}, {os.path.getsize(p_trans_light)/1024:.1f} KB)")

    # 5. 原生矢量 SVG
    paths_xml = "\n  ".join([f'<path d="{d}" />' for d in WORDMARK_PATHS])
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 150" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  {paths_xml}
</svg>
'''
    p_svg = os.path.join(ASSETS_DIR, "wordmark-heming.svg")
    with open(p_svg, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"Saved: {p_svg} ({os.path.getsize(p_svg)} bytes)")


if __name__ == "__main__":
    main()
