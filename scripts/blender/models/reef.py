"""Coral Reef pieces (Shell Beach, Kelp Forest, Octopus Cave, Coral Garden).

  shell        the scallop Shell Beach's clam seesaw weighs: a ribbed coral fan on peach hinge ears   52
  clam         Shell Beach's number key and number-line stop, behind a live numeral: a closed coral   96
               scallop clam whose middle stays smooth; lit, the clam has opened golden, its smooth
               inside where the numeral sits and a pearl lying low in the folded-down valve
  bubble       Kelp Forest's number key and stop: a see-through pale aqua bubble, bright rim, ink     96
               ring and gleam; lit, a lemon tint and two twinkles inside the rim
  pearl        a lustrous cream pearl (Octopus Cave's path, `game/caveArt.tsx` "pearl")               80
  pearl-gold   the golden pearl that ends each string of ten (caveArt "pearl-gold")                   80
  fish-round   Coral Garden: a round clownfish, orange with three ink-edged white bands          96 x 72
  fish-long    Coral Garden: a slim sky-blue fish, golden side stripe, forked tail               96 x 72
  fish-puffer  Coral Garden: a round golden puffer, spines round its outline, a little pout      96 x 72

Every builder takes the state (None for the base picture) and returns what to frame. Sizes are the
largest the app draws the piece on screen, in CSS px: the clam seesaw's weight is a 26 scene-px disc
(`scenes/balanceScene.ts` WEIGHT_R 13) on a board drawn at up to 2x (`game/Stage.tsx` MAX_SCALE). The
clam and bubble keys are largest as the 96 px answer slot (`manipulatives/FactRecall.tsx`; the pad keys
are 64, the number-line stops 68 and 60, `game/art.tsx` TidePool). A pearl on Octopus Cave's path is
80 scene units in a 100-unit pitch drawn at up to 100 CSS px (`manipulatives/numberPathLayout.ts`).
The fish are counters for Coral Garden, which has no board yet: their box is the largest counter the
Stage draws (a ten-frame counter, 44 scene px, at 2x), widened for a fish. All three fish share it, so
a school can mix them; the long fish is then shallower, a shape cue as well as a colour one.

Plain is the base picture (pieceSprite("clam")), lit is the "lit" state: the pipeline reserves "base"
for the default, so there is no separate "plain" file.

Axes: X right, Z up, -Y toward the camera (a front view; `view` in ASSETS tilts it).
Render: npm run art:pieces -- reef   (docs/product/piece-art-pipeline.md)
"""

from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Vector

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


# ---- clam: Shell Beach's number key and number-line stop ----------------------------------------

CLAM_RIBS = 9
#: The valve's fan angle either side of its centre line.
CLAM_SPREAD = math.radians(62)
#: The valve's shell thickness (a Solidify body: the rim is a rounded lip, never a blade).
CLAM_THICK = 0.075


def _clam_point(u: float, v: float, dome_k: float = 1.0, rib_k: float = 1.0) -> tuple[float, float, float]:
    """A point of a clam valve's outer face, standing on its hinge with the dome toward the camera.

    u: 0 at the hinge to 1 at the rim; v: -1 (left) to 1 (right). Like the shell's fan, but the ribs only
    rise from the middle of the valve outward: a numeral sits on the centre, so that stays a smooth dome.
    """
    theta = v * CLAM_SPREAD
    s = (v + 1) / 2 * CLAM_RIBS
    crest = abs(math.sin(math.pi * s)) ** 0.9
    # the scalloped edge only near the rim: the wobble carried inward would crease the smooth inside
    rim = (0.94 + 0.06 * crest * _smoothstep(0.7, 1.0, u)) * math.cos(theta) ** 0.6
    r = (0.12 + 0.88 * u) * rim
    falloff = max(0.0, 1.0 - abs(v) ** 2.6) ** 0.55
    dome = 0.22 * dome_k * (u**0.85) * (1.0 - 0.7 * u**2.0) * falloff
    rib = 0.05 * rib_k * crest * _smoothstep(0.45, 0.85, u) * falloff
    return r * math.sin(theta), -(dome + rib), r * math.cos(theta)


def _clam_valve(name: str, outer: str, inner: str, dome_k: float = 1.0, rib_k: float = 1.0, nu: int = 34, per_rib: int = 8) -> bpy.types.Object:
    """One valve: the ribbed outer face given a Solidify body that grows backward (the inside), its
    hinge at the origin. Material 0 is the outer face, 1 the inside and the lip; the ink goes last.
    rib_k 0 gives a smooth valve (only the rim keeps its scallops): an open valve shows its inside, and
    ribs would crease it, letting the ink hull through in dark streaks."""
    nv = CLAM_RIBS * per_rib
    verts = [_clam_point(i / nu, -1 + 2 * j / nv, dome_k, rib_k) for i in range(nu + 1) for j in range(nv + 1)]
    faces = []
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + nv + 1, a + nv + 2, a + 1))  # wound to face the camera (-Y)
    obj = kit.mesh_object(name, verts, faces)
    body = obj.modifiers.new("body", "SOLIDIFY")
    body.thickness = CLAM_THICK
    body.offset = -1.0
    body.use_rim = True
    body.material_offset = 1
    body.material_offset_rim = 1
    kit.subdivide(obj, 1)
    kit.assign(obj, kit.toon_material(outer, gloss=0.85))
    obj.data.materials.append(kit.toon_material(inner, gloss=0.6))
    kit.shade_smooth(obj)
    return obj


def _clam_ears(colour: str, z: float = 0.115, y: float = -0.12) -> bpy.types.Object:
    """The hinge ears: the shell's chunky rounded wedge, wider for the bigger valve."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for vert in bm.verts:
        top = vert.co.z > 0
        vert.co.x *= 0.3 if top else 0.52
        vert.co.y *= 0.14
        vert.co.z *= 0.19
    me = bpy.data.meshes.new("clam ears")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("clam ears", me)
    bpy.context.scene.collection.objects.link(obj)
    bevel = obj.modifiers.new("round", "BEVEL")
    bevel.width = 0.05
    bevel.segments = 5
    bevel.limit_method = "NONE"
    obj.location = (0.0, y, z)
    kit.assign(obj, kit.toon_material(colour, gloss=0.5))
    kit.shade_smooth(obj)
    kit.add_outline(obj, weight=0.8)
    return obj


def clam(state: str | None):
    if state == "lit":
        return _clam_open()
    front = _clam_valve("front valve", "coral", "peach")
    kit.add_outline(front)
    grooves = [
        kit.ink_stroke(
            [_clam_point(u, 2 * k / CLAM_RIBS - 1) for u in (0.58, 0.72, 0.86, 0.97)],
            weight=0.5,
            colour=kit.line_colour("coral", 0.45),
            name=f"groove {k}",
        )
        for k in range(1, CLAM_RIBS)
    ]
    ears = _clam_ears("peach")
    return [front, *grooves, ears]


def _clam_open():
    """Lit: the clam has opened. The back valve stands (leaning back) showing its smooth golden inside,
    where the numeral sits; the front valve has folded down toward the viewer, and a pearl lies at its
    lip, below the numeral."""
    lean = math.radians(CLAM_LEAN)
    back = _clam_valve("back valve", "golden", CLAM_INSIDE, dome_k=0.8, rib_k=0.0)
    back.rotation_euler = (lean, 0.0, math.pi)
    kit.add_outline(back)
    fold = math.radians(CLAM_FOLD)
    front = _clam_valve("front valve", "golden", CLAM_INSIDE, dome_k=0.8, rib_k=0.0)
    front.rotation_euler = (fold, 0.0, 0.0)
    kit.add_outline(front)
    bpy.context.view_layer.update()

    def inside(valve: bpy.types.Object, u: float, v: float, lift: float = 0.004) -> Vector:
        """A point of a valve's inner face in world space (the Solidify grows the inside along +Y)."""
        x, y, z = _clam_point(u, v, 0.8, 0.0)
        return valve.matrix_world @ Vector((x, y + CLAM_THICK + lift, z))

    # soft flutes round the standing valve's rim, clear of the numeral in the middle
    flutes = [
        kit.ink_stroke(
            [inside(back, u, 2 * k / CLAM_RIBS - 1) for u in (0.7, 0.8, 0.9, 0.97)],
            weight=0.45,
            colour=kit.line_colour(CLAM_INSIDE, 0.3),
            name=f"flute {k}",
        )
        for k in range(1, CLAM_RIBS)
    ]
    rest = inside(front, CLAM_PEARL_U, 0.0, 0.0)
    pearl = _pearl_ball("pearl", CLAM_PEARL_R, (rest.x, rest.y, rest.z + CLAM_PEARL_R * 0.8), PEARL_BODY)
    ears = _clam_ears("peach", z=CLAM_HINGE_Z, y=CLAM_HINGE_Y)  # the hinge, where the valves part
    return [back, front, *flutes, pearl, ears]


#: How far the open clam's back valve leans back, and how far the front valve has folded down (degrees).
#: At a 92 degree fold the folded lip sat on a light-band edge and re-renders flipped a few pixels (two
#: byte-different files, both looking the same); 96 is clear of it and writes identical bytes each run.
CLAM_LEAN = 40.0
CLAM_FOLD = 96.0
#: The open clam's inside: a warm golden cream (nacre).
CLAM_INSIDE = kit.mix("golden", "lemon", 0.45)
#: Where the pearl lies in the folded valve (0 hinge to 1 lip) and its radius.
CLAM_PEARL_U = 0.72
#: Where the open clam's hinge ears sit (over the valves' meeting point).
CLAM_HINGE_Z = 0.06
CLAM_HINGE_Y = -0.05
CLAM_PEARL_R = 0.13

# ---- pearl ---------------------------------------------------------------------------------------

#: A pearl's body: warm cream (caveArt's PEARL), shaded toward lavender; the golden pearl ends a string.
PEARL_BODY = "#FFF6E6"
PEARL_SHADE = "#D9C8F5"  # the palette's lavender: a nacre's cool side


def _pearl_ball(name: str, radius: float, location, body: str, shade: str = PEARL_SHADE, weight: float = 0.8) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=48, ring_count=24, location=location)
    ball = bpy.context.object
    ball.name = name
    kit.assign(ball, kit.toon_material(body, shade=shade, gloss=1.0, gloss_size=1.5))
    kit.shade_smooth(ball)
    kit.add_outline(ball, weight=weight)
    return ball


def pearl(state: str | None, body: str = PEARL_BODY, shade: str = PEARL_SHADE):
    """A lustrous pearl (Octopus Cave's path, and the open clam's): a cream ball with a cool lavender
    shade, a big wet glint and a soft warm sheen round its lower right edge."""
    ball = _pearl_ball("pearl", 1.0, (0.0, 0.0, 0.0), body, shade, weight=1.0)
    sheen_colour = kit.mix(body, "peach", 0.55)
    sheen = kit.ink_stroke(
        [_on_sphere(1.0, math.radians(a), 0.82) for a in (-8, -28, -48, -68, -86)],
        weight=1.1,
        colour=sheen_colour,
        name="sheen",
    )
    return [ball, sheen]


def pearl_gold(state: str | None):
    """The golden pearl that ends each string of ten on Octopus Cave's path (caveArt `pearl-gold`)."""
    return pearl(state, body=PEARL_GOLD, shade=kit.mix(kit.bands(PEARL_GOLD)[0], PEARL_GOLD, 0.35))


#: The golden pearl: the palette's golden, a little lighter (caveArt's GOLD_PEARL is near it).
PEARL_GOLD = kit.mix("golden", "lemon", 0.3)


def _on_sphere(radius: float, angle: float, reach: float, lift: float = 0.0) -> tuple[float, float, float]:
    """A point on a sphere's camera-facing side, at `angle` round the view (0 is right, counter-
    clockwise) and `reach` of the radius out from the centre; `lift` raises it off the surface."""
    x, z = reach * radius * math.cos(angle), reach * radius * math.sin(angle)
    y = -math.sqrt(max(0.0, radius * radius - x * x - z * z)) - lift
    return x, y, z


# ---- bubble: Kelp Forest's number key and number-line stop ----------------------------------------

#: The bubble's colours: (body tint, shade tint, rim) for plain and lit; the rim's cool side is lavender.
BUBBLE_LOOKS = {
    None: (kit.mix("aqua", "#FFFFFF", 0.56), kit.mix("aqua", "sky", 0.35), kit.mix("aqua", "#FFFFFF", 0.82)),
    "lit": (kit.mix("lemon", "#FFFFFF", 0.35), kit.mix("golden", "lemon", 0.35), kit.mix("lemon", "#FFFFFF", 0.7)),
}
#: Opacity of the bubble's body (its light, base and shade bands) and of its rim.
BUBBLE_ALPHA = (0.8, 0.76, 0.84)
BUBBLE_RIM_ALPHA = 0.95
#: Where the rim band starts: |cos| of the angle between the surface and the view below this.
BUBBLE_RIM_AT = 0.42
#: The bubble's box (CSS px) and its ink ring's weight: the ring is sized here, not by the kit.
BUBBLE_SIZE = 96
BUBBLE_RING = 1.0


def _set(target, name: str, value) -> None:
    if hasattr(target, name):
        setattr(target, name, value)


def _bubble_material(body: str, shade: str, rim: str) -> bpy.types.Material:
    """A see-through cel material (the kit's toon material is opaque): the kit's three light bands over
    a pale tint, a brighter rim band where the surface turns away (cool lavender on the shade side, as a
    soap film shows), each band with its own opacity. Implemented here: the style kit has no
    translucent material."""
    mat = bpy.data.materials.new("bubble")
    mat.use_nodes = True
    _set(mat, "blend_method", "BLEND")  # EEVEE (4.0, 4.1)
    _set(mat, "surface_render_method", "BLENDED")  # EEVEE Next (4.2+)
    _set(mat, "shadow_method", "NONE")
    _set(mat, "show_transparent_back", False)
    _set(mat, "use_transparency_overlap", False)
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()
    n, link = nt.nodes.new, nt.links.new

    diffuse = n("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (1, 1, 1, 1)
    diffuse.inputs["Roughness"].default_value = 0.0
    to_rgb = n("ShaderNodeShaderToRGB")
    link(diffuse.outputs["BSDF"], to_rgb.inputs["Shader"])
    light = kit.mix(body, "#FFFFFF", 0.5)

    def ramp(stops):
        node = n("ShaderNodeValToRGB")
        node.color_ramp.interpolation = "CONSTANT"
        els = node.color_ramp.elements
        els[0].position, els[0].color = stops[0]
        els[1].position, els[1].color = stops[1]
        for pos, col in stops[2:]:
            els.new(pos).color = col
        link(to_rgb.outputs["Color"], node.inputs["Fac"])
        return node

    grey = lambda a: (a, a, a, 1.0)  # noqa: E731
    colour = ramp([(0.0, kit.linear_rgba(shade)), (kit.SHADE_AT, kit.linear_rgba(body)), (kit.LIGHT_AT, kit.linear_rgba(light))])
    rim_colour = ramp([(0.0, kit.linear_rgba(kit.mix(rim, "lavender", 0.6))), (kit.SHADE_AT, kit.linear_rgba(rim))])
    alpha = ramp([(0.0, grey(BUBBLE_ALPHA[2])), (kit.SHADE_AT, grey(BUBBLE_ALPHA[1])), (kit.LIGHT_AT, grey(BUBBLE_ALPHA[0]))])

    geo = n("ShaderNodeNewGeometry")
    dot = n("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    link(geo.outputs["Normal"], dot.inputs[0])
    link(geo.outputs["Incoming"], dot.inputs[1])
    cos = n("ShaderNodeMath")
    cos.operation = "ABSOLUTE"
    link(dot.outputs["Value"], cos.inputs[0])
    is_rim = n("ShaderNodeMath")
    is_rim.operation = "LESS_THAN"
    link(cos.outputs["Value"], is_rim.inputs[0])
    is_rim.inputs[1].default_value = BUBBLE_RIM_AT

    mix_col = n("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    link(is_rim.outputs["Value"], kit._socket(mix_col, "Factor_Float"))
    link(colour.outputs["Color"], kit._socket(mix_col, "A_Color"))
    link(rim_colour.outputs["Color"], kit._socket(mix_col, "B_Color"))
    mix_alpha = n("ShaderNodeMix")
    mix_alpha.data_type = "FLOAT"
    link(is_rim.outputs["Value"], kit._socket(mix_alpha, "Factor_Float"))
    link(alpha.outputs["Color"], kit._socket(mix_alpha, "A_Float"))
    kit._socket(mix_alpha, "B_Float").default_value = BUBBLE_RIM_ALPHA

    emit = n("ShaderNodeEmission")
    link(kit._socket(mix_col, "Result_Color", outputs=True), emit.inputs["Color"])
    clear = n("ShaderNodeBsdfTransparent")
    shader = n("ShaderNodeMixShader")
    link(kit._socket(mix_alpha, "Result_Float", outputs=True), shader.inputs["Fac"])
    link(clear.outputs["BSDF"], shader.inputs[1])
    link(emit.outputs["Emission"], shader.inputs[2])
    out = n("ShaderNodeOutputMaterial")
    link(shader.outputs["Shader"], out.inputs["Surface"])
    return mat


def _ink_ring(radius: float, box_px: int, weight: float) -> bpy.types.Object:
    """The silhouette ink of a see-through round piece, as a flat ring just behind its outline.

    The kit's inverted hull cannot be used: through a see-through body its far wall would show as an
    ink fill. The ring is sized like the kit's line: the piece fills its box less PAD_PX each side, and
    the ring is weight x OUTLINE_PX wide on screen, so world units per CSS px are known up front.
    """
    line_px = kit.OUTLINE_PX * weight
    world_per_px = 2 * radius / (box_px - 2 * kit.PAD_PX - 2 * line_px)
    outer = radius + line_px * world_per_px
    inner = radius * 0.985  # tucked under the rim, so no gap shows
    steps = 160
    verts = []
    for k in range(steps):
        a = 2 * math.pi * k / steps
        verts.append((inner * math.cos(a), 0.02 * radius, inner * math.sin(a)))
        verts.append((outer * math.cos(a), 0.02 * radius, outer * math.sin(a)))
    faces = [(2 * k, 2 * k + 1, (2 * k + 3) % (2 * steps), (2 * k + 2) % (2 * steps)) for k in range(steps)]
    ring = kit.mesh_object("ink ring", verts, faces)
    kit.assign(ring, kit.flat_material(kit.INK))
    return ring


def _sparkle(centre: tuple[float, float], size: float, y: float) -> bpy.types.Object:
    """A four-point twinkle (a slab with curved sides), standing just in front of the bubble."""
    cx, cz = centre
    pts = []
    for k in range(64):  # an astroid with a slimmer waist: four sharp points, curved sides
        t = 2 * math.pi * k / 64
        c, sn = math.cos(t), math.sin(t)
        pts.append((cx + size * math.copysign(abs(c) ** 4, c), cz + size * math.copysign(abs(sn) ** 4, sn)))
    bm = bmesh.new()
    front = [bm.verts.new((x, y, z)) for x, z in pts]
    face = bm.faces.new(front)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += size * 0.25
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("sparkle")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("sparkle", me)
    bpy.context.scene.collection.objects.link(obj)
    kit.assign(obj, kit.toon_material("#FFFFFF", shade=kit.mix("lemon", "#FFFFFF", 0.2), gloss=0.0))
    kit.add_outline(obj, weight=0.6)
    return obj


def bubble(state: str | None):
    """A soap-clear sea bubble: a pale see-through tint, a bright rim, the house ink ring, a curved gleam
    at the upper left and a small one at the lower right (the SVG bubble's marks). Lit: a lemon tint and
    two twinkles inside the rim (a shape cue, not colour alone). The middle stays clear for the numeral."""
    r = 1.0
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=96, ring_count=48)
    ball = bpy.context.object
    ball.name = "bubble"
    kit.assign(ball, _bubble_material(*BUBBLE_LOOKS[state]))
    kit.shade_smooth(ball)
    ring = _ink_ring(r, BUBBLE_SIZE, BUBBLE_RING)
    gleam = kit.ink_stroke(
        [_on_sphere(r, math.radians(a), 0.64, 0.05) for a in (172, 152, 132, 112, 96)],
        weight=2.3,
        colour="#FFFFFF",
        name="gleam",
    )
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075 * r, segments=24, ring_count=12, location=_on_sphere(r, math.radians(-52), 0.68, 0.08))
    dot = kit.assign(bpy.context.object, kit.flat_material("#FFFFFF"))
    parts = [ball, ring, gleam, dot]
    if state == "lit":
        for (ang, reach, size) in ((38, 0.64, 0.3), (218, 0.68, 0.2)):
            x, _, z = _on_sphere(r, math.radians(ang), reach)
            parts.append(_sparkle((x, z), size * r, -1.02 * r))
    return parts


# ---- fish: Coral Garden's schools (three addends), told apart by shape as well as colour ----------
#
# Each faces right (+X), seen from its near side (-Y) and a little from the front (the view's azimuth),
# with one big friendly eye like the cast's: a white with an ink line, a brown iris, an ink pupil and two
# catchlights. Bodies are rings round the X axis from the nose (u 0) to the tail tip (u 1); a profile
# gives each ring's half height, half thickness and centre.

FISH_BOX = (96, 72)
FISH_VIEW = (6.0, 16.0)
IRIS = "#5B3A1E"  # the cast's warm brown iris (art.tsx's banana tip)
BLUSH = "lightRed"


def _lobe(u: float, m: float, front: tuple[float, float], back: tuple[float, float]) -> float:
    """0..1 along a body: 1 at its widest point m, falling to 0 at the nose (u 0) and the tail (u 1);
    each side is (1 - d^a)^(1/b), so (2, 2) is a round end and a smaller a a pointier one."""
    if u < m:
        d, (a, b) = (m - u) / m, front
    else:
        d, (a, b) = (u - m) / (1 - m), back
    return max(0.0, 1.0 - min(1.0, d) ** a) ** (1.0 / b)


class Fish:
    """A fish body's shape: length along X (the nose at +length/2), and a profile(u) -> (half height,
    half thickness, centre z). `point(u, phi)` is a point of the surface: phi 0 faces the camera (-Y),
    pi/2 is the top. `bump(u, phi)` (optional) pushes the surface out, e.g. a puffer's spines."""

    def __init__(self, length: float, profile, bump=None):
        self.length, self.profile, self.bump = length, profile, bump

    def x(self, u: float) -> float:
        return self.length * (0.5 - u)

    def point(self, u: float, phi: float, lift: float = 0.0) -> Vector:
        h, t, c = self.profile(u)
        extra = (self.bump(u, phi) if self.bump else 0.0) + lift
        return Vector((self.x(u), -(t + extra) * math.cos(phi), c + (h + extra) * math.sin(phi)))

    def normal(self, u: float, phi: float) -> Vector:
        e = 1e-3
        du = self.point(min(1.0, u + e), phi) - self.point(max(0.0, u - e), phi)
        dp = self.point(u, phi + e) - self.point(u, phi - e)
        n = dp.cross(du).normalized()
        return n if n.y < 0 or abs(n.y) < 1e-6 else -n  # the near side's normal faces the camera

    def top(self, x: float) -> float:
        u = 0.5 - x / self.length
        h, _, c = self.profile(min(1.0, max(0.0, u)))
        return c + h

    def bottom(self, x: float) -> float:
        u = 0.5 - x / self.length
        h, _, c = self.profile(min(1.0, max(0.0, u)))
        return c - h


def _fish_body(fish: Fish, materials: list[bpy.types.Material], paint=None, rings: int = 140, segs: int = 56) -> bpy.types.Object:
    """The body mesh: a pole at the nose and the tail, rings spaced closer near the ends (round caps).
    `paint(u, phi) -> material index` colours each face (stripes, a belly)."""
    us = [(1 - math.cos(math.pi * i / rings)) / 2 for i in range(rings + 1)]
    verts = [tuple(fish.point(0.0, 0.0))]
    for u in us[1:-1]:
        for j in range(segs):
            verts.append(tuple(fish.point(u, 2 * math.pi * j / segs)))
    verts.append(tuple(fish.point(1.0, 0.0)))
    tail = len(verts) - 1
    ring = lambda i, j: 1 + (i - 1) * segs + (j % segs)  # noqa: E731  (i: 1..rings-1)
    faces, face_uv = [], []
    for j in range(segs):
        faces.append((0, ring(1, j), ring(1, j + 1)))
        face_uv.append((us[1] / 2, 2 * math.pi * (j + 0.5) / segs))
    for i in range(1, rings - 1):
        for j in range(segs):
            faces.append((ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1)))
            face_uv.append(((us[i] + us[i + 1]) / 2, 2 * math.pi * (j + 0.5) / segs))
    for j in range(segs):
        faces.append((ring(rings - 1, j), tail, ring(rings - 1, j + 1)))
        face_uv.append(((us[-2] + 1) / 2, 2 * math.pi * (j + 0.5) / segs))
    obj = kit.mesh_object("fish body", verts, faces)
    kit.assign(obj, materials[0])
    for mat in materials[1:]:
        obj.data.materials.append(mat)
    if paint is not None:
        for poly, (u, phi) in zip(obj.data.polygons, face_uv):
            phi = (phi + math.pi) % (2 * math.pi) - math.pi  # -pi..pi, 0 facing the camera
            poly.material_index = paint(u, phi)
    kit.subdivide(obj, 1)
    kit.shade_smooth(obj)
    kit.add_outline(obj)
    return obj


def _fin(points, colour: str, *, thick: float = 0.07, y: float = 0.0, weight: float = 1.0, gloss: float = 0.4, name: str = "fin") -> bpy.types.Object:
    """A fin: a closed outline in the XZ plane (x, z), given a body `thick` deep centred on `y`, its
    edges rounded with a Bevel (never a blade: the ink hull would spike)."""
    bm = bmesh.new()
    front = [bm.verts.new((x, y - thick / 2, z)) for x, z in points]
    face = bm.faces.new(front)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += thick
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    bevel = obj.modifiers.new("round", "BEVEL")
    bevel.width = thick * 0.45
    bevel.segments = 3
    bevel.limit_method = "ANGLE"
    kit.assign(obj, kit.toon_material(colour, gloss=gloss))
    kit.shade_smooth(obj)
    kit.add_outline(obj, weight=weight)
    return obj


def _smooth(ctrl, per: int = 10):
    """A closed outline through control points (x, z): a Catmull-Rom loop, `per` samples a span."""
    n = len(ctrl)
    out = []
    for i in range(n):
        p0, p1, p2, p3 = (Vector((*ctrl[(i + k) % n], 0.0)) for k in (-1, 0, 1, 2))
        for k in range(per):
            t = k / per
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t**3)
            out.append((q.x, q.y))
    return out


def _loop_stroke(points, weight: float, colour: str = kit.INK, name: str = "ink loop") -> bpy.types.Object:
    """A closed drawn line (round the eye: a part sunk in the body gets no hull ring of its own)."""
    obj = kit.ink_stroke(points, weight=weight, colour=colour, taper=False, name=name)
    obj.data.splines[0].use_cyclic_u = True
    return obj


def _arc(cx: float, cz: float, r: float, a0: float, a1: float, n: int = 12, wobble=None):
    """Points on an arc (degrees, a0 to a1), optionally wobbled: wobble(t) scales the radius."""
    out = []
    for k in range(n + 1):
        t = k / n
        a = math.radians(a0 + (a1 - a0) * t)
        rr = r * (wobble(t) if wobble else 1.0)
        out.append((cx + rr * math.cos(a), cz + rr * math.sin(a)))
    return out


def _sphere(radius: float, location, material, name: str, segments: int = 32) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=segments, ring_count=segments // 2, location=tuple(location))
    obj = bpy.context.object
    obj.name = name
    kit.assign(obj, material)
    kit.shade_smooth(obj)
    return obj


def _disc(radius: float, location: Vector, toward: Vector, material, name: str) -> bpy.types.Object:
    """A flat round decal facing the camera (an iris, a pupil, a catchlight): drawn, not modelled, so it
    reads as a perfect circle from the view, the way the cast's eyes are painted."""
    bpy.ops.mesh.primitive_circle_add(vertices=40, radius=radius, fill_type="NGON", location=tuple(location))
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = toward.to_track_quat("Z", "Y").to_euler()
    kit.assign(obj, material)
    return obj


def _eye(fish: Fish, u: float, phi: float, radius: float, view=None, look=(0.12, -0.04)) -> list:
    """A big friendly eye on the body at (u, phi): the white, a sphere set into the head with an ink line
    round it, and painted on it (discs facing the camera) a brown iris, an ink pupil and two catchlights
    from the key light. `look` nudges the iris toward the nose and up, in units of the eye's radius."""
    p, n = fish.point(u, phi), fish.normal(u, phi)
    centre = p - n * radius * 0.4
    side = Vector((1.0, 0.0, 0.0))
    side = (side - n * side.dot(n)).normalized()
    up = n.cross(side).normalized()
    if up.z < 0:
        up = -up
    white = _sphere(radius, centre, kit.toon_material("#FFFFFF", shade=kit.mix("lavender", "#FFFFFF", 0.35), gloss=0.0), "eye white")
    seen = math.sqrt(radius**2 - (radius * 0.4) ** 2)  # where the white meets the skin
    ring = _loop_stroke([p + (side * math.cos(a) + up * math.sin(a)) * seen for a in (2 * math.pi * k / 24 for k in range(24))], 0.6, name="eye line")
    rot = kit.view_rotation(*(view or FISH_VIEW))
    toward, right, upv = rot @ Vector((0, 0, 1)), rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))
    front = p + toward * radius * 0.75  # in front of the white's cap, on the ray through its middle
    look_at = front + (right * look[0] + upv * look[1]) * radius

    def layer(k: int) -> Vector:
        return toward * radius * 0.02 * k

    iris_dark = _disc(radius * 0.62, look_at + layer(1), toward, kit.flat_material(kit.mix(IRIS, kit.INK, 0.45)), "iris rim")
    iris = _disc(radius * 0.5, look_at + layer(2) - upv * radius * 0.08, toward, kit.flat_material(IRIS), "iris")
    pupil = _disc(radius * 0.36, look_at + layer(3) + upv * radius * 0.04, toward, kit.flat_material(kit.INK), "pupil")
    glint = kit.flat_material("#FFFFFF")
    big = _disc(radius * 0.19, look_at + layer(4) + (upv * 0.24 - right * 0.2) * radius, toward, glint, "catchlight")
    small = _disc(radius * 0.09, look_at + layer(4) + (right * 0.26 - upv * 0.24) * radius, toward, glint, "catchlight")
    return [white, ring, iris, iris_dark, pupil, big, small]


def _blush(fish: Fish, u: float, phi: float, radius: float) -> bpy.types.Object:
    """A round pink cheek (a flat cap of a small sphere sunk into the body), as the cast all have."""
    p, n = fish.point(u, phi), fish.normal(u, phi)
    return _sphere(radius, p - n * radius * 0.55, kit.flat_material(kit.mix(BLUSH, "coral", 0.3)), "blush", 24)


def _smile(fish: Fish, pts, colour: str = kit.INK, weight: float = 0.55) -> bpy.types.Object:
    """A smile: (u, phi) points on the body, lifted a hair so the tube sits half out of the skin."""
    return kit.ink_stroke([tuple(fish.point(u, phi, 0.004)) for u, phi in pts], weight=weight, colour=colour, name="smile")


# fish-round: a clownfish (Clementine's school): a deep round body, orange with three white bands
# edged in ink, a rounded tail and a two-lobed back fin.

def _round_profile(u: float):
    k = _lobe(u, 0.4, (2.0, 2.0), (1.7, 1.35))
    return 0.7 * k, 0.42 * (k**0.8), 0.02 * math.sin(math.pi * u)


ROUND = Fish(2.0, _round_profile)
#: The white bands' (centre u, half width u, bow): each bows like a gill cover, its ends toward the head.
ROUND_BANDS = ((0.37, 0.065, 0.07), (0.62, 0.06, 0.05), (0.875, 0.035, 0.015))


def _band_edge(band, phi: float, side: int) -> float:
    centre, half, bow = band
    return centre + side * half - bow * math.sin(phi) ** 2


def _root_line(fish: Fish, pts, colour: str, weight: float = 0.5) -> bpy.types.Object:
    """Where a fin grows out of the body: a soft line on the skin through (u, phi) points."""
    return kit.ink_stroke([tuple(fish.point(u, ph, 0.004)) for u, ph in pts], weight=weight, colour=kit.line_colour(colour, 0.5), name="fin root")


def _ellipse(cx: float, cz: float, rx: float, rz: float, tilt: float, n: int = 10):
    t = math.radians(tilt)
    return [
        (cx + rx * math.cos(a) * math.cos(t) - rz * math.sin(a) * math.sin(t), cz + rx * math.cos(a) * math.sin(t) + rz * math.sin(a) * math.cos(t))
        for a in (2 * math.pi * k / n for k in range(n))
    ]


def fish_round(state: str | None):
    fish = ROUND
    body_mats = [kit.toon_material("orange", gloss=0.8), kit.toon_material("#FFFFFF", shade=kit.mix("lavender", "#FFFFFF", 0.2), gloss=0.8)]

    def paint(u: float, phi: float) -> int:
        return 1 if any(_band_edge(b, phi, -1) <= u <= _band_edge(b, phi, 1) for b in ROUND_BANDS) else 0

    body = _fish_body(fish, body_mats, paint)
    edges = []
    for band in ROUND_BANDS:
        for side in (-1, 1):
            pts = [(_band_edge(band, ph, side), ph) for ph in [math.radians(a) for a in range(-78, 79, 12)]]
            edges.append(kit.ink_stroke([tuple(fish.point(u, ph, 0.006)) for u, ph in pts], weight=0.5, taper=False, name="band edge"))
    x0 = fish.x(0.9)
    tail = _fin(_smooth([(x0 + 0.16, 0.17), (x0 - 0.22, 0.4), (x0 - 0.56, 0.5), (x0 - 0.66, 0.22), (x0 - 0.6, 0.0), (x0 - 0.66, -0.22), (x0 - 0.56, -0.5), (x0 - 0.22, -0.4), (x0 + 0.16, -0.17)]), "orange", name="tail")
    top = fish.top
    dorsal = _fin(
        _smooth([(0.46, top(0.46) - 0.12), (0.36, top(0.36) + 0.08), (0.16, top(0.16) + 0.19), (-0.06, top(-0.06) + 0.11), (-0.34, top(-0.34) + 0.28), (-0.62, top(-0.62) + 0.2), (-0.8, top(-0.8) - 0.02), (-0.7, top(-0.7) - 0.16), (-0.1, top(-0.1) - 0.2)]),
        "orange",
        name="dorsal",
    )
    bot = fish.bottom
    under = _fin(_smooth([(-0.3, bot(-0.3) + 0.14), (-0.42, bot(-0.42) - 0.1), (-0.6, bot(-0.6) - 0.2), (-0.76, bot(-0.76) - 0.08), (-0.74, bot(-0.74) + 0.12)]), "orange", name="anal fin")
    pelvic = _fin(_smooth([(0.32, bot(0.32) + 0.14), (0.22, bot(0.22) - 0.1), (0.06, bot(0.06) - 0.18), (0.0, bot(0.0) + 0.0), (0.08, bot(0.08) + 0.14)]), "orange", name="pelvic fin")
    root = fish.point(0.47, -0.32)
    pec = _fin(
        _smooth([(root.x + 0.06, root.z + 0.06)] + _ellipse(root.x - 0.13, root.z - 0.08, 0.2, 0.12, 25, 8)[3:8] + [(root.x + 0.06, root.z - 0.08)], 8),
        "orange",
        y=root.y - 0.16,  # clear of the body, so its own ink ring shows over it
        thick=0.06,
        weight=0.7,
        name="pectoral fin",
    )
    eye = _eye(fish, 0.18, 0.3, 0.22)
    blush = _blush(fish, 0.15, -0.3, 0.07)
    smile = _smile(fish, [(0.08, -0.52), (0.045, -0.44), (0.022, -0.22)], weight=0.65)
    return [body, *edges, tail, dorsal, under, pelvic, pec, *eye, blush, smile]


# fish-long: a slim sky-blue fish with a lemon stripe down its side, a forked tail and a long low back
# fin (a fusilier, a reef schooling fish). Three times as long as it is deep.

def _long_profile(u: float):
    k = _lobe(u, 0.36, (1.5, 1.6), (1.8, 1.25))
    return 0.36 * k, 0.24 * (k**0.8), 0.0


LONG = Fish(2.6, _long_profile)
#: The long fish's back: sky deepened toward turquoise (a fusilier is darker above).
LONG_BACK = kit.mix("sky", "turquoise", 0.55)


def _long_stripe(u: float, phi: float) -> bool:
    """The lemon stripe along the side, a little above the middle, narrowing toward both ends."""
    if not 0.1 < u < 0.92:
        return False
    w = math.sin(math.pi * (u - 0.1) / 0.82) ** 0.5
    s = math.sin(phi)
    return 0.12 - 0.12 * w < s < 0.12 + 0.3 * w


def fish_long(state: str | None):
    fish = LONG
    mats = [kit.toon_material("sky", gloss=0.85), kit.toon_material("golden", gloss=0.85), kit.toon_material(LONG_BACK, gloss=0.85)]

    def paint(u: float, phi: float) -> int:
        if _long_stripe(u, phi):
            return 1
        return 2 if math.sin(phi) > 0.62 - 0.1 * math.sin(math.pi * u) else 0

    body = _fish_body(fish, mats, paint, rings=160)
    x0 = fish.x(0.92)
    tail = _fin(
        _smooth([(x0 + 0.2, 0.1), (x0 - 0.18, 0.24), (x0 - 0.5, 0.46), (x0 - 0.64, 0.42), (x0 - 0.5, 0.16), (x0 - 0.4, 0.0), (x0 - 0.5, -0.16), (x0 - 0.64, -0.42), (x0 - 0.5, -0.46), (x0 - 0.18, -0.24), (x0 + 0.2, -0.1)]),
        "sky",
        name="tail",
    )
    top, bot = fish.top, fish.bottom
    dorsal = _fin(_smooth([(0.45, top(0.45) - 0.08), (0.34, top(0.34) + 0.15), (0.1, top(0.1) + 0.14), (-0.3, top(-0.3) + 0.11), (-0.7, top(-0.7) + 0.08), (-0.82, top(-0.82) - 0.04), (-0.3, top(-0.3) - 0.1)]), "sky", name="dorsal")
    under = _fin(_smooth([(-0.4, bot(-0.4) + 0.08), (-0.5, bot(-0.5) - 0.1), (-0.74, bot(-0.74) - 0.1), (-0.82, bot(-0.82) + 0.04)]), "sky", name="anal fin")
    root = fish.point(0.3, -0.3)
    pec = _fin(
        _smooth([(root.x + 0.05, root.z + 0.04)] + _ellipse(root.x - 0.12, root.z - 0.05, 0.17, 0.08, 20, 8)[3:8] + [(root.x + 0.05, root.z - 0.05)], 8),
        "sky",
        y=root.y - 0.14,
        thick=0.05,
        weight=0.7,
        name="pectoral fin",
    )
    eye = _eye(fish, 0.13, 0.22, 0.16)
    blush = _blush(fish, 0.1, -0.42, 0.05)
    smile = _smile(fish, [(0.055, -0.55), (0.03, -0.45), (0.014, -0.25)], weight=0.6)
    return [body, tail, dorsal, under, pec, *eye, blush, smile]


# fish-puffer: a round spiny puffer, golden with a cream belly and orange freckles, little fins and a
# small round "o" of a mouth. Nearly as deep as it is long, with its spines on the silhouette.

#: Spines round the outline: (u, top or bottom) along the body, standing out along the outline's normal.
PUFFER_RIM_SPINES = [(u, 1) for u in (0.2, 0.31, 0.42, 0.53, 0.64, 0.75)] + [(u, -1) for u in (0.24, 0.36, 0.48, 0.6, 0.72)]
#: A few more on the near flank, up and back from the eye: (u, phi).
PUFFER_SIDE_SPINES = [(0.55, 0.95), (0.7, 0.72), (0.42, 1.15)]
PUFFER_SPINE = (0.17, 0.065)  # length and base radius


def _puffer_profile(u: float):
    k = _lobe(u, 0.5, (2.0, 2.0), (2.2, 1.6))
    return 0.78 * k, 0.72 * k, 0.0


PUFFER = Fish(1.7, _puffer_profile)
PUFFER_BODY = kit.mix("golden", "lemon", 0.45)


def _spine(base: Vector, axis: Vector, length: float, radius: float, material) -> bpy.types.Object:
    """A short blunt spine: a truncated cone (never a needle point: the ink hull would spike), its foot
    sunk in the skin, standing along `axis`."""
    axis = axis.normalized()
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=radius, radius2=radius * 0.22, depth=length, location=tuple(base + axis * (length / 2 - radius * 0.6)))
    obj = bpy.context.object
    obj.name = "spine"
    obj.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    kit.assign(obj, material)
    kit.shade_smooth(obj)
    kit.add_outline(obj, weight=0.7)
    return obj


def fish_puffer(state: str | None):
    fish = PUFFER
    mats = [kit.toon_material(PUFFER_BODY, gloss=0.85), kit.toon_material(PEARL_BODY, shade=kit.mix("peach", PUFFER_BODY, 0.4), gloss=0.6)]
    body = _fish_body(fish, mats, lambda u, phi: 1 if math.sin(phi) < -0.55 + 0.3 * (u - 0.5) ** 2 else 0, rings=150, segs=72)
    spine_mat = kit.toon_material(kit.mix(PUFFER_BODY, "orange", 0.35), gloss=0.3)
    spines = []
    e = 1e-3
    for u, sign in PUFFER_RIM_SPINES:
        h = fish.profile(u)[0]
        dh = (fish.profile(u + e)[0] - fish.profile(u - e)[0]) / (2 * e)
        normal = Vector((sign * dh, 0.0, sign * fish.length)).normalized()  # the outline's outward normal
        spines.append(_spine(Vector((fish.x(u), 0.0, sign * h)), normal, *PUFFER_SPINE, spine_mat))
    for u, ph in PUFFER_SIDE_SPINES:
        spines.append(_spine(fish.point(u, ph), fish.normal(u, ph), PUFFER_SPINE[0] * 0.75, PUFFER_SPINE[1] * 0.85, spine_mat))
    x0 = fish.x(0.93)
    tail = _fin(_smooth([(x0 + 0.16, 0.12), (x0 - 0.12, 0.3), (x0 - 0.34, 0.3), (x0 - 0.36, 0.0), (x0 - 0.34, -0.3), (x0 - 0.12, -0.3), (x0 + 0.16, -0.12)]), "orange", name="tail")
    # a little fan of a fin behind the cheek, spread back and up like a wave (not a beak in the face)
    root = fish.point(0.6, -0.12)
    rx, rz = root.x, root.z
    pec = _fin(
        _smooth([(rx + 0.05, rz + 0.04), (rx - 0.08, rz + 0.2), (rx - 0.2, rz + 0.24), (rx - 0.25, rz + 0.12), (rx - 0.26, rz + 0.0), (rx - 0.17, rz - 0.07), (rx + 0.03, rz - 0.05)], 8),
        "orange",
        y=root.y - 0.2,
        thick=0.06,
        weight=0.7,
        name="pectoral fin",
    )
    freckle = kit.flat_material(kit.mix("orange", PUFFER_BODY, 0.25))
    freckles = []
    for u, ph, r in ((0.5, 0.62, 0.045), (0.63, 0.48, 0.035), (0.36, 0.75, 0.03), (0.78, 0.45, 0.03), (0.55, 0.3, 0.025)):
        pt, nn = fish.point(u, ph), fish.normal(u, ph)
        freckles.append(_sphere(r, pt - nn * r * 0.55, freckle, "freckle", 20))
    eye = _eye(fish, 0.2, 0.32, 0.24)
    blush = _blush(fish, 0.14, -0.3, 0.07)
    # the pout: a round coral mouth on the front of the face, with its dark "o"
    at, nn = fish.point(0.045, -0.42), fish.normal(0.045, -0.42)
    lips = _sphere(0.12, at + nn * 0.03, kit.toon_material("coral", gloss=0.6), "lips", 24)
    kit.add_outline(lips, weight=0.7)
    toward = kit.view_rotation(*FISH_VIEW) @ Vector((0, 0, 1))
    hole = _disc(0.05, at + nn * 0.03 + toward * 0.14 + Vector((0.02, 0.0, 0.0)), toward, kit.flat_material(kit.mix("coral", kit.INK, 0.7)), "mouth")
    return [body, *spines, tail, pec, *freckles, *eye, blush, lips, hole]


ASSETS = {
    "shell": {"size": 52, "build": shell},
    "clam": {"size": 96, "build": clam, "states": ["lit"], "view": (10, 0)},
    "bubble": {"size": BUBBLE_SIZE, "build": bubble, "states": ["lit"]},
    "pearl": {"size": 80, "build": pearl},
    "pearl-gold": {"size": 80, "build": pearl_gold},
    "fish-round": {"size": FISH_BOX, "build": fish_round, "view": FISH_VIEW},
    "fish-long": {"size": FISH_BOX, "build": fish_long, "view": FISH_VIEW},
    "fish-puffer": {"size": FISH_BOX, "build": fish_puffer, "view": FISH_VIEW},
}
