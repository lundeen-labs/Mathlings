# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types` in both
  directions (every parsed item is an `Activity`, and every `Activity` field has a schema entry of its type). Strict:
  the kind word (`variant`, from `core/kind.ts` `VARIANTS`) and the optional payload fields are listed; any other key
  stops the content from loading.
- `generators/` — programmatic item families, one module per activity family: `tenFrame`, `makeTen`, `numberLine`
  (number-line jumps and Leap Frog), `baseTen`, `balance`, `compare`, `fact`. `generators/index.ts` re-exports them;
  each family's tests sit beside it (`<family>.test.ts`, shared assertions in `testHelpers.ts`). A family package edits
  only its own module, so two packages never touch the same generator file. Each module also holds its kinds'
  catalogue entries (`<FAMILY>_KIND_META`: name, catalogue row, `pending`) and `<family>Variants()`, the items of its
  Wave 1a kinds (empty until they ship). An item is stamped with its kind's producible tags
  (`PRODUCIBLE_<FAMILY>` from `player/diagnosers/<family>.ts`), each item with its own copy of the list.
- `kinds.ts` — the per-kind tables gathered from the families: `KIND_META` and `PRODUCIBLE_TAGS` (both
  `Record<KindKey, …>`, so a kind without an entry is a compile error) and `producibleTags(item)`. A `pending` kind
  is declared but not built: it has no items (`validateContent` rejects one) and lists no tags. Wave 1a's 22 kinds
  have shipped; Wave 1b's F3 declared its eight (Hop Off the Log, Pond Reflection, Nest Story, Count On From the
  Bigger, Another Way to Build, Fair Seesaw?, Which Is Heavier?, Jaguar Spots) pending, each family clearing its own
  flags with its first items (30 kinds). A kind's `concreteOnly` says why it reaches one CPA tier
  only (Bigger Bunch) and `minItems` lowers its item floor with a reason (the three legacy kinds whose counts are
  fixed by design); `supportOnly` names skills its items train but can never master alone, with the reason
  (Coconut Countdown for number order; since the fix-verify pass of 2026-11-05 also Coconut Spill for number
  bonds, a one-in-two guess). `mastersSkill(item, skill)`: the skill is the item's first and not
  `supportOnly` for its kind; the session's `rangeShown` needs two right answers on such items, the
  hardest-third one among them, and `curriculum.test.ts` checks every skill with items can show its range on
  its own kinds. Since Wave 1b's F4: `PRODUCIBLE_STRATEGIES` (`Partial<Record<KindKey, …>>`), the strategy tags
  a kind can emit, gathered from `player/diagnosers/<family>.ts` (`PRODUCIBLE_STRATEGIES_<FAMILY>`; only Count On
  From the Bigger's five starts so far), never misconception tags; and `RANGE_FACETS`, how the items of a skill
  whose evidence comes from one kind divide (story problems add or take, doubles double or near, counting on
  written bigger or smaller first, heavier and lighter by its ask or "same", quick looks scattered or
  structured), with `facetLookup(items)`, the `mastery/evidence.ts` `FacetOf` the session builds from CONTENT
  (this module cannot import CONTENT: `index.ts` imports it and validates with its tables as it loads). `ONE_MASTERING_KIND` is an exact ratchet beside `VARIETY_PENDING`: the skills that meet
  invariant 1 but have one kind that masters them (make ten, comparing groups, one more and one less, number
  bonds), each with the wave of its second. Also the curriculum constants: `ITEM_FLOOR` (24), `MIN_KINDS_PER_SKILL` (2),
  `MIN_KINDS_PER_PLACE` (3), and `VARIETY_PENDING`, the skills and live places short of kinds today, each with the
  wave that fixes it and why: the six skills whose second kind comes in Wave 1b or later (subitize,
  compare_numerals, within_5, unknown_position, join_separate_10, story_problems_10) and, since Wave 1b's F2, the
  three skills Wave 1b adds (count_on, doubles_near and measurement.attributes, each with one kind in 1b); each
  reason describes the skill once Wave 1b's kinds land. No place is listed.
- `curriculum.test.ts` — the curriculum invariants that need the skill graph or the places (architecture §5.1):
  1 variety (against `VARIETY_PENDING`: every violator listed; while Wave 1b's packages land it runs in
  no-new-violator mode, where an entry may go stale only if it is in `PREDICTED_TO_CLEAR`, adding to and taking
  from; INT-2 makes it exact again, with the post-1b sets written beside it), the pending kinds in the same
  no-new-violator form (only Wave 1b's eight may be pending, each with no items and no tags, and every other kind
  has items; INT-2 restores "no kind pending"), 2 tiers (every kind
  reaches two CPA tiers through the real CPA policy, or says why not), 7 every item's skills are engine skills
  homed in a live place, 8 the item floor. It also pins the kinds whose items carry a skill homed in another
  live place (Number Showdown, Under the Leaf and Coconut Countdown, as at f95f5cd), so a new cross-place tag is a
  decision, not an accident (Wave 1b E16 d). Invariant 3 (grading) is `player/kernel.equivalence.test.ts`, the
  standards codes are `mastery/dag.test.ts`.
- `wave1b.test.ts` — Wave 1b's cross-item content rules (contract `wave-1b.md` §3.1 F3), the shares and orders over
  one kind's items that no single item's `checkKind` sees: Fair Seesaw?'s true sentences 30-40% with the false ones
  split left and right within one; Which Is Heavier?'s containers at least half the items and every item of the
  hardest third, each ask at least 35%, same pairs 20-30%; Jaguar Spots' right card in the target's own form on
  20-35% of the items; both orders in Count On From the Bigger's hardest third, each a third of it or more; Nest
  Story's add-to and take-from each at least 40%; every Pond Reflection board item written smaller first. Vacuous
  while a kind has no items, binding from its first; each rule is also run on hand-made sets to show it catches its
  break. F-owned: a package does not edit it (R-RATCHET).
- `ids.test.ts` — the id freeze: every id CONTENT held at 617a3f8 (597) and at f95f5cd (1,066,
  `__fixtures__/ids-f95f5cd.json`) must still name an item of the same type. New ids may be added.
- `hintLibrary.ts` — `hintsFor(activity)`, the four-rung hint ladder, dispatched by type to `hints/<family>.ts`
  (the copy). `hints/shared.ts` holds `ResolvedHint` (re-exported from `hintLibrary.ts`) and the rung helpers
  more than one family uses (`rung`, `range`, `counted`, `isAre`).
- `misconceptions.ts` — `CORRECTIONS` (tag → spoken and shown correction) and `correctionFor`. `CORRECTIONS` is a
  spread of the family tables in `corrections/<family>.ts`; a test fails if two families claim the same tag.
- `index.ts` — assembled `CONTENT` set + `validateContent` (no timer key, schema, no pending kind, `checkKind`,
  `checkId`, id uniqueness, balanced sides (`checkSidesBalance`: every balance kind but the two that judge or weigh,
  Fair Seesaw? and Which Is Heavier?), misconception closure against `producibleTags(item)`, hint coverage).
  `CONTENT` is the `GENERATORS` registry flattened: the legacy families first in their historical order (each skill's
  range ladder, and the Godot export's order), then every family's `<family>Variants()`. `SKILLS_WITH_ITEMS` is every
  skill some item trains: a place asks the child only for those (`story/progress.ts` `placeGoal`), so the story's
  stamps, the place and land rewards and the World key's playable count grow as each family ships its items.
  - Invariant 4 (no timers): `TIMER_KEY` refuses any key, at any depth, that would time a child (`timeLimit`,
    `countdown`, `expiresAt`, `deadline`, `timer`, `timeout`), before the schema runs; it never matches `hour` or
    `minute`, which the Wave 3 clock kinds will use.
  - `checkKind` holds each kind's payload rules, which a zod union member cannot: a kind's own field is required on
    it and refused everywhere else (`prefill` on fill_to and join, `scatterSeed` on scatter, `whole` on spill and
    hidden, `supply` on bundle, `unknown` on turnaround and any_slot, an `interval` other than 1 on decades); the
    chain layout goes with the chain kind; an addend is below its whole; the frames hold the biggest count; a number
    line's `step` is `target - start`; and each Wave 1a kind's arithmetic (one more or one less, a join within 10,
    a scatter of 1 to 10, decades on the interval's ticks, forward and backward lines, a bundle tray of loose ones,
    facts within 5, a turnaround a + b = b + a with an operand in the box).
  - Wave 1b's eight (F3; contract `wave-1b.md` §3.1 F3 and E8-E15): `prefill` also on separate and story,
    `addends` on double, `tens` and `supply` on another_way (the loose-ones tray rule is Bamboo Bundler's alone),
    `objects` and `ask` on heavier, `targetForm`, `scatterSeed` and `options` on spots. Hop Off the Log: 2 to 10
    frogs, 1 or more left. Nest Story: 1 to 9 birds to 1 to 10, in a nest of `nestSpaces(item)` (5 when the story
    starts and ends within 5, else 10) that never starts full, an add-to ending below its spaces. Pond Reflection: a
    double or near double, `target` their sum, one frame to ten and two past it. Count On From the Bigger: the
    addends as written, the smaller 1 to 3 and the bigger 4 to 17, a sum of 19 at most on a line to 20 (`lineMax`).
    Another Way to Build: 20 to 99 with exactly one ten broken, from a tray that holds the usual build too. Fair
    Seesaw?: both sides shown, every number 0 to 10. Which Is Heavier?: two named objects or two containers
    (`core/objects.ts`), whole masses 1 to 4, a named object always at its own. Jaguar Spots: 2 to 8 spots, four
    cards, one right, the rest within two (two within one), a same-look bait, a right card in the target's form
    only in another arrangement, dice to 6, and `b` the biggest card.
  - `checkId`: a variant item's id is `${type}:${variant}-<parameters>`, and a default item's id never looks like one.
- `ids.test.ts` + `__fixtures__/ids-617a3f8.json` — the id freeze. An id keys a child's saved history (attempt log,
  Elo difficulty, solved sets, fact slots), so the 597 ids of commit 617a3f8 must all stay in `CONTENT`, each under
  its type's prefix. New ids may be added; none may be renamed or removed.

Depends on: `core`.
