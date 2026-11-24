"""
生成「Heming」手写字样与 16:9 横版宣传图的两个对比版本（外加一个细+淡结合版）：
- 版本 A (lighter)：淡一档墨色（#5c6068 淡墨灰），视觉更轻盈柔和、不抢前景人物
- 版本 B (thinner)：细一档笔触（stroke_vb 从 2.8 收细至 1.3，与人物衣纹线条粗细协调）
- 版本 C (thin-light)：细笔触 (1.45) + 微淡墨色 (#464950) 结合版
同时输出对应的「独立手写文字图片」与「16:9 横版透视宣传图」。
"""
import os
import numpy as np
from PIL import Image
from generate_promo_poster import (
    ASSETS_DIR,
    render_wordmark_alpha,
    load_character_alpha_and_silhouette,
    add_subtle_ripple_rings,
    compose_rgb,
)
from generate_wordmark_standalone import compose_rgba


def build_standalone_variants():
    W = 2400

    # 版本 A：淡一档墨色 (stroke_vb=2.6, 淡墨色 #5c6068)
    alpha_a = render_wordmark_alpha(W, stroke_vb=2.6)
    im_a_white = compose_rgb(alpha_a, (255, 255, 255), (92, 96, 104))
    p_a_white = os.path.join(ASSETS_DIR, "wordmark-heming-A-lighter.png")
    im_a_white.save(p_a_white, format="PNG", optimize=True)

    im_a_trans = compose_rgba(alpha_a * 0.62, (26, 26, 26))
    p_a_trans = os.path.join(ASSETS_DIR, "wordmark-heming-A-lighter-transparent.png")
    im_a_trans.save(p_a_trans, format="PNG", optimize=True)
    print(f"Saved Standalone Version A (Lighter): {p_a_white}")

    # 版本 B：细一档笔触 (stroke_vb=1.25, 原墨色 #1a1a1a)
    alpha_b = render_wordmark_alpha(W, stroke_vb=1.25)
    im_b_white = compose_rgb(alpha_b, (255, 255, 255), (26, 26, 26))
    p_b_white = os.path.join(ASSETS_DIR, "wordmark-heming-B-thinner.png")
    im_b_white.save(p_b_white, format="PNG", optimize=True)

    im_b_trans = compose_rgba(alpha_b, (26, 26, 26))
    p_b_trans = os.path.join(ASSETS_DIR, "wordmark-heming-B-thinner-transparent.png")
    im_b_trans.save(p_b_trans, format="PNG", optimize=True)
    print(f"Saved Standalone Version B (Thinner): {p_b_white}")


def build_banner_variants():
    W, H = 2400, 1350
    char_h = 1045
    char_alpha, sil_mask, line_halo = load_character_alpha_and_silhouette(char_h, fade_bottom_ratio=0.055)
    char_w = char_alpha.shape[1]
    char_x = (W - char_w) // 2
    char_y = 28
    occlusion = np.clip(np.maximum(sil_mask, line_halo), 0.0, 1.0)

    wm_w = 1920
    wm_x = (W - wm_w) // 2
    wm_y = 648

    pluck_cx = char_x + (385.0 / 765.0) * char_w
    pluck_cy = char_y + (588.0 / 1024.0) * char_h

    configs = [
        # (文件名后缀, stroke_vb, 字样墨色浓度倍率)
        ("A-lighter", 2.5, 0.56),
        ("B-thinner", 1.25, 0.92),
        ("C-thin-and-light", 1.4, 0.62),
    ]

    for tag, stroke_vb, wm_opacity in configs:
        wm_alpha = render_wordmark_alpha(wm_w, stroke_vb=stroke_vb) * wm_opacity
        wm_h = wm_alpha.shape[0]
        y1_wm = min(H, wm_y + wm_h)

        canvas_alpha = np.zeros((H, W), dtype=np.float32)
        canvas_alpha[wm_y:y1_wm, wm_x : wm_x + wm_w] = wm_alpha[: y1_wm - wm_y, :]

        region = canvas_alpha[char_y : char_y + char_h, char_x : char_x + char_w]
        region *= 1.0 - occlusion
        canvas_alpha[char_y : char_y + char_h, char_x : char_x + char_w] = np.maximum(region, char_alpha)

        final_alpha = add_subtle_ripple_rings(canvas_alpha, pluck_cx, pluck_cy, [125, 250, 400, 580, 790], stroke_px=1.6)
        im_out = compose_rgb(final_alpha, (255, 255, 255), (26, 26, 26))
        out_path = os.path.join(ASSETS_DIR, f"promo-heming-banner-16x9-{tag}.png")
        im_out.save(out_path, format="PNG", optimize=True)
        print(f"Saved Banner ({tag}): {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


if __name__ == "__main__":
    build_standalone_variants()
    build_banner_variants()
