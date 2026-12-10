# Game Environment & Live Scenery

Renders parallax land backdrops, interactive living scenes, and sprite-loop sunbeam cycles synchronized to the character animation clock.

## Inventory

- `biomes.ts`, `biomeShader.ts`, `biomes.test.ts` — 14-land biome climates, weather presets, particle physics, and WebGL2 shaders with live disturbance ripples and habitat anchors.
- `habitat.ts`, `useHabitatInteraction.ts`, `habitat.test.ts`, `useHabitatInteraction.test.ts` — 67-animal ecological locomotion/water model and bidirectional landscape-to-animal disturbance coordinator.
- `JungleBackdrop.tsx` — Parallax jungle background canvas and layer composition.
- `LivingPainting.tsx` — Interactive biome-aware animated painting backdrop renderer.
- `SpriteLoop.tsx` — Synchronized frame-loop sprite playback (`useLoopSrc`, `sequenceFrame`, `useSequenceFrame`) backed by `characters/registry.ts`.
- `parallax.ts` — Parallax depth/scroll helpers.
- `ui.tsx` — Environment UI overlays and scenery controls.
- `index.ts` — Public environment exports.
- `environment.test.tsx` — Component and loop tests.

## Tried, Superseded & Do-Not-Duplicate

- **Fire-and-Forget Scene Prefetch (Superseded 2026-12-10)**: `SpriteLoop.tsx` previously called `prefetch(...)` without returning its cleanup callback on unmount. Now returns the cancel handle from `useEffect` so switching scenes halts obsolete background decodes cleanly.

- **Hardcoded Single-Biome Jungle Shader (Superseded 2026-12-10)**: Replaced static sunbeam/pollen GLSL inside `LivingPainting.tsx` with data-driven `biomes.ts` + `biomeShader.ts` (14 biomes, caustics, aurora, rain/snow/petals/stardust/bubbles/mist, live ripples, and habitat anchors) paired with `habitat.ts` / `useHabitatInteraction.ts`.

## Progress Log

### 2026-12-10 (Biome Weather & Ecological Habitats)
- Added `biomes.ts`, `biomeShader.ts`, `habitat.ts`, `useHabitatInteraction.ts`, and tests (`biomes.test.ts`, `habitat.test.ts`), upgrading `LivingPainting.tsx` into a 14-biome interactive canvas coupled to resident cast animals.

### 2026-12-10
- Wired unmount cancellation in `SpriteLoop.tsx` (`return prefetch(...)`) to stop unmounted scenery loops from continuing idle image decodes.
