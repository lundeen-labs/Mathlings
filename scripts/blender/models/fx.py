"""Celebration effects (fx): the decorations the board throws when a piece lands and when an answer is
right, rendered to sit beside the painted cast.

  sparkle         a chunky golden four-point twinkle, gem-cut so its facets catch the light; f1..f4     40
                  twinkle it by scale and turn only (1, 0.8, 0.62, 0.8 at 0, 22.5, 45, 67.5 degrees,
                  looping back to f1), so the light catches a different facet each frame
  burst-bubble    a reef bubble popping: f1 the whole see-through bubble; f2 a lemon flash where it     64
                  was, its rim torn into scraps and droplets leaving the tears; f3 teardrop droplets
                  flying out past the last scraps; f4 round droplets and specks at the edge
  leaf            a jungle leaf confetti piece: a is a broad yellow-green leaf with a drip tip and   40 x 24
                  three vein pairs, b a slimmer, lighter young leaf (shape and shade both differ)
  shell-confetti  a tiny lavender turban shell (Shelly's colours), a peach lip round its mouth        32

Sizes follow how `game/particles.ts` draws its particles today (scene px, times the Stage's MAX_SCALE 2):
the celebration's star and dot are up to 20 scene px across (radius 10) and the landing sparkle up to 14,
so the sparkle's box is 40; the bubble is the dot's 40 CSS px whole, in a 64 box that leaves its
droplets room to fly; a paper strip is up to 16 x 7 scene px (32 x 14 CSS), and a leaf is a little
larger than a strip so it reads as a leaf; the shell is a small confetti piece, 32.

Frames: a frame set (sparkle f1..f4, burst-bubble f1..f4) is one asset with one box, every frame framed
the same way, so the app can flip through them in place. The kit frames every render on its own bounds,
so each frame set carries an invisible framing mesh (vertices only: it renders nothing) that fixes the
scale; the art of every frame is point-symmetric about the box's centre, so the trim and centring in
`post.finish` keep the frames in register. The kit's line widths are set in CSS px, so the outline is the
same 2.6 px in every frame however much the art scales: the twinkle stays crisp.

The base picture of a frame set is its first frame (f1), and the base leaf is variant a: with reduced
motion or calm mode the app shows the base (or f1) only, so each is complete on its own.

Ids use hyphens (`burst-bubble`, `shell-confetti`): the pipeline's ids are lower-case letters, digits and
hyphens, and an underscore already separates the state in a file name (`<id>_<state>@2x.webp`).

Axes: X right, Z up, -Y toward the camera (a front view).
Render: npm run art:pieces -- fx   (docs/product/piece-art-pipeline.md)
"""

from __future__ import annotations

import math

import bpy
from mathutils import Vector

import stylekit as kit

FAMILY = "fx"
PREVIEW_BACKDROP = "sprites/lands/reef/map.webp"
PREVIEW_FOCUS = (0.5, 0.45)
PREVIEW_CHARACTER = "sprites/shelly/idle_01.webp"

FRAMES = ["f1", "f2", "f3", "f4"]


# ---- shared helpers --------------------------------------------------------------------------------


def _frame(box: int) -> bpy.types.Object:
    """An invisible framing mesh for a frame set: four loose vertices at the corners of a square that
    the kit fits to `box` less PAD_PX each side, so one world unit is exactly one CSS px on screen in
    every frame (the art inside is modelled in CSS px). Loose vertices render nothing."""
    half = (box - 2 * kit.PAD_PX) / 2
    verts = [(sx * half, 0.0, sz * half) for sx in (-1, 1) for sz in (-1, 1)]
    me = bpy.data.meshes.new("frame")
    me.from_pydata(verts, [], [])
    obj = bpy.data.objects.new("frame", me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _rotated(points, angle: float):
    c, s = math.cos(angle), math.sin(angle)
    return [(x * c - z * s, z * c + x * s) for x, z in points]


# ---- sparkle -----------------------------------------------------------------------------------------

SPARKLE_BOX = 40
#: The star's tip radius at full size (CSS px), and its waist as a share of that: chunky, not needly.
SPARKLE_R = 15.2
SPARKLE_WAIST = 0.4
#: How far the star's centre stands toward the camera, as a share of its radius: the facets' tilt.
SPARKLE_DEPTH = 0.42
#: Each frame's (scale, turn in degrees). A four-point star repeats every 90 degrees, so four steps of
#: 22.5 degrees loop seamlessly back to f1; the scale pulses 1 -> 0.8 -> 0.62 -> 0.8.
SPARKLE_FRAMES = {"f1": (1.0, 0.0), "f2": (0.8, 22.5), "f3": (0.62, 45.0), "f4": (0.8, 67.5)}
SPARKLE_GOLD = "golden"
SPARKLE_LIGHT = "lemon"
SPARKLE_SHADE = kit.mix("orange", "golden", 0.25)


def _star_outline(radius: float, waist: float, per_side: int = 6, points: int = 4):
    """A star's outline in the XZ plane, a tip on +X, each straight side cut into `per_side` pieces (so
    the hull's offset is even along it)."""
    corners = []
    for k in range(2 * points):
        a = math.pi / points * k
        r = radius if k % 2 == 0 else radius * waist
        corners.append((r * math.cos(a), r * math.sin(a)))
    pts = []
    for k in range(2 * points):
        (x0, z0), (x1, z1) = corners[k], corners[(k + 1) % (2 * points)]
        for i in range(per_side):
            t = i / per_side
            pts.append((x0 + (x1 - x0) * t, z0 + (z1 - z0) * t))
    return pts


def _faceted_star(scale: float, turn_deg: float, *, radius=SPARKLE_R, waist=SPARKLE_WAIST, depth=SPARKLE_DEPTH, points: int = 4, y: float = 0.0) -> bpy.types.Object:
    """A gem-cut star: a double pyramid over the star outline, its front apex toward the camera. Every
    front facet is flat (a fan of coplanar triangles), so each one takes exactly one cel band: the
    facets facing the key light (upper left) light, those facing away shade."""
    r = radius * scale
    outline = _rotated(_star_outline(r, waist, points=points), math.radians(turn_deg))
    n = len(outline)
    verts = [(x, y, z) for x, z in outline]
    front = len(verts)
    verts.append((0.0, y - depth * r, 0.0))
    back = len(verts)
    verts.append((0.0, y + depth * r * 0.6, 0.0))
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces.append((front, i, j))
        faces.append((back, j, i))
    obj = kit.mesh_object("sparkle", verts, faces)
    return obj


def _on_star(scale: float, turn_deg: float, angle_deg: float, reach: float, lift: float = 0.3) -> tuple[float, float, float]:
    """A point on the star's front, at `angle_deg` round the view and `reach` (0 centre to 1 tip
    radius); `lift` stands it a little in front of the facet. Exact on the flat facets: along any ray
    from the apex the surface falls linearly to the outline."""
    r = SPARKLE_R * scale
    a = math.radians(angle_deg)
    # the outline's radius along this ray: intersect with the straight side it crosses
    rel = (angle_deg - turn_deg) % 90.0
    k0 = 0 if rel < 45.0 else 1  # tip->waist or waist->tip
    a0 = math.radians(turn_deg + (angle_deg - turn_deg) // 45.0 * 45.0)
    r0, r1 = (r, r * SPARKLE_WAIST) if k0 == 0 else (r * SPARKLE_WAIST, r)
    p0 = Vector((r0 * math.cos(a0), r0 * math.sin(a0)))
    p1 = Vector((r1 * math.cos(a0 + math.pi / 4), r1 * math.sin(a0 + math.pi / 4)))
    d = Vector((math.cos(a), math.sin(a)))
    e = p1 - p0
    det = d.x * (-e.y) - d.y * (-e.x)
    edge = (p0.x * (-e.y) - p0.y * (-e.x)) / det
    rho = reach * r
    y = -SPARKLE_DEPTH * r * (1.0 - rho / edge) - lift
    return rho * math.cos(a), y, rho * math.sin(a)


def sparkle(state: str | None):
    scale, turn = SPARKLE_FRAMES[state or "f1"]
    star = _faceted_star(scale, turn)
    kit.assign(star, kit.toon_material(SPARKLE_GOLD, light=SPARKLE_LIGHT, shade=SPARKLE_SHADE, gloss=0.0))
    kit.add_outline(star)
    # the glint: a short white streak down the lit facet of the upper point, turning with the star
    glint = kit.ink_stroke(
        [_on_star(scale, turn, turn + a, reach) for a, reach in ((99.0, 0.62), (101.0, 0.45), (104.0, 0.28))],
        weight=0.75,
        colour="#FFFFFF",
        name="glint",
    )
    return [_frame(SPARKLE_BOX), star, glint]


# ---- burst-bubble ----------------------------------------------------------------------------------

BUBBLE_BOX = 64
#: The whole bubble's radius (CSS px): 36 across, 41 with its ring, the confetti dot's 40.
BUBBLE_R = 18.0
#: The bubble's see-through body: (light, base, shade) as the reef's bubble, and its rim.
BUBBLE_BODY = kit.mix("aqua", "#FFFFFF", 0.56)
BUBBLE_SHADE = kit.mix("aqua", "sky", 0.35)
BUBBLE_RIM = kit.mix("aqua", "#FFFFFF", 0.82)
#: Opacity of the body's light, base and shade bands and of its rim: more see-through than the reef's
#: number bubble (which a numeral sits on), so the painting shows through a celebration bubble.
BUBBLE_ALPHA = (0.5, 0.45, 0.55)
BUBBLE_RIM_ALPHA = 0.92
BUBBLE_RIM_AT = 0.45
#: A water droplet: pale aqua, shaded toward sky, with a wet glint.
DROP = kit.mix("aqua", "#FFFFFF", 0.4)
DROP_SHADE = kit.mix("aqua", "teal", 0.35)


def _set(target, name: str, value) -> None:
    if hasattr(target, name):
        setattr(target, name, value)


def _film_material() -> bpy.types.Material:
    """A see-through cel material for the bubble's film (the kit's toon material is opaque): the kit's
    three light bands over a pale tint, a brighter rim where the surface turns away (cool lavender on
    the shade side), each band with its own opacity. Implemented here because the kit has no
    translucent material (the same recipe as the reef's number bubble)."""
    mat = bpy.data.materials.new("bubble film")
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
    light = kit.mix(BUBBLE_BODY, "#FFFFFF", 0.5)
    colour = ramp([(0.0, kit.linear_rgba(BUBBLE_SHADE)), (kit.SHADE_AT, kit.linear_rgba(BUBBLE_BODY)), (kit.LIGHT_AT, kit.linear_rgba(light))])
    rim_colour = ramp([(0.0, kit.linear_rgba(kit.mix(BUBBLE_RIM, "lavender", 0.6))), (kit.SHADE_AT, kit.linear_rgba(BUBBLE_RIM))])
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


def _circle(radius: float, a0: float, a1: float, n: int, y: float = 0.0):
    """n + 1 points on an arc in the view plane (degrees, a0 to a1), `y` deep."""
    out = []
    for k in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * k / n)
        out.append((radius * math.cos(a), y, radius * math.sin(a)))
    return out


def _ring(radius: float, weight: float = 1.0, y: float = 0.0) -> bpy.types.Object:
    """The silhouette ink of a see-through round body: a closed drawn line just outside its edge
    (world units are CSS px here, so the line's middle sits half a line width out). The kit's hull
    cannot be used: through a see-through body its far wall would show as an ink fill."""
    half = kit.OUTLINE_PX * weight / 2
    pts = _circle(radius + half - 0.3, 0.0, 360.0, 48, y)[:-1]
    obj = kit.ink_stroke(pts, weight=weight, taper=False, name="bubble ring")
    obj.data.splines[0].use_cyclic_u = True
    return obj


def _whole_bubble(r: float):
    """f1: the whole bubble, as the reef paints them: a pale see-through tint, a bright rim, the ink
    ring, a curved gleam at the upper left and a dot of light at the lower right."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=32)
    ball = bpy.context.object
    ball.name = "bubble"
    kit.assign(ball, _film_material())
    kit.shade_smooth(ball)
    ring = _ring(r)
    gleam = kit.ink_stroke(
        [(0.66 * r * math.cos(math.radians(a)), -1.05 * r, 0.66 * r * math.sin(math.radians(a))) for a in (168, 150, 132, 114, 100)],
        weight=1.05,
        colour="#FFFFFF",
        name="gleam",
    )
    a = math.radians(-50)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.5, segments=20, ring_count=10, location=(0.66 * r * math.cos(a), -1.05 * r, 0.66 * r * math.sin(a)))
    dot = kit.assign(bpy.context.object, kit.flat_material("#FFFFFF"))
    return [ball, ring, gleam, dot]


def _drop(centre, radius: float, toward_deg: float, stretch: float = 1.0, weight: float = 0.7) -> bpy.types.Object:
    """A water droplet flying outward: a round head with a short rounded tail behind it (stretch 1 is a
    round drop). Shaped in the mesh, never by object scale (line widths divide by the mean scale)."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=32, ring_count=16)
    obj = bpy.context.object
    obj.name = "droplet"
    if stretch > 1.0:
        a = math.radians(toward_deg)
        d = Vector((math.cos(a), 0.0, math.sin(a)))
        for v in obj.data.vertices:
            along = v.co.dot(d)
            if along < 0:  # the trailing half drawn out into a tail, narrowing toward its end
                t = -along / radius
                side = v.co - d * along
                v.co = d * along * stretch + side * (1.0 - 0.45 * t * t)
    obj.location = centre
    kit.assign(obj, kit.toon_material(DROP, shade=DROP_SHADE, gloss=1.0, gloss_size=1.4))
    kit.shade_smooth(obj)
    kit.add_outline(obj, weight=weight)
    return obj


def _film_scrap(radius: float, a0: float, a1: float, width: float) -> list:
    """A scrap of the burst film's rim: a curved band, pale with an ink edge, drawn as two strokes. The
    ink one is wider; the pale one stands in front of it (clear of the ink tube's front) and stops a
    little short, so the ink closes its ends. World units are CSS px, so widths are in px."""
    edge = 0.75 * kit.OUTLINE_PX
    ink_w = width + 2 * edge
    ink = kit.ink_stroke(_circle(radius, a0, a1, 8, 0.0), weight=ink_w / kit.OUTLINE_PX, name="scrap ink")
    trim = min(5.0, (a1 - a0) * 0.2)
    pale = kit.ink_stroke(_circle(radius, a0 + trim, a1 - trim, 8, -(ink_w / 2 + 0.3)), weight=width / kit.OUTLINE_PX, colour=BUBBLE_RIM, name="scrap")
    return [ink, pale]


#: The pop's droplets, one side of the bubble (the other side is the same turned half round, so every
#: frame is point-symmetric and stays in register): (angle, size share, stretch share).
BURST_DROPS = [(12.0, 1.0, 1.0), (62.0, 0.78, 0.8), (118.0, 0.92, 1.1)]
#: Each pop frame. scraps: (radius, share of each gap between droplets the rim scrap keeps, band width)
#: or None; drops: (distance, radius, tail stretch); specks: tiny drops between, (distance, radius) or None.
BURST_FRAMES = {
    "f2": {"scraps": (20.0, 0.82, 3.0), "drops": (22.5, 2.3, 1.25), "specks": None, "flash": 11.5},
    "f3": {"scraps": (24.0, 0.36, 2.2), "drops": (25.0, 3.0, 1.9), "specks": None, "flash": None},
    "f4": {"scraps": None, "drops": (26.0, 2.4, 1.0), "specks": (20.5, 1.4), "flash": None},
}
#: The pop's flash in f2: a pale lemon eight-point burst where the bubble was (no words: the shape says
#: "pop"), cut like the sparkle.
FLASH = kit.mix("lemon", "#FFFFFF", 0.45)
#: Every frame's art must stay inside the framing square (less a hair), or the kit would re-frame that
#: one frame and the set would fall out of register.
BURST_LIMIT = (BUBBLE_BOX - 2 * kit.PAD_PX) / 2 - 0.2


def burst_bubble(state: str | None):
    frame = _frame(BUBBLE_BOX)
    if state in (None, "f1"):
        return [frame, *_whole_bubble(BUBBLE_R)]
    spec = BURST_FRAMES[state]
    parts = [frame]
    reach = []  # how far each part reaches from the centre, outline included (CSS px)
    angles = [a + half for half in (0.0, 180.0) for a, _, _ in BURST_DROPS]
    gaps = [((a, b if b > a else b + 360.0)) for a, b in zip(sorted(angles), sorted(angles)[1:] + sorted(angles)[:1])]
    if spec["scraps"] is not None:  # the film tears between the droplets, its rim flying apart in scraps
        radius, keep, width = spec["scraps"]
        for a, b in gaps:
            mid, arc = (a + b) / 2, (b - a - 14.0) * keep
            parts += _film_scrap(radius, mid - arc / 2, mid + arc / 2, width)
            reach.append(radius + width / 2 + 0.75 * kit.OUTLINE_PX)
    at, drop_r, drop_stretch = spec["drops"]
    for a, size, stretch in BURST_DROPS:
        for half in (0.0, 180.0):
            ang = math.radians(a + half)
            dist = at * (0.94 + 0.06 * size)
            centre = (dist * math.cos(ang), -3.0, dist * math.sin(ang))
            parts.append(_drop(centre, drop_r * size, a + half, 1.0 + (drop_stretch - 1.0) * stretch))
            reach.append(dist + drop_r * size + 0.7 * kit.OUTLINE_PX)
    if spec["specks"] is not None:
        dist, speck_r = spec["specks"]
        for a, b in gaps:
            ang = math.radians((a + b) / 2)
            parts.append(_drop((dist * math.cos(ang), -3.0, dist * math.sin(ang)), speck_r, 0.0, weight=0.55))
            reach.append(dist + speck_r + 0.55 * kit.OUTLINE_PX)
    if spec["flash"] is not None:
        flash = _faceted_star(1.0, 22.5, radius=spec["flash"], waist=0.52, depth=0.3, points=8, y=-1.0)
        kit.assign(flash, kit.toon_material(FLASH, shade=kit.mix("lemon", "golden", 0.3), gloss=0.0))
        kit.add_outline(flash, weight=0.8)
        parts.append(flash)
        reach.append(spec["flash"] + 0.8 * kit.OUTLINE_PX)
    if max(reach) > BURST_LIMIT:
        raise ValueError(f"burst-bubble {state}: art reaches {max(reach):.1f} px, past the frame's {BURST_LIMIT:.1f}")
    return parts


# ---- leaf ----------------------------------------------------------------------------------------------

LEAF_BOX = (40, 24)
#: Variant a: a broad jungle leaf, a fresh yellow-green like the painted banana leaves; b: a slim young
#: leaf, lighter. Mixed toward lemon, never toward the canopy: a canopy mix goes olive and grey.
LEAF_A = kit.mix("lemon", "teal", 0.5)
LEAF_B = kit.mix("lemon", "turquoise", 0.4)
STEM = kit.mix("canopy", "bark", 0.35)
#: Each variant: half width share of length, where it is widest (0 base to 1 tip), fullness, drip tip
#: (how far the tip is drawn out into a point, as jungle leaves shed rain), midrib bend, fold (the ridge
#: along the midrib), tip curl toward the camera, vein pairs.
LEAF_LOOKS = {
    "a": {"colour": LEAF_A, "width": 0.31, "widest": 0.4, "full": 0.85, "drip": 0.5, "bend": 0.07, "fold": 0.22, "curl": 0.1, "veins": 3},
    "b": {"colour": LEAF_B, "width": 0.2, "widest": 0.36, "full": 0.9, "drip": 0.0, "bend": 0.09, "fold": 0.28, "curl": 0.18, "veins": 2},
}
LEAF_LEN = 2.0
LEAF_THICK = 0.05
#: How far drawn lines stand off the leaf, so the subdivided surface (which sinks a little on the fold's
#: ridge) never covers them.
LEAF_LIFT = 0.012


def _smooth01(a: float, b: float, x: float) -> float:
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


class _Leaf:
    def __init__(self, look: dict):
        self.look = look
        self.p = math.log(0.5) / math.log(look["widest"])  # u**p is 0.5 where the leaf is widest

    def half_width(self, u: float) -> float:
        u = min(1.0, max(0.0, u))
        k = math.sin(math.pi * u**self.p) ** self.look["full"]
        # the drip tip: the last stretch narrows faster, into a drawn-out point
        k *= 1.0 - self.look["drip"] * _smooth01(0.55, 1.0, u) ** 0.8
        return LEAF_LEN * self.look["width"] * max(0.04, k)

    def point(self, u: float, v: float, lift: float = 0.0) -> tuple[float, float, float]:
        """u: 0 at the stalk to 1 at the tip; v: -1 (lower edge) to 1 (upper edge)."""
        h = self.half_width(u)
        x = LEAF_LEN * (u - 0.5)
        z = LEAF_LEN * self.look["bend"] * math.sin(math.pi * u) + v * h
        y = -self.look["fold"] * h * (1.0 - abs(v) ** 1.2) - LEAF_LEN * self.look["curl"] * u**2.2
        return x, y - lift, z


def _leaf_blade(leaf: _Leaf, nu: int = 48, nv: int = 16) -> bpy.types.Object:
    verts = [leaf.point(i / nu, -1 + 2 * j / nv) for i in range(nu + 1) for j in range(nv + 1)]
    faces = []
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
    obj = kit.mesh_object("leaf", verts, faces)
    # an open sheet's normals may come out either way round: grow the body away from the camera
    # whichever way they face, so the drawn lines on the front stay on top
    facing_camera = sum(p.normal.y for p in obj.data.polygons) < 0
    body = obj.modifiers.new("body", "SOLIDIFY")
    body.thickness = LEAF_THICK
    body.offset = -1.0 if facing_camera else 1.0
    body.use_rim = True
    kit.subdivide(obj, 1)
    return obj


def leaf(state: str | None):
    look = LEAF_LOOKS[state or "a"]
    shape = _Leaf(look)
    colour = look["colour"]
    blade = _leaf_blade(shape)
    # the lit side stays a leaf's yellow-green (the kit's light band leans to warm white, which washes a
    # small leaf out against the painted grass)
    kit.assign(blade, kit.toon_material(colour, light=kit.mix(colour, "lemon", 0.45), gloss=0.55))
    kit.shade_smooth(blade)
    kit.add_outline(blade)
    midrib = kit.ink_stroke(
        [shape.point(u, 0.0, LEAF_LIFT) for u in (0.03, 0.2, 0.4, 0.6, 0.78, 0.9)],
        weight=0.55,
        colour=kit.line_colour(colour, 0.35),
        name="midrib",
    )
    veins = []
    n = look["veins"]
    vein_colour = kit.line_colour(colour, 0.2)
    for k in range(n):
        u0 = 0.2 + 0.4 * k / max(1, n - 1) if n > 1 else 0.4
        for side in (-1, 1):
            pts = [shape.point(u0 + 0.16 * t, side * 0.7 * t, LEAF_LIFT) for t in (0.0, 0.35, 0.7, 1.0)]
            veins.append(kit.ink_stroke(pts, weight=0.4, colour=vein_colour, name="vein"))
    sx, sy, sz = shape.point(0.0, 0.0)
    stalk = kit.ink_stroke(
        [(sx - 0.3, sy + 0.01, sz - 0.11), (sx - 0.15, sy, sz - 0.04), (sx + 0.08, sy - 0.01, sz)],
        weight=0.95,
        colour=STEM,
        name="stalk",
    )
    return [blade, midrib, *veins, stalk]


# ---- shell-confetti -------------------------------------------------------------------------------------

SHELL_BOX = 32
#: A little turban shell: lavender whorls, a peach lip round a coral-pink mouth.
SHELL_BODY = "lavender"
SHELL_SHADE = kit.mix("purple", "lavender", 0.35)
SHELL_LIP = "peach"
SHELL_MOUTH = kit.mix("coral", "lightRed", 0.5)
#: Whorls, height and base radius (its own units), and the tilt of its axis (apex to the upper right).
SHELL_WHORLS = 3
SHELL_H = 1.5
SHELL_R = 0.72
SHELL_TILT = 32.0
#: Where the mouth opens: (t up the axis, phi round it in degrees; 0 faces the camera, negative is left).
SHELL_MOUTH_AT = (0.12, -28.0)


def _shell_env(t: float) -> float:
    """The shell's silhouette along its axis: a rounded body whorl at the bottom, a cone to a blunt apex."""
    m = 0.26
    if t < m:
        d = (m - t) / m
        return max(0.0, 1.0 - d**2.0) ** 0.5
    d = (t - m) / (1 - m)
    return max(0.0, 1.0 - d**1.25) ** 0.85


def _shell_local(t: float, phi: float, lift: float = 0.0) -> Vector:
    """A point of the shell in its own frame (axis +Z, phi 0 toward the camera): whorls bulge between
    helical sutures, which climb one whorl per turn."""
    p = SHELL_WHORLS * t * 0.92 - phi / (2 * math.pi)
    f = p - math.floor(p)
    bulge = math.sin(math.pi * f) ** 0.6  # 0 at a suture, 1 mid-whorl
    fade = min(1.0, t / 0.2) * min(1.0, (1.0 - t) / 0.1)
    r = SHELL_R * _shell_env(t) * (1.0 - 0.1 * (1.0 - bulge) * fade) + lift
    return Vector((r * math.sin(phi), -r * math.cos(phi), SHELL_H * t))


def _tilt(v: Vector) -> Vector:
    a = math.radians(SHELL_TILT)
    return Vector((v.x * math.cos(a) + v.z * math.sin(a), v.y, -v.x * math.sin(a) + v.z * math.cos(a)))


def _shell_point(t: float, phi: float, lift: float = 0.0) -> Vector:
    return _tilt(_shell_local(t, phi, lift))


def _shell_body(rings: int = 90, segs: int = 48) -> bpy.types.Object:
    ts = [(1 - math.cos(math.pi * i / rings)) / 2 for i in range(rings + 1)]
    verts = [tuple(_shell_point(0.0, 0.0))]
    for t in ts[1:-1]:
        for j in range(segs):
            verts.append(tuple(_shell_point(t, 2 * math.pi * j / segs - math.pi)))
    verts.append(tuple(_shell_point(1.0, 0.0)))
    top = len(verts) - 1
    ring = lambda i, j: 1 + (i - 1) * segs + (j % segs)  # noqa: E731
    faces = [(0, ring(1, j + 1), ring(1, j)) for j in range(segs)]
    for i in range(1, rings - 1):
        for j in range(segs):
            faces.append((ring(i, j), ring(i, j + 1), ring(i + 1, j + 1), ring(i + 1, j)))
    faces += [(ring(rings - 1, j), ring(rings - 1, j + 1), top) for j in range(segs)]
    obj = kit.mesh_object("shell", verts, faces)
    kit.assign(obj, kit.toon_material(SHELL_BODY, shade=SHELL_SHADE, gloss=0.8))
    kit.shade_smooth(obj)
    kit.add_outline(obj)
    return obj


def shell_confetti(state: str | None):
    body = _shell_body()
    line = kit.line_colour(SHELL_BODY, 0.45)
    sutures = []
    for n in range(1, SHELL_WHORLS + 1):
        pts = []
        for deg in range(-56, 81, 12):
            phi = math.radians(deg)
            t = (n + phi / (2 * math.pi)) / (SHELL_WHORLS * 0.92)
            if 0.2 < t < 0.86:
                pts.append(tuple(_shell_point(t, phi, 0.006)))
        if len(pts) >= 3:
            sutures.append(kit.ink_stroke(pts, weight=0.5, colour=line, name="suture"))
    # the mouth: an oval opening low on the body whorl's left front, leaning with the axis: a raised
    # peach lip round a coral-pink inside, darker where it goes deep (its own outline ring, a shape cue)
    at = _shell_point(SHELL_MOUTH_AT[0], math.radians(SHELL_MOUTH_AT[1]))
    axis = _tilt(Vector((math.sin(math.radians(-18)), 0.0, math.cos(math.radians(-18)))))
    toward = Vector((0.0, -1.0, 0.0))
    lip = _oval_disc("lip", at + toward * 0.02, axis, 0.42, 0.28, 0.1)
    kit.assign(lip, kit.toon_material(SHELL_LIP, gloss=0.6))
    kit.shade_smooth(lip)
    kit.add_outline(lip, weight=0.8)
    inside = _oval_disc("mouth", at + toward * 0.12 + axis * 0.02, axis, 0.32, 0.18, 0.02)
    kit.assign(inside, kit.flat_material(SHELL_MOUTH))
    deep = _oval_disc("deep", at + toward * 0.15 + axis * 0.08 + Vector((0.035, 0.0, 0.0)), axis, 0.2, 0.09, 0.02)
    kit.assign(deep, kit.flat_material(kit.mix(SHELL_MOUTH, kit.INK, 0.45)))
    return [body, *sutures, lip, inside, deep]


def _oval_disc(name: str, centre: Vector, axis: Vector, half_long: float, half_short: float, half_depth: float) -> bpy.types.Object:
    """A rounded oval lozenge facing the camera, its long side along `axis` (in the view plane): shaped in
    the mesh (a squashed sphere), so the object keeps a uniform scale for the line widths."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=40, ring_count=20)
    obj = bpy.context.object
    obj.name = name
    long_dir = Vector((axis.x, 0.0, axis.z)).normalized()
    short_dir = Vector((-long_dir.z, 0.0, long_dir.x))
    for v in obj.data.vertices:
        c = v.co.copy()
        v.co = long_dir * c.z * half_long + short_dir * c.x * half_short + Vector((0.0, c.y * half_depth, 0.0))
    obj.location = centre
    return obj


ASSETS = {
    "sparkle": {"size": SPARKLE_BOX, "build": sparkle, "states": FRAMES},
    "burst-bubble": {"size": BUBBLE_BOX, "build": burst_bubble, "states": FRAMES},
    "leaf": {"size": LEAF_BOX, "build": leaf, "states": ["a", "b"]},
    "shell-confetti": {"size": SHELL_BOX, "build": shell_confetti},
}
