# Godot Headless Core & Mastery Logic

Pure `RefCounted` GDScript classes mirroring TypeScript skill graphs, BKT mastery, content parsing, and guide prompts.

## Inventory

- `content.gd`, `content.gd.uid` — Curriculum item loader and accessors (`godot/data/story.json`).
- `mastery.gd`, `mastery.gd.uid` — Bayesian Knowledge Tracing and anti-repeat item selection.
- `skills.gd`, `skills.gd.uid` — K-2 skill DAG, prerequisites, and region lock derivation.
- `story.gd`, `story.gd.uid` — Companion guide prompts, process praise, answer keys, and hints.

## Progress Log

### 2026-12-10
- Added `godot/scripts/core/README.md`.
