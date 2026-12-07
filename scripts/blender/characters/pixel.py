"""Pixel the Chameleon as a rigged 3D chibi (GPU brief §4.1). Rerunnable:

  blender -b --factory-startup -P scripts/blender/characters/pixel.py -- [--out E:/tmp/pixel3d]

Builds his body from his sprite's design (public/sprites/pixel/idle_01.webp): big round head with a small
casque curling back, huge turret eyes with navy irises and two highlights, a wide open smile with a pink
tongue, pink blush cheeks, light speckles, a tail curled into a tight spiral, four short legs. Base
colour is neutral teal #1FA58A (the app tints him). Then: one symmetric mesh under 15k triangles, separate
eyeballs, irises and lids, a baked 1024 colour + roughness texture, the rig and the five actions, and
public/models/pixel.glb. Check renders go to --out (E:/tmp/pixel3d by default).
"""

from __future__ import annotations  # type hints may name classes before they exist

import sys  # argument parsing after Blender's "--"
from pathlib import Path  # file paths

import bpy  # Blender's Python API
from mathutils import Vector  # vectors

HERE = Path(__file__).resolve().parent  # scripts/blender/characters
sys.path.insert(0, str(HERE))  # so the kit modules import
import chibi_kit as kit  # noqa: E402  geometry
import chibi_paint as paint  # noqa: E402  colour fields and baking
import chibi_parts as parts  # noqa: E402  eyes, mouth, export
import chibi_rig as rig  # noqa: E402  armature and actions
import chibi_render as rnd  # noqa: E402  check renders

ROOT = HERE.parents[2]  # the repo root
ID = "pixel"  # the animal id
TEAL = "#1FA58A"  # neutral teal base (brief §4.1 step 5)
BELLY = "#9BE3C6"  # the lighter belly of idle_01
SPOT = "#86E0C4"  # the soft lighter speckles all over him
BLUSH = "#F58FA0"  # pink cheeks
BUDGET = 15000  # triangle budget for the whole figure (brief §4.1 step 2)
BODY_BUDGET = 10000  # the skin's share; eyes, lids and mouth take the rest (~4.9k)

# ---- shape: (centre, reach, (sx, sy, sz) stretch, stiffness); the character faces -Y, Z up, ~1 m tall ----
EYE_C = (0.16, -0.21, 0.74)  # left eyeball centre (the right one mirrors it)
EYE_R = 0.135  # eyeball radius: huge, as the sprite draws them
FRONT_Y, BACK_Y = 0.06, 0.30  # where the front and back legs stand
BLOBS = [
    ((0.0, -0.03, 0.66), 0.47, (1.12, 1.0, 0.95), 2.0),  # head: over half his height, as in the sprite
    ((0.0, -0.24, 0.54), 0.25, (1.25, 0.9, 0.8), 2.0),  # snout and smile area
    ((0.0, 0.06, 0.94), 0.22, (0.75, 1.25, 0.72), 2.4),  # casque: a broad, low rounded crest on top of the head
    ((0.0, 0.24, 1.0), 0.11, (0.7, 1.0, 0.9), 2.4),  # the casque's rounded curl tipping back
    ((EYE_C[0], -0.16, EYE_C[2]), 0.20, (1.0, 1.0, 1.0), 2.2),  # left eye turret (the eyeball sits in it)
    ((-EYE_C[0], -0.16, EYE_C[2]), 0.20, (1.0, 1.0, 1.0), 2.2),  # right eye turret
    ((0.0, 0.10, 0.42), 0.18, (1.0, 1.0, 1.0), 2.0),  # neck
    ((0.0, 0.19, 0.27), 0.25, (0.95, 1.1, 0.85), 2.0),  # body: short, round and low
    ((0.0, 0.14, 0.21), 0.18, (1.0, 1.0, 1.0), 2.0),  # belly
]
for sx in (1, -1):  # both sides of the legs
    for y in (FRONT_Y, BACK_Y):  # front and back legs
        BLOBS += [
            ((0.13 * sx, y, 0.17), 0.115, (0.9, 0.9, 1.1), 2.6),  # upper leg: short and plump
            ((0.15 * sx, y - 0.02, 0.115), 0.10, (0.95, 0.95, 1.0), 2.6),  # knee: bridges upper and lower so the leg is one soft tube
            ((0.16 * sx, y - 0.04, 0.07), 0.095, (0.95, 0.95, 1.0), 2.6),  # lower leg
            ((0.17 * sx, y - 0.08, 0.032), 0.10, (1.15, 1.35, 0.55), 2.6),  # foot: a round paw
        ]

TAIL = dict(start=Vector((0.0, 0.36, 0.25)), back=0.26, centre_z=0.22, turns=1.7, r0=0.15, r1=0.03, thick0=0.07, thick1=0.022)  # the spiral tail


def build_body() -> bpy.types.Object:
    """Blobs + tail melted into one symmetric skin under the triangle budget, UV-unwrapped."""
    blob = kit.blob_body(f"{ID} blobs", BLOBS, resolution=0.018)  # soft body
    tail = kit.spiral_tail(f"{ID} tail", **TAIL)  # curled tail
    body = kit.fuse(ID, [blob, tail], voxel=0.008)  # one watertight skin
    kit.symmetrize(body)  # exact mirror symmetry
    tris = kit.decimate_to(body, BODY_BUDGET)  # under the skin's share
    print(f"[pixel] body: {tris} triangles", flush=True)  # report
    kit.smart_uv(body)  # UVs for baking
    return body  # the skin


def paint_body(body: bpy.types.Object, out_tex: Path) -> None:
    """Belly, back spots and cheek blush over the teal, baked to 1024 textures."""
    cheek_y = parts.surface_y(body, 0.22, 0.56)  # where the cheek surface is, front to back
    layers = [  # painted over the base, in order; the last item of each is its roughness
        ("toward", BELLY, (0.0, -0.35, -1.0), 0.15, 0.55, 0.55),  # lighter belly and chin
        ("spots", SPOT, 26.0, 0.24, (0.0, 0.3, 1.0), 0.0, 0.45),  # light speckles over the head and back, as on the sprite
        ("dot", BLUSH, (0.22, cheek_y, 0.56), (0.06, 0.05, 0.04), 0.5, 0.5),  # left cheek blush
        ("dot", BLUSH, (-0.22, cheek_y, 0.56), (0.06, 0.05, 0.04), 0.5, 0.5),  # right cheek blush
    ]
    paint.paint_and_bake(body, TEAL, 0.38, layers, out_tex)  # bake and swap in the final material


def bones() -> list:
    """The rig of brief §4.1 step 4: root, spine x3, head, jaw, eyes with aims, lids, 12 tail bones, 4 legs, casque."""
    b = [  # (name, head, tail, parent, deform)
        ("root", (0, 0.2, 0), (0, 0.2, 0.1), None, False),  # moves the whole animal
        ("spine_01", (0, 0.32, 0.29), (0, 0.24, 0.32), "root", True),  # hips
        ("spine_02", (0, 0.24, 0.32), (0, 0.14, 0.36), "spine_01", True),  # middle
        ("spine_03", (0, 0.14, 0.36), (0, 0.04, 0.44), "spine_02", True),  # chest
        ("head", (0, 0.04, 0.44), (0, 0.0, 0.78), "spine_03", True),  # head
        ("jaw", (0, -0.04, 0.51), (0, -0.34, 0.48), "head", True),  # lower snout and mouth
        ("casque", (0, 0.08, 0.84), (0, 0.20, 1.04), "head", True),  # crest
    ]
    for side, sx in (("L", 1), ("R", -1)):  # both eyes and lids
        c = (EYE_C[0] * sx, EYE_C[1], EYE_C[2])  # eyeball centre
        b += [
            (f"eye_{side}", c, (c[0], c[1] - 0.15, c[2]), "head", False),  # turns the eyeball (rigid part)
            (f"eye_target_{side}", (c[0], -1.2, c[2]), (c[0], -1.3, c[2]), "head", False),  # where that eye looks
            (f"eyelid_{side}", c, (c[0], c[1], c[2] + 0.15), "head", False),  # swings the lid over the eye
        ]
        for leg, y, parent in (("front", FRONT_Y, "spine_03"), ("back", BACK_Y, "spine_01")):  # four legs
            b += [
                (f"{leg}_upper_{side}", (0.11 * sx, y, 0.27), (0.15 * sx, y - 0.03, 0.13), parent, True),  # thigh
                (f"{leg}_lower_{side}", (0.15 * sx, y - 0.03, 0.13), (0.16 * sx, y - 0.06, 0.04), f"{leg}_upper_{side}", True),  # shin
                (f"{leg}_foot_{side}", (0.16 * sx, y - 0.06, 0.04), (0.17 * sx, y - 0.14, 0.02), f"{leg}_lower_{side}", True),  # foot
            ]
    pts = parts.tail_points(TAIL, 13)  # 13 points along the tail make 12 bones
    for i in range(12):  # the tail chain
        b.append((f"tail_{i + 1:02d}", pts[i], pts[i + 1], "spine_01" if i == 0 else f"tail_{i:02d}", True))  # one link
    return b  # every bone


def main() -> None:
    """Build, paint, rig, animate, export and render Pixel."""
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []  # arguments after "--"
    out = Path(argv[argv.index("--out") + 1]) if "--out" in argv else Path(r"E:\tmp\pixel3d")  # check render folder
    scene = kit.reset()  # empty file, Cycles on the GPU
    body = build_body()  # the skin
    paint_body(body, out / "textures")  # textures
    eyes = parts.eyes(body, ID, [EYE_C, (-EYE_C[0], EYE_C[1], EYE_C[2])], radius=EYE_R, iris="#1B2A4E")  # eyeballs, irises, lids
    mouth = parts.smile(body, ID, centre_x=0.0, z=0.50, width=0.16, colour="#6B1F2A", tongue="#F07C93")  # open smile and tongue
    figure = [body, *eyes["L"]["ball"], *eyes["R"]["ball"], eyes["L"]["lid"], eyes["R"]["lid"], *mouth]  # everything visible
    total = sum(kit.triangles(ob) for ob in figure)  # the whole character's triangles
    print(f"[pixel] figure: {total} triangles (budget {BUDGET})", flush=True)  # report
    if total >= BUDGET:  # over the brief's limit
        raise RuntimeError(f"figure has {total} triangles, budget {BUDGET}")  # fail loudly
    arm = rig.armature(f"{ID} rig", bones())  # the armature
    rig.skin(body, arm)  # bind the skin
    for side in ("L", "R"):  # rigid eye parts
        for ob in eyes[side]["ball"]:  # eyeball, iris and highlights
            rig.pin(ob, arm, f"eye_{side}")  # turn with the eye bone
        rig.pin(eyes[side]["lid"], arm, f"eyelid_{side}")  # the lid swings on its own bone
        rig.aim(arm, f"eye_{side}", f"eye_target_{side}")  # the eye looks at its target
    for ob in mouth:  # mouth and tongue
        rig.pin(ob, arm, "jaw")  # open with the jaw
    import pixel_actions  # noqa: E402  the five actions (own file: keeps this one short)

    pixel_actions.add_all(arm)  # idle, blink, look, cheer, curl
    parts.export_glb(ROOT / "public" / "models" / f"{ID}.glb", arm)  # glTF binary
    parts.save_blend(ID, ROOT)  # the .blend: in art/blender if small enough, else E:/art
    rnd.studio(scene)  # neutral light for the checks
    arm.animation_data.action = bpy.data.actions["idle"]  # pose him in idle
    scene.frame_set(0)  # first idle frame
    rnd.camera(scene, figure, azimuth=-28, elevation=10)  # roughly the sprite's three-quarter view
    rnd.render(scene, out / "idle_01_pose.png", px=900, samples=128)  # the pose render
    rnd.turntable(scene, figure, out)  # 8 views around him
    for name, frame in (("cheer", 18), ("curl", 24), ("look", 12)):  # mid-action frames: do the weights hold?
        arm.animation_data.action = bpy.data.actions[name]  # that action
        scene.frame_set(frame)  # its middle
        rnd.camera(scene, figure, azimuth=-40, elevation=10)  # a three-quarter view
        rnd.render(scene, out / f"check_{name}.png", px=512, samples=48)  # deformation check render
    print("[pixel] done", flush=True)  # finished


if __name__ == "__main__":  # run under Blender
    main()  # go
