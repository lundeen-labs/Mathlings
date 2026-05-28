# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`.
- `constants.ts` — mastery threshold, success band, BKT and SM-2 defaults.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).
