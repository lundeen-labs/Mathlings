"""Rig and animate a 3D chibi (GPU brief §4.1 steps 4-5): build an armature from a bone list, skin the body
to it, pin rigid parts (eyes, lids, mouth) to single bones, and key named actions from pose functions.

Runs inside Blender 4.2+ (bpy). Knows no animal: the animal file passes its bone list and pose functions.
"""

from __future__ import annotations  # type hints may name classes before they exist

import math  # degrees to radians
from typing import Callable, Sequence  # type hints

import bpy  # Blender's Python API
from mathutils import Euler, Vector  # rotations and vectors

#: One bone: (name, head xyz, tail xyz, parent name or None, deforms the skin?)
Bone = tuple[str, Sequence[float], Sequence[float], "str | None", bool]
#: What a pose function returns for one frame: {bone: {"rot": (x, y, z) degrees, "loc": (x, y, z), "scale": s}}
Pose = dict[str, dict]


def armature(name: str, bones: Sequence[Bone]) -> bpy.types.Object:
    """An armature object with `bones` (edit-mode positions in object space, Z up, character facing -Y)."""
    arm = bpy.data.armatures.new(name)  # armature data
    ob = bpy.data.objects.new(name, arm)  # its object
    bpy.context.scene.collection.objects.link(ob)  # into the scene
    bpy.context.view_layer.objects.active = ob  # bones are added in edit mode on the active object
    bpy.ops.object.mode_set(mode="EDIT")  # edit mode
    for bname, head, tail, parent, deform in bones:  # make every bone
        eb = arm.edit_bones.new(bname)  # new bone
        eb.head, eb.tail = Vector(head), Vector(tail)  # its ends
        eb.use_deform = deform  # does it bend the skin?
        if parent:  # attach to its parent
            eb.parent = arm.edit_bones[parent]  # parent bone
            eb.use_connect = (eb.parent.tail - eb.head).length < 1e-4  # connected when it starts where the parent ends
    bpy.ops.object.mode_set(mode="OBJECT")  # back to object mode
    return ob  # the armature


def _parent(child: bpy.types.Object, arm: bpy.types.Object, kind: str) -> None:
    """Parent `child` to armature `arm` with parent_set type `kind` (ARMATURE_AUTO, ARMATURE, ...)."""
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    child.select_set(True)  # child first
    arm.select_set(True)  # then the armature
    bpy.context.view_layer.objects.active = arm  # the armature is the active (parent) object
    bpy.ops.object.parent_set(type=kind)  # bind


def _heat_on_scaled_copy(body: bpy.types.Object, arm: bpy.types.Object, factor: float = 10.0) -> int:
    """Bone-heat weights computed on copies of `body` and `arm` scaled up `factor` times (Blender's heat
    solver gives up on small meshes: a 1 m chibi failed on every vertex), copied back onto `body` by vertex
    index. Returns how many vertices stayed unweighted."""
    b2 = body.copy()  # a copy of the skin object
    b2.data = body.data.copy()  # with its own mesh (same vertex order)
    a2 = arm.copy()  # a copy of the rig object
    a2.data = arm.data.copy()  # with its own bones
    for ob in (b2, a2):  # put both copies in the scene, scaled up
        bpy.context.scene.collection.objects.link(ob)  # into the scene
        ob.scale = (factor, factor, factor)  # scale up about the origin (both sit at it)
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    for ob in (b2, a2):  # bake the scale into vertices and bones
        ob.select_set(True)  # selected
    bpy.context.view_layer.objects.active = a2  # any active object
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)  # apply the scale
    _parent(b2, a2, "ARMATURE_AUTO")  # bone heat on the big copy
    for vg in b2.vertex_groups:  # one group per deforming bone
        if vg.name not in body.vertex_groups:  # make the matching group on the real skin
            body.vertex_groups.new(name=vg.name)  # empty group
    names = {vg.index: vg.name for vg in b2.vertex_groups}  # copy's group index -> bone name
    for v in b2.data.vertices:  # every vertex of the copy
        for g in v.groups:  # each bone weight it has
            body.vertex_groups[names[g.group]].add([v.index], g.weight, "REPLACE")  # same weight on the real vertex
    mesh, bones = b2.data, a2.data  # the copies' data blocks
    bpy.data.objects.remove(b2)  # drop the skin copy
    bpy.data.objects.remove(a2)  # drop the rig copy
    bpy.data.meshes.remove(mesh)  # and its mesh
    bpy.data.armatures.remove(bones)  # and its bones
    return sum(1 for v in body.data.vertices if not v.groups)  # vertices no bone moves


def skin(body: bpy.types.Object, arm: bpy.types.Object) -> None:
    """Bind `body` to `arm` with bone-heat weights computed at 10x scale (see _heat_on_scaled_copy); falls
    back to envelope weights only if heat still leaves most vertices unweighted."""
    unweighted = _heat_on_scaled_copy(body, arm)  # heat weights onto the real skin's groups
    print(f"[rig] {body.name}: {unweighted} of {len(body.data.vertices)} vertices unweighted after bone heat", flush=True)  # report it
    if unweighted > 0.5 * len(body.data.vertices):  # heat weighting failed outright
        _parent(body, arm, "ARMATURE_ENVELOPE")  # envelope weights instead
        print(f"[rig] {body.name}: bone heat failed, used envelopes", flush=True)  # note it
        return  # bound
    _parent(body, arm, "ARMATURE")  # armature modifier using the weights just copied


def pin(ob: bpy.types.Object, arm: bpy.types.Object, bone: str) -> None:
    """Parent rigid `ob` to `bone` of `arm`, keeping where it is now (eyes, lids, mouth parts)."""
    world = ob.matrix_world.copy()  # where it is now
    ob.parent = arm  # parent to the armature
    ob.parent_type = "BONE"  # ... to one bone
    ob.parent_bone = bone  # which bone
    bpy.context.view_layer.update()  # recompute the parent matrix
    ob.matrix_world = world  # put it back where it was


def aim(arm: bpy.types.Object, bone: str, target: str) -> None:
    """Make `bone` point at `target` (another bone of `arm`) with a Damped Track constraint: an eye's aim."""
    con = arm.pose.bones[bone].constraints.new("DAMPED_TRACK")  # turn to face a target
    con.target = arm  # the armature itself
    con.subtarget = target  # its target bone
    con.track_axis = "TRACK_Y"  # the bone's own axis (head to tail) points at it


def action(arm: bpy.types.Object, name: str, frames: int, pose: Callable[[float], Pose], step: int = 2) -> bpy.types.Action:
    """Key `name` on `arm`: every `step` frames from 0 to `frames` call pose(t) with t = 0..1 and key what it
    returns (other bones rest). The last key equals the first when pose(1) == pose(0), so loops close.
    The action is kept with a fake user and pushed to its own NLA track so the glTF exporter writes it."""
    act = bpy.data.actions.new(name)  # the action
    act.use_fake_user = True  # keep it even when not assigned
    arm.animation_data_create()  # make sure the armature can hold animation
    arm.animation_data.action = act  # key into this action
    for f in sorted(set(list(range(0, frames + 1, step)) + [frames])):  # key frames, always including the last
        t = f / frames  # normalised time
        p = pose(t)  # this frame's pose
        for pb in arm.pose.bones:  # every bone
            spec = p.get(pb.name, {})  # its pose (empty = rest)
            pb.rotation_mode = "XYZ"  # Euler angles, easiest to author
            pb.rotation_euler = Euler([math.radians(a) for a in spec.get("rot", (0, 0, 0))], "XYZ")  # rotation
            pb.location = Vector(spec.get("loc", (0, 0, 0)))  # offset from rest
            s = spec.get("scale", 1.0)  # uniform or per-axis scale
            pb.scale = Vector(s) if isinstance(s, (tuple, list)) else Vector((s, s, s))  # scale
            pb.keyframe_insert("rotation_euler", frame=f, group=pb.name)  # key rotation
            pb.keyframe_insert("location", frame=f, group=pb.name)  # key location
            pb.keyframe_insert("scale", frame=f, group=pb.name)  # key scale
    track = arm.animation_data.nla_tracks.new()  # a track for this action
    track.name = name  # named like the action
    track.strips.new(name, 0, act)  # the action as a strip
    track.mute = True  # muted so tracks do not add up in the viewport
    arm.animation_data.action = None  # unassign: the next action starts clean
    return act  # the action


def wave(t: float, cycles: float = 1.0, phase: float = 0.0) -> float:
    """A loop-safe sine: sin(2 pi (cycles t + phase)); whole `cycles` make t = 0 and t = 1 equal."""
    return math.sin(2 * math.pi * (cycles * t + phase))  # -1..1


def bump(t: float, start: float, end: float) -> float:
    """0 outside [start, end], a smooth 0 -> 1 -> 0 hump inside it (a blink, a hop)."""
    if t <= start or t >= end:  # outside the window
        return 0.0  # rest
    return math.sin(math.pi * (t - start) / (end - start)) ** 2  # smooth hump
