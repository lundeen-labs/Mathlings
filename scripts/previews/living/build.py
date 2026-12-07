"""Build docs/previews/living-waterfall.html: Word Waterfall with several animals living in it at once, each moving and
meeting the water by its own nature (motion.json). The land side (water outline, flow map, plunge points) is shared
with scripts/previews/swap_spring_2d/. The animals here are the drawn ones, standing in as a behaviour test until the
waterfall's own six (Nell, Dash, Kip, Paddle, Sal, Ripple) are drawn.

Run: python3 scripts/previews/living/build.py   (numpy, scipy, Pillow)
"""
import json, os, sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(__file__)
sys.path.insert(0, os.path.join(HERE, "..", "swap_spring_2d"))
import build as land  # noqa: E402  (the Swap Spring builder: flow field, plunges, masks)
import water_mask  # noqa: E402

ROOT = land.ROOT
OUT = os.path.join(ROOT, "docs/previews/living-waterfall.html")
MOTION = json.load(open(os.path.join(HERE, "motion.json")))

# Which drawn frames play each role. Only prop-free frames (no branch, book or painted water), except Rhythm's lily
# pad, which floats on the water as his own raft. face: which way the frames look (1 right, -1 left, 0 the viewer).
CAST = {
    "pixel": dict(start="spring", face=1, stand=["welcome_05", "attention_02"], move=["welcome_06"], happy=["celebrate3_07", "welcome_03"],
                  look=["encourage_03", "demonstrate_04", "hint_05"], brace=["support_05"]),
    "rhythm": dict(start="toppool", face=0, stand=["idle_01", "welcome_01", "welcome_05"], move=["welcome_04"], happy=["welcome_04", "celebrate1_03"],
                   look=["welcome_03", "attention_02"], brace=["support_06"]),
    "otto": dict(start="bigpool", face=0, stand=["welcome_05", "welcome_06", "support_05"], float=["idle_01", "idle_02", "attention_03"],
                 move=["welcome_04"], happy=["celebrate3_07", "welcome_04"], look=["hint_05", "attention_01"], brace=["support_05"]),
    "palette": dict(start="mossR", face=1, stand=["welcome_04", "celebrate3_07"], fly=["celebrate2_02", "celebrate2_03"], move=["celebrate2_02"],
                    happy=["celebrate3_07"], look=["welcome_04"], brace=["celebrate2_03"]),
    "clementine": dict(start="poolL", face=-1, swim=["idle_01", "idle_02", "idle_03", "idle_04"], move=["idle_02"], happy=["idle_03"],
                       look=["idle_04"], brace=["idle_01"]),
    "journey": dict(start="ledge", face=0, hover=["idle_01", "idle_02"], stand=["idle_01"], move=["idle_02"], happy=["welcome_04", "celebrate3_07"],
                    look=["attention_01", "hint_05"], brace=["idle_02"]),
}


def atlas():
    names = []
    for a, c in CAST.items():
        for role, v in c.items():
            if isinstance(v, list):
                for f in v:
                    if (a, f) not in names:
                        names.append((a, f))
    cols = 8
    sheet = Image.new("RGBA", (264 * cols, 264 * ((len(names) + cols - 1) // cols)), (0, 0, 0, 0))
    meta = {}
    for k, (a, f) in enumerate(names):
        im = Image.open(os.path.join(ROOT, "public/sprites", a, f + ".webp")).convert("RGBA")
        al = np.asarray(im)[..., 3]
        ys, xs = np.where(al > 40)
        x, y = (k % cols) * 264, (k // cols) * 264
        sheet.paste(im, (x, y))
        meta[f"{a}/{f}"] = {"x": x, "y": y, "top": int(ys.min()), "foot": int(ys.max()),
                            "cx": float(xs[ys >= ys.max() - 25].mean()), "midx": float(xs.mean()), "midy": float(ys.mean())}
    return sheet, meta


def main():
    land.MASK, *_ = water_mask.build(land.LAND)
    flow, plunges, water_grid = land.flow_field()
    sheet, meta = atlas()
    cast = {a: dict(c, gait=MOTION[a]["move"], water=MOTION[a]["water"], size=MOTION[a]["size"]) for a, c in CAST.items()}
    assets = {
        "W": land.W, "H": land.H, "GW": land.GW, "GH": land.GH, "spring": list(land.SPRING), "plunges": plunges,
        "map": land.file_uri(os.path.join(land.LAND, "map.webp")),
        "dry": land.file_uri(os.path.join(land.LAND, "dry.webp")),
        "depth": land.uri(Image.open(os.path.join(land.LAND, "depth.webp")).convert("L").resize((832, 464), Image.LANCZOS), quality=85),
        "water": land.uri(land.MASK, "PNG", optimize=True),
        "leaf": land.file_uri(os.path.join(land.LAND, "mask_map.webp")),
        "flow": land.uri(flow, "PNG"),
        "atlas": land.uri(sheet, quality=90, method=6), "atlasSize": list(sheet.size), "frames": meta,
        "cast": cast, "waterGrid": water_grid, "leafGrid": land.leaf_grid(),
    }
    tpl = open(os.path.join(HERE, "template.html")).read()
    html = tpl.replace("__ASSETS__", json.dumps(assets))
    open(OUT, "w").write(html)
    print(OUT, round(len(html) / 1024), "KB")


if __name__ == "__main__":
    main()
