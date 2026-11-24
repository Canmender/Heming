"""
生成「和鸣 · Heming」高清宣传图（上方琵琶少女 + 下方 Heming 手写字样）。
针对 16:9 横版宣传图 (promo-heming-banner-16x9.png)：
大幅放大 Heming 手写字样，并与前景琵琶少女形成前后景遮挡与空间透视层次效果。
"""
import os
import re
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC_IMG = os.path.join(ROOT, "assets", "source-pipa.jpg")
ASSETS_DIR = os.path.join(ROOT, "assets")

WORDMARK_PATHS = [
    "M 55 23 C 53 47, 48 75, 44 99",
    "M 109 23 C 107 47, 102 75, 98 99",
    "M 49 65 C 63 62, 85 60, 101 59",
    "M 165 92 C 161 96, 149 99, 137 97 C 126 95, 121 88, 122 80 C 123 70, 133 63, 147 62 C 159 61, 167 67, 168 73 C 169 76, 169 77, 169 79 C 155 80, 139 80, 124 81",
    "M 187 101 L 187 73 C 187 63, 192 59, 197 59 C 202 59, 207 63, 207 73 L 207 101 L 207 73 C 207 63, 212 59, 217 59 C 222 59, 227 63, 227 73 L 227 101 L 227 73 C 227 63, 232 59, 237 59 C 242 59, 247 63, 247 73 L 247 101",
    "M 269 65 C 268 77, 267 89, 266 101",
    "M 269 49 L 269 53",
    "M 287 101 L 287 73 C 287 63, 292 59, 297 59 C 302 59, 307 63, 307 73 L 307 101",
    "M 327 65 C 335 55, 353 57, 354 71 C 355 85, 343 95, 331 93 C 322 91, 320 83, 324 77",
    "M 354 71 C 356 89, 356 107, 351 119 C 345 131, 329 129, 331 117 C 333 107, 345 105, 353 111",
]


def sample_svg_path(d_str: str, samples_per_seg: int = 150) -> np.ndarray:
    tokens = re.findall(r"[MLC]|[-+]?\d*\.?\d+", d_str)
    i = 0
    curr = np.array([0.0, 0.0])
    pts = []
    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == "M":
            curr = np.array([float(tokens[i]), float(tokens[i + 1])])
            i += 2
            pts.append(curr.copy())
        elif cmd == "L":
            nxt = np.array([float(tokens[i]), float(tokens[i + 1])])
            i += 2
            t = np.linspace(0.0, 1.0, samples_per_seg)[:, None]
            seg = (1.0 - t) * curr + t * nxt
            pts.extend(seg)
            curr = nxt
        elif cmd == "C":
            p1 = np.array([float(tokens[i]), float(tokens[i + 1])])
            p2 = np.array([float(tokens[i + 2]), float(tokens[i + 3])])
            p3 = np.array([float(tokens[i + 4]), float(tokens[i + 5])])
            i += 6
            t = np.linspace(0.0, 1.0, samples_per_seg)[:, None]
            u = 1.0 - t
            seg = (u**3) * curr + 3 * (u**2) * t * p1 + 3 * u * (t**2) * p2 + (t**3) * p3
            pts.extend(seg)
            curr = p3
    return np.array(pts, dtype=np.float32)


def render_wordmark_alpha(target_w: int, stroke_vb: float = 3.0) -> np.ndarray:
    scale = target_w / 400.0
    target_h = int(round(150.0 * scale))
    all_pts = np.vstack([sample_svg_path(d, samples_per_seg=140) for d in WORDMARK_PATHS]) * scale

    yy, xx = np.mgrid[0:target_h, 0:target_w].astype(np.float32)
    min_d2 = np.full((target_h, target_w), 1e12, dtype=np.float32)
    pad = stroke_vb * scale + 5.0

    chunk = 120
    for start in range(0, len(all_pts), chunk):
        sub = all_pts[start : start + chunk]
        x0 = max(0, int(np.floor(sub[:, 0].min() - pad)))
        x1 = min(target_w, int(np.ceil(sub[:, 0].max() + pad)) + 1)
        y0 = max(0, int(np.floor(sub[:, 1].min() - pad)))
        y1 = min(target_h, int(np.ceil(sub[:, 1].max() + pad)) + 1)
        if x1 <= x0 or y1 <= y0:
            continue
        dx = xx[y0:y1, x0:x1, None] - sub[None, None, :, 0]
        dy = yy[y0:y1, x0:x1, None] - sub[None, None, :, 1]
        d2 = np.min(dx * dx + dy * dy, axis=2)
        min_d2[y0:y1, x0:x1] = np.minimum(min_d2[y0:y1, x0:x1], d2)

    dist = np.sqrt(min_d2)
    half_r = (stroke_vb * scale) * 0.5
    alpha = np.clip((half_r + 0.65 - dist) / 1.3, 0.0, 1.0)
    return alpha


def load_character_alpha_and_silhouette(target_h: int, fade_bottom_ratio: float = 0.075):
    """
    返回：
    - char_alpha: [0..1] 人物超清墨线矩阵
    - sil_mask:   [0..1] 人物实体剪影遮罩（用于遮挡后方巨大 Heming 字样，形成前后景透视关系）
    - line_halo:  [0..1] 前景墨线周围的留白呼吸光晕（使前景线条干净利落地切开后方大字）
    """
    im = Image.open(SRC_IMG).convert("L")
    arr0 = np.array(im)
    h0, w0 = arr0.shape

    # 1. 在原图分辨率上通过外部漫水填充提取精确人物实体剪影
    pad = np.pad(arr0, 1, mode="edge")
    dilated_dark = np.minimum.reduce([
        pad[0:-2, 0:-2], pad[0:-2, 1:-1], pad[0:-2, 2:],
        pad[1:-1, 0:-2], pad[1:-1, 1:-1], pad[1:-1, 2:],
        pad[2:,   0:-2], pad[2:,   1:-1], pad[2:,   2:],
    ])
    barrier = dilated_dark < 215
    ext = np.zeros((h0, w0), dtype=bool)
    q = deque()
    for x in range(w0):
        if not barrier[0, x]:
            ext[0, x] = True
            q.append((0, x))
    for y in range(h0):
        if not barrier[y, 0] and not ext[y, 0]:
            ext[y, 0] = True
            q.append((y, 0))
        if not barrier[y, w0 - 1] and not ext[y, w0 - 1]:
            ext[y, w0 - 1] = True
            q.append((y, w0 - 1))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h0 and 0 <= nx < w0 and not ext[ny, nx] and not barrier[ny, nx]:
                ext[ny, nx] = True
                q.append((ny, nx))
    sil0 = (~ext).astype(np.uint8) * 255

    target_w = int(round(w0 * (target_h / h0)))

    # 2. 超分锐化墨线
    im_up = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    im_sharp = im_up.filter(ImageFilter.UnsharpMask(radius=1.35, percent=170, threshold=2))
    lum = np.array(im_sharp, dtype=np.float32)

    white_cut = 236.0
    black_cut = 46.0
    t = np.clip((white_cut - lum) / (white_cut - black_cut), 0.0, 1.0)
    alpha = np.power(t, 0.84)

    # 3. 缩放实体剪影并外扩留白呼吸边
    sil_im = Image.fromarray(sil0, mode="L").resize((target_w, target_h), Image.Resampling.BILINEAR)
    sil_dilated = sil_im.filter(ImageFilter.MaxFilter(size=9)).filter(ImageFilter.GaussianBlur(radius=3.5))
    sil_mask = np.array(sil_dilated, dtype=np.float32) / 255.0

    # 4. 前景墨线呼吸光晕（仅针对真实深色墨线 alpha > 0.35 外扩 5px 留白，绝不放大白底噪点）
    core_u8 = ((alpha > 0.35).astype(np.uint8)) * 255
    halo_im = (
        Image.fromarray(core_u8, mode="L")
        .filter(ImageFilter.MaxFilter(size=11))
        .filter(ImageFilter.GaussianBlur(radius=2.0))
    )
    line_halo = np.clip(np.array(halo_im, dtype=np.float32) / 255.0 * 1.15, 0.0, 1.0)

    # 5. 底部裙摆收笔渐隐与透视遮挡权重
    if fade_bottom_ratio > 0:
        fade_start = int(target_h * (1.0 - fade_bottom_ratio))
        ramp = np.linspace(1.0, 0.0, target_h - fade_start, dtype=np.float32)
        ramp_col = np.power(ramp, 1.15)[:, None]
        alpha[fade_start:, :] *= ramp_col
        line_halo[fade_start:, :] *= ramp_col
        # 上半身与左右封闭广袖 (y < 0.72) 保持强遮挡；下半截开放裙摆区域 (y > 0.72) 渐变为轻柔景深遮罩 (0.32 -> 0)，
        # 让 e / m 的完整字形在裙褶后方清晰可辨，同时由每根裙褶线条的 line_halo 留白切开大字，形成真实前后穿插透视！
        sil_fade_start = int(target_h * 0.58)
        sil_ramp = np.linspace(1.0, 0.0, target_h - sil_fade_start, dtype=np.float32)[:, None]
        sil_mask[sil_fade_start:, :] *= np.power(sil_ramp, 1.8) * 0.45

    return alpha, sil_mask, line_halo


def add_subtle_ripple_rings(canvas_alpha: np.ndarray, cx: float, cy: float, radii, stroke_px: float = 1.6):
    h, w = canvas_alpha.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    ring_alpha = np.zeros_like(canvas_alpha)
    for idx, rad in enumerate(radii):
        d = np.abs(r - rad)
        a = np.clip((stroke_px * 0.5 + 0.7 - d) / 1.4, 0.0, 1.0)
        opacity = 0.14 * (0.72**idx)
        ring_alpha = np.maximum(ring_alpha, a * opacity)
    return np.clip(canvas_alpha + ring_alpha * (1.0 - canvas_alpha), 0.0, 1.0)


def compose_rgb(alpha: np.ndarray, bg_rgb, ink_rgb, paper_grain: float = 0.0) -> Image.Image:
    h, w = alpha.shape
    bg = np.ones((h, w, 3), dtype=np.float32) * np.array(bg_rgb, dtype=np.float32)[None, None, :]
    if paper_grain > 0:
        rng = np.random.default_rng(42)
        noise = rng.normal(0.0, paper_grain, size=(h, w, 1)).astype(np.float32)
        bg = np.clip(bg + noise, 0, 255)
    ink = np.array(ink_rgb, dtype=np.float32)[None, None, :]
    a = alpha[:, :, None]
    out = np.round(bg * (1.0 - a) + ink * a).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def build_vertical_posters():
    W, H = 1600, 2300
    char_h = 1480
    char_alpha, _, _ = load_character_alpha_and_silhouette(char_h, fade_bottom_ratio=0.075)
    char_w = char_alpha.shape[1]

    wm_w = 960
    wm_alpha = render_wordmark_alpha(wm_w, stroke_vb=3.0)
    wm_h = wm_alpha.shape[0]

    base_alpha = np.zeros((H, W), dtype=np.float32)

    char_x = (W - char_w) // 2
    char_y = 85
    base_alpha[char_y : char_y + char_h, char_x : char_x + char_w] = np.maximum(
        base_alpha[char_y : char_y + char_h, char_x : char_x + char_w], char_alpha
    )

    wm_x = (W - wm_w) // 2
    wm_y = char_y + char_h + 40
    base_alpha[wm_y : wm_y + wm_h, wm_x : wm_x + wm_w] = np.maximum(
        base_alpha[wm_y : wm_y + wm_h, wm_x : wm_x + wm_w], wm_alpha
    )

    pluck_cx = char_x + (385.0 / 765.0) * char_w
    pluck_cy = char_y + (588.0 / 1024.0) * char_h
    ripple_alpha = add_subtle_ripple_rings(base_alpha, pluck_cx, pluck_cy, [140, 270, 420, 590], stroke_px=1.8)

    im_light = compose_rgb(base_alpha, (255, 255, 255), (26, 26, 26))
    p_light = os.path.join(ASSETS_DIR, "promo-heming-light.png")
    im_light.save(p_light, format="PNG", optimize=True)
    print(f"Saved: {p_light} ({W}x{H}, {os.path.getsize(p_light)/1024:.1f} KB)")

    im_xuan = compose_rgb(ripple_alpha, (250, 247, 242), (28, 27, 26), paper_grain=1.4)
    p_xuan = os.path.join(ASSETS_DIR, "promo-heming-xuan.png")
    im_xuan.save(p_xuan, format="PNG", optimize=True)
    print(f"Saved: {p_xuan} ({W}x{H}, {os.path.getsize(p_xuan)/1024:.1f} KB)")

    im_dark = compose_rgb(ripple_alpha, (22, 23, 26), (232, 234, 237))
    p_dark = os.path.join(ASSETS_DIR, "promo-heming-dark.png")
    im_dark.save(p_dark, format="PNG", optimize=True)
    print(f"Saved: {p_dark} ({W}x{H}, {os.path.getsize(p_dark)/1024:.1f} KB)")


def build_landscape_banner():
    """
    16:9 横版宣传图 (2400x1350)：
    巨幅 Heming 手写字样置于中后景，前景琵琶少女的广袖与裙摆自然遮挡字样上半部，
    形成强烈的前后景深透视感。
    """
    W, H = 2400, 1350
    char_h = 1045
    char_alpha, sil_mask, line_halo = load_character_alpha_and_silhouette(char_h, fade_bottom_ratio=0.055)
    char_w = char_alpha.shape[1]

    # 巨幅 Heming 字样（宽度 1920px，左右延伸出人物裙摆与广袖两侧）
    wm_w = 1920
    wm_alpha = render_wordmark_alpha(wm_w, stroke_vb=2.7)
    wm_h = wm_alpha.shape[0]

    base_alpha = np.zeros((H, W), dtype=np.float32)

    # 1. 先绘制中后景的巨幅 Heming 字样（上移至与人物下摆/广袖重叠区域）
    wm_x = (W - wm_w) // 2
    wm_y = 648
    y1_wm = min(H, wm_y + wm_h)
    base_alpha[wm_y:y1_wm, wm_x : wm_x + wm_w] = wm_alpha[: y1_wm - wm_y, :]

    # 2. 前景人物实体 100% 干净遮挡后方字样（无灰印残留），外加前景线条呼吸边
    char_x = (W - char_w) // 2
    char_y = 28
    region = base_alpha[char_y : char_y + char_h, char_x : char_x + char_w]
    occlusion = np.clip(np.maximum(sil_mask, line_halo), 0.0, 1.0)
    region *= 1.0 - occlusion

    # 3. 叠加上层前景琵琶少女超清墨线
    base_alpha[char_y : char_y + char_h, char_x : char_x + char_w] = np.maximum(region, char_alpha)

    # 4. 拨弦点同心声波微澜
    pluck_cx = char_x + (385.0 / 765.0) * char_w
    pluck_cy = char_y + (588.0 / 1024.0) * char_h
    ripple_alpha = add_subtle_ripple_rings(base_alpha, pluck_cx, pluck_cy, [125, 250, 400, 580, 790], stroke_px=1.7)

    im_banner = compose_rgb(ripple_alpha, (255, 255, 255), (26, 26, 26))
    p_banner = os.path.join(ASSETS_DIR, "promo-heming-banner-16x9.png")
    im_banner.save(p_banner, format="PNG", optimize=True)
    print(f"Saved: {p_banner} ({W}x{H}, {os.path.getsize(p_banner)/1024:.1f} KB)")

    im_banner_dark = compose_rgb(ripple_alpha, (22, 23, 26), (232, 234, 237))
    p_banner_dark = os.path.join(ASSETS_DIR, "promo-heming-banner-16x9-dark.png")
    im_banner_dark.save(p_banner_dark, format="PNG", optimize=True)
    print(f"Saved: {p_banner_dark} ({W}x{H}, {os.path.getsize(p_banner_dark)/1024:.1f} KB)")


if __name__ == "__main__":
    build_vertical_posters()
    build_landscape_banner()
