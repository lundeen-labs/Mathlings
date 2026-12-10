# mastery

Adaptive progression.

- `dag.ts`, `dag.test.ts` — K-2 skill graph, prerequisites, unlock and cycle checks.
- `bkt.ts`, `bkt.test.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts`, `select.test.ts` — next-item selection targeting ~80% predicted success.
- `facts.ts`, `facts.test.ts` — SM-2 / FSRS-lite spaced-repetition scheduler for fact fluency.
- `retention.ts`, `retention.test.ts` — forgetting/decay curves for spaced review resurfacing.
- `calibration.ts`, `calibration.test.ts` — online Elo item/student difficulty calibration.
- `evidence.ts`, `evidence.test.ts` — local learning-evidence helpers without PII.

Depends on: `core`.

## Progress Log

### 2026-12-10
- Synced `mastery/README.md` inventory (`retention.ts`, `calibration.ts`, `evidence.ts`, and all 7 co-located `.test.ts` files).
