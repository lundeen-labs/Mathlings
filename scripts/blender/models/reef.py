"""Coral Reef pieces (Shell Beach, Kelp Forest).

  shell   the scallop Shell Beach's clam seesaw weighs: a ribbed coral fan on peach hinge ears

Every builder takes the state (None for the base picture) and returns what to frame. Sizes are the
largest the app draws the piece on screen, in CSS px: the clam seesaw's weight is a 26 scene-px disc
(`scenes/balanceScene.ts` WEIGHT_R 13) on a board drawn at up to 2x (`game/Stage.tsx` MAX_SCALE).

Axes: X right, Z up, -Y toward the camera (a front view; `view` in ASSETS tilts it).
Render: npm run art:pieces -- reef   (docs/product/piece-art-pipeline.md)
"""

from __future__ import annotations

import math

import bmesh
import bpy

import stylekit as kit

FAMILY = "reef"
#: The look-at-it composite: Shell Beach on the reef painting (stage at x 310, y 735 of 1664 x 928).
PREVIEW_BACKDROP = "sprites/lands/reef/map.webp"
PREVIEW_FOCUS = (0.19, 0.74)
PREVIEW_CHARACTER = "sprites/shelly/idle_01.webp"

# ---- shell --------------------------------------------------------------------------------------

RIBS = 7
#: The ears' depth and how far in front of the fan they stand (they cover its apex).
EAR_DEPTH = 0.14
EAR_Y = -0.11


def _smoothstep(a: float, b: float, x: float) -> float:
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _scallop_point(u: float, v: float) -> tuple[float, float, float]:
    """A point of the fan's face. u: 0 at the hinge to 1 at the rim; v: -1 (left side) to 1 (right).

    The outline is the scallop's: nearly a circle through the hinge (r = cos(theta) about the hinge),
    each rib ending in a bump on the rim. The face domes toward the camera and the ribs rise out of a
    smooth beak, so the hinge end has no crease for the shade band to catch.
    """
    theta = v * math.radians(60)
    s = (v + 1) / 2 * RIBS  # a rib crest at every half step
    crest = abs(math.sin(math.pi * s)) ** 0.9  # 1 on a rib, 0 in a groove
    rim = (0.93 + 0.07 * crest) * math.cos(theta) ** 0.62
    r = (0.12 + 0.88 * u) * rim  # starts just above the hinge: the ears hide the apex
    falloff = max(0.0, 1.0 - abs(v) ** 2.6) ** 0.55  # flattens toward the side edges
    dome = 0.24 * (u**0.85) * (1.0 - 0.7 * u**2.0) * falloff
    rib = 0.055 * crest * _smoothstep(0.08, 0.48, u) * falloff
    return r * math.sin(theta), -(dome + rib), r * math.cos(theta)


def _fan(nu: int = 36, per_rib: int = 10) -> bpy.types.Object:
    """The ribbed face given a body (a Solidify slab), so the rim is a rounded edge and not a blade:
    a blade-thin edge would make the ink hull spike."""
    nv = RIBS * per_rib
    verts = [_scallop_point(i / nu, -1 + 2 * j / nv) for i in range(nu + 1) for j in range(nv + 1)]
    faces = []
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + nv + 1, a + nv + 2, a + 1))  # wound to face the camera (-Y)
    obj = kit.mesh_object("scallop fan", verts, faces)
    body = obj.modifiers.new("body", "SOLIDIFY")
    body.thickness = 0.07
    body.offset = -1.0  # grows backward, away from the camera
    body.use_rim = True
    kit.subdivide(obj, 1)
    return obj


def _ears() -> bpy.types.Object:
    """The hinge ears (auricles): a chunky rounded wedge across the fan's base, the straight hinge
    line at the bottom, narrowing up into the fan, as every scallop has."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for vert in bm.verts:
        top = vert.co.z > 0
        vert.co.x *= 0.34 if top else 0.58
        vert.co.y *= EAR_DEPTH
        vert.co.z *= 0.19
    me = bpy.data.meshes.new("scallop ears")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("scallop ears", me)
    bpy.context.scene.collection.objects.link(obj)
    bevel = obj.modifiers.new("round", "BEVEL")
    bevel.width = 0.05
    bevel.segments = 5
    bevel.limit_method = "NONE"
    obj.location = (0.0, EAR_Y, 0.10)
    return obj


def shell(state: str | None):
    fan = _fan()
    kit.assign(fan, kit.toon_material("coral", gloss=0.9))
    kit.shade_smooth(fan)
    kit.add_outline(fan)
    # a soft line down every groove, so the ribs read on the lit side too (the SVG shell's rib lines)
    grooves = [
        kit.ink_stroke(
            [_scallop_point(u, 2 * k / RIBS - 1) for u in (0.22, 0.45, 0.68, 0.9)],
            weight=0.5,
            colour=kit.line_colour("coral", 0.45),
            name=f"groove {k}",
        )
        for k in range(1, RIBS)
    ]

    ears = _ears()
    kit.assign(ears, kit.toon_material("peach", gloss=0.5))
    kit.shade_smooth(ears)
    kit.add_outline(ears, weight=0.8)
    # where each ear meets the beak
    face = EAR_Y - EAR_DEPTH / 2
    seams = [
        kit.ink_stroke(
            [(sx * 0.13, face, 0.03), (sx * 0.115, face, 0.10), (sx * 0.10, face, 0.17)],
            weight=0.6,
            colour=kit.line_colour("peach", 0.35),
            name="ear seam",
        )
        for sx in (-1, 1)
    ]
    return [fan, *grooves, ears, *seams]


ASSETS = {
    "shell": {"size": 52, "build": shell},
}
