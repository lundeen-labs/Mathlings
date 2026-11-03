# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`; `ActivityOf<T>` is the union
  member for one type, which every per-family module (hints, corrections, diagnosers, stories, sentences) takes.
- `constants.ts` — mastery threshold, success band, BKT and SM-2 defaults.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).
