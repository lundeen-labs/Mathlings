# Living World Previews

Builds standalone interactive preview pages (`docs/previews/living-<land>.html`) placing each land's animals on its painted background with water flow, foliage masks, and idle/locomotion cycles.

## Inventory

- `build.py` — Assembles per-land HTML pages from landscape paintings, motion/water grids, `game/characters/land-cast.json`, and draft sprite sheets under `art/animals/`.
- `landsrc.py` — Shared loader for land layers, masks, and stage coordinates.
- `lands.json` — Per-land canvas parameters and water horizon metadata.
- `motion.json` — Per-animal movement gaits, water interactions, and sizing.
- `template.html` — Shared HTML viewer template.

## Tried, Superseded & Do-Not-Duplicate

- **`exec` Parsing of `scripts/blender/animals/specs.py` (Superseded 2026-12-09)**: Replaced dynamic `exec` extraction from retired Blender scripts in `land_animals()` with `json.load` on `game/characters/land-cast.json`.

## Progress Log

### 2026-12-09
- Replaced `land_animals()` `specs.py` `exec` loader with `game/characters/land-cast.json` when retiring the Blender pipeline.
