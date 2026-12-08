# Blender animals

All 67 animals of the 14 lands, built and rendered in Blender, on the GPU when Cycles finds one (OptiX, then CUDA; else the CPU; no image model, nothing downloaded), as prop-free interaction-pose frames for the living land pages (Tyler, 2026-12-07: every land's animals in Blender, the 14 painted ones included).

| File | Job |
|---|---|
| `specs.py` | one data row per animal (body plan, colours, ears, snout, tail, wings, marks) and `LANDS` (land → animals) |
| `body.py` | builds a rig from a row: plans quad, upright, fish, bug, octopus, worm |
| `kit.py` | shared Blender helpers: metaball blobs, pivots, painted materials, lights, ink outline, camera, render |
| `poses.py` | the poses each animal needs, from `scripts/previews/living/motion.json` |
| `build.py` | renders every pose to `art/living/<id>/` (gitignored raw frames) |
| `pack.py` | crops one square box per animal (ground on one row), writes `art/animals/<id>/<pose>.webp` (264 px), `meta.json`, and one contact sheet per land in `art/animals/sheets/` |

```bash
blender -b --factory-startup -P scripts/blender/animals/build.py -- [--ids a,b] [--land reef] [--px 400] [--samples 64] [--poses stand_01]
python3 scripts/blender/animals/pack.py [--ids a,b]
```

**Add an animal:** a row in `specs.py`, its id in `LANDS`, a motion profile in `motion.json`; no code change.

**Measured (2026-12-08):** all 67 rendered at 400 px, 64 samples: 40 in one run, then 27 after a fix (insect wing marks skipped the body-relative converter). About 1 minute per animal; 15 MB of packed tiles. `art/animals/sheets/all-stand.webp` shows all 67 standing.

**Fixed (2026-12-08):** Bruno's curled horns now sweep outside his head (sized by head radius); Ziggy's stripes are on his head too (his body is mostly hidden behind his head); Nova's wings are 1.8x with a lower scallop (`wing_size`); Sal and Bella have longer, slimmer bodies (`body_scale`, any plan).

## App frames (2026-12-08)

The app plays each animal as 12 sequences (61 frames, `game/characters/sprites.ts` `SEQUENCE_FRAMES`) plus six lip-sync mouths. `poses.py` `app_poses` sets them on the same rig: idle breathing, blink, a head-tilt gesture, a wave (one arm or wing; a four-legged animal lifts a front paw), point, three celebrations (bounce, hop, jump and spin), an encouraging nod, a thinking tilt, a gentle sway, perk up. `mouth()` scales the open smile into Rhubarb's A to F; beaks and bills talk with a small nod.

    blender -t 1 -b --factory-startup -P scripts/blender/animals/build.py -- --ids bruno --set app   # art/app/<id>/ (gitignored)
    python3 scripts/blender/animals/pack.py --app --ids bruno   # public/sprites/<id>/ (67 WebP) + art/animals/sheets/app-<land>.webp

Then add the id to `DRAWN_NATIVES` in `game/characters/types.ts` (roster.test.ts checks folders and DRAWN agree). Measured: 67 frames in about 155 s per animal on 4 threads (about 10 min on one).

**Known gaps (by eye, 2026-12-08):** Sal's and Bella's tails sit behind the body at this camera angle; the three-quarter camera hides one eye; Pixel's curl tail and Beaker's lab coat barely show; walk cycles are subtle. Only Word Waterfall's six are on a living page so far.

Lessons: a metaball draws at about 57% of its radius, so `kit.blobs` scales it up; `matrix_world` is stale until `view_layer.update()`, so every parent inverse is set after one.

**Chibi look and GPU (2026-12-08):** `kit.gpu_device` renders on the RTX 5060 Ti (67 app frames in about 2 minutes, against about 10 on one CPU thread). Eyes sit forward in the face (set in by 0.3 of their radius, not 0.55, which buried their tops) with a dark outer eye, a brown-to-amber iris and two large sparkles; the ink line draws only the outer contour and open edges (inner silhouettes drew dashes where the head blobs overlap); a warm white sky at 0.4 and exposure -0.15 keep browns warm; `horns_curl` is a spiral beside the face. Likeness to the painted references (`E:\tmp\sprites-raw\<id>\base<N>.cut.png`) is still uneven per animal: Sal reads as a disc head-on, Hummy's needle beak is lost, Ziggy's stripes are faint.

**GPU-bound rendering (2026-12-08):** one Blender left the GPU 2-7% busy: each frame took about 1 s on the card, and the Freestyle ink line and scene update ran on one CPU core between frames. The ink is now an inverted hull (`kit.outline`): each body part gets a flipped twin pushed out by the line width, ink on its far side and see-through on its near side. The twin is visible to camera rays only, because a shell that casts shadows blacks out the part inside it. `render_parallel.ps1 -Ids a,b,... -Workers 8` runs several Blender processes and then packs. Measured: the GPU averages 83% with 8 workers, against 5% before.

**Likeness pass 1 (2026-12-08):** the app camera stands 34 degrees off the front (16 hid every tail and wing behind the body) and fish 50 degrees (head-on they read as a disc); `ANIMAL_AZIMUTH` overrides it for tests. Bird wings default to the body colour a quarter darker and stand proud of the body. Fish tail fins are solid ellipsoids rooted at the body's real back edge: as metaballs they were thinner than the mesher's cells and vanished, and their root sat inside the body. Still to fix: fish faces turn sideways, Bella's head and body read as two lumps, body colours paler than the paintings.

