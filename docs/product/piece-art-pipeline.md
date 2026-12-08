# Piece art pipeline (Blender)

The characters and lands are painted; the game pieces were flat SVG drawn in code (`game/art.tsx`,
`game/padArt.tsx`). This pipeline renders the pieces in Blender as cel-shaded, ink-outlined, softly lit
sprites that sit in the painted world. The output is plain WebP files, so one set of art serves the
browser, the installed desktop PWA and the Capacitor apps on iOS and Android. There is no 3D runtime and
no new npm dependency.

```
scripts/blender/models/<family>.py   geometry only, built with the style kit
        │  build.py (Blender, EEVEE)
        ▼
public/sprites/pieces/<family>/<id>[_<state>]@2x.webp     game/piece-sprites/<family>.json
        │  Vite copies public/ to dist/                          │  import.meta.glob (eager)
        ▼                                                        ▼
dist/sprites/pieces/...  ── precached by the service worker   game/pieceSprites.tsx: pieceSprite(id, state?)
                         ── bundled into the apps by cap sync                         SpriteImage (in SVG), SpriteImg (HTML)
```

## Commands

| Where | Command |
|---|---|
| Linux / CI | `npm run art:pieces -- reef` (that is `xvfb-run -a blender -b -noaudio --python scripts/blender/build.py -- reef`). EEVEE needs a display; `xvfb-run` gives it one. |
| Windows (PowerShell, repo root) | `& "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" -b -noaudio --python scripts/blender/build.py -- reef`. No xvfb is needed. Use plain `blender` if it is on PATH. |
| Several families | `... build.py -- reef jungle`, or `... build.py -- --all` |
| One asset | `... build.py -- reef --only shell,clam` (the family's other manifest entries are kept) |
| Look at it | `... build.py -- reef --preview <dir>` writes `<dir>/reef/<asset>[_<state>].png`: the sprite on the app's light background and on the family's land painting, at its largest size and at half (a phone), beside a character sprite for scale |

Pillow is required. Ubuntu's Blender runs on the system Python, which has it. Blender for Windows ships
its own Python without Pillow, so the kit runs its Pillow step (`scripts/blender/post.py`) in an outside
Python instead: `WONDERLINGS_PYTHON` if set, else `python` (or `py`) on PATH, which needs `pip install Pillow`
(it already has it for `scripts/sprites/pack.py`). The other way is to install Pillow into Blender's Python:
`& "<blender dir>\4.2\python\bin\python.exe" -m pip install Pillow`.

The kit was built and checked on Blender 4.0.2 (Linux, EEVEE under xvfb). It also guards the settings that
Blender 4.2+ (EEVEE Next) renamed or dropped. It measures the light level once per run (`sun_unit`, printed as
`light check`), so the band edges land in the same place on another EEVEE. A re-run on the same machine
writes identical bytes; another machine or Blender version gives near-identical pixels. Re-render every
family after changing a style constant.

## Style rules

The kit enforces these, so a model file does not have to:

- **Palette:** colours come from `game/palette.ts`, parsed at run time and never copied. Pass palette names
  (`"coral"`) wherever a colour is asked for.
- **Three flat bands and a glint:** `toon_material` is Shader to RGB into a CONSTANT ColorRamp that gives a
  shade, a base and a light band. The shade leans toward the ink's violet and the light toward a warm white;
  both stay in the base colour's hue family. It adds one small glossy highlight from the key light. This
  needs EEVEE: Cycles has no Shader to RGB.
- **One ink weight at every size:** the silhouette is an inverted hull (Solidify outward, flipped normals,
  the back-face-culled `ink` #2B2340). Its thickness is set at render time from the asset's display size,
  so every piece has a 2.6 CSS px line on screen (`OUTLINE_PX`), like the character sprites. The hull is then
  pushed back from the orthographic camera by one thickness (`HULL_PUSH`). The silhouette ring keeps its
  width, but the hull no longer pokes out of the piece's own grooves. Without the push, grooves inked
  themselves at full weight, differently at every display size.
- **Interior lines are drawn on purpose** with `ink_stroke` (default 0.45 of the silhouette weight) in
  `line_colour(base)`, a dark of the part's own colour. This keeps the house line hierarchy: a heavy
  silhouette, softer lines inside.
- **Light:** a fixed rig turned with the camera. The key comes from the upper left, as in the painted
  scenes; a weak fill comes from the right and a rim from behind. Nothing casts shadows.
- **Camera and film:** orthographic, framed on the projected bounds of the finished geometry with the outline
  included, `PAD_PX` to spare. The film is transparent with the Standard view transform, so a flat palette
  colour comes out as its exact hex.
- **Output:** rendered at 4x the shipped size (`SUPERSAMPLE`) and downscaled on premultiplied alpha, so ink
  edges never halo. The art is trimmed to alpha > 8, centred in the asset's box (or sat on its floor with
  `anchor: "bottom"`) and written as WebP with alpha (quality 85, method 6).

Rules a model file must keep:

- **No numerals, letters or words** in any image. The app draws numbers as live text over the art.
- **Shape tells pieces apart, not colour alone.** Every piece needs a silhouette of its own.
- **Concrete tier only.** The pictorial CPA tier keeps its plain dots and marks (`dot`, `stick`, `square`,
  `pin`, `plain` in `game/art.tsx`).
- **Still pictures.** A state is a separate still (for example `lit`), never an animation, so reduced motion
  and calm mode need nothing extra.
- **Chunky and toy-like.** Use few, fat forms. Rounded edges come from Bevel or Subdivision. Avoid thin parts
  that vanish at 26 CSS px (a phone draws the board at about 1x, half the box).
- **Closed, reasonably thick meshes.** The hull needs a back to show. A blade-thin edge, or rows of vertices
  converging to a point, makes the hull spike. Give a sheet a body with a Solidify (see the shell's fan),
  and start a fan a little away from its apex.
- **Uniform object scale.** Line widths divide by the object's mean scale; non-uniform scale makes the
  line uneven.

## Sizes and densities

`size` in `ASSETS` is the **largest size the app draws the piece on screen, in CSS px**: the piece's size in
scene px times the Stage's `MAX_SCALE` (2, `game/Stage.tsx`). For example, the clam seesaw's weight is a
26 px disc (`scenes/balanceScene.ts`, `WEIGHT_R` 13), so the shell is 52. Files are written at 2x that
(`shell@2x.webp` is 104 x 104), the same rule as the character sprites (264 px for a 132 px display).

2x is enough, and the pipeline ships no @3x. The board scale is already folded into the CSS size, so the
device pixels needed are the CSS box times the device pixel ratio divided by how far below 2 the board is
scaled:

- Tablets (DPR 2) and HiDPI desktops (Windows 125-200%) need at most 2x the box.
- Phones (DPR 3) run the board at about 1x (short screens), so they need about 1.5x the box.
- Only a DPR above 2 with the board at its full 2x scale needs more, for example a maximised window on a
  4K laptop at 250-300%. There the sprite is upscaled at most 1.5x.

A @3x set would cost 2.25x the pixels for that one case. SVG `<image>` has no `srcset` either, so one file per
state is simplest. If @3x is ever wanted, add 3 to `DENSITIES` in the kit: the manifests, `pieceSprite`
(which returns the densest file) and the tests already handle several densities.

Budgets, enforced by `game/pieceSprites.test.tsx`: each @2x file under 40 KB, and the whole
`public/sprites/pieces` folder under 1.5 MB. The shell is 3.9 KB.

## The model-file contract

`scripts/blender/models/<family>.py` (one file per family, so parallel modellers never touch the same
file). `build.py` puts `scripts/blender` and `scripts/blender/models` on `sys.path`, so `import stylekit as
kit` works. Before every asset and every state, `build.py` resets the scene: each build starts empty.

| Name | Required | What |
|---|---|---|
| `ASSETS` | yes | `{asset_id: spec}`. Ids are lower-case letters, digits and hyphens, **unique across all families** (`pieceSprite(id)` has no family; `build.py` refuses a clash). |
| `spec["size"]` | yes | `int` for a square box, or `(w, h)`: whole CSS px, 8 to 512 (see above) |
| `spec["build"]` | yes | `build(state: str \| None) -> target`: makes the objects and returns what to frame (an object with its children, a list of objects, a collection, or `None` for everything in the scene). `state` is `None` for the base picture. |
| `spec["states"]` | no | extra stills, for example `["lit"]` (not `"base"`); each is rendered by calling `build(state)` |
| `spec["view"]` | no | `(elevation, azimuth)` in degrees; default `(0, 0)` is a straight front view |
| `spec["anchor"]` | no | `"center"` (default) or `"bottom"` (the art stands on the box's floor) |
| `FAMILY` | no | must equal the file name if given |
| `PREVIEW_BACKDROP` | no | a painting under `public/`, for `--preview`; default `sprites/lands/reef/map.webp` |
| `PREVIEW_FOCUS` | no | `(x, y)` 0..1 in that painting to crop round; default `(0.5, 0.5)` |
| `PREVIEW_CHARACTER` | no | a character sprite for scale; default `sprites/shelly/idle_01.webp` |

Axes: X is right, Z is up and **−Y is toward the camera** (front view). Units are free: framing is automatic.

Each `build` function, for each part:

1. Make a mesh with `kit.mesh_object`, `bmesh` or `bpy.ops.mesh.primitive_*_add`.
2. Give it its material: `kit.assign(obj, kit.toon_material("coral"))`.
3. `kit.shade_smooth(obj)`. Optionally add `kit.subdivide(obj)` or a Bevel.
4. `kit.add_outline(obj)` last (weight 1 for the outer silhouette, 0.6 to 0.8 for a part over another part).
5. Draw interior lines with `kit.ink_stroke`.

A worked example (rendered through `build.py` to check this page; the ids are illustrative):

```python
"""Jungle pieces."""
import math

import bpy
import stylekit as kit

PREVIEW_BACKDROP = "sprites/jungle/grove_01.webp"
PREVIEW_CHARACTER = "sprites/beaker/idle_01.webp"


def coconut(state):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=48, ring_count=24)
    nut = bpy.context.object
    nut.scale = (1.0, 1.0, 0.92)  # near-uniform: line widths divide by the mean scale
    kit.assign(nut, kit.toon_material("bark", gloss=0.35))
    kit.shade_smooth(nut)
    kit.add_outline(nut)
    # the three "eyes": small spheres of flat ink, set into the front of the shell
    eyes = []
    for x, z in ((-0.22, 0.40), (0.22, 0.40), (0.0, 0.16)):
        y = -math.sqrt(max(0.0, 1.0 - x * x - (z / 0.92) ** 2))  # on the (scaled) sphere's front
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, location=(x, y, z))
        eyes.append(kit.assign(bpy.context.object, kit.flat_material(kit.line_colour("bark", 0.6))))
    return [nut, *eyes]


def lily_pad(state):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.0, depth=0.16)  # lies flat; the view looks down on it
    pad = bpy.context.object
    kit.assign(pad, kit.toon_material("mint", gloss=0.5))
    bevel = pad.modifiers.new("round", "BEVEL")
    bevel.width, bevel.segments = 0.05, 3
    kit.shade_smooth(pad)
    kit.add_outline(pad)
    veins = [kit.ink_stroke([(0, 0, 0.09), (0.8 * math.cos(a), 0.8 * math.sin(a), 0.09)], weight=0.4, colour=kit.line_colour("mint")) for a in (0.6, 1.6, 2.6, 3.6, 4.6, 5.6)]
    parts = [pad, *veins]
    if state == "lit":  # a shape cue as well as a colour: a bud opens on the lit pad
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(0.0, 0.0, 0.3))
        bud = bpy.context.object
        kit.assign(bud, kit.toon_material("coral"))
        kit.shade_smooth(bud)
        kit.add_outline(bud, weight=0.8)
        parts.append(bud)
    return parts


ASSETS = {
    "coconut": {"size": 64, "build": coconut},
    "lily-pad": {"size": (96, 56), "build": lily_pad, "states": ["lit"], "view": (35, 0)},
}
```

It renders `coconut@2x.webp` (128 x 128), `lily-pad@2x.webp` and `lily-pad_lit@2x.webp`
(192 x 112 each) and this manifest entry for the pad:

```json
"lily-pad": { "w": 96, "h": 56, "states": ["base", "lit"], "densities": [2],
              "files": { "base": { "2": "sprites/pieces/jungle/lily-pad@2x.webp" },
                         "lit":  { "2": "sprites/pieces/jungle/lily-pad_lit@2x.webp" } } }
```

Lessons from it: a stroke's points must lie on the surface (a point inside the body hides the line), and
round dots (eyes, seeds) are more dependable as small `flat_material` spheres than as very short strokes.

## Style kit API (`scripts/blender/stylekit.py`)

| Call | Does |
|---|---|
| `kit.PALETTE` | `{name: "#RRGGBB"}` read from `game/palette.ts`; `kit.INK` is the ink |
| `kit.toon_material(base, *, light=None, shade=None, gloss=0.9, gloss_size=1.0, name=None)` | The cel material: shade, base and light bands from `base` (a palette name or hex). `light`/`shade` override a band. `gloss` 0..1 is the glint strength (0 for wood, sand or fur). `gloss_size` scales the glint (1 is the house size). Cached: the same arguments give the same material. |
| `kit.flat_material(colour, *, name=None, cull=False)` | One unlit colour (a pupil, a decal) |
| `kit.ink_material()` | The ink, back-face culled (what the hull uses) |
| `kit.bands(base) -> (shade, base, light)` | The three band colours as hex, for matching a hand-made detail |
| `kit.line_colour(base, inkiness=0.4)` | The house colour for an interior line on `base` |
| `kit.mix(a, b, t)` | Blend two colours (names or hex) in sRGB |
| `kit.mesh_object(name, verts, faces)` | A mesh object from raw data, linked to the scene, normals made consistent |
| `kit.assign(obj, material)` | Give `obj` exactly this one material |
| `kit.shade_smooth(obj)` | Smooth-shade every face |
| `kit.subdivide(obj, levels=2)` | Add a Catmull-Clark Subdivision modifier |
| `kit.add_outline(obj, weight=1.0)` | The ink silhouette: a Solidify hull plus a Geometry Nodes push-back, sized at render time to `weight` x 2.6 CSS px. Call it **after** the material. The kit keeps the hull last in the modifier stack. |
| `kit.ink_stroke(points, *, weight=0.45, colour=None, taper=True, name=...)` | A drawn line: a round tube through world-space `points` (smoothed), `weight` x 2.6 CSS px wide, ink unless `colour` is given, thinning at both ends. Sink it about half into the surface. |
| `kit.render_sprite(target, asset_id, display_px, state=None, *, family, densities=(2,), elevation=0, azimuth=0, anchor="center", out_dir=None)` | Frame, light and render `target`, then write `<family>/<id>[_<state>]@<d>x.webp`. Returns `{"2": "sprites/pieces/<family>/<file>"}`. `build.py` calls it; a model file does not. |
| `kit.reset_scene()` | An empty scene with the kit's settings (`build.py` calls it before every asset and state) |

## Adding an asset

1. Find the largest scene-px size the piece is drawn at (`scenes/*.ts`, `game/Stage.tsx`) and multiply by 2.
   That is `size`.
2. Write its `build` function and add it to `ASSETS` in your family's model file.
3. Render it with a preview:
   `npm run art:pieces -- <family> --only <id> --preview /tmp/pieces`.
4. **Look at it** at its true size, on both backgrounds, beside the character. A large debug render does
   not count: line weights and hull behaviour change with size. Iterate until it sits next to the character
   sprites.
5. Render the whole family once more (this also clears stale files) and run
   `npm test -- game/pieceSprites`. It checks that every file exists, that each file's pixel size is the box
   times its density, the budgets, the precache globs, that no unlisted file ships, and the URLs.
6. Commit the model file, the WebP files and `game/piece-sprites/<family>.json` together.

## In the app

`game/pieceSprites.tsx` reads every manifest (`import.meta.glob`, eager). It provides:

- `pieceSprite(id, state?)` returns `{ url, w, h }`, or `undefined` for a piece not rendered yet or an unknown
  state, so the caller keeps its SVG. `url` is built on `import.meta.env.BASE_URL`, like the character frames.
- `SpriteImage`: an SVG `<image>` sized in scene units, `preserveAspectRatio="xMidYMid meet"`.
- `SpriteImg`: an HTML `<img alt="">` with its width and height set, `decoding="async"` and `draggable={false}`.

Both are `aria-hidden` and pointer-inert: no long-press "save image" menu on iOS, no drag ghost. The
accessible name and the 56 px target stay on the piece's own button.

## Offline and on the phone

- **Service worker:** `scripts/narration/workbox.ts` precaches `sprites/**/*.webp` with audio on or off, so
  every piece is cached at install. The built `dist/sw.js` lists
  `{url: "sprites/pieces/reef/shell@2x.webp", revision: ...}`, and `game/pieceSprites.test.tsx` asserts every
  listed sprite matches a precache glob.
- **Capacitor:** Vite copies `public/` into `dist/` and `cap sync` copies `dist/` into the iOS and Android
  apps (`webDir: "dist"`). Only narration audio is pruned per platform (`scripts/mobile/prune-native-audio.mjs`).
