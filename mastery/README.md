# mastery

Adaptive progression.

- `dag.ts` — K-2 skill graph, prerequisites and the cycle check. Prerequisites order the curriculum; they never
  lock a skill (every area is open, always). Each `SkillNode` carries its Common Core `domain`, its `grade`
  (`PK`, `K`, `1`, `2`, `3`; the `Grade` type is shared with `story/skills.ts`), its `standards` and its
  child-facing `topic` (the word on its Mathling's card). Seventeen skills: the first eight plus the nine of
  Wave 1a, with the contract's interim edges (no `fluency.count_on` until Wave 1b; see the comment above
  `SKILL_DAG` and `docs/curriculum/delivery/wave-0-1a.md` §3 F0.5).
- `readiness.ts` — `readiness(skill, mastery)`, the product of the prerequisites' P(known) (an unseen one at the
  BKT prior, 0.2; a root is 1), and `isReady` at `READY_THRESHOLD` (0.6). It orders what is taught next and
  never locks anything.
- `bkt.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts` — next-item selection targeting ~80% predicted success.
- `facts.ts` — SM-2 spaced-repetition scheduler for fact fluency.

Depends on: `core` (and the `Grade` type from `story/types.ts`, type-only).
