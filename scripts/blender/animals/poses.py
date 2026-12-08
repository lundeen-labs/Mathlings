"""The interaction poses every animal is drawn in (GPU brief §0), set by turning the pivots of its Rig.

Angles in degrees. Rotation conventions (the figure faces -Y, Z up, +X is its left):
  a leg or arm swings forward with a negative X rotation and back with a positive one;
  a wing on the left (+X) lifts with a negative Y rotation, on the right with a positive one;
  the head turns to its left with a positive Z rotation and tips back (looks up) with a positive X rotation.

`poses_for(motion)` lists (name, function) in render order; each function takes the Rig and sets one pose
from rest. Names become the files: stand_01, move_01..04, land_01, splashed_01, shake_01..02, look_01..02,
happy_01, blink_01, and the water pose (swim_01..02, float_01, dive_01) when the animal goes in.
"""

from __future__ import annotations

import math

R = math.radians


def rest(r) -> None:
    """Every pivot back to its rest pose."""
    for ob in [r.root, r.body, r.head, *[p for p, *_ in r.legs], *[p for p, _ in r.arms], *[p for p, _ in r.wings],
               *[p for p, _ in r.fins], *r.tail, *[p for p, _ in r.ears], *r.extra.values()]:
        ob.rotation_euler = (0, 0, 0)
        ob.scale = (1, 1, 1)
        ob.location = ob.get("rest", ob.location)
    for e in r.eyes:
        e.scale = (1, 1, 1)
    mouth_rest(r)
    for k, ob in r.extra.items():
        ob.hide_render = True
        for ch in ob.children:
            ch.hide_render = True


def remember(r) -> None:
    """Store each pivot's rest location so poses can move and `rest` can put back."""
    for ob in [r.root, r.body, r.head, *[p for p, *_ in r.legs], *[p for p, _ in r.arms], *[p for p, _ in r.wings],
               *[p for p, _ in r.fins], *r.tail, *[p for p, _ in r.ears], *r.extra.values()]:
        ob["rest"] = tuple(ob.location)


def lift(r, dz: float) -> None:
    """Raise the whole animal."""
    loc = list(r.root["rest"])
    loc[2] += dz
    r.root.location = loc


def squash(r, k: float) -> None:
    """Squash (k < 1) or stretch (k > 1) the whole animal from its feet, keeping its volume."""
    w = 1 / math.sqrt(k)
    r.root.scale = (w, w, k)


def legs(r, front: float, back: float, mid: float = 0.0, pair_swap: bool = False) -> None:
    """Swing legs: front and back legs by their own angles, the left and right of each pair opposite when
    `pair_swap` (a walk), together otherwise (a hop)."""
    for pv, side, tag in r.legs:
        a = {"front": front, "back": back}.get(tag, mid)
        if pair_swap:
            a *= side if tag != "back" else -side
        pv.rotation_euler = (R(a), 0, 0)


def arms(r, a: float, spread: float = 0.0, swap: bool = False) -> None:
    """Swing arms forward (negative) or back, and spread them out sideways."""
    for pv, side in r.arms:
        pv.rotation_euler = (R(a * (side if swap else 1)), R(-spread * side), 0)


def wings(r, a: float) -> None:
    """Lift both wings by `a` degrees (negative folds them down)."""
    for pv, side in r.wings:
        pv.rotation_euler = (0, R(-a * side), 0)


def fins(r, a: float) -> None:
    for pv, side in r.fins:
        pv.rotation_euler = (0, R(-a * side), R(a * 0.3 * side))


def tail(r, up: float, side: float = 0.0) -> None:
    """Curl the tail up (negative X turns its links upward) and swing it sideways, spread over its links."""
    n = max(1, len(r.tail))
    for pv in r.tail:
        pv.rotation_euler = (R(-up / n), 0, R(side / n))


def head(r, turn: float = 0.0, tip: float = 0.0, roll: float = 0.0) -> None:
    r.head.rotation_euler = (R(tip), R(roll), R(turn))


def body(r, pitch: float = 0.0, roll: float = 0.0, yaw: float = 0.0) -> None:
    r.body.rotation_euler = (R(pitch), R(roll), R(yaw))


def ears(r, a: float) -> None:
    for pv, side in r.ears:
        pv.rotation_euler = (R(a), R(-a * 0.4 * side), 0)


def blink(r) -> None:
    for e in r.eyes:
        e.scale = (1, 1, 0.12)


# ---- the gait cycles: four frames each, phase 0, 1/4, 1/2, 3/4 ----

def walk(r, i, plan, gait):
    p = i / 4 * 2 * math.pi
    sw = 28 if gait != "scuttle" else 22
    if plan == "quad":
        legs(r, sw * math.sin(p), sw * math.sin(p), pair_swap=True)
    else:
        legs(r, 0, 0, sw * math.sin(p), pair_swap=True)
        arms(r, -18 * math.sin(p), swap=True)
        wings(r, 10)
    lift(r, 0.025 * abs(math.sin(p)))
    roll = 12 * math.sin(p) if gait == "waddle" else 3 * math.sin(p)
    body(r, roll=roll)
    head(r, roll=-roll * 0.6, tip=-2)
    tail(r, 10 + 8 * math.sin(p), 12 * math.cos(p))


def hop(r, i, plan, gait):
    if i == 0:  # crouch, ready to push off
        squash(r, 0.86); legs(r, -15, 25, 15); body(r, pitch=-6); head(r, tip=8); arms(r, 20); tail(r, -10)
    elif i == 1:  # push: stretched up, back legs straight behind
        squash(r, 1.1); lift(r, 0.06); legs(r, -25, 45, 30); body(r, pitch=-14); head(r, tip=10); arms(r, -40); wings(r, 40); tail(r, 25)
    elif i == 2:  # in the air: legs tucked
        lift(r, 0.16); legs(r, 30, -25, -30); body(r, pitch=-4); head(r, tip=4); arms(r, -60, 20); wings(r, 60); tail(r, 35); ears(r, 15)
    else:  # coming down: legs reaching for the ground
        lift(r, 0.05); legs(r, -20, 10, -10); body(r, pitch=4); head(r, tip=-4); arms(r, -20, 10); wings(r, 20); tail(r, 15); ears(r, -10)


def fly(r, i, plan, gait):
    flap = [70, 25, -35, 15][i]
    wings(r, flap)
    body(r, pitch=-18)
    head(r, tip=14)
    legs(r, 0, 0, 55)
    tail(r, -8)
    lift(r, 0.08 + 0.03 * math.sin(i / 4 * 2 * math.pi))


def hover(r, i, plan, gait):
    wings(r, [65, -25, 55, -15][i])
    body(r, pitch=-6)
    head(r, tip=4)
    legs(r, 0, 0, 25)
    lift(r, 0.05 + 0.02 * (i % 2))


def swim(r, i, plan, gait):
    p = i / 4 * 2 * math.pi
    if plan == "fish":
        body(r, yaw=8 * math.sin(p))
        for k, pv in enumerate(r.tail):
            pv.rotation_euler = (0, 0, math.radians(28 * math.sin(p - 1.0 - k * 0.8)))
        fins(r, 25 * math.sin(p + 1.2))
        head(r, tip=0)
    else:  # an animal with legs paddling, body low
        body(r, pitch=-35)
        head(r, tip=32)
        legs(r, 35 * math.sin(p), 35 * math.sin(p), 35 * math.sin(p), pair_swap=True)
        arms(r, -40 * math.sin(p), 20, swap=True)
        wings(r, 5)
        tail(r, -15, 15 * math.sin(p))


def inch(r, i, plan, gait):
    # the inchworm bunches up into an arch and stretches out again
    k = [0.0, 0.6, 1.0, 0.5][i]
    squash(r, 1.0 + 0.25 * k)
    body(r, pitch=-8 * k)
    head(r, tip=10 * k)
    lift(r, 0.0)


GAITS = {"walk": walk, "waddle": walk, "scuttle": walk, "climb": walk, "hop": hop, "fly": fly, "hover": hover,
         "swim": swim, "inch": inch}


def poses_for(motion: dict, plan: str) -> list:
    """Every pose this animal is drawn in, in order: (file stem, function)."""
    g = motion["move"]
    gait = GAITS[g]
    out = []
    out.append(("stand_01", lambda r: (head(r, tip=-2), tail(r, 15) if plan != "fish" else None, hover_rest(r, g))))
    out.append(("stand_02", lambda r: (squash(r, 1.025), head(r, tip=2, roll=3), arms(r, -6), tail(r, 22) if plan != "fish" else None, hover_rest(r, g, 1))))
    out.append(("blink_01", lambda r: (head(r, tip=-2), blink(r), hover_rest(r, g))))
    for i in range(4):
        out.append((f"move_{i + 1:02d}", lambda r, i=i: gait(r, i, plan, g)))
    out.append(("land_01", lambda r: (squash(r, 0.84), legs(r, -12, 12, 12), arms(r, 25, 15), wings(r, 30), head(r, tip=-6), tail(r, 30))))
    out.append(("splashed_01", lambda r: (body(r, pitch=8), head(r, tip=18, roll=-6), arms(r, -70, 35), wings(r, 75), lift(r, 0.04), ears(r, -20), tail(r, 40), blink(r) if motion.get("splash", "").startswith(("hides", "pulls", "curls", "blinks")) else None)))
    out.append(("shake_01", lambda r: (body(r, roll=16), head(r, roll=-22, turn=10), ears(r, 25), tail(r, 20, 30), arms(r, 0, 25), wings(r, 30), hover_rest(r, g))))
    out.append(("shake_02", lambda r: (body(r, roll=-16), head(r, roll=22, turn=-10), ears(r, -15), tail(r, 20, -30), arms(r, 0, 25), wings(r, 30), hover_rest(r, g))))
    out.append(("look_01", lambda r: (head(r, turn=38, tip=4), body(r, yaw=8), tail(r, 15), hover_rest(r, g))))
    out.append(("look_02", lambda r: (head(r, turn=-38, tip=4), body(r, yaw=-8), tail(r, 15), hover_rest(r, g))))
    out.append(("happy_01", lambda r: (lift(r, 0.1), squash(r, 1.06), arms(r, -120, 30), wings(r, 80), head(r, tip=12), legs(r, -10, 15, 20), tail(r, 45), ears(r, 10))))
    w = motion["water"]
    if w in ("swim", "only"):
        if plan != "fish":
            out.append(("swim_01", lambda r: swim(r, 0, plan, "swim")))
            out.append(("swim_02", lambda r: swim(r, 2, plan, "swim")))
    elif w == "float":
        out.append(("float_01", lambda r: (body(r, pitch=78), head(r, tip=-55), legs(r, -40, -40, -40), arms(r, -100, 20), tail(r, -20))))
        out.append(("float_02", lambda r: (body(r, pitch=74, roll=6), head(r, tip=-50, roll=-6), legs(r, -50, -30, -50), arms(r, -120, 30), tail(r, -30))))
    elif w == "dive":
        out.append(("dive_01", lambda r: (body(r, pitch=-70), head(r, tip=-10), wings(r, -40), legs(r, 0, 0, 40), arms(r, -170))))
    elif w == "pad":
        out.append(("pad_01", lambda r: (show_extra(r, "pad"), head(r, tip=-2))))
    return out


def hover_rest(r, gait: str, k: int = 0) -> None:
    """Fliers that hover keep their wings up even when still; others fold them."""
    if gait == "hover":
        wings(r, 55 if k == 0 else 30)
        lift(r, 0.04)


def show_extra(r, name: str) -> None:
    ob = r.extra.get(name)
    if ob is None:
        return
    ob.hide_render = False
    for ch in ob.children:
        ch.hide_render = False


# ---- the app's character sequences (game/characters/sprites.ts SEQUENCE_FRAMES) and lip-sync mouths ----

def arm(r, side: int, a: float, spread: float = 0.0) -> None:
    """Swing one arm (side +1 left, -1 right): forward is negative."""
    for pv, sd in r.arms:
        if sd == side:
            pv.rotation_euler = (R(a), R(-spread * sd), 0)


def wing(r, side: int, a: float) -> None:
    for pv, sd in r.wings:
        if sd == side:
            pv.rotation_euler = (0, R(-a * sd), 0)


def wave(r, side: int, a: float, spread: float) -> None:
    """Raise one arm or wing (a wave or a point); a body with neither nods its head."""
    if r.arms:
        arm(r, side, a, spread)
    elif r.wings:
        wing(r, side, -a * 0.6)
    elif r.fins:
        for pv, sd in r.fins:
            if sd == side:
                pv.rotation_euler = (0, R(a * 0.5 * sd), 0)
    else:  # four legs: lift the front paw on that side
        for pv, sd, tag in r.legs:
            if sd == side and tag == "front":
                pv.rotation_euler = (R(max(a, -100) * 0.7), R(-spread * 0.3 * sd), 0)


def mouth(r, shape: str) -> None:
    """Rhubarb's mouth shapes A-F on the open smile (build.py hangs the mouth parts on r.mouth). Beaks and bills
    have no mouth parts: they talk with a small nod instead."""
    parts = getattr(r, "mouth", {})
    sx, sz, tongue = {"A": (1.0, 0.12, False), "B": (1.0, 0.55, True), "C": (1.05, 1.15, True), "D": (1.2, 1.9, True),
                      "E": (0.72, 1.4, True), "F": (0.45, 0.7, False)}[shape]  # wide apart: the app shows them at ~120 px
    if parts:
        parts["mouth"].scale = (sx, 1, sz)
        if "tongue" in parts:
            parts["tongue"].scale = (sx, 1, min(1.0, sz))
            parts["tongue"].hide_render = not tongue
    else:
        head(r, tip={"A": -3, "B": 4, "C": 8, "D": 14, "E": 8, "F": 2}[shape], roll={"A": 0, "B": 2, "C": -3, "D": 4, "E": -2, "F": 0}[shape])


def mouth_rest(r) -> None:
    for k, ob in getattr(r, "mouth", {}).items():
        ob.scale = (1, 1, 1)
        ob.hide_render = False


def app_poses(motion: dict, plan: str) -> list:
    """Every frame the app shows: (file stem, function). 60 sequence frames plus the six mouths."""
    g = motion["move"]
    flier = g in ("fly", "hover")
    tl = (lambda r, a, s=0.0: tail(r, a, s)) if plan != "fish" else (lambda r, a, s=0.0: tail(r, 0, s))
    seqs: dict[str, list] = {}
    sin = lambda i, n: math.sin(i / n * 2 * math.pi)  # noqa: E731
    seqs["idle"] = [lambda r, i=i: (squash(r, 1 + 0.02 * (1 + sin(i, 4)) / 2), head(r, tip=-2 + 2 * sin(i, 4)), tl(r, 15 + 4 * sin(i, 4)), hover_rest(r, g, i % 2)) for i in range(4)]
    seqs["blink"] = [lambda r: (head(r, tip=-2), blink(r), tl(r, 15), hover_rest(r, g))]
    seqs["gesture"] = [lambda r, i=i: (head(r, turn=[18, 30, 18, 0][i], tip=[2, 6, 4, 0][i], roll=[4, 8, 4, 0][i]), tl(r, 20, [20, -20, 20, 0][i]), ears(r, [8, 15, 8, 0][i]), hover_rest(r, g, i % 2)) for i in range(4)]
    seqs["welcome"] = [lambda r, i=i: (wave(r, -1, [-60, -150, -130, -150, -130, -60][i], [20, 40, 55, 40, 55, 20][i]), head(r, tip=6, roll=[0, 6, -4, 6, -4, 0][i]), tl(r, 25, [0, 15, -15, 15, -15, 0][i]), squash(r, [1.0, 1.03, 1.0, 1.03, 1.0, 1.0][i]), hover_rest(r, g, i % 2)) for i in range(6)]
    seqs["demonstrate"] = [lambda r, i=i: (wave(r, -1, [-40, -85, -90, -90, -85, -40][i], [10, 30, 35, 35, 30, 10][i]), head(r, turn=[-10, -25, -30, -30, -20, -5][i], tip=[2, 4, 8, 2, 6, 2][i]), body(r, yaw=[-4, -8, -10, -10, -8, -4][i]), tl(r, 18), hover_rest(r, g, i % 2)) for i in range(6)]
    up = lambda r, k: (arms(r, -100 * k, 30 * k), wings(r, 70 * k) if not flier else wings(r, 40 + 30 * k), fins(r, 30 * k), ears(r, 10 * k))  # noqa: E731
    seqs["celebrate1"] = [lambda r, i=i: (lift(r, [0, 0.05, 0.08, 0.03][i]), squash(r, [0.9, 1.06, 1.04, 0.97][i]), up(r, [0.3, 0.9, 1.0, 0.6][i]), head(r, tip=8), tl(r, 35)) for i in range(4)]
    seqs["celebrate2"] = [lambda r, i=i: (hop(r, [0, 1, 2, 2, 3, 0][i], plan, g), up(r, [0.3, 0.8, 1.0, 1.0, 0.6, 0.3][i]), head(r, tip=10, roll=[0, 5, -5, 5, -5, 0][i])) for i in range(6)]
    seqs["celebrate3"] = [lambda r, i=i: (hop(r, [0, 1, 2, 2, 2, 2, 3, 0][i], plan, g), lift(r, [0, 0.06, 0.16, 0.22, 0.22, 0.16, 0.05, 0][i]), body(r, yaw=[0, 20, 60, 120, 200, 280, 340, 360][i] % 360 if plan != "fish" else 0, roll=[0, 0, 8, 0, -8, 0, 0, 0][i]), up(r, [0.3, 0.8, 1, 1, 1, 1, 0.7, 0.4][i]), head(r, tip=12), tl(r, 45)) for i in range(8)]
    seqs["encourage"] = [lambda r, i=i: (head(r, tip=[0, -10, 2, -8][i], roll=4), body(r, pitch=[0, -6, 0, -5][i]), arms(r, -45, 25), wings(r, 25), fins(r, 15), tl(r, 25, [10, -10, 10, -10][i]), hover_rest(r, g, i % 2)) for i in range(4)]
    seqs["hint"] = [lambda r, i=i: (head(r, roll=[6, 12, 14, 14, 10, 4][i], tip=[2, 6, 8, 8, 4, 2][i], turn=[0, 10, 15, 15, 5, 0][i]), wave(r, -1, [-40, -95, -110, -110, -95, -50][i], [5, 15, 20, 20, 15, 5][i]), tl(r, 15, [0, 10, 15, 15, 10, 0][i]), hover_rest(r, g, i % 2)) for i in range(6)]
    seqs["support"] = [lambda r, i=i: (body(r, roll=5 * sin(i, 8)), head(r, roll=-6 * sin(i, 8), tip=-4 + 3 * sin(i, 8)), arms(r, -55, 5), wings(r, 15), fins(r, 10), squash(r, 1 + 0.015 * sin(i, 8)), tl(r, 18, 10 * sin(i, 8)), hover_rest(r, g, i % 2)) for i in range(8)]
    seqs["attention"] = [lambda r, i=i: (squash(r, [1.0, 1.06, 1.08, 1.04][i]), head(r, tip=[0, 10, 12, 6][i], turn=[0, -12, -16, -8][i]), ears(r, [0, 20, 25, 15][i]), tl(r, [15, 35, 40, 30][i]), arms(r, [0, -20, -25, -15][i]), wings(r, [0, 35, 45, 25][i] if not flier else 55), lift(r, [0, 0.02, 0.03, 0.01][i])) for i in range(4)]
    out = []
    for name, fns in seqs.items():
        for n, fn in enumerate(fns, 1):
            out.append((f"{name}_{n:02d}", fn))
    for shape in "ABCDEF":
        out.append((f"mouth_{shape}", lambda r, s=shape: (squash(r, 1.01), head(r, tip=0), tl(r, 17), hover_rest(r, g), mouth(r, s))))
    return out
