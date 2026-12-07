"""Render a 3D chibi for checking (GPU brief §4.1 step 7): a neutral studio light, an orthographic camera
framed on the character, and a turntable. Cycles on the GPU, transparent background, PNG out.

Runs inside Blender 4.2+ (bpy). Knows no animal.
"""

from __future__ import annotations  # type hints may name classes before they exist

import math  # angles
from pathlib import Path  # file paths
from typing import Sequence  # type hints

import bpy  # Blender's Python API
from mathutils import Vector  # vectors


def bounds(objs: Sequence[bpy.types.Object]) -> tuple[Vector, Vector]:
    """World-space (min corner, max corner) of the evaluated geometry of `objs`."""
    dg = bpy.context.evaluated_depsgraph_get()  # evaluated scene (modifiers, armature pose)
    lo = Vector((1e9, 1e9, 1e9))  # running minimum
    hi = Vector((-1e9, -1e9, -1e9))  # running maximum
    for ob in objs:  # every object
        if ob.type != "MESH":  # only meshes have vertices to measure
            continue  # skip armatures and lights
        ev = ob.evaluated_get(dg)  # evaluated copy
        me = ev.to_mesh()  # its mesh
        for v in me.vertices:  # every vertex
            p = ev.matrix_world @ v.co  # in world space
            lo = Vector(map(min, lo, p))  # grow the minimum
            hi = Vector(map(max, hi, p))  # grow the maximum
        ev.to_mesh_clear()  # free the temporary mesh
    return lo, hi  # the box


def studio(scene: bpy.types.Scene, key_dir=(-0.6, -0.5, 0.65), key=3.0, fill=0.9, rim=2.0, world=0.35) -> None:
    """A neutral three-light studio (key upper-left front, fill right, rim behind) and a grey world, so the
    model's own colours read true for the side-by-side with the sprite."""
    for name, d, e in (("key", key_dir, key), ("fill", (0.8, -0.4, 0.2), fill), ("rim", (0.3, 0.9, 0.6), rim)):  # the three suns
        li = bpy.data.lights.new(name, "SUN")  # a sun lamp
        li.energy = e  # strength
        li.angle = math.radians(8)  # slightly soft shadows
        ob = bpy.data.objects.new(name, li)  # its object
        scene.collection.objects.link(ob)  # into the scene
        ob.rotation_euler = (-Vector(d)).to_track_quat("-Z", "Y").to_euler()  # shine from direction d toward the origin
    w = bpy.data.worlds.new("studio")  # a world
    w.use_nodes = True  # node based
    bg = w.node_tree.nodes["Background"]  # its background node
    bg.inputs["Color"].default_value = (0.8, 0.82, 0.85, 1)  # pale grey-blue sky light
    bg.inputs["Strength"].default_value = world  # ambient level
    scene.world = w  # use it


def camera(scene: bpy.types.Scene, objs, azimuth: float, elevation: float, margin: float = 1.08) -> bpy.types.Object:
    """An orthographic camera looking at the centre of `objs` from `azimuth` degrees (0 = from the front,
    -Y; positive swings to the character's left) and `elevation` degrees up, framing them with `margin`."""
    lo, hi = bounds(objs)  # the character's box
    centre = (lo + hi) / 2  # aim point
    size = max((hi - lo).length, 1e-3)  # the box diagonal: a safe distance and clip range
    az, el = math.radians(azimuth), math.radians(elevation)  # to radians
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))  # from the centre toward the camera
    right = Vector((0.0, 0.0, 1.0)).cross(d).normalized()  # the picture's horizontal axis
    up = d.cross(right).normalized()  # the picture's vertical axis
    corners = [Vector((x, y, z)) - centre for x in (lo.x, hi.x) for y in (lo.y, hi.y) for z in (lo.z, hi.z)]  # the box corners
    span = max(max(abs(c.dot(right)) for c in corners), max(abs(c.dot(up)) for c in corners)) * 2  # the box as seen: widest side
    cam = bpy.data.cameras.new("check camera")  # camera data
    cam.type = "ORTHO"  # orthographic, like the sprites
    cam.ortho_scale = max(span, 1e-3) * margin  # frame just the visible box, plus the margin
    ob = bpy.data.objects.new("check camera", cam)  # its object
    scene.collection.objects.link(ob)  # into the scene
    ob.location = centre + d * size * 4  # far enough to clear everything
    ob.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()  # look back at the centre, Z up
    cam.clip_end = size * 10  # see the whole character
    scene.camera = ob  # make it the render camera
    return ob  # the camera object


def render(scene: bpy.types.Scene, path: Path, px: int = 768, samples: int = 96) -> Path:
    """Render the scene's camera to a transparent PNG at `px` x `px`."""
    scene.render.resolution_x = scene.render.resolution_y = px  # square
    scene.render.resolution_percentage = 100  # full size
    scene.render.film_transparent = True  # alpha background
    denoiser = bool(getattr(bpy.app.build_options, "openimagedenoise", False))  # distro builds (Debian, Ubuntu) ship without it
    scene.cycles.samples = samples if denoiser else samples * 3  # without the denoiser, more samples clean the noise instead
    scene.cycles.use_denoising = denoiser  # clean the noise where the build can
    scene.view_settings.view_transform = "Standard"  # plain sRGB, so painted colours stay their hex
    scene.render.image_settings.file_format = "PNG"  # format
    scene.render.image_settings.color_mode = "RGBA"  # with alpha
    path.parent.mkdir(parents=True, exist_ok=True)  # make the folder
    scene.render.filepath = str(path)  # where
    bpy.ops.render.render(write_still=True)  # go
    return path  # the file


def turntable(scene: bpy.types.Scene, objs, out_dir: Path, views: int = 8, elevation: float = 12.0, px: int = 512) -> list[Path]:
    """Render `views` evenly spaced azimuths around the character to out_dir/turn_<deg>.png."""
    paths = []  # rendered files
    for i in range(views):  # every view
        az = 360.0 * i / views  # its azimuth
        cam = camera(scene, objs, az, elevation)  # a camera for it
        paths.append(render(scene, out_dir / f"turn_{int(az):03d}.png", px=px, samples=48))  # render it
        bpy.data.objects.remove(cam)  # drop the camera for the next view
    return paths  # all views
