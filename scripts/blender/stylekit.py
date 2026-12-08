"""The Wonderlings piece-art style kit: everything a model file needs to make a game piece look like it
belongs in the painted world (chunky, toy-like, cel-shaded, ink-outlined, softly lit), and the one
render path that turns it into the WebP sprite the app ships.

Runs inside Blender 4.x (bpy). `build.py` imports it and calls `render_sprite`; a model file
(`models/<family>.py`) only builds geometry with the helpers below. Docs and the model-file contract:
`docs/product/piece-art-pipeline.md`.

Style rules the kit enforces, so no model file has to:

  palette   colours come from `game/palette.ts`, read at run time (never copied here)
  bands     every toon material has three flat bands (shade, base, light) cut from one base colour by
            a CONSTANT ColorRamp over Shader to RGB, plus one small glossy highlight (EEVEE only)
  ink       one silhouette weight in CSS px at every asset size: the inverted hull (Solidify, flipped
            normals, back-face-culled ink) is sized at render time from the asset's display size, so a
            52 px shell and a 120 px lily pad have the same 2.6 px line on screen
  light     a fixed rig turned with the camera: key from the upper left (as in the painted scenes),
            a weak fill from the right, a rim from behind; no cast shadows (clean toy shapes)
  camera    orthographic, framed on the projected bounds of the finished geometry (outline included)
  film      transparent; Standard view transform, so a flat palette colour comes out as that exact hex
  output    rendered at SUPERSAMPLE x the shipped size, downscaled on premultiplied alpha, trimmed,
            centred in the asset's box and written as WebP with alpha (Pillow, quality 85, method 6)

Determinism: fixed sample counts, no random seeds, no clock, dither off, so a re-run writes the same
bytes on the same machine (and near-identical pixels elsewhere).
"""

from __future__ import annotations

import colorsys
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Iterable, Sequence

import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
PALETTE_TS = ROOT / "game" / "palette.ts"
PUBLIC = ROOT / "public"
#: Where the sprites live, relative to public/ (and so to the app's BASE_URL).
PIECES_DIR = "sprites/pieces"

# ---- style constants (change here, re-render every family) --------------------------------------

#: Silhouette ink width on screen, CSS px, at the asset's display size. The SVG pieces draw 2.2 px on a
#: 44 px banana; the character sprites' outline is about 2.5 px at their 132 px display size.
OUTLINE_PX = 2.6
#: Pixel densities written per asset (see `docs/product/piece-art-pipeline.md` for why 2x is enough).
DENSITIES: tuple[int, ...] = (2,)
#: Render this many times larger than the shipped file, then downscale: crisp anti-aliased ink.
SUPERSAMPLE = 4
#: Clear margin round the art inside its box, CSS px (room for the anti-aliased edge).
PAD_PX = 1.5
#: EEVEE anti-aliasing samples (fixed, for determinism).
TAA_SAMPLES = 32
WEBP_QUALITY = 85
WEBP_METHOD = 6

#: Light levels as the toon ramp sees them: 1.0 is a white surface square on to the key light. What a sun
#: of strength 1 gives there is measured once per run (`sun_unit`): 1/pi (0.3183) in Blender 4.0's EEVEE;
#: if another EEVEE (4.2+ is EEVEE Next) reads differently, the band edges still land in the same place.
#: Key light from the upper left and a little in front (the painted scenes' light), camera space.
KEY_DIR = Vector((-0.62, 0.70, 0.55))
FILL_DIR = Vector((0.85, -0.25, 0.60))
RIM_DIR = Vector((0.55, 0.65, -0.80))
KEY_LEVEL = 1.0
FILL_LEVEL = 0.22
RIM_LEVEL = 0.55
#: How far the hull is pushed back from the camera, in hull thicknesses (see `add_outline`).
HULL_PUSH = 1.0
HULL_GROUP = "ml_hull"
#: Where the ramp cuts: below SHADE_AT is the shade band, above LIGHT_AT the light band.
SHADE_AT = 0.26
LIGHT_AT = 0.64

# ---- palette ------------------------------------------------------------------------------------


def load_palette(path: Path = PALETTE_TS) -> dict[str, str]:
    """The `PALETTE` object of game/palette.ts as {name: "#RRGGBB"}, parsed from the TypeScript."""
    text = path.read_text(encoding="utf-8")
    start = text.index("export const PALETTE = {")
    end = text.index("} as const", start)
    pairs = re.findall(r'^\s*(\w+):\s*"(#[0-9A-Fa-f]{6})"', text[start:end], re.M)
    if not pairs:
        raise RuntimeError(f"no colours found in {path}")
    return {name: value.upper() for name, value in pairs}


PALETTE: dict[str, str] = load_palette()
INK: str = PALETTE["ink"]


def srgb(hex_colour: str) -> tuple[float, float, float]:
    """"#RRGGBB" (or a palette name) as sRGB floats 0..1."""
    h = PALETTE.get(hex_colour, hex_colour).lstrip("#")
    if len(h) != 6:
        raise ValueError(f"not a colour: {hex_colour!r}")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def to_hex(rgb: Sequence[float]) -> str:
    return "#" + "".join(f"{max(0, min(255, round(c * 255))):02X}" for c in rgb[:3])


def _lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_rgba(hex_colour: str) -> tuple[float, float, float, float]:
    """A colour as Blender wants it in a shader socket: scene-linear RGBA."""
    r, g, b = srgb(hex_colour)
    return (_lin(r), _lin(g), _lin(b), 1.0)


def mix(a: str, b: str, t: float) -> str:
    """Blend two colours (hex or palette names) in sRGB: t=0 is a, t=1 is b."""
    ca, cb = srgb(a), srgb(b)
    return to_hex([x + (y - x) * t for x, y in zip(ca, cb)])


def bands(base: str) -> tuple[str, str, str]:
    """The three flat bands cut from one base colour: (shade, base, light).

    The shade leans toward the ink's violet (the painted world's shadows are cool and saturated, never
    grey); the light leans toward a warm white. Pastels stay pastel: a band never leaves the base's hue
    family, so a coral shell reads coral in every band.
    """
    r, g, b = srgb(base)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    # shade: darker, a little more saturated, hue nudged toward violet (0.75)
    dh = ((0.75 - h + 0.5) % 1.0) - 0.5
    shade = colorsys.hsv_to_rgb((h + dh * 0.10) % 1.0, min(1.0, s * 1.15 + 0.10), v * 0.74)
    light = srgb(mix(base, "#FFFBF0", 0.42))
    return to_hex(shade), to_hex((r, g, b)), to_hex(light)


def line_colour(base: str, inkiness: float = 0.4) -> str:
    """The house colour for an interior line drawn on `base` (a groove, a seam, a husk fibre): the
    base's shade band taken `inkiness` of the way to the ink. Softer than the silhouette, never grey."""
    return mix(bands(base)[0], INK, inkiness)


# ---- scene --------------------------------------------------------------------------------------


def reset_scene() -> bpy.types.Scene:
    """An empty scene with the kit's render settings. `build.py` calls this before every asset."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    _configure(scene)
    _MATERIALS.clear()
    return scene


def _maybe(target, name: str, value) -> None:
    """Set a setting that some Blender 4.x versions have and others dropped (EEVEE Next, 4.2+)."""
    if hasattr(target, name):
        setattr(target, name, value)


def _eevee_id() -> str:
    """EEVEE's engine id: BLENDER_EEVEE in 4.0/4.1 (and 5.x), BLENDER_EEVEE_NEXT in 4.2 to 4.5."""
    ids = {item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    return "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in ids else "BLENDER_EEVEE"


def _configure(scene: bpy.types.Scene) -> None:
    scene.render.engine = _eevee_id()
    scene.eevee.taa_render_samples = TAA_SAMPLES
    for name in ("use_gtao", "use_bloom", "use_ssr", "use_soft_shadows", "use_raytracing", "use_shadows"):
        _maybe(scene.eevee, name, False)
    scene.render.film_transparent = True
    scene.render.dither_intensity = 0.0
    scene.render.filter_size = 1.5
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.display_settings.display_device = "sRGB"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    world = bpy.data.worlds.new("wonderlings void")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
    scene.world = world


_SUN_UNIT: float | None = None


def sun_unit() -> float:
    """The sun strength that lights a white surface square-on to exactly 1.0 as Shader to RGB reads it.

    Measured once per Blender process in a scratch scene (an 8 px render of a lit plane, read back
    from a float EXR), so the band edges sit in the same place whatever EEVEE version renders.
    """
    global _SUN_UNIT
    if _SUN_UNIT is not None:
        return _SUN_UNIT
    main = bpy.context.window.scene if bpy.context.window else bpy.context.scene
    scene = bpy.data.scenes.new("wonderlings light check")
    _configure(scene)
    scene.render.film_transparent = False
    scene.render.resolution_x = scene.render.resolution_y = 8
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_depth = "32"
    scene.view_settings.view_transform = "Standard"
    me = bpy.data.meshes.new("light check")
    me.from_pydata([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [], [(0, 3, 2, 1)])  # faces +Y
    plane = bpy.data.objects.new("light check", me)
    scene.collection.objects.link(plane)
    mat = bpy.data.materials.new("light check")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (1, 1, 1, 1)
    diffuse.inputs["Roughness"].default_value = 0.0
    to_rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    emit = nt.nodes.new("ShaderNodeEmission")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(diffuse.outputs["BSDF"], to_rgb.inputs["Shader"])
    nt.links.new(to_rgb.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    me.materials.append(mat)
    sun = bpy.data.lights.new("light check", "SUN")
    sun.energy = 1.0
    sun.angle = 0.0
    sun_obj = bpy.data.objects.new("light check sun", sun)
    sun_obj.rotation_euler = (math.radians(-90.0), 0.0, 0.0)  # shining along -Y, onto the plane's +Y face
    scene.collection.objects.link(sun_obj)
    cam = bpy.data.cameras.new("light check")
    cam.type = "ORTHO"
    cam.ortho_scale = 1.0
    cam_obj = bpy.data.objects.new("light check camera", cam)
    cam_obj.location = (0.0, 5.0, 0.0)
    cam_obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(180.0))  # looking along -Y
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    with tempfile.TemporaryDirectory(prefix="wonderlings-light-") as tmp:
        scene.render.filepath = str(Path(tmp) / "check.exr")
        bpy.ops.render.render(write_still=True, scene=scene.name)
        img = bpy.data.images.load(scene.render.filepath)
        px = list(img.pixels)
        bpy.data.images.remove(img)
    value = sum(px[0::4]) / (len(px) // 4)
    for block in (scene,):
        bpy.data.scenes.remove(block)
    for coll, item in ((bpy.data.objects, plane), (bpy.data.objects, sun_obj), (bpy.data.objects, cam_obj)):
        coll.remove(item)
    bpy.data.meshes.remove(me)
    bpy.data.materials.remove(mat)
    bpy.data.lights.remove(sun)
    bpy.data.cameras.remove(cam)
    if bpy.context.window and main is not None:
        bpy.context.window.scene = main
    if not 0.01 < value < 100:
        raise RuntimeError(f"the light check read {value}: is EEVEE rendering (Linux needs xvfb-run)?")
    _SUN_UNIT = 1.0 / value
    print(f"[pieces] light check: a strength-1 sun reads {value:.4f} on white", flush=True)
    return _SUN_UNIT


_MATERIALS: dict[tuple, bpy.types.Material] = {}


def _socket(node: bpy.types.Node, identifier: str, outputs: bool = False) -> bpy.types.NodeSocket:
    for sock in node.outputs if outputs else node.inputs:
        if sock.identifier == identifier:
            return sock
    raise KeyError(f"{node.bl_idname} has no socket {identifier}")


def toon_material(
    base: str,
    *,
    light: str | None = None,
    shade: str | None = None,
    gloss: float = 0.9,
    gloss_size: float = 1.0,
    name: str | None = None,
) -> bpy.types.Material:
    """A cel-shaded material: three flat bands from `base` plus a small glossy highlight.

    base        a palette name ("coral") or "#RRGGBB"; prefer palette names
    light/shade override the derived bands (palette names or hex), e.g. a peach light on coral
    gloss       highlight strength 0..1 (0: matte, like wood or sand; 1: a white glint)
    gloss_size  highlight size multiplier (1 is the house size; 1.6 a wet look; 0.6 a pin-point)
    Same arguments give the same material (cached per scene).
    """
    key = ("toon", base, light, shade, round(gloss, 3), round(gloss_size, 3))
    if key in _MATERIALS:
        return _MATERIALS[key]
    d_shade, d_base, d_light = bands(base)
    shade_c, base_c, light_c = shade or d_shade, d_base, light or d_light
    mat = bpy.data.materials.new(name or f"toon {base}")
    mat.use_nodes = True
    _maybe(mat, "shadow_method", "NONE")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")

    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (1, 1, 1, 1)
    diffuse.inputs["Roughness"].default_value = 0.0
    to_rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, linear_rgba(shade_c)
    els[1].position, els[1].color = SHADE_AT, linear_rgba(base_c)
    top = els.new(LIGHT_AT)
    top.color = linear_rgba(light_c)
    nt.links.new(diffuse.outputs["BSDF"], to_rgb.inputs["Shader"])
    nt.links.new(to_rgb.outputs["Color"], ramp.inputs["Fac"])

    # the glint: a sharp glossy lobe from the key light only (fill and rim have no specular),
    # thresholded into one flat white shape
    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = (1, 1, 1, 1)
    glossy.inputs["Roughness"].default_value = 0.16 * gloss_size
    g_rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    g_ramp = nt.nodes.new("ShaderNodeValToRGB")
    g_ramp.color_ramp.interpolation = "CONSTANT"
    g_els = g_ramp.color_ramp.elements
    g_els[0].position, g_els[0].color = 0.0, (0, 0, 0, 1)
    g_els[1].position, g_els[1].color = 0.55, (1, 1, 1, 1)
    nt.links.new(glossy.outputs["BSDF"], g_rgb.inputs["Shader"])
    nt.links.new(g_rgb.outputs["Color"], g_ramp.inputs["Fac"])
    strength = nt.nodes.new("ShaderNodeMath")
    strength.operation = "MULTIPLY"
    strength.inputs[1].default_value = max(0.0, min(1.0, gloss))
    nt.links.new(g_ramp.outputs["Color"], strength.inputs[0])

    mixer = nt.nodes.new("ShaderNodeMix")
    mixer.data_type = "RGBA"
    mixer.blend_type = "MIX"
    nt.links.new(strength.outputs["Value"], _socket(mixer, "Factor_Float"))
    nt.links.new(ramp.outputs["Color"], _socket(mixer, "A_Color"))
    _socket(mixer, "B_Color").default_value = linear_rgba("#FFFFFF")

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    nt.links.new(_socket(mixer, "Result_Color", outputs=True), emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    _MATERIALS[key] = mat
    return mat


def flat_material(colour: str, *, name: str | None = None, cull: bool = False) -> bpy.types.Material:
    """One unlit colour (ink, a painted pupil, a decal). `cull` hides faces turned away from the camera."""
    key = ("flat", colour, cull)
    if key in _MATERIALS:
        return _MATERIALS[key]
    mat = bpy.data.materials.new(name or f"flat {colour}")
    mat.use_nodes = True
    _maybe(mat, "shadow_method", "NONE")
    mat.use_backface_culling = cull
    nt = mat.node_tree
    nt.nodes.clear()
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = linear_rgba(colour)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    _MATERIALS[key] = mat
    return mat


def ink_material() -> bpy.types.Material:
    """The palette's ink, flat, back-face culled: the inverted hull's material."""
    return flat_material(INK, name="ink", cull=True)


def assign(obj: bpy.types.Object, material: bpy.types.Material) -> bpy.types.Object:
    """Give `obj` a single material (replacing any)."""
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


def shade_smooth(obj: bpy.types.Object) -> bpy.types.Object:
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def subdivide(obj: bpy.types.Object, levels: int = 2) -> bpy.types.Object:
    """A Catmull-Clark subdivision (kept below the outline in the stack)."""
    mod = obj.modifiers.new("subdivide", "SUBSURF")
    mod.levels = mod.render_levels = levels
    return obj


def mesh_object(name: str, verts: Sequence[Sequence[float]], faces: Sequence[Sequence[int]]) -> bpy.types.Object:
    """A mesh object from raw vertices and faces, linked into the scene (normals made consistent)."""
    import bmesh

    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _hull_push_group() -> bpy.types.NodeTree:
    """Geometry Nodes: move the vertices of the `ml_hull` group (the Solidify's new shell) by Offset."""
    name = "wonderlings hull push"
    if name in bpy.data.node_groups:
        return bpy.data.node_groups[name]
    ng = bpy.data.node_groups.new(name, "GeometryNodeTree")
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Offset", in_out="INPUT", socket_type="NodeSocketVector")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nodes, links = ng.nodes, ng.links
    gin = nodes.new("NodeGroupInput")
    gout = nodes.new("NodeGroupOutput")
    attr = nodes.new("GeometryNodeInputNamedAttribute")
    attr.data_type = "FLOAT"
    attr.inputs["Name"].default_value = HULL_GROUP
    cmp = nodes.new("FunctionNodeCompare")
    cmp.data_type = "FLOAT"
    cmp.operation = "GREATER_THAN"
    cmp.inputs["B"].default_value = 0.5
    setpos = nodes.new("GeometryNodeSetPosition")
    links.new(attr.outputs["Attribute"], cmp.inputs["A"])
    links.new(cmp.outputs["Result"], setpos.inputs["Selection"])
    links.new(gin.outputs[0], setpos.inputs["Geometry"])
    links.new(gin.outputs[1], setpos.inputs["Offset"])
    links.new(setpos.outputs["Geometry"], gout.inputs[0])
    return ng


def add_outline(obj: bpy.types.Object, weight: float = 1.0) -> bpy.types.Object:
    """Give `obj` the ink silhouette: an inverted hull (Solidify outward, flipped normals, the culled
    ink material). The hull's thickness is set at render time to `weight` x OUTLINE_PX on screen, so
    leave it to the kit. Needs a closed mesh (an open sheet has no back to show).

    The hull is then pushed HULL_PUSH x its thickness away from the camera. With the orthographic
    camera that leaves the silhouette ring exactly as wide, but the hull no longer pokes out of the
    piece's own grooves and creases, which would otherwise ink them at full weight (and differently at
    every display size). Draw interior lines on purpose with `ink_stroke`; a part standing clear of
    the part behind it (deeper than about two line widths) still gets its own ring over it.
    Use weight 1 for a piece's outer silhouette and about 0.6 to 0.8 for a part on top of another.
    """
    mats = obj.data.materials
    if len(mats) == 0:
        raise ValueError(f"{obj.name}: give it its material before its outline")
    mats.append(ink_material())
    if HULL_GROUP not in obj.vertex_groups:
        obj.vertex_groups.new(name=HULL_GROUP)
    mod = obj.modifiers.new("ml_outline", "SOLIDIFY")
    mod.thickness = 0.0
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_even_offset = False  # even offset divides by the angle at sharp or tiny corners: ink spikes
    mod.use_quality_normals = True
    mod.use_rim = False
    mod.material_offset = len(mats) - 1  # every face's hull lands on (or is clamped to) the ink slot
    mod.shell_vertex_group = HULL_GROUP
    push = obj.modifiers.new("ml_outline_push", "NODES")
    push.node_group = _hull_push_group()
    obj["ml_outline"] = float(weight)
    return obj


def ink_stroke(
    points: Sequence[Sequence[float]],
    *,
    weight: float = 0.45,
    colour: str | None = None,
    taper: bool = True,
    name: str = "ink stroke",
) -> bpy.types.Object:
    """A drawn line on the model (a groove, a seam, a smile): a round tube through `points` (world
    coordinates, smoothed through with auto handles), `weight` x OUTLINE_PX wide on screen (set at
    render time). `colour` defaults to the ink; a darker band colour gives a softer, painted line.
    `taper` thins both ends like a brush stroke. Sink it about half into the surface it lies on.
    """
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 10
    curve.bevel_depth = 0.0
    curve.bevel_resolution = 3
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    n = len(points)
    for i, (bp, p) in enumerate(zip(spline.bezier_points, points)):
        bp.co = Vector(p)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
        if taper and n > 2:
            t = i / (n - 1)
            bp.radius = 0.35 + 0.65 * math.sin(math.pi * t) ** 0.6
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    curve.materials.append(flat_material(colour or INK))
    obj["ml_stroke"] = float(weight)
    return obj


# ---- render -------------------------------------------------------------------------------------


def _gather(target) -> list[bpy.types.Object]:
    """The renderable objects a target names: an object (and its children), a collection, or a list."""
    found: list[bpy.types.Object] = []

    def add(ob: bpy.types.Object) -> None:
        if ob.type in {"MESH", "CURVE", "SURFACE", "META", "FONT"} and ob not in found:
            found.append(ob)
        for child in ob.children:
            add(child)

    if target is None:
        for ob in bpy.context.scene.objects:
            if ob.parent is None:
                add(ob)
    elif isinstance(target, bpy.types.Collection):
        for ob in target.all_objects:
            add(ob)
    elif isinstance(target, bpy.types.Object):
        add(target)
    else:
        for item in target:
            for ob in _gather(item):
                if ob not in found:
                    found.append(ob)
    if not found:
        raise ValueError("nothing to render")
    return found


def _keep_outline_last(ob: bpy.types.Object) -> None:
    """The hull is made from the finished shape: its two modifiers go to the end of the stack."""
    mods = ob.modifiers
    for name in ("ml_outline", "ml_outline_push"):
        idx = mods.find(name)
        if idx >= 0 and idx != len(mods) - 1:
            mods.move(idx, len(mods) - 1)


def _mean_scale(ob: bpy.types.Object) -> float:
    sx, sy, sz = ob.matrix_world.to_scale()
    return (abs(sx) + abs(sy) + abs(sz)) / 3 or 1.0


def _set_line_widths(objs: Iterable[bpy.types.Object], world_per_px: float, away: Vector) -> None:
    """Size every hull and stroke for `world_per_px` (world units per CSS px on screen); `away` is the
    unit view direction (from the camera into the scene), along which hulls are pushed."""
    for ob in objs:
        scale = _mean_scale(ob)
        if "ml_outline" in ob:
            thickness = OUTLINE_PX * ob["ml_outline"] * world_per_px / scale  # local units
            ob.modifiers["ml_outline"].thickness = thickness
            push = ob.modifiers["ml_outline_push"]
            local = ob.matrix_world.to_3x3().inverted() @ (away * HULL_PUSH * thickness * scale)
            ident = push.node_group.interface.items_tree["Offset"].identifier
            push[ident] = list(local)
            ob.update_tag()
        if "ml_stroke" in ob:
            ob.data.bevel_depth = 0.5 * OUTLINE_PX * ob["ml_stroke"] * world_per_px / scale


def _bounds(objs: Iterable[bpy.types.Object], rot: Matrix) -> tuple[float, float, float, float, float, float]:
    """(min x, max x, min y, max y, min z, max z) of the evaluated geometry in camera axes."""
    inv = rot.transposed()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    lo = [math.inf] * 3
    hi = [-math.inf] * 3
    for ob in objs:
        ev = ob.evaluated_get(depsgraph)
        mesh = ev.to_mesh()
        m = inv @ ev.matrix_world.to_3x3()
        t = inv @ ev.matrix_world.translation
        for v in mesh.vertices:
            p = m @ v.co + t
            for k in range(3):
                lo[k] = min(lo[k], p[k])
                hi[k] = max(hi[k], p[k])
        ev.to_mesh_clear()
    return lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]


def _sun(name: str, direction_cam: Vector, level: float, rot: Matrix, *, specular: float) -> None:
    light = bpy.data.lights.new(name, "SUN")
    light.energy = level * sun_unit()
    light.angle = math.radians(2.0)
    light.use_shadow = False
    light.specular_factor = specular
    obj = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(obj)
    towards_light = (rot @ direction_cam).normalized()
    obj.rotation_euler = (-towards_light).to_track_quat("-Z", "Y").to_euler()


def view_rotation(elevation: float = 0.0, azimuth: float = 0.0) -> Matrix:
    """The camera's orientation: a front view (looking along +Y, Z up) raised by `elevation` degrees
    (looking down on the piece) and swung by `azimuth` degrees round Z (positive: from the right)."""
    return Euler((math.radians(90.0 - elevation), 0.0, math.radians(azimuth)), "XYZ").to_matrix()


def _box(display_px) -> tuple[int, int]:
    if isinstance(display_px, (int, float)):
        return int(display_px), int(display_px)
    w, h = display_px
    return int(w), int(h)


def render_sprite(
    target,
    asset_id: str,
    display_px,
    state: str | None = None,
    *,
    family: str,
    densities: Sequence[int] = DENSITIES,
    elevation: float = 0.0,
    azimuth: float = 0.0,
    anchor: str = "center",
    out_dir: Path | None = None,
    keep_png: Path | None = None,
) -> dict[str, str]:
    """Render `target` (an object with its children, a collection, a list of either, or None for the
    whole scene) as the sprite `<family>/<asset_id>[_<state>]@<d>x.webp` for each density.

    display_px  the largest size the app draws the piece on screen, CSS px: an int for a square box or
                (w, h); the art is fitted inside with PAD_PX to spare and centred (anchor="bottom"
                sits it on the box's floor instead)
    Returns {"2": "sprites/pieces/reef/shell@2x.webp", ...}: paths relative to public/.
    """
    if not re.fullmatch(r"[a-z][a-z0-9-]*", asset_id):
        raise ValueError(f"asset id {asset_id!r}: lower-case letters, digits and hyphens")
    if state is not None and not re.fullmatch(r"[a-z][a-z0-9-]*", state):
        raise ValueError(f"state {state!r}: lower-case letters, digits and hyphens")
    scene = bpy.context.scene
    box_w, box_h = _box(display_px)
    objs = _gather(target)
    for ob in objs:
        _keep_outline_last(ob)
    rot = view_rotation(elevation, azimuth)

    # Fit: the line widths depend on the scale and the scale on the (outlined) bounds, so settle both.
    world_per_px = 0.0
    away = rot @ Vector((0.0, 0.0, -1.0))  # the camera looks down its own -Z
    _set_line_widths(objs, 0.0, away)
    for _ in range(6):
        x0, x1, y0, y1, z0, z1 = _bounds(objs, rot)
        fit = max((x1 - x0) / (box_w - 2 * PAD_PX), (y1 - y0) / (box_h - 2 * PAD_PX))
        if fit <= 0:
            raise ValueError(f"{asset_id}: the geometry has no size")
        settled = world_per_px > 0 and abs(fit - world_per_px) / world_per_px < 1e-4
        world_per_px = fit
        _set_line_widths(objs, world_per_px, away)
        if settled:
            break
    x0, x1, y0, y1, z0, z1 = _bounds(objs, rot)

    cam_data = bpy.data.cameras.new("wonderlings camera")
    cam_data.type = "ORTHO"
    if box_w >= box_h:
        cam_data.sensor_fit = "HORIZONTAL"
        cam_data.ortho_scale = world_per_px * box_w
    else:
        cam_data.sensor_fit = "VERTICAL"
        cam_data.ortho_scale = world_per_px * box_h
    depth = z1 - z0
    cam_data.clip_start = max(1e-4, depth * 0.01)
    cam_data.clip_end = depth * 3 + 10 * world_per_px * max(box_w, box_h)
    cam = bpy.data.objects.new("wonderlings camera", cam_data)
    scene.collection.objects.link(cam)
    centre_cam = Vector(((x0 + x1) / 2, (y0 + y1) / 2, z1 + depth + world_per_px * 4))
    cam.matrix_world = Matrix.Translation(rot @ centre_cam) @ rot.to_4x4()
    scene.camera = cam

    _sun("key", KEY_DIR, KEY_LEVEL, rot, specular=1.0)
    _sun("fill", FILL_DIR, FILL_LEVEL, rot, specular=0.0)
    _sun("rim", RIM_DIR, RIM_LEVEL, rot, specular=0.0)

    written: dict[str, str] = {}
    stem = asset_id if state is None else f"{asset_id}_{state}"
    target_dir = (out_dir or PUBLIC / PIECES_DIR / family)
    target_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="wonderlings-piece-") as tmp:
        for d in sorted(set(densities)):
            raw = Path(tmp) / f"{stem}@{d}x.png"
            scene.render.resolution_x = box_w * d * SUPERSAMPLE
            scene.render.resolution_y = box_h * d * SUPERSAMPLE
            scene.render.filepath = str(raw)
            bpy.ops.render.render(write_still=True)
            webp = target_dir / f"{stem}@{d}x.webp"
            finish(raw, webp, (box_w * d, box_h * d), SUPERSAMPLE, anchor)
            if keep_png is not None:
                keep_png.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(raw, keep_png / raw.name)
            written[str(d)] = f"{PIECES_DIR}/{family}/{webp.name}"
    return written


# ---- post-processing (Pillow) -------------------------------------------------------------------


def _outside_python() -> str | None:
    """A Python with Pillow outside Blender: WONDERLINGS_PYTHON, else the first on PATH. On Windows the
    `python3` on PATH is usually the Microsoft Store stub (it only prints an install hint), so there
    `python` and the `py` launcher are tried and anything under WindowsApps is skipped."""
    if os.environ.get("WONDERLINGS_PYTHON"):
        return os.environ["WONDERLINGS_PYTHON"]
    for name in ("python", "py") if os.name == "nt" else ("python3", "python"):
        found = shutil.which(name)
        if found and "WindowsApps" not in found:
            return found
    return None


def run_post(step: str, job: dict) -> None:
    """Run a Pillow step of `post.py` ("finish" or "preview"). In-process when Blender's own Python
    has Pillow (Ubuntu's system Blender does); otherwise in an outside Python that has it (Blender for
    Windows ships without Pillow; see `_outside_python`)."""
    here = str(Path(__file__).parent)
    if here not in sys.path:
        sys.path.insert(0, here)
    try:
        import PIL  # noqa: F401
    except ImportError:
        python = _outside_python()
        if not python:
            raise RuntimeError("Pillow is missing: pip install Pillow into Blender's Python, or set WONDERLINGS_PYTHON")
        subprocess.run([python, str(Path(__file__).with_name("post.py")), step, json.dumps(job)], check=True)
        return
    import post

    getattr(post, step)(job)


def finish(raw_png: Path, webp: Path, size: tuple[int, int], supersample: int, anchor: str) -> None:
    """Downscale, trim, place in the box and encode one render (see `post.finish`)."""
    run_post(
        "finish",
        {
            "raw": str(raw_png),
            "webp": str(webp),
            "size": list(size),
            "supersample": supersample,
            "anchor": anchor,
            "quality": WEBP_QUALITY,
            "method": WEBP_METHOD,
        },
    )
