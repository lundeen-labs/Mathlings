"""Build and render the living-land animals in Blender: every pose of every animal, same model in every frame.

  blender -b --factory-startup -P scripts/blender/animals/build.py -- [--ids nell,dash] [--land waterfall] [--px 400] [--samples 64] [--poses stand_01,move_02] [--set app]

Writes art/living/<id>/<pose>.png (transparent, square, the feet on one line 7% above the bottom in every
pose) and art/living/<id>/meta.json (pose list, frame size). scripts/blender/animals/pack.py turns them into
the 264 px WebP tiles the living page reads, plus contact sheets for checking.
CPU only (Cycles); no image model, nothing downloaded.
"""

import json
import os
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import body  # noqa: E402
import kit  # noqa: E402
import poses  # noqa: E402
import specs  # noqa: E402

ROOT = HERE.parents[2]
OUT = ROOT / "art" / "living"
APP = ROOT / "art" / "app"  # --set app: the app character frames (gitignored, packed to public/sprites)
MOTION = json.loads((ROOT / "scripts" / "previews" / "living" / "motion.json").read_text())


def extent() -> tuple[float, float]:
    """Height and half-width of everything visible, in the current pose."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    top, half = 0.0, 0.0
    for ob in bpy.data.objects:
        if ob.type != "MESH" or ob.hide_render:
            continue
        ev = ob.evaluated_get(dg)
        for v in ev.data.vertices:
            w = ev.matrix_world @ v.co
            top = max(top, w.z)
            half = max(half, abs(w.x), abs(w.y) * 0.8)
    return top, half


def one(aid: str, px: int, samples: int, only: list | None = None, app: bool = False) -> None:
    t0 = time.time()
    sc = kit.reset()
    kit._MATS.clear()
    s = dict(specs.SPECS[aid])
    rig = body.build(aid, s)
    rig.mouth = {k: bpy.data.objects[f"{aid} {k}"] for k in ("mouth", "tongue") if f"{aid} {k}" in bpy.data.objects}
    poses.remember(rig)
    plan = s["plan"]
    todo = poses.app_poses(MOTION[aid], plan) if app else poses.poses_for(MOTION[aid], plan)
    # one frame size for every pose: the largest any pose needs
    need = 0.0
    for _name, fn in todo:
        poses.rest(rig)
        fn(rig)
        top, half = extent()
        need = max(need, top / 0.9, half * 2 / 0.92)
    kit.lights(sc)
    app_az = {"fish": -50.0}.get(plan, -34.0)  # app camera angle by body plan: fish three-quarter (head-on they are a disc, side-on the face turns away), the rest at 34 degrees so both eyes show and tails and wings peek out (2026-12-08)
    kit.camera(sc, need, azimuth=float(os.environ.get("ANIMAL_AZIMUTH", app_az)) if app else -42.0)  # ANIMAL_AZIMUTH overrides the angle for tests
    kit.outline(sc, need * (0.012 if app else 0.0075))  # ink rim as a share of the frame (the app's chibi line is bolder): GPU-drawn hull
    out = (APP if app else OUT) / aid
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in todo:
        if only and name not in only:  # a quick look at a few poses
            continue
        poses.rest(rig)
        fn(rig)
        kit.render(sc, out / f"{name}.png", px, samples)
    (out / "meta.json").write_text(json.dumps({"poses": [n for n, _ in todo], "frame_m": round(need, 4), "plan": plan,
                                              "rest_height_m": round(rig.height, 4)}, indent=1))
    print(f"[animals] {aid}: {len(todo)} poses in {time.time() - t0:.0f}s", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d  # noqa: E731
    ids = arg("--ids")
    land = arg("--land")
    if ids:
        todo = ids.split(",")
    elif land:
        todo = specs.LANDS[land]
    else:
        todo = [a for v in specs.LANDS.values() for a in v]
    for aid in todo:
        one(aid, int(arg("--px", 400)), int(arg("--samples", 64)), arg("--poses", "").split(",") if arg("--poses") else None,
            app=arg("--set") == "app")


if __name__ == "__main__":
    main()
