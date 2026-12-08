"""Build a living page for a land: docs/previews/living-<land>.html, the land's painting with all its own animals
living in it at once, each moving and meeting the water by its own nature (motion.json). Every land is read the same
way (landsrc.py, configured in lands.json): the painting, its water (pools; Word Waterfall also has traced falls and
a spring), its leaves, its guides' stages and generated spots between them. The animals are built in Blender
(scripts/blender/animals/, packed to art/animals/), each with real walk, hop, fly and swim cycles.
`--drawn` builds Word Waterfall with the older stand-in cast of painted sprites (docs/previews/living-waterfall-drawn.html).

Run: python3 scripts/previews/living/build.py [--land reef | --all] [--drawn]   (numpy, scipy, Pillow)
Known gap: `--drawn` still names the old waterfall spots (spring, toppool, ...) and fails; the generated spots replaced them.
"""
import json, os, sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(__file__)
sys.path.insert(0, os.path.join(HERE, "..", "swap_spring_2d"))
import build as land  # noqa: E402  (the Swap Spring builder: flow field, plunges, grids)
sys.path.insert(0, HERE)
import landsrc  # noqa: E402  (every land's layers, read one way)

ROOT = land.ROOT
OUT = os.path.join(ROOT, "docs/previews/living-{land}.html")
MOTION = json.load(open(os.path.join(HERE, "motion.json")))

# Which drawn frames play each role. Only prop-free frames (no branch, book or painted water), except Rhythm's lily
# pad, which floats on the water as his own raft. face: which way the frames look (1 right, -1 left, 0 the viewer).
DRAWN = {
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


ANIMALS = os.path.join(ROOT, "art", "animals")


def land_animals() -> dict:
    """LANDS from scripts/blender/animals/specs.py (land -> its animals) without importing bpy."""
    src = open(os.path.join(ROOT, "scripts/blender/animals/specs.py")).read()
    start = src.index("LANDS = {")
    ns: dict = {}
    exec(src[start:src.index("}", start) + 1], ns)  # noqa: S102  a literal dict in our own file
    return ns["LANDS"]


def place_cast(src, spots: dict) -> dict:
    """Each animal's start spot: its own stage, else the free spot nearest its stage that it can stand (or swim) in."""
    used, out = set(), {}
    for aid in land_animals()[src.land]:
        swims = MOTION[aid]["move"] == "swim"
        k = src.starts.get(aid)
        fits = lambda n: n not in used and spots[n]["ground"] != swims  # noqa: E731
        if not (k in spots and fits(k)):
            free = [n for n in spots if fits(n)]
            if not free:
                print(f"  {aid}: no {'water' if swims else 'ground'} spot in {src.land}, left out")
                continue
            sx, sy = (spots[k]["x"], spots[k]["y"]) if k in spots else (832, 600)
            k = min(free, key=lambda n: (spots[n]["x"] - sx) ** 2 + (spots[n]["y"] - sy) ** 2)
        used.add(k)
        out[aid] = k
    return out


def roles(aid: str, start: str) -> dict:
    """Map the Blender poses onto the page's roles: stand/move/happy/look/brace, plus swim, float, fly or hover."""
    m = json.load(open(os.path.join(ANIMALS, aid, "meta.json")))
    have = set(m["poses"])
    pick = lambda *names: [n for n in names if n in have]  # noqa: E731
    move = pick("move_01", "move_02", "move_03", "move_04")
    c = dict(start=start, face=1, src="blender", stand=pick("stand_01", "stand_02"), move=move,
             happy=pick("happy_01"), look=pick("look_01", "look_02"), brace=pick("splashed_01", "shake_01", "shake_02"))
    g, w = MOTION[aid]["move"], MOTION[aid]["water"]
    if g == "swim":  # a fish: swimming is its only way to be
        c["swim"] = move
        del c["stand"]
    elif g == "fly":
        c["fly"] = move
    elif g == "hover":
        c["hover"] = move
    if pick("swim_01"):  # a land animal that swims: idle in the water treads water
        c["float"] = pick("swim_01", "swim_02")
    elif pick("float_01"):
        c["float"] = pick("float_01", "float_02")
    return c


def atlas(CAST):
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
        x, y = (k % cols) * 264, (k // cols) * 264
        if CAST[a].get("src") == "blender":  # one crop for every pose: the ground row and rest feet hold, so lifts show
            im = Image.open(os.path.join(ANIMALS, a, f + ".webp")).convert("RGBA")
            info = json.load(open(os.path.join(ANIMALS, a, "meta.json")))
            ys, xs = np.where(np.asarray(im)[..., 3] > 40)
            sheet.paste(im, (x, y))
            meta[f"{a}/{f}"] = {"x": x, "y": y, "top": info["top"], "foot": info["ground"], "cx": info["cx"],
                                "midx": float(xs.mean()), "midy": float(ys.mean())}
            continue
        im = Image.open(os.path.join(ROOT, "public/sprites", a, f + ".webp")).convert("RGBA")
        al = np.asarray(im)[..., 3]
        ys, xs = np.where(al > 40)
        sheet.paste(im, (x, y))
        meta[f"{a}/{f}"] = {"x": x, "y": y, "top": int(ys.min()), "foot": int(ys.max()),
                            "cx": float(xs[ys >= ys.max() - 25].mean()), "midx": float(xs.mean()), "midy": float(ys.mean())}
    return sheet, meta


def build_land(name: str, drawn: bool = False) -> None:
    src = landsrc.load(name)
    spots = landsrc.spots(src)
    land.MASK = src.water
    flow, plunges, water_grid = land.flow_field(None if name == "waterfall" else src.water, src.spring, src.fall_dir)
    if drawn:
        CAST, out = DRAWN, OUT.format(land=name).replace(".html", "-drawn.html")
    else:
        CAST, out = {a: roles(a, k) for a, k in place_cast(src, spots).items()}, OUT.format(land=name)
    sheet, meta = atlas(CAST)
    cast = {a: dict(c, gait=MOTION[a]["move"], water=MOTION[a]["water"], size=MOTION[a]["size"]) for a, c in CAST.items()}
    names = ", ".join(a.capitalize() for a in cast)
    assets = {
        "W": land.W, "H": land.H, "GW": land.GW, "GH": land.GH, "spring": list(src.spring) if src.spring else None, "plunges": plunges,
        "title": src.title, "names": names, "spots": spots,
        "map": land.uri(src.map, quality=88, method=6),
        "dry": land.uri(src.dry, quality=88, method=6) if src.dry is not src.map else None,
        "depth": land.uri(src.depth.convert("L").resize((832, 464), Image.LANCZOS), quality=85),
        "water": land.uri(src.water, "PNG", optimize=True),
        "leaf": land.uri(src.leaf.convert("RGB"), quality=85),
        "flow": land.uri(flow, "PNG"),
        "atlas": land.uri(sheet, quality=90, method=6), "atlasSize": list(sheet.size), "frames": meta,
        "cast": cast, "waterGrid": water_grid, "leafGrid": land.leaf_grid(src.leaf),
    }
    tpl = open(os.path.join(HERE, "template.html")).read()
    html = tpl.replace("__ASSETS__", json.dumps(assets))
    open(out, "w").write(html)
    print(out, round(len(html) / 1024), "KB,", len(cast), "animals,", len(spots), "spots")


def main():
    argv = sys.argv[1:]
    lands = list(landsrc.CONFIG)[1:] if "--all" in argv else [argv[argv.index("--land") + 1] if "--land" in argv else "waterfall"]
    for name in lands:
        build_land(name, drawn="--drawn" in argv)


if __name__ == "__main__":
    main()
