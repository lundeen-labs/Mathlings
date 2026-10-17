"""Lay out the journey map as a rough colour sketch, so the edit model paints the jungle with each place
exactly where the app puts its station: the dirt path through the real trail points, Banana Grove's banana
trees, Lily Pond's water and lily pads, Tower Cliffs' rocks and bamboo, and Seesaw River with stepping
stones. Usage: python scripts/sprites/map_sketch.py  (writes E:/tmp/sprites-raw/map/sketch_<layout>.png)

Needs E:/tmp/sprites-raw/map_layout.json: the layouts and trails exported from worldmap/journey.ts.
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

RAW = Path(r"E:\tmp\sprites-raw")
# The canvas each layout is painted at (multiples of 16, the layout's own shape).
CANVAS = {"landscape": (1600, 960), "portrait": (640, 2240)}


def sketch(name: str, lay: dict) -> Image.Image:
    W, H = CANVAS[name]
    k = W / lay["width"]
    P = lambda p: (p["x"] * k, p["y"] * k)  # noqa: E731
    im = Image.new("RGB", (W, H), (88, 168, 72))
    d = ImageDraw.Draw(im)
    # canopy along the top, darker jungle at the sides
    d.rectangle([0, 0, W, int(H * (0.1 if name == "landscape" else 0.04))], fill=(40, 110, 60))
    for x in range(0, W, int(70 * k / 1.6)):
        d.ellipse([x - 60 * k / 1.6, -40 * k / 1.6, x + 60 * k / 1.6, H * (0.15 if name == "landscape" else 0.06)], fill=(46, 124, 66))
    stops = {rid: lay["controls"][i] for rid, i in lay["stops"].items()}
    r = 60 * k  # a place's size, in canvas px
    # Lily Pond: water with lily pads around its stop (the stop sits on the near shore)
    px, py = P(stops["fact_forest"])
    d.ellipse([px - 1.6 * r, py - 1.5 * r, px + 1.6 * r, py + 0.15 * r], fill=(80, 170, 220))
    for a in range(0, 360, 50):
        lx, ly = px + math.cos(math.radians(a)) * 1.0 * r, py - 0.7 * r + math.sin(math.radians(a)) * 0.45 * r
        d.ellipse([lx - 0.18 * r, ly - 0.1 * r, lx + 0.18 * r, ly + 0.1 * r], fill=(70, 160, 70))
        d.ellipse([lx - 0.05 * r, ly - 0.05 * r, lx + 0.05 * r, ly + 0.05 * r], fill=(240, 150, 190))
    # Tower Cliffs: rocks with bamboo behind its stop
    cx, cy = P(stops["place_valley"])
    d.polygon([(cx - 1.5 * r, cy), (cx - 1.1 * r, cy - 2.0 * r), (cx - 0.2 * r, cy - 2.4 * r), (cx + 0.9 * r, cy - 2.1 * r), (cx + 1.5 * r, cy)], fill=(150, 140, 130))
    for i in range(-5, 6):
        bx = cx + i * 0.28 * r
        d.rectangle([bx - 0.05 * r, cy - 2.9 * r, bx + 0.05 * r, cy - 1.9 * r], fill=(120, 190, 60))
    # Banana Grove: banana trees with yellow bunches around its stop
    gx, gy = P(stops["number_meadow"])
    for dx, dy, s in [(-1.3, -0.9, 1.0), (-0.3, -1.6, 1.1), (0.9, -1.0, 0.9), (-1.8, 0.2, 0.8)]:
        tx, ty = gx + dx * r, gy + dy * r
        d.rectangle([tx - 0.06 * r, ty, tx + 0.06 * r, ty + 0.9 * r * s], fill=(140, 100, 60))
        for a in range(0, 360, 60):
            d.ellipse([tx + math.cos(math.radians(a)) * 0.5 * r * s - 0.4 * r * s, ty + math.sin(math.radians(a)) * 0.25 * r * s - 0.15 * r * s,
                       tx + math.cos(math.radians(a)) * 0.5 * r * s + 0.4 * r * s, ty + math.sin(math.radians(a)) * 0.25 * r * s + 0.15 * r * s], fill=(70, 170, 60))
        d.ellipse([tx - 0.12 * r, ty + 0.1 * r, tx + 0.12 * r, ty + 0.35 * r], fill=(250, 220, 60))
    # Seesaw River: a river winding down past its stop and under the path, stepping stones on the crossing
    vx, vy = P(stops["balance_bay"])
    river = [(vx + 2.2 * r, H * 0.18), (vx + 0.9 * r, vy - 1.6 * r), (vx + 0.55 * r, vy), (vx + 1.0 * r, H + 10)]
    d.line(river, fill=(80, 170, 220), width=int(0.8 * r), joint="curve")
    # the dirt path, over the land and through the places
    path = [(p["x"] * k, p["y"] * k) for p in lay["trail"]["points"]]
    d.line(path, fill=(222, 184, 135), width=int(18 * k), joint="curve")
    # (the river is drawn first, so the path runs over it on the stones)
    for rid, p in stops.items():
        x, y = P(p)
        d.ellipse([x - 26 * k, y - 10 * k, x + 26 * k, y + 10 * k], fill=(236, 210, 150))
    # stepping stones where the path crosses the river, just past the stop
    cross = min(lay["trail"]["points"], key=lambda p: abs(p["x"] * k - (vx + 0.6 * r)) + abs(p["y"] * k - vy) * 0.2)
    for t in (-1, 0, 1):
        sx, sy = cross["x"] * k + t * 0.25 * r, cross["y"] * k
        d.ellipse([sx - 0.13 * r, sy - 0.08 * r, sx + 0.13 * r, sy + 0.08 * r], fill=(175, 170, 165))
    return im.filter(ImageFilter.GaussianBlur(2))


if __name__ == "__main__":
    lays = json.loads((RAW / "map_layout.json").read_text())
    out = RAW / "map"
    out.mkdir(parents=True, exist_ok=True)
    for name, lay in lays.items():
        sketch(name, lay).save(out / f"sketch_{name}.png")
        print(out / f"sketch_{name}.png")
