"""A land's light rig for relighting a 3D chibi (GPU brief §4.2): a warm key with real shadows, a cool fill and
a coloured bounce from the ground (no shadows), the land's ambient as the world colour, and a ground plane that
only catches shadow. Rigs are data in land_lights.json; directions there are in picture terms and are turned
into world directions from the camera here.

Runs inside Blender 4.2+ (bpy). Knows no animal and no land: the land's entry is passed in.
"""

from __future__ import annotations  # type hints may name classes before they exist

import json  # the rig file
import math  # angles
from pathlib import Path  # file paths

import bpy  # Blender's Python API
from mathutils import Vector  # vectors

RIGS = Path(__file__).resolve().parent / "land_lights.json"  # every land's light rig


def rig(land: str) -> dict:
    """The light rig for `land` from land_lights.json; fails loudly when the land has none."""
    rigs = json.loads(RIGS.read_text(encoding="utf-8"))  # all rigs
    if land not in rigs:  # no rig written for this land yet
        raise KeyError(f"no light rig for land '{land}' in {RIGS.name}")  # say which
    return rigs[land]  # this land's


def _linear(hexcol: str) -> tuple[float, float, float]:
    """An sRGB hex colour as linear RGB, which is what Blender's light and world colours expect."""
    srgb = [int(hexcol.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4)]  # 0..1 sRGB
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)  # sRGB to linear


def picture_axes(azimuth: float, elevation: float) -> tuple[Vector, Vector, Vector]:
    """(right, up, toward viewer) world vectors of a camera at `azimuth`/`elevation` degrees, matching
    chibi_render.camera's placement (0 azimuth = in front of the animal, which faces -Y)."""
    az, el = math.radians(azimuth), math.radians(elevation)  # to radians
    toward = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))  # centre to camera
    right = Vector((0.0, 0.0, 1.0)).cross(toward).normalized()  # picture right
    up = toward.cross(right).normalized()  # picture up
    return right, up, toward  # the camera's frame


def _sun(scene: bpy.types.Scene, name: str, spec: dict, axes, shadow: bool) -> None:
    """Add a sun called `name` shining FROM the picture direction in `spec` toward the animal."""
    right, up, toward = axes  # camera frame
    dx, dy, dz = spec["direction"]  # picture-space direction the light comes from
    d = (right * dx + up * dy + toward * dz).normalized()  # the same in world space
    li = bpy.data.lights.new(name, "SUN")  # a sun lamp
    li.color = _linear(spec["color"])  # its colour
    li.energy = spec["energy"]  # its strength
    li.angle = math.radians(spec.get("softness_deg", 4))  # shadow softness
    li.use_shadow = shadow  # only the key casts shadows
    ob = bpy.data.objects.new(name, li)  # its object
    scene.collection.objects.link(ob)  # into the scene
    ob.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()  # a sun shines along its -Z: point it at the animal


def light(scene: bpy.types.Scene, spec: dict) -> bpy.types.Object:
    """Light `scene` with rig `spec` and add the shadow-catching ground at Z = 0; returns the ground object."""
    axes = picture_axes(spec["camera"]["azimuth"], spec["camera"]["elevation"])  # camera frame
    _sun(scene, "key", spec["key"], axes, shadow=True)  # the land's sun: shading and the cast shadow
    _sun(scene, "fill", spec["fill"], axes, shadow=False)  # cool sky fill
    _sun(scene, "bounce", spec["bounce"], axes, shadow=False)  # light bounced up off the ground's colour
    w = bpy.data.worlds.new("land")  # the world: ambient light
    w.use_nodes = True  # node based
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")  # its background node
    bg.inputs[0].default_value = (*_linear(spec["ambient"]["color"]), 1.0)  # the land's ambient colour
    bg.inputs[1].default_value = spec["ambient"]["strength"]  # how strong
    scene.world = w  # use it
    bpy.ops.mesh.primitive_plane_add(size=8.0, location=(0.0, 0.0, 0.0))  # the ground under the feet
    ground = bpy.context.active_object  # the plane
    ground.name = "shadow catcher"  # named for what it does
    ground.is_shadow_catcher = True  # renders only the shadows that fall on it
    return ground  # the ground
