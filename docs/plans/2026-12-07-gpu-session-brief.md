# GPU session brief: Pixel and Word Waterfall, rebuilt so nothing looks pasted on

For a Claude Code session running on Tyler's PC ("GreenTablet", Windows, NVIDIA GPU). It assumes no earlier
context. Written 2026-12-07 by the cloud session that built the 3D preview.

## 1. The bar (Tyler's words)

- *"The animals integration with the environments looks bad and there's obvious texture disconnect."*
- *"I want the water to actually flow, not have animation sprinkled over making a 2D picture look like it's moving."*
- *"I'm not wanting actual GTA graphics, I'm just wanting that type of meticulous designing and developing."*

Two tests for everything you make:
1. Is the animal lit by the land's own light, does it cast a shadow onto the land, and does it share the land's
   surface style?
2. Is the moving water a surface that really moves, not a painting being warped?

## 2. Where things stand

- **Repo:** `lundeen-labs/mathlings`, branch `ccr-2277f031-evmsr4` (head `c502620` or later). On this PC the
  checkout is `E:\source\repos\Apps\Mathlings`. Read `CLAUDE.md` first, especially its last section, the commit rule.
- **Live 3D preview:** `docs/previews/swap-spring-3d.html`. Open it in Chrome on this PC. It is three.js 0.160.0 with:
  - a GPU shallow-water simulation (virtual pipes on a 256×256 grid);
  - one sun and one wind;
  - Pixel built procedurally from spheres and tubes.
- The water and wind work. **Pixel is the weak part.** He is a rough procedural rebuild, not his real design.
- **Open decision (Tyler has not chosen yet):**
  - Route A, 3D: every land becomes a real-time 3D world like the preview.
  - Route B, 2.5D: keep the painted lands, but split each painting into a dry plate, a depth map and a separate
    water layer, and re-render the animals in each land's light.
- This brief covers a **pilot that serves both routes: Pixel and Word Waterfall only.** Do not scale to other
  lands or animals until Tyler picks a route after seeing the pilot.

## 3. Setup (check each; install what is missing)

| Tool | Version | Check | Notes |
|---|---|---|---|
| Node | 22 | `node -v` | npm 10 for lockfile changes (npm 11 lockfiles break `npm ci` in CI) |
| Repo deps | — | `npm ci` | |
| Blender | 4.2 LTS or newer (4.0+ works) | `& "C:\Program Files\Blender Foundation\Blender 4.x\blender.exe" --version` | Use Cycles with OptiX on the GPU. No paid add-ons. Built-in glTF exporter (`io_scene_gltf2`, on by default). Rigify optional. |
| Pillow in Blender's Python | — | `scripts/blender/post.py` falls back to system Python if missing | already used by `scripts/blender/build.py` |
| ComfyUI | running at `127.0.0.1:8188` | open the URL | Already holds Qwen-Image 2512 and Qwen-Image-Edit Lightning (see `docs/product/land-art-pipeline.md`). Add `comfyui_controlnet_aux` through ComfyUI Manager for **Depth Anything V2**. |
| Image-to-3D | TRELLIS (MIT licence), preferred | its own venv, e.g. `E:\tools\trellis-venv` | Turns Pixel's sprite into a textured mesh as a starting point. Hunyuan3D-2 is the fallback; read its licence first and note it in the report. |

**Rules:**
- No Adobe tools (Tyler, 2026-12-07: "Adobe is limited so stop using Adobe"). All rendering and image editing is local: Blender, ComfyUI, TRELLIS.
- GPU jobs run one at a time. If `scripts/sprites/queue_natives.sh` or a narration render is running, stop it
  first, by process command line (see `docs/product/land-art-pipeline.md`, "Running jobs").
- Raw renders stay in `E:\tmp\...`. Commit only shipped files.
- No single file over 25 MB in git. The repo has no Git LFS.

## 4. Work, in order

### 4.1 Pixel as a real 3D character

**Source design:**
- `public/sprites/pixel/*.webp`: 264×264 frames (`idle_01..04`, `blink_01`, `celebrate1_01..04`, `attention_*`, ...).
- `idle_01` is the canonical look:
  - teal-green glossy skin with a lighter belly;
  - big turret eyes with dark navy irises and two white highlights each;
  - a small casque curling back;
  - a wide open smile with a pink tongue, and pink blush cheeks;
  - tiny dorsal spikes;
  - a tail curled into a tight spiral.

**Steps:**
1. **Generate a base mesh** from `idle_01` with TRELLIS. Save the candidates to `E:\tmp\pixel3d\`.
2. **Clean up in Blender**, driven by a Python script you write and commit as `scripts/blender/characters/pixel.py`
   so the step can be rerun:
   - remesh or retopologise to under 15k triangles;
   - make it symmetric;
   - separate meshes for the eyeballs, irises and eyelids, so each eye turns on its own.
3. **Materials:** Principled BSDF. Skin uses subsurface 0.1 and coat about 0.5, with the belly and spots from a
   painted texture (1024² base colour plus roughness). Bake to textures; no procedural nodes in the export.
4. **Rig:**
   - root, spine (3), head, jaw;
   - left eye and right eye, each with its own aim;
   - left and right eyelid;
   - tail chain of 12 bones;
   - four legs (2 bones each, plus a foot);
   - casque.
5. **Actions:** `idle` (4 s loop, breathing), `blink`, `look`, `cheer` (hop plus a mouth opening), `curl` (tail
   tightens and loosens). Colour change happens in the app, so leave the base colour neutral teal (sRGB about
   `#1fa58a`).
6. **Export** `public/models/pixel.glb`: glTF binary, Y-up, Draco off, textures 1024 at most, **under 2 MB**.
   Commit `art/blender/pixel.blend` only if it is under 25 MB; otherwise leave it at `E:\art\pixel.blend` and
   say so in the report.
7. **Check it against the design:** render a turntable plus the `idle_01` pose, side by side with the original
   sprite, to `docs/previews/pixel-3d-vs-sprite.png`. If he no longer reads as Pixel (eye size, smile, tail
   spiral), fix him before going on.

### 4.2 Pixel lit by Word Waterfall (both routes need this)

Render Pixel standing on the Swap Spring rock under the land's light:
- **Key light:** warm sun from the upper left, matching `public/sprites/lands/waterfall/map.webp`.
- **Sky fill:** cool.
- **Bounce:** green from below, off the moss.
- **Shadows:** a contact shadow and a cast shadow onto the rock.
- **Look:** a 1-2 px ink outline (Freestyle or an inverted-hull outline), so he sits in the painted style for
  Route B.

Outputs:
- `public/sprites/pixel-waterfall/idle_01..04.webp`, `blink_01.webp`, `celebrate1_01..04.webp`: same 264×264
  frames and anchor as `public/sprites/pixel/`.
- A separate `shadow.webp`: the shadow pass alone, for compositing onto the painting.
- A preview of the frames composited on the painting at Swap Spring's stage (x 1390, y 320 in the
  1664×928 painting, `world/land-maps.json`) to `docs/previews/pixel-on-waterfall.png`.

### 4.3 Word Waterfall split into layers (Route B)

1. **Dry plate.**
   - Source: the full-resolution painting `E:\tmp\sprites-raw\world\land_waterfall_12.raw.png`, or
     `public/sprites/lands/waterfall/map.webp` if the raw file is gone.
   - Tool: Qwen-Image-Edit, prompt along the lines of "the same scene with all water removed: dry rock pool
     basins, wet dark stone riverbed, dry falls ledges, same art style, same lighting".
   - Make 4 candidates and pick the one that changes nothing but the water.
   - Output: `public/sprites/lands/waterfall/dry.webp`.
2. **Depth.** Depth Anything V2 (Large) on the dry plate, 16-bit, normalised with near = white. Output:
   `public/sprites/lands/waterfall/depth.webp`, plus `depth16.png` in `E:\tmp`.
3. **Water mask.**
   - Where water should be: the difference between the painting and the dry plate, thresholded and cleaned by hand.
   - The existing red channel of `mask_map.webp` is a starting guess.
   - Encoding: red = pools and river, green = falls.
   - Output: `public/sprites/lands/waterfall/water_mask.webp`.
4. **Check:** the three layers stacked over the painting, as `docs/previews/waterfall-layers.png`.

### 4.4 Do not do yet

- Other lands and other animals.
- Wiring any of this into the React app (`world/LandPainting.tsx`, `game/environment/LivingPainting.tsx`).

Both wait for Tyler's route decision.

## 5. Report and commit back

1. `git pull --no-rebase origin ccr-2277f031-evmsr4` before you start and again before you push.
2. Commit as you go, never leaving changes uncommitted (`CLAUDE.md`, "Commit rule").
   - If checks did not run, start the subject with `wip:` and list what ran.
   - If you touched code, run `npm run verify`.
3. `git push origin ccr-2277f031-evmsr4`.
4. Report to Tyler with:
   - the four preview images (`pixel-3d-vs-sprite`, `pixel-on-waterfall`, `waterfall-layers`, and a turntable
     GIF if made);
   - what was used (model names, versions, licences);
   - what fell short, measured against section 1.
