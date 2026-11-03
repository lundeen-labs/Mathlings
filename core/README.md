# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`; `ActivityOf<T>` is the union
  member for one type, which every per-family module (hints, corrections, diagnosers, stories, sentences) takes.
  Each member carries an optional `variant` (its kind) and the optional payload fields the Wave 1a kinds read
  (`prefill`, `scatterSeed`, `interval`, `whole`, `supply`, `unknown`); an item without them plays as before.
  `Attempt.guided` marks a demonstrated attempt that evidence must skip.
- `kind.ts` — the kind model. `VARIANTS` declares every variant word of Wave 1a once (no family package edits this
  file); `kindKey(a)` is `${type}:${variant}` or `${type}:default`, `KindKey` / `KindKeyOf<T>` / `ALL_KINDS` type
  and list them. `RANGE_BANDS` / `rangeBand(a)` (5, 10, 20, 100, 1000) measure the numbers an item asks for.
  `KIND_TIERS` / `tiersFor(a)` are the CPA tiers each kind's renderer draws (legacy compare: concrete only; scatter
  and spill: concrete and pictorial; an unknown minuend "? − 3 = 5": abstract only), and `clampTier(a, level)`
  moves a requested level to the nearest tier the item has.
- `constants.ts` — mastery threshold, success band, BKT and SM-2 defaults.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).
