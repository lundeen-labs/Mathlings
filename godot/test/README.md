# Godot GUT Unit & Parity Tests

GUT (`GutTest`) automated test suite verifying core BKT logic, every manipulative board, screen flow, and parity against exported web JSON data.

## Inventory

- `test_core.gd`, `test_core.gd.uid` — Skill graph, BKT updates, selection, and mastery gating tests.
- `test_boards.gd`, `test_boards.gd.uid` — Tap/drag/snap and board answer parity tests.
- `test_parity.gd`, `test_parity.gd.uid` — Verifies `godot/data/*.json` parity with TypeScript exports.
- `test_screens.gd`, `test_screens.gd.uid` — Activity flow, hint display, Pip reaction, and UI contract tests.

## Progress Log

### 2026-12-10
- Added `godot/test/README.md`.
