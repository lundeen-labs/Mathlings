# Sound Effects Generation & Parity Tools

Generates calibrated runtime SFX sting/trim tables (`audio/sfx/stings.ts`, `levels.ts`), previews WAV renders via `ffmpeg` loudness checks, and verifies sample-accurate parity inside headless Chromium.

## Inventory

- `make-stings.ts` — Rebuilds deterministic animal stings and gain trims into `audio/sfx/`.
- `preview.ts` — Renders WAV files per land and measures EBU R128 loudness (`npm run sfx:preview`).
- `parity.ts` — Playwright runner verifying offline Web Audio output matches the pure reference renderer.
- `parityPage.ts` — Browser-side harness bundled for Playwright SFX parity execution.

## Progress Log

### 2026-12-10
- Added folder README and tooling inventory for `scripts/sfx/`.
