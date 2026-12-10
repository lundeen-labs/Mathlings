# Godot Exported Curriculum Data

JSON snapshots flattened directly from the TypeScript curriculum and skill graph via `npm run godot:data` (`scripts/export-godot-data.ts`) so the Godot build shares identical content without manual duplication.

## Inventory

- `skills.json` — Exported skill DAG nodes, labels, and prerequisites.
- `story.json` — Exported activity items validated against the TypeScript schema.

## Progress Log

### 2026-12-10
- Added `godot/data/README.md`.
