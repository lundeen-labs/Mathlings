# Previews index

Every preview of Mathlings' look (lands, animals, play screens, water and physics) is listed here. **Rule:** whoever
makes a new preview adds an entry in the same commit, with the same fields. Previews are measured against the bar in
`docs/plans/2026-12-07-gpu-session-brief.md` §1 (land light, real shadows, water that really moves, chibi kept).

Status words: **current** (the latest of its kind), **baseline** (how the app looks today, kept for comparison),
**superseded** (replaced by a newer preview, kept for history), **rejected** (Tyler turned it down; kept so it isn't repeated), **planned** (in the GPU brief, not made yet).

## Baselines: the app as it is today

| Preview | What it shows | How it was made | Date | Status | What falls short |
|---|---|---|---|---|---|
| `baseline/lands/<id>.webp` (14 files) and `baseline/lands-sheet.webp` | Every land's page at 1180×820: the Jungle journey map and the 13 painted lands (reef, sky, desert, mountains, savanna, polar, space, waterfall, orchard, town, grove, canyon, wetlands) | The app (`npm run dev` build) in Playwright 1.58.1 Chromium, a throwaway spec, WebP q78 with Pillow | 2026-12-07 | baseline | Paintings are still images with effects laid over them; the 53 undrawn natives show a letter name tag instead of a figure; drawn animals are flat sprites not lit by the land. |
| `baseline/animals-drawn.webp` | The 14 drawn animals' `idle_01` frames: the Jungle's 10 and the reef's 4 (Shelly, Otto, Clementine, Inky). This is the chibi reference every new animal preview is compared with. | Pillow contact sheet from `public/sprites/<id>/` | 2026-12-07 | baseline | Each sprite is lit the same way whatever land it stands in. |

## Play screens

| Preview | What it shows | How it was made | Date | Status | What falls short |
|---|---|---|---|---|---|
| `bigger-bunch/*.webp` (6 files) | Bigger Bunch after the "no guides on the play screen" fix, on a tablet (1180×820), a sideways phone (844×390) and an upright phone (390×664): the ask, then bunch B tapped | Playwright 1.58.1 Chromium against the app, WebP q80 | 2026-12-07 | current | None against the fix's own bar (nothing covers the board, no guide, B answers). Not a land-art preview. |

## Living lands and water

| Preview | What it shows | How it was made | Date | Status | What falls short |
|---|---|---|---|---|---|
| `swap-spring-3d.html`, also https://claude.ai/artifact/Y4RRqNz2JLRBVUi947xceA | Word Waterfall's Swap Spring as a real-time 3D scene: a GPU shallow-water simulation (virtual pipes, 256×256) feeding pools, falls and a river; one sun, one wind field moving grass, ferns, fronds, vines, leaves and mist; Pixel built from primitives under the same light, with a contact shadow. Tap splashes, gust button. | three.js 0.160.0, hand-written GLSL, no models or textures; checked in Playwright with SwiftShader | 2026-12-07 | current | Pixel is a rough procedural stand-in, not his real chibi design (no TRELLIS/Blender model yet); Swap Spring's guide is actually Nell the Newt; terrain is procedural, not the painted land. |
| Land Physics glass mockup, https://claude.ai/artifact/WqxZxehkw6MQXMx3ihK887 | Early look at layered water and wind over a painting | HTML canvas | 2026-12-07 | superseded | Effects sprinkled over a flat painting: the thing Tyler rejected. |
| Living Word Waterfall v1, https://claude.ai/artifact/BA8Z3NSopPGz19uE6EM4qk | The waterfall painting warped to look like moving water | 2D painting warp | 2026-12-07 | superseded | "Animation sprinkled over a 2D picture" (Tyler). |
| `waterfall-layers.png` | Word Waterfall split into Route B layers, six panels: the painting; the dry plate (`public/sprites/lands/waterfall/dry.webp`); its depth (`depth.webp`, near = white); the water mask (`water_mask.webp`: R = pools and river, G = falls; drawn here blue and orange); the mask over the painting; dry plate and depth stacked | `scripts/layers/`: dry plate from Qwen-Image-Edit 2511 Lightning (fp8, 4 steps, local ComfyUI) at 1376×768, 8 candidates over two prompts, candidate 4 chosen (natural rock where the falls were, least change on grass/path/drum); the painting's own pixels kept everywhere outside the water mask (grown 8 px, 6 px feather), so only the water changes. Mask: Lab difference > 14 AND a water colour in the painting, cleaned, holes filled, sky boxes excluded by hand (`hand_edits.json`); falls = pale, vertically streaked water hanging in a run of 12+ px. Depth: Depth Anything V2 Large (transformers 5.13, GPU), 16-bit copy in `E:\tmp\layers\waterfall\depth16.png` | 2026-12-07 | current | Faint spray left at the top-left fall's lip and the slide keeps its water (the edit model kept it too); the rock where the falls were is newly painted by the edit model, not rock that was hidden; depth is relative (no metric scale) and the mid-ground reads flat; Depth Anything V2 **Large is CC-BY-NC-4.0** (non-commercial): switch to Small (Apache-2.0) before shipping commercially. Not wired into the app (waits for the A/B route decision). |

## 3D characters

| Preview | What it shows | How it was made | Date | Status | What falls short |
|---|---|---|---|---|---|
| `pixel-3d-vs-sprite.png` | Pixel's rigged 3D model (`public/models/pixel.glb`, `art/blender/pixel.blend`) at idle frame 0 beside his sprite `idle_01`, plus an 8-view turntable | Built by script, not by image-to-3D: `scripts/blender/characters/pixel.py` (Blender 4.5.17 LTS, Cycles on the GPU) melts metaball blobs and a spiral-curve tail into one skin (voxel remesh 8 mm, smoothed, mirrored, decimated), bakes teal #1FA58A with belly, speckles and blush into 1024 colour + roughness (Principled BSDF, subsurface 0.1, coat 0.5), adds separate eyeballs, irises, highlights, lids and mouth; 37-bone rig (root, spine ×3, head, jaw, casque, eyes with aim targets, lids, 4 legs × 3, tail ×12), bone-heat weights computed at 10× scale; actions idle (4 s loop), blink, look, cheer, curl. GLB: Y-up, no Draco, WebP textures, 800 KB, 14,374 triangles for the whole figure. Sheet: `compare_sheet.py` (Pillow) | 2026-12-07 | current | Shaped by hand from the sprite, not by TRELLIS (its install was refused in this session, see the report), so proportions are approximate: casque taller and narrower than the sprite's crest, eyes lack the sprite's white ring and teal iris rim, no toes or claws, speckles uniform rather than graded; no ink edge in these neutral-light renders (the land relight adds it); the sprite perches on a branch, the model stands on the ground. |
| `pixel-on-waterfall.png` | Pixel relit for Word Waterfall at Swap Spring: the whole painting with him on his stage (1390, 320); 2x close-ups of today's 2D sprite with the app's CSS ellipse shadow beside the relit 3D model with its cast shadow; the ten files of `public/sprites/pixel-waterfall/` (idle_01..04, blink_01, celebrate1_01..04, shadow) | `scripts/blender/characters/relight.py` opens `art/blender/pixel.blend` in Blender 4.5.17 and lights it with the land's rig from `land_lights.json` (`land_light.py`): warm key from the upper left with real shadows, cool fill from the right, green bounce from below, the painting's median colour around the stage as ambient, a shadow-catcher ground; Cycles on the GPU, 1056 px, 96 samples, denoised. `scripts/sprites/pack_relit.py` anchors every frame with pack.py's own `anchor`/`place` from idle_01 (80% of 264 px, feet at 93%), adds a 2 px ink edge, writes WebP q88, and composites at the stage in a 150 px guide box (9% of the width, bottom-centre on the stage, as `world/LandPainting.tsx` does) | 2026-12-07 | current | The cast shadow lands on a flat ground plane while the rock under him is domed, so it trails off a little to the right; the model is darker and greener than the 2D sprite (its #1FA58A base under a green bounce) and carries every shortfall of `pixel-3d-vs-sprite.png`; the water does not move in a still (motion is the 4.3 layers' job); nothing wired into the app. |
## Rejected

| Preview | What it shows | How it was made | Date | Status | What falls short |
|---|---|---|---|---|---|
| `rejected/pixel-swap-spring-sprite-vs-3d.webp` | Pixel at Swap Spring two ways: left, today's 2D sprite with a CSS shadow; right, a 3D model relit by the land with a cast shadow | Left: the app's sprite over the painting. Right: an image-to-3D model rendered and composited onto the painting | 2026-12-07 | rejected ("these are both bad", Tyler) | Left: thick black sticker outline, its own flat light, and a branch that exists nowhere in the scene, so he floats. Right: the chibi is lost (small dull eyes, no smile, sparkly plastic skin), a heavy outline, and he still stands on the painting rather than in it. Both are a character made separately and pasted over a finished painting: the light, brushwork and contact never come from the same source. |

## Planned (GPU session on GreenTablet, see the brief §4)

| Preview | What it will show | Status |
|---|---|---|
| `pixel-3d-vs-sprite.png` | Pixel's 3D model (turntable plus `idle_01` pose) next to his original sprite | made 2026-12-07 (see 3D characters) |
| `pixel-on-waterfall.png` | Pixel relit by Word Waterfall, composited at his stage with his shadow | made 2026-12-07 (see 3D characters) |
| `waterfall-layers.png` | Word Waterfall split into dry plate, depth and water mask | made 2026-12-07 (see Living lands and water) |
| `animals/<id>-vs-sprite.png` (66 more) | Each animal's 3D model next to its chibi reference | planned |
| `animals/<id>-in-<land>.png` | Each animal relit in its own land, with its shadow | planned |
| `lands/<id>-layers.png` (13 more) | Each painted land split into its layers | planned |
