# GitHub Actions Workflows

Continuous integration pipelines executing on pushes and pull requests.

## Inventory

- `ci.yml` — Runs `verify` (`typecheck`, `test`, `lint`, `knip`, `standards`, `build`, `budget`), Playwright `e2e` (accessibility, privacy, visual baselines), and `lighthouse` CI checks.
- `godot.yml` — Headless Godot 4.7 GUT test and multi-platform export workflow.

## Progress Log

### 2026-12-10
- Updated `ci.yml` with the `npm run standards` check and created `.github/workflows/README.md`.
