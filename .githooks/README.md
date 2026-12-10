# Versioned Git Hooks

Client-side Git hooks enforcing coding standards, SOLID domain boundaries, folder README inventories, Biome accessibility/code-quality rules, TypeScript strictness, Conventional Commits, dead-code hygiene, and bundle budgets. Enabled locally via `npm run hooks:install` (`git config core.hooksPath .githooks`).

## Inventory

- `pre-commit` — Runs `scripts/check-standards.mjs`, Biome lint on staged code/config files, and `npm run typecheck`.
- `commit-msg` — Runs `scripts/check-commit-msg.mjs` to enforce Conventional Commits headlines.
- `pre-push` — Runs `typecheck`, `lint`, `knip`, `standards`, `build`, and `budget` before pushing to remote.

## Tried, Superseded & Do-Not-Duplicate

- **Untracked `.git/hooks/` Defaults (Superseded 2026-12-10)**: Replaced local untracked hook setup with tracked `.githooks/` wired via `core.hooksPath` (`scripts/setup-hooks.mjs` + `prepare`). Do not add Husky when native `core.hooksPath` enforces hooks cleanly with zero extra dependency overhead.

## Progress Log

### 2026-12-10
- Added version-controlled `pre-commit`, `commit-msg`, and `pre-push` hooks under `.githooks/` and wired `prepare` / `hooks:install`.
