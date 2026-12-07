"""Geometry and material helpers for the 3D chibi cast (GPU brief §4.1): build a soft body from blended
blobs, add a curled tail, turn it into one clean symmetric mesh under a triangle budget, paint its
colour fields and bake them to textures. Every animal file (`<id>.py`) builds itself with these.

Runs inside Blender 4.2+ (bpy). No add-ons. Nothing here knows any one animal.
"""

from __future__ import annotations  # type hints may name classes before they exist

import math  # spiral maths
from typing import Sequence  # type hints

import bmesh  # low-level mesh editing (symmetrise, triangle count)
import bpy  # Blender's Python API
from mathutils import Vector  # 3D vectors


def reset() -> bpy.types.Scene:
    """Empty the file and return the scene, with Cycles on the GPU (OptiX when there is one, else CUDA)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)  # a clean file with no default cube, light or camera
    return gpu(bpy.context.scene)  # the one scene left, set to render on the GPU


def gpu(scene: bpy.types.Scene) -> bpy.types.Scene:
    """Set `scene` to Cycles on the GPU (OptiX when there is one, else CUDA) and return it. Device choice is
    a preference, not saved in a .blend, so a script that opens a saved file calls this too."""
    scene.render.engine = "CYCLES"  # baking and the renders use Cycles
    prefs = bpy.context.preferences.addons["cycles"].preferences  # Cycles' device settings
    for kind in ("OPTIX", "CUDA"):  # prefer OptiX (RTX), fall back to CUDA
        try:  # a backend that this build or GPU lacks raises TypeError
            prefs.compute_device_type = kind  # pick the backend
            prefs.get_devices()  # refresh the device list for it
            gpus = [d for d in prefs.devices if d.type == kind]  # this backend's GPUs
            if gpus:  # found one
                for d in prefs.devices:  # enable the GPUs, leave the CPU off
                    d.use = d.type == kind  # on for GPU entries only
                scene.cycles.device = "GPU"  # render on it
                break  # done
        except TypeError:  # backend not available here
            continue  # try the next one
    return scene  # the configured scene


def blob_body(name: str, blobs: Sequence[tuple], resolution: float = 0.02, threshold: float = 0.6) -> bpy.types.Object:
    """A metaball object from `blobs`, each (centre xyz, radius, (sx, sy, sz) ellipsoid scale, stiffness).

    Blobs closer than their radii melt into each other, which gives the soft chibi joins (no creases where
    a leg meets the body). `resolution` is the polygon size the metaball is meshed at (smaller = finer).
    """
    mb = bpy.data.metaballs.new(name)  # the metaball data
    mb.resolution = mb.render_resolution = resolution  # mesh fineness in the viewport and on conversion
    mb.threshold = threshold  # where the blended field becomes surface
    for co, radius, scale, stiffness in blobs:  # one element per blob
        el = mb.elements.new(type="ELLIPSOID")  # an ellipsoid element
        el.co = Vector(co)  # its centre
        el.radius = radius  # its reach
        el.size_x, el.size_y, el.size_z = scale  # its ellipsoid stretch on each axis
        el.stiffness = stiffness  # how firm (higher = less melting into neighbours)
    obj = bpy.data.objects.new(name, mb)  # an object to hold it
    bpy.context.scene.collection.objects.link(obj)  # put it in the scene
    return obj  # the metaball object


def spiral_points(start: Vector, back: float, centre_z: float, turns: float, r0: float, r1: float, points: int) -> list[Vector]:
    """The tail's centre line (see `spiral_tail`) as `points` positions, root to tip."""
    centre = Vector((0.0, start.y + back, centre_z))  # the spiral's centre
    a0 = math.atan2(start.z - centre.z, start.y - centre.y)  # the start's angle around the centre
    d0 = (start - centre).length  # the root's distance from the centre
    out = []  # positions
    for i in range(points):  # each point
        t = i / (points - 1)  # 0 at the root, 1 at the tip
        ang = a0 - t * turns * 2 * math.pi  # turn clockwise seen from the right: up, back, down, forward
        e = min(1.0, t * 4)  # ease from the root's own distance into the spiral over the first quarter
        r = d0 * (1 - e) + (r0 + (r1 - r0) * t) * e  # radius at this point
        out.append(Vector((0.0, centre.y + r * math.cos(ang), centre.z + r * math.sin(ang))))  # x = 0: on the midline
    return out  # the centre line


def spiral_tail(name: str, start: Vector, back: float, centre_z: float, turns: float, r0: float, r1: float,
                thick0: float, thick1: float, points: int = 64) -> bpy.types.Object:
    """A tail that runs back from `start` and curls into a flat spiral in the YZ plane (the chameleon curl).

    The spiral centre sits `back` behind `start` at height `centre_z`; the radius shrinks from r0 to r1
    over `turns` turns, curling downward and forward like a watch spring; the tube tapers thick0 -> thick1.
    Returns a curve object (converted to mesh by `to_mesh`).
    """
    cu = bpy.data.curves.new(name, "CURVE")  # curve data
    cu.dimensions = "3D"  # a free curve, not flat-filled
    cu.bevel_depth = 1.0  # unit tube; the points' radius sets the real thickness
    cu.bevel_resolution = 6  # tube roundness
    cu.use_fill_caps = True  # close the ends so the mesh is watertight
    sp = cu.splines.new("POLY")  # straight segments through many points (smooth enough at 64+)
    sp.points.add(points - 1)  # room for every point
    line = spiral_points(start, back, centre_z, turns, r0, r1, points)  # the centre line
    for i, (p, co) in enumerate(zip(sp.points, line)):  # place each point
        t = i / (points - 1)  # 0 at the root, 1 at the tip
        p.co = (co.x, co.y, co.z, 1.0)  # on the centre line (x = 0 keeps it symmetric)
        p.radius = thick0 + (thick1 - thick0) * t  # taper toward the tip
    obj = bpy.data.objects.new(name, cu)  # an object for the curve
    bpy.context.scene.collection.objects.link(obj)  # into the scene
    return obj  # the tail curve


def cone(name: str, base: Vector, tip: Vector, radius: float, segments: int = 12) -> bpy.types.Object:
    """A small cone from `base` toward `tip` (a dorsal spike or a claw): a mesh object."""
    bm = bmesh.new()  # empty mesh builder
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=0.0, depth=(tip - base).length)  # a cone along local Z, centred
    me = bpy.data.meshes.new(name)  # mesh data
    bm.to_mesh(me)  # write the cone into it
    bm.free()  # release the builder
    obj = bpy.data.objects.new(name, me)  # an object for it
    bpy.context.scene.collection.objects.link(obj)  # into the scene
    obj.location = (base + tip) / 2  # centred between base and tip
    obj.rotation_euler = (tip - base).to_track_quat("Z", "Y").to_euler()  # local Z points from base to tip
    return obj  # the cone


def to_mesh(objs: Sequence[bpy.types.Object]) -> list[bpy.types.Object]:
    """Convert metaballs and curves to mesh objects (in place); returns the mesh objects."""
    out = []  # converted objects
    for ob in objs:  # one at a time so each keeps its own name
        bpy.ops.object.select_all(action="DESELECT")  # clear the selection
        ob.select_set(True)  # select this one
        bpy.context.view_layer.objects.active = ob  # and make it active
        if ob.type != "MESH":  # metaball or curve
            bpy.ops.object.convert(target="MESH")  # bake it to a mesh
        out.append(bpy.context.view_layer.objects.active)  # the converted object (a metaball converts into a new object)
    return out  # mesh objects


def fuse(name: str, parts: Sequence[bpy.types.Object], voxel: float, smooth_iters: int = 6) -> bpy.types.Object:
    """Join `parts` into one object, voxel-remesh it (one watertight skin, overlaps melted together),
    smooth the voxel steps away and return it."""
    parts = to_mesh(parts)  # everything as meshes first
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    for p in parts:  # select every part
        p.select_set(True)  # selected
    bpy.context.view_layer.objects.active = parts[0]  # the first part receives the join
    bpy.ops.object.join()  # one object
    ob = bpy.context.view_layer.objects.active  # the joined object
    ob.name = ob.data.name = name  # give it the animal's name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)  # bake transforms into the vertices
    rm = ob.modifiers.new("remesh", "REMESH")  # voxel remesh: unions all the overlapping shells
    rm.mode = "VOXEL"  # voxel mode
    rm.voxel_size = voxel  # cell size in metres
    rm.use_smooth_shade = True  # smooth normals
    sm = ob.modifiers.new("smooth", "SMOOTH")  # soften the voxel stair-steps
    sm.iterations = smooth_iters  # passes
    sm.factor = 0.5  # strength per pass
    for mod in list(ob.modifiers):  # apply both, in order
        bpy.ops.object.modifier_apply(modifier=mod.name)  # bake the modifier into the mesh
    return ob  # the fused skin


def symmetrize(ob: bpy.types.Object) -> None:
    """Make the mesh exactly mirror-symmetric across X = 0 (the +X half copied onto -X)."""
    bm = bmesh.new()  # builder
    bm.from_mesh(ob.data)  # load the mesh
    bmesh.ops.symmetrize(bm, input=bm.verts[:] + bm.edges[:] + bm.faces[:], direction="X", dist=1e-4)  # mirror +X onto -X and weld the seam
    bm.to_mesh(ob.data)  # write back
    bm.free()  # release


def triangles(ob: bpy.types.Object) -> int:
    """How many triangles the mesh has once every face is split into triangles."""
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)  # an n-gon is n-2 triangles


def decimate_to(ob: bpy.types.Object, budget: int) -> int:
    """Collapse-decimate `ob` (symmetric) to at most `budget` triangles; returns the final count."""
    tris = triangles(ob)  # current count
    if tris > budget:  # only when over the budget
        dec = ob.modifiers.new("decimate", "DECIMATE")  # collapse decimation keeps the silhouette
        dec.ratio = budget / tris * 0.98  # a little under, for safety
        dec.use_symmetry = True  # keep it mirror-symmetric
        dec.symmetry_axis = "X"  # across X = 0
        bpy.context.view_layer.objects.active = ob  # the modifier is applied on the active object
        bpy.ops.object.modifier_apply(modifier=dec.name)  # bake it
    return triangles(ob)  # the count now


def smart_uv(ob: bpy.types.Object, margin: float = 0.004) -> None:
    """Unwrap `ob` with Smart UV Project (islands by angle), ready for baking."""
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    ob.select_set(True)  # select this object
    bpy.context.view_layer.objects.active = ob  # make it active
    bpy.ops.object.mode_set(mode="EDIT")  # UV tools work in edit mode
    bpy.ops.mesh.select_all(action="SELECT")  # every face
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin)  # unwrap
    bpy.ops.object.mode_set(mode="OBJECT")  # back to object mode


def ellipsoid(name: str, centre: Sequence[float], radii: Sequence[float], segs: int = 32, rings: int = 16) -> bpy.types.Object:
    """A UV-sphere mesh object scaled to `radii` and placed at `centre` (eyeballs, irises, eyelids)."""
    bm = bmesh.new()  # builder
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)  # unit sphere with UVs
    for v in bm.verts:  # scale each vertex to the ellipsoid
        v.co = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))  # per-axis radius
    me = bpy.data.meshes.new(name)  # mesh data
    bm.to_mesh(me)  # write it
    bm.free()  # release
    for p in me.polygons:  # smooth shading
        p.use_smooth = True  # on every face
    ob = bpy.data.objects.new(name, me)  # object
    bpy.context.scene.collection.objects.link(ob)  # into the scene
    ob.location = Vector(centre)  # place it
    return ob  # the ellipsoid
