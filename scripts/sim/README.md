# The learner simulation

Seeded learners play real sessions (`shell/session.ts`, fake IndexedDB) and the numbers become the evidence gate
for every kind (Wave 1b contract `docs/curriculum/delivery/wave-1b.md` §3.3, SIM-1 to SIM-10). Ported from the
Wave 1b engine scout's scratch harness with its seeds, clock and answer order: a run of `f95f5cd` reproduces the
scout's baseline seed for seed (`baseline-f95f5cd.json`).

```sh
npm run sim                                    # every mode, every place -> scripts/sim/out/sim.json (gitignored)
SIM_REGION=fact_forest SIM_SEEDS=1..30 npm run sim -- scripts/sim/places.sim.ts
SIM_ISOLATE=compare_quantity:spots npm run sim -- scripts/sim/heuristic.sim.ts
npm run sim:compare -- scripts/sim/baseline.json scripts/sim/out/sim.json --kinds=compare_quantity:spots
```

One simulation at a time per worktree (the container's CPUs are shared); Vitest runs at most two modes at once.
`scripts/sim/sim.test.ts` is the unit suite's share (one seed of one place, the metrics on a hand-made trace,
`compare.ts` on fixtures).

## Settings (environment)

| Variable | Meaning | Default |
|---|---|---|
| `SIM_ROOT` | the checkout whose engine is measured (a detached worktree with `node_modules` linked in) | this one |
| `SIM_REGION` | region ids, comma separated | every place with items |
| `SIM_SEEDS` | `1..30` or `1,2,5` | 30 (40 for guess and heuristic) |
| `SIM_ACCS` | learner accuracies | `0.6,0.75,0.9,1` |
| `SIM_N` | items per places run | 250 (guess and heuristic: 100) |
| `SIM_STARTS` | places starts | `cold,prior,in-place` |
| `SIM_ISOLATE` | heuristic mode: kinds to isolate | every kind a learner names |
| `SIM_OUT` | the JSON file the modes merge into (one checkout and commit per file) | `scripts/sim/out/sim.json` |
| `SIM_BASE` | the baseline whose place goals are the base goal | `baseline.json`, else `baseline-f95f5cd.json` |

Starts: `cold` (nothing known), `prior` (the places before it in REGIONS order at 0.97), `in-place` (every other
skill of the place and of the places before it at 0.97, one skill left; places mode runs it at 75% for each skill
of the goal and stops when that skill is mastered). A demonstration is answered right and logged guided.

## Modes

| File | What it plays | Criteria |
|---|---|---|
| `places.sim.ts` | accuracy learners, cold and prior at every accuracy, in-place at 75% | SIM-1, 2, 3, 5, 6 |
| `guess.sim.ts` | the uniform guesser (`CHOICE_ANSWERS`: right with 1/answers on a choice kind, never on a built one), cold and in-place; records **R** (Bigger Bunch at Banana Grove, in-place) | SIM-4 |
| `heuristic.sim.ts` | the named learners of `learners/` on their kind, isolated (the home skill's other mastering kinds removed; its supporting kinds answered at their `bktParamsFor` guess, other skills at 75%), cold and in-place, plus the positive control (90% on the same pool) | SIM-4 |
| `follow.sim.ts` | a learner who always follows Newton's pick, 16 visits of 20 items | SIM-10 |
| `saves.sim.ts` | five existing saves, their first 20 items | SIM-10 |
| `journey.sim.ts` | the whole Jungle in map and teaching order: Mathlings and rewards | SIM-9 |

A heuristic learner is `{ kinds, answer: (item, tier, rnd) => { correct, strategy? }, report? }` in its family's
file under `learners/` (`tier`: the tier the player draws the item at; `report: true`: reported against R, not
gated). The strategy is recorded and passed to `submit` (since F4), so the session judges a count on's start as the
player would report it (`mastery/evidence.ts` `countsAs`). A learner that names no strategy, the accuracy learners
and every demonstrated item among them, traces the kind's first efficient one (`traced`, from `STRATEGY_EVIDENCE`):
without it no base learner could master counting on, and the guide would demonstrate it again every second item
(F7's scratch landing). A heuristic that starts slowly names its strategy.

## The metrics (per run, gathered per cell of place, start and accuracy)

- **base-goal items**: items touching a base-goal skill until every base-goal skill is first mastered (the base goal
  is `placeGoal` at the baseline commit, stored in the baseline as `goals`); the SIM-2 number.
- **goal items**: items served until the place's whole goal is known at once.
- **tries per skill**: the skill's own items (those whose kind can master it, demonstrations included) until it is
  first mastered (SIM-1; since F7, as `shell/session.test.ts` counts: an item that only supports the skill is no
  try of it). `compare.ts` bounds them by 6, or by `ratchetBound` where BKT allows no fewer: the right answers
  `mastery/bkt.ts` `rightAnswersToMaster` needs on the skill's quickest mastering kind, plus its demonstration (7
  for counting on's one-in-two start; every Wave 1a skill keeps 6).
- **per kind**: non-demonstration learn and warm-up tries up to the goal, the index of the first one,
  demonstrations, and those followed by a try of the kind within 2 items (SIM-3, SIM-5; re-demonstrations are
  demonstrations after the first).
- **capture**: per kind, the longest run of learn items in a row of that kind while it can master none of the
  skills it was served for (the area's own skills still to master, else any still to master); SIM-6 reads every
  kind, or only `--kinds`.
- **facets**: whether every facet among a skill's own items was solved first try on an own item before mastery
  (`content/kinds.ts` `RANGE_FACETS`, from step F4).

Median, mean and p90 (nearest rank) are over the runs that reached the number; the others count as `never`.
