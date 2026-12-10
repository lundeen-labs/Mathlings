# Piece Sprite Manifests

Per-family JSON asset manifests loaded eagerly by `game/pieceSprites.tsx` and validated by `game/pieceSprites.test.tsx`. Maps logical piece identifiers to density-scaled WebP files under `public/sprites/pieces/`.

## Inventory

- `fx.json` — Effects piece sprites (such as `burst-bubble`) with CSS box dimensions, states, and 1x/2x WebP mappings.
- `jungle.json` — Jungle manipulative piece sprites (such as `bamboo`) with dimensions and density variants.
- `reef.json` — Coral Reef manipulative piece sprites (such as `bubble`) with dimensions and density variants.

## Progress Log

### 2026-12-10
- Added folder README and manifest inventory for `game/piece-sprites/`.
