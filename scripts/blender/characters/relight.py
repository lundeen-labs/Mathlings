"""Render a rigged 3D chibi under a land's light (GPU brief §4.2): the sprite frames the app plays, plus the
shadow it casts on the ground, all from one fixed camera so pack_relit.py can anchor them like pack.py does.

  blender -b art/blender/<id>.blend -P scripts/blender/characters/relight.py -- --id pixel --land waterfall

Writes to E:/tmp/relight/<id>-<land>/: idle_01..04, blink_01, celebrate1_01..04 and shadow (transparent
PNGs, 1056 px). The .blend must hold the animal's meshes, its armature and the actions idle, blink and cheer.
"""

from __future__ import annotations  # type hints may name classes before they exist

import sys  # argument parsing after Blender's "--"
from pathlib import Path  # file paths

import bpy  # Blender's Python API

sys.path.insert(0, str(Path(__file__).resolve().parent))  # so the kit modules import
import chibi_kit as kit  # noqa: E402  GPU setup
import chibi_render as rnd  # noqa: E402  camera and render
import land_light  # noqa: E402  the land's light rig

PX = 1056  # render size: 4x the 264 px sprite, so the packer downsamples cleanly
SAMPLES = 96  # path-tracing samples per frame (denoised)
#: Output name -> (action, frame). idle samples the 4 s loop at its quarters; blink is its shut middle;
#: celebrate1 is the cheer: crouch, take-off, top of the hop, landing.
FRAMES = {
    "idle_01": ("idle", 0), "idle_02": ("idle", 24), "idle_03": ("idle", 48), "idle_04": ("idle", 72),  # breathing loop
    "blink_01": ("blink", 6),  # lids shut
    "celebrate1_01": ("cheer", 5), "celebrate1_02": ("cheer", 12), "celebrate1_03": ("cheer", 18), "celebrate1_04": ("cheer", 29),  # the hop
}


def main() -> None:
    """Light the open .blend for the land, then render every frame and the shadow."""
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []  # arguments after "--"
    aid = argv[argv.index("--id") + 1]  # the animal
    land = argv[argv.index("--land") + 1]  # the land
    out = Path(r"E:\tmp\relight") / f"{aid}-{land}"  # raw renders stay out of git (brief §3)
    scene = kit.gpu(bpy.context.scene)  # Cycles on the GPU (a preference, not stored in the .blend)
    spec = land_light.rig(land)  # the land's light rig
    arm = next(ob for ob in scene.objects if ob.type == "ARMATURE")  # the animal's rig
    figure = [ob for ob in scene.objects if ob.type == "MESH"]  # every visible part of the animal
    ground = land_light.light(scene, spec)  # lights, ambient and the shadow-catching ground
    arm.animation_data.action = bpy.data.actions["idle"]  # frame the camera on the resting pose
    scene.frame_set(0)  # first idle frame
    cam = spec["camera"]  # the land's view
    rnd.camera(scene, figure, azimuth=cam["azimuth"], elevation=cam["elevation"], margin=1.5)  # room above for the hop
    ground.hide_render = True  # the sprite frames hold the animal alone
    for name, (act, frame) in FRAMES.items():  # every sprite frame
        arm.animation_data.action = bpy.data.actions[act]  # its action
        scene.frame_set(frame)  # its moment
        rnd.render(scene, out / f"{name}.png", px=PX, samples=SAMPLES)  # render it
    arm.animation_data.action = bpy.data.actions["idle"]  # the shadow is cast by the resting pose
    scene.frame_set(0)  # first idle frame
    ground.hide_render = False  # the ground catches the shadow
    for ob in figure:  # the animal still casts its shadow but is not drawn
        ob.visible_camera = False  # hidden from the camera only
    rnd.render(scene, out / "shadow.png", px=PX, samples=SAMPLES)  # the shadow alone
    print(f"[relight] {aid} in {land}: {len(FRAMES)} frames + shadow -> {out}", flush=True)  # report


if __name__ == "__main__":  # run under Blender
    main()  # go
