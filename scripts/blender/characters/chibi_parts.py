"""Rigid face parts of a 3D chibi and its export (GPU brief §4.1 steps 2 and 6): eyeballs with irises and
two highlights each, eyelids that swing on their own bone, an open smile with a tongue, plus where the skin
surface is, the tail's bone points, the glTF export and saving the .blend.

Runs inside Blender 4.2+ (bpy). Knows no animal.
"""

from __future__ import annotations  # type hints may name classes before they exist

import math  # angles
import shutil  # copying the .blend
from pathlib import Path  # file paths
from typing import Sequence  # type hints

import bmesh  # trimming spheres into caps and domes
import bpy  # Blender's Python API
from mathutils import Vector  # vectors

import chibi_kit as kit  # ellipsoids and the spiral maths
import chibi_paint as paint  # flat materials

GLB_LIMIT = 2 * 1024 * 1024  # bytes: public/models/<id>.glb must stay under 2 MB (brief §4.1 step 6)
BLEND_LIMIT = 25 * 1024 * 1024  # bytes: no file over 25 MB goes into git (brief §3)


def surface_y(body: bpy.types.Object, x: float, z: float) -> float:
    """The front-most skin point's Y at (x, z): a ray from in front (-Y) toward +Y. The body is unrotated."""
    hit, loc, _n, _i = body.ray_cast(Vector((x, -5.0, z)), Vector((0.0, 1.0, 0.0)))  # cast into the body
    if not hit:  # the ray missed the body
        raise ValueError(f"no skin at x={x}, z={z}")  # a design error: say where
    return loc.y  # front surface position


def _cut(ob: bpy.types.Object, axis: int, at: float, keep_below: bool) -> None:
    """Slice `ob` with the plane where local coordinate `axis` (0 x, 1 y, 2 z) equals `at`, and keep the part
    below it (keep_below) or above it. A true plane cut, so the new edge is a clean circle, not stair steps."""
    normal = Vector((0.0, 0.0, 0.0))  # the plane's normal
    normal[axis] = 1.0  # along the chosen axis
    point = normal * at  # a point on the plane
    bm = bmesh.new()  # builder
    bm.from_mesh(ob.data)  # load
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]  # everything
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=point, plane_no=normal, clear_outer=keep_below, clear_inner=not keep_below)  # cut and drop one side
    bm.to_mesh(ob.data)  # write back
    bm.free()  # release


def _solidify(ob: bpy.types.Object, thickness: float) -> None:
    """Give an open shell `thickness` (applied), so it has a back and casts a proper shadow."""
    mod = ob.modifiers.new("thickness", "SOLIDIFY")  # shell thickness
    mod.thickness = thickness  # how thick
    mod.offset = -1.0  # grow inward
    bpy.context.view_layer.objects.active = ob  # applied on the active object
    bpy.ops.object.modifier_apply(modifier=mod.name)  # bake it


def eyes(body: bpy.types.Object, aid: str, centres: Sequence[Sequence[float]], radius: float, iris: str,
         white: str = "#FBFBF8", lid_colour: str | None = None, lid_open_deg: float = -58.0) -> dict:
    """One eye per centre: a white eyeball, an iris cap on its front, two highlights (big upper-left, small
    lower-right, the same on both eyes, as the sprites draw them), and an upper lid dome tipped back
    `lid_open_deg` degrees at rest. Returns {"L"/"R": {"ball": [eyeball, iris, highlight, highlight], "lid": lid}}."""
    out = {}  # result per side
    lid_mat = paint.flat_principled(f"{aid} lid", lid_colour or "#1FA58A", rough=0.38, coat=0.5)  # skin-coloured lid
    for c in centres:  # each eye
        side = "L" if c[0] > 0 else "R"  # +X is the character's left (it faces -Y)
        ball = kit.ellipsoid(f"{aid} eyeball {side}", c, (radius,) * 3, segs=24, rings=12)  # the eyeball (mostly hidden by its turret and iris)
        ball.data.materials.append(paint.flat_principled(f"{aid} eye white", white, rough=0.15, coat=1.0))  # glossy white
        cap = kit.ellipsoid(f"{aid} iris {side}", c, (radius * 1.012,) * 3, segs=48, rings=24)  # a skin just over the ball
        _cut(cap, 1, -radius * 0.42, keep_below=True)  # keep the front cap: the iris disc, about 70% of the eye's width
        cap.data.materials.append(paint.flat_principled(f"{aid} iris", iris, rough=0.08, coat=1.0))  # dark glossy iris
        hl = []  # highlights
        for off, r in (((-0.32, -0.92, 0.34), 0.21), ((0.30, -0.94, -0.22), 0.09)):  # big upper-left, small lower-right
            d = Vector(off).normalized()  # direction on the eyeball
            h = kit.ellipsoid(f"{aid} highlight {side}", Vector(c) + d * radius * 1.0, (radius * r, radius * r * 0.25, radius * r), segs=12, rings=6)  # flat white dot: a coarse sphere is enough at this size
            h.data.materials.append(paint.flat_principled(f"{aid} highlight", "#FFFFFF", rough=0.0, emission=2.0))  # always reads white
            hl.append(h)  # keep it
        lid = kit.ellipsoid(f"{aid} eyelid {side}", c, (radius * 1.16,) * 3, segs=24, rings=12)  # the lid dome: its inside clears the highlights when shut
        _cut(lid, 2, -radius * 0.05, keep_below=False)  # keep the upper half
        _solidify(lid, radius * 0.06)  # give it thickness
        lid.data.materials.append(lid_mat)  # skin colour
        lid.rotation_euler.x = math.radians(lid_open_deg)  # tipped back: the eye is open at rest
        out[side] = {"ball": [ball, cap, *hl], "lid": lid}  # this side's parts
    return out  # both eyes


def smile(body: bpy.types.Object, aid: str, centre_x: float, z: float, width: float, colour: str, tongue: str) -> list:
    """A wide open smile on the snout front at height `z`: a D-shaped dark mouth (flat top, round bottom)
    pressed into the skin, and a pink tongue in its lower half. Returns [mouth, tongue]."""
    y = surface_y(body, centre_x, z - width * 0.2)  # skin front at the mouth
    mouth = kit.ellipsoid(f"{aid} mouth", (centre_x, y + 0.012, z), (width, 0.035, width * 0.5), segs=24, rings=12)  # the mouth shape
    _cut(mouth, 2, width * 0.06, keep_below=True)  # flat top: the upper lip line
    mouth.data.materials.append(paint.flat_principled(f"{aid} mouth", colour, rough=0.5))  # dark inside of the mouth
    tg = kit.ellipsoid(f"{aid} tongue", (centre_x, y + 0.002, z - width * 0.28), (width * 0.5, 0.025, width * 0.2), segs=16, rings=8)  # tongue
    tg.data.materials.append(paint.flat_principled(f"{aid} tongue", tongue, rough=0.35, coat=0.3))  # pink
    return [mouth, tg]  # both parts


def tail_points(tail: dict, n: int) -> list[tuple[float, float, float]]:
    """`n` points along the tail spiral of `tail` (the kwargs given to kit.spiral_tail), root to tip."""
    pts = kit.spiral_points(tail["start"], tail["back"], tail["centre_z"], tail["turns"], tail["r0"], tail["r1"], 400)  # dense samples
    lengths = [0.0]  # running arc length
    for a, b in zip(pts, pts[1:]):  # each segment
        lengths.append(lengths[-1] + (b - a).length)  # add its length
    out = []  # evenly spaced points
    for i in range(n):  # n points along the length
        target = lengths[-1] * i / (n - 1)  # arc length wanted
        j = min(range(len(lengths)), key=lambda k: abs(lengths[k] - target))  # nearest sample
        out.append(tuple(pts[j]))  # take it
    return out  # root to tip


def export_glb(path: Path, arm: bpy.types.Object) -> int:
    """Write the whole scene (mesh, rig, every action) to `path` as glTF binary, Y up, no Draco, WebP
    textures; returns its size in bytes and fails if it is over GLB_LIMIT."""
    path.parent.mkdir(parents=True, exist_ok=True)  # make public/models
    bpy.ops.export_scene.gltf(  # the built-in glTF exporter
        filepath=str(path),  # destination
        export_format="GLB",  # one binary file
        export_yup=True,  # glTF convention
        export_apply=True,  # bake any remaining modifiers (not the armature)
        export_animations=True,  # include the actions
        export_animation_mode="ACTIONS",  # one glTF animation per action
        export_force_sampling=True,  # sample constraints (the eyes' aim) into plain keys
        export_draco_mesh_compression_enable=False,  # Draco off (brief)
        export_image_format="WEBP",  # small textures (EXT_texture_webp; three.js reads it)
        export_image_quality=90,  # WebP quality
        export_cameras=False,  # no cameras
        export_lights=False,  # no lights
    )
    size = path.stat().st_size  # bytes written
    print(f"[export] {path.name}: {size / 1024:.0f} KB", flush=True)  # report
    if size > GLB_LIMIT:  # over budget
        raise RuntimeError(f"{path.name} is {size / 1048576:.2f} MB, over the 2 MB limit")  # fail loudly
    return size  # bytes


def save_blend(aid: str, root: Path) -> Path:
    """Save the .blend with its images packed to E:/art/<id>.blend, and copy it to art/blender/<id>.blend
    when it is under BLEND_LIMIT. Returns where the repo copy is (or the E:/art path when too big)."""
    bpy.ops.file.pack_all()  # pack textures into the file
    art = Path(r"E:\art") / f"{aid}.blend"  # the working copy outside git
    art.parent.mkdir(parents=True, exist_ok=True)  # make E:/art
    bpy.ops.wm.save_as_mainfile(filepath=str(art), compress=True, copy=True)  # compressed save
    size = art.stat().st_size  # bytes
    if size < BLEND_LIMIT:  # small enough for git
        dest = root / "art" / "blender" / f"{aid}.blend"  # repo copy
        dest.parent.mkdir(parents=True, exist_ok=True)  # make art/blender
        shutil.copyfile(art, dest)  # copy it in
        print(f"[blend] {dest} ({size / 1048576:.1f} MB)", flush=True)  # report
        return dest  # repo copy
    print(f"[blend] {art} is {size / 1048576:.1f} MB: kept out of git", flush=True)  # too big
    return art  # outside copy
