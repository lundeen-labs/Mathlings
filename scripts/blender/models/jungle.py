"""Jungle pieces (Banana Grove, Lily Pond, Tower Cliffs, Seesaw River).

  banana    Banana Grove: the ten-frame's counter, one curved banana with its stem and dark tip
  coconut   Lily Pond: a coconut on Rhythm's raft (make ten); "locked" is a pre-filled one, paler,
            ringed with a dashed ink line instead of the solid one
  nut       Tower Cliffs: an acorn, a one in the base-ten tray and the counter in the teen crates
  bamboo    Tower Cliffs: a ten, a bamboo stick of exactly ten segments (the ten stays countable)
  stone     Seesaw River: a smooth river stone, the seesaw's weight
  lilypad   Lily Pond: the number key and answer slot behind a live numeral. "plain" is the base
            picture under its own name; "lit" is golden with a pink water lily on the rim (a shape
            cue as well as a colour). The top stays one calm, light band for the numeral.

Every builder takes the state (None for the base picture) and returns what to frame. Sizes are the
largest the app draws the piece on screen, in CSS px (scene px times the Stage's MAX_SCALE 2):
  counters  r 22 in a 56 px cell (scenes/tenFrameScene.ts, makeTenScene.ts COUNTER_R): 44 scene px -> 88
  nut       the teen crates' counter (44 scene px; also a base-ten one, UNIT 22): 88
  bamboo    a ten rod, ROD_W 22 x ROD_H 238 (manipulatives/baseTenLayout.ts): 44 x 476
  stone     WEIGHT_R 13 (scenes/balanceScene.ts, sandbox/boards.ts): 26 scene px -> 52
  lilypad   FactRecall's keys are 64 CSS px and its answer slot 96 (not on the Stage, no board scale): 96

Colours are palette names or blends of them (kit.mix). Where the kit's derived light band (a mix
toward warm white) washed a colour out, the light band is a palette blend instead (toon_material's
`light`), so a bamboo's lit side is a sunny yellow-green, as in the Tower Cliffs painting.

Axes: X right, Z up, -Y toward the camera (a front view; `view` in ASSETS tilts it).
Render (docs/product/piece-art-pipeline.md):
  Linux / CI   npm run art:pieces -- jungle
               (xvfb-run -a blender -b -noaudio --python scripts/blender/build.py -- jungle)
  Windows      & "C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe" -b -noaudio --python scripts/blender/build.py -- jungle
               (PowerShell, from the repo root; no xvfb)
  One piece    ... build.py -- jungle --only lilypad --preview <dir>
"""

from __future__ import annotations

import math
from typing import Callable, Sequence

from mathutils import Vector

import stylekit as kit

FAMILY = "jungle"
#: The look-at-it composite: the raft's pond (Lily Pond), Beaker for scale.
PREVIEW_BACKDROP = "sprites/jungle/pond_01.webp"
PREVIEW_FOCUS = (0.5, 0.62)
PREVIEW_CHARACTER = "sprites/beaker/idle_01.webp"

Vec3 = tuple[float, float, float]
FRONT = Vector((0.0, -1.0, 0.0))

# ---- geometry helpers ---------------------------------------------------------------------------


def _smoothstep(a: float, b: float, x: float) -> float:
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _rings_to_faces(rings: list[list[int]]) -> list[tuple[int, ...]]:
    """Quads between consecutive rings of equal length; a one-vertex ring is a pole (a triangle fan).
    Winding is left to `kit.mesh_object`, which makes the normals consistent (outward)."""
    faces: list[tuple[int, ...]] = []
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(a) == 1:
            n = len(b)
            faces += [(a[0], b[j], b[(j + 1) % n]) for j in range(n)]
        elif len(b) == 1:
            n = len(a)
            faces += [(a[j], a[(j + 1) % n], b[0]) for j in range(n)]
        else:
            n = len(a)
            faces += [(a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]) for j in range(n)]
    return faces


def _revolve(
    name: str,
    profile: Sequence[tuple[float, float]],
    *,
    segments: int = 48,
    deform: Callable[[float, float, float], Vec3] | None = None,
):
    """A closed surface of revolution round Z from a (radius, z) profile listed bottom to top. A
    radius of 0 is a pole, so a profile that starts and ends at r = 0 makes a closed mesh. `deform`
    moves every vertex afterwards (the shape stays in the mesh: object scale stays 1)."""
    verts: list[Vec3] = []
    rings: list[list[int]] = []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([len(verts)])
            verts.append((0.0, 0.0, z))
            continue
        ring = []
        for j in range(segments):
            a = 2 * math.pi * j / segments
            ring.append(len(verts))
            verts.append((r * math.cos(a), r * math.sin(a), z))
        rings.append(ring)
    if deform is not None:
        verts = [deform(*v) for v in verts]
    return kit.mesh_object(name, verts, _rings_to_faces(rings))


def _ellipsoid(name: str, rx: float, ry: float, rz: float, *, rings: int = 24, segments: int = 48, deform=None):
    """An ellipsoid built in the mesh (no object scale), optionally deformed afterwards."""
    profile = [(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)]

    def shape(x: float, y: float, z: float) -> Vec3:
        p = (x * rx, y * ry, z * rz)
        return deform(*p) if deform else p

    return _revolve(name, profile, segments=segments, deform=shape)


def _place(obj, location: Sequence[float]):
    obj.location = tuple(location)
    return obj


def _toon(obj, base: str, *, outline: float | None = 1.0, sub: int = 0, **material):
    """Material, smooth shading, optional subdivision, then the outline (the kit's order)."""
    kit.assign(obj, kit.toon_material(base, **material))
    kit.shade_smooth(obj)
    if sub:
        kit.subdivide(obj, sub)
    if outline:
        kit.add_outline(obj, outline)
    return obj


def _dot(location: Sequence[float], radius: float, colour: str, flat: float = 0.5):
    """A round decal (an eye, a speckle): a small sphere of one flat colour, flattened toward the
    camera. Sink it about half into the surface it sits on."""
    obj = _ellipsoid("dot", radius, radius * flat, radius, rings=8, segments=16)
    kit.assign(obj, kit.flat_material(colour))
    kit.shade_smooth(obj)
    return _place(obj, location)


def _sweep(
    name: str,
    spine: Sequence[Vector],
    radius: Callable[[float], float],
    *,
    section: Callable[[float], float] = lambda a: 1.0,
    depth: float = 1.0,
    around: int = 30,
    cap_rings: int = 6,
):
    """A tube along a spine in the XZ plane, closed at both ends by round caps (no blade, no point).

    Ring point at angle a: p + side*cos(a)*r*k + front*sin(a)*r*k*depth with k = section(a). `side`
    lies in the XZ plane: for a spine running left to right round a centre above it, it points out of
    the curve's belly (down at the bottom). `front` is -Y, toward the camera.
    """
    n = len(spine)
    frames = []
    for i, p in enumerate(spine):
        tan = (spine[min(i + 1, n - 1)] - spine[max(i - 1, 0)]).normalized()
        frames.append((p, tan, tan.cross(FRONT).normalized()))

    verts: list[Vec3] = []
    rings: list[list[int]] = []

    def ring(p: Vector, side: Vector, r: float) -> None:
        idx = []
        for j in range(around):
            a = 2 * math.pi * j / around
            k = section(a)
            q = p + side * (math.cos(a) * r * k) + FRONT * (math.sin(a) * r * k * depth)
            idx.append(len(verts))
            verts.append(tuple(q))
        rings.append(idx)

    def cap(p: Vector, tan: Vector, side: Vector, r: float, outward: float, first: bool) -> None:
        steps = [(p + tan * (outward * r * math.sin(math.pi / 2 * k / cap_rings)), r * math.cos(math.pi / 2 * k / cap_rings)) for k in range(1, cap_rings)]
        pole = p + tan * (outward * r)
        if first:
            rings.append([len(verts)])
            verts.append(tuple(pole))
            for q, rr in reversed(steps):
                ring(q, side, rr)
        else:
            for q, rr in steps:
                ring(q, side, rr)
            rings.append([len(verts)])
            verts.append(tuple(pole))

    p0, t0, s0 = frames[0]
    cap(p0, t0, s0, radius(0.0), -1.0, first=True)
    for i, (p, _tan, side) in enumerate(frames):
        ring(p, side, radius(i / (n - 1)))
    p1, t1, s1 = frames[-1]
    cap(p1, t1, s1, radius(1.0), 1.0, first=False)
    return kit.mesh_object(name, verts, _rings_to_faces(rings))


def _tube_point(spine: Sequence[Vector], i: int, r: float, a: float, depth: float) -> Vector:
    """The point at ring angle `a` and radius `r` of `_sweep`'s ring i (for lines drawn on a tube)."""
    n = len(spine)
    tan = (spine[min(i + 1, n - 1)] - spine[max(i - 1, 0)]).normalized()
    side = tan.cross(FRONT).normalized()
    return spine[i] + side * (math.cos(a) * r) + FRONT * (math.sin(a) * r * depth)


# ---- banana -------------------------------------------------------------------------------------

#: The banana's spine runs through three points (front view, X right, Z up): the blossom tip at the
#: left, the belly low in the middle, the stem end high on the right. A crescent set down on a table.
BANANA_TIP = Vector((-0.95, 0.0, 0.12))
BANANA_BELLY = Vector((0.0, 0.0, -0.42))
BANANA_STEM = Vector((0.88, 0.0, 0.34))
BANANA_R = 0.31
BANANA_DEPTH = 0.9
BANANA = kit.mix("lemon", "golden", 0.5)


def _circle_through(a: Vector, b: Vector, c: Vector) -> tuple[Vector, float]:
    """Centre and radius of the circle through three points of the XZ plane."""
    ax, az, bx, bz, cx, cz = a.x, a.z, b.x, b.z, c.x, c.z
    d = 2 * (ax * (bz - cz) + bx * (cz - az) + cx * (az - bz))
    ux = ((ax * ax + az * az) * (bz - cz) + (bx * bx + bz * bz) * (cz - az) + (cx * cx + cz * cz) * (az - bz)) / d
    uz = ((ax * ax + az * az) * (cx - bx) + (bx * bx + bz * bz) * (ax - cx) + (cx * cx + cz * cz) * (bx - ax)) / d
    centre = Vector((ux, 0.0, uz))
    return centre, (a - centre).length


def _banana_spine(n: int = 40) -> list[Vector]:
    centre, radius = _circle_through(BANANA_TIP, BANANA_BELLY, BANANA_STEM)
    a0 = math.atan2(BANANA_TIP.z - centre.z, BANANA_TIP.x - centre.x)
    a1 = math.atan2(BANANA_STEM.z - centre.z, BANANA_STEM.x - centre.x)
    if a1 < a0:
        a1 += 2 * math.pi
    return [centre + Vector((math.cos(a), 0.0, math.sin(a))) * radius for a in (a0 + (a1 - a0) * i / (n - 1) for i in range(n))]


def _banana_radius(t: float) -> float:
    # fat in the middle, a blunt blossom end (t = 0) and a neck narrowing toward the stem (t = 1)
    t = min(1.0, max(0.0, t))
    body = 0.42 + 0.58 * math.sin(math.pi * t) ** 0.6
    return BANANA_R * body * (1.0 - 0.22 * _smoothstep(0.75, 1.0, t))


#: Ring angle of the front face's two ridges (the five facets' crests either side of the front).
BANANA_CREST = math.radians(54)


def _banana_section(a: float) -> float:
    # five soft ridges round the fruit: the cel bands break on them like a real banana's facets
    return 1.0 + 0.05 * math.cos(5 * (a - BANANA_CREST))


def banana(state: str | None):
    spine = _banana_spine()
    fruit = _sweep("banana", spine, _banana_radius, section=_banana_section, depth=BANANA_DEPTH)
    _toon(fruit, BANANA, light="lemon", gloss=0.85, sub=1)

    # the stem: a stubby neck bending up and to the right out of the stem end, cut off square
    end = spine[-1]
    tan = (spine[-1] - spine[-3]).normalized()
    aim = Vector((0.72, 0.0, 0.69)).normalized()
    r_stem = _banana_radius(1.0) * 0.78
    stem_spine = []
    for i in range(8):
        u = i / 7
        d = (tan * (1 - u) + aim * u).normalized()
        stem_spine.append(end + d * (0.03 + 0.27 * u) - tan * 0.04)
    stem = _sweep("banana stem", stem_spine, lambda t: r_stem * (1.0 - 0.12 * t), depth=0.95, around=20, cap_rings=2)
    green = kit.mix(kit.mix("canopy", "lemon", 0.3), "bark", 0.3)  # a green-brown stalk
    _toon(stem, green, light=kit.mix(green, "lemon", 0.35), gloss=0.0, outline=0.85)
    cut = _dot(stem_spine[-1] + aim * (r_stem * 0.45), r_stem * 0.62, kit.line_colour("bark", 0.3), flat=0.6)

    # the blossom end's dark tip
    back = (spine[0] - spine[3]).normalized()
    tip = _ellipsoid("banana tip", 0.095, 0.095, 0.095, rings=10, segments=20)
    _place(tip, spine[0] + back * (_banana_radius(0.0) * 0.86))
    brown = kit.mix("bark", "ink", 0.2)
    _toon(tip, brown, light=kit.mix("bark", "orange", 0.2), gloss=0.2, outline=0.7)

    # the lower front ridge, drawn (the SVG banana's golden ridge line)
    n = len(spine)
    ridge = [
        tuple(_tube_point(spine, i, _banana_radius(i / (n - 1)) * 1.05, BANANA_CREST, BANANA_DEPTH))
        for i in range(5, n - 7, 3)
    ]
    line = kit.ink_stroke(ridge, weight=0.55, colour=kit.line_colour(BANANA, 0.35), name="banana ridge")
    return [fruit, stem, cut, tip, line]


# ---- coconut ------------------------------------------------------------------------------------

COCO = kit.mix("bark", "orange", 0.2)
COCO_LOCKED = kit.mix("bark", "peach", 0.72)


#: The coconut leans its eye end a little to the right, so it sits like a thing set down, not a ball.
COCO_LEAN = math.radians(14)


def _coco_shape(x: float, y: float, z: float) -> Vec3:
    """The unit sphere made a coconut: a touch wider than tall, the eye end a little pointed, leaning."""
    z = z * 0.92 + 0.12 * max(0.0, z) ** 4 - 0.04 * max(0.0, -z) ** 2
    c, s = math.cos(COCO_LEAN), math.sin(COCO_LEAN)
    return (x * c + z * s, y, -x * s + z * c)


def _coco_point(lat: float, lon: float, lift: float = 0.0) -> Vector:
    """A point on the coconut. lat: degrees above the equator; lon: degrees from the front (-Y)
    toward the right (+X). `lift` moves it out along the sphere's normal (negative sinks it)."""
    la, lo = math.radians(lat), math.radians(lon)
    n = Vector((math.cos(la) * math.sin(lo), -math.cos(la) * math.cos(lo), math.sin(la)))
    return Vector(_coco_shape(*n)) + n * lift


#: Husk fibres, a hairy coat: (lat, lon) spread over the front by a golden-angle spiral, each a short
#: stroke at a turning angle. Kept off the eyes.
def _fibres(count: int) -> list[tuple[float, float, float]]:
    out = []
    for k in range(count):
        # even spread over the visible cap of the sphere (within 75 degrees of the view direction)
        c = 1 - (k + 0.5) / count * (1 - math.cos(math.radians(75)))
        rho = math.degrees(math.acos(c))
        phi = k * 137.508
        lat = rho * math.sin(math.radians(phi))
        lon = rho * math.cos(math.radians(phi))
        if lat > 22 and abs(lon) < 34:  # the eyes' patch
            continue
        out.append((lat, lon, (phi * 1.7) % 180 - 90))
    return out


#: The three eyes: two above, one below, toward the top of the front.
COCO_EYES = [(52, -14, 0.10), (52, 14, 0.10), (38, 0, 0.09)]


def _dashed_ring(outline: Callable[[float], Vector], *, dashes: int, duty: float, weight: float, px: float, y: float):
    """A ring of ink dashes just outside a piece's silhouette, floating in front of the piece so nothing
    hides it: the "dashed feel" of a locked, pre-filled piece. `outline(a)` is the front-view
    silhouette (X, Z) at parameter a in [0, 2 pi), anticlockwise. `px` is about one CSS px in world
    units at the render (the kit sets the real line width at render time; this only puts each dash's
    centreline half a line width outside the silhouette)."""
    half = 0.5 * weight * kit.OUTLINE_PX * px

    def at(a: float) -> tuple[float, float, float]:
        p = outline(a)
        t = outline(a + 1e-3) - outline(a - 1e-3)
        n = Vector((t.z, 0.0, -t.x)).normalized()  # outward for an anticlockwise outline
        q = p + n * half
        return (q.x, y, q.z)

    strokes = []
    for k in range(dashes):
        a0 = 2 * math.pi * k / dashes + math.pi / dashes * 0.5
        a1 = a0 + 2 * math.pi / dashes * duty
        pts = [at(a0 + (a1 - a0) * i / 3) for i in range(4)]
        strokes.append(kit.ink_stroke(pts, weight=weight, name=f"dash {k}"))
    return strokes


def coconut(state: str | None):
    locked = state == "locked"
    base = COCO_LOCKED if locked else COCO
    light = kit.mix(base, "peach", 0.45 if not locked else 0.5)
    shell = _ellipsoid("coconut", 1.0, 1.0, 1.0, deform=_coco_shape)
    # a matte husk (no glint: on brown fibre it read as a smudge), the shade band kept off the ink
    _toon(shell, base, light=light, shade=kit.mix(base, "ink", 0.24), gloss=0.0, outline=0.35 if locked else 1.0)
    parts = [shell]
    if locked:
        # a thin hull in a soft brown instead of the ink (a local swap of the kit's hull material), so
        # the dashes carry the outline
        shell.data.materials[-1] = kit.flat_material(kit.line_colour(base, 0.3), name="soft hull", cull=True)

    dark = kit.line_colour(base, 0.15 if not locked else 0.0)
    pale = kit.mix(light, "#FFFBF0", 0.25)
    for k, (lat, lon, ang) in enumerate(_fibres(30)):
        d = math.radians(ang)
        length = 9 + (k * 7) % 6
        pts = [tuple(_coco_point(lat + s * math.sin(d), lon + s * math.cos(d))) for s in (-length / 2, 0, length / 2)]
        parts.append(kit.ink_stroke(pts, weight=0.42, colour=pale if k % 3 == 0 else dark, name=f"fibre {k}"))

    eye = kit.line_colour(base, 0.6 if not locked else 0.25)
    for lat, lon, r in COCO_EYES:
        parts.append(_dot(_coco_point(lat, lon, -0.02), r, eye, flat=0.45))

    if locked:
        # 88 CSS px box, about 2.1 world units across with the outline: ~0.025 world units per CSS px
        # the silhouette is the image of the y = 0 circle: the shape never mixes Y into X or Z
        parts += _dashed_ring(lambda a: Vector(_coco_shape(math.cos(a), 0.0, math.sin(a))), dashes=16, duty=0.55, weight=0.95, px=0.025, y=-1.3)
    return parts


# ---- nut (acorn) --------------------------------------------------------------------------------

CAP_R = 0.77
CAP_RIM_Z = 0.22
CAP_H = 0.42


def _acorn_body():
    """An egg, narrow end down: the nut. Its top (z 0.4) is hidden inside the cap."""
    zc, half = -0.30, 0.70
    prof = []
    for i in range(29):
        u = -1.0 + 2.0 * i / 28
        prof.append((0.60 * math.sqrt(max(0.0, 1.0 - u * u)) * (1.0 + 0.22 * u), zc + half * u))
    return _revolve("acorn body", prof, segments=40)


def _cap_point(s: float, a: float) -> Vector:
    """A point on the cap's dome: s 0 at the rim to 1 at the top, a the angle round Z (-90 deg is
    the front)."""
    phi = math.pi / 2 * s
    r = CAP_R * math.cos(phi) ** 0.85
    return Vector((r * math.cos(a), r * math.sin(a), CAP_RIM_Z + CAP_H * math.sin(phi)))


def nut(state: str | None):
    body = _acorn_body()
    _toon(body, "orange", gloss=0.9, sub=1)

    # the cap: a shallow dome a little wider than the nut, with a rolled rim underneath
    cap_prof = [(0.0, 0.08)] + [(0.66 * i / 6, 0.08 + 0.02 * (i / 6) ** 2) for i in range(1, 7)]
    cap_prof += [(0.74, 0.14)] + [(p.x, p.z) for p in (_cap_point(i / 9, 0.0) for i in range(9))] + [(0.0, CAP_RIM_Z + CAP_H)]
    cap = _revolve("acorn cap", cap_prof, segments=40)
    _toon(cap, "bark", light=kit.mix("bark", "golden", 0.35), gloss=0.25, sub=1, outline=0.85)

    # the stalk, leaning a little
    stalk_prof = [(0.0, 0.55), (0.10, 0.56), (0.11, 0.70), (0.10, 0.86), (0.075, 0.92), (0.0, 0.93)]
    lean = math.radians(14)

    def tilt(x: float, y: float, z: float) -> Vec3:
        dz = z - 0.6
        return (x * math.cos(lean) + dz * math.sin(lean), y, 0.6 - x * math.sin(lean) + dz * math.cos(lean))

    stalk = _revolve("acorn stalk", stalk_prof, segments=16, deform=tilt)
    _toon(stalk, kit.mix("bark", "ink", 0.2), gloss=0.0, outline=0.8)

    # the cap's scales: two families of spiralling lines crossing in a diamond lattice
    line = kit.line_colour("bark", 0.3)
    hatch = []
    for family, turn in (("cw", 1.0), ("ccw", -1.0)):
        for k in range(7):
            a0 = math.radians(-180 + 30 * k)
            pts = [tuple(_cap_point(s, a0 + turn * math.radians(70) * s)) for s in (0.08, 0.28, 0.48, 0.68)]
            if all(p[1] < -0.05 for p in pts):  # front half only
                hatch.append(kit.ink_stroke(pts, weight=0.38, colour=line, name=f"cap scale {family} {k}"))
    return [body, cap, stalk, *hatch]


# ---- bamboo -------------------------------------------------------------------------------------

BAMBOO_SEGMENTS = 10
BAMBOO_R = 0.5
BAMBOO_SEG_H = 1.36  # the stick fills its 44 x 476 box: a segment a little taller than the stick is wide
BAMBOO = kit.mix("canopy", "lemon", 0.32)


def bamboo(state: str | None):
    h = BAMBOO_SEG_H * BAMBOO_SEGMENTS
    r0 = BAMBOO_R * 0.97
    ridge = BAMBOO_R * 0.075
    prof: list[tuple[float, float]] = [(0.0, 0.0)]
    for i in range(1, 6):  # rounded bottom
        a = math.pi / 2 * i / 6
        prof.append((r0 * math.sin(a), 0.12 * (1 - math.cos(a))))
    steps = 22 * BAMBOO_SEGMENTS
    for i in range(steps + 1):
        z = 0.12 + (h - 0.24) * i / steps
        r = r0
        for k in range(1, BAMBOO_SEGMENTS):
            dz = (z - k * BAMBOO_SEG_H) / 0.07
            r += ridge * math.exp(-dz * dz)  # the node's raised ring
        prof.append((r, z))
    for i in range(1, 6):  # rounded top
        a = math.pi / 2 * i / 6
        prof.append((r0 * math.cos(a), h - 0.12 + 0.12 * math.sin(a)))
    prof[-1] = (0.0, h)
    stick = _revolve("bamboo", prof, segments=40)
    _toon(stick, BAMBOO, light=kit.mix(BAMBOO, "lemon", 0.5), gloss=0.75)

    # a node line round the front of every joint, in the green's own dark: nine joints, ten segments
    nodes = []
    line = kit.line_colour(BAMBOO, 0.45)
    for k in range(1, BAMBOO_SEGMENTS):
        z = k * BAMBOO_SEG_H
        r = r0 + ridge - 0.01
        pts = [(r * math.cos(a), r * math.sin(a), z) for a in (math.radians(-165 + 150 * i / 6) for i in range(7))]
        nodes.append(kit.ink_stroke(pts, weight=0.6, colour=line, taper=False, name=f"node {k}"))
    return [stick, *nodes]


# ---- stone --------------------------------------------------------------------------------------

#: River-stone grey, mixed from the palette (lavender and mint, darkened a little toward the ink): close
#: to the SVG stone's #B7C0CB, cool like the river's stones.
STONE = kit.mix(kit.mix("lavender", "mint", 0.45), "ink", 0.18)


def _pebble(x: float, y: float, z: float) -> Vec3:
    z = z * (0.82 if z < 0 else 1.0)
    return (x * 1.22, y * 0.98, z * 0.70 * (1.0 - 0.10 * x))


def stone(state: str | None):
    pebble = _ellipsoid("stone", 1.0, 1.0, 1.0, deform=_pebble)
    _toon(pebble, STONE, gloss=0.6, gloss_size=1.2)
    speck = kit.line_colour(STONE, 0.15)
    dots = []
    for x, z, r in ((0.40, 0.30, 0.09), (0.66, 0.04, 0.07), (-0.30, -0.10, 0.075)):
        # on the stone's front: the undeformed sphere's point under (x, z), deformed like the stone
        ux, uz = x / 1.22, z / 0.70
        uy = -math.sqrt(max(0.0, 1 - ux * ux - uz * uz))
        dots.append(_dot(_pebble(ux, uy, uz), r, speck, flat=0.5))
    return [pebble, *dots]


# ---- lily pad -----------------------------------------------------------------------------------

PAD_NOTCH_ANGLE = math.radians(15)  # half-angle of the notch at the rim
PAD_NOTCH_APEX = 0.42  # how far in the notch reaches (the centre stays whole, for the numeral)
PAD = kit.mix(kit.mix("mint", "lemon", 0.5), "canopy", 0.3)
PAD_LIT = kit.mix("lemon", "golden", 0.35)


def _pad_edge(theta: float) -> float:
    """Distance from the centre to the pad's edge at angle theta (0 = toward +Y, the far side): the
    rim, or the notch's straight side between its apex and the rim."""
    a = abs((theta + math.pi) % (2 * math.pi) - math.pi)
    if a >= PAD_NOTCH_ANGLE:
        return 1.0
    rim = Vector((math.sin(PAD_NOTCH_ANGLE), math.cos(PAD_NOTCH_ANGLE)))
    apex = Vector((0.0, PAD_NOTCH_APEX))
    d = Vector((math.sin(a), math.cos(a)))
    e = rim - apex
    det = -d.x * e.y + d.y * e.x  # the ray from the centre along d meets the segment apex -> rim
    return (-apex.x * e.y + apex.y * e.x) / det


def _segment_distance(p: Vector, a: Vector, b: Vector) -> float:
    ab = b - a
    t = min(1.0, max(0.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length


def _pad_height(x: float, y: float) -> float:
    """Nearly flat (one calm band for the numeral), the edge turned up a little all round, the notch's
    sides included: the lip follows the true distance to the edge."""
    p = Vector((x, y))
    apex = Vector((0.0, PAD_NOTCH_APEX))
    sides = [Vector((sx * math.sin(PAD_NOTCH_ANGLE), math.cos(PAD_NOTCH_ANGLE))) for sx in (-1, 1)]
    d = min(1.0 - p.length, *(_segment_distance(p, apex, side) for side in sides))
    return 0.03 * (1 - p.length_squared) + 0.09 * (1.0 - _smoothstep(0.0, 0.2, max(0.0, d)))


def _pad_point(rho: float, theta: float, lift: float = 0.0) -> Vec3:
    r = rho * _pad_edge(theta)
    x, y = r * math.sin(theta), r * math.cos(theta)
    return (x, y, _pad_height(x, y) + lift)


def _face_up(obj) -> None:
    """Turn an open sheet's faces to look up (+Z), so a Solidify with offset -1 grows downward and the
    top stays where it was built (the veins drawn on it stay on top)."""
    import bmesh

    me = obj.data
    if sum(poly.normal.z * poly.area for poly in me.polygons) < 0:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.update()


def lilypad(state: str | None):
    lit = state == "lit"
    n_r, n_a = 18, 120
    verts: list[Vec3] = [_pad_point(0.0, 0.0)]
    rings: list[list[int]] = [[0]]
    for i in range(1, n_r + 1):
        ring = []
        for j in range(n_a):
            ring.append(len(verts))
            verts.append(_pad_point(i / n_r, 2 * math.pi * j / n_a))
        rings.append(ring)
    pad = kit.mesh_object("lily pad", verts, _rings_to_faces(rings))
    _face_up(pad)
    body = pad.modifiers.new("body", "SOLIDIFY")  # a leaf with some body: no blade edge for the hull
    body.thickness = 0.08
    body.offset = -1.0
    body.use_rim = True
    colour = PAD_LIT if lit else PAD
    _toon(pad, colour, light=kit.mix(colour, "lemon", 0.3), gloss=0.5, sub=1)

    # a leaf's veins: from near the middle, curving out to the rim and forking there, in a soft green
    # just darker than the top (texture under the numeral, not a clock face of ticks)
    vein = kit.mix(colour, kit.bands(colour)[0], 0.55)
    veins = []
    span = 2 * math.pi - 2 * PAD_NOTCH_ANGLE
    for k in range(7):
        th = PAD_NOTCH_ANGLE + span * (k + 0.5) / 7
        bend = 0.10 * (1 if k % 2 else -1)
        pts = [_pad_point(rho, th + bend * rho * rho, 0.006) for rho in (0.14, 0.4, 0.66, 0.9)]
        veins.append(kit.ink_stroke(pts, weight=0.5, colour=vein, name=f"vein {k}"))
        for side in (-1, 1):  # the fork near the rim
            fork = [_pad_point(rho, th + bend * 0.5 + side * 0.16 * (rho - 0.62) / 0.28, 0.006) for rho in (0.62, 0.76, 0.9)]
            veins.append(kit.ink_stroke(fork, weight=0.38, colour=vein, name=f"vein {k} fork"))
    parts = [pad, *veins]
    if lit:
        # out on the lower-left rim, clear of a two-digit answer in the middle
        x, y, z = _pad_point(0.80, math.radians(222))
        parts += _water_lily(Vector((x, y, z)), scale=0.85)
    return parts


def _petal(at: Vector, angle: float, length: float, width: float, lift: float, colour: str, light: str):
    """One petal lying on the pad, pointing out from the flower's heart at `angle` (top view), its tip
    curling up a little."""
    ca, sa = math.cos(angle), math.sin(angle)

    def shape(x: float, y: float, z: float) -> Vec3:
        along = (x + 1.0) * 0.5 * length
        across = y * width * 0.5 * (1.0 - 0.25 * x)
        up = z * 0.045 + lift + 0.10 * (along / length) ** 2
        return (at.x + along * ca - across * sa, at.y + along * sa + across * ca, at.z + up)

    petal = _ellipsoid("petal", 1.0, 1.0, 1.0, rings=10, segments=20, deform=shape)
    return _toon(petal, colour, light=light, gloss=0.4, outline=0.6)


def _water_lily(at: Vector, scale: float = 1.0):
    """A pink water lily resting on the pad (the lit state's shape cue): two rings of petals round a
    golden heart, seen from above, as on the Lily Pond painting."""
    parts = []
    outer, inner = "lightRed", kit.mix("lightRed", "#FFFFFF", 0.3)
    for k in range(8):
        parts.append(_petal(at, 2 * math.pi * k / 8, 0.34 * scale, 0.17 * scale, 0.0, outer, kit.mix(outer, "#FFFFFF", 0.45)))
    for k in range(6):
        parts.append(_petal(at, 2 * math.pi * (k + 0.5) / 6, 0.24 * scale, 0.14 * scale, 0.07 * scale, inner, kit.mix(inner, "#FFFFFF", 0.5)))
    heart = _ellipsoid("heart", 0.09 * scale, 0.09 * scale, 0.06 * scale, rings=10, segments=20)
    _place(heart, at + Vector((0.0, 0.0, 0.17 * scale)))
    parts.append(_toon(heart, "golden", gloss=0.4, outline=0.6))
    return parts


ASSETS = {
    "banana": {"size": 88, "build": banana},
    "coconut": {"size": 88, "build": coconut, "states": ["locked"]},
    "nut": {"size": 88, "build": nut},
    "bamboo": {"size": (44, 476), "build": bamboo, "view": (8, 0)},
    "stone": {"size": 52, "build": stone, "view": (22, 0)},
    # seen from above and a little in front: the flat top is one light band behind the numeral
    "lilypad": {"size": 96, "build": lilypad, "states": ["plain", "lit"], "view": (62, 0)},
}
