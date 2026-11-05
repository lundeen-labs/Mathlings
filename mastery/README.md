# mastery

Adaptive progression.

- `dag.ts` — K-2 skill graph, prerequisites and the cycle check. Prerequisites order the curriculum; they never
  lock a skill (every area is open, always). Each `SkillNode` carries its Common Core `domain`, its `grade`
  (`PK`, `K`, `1`, `2`, `3`; the `Grade` type is shared with `story/skills.ts`), its `standards` and its
  child-facing `topic` (the word on its Mathling's card). Twenty skills: the first eight, the nine of Wave 1a and
  the three of Wave 1b (`fluency.count_on`, `fluency.doubles_near`, `measurement.attributes`;
  `docs/curriculum/delivery/wave-1b.md` E3), with the doc's edges restored (`add_within_20 <- count_on`,
  `within_5 <- subitize`) and only two that differ from it: `compare_numerals <- compare` (interim until
  numerals_20 is charted) and the `unknown_position` contradiction (see the comment above `SKILL_DAG`).
- `readiness.ts` — `readiness(skill, mastery)`, the product of the prerequisites' P(known) (an unseen one at the
  BKT prior, 0.2; a root is 1), and `isReady` at `READY_THRESHOLD` (0.6). It orders what is taught next and
  never locks anything.
- `bkt.ts` — Bayesian Knowledge Tracing per skill. `rightAnswersToMaster(params)`: the right answers in a row a
  skill needs from its prior to mastery with a kind's guess (2 for a built answer, 4 for a three-way choice, 6 for
  counting on's one-in-two start), the floor the attempts-to-mastery ratchet and the simulation's SIM-1 allow for
  (Wave 1b F7).
- `select.ts` — next-item selection targeting ~80% predicted success (`selectNextItem`), with
  `blendedSuccess` (the BKT and Elo prediction it aims into the band, which the session's on-ramp also
  reads) and `readinessCost`: `NOT_READY_COST` (0.25) times the share of an item's skills that are not
  ready, so ready skills are taught first and nothing is ever filtered out. `readyFor` is the readiness
  the engine acts on: a skill is ready when its own P(known) reaches `READY_THRESHOLD`, or its
  prerequisites do (`isReady`); `playableGraph` drops prerequisites nothing trains (until Wave 1b's kinds land,
  count_on and subitize, so adding within 20 and facts to 5 read as they did in Wave 1a), so a skill a child can
  never practise never holds another back. Newton's pick (`world/pick.ts`) reads readiness on the same graph. The selector's `params` are one `BktParams`; the session passes
  none, so it predicts with `BKT_DEFAULTS` while BKT updates with `kinds.ts` `bktParamsFor`. Predicting with
  the kind's guess (Wave 1b's S1) was measured and reverted: it made Coconut Spill's one-in-two guess the
  easiest-looking item for a struggling child (`docs/curriculum/delivery/wave-1b.md` §0, "F as built").
- `evidence.ts` — the range behind a mastery claim (`rangeShown`, `gatedPKnown`) and the ladders the
  learner climbs. `skillLadders` sorts each skill's items by range band (`core/kind.ts` `rangeBand`) and,
  within a band, interleaves the kinds by how far along their own run of the band each item is, each kind
  keeping its authored order: so Under the Leaf's whole-10 items, which also train making ten and are
  authored after Make Ten's, share its hardest third instead of filling it, and Lily Pond's own boards can
  still show making ten's range. `kindLadders` splits that order into one ladder per kind. `rangeShown`
  reads the hardest third by position on that band-sorted ladder (its last third), so building 11 to 14 is
  not the teen range; given `masters` (the session passes `content/kinds.ts` `mastersSkill`), it also
  needs `MASTERY_OWN_ITEMS` (2) right answers on a kind that can master the skill, the hardest-third one
  among them (fix-verify, 2026-11-05; one was enough before), so a supporting kind (Number Showdown for
  comparing groups, Under the Leaf for making ten, Coconut Countdown for number order, Coconut Spill for
  a bond) counts towards the four but never shows the range alone. `skillsShownBy(pool, ladders,
  masters)` is the skills a pool's own items can master: the session treats any other skill as done, so
  a finished place never loops on a skill it only supports. `kindsReachingRange` and `reachCost` take the
  same `masters`, so only a mastering kind counts as reaching the hardest third. `rungCost` targets the skill's height (its right answers of
  any kind) on the ladder of the kind being played, so rotating to another mechanic keeps climbing (an
  item that also trains a skill homed elsewhere climbs only by the area's own skills, its `skills`
  option, which the session fills with its region's: Number Showdown's numerals at Banana Grove climb
  comparing, not comparing numerals); the
  on-ramp (`floor`) targets the lowest rung, and a kind never played (`fresh`) its demonstration rung
  (`KindLadder.demo`: the first rung `kindLadders`' `demonstrable` accepts; the session's rule is a choice
  or an answer of 2 or more, so the first demonstration builds two bananas, not one). `reachCost` (0.1):
  once a skill is under way and still lacks a hardest-third item, a kind that cannot show one (ten-frames
  that stop at 5) yields to one that can (`kindsReachingRange`). `solvedFromAttempts` skips guided attempts.
  **Strategy evidence, one rule in one place** (Wave 1b F4, contract E14, E16 f): `STRATEGY_EVIDENCE` names
  the skills whose evidence is a strategy (Count On From the Bigger: `fluency.count_on` counts only
  `count_on.from-bigger` and `count_on.direct`), and `countsAs(item, skill, correct, strategy?)` is the rule:
  right, and for such a skill an efficient strategy (a missing one is inefficient). A right sum counted on
  from the smaller addend is therefore a miss for counting on and an ordinary success for adding within 20.
  The live session (`submit`, `wouldMaster`) and every rebuild from the log read it:
  `solvedFromAttempts(attempts, itemById?)` judges each row with its logged strategy (an item it does not
  know counts for all its skills, as before), and `kinds.ts` `recordKind` / `kindRunsFromAttempts` count a
  run's success only when `countsAs`. `inefficientRight(item, correct, strategy?)` is a right answer the
  slow way (the session's re-demonstration count). **Range facets** (E24): `rangeShown(skill, solved,
  ladders, masters?, facetOf?)` and `skillsShownBy(pool, ladders, masters?, facetOf?)` take a `FacetOf`
  (`(skill, id) => facet`; the session builds it with `content/kinds.ts` `facetLookup(CONTENT)` from
  `RANGE_FACETS`): a skill whose own items fall into facets also needs one own solved item in each facet
  present among its own ladder items (stories that add and take, doubles and near doubles, a count on
  written either way, heavier, lighter and same, a scattered and a structured target). No Wave 1a skill
  has facets, so nothing that plays today changes.
- `kinds.ts` — the engine's view of an item's kind. Kind rotation: a skill holds its current kind until
  `KIND_HOLD_SUCCESSES` (2) first-try successes (`KIND_HOLD_COST`, 1.25: larger than every other
  difference between two items of one skill, Elo 0.5 + rung and solved 0.45 + reach 0.1 + readiness
  0.125 + rotation order 0.07, and charged in full, never averaged, when any skill of an item is held
  on another kind, so the hold is exact while the kind has an item; a mastered skill holds nothing), then
  leans to another kind (`KIND_STAY_COST`), trying a kind never played first and, among those, the one
  holding most of the skill's items (`rotationCost`: `ROTATE_SEEN_COST` 0.05, `ROTATE_SHARE_COST` 0.02,
  shares from `kindSharesBySkill`); the runs and the kinds seen are rebuilt from the attempt log
  (`kindRunsFromAttempts`, `kindsSeenFromAttempts`). Only a kind that can master a skill moves its run or
  counts a success on it, and a success is evidence (`evidence.ts` `countsAs`, with the answer's strategy):
  `recordKind(runs, item, firstTry, masters, strategy?)` and `kindRunsFromAttempts(attempts,
  itemById, masters)` take a required `MastersItem` (`(item, skill) => boolean`, item first, unlike
  `evidence.ts` `Masters`; the session passes `content/kinds.ts` `mastersSkill`), so a supporting kind never
  holds a skill off its own kinds (Wave 1b F1: at f95f5cd Coconut Spill took number bonds' run and a 60%
  learner at Hammock Hollow was served it up to 44 times in a row). BKT's guess is a table: `KIND_GUESS`
  (a row per kind: a three-way compare one in three, Coconut Spill one in two, `SPILL_GUESS`, since any new
  split is right; since Wave 1b's F3 Fair Seesaw? and Which Is Heavier?, three-way judgements, and Jaguar Spots,
  four cards narrowed to three, one in three too; every other kind 0.1) with per-skill overrides in
  `SKILL_GUESS` (one so far: Count On From the Bigger is one in two for `fluency.count_on`, a choice of two
  starts, and its kind's 0.1 for adding within 20), read through `bktParamsFor(kind, skill?)`. `factKey(item)`: a fact's spaced-review slot is keyed by the fact
  (`fact:2+3`), so Five-Finger Facts share the schedule of the same fact to 20.
- `calibration.ts` — online Elo (item difficulty, learner ability), replayed from the attempt log;
  guided attempts (the guide demonstrated the answer first) are skipped.
- `retention.ts` — forgetting and the review bar.
- `facts.ts` — the DSR (FSRS-lite) scheduler for fact fluency.

Depends on: `core` (and the `Grade` type from `story/types.ts`, type-only).
