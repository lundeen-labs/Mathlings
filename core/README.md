# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`; `ActivityOf<T>` is the union
  member for one type, which every per-family module (hints, corrections, diagnosers, stories, sentences) takes.
  Each member carries an optional `variant` (its kind) and the optional payload fields the Wave 1a kinds read
  (`prefill`, `scatterSeed`, `interval`, `whole`, `supply`, `unknown`) and, since Wave 1b's F3, the ones its eight
  read: `addends` (Pond Reflection), `tens` (Another Way to Build), `objects` and `ask` (Which Is Heavier?), and on
  `compare_quantity` the spot cards `targetForm`, `scatterSeed` and `options` (`SpotForm`, `SpotOption`). An item
  without them plays as before. `Attempt.guided` marks a demonstrated attempt that evidence must skip, and
  `Attempt.strategy` (Wave 1b F4) is the first try's strategy tag, never a recording.
- `kind.ts` — the kind model. `VARIANTS` declares every variant word of a wave once, by the wave's foundation (no
  family package edits this file): Wave 1a's, then Wave 1b's eight appended per type (`separate`, `double`, `story`,
  `count_on`, `another_way`, `true_false`, `heavier`, `spots`), 30 kinds. `kindKey(a)` is `${type}:${variant}` or
  `${type}:default`, `KindKey` / `KindKeyOf<T>` / `ALL_KINDS` type and list them. `RANGE_BANDS` / `rangeBand(a)`
  (5, 10, 20, 100, 1000) measure the numbers an item asks for (Which Is Heavier? asks for none: its masses are
  hidden, so it is always band 5). `KIND_TIERS` / `tiersFor(a)` are the CPA tiers each kind's renderer draws
  (legacy compare: concrete only; scatter, spill, Nest Story, Count On From the Bigger, Which Is Heavier? and
  Jaguar Spots: concrete and pictorial, each with its reason; an unknown minuend "? − 3 = 5", and a Pond Reflection
  double past ten or written bigger first: abstract only), and `clampTier(a, level)` moves a requested level to
  the nearest tier the item has.
- `objects.ts` — what Which Is Heavier? weighs: `HEAVIER_OBJECTS` (eight named objects, each at one fixed whole
  mass 1 to 4, lightest first) and `HEAVIER_CONTAINERS` (basket, sack, box: closed, so only the seesaw tells).
- `constants.ts` — mastery threshold, success band, BKT and SM-2 defaults.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).
