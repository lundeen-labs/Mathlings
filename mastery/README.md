# mastery

Adaptive progression.

- `dag.ts` — K-2 skill graph, prerequisites, unlock and cycle checks.
- `bkt.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts` — next-item selection targeting ~80% predicted success (BKT blended with Elo).
  Candidates within `SELECT_TIE_EPS` of the best tie and are drawn uniformly (`rand` injectable),
  so same-skill items share practice instead of the first two in pool order alternating.
- `calibration.ts` — online Elo (per-item difficulty + learner ability), replayed from the attempts
  trace. `calibrationKey` collapses endless ids to `<kind>:t<tier>` buckets.
- `ladder.ts` — **endless ladder**: a Kaernbach weighted up-down staircase per activity kind
  (+0.25 per first-try success, −1 per miss → settles at p = 0.8), `replayLadders` from the
  attempts trace (no extra store), the monotone level counter (`levelProgress`, one level per 5
  items, every 5th a challenge level) and the warm-up/challenge `pacingOffset` sawtooth.
- `retention.ts` — forgetting model → spaced review of mastered skills.
- `facts.ts` — DSR/FSRS-lite spaced-repetition scheduler for fact fluency.

Depends on: `core`.
