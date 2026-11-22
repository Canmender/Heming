"""
将源线稿图 (765x1024) 通过高精度亚像素 Marching Squares 转换为矢量 SVG。
修复说明：
1. 采用 fill-rule="nonzero"（Marching Squares 外轮廓面积 > 0，内孔面积 < 0，天然正负抵消），
   且不再把内孔轮廓从父外轮廓中拆分到不同 <path>，彻底消除左上角头发/发簪处的黑色死团。
2. 降低简化阈值 eps=0.22，保留原始线条锐度与发丝细节，不再过度圆滑模糊。
"""
import os
import math
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), "..", "assets", "source-pipa.jpg")
OUT_SVG = os.path.join(os.path.dirname(__file__), "..", "assets", "pipa-girl.svg")


def marching_squares_contours(img_arr: np.ndarray, level: float = 148.0):
    h, w = img_arr.shape
    pad = np.full((h + 2, w + 2), 255.0, dtype=np.float32)
    pad[1:-1, 1:-1] = img_arr.astype(np.float32)

    CELL_EDGES = {
        1: [(3, 2)],
        2: [(2, 1)],
        3: [(3, 1)],
        4: [(1, 0)],
        5: [(3, 0), (1, 2)],
        6: [(2, 0)],
        7: [(3, 0)],
        8: [(0, 3)],
        9: [(0, 2)],
        10: [(0, 1), (2, 3)],
        11: [(0, 1)],
        12: [(1, 3)],
        13: [(1, 2)],
        14: [(2, 3)],
    }

    def interp(v1, v2):
        if abs(v2 - v1) < 1e-6:
            return 0.5
        t = (level - v1) / (v2 - v1)
        return max(0.02, min(0.98, t))

    segments = {}
    ph, pw = pad.shape
    for y in range(ph - 1):
        row0 = pad[y]
        row1 = pad[y + 1]
        for x in range(pw - 1):
            tl, tr, br, bl = row0[x], row0[x + 1], row1[x + 1], row1[x]
            code = (
                (8 if tl < level else 0)
                | (4 if tr < level else 0)
                | (2 if br < level else 0)
                | (1 if bl < level else 0)
            )
            if code == 0 or code == 15:
                continue
            pairs = CELL_EDGES[code]
            if code == 5 or code == 10:
                avg = 0.25 * (tl + tr + br + bl)
                if avg >= level:
                    pairs = [(3, 2), (1, 0)] if code == 5 else [(0, 3), (2, 1)]

            def edge_pt(e):
                if e == 0:
                    return (x + interp(tl, tr) - 1.0, y - 1.0)
                if e == 1:
                    return (x, y + interp(tr, br) - 1.0)
                if e == 2:
                    return (x + interp(bl, br) - 1.0, y)
                return (x - 1.0, y + interp(tl, bl) - 1.0)

            for e_in, e_out in pairs:
                segments[(y, x, e_in)] = (e_out, edge_pt(e_in), edge_pt(e_out))

    NEXT_CELL = {
        0: (-1, 0, 2),
        1: (0, 1, 3),
        2: (1, 0, 0),
        3: (0, -1, 1),
    }

    visited = set()
    contours = []
    for key in list(segments.keys()):
        if key in visited:
            continue
        pts = []
        curr = key
        while curr in segments and curr not in visited:
            visited.add(curr)
            e_out, p_in, _ = segments[curr]
            pts.append(p_in)
            dy, dx, next_in = NEXT_CELL[e_out]
            curr = (curr[0] + dy, curr[1] + dx, next_in)
        if len(pts) >= 3:
            contours.append(pts)
    return contours


def rdp_closed(pts, eps=0.22):
    n = len(pts)
    if n <= 6:
        return pts

    def perp_dist(p, a, b):
        dx = b[0] - a[0]
        dy = b[1] - a[1]
        if dx == 0 and dy == 0:
            return math.hypot(p[0] - a[0], p[1] - a[1])
        return abs(dx * (a[1] - p[1]) - (a[0] - p[0]) * dy) / math.hypot(dx, dy)

    def rdp(arr):
        if len(arr) <= 2:
            return arr
        a, b = arr[0], arr[-1]
        max_d = -1.0
        idx = 0
        for i in range(1, len(arr) - 1):
            d = perp_dist(arr[i], a, b)
            if d > max_d:
                max_d = d
                idx = i
        if max_d > eps:
            left = rdp(arr[: idx + 1])
            right = rdp(arr[idx:])
            return left[:-1] + right
        return [a, b]

    p0 = pts[0]
    far_i = max(range(1, n), key=lambda i: (pts[i][0] - p0[0]) ** 2 + (pts[i][1] - p0[1]) ** 2)
    part1 = rdp(pts[: far_i + 1])
    part2 = rdp(pts[far_i:] + [pts[0]])
    return part1[:-1] + part2[:-1]


def polygon_area(pts):
    area = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return 0.5 * area


def to_crisp_path(pts):
    """使用高精度折线与微曲率保持线条锐利度，避免中点贝塞尔吃掉锐角导致糊化。"""
    n = len(pts)
    if n < 3:
        return ""
    parts = [f"M{pts[0][0]:.2f} {pts[0][1]:.2f}"]
    for i in range(1, n):
        parts.append(f"L{pts[i][0]:.2f} {pts[i][1]:.2f}")
    parts.append("Z")
    return "".join(parts)


def main():
    im = Image.open(SRC).convert("L")
    arr = np.array(im)
    h, w = arr.shape
    raw_contours = marching_squares_contours(arr, level=152.0)

    paths = []
    kept = 0
    for pts in raw_contours:
        area = abs(polygon_area(pts))
        if area < 1.2:
            continue
        simp = rdp_closed(pts, eps=0.22)
        if len(simp) < 3:
            continue
        d = to_crisp_path(simp)
        if d:
            paths.append(d)
            kept += 1

    all_d = " ".join(paths)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill="currentColor" fill-rule="nonzero">
  <g id="pipa-figure">
    <path d="{all_d}" />
  </g>
</svg>
'''
    with open(OUT_SVG, "w", encoding="utf-8") as f:
        f.write(svg)

    size_kb = os.path.getsize(OUT_SVG) / 1024
    print(f"Done: {kept} contours -> {OUT_SVG} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
