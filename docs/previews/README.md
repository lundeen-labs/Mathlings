# Previews index

Every preview of Mathlings' look (lands, animals, play screens, water and physics) is listed here. **Rule:** whoever
makes a new preview adds an entry in the same commit, with the same fields. Previews are measured against the bar in
`docs/plans/2026-12-07-gpu-session-brief.md` §1 (land light, real shadows, water that really moves, chibi kept).

Status words: **current** (the latest of its kind), **baseline** (how the app looks today, kept for comparison),
**superseded** (replaced by a newer preview, kept for history), **planned** (in the GPU brief, not made yet).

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

## Planned (GPU session on GreenTablet, see the brief §4)

| Preview | What it will show | Status |
|---|---|---|
| `pixel-3d-vs-sprite.png` | Pixel's 3D model (turntable plus `idle_01` pose) next to his original sprite | planned |
| `pixel-on-waterfall.png` | Pixel relit by Word Waterfall, composited at his stage with his shadow | planned |
| `waterfall-layers.png` | Word Waterfall split into dry plate, depth and water mask | planned |
| `animals/<id>-vs-sprite.png` (66 more) | Each animal's 3D model next to its chibi reference | planned |
| `animals/<id>-in-<land>.png` | Each animal relit in its own land, with its shadow | planned |
| `lands/<id>-layers.png` (13 more) | Each painted land split into its layers | planned |
