"""Pack the Blender animal renders (art/living/<id>/<pose>.png, gitignored) into the tracked tiles the living
pages read, plus one contact sheet per land for checking by eye.

  python3 scripts/blender/animals/pack.py [--ids nell,dash] [--app]

--app packs art/app/<id>/ (build.py --set app) into public/sprites/<id>/<sequence>_NN.webp and mouth_<A-F>.webp,
the frames the app plays, with a sheet per land at art/animals/sheets/app-<land>.webp.

For each animal every pose is cropped with ONE square box (the union of all its poses' outlines), so the ground
is the same pixel row in every tile and a hop or a happy jump shows as a lift. Writes
  art/animals/<id>/<pose>.webp   264 x 264, transparent
  art/animals/<id>/meta.json     poses, ground row, rest top, rest foot centre x (tile pixels), face direction
  art/animals/sheets/<land>.webp every animal of the land, one row each, every pose
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SRC = ROOT / "art" / "living"  # raw renders
OUT = ROOT / "art" / "animals"  # packed tiles
TILE = 264  # tile size the living pages use
GROUND = 0.93  # build.py puts the feet 7% above the bottom of every raw frame
sys.path.insert(0, str(HERE))


def lands() -> dict:
    """LANDS from specs.py without importing bpy."""
    src = (HERE / "specs.py").read_text()
    start = src.index("LANDS = {")
    end = src.index("}", start)
    ns: dict = {}
    exec(src[start:end + 1], ns)  # noqa: S102  a literal dict in our own file
    return ns["LANDS"]


APP_SRC = ROOT / "art" / "app"  # --app: the app character frames build.py --set app renders
APP_OUT = ROOT / "public" / "sprites"  # where the app reads them (game/characters/sprites.ts)


def pack(aid: str, src: Path = SRC, dst: Path = OUT) -> dict:
    meta = json.loads((src / aid / "meta.json").read_text())
    ims = {p: Image.open(src / aid / f"{p}.png").convert("RGBA") for p in meta["poses"]}
    px = next(iter(ims.values())).size[0]
    ground = round(px * GROUND)  # the feet line in the raw frame
    x0, y0, x1, y1 = px, px, 0, 0
    for im in ims.values():  # union of every pose's outline
        al = np.asarray(im)[..., 3]
        ys, xs = np.where(al > 8)
        if len(xs):
            x0, y0, x1, y1 = min(x0, xs.min()), min(y0, ys.min()), max(x1, xs.max()), max(y1, ys.max())
    bottom = max(y1, ground) + 4  # keep the ground in the tile
    side = max(x1 - x0, bottom - y0) + 8  # square
    cx = (x0 + x1) / 2
    box = (round(cx - side / 2), bottom - side, round(cx - side / 2) + side, bottom)
    k = TILE / side  # raw pixels to tile pixels
    out = dst / aid
    out.mkdir(parents=True, exist_ok=True)
    tiles = {}
    for p, im in ims.items():
        t = im.crop(box).resize((TILE, TILE), Image.LANCZOS)
        t.save(out / f"{p}.webp", quality=88, method=6)
        tiles[p] = t
    if dst != OUT:  # the app needs only the frames
        return {"poses": meta["poses"]}
    rest = np.asarray(tiles["stand_01"])[..., 3]
    ys, xs = np.where(rest > 40)
    foot = (ground - box[1]) * k  # ground row in the tile
    low = xs[ys >= ys.max() - 25]  # the feet (or the belly) of the rest pose
    info = {"poses": meta["poses"], "plan": meta["plan"], "ground": round(foot, 1), "top": int(ys.min()),
            "cx": round(float(low.mean()), 1), "face": 1}  # the camera sees them facing right
    (out / "meta.json").write_text(json.dumps(info, indent=1))
    return info


def sheet(land: str, ids: list, app: bool = False) -> None:
    if app:  # every app frame, from the raw meta (public/sprites has no meta.json)
        rows = [(a, json.loads((APP_SRC / a / "meta.json").read_text())["poses"]) for a in ids if (APP_OUT / a / "mouth_F.webp").exists() and (APP_SRC / a / "meta.json").exists()]
    else:
        rows = [(a, json.loads((OUT / a / "meta.json").read_text())["poses"]) for a in ids if (OUT / a / "meta.json").exists()]
    if not rows:
        return
    T, lab = 132, 70
    cols = max(len(p) for _, p in rows)
    im = Image.new("RGB", (lab + T * cols, T * len(rows)), (226, 236, 222))
    d = ImageDraw.Draw(im)
    for r, (a, poses) in enumerate(rows):
        d.text((6, r * T + T // 2 - 6), a, fill=(40, 30, 24))
        for c, p in enumerate(poses):
            t = Image.open((APP_OUT if app else OUT) / a / f"{p}.webp").convert("RGBA").resize((T, T), Image.LANCZOS)
            im.paste(t, (lab + c * T, r * T), t)
            d.text((lab + c * T + 3, r * T + 2), p, fill=(90, 90, 90))
    (OUT / "sheets").mkdir(parents=True, exist_ok=True)
    im.save(OUT / "sheets" / f"{'app-' if app else ''}{land}.webp", quality=82)


def main() -> None:
    argv = sys.argv[1:]
    L = lands()
    want = argv[argv.index("--ids") + 1].split(",") if "--ids" in argv else [a for v in L.values() for a in v]
    app = "--app" in argv
    src, dst = (APP_SRC, APP_OUT) if app else (SRC, OUT)
    done = [a for a in want if (src / a / "meta.json").exists()]  # animals whose frames exist
    if "--sheets-only" not in argv:  # --sheets-only: redraw the land sheets from what is already packed
        for a in done:  # pack each animal's frames
            pack(a, src, dst)
    if "--no-sheets" in argv:  # --no-sheets: parallel packers each hold only some animals, so one later call draws the sheets
        print(f"[pack] {len(done)} of {len(want)} animals packed into {dst.relative_to(ROOT)} (no sheets)")  # report
        return  # sheets come from the --sheets-only call
    for land, ids in L.items():
        if not app or set(ids) & set(done):
            sheet(land, [a for a in ids if not app or a in done], app)
    print(f"[pack] {len(done)} of {len(want)} animals packed into {dst.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
