"""
从用户提供的开屏排版图 (assets/source-layout-ref.jpg) 右侧提取手写速写体「Heming」，
进行 2.5x 超分锐化提纯，并为每个墨迹像素精确计算「一笔一划」书写时间戳 T(x,y) ∈ [1..255]，
输出双通道纹理 assets/heming-sketch-write-map.png：
- R 通道：超清墨线密度 (0..255)
- G 通道：笔画书写揭示时刻 (1..255，按 H(左竖->右竖->横) -> e -> m -> i(竖->点) -> n -> g(碗->下撇->回环长尾) 顺序)
"""
import math
import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
REF_IMG = os.path.join(ROOT, "assets", "source-layout-ref.jpg")
OUT_MAP = os.path.join(ROOT, "assets", "heming-sketch-write-map.png")

# 在 1024x571 原图中的裁剪框
X0, Y0 = 490, 202
X1, Y1 = 982, 420
W0, H0 = X1 - X0, Y1 - Y0  # 492 x 218
SCALE = 2.4
W_UP, H_UP = int(round(W0 * SCALE)), int(round(H0 * SCALE))  # 1181 x 523


def seg_dist_and_t(px, py, ax, ay, bx, by):
    """计算点 (px, py) 到线段 (ax, ay)-(bx, by) 的最近距离与归一化投影参数 t ∈ [0, 1]。"""
    vx, vy = bx - ax, by - ay
    l2 = vx * vx + vy * vy
    if l2 < 1e-6:
        return math.hypot(px - ax, py - ay), 0.0
    t = ((px - ax) * vx + (py - ay) * vy) / l2
    t_clamped = max(0.0, min(1.0, t))
    proj_x = ax + t_clamped * vx
    proj_y = ay + t_clamped * vy
    return math.hypot(px - proj_x, py - proj_y), t_clamped


def polyline_dist_and_t(px, py, pts):
    """计算点 (px, py) 到折线 pts 的最近距离及沿折线弧长的归一化进度 s ∈ [0, 1]。"""
    seg_lens = [math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    total_len = sum(seg_lens) or 1.0
    best_d = 1e9
    best_s = 0.0
    acc = 0.0
    for i in range(len(pts) - 1):
        d, t = seg_dist_and_t(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
        if d < best_d:
            best_d = d
            best_s = (acc + t * seg_lens[i]) / total_len
        acc += seg_lens[i]
    return best_d, best_s


def compute_pixel_write_time(gx: float, gy: float, comp_id: int) -> float:
    """
    输入原图全局坐标 (gx, gy) 与连通分量编号 comp_id (0..6)，
    返回全局归一化书写时刻 T ∈ [0.02, 0.99]。
    时间轴分配（含字母间自然抬笔停顿）：
    - Comp 0 ('H'): [0.02 .. 0.30]
        - Stroke 1 (左斜竖): [0.02 .. 0.10]
        - Stroke 2 (右斜竖): [0.11 .. 0.19]
        - Stroke 3 (穿插长横): [0.21 .. 0.30]
    - Comp 1 ('e'): [0.33 .. 0.43]
    - Comp 2 ('m'): [0.46 .. 0.60]
    - Comp 3 ('i' 竖): [0.63 .. 0.67]
    - Comp 4 ('i' 点): [0.68 .. 0.70]
    - Comp 5 ('n'): [0.73 .. 0.81]
    - Comp 6 ('g'): [0.83 .. 0.99]
    """
    if comp_id == 0:  # 'H'
        d1, s1 = seg_dist_and_t(gx, gy, 568.5, 211.0, 515.0, 346.0)
        d2, s2 = seg_dist_and_t(gx, gy, 637.0, 211.0, 587.0, 346.0)
        d3, s3 = seg_dist_and_t(gx, gy, 497.0, 297.0, 643.0, 255.0)
        # 横画明显偏水平，给横画稍高优先级使横竖交叉处连贯
        if d3 < min(d1, d2) - 1.0:
            return 0.21 + s3 * 0.09
        elif d1 <= d2:
            return 0.02 + s1 * 0.08
        else:
            return 0.11 + s2 * 0.08

    if comp_id == 1:  # 'e'
        e_poly = [
            (639.0, 292.0),
            (660.0, 288.0),
            (680.0, 284.0),
            (674.0, 271.0),
            (654.0, 271.0),
            (637.0, 287.0),
            (640.0, 305.0),
            (658.0, 311.0),
            (680.0, 302.0),
        ]
        _, s = polyline_dist_and_t(gx, gy, e_poly)
        return 0.33 + s * 0.10

    if comp_id == 2:  # 'm'
        # m 左竖 -> 第一拱 -> 第二拱+出锋
        if gx < 712.5:
            s = np.clip((gy - 265.0) / (306.0 - 265.0), 0.0, 1.0)
            return 0.46 + s * 0.04
        elif gx < 736.5:
            _, s = polyline_dist_and_t(gx, gy, [(708.0, 288.0), (724.0, 267.0), (733.0, 273.0), (722.0, 305.0)])
            return 0.505 + s * 0.045
        else:
            _, s = polyline_dist_and_t(
                gx, gy, [(728.0, 288.0), (747.0, 268.0), (755.0, 274.0), (750.0, 304.0), (770.0, 293.0)]
            )
            return 0.555 + s * 0.045

    if comp_id == 3:  # 'i' stem
        s = np.clip((gy - 273.0) / (305.0 - 273.0), 0.0, 1.0)
        return 0.63 + s * 0.04

    if comp_id == 4:  # 'i' dot
        s = np.clip((gy - 253.0) / (260.0 - 253.0), 0.0, 1.0)
        return 0.68 + s * 0.02

    if comp_id == 5:  # 'n'
        if gx < 821.5:
            s = np.clip((gy - 271.0) / (305.0 - 271.0), 0.0, 1.0)
            return 0.73 + s * 0.035
        else:
            _, s = polyline_dist_and_t(
                gx, gy, [(818.0, 288.0), (835.0, 272.0), (841.0, 278.0), (838.0, 304.0), (850.0, 296.0)]
            )
            return 0.765 + s * 0.045

    # Comp 6: 'g' (椭圆碗部 -> 长下伸斜竖 -> 底部回环右上长出锋)
    bowl_poly = [
        (904.0, 266.0),
        (884.0, 274.0),
        (868.0, 293.0),
        (874.0, 303.0),
        (896.0, 293.0),
        (908.0, 276.0),
    ]
    down_poly = [
        (912.0, 276.0),
        (903.5, 300.0),
        (891.5, 324.0),
        (885.2, 348.0),
        (872.0, 372.0),
        (853.5, 396.0),
        (834.9, 408.0),
        (816.0, 412.0),
    ]
    up_poly = [
        (816.0, 412.0),
        (811.0, 400.0),
        (818.0, 384.0),
        (829.0, 372.0),
        (841.5, 360.0),
        (854.8, 348.0),
        (871.0, 336.0),
        (891.5, 324.0),
        (907.5, 312.0),
        (928.5, 300.0),
        (958.0, 291.0),
        (974.5, 288.0),
    ]
    d_bowl, s_bowl = polyline_dist_and_t(gx, gy, bowl_poly)
    d_down, s_down = polyline_dist_and_t(gx, gy, down_poly)
    d_up, s_up = polyline_dist_and_t(gx, gy, up_poly)

    # 碗部区域限定在 gy < 306 且 gx < 906
    if gy < 305.0 and gx < 905.0 and d_bowl <= min(d_down, d_up) + 2.0:
        return 0.83 + s_bowl * 0.045
    elif d_down <= d_up:
        return 0.875 + s_down * 0.055
    else:
        return 0.93 + s_up * 0.06


def main():
    im = Image.open(REF_IMG).convert("L")
    arr = np.array(im)
    crop = arr[Y0:Y1, X0:X1]

    # 1. 在原始分辨率上提取 7 个字母连通分量并生成全画幅最近分量 + 时间戳场
    mask = crop < 208
    vis = np.zeros_like(mask, dtype=bool)
    comps = []
    for y in range(H0):
        for x in range(W0):
            if mask[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                pts = []
                while q:
                    cy, cx = q.popleft()
                    pts.append((cx, cy))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H0 and 0 <= nx < W0 and mask[ny, nx] and not vis[ny, nx]:
                                vis[ny, nx] = True
                                q.append((ny, nx))
                if len(pts) > 15:
                    comps.append(pts)

    comps.sort(key=lambda pts: min(p[0] for p in pts))
    assert len(comps) == 7, f"期望 7 个连通分量，实际 {len(comps)}"

    # 为每个前景像素计算精确书写时间，并通过 BFS 邻域扩散填满周围背景，避免超采样插值边缘时间跳变
    time_grid = np.zeros((H0, W0), dtype=np.float32)
    filled = np.zeros((H0, W0), dtype=bool)
    q_fill = deque()
    for cid, pts in enumerate(comps):
        for cx, cy in pts:
            t_val = compute_pixel_write_time(cx + X0, cy + Y0, cid)
            time_grid[cy, cx] = t_val
            filled[cy, cx] = True
            q_fill.append((cy, cx))

    while q_fill:
        cy, cx = q_fill.popleft()
        t_curr = time_grid[cy, cx]
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < H0 and 0 <= nx < W0 and not filled[ny, nx]:
                filled[ny, nx] = True
                time_grid[ny, nx] = t_curr
                q_fill.append((ny, nx))

    # 2. 超分锐化提取墨线密度 R 通道
    crop_im = Image.fromarray(crop, mode="L")
    up_im = crop_im.resize((W_UP, H_UP), Image.Resampling.LANCZOS)
    sharp_im = up_im.filter(ImageFilter.UnsharpMask(radius=1.15, percent=195, threshold=2))
    lum = np.array(sharp_im, dtype=np.float32)

    white_cut = 238.0
    black_cut = 62.0
    t_ink = np.clip((white_cut - lum) / (white_cut - black_cut), 0.0, 1.0)
    ink_u8 = np.round(np.power(t_ink, 0.80) * 255.0).astype(np.uint8)

    # 3. 缩放时间戳场 G 通道
    time_u8_0 = np.clip(np.round(time_grid * 255.0), 1, 255).astype(np.uint8)
    time_up = Image.fromarray(time_u8_0, mode="L").resize((W_UP, H_UP), Image.Resampling.NEAREST)
    time_u8 = np.array(time_up, dtype=np.uint8)

    # 打包为 RGB PNG (R=墨线密度, G=书写时间戳, B=0)
    out_rgb = np.zeros((H_UP, W_UP, 3), dtype=np.uint8)
    out_rgb[..., 0] = ink_u8
    out_rgb[..., 1] = time_u8

    Image.fromarray(out_rgb, mode="RGB").save(OUT_MAP, format="PNG", optimize=True)
    size_kb = os.path.getsize(OUT_MAP) / 1024
    print(f"Generated sketch wordmark write-map: {OUT_MAP} ({W_UP}x{H_UP}, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
