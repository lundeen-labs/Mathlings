# Build, Asset & Standards Automation Scripts

Automation utilities for bundle budgeting, coding standards & SOLID verification, Git hook setup, Godot JSON export, sprite generation/packing, music/narration/SFX pipelines, layer extraction, mobile deployment, and preview pages.

## Inventory

- **Quality & Standards**: `check-bundle-budget.mjs`, `check-standards.mjs`, `check-standards.d.mts`, `check-standards.test.ts`, `check-commit-msg.mjs`, `check-commit-msg.d.mts`, `setup-hooks.mjs`, `setup-hooks.d.mts`
- **Cross-Engine Data Export**: `export-godot-data.ts`, `godot-data.ts`, `godot-data.test.ts`
- **Pipeline Subfolders**: `layers/`, `mobile/`, `music/`, `narration/`, `previews/`, `sfx/`, `sprites/`

## Progress Log

### 2026-12-10
- Added `scripts/README.md` plus `check-standards.mjs`, `check-commit-msg.mjs`, `setup-hooks.mjs`, and `check-standards.test.ts` for automated hook and CI enforcement.
