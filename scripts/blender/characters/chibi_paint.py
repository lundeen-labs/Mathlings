"""Paint a chibi's colour fields and bake them to textures (GPU brief §4.1 step 3).

The design is described as flat layers over one base colour, the way the sprites are painted: a lighter
belly, soft spots on the back, blush dots on the cheeks. They are built as a node graph in object space,
baked with Cycles to a 1024 base-colour and a 1024 roughness image, and the graph is then replaced by a
plain Principled BSDF reading those images, so the exported glTF has no procedural nodes.

Layer kinds (all colours "#RRGGBB" in sRGB):
  ("toward", colour, (x, y, z), lo, hi)   faces whose normal points toward (x, y, z): mix in from dot=lo to dot=hi
  ("dot", colour, (cx, cy, cz), (rx, ry, rz), soft)   an ellipsoid spot in object space; soft 0..1 = edge blur
  ("spots", colour, scale, size, mask_dir, mask_lo)   Voronoi spots where the normal faces mask_dir past mask_lo
Each layer also carries a roughness ("rough" value used where the layer covers).
"""

from __future__ import annotations  # type hints may name classes before they exist

from pathlib import Path  # file paths

import bpy  # Blender's Python API

TEX = 1024  # texture size in pixels (the brief caps exported textures at 1024)


def _lin(hex_colour: str) -> tuple[float, float, float, float]:
    """"#RRGGBB" sRGB to the scene-linear RGBA a shader socket expects."""
    h = hex_colour.lstrip("#")  # drop the hash
    out = []  # linear channels
    for i in (0, 2, 4):  # R, G, B
        c = int(h[i : i + 2], 16) / 255  # 0..1 sRGB
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)  # sRGB transfer curve inverted
    return (out[0], out[1], out[2], 1.0)  # with alpha


def _smooth(nt, value_socket, lo: float, hi: float):
    """A Map Range node (smoothstep) taking value lo..hi to 0..1; returns its Result socket."""
    mr = nt.nodes.new("ShaderNodeMapRange")  # map range node
    mr.interpolation_type = "SMOOTHSTEP"  # soft edge
    mr.inputs["From Min"].default_value = lo  # where the layer starts
    mr.inputs["From Max"].default_value = hi  # where it is full
    nt.links.new(value_socket, mr.inputs["Value"])  # feed the value in
    return mr.outputs["Result"]  # 0..1 coverage


def _mask(nt, layer, geo, coord):
    """The 0..1 coverage socket of one layer."""
    kind = layer[0]  # which kind of layer
    if kind == "toward":  # a direction gradient (belly, back)
        _, _, direction, lo, hi = layer[:5]  # its settings
        dot = nt.nodes.new("ShaderNodeVectorMath")  # dot product node
        dot.operation = "DOT_PRODUCT"  # normal · direction
        dot.inputs[1].default_value = direction  # the direction
        nt.links.new(geo.outputs["Normal"], dot.inputs[0])  # world normal (objects are unrotated at bake time)
        return _smooth(nt, dot.outputs["Value"], lo, hi)  # coverage
    if kind == "dot":  # an ellipsoid spot (a cheek blush)
        _, _, centre, radii, soft = layer[:5]  # its settings
        sub = nt.nodes.new("ShaderNodeVectorMath")  # position minus centre
        sub.operation = "SUBTRACT"  # subtract
        sub.inputs[1].default_value = centre  # the centre
        nt.links.new(coord.outputs["Object"], sub.inputs[0])  # object-space position
        div = nt.nodes.new("ShaderNodeVectorMath")  # divide by the radii: the ellipsoid becomes a unit sphere
        div.operation = "DIVIDE"  # divide
        div.inputs[1].default_value = radii  # the radii
        nt.links.new(sub.outputs["Vector"], div.inputs[0])  # offset in
        ln = nt.nodes.new("ShaderNodeVectorMath")  # distance from the centre in radii
        ln.operation = "LENGTH"  # length
        nt.links.new(div.outputs["Vector"], ln.inputs[0])  # scaled offset in
        return _smooth(nt, ln.outputs["Value"], 1.0, 1.0 - max(0.02, soft))  # 1 inside, 0 outside, soft edge
    if kind == "spots":  # scattered spots (Voronoi cells)
        _, _, scale, size, mask_dir, mask_lo = layer[:6]  # its settings
        vor = nt.nodes.new("ShaderNodeTexVoronoi")  # cell noise
        vor.inputs["Scale"].default_value = scale  # cells per metre
        vor.inputs["Randomness"].default_value = 0.8  # irregular placement
        nt.links.new(coord.outputs["Object"], vor.inputs["Vector"])  # in object space
        spot = _smooth(nt, vor.outputs["Distance"], size, size * 0.6)  # 1 near each cell centre
        back = _mask(nt, ("toward", None, mask_dir, mask_lo, mask_lo + 0.2), geo, coord)  # only on the side facing mask_dir
        mul = nt.nodes.new("ShaderNodeMath")  # spots times region
        mul.operation = "MULTIPLY"  # multiply
        nt.links.new(spot, mul.inputs[0])  # spots
        nt.links.new(back, mul.inputs[1])  # region
        return mul.outputs["Value"]  # coverage
    raise ValueError(f"unknown layer kind {kind!r}")  # a typo in a design file


def _field_material(name: str, base: str, base_rough: float, layers, roughness: bool) -> bpy.types.Material:
    """An emission-only material whose colour is the painted field (or its roughness, when `roughness`)."""
    mat = bpy.data.materials.new(name)  # new material
    mat.use_nodes = True  # node based
    nt = mat.node_tree  # its graph
    nt.nodes.clear()  # start empty
    geo = nt.nodes.new("ShaderNodeNewGeometry")  # normals
    coord = nt.nodes.new("ShaderNodeTexCoord")  # object-space position
    if roughness:  # roughness is a grey value per layer
        cur = nt.nodes.new("ShaderNodeRGB")  # the base roughness as a colour
        cur.outputs[0].default_value = (base_rough, base_rough, base_rough, 1.0)  # grey level (non-colour data)
    else:  # colour
        cur = nt.nodes.new("ShaderNodeRGB")  # the base colour
        cur.outputs[0].default_value = _lin(base)  # linear RGB
    sock = cur.outputs[0]  # the running colour
    for layer in layers:  # paint each layer over the last
        mix = nt.nodes.new("ShaderNodeMix")  # mix node
        mix.data_type = "RGBA"  # colours
        nt.links.new(_mask(nt, layer, geo, coord), mix.inputs["Factor"])  # where the layer covers
        nt.links.new(sock, mix.inputs[6])  # A: what is underneath (input 6 is A_Color)
        r = layer[-1]  # the layer's roughness (last item)
        mix.inputs[7].default_value = (r, r, r, 1.0) if roughness else _lin(layer[1])  # B: the layer's value (input 7 is B_Color)
        sock = mix.outputs[2]  # the result colour (output 2 is Result_Color)
    emit = nt.nodes.new("ShaderNodeEmission")  # bake reads emission
    nt.links.new(sock, emit.inputs["Color"])  # field into emission
    out = nt.nodes.new("ShaderNodeOutputMaterial")  # output
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])  # wired
    return mat  # the field material


def _bake(ob: bpy.types.Object, mat: bpy.types.Material, image: bpy.types.Image) -> None:
    """Bake `mat`'s emission on `ob` into `image` through the active UV map."""
    ob.data.materials.clear()  # only this material
    ob.data.materials.append(mat)  # assign it
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")  # the bake target node
    node.image = image  # write into this image
    mat.node_tree.nodes.active = node  # Cycles bakes into the active image node
    scene = bpy.context.scene  # the scene
    scene.cycles.bake_type = "EMIT"  # just the emission colour, no lighting
    scene.render.bake.margin = 8  # bleed colour past UV island edges so mip-maps do not show seams
    scene.cycles.samples = 4  # emission needs very few samples
    bpy.ops.object.select_all(action="DESELECT")  # clear the selection
    ob.select_set(True)  # select the object
    bpy.context.view_layer.objects.active = ob  # and make it active
    bpy.ops.object.bake(type="EMIT")  # bake


def paint_and_bake(ob: bpy.types.Object, base: str, base_rough: float, layers, out_dir: Path,
                   subsurface: float = 0.1, coat: float = 0.5) -> bpy.types.Material:
    """Paint `layers` over `base` on `ob`, bake colour and roughness to 1024 PNGs in `out_dir`, and give `ob`
    its final Principled BSDF reading them. Returns the final material."""
    out_dir.mkdir(parents=True, exist_ok=True)  # make the texture folder
    col = bpy.data.images.new(f"{ob.name}_basecolor", TEX, TEX, alpha=False)  # colour target (sRGB)
    rough = bpy.data.images.new(f"{ob.name}_roughness", TEX, TEX, alpha=False, is_data=True)  # roughness target (non-colour)
    _bake(ob, _field_material(f"{ob.name} colour field", base, base_rough, layers, False), col)  # bake colour
    _bake(ob, _field_material(f"{ob.name} rough field", base, base_rough, layers, True), rough)  # bake roughness
    for img, stem in ((col, "basecolor"), (rough, "roughness")):  # save both
        img.filepath_raw = str(out_dir / f"{ob.name}_{stem}.png")  # file name
        img.file_format = "PNG"  # format
        img.save()  # write it
    return finish_material(ob, col, rough, subsurface, coat)  # swap in the final material


def finish_material(ob: bpy.types.Object, col: bpy.types.Image, rough: bpy.types.Image, subsurface: float,
                    coat: float) -> bpy.types.Material:
    """Give `ob` a Principled BSDF that reads the baked images (no procedural nodes)."""
    mat = bpy.data.materials.new(f"{ob.name} skin")  # final material
    mat.use_nodes = True  # node based (Principled BSDF + Output come by default)
    nt = mat.node_tree  # its graph
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")  # the default Principled BSDF
    tc = nt.nodes.new("ShaderNodeTexImage")  # base colour image
    tc.image = col  # the baked colour
    tr = nt.nodes.new("ShaderNodeTexImage")  # roughness image
    tr.image = rough  # the baked roughness
    tr.image.colorspace_settings.name = "Non-Color"  # data, not colour
    nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])  # colour in
    nt.links.new(tr.outputs["Color"], bsdf.inputs["Roughness"])  # roughness in (grey: R = G = B)
    bsdf.inputs["Subsurface Weight"].default_value = subsurface  # a little light through the skin
    bsdf.inputs["Subsurface Radius"].default_value = (0.05, 0.12, 0.08)  # short, green-tinted scatter (metres)
    bsdf.inputs["Subsurface Scale"].default_value = 0.05  # scaled for a creature about 1 m tall
    bsdf.inputs["Coat Weight"].default_value = coat  # the glossy candy coat the sprites have
    bsdf.inputs["Coat Roughness"].default_value = 0.12  # a fairly sharp coat highlight
    ob.data.materials.clear()  # drop the bake materials
    ob.data.materials.append(mat)  # assign the final one
    return mat  # it


def flat_principled(name: str, colour: str, rough: float = 0.4, coat: float = 0.0, emission: float = 0.0) -> bpy.types.Material:
    """A plain Principled BSDF of one colour (iris, eye white, mouth, tongue, highlight)."""
    mat = bpy.data.materials.new(name)  # new material
    mat.use_nodes = True  # default Principled + Output
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")  # the BSDF
    bsdf.inputs["Base Color"].default_value = _lin(colour)  # its colour
    bsdf.inputs["Roughness"].default_value = rough  # its roughness
    bsdf.inputs["Coat Weight"].default_value = coat  # optional coat
    if emission > 0:  # a highlight that must read white whatever the light
        bsdf.inputs["Emission Color"].default_value = _lin(colour)  # glow its own colour
        bsdf.inputs["Emission Strength"].default_value = emission  # how much
    return mat  # it
