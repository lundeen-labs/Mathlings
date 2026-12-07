"""Pixel's five actions (GPU brief §4.1 step 5): idle (a 4 s loop), blink, look, cheer and curl.

Poses are written in world terms (rotate about the world's X, Y or Z, move along world axes) and turned into
each bone's own frame here, so the motion does not depend on how a bone happens to be oriented. The figure
faces -Y with Z up: +X rotation tips a part's front down, +Z turns the face toward the character's left.
Runs inside Blender 4.2+ (bpy), called from pixel.py.
"""

from __future__ import annotations  # type hints may name classes before they exist

import math  # radians and degrees

import bpy  # Blender's Python API
from mathutils import Euler, Vector  # rotations and vectors

import chibi_rig as rig  # action keying, wave and bump

FPS = 24  # Blender's default frame rate, also the glTF sampling rate
OPEN_LID = 0.0  # lid rotation (degrees about world X, on top of its tipped-back rest) when the eye is open
SHUT_LID = 148.0  # lid rotation that sweeps the dome from tipped-back over the top to cover the eye's front
TAIL = [f"tail_{i:02d}" for i in range(1, 13)]  # the 12 tail bones, root to tip


class World:
    """Turns world-axis rotations and moves into the bone-local values a pose bone stores, for one armature."""

    def __init__(self, arm: bpy.types.Object) -> None:
        """Remember each bone's rest orientation; `arm` sits at the origin unrotated, so armature space = world."""
        self.rest = {b.name: b.matrix_local.to_3x3() for b in arm.data.bones}  # bone -> rest rotation matrix

    def rot(self, bone: str, x: float = 0.0, y: float = 0.0, z: float = 0.0) -> tuple:
        """A rotation of x, y, z degrees about the world axes, as `bone`'s local Euler XYZ in degrees."""
        r = self.rest[bone]  # the bone's rest frame
        w = Euler((math.radians(x), math.radians(y), math.radians(z)), "XYZ").to_matrix()  # the world rotation
        local = r.inverted() @ w @ r  # the same rotation seen from the bone's frame
        return tuple(math.degrees(a) for a in local.to_euler("XYZ"))  # degrees for chibi_rig.action

    def loc(self, bone: str, x: float = 0.0, y: float = 0.0, z: float = 0.0) -> tuple:
        """A world move of (x, y, z) metres as `bone`'s local location offset."""
        return tuple(self.rest[bone].inverted() @ Vector((x, y, z)))  # into the bone's frame


def _lids(w: World, pose: dict, amount: float) -> None:
    """Close both lids by `amount` (0 open, 1 shut) in `pose`."""
    for side in ("L", "R"):  # both eyes
        pose[f"eyelid_{side}"] = {"rot": w.rot(f"eyelid_{side}", x=OPEN_LID + (SHUT_LID - OPEN_LID) * amount)}  # swing the lid


def _tail(w: World, pose: dict, per_link: float, sway: float = 0.0, ripple: float = 0.0) -> None:
    """Wind the tail `per_link` degrees per bone (negative X tightens the spiral), plus a side `sway` that grows
    toward the tip and a travelling `ripple` (degrees) of curl along it."""
    for i, b in enumerate(TAIL):  # root to tip
        k = (i + 1) / len(TAIL)  # 0..1 along the tail
        pose[b] = {"rot": w.rot(b, x=per_link + ripple * math.sin(math.pi * k), z=sway * k)}  # curl and sway


def add_all(arm: bpy.types.Object) -> list[bpy.types.Action]:
    """Key idle, blink, look, cheer and curl on `arm` (each its own glTF animation) and return them."""
    bpy.context.scene.render.fps = FPS  # 24 frames a second
    w = World(arm)  # world-to-bone conversions

    def idle(t: float) -> dict:
        """4 s loop: breathing bob, a slow head sway, a lazy tail ripple, eyes drifting, one blink at 60%."""
        p = {}  # this frame's pose
        p["root"] = {"loc": w.loc("root", z=0.006 * rig.wave(t, 2))}  # two soft breaths per loop
        p["spine_02"] = {"scale": (1.0, 1.0 + 0.015 * rig.wave(t, 2), 1.0)}  # the middle swells with each breath
        p["head"] = {"rot": w.rot("head", x=2.0 * rig.wave(t, 1, 0.25), z=4.0 * rig.wave(t, 1))}  # nod and turn a little
        p["casque"] = {"rot": w.rot("casque", x=-2.0 * rig.wave(t, 2, 0.1))}  # the crest lags the breath
        _tail(w, p, per_link=0.0, sway=3.0 * rig.wave(t, 1, 0.5), ripple=6.0 * rig.wave(t, 1))  # tail breathes too
        for side in ("L", "R"):  # eyes wander together
            p[f"eye_target_{side}"] = {"loc": w.loc(f"eye_target_{side}", x=0.25 * rig.wave(t, 1, 0.1), z=0.08 * rig.wave(t, 2))}  # gaze drift
        _lids(w, p, rig.bump(t, 0.58, 0.66))  # one blink, about 0.2 s
        return p  # the pose

    def blink(t: float) -> dict:
        """0.5 s: both lids close and open."""
        p = {}  # this frame's pose
        _lids(w, p, rig.bump(t, 0.0, 1.0))  # down and up
        return p  # the pose

    def look(t: float) -> dict:
        """2 s: eyes lead, the head follows: look to his left, then his right, then back."""
        p = {}  # this frame's pose
        turn = math.sin(2 * math.pi * t)  # +1 left at 25%, -1 right at 75%, 0 at both ends
        eyes = math.sin(2 * math.pi * min(1.0, t * 1.15))  # the eyes get there a little earlier
        p["head"] = {"rot": w.rot("head", z=22.0 * turn, x=-3.0 * abs(turn))}  # turn, chin up a touch
        p["spine_03"] = {"rot": w.rot("spine_03", z=6.0 * turn)}  # the chest helps
        for side in ("L", "R"):  # both eyes
            p[f"eye_target_{side}"] = {"loc": w.loc(f"eye_target_{side}", x=0.7 * eyes)}  # the gaze swings
        _lids(w, p, 0.15 * abs(turn))  # a slight squint at the ends of the turn
        return p  # the pose

    def cheer(t: float) -> dict:
        """1.5 s: crouch, hop with the mouth wide and eyes happy-squinted, tail flicking open, land."""
        p = {}  # this frame's pose
        crouch = rig.bump(t, 0.0, 0.3) - rig.bump(t, 0.75, 1.0) * 0.6  # dip before the jump and on landing
        hop = rig.bump(t, 0.2, 0.8)  # the airborne arc
        p["root"] = {"loc": w.loc("root", z=0.14 * hop - 0.03 * max(0.0, crouch))}  # up and down
        p["spine_02"] = {"scale": (1.0, 1.0 + 0.08 * hop - 0.06 * max(0.0, crouch), 1.0)}  # stretch in the air, squash low
        p["head"] = {"rot": w.rot("head", x=-14.0 * hop)}  # look up while jumping
        p["jaw"] = {"rot": w.rot("jaw", x=16.0 * hop)}  # mouth wide open
        p["casque"] = {"rot": w.rot("casque", x=10.0 * hop)}  # crest flips back
        for side, sx in (("L", 1), ("R", -1)):  # legs both sides
            for leg in ("front", "back"):  # four legs
                p[f"{leg}_upper_{side}"] = {"rot": w.rot(f"{leg}_upper_{side}", y=-18.0 * sx * hop)}  # legs splay out
        _tail(w, p, per_link=9.0 * hop)  # the spiral opens as he jumps
        _lids(w, p, 0.1 * hop)  # eyes stay wide: a chibi cheers with open eyes
        return p  # the pose

    def curl(t: float) -> dict:
        """2 s: wind the tail into a tighter spiral, hunch shyly, then unwind."""
        p = {}  # this frame's pose
        k = rig.bump(t, 0.0, 1.0)  # in and out
        _tail(w, p, per_link=-10.0 * k)  # tighter spiral
        p["spine_02"] = {"rot": w.rot("spine_02", x=6.0 * k)}  # hunch
        p["head"] = {"rot": w.rot("head", x=10.0 * k, z=-6.0 * k)}  # head down and aside, a little shy
        _lids(w, p, 0.15 * k)  # eyes soften a little
        return p  # the pose

    out = [  # name, length in frames, pose function
        rig.action(arm, "idle", 4 * FPS, idle),  # 96 frames: a 4 s loop
        rig.action(arm, "blink", FPS // 2, blink, step=1),  # 12 frames, keyed every frame
        rig.action(arm, "look", 2 * FPS, look),  # 48 frames
        rig.action(arm, "cheer", 36, cheer, step=1),  # 1.5 s, every frame for a crisp hop
        rig.action(arm, "curl", 2 * FPS, curl),  # 48 frames
    ]
    print(f"[actions] {', '.join(a.name for a in out)}", flush=True)  # report
    return out  # the actions
