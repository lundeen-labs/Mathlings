# ComfyUI 2D Sprite Pipeline

Active local ComfyUI character animation, world map extension, extended gesture library, alignment, and WebP packing pipeline outputting shippable frames to `public/sprites/`.

## Inventory

- **Specs & Prompts**: `cast.py` (core animal definitions and prompt templates), `cast_extras.py` (extended variant sequences).
- **Generation & Extension**: `generate.py` (drives local ComfyUI workflow), `extend.py` (extends wide/portrait world maps beyond viewport bleed).
- **Packing & QC Sheets**: `pack.py` (foot/center registration, breathing stretch frames, WebP export), `pack_extras.py` (extended library manifests), `land_sheet.py` (per-land visual QC contact sheets).
- **Runner Scripts**: `queue_natives.sh`, `repack.ps1`, `reroll.ps1`, `ship_animal.sh`, `ship_extras.ps1`, `ship_natives.ps1`.

## Progress Log

### 2026-12-10
- Added folder README and complete active ComfyUI sprite pipeline inventory for `scripts/sprites/`.
