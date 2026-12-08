"""Build one chibi animal from its spec (specs.py) as rigid soft parts on a tree of pivots.

Body plans (spec["plan"]):
  quad      four legs under a short body, the big head in front (cats, dogs, hoofed animals, lizards, turtles)
  upright   sits or stands on two short legs, the head on top; arms, or wings for a bird or bat
  fish      one round body that is also the head, a tail fin, side fins (fish, whales)
  bug       a small round body, a big head, see-through or patterned wings, tiny legs, antennae
  octopus   a round head with curling tentacles under it
  worm      a row of round segments with the head at the front
Features (all optional): ears, snout (muzzle, long, beak, bill, trunk), tail (long, curl, fluffy, paddle, fin,
short, ringed), horns, crest, shell, mane, spots and stripes, glasses, cap, scarf.

Returns a Rig: the pivots a pose may turn, and the size of the figure.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

import bpy
from mathutils import Vector

import kit


@dataclass
class Rig:
    root: bpy.types.Object  # on the ground under the figure: moves and squashes the whole animal
    body: bpy.types.Object  # the torso
    head: bpy.types.Object  # the head and everything on it
    legs: list = field(default_factory=list)  # (pivot, side +1 left / -1 right, "front"/"back"/"mid")
    arms: list = field(default_factory=list)  # (pivot, side): paws or claws
    wings: list = field(default_factory=list)  # (pivot, side)
    fins: list = field(default_factory=list)  # (pivot, side): side fins and flippers
    tail: list = field(default_factory=list)  # pivots root to tip
    eyes: list = field(default_factory=list)  # eye objects (closed by squashing them)
    ears: list = field(default_factory=list)  # (pivot, side)
    extra: dict = field(default_factory=dict)  # named extra pivots (a lily pad, a shell)
    height: float = 1.0  # rest height of the figure in metres


def _hex_lerp(a: str, b: str, t: float) -> str:
    """Mix two #RRGGBB colours."""
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]  # a's channels
    pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]  # b's channels
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(pa, pb))  # mixed


def front_y(ob: bpy.types.Object, x: float, z: float, direction=(0.0, 1.0, 0.0)) -> Vector | None:
    """Where a ray from in front, travelling along `direction`, first meets `ob` at (x, z). None when it misses."""
    d = Vector(direction).normalized()  # ray direction
    start = Vector((x, 0.0, z)) - d * 5.0  # well in front
    hit, loc, _n, _i = ob.ray_cast(start, d)  # object space = world space at rest (parts are built in place)
    return loc if hit else None  # the surface point


def chain(name: str, pts, r0: float, r1: float, parent, mat, first_pivot_at=None, links: int = 0):
    """A tube through `pts` made of overlapping spheres. With `links` > 0 it is cut into that many links, each on
    its own pivot (a tail that can curl); returns (objects, pivots)."""
    pts = [Vector(p) for p in pts]  # as vectors
    dense = []  # sample the polyline densely
    for a, b in zip(pts, pts[1:]):  # each segment
        n = max(2, int((b - a).length / 0.025))  # spheres every 2.5 cm
        for i in range(n):  # along it
            dense.append(a.lerp(b, i / n))  # a point
    dense.append(pts[-1])  # the end
    total = len(dense)  # count
    if links <= 0:  # one rigid piece
        parts = [(p, r0 + (r1 - r0) * i / max(1, total - 1), (1, 1, 1), 2.2) for i, p in enumerate(dense)]  # spheres
        return [kit.blobs(name, parts, parent, mat)], []  # one object
    objs, pivs = [], []  # per link
    per = math.ceil(total / links)  # spheres per link
    prev = parent  # chain parent
    for k in range(links):  # each link
        seg = dense[k * per:(k + 1) * per + 1]  # its spheres (overlap one with the next link)
        if not seg:  # ran out
            break  # done
        pv = kit.pivot(f"{name} {k + 1}", seg[0], prev)  # its joint at its start
        parts = [(p, r0 + (r1 - r0) * (k * per + i) / max(1, total - 1), (1, 1, 1), 2.2) for i, p in enumerate(seg)]  # spheres
        objs.append(kit.blobs(f"{name} {k + 1}", parts, pv, mat))  # the link
        pivs.append(pv)  # remember
        prev = pv  # the next hangs from this one
    return objs, pivs  # all


def build(aid: str, s: dict) -> Rig:
    """Build animal `aid` from spec `s` in the current (empty) scene."""
    plan = s["plan"]  # body plan
    base = s["col"]  # main colour
    belly = s.get("belly", _hex_lerp(base, "#FFF6E6", 0.55))  # lighter front
    feet_col = s.get("feet", _hex_lerp(base, "#3B2418", 0.25))  # paws a little darker
    hr = s.get("head", 0.36)  # head radius: chibi, about as big as the body
    blush = s.get("blush", "#F58FA0")  # cheeks

    root = kit.pivot(f"{aid} root", (0, 0, 0))  # on the ground

    # ---- torso and where the head, legs and tail attach, per plan ----
    L = s.get("leg", 0.11 if plan == "quad" else 0.08) * 0.8  # short chibi legs  # leg length
    if plan == "quad":
        bz = L + 0.17  # body centre height
        bc, br = (0.0, 0.15, bz), (0.22, 0.25, 0.19)  # a plump body
        hc = Vector((0.0, -0.12, bz + 0.22 + (hr - 0.36) * 0.6))  # the head overlaps the body's front top
        hips = [(sx, y, tag) for y, tag in ((0.0, "front"), (0.28, "back")) for sx in (1, -1)]  # four legs
        tail0 = Vector((0.0, 0.42, bz + 0.04))  # tail root
    elif plan in ("upright",):
        bz = L + 0.21  # body centre
        bc, br = (0.0, 0.04, bz), (0.23, 0.21, 0.23)  # round sitting body
        hc = Vector((0.0, -0.02, bz + 0.1 + hr * 0.92))  # the head sits right on the body
        hips = [(sx, 0.02, "mid") for sx in (1, -1)]  # two legs
        tail0 = Vector((0.0, 0.2, bz - 0.08))  # tail root, low at the back
    elif plan in ("fish",):
        bz = 0.42  # body centre
        bc, br = (0.0, 0.04, bz), (0.22, 0.34, 0.26)  # one round body
        hr = s.get("head", 0.27)  # the face is the body's front: a smaller ball sunk into it
        hc = Vector((0.0, -0.1, bz + 0.02))  # so only the face pokes out
        hips = []  # no legs
        tail0 = Vector((0.0, 0.34, bz))  # tail root
    elif plan == "bug":
        bz = L + 0.17  # body centre
        bc, br = (0.0, 0.14, bz), (0.17, 0.21, 0.16)  # small body
        hc = Vector((0.0, -0.08, bz + 0.2))  # big head in front
        hips = [(sx, y, "mid") for y in (0.06, 0.2) for sx in (1, -1)]  # four little legs show
        tail0 = Vector((0.0, 0.32, bz))  # abdomen tip
    elif plan == "octopus":
        bz = 0.3  # where the tentacles start
        bc, br = (0.0, 0.0, bz), (0.24, 0.22, 0.14)  # skirt
        hc = Vector((0.0, 0.0, bz + 0.3))  # the round head
        hips = []  # tentacles instead
        tail0 = Vector((0.0, 0.2, bz))  # unused
    elif plan == "worm":
        bz = 0.14  # body height
        bc, br = (0.0, 0.18, bz), (0.12, 0.12, 0.12)  # a middle segment
        hc = Vector((0.0, -0.12, 0.42))  # the head held up
        hips = []  # tiny stubs only
        tail0 = Vector((0.0, 0.5, bz))  # unused
    else:
        raise ValueError(f"{aid}: unknown plan {plan}")
    bs = s.get("body_scale")  # a longer, thinner or taller body than the plan's (salmon, beluga)
    if bs:
        br = tuple(br[i] * bs[i] for i in range(3))  # the torso's radii
        tail0 = Vector((tail0.x, bc[1] + (tail0.y - bc[1]) * bs[1], tail0.z))  # the tail root moves with the rear
        hc = Vector((hc.x, bc[1] + (hc.y - bc[1]) * bs[1], hc.z))  # the head moves with the front
    bc = Vector(bc)  # as a vector

    body_piv = kit.pivot(f"{aid} body", (0.0, bc.y, bc.z - br[2] * 0.6), root)  # the torso turns about its bottom
    head_piv = kit.pivot(f"{aid} head", (0.0, hc.y + 0.04, hc.z - hr * 0.75), body_piv)  # the neck
    def rel(layers):
        """Turn head-relative ("hdot": offsets and radii in head radii from the head centre) and body-relative
        ("bdot": metres from the body centre) spots into plain "dot" layers; "band" is a stripe across the body
        at a distance along it (metres from the body centre, width)."""
        out = []
        for m in layers:
            if m[0] == "hdot":
                out.append(("dot", m[1], tuple(hc[i] + m[2][i] * hr for i in range(3)), tuple(v * hr for v in m[3]), m[4] if len(m) > 4 else 0.4, 0.5))
            elif m[0] == "bdot":
                out.append(("dot", m[1], tuple(bc[i] + m[2][i] for i in range(3)), m[3], m[4] if len(m) > 4 else 0.4, 0.5))
            elif m[0] == "band":
                out.append(("dot", m[1], (0.0, bc.y + m[2], bc.z), (3.0, m[3], 3.0), 0.15, 0.5))
            else:
                out.append(m)
        return out

    skin_layers = [("toward", belly, (0.0, -0.55, -0.85), 0.2, 0.6, 0.5)]  # lighter belly and chin
    skin_layers += rel(s.get("marks", []))  # painted markings: spots, patches, bands
    skin = kit.painted(f"{aid} skin", base, skin_layers, rough=s.get("rough", 0.45), coat=s.get("coat", 0.3))  # torso paint
    head_layers = [("toward", s.get("face", belly), (0.0, -1.0, -0.25), s.get("face_lo", 0.55), s.get("face_hi", 0.85), 0.5)]  # lighter face
    head_layers += rel(s.get("head_marks", []))  # head markings (a mask, a cap colour)
    for sx in (1, -1):  # cheek blush
        head_layers.append(("dot", blush, (0.21 * sx * hr / 0.36, hc.y - hr * 0.78, hc.z - hr * 0.22), (0.07, 0.07, 0.05), 0.6, 0.5))
    headm = kit.painted(f"{aid} head", base, head_layers, rough=s.get("rough", 0.45), coat=s.get("coat", 0.3))  # head paint

    # ---- torso ----
    torso = [(bc, 1.0, br)]  # the main ellipsoid
    if plan == "worm":  # a row of segments arching gently
        torso = [((0, 0.02 + 0.12 * i, 0.13 + 0.03 * math.sin(i * 1.1)), 0.13, (1, 1, 1)) for i in range(5)]  # segments
    if plan == "fish":  # a tapering rear
        torso += [((0, bc.y + 0.22 * (bs[1] if bs else 1), bz), 0.7, (0.6 * (bs[0] if bs else 1), 0.6 * (bs[1] if bs else 1), 0.7 * (bs[2] if bs else 1)))]  # toward the tail
        # the tail fin roots where the body really ends: the furthest-back reach of any torso part, less a little so
        # the stalk melts in (the plan's fixed root sat half a metre inside the tapering rear, 2026-12-08)
        rear = max(p[0][1] + p[1] * (p[2][1] if isinstance(p[2], tuple) else p[2]) for p in torso)  # back edge, metres
        tail0 = Vector((0.0, rear - 0.06, bz))  # the fin's root at that edge
    if s.get("neck"):  # a long neck (giraffe, heron)
        n = s["neck"]  # how long
        torso += [((0, bc.y - 0.12 - 0.02 * k, bc.z + 0.1 + n * k / 5), 0.11, (1, 1, 1)) for k in range(6)]  # up to the head
        hc = Vector((0.0, hc.y - 0.06, hc.z + n))  # the head rises
        head_piv.location = (0.0, hc.y + 0.04, hc.z - hr * 0.75)  # and its joint
    kit.blobs(f"{aid} torso", torso, body_piv, skin)  # the body

    # ---- head ----
    hs = s.get("head_stretch", (1.08, 0.98, 0.96))  # head shape
    head_parts = [(hc, hr, hs)]  # the big round head
    sn = s.get("snout")  # muzzle kind
    if sn == "muzzle":  # a soft round muzzle on the face front
        head_parts.append(((0, hc.y - hr * 0.72, hc.z - hr * 0.33), hr * 0.42, (1.25, 0.8, 0.85)))
    elif sn == "long":  # a fox or otter snout
        head_parts.append(((0, hc.y - hr * 0.85, hc.z - hr * 0.3), hr * 0.42, (0.95, 1.4, 0.8)))
    elif sn == "trunk":  # an elephant's trunk, curling up at the end
        pass  # built below as its own part
    head_ob = kit.blobs(f"{aid} head", head_parts, head_piv, headm)  # the head

    # eyes: huge, glossy, set into the face front, angled out a little
    er = s.get("eye", 0.115) * 1.05 * hr / 0.36  # eye radius: big, as in the paintings (1.22 buried the tops in the face, 2026-12-08)
    ex = s.get("eye_x", 0.14) * 1.0 * hr / 0.36  # eyes apart
    ez = hc.z + (s.get("eye_z", 0.03) - 0.02) * hr / 0.36  # eye height
    white = kit.painted(f"{aid} eye white", "#FBFBF8", rough=0.12, coat=1.0)  # glossy white
    iris = kit.painted(f"{aid} iris", s.get("iris", "#4A2410"), [("toward", s.get("iris2", "#E8962E"), (0, 0.2, -1), 0.0, 0.9, 0.2)], rough=0.3, coat=0.25)  # chibi iris: dark brown with a big warm amber glow at the bottom
    spark = kit.painted(f"{aid} sparkle", "#FFFFFF", rough=0.0, coat=0.0, glow=3.0)  # catchlights
    rim = kit.painted(f"{aid} eye rim", "#2A170C", rough=0.5)  # the dark brown ring the painted eyes have
    for sx in (1, -1):  # both eyes
        out = Vector((0.12 * sx, -1.0, 0.03)).normalized()  # on the face front, a little outward
        hit = front_y(head_ob, ex * sx, ez, -out)  # where the face is, along the eye's own direction
        surf = hit if hit is not None else Vector((ex * sx, hc.y - hr * 0.9, ez))  # fallback
        c = surf - out * (er * 0.3)  # set into the face only a little, so the whole round eye shows
        e = kit.ellipsoid(f"{aid} eye", c, (er * 0.9, er * 0.66, er * 1.0), head_piv, white, 24, 12)  # the eyeball, inside the ring (shows when the lid blinks)
        r = kit.ellipsoid(f"{aid} eye", c, (er * 1.04, er * 0.72, er * 1.16), head_piv, rim, 24, 12)  # the dark outer eye: the ink ring the painted eyes have
        i = kit.ellipsoid(f"{aid} iris", c + out * (er * 0.42), (er * 0.92, er * 0.4, er * 1.04), head_piv, iris, 24, 12)  # the big dark iris
        h1 = kit.ellipsoid(f"{aid} sparkle", c + out * (er * 0.74) + Vector((-0.3 * er, 0, 0.42 * er)), (er * 0.36, er * 0.12, er * 0.36), head_piv, spark, 12, 6)  # big catchlight
        h2 = kit.ellipsoid(f"{aid} sparkle", c + out * (er * 0.74) + Vector((0.28 * er, 0, -0.3 * er)), (er * 0.17, er * 0.07, er * 0.17), head_piv, spark, 10, 5)  # small one
        for o in (e, r, i, h1, h2):  # face the eye outward
            o.rotation_euler = (0, 0, math.atan2(out.x, -out.y))  # turned about Z
        s.setdefault("_eye_at", []).append((c.copy(), out.copy(), er))  # for glasses and goggles
        rig_eyes = [e, r, i, h1, h2]  # closed together
        s.setdefault("_eyes", []).extend(rig_eyes)  # collected below

    # mouth: an open smile with a tongue, under the eyes (none for beaks and bills, which smile on their own)
    if sn not in ("beak", "bill") and not s.get("no_mouth"):
        mz = hc.z - hr * s.get("mouth_z", 0.36)  # mouth height
        hit = front_y(head_ob, 0.0, mz)  # the face front there
        my = (hit.y if hit is not None else hc.y - hr * 0.95) + 0.006  # just inside the skin
        mw = hr * s.get("mouth_w", 0.28)  # smile width
        mw *= 1.25  # a wide grin
        kit.ellipsoid(f"{aid} mouth", (0, my, mz), (mw, 0.03, mw * 0.62), head_piv, kit.painted("mouth", "#5A1A22", rough=0.5), 24, 12)  # the open mouth
        kit.ellipsoid(f"{aid} tongue", (0, my - 0.006, mz - mw * 0.34), (mw * 0.55, 0.024, mw * 0.24), head_piv, kit.painted("tongue", "#F07C93", rough=0.35), 16, 8)  # tongue
        kit.ellipsoid(f"{aid} lip", (0, my - 0.012, mz + mw * 0.34), (mw * 1.12, 0.032, mw * 0.36), head_piv, headm, 24, 12)  # the upper lip hides the top half: a smile
    nose = s.get("nose")  # a nose button
    if nose:
        hit = front_y(head_ob, 0.0, hc.z - hr * 0.18)  # face front at nose height
        ny = (hit.y if hit is not None else hc.y - hr) + 0.01  # on the skin
        kit.ellipsoid(f"{aid} nose", (0, ny, hc.z - hr * 0.18), (hr * 0.1, hr * 0.07, hr * 0.075), head_piv, kit.painted("nose", nose, rough=0.2, coat=0.8), 16, 8)

    # beak or bill
    if sn in ("beak", "bill", "trunk"):
        bcol = s.get("beak_col", "#F4A23C")  # beak colour
        bm = kit.painted(f"{aid} beak", bcol, s.get("beak_marks", []), rough=0.3, coat=0.6)  # paint
        bl = s.get("beak_len", 0.22)  # length
        z0 = hc.z - hr * (0.28 if sn == "beak" else 0.35)  # where it starts
        hit = front_y(head_ob, 0.0, z0)  # face front
        y0 = (hit.y if hit is not None else hc.y - hr) + 0.05  # its root, inside the face
        if sn == "beak":  # pointed: spheres shrinking forward, a little hooked down
            pts = [((0, y0 - bl * t, z0 - 0.06 * t * t * s.get("hook", 1.0)), 0.07 * (1 - 0.8 * t) * s.get("beak_w", 1.0) + 0.012, (1, 1, s.get("beak_h", 1.0))) for t in [k / 8 for k in range(9)]]
        elif sn == "bill":  # flat and wide with a round tip
            pts = [((0, y0 - bl * t, z0 - 0.01 * t), 0.085, (1.25 * s.get("beak_w", 1.0), 1, 0.45)) for t in [k / 6 for k in range(7)]]
        else:  # a trunk curling up at the tip
            # hangs down from the face and curls forward at the tip
            pts = [((0, y0 - 0.05 - 0.1 * t - 0.05 * t * t, z0 - 0.2 * t + 0.12 * max(0.0, t - 0.6) ** 2 * 6), 0.07 * (1 - 0.35 * t), (1, 1, 1)) for t in [k / 10 for k in range(11)]]
            bm = headm  # skin coloured
        kit.blobs(f"{aid} beak", pts, head_piv, bm)  # the beak

    # ears
    for kind in s.get("ears", []):
        for sx in (1, -1):  # both
            if kind == "round":  # round mouse or bear ears
                at, parts = (0.2 * sx, hc.y + 0.06, hc.z + hr * 0.78), [((0.2 * sx * hr / 0.36, hc.y + 0.06, hc.z + hr * 0.82), hr * 0.3, (1, 0.5, 1))]
            elif kind == "pointy":  # cat, fox, wolf
                at = (0.17 * sx, hc.y + 0.04, hc.z + hr * 0.75)
                parts = [((0.17 * sx * hr / 0.36 + 0.03 * sx * k, hc.y + 0.04, hc.z + hr * 0.7 + 0.06 * k), hr * (0.25 - 0.06 * k), (1, 0.55, 1)) for k in range(4)]
            elif kind == "big":  # fennec and bat: huge pointy ears
                at = (0.18 * sx, hc.y + 0.04, hc.z + hr * 0.7)
                parts = [((0.2 * sx * hr / 0.36 + 0.06 * sx * k, hc.y + 0.06, hc.z + hr * 0.7 + 0.1 * k), hr * (0.34 - 0.07 * k), (1, 0.45, 1)) for k in range(5)]
            elif kind == "long":  # rabbit
                at = (0.1 * sx, hc.y + 0.06, hc.z + hr * 0.8)
                parts = [((0.11 * sx + 0.015 * sx * k, hc.y + 0.08, hc.z + hr * 0.85 + 0.08 * k), hr * 0.2, (0.9, 0.5, 1.4)) for k in range(5)]
            elif kind == "elephant":  # big round flat ears at the sides of the head, facing forward
                at = (0.7 * sx * hr, hc.y + 0.05, hc.z + hr * 0.1)
                parts = [((1.0 * sx * hr, hc.y + 0.08, hc.z + hr * 0.05), hr * 0.62, (0.95, 0.28, 1.05))]
            elif kind == "floppy":  # goat: hanging at the sides
                at = (0.3 * sx * hr / 0.36, hc.y + 0.06, hc.z + 0.05)
                parts = [((0.36 * sx * hr / 0.36, hc.y + 0.08, hc.z - 0.02), hr * 0.42, (0.35, 1.0, 1.1))]
            elif kind == "tuft":  # owl tufts
                at = (0.18 * sx, hc.y, hc.z + hr * 0.8)
                parts = [((0.2 * sx * hr / 0.36 + 0.02 * sx * k, hc.y, hc.z + hr * 0.82 + 0.05 * k), hr * (0.16 - 0.04 * k), (1, 0.6, 1)) for k in range(3)]
            elif kind == "small":  # meerkat, otter, beaver: little round ears low on the head
                at = (0.3 * sx * hr / 0.36, hc.y + 0.08, hc.z + hr * 0.45)
                parts = [((0.32 * sx * hr / 0.36, hc.y + 0.08, hc.z + hr * 0.5), hr * 0.16, (0.6, 0.6, 1))]
            else:
                raise ValueError(f"{aid}: unknown ear {kind}")
            pv = kit.pivot(f"{aid} ear", at, head_piv)  # its joint
            kit.blobs(f"{aid} ear", parts, pv, headm)  # the ear
            if kind in ("round", "pointy", "big", "long", "floppy", "elephant"):  # the pink inner ear
                inner = [((p[0][0] - 0.0, p[0][1] - p[1] * p[2][1] * 0.6, p[0][2]), p[1] * 0.62, (p[2][0], 0.25, p[2][2])) for p in parts]
                kit.blobs(f"{aid} inner ear", inner, pv, kit.painted("inner ear", s.get("inner_ear", "#F4A9B4"), rough=0.5))
            s.setdefault("_ears", []).append((pv, sx))

    # horns, crest, casque, antennae: small parts on the head
    for kind in s.get("head_extras", []):
        _head_extra(aid, kind, s, hc, hr, head_piv, headm)

    # ---- legs ----
    legs = []
    lr = s.get("leg_r", 0.085)  # leg thickness: plump
    fm = kit.painted(f"{aid} feet", feet_col, rough=0.4, coat=0.3)  # paws or hooves
    for sx, y, tag in hips:
        x = (0.11 if plan == "quad" else 0.1) * sx * s.get("stance", 1.0)  # how far apart
        top = L + (0.12 if plan == "quad" else 0.1)  # hip height, inside the body
        pv = kit.pivot(f"{aid} leg", (x, y, top), body_piv)  # hip joint
        pts = [(x, y, top), (x, y - 0.01, max(0.06, L * 0.35))]  # down to the ankle
        if plan == "bug":  # thin dark bug legs bent outward
            pts = [(x * 1.2, y, top), (x * 1.9, y - 0.02, L * 0.6), (x * 2.1, y - 0.03, 0.02)]
            chain(f"{aid} leg", pts, 0.022, 0.016, pv, fm)
        else:
            chain(f"{aid} leg", pts, lr, lr * 0.95, pv, skin)  # the leg
            kit.blobs(f"{aid} foot", [((x * 1.02, y - 0.03, 0.04), lr * 1.15, (1.0, 1.35, 0.6))], pv, fm)  # the paw
        legs.append((pv, sx, tag))

    # ---- arms (upright animals without wings) ----
    arms = []
    if plan == "upright" and not s.get("wings") and not s.get("no_arms"):
        for sx in (1, -1):
            sh = (0.19 * sx, bc.y - 0.04, bc.z + 0.1)  # shoulder
            pv = kit.pivot(f"{aid} arm", sh, body_piv)
            chain(f"{aid} arm", [sh, (0.24 * sx, bc.y - 0.12, bc.z - 0.06)], 0.06, 0.055, pv, skin)
            kit.blobs(f"{aid} paw", [((0.25 * sx, bc.y - 0.14, bc.z - 0.09), 0.07, (1, 1, 0.9))], pv, fm)
            arms.append((pv, sx))
    if s.get("claws"):  # a crab's two claws, one bigger
        for sx in (1, -1):
            sh = (0.15 * sx, bc.y - 0.12, bc.z + 0.02)
            pv = kit.pivot(f"{aid} claw", sh, body_piv)
            big = 1.35 if sx > 0 else 1.0
            chain(f"{aid} claw arm", [sh, (0.26 * sx, bc.y - 0.24, bc.z + 0.08)], 0.045, 0.04, pv, skin)
            kit.blobs(f"{aid} claw", [((0.29 * sx, bc.y - 0.3, bc.z + 0.12), 0.1 * big, (0.8, 1.2, 1.0)), ((0.31 * sx, bc.y - 0.38, bc.z + 0.17), 0.05 * big, (0.7, 1.1, 0.8))], pv, skin)
            arms.append((pv, sx))

    # ---- wings ----
    wings = []
    wk = s.get("wings")  # "bird", "bat", "bug", "butterfly", "dragonfly"
    if wk:
        for sx in (1, -1):
            if wk == "bird":
                sh = (0.18 * sx, bc.y + 0.02, bc.z + 0.12)
                pv = kit.pivot(f"{aid} wing", sh, body_piv)
                # default: the body colour a quarter darker, so the wing reads against the body (same colour hid it, 2026-12-08)
                wm = kit.painted(f"{aid} wing", s.get("wing_col", _hex_lerp(base, "#1E1A24", 0.25)), rel(s.get("wing_marks", [])), rough=0.45, coat=0.3)
                # a rounded wing folded on the side, standing proud of the body, its tip reaching back past the body and down
                pts = [((0.25 * sx + 0.012 * sx * k, bc.y + 0.02 + 0.07 * k, bc.z + 0.07 - 0.045 * k), 0.12 - 0.018 * k, (0.42, 1.0, 1.15)) for k in range(5)]
                kit.blobs(f"{aid} wing", pts, pv, wm)
            elif wk == "bat":
                sh = (0.18 * sx, bc.y, bc.z + 0.12)
                pv = kit.pivot(f"{aid} wing", sh, body_piv)
                wm = kit.painted(f"{aid} wing", s.get("wing_col", _hex_lerp(base, "#3B2418", 0.3)), rough=0.5)
                k = s.get("wing_size", 1.0)  # a bat's wings are most of the bat
                kit.ellipsoid(f"{aid} wing", ((0.18 + 0.18 * k) * sx, bc.y + 0.06, bc.z + 0.12 + 0.04 * (k - 1)), (0.22 * k, 0.03, 0.16 * k), pv, wm, 24, 12)
                kit.ellipsoid(f"{aid} wing", ((0.18 + 0.28 * k) * sx, bc.y + 0.08, bc.z + 0.02), (0.13 * k, 0.025, 0.12 * k), pv, wm, 20, 10)  # the lower scallop
            else:  # insect wings: films sticking up and out from the back
                # the joint sits inside each wing's root, so a flap turns the wing about where it meets the body
                sh = (0.06 * sx, bc.y + (0.14 if wk == "butterfly" else -0.02), bc.z + (0.14 if wk == "butterfly" else 0.2))
                pv = kit.pivot(f"{aid} wing", sh, body_piv)
                if wk == "butterfly":
                    wm = kit.painted(f"{aid} wing", s.get("wing_col", "#F48FA0"), rel(s.get("wing_marks", [])), rough=0.5, coat=0.2)
                    kit.ellipsoid(f"{aid} wing", (0.3 * sx, bc.y + 0.16, bc.z + 0.36), (0.3, 0.022, 0.28), pv, wm, 24, 12)
                    kit.ellipsoid(f"{aid} wing", (0.26 * sx, bc.y + 0.19, bc.z + 0.06), (0.21, 0.02, 0.18), pv, kit.painted(f"{aid} wing2", s.get("wing_col2", s.get("wing_col", "#F48FA0")), rel(s.get("wing_marks", [])), rough=0.5), 20, 10)
                else:
                    wm = kit.painted(f"{aid} wing", s.get("wing_col", "#DCEFF7"), rough=0.08, coat=1.0)  # glassy film
                    long = 1.5 if wk == "dragonfly" else 1.0
                    kit.ellipsoid(f"{aid} wing", (0.18 * sx * long, bc.y + 0.02, bc.z + 0.24), (0.17 * long, 0.012, 0.09), pv, wm, 20, 10)
                    if wk == "dragonfly":
                        kit.ellipsoid(f"{aid} wing", (0.18 * sx * long, bc.y + 0.1, bc.z + 0.16), (0.15 * long, 0.012, 0.075), pv, wm, 20, 10)
            wings.append((pv, sx))

    # ---- fins (fish, whales, platypus tail is a tail) ----
    fins = []
    if plan == "fish":
        fcol = s.get("fin_col", base)
        fmat = kit.painted(f"{aid} fin", fcol, s.get("fin_marks", []), rough=0.4, coat=0.5)
        for sx in (1, -1):
            pv = kit.pivot(f"{aid} fin", (0.22 * sx, bc.y - 0.02, bz - 0.1), body_piv)
            kit.ellipsoid(f"{aid} fin", (0.25 * sx, bc.y + 0.06, bz - 0.12), (0.14, 0.15, 0.05), pv, fmat, 16, 8)
            fins.append((pv, sx))
        if s.get("dorsal", True):
            kit.blobs(f"{aid} dorsal", [((0, bc.y + 0.05 + 0.04 * k, bz + 0.28 + 0.03 * k), 0.08 - 0.012 * k, (0.35, 1.2, 1)) for k in range(4)], body_piv, fmat)

    # ---- tail ----
    tail = []
    tk = s.get("tail")
    if tk:
        tcol = s.get("tail_col", base)
        tmat = kit.painted(f"{aid} tail", tcol, rel(s.get("tail_marks", [])), rough=0.45, coat=0.3)
        t0 = tail0
        if tk == "long":  # a lizard or cat tail curving up at the end
            pts = [t0 + Vector((0, 0.1 * k, -0.05 * math.sin(k * 0.9) + 0.018 * k * k)) for k in range(5)]
            _o, tail = chain(f"{aid} tail", pts, s.get("tail_r", 0.075), 0.03, body_piv, tmat, links=4)
        elif tk == "curl":  # the chameleon's spiral, Pixel's tail
            pts = [t0 + Vector((0, 0.1 * math.sin(a) + 0.12 * a / 6, -0.12 * (1 - math.cos(a)) * (1 - a / 14))) for a in [k * 0.6 for k in range(14)]]
            _o, tail = chain(f"{aid} tail", pts, 0.06, 0.022, body_piv, tmat, links=4)
        elif tk == "fluffy":  # fox, squirrel: a big soft brush
            pv = kit.pivot(f"{aid} tail", t0, body_piv)
            up = s.get("tail_up", 0.25)
            parts = [((0, t0.y + 0.06 + 0.07 * k, t0.z + up * k / 4 + 0.03 * k), 0.07 + 0.03 * min(k, 3), (0.9, 1, 1)) for k in range(5)]
            kit.blobs(f"{aid} tail", parts, pv, tmat)
            tail = [pv]
        elif tk == "paddle":  # beaver and platypus: a flat paddle
            pv = kit.pivot(f"{aid} tail", t0, body_piv)
            kit.ellipsoid(f"{aid} tail", (0, t0.y + 0.18, max(0.05, t0.z - 0.12)), (0.14, 0.2, 0.035), pv, tmat, 24, 12)
            tail = [pv]
        elif tk == "fin":  # fish tail fin: a fan, vertical; whale fluke: horizontal
            pv = kit.pivot(f"{aid} tail", t0, body_piv)
            stalk = [((0, t0.y - 0.04, t0.z), 0.1, (0.8, 1, 0.9)), ((0, t0.y + 0.08, t0.z), 0.075, (0.7, 1, 0.8))]  # joins the body
            kit.blobs(f"{aid} tail", stalk, pv, tmat)  # the stalk, melting into the body
            # The fan lobes are solid ellipsoids: as metaballs they were thinner than the mesher's 1.6 cm cells and
            # vanished, so no fish had a tail fin (2026-12-08).
            if s.get("fluke"):  # whale: a flat fluke, two lobes spread sideways
                for sx in (1, -1):  # each lobe
                    kit.ellipsoid(f"{aid} tail", (0.1 * sx, t0.y + 0.2, t0.z), (0.12, 0.08, 0.03), pv, tmat, 24, 12)  # a flat lobe
            else:  # fish: an upright fan, one lobe up and back, one down and back
                for sz in (1, -1):  # each lobe
                    kit.ellipsoid(f"{aid} tail", (0, t0.y + 0.2, t0.z + 0.1 * sz), (0.03, 0.09, 0.13), pv, tmat, 24, 12)  # a thin upright lobe
            tail = [pv]
        elif tk == "short":  # a stub or a bird's tail feathers
            pv = kit.pivot(f"{aid} tail", t0, body_piv)
            kit.blobs(f"{aid} tail", [((0, t0.y + 0.08, t0.z + 0.02), 0.08, (1.0, 1.3, 0.6)), ((0, t0.y + 0.16, t0.z + 0.04), 0.06, (1.2, 1.2, 0.4))], pv, tmat)
            tail = [pv]
        elif tk == "long_feathers":  # a roadrunner, mockingbird, ringtail: long and straight, up a little
            pts = [t0, t0 + Vector((0, 0.18, 0.06)), t0 + Vector((0, 0.36, 0.12))]
            _o, tail = chain(f"{aid} tail", pts, s.get("tail_r", 0.06), 0.05, body_piv, tmat, links=3)
        elif tk == "puff":  # a rabbit's cotton tail
            pv = kit.pivot(f"{aid} tail", t0, body_piv)
            kit.blobs(f"{aid} tail", [((0, t0.y + 0.05, t0.z + 0.03), 0.08, (1, 1, 1))], pv, kit.painted("puff", s.get("tail_col", "#FFFFFF"), rough=0.6))
            tail = [pv]
        else:
            raise ValueError(f"{aid}: unknown tail {tk}")

    # ---- tentacles, shells, pads and other plan extras ----
    if plan == "octopus":
        for k in range(6):
            a = (k / 6) * 2 * math.pi + 0.3
            d = Vector((math.cos(a), math.sin(a) * 0.8, 0))
            pts = [bc + d * 0.12, bc + d * 0.24 + Vector((0, 0, -0.18)), bc + d * 0.36 + Vector((0, 0, -0.26)), bc + d * 0.44 + Vector((0, 0, -0.18))]
            _o, pv = chain(f"{aid} tentacle", pts, 0.07, 0.03, body_piv, skin, links=2)
            legs.append((pv[0], 1 if d.x > 0 else -1, "mid"))
    for kind in s.get("extras", []):
        _body_extra(aid, kind, s, bc, br, body_piv, root)

    height = max(hc.z + hr, 0.5)  # rough rest height
    r = Rig(root=root, body=body_piv, head=head_piv, legs=legs, arms=arms, wings=wings, fins=fins, tail=tail,
            eyes=s.pop("_eyes", []), ears=s.pop("_ears", []), height=height)
    for o in bpy.data.objects:  # extra pivots by name
        if o.name.startswith(f"{aid} extra "):
            r.extra[o.name[len(aid) + 7:]] = o
    return r


def _head_extra(aid, kind, s, hc, hr, head_piv, headm):
    """Small parts on the head."""
    if kind == "horns_curl":  # bighorn: big curled horns at the sides
        m = kit.painted("horn", s.get("horn_col", "#D9B36C"), rough=0.5)
        for sx in (1, -1):  # each horn rises from the crown, sweeps back and down, and curls forward round the ear
            # A ram's spiral beside the face, seen from the front (2026-12-08: the old curl swept backward and read as
            # ears): from the crown it arcs outward, down past the cheek and back in, the radius shrinking as it turns.
            pts = [(sx * (hr * 1.0 + hr * 0.58 * (1 - a / 8) * math.sin(a)), hc.y - hr * 0.25,
                    hc.z + hr * 0.3 + hr * 0.62 * (1 - a / 8) * math.cos(a)) for a in [k * 0.5 for k in range(12)]]  # 5.5 rad of spiral
            chain(f"{aid} horn", pts, hr * 0.17, hr * 0.06, head_piv, m)  # thick at the crown, thinning to the tip
    elif kind == "horns_small":  # goat, yak, giraffe ossicones
        m = kit.painted("horn", s.get("horn_col", "#3B2A22"), rough=0.5)
        for sx in (1, -1):
            pts = [(sx * 0.12, hc.y + 0.04, hc.z + hr * 0.78), (sx * 0.15, hc.y + 0.1, hc.z + hr * 1.08)]
            chain(f"{aid} horn", pts, 0.035, 0.02, head_piv, m)
            if s.get("ossicone"):
                kit.blobs(f"{aid} knob", [((sx * 0.15, hc.y + 0.1, hc.z + hr * 1.1), 0.045, (1, 1, 1))], head_piv, m)
    elif kind == "crest":  # a bird's crest of three feathers
        m = kit.painted("crest", s.get("crest_col", s["col"]), rough=0.45)
        for k, (dy, dz) in enumerate(((0.0, 0.16), (0.07, 0.13), (0.13, 0.08))):
            chain(f"{aid} crest", [(0, hc.y + 0.02 + dy * 0.5, hc.z + hr * 0.85), (0, hc.y + 0.05 + dy, hc.z + hr * 0.85 + dz)], 0.04, 0.02, head_piv, m)
    elif kind == "casque":  # the chameleon's casque
        kit.blobs(f"{aid} casque", [((0, hc.y + 0.08, hc.z + hr * 0.8), hr * 0.5, (0.7, 1.2, 0.6))], head_piv, headm)
    elif kind == "antennae":
        m = kit.painted("antenna", s.get("antenna_col", "#2B2220"), rough=0.4)
        for sx in (1, -1):
            pts = [(sx * 0.08, hc.y - 0.04, hc.z + hr * 0.85), (sx * 0.14, hc.y - 0.1, hc.z + hr * 1.25), (sx * 0.2, hc.y - 0.06, hc.z + hr * 1.4)]
            chain(f"{aid} antenna", pts, 0.016, 0.014, head_piv, m)
            kit.blobs(f"{aid} antenna tip", [((sx * 0.2, hc.y - 0.06, hc.z + hr * 1.42), 0.04, (1, 1, 1))], head_piv, kit.painted("antenna tip", s.get("antenna_tip", s.get("antenna_col", "#2B2220")), rough=0.3, glow=s.get("tip_glow", 0.0)))
    elif kind == "eyestalks":  # the hermit crab's eyes on stalks
        for sx in (1, -1):
            chain(f"{aid} stalk", [(sx * 0.1, hc.y - 0.05, hc.z + hr * 0.4), (sx * 0.12, hc.y - 0.08, hc.z + hr * 0.85)], 0.03, 0.03, head_piv, headm)
    elif kind == "glasses":  # Sage's round reading glasses
        m = kit.painted("glasses", "#3B2418", rough=0.3, coat=0.5)
        er = s.get("eye", 0.115) * hr / 0.36
        for sx in (1, -1):
            import bmesh
            bm = bmesh.new()
            bmesh.ops.create_circle(bm, cap_ends=False, radius=er * 1.35, segments=32)
            me = bpy.data.meshes.new("rim")
            bm.to_mesh(me)
            bm.free()
            ob = bpy.data.objects.new(f"{aid} glasses", me)
            bpy.context.scene.collection.objects.link(ob)
            c, out, er = s["_eye_at"][0 if sx == 1 else 1]  # the eye it rings
            ob.location = c + out * (er * 0.75)  # just in front of the eyeball
            ob.rotation_euler = (math.radians(90), 0, math.atan2(out.x, -out.y))  # facing out with the eye
            mod = ob.modifiers.new("skin", "SKIN")
            ob.data.materials.append(m)
            for v in ob.data.skin_vertices[0].data:
                v.radius = (0.012, 0.012)
            ob.parent = head_piv
            bpy.context.view_layer.update()
            ob.matrix_parent_inverse = head_piv.matrix_world.inverted()
    elif kind == "cap":  # Newton's graduation cap
        m = kit.painted("cap", "#4B2A6B", rough=0.4, coat=0.3)
        kit.blobs(f"{aid} cap", [((0, hc.y, hc.z + hr * 0.92), hr * 0.5, (1, 1, 0.45))], head_piv, m)
        kit.ellipsoid(f"{aid} board", (0, hc.y, hc.z + hr * 1.08), (hr * 0.62, hr * 0.62, 0.02), head_piv, m, 4, 2)
        kit.blobs(f"{aid} tassel", [((hr * 0.4, hc.y - hr * 0.3, hc.z + hr * 0.95 - 0.04 * k), 0.025, (1, 1, 1)) for k in range(4)], head_piv, kit.painted("tassel", "#F2C230", rough=0.4))
    elif kind == "goggles":  # Beaker's goggles on his forehead
        m = kit.painted("goggle", "#8C6A4A", rough=0.4)
        head_ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith(f"{aid} head"))  # the head mesh (the pivot shares its name)
        lens = kit.painted("lens", "#9FD8EE", rough=0.05, coat=1.0)
        for sx in (1, -1):
            x, z = sx * hr * 0.3, hc.z + hr * 0.62  # up on the forehead
            hit = front_y(head_ob, x, z)  # the forehead there
            y = hit.y if hit is not None else hc.y - hr * 0.7
            kit.ellipsoid(f"{aid} goggle rim", (x, y + 0.01, z), (hr * 0.25, 0.05, hr * 0.22), head_piv, m, 20, 10)
            kit.ellipsoid(f"{aid} goggle", (x, y - 0.025, z), (hr * 0.19, 0.03, hr * 0.165), head_piv, lens, 20, 10)
        kit.blobs(f"{aid} strap", [((0, hc.y, hc.z + hr * 0.6), hr * 0.86, (1.1, 1.02, 0.09))], head_piv, m)
    elif kind == "mane":  # Leo's small fluffy mane
        m = kit.painted("mane", s.get("mane_col", "#C9772E"), rough=0.6)
        parts = []
        for k in range(12):
            a = k / 12 * 2 * math.pi
            parts.append(((math.cos(a) * hr * 0.95, hc.y + 0.06, hc.z + math.sin(a) * hr * 0.92), hr * 0.3, (1, 0.7, 1)))
        kit.blobs(f"{aid} mane", parts, head_piv, m)
    elif kind == "scarf":  # Yuki's woven red scarf
        kit.blobs(f"{aid} scarf", [((0, hc.y + 0.02, hc.z - hr * 0.9), hr * 0.62, (1.05, 1.0, 0.32))], head_piv, kit.painted("scarf", "#C8362E", rough=0.7))
    elif kind == "spike_mane":  # the zebra's short standing mane
        m = kit.painted("mane", s.get("mane_col", "#1E1A1A"), rough=0.6)
        kit.blobs(f"{aid} mane", [((0, hc.y + 0.05 + 0.06 * k, hc.z + hr * 0.95 - 0.07 * k), 0.06, (0.4, 1, 1.2)) for k in range(5)], head_piv, m)
    elif kind == "bill_teeth":  # the beaver's two front teeth
        kit.ellipsoid(f"{aid} teeth", (0, hc.y - hr * 0.98, hc.z - hr * 0.62), (0.045, 0.015, 0.05), head_piv, kit.painted("teeth", "#FFF8EE", rough=0.2, coat=0.6), 12, 6)
    else:
        raise ValueError(f"{aid}: unknown head extra {kind}")


def _body_extra(aid, kind, s, bc, br, body_piv, root):
    """Parts on the body or under the animal."""
    if kind == "shell_dome":  # tortoise and turtle shells; the ladybug's spotted shell
        m = kit.painted(f"{aid} shell", s.get("shell_col", "#9C7A3C"), s.get("shell_marks", []), rough=0.45, coat=0.5)
        kit.ellipsoid(f"{aid} shell", (bc.x, bc.y, bc.z + br[2] * 0.15), (br[0] * 1.22, br[1] * 1.18, br[2] * 1.25), body_piv, m, 32, 16, cut_z=-0.02)
    elif kind == "spiral_shell":  # the hermit crab's swirly shell
        m = kit.painted(f"{aid} shell", s.get("shell_col", "#F2B9A0"), s.get("shell_marks", []), rough=0.35, coat=0.7)
        pts = [((0.0, bc.y + 0.12 + 0.1 * math.sin(a), bc.z + 0.12 + 0.18 * (1 - a / 7) * math.cos(a) + 0.1 * a / 7), 0.24 * (1 - a / 9), (1.0, 1.0, 1.0)) for a in [k * 0.7 for k in range(10)]]
        kit.blobs(f"{aid} shell", pts, body_piv, m)
    elif kind == "lily_pad":  # Rhythm's pad: shown only in his water pose
        pv = kit.pivot(f"{aid} extra pad", (0, bc.y, 0.0), root)
        kit.ellipsoid(f"{aid} pad", (0, bc.y, 0.0), (0.42, 0.42, 0.03), pv, kit.painted("pad", "#5FA84A", [("toward", "#7CC45E", (0, 0, 1), 0.5, 1.0, 0.4)], rough=0.4, coat=0.4), 32, 8)
        pv.hide_render = True
        for ch in pv.children:
            ch.hide_render = True
    elif kind == "lab_coat":  # Beaker's small white lab coat over the body
        kit.blobs(f"{aid} coat", [((bc.x, bc.y + 0.005, bc.z - 0.02), 1.02, (br[0] * 1.06, br[1] * 1.04, br[2] * 0.92))], body_piv, kit.painted("coat", "#F7F5EF", rough=0.6))
    elif kind == "glow_tail":  # the firefly's glowing abdomen
        kit.ellipsoid(f"{aid} glow", (0, bc.y + 0.18, bc.z - 0.02), (0.12, 0.13, 0.11), body_piv, kit.painted("glow", "#FFE45C", rough=0.3, glow=4.0), 20, 10)
    elif kind == "dragon_tail":  # the dragonfly's long thin abdomen
        chain(f"{aid} abdomen", [(0, bc.y + 0.1, bc.z), (0, bc.y + 0.5, bc.z + 0.03)], 0.06, 0.035, body_piv, kit.painted("abdomen", s["col"], rough=0.3, coat=0.8))
    elif kind == "hump":  # the camel's hump
        kit.blobs(f"{aid} hump", [((0, bc.y + 0.02, bc.z + br[2] * 0.95), 0.14, (1, 1.2, 0.9))], body_piv, kit.painted(f"{aid} skin", s["col"], [], rough=0.45, coat=0.3))
    elif kind == "saddle":  # the camel's striped blanket
        kit.blobs(f"{aid} saddle", [((0, bc.y + 0.08, bc.z + br[2] * 0.6), 0.2, (1.15, 1.2, 0.55))], body_piv,
                  kit.painted("saddle", "#C8463A", [("dot", "#F2C230", (0, bc.y + 0.08, bc.z), (2, 0.02, 2), 0.2, 0.5), ("dot", "#3E7FB8", (0, bc.y + 0.15, bc.z), (2, 0.02, 2), 0.2, 0.5)], rough=0.7))
    else:
        raise ValueError(f"{aid}: unknown extra {kind}")
