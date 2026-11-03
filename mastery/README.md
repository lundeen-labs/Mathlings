# mastery

Adaptive progression.

- `dag.ts` — K-2 skill graph, prerequisites and the cycle check. Prerequisites order the curriculum; they never
  lock a skill (every area is open, always).
- `bkt.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts` — next-item selection targeting ~80% predicted success.
- `facts.ts` — SM-2 spaced-repetition scheduler for fact fluency.

Depends on: `core`.
