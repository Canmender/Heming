"""
将生成的「和鸣」行草书法原图提纯去底、超分锐化，生成：
1. 独立「和鸣」草书图片：
   - assets/calligraphy-heming-cn-white-bg.png          (2400x1344 白底浓墨)
   - assets/calligraphy-heming-cn-lighter-bg.png        (2400x1344 白底淡墨)
   - assets/calligraphy-heming-cn-dark-bg.png           (2400x1344 深色底月白)
   - assets/calligraphy-heming-cn-transparent-ink.png   (2400x1344 透明底浓墨 RGBA)
   - assets/calligraphy-heming-cn-transparent-light.png (2400x1344 透明底月白 RGBA)
2. 琵琶少女 + 「和鸣」草书宣传图：
   - assets/promo-heming-cn-vertical.png                (1600x2300 竖版宣传图)
   - assets/promo-heming-cn-banner-16x9.png             (2400x1350 横版透视穿插宣传图)
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageFilter
from generate_promo_poster import (
    ASSETS_DIR,
    load_character_alpha_and_silhouette,
    add_subtle_ripple_rings,
    compose_rgb,
)
from generate_wordmark_standalone import compose_rgba

SRC_CALLIGRAPHY = r"C:\Users\ADMIN\.gemini\antigravity\brain\e99a0c30-3a37-4887-af9f-82bd4302b28b\he_ming_calligraphy_final_1795441442518.jpg"


def extract_calligraphy_alpha(target_w: int = 2400) -> np.ndarray:
    im = Image.open(SRC_CALLIGRAPHY).convert("L")
    w0, h0 = im.size
    target_h = int(round(h0 * (target_w / w0)))
    im_up = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    im_sharp = im_up.filter(ImageFilter.UnsharpMask(radius=1.1, percent=150, threshold=2))
    lum = np.array(im_sharp, dtype=np.float32)

    # 滤除白底，完整保留毛笔飞白与枯笔层次
    white_cut = 238.0
    black_cut = 35.0
    t = np.clip((white_cut - lum) / (white_cut - black_cut), 0.0, 1.0)
    alpha = np.power(t, 0.88)
    return alpha


def crop_tight_alpha(alpha: np.ndarray, pad: int = 40) -> np.ndarray:
    ys, xs = np.where(alpha > 0.05)
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(alpha.shape[0], int(ys.max()) + pad)
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(alpha.shape[1], int(xs.max()) + pad)
    return alpha[y0:y1, x0:x1]


def main():
    # 备份原始书法图至 assets
    shutil.copyfile(SRC_CALLIGRAPHY, os.path.join(ASSETS_DIR, "source-calligraphy-heming-cn.jpg"))

    alpha_full = extract_calligraphy_alpha(2400)

    # 1. 独立草书图片（5 种常用格式）
    p_white = os.path.join(ASSETS_DIR, "calligraphy-heming-cn-white-bg.png")
    compose_rgb(alpha_full, (255, 255, 255), (26, 26, 26)).save(p_white, format="PNG", optimize=True)

    p_lighter = os.path.join(ASSETS_DIR, "calligraphy-heming-cn-lighter-bg.png")
    compose_rgb(alpha_full * 0.65, (255, 255, 255), (26, 26, 26)).save(p_lighter, format="PNG", optimize=True)

    p_dark = os.path.join(ASSETS_DIR, "calligraphy-heming-cn-dark-bg.png")
    compose_rgb(alpha_full, (22, 23, 26), (232, 234, 237)).save(p_dark, format="PNG", optimize=True)

    p_trans_ink = os.path.join(ASSETS_DIR, "calligraphy-heming-cn-transparent-ink.png")
    compose_rgba(alpha_full, (26, 26, 26)).save(p_trans_ink, format="PNG", optimize=True)

    p_trans_light = os.path.join(ASSETS_DIR, "calligraphy-heming-cn-transparent-light.png")
    compose_rgba(alpha_full, (232, 234, 237)).save(p_trans_light, format="PNG", optimize=True)
    print("Saved 5 standalone Chinese cursive calligraphy images.")

    # 裁剪紧凑字形用于海报合成
    tight = crop_tight_alpha(alpha_full, pad=10)
    th0, tw0 = tight.shape
    tight_im = Image.fromarray(np.round(tight * 255.0).astype(np.uint8), mode="L")

    # 2. 竖版宣传图 (1600x2300)：上方琵琶女子 + 下方「和鸣」草书
    VW, VH = 1600, 2300
    char_h = 1480
    char_alpha, _, _ = load_character_alpha_and_silhouette(char_h, fade_bottom_ratio=0.075)
    char_w = char_alpha.shape[1]

    cn_w = 780
    cn_h = int(round(th0 * (cn_w / tw0)))
    cn_alpha = np.array(tight_im.resize((cn_w, cn_h), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0

    v_canvas = np.zeros((VH, VW), dtype=np.float32)
    cx = (VW - char_w) // 2
    cy = 85
    v_canvas[cy : cy + char_h, cx : cx + char_w] = char_alpha

    wx = (VW - cn_w) // 2
    wy = cy + char_h + 35
    v_canvas[wy : wy + cn_h, wx : wx + cn_w] = np.maximum(v_canvas[wy : wy + cn_h, wx : wx + cn_w], cn_alpha)

    p_vert = os.path.join(ASSETS_DIR, "promo-heming-cn-vertical.png")
    compose_rgb(v_canvas, (255, 255, 255), (26, 26, 26)).save(p_vert, format="PNG", optimize=True)
    print(f"Saved vertical CN promo: {p_vert}")

    # 3. 横版 16:9 透视穿插宣传图 (2400x1350)
    BW, BH = 2400, 1350
    b_char_h = 1045
    b_char_alpha, sil_mask, line_halo = load_character_alpha_and_silhouette(b_char_h, fade_bottom_ratio=0.055)
    b_char_w = b_char_alpha.shape[1]
    b_cx = (BW - b_char_w) // 2
    b_cy = 28

    b_cn_w = 1360
    b_cn_h = int(round(th0 * (b_cn_w / tw0)))
    b_cn_alpha = (
        np.array(tight_im.resize((b_cn_w, b_cn_h), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0 * 0.68
    )

    b_canvas = np.zeros((BH, BW), dtype=np.float32)
    b_wx = (BW - b_cn_w) // 2
    b_wy = 625
    y1 = min(BH, b_wy + b_cn_h)
    b_canvas[b_wy:y1, b_wx : b_wx + b_cn_w] = b_cn_alpha[: y1 - b_wy, :]

    occlusion = np.clip(np.maximum(sil_mask, line_halo), 0.0, 1.0)
    region = b_canvas[b_cy : b_cy + b_char_h, b_cx : b_cx + b_char_w]
    region *= 1.0 - occlusion
    b_canvas[b_cy : b_cy + b_char_h, b_cx : b_cx + b_char_w] = np.maximum(region, b_char_alpha)

    pluck_cx = b_cx + (385.0 / 765.0) * b_char_w
    pluck_cy = b_cy + (588.0 / 1024.0) * b_char_h
    b_final = add_subtle_ripple_rings(b_canvas, pluck_cx, pluck_cy, [125, 250, 400, 580, 790], stroke_px=1.6)

    p_banner = os.path.join(ASSETS_DIR, "promo-heming-cn-banner-16x9.png")
    compose_rgb(b_final, (255, 255, 255), (26, 26, 26)).save(p_banner, format="PNG", optimize=True)
    print(f"Saved 16:9 CN banner: {p_banner}")


if __name__ == "__main__":
    main()
