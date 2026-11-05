# Wave 0 remainder + Wave 1a: delivery contract

**Status:** contract, 2026-11-03. Built from a five-agent read-only scout of `7f1fed3` (engine/world, content pipeline,
renderer families, gates and narration, plus a completeness critic that verified the riskiest claims against the code).
This document wins over `docs/curriculum/architecture.md` wherever they differ for this wave; the differences are listed
in section 2.4 and must be folded back into the architecture doc at integration.

## 0. Decisions taken for this wave

Tyler asked for the whole roadmap (waves 1a-5) and to proceed without waiting on each open question. These are the
defaults the scouts recommended; each can be overridden later without rework beyond the named files.

| # | Decision | Taken |
|---|---|---|
| D1 | Homes for the skills whose doc places are not live | **Open Jaguar Rocks (Sage) and Hammock Hollow (Zen) now** as live Jungle stations at interim journey positions with no painted stage. Jaguar Rocks shows the interim topic **"More & Less"** until its Quick Looks kinds ship in 1b, then **"Quick Looks"**. |
| D2 | New spoken lines | **Pending-render ledger** (`scripts/narration/pending.json`): new lines play in the on-device voice until Tyler renders them on his machine (`npm run narration:build`). One sprite file for now; the sprite format is Tyler's call before the next render. |
| D3 | Deferrals | **#54, #55 and `base_ten.subtract_tens` move to Wave 2** (Octopus Cave). **#65 moves to Wave 3** (Balloon Port; `fives_tens` is the Sky Isles' only gateway). **`fluency.count_on` and #38 move to 1b.** `operations.properties` stays out of the Jungle; #42 is tagged `equality.relation`. |
| D4 | Mechanics | **#3** organise the scattered fireflies, then tap the numeral. **#32** is a true partition: two parts, each at least 1, summing to the whole, different from the shown split in either order (2+3 and 3+2 are the same way). **within_5** facts share the spaced-review schedule of the identical existing fact (`factKey`). |
| D5 | Bundle | If the entry chunk passes 191,350 B, **lazy-split first** (per-family renderers, `story/lands.ts` consumers); re-baseline only as a dated, reasoned edit to the budget script header. |
| D6 | Names and gates | New Mathlings (id = lowercase name, permanent): **Nexty** (count_sequence), **Oneup** (one_more_less), **Biggie** (compare_numerals), **Peeka** (subitize), **Hopsy** (join_separate_10), **Fable** (story_problems_10), **Bondi** (number_bonds_10), **Fivey** (within_5), **Riddle** (unknown_position). Display names may be changed later; ids may not. **`npm run knip` joins `npm run verify`.** Godot GUT is not a gate in this container (no Godot binary); the export projection keeps parity correct by construction, and Tyler runs `bash godot/tools/verify.sh --tests-only`. |

## 1. Running the gates in this container

- Unit, lint, build, budget: `npm run verify` (plus `npm run knip`).
- e2e: Playwright 1.58.1 wants chromium-1208; this container has 1243. Use the shim:
  `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/d53321a8-e776-591a-ac22-419bc8effcae/scratchpad/pwb npm run e2e -- --workers=1`.
  `e2e/visual.spec.ts` snapshots are Tyler/docker-only; never run `npm run e2e:update` here. `physics.spec.ts` "a seesaw loaded past its end stop" (line 74 until 2026-11-05, line 86 since)
  (phone seesaw) is a known red documented in CLAUDE.md.
- Phone fit: `PLAYWRIGHT_BROWSERS_PATH=<same shim> npm run check:fit` (about 14 minutes).
- Never run `npm run narration:build` or edit `public/audio/narration*.json` here.

## 2. Conflicts between the four specs, and how this plan resolves them

### 2.1 The same symbol specified differently

| Topic | engine-world (EW) | content-pipeline (CP) | renderer-families (RF) | **Resolution** |
|---|---|---|---|---|
| Kind module and function | `kindOf()`, location unspecified; misses Leap Frog | `core/kind.ts`: `VARIANTS`, `KindKey`, `kindKey()`, `ALL_KINDS` | `core/kinds.ts`: `kindKey()` infers chain from `layout` and leap from **skill** `fluency.add_within_20` | **`core/kind.ts` / `kindKey()` (CP).** Stamp explicit `variant: "chain"` (generators.ts tenFrameBuildItems) and `variant: "leap"` (leapFrogItems). Ids do not change. RF's skill-based leap inference would misfile any later number-line kind tagged add_within_20. |
| Number-line tick spacing | — | `unit` | `interval?: 1\|5\|10\|100` | **`interval`**, default 1. `step` stays `target − start` (Godot `test_number_line_step_is_start_to_target`). |
| Scatter seed | — | `seed` | `scatterSeed` | **`scatterSeed`** |
| Balance unknown operand | — | `missing: BalanceSlot` (6 values; changes an existing field's type) | keep `missing: "left"\|"right"`, add `unknown?: "left"\|"right"` | **RF's additive `unknown`** (operand of the `missing` side). Every existing `missing === "left"` switch keeps type-checking. |
| Base-ten tray | derive from the variant | — | `supply?: {rods, units}` | **`supply`** (bundle uses ones only; add_tens uses rods only later). |
| New item ids | — | `${type}:${variant}-${params}`, enforced in validateContent | mixed (`fact:within_5:…`, `compare:numerals:…`, `base_ten:<variant>:…`) | **CP's rule**, matching the existing `ten_frame_build:chain-3` and `number_line_jump:leap-5-11`. |
| Generators split | `content/generators/index.ts` (delete generators.ts) | — | keep `content/generators.ts` as a barrel **beside** a `generators/` dir | **CP**: a file and a dir with the same stem is confusing. |
| Diagnosis split | one `diagnose.ts`, switch on type then variant | — | per-family `player/diagnose/<family>.ts` | **Per family (RF)**, so parallel packages never share a file. Dir named **`player/diagnosers/`** so it does not shadow `player/diagnose.ts`. |
| Hint helpers | `content/hints/common.ts` | — | `content/hints/shared.ts` | `shared.ts` |
| `PRODUCIBLE_TAGS` shape | — | `Record<KindKey, …>`, with the `VARIANTS` word added in the same commit as its generator | `producibleTags(a)` built from per-family tables; all variant words declared up front | **Declare every 1a variant word once in F0.4**, so `core/kind.ts` is never edited by two packages (adjacent-line edits would conflict). Each family table is `Record<KindKeyOf<T>, …>` in the family's own file. F0 writes stub entries marked `pending: true` in `KIND_META`. A pending kind must have 0 items and is exempt from the invariants. The family package clears its own flag. INT asserts that no kind is pending except the owner-approved deferrals. |
| `bktParamsFor` by kind | EW W1a-7 | CP-14 | — | One owner: **P1**. |
| DSR fact key | — | `factKey(a) = fact:${a}${op}${b}` (equals today's ids) | DSR keyed by id; owner decides | **P1 implements `factKey`**: a within_5 `2+3` shares the existing `fact:2+3` schedule. The owner can veto (open question). |
| Godot export | EW: mirror DAG/REGIONS in `skills.gd` (GDScript, unverifiable here) | CP-7: export only `godot` kinds, plus skills used by exported items | RF/Gates: export items without `variant` | **Projection (CP-7)**: export only default-kind items. Skills = those used by exported items. Prerequisite edges and REGIONS are filtered to those skills; regions with no exported skill are dropped. Godot's 8-skill DAG and 4 regions then match without GDScript edits, and the chain/leap filter fixes today's red GUT test. `scripts/godot-data.test.ts` "exports every SKILL_DAG skill" becomes "every skill an exported item uses". |
| New spoken lines | EW: speak the pick and offer lines through `speakText` and keep them **out of** `allNarrationLines` | CP-7: a worldOnly-style batch predicate | Gates W-N1: explicit `scripts/narration/pending.json` ledger | **W-N1 ledger.** EW's approach would mean those lines never get rendered. Every line goes through `allNarrationLines`, and new non-item lines enter it through hook modules (`worldmap/mapLines.ts`, `shell/sessionLines.ts`) so two packages never edit `audio/lines.ts`. |
| REGIONS source | EW W0-5 (optional): derive REGIONS from places | — | — | **Not in this wave.** It creates a `rewards/catalog` ↔ `story/lands` import cycle, and it pins all of `story/lands.ts` (18 KB pre-minify) into the eager graph exactly when the bundle needs room. `story.test.ts:65-69` already guards that the two are equal. Revisit before Wave 2 opens a second land (EW gotcha: `createSession` with a non-REGION id silently uses all of CONTENT). |

### 2.2 Mechanics chosen differently

| Kind | CP | RF | **Default** (open question if the owner disagrees) |
|---|---|---|---|
| #3 Firefly Count | count-out N from a scattered swarm with extras; tag `count.no-cardinal` | organise exactly N scattered fireflies (ungraded organiser), then tap a numeral (`NumberChoice`, new DOM component); tags `count.double-counted` / `count.skipped` | **RF**: it is the doc's mechanic (cardinality: "then say how many"). Fallback is CP. |
| #32 Coconut Spill | new `partition` Answer: two parts, sum = whole, not the shown split | missing part (count answer), the same as #33 apart from the drawing | **CP partition**: otherwise #32 duplicates #33. Tiers C and P only, since the pad holds one unknown. |
| #4 fill_to tags | `onemore.wrong-direction`, `tenframe.off-by-one` | `onemore.no-change`, `onemore.wrong-way` | **Union**: `onemore.no-change` (v = prefill), then `onemore.wrong-direction` (v = 2·prefill − t), then `tenframe.off-by-one`. |
| #33 hidden tags | new `bond.part-as-whole`, `bond.repeated-part`, `bond.off-by-one` | `bond.part-as-whole` + reuse `maketen.*` | **CP**: the maketen copy says "reach ten" (spot check 3). |
| #44 any_slot tags | `equality.wrong-operation` (new) | reuse `fact.added-not-subtracted` | **CP**: covers both directions; the fact copy is fact-board specific. |
| #7 / #9 ranges | count_on_from start 2..17; count_back start 11..20 | count_on_from start 6..; count_back from 10 / 15 / 20 | **count_on_from start ≥ 6 (RF), count_back start 11..20 (CP).** Default number-line items already cover counting on from 1-5 and back from 5-10 under `number_sense.count` (`content/generators.ts:126-158`). Do not retag those legacy items. |

### 2.3 Ordering mistakes and missing dependencies

1. **`add_within_20 += count_on` with no count_on kind.** EW W1a-2 adds the edge, but count_on's only kind (#38) is 1b. Every learner's add_within_20 readiness would then sit on a skill nothing can train (its prior is 0.2, so readiness ≤ 0.2, which permanently triggers Lily Pond's on-ramp). **Fix:** count_on and that edge move to 1b. CP had already recommended this.
2. **`within_5 ← subitize`.** Under Option A, subitize enters the DAG with no kind, so within_5's readiness stays ≤ 0.2. **Fix:** use the interim edge `within_5 ← [number_bonds_10]` and restore subitize when #5/#6 ship.
3. **Dangling prerequisites.** compare_numerals ← numerals_20 (not charted), unknown_position ← missing_addend (Reef). **Fix:** interim `[number_sense.compare]` and `[equality.relation]`. Note that the doc's unknown_position ← missing_addend edge can never pass the land-order test while unknown_position is homed in the Jungle. It is a doc contradiction, not just a staging gap.
4. **Newton's pick (EW W0-6, P2) imports `isReady`, but EW W0-4 put readiness in the selector package.** **Fix:** `mastery/readiness.ts` (pure, about 15 lines) goes into foundation F0.5. P1 adds only the selector cost.
5. **Newton's pick must ignore skills with no items.** This is my addition. Under Option A, subitize is a root (readiness 1) that is never mastered, so Jaguar Rocks would show `fringe = 1` forever. **Fix:** fringe counts only skills with ≥ 1 CONTENT item. Due-review is unaffected.
6. **The Godot filter must land before the first variant item.** EW ordered W1a-6 after the skills. The vitest drift guard and GUT break as soon as one variant item is exported. **Fix:** F0.6.
7. **The narration ledger must land before any Wave 0 copy.** Option A beats, the pick line, the on-ramp offer and the spoken labels are all new lines. **Fix:** F0.1.
8. **The first-item pin must land before selection costs change.** P1 adds readiness, band and kind costs. `e2e/helpers.ts:38-48` (play, a11y, privacy, physics, visual) assumes Banana Grove's first item is an empty `ten_frame_build`. **Fix:** a unit pin in F0.1 that P1 must keep green.
9. **Band-sort (CP-6) and kind ladders (EW W1a-7) both rewrite `mastery/evidence.ts` `skillLadders`/`rungCost`.** **Fix:** one package (P1), with the band sort first and kind ladders built from the band-sorted order.
10. **Atomic lock removal.** If a map package deletes `regionUnlocked` while `shell/App.tsx:54` (owned by another package) still imports it, that branch fails tsc. **Fix:** remove locks in foundation F0.2, in one commit across WorldMapView, App, settings, constants, story/progress and JournalView.
11. **Placement gate order** flips with the make_ten edge (spot check 5). **Fix:** an explicit `PLACEMENT_GATES = [count, add_within_20, two_digit, equality.relation]` in the same commit as the edge (F0.5).
12. **Ratchet lists edited by several packages** (`VARIETY_PENDING`, generated JSON). **Fix:** the ratchets are **"no new violator"** while packages land, and INT makes them exact and prunes them. Generated files (`scripts/narration/lines.json`, `pending.json`, `godot/data/*.json`) are never hand-merged: on conflict, rerun `npm run narration:lines` and `npm run godot:data`.

### 2.4 Scope corrections to the doc's 1a list (all three content scouts agree; confirmed by spot check 2)

- `operations.properties` cannot live in the Jungle (its prerequisite add_three is in the Reef). **#42 is tagged `[equality.relation]` only.**
- `skip_count.fives_tens` is the Sky Isles' only gateway. **#65 moves to Wave 3** (Balloon Port, Hummy the hummingbird, which is the doc's own #65 skin).
- **#54 and #55 move to Wave 2 with `subtract_tens`** (Octopus Cave, Reef) by default. The alternative, re-homing ten_more_less + add_100 + subtract_tens at Tower Cliffs (5 skills, at the cap), changes the doc's world table and re-keys their narration when they move back.
- `count_on` moves to 1b with #38. The doc's 1a exit check "strategy tag on #38" moves with it.
- Result: **13 new kinds** (#3, 4, 7, 8, 9, 15, 28, 30, 32, 33, 42, 44, 52) plus 9 existing = **22 kinds**, about 560 new items (about 1,160 total; the doc says about 1,800). New DAG skills (9): count_sequence, one_more_less, compare_numerals, subitize (no kind yet), join_separate_10, story_problems_10, number_bonds_10, within_5, unknown_position.

---

## 3. The plan

Defaults assumed (each is an owner decision, listed at the end):
- **D1 Option A:** open Jaguar Rocks (Sage) and Hammock Hollow (Zen) as live Jungle stations at interim journey positions.
- **D2:** the pending-render narration ledger.
- **D3:** the deferrals in 2.4.
- **D4:** the mechanics in 2.2.

### F0 — Foundation (one engineer, sequential commits, full suite green after each; size L)

Zero new activity items. Everything after F0 only adds content inside files it owns.

**F0.1 Gates and narration ledger** (Gates W-N1, W-N2, W-G1, W-G3; CP id freeze; vacuous-test fix)
- `scripts/narration/export-lines.mjs`: also write `scripts/narration/pending.json` = `{ ids: sorted(lines.id − keys(public/audio/narration.json)) }`.
- `audio/lines.test.ts:113-153`:
  - Replace `worldOnly` / `worldRendered` with the ledger rule: missing ⊆ pending, and each pending id is really absent.
  - Change `clips ≥ sprited − pending`.
  - Keep the orphan test (`:149`) strict.
  - Add the copy-stability guard: `allNarrationLines(CONTENT.filter(id ∈ frozen ids))` ⊆ manifest, so legacy text and speakers cannot change.
- New `content/ids.test.ts` + `content/__fixtures__/ids-617a3f8.json` (the 597 ids): CONTENT ids ⊇ that list.
- Fix `content/hintLibrary.test.ts:136` and `manipulatives/abstractSentence.test.ts:236` to `String.raw` / `\\b`. CP measured 0 real leaks.
- `shell/session.test.ts`: a fresh `createSession(db, "number_meadow").current()` is a `ten_frame_build` with no variant.
- `package.json` `"gates"` + `scripts/gates.mjs`, which runs verify, knip, e2e `--workers=1` (excluding visual unless `MATHLINGS_VISUAL=1`; Chromium shim via `PLAYWRIGHT_BROWSERS_PATH`, see section 1), and lhci.
- `scripts/narration/PIPELINE.md`: the ledger, the orphan-prune procedure (W-N3), and "never run narration:build or edit offsets outside Tyler's machine".

**F0.2 Remove the locks** (EW W0-1, W0-2, W0-3, W0-9; atomic)
- `mastery/dag.ts`: delete `isUnlocked` (25-27).
- `mastery/select.ts`: drop the `bypassLocks` param (33) and the `isUnlocked` clause (44-48).
- `shell/session.ts`: `createSession(db?, regionId?, now?)`. Never null: when new / review / stretch are all null and the pool is non-empty, serve the least-recently-served pool item.
- `worldmap/WorldMapView.tsx`: delete `regionUnlocked`, `blockingRegion`, `lockedNotice`, `LockIcon`, `data-locked`, `aria-disabled`, the faded guide and the locked aria tail. `startStation` stays until P2.
- `shell/App.tsx`: delete `openAllAreas`, the `regionUnlocked` import and guard (always `startRegion`), and the `bypassLocks` args.
- `story/progress.ts`: `PlaceState = helped | open | charted`; drop the `bypassLocks` loop (no line change, spot check 4).
- `story/JournalView.tsx`: replace the padlocks with `NotYetIcon` / `PaintbrushMark`.
- `settings/settings.ts` and `SettingsView.tsx`: remove `bypassLocks`. zod strips the old key; add a legacy-record test.
- `core/constants.ts`: delete `ALL_AREAS_OPEN`.
- Delete `LockIcon` from `game/environment/ui.tsx` if knip reports it unused.
- Tests:
  - `session.test.ts:69-77`: every REGION is non-null at cold start and stays non-null over 60 submits.
  - `dag.test.ts:17-24` and `select.test.ts:55-64`: remove the lock tests.
  - `WorldMapView.test.tsx:47-80,137-147`.
  - `story.test.ts:145-161,204-209`.
  - `settings*.test.ts`.

**F0.3 Mechanical split, no behaviour change** (RF F0a, with the names from 2.1)
- `content/generators.ts` → `content/generators/{tenFrame,makeTen,numberLine,baseTen,balance,compare,fact}.ts` + `index.ts`. Bodies stay byte-identical.
- `content/hintLibrary.ts` → dispatcher + `content/hints/{shared,<family>}.ts`.
- `content/misconceptions.ts` → spread of `content/corrections/<family>.ts`.
- `player/diagnose.ts` → dispatcher + `player/diagnosers/<family>.ts`.
- `game/story.ts` → dispatcher + `game/stories/<family>.ts`. Keep `PieceSkin`, `skinFor` and `FIRST_TRY_CHEER` in story.ts.
- `manipulatives/abstractSentence.ts` → dispatcher + `manipulatives/sentences/<family>.ts`.
- `scenes/sceneDerive.test.ts` `play` / `keyAndMiss` → per-family `solveTo` / `keyAndMiss` exported from each `scenes/<family>Scene.ts`.
- `scenes/makeTenScene.ts:78-98` → new `scenes/prefill.ts` (`lockedPrefill`, `placePrefill` via `moveEntityToSnap` after `createScene`) + `prefill.test.ts`.
- The suite count and `lines.json` must be byte-identical.

**F0.4 Kind model and the single answer key** (CP-1/2/3, RF F0b)
- `core/kind.ts`:
  - `VARIANTS` with every 1a word: ten_frame_build [chain, scatter, fill_to, join]; number_line_jump [leap, count_on_from, decades, count_back]; make_ten [spill, hidden]; base_ten_compose [bundle]; balance_equation [turnaround, any_slot]; compare_quantity [numerals]; fact_recall [within_5].
  - `KindKey`, `KindKeyOf<T>`, `kindKey()`, `ALL_KINDS`, `RANGE_BANDS`, `rangeBand()`, `tiersFor()`, `clampTier()`.
- `core/types.ts`: optional `variant`, `prefill`, `scatterSeed`, `interval`, `whole`, `supply`, `unknown`; `Attempt.guided?: true`. `content/schema.ts` mirrors them (strict; `addend < (whole ?? 10)` checked in `checkKind`, not in zod). `persistence/transfer.ts` attemptSchema: `guided` optional.
- Stamp `variant: "chain"` / `"leap"` in `content/generators/{tenFrame,numberLine}.ts`; ids unchanged.
- `player/kernel.ts`:
  - `answerKey(a)` / `slotValue()`, honouring `whole` and `unknown`.
  - `Answer |= {kind:"partition"; parts:number[]}`, with no grader branch yet (P4 adds it).
  - Replace the duplicated key math at `diagnose` / `hints` / `abstractSentence` / `balanceLayout:38` / `game/story` (`10 - addend` ×3) / sceneDerive with `answerKey`. Output stays byte-identical.
- Per-family `PRODUCIBLE_*` tables (`player/diagnosers/<family>.ts`) and `*_KIND_META` (`content/generators/<family>.ts`):
  - Legacy kinds are filled in.
  - New kinds are `pending: true`.
  - `content/kinds.ts` aggregates both.
  - `content/index.ts` validates with `producibleTags(item)`.
  - `GENERATORS` registry calls every family's `variants()` function (initially `[]`).
- `player/ActivityPlayer.tsx:326,365`: `clampTier`, and the drop-to-concrete condition uses `tiersFor`.
- `audio/lines.ts:72`: iterate `tiersFor(item)`. Add hook imports `mapLines()` from new `worldmap/mapLines.ts` and `sessionLines()` from new `shell/sessionLines.ts`, both returning `[]`.
- `game/story.ts` + `game/art.tsx`: `PieceSkin` gains `firefly` and `froglet`, as placeholder pieces in `game/pieces/{Firefly,Froglet}.tsx` (P3 owns them afterwards); `locked` styling for `Stone` and `Nut`.

*F0.4 as built (2026-11-03). Where the build differs from the text above, later steps follow this note:*
- **Tiers live in core.** `tiersFor` must sit in `core/kind.ts`, and core cannot import content, so the per-kind tiers are `KIND_TIERS` there, not a `KindMeta.tiers` field. F0.6 invariant 2 reads `KIND_TIERS[kind]` / `tiersFor(item)`; `KindMeta` gains only `concreteOnly` and `minItems`. `core/kind.ts` stays F0-only: changing a kind's tiers is an F0 edit.
- **Shown side vs. key.** `balanceLayout` (`shownValue`) and the balance praise ("Both sides are N") read `slotValue` (the side's value), not `answerKey`: with an `unknown` operand they differ ("3 + 5 = 5 + ?" has key 3, sides 8). `validateContent`'s balanced-sides check also reads `slotValue`.
- **`game/story` had one `10 - addend`** (the praise); the other two cited sites were copy ("up to 10") and are unchanged.
- **`answerKey(make_ten:spill)` is provisional** (`whole − addend`). P4 decides what the key means once the partition branch lands.
- **Balance sentences and hints** still box the whole missing side; P4 renders the operand box for `unknown`.
- **Import cycle.** `player/kernel.ts` and `player/diagnosers/*` import each other at runtime. The cycle is function-level only and safe in ESM; no module-load code in either may call across it.
- **Godot export.** `scripts/godot-data.ts` treats `variant` as a shared field (kept out of `parameters`), so the export stayed byte-identical. When F0.6's projection drops the chain/leap records, turn `godot-data.test.ts` "leaves the kind word out of the parameters" into an absence check for `ten_frame_build:chain-*` / `number_line_jump:leap-*`, keeping the shared-fields loop.
- **The pad's counting strategy.** The strategy, narrowed and worked rungs on the pad say `AbstractSentence.strategy` when the family's builder sets it, else the generic rule in `abstractSentence.ts` (`sentenceHint`). The generic rule names a count only when counting gives the box's number ("a ± b = ?", "a + ? = c", and "a − ? = c" counting back) and otherwise says the equals-sign sentence, so it never counts the known side of "3 + 5 = 5 + ?". A family whose sentences need their own counting strategy (decades counting on by tens, a turnaround) sets `strategy` in its own `sentences/<family>.ts`; `abstractSentence.test.ts` checks across CONTENT that any strategy naming a count counts to the key.
- **Every Wave 1a skin is settled in `game/story.ts`**, from the catalogue's skin column, so no family edits `skinFor` or `pieceLabel`: hidden → bananas; spill → coconuts; fill_to → bananas at any size (the kind's rule comes before the teen-crate nut rule); scatter → fireflies; join → little frogs; bundle's ones → `cane`, a loose bamboo stick ("bamboo stick N"; a ten joined from them reads "(ten bamboo sticks joined)"; a square at the pictorial tier). The number line kinds keep Beaker or Rhythm as the marker and the balance kinds keep stones. `game/pieces/Cane.tsx` is a placeholder drawing that P5 owns afterwards, as P3 owns Firefly and Froglet. Count Back's dropping coconuts are board decoration, not a piece skin.
- **Tests stay green while packages land.** The F0-owned kind tests are ratchets: a pending kind is a Wave 1a kind, kinds with items are shipped, a family's `variants()` items are its own type and shipped kind with `${type}:${variant}-` ids, and the CONTENT-wide tier loops (`abstractSentence.test.ts`, `sceneDerive.test.ts`) cover only the tiers `tiersFor` allows. Checked by landing fill_to + scatter, hidden + any_slot and numerals + within_5 in a scratch copy using only package-owned files: the suite stays green except P4's own sentences, which P4 must fix in `sentences/{makeTen,balance}.ts` (a hidden whole other than ten still prints "= 10"; a turnaround or any-slot sentence must box the `unknown` operand, not the whole side). The review's second landing (join; count_on_from, decades, count_back, bundle; turnaround, spill) adds only F0.5's `regionByType` rule for decades.

**F0.5 Skill graph, places and labels** (EW W0-5 and W1a-1/2/3 under Option A, CP-8, readiness function)
- `mastery/dag.ts` `SkillNode` gains `domain`, `grade`, `standards`, `topic`. Fill the 8 live nodes (EW 3.2 / CP 2.5 tables, which agree) and add the 9 new nodes with these interim edges:
  - count_sequence ← count
  - one_more_less ← cardinality
  - compare_numerals ← compare
  - subitize (root)
  - join_separate_10 ← cardinality
  - story_problems_10 ← join_separate_10
  - number_bonds_10 ← join_separate_10
  - within_5 ← number_bonds_10
  - unknown_position ← relation
  - make_ten += number_bonds_10
  - (no count_on)
- `story/types.ts`: shared `Grade` type with PK; Place gains `subject`, `topic` (required) and `warmUp`. `story/skills.ts`: remove the 5 promoted charted skills and relabel subitize, match and patterns.repeat as PK.
- New `mastery/readiness.ts`: `READY_THRESHOLD = 0.6`, `readiness()` as a product of prerequisite P(known) with prior 0.2, and `isReady()`, plus tests.
- `rewards/catalog.ts` REGIONS (order matters):
  - number_meadow [count, count_sequence, cardinality, compare]
  - fact_forest [make_ten, add_within_20]
  - place_valley [teen, two_digit]
  - balance_bay [relation, unknown_position]
  - jaguar_rocks (sage) [subitize, one_more_less, compare_numerals]
  - hammock_hollow (zen) [join_separate_10, number_bonds_10, story_problems_10, within_5]
- MATHLINGS: 9 new entries. Ids are permanent, so the owner names them.
- `story/lands.ts`:
  - Both places become `jungle(...)`.
  - subject, topic and warmUp go on all 64 places.
  - warmUp: fact_forest [cardinality, number_bonds_10, count_sequence, join_separate_10]; place_valley [cardinality]; balance_bay [add_within_20]; jaguar_rocks [cardinality]; hammock_hollow [cardinality]; number_meadow [].
- `placement/placement.ts`: explicit `PLACEMENT_GATES` order.
- `rewards/friends.ts`: PRACTICE entries; FRIENDS for sage and zen become their regions' Mathlings.
- `rewards/rewardCatalog.ts`: skip backgrounds for unpainted places.
- `worldmap/journey.ts`: interim stages and stops in both layouts.
- `game/guides.ts`:
  - `JungleRegionId` + `JUNGLE_REGIONS` gain both places.
  - Final `regionByType` rules for every 1a variant (they must equal `regionOf` once items exist).
  - `numberLineTheme` rules: count_on_from and decades → vines; count_back with start > 10 → vines.
- `game/story.ts` `FIRST_TRY_CHEER`; `parent/coplay.ts` 2 cards; `game/environment/JungleBackdrop.tsx` fallback.
- WorldMapView reads subject and topic from the Place (STATION_LOOK keeps `colour`).
- Tests to update:
  - `story.test.ts:71-76` becomes `[F,F,F,F,F,T,F]`.
  - `story.test.ts:155-161,191`.
  - `rewards/*.test.ts` counts.
  - `placement.test.ts:43-184`.
  - `journey.test.ts`.
  - `friends.test.ts`.
  - `earn.test.ts:72,104`.
  - `CollectionView.test.tsx:21-22`.
  - `WorldMapView.test.tsx:33`.

**F0.6 Invariants, the Godot projection and region lists** (CP-5/7, Gates W-GD1/W-G2)
- New `content/curriculum.test.ts` covers invariants 1 (variety: "no new violator" mode), 2 (tiers via `KIND_META.tiers` — as built, `KIND_TIERS` / `tiersFor` in `core/kind.ts`, see the F0.4 note — and `concreteOnly` for `compare_quantity:default`), 3 (new `player/answerSpace.ts` + `player/kernel.equivalence.test.ts`, a math oracle independent of `gradeAnswer`, plus diagnosis closure from below), 7 (standards regex in `dag.test.ts`; every item skill ∈ SKILL_DAG) and 8 (item floor 24 with the 3 legacy overrides).
- `validateContent`: timer-key rejection (the regex must not match `hour` or `minute`), `checkKind` payload rules, the id prefix rule, and `step === target − start`.
- `scripts/godot-data.ts` projection (section 2.1) + `godot-data.test.ts`, then `npm run godot:data` (story.json loses 32 chain/leap records).
- `e2e/fit-probe.mjs:20` and `e2e/features.spec.ts:57` read regions from `godot/data/skills.json`. Note: that file is now **projected** and will not list jaguar_rocks or hammock_hollow, so **export `scripts/regions.json` from REGIONS instead** (new, written by `godot:data`).
- `npm run narration:lines`. Record the pending count by speaker in the commit message.

*F0.5 and F0.6 as built (2026-11-03). Where the build differs from the text above, later steps follow this note:*
- **Skill metadata.** All 17 `SkillNode`s carry `domain`, `grade`, `standards` and `topic`. `Grade` (with `PK`) lives in
  `story/types.ts`; `mastery/dag.ts` imports it type-only. Each Mathling's `concept` is its skill's `topic` (a catalog
  test holds them equal). New topics: count_sequence "Counting from any number", one_more_less "One more, one less",
  compare_numerals "Comparing numbers", subitize "Quick looks", join_separate_10 "Adding & taking away",
  story_problems_10 "Story problems", number_bonds_10 "Two parts, one whole", within_5 "Facts to 5",
  unknown_position "Missing numbers". `mastery/dag.test.ts` pins the full edge list.
- **Places.** Jaguar Rocks keeps its designed `need` and `props` (about quick looks; `need` is shown nowhere today).
  Its topic ("More & Less") and its `thanks` ("You found one more, one less, and the bigger number!") are interim:
  under the goal rule below, one more, one less and comparing numbers help it before Quick looks ships, so the
  quick-looks thanks ("You saw how many in one quick look!") returns with the topic in 1b. Lily Pond's `warmUp` lists `count_sequence`, which is not in Lily Pond's prerequisite
  closure until `count_on` lands in 1b, so the story test checks that a warm-up skill is an engine skill homed in a
  live place, is not one of the place's own, and never needs one of them (not "is in the closure").
- **Journey.** Interim stages inside the box the four painted stages span, so `mapPlacement` is unchanged (tested):
  landscape Jaguar Rocks (1460, 348) at stop 6, Hammock Hollow (1200, 608) at stop 4; portrait (710, 938) at stop 7
  and (730, 1278) at stop 3. Found by a search over the painting, measured against the real card sizes in the
  browser: on tablets and laptops no guide or card touches another station, card or Newton at any stop
  (`journey.test.ts` holds it with a conservative card width); on all eleven fit and live viewports no station's or
  signpost's tap centre is covered. On phones some cards still sit over a neighbour's guide or card (the cards are
  a third of a phone map's width): **P2's label chip** (at most 1.6 times the guide's width, two lines, collision
  nudge) is what clears them. The first spots tried hid Seesaw River's card on 1024x768 and on every sideways phone.
  Seen live: at 390x844 Newton stands over the MATH pill of Hammock Hollow's card, and at 667x375 the Hammock
  Hollow and Seesaw River cards stack a few pixels apart beside Zen. **INT check:** on the six fit phones, no
  station card's subject pill is covered by Newton or by another card (an `elementFromPoint` probe at the pill's
  centre, beside `check:fit`'s tap-centre check).
- **No items yet.** Jaguar Rocks and Hammock Hollow have no items until P3/P4/P5 land, so their sessions serve
  nothing and the shell shows the existing empty-state screen ("Nothing to practise here right now..."): no crash, no
  fallback to the whole CONTENT. `shell/session.test.ts`'s region tests iterate the regions that have items and check
  the others serve null, so they flip by themselves as items land. That screen was unreachable before; its long line
  makes Newton's bubble as wide as the row, and the bubble's pop (`jg-pop`, from its bottom-left corner to about
  108% of its width) passed the frame's right edge. On a busy machine Chromium can keep that widest moment in the
  screen's `scrollWidth` after the pop ends, which `check:fit` read as 6-47 px of clipping on some phones (a forced
  relayout reads 0; nothing is cut at rest). The row now keeps 8% of room on its right, so the pop stays inside the
  frame on every phone. `e2e/fit-probe.mjs` accepts the empty-state screen, and measures the map 1.2 s after it
  appears, once the stations' entrance (`jg-card-in`, 620 ms plus 80 ms a station) has settled.
  **Interim, until each place's first items ship:** the empty-state copy ("Come back later and there will be more to
  review!") is written for a place with nothing due, and reads oddly for a place a child has never played; the
  stations stay tappable (D1). The grown-ups' World key counts only places with at least one activity as "Playable
  now" (`world/state.ts`), so it reads 4 today and 6 once both places have items. No copy change was made, since the
  screen is unreachable again once P3, P4 and P5 land.
- **Rewards.** Stickers 28, characters 17, backgrounds 6 (`REGION_VARIANT` keeps its four painted places; a place
  without a painting gets no background yet), catalogue 58. `STICKER_MILESTONES` [1, 3, 5, 7] and `THEME_MILESTONES`
  [2, 4, 6, 8] are kept (their ids are saved). FRIENDS: Sage [peeka, oneup, biggie], Zen [hopsy, bondi, fable, fivey],
  Beaker gains nexty, Pixel riddle, Palette (first skill of each place) peeka and hopsy. On existing saves Sage's and
  Zen's hearts now count their places' skills instead of the old cross-station lists: an owner-visible change.
  A skill sticker's picture and book page follow `SKILL_STICKER_ORDER` (the order skills joined each place, new
  skills last), not the teaching order in `REGIONS`, so inserting count_sequence second at Banana Grove repaints no
  sticker a child owns (a test pins the eight pre-Wave-1a stickers to their 56bc625 art). A later wave that adds a
  skill to a place appends it to that place's list; the catalogue refuses to load otherwise.
- **What a place asks for, and stamps that stay (owner decision, default taken).** Opening the two places and
  inserting count_sequence and unknown_position into Banana Grove and Seesaw River made `storyState` and the place
  and land rewards need every skill of a place, items or not. Measured on a save with the eight first skills
  mastered: 4 stamps, the Jungle and Newton's compass at 56bc625, 2 stamps and no souvenir at `8f78a3c`; and since
  subitize has no kind until 1b, nobody could stamp Jaguar Rocks or finish the Jungle during 1a, and Newton's story
  asks pointed every advanced child at Jaguar Rocks for good. The default taken, mirroring section 2.3 item 5:
  - A place asks only for its skills that some item trains (`story/progress.ts` `placeGoal`, over
    `content/index.ts` `SKILLS_WITH_ITEMS`); a land is helped when every live place with a goal is. A place with no
    items is never thanked, named as the next place or visited. The place and land rewards use the same goal
    (`rewards/earn.ts` `placeSkills`, `landSkills`). The World key's "Playable now" uses it too.
  - A stamp once earned stays: `storyState` takes `placesKept` and `landsKept`, which `shell/App.tsx` reads from the
    owned thank-you stickers, place backgrounds and land sticker or map (`stampsKept`).
  - Effect today (no Wave 1a items yet): the eight-skill save shows its 4 stamps, the Jungle and the souvenir as at
    56bc625; the narration line set equals 56bc625's (4,621 lines, 0 pending), because the 24 lines this step had
    added were all moments of the two new places, which join the narration when their first items ship.
  - Effect after INT (every skill but subitize has items): the same save keeps its stamps, the Jungle sticker and
    map and the souvenir only through the stickers it owns. A save that mastered the eight skills before the
    rewards catalogue existed (2026-11-02) and never played since owns no thank-you stickers, and would show 2
    stamps and no souvenir until it masters count_sequence and unknown_position; it is awarded the stickers by its
    first session before the items ship, since the goal is then the eight skills. A fresh save can stamp Jaguar
    Rocks with one more, one less and comparing numbers, and finish the Jungle (sticker, map, souvenir, farewell),
    without subitize. When Quick looks ships in 1b, Jaguar Rocks asks for it too; stamps already earned stay.
  - Pinned by `story/story.test.ts` (the eight-skill save before and after Wave 1a's items, with and without owned
    stickers; a fresh save without Quick looks), `rewards/earn.test.ts` and `shell/App.test.tsx` (the journal keeps a
    stamp from an owned sticker). **Owner override:** to require every skill of a place regardless of items, drop
    the `placeGoal` filter (one function); to let stamps follow mastery alone, stop passing `placesKept`/`landsKept`
    from App. Either is a one-file change.
- **Shell and world.** `game/environment/JungleBackdrop.tsx` `regionVariant(id)` is the one fallback (the jungle path
  for an unpainted place); `shell/App.tsx` uses it at both call sites. `STATION_LOOK` keeps only `colour` and the
  spoken `practise`; `stationLabel(id)` reads subject and topic from the Place, and `world/LandView.tsx` reads them
  from the Place too. `FIRST_TRY_CHEER`: Jaguar Rocks "You looked closely!", Hammock Hollow "You took your time!".
  `placement/placement.ts` `PLACEMENT_GATES` replaces `gatewayOrder` (deleted); passing adding within 20 now also
  seeds join_separate_10 and number_bonds_10.
- **Invariants.** `VARIETY_PENDING`, `ITEM_FLOOR`, `MIN_KINDS_PER_SKILL` and `MIN_KINDS_PER_PLACE` live in
  `content/kinds.ts` (F0-only); `KindMeta` gains `concreteOnly` and `minItems`. Invariant 2 computes the tiers a child
  can reach through `effectiveLevel` and `clampTier`, not the authored tiers. The item-floor overrides are pinned to
  the three legacy kinds: a package that needs one asks the owner, and INT edits the pin.
- **make_ten's second kind (P4).** INT's exact `VARIETY_PENDING` list leaves `fluency.make_ten` out, so it must reach
  two kinds in 1a. Its second kind comes from P4: tag every whole-10 item of Under the Leaf (#33 hidden) and Coconut
  Spill (#32 spill) `skills: ["operations.number_bonds_10", "fluency.make_ten"]` (home skill first, so `regionOf`
  keeps them at Hammock Hollow), then drop make_ten's `VARIETY_PENDING` entry. If P4 ships no whole-10 items, INT adds
  `fluency.make_ten` to the exact list with a wave and a reason instead.
  **As built, wave review (2026-11-04):** spill items train `operations.number_bonds_10` only (a spill finds no
  complement), so make_ten's second kind is Under the Leaf's whole-10 items alone: still two kinds, so
  `VARIETY_PENDING` is unchanged. Neither of them masters make ten (`content/kinds.ts` `mastersSkill`); since the
  fix-verify pass (2026-11-05) `ONE_MASTERING_KIND` lists `fluency.make_ten` with Make a Ten First (#37) as its
  second mastering kind, and Coconut Spill is `supportOnly` for number bonds as well.
- **Closure from below found two dead tags.** Leap Frog declared `numberline.added-not-subtracted` but only leaps
  forward: dropped from its list. `equality.operator-on-equals` is dead on every whole-side balance item (the
  expression's sum is the key); it stays declared, in the exact `UNPRODUCED` ratchet in
  `player/kernel.equivalence.test.ts`. **P4:** once Mystery Stone's operand boxes produce it, drop it from
  `PRODUCIBLE_BALANCE["balance_equation:default"]` and delete the ratchet entry (its correction stays, produced by
  any_slot).
- **Rules every package's items must pass** (`validateContent`): a kind's own field only on that kind (`prefill` on
  fill_to and join, `scatterSeed` on scatter, `whole` on spill and hidden, `supply` on bundle, `unknown` on turnaround
  and any_slot, an interval other than 1 on decades); fill_to one more or one less than its prefill; join
  1 ≤ prefill < target ≤ 10; scatter 1 to 10 in one frame; the frames hold the biggest count; decades on its
  interval's ticks; count_on_from and decades forward, count_back backward; bundle `supply` of `rods: 0` and at least
  `value` units; within_5 numbers 0 to 5; turnaround `a + b = b + a` with a ≠ b and an `unknown`; ids
  `${type}:${variant}-…`; no timer keys.
- **Godot.** The projection holds only default-kind items, so `skills.json` is byte-identical to its pre-F0.5 state
  and `story.json` loses exactly the 32 chain/leap records. `scripts/regions.json` holds all six live regions with
  their guides.
- **Bundle.** The entry chunk is 186,144 B gzip after F0.6, the map and shell fixes and the goal rule (97% of
  191,350 B: 5,206 B of headroom), less than the 5-11 KB the scouts estimated for the 13 kinds: expect D5's lazy
  split before INT.

### Parallel packages (after F0; disjoint file ownership)

| Pkg | Scope | Owns (create or edit; no other package touches these) | Size |
|---|---|---|---|
| **P1 Engine** | Readiness cost in selection (W0-4: `NOT_READY_COST` 0.25, mean over item skills); on-ramp (W0-7: `Session.presentation()`, lowest rung, concrete, `hintStart: strategy`, warm-ups when prediction < 0.5 capped at 2 in a row, offer after 3 first-try misses); band-sorted ladders (CP-6); kind rotation and first-of-kind worked demo with guided attempts (EW W1a-7); `factKey` and `bktParamsFor(kind)` (CP-14); offer lines through `sessionLines()`. | `shell/session.ts`(+test), `shell/sessionLines.ts`, `mastery/evidence.ts`(+test), `mastery/kinds.ts`(+test, new), `mastery/calibration.ts`(+test), `mastery/select.ts`(+test), `player/lifecycle.ts`(+test: `ladderStep(miss, start)`, worked still only at miss ≥ 4), `player/useActivityMachine.ts`, `player/ActivityPlayer.tsx`(+test: `demonstrate`, `hintStart`, `cpa` override), `shell/App.tsx` (presentation wiring + offer bubble), `game/guides.ts`(+test: host-region board override; voice stays the item's guide) | L |
| **P2 Map + rewards** | `newtonsPick()` (W0-6; fringe counts only skills with items; reason sentence free of BANNED_CHILD_WORDS); `WorldMapView` `suggested` prop + leaf trail (a still ring under reduced motion or calm mode) + label chip §3.2 (subject icon + MATH, Atkinson 16-20 px, 70% plate, ≤ 1.6× guide width, 2 lines, collision nudge, calm hide-until-focus, spoken "Banana Grove. Math, counting."); pick and label lines through `mapLines()`; `ParentArea` `pick` prop; Playwright map spec (W0-10); name-only Mathling card (W1a-5). | `world/pick.ts`(+test, new), `worldmap/WorldMapView.tsx`(+test), `worldmap/mapLines.ts`, `world/pieces.tsx` (only if `SubjectIcon` needs a size prop), `parent/ParentArea.tsx`(+test), `e2e/map.spec.ts`(new), `e2e/helpers.ts`, `rewards/rewardTypes.ts`, `rewards/rewardArt.tsx`, `rewards/ChooserView.tsx`, `rewards/rewardCatalog.ts`(+test) | M |
| **P3 TenFrame family** | #3 scatter (organiser + `NumberChoice`), #4 fill_to (removable prefill), #30 join (locked prefill counted in the total). Tags: `count.double-counted`, `count.skipped`, `onemore.no-change`, `onemore.wrong-direction`, `join.repeated-start` (+ `tenframe.off-by-one`). | `scenes/tenFrameScene.ts`(+test), `manipulatives/TenFrame.tsx`(+test), `manipulatives/NumberChoice.tsx`(+test, new), `content/generators/tenFrame.ts`, `content/hints/tenFrame.ts`, `content/corrections/tenFrame.ts`, `player/diagnosers/tenFrame.ts`, `game/stories/tenFrame.ts`, `manipulatives/sentences/tenFrame.ts`, `game/pieces/{Firefly,Froglet}.tsx`, `game/decor/tenFrame.tsx`(new) | L |
| **P4 MakeTen + Balance** | #33 hidden (whole 2..10, leaf cover via `drawnAs` snaps), #32 spill (`partition` grader branch: 2 parts, each ≥ 1, sum = whole, not the shown split in either order), #42 turnaround (locked operand prefill, `[equality.relation]`), #44 any_slot (operand unknown; `? − b = c` abstract-only via `tiersFor`). Tags: 5 `bond.*`, `properties.turnaround-unknown`, `equality.wrong-operation`. | `scenes/makeTenScene.ts`(+test), `manipulatives/MakeTen.tsx`(+test), `scenes/balanceScene.ts`(+test), `manipulatives/balanceLayout.ts`, `manipulatives/BalanceScale.tsx`(+test), `player/kernel.ts` (partition branch only)(+test), `content/generators/{makeTen,balance}.ts`, `content/hints/{makeTen,balance}.ts`, `content/corrections/{makeTen,balance}.ts`, `player/diagnosers/{makeTen,balance}.ts`, `game/stories/{makeTen,balance}.ts`, `manipulatives/sentences/{makeTen,balance}.ts`, `game/decor/makeTen.tsx`(new) | L |
| **P5 NumberLine + BaseTen + Compare + Fact** | #7 count_on_from (start ≥ 6), #8 decades (`interval` 10), #9 count_back (start 11..20; the `max(10, start, target)` fix), #52 bundle (`supply` units-only, 10..33, `UNIT_HOMES = units + 10`), #15 numerals (Counters reads `cpaLevel`; skills `[compare_numerals, compare]`), #28 within_5. Tags: `count.restarted-at-one`, `skip.lost-place`. | `manipulatives/numberLineLayout.ts`, `scenes/numberLineScene.ts`(+test), `manipulatives/NumberLine.tsx`(+test), `scenes/baseTenScene.ts`(+test), `manipulatives/baseTenLayout.ts`, `manipulatives/BaseTenBlocks.tsx`(+test), `manipulatives/Counters.tsx`(+test), `manipulatives/FactRecall.tsx`(+test), `content/generators/{numberLine,baseTen,compare,fact}.ts`, `content/hints/{numberLine,baseTen,compare,fact}.ts`, `content/corrections/numberLine.ts`, `player/diagnosers/{numberLine,baseTen,compare,fact}.ts`, `game/stories/{numberLine,baseTen,compare,fact}.ts`, `manipulatives/sentences/{numberLine,baseTen}.ts` (computed `maxDigits`), `game/pieces/Cane.tsx`. Do not edit `sandbox/*` (default `interval` 1 and the default tray must keep working). | M/L |

Rules for every package:
- Clear its own kinds' `pending` flags.
- Order generator output easiest first.
- Put the home skill first in `skills` (`regionOf` picks the first one found).
- Never change legacy copy or a legacy speaker.
- Run `npm run narration:lines` + `npm run godot:data` before merge, and regenerate (never hand-merge) on conflict.
- Copy must be ≤ 14 words per sentence, with no BANNED_CHILD_WORDS and no idioms.

### INT — Integration and verification (single owner; size M)
- Wire Newton's pick into `shell/App.tsx`: compute `newtonsPick`, pass `suggested`, persist `recentAreas` (≤ 2, newest first) in `startRegion` under a new settings-store key, keep `row.lastSeenAt` at `App.tsx:235-237`, and pass `pick` to ParentArea.
- Make the ratchets exact:
  - `VARIETY_PENDING` should equal subitize, compare_numerals, within_5, unknown_position, join_separate_10, story_problems_10 (each with a wave and reason).
  - No `pending` kinds.
  - The item floor holds for all shipped kinds.
- Regenerate `lines.json`, `pending.json` and `godot/data/*.json`.
- Run `npm run verify`, `npm run knip`, e2e (shim, `--workers=1`, visual excluded), `npm run check:fit` and `npm run lhci`.
- `npm run budget`: if the entry chunk exceeds 191,350 B, stop and take the owner's choice: re-baseline with the dated header block, or the lazy split. Note that `story/lands.ts` is eagerly imported by `story/progress.ts`, `rewards/earn.ts`, `rewards/rewardCatalog.ts` and `world/state.ts`, so lazy-loading it is not a one-line change.
- Update CLAUDE.md (no locks, no `ALL_AREAS_OPEN`, ledger, kind model, 6 live stations, counts, `NARRATION_RATE` 0.7) and `docs/curriculum/architecture.md` (deferrals, interim edges, the unknown_position ← missing_addend contradiction).
- Hand Tyler:
  - the pending-line count by speaker, for `npm run narration:build`;
  - `world-map-*-{linux,win32}.png` regeneration (win32 only on Windows);
  - `bash godot/tools/verify.sh --tests-only` (it should now pass, since the chain/leap mismatch is gone).

Dependency graph: F0.1 → F0.2 → F0.3 → F0.4 → F0.5 → F0.6 → {P1, P2, P3, P4, P5} → INT.
P3, P4 and P5 are independent of P1 and P2. INT needs all of them.

---

## 4. Shared files that remain after this plan (all sequenced)

- `shell/App.tsx`: F0.2 (lock removal) → P1 (presentation, offer bubble, demonstrate) → INT (Newton's pick wiring).
- `worldmap/WorldMapView.tsx`: F0.2 (locks) → F0.5 (subject/topic from Place) → P2 (pick, chip).
- `shell/session.ts`: F0.1 (pin test) → F0.2 (locks, never-null) → P1.
- `player/ActivityPlayer.tsx`: F0.4 (`clampTier`) → P1.
- `game/guides.ts`: F0.5 (regions, variant rules, themes) → P1 (host override).
- `game/story.ts` / `game/art.tsx`: F0.3 (split) → F0.4 (skins) → F0.5 (cheer). Families edit only `game/stories/<family>.ts`.
- `player/kernel.ts`: F0.4 (answerKey, partition type) → P4 (partition branch).
- `rewards/rewardCatalog.ts`: F0.5 (counts, backgrounds) → P2 (name-card).
- `audio/lines.ts`, `content/index.ts`, `content/kinds.ts`, `core/kind.ts`, `core/types.ts`, `content/schema.ts`, `story/lands.ts`, `mastery/dag.ts`, `rewards/catalog.ts`: F0 only.
- Generated: `scripts/narration/{lines,pending}.json`, `godot/data/{skills,story}.json`, `scripts/regions.json`. Every package regenerates them; never hand-merge.
- Tyler-only: `public/audio/narration{,-mouth}.json` (prune orphans only through the W-N3 procedure), `e2e/visual.spec.ts-snapshots/*-win32.png`.

## 5. Gotchas a later engineer would hit
- The narration manifest: `audio/lines.test.ts:128/149`. The speaker is part of the line id (`audio/lineId.ts`), so moving a kind to another guide re-keys all its clips. `render.py pack()` re-packs the whole sprite, so never commit `narration.json` from anywhere but Tyler's machine.
- Godot: `test_parity.gd` checks both directions; `step === target − start`. GUT is local-only.
- `content/schema.ts` is `.strict()` and validated at import, so a bad row stops the app from booting.
- Ids are the persistence key (attempt log, Elo, solved sets, DSR facts) and nothing validates them except F0.1's freeze test.
- CONTENT order per skill is the range ladder until P1's band sort lands.
- A REGION with no journey stage crashes `Station`; `JungleRegionId` is a closed union.
- The worked hint rung reveals the answer: demo attempts must be `guided` and skipped by BKT, Elo and solved sets.
- Removable prefill: `placePrefill` must run after `createScene` (tray origins); `useInteraction` measures `touched` from the post-build version.
- e2e on this container: Playwright 1.58.1 wants chromium-1208 (shim it); run with `--workers=1`; the phone seesaw (`physics.spec.ts` "a seesaw loaded past its end stop" (line 74 until 2026-11-05, line 86 since)) is a known red; visual snapshots only on docker/Tyler.
- The bundle entry is at 95%; `TOTAL_JS_BUDGET` counts lazy chunks too.
- Knip fails on exports that lose their last importer (`LockIcon`, `isUnlocked`, `regionUnlocked`, `startStation`, `ALL_AREAS_OPEN`) and on new unused exports.
