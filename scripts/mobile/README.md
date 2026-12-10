# Mobile & Capacitor Tooling

Automation scripts for Capacitor native audio pruning, family-test preview builds, and mobile viewport fit verification.

## Inventory

- `prune-native-audio.mjs`, `prune-native-audio.d.mts`, `prune-native-audio.test.ts` — Prunes duplicate audio encodings per native OS (keeping Opus on Android and AAC/MP3 on iOS) with unit tests.
- `deploy-family.mjs` — Publishes family-test web builds installable on phones and tablets.
- `fit-check.mjs` — Rebuilds the app and runs automated no-scrolling viewport probes.

## Progress Log

### 2026-12-10
- Added folder README and tooling inventory for `scripts/mobile/`.
