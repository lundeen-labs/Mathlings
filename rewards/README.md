# rewards/

The thin reward layer: collectible **Mathlings** (creatures), each bound 1:1 to a skill in the
mastery DAG. A Mathling is earned **when its skill is mastered** — the reward is contingent on
genuine progress, never random. This is deliberately the *only* persistent reward and acts as a
currency sink (spec §12), with **no timers, streaks, leaderboards, or variable-ratio mechanics**,
to avoid the overjustification effect (extrinsic rewards collapsing intrinsic interest, more severe
in children).

## Contents

- **`catalog.ts`** — `MATHLINGS` (one per skill node; the 4 gateway skills yield rarer "guardian"
  Mathlings) and `REGIONS` (world-map clusters ≈ skill clusters). `mathlingForSkill(skill)` looks up
  the creature bound to a skill. The catalog's `gateway` flags mirror the DAG's gateway nodes (a test
  asserts this so the two can't drift).
- **`award.ts`** — pure, deterministic award logic over `MasteryState`:
  - `earnedMathlings(mastery)` — every Mathling whose skill has BKT `P(known) ≥ MASTERY_THRESHOLD`.
  - `newlyEarned(mastery, owned)` — earned minus already-collected; what to surface + persist after a
    mastery update.

## Persistence

Collected Mathling ids live in the IndexedDB `collection` store (`{ id, unlockedAt }`), already in the
schema and already covered by the export/restore snapshot. The session loop (shell) calls `newlyEarned`
after each mastery update and persists any new ids via `putCollected`.

## Depends on

`core/` (SkillId), `mastery/` (isMastered, MasteryState). No UI, no persistence imports — pure domain.
