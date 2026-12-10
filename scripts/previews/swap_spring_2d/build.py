"""Build docs/previews/swap-spring-2d.html: Word Waterfall as a living 2D scene that Pixel plays in.

Inputs are the land's layers (public/sprites/lands/waterfall/: map, dry, depth, water_mask, made on the GPU PC;
the water outline is re-cut from map vs dry by water_mask.py) and
the old motion mask (mask_map.webp, green = leaves). This script precomputes what the browser should not:
  - a flow map (which way and how fast the water moves at each point: downhill through each pool to the nearest
    fall lip, straight down on the falls, a swirl round the spring) and the water's thickness (distance from the bank);
  - the plunge points at the foot of each fall and the spring;
  - an atlas of Pixel's standing frames (no branch) with each frame's foot anchor;
then writes one self-contained HTML file from template.html.

Run: python3 scripts/previews/swap_spring_2d/build.py   (numpy, scipy, Pillow)
"""
import base64, io, json, os
from collections import deque

import numpy as np
from PIL import Image
from scipy import ndimage as nd

import sys
sys.path.insert(0, os.path.dirname(__file__))
import water_mask

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
LAND = os.path.join(ROOT, "public/sprites/lands/waterfall")
PIX = os.path.join(ROOT, "public/sprites/pixel")
OUT = os.path.join(ROOT, "docs/previews/swap-spring-2d.html")
W, H = 1664, 928
GW, GH = 416, 232  # simulation grid: 4 painting px per cell
SPRING = (1406, 232)
FRAMES = ["welcome_05", "attention_02", "attention_01", "encourage_03", "celebrate3_07", "welcome_06",
          "support_05", "welcome_03", "demonstrate_04", "hint_05"]


def uri(img, fmt="WEBP", **kw):
    b = io.BytesIO()
    img.save(b, fmt, **kw)
    mime = "image/webp" if fmt == "WEBP" else "image/png"
    return f"data:{mime};base64," + base64.b64encode(b.getvalue()).decode()


def file_uri(path):
    return "data:image/webp;base64," + base64.b64encode(open(path, "rb").read()).decode()


def flow_field(mask=None, spring=SPRING, fall_dir=None):
    """Flow map, plunge points and water grid for a water mask (R pool, G fall). Defaults: Word Waterfall's own
    mask, spring and traced falls; another land passes its mask, spring=None (no spring) and fall_dir=None."""
    m = np.asarray((mask or MASK).resize((GW, GH), Image.BILINEAR)) / 255.0
    pool = m[..., 0] > 0.5
    fall = m[..., 1] > 0.5
    water = pool | fall
    sx, sy = (spring[0] / 4, spring[1] / 4) if spring else (-1e4, -1e4)  # no spring: far off the picture
    yy, xx = np.mgrid[0:GH, 0:GW]
    spring_jet = fall & (np.hypot(xx - sx, yy - sy) < 14)
    fall = fall & ~spring_jet
    pool = pool | spring_jet
    # Geodesic distance through the pools to the nearest fall lip, or off the bottom of the painting.
    INF = 1e9
    dist = np.full((GH, GW), INF)
    q = deque()
    for y, x in zip(*np.where(fall | (water & (yy >= GH - 2)))):
        dist[y, x] = 0
        q.append((y, x))
    nb = [(-1, 0, 1), (1, 0, 1), (0, -1, 1), (0, 1, 1), (-1, -1, 1.414), (-1, 1, 1.414), (1, -1, 1.414), (1, 1, 1.414)]
    while q:  # small grid: a label-correcting BFS is fast enough
        y, x = q.popleft()
        for dy, dx, c in nb:
            ny, nx = y + dy, x + dx
            if 0 <= ny < GH and 0 <= nx < GW and pool[ny, nx] and dist[y, x] + c < dist[ny, nx]:
                dist[ny, nx] = dist[y, x] + c
                q.append((ny, nx))
    fx = np.zeros((GH, GW))
    fy = np.zeros((GH, GW))
    for y, x in zip(*np.where(pool)):
        best, bd = None, dist[y, x]
        for dy, dx, c in nb:
            ny, nx = y + dy, x + dx
            if 0 <= ny < GH and 0 <= nx < GW and water[ny, nx] and dist[ny, nx] < bd:
                bd, best = dist[ny, nx], (dx / c, dy / c)
        if best:
            fx[y, x], fy[y, x] = best
    dx, dy = fall_dir if fall_dir is not None else (water_mask.build.dir if mask is None else (np.zeros((H, W)), np.zeros((H, W))))
    fx[fall] = dx[::4, ::4][fall]; fy[fall] = dy[::4, ::4][fall]
    # Smooth the directions inside the water only (normalised convolution), then add the spring's swirl.
    wf = water.astype(float)
    k = 3.0
    den = nd.gaussian_filter(wf, k) + 1e-6
    fx = nd.gaussian_filter(fx * wf, k) / den
    fy = nd.gaussian_filter(fy * wf, k) / den
    r = np.hypot(xx - sx, yy - sy) + 1e-6
    swirl = np.exp(-((r - 10) / 14) ** 2) * pool
    fx += swirl * (-(yy - sy) / r) * 0.9 + swirl * ((xx - sx) / r) * 0.35
    fy += swirl * ((xx - sx) / r) * 0.9 + swirl * ((yy - sy) / r) * 0.35
    mag = np.hypot(fx, fy) + 1e-6
    fx, fy = fx / mag, fy / mag
    d = np.where(dist >= INF, 60, dist)
    speed = np.where(fall, 1.0, 0.22 + 0.6 * np.exp(-d / 18) + 0.3 * swirl)
    thick = np.clip(nd.distance_transform_edt(water) / 10.0, 0, 1)
    rgba = np.stack([fx * 0.5 + 0.5, fy * 0.5 + 0.5, np.clip(speed, 0, 1), thick], -1)
    rgba[~water] = [0.5, 0.5, 0, 0]
    img = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")
    # Plunge points: the foot of each fall (largest y of each component).
    lab, n = nd.label(fall)
    plunges = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < 30:
            continue
        ymax = ys.max()
        sel = ys >= ymax - 2
        plunges.append([round(float(xs[sel].mean()) * 4 + 2), int(ymax) * 4 + 4, round(float(xs.max() - xs.min()) * 4)])
    grid = (water.astype(np.uint8) | (fall.astype(np.uint8) << 1))
    return img, plunges, base64.b64encode(grid.tobytes()).decode()


def leaf_grid(leaf=None):
    """Where leaves grow (green of the motion mask), on the simulation grid. leaf: a land's mask image, default Word Waterfall's."""
    g = np.asarray((leaf or Image.open(os.path.join(LAND, "mask_map.webp"))).convert("RGB").resize((GW, GH), Image.BILINEAR))[..., 1]
    return base64.b64encode((g > 100).astype(np.uint8).tobytes()).decode()


def atlas():
    tiles, meta = [], {}
    for name in FRAMES:
        im = Image.open(os.path.join(PIX, name + ".webp")).convert("RGBA")
        a = np.asarray(im)[..., 3]
        ys, xs = np.where(a > 40)
        tiles.append(im)
        meta[name] = {"top": int(ys.min()), "foot": int(ys.max()), "cx": float(xs[ys >= ys.max() - 25].mean()),
                      "left": int(xs.min()), "right": int(xs.max())}
    cols = 5
    sheet = Image.new("RGBA", (264 * cols, 264 * ((len(tiles) + cols - 1) // cols)), (0, 0, 0, 0))
    for k, (name, im) in enumerate(zip(FRAMES, tiles)):
        x, y = (k % cols) * 264, (k // cols) * 264
        sheet.paste(im, (x, y))
        meta[name].update({"x": x, "y": y})
    return sheet, meta


def main():
    global MASK
    MASK, *_ = water_mask.build(LAND)
    flow, plunges, water_grid = flow_field()
    sheet, meta = atlas()
    assets = {
        "W": W, "H": H, "GW": GW, "GH": GH, "spring": list(SPRING), "plunges": plunges,
        "map": file_uri(os.path.join(LAND, "map.webp")),
        "dry": file_uri(os.path.join(LAND, "dry.webp")),
        "depth": uri(Image.open(os.path.join(LAND, "depth.webp")).convert("L").resize((832, 464), Image.LANCZOS), quality=85),
        "water": uri(MASK, "PNG", optimize=True),
        "leaf": file_uri(os.path.join(LAND, "mask_map.webp")),
        "flow": uri(flow, "PNG"),
        "atlas": uri(sheet, quality=92, method=6),
        "atlasSize": list(sheet.size), "frames": meta,
        "waterGrid": water_grid, "leafGrid": leaf_grid(),
    }
    tpl = open(os.path.join(os.path.dirname(__file__), "template.html")).read()
    html = tpl.replace("__ASSETS__", json.dumps(assets))
    open(OUT, "w").write(html)
    print(OUT, round(len(html) / 1024), "KB", "plunges", plunges)


if __name__ == "__main__":
    main()
