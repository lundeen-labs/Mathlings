# GPU session brief: every animal and land rebuilt so nothing looks pasted on (pilot: Pixel and Word Waterfall)

For a Claude Code session running on Tyler's PC ("GreenTablet", Windows, NVIDIA GPU). It assumes no earlier
context. Written 2026-12-07 by the cloud session that built the 3D preview.

## 0. Direction changed (2026-12-07, later): 2D living lands, no 3D

Tyler: *"Don't worry about 3d at all right now just worry about knowing how to make an environment that moves while
ensuring the animals also interact with the environment."* He approved the 2D proof (`docs/previews/swap-spring-2d.html`,
*"Yeah OK good"*), then: *"But now we have to do this for all all the characters."*

So **§4.1 (3D models) and §4.2 (Blender relight) are paused**, and the Route A/B question is settled for now: the
painted lands stay, and each becomes a living 2D scene. The engine is `scripts/previews/living/` (template + builder)
on top of `scripts/previews/swap_spring_2d/` (water outline, flow map). `docs/previews/living-waterfall.html` runs six
animals in Word Waterfall at once, each moving and meeting the water by its own profile in
`scripts/previews/living/motion.json` (all 67 animals: gait, water, size, habit, splash reaction).

What this needs from the GPU, replacing §4.4's per-animal 3D work:

1. **Layers for the 13 other lands** (§4.3 steps, as done for the waterfall): `dry.webp`, `depth.webp` and an
   element mask. Not every land's moving element is water; mark what each painting actually has (water, snow, sand,
   cloud, bubbles, leaves) and put it in the mask, one channel per element, with a note in
   `scripts/layers/hand_edits.json`. Lands with no water still get dry plate and depth (depth is what hides an animal
   behind nearer scenery).
2. **Done without the GPU (2026-12-07): every animal is built in Blender on CPU.** Tyler: *"You don't need gwen image
   through comfy Ui There are other tools that you can use like blender"*, then *"Yes"* to building the 14 drawn
   animals the same way so every land matches. `scripts/blender/animals/` builds all 67 from soft blobs on rigid joints
   (`body.py` body plans, `specs.py` looks, `poses.py` the table below, `build.py` render, `pack.py` tiles), so every
   pose is the same model. Tiles: `art/animals/<id>/<pose>.webp` (264 px, one crop per animal: the ground row holds,
   so jumps lift) and `art/animals/sheets/<land>.webp`. The painted-frame plan below is kept for history only.

   ~~Interaction frames for all 67 animals, with no props.~~ (superseded) The drawn animals' frames mostly hold something (Pixel's
   branch, books, painted water), so they cannot walk through a land. Paint, with the existing pipeline
   (`scripts/sprites/cast.py`, `generate.py`, `pack.py`; chibi kept per §1), these poses for every animal, from its
   `idle_01` (or its `NATIVES` look) as reference, on a transparent background, feet on the ground line:

   | Pose | Frames | Notes |
   |---|---|---|
   | stand | 2 | weight shift; blink is a separate frame |
   | blink | 1 | |
   | move cycle | 4 | by `motion.json` `move`: hop (crouch, push, air, land), walk/waddle/scuttle/climb/inch (four steps), fly (four wingbeats), hover (two, looped), swim (four strokes, side view) |
   | land | 1 | squash on landing |
   | splashed | 1 | its `splash` reaction from `motion.json` (laughs, flutters up, hides in shell…) |
   | shake | 2 | shaking off water or snow, droplets not drawn (the engine adds them) |
   | look | 2 | head turned left, head turned right |
   | happy | 1 | |
   | in water | 1-2 | only for `water` = wade, swim, float, pad, dive: the pose it holds in water (float on back, paddle, riding its pad) |

   That is 15-17 frames each, about 1,100 frames for the 67. The 14 drawn animals already have some prop-free frames
   (listed by pose in `CAST` in `scripts/previews/living/build.py`), so they need only the missing poses; the 53
   undrawn need all of them. Pack them as today (`public/sprites/<id>/<pose>_NN.webp`, 264 px tiles); the builder
   reads them by pose name.
3. **Previews:** `docs/previews/animals/<id>-poses.webp` (all poses beside `idle_01`, to check the chibi is kept) and
   `docs/previews/lands/<id>-layers.png`, each with a README entry (§5).

Still not yet: wiring into the React app (`world/LandPainting.tsx`, `game/environment/LivingPainting.tsx`).

## 1. The bar (Tyler's words)

- *"The animals integration with the environments looks bad and there's obvious texture disconnect."*
- *"I want the water to actually flow, not have animation sprinkled over making a 2D picture look like it's moving."*
- *"I'm not wanting actual GTA graphics, I'm just wanting that type of meticulous designing and developing."*
- *"I also want a preview of every animal and land and for all of the previews to be documented."*
- *"We should still be keeping the chibi the chibi texture."*

**Rejected already** (`docs/previews/rejected/pixel-swap-spring-sprite-vs-3d.webp`, Tyler: *"these are both
bad"*): the 2D sprite with a CSS shadow, and an image-to-3D model relit and composited onto the painting. Do not
produce either again. A character made apart from the land and laid over a finished painting fails, however it is lit.

**Keep the chibi look.** Every animal stays a chibi: big head, big eyes, soft rounded shapes, short limbs, and the
same stylized, painted surfaces as its sprite (glossy, simple colour fields, a soft ink edge). The 3D rebuild and the
relighting change how the land's light falls on the animal, never its proportions or its surfaces. No realistic fur,
scales, pores, wet-eye detail or anatomy. If a model reads as a real animal instead of the sprite's character, it is
wrong, however good it looks.

Two tests for everything you make:
1. Is the animal lit by the land's own light, does it cast a shadow onto the land, and does it share the land's
   surface style?
2. Is the moving water a surface that really moves, not a painting being warped?
3. Put side by side with the animal's original chibi sprite (`public/sprites/<id>/idle_01.webp`, or for an undrawn
   native its look in `scripts/sprites/cast.py` `NATIVES`), is it plainly the same character with the same
   proportions? Every animal preview shows that comparison.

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
- This brief starts with a **pilot that serves both routes: Pixel and Word Waterfall** (§4.1-4.3). Then come every
  other animal and land, in the order of §4.4.
- **Correction:** Pixel's own place is **Seesaw River in the Jungle**; Swap Spring's guide is **Nell the Newt**.
  The pilot pairs Pixel with Word Waterfall only because the 3D preview did. In §4.2 stand him at Swap Spring as a
  lighting test; Nell gets her own pass in §4.4.
- **Baselines:** `docs/previews/baseline/` holds how every land looks today (`lands/<id>.webp`, `lands-sheet.webp`)
  and the 14 drawn animals' chibi reference (`animals-drawn.webp`). Index: `docs/previews/README.md`.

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

### 4.4 Every other animal and land, in this order

Start only after the pilot (§4.1-4.3) is committed and reported. Work land by land, in this order; inside a land,
host first, then the order listed. For each **animal**: the §4.1 steps (model, cleanup script
`scripts/blender/characters/<id>.py`, rig, actions, `public/models/<id>.glb` under 2 MB), then the §4.2 relight in
its own land at its own place's stage (`world/land-maps.json`), with previews
`docs/previews/animals/<id>-vs-sprite.png` and `docs/previews/animals/<id>-in-<land>.png`. An **undrawn** native
(no `public/sprites/<id>/`) has no sprite to start from: first paint its chibi frames with the existing pipeline
(`scripts/sprites/queue_natives.sh`, `ship_animal.sh`), then model it. For each **land**: the §4.3 steps
(`public/sprites/lands/<id>/dry.webp`, `depth.webp`, `water_mask.webp`; a land with no water still gets dry plate and
depth) with the preview `docs/previews/lands/<id>-layers.png`.

| # | Land (id) | Animals (place) |
|---|---|---|
| 1 | Word Waterfall (`waterfall`) | Nell the Newt (Swap Spring), Dash the Dipper (Rhyme Rocks), Kip the Kingfisher (Drum Ledge), Paddle the Platypus (Sound Pools), Sal the Salmon (Box Bridge), Ripple the River Otter (Slide Rapids) |
| 2 | Wonderlings Jungle (`jungle`, own journey map) | Pixel the Chameleon (Seesaw River; done in the pilot), Newton, Beaker the Monkey (Banana Grove), Rhythm the Frog (Lily Pond), Atlas the Gorilla (Tower Cliffs), Sage the Jaguar (Jaguar Rocks), Palette the Toucan (Toucan Treetops), Zen the Sloth (Hammock Hollow), Echo, Journey |
| 3 | Coral Reef (`reef`) | Shelly the Hermit Crab (Shell Beach), Otto the Sea Otter (Kelp Forest), Clementine the Clownfish (Coral Garden), Inky the Octopus (Octopus Cave) |
| 4 | Sky Isles (`sky`) | Bluebell the Bluebird (Cloud Meadow), Albert the Albatross (Kite Ridge), Hummy the Hummingbird (Balloon Port), Gus the Goose (Sundial Peak) |
| 5 | Sunny Desert (`desert`) | Cammie the Camel (Oasis), Rosie the Roadrunner (Cactus Garden), Finn the Fennec Fox (Dune Ridge), Tilly the Tortoise (Sunset Tent) |
| 6 | Snowy Mountains (`mountains`) | Gracie the Mountain Goat (Switchback Trail), Marty the Marmot (Pine Hollow), Luna the Snow Leopard (Snow Lodge), Yuki the Yak (Summit Market) |
| 7 | Sunny Savanna (`savanna`) | Mo the Meerkat (Acacia Shade), Gigi the Giraffe (Waterhole), Ziggy the Zebra (Termite Towers), Leo the Lion Cub (Baobab Bridge) |
| 8 | Polar Ice (`polar`) | Frost the Arctic Fox (Igloo Village), Poppy the Puffin (Puffin Cliffs), Bo the Polar Bear Cub (Aurora Pond), Bella the Beluga (Whale Bay) |
| 9 | Starlit Space (`space`) | Lumi the Luna Moth (Moon Garden), Orbit the Owl (Planet Parade), Nova the Bat (Comet Slide), Twinkle the Firefly (Star Bridge) |
| 10 | Alphabet Orchard (`orchard`) | Bea the Honeybee (Letter Garden), Nutmeg the Squirrel (Tile Workshop), Inchy the Inchworm (Word Ladder), Hazel the Hedgehog (Vowel Switch), Dabble the Duck (Digraph Docks) |
| 11 | Storybook Town (`town`) | Penny the Pigeon (Sight Word Stones), Roxie the Raccoon (Picture Match Market), Millie the Dormouse (Syllable Mill), Ollie the Opossum (Act-It-Out Stage), Mimi the Mockingbird (Echo Library) |
| 12 | Discovery Grove (`grove`) | Dottie the Ladybug (Needs Garden), Clover the Rabbit (Habitat Hills), Chip the Chipmunk (Seed Trail), Rory the Robin (Family Nest) |
| 13 | Tinker Canyon (`canyon`) | Bruno the Bighorn (Push Park), Sunny the Lizard (Warm Ledge), Ringo the Ringtail (Glow Cave), Tucker the Woodpecker (Drum Hollow), Patch the Pack Rat (Materials Market) |
| 14 | Rainy Wetlands (`wetlands`) | Hattie the Heron (Weather Tower), Moss the Turtle (Sun & Moon Hill), Zip the Dragonfly (Water Map Bay), Benny the Beaver (Washaway Banks) |

14 lands, 67 animals (the Jungle's 10 and 57 natives). 14 are drawn today (the Jungle's 10 and the reef's 4); the
other 53 show a name tag until painted. The order puts the waterfall first (it finishes the pilot's land), then the
two lands that already play, then the rest as listed in `story/lands.ts`.

**Still not yet:** wiring any of this into the React app (`world/LandPainting.tsx`,
`game/environment/LivingPainting.tsx`). That waits for Tyler's route decision (A or B).

## 5. Report and commit back

1. `git pull --no-rebase origin ccr-2277f031-evmsr4` before you start and again before you push.
2. Commit as you go, never leaving changes uncommitted (`CLAUDE.md`, "Commit rule").
   - If checks did not run, start the subject with `wip:` and list what ran.
   - If you touched code, run `npm run verify`.
3. **Every preview you make gets an entry in `docs/previews/README.md` in the same commit**: file or link, what it
   shows, how it was made (tools, model names, versions), date, status (current / baseline / superseded), and what
   still falls short against §1. Move a replaced preview to "superseded"; never delete its row.
4. `git push origin ccr-2277f031-evmsr4`.
5. Report to Tyler with:
   - the four preview images (`pixel-3d-vs-sprite`, `pixel-on-waterfall`, `waterfall-layers`, and a turntable
     GIF if made);
   - what was used (model names, versions, licences);
   - what fell short, measured against section 1.
