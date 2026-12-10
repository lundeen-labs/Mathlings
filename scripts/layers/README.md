# Land Layer Decomposition Scripts

Offline GPU pipeline decomposing static land paintings into dry plates, water masks, and depth maps for animated water and parallax previews.

## Inventory

- `layers_common.py` — Shared helpers for plate loading, cropping, and color-space ops.
- `dry_plate.py` — Generates dry plates with water removed via local ComfyUI image editing.
- `compose_dry.py` — Composites edited dry water regions back into original paintings outside masks.
- `water_mask.py` — Extracts water and waterfall masks from Lab delta and manual exclusions.
- `hand_edits.json` — Manual mask cleanup boxes per land.
- `depth.py` — Generates depth maps via Depth Anything V2.
- `preview.py` — Renders visual inspection sheets across painting, dry plate, mask, and depth.

## Progress Log

### 2026-12-10
- Added folder README and layer pipeline inventory for `scripts/layers/`.
