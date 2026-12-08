"""Shared pieces for building every animal of the living lands in Blender (no image model, nothing downloaded).

An animal is a set of soft rigid parts (head, body, legs, wings, tail links, fins, beak, ears) hung on a tree of
pivots (empties). A pose only turns and moves pivots, so the same model is drawn in every frame: the design can
never drift between poses, which is what an image model did to the painted sprites. Each part is a metaball made
of one or more ellipsoids, so several blobs melt into one soft chibi shape; colour comes from painted layers
(the same layer kinds as scripts/blender/characters/chibi_paint.py) straight into a Principled BSDF, so nothing
has to be baked.

Character space: faces -Y, Z up, the feet on Z = 0, about 1 m tall at size 1 (Pixel's height). +X is its left.

Runs inside Blender 4.0+ (bpy). Knows no animal: specs.py describes them, build.py assembles them.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path
from typing import Sequence

import bpy
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "characters"))
import chibi_paint as paint  # noqa: E402  the layer masks and sRGB->linear helper

INK = "#3B2418"  # the soft dark-brown outline the sprites have (cast.py STYLE: "clean soft dark brown outline")


def gpu_device() -> str:
    """Turn on Cycles' GPU backend and return "GPU" when a card is found (OptiX first, then CUDA), else "CPU".
    Changes Blender's preferences for this run only (--factory-startup never saves them)."""
    prefs = bpy.context.preferences.addons["cycles"].preferences  # Cycles' device settings
    for backend in ("OPTIX", "CUDA"):  # OptiX is fastest on RTX cards; CUDA is the fallback
        try:  # a build without this backend raises
            prefs.compute_device_type = backend  # pick the backend
        except TypeError:  # backend not compiled in
            continue  # try the next one
        prefs.get_devices()  # refresh the device list for this backend
        if any(d.type == backend for d in prefs.devices):  # at least one card
            for d in prefs.devices:  # every device listed
                d.use = d.type == backend  # the GPUs only, so the CPU does not hold up the tiles
            return "GPU"  # render on the card
    return "CPU"  # no card: path trace on the CPU


def reset() -> bpy.types.Scene:
    """An empty file, Cycles on the GPU when there is one (else the CPU), a transparent film and plain sRGB colour."""
    bpy.ops.wm.read_factory_settings(use_empty=True)  # no default cube, light or camera
    sc = bpy.context.scene  # the one scene
    sc.render.engine = "CYCLES"  # path tracing: soft light and real shadows on the CPU
    sc.cycles.device = gpu_device()  # the GPU when Blender finds one (measured 2026-12-08: 67 frames in 114 s on an RTX 5060 Ti)
    sc.render.film_transparent = True  # alpha background: a sprite
    sc.view_settings.view_transform = "Standard"  # colours stay the hex they are written as
    sc.view_settings.look = "None"  # no film look
    sc.view_settings.exposure = -0.15  # a little darker, so the paint colours stay saturated under three suns and the sky (2026-12-08)
    return sc  # the scene


def pivot(name: str, at: Sequence[float], parent: bpy.types.Object | None = None) -> bpy.types.Object:
    """An empty at `at` (world position, rest pose), optionally under `parent`: a joint that parts hang from."""
    ob = bpy.data.objects.new(name, None)  # an empty
    ob.empty_display_size = 0.05  # small in the viewport
    bpy.context.scene.collection.objects.link(ob)  # into the scene
    ob.location = Vector(at)  # where it is, in world space for now
    if parent is not None:  # hang it from its parent, keeping its world position
        ob.parent = parent  # parented
        bpy.context.view_layer.update()  # the parent's matrix_world, current
        ob.matrix_parent_inverse = parent.matrix_world.inverted()  # so the location stays in world space
    ob.rotation_mode = "XYZ"  # Euler angles, what pose functions set
    return ob  # the joint


def blobs(name: str, parts: Sequence[tuple], parent: bpy.types.Object, mat: bpy.types.Material,
          resolution: float = 0.016, threshold: float = 0.6) -> bpy.types.Object:
    """A soft shape from ellipsoids (each: centre xyz in world space, radius, (sx, sy, sz) stretch, stiffness
    defaulting to 2), meshed, smoothed and hung on `parent`. Blobs that touch melt into each other."""
    mb = bpy.data.metaballs.new(name)  # metaball data
    mb.resolution = mb.render_resolution = resolution  # mesh fineness
    mb.threshold = threshold  # surface level
    for p in parts:  # one element per ellipsoid
        co, r, s = p[0], p[1], p[2]  # centre, radius, stretch
        el = mb.elements.new(type="ELLIPSOID")  # an ellipsoid element
        el.co = Vector(co)  # centre (object at the origin, so this is world space)
        stiff = p[3] if len(p) > 3 else 2.0  # firmness
        # Blender's field is stiffness*(1-(d/R)^2)^3, so a lone ball's surface sits well inside R (57% at the
        # defaults). Widen R so the surface lands at the radius asked for; touching parts then just melt together.
        el.radius = r / math.sqrt(1 - (threshold / stiff) ** (1 / 3))  # reach
        el.size_x, el.size_y, el.size_z = s  # stretch per axis
        el.stiffness = stiff
    tmp = bpy.data.objects.new(name, mb)  # an object for it
    bpy.context.scene.collection.objects.link(tmp)  # into the scene
    bpy.context.view_layer.update()  # make sure the metaball is evaluated
    dg = bpy.context.evaluated_depsgraph_get()  # evaluated scene
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))  # its mesh
    bpy.data.objects.remove(tmp)  # drop the metaball object
    bpy.data.metaballs.remove(mb)  # and its data
    ob = bpy.data.objects.new(name, me)  # the mesh object
    bpy.context.scene.collection.objects.link(ob)  # into the scene
    for poly in me.polygons:  # smooth shading
        poly.use_smooth = True  # every face
    me.materials.append(mat)  # its paint
    ob.parent = parent  # hang it on its joint
    bpy.context.view_layer.update()  # the parent's matrix_world, current
    ob.matrix_parent_inverse = parent.matrix_world.inverted()  # keep its world position
    return ob  # the part


def ellipsoid(name: str, centre, radii, parent: bpy.types.Object, mat: bpy.types.Material, segs: int = 32,
              rings: int = 16, cut_z: float | None = None) -> bpy.types.Object:
    """A smooth UV ellipsoid (eyeball, iris, highlight, beak, wing) hung on `parent`. `cut_z`, when given, keeps
    only the part above that local height (a dome)."""
    import bmesh  # mesh builder

    bm = bmesh.new()  # builder
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)  # unit sphere
    for v in bm.verts:  # stretch it
        v.co = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))  # per-axis radius
    if cut_z is not None:  # keep the top only
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]  # everything
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, cut_z), plane_no=(0, 0, 1), clear_inner=True)  # drop below
    me = bpy.data.meshes.new(name)  # mesh data
    bm.to_mesh(me)  # write
    bm.free()  # release
    for poly in me.polygons:  # smooth
        poly.use_smooth = True  # shading
    me.materials.append(mat)  # paint
    ob = bpy.data.objects.new(name, me)  # object
    bpy.context.scene.collection.objects.link(ob)  # into the scene
    ob.location = Vector(centre)  # world position
    ob.parent = parent  # hang it
    bpy.context.view_layer.update()  # a just-made parent's matrix_world is stale until the scene re-evaluates
    ob.matrix_parent_inverse = parent.matrix_world.inverted()  # keep the world position
    return ob  # it


_MATS: dict[str, bpy.types.Material] = {}


def painted(name: str, base: str, layers=(), rough: float = 0.78, coat: float = 0.0, glow: float = 0.0) -> bpy.types.Material:
    """A Principled BSDF whose base colour is `base` with `layers` painted over it (chibi_paint layer kinds:
    "toward" a direction, "dot" an ellipsoid spot, "spots" scattered spots; each layer's last item is unused
    here). Layers are in world space at rest; parts are built unrotated, so object space equals world space
    up to the part's location, which the layers allow for by being written in world coordinates and the
    material reading the object's rest position (`Object` coordinates of a part at the origin)."""
    key = f"{name}|{base}|{layers}|{rough}|{coat}|{glow}"  # same paint, same material
    if key in _MATS:  # reuse
        return _MATS[key]  # it
    mat = bpy.data.materials.new(name)  # new material
    mat.use_nodes = True  # default Principled + Output
    nt = mat.node_tree  # its graph
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")  # the BSDF
    geo = nt.nodes.new("ShaderNodeNewGeometry")  # normals (world)
    coord = nt.nodes.new("ShaderNodeTexCoord")  # object-space position
    cur = nt.nodes.new("ShaderNodeRGB")  # base colour
    cur.outputs[0].default_value = paint._lin(base)  # linear
    sock = cur.outputs[0]  # running colour
    for layer in layers:  # each painted layer over the last
        mix = nt.nodes.new("ShaderNodeMix")  # a mix
        mix.data_type = "RGBA"  # colours
        nt.links.new(paint._mask(nt, layer, geo, coord), mix.inputs["Factor"])  # where it covers
        nt.links.new(sock, mix.inputs[6])  # A: underneath
        mix.inputs[7].default_value = paint._lin(layer[1])  # B: the layer colour
        sock = mix.outputs[2]  # result
    nt.links.new(sock, bsdf.inputs["Base Color"])  # into the BSDF
    bsdf.inputs["Roughness"].default_value = rough  # soft gloss
    bsdf.inputs["Coat Weight"].default_value = coat  # the candy coat of the sprites
    bsdf.inputs["Coat Roughness"].default_value = 0.15  # a fairly sharp coat highlight
    bsdf.inputs["Subsurface Weight"].default_value = 0.08  # a little light through, so shadows are not dead
    bsdf.inputs["Subsurface Radius"].default_value = (0.08, 0.05, 0.04)  # warm scatter
    bsdf.inputs["Subsurface Scale"].default_value = 0.04  # for a creature about 1 m tall
    if glow:  # a part that lights itself (a firefly's tail, an eye highlight)
        bsdf.inputs["Emission Color"].default_value = paint._lin(base)  # its own colour
        bsdf.inputs["Emission Strength"].default_value = glow  # how much
    _MATS[key] = mat  # remember
    return mat  # it


def glass(name: str, tint: str, alpha: float = 0.35) -> bpy.types.Material:
    """See-through wing film (insects): tinted, glossy, mostly transparent."""
    mat = bpy.data.materials.new(name)  # new material
    mat.use_nodes = True  # nodes
    nt = mat.node_tree  # graph
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")  # BSDF
    bsdf.inputs["Base Color"].default_value = paint._lin(tint)  # tint
    bsdf.inputs["Roughness"].default_value = 0.1  # glossy
    bsdf.inputs["Alpha"].default_value = alpha  # see-through
    mat.blend_method = "BLEND"  # (EEVEE) transparency
    return mat  # it


def lights(sc: bpy.types.Scene) -> None:
    """Soft storybook light: a warm key from the upper left, a cool fill from the right, a rim from behind and
    a pale sky. The living page relights every animal with its land's light, so this stays neutral and soft."""
    for name, d, e, col, ang in (("key", (-0.55, -0.7, 0.75), 3.2, (1.0, 0.96, 0.9), 22),
                                 ("fill", (0.85, -0.35, 0.25), 1.1, (0.88, 0.94, 1.0), 40),
                                 ("rim", (0.25, 0.95, 0.5), 2.2, (1.0, 1.0, 1.0), 10)):  # three suns
        li = bpy.data.lights.new(name, "SUN")  # a sun
        li.energy = e  # strength
        li.color = col  # tint
        li.angle = math.radians(ang)  # soft shadows
        ob = bpy.data.objects.new(name, li)  # object
        sc.collection.objects.link(ob)  # into the scene
        ob.rotation_euler = (-Vector(d)).to_track_quat("-Z", "Y").to_euler()  # shine from d
    w = bpy.data.worlds.new("sky")  # world
    w.use_nodes = True  # nodes
    bg = w.node_tree.nodes["Background"]  # background
    bg.inputs["Color"].default_value = (1.0, 0.96, 0.9, 1)  # warm white sky: the grey-blue one turned warm browns taupe (2026-12-08)
    bg.inputs["Strength"].default_value = 0.4  # ambient: keeps the shadow side light, as the sprites are
    sc.world = w  # use it


NO_INK = ("eye", "iris", "sparkle", "mouth", "tongue", "lip", "cheek")  # face details drawn inside the head: no rim


def ink_material() -> bpy.types.Material:
    """The inverted-hull ink: the sprites' dark brown where the shell's far side faces the camera, see-through
    where its near side does (that side sits in front of the part and would hide it). Renders in Cycles on the GPU."""
    mat = bpy.data.materials.get("ink hull") or bpy.data.materials.new("ink hull")  # one shared ink
    mat.use_nodes = True  # node graph
    nt = mat.node_tree  # its graph
    nt.nodes.clear()  # start empty
    geo = nt.nodes.new("ShaderNodeNewGeometry")  # which side of a face the camera sees
    ink = nt.nodes.new("ShaderNodeEmission")  # flat colour, unlit, like a drawn line
    ink.inputs["Color"].default_value = paint._lin(INK)  # dark brown
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")  # nothing
    mix = nt.nodes.new("ShaderNodeMixShader")  # choose per face side
    out = nt.nodes.new("ShaderNodeOutputMaterial")  # the output
    nt.links.new(geo.outputs["Backfacing"], mix.inputs["Fac"])  # flipped normals: the near side reads as backfacing
    nt.links.new(ink.outputs[0], mix.inputs[1])  # not backfacing: the hull's far side, peeking round the silhouette: ink
    nt.links.new(clear.outputs[0], mix.inputs[2])  # backfacing: the hull's near side, in front of the part: see-through (measured 2026-12-08)
    nt.links.new(mix.outputs[0], out.inputs["Surface"])  # into the output
    return mat  # it


def outline(sc: bpy.types.Scene, width: float) -> None:
    """The ink edge as an inverted hull, `width` metres wide: every body part gets a twin, its normals flipped,
    pushed out by `width` and painted with the ink, so only a rim shows round each part's silhouette. The twin
    hangs on the part's own joint, so it follows every pose. Replaced Freestyle on 2026-12-08: Freestyle runs on
    the CPU, one line pass per frame, and left the GPU 2-7% busy; the hull is plain geometry Cycles draws on the
    GPU. Face details (NO_INK) get no rim. Adds one object per body part to the scene."""
    sc.render.use_freestyle = False  # no CPU line pass
    ink = ink_material()  # the shared ink
    for ob in list(sc.objects):  # every part built so far
        if ob.type != "MESH" or any(w in ob.name for w in NO_INK):  # not a body part
            continue  # no rim
        hull = ob.copy()  # same joint, same parent inverse, so it moves with the part
        hull.data = ob.data.copy()  # its own mesh, so flipping it leaves the part alone
        hull.name = f"{ob.name} ink"  # findable
        hull.data.flip_normals()  # inside out: its near side now faces away from the camera
        hull.data.materials.clear()  # no paint
        hull.data.materials.append(ink)  # only ink
        # Camera rays only: the shell encloses its part, so if light or reflections saw it the part would sit in
        # its shadow (measured 2026-12-08: the whole body rendered near-black).
        hull.visible_shadow = hull.visible_diffuse = hull.visible_glossy = False  # no shadow, bounce or reflection
        hull.visible_transmission = hull.visible_volume_scatter = False  # nor through glass or fog
        for c in ob.users_collection:  # wherever the part lives
            c.objects.link(hull)  # the twin lives too
        push = hull.modifiers.new("ink", "DISPLACE")  # grow the twin
        push.strength = -width  # along the flipped (inward) normals, negative pushes it outward by `width`
        push.mid_level = 0.0  # no texture: a uniform push


def camera(sc: bpy.types.Scene, height: float, azimuth: float = -42.0, elevation: float = 8.0) -> bpy.types.Object:
    """A fixed orthographic camera for every frame of an animal: looking from `azimuth` degrees (negative = from
    the animal's right front, so it faces the picture's right) and `elevation` up, framing a box `height` tall
    (and as wide) whose floor is Z = 0, so the feet line is the same in every frame."""
    az, el = math.radians(azimuth), math.radians(elevation)  # radians
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))  # toward the camera
    cam = bpy.data.cameras.new("sprite camera")  # camera data
    cam.type = "ORTHO"  # flat, like the sprites
    cam.ortho_scale = height  # the frame's size in metres
    ob = bpy.data.objects.new("sprite camera", cam)  # object
    sc.collection.objects.link(ob)  # into the scene
    centre = Vector((0.0, 0.0, height * 0.43))  # the frame centre: the feet sit 7% above the bottom edge
    ob.location = centre + d * 20.0  # far away
    ob.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()  # look at the centre, Z up
    cam.clip_end = 60.0  # see everything
    sc.camera = ob  # render through it
    return ob  # it


def render(sc: bpy.types.Scene, path: Path, px: int, samples: int) -> None:
    """Render the current pose to a transparent PNG."""
    sc.render.resolution_x = sc.render.resolution_y = px  # square
    sc.render.resolution_percentage = 100  # full size
    sc.cycles.samples = samples  # quality
    sc.cycles.use_denoising = bool(getattr(bpy.app.build_options, "openimagedenoise", False))  # when built in
    sc.cycles.max_bounces = 4  # enough for soft skin
    sc.render.image_settings.file_format = "PNG"  # PNG
    sc.render.image_settings.color_mode = "RGBA"  # with alpha
    path.parent.mkdir(parents=True, exist_ok=True)  # folder
    sc.render.filepath = str(path)  # where
    bpy.ops.render.render(write_still=True)  # draw
