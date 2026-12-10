# Local Child Profile

Device-local first-launch name onboarding and optional grown-up microphone greeting recorder. Zero accounts, zero cloud sync, and zero PII leave the device (COPPA compliant).

## Inventory

- `profile.ts`, `profile.test.ts` — Name sanitization, 20-character cap, and validation rules.
- `nameLines.ts` — Spoken greeting templates integrating the child's name locally.
- `NameView.tsx`, `NameView.test.tsx` — One-time grown-up name prompt UI.
- `NameRecorder.tsx`, `NameRecorder.test.tsx` — Optional grown-up local voice recording control with unit-tested mock microphone coverage.

## Progress Log

### 2026-12-10
- Added folder README and module inventory for `profile/`.
