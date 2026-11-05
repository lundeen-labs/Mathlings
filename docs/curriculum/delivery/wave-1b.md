# Wave 1b: delivery contract

**Status:** contract, 2026-11-05, revision 2. Built from four read-only scouts of `f95f5cd` (content and pedagogy,
runtime additions, engine/world/rewards with a learner simulation and a prototype, triage/gates/budget), the planner's
own checks of their load-bearing claims (section 2.4), and two adversarial critiques of revision 1 (feasibility and
ownership; pedagogy, evidence and accessibility), each item checked against the code and either applied or rejected
with evidence (section 2.5). This document wins over `docs/curriculum/architecture.md` wherever the two differ for
this wave; INT-3 folds the differences back into the architecture doc. Scout and critic notes (exact line references;
read them for detail, but this contract decides): `/tmp/claude-0/-home-user/d53321a8-e776-591a-ac22-419bc8effcae/scratchpad/wave1b/{content,runtime,engine,triage,critique-feasibility,critique-pedagogy}.md`,
the engine scout's simulation, prototype and baseline in `.../wave1b/engine/` (`baseline-head30.json` is the
f95f5cd baseline), the pedagogy critic's models in `.../critic-ped/*.py`, the triage scout's bundle data in
`.../wave1b/triage/`.

**Scope** (architecture §5.3, Wave 1b): the other eight starred kinds, each with one small runtime addition:
#6 Jaguar Spots, #31 Hop Off the Log, #36 Pond Reflection, #38 Count On From the Bigger, #43 Fair Seesaw?,
#50 Nest Story, #53 Another Way to Build and #67 Which Is Heavier?. The `count_on` skill joins the graph with its
`add_within_20` edge restored. `within_5 <- subitize` is restored, and Jaguar Rocks' topic becomes "Quick Looks".
**Exit check:** 30 kinds (22 + 8), all 20 engine skills with items, no kind pending, every gate in section 1 green,
and every new kind passing the learner simulation (section 3.3).

**What Wave 1a taught, and where this plan encodes it:**

| Lesson | Encoded in |
|---|---|
| Never trust a shipped kind until a learner simulation shows the selector serves it as learning and that it is real evidence for its skill (`pGuess`, `supportOnly`, `mastersSkill`, `ONE_MASTERING_KIND`) | A tracked simulation harness (F1), a frozen baseline (F7), and criteria SIM-1 to SIM-10 (section 3.3). Heuristic learners are run **in isolation** (the home skill's other mastering kinds removed), with a positive control, so a gate can neither pass by accident nor pass by making a kind unmasterable. Every kind that is a skill's only evidence also needs **one right answer per facet** (E24) |
| A live read-out that tells the child the answer before Done is not evidence | Rule R-NOREAD (section 3.2) with a render test per kind and tier; judge kinds are graded only from their choice row (F4) |
| On a sideways phone, pads and panels collide | `npm run check:kinds` (F6) on every kind and tier at 6 sizes and 3 states; the ask bubble lets presses through on short screens (F5) and the hint panels dock (F7), so the gate can be met by a package |
| Every new spoken line lands in the pending ledger and waits by its estimated length | Rule R-VOICE (section 3.2); strategy praise and numerals are enumerated in `audio/lines.ts` (F4, F5) |
| Total JS has 700 B left (`scripts/check-bundle-budget.mjs`: entry 191,350 B gzip, `TOTAL_JS_BUDGET` 252,850 B) | Decision E1 |
| A supporting kind can take over a skill (1a's Coconut Spill capture) | E16 (a): the `recordKind` fix in F1, a regression test, SIM-6. E11: Hop Off the Log does not tag story problems at all |
| Cross-package seams found late (INT-2 in 1a needed 29 commits) | F3-F5 land every known shared seam up front; F7 re-runs Wave 1a's scratch-landing check (stub items per package, full suite) before the fork |
| A commit that does not typecheck on its own (`6c4ead8`) | Rule R-BISECT (section 3.2); F3 is one commit by construction |

## 0. Decisions taken for this wave

Tyler asked for the whole roadmap and to proceed without waiting on each open question. These are the defaults.
Each can be overridden later without rework beyond the files named.

| # | Decision | Taken (and why) |
|---|---|---|
| E1 | **Total script budget** | **Re-baseline `TOTAL_JS_BUDGET` at INT-3**, with a dated, reasoned header block in `scripts/check-bundle-budget.mjs`, following the file's own rule (measured + 15%, nearest 10 B). The header lists the wave's growth by step and the trims taken. The entry budget (191,350 B), `UNNAMED_JS_BUDGET`, Howler, Workbox and stylesheet budgets are **unchanged**. Why: 700 B were left at f95f5cd; Wave 1a cost about 1,600 B per kind all in; 1b projects +16 to +24 KB, while behaviour-free trims recover at most about 4.6 KB (T1 + T2). **F2 lands trim T1 anyway**: `story/lands.ts`'s unread `factSource`, `need` and `catchphrase` move into a test-only sidecar, as `5fbcac7` did for `story/artDirection.ts` (2,540 B measured off the entry and the total, no behaviour change). **From F1 until INT-3, `npm run budget` may fail on the TOTAL JS line only.** Every other line must pass, including the stylesheet (10,960 B; 9.57 kB used at f95f5cd, so about 1.4 KB of room): every step and package reports the budget table with per-chunk **and CSS** deltas against its base, and a stylesheet or entry over budget stops the step (report it; E1 does not cover it). Nobody but INT-3 edits the budget script. **If Tyler answers "trim first"**, INT-3 also lands T2 (the nine small lazy screens grouped into three chunks, about 2.1 KB estimated) and asks him about T3 (count the native-only chunks under their own budget), then re-baselines by what remains. T4 (`zod/v4-mini`), T5 (zod out of the runtime) and T6 (per-family lazy copy) are Wave 2+. The plan works either way: no step depends on the TOTAL line passing before INT-3. |
| E2 | **Kind keys** | Eight variant words, declared once in F3: `compare_quantity:spots` (#6; `counters` is not a type, Counters is `compare_quantity`'s renderer), `ten_frame_build:separate` (#31), `ten_frame_build:double` (#36), `number_line_jump:count_on` (#38), `balance_equation:true_false` (#43), `ten_frame_build:story` (#50), `base_ten_compose:another_way` (#53), `balance_equation:heavier` (#67). **#50 is `story`, not the catalogue's `within_5_story`**: its skill is `story_problems_10` (K.OA.2, within 10), and a "within 5" word would misname it once its 6-10 rungs ship. Ids `${type}:${variant}-<params>` (R-IDS). |
| E3 | **Skill graph** | Three new `SkillNode`s, all homed in live places: `fluency.count_on` (label "Count on from the bigger number"; prerequisites `number_sense.count_sequence`, `operations.join_separate_10`; OA, grade "1", ["1.OA.5"], topic "Counting on"; Lily Pond), `fluency.doubles_near` ("Doubles and near doubles"; prerequisite `fluency.count_on`; OA, "1", ["1.OA.6"], "Doubles"; Lily Pond) and `measurement.attributes` ("Heavier and lighter"; root; MD, "PK", ["P-MATH 9", "K.MD.1", "K.MD.2"], "Heavier & lighter"; Seesaw River). Restored edges: `add_within_20 <- [make_ten, count_on]` and `within_5 <- [number_bonds_10, subitize]`. The interim-edge comment (`mastery/dag.ts:27-33`) shrinks to `compare_numerals <- compare` and the `unknown_position` contradiction. `playableGraph` drops prerequisites with no items, so nodes and edges change no session until items land. |
| E4 | **Homes and order** | `REGIONS` (`rewards/catalog.ts:46-68`): Lily Pond `[make_ten, count_on, doubles_near, add_within_20]` (teaching order; Palette's first skill stays make ten). Seesaw River gets `measurement.attributes` **appended last**: `[relation, unknown_position, attributes]`, because `rewards/friends.ts` Palette "grows with the first skill of each place", and putting it first would take a heart from every child who owns Equa. Newton's pick names it either way. `SKILL_STICKER_ORDER` **appends** (the catalogue throws at import otherwise). |
| E5 | **New Mathlings** | Id = lowercase name, permanent (D6 rule). **Onny** (count_on, "Counting on"), **Twinny** (doubles_near, "Doubles"), **Hefty** (attributes, "Heavier & lighter"), appended to `MATHLINGS`, all name-only cards. Display names may change later; ids may not. `PRACTICE` phrases for each. `FRIENDS`: Rhythm += onny, twinny; Pixel += hefty. Catalogue: stickers 31, characters 20, backgrounds 6, themes 7, total 64. `STICKER_MILESTONES` and `THEME_MILESTONES` unchanged (saved ids). |
| E6 | **Tags dropped, renamed or deferred** | #31 drops `take_away_10` (a Coral Reef skill, not in `SKILL_DAG`; K.OA.1's "take from" is `join_separate_10`'s) **and `story_problems_10`** (E11). #53 drops "regrouping readiness" (not a skill). #6 drops `cardinality` (it would put Sage's cards in Banana Grove's pool; cardinality has three mastering kinds). #50 drops `story.keyword-add` (keyword traps are #45's, Wave 2). #36 drops `doubles.not-used` (only timing would show it, and timers are banned) and `fact.off-by-one`; it uses its own pad-safe `doubles.off-by-one` instead of `tenframe.off-by-one` (whose copy, "let's count them one more time", `content/corrections/tenFrame.ts:9-15`, is wrong on an abstract-only pad item with nothing to count). #43 does **not** reuse `equality.operator-on-equals` (its rendered copy says "level", a banned child word) and names its side slip `equality.chose-smaller-side`, not "down-side-swapped" (a miscount produces the same answer, so the tag must not claim a physics misconception). #53 adds `pv.ones-digit-kept` (E15). #38's `count_on.*` tags are **strategy tags**, never misconception tags (no correction, not in `PRODUCIBLE_TAGS`). |
| E7 | **Warm-ups and placement** | Hammock Hollow `warmUp` += `number_sense.subitize` (F2), in the same wave as the restored `within_5 <- subitize`, or Five-Finger Facts stays not ready for every child who never played Jaguar Rocks (the engine scout measured the fix). The new offer line ("Want to try Jaguar Rocks for a bit?", Newton) appears only once Spots has items. `PLACEMENT_GATES` unchanged; the PreK subitize gate waits for Peek Basket (#5, Wave 2). Passing the facts-to-20 gate now also seeds `count_on` and `count_sequence` (prerequisite closure). |
| E8 | **#43 Fair Seesaw? redesigned** | **A three-way judgement**: "Does it balance? Or which side goes down?" Three 56 px DOM buttons below the seesaw, each with an icon and a distinct accessible name: **"It balances"** (beam-flat icon; never "level"), **"The left side goes down"** and **"The right side goes down"** (arrow icons, under their pans). The answer is a `choice` (`"equal"`, `"a"`, `"b"`), pGuess 1/3; a **mastering kind** for `equality.relation` (its third). A two-way judge would be a one-in-two guess, which 1a's rule makes `supportOnly`, and a supporting kind is never served as learning to a child doing well. **The written sentence ("3 + 4 = 7 + 2") sits on the beam at every tier**; C adds stone piles and P marks under each side, so the concrete tiers are a model of the sentence, not Bigger Bunch's pile comparison (1.OA.7 at every tier). **The stones wait off the pans, unweighted, until the verdict**; the choice is committed first, then the renderer moves the stones on with F5's **silent** move (no drop events, so no live "placed" messages and no "child is already trying" signal) and the beam shows the consequence in the celebration or after a miss (a held beam rests at its loads' tilt, `game/physics/lever.ts:56-70`, which would show the verdict). The read-out and Pixel's colour stay empty until the verdict. Every operand and side value is within 10. Content shares (F3's cross-item test): true items 30-40%, false items split between "a" and "b" within one item. Tiers C/P/A (A = the sentence and the same three buttons, not the number pad; F5 `answeredOnPad`). At least 41 items, so the rotation order (`rotationCost`) reaches it second after Make It Balance. If SIM-3(b) shows it only in stretch, INT records it in architecture §6 with the numbers. |
| E9 | **#67 Which Is Heavier? redesigned** | **The beam tips live: it is the measuring tool** (K.MD.2). Named objects alone could be answered from world knowledge, or from remembering pairs, without looking at the seesaw, and a silhouette still shows what an object is. So: **at least half the items, including every item in the hardest third, compare two closed containers** (`basket`, `sack`, `box`, drawn at sizes chosen independently of the hidden mass, mass per item), where only the beam tells; named objects (feather, leaf, banana, nut, mango, coconut, pineapple, stone, each with one fixed mass across items) are the congruent warm-up rungs. The answers are **one picture button under each pan** (that side's object or container, plus a down-arrow for a "heavier" ask and an up-arrow for "lighter") and a **"Same" button with a flat-seesaw icon**, as a `choice`, pGuess 1/3; accessible names "The coconut is heavier", "The left basket is lighter", "They weigh the same". **The three buttons are enabled only while both things are on the pans**, so every miss happens with the beam showing, and the ask says "Put both on the seesaw." first. The text read-out and Pixel's colour are off; a screen-reader child hears the tilt as the measurement ("The left side is lower") once both are on. Tiers C (drawn objects and containers) and P (plain boxes, no detail); no abstract tier (no number). Content shares (F3's cross-item test): containers ≥ 50% and every hardest-third item a container; heavier and lighter asks each ≥ 35%; "same" pairs 20-30%. Facets heavier / lighter / same (E24). Masses are whole numbers 1-4, carried as the item's `left`/`right` numbers. |
| E10 | **#6 Jaguar Spots** | Sage's target card plus **four option cards**, all plain `<button>`s (Counters' model: Tab reaches each card, a tap or Enter commits `{ kind: "match", option }`; no radio semantics and no focusable children, so axe `nested-interactive` cannot fire). Forms: dice (counts ≤ 6), ten-frame, fingers, row, scattered (clusters of at most 4, from a seed). **Counts 2-8** (perceptual to 5, conceptual 6-8 in structured forms), so `subitize` stays the PreK "quick looks" node (`mastery/dag.ts:141-149`); extending to 9-10 is an owner decision with the node's K reading (E25). **Tiers C (jaguar spots) and P (plain dots) only**: a numeral target ("Which card shows 9?") is cardinality (K.CC.4), not a quick look, and `diagnose` cannot see the tier to keep the "same look" correction off it. **Content rule** (F3): exactly 4 options, exactly one with count `a`; every option count within ±2 of `a`, at least two at ±1; at least one wrong card in the target's form (the same-look bait); and in 20-35% of the kind's items (F3's cross-item test) **the right card is also in the target's form, in another arrangement** (another seed, another finger split, a frame filled another way; dice has one arrangement, so a dice target never has a dice right card), so "avoid the target's form" is not a strategy. **`KIND_GUESS` 1/3**, not 1/4: the honest guess of a child who narrows to the cards near the target. **Accessible names** describe each card as at least two parts in number words ("a die face: two, one in the middle, two"; "a ten-frame: top row full, two below"; "loose spots: a group of three and a group of two"; a single row of four is "a row: two and two"), which is the screen-reader equivalent of seeing the structure, and **never contain the card's own total** as a digit or word (a test over every item). No numerals on cards at C or P. No time limit: this is conceptual subitizing, as architecture §6's Peek row anticipates. Facets scattered / structured target (E24). |
| E11 | **#31 Hop Off the Log** | `prefill` frogs sit on Zen's log as **removable** pieces (`placePrefill` after `createScene`), their homes pond spots (`homeLabel: "in the pond"`, `demoTakesOut: true`). The child takes `k` off, then answers "How many frogs are left?" on `NumberChoice`; **the numeral is graded, not the board** (the Firefly Count pattern). Results ≥ 1 (`NumberChoice` has no 0). **Skills `[join_separate_10]` only**, which it masters (join's second mastering kind, after Hop On the Log). Why not also story problems: a supporting kind still moves the skill's P(known) up to the 0.94 hold (architecture §6, "Left from the fix-verify pass"), so Hop Off would pump story problems and two Nest Story answers would finish it; the pedagogy critic's model has an always-adds and an always-takes child mastering story problems in 40/40 seeds that way. The content scout proposed `[join]` alone too (`content.md:205`). Log spaces and frogs are unnumbered. Tiers C/P/A ("7 − 2 = ?"). |
| E12 | **#50 Nest Story** | Add-to and take-from stories, result unknown, **within 10**, both directions on every kind of board: removable start birds in the nest **and** birds waiting on the tree branch that can fly in; every bird's home is the tree (`homeLabel: "in the tree"`, one label for the whole scene). Nest spaces: 5 when start ≤ 4 and result ≤ 4, else 10; the nest never starts full, an add-to result is always below the nest's spaces (so "fill the nest" is never the answer), and the branch holds `nestSpaces − start` birds (never exactly the change). The numeral is graded on `NumberChoice` ("How many birds are in the nest now?"). Tiers **C and P only**: the pad's sentence would name the operation the story asks the child to find. **One ask line per item, at most 15 words, ending in the question** ("Shh. 3 birds sleep in my nest. 2 more fly in. How many now?"); no line chaining. Skills `[story_problems_10]`; it masters it, so Fable becomes earnable. Facets add / take (E24). Add and take each ≥ 40% of the items (F3's cross-item test). |
| E13 | **#36 Pond Reflection** | **One ten-frame**: top row the bank, bottom row the pond. The child places the smaller addend's frogs on the bank; the pond reflects them (locked, non-draggable, `data.reflected`), and for a near double one more frog jumps into the pond. **Board items are `n + n` and `n + (n+1)` with totals ≤ 10** (one order: on the board both orders are the same picture), answered on `NumberChoice` (max 10); band 5 concrete, band 10 pictorial. **The reversed near doubles ((n+1) + n) and everything past 10 are abstract-only, on the pad** (`tiersFor`: a `double` whose target is over 10 or whose first addend is the bigger → `["abstract"]`, F3), so the skill's hardest third needs the fact without a picture. The reflection is **live at concrete** (the model) and **shown on Done at pictorial** (the child doubles from the bank). Payload `addends: [a, b]`, `|a − b| ≤ 1`, `target = a + b`. Skills `[doubles_near]`. Tags, checked in this order: `doubles.near-as-double` (said `2·min` on a near double), `doubles.doubled-bigger` (`2·max`), `doubles.half-only` (said one addend), `doubles.off-by-one` (pad-safe copy, "So close! Double it, then check again."). It feeds no fact schedule (not `fact_recall`). Facets double / near (E24). About 28 items (9 board, 19 pad). Why one frame: a 20-tile `NumberChoice` does not fit beside a board on a sideways phone, and the catalogue's two-frame form would need a two-digit picker. |
| E14 | **#38 Count On From the Bigger** | The sentence ("2 + 7") is shown and spoken; Rhythm waits off the line on a bank. Two **start cards**, lily pads showing the two addends **in written order, never sorted by value**, are 56 px DOM buttons (accessible names "Start on 2", "Start on 7") that carry Rhythm to that tick; a drag, tap-to-place or the keyboard is traced the same way (the scene's own `drop` events, `interaction/scene.ts:341-355`). **The ask never says which number to start on** ("Tap a lily pad to start. Then hop to the answer!", story bible rules 1 and 3, `docs/design/story-bible.md:174-176`). **`from` is the tick of the most recent start-card choice, or else the first tick Rhythm rests on after leaving the bank; later moves along the line never change it; a new start-card choice, or Rhythm sent home to the bank, resets it.** Strategy tags, a total mapping: `from === max(start, step)` → `count_on.from-bigger`; `=== min` → `count_on.started-smaller`; `=== 0` → `count_on.counted-all`; `=== target` → `count_on.direct`; anything else → `count_on.other-start`. Efficient: `from-bigger`, `direct`. **An inefficient first start is a BKT miss for `fluency.count_on` even with the right sum** (no solved credit, no kind-run success), and ordinary evidence for `add_within_20`; Elo, `missesInRow`, the hint ladder and Newton's offer stay on the sum's correctness. Why a miss and not "no evidence": with no evidence only the lucky starts are scored and all of them as successes, so a child who picks a start card at random masters `count_on` (pedagogy critic, 40/40 seeds, median 8 items; the engine scout's own table `engine.md:257-262` shows it). **The guess is per skill**: 0.5 for `count_on` (a two-way start choice), 0.1 for `add_within_20` (a position on the line). **Re-demonstration:** after 2 inefficient first starts in a row on count_on, the next count_on item opens with the guide's demonstration again (logged `guided`, F4), and the praise for an inefficient start names the faster one ("You got 9! Next time, start on 7: fewer hops."). A right sum from the smaller start is celebrated, never shown as wrong. Payload: `start` = the first addend as written, `step` = the second, `target` = the sum (`step === target − start`, the Godot pin). Smaller addend 1-3, bigger 4-17, **sum ≤ 19** (the line runs to 20, so the sum is never the last tick). Ladder: band 10 bigger-first and smaller-first interleaved, then band 20 **with both orders interleaved through the hardest third** (each order ≥ 1/3 of it, F3's cross-item test). Tiers **C and P only** (the pad cannot show where the child started). Skills `[count_on, add_within_20]`, mastering both (if SIM-2 at Lily Pond fails because the band-20 rungs move add_within_20's hardest third, Q3 marks `add_within_20` `supportOnly` in its `KIND_META` row and reports). The demonstration carries Rhythm to the bigger addend (`Scene.demoTo`, F5). Facets bigger-first / smaller-first, efficient starts only (E24). **Known limits (E25):** a child who flips a coin between the two start cards can still master in some seeds (the critic's model: 21/40 with every fix, his numbers about 2x generous); `direct` is credited because the kind cannot tell counting on in the head from counting all on fingers. |
| E15 | **#53 Another Way to Build** | "Make 34 with only 2 tens": **exactly one ten broken** (`tens = floor(value/10) − 1 ≥ 1`, so the ones are 10-19), values 20-99. **For this kind only:** the Ones zone holds up to 19, ten ones never regroup into a ten, and a ten can be broken while ones are present, by drag or by keyboard (pick a ten, choose the existing break target "ones zone, to break a ten into ten ones", `scenes/baseTenScene.ts:61-62,134`). The tray has enough rods for the usual build, so `pv.only-canonical` can happen. Graded on `tens === activity.tens` and the ones; the key is the ones (abstract "34 = 20 + ?"). Tags, in this order: `pv.only-canonical` (built the usual way), **`pv.ones-digit-kept`** (tens as asked, ones = `value mod 10`: the broken ten's ones forgotten; correction "One ten became ten ones. Put those ten ones in too."), `pv.tens-not-as-asked`, then `baseten.miscounted-ones` only when |ones − key| ≤ 2 (the default `diagnoseBaseTen`, `player/diagnosers/baseTen.ts:25-32`, would call 2 tens and 4 ones "miscounted tens" and say "count the tens again" for tens that are exactly as asked). Bamboo Bundler's automatic tie is unchanged (W1 stays an owner decision). Tiers C/P/A. Skills `[two_digit]`. |
| E16 | **Engine** | (a) **`recordKind` and `kindRunsFromAttempts` move a skill's run only on items whose kind can master it** (`mastersSkill`), in F1: at f95f5cd a 60% learner at Hammock Hollow is served Coconut Spill 30 times in a row as learning and number bonds are mastered on a spill (`mastery/kinds.ts:61-71` moves the run while `shell/session.ts:305` counts only mastering kinds). (b) **The guess is a table per kind, with per-skill overrides**: `KIND_GUESS: Record<KindKey, number>` and `SKILL_GUESS: Partial<Record<KindKey, Partial<Record<SkillId, number>>>>` in `mastery/kinds.ts`, read through `bktParamsFor(kind, skill)` (the compiler forces a row per kind; `nextState` already updates per skill, `shell/session.ts:321-325`). (c) **The selector predicts with the same parameters** (S1: `blendedSuccess`/`selectNextItem`'s `params` widened to `BktParams | ((a: Activity, skill: SkillId) => BktParams)`, used for learn selection, the warm-up rule, review, stretch and the logged `predicted`), **kept only if F1's simulation shows no regression** (SIM-1, SIM-2 against f95f5cd); otherwise reverted with the numbers. (d) **The engine scout's E1 rule** (new learning only from kinds that master the skill) is **not adopted in F**; an exact list of the kinds whose items carry a skill homed in another live place becomes an invariant (F2), so no 1b kind adds one silently. INT-1 may adopt E1 with numbers. (e) **Newton's tie-break stays REGIONS order** (pinned at INT-2). (f) **The strategy rule lives in one place** (`mastery/evidence.ts`, F4), shared by `submit`, `wouldMaster`, `solvedFromAttempts` and `kindRunsFromAttempts`, so a reload rebuilds what the live session had. (g) **The demonstration replays for a strategy kind** after `REDEMO_AFTER_INEFFICIENT` (2) inefficient first tries in a row (F4). |
| E17 | **Stamps (W8)** | Keep 1a's rule: a place asks for its skills with items (`placeGoal`), and a stamp once earned stays (`placesKept`/`landsKept`). 1b grows Jaguar Rocks', Hammock Hollow's, Lily Pond's and Seesaw River's goals. F2 adds a test that a save which finished the Jungle in 1a, owning its thank-you stickers, keeps its stamps, the Jungle and the souvenir. Existing saves meet the on-ramp at Lily Pond (count_on not ready) and Hammock Hollow (within_5 needs subitize) by design. Saves from **before the reward catalogue** lose more stamps now (four goals grow): that is the open §6 owner call, restated in E25. |
| E18 | **Speech** | **`NumberChoice` says a numeral when a tile is chosen by pointer** (not on focus, not on arrow keys: the radio group's arrow keys change the choice, `manipulatives/NumberChoice.tsx:1-12`, and a screen reader already reads "7, radio, 7 of 10"), in the item's guide's voice. F5 adds `audio/numerals.ts` and registers the numerals 1-10 for every guide that hosts a `NumberChoice` kind (lines dedupe by text and speaker), so the lines enter the ledger without predicting a package's tile count. Firefly Count gains this too. No line chaining (W2 later). New kinds' worked-rung captions are present tense; the legacy past-tense caption (S2) waits for Tyler's next render. |
| E19 | **The guide's corner on short screens** | (a) F5: **on short screens the ask and nudge bubbles let presses through** (`pointer-events-none` on the bubble body, `player/GuideCorner.tsx:62-66`; they hold no buttons), so a press on a control under the bubble reaches the control, and **a press on the board tucks the ask bubble**; the guide's button still toggles it, and the screen-reader copy of the ask stays. (b) F7: **the hint and correction panels dock on short screens** (beside the board, as Newton's offer already does, or in a corner the board's fit reserves; F7 picks by measurement), so after a miss no control's tap centre is under a panel. Why: architecture §6 measured the first ask covering 4-10 controls and the hint panels up to 10 on sideways phones, and the bubble itself takes the press today, so a board-press tuck alone frees nothing. |
| E20 | **Hop On the Log (#30)** | **Unchanged in 1b**. Adding "how many now?" would re-grade 45 shipped items and shift their baseline. `story_problems_10` therefore has one kind (Nest Story) and stays in `VARIETY_PENDING` with wave "2"; #30's question or #45 is the second (owner decision, E25). |
| E21 | **Copy changes at INT** | Jaguar Rocks: topic "Quick Looks" (the wave's brief), thanks "You matched spots in new shapes!" (process praise; nothing checks that a look was quick), grown-ups' teaches "seeing amounts in dot, finger and ten-frame patterns", its `STATION_LOOK` spoken sentence and play-together card about quick looks, and its sidecar `need` "Sage shows his spots. Find the card with as many.". Hammock Hollow thanks "You counted what came and what went!". **Seesaw River's topic becomes "Balance & Weight"** (a fresh visit now opens on Which Is Heavier?). The Jungle's `teaches` adds quick looks, counting on, doubles, and heavier and lighter. Every line these re-key is pending today (checked at INT-2 against `pending.json`), so no rendered clip is orphaned. |
| E22 | **Evidence gate** | The learner simulation (section 3.3) is a tracked harness (`scripts/sim/`, F1) with a baseline frozen at the F tip (F7). **The gate for "real evidence" is the named heuristic learners** (each kind's misconceptions, played as a policy), **run in isolation**: the home skill's other mastering kinds are removed from the pool, its supporting kinds are answered at their honest guess, other skills at 75%. Each must master the home skill in ≤ 2 of 40 seeds within 100 items; a **positive control** (a 90% learner on the same isolated pool) must master it in ≥ 38 of 40, so a gate cannot pass by making the kind unmasterable. **Reported, not gated**, against R (a uniform guesser on Bigger Bunch's three-way choice at Banana Grove with in-place exposure, measured in F1): the uniform guesser on a choice kind, and the random-strategy learner on a strategy kind (#38's coin-flip start). Above R is an INT item with an owner-visible note in architecture §6. Why: real children use heuristics, not dice, and a two- or three-way choice cannot reach 2/40 under full exposure with honest BKT parameters (`pTransit` 0.15, `core/constants.ts:32-37`). `KIND_GUESS`/`SKILL_GUESS` name the honest guess; a guess of 1/2 or worse forces `supportOnly` **unless the skill's evidence is a strategy with its own rule in `STRATEGY_EVIDENCE`** (only #38's count_on). |
| E23 | **Gates added** | F6 adds a **kind probe**: a build-flag route, stripped from the shipped build, that opens any item at any tier in the real play screen, fresh, after a miss, or with Newton's offer docked. On it run `npm run check:kinds` (fit, tap centres, piece pitch ≥ 24 px, axe 2.2 on phones; 1a offenders kept as a no-new-violator list) and `npm run e2e:kinds` (one spec per package). Each worktree runs them on **its own `PROBE_PORT`** (required, no default), so they never take the 4173 lock. The matrix is trimmed so a full run stays under about 30 minutes (F6 measures and records it): every kind-tier's demonstration rung at all 6 sizes fresh; `miss` and `offer` at 640x320 and 844x340; two more ladder items per kind-tier at 640x320 fresh; axe once per item-tier at 640x320. Neither e2e nor `check:fit` reaches a kind unless it is a station's first item, and every 1a phone defect was found by a reviewer's throwaway script. |
| E24 | **Range facets** | A skill whose evidence comes from one kind needs, besides 1a's range gate (4 distinct first-try solves, 2 on its own kinds, one in the hardest third), **one own first-try solve in each facet present among its own items**: `story_problems_10` add / take; `doubles_near` double / near; `count_on` bigger-first / smaller-first (efficient starts only); `attributes` heavier / lighter / same; `subitize` scattered / structured target. Defined as `RANGE_FACETS: Partial<Record<SkillId, (a: Activity) => string \| undefined>>` in `content/kinds.ts`, applied by `mastery/evidence.ts` `rangeShown(..., facetOf?)` (F4). Why: without it an always-adds or always-takes child masters story problems, a first-written or second-written start masters counting on, and a lower-side-always child masters heavier and lighter (pedagogy critic, `story_sim.py`, `count_on_sim*.py`); a real learner pays 0-2 items. No 1a skill gets a facet (their goals are unchanged). |
| E25 | **Later, with reasons, and limits Tyler should see** | **Owner-visible limits:** #38's coin-flip start rate and `direct` credit (E14); #43 if stretch-only (E8); subitize capped at 2-8 (E10; 9-10 and the node's K reading are his call); a choice kind's guesser above R (E22); story problems has one kind (E20); pre-catalogue saves lose more stamps (E17); a supporting kind still moves P(known) (§6; 1b avoids exercising it, but #38's `supportOnly` fallback would). **Later:** the locked pictorial dot (O6; 1b adds no locked pieces on dots), Coconut Countdown's line end (O2), Vine Climb's abstract tier (O3), Coconut Spill's tap target (O5), the warm-up's attempt log (O7), host boards for Jaguar Rocks and Hammock Hollow (W3, art), legacy tray spacing and the free-play seesaw red (W4; new boards must meet 24 px), the pad nudge's lower case (W6), the Five-Finger review slot (W7, Wave 2), the supporting-kind weight (Wave 5 evidence), the corner-aware pad and the propped wobble (fix-verify). **Folded in:** the tilted-pan drop catch (W5, F5), the selector's model (S1, F1), the covered controls on phones (E19, F5 + F7), `NumberChoice` numerals (E18), story problems' kind and Fable (#50), join's take-away (#31). |

**F as built:** _(F2-F7 add their deviations here; F7 the F-tip Lighthouse median, the check:kinds run time and the
budget table.)_

**F1** (`8e3f19a` to `e6de0a5`; engine evidence fixes and the learner simulation; no content change):
- **E16 (a), as specified.** `recordKind` / `kindRunsFromAttempts` take a required `MastersItem`; the session passes
  `mastersSkill` at both sites. The new session test (a 60% learner at Hammock Hollow, seeds 1-5, 200 items) failed
  on the unfixed engine with runs of 27, 6, 33, 44 and 4 Coconut Spills in a row and passes now. In the simulation's
  30-seed 60% runs the longest such run of each kind fell: Coconut Spill 43 to 5, Number Showdown 15 to 7, Under the
  Leaf 12 to 7, Coconut Countdown 8 to 5 (runs over 6: 57 to 2).
- **E16 (b), as specified.** `KIND_GUESS`, `SKILL_GUESS = {}` and `bktParamsFor(kind, skill?)`; a test checks every
  `ALL_KINDS` row, for the kind and for every skill, against the old if-chain.
- **E16 (c), S1: reverted** (`b9f5f66`, reverted by `e6de0a5`). Against `scripts/sim/baseline-f95f5cd.json`, every
  place, 30 seeds: SIM-1 passes but **SIM-2 fails** at Hammock Hollow (base-goal items, median: cold 75% 20 to 22,
  cold 90% 16 to 18, prior 75% 20 to 22.5; p90 cold 75% 27 to 29) and Lily Pond (cold 75% 13 to 14.5), and **SIM-6
  fails again**: predicting with the spill's one-in-two guess makes Coconut Spill the item nearest the band for a
  struggling child, so it is served 33 times in a row (44 runs over 6), and the new session test fails (13, 19, 3,
  52, 9). Journeys own 48-50 of 58 rewards (50 without S1). Without S1 the tip passes SIM-1 and SIM-2 at every place
  with no cell above +0 at the median or p90 (Hammock Hollow's p90 improves, 27 to 26 cold and 33 to 31 prior, 75%).
  The selector keeps predicting with `BKT_DEFAULTS` (architecture §6's open gap stays open, with these numbers); a
  per-kind prediction needs a guard against seeking a kind for its guess first (an INT or Wave 2 engine decision).
- **R = 12 of 40**: the uniform guesser masters `number_sense.compare` at Banana Grove within 100 items in 12 of 40
  seeds, in-place (counting, number order and counting how many at 0.97; Number Showdown stays in the pool, it is not
  a mastering kind of comparing). The same guesser masters `compare_numerals` at Jaguar Rocks in-place in 12 of 40;
  cold, it masters comparing at Banana Grove and `compare_numerals` at Jaguar Rocks in 2 of 40 each (the scout's
  numbers).
- **The baseline** (`scripts/sim/baseline-f95f5cd.json`: every mode, 30 seeds, 40 for the guesser, accuracies 0.6,
  0.75, 0.9 and 1, cold, prior and in-place) is `npm run sim` with `SIM_ROOT` on a detached f95f5cd worktree. It
  reproduces the engine scout's `baseline-head30.json` exactly, not within noise: 1,092 of 1,092 cold and prior runs
  seed for seed, 48 of 48 summaries, and its guess, Newton-follower, saves and journey read-outs. The whole
  simulation takes about a minute here.
- **Harness deviations and additions** (`scripts/sim/README.md`):
  1. Vitest 4 has no `poolOptions.forks.maxForks`: `vitest.sim.config.ts` sets `pool: "forks"` and `maxWorkers: 2`.
  2. Two settings beyond the brief's: `SIM_STARTS` (places mode; default cold, prior, in-place) and `SIM_BASE` (the
     baseline whose `goals` are the base goal; default `baseline.json`, else `baseline-f95f5cd.json`). A file records
     the goals it counted against, and `compare.ts` fails SIM-2 on a run counted against another base's goals.
  3. In-place places runs play at 75% once per skill of the place's goal and stop when that skill is mastered;
     guess mode runs in-place only for skills a choice kind carries in the place. Guess and heuristic runs are always
     100 items (`SIM_N` is the places runs').
  4. The capture run (SIM-6) is recorded per kind, and `--kinds` scopes SIM-6 to the package's kinds. Without
     `--kinds`, SIM-6 fails at the F1 tip on the two 7-runs above (Number Showdown at Banana Grove, Under the Leaf at
     Lily Pond, one seed each): kinds that master their own home skill in another place while they support this
     area's, the cross-place case E16 (d) leaves to INT. So `npm run sim:compare` without `--kinds` exits 1 at the
     F1 tip, on SIM-6 alone.
  5. SIM-4 also fails when a kind has no gated named learner (the positive control alone proves nothing). The
     guesser's "masters" is a mastery at any point in the run (a Mathling is earned at the first); the scout's
     end-of-run count is kept beside it as `masteredAtEnd`.
  6. A learner's `strategy` is recorded but not yet passed to `submit` (F4 wires it). Facets come from
     `content/kinds.ts` `RANGE_FACETS` and the honest-guess exemption from the keys of `mastery/evidence.ts`
     `STRATEGY_EVIDENCE`, both read only if present (F4 adds them).
  7. SIM-8 prints SKIP (it is a test, Q3's and INT-2's); SIM-9 prints REPORT for missing Mathlings unless `--int`.
- **Bundle** (gzip, `npm run budget`, base `14b30d7` built from an archive): entry 164,976 to 165,152 B (+176),
  board chunk 53,737 B (0), stylesheets 9,534 and 753 B (0), all scripts 252,165 to 252,346 B of 252,850 (+181,
  504 B left): the budget is still met.

**F2** (`1d5db93` to `085baad`; the skill graph, places and rewards for 1b, trim T1, re-pins, ratchet mode; no
content change, and no session plays differently):
- **E3, E4, E5, E7 as specified.** Twenty skills; the edge list and the three new nodes (labels, domains, grades,
  standards, topics) are pinned; readiness roots are count, subitize and attributes. REGIONS, Onny / Twinny / Hefty
  (name cards), `PRACTICE`, Rhythm and Pixel's friendships, `SKILL_STICKER_ORDER` (appended) and the catalogue
  (31 / 20 / 6 / 7 = 64). Hammock Hollow warms up with quick looks too. `VARIETY_PENDING` has the three new skills
  and the post-1b reasons for subitize and story problems (now wave "2").
- **Two readers of the graph made to read it as the session does** (deviation: neither file is in F2's list, and
  without them F2 would not have been neutral):
  1. Newton's pick (`world/pick.ts`) read readiness on the full `SKILL_DAG`, the session on `playableGraph`. With
     the restored edges, adding within 20 (make ten known) and facts to 5 (number bonds known) would have left the
     fringe until count_on and subitize items land. The pick now reads `playableGraph(SKILL_DAG, playable)`:
     identical once those items land, neutral until then (test). One older pick test's `playable` set gains how
     many in all and comparing, which have items in the app, so cardinality stays a prerequisite there; its
     assertions are unchanged.
  2. An offer named a warm-up skill's home whenever that home had any skill with items
     (`shell/sessionLines.ts` `playableHome`), so subitize in Hammock Hollow's warm-up would have added "Want to try
     Jaguar Rocks for a bit?" to `lines.json` and let a Hammock Hollow offer send a child to Jaguar Rocks with no
     quick-looks items. A warm-up skill now names its home only once it has items itself (E7: the line appears
     with Spots' items; test, with and without subitize playable). Every Wave 1a warm-up skill has items, so
     nothing else changes.
- **What does change, by design:** a child who passes the warm-up's facts-to-20 gate is now also seeded at 0.6
  for counting on and counting from any number (prerequisite closure, E7; `placement` and `App` tests re-pinned).
- **Re-pins, assertions unchanged:** the story and earn tests' "Wave 1a as integrated" is the 16 explicit ids
  (with story problems, as before); the post-1b scenarios use an explicit 20-skill set, and a save that finished
  the Jungle in 1a is the 15 skills that had items at f95f5cd (story problems had none), so its 1a goals are
  measured against those 15. The on-ramp and offer session tests seed doubles and heavier and lighter known
  (`WAVE_1B_ROOTS_KNOWN`); a new session test pins the Jaguar Rocks offer (absent now, present once subitize has
  items). The pick test pins the three new topics' reasons ("... ready for heavier and lighter.", 13 words).
- **Ratchet mode:** `PREDICTED_TO_CLEAR = ["operations.join_separate_10"]`; `ONE_MASTERING_KIND` stays exact. The
  cross-place kinds computed at f95f5cd are exactly `compare_quantity:numerals` (compare at Banana Grove),
  `make_ten:hidden` (make ten at Lily Pond) and `number_line_jump:count_back` (one more and one less at Jaguar
  Rocks), now an exact invariant.
- **Id freeze:** `content/__fixtures__/ids-f95f5cd.json` was written from a `git archive` of f95f5cd (1,066 ids,
  all of 617a3f8's among them). The prefix check also accepts the type's own name (`${type}:`), which every Wave 1a
  kind's ids carry.
- **T1:** `need`, `catchphrase` and `factSource` moved by a script that copied each literal verbatim and checked it
  against the module's values; `LANDS` with `PLACE_NOTES` merged back is byte-identical to the old `LANDS`
  (sorted-key JSON). The `cast()` helper went with the catchphrase. `lines.json`, `pending.json` and `godot/data`
  are byte-identical.
- **Fit probe:** heavier and lighter is seeded known with Hefty already met (no friendship banner opens over the
  board), and `seedSentenceTier` never lowers a skill already known, so that seed survives it.
- **Simulation** (`npm run sim`, every mode, against a run at the F1 tip `967d1b6`): places, guess, heuristic and
  saves output identical; the Newton-follower sequences identical (only the progress counters' denominators grow);
  SIM-1 and SIM-2 pass with no cell above +0. Journeys: 15 of 20 Mathlings (Fable, Hefty, Onny, Peeka and Twinny
  wait for their skills' items), rewards 50 of 64. SIM-6 without `--kinds` still fails on the same two cross-place
  7-runs as at F1.
- **Bundle** (gzip, against the F1 tip): entry 165,152 to **162,539 B (−2,613)**, board chunk 53,737 to 53,738 B
  (+1), stylesheets 9,534 and 753 B (0), all scripts 252,346 to 249,737 B of 252,850 (−2,609, **3,113 B left**).
- **Gates:** `npm run verify` exit 0 (vitest 1,989 tests / 152 files); e2e 101 of 102 (the phone seesaw);
  `check:fit` 0 of 150.
- **A scratch landing of F2's pins** (the engine scout's stand-in items, with E2's words and E6/E11/E14's skills,
  added to a throwaway copy of the tip; each package's kinds alone, two merged pairs, and all eight): three of F2's
  own new pins read today's `SKILLS_WITH_ITEMS` and turned red with Q1's or Q4's items, and the App pick test turned
  red with Q1's doubles alone (a ready root while counting on has none, now that the pick reads the playable graph);
  `085baad` fixes all four (explicit playable sets; doubles and heavier and lighter seeded known). What stays red is
  not F2's: the tier and guess tables of kinds F3 has not declared yet (`content/curriculum.test.ts` invariant 2,
  `mastery/kinds.test.ts`), and **the Lily Pond ratchet once count_on items also tag adding within 20**
  (`shell/session.test.ts` "attempts to mastery", prior start: adding within 20 mastered after 7 items touching it,
  limit 6). That last one is a Q3 and F7 item: the ratchet counts every item that touches the skill, and E14's
  count_on items do (Q3's `supportOnly` fallback, or F7's landing, decides it with real items).

**F3** (`4f9ecd9`, one commit by R-BISECT; the eight kinds' words, tiers, payloads, content rules and pending
stubs; no content change):
- **As specified:** `VARIANTS` (30 kinds, Wave 1b's appended per type, so the 22 earlier keys keep their order);
  `KIND_TIERS` with each pictorial-only reason; `tiersFor` puts a double past ten or written bigger first on the pad
  only; `numbersIn` reads no number for heavier (`rangeBand` now starts from `Math.max(0, …)`, so an item asking for
  none is band 5) and keeps spots' `a`, `b`; the payload fields in `core/types.ts` and `content/schema.ts`, with the
  schema/type check now in both directions; every `checkKind` rule of §3.1 F3; the ten-frame `prefill` and the
  compare `scatterSeed` placed with `onlyOn`; the loose-ones tray rule scoped to `bundle`; `nestSpaces(item)`
  exported; the cross-item rules in `content/wave1b.test.ts`; a `pending` `KIND_META` row and an empty `PRODUCIBLE_*`
  row per kind; `KIND_GUESS` (spots, true_false, heavier 1/3; the other five 0.1) and `SKILL_GUESS`
  (`number_line_jump:count_on` → `fluency.count_on` 0.5); `regionByType` and `numberLineTheme` (count_on → pond).
- **`core/objects.ts`** (the brief left the masses open): `HEAVIER_OBJECTS` feather 1, leaf 1, nut 1, banana 2,
  mango 2, pineapple 3, coconut 3, stone 4 (lightest first, ties only between things near in real weight, so the
  seesaw never contradicts what a child knows); `HEAVIER_CONTAINERS` basket, sack, box.
- **Deviations, each with its reason:**
  1. `lineMax` (`manipulatives/numberLineLayout.ts`, Q3's after the fork) runs count_on to 20 as it does Start
     Here. Without it no count_on item could pass the "`lineMax` 20" rule (the line was sized to the sum). No item
     exists, so nothing plays differently.
  2. count_on's `step` is required (the generic rule only checked a `step` that was present).
  3. Which Is Heavier? compares two named objects or two containers, never one of each (E9 names only those two
     shapes; the cross-item "containers ≥ 50%" and "hardest third all containers" need an item to be one or the
     other).
  4. "prefill < nestSpaces" is implied by the bounds (1 to 9 birds; the five-space nest only for a start of 4 or
     fewer), so it is a property test over every story within 10 rather than a check that can never fire; the same
     test pins that an add-to's branch never holds exactly the change.
  5. The balanced-sides check is `checkSidesBalance(item)`, exported and called by `validateContent`, so the judge
     kinds' exemption is tested directly (the pending check stops `validateContent` first).
  6. The ten-frame family's exhaustive `variant` switches (`content/hints/tenFrame.ts`, `game/stories/tenFrame.ts`
     story and praise, `player/diagnosers/tenFrame.ts`) needed branches for separate, double and story: the copy
     functions throw "still pending", the diagnoser emits no tag. Q1 replaces them with its kinds.
- **Tests replaced** (the contract's 2.3 item 6 and the new rows): `content/curriculum.test.ts` "ships every kind
  Wave 1a declared: none is still pending" became two no-new-violator tests (only Wave 1b kinds pending, each with
  no items and no tags; every other kind has items); `content/kinds.test.ts` swaps `WAVE_1A` for `WAVE_1B`;
  `mastery/kinds.test.ts`'s old-rule equality now covers the 22 earlier kinds, and its `SKILL_GUESS` is `{}`
  assertion is replaced by the count_on row's test; `core/kind.test.ts` pins the 1b words and 30 kinds.
- **Unchanged:** CONTENT (1,066 items, JSON byte-identical), `scripts/narration/lines.json` and `pending.json`,
  `godot/data/*.json`, `scripts/regions.json`; the session tests and the simulation smoke. `npm run sim` against
  `baseline-f95f5cd.json`: SIM-1 and SIM-2 pass with no cell above +0; SIM-6 without `--kinds` fails on the same
  two cross-place 7-runs as at F1 and F2 (E16 d); journeys 15 of 20 Mathlings, rewards 50 of 64.
- **Gates:** typecheck, vitest **2,045 tests / 153 files**, Biome, knip clean, build, budget met (Bundle below);
  e2e (`--workers=1`, visual excluded) 102 tests: 101 passed, 1 failed, the known phone seesaw ("a seesaw loaded
  past its end stop", phone-landscape).
- **Bundle** (gzip, against the F2 tip): entry 162,539 to **164,754 B (+2,215)**, board chunk 53,738 to 53,736 B
  (−2), stylesheets 9,534 and 753 B (0), all scripts 249,737 to 251,924 B of 252,850 (+2,187, **926 B left**): the
  budget is still met. The entry's growth is mostly `content/index.ts`'s eight kinds' rules and their messages
  (minified alone: +5.2 KB raw, about +1.7 KB gzip); the tables, schema fields and objects are the rest. A trim, if
  INT-3 wants one, is shorter rule messages; validation at import is unchanged.

**F4** (`af20ec0` to `0e5c8ce`; answers, keys, grading, the oracle, strategy evidence and range facets; no content
change, and no session plays differently):
- **As specified:** the `match` answer and `position.from`; `Grade.strategy` (set only when a kind names one, so every
  legacy grade object is unchanged); one total `answerKey(activity): AnswerKey` with the eight kinds' keys;
  `keyAnswer`; `JUDGE_KINDS`; `gradeAnswer`'s branches; `demonstrable` reads a match by its target card's count; the
  oracle's new shapes (`isCorrectByMath` still never calls the grader or the key; `UNPRODUCED` empty); the judge-kind
  contract and the explicit skip list held equal to `JUDGE_KINDS`; `player/strategy.ts`, `strategyNumberLine` (E14's
  total mapping) and its `PRODUCIBLE_STRATEGIES` row, with the closure test; `Attempt.strategy` and `attemptSchema`
  (round trip, no version bump); `STRATEGY_EVIDENCE`, `countsAs`, `solvedFromAttempts(attempts, itemById?)`,
  `FacetOf`, `rangeShown(..., facetOf?)`, `skillsShownBy(..., facetOf?)`; `RANGE_FACETS`; `recordKind` /
  `kindRunsFromAttempts` on `countsAs`; the session's `Answered.strategy`, `wouldMaster(correct, guided, strategy)`
  and `REDEMO_AFTER_INEFFICIENT`; the harness passes the learner's strategy; the player and shell wiring of §2.3
  item 11; `audio/lines.ts` lists each strategy's praise.
- **Deviations, each with its reason:**
  1. The narrowed helpers are `numberKey(activity)` (the key of a number kind; throws, naming the item, on a choice)
     and `boxKey(balance)` (a balance sentence's box, `slotValue(missing, unknown)`). The balance family reads
     `boxKey`, every other caller `numberKey`. On a judge item `boxKey` is the right side's value (it has no box),
     so `asBalance` and the balance diagnoser do not throw on one: Q2 branches before reaching them.
  2. `keyAnswer` gives a count on `from: max(start, step)`, the efficient start, so the key answer is also evidence
     for counting on, and Another Way to Build its asked `tens`.
  3. `countOnFrom(steps)` and `CountOnStep` (`player/diagnosers/numberLine.ts`) are E14's rule for `from` as a pure
     reduction of the board's moves (a start card, a rest on a tick, a drop on the bank). The brief's tests (from the
     bigger addend by a card, a drag and hop by hop; the smaller hop by hop; a restart) needed something real to
     test before Q3's scene exists, and Q3 maps its scene events to it instead of writing the rule again.
  4. `facetOf` is `facetLookup(items)` in `content/kinds.ts`, which the session calls with CONTENT: `kinds.ts`
     cannot import CONTENT (`content/index.ts` imports it and validates with `KIND_META` as it loads, so the cycle
     throws when a test imports `kinds.ts` first).
  5. `inefficientRight(item, correct, strategy?)` (`mastery/evidence.ts`): the re-demonstration's count reads the
     one rule too. The count goes up only on a right first try answered the slow way; anything else on the kind (an
     efficient start, a miss, a demonstrated try) starts it again. When the demonstration rung was played within
     the last three items, the item chosen is demonstrated instead (the existing `demoRungFor` rule).
  6. `solvedFromAttempts`' `itemById` is optional (as the brief's signature), so the eight call sites in
     `mastery/evidence.test.ts` are unchanged: their items name no strategy and the no-map path is the old
     behaviour. The session passes it; the simulation never calls it (it passes the strategy to `submit`).
  7. `praiseFor` hands the strategy to `numberLinePraise` only (`_strategy`, unread until Q3 writes the copy): no
     other family's kind names a strategy. `shell/PlayScreen.tsx` needed no change (it spreads the player's props).
  8. `strategyNumberLine` names nothing for an answer that is not a landing; a landing with no `from` is
     `count_on.other-start`.
  9. `answerSpace` adds one `match` sample to every item that is not a spots card (the grader must refuse it); the
     rest of every legacy answer space is unchanged.
- **Tests replaced or re-pinned (none deleted or skipped):** `player/kernel.test.ts`'s CONTENT key loop now grades
  `keyAnswer(item)` (it built the answer by type); three `ActivityPlayer.test.tsx` assertions read `masteredBy`'s new
  third argument (`undefined` for a ten-frame); `useActivityMachine.test.ts`'s hold is asked `(grade, firstTry)`.
- **New test files:** `player/wave1bSamples.ts` (test-only synthetic items of the eight kinds and a twelve-item count
  on ladder; a test holds them to `checkKind`), `player/strategy.test.ts`, `shell/session.strategy.test.ts` (CONTENT
  mocked to the count on ladder for that file: the miss-and-success split, the log matching the live rule, facets
  holding mastery back until the second facet, which fails with facets turned off, and the re-demonstration once
  after two slow starts, starting over, and after a reload), `player/ActivityPlayer.strategy.test.tsx`.
- **Byte-identical, by the F0.3 method:** a dump of every legacy answer key, `demonstrable`, hint rung, diagnosis
  and grade over the answer space and over a fixed set, `isCorrectByMath`, correction, abstract sentence, entry and
  pad hint, story ask and praise at every tier, skin, built scene and `keyAndMiss` (1,066 CONTENT items and 181
  hand-built legacy ones) is identical to `7a01411` after each commit; the new `match` samples grade wrong with no
  tag on all 1,247. CONTENT, `lines.json`, `pending.json`, `godot/data/*.json` and `scripts/regions.json`
  unchanged. Simulation (`npm run sim`, every mode) against the F3 tip's run: every section identical but the
  commit stamp; SIM-1, SIM-2 pass with no cell above +0; SIM-6 the same two cross-place 7-runs (E16 d).
- **Bundle** (gzip, against the F3 tip): entry 164,754 to **165,983 B (+1,229)**, board chunk 53,736 to 53,794 B
  (+58), stylesheets 9,534 and 753 B (0), all scripts 251,924 to **253,212 B of 252,850 (+1,288; 362 B over)**: the
  TOTAL line fails, as E1 allows until INT-3; the entry, stylesheet and unnamed-chunk lines pass.
- **Gates:** typecheck, vitest **2,107 tests / 156 files**, Biome, knip clean, build, budget as above; e2e
  (`--workers=1`, visual excluded) 102 tests: 101 passed, 1 failed, the known phone seesaw ("a seesaw loaded past its
  end stop", phone-landscape).
- **For the packages** (each reaches the shared seam F4 left; none is a red today, all bind once items land): Q2's
  judge branch in `diagnoseBalance` must come before the default path (the oracle sweeps counts on every item, and
  a count one off the right side's value would get `equality.off-by-one`); Q4's `diagnoseCompare` must name nothing
  for a non-`match` answer on a spots card (the oracle sweeps the three choices on every item); Q3 fills or scopes
  the hop tags `diagnoseNumberLine` gives a count on landing today and the base-ten tags for Another Way to Build,
  maps its scene's moves to `countOnFrom`, and reads `_strategy` in `numberLinePraise` for E14's praise.

**F5** (`f22033e` to `af22066`; board and player seams; no content change, and no Wave 1a board plays differently
but for the numeral speech, the phone's ask bubble and the tilted-pan catch):
- **As specified:** `PieceSkin` += `bird`, `feather`, `leaf`, `mango`, `pineapple`, `basket`, `sack`, `box`, each with a
  `SKIN_NOUN` and a `PieceArt` case; placeholder drawings `game/pieces/Bird.tsx` (Q1's after the fork) and
  `game/pieces/JungleObjects.tsx` (`JungleObject`, Q2's); `counterSkin` gives separate and double little frogs and
  story birds, before the teen-nut rule; `skinOf(activity, entity, tier)` at the Stage's four sites; the `reflected`
  and `plain` looks; `concreteNoun`'s pieces fallback and `bird` → "birds"; `Body.mass`, `addBody(..., mass)`,
  `leverLoads` summing it and `usePhysics` reading `data.mass ?? 1` at init and on sync; W5's drop catch;
  `Scene.demoTo`; `moveEntityToSnap(..., { silent })`; `answeredOnPad` at the player, `audio/lines.ts`,
  `abstractPraise` and the tier loops; E19 (a); `audio/numerals.ts` `speakNumeral` and `numeralLines`,
  `NumberChoice` `onChoose(n, via)` and Firefly Count's pointer speech.
- **Deviations, each with its reason:**
  1. `concreteNoun` as written changes its value on the 8 Mystery Stone items played only as the sentence
     ("numbers", the abstract story's pieces, where it said "real things"). The button needs a concrete tier and
     they have none, so nothing on screen changes; a new test pins every Wave 1a kind's nouns as they were, and
     `player/concreteNoun.test.ts` (the story mocked) covers the bird and the pieces fallback.
  2. The drop test reads a new `Scene.snapOffset(snap)`: the press's `hitOffset` is per piece, and an empty pan has
     no piece to ask. The Stage sets it from `PhysicsBinding.snapOffsetOf` (a pan's `panOffset` at the beam's angle
     now, zero elsewhere), and the drag's magnet lean (`usePhysics` `magnetised`) reads it too, so the lean and the
     catch agree. A drop on the drawn pan of a tipped beam, which the level rule missed, is now caught as well.
  3. `demoTo` carries the first free piece the named slot accepts, not only an axis marker: Rhythm waiting on a
     bank off the line (E14) is no axis piece.
  4. A piece drawn on its way out (`GhostPiece`) keeps its scene `data`, so `skinOf` reads its skin at the fourth
     site. `skinOf` ignores a `data.skin` that is not a skin (falls back to `skinFor`).
  5. `abstractPraise` throws, naming the item, for a judge card (it has no box to fill); before F5 it threw too,
     from `numberKey`, with a less direct message.
  6. E19 (a): a board press tucks only the ask (`GuideCorner` `tuckAskKey`), not Newton's hint (F7 docks it) or
     the nudge (it already lets presses through); keys tuck nothing (nothing covers a keyboard).
  7. `speakNumeral` is gated on `AUDIO_FEATURE_ENABLED` and a master volume above 0, which the shell sets to 0 on
     the grown-up's mute: the renderer has no `audioEnabled` prop, and this is the same switch every line obeys.
     The numerals are said as words ("One." to "Ten."); any other number says nothing, since no line is listed.
  8. `onChoose`'s `via` is `"pointer"` exactly when the tile pressed is the one that changed; anything else (the
     arrows, Space, an assistive click with no press first) is `"key"`.
  9. The every-shipped-seesaw test renders one board per tier, way of weighing and load difference (all the rest
     angle depends on), with a 30 s timeout: one board per pair of loads took 5.3 s in the parallel run.
  10. `e2e/fit-probe.mjs` (outside F5's list, F2's and INT-2's): its first `check:fit` run stopped at the Tower
      Cliffs offer row, where it tucked the ask by clicking the bubble; on a sideways phone the click now goes
      through to the banana under it. The second stopped at the Quick Facts offer row, where the guide's button,
      pressed instead, sits under the pad's keys (z-35 over z-30, the fix-verify layers). `tuckBubble` now does
      what a child's first tap does when the bubble takes no presses: a press on the board's own ground, under no
      piece or key, tucks the ask and moves nothing; it throws if the bubble stays. The Tower Cliffs offer row
      uses it as well (`643d4d4`, `af22066`).
- **Tests replaced:** none. **New:** `player/concreteNoun.test.ts`, `audio/numerals.test.ts`; added cases in
  `game/game.test.ts`, `game/art.test.tsx`, `game/Stage.test.tsx`, `game/usePhysics.test.tsx`,
  `game/physics/physics.test.ts`, `interaction/scene.test.ts`, `interaction/snap.test.ts`,
  `manipulatives/abstractSentence.test.ts`, `scenes/sceneDerive.test.ts` (the abstract tier joins the CONTENT-wide
  loop), `audio/lines.test.ts`, `manipulatives/NumberChoice.test.tsx`, `manipulatives/TenFrame.test.tsx` and
  `player/ActivityPlayer.test.tsx`. The W5 test on the real 6 − ? = 1 board fails without the fix.
- **Byte-identical, by the F0.3 method** (a dump of the F4 tip `c072a68` and of each F5 commit, 1,066 CONTENT items
  and 54 hand-built ones): every skin, piece name, demonstration move, drop resolution at each snap, keyboard move
  and its events, every renderer's board DOM at each tier (demonstrating), every seesaw's angle and pan offsets,
  and the guide's corner on a tall screen, identical but for the 8 nouns of deviation 1. CONTENT,
  `godot/data/*.json` and `scripts/regions.json` unchanged; `lines.json` 8,764 to 8,794 (+30, every one a numeral,
  none removed), `pending.json` 4,143 to 4,173: beaker +10 (816 to 826), rhythm +10 (2 to 12), zen +10 (875 to 885).
- **Bundle** (gzip, against the F4 tip): entry 165,983 to 166,172 B (+189), board chunk 53,794 to 55,989 B
  (+2,195: the placeholder drawings are most of it), stylesheets 9,534 and 753 B (0), all scripts 253,212 to
  **255,606 B of 252,850 (+2,394; 2,756 B over)**: only the TOTAL line fails, as E1 allows until INT-3.
- **Gates:** typecheck, vitest **2,146 tests / 158 files**, Biome, knip clean, build, budget as above; e2e
  (`--workers=1`, visual excluded) 102 tests: 101 passed, 1 failed, the known phone seesaw ("a seesaw loaded past its
  end stop", phone-landscape); `check:fit` **0 of 150** screens (scroll, clip past its 2 px, a hidden Done or a
  covered tap centre); `npm run godot:data` leaves `godot/data/*.json` byte-identical.
  In one full parallel run the App suite's "Keep playing by keyboard keeps focus on the play screen" lost a race
  beside the then 5.3 s seesaw test; it passes alone (3 of 3) and in the next full run after the trim (deviation 9).
- **Live** (`npm run build` and `vite preview` of the F4 tip on 4341 and of F5 on 4330, the same script on both):
  each station's first item at 1280 x 800 (ask, every piece's name and place, every slot, the stage's DOM)
  identical; a Swap Sides seesaw identical (5° on its blocks before Done, still 5° with a stone put on, 0° and
  "balanced" after Done); Firefly Count identical but for the numeral (a tap on 6 says "Six." through the
  on-device voice, two arrow presses to 8 say nothing; the F4 tip says nothing either way). At 844 x 390 the only
  change is the ask: the bubble lets presses through, so the 5 pieces it covered at Lily Pond, Tower Cliffs,
  Jaguar Rocks, Hammock Hollow and Banana Grove answer a tap at their centre (5 of each board's 11 pieces and buttons
  were blocked before), and
  one tap on the board places its piece and tucks the ask. Screenshots in the scratch folder `waves/foundation-5/shots`
  (`{base,head}-{desktop,phone}-<place>[-tapped].png`, `-swap-{before,after}.png`, `-firefly[-chosen].png`).
- **For the packages:** Q1 owns `Bird.tsx`, `NumberChoice.tsx` and `TenFrame.tsx`, and gets frogs and birds from
  `counterSkin` and the reflection from `data.reflected`; it wires `onChoose` to `speakNumeral` for its kinds
  (pointer only), and its pickers stay 1-10 (the listed lines). Q2 owns `JungleObjects.tsx`; its scenes name each
  thing's skin and mass in `data` (`skin`, `mass`; `plain` at the pictorial tier) and move Fair Seesaw?'s stones on
  silently after the verdict, re-rendering themselves; its sentence tier is not the pad (`answeredOnPad`), so its
  balance family praises and hints its own judge card. Q3 sets `Scene.demoTo` to the bigger addend's tick.

**F6** (`adbdc58` to `e139753`; the kind probe, `check:kinds` and `e2e:kinds`; no content change, and no screen a
child sees changes):
- **The probe build, as specified.** `vite.config.ts` defines `__PROBE__` from `MATHLINGS_PROBE === "1"` and, in that
  build, writes `dist-probe/` (so a probe build never replaces the `dist/` another check serves; `vite preview` with
  the variable serves it); tests exclude `dist-probe/**`; `src/vite-env.d.ts` declares the flag; `src/main.tsx`
  renders the lazy `shell/probe/ProbeView.tsx` only inside `if (__PROBE__ && new URLSearchParams(location.search)
  .has("probe"))`. The shipped `dist/` has no probe chunk and no probe code (grep for the route's markers finds
  nothing; the index chunk holds no `has("probe")`); the only new name in it is the player's `missedWith` prop.
  Guard tests in `shell/entry.test.ts`, with the TypeScript parser: `src/main.tsx` alone imports `shell/probe/*`, with
  `import()`, inside that branch (`__PROBE__` first, so the shipped build folds the test to `false`); the entry graph
  holds no probe module; only `src/main.tsx` reads `__PROBE__` (and `vite.config.ts` defines it), so nothing
  `audio/lines.ts` reaches does. `.gitignore`, `knip.json` and Biome ignore `dist-probe`.
- **The probe.** `?probe=<id>&tier=<concrete|pictorial|abstract>&state=<fresh|miss|offer>` draws the item in the
  app's own frame and play screen with a fresh profile's settings (no calm mode, the device's motion request, the
  sound on at the default volume, silent while `AUDIO_FEATURE_ENABLED` is off); the tier is the session's `cpa`
  override, and the screen's `data-cpa-level` says which tier is shown. `fresh` is a session's first item (the
  guide's ask up, no demonstration); `miss` opens it as after one first-try miss (`ActivityPlayer` `missedWith`);
  `offer` docks a stub of Newton's offer. `?probe` alone (or an unknown id) is an index of every kind and tier with
  links. `window.__probeKinds` lists, for every shipped kind and tier its kind is drawn at, the session's
  demonstration rung (`kindLadders(…, demonstrable)` on the kind's home skill; the nearest demonstrable rung drawn at
  that tier when the session's is not) and up to two more items drawn at the tier, the ladder's middle and its last;
  `window.__probe` holds what is open and its answer key (for the specs). At this tip: **62 kind-tiers of 22 kinds**.
- **Deviations, each with its reason:**
  1. The frame moved out of `shell/App.tsx` unchanged into `shell/Screen.tsx` (`Screen`, the chosen backdrop) and
     `shell/ActivityFrame.tsx` (the Map and sound buttons, the friendship banner, the lazy play screen), and the
     `<html>` calm and motion flags into `shell/documentFlags.ts` (`useDocumentFlags`), which the probe calls too, so
     a board is measured under the flags a child's screen has. `App.test.tsx` and every shell test are unchanged and
     green. The new imports sit last in `App.tsx`'s list: first, the same bytes cost 585 B gzip of entry (measured).
  2. `missedWith` commits the wrong answer through `machine.commit`, once, after the machine's own mount effect, so
     no file of F4's (`useActivityMachine`, `lifecycle`) changed. The answer (`shell/probe/probeKinds.ts`
     `missAnswer`) is the first wrong answer of the board's own answer kind in `answerSpace` whose misconception has
     a correction, else the first wrong one, so Newton's largest bubble opens; the board opens fresh (one miss keeps
     the tier).
  3. The offer stub is one the session can make: of the places `sessionLines()` names, the one with the longest name
     other than the item's own (Hammock Hollow today; Banana Grove for Hammock Hollow's items), so its card is as tall
     as any the child can meet.
  4. A free tray piece whose centre lands on another free piece of the same sort ("nut 3" on "nut 4") counts as
     answering the tap: trays pack pieces closer than their 56 px hit boxes and every free nut is as good as the next,
     and the pitch check measures the spacing. A placed piece, a key or a choice must answer itself.
  5. The ProbeView index is styled inline: Tailwind reads every source file, so a class used only there was added
     to the shipped stylesheet (+17 B, measured, removed); the stylesheet is byte-identical to the base.
  6. `npm run e2e:kinds` is `scripts/mobile/kinds-e2e.mjs`, which checks PROBE_PORT and then starts Playwright with
     `playwright.kinds.config.ts`: knip loads a Playwright config named in a script's `--config`, and a config that
     throws without the port broke knip. The config is still in `knip.json` `entry`.
- **`npm run check:kinds`** (`scripts/mobile/kinds-check.mjs`, `e2e/kinds-probe.mjs`): stops at once without
  PROBE_PORT or when the port already answers, builds `dist-probe/`, serves it, and runs E23's matrix as written: each
  kind-tier's demonstration rung at the six sizes fresh, `miss` and `offer` at 640x320 and 844x340, the two more
  ladder items at 640x320 fresh, axe once per item and tier at 640x320 (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`,
  serious or critical). Checks: scroll, clip (over 2 px), an off-screen Done; every board button, choice label and the
  offer's buttons answering a tap at its centre (`elementFromPoint`, with deviation 4); free pieces 24 CSS px apart
  on the five phone sizes; the tier shown. Motion is reduced and service workers blocked; a screen that differs from
  the list is measured once more on a fresh load. `--kinds=a,b` filters, `--workers` (default 2), `--record` rewrites
  the kinds run's entries (F6 recorded Wave 1a's; afterwards the list may only shrink). Since the review of F7, axe
  also runs on the `miss` row at 640x320 (248 screens with axe), and `fit:hint-scrolls` fails Newton's docked words
  when they are taller than their box (so a package's first miss must fit, under R-PHONE).
- **The ratchet** (`e2e/kinds-offenders.json`): **295 of the 744 screens fail today, 2,892 failures**: 1,954 pitch
  (trays packed under 24 px: the base-ten, balance and ten-frame trays at 640x320 and 360x560, E25's legacy tray
  spacing), 837 tap (547 of them after a miss, Newton's panels over the board, which F7 docks; 236 fresh: the ask
  bubble over pieces on the two tall sizes, placed pieces and the marker under their neighbours, the choices of a
  clipped compare board; 54 with the offer docked), 54 fit and 47 axe, all `target-size` (the overlapping tray
  pieces). Every one of the 22 kinds has at least one listed screen. Findings no gate had: **every board's
  number-sentence pad with Newton's offer docked at 640x320 cuts off its last row and Done** (16 kind-tiers;
  `check:fit`'s sentence row has no offer), and **Bigger Bunch and Number Showdown clip at 640x320 even fresh**, their
  choices out of reach (Barrel of Monkeys, Firefly Count and Bigger Bunch clip upright at 360x560 too, and Quick
  Facts' 20 − 10 drawn concrete at 640x320). These are
  listed, not fixed (F6 adds gates only): F7's or INT's to take.
- **Run time:** the full matrix on all 22 kinds (744 screens, 186 with axe, 2 workers) took **6 min 32 s** here, the
  build included; the recording run, which measured every failing screen twice, 9 min 14 s. Nothing was trimmed. At 30
  kinds (INT-3) about 9 minutes is expected.
- **`npm run e2e:kinds`**: `playwright.kinds.config.ts` (testDir `e2e/kinds`, the main config's three projects and
  `use`, a web server building and serving `dist-probe/` on PROBE_PORT); `/kinds\//` (`KIND_SPECS`) is in every
  project's `testIgnore` in `playwright.config.ts`, so the main suite lists no kind spec. `e2e/kinds/probe.ts` exports
  `openProbe(page, id, tier, state)` (returns the answer key), `probeKinds`, `tuckAsk` and `press`;
  `e2e/kinds/smoke.spec.ts` plays Hop On the Log, Start Here, Under the Leaf, Bamboo Bundler, Swap Sides, Number
  Showdown and Five-Finger Facts from their demonstration rungs to the celebration, one after a miss and one with
  the offer docked: **27 of 27** on desktop, iPad and phone in 35 s.
- **Tests:** new `shell/probe/probeKinds.test.ts` (9), `shell/probe/ProbeView.test.tsx` (5), the guard block in
  `shell/entry.test.ts` (5), and `ActivityPlayer` opened as after one miss (3: the bubble identical to a real miss's,
  the miss counted once, no hint without it). None replaced or skipped.
- **Bundle** (gzip, against the F5 tip built from an archive): entry 166,172 to **165,727 B (−445)**, board chunk
  55,989 to 56,068 B (+79, the `missedWith` seam), stylesheets 9,534 and 753 B (byte-identical), all scripts 255,606
  to **255,234 B of 252,850 (−372; 2,384 B over)**: only the TOTAL line fails, as E1 allows until INT-3.
- **Gates:** typecheck, vitest **2,168 tests / 160 files**, Biome, knip clean, build, budget as above; e2e
  (`--workers=1`, visual excluded) 102 tests, no kind spec among them: 101 passed, 1 failed, the known phone seesaw
  ("a seesaw loaded past its end stop", phone-landscape); `check:kinds` and `e2e:kinds` as above;
  `npm run narration:lines` and `npm run godot:data` leave the tree clean. `check:fit` was not run: F6 changes no
  screen (the frame moved without a change, and `App.test.tsx` holds it).
- **For the packages:** add `e2e/kinds/<package>.spec.ts` on `openProbe`; run `PROBE_PORT=<port> env
  PLAYWRIGHT_BROWSERS_PATH=<shim> npm run check:kinds -- --kinds=<your kinds>`; a new kind enters the matrix the moment
  its `pending` flag goes, and none of its screens may be in the list (R-PHONE). Never `--record`.

**F7** (`29c659c` to the docs commit that adds this note; the hint panels on short screens, the scratch landing and
the package baseline; no content change, and no tall screen changes):
- **E19 (b): Newton's panels dock on a sideways phone.** On a short screen (`SHORT_SCREEN_QUERY`), once a miss opens
  the hint or correction (or a demonstration's note), the panels and "Show me with ..." leave the guide's corner
  (`player/GuideCorner.tsx` `dock`): beside a board they stand in a column at the board's left, under "← Map" and
  above the guide's buttons, the board giving up `HINT_DOCK_WIDTH` (`clamp(8rem, 40vw, 14rem)`) through a spacer
  that is last in the play row, which a short screen reverses (`data-testid="hint-dock"`); over a number-sentence
  pad (`padBoard`) they lie in a band along the top
  between the Map and sound buttons (at most 126 px), above the pad's keys. Docked, the panels are compact
  (`compact`, `data-compact`: smaller padding and type), and since the review (below) "Show me" stands in the
  guide's row beside Newton in the column, or as a small tile in the band, so a first miss's words fit; later rungs
  scroll in a focusable box with a fade and a cue. "Show me with ..." keeps a 56 px target and is reached by Tab
  and tap. The column is measured: `ActivityPlayer` takes the board's slot width
  and reach before docking and, `DOCK_SETTLE_MS` (120) after, asks `game/boardFit.ts` `boardKeepsClear` (no target
  newly out of a press's reach by the phone gate's rule, no more overflow past the frame, and, drawn smaller, no
  piece, free or placed since the review, newly under 24 px from its nearest neighbour; `slotWidth`, `boardReach`);
  a board that fails keeps the
  old corner bubble exactly as before, for the rest of the item. The dock is set once per item, so the board never
  flaps; the panel speaks once; a tall screen renders as before (the notes' wrapper is `contents` there).
- **Measured, every Wave 1a kind's `miss` and `offer` screens at the four sideways sizes** (the official matrix has
  640x320 and 844x340), before (`cc78aa4` with F7's probe timing, below) and after: tap failures after a miss
  **640x320 309 → 60** (57 → 20 screens), **667x375 470 → 112** (59 → 25), **844x340 238 → 10** (53 → 5),
  **932x400 312 → 2** (58 → 1); no screen has a failure it did not have; the offer state and every pitch number are
  unchanged (the docked offer card is the same). Tried and dropped, by the same measurement: a 218 px column (its
  second panel scrolled at 640x320); a column on every board (number lines, chains, scatters, spills and compare
  boards were pushed under the sound button or packed tighter: hence the check and the fallback); a compact bubble in
  the corner as the fallback, the footprint a reservation in the board's fit would keep (narrower is taller: it
  covered Done and new pieces on boards anchored low).
- **The offender list shrank:** `check:kinds` found 477 listed failures passing; they were removed from
  `e2e/kinds-offenders.json`: **2,892 → 2,415 failures, 295 → 228 screens** (miss screens 116 → 49, 20 of them pitch
  only); a confirming run is green against it. **Wave 1a offenders left after a miss**, with the reason: the number
  lines (Start Here, Vine Climb by Tens, Coconut Countdown, Leap Frog, Vine Swing and Monkey Bed) at 640x320 and
  667x375, and Start Here at 844x340 and 932x400 (a column puts the line's end under the sound button, so the corner
  bubble stays over the marker or Done); Barrel of Monkeys and Firefly Count at 640x320 and 667x375, Firefly Count
  at 844x340 too (the tray, the number row and the jar cannot fit beside a column); Under the Leaf and Coconut Spill
  at 640x320 and 667x375 (the column packs the tray under 24 px or puts placed coconuts under each other); Number
  Showdown at 640x320, 667x375 and 844x340 (Counters' cards cannot shrink: they clip at 640x320 even fresh, F6); at
  667x375 One More Banana, Hop On the Log, Make Ten, Make It Balance and Bigger Bunch, whose trays the column packs
  tighter; and the pitch-only screens (the legacy tray spacing, E25 W4). Newton's own button stays under a pad's
  bottom-left key at 640x320, as before F7, and is reached by Tab.
- **Deviations, each with its reason:**
  1. `game/Stage.tsx` (`29c659c`, outside F7's list; R-ART freezes it for the packages, not for F): a box that
     narrowed with the scale unchanged (a board fitted by its height, as the column takes its width) kept the left
     offset of the old width, because React bails out of a same-scale `setScale`; the scene hung 35 px past the box.
     The last fit's width is kept in state (`outerW`) and centres the scene. Test: "re-centred when its box changes
     width at the same scale", red on the old code (357.3 against 307.3).
  2. `shell/probe/ProbeView.tsx` (`58449da`): the probe drew the item before the Atkinson font had loaded and missed
     at mount, so the board was measured 2.4 px narrower per slot and Coconut Spill's coconuts were still landing;
     the before set of the pitch rule and the dock's checks were off. It now draws once the font is in
     (`document.fonts.load`) and commits the miss 700 ms after (`MISS_AFTER_MS`). The before numbers above were
     taken again with this probe on `cc78aa4`.
  3. The band over a pad is not in E19's two routes: a pad leaves no width for a column, and the band keeps the
     keys and Done clear (measured).
- **The scratch landing** (§2.3 item 13): a detached worktree of `34bf449` (`node_modules` hard-linked, removed
  afterwards); stub items through each package's own files only (generator with the pending flag cleared and the
  `PRODUCIBLE_*` row filled, diagnoser, hints, stories, corrections, sentences, scene, all behind an environment
  switch): Q1 24 Hop Off the Log, 28 Pond Reflection, 24 Nest Story; Q2 30 Fair Seesaw?, 30 Which Is Heavier?; Q3 48
  Count On From the Bigger, 26 Another Way to Build; Q4 28 Jaguar Spots; `npm test` for each package and for all
  four. Every stub passed `checkKind`, `content/wave1b.test.ts` and the item floor. **Reds outside the packages'
  files, all F's, fixed** (`f93e3f9`, `3d3f187`):
  1. `content/index.test.ts` refused every Wave 1b kind as pending; it refuses one only while its flag stands.
  2. `content/kinds.test.ts` asked that no item name a range facet; Wave 1a's name none, and each Wave 1b item names
     one for its home skill when that skill has facets.
  3. `game/guides.test.ts` held the variant set to Wave 1a's six; a floor now, every non-default kind keeping its board.
  4. `audio/lines.test.ts` heard every item's concrete ask; it hears ask and praise at every tier the item is drawn
     at (a pad-only double never says its concrete ask, and `lines.ts` rightly does not list it).
  5. to 7. `player/strategy.test.ts`, `kernel.test.ts` and `kernel.equivalence.test.ts` swept every item for "no
     strategy" and "no right match answer"; they skip Count On From the Bigger and Jaguar Spots, whose own tests
     hold those.
  8. The session tests' learners and the simulation's base learners named no strategy, and a missing strategy is a
     slow start (E14): none could master counting on, and the guide demonstrated it again every second item.
     `shell/session.test.ts` `tryOf` and `scripts/sim/harness.ts` `traced` trace the kind's first efficient start
     when a learner names none (a heuristic that starts slowly names its own); every other answer is unchanged.
  9. SIM-1 asked for the impossible on counting on: its start is a one-in-two guess, so BKT needs 6 right answers
     from the prior (`mastery/bkt.ts` `rightAnswersToMaster`), and its first item is the demonstration: 7. The
     ratchet and `compare.ts` (`ratchetBound`) bound a skill by 6, or by that floor plus the demonstration where it
     is higher; only counting on is (a test pins that).
  10. Both counted every item that lists a skill; they count the skill's own items (those whose kind can master it,
     SIM-1's words), so an item that only supports a skill is no try of it. With it a Lily Pond stub passes with or
     without `supportOnly` on adding within 20.
  After the fixes each package's run is red only in its own files: Q1 `content/generators/tenFrame.test.ts`; Q2
  `content/generators/balance.test.ts`, `scenes/balanceScene.test.ts`; Q3 `content/generators/numberLine.test.ts`,
  `baseTen.test.ts`, and, until its sentence and scene know Another Way to Build, `manipulatives/abstractSentence.test.ts`
  and `scenes/sceneDerive.test.ts` (green once `sentences/baseTen.ts` answers and writes "34 = 20 + ?"; the scene
  needs E15's ones zone that never regroups); Q4 `content/generators/compare.test.ts`; all four together the same
  set. `npm run godot:data` with all four: `godot/data/*.json` byte-identical.
- **For the package briefs** (what the landing showed; nothing for F to change):
  1. A facet skill's top rungs should hold every facet: a perfect learner reaches the ladder's top after three
     solves and then walks down it. A Which Is Heavier? stub with no same pair near the top took 10 of its own items
     (SIM-1 red); with a same pair last, 5. The same holds for Nest Story's add and take, Pond Reflection's double
     and near, Count On From the Bigger's orders and Jaguar Spots' target forms.
  2. A judge kind (Fair Seesaw?) praises its sentence tier in its own story file: `game/stories/shared.ts`
     `abstractPraise` throws for a judged item, by design. A judge diagnoser gives no tag for an answer that is not
     a choice: the closure test sweeps every answer shape.
  3. Another Way to Build needs `baseTenAnswer` and `baseTenSentence` (`manipulatives/sentences/baseTen.ts`) and
     `solveTo` and the ones zone (`scenes/baseTenScene.ts`) for the kind, or F's sentence and scene sweeps go red.
  4. A new tag needs its correction in the family's corrections file, then `npm run narration:lines`.
  5. Known flake, not F7's: `game/usePhysics.test.tsx` "a pointer drag follows the hand ..." fails about one run in
     ten (real animation frames), at `cc78aa4` too.
- **The package baseline** (`69872ff`, `scripts/sim/baseline.json`): `npm run sim` at `3d3f187`, every mode, 30
  seeds (40 for guess and heuristic), base goals from `baseline-f95f5cd.json`, in 59 s. **R = 12 of 40**, as at
  f95f5cd. Against `baseline-f95f5cd.json`: SIM-1 and SIM-2 pass (worst median and p90 +0); SIM-6 without `--kinds`
  fails on the same two cross-place 7-runs as since F1 (Number Showdown, Under the Leaf); journeys 15 of 20
  Mathlings, rewards 50 of 64; the heuristic section is empty until the packages add learners. Packages compare
  with `npm run sim:compare -- scripts/sim/baseline.json <run.json> --kinds=<their kinds>`.
- **Lighthouse at the F tip** (`flock /tmp/mathlings-4173.lock npm run lhci`, one run each, on an idle container,
  load average about 1): at the review's fixes (`09b8f00`'s build, five runs) performance **0.83, 0.83, 0.83, 0.85,
  0.84: min 0.83, median 0.83, max 0.85** (total blocking time 157-214 ms, largest contentful paint 3.83 s every
  run); accessibility, best practices and SEO 1.00 every run. Before them, at `6b857c0`: 0.83, 0.85, 0.85 (F7's
  three) and 0.81, 0.84, 0.81 (the reviewer's three). This container moves the score by 0.02-0.04 between runs of
  one build, so a three-run median is not reproducible: F7's first figure (0.85) set a gate the unchanged tip failed
  in two of the reviewer's three runs. **INT-3's gate is the five-run median minus 0.03 (section 1): 0.80**, which
  all eleven runs at the F tip clear (lowest 0.81). INT-3 reports at least five runs with their spread.
- **`check:kinds` run time:** **9 min 9 s** with the build (the runner's own count 9 min 3 s for 744 screens, 186
  with axe), against F6's 6 min 32 s: the probe now waits for the font and misses 700 ms after the board settles.
  With the review's axe on the miss rows (248 screens with axe): **9 min 12 s** (runner 9 min 6 s).
- **Tests:** new `game/boardFit.test.ts` (6); `game/Stage.test.tsx` (1); `player/ActivityPlayer.test.tsx` (12: the
  miss committed when set after the board opened, and 11 on the dock: the column, kept, clear of the Map button, the
  band over a pad and over a sentence tier, a demonstration docking, "Show me with ..." by Tab and at 56 px, one
  speech, the fallback with no dock and the old bubble, the column kept when clear, a tall screen unchanged);
  `shell/probe/ProbeView.test.tsx` (2); `mastery/bkt.test.ts` (1); `scripts/sim/sim.test.ts` (2, and the metrics
  fixture gains a supporting item); `shell/session.test.ts` (1, the bound). Changed without weakening, as listed
  above: the seven no-new-violator tests and the session learners and ratchet. None removed or skipped.
- **Bundle** (gzip, against the F6 tip): entry 165,727 to **165,723 B (−4)**, board chunk 56,068 to 57,422 B
  (**+1,354**, the dock and its checks), stylesheets 9,534 to **9,645 B (+111**, the dock's classes; of 10,960) and
  753 B (0), all scripts 255,234 to **256,603 B of 252,850 (+1,369; 3,753 B over)**: only the TOTAL line fails, as E1
  allows until INT-3. After the review's fixes (against `6b857c0`): entry **165,726 B (+3)**, board chunk **58,168 B
  (+746**, the words' box, its scroll reading and the cue), stylesheets **9,759 B (+114**, the cue, the fade, the
  frame's ring; of 10,960) and 753 B (0), all scripts **257,331 B (+728; 4,481 B over)**: only the TOTAL line fails.
- **Gates:** typecheck, vitest **2,193 tests / 161 files**, Biome, knip clean, build, budget as above; e2e
  (`--workers=1`, visual excluded) 102 tests: 101 passed, 1 failed, the known phone seesaw ("a seesaw loaded past its
  end stop", phone-landscape); `check:fit` **0 of 150** screens; `PROBE_PORT=4330 npm run check:kinds` green against
  the shrunk list (744 screens, 186 with axe; 228 failing screens, every one listed); `npm run narration:lines` and
  `npm run godot:data` leave `lines.json`, `pending.json`, `godot/data/*.json` and `scripts/regions.json`
  byte-identical. After the review's fixes: typecheck, vitest **2,206 tests / 162 files**, Biome, knip clean, build,
  budget as above; e2e 102 tests: 101 passed, 1 failed, the known phone seesaw; `check:fit` **0 of 150**;
  `PROBE_PORT=4330 npm run check:kinds` green against the updated list (744 screens, 248 with axe; 234 failing, every
  one listed); `npm run narration:lines` and `npm run godot:data` leave the tree clean.
- **Review of F7** (`61aa5ca` to the docs commit that adds this bullet). The review found the docked words too tall
  for a first miss, a scroll box no key could reach, a frame of placed coconuts packed under a finger's width, and
  no gate that saw any of it. Fixed, each measured on probe builds of `cc78aa4`, `6b857c0` and this tip
  (`final.json` and the scripts in the F7 scratch folder):
  1. **A first miss's words fit** (`cc7be1a`). "Show me with ..." left the words' height: docked it reads "Show me"
     beside the concrete prop's picture (accessible name "Show me with bananas"), in the guide's row beside Newton in
     the column (`GuideCorner` `hintAction`; shown and tucked with his bubble) or as a small tile, picture over
     words, in the band over a pad; tall screens and the fallback bubble keep it in full. The compact panels lost
     2 px of padding top and bottom and the words' gap 1 px. The tallest first miss of any Wave 1a item (the
     demonstration rung and two more per kind-tier, 186 items at 640 x 320 and 844 x 340) takes 133 px of the
     column's 144 at 640 x 320 and 113 of the band's 126; docked words that scroll after the first miss, every Wave
     1a kind-tier at the four sizes: 12, 2, 18, 0 screens at the review → 0, 0, 0, 0.
  2. **A scroll box keys can reach** (`cc7be1a`). The words have a box of their own (`DockedWords`), a group named
     "Newton's hint"; while a later rung (Zen's breath, the worked example) is taller than the room it takes focus
     (`tabIndex` 0, read by `player/useScrollMore.ts`), is ringed on its frame (`.jg-words`; the box's own outline
     would be cut by its fade), and while more is below its foot fades under a small chevron. axe
     `scrollable-region-focusable` on the miss screens at 640 x 320 and 844 x 340: 30 → 0 (the reviewer counted 31
     with motion on). Driven to the third and fourth miss (six kind-tiers at both sizes), the box scrolls by 10-148
     px, takes focus and is clean of that rule.
  3. **Placed pieces a finger apart** (`61aa5ca`). `boardKeepsClear`'s pitch rule now measures every piece, free or
     placed, so Coconut Spill's pictorial board at 640 x 320 keeps its room and the bubble floats as before F7: no
     axe `target-size` failure the pre-dock build lacked, at the cost of `tap:counter-0` and `tap:counter-3` back on
     that one screen (listed at F6). Tap failures after a miss, every Wave 1a kind-tier against `cc78aa4`: **640x320
     309 → 62** (was 60 at the review's tip), 667x375 470 → 112, 844x340 238 → 10, 932x400 312 → 2; no screen has a
     failure it did not have at `cc78aa4`; the offer state is identical to the review's tip at all four sizes.
  4. **The gate sees it** (`09b8f00`). `check:kinds` runs axe on the miss row at 640 x 320 too (248 screens with
     axe, was 186) and fails `fit:hint-scrolls` when docked words are taller than their box (none at the tip).
     `e2e/kinds-offenders.json` took the new rows, judged line by line: the 19 miss rows at 640 x 320 failing axe
     `target-size`, every one a rule its screen failed at `cc78aa4` too, and Spill's two taps above. **2,436 failures
     on 234 screens** (2,415 on 228 at the review's tip, 2,892 on 295 at `cc78aa4`); nothing in the list is new
     against `cc78aa4` but the axe rows, first measured now. Seen and left: the column holds more obscured pieces in
     some trays (axe `target-size` nodes after a miss at 640 x 320: the default ten-frame 8-14 → 19, Bamboo Bundler's
     concrete tier 11 → 22, the three seesaw kinds 6-7 → 11; the pads 4 → 1). The phone gate's 24 px pitch holds on
     each, a tap on any free piece of a sort takes one of that sort, and refusing the column there brings back the
     bubble over their pieces and Done (the tap failures above); the rule was already failing on all of them.
  5. **SIM-1 says what F7 made it, and holds Wave 1a as before** (`0ca7c60`, section 3.3). The ratchet counts a
     skill two ways: its own items, and every item that lists it but a Wave 1b item whose kind cannot master it. At
     the tip the two differ for making ten at Lily Pond and one more and one less at Jaguar Rocks, both after the
     places before them (6 items by the second count, 4 by the first: Under the Leaf's and Coconut Countdown's
     supporting items), both within 6. The scratch landing again at `0ca7c60` with the package-file stubs: Q1 1 red,
     Q2 5, Q3 11, Q4 6, all four 23, every one in the package's own files (Q3's `sceneDerive` cases until its own
     `scenes/baseTenScene.ts` solves Another Way to Build); the ratchet green in every run.
  6. **Docs:** the column is at the board's left (F7's note said right); the Lighthouse figure is five runs with
     their spread, and INT-3's gate 0.80 (the Lighthouse bullet above and section 1).
  Tests: `player/useScrollMore.test.tsx` (5); `player/ActivityPlayer.test.tsx` (6 new, 1 replaced: "Show me" in the
  guide's row with its full name replaces the test that held it inside the hint area; tucked and shown with the
  bubble; the band's tile; the words' group, focusable only while it scrolls, with the fade and the cue; a new miss
  at the top; the tall screen's full label; the demonstration's group); `game/boardFit.test.ts` (1, placed pieces);
  `shell/session.test.ts` (1, the eight Wave 1b kinds; the twelve ratchet cases hold the second count).
  

## 1. Running the gates in this container

- **Your own checkout.** Never edit, build in or change git state in `/home/user/Mathlings` or another agent's
  worktree. A worktree is `git -C /home/user/Mathlings worktree add <dir> <base>` plus
  `cp -al /home/user/Mathlings/node_modules <dir>/node_modules`. These are hard links: never modify a file inside
  `node_modules`; new files there, such as Vite's cache, are fine. Never `npm install`.
- **Unit, lint, knip, build, budget:** `npm run verify`. From F1 until INT-3, `npm run budget` may fail on the
  **TOTAL JS line only** (E1): run the parts (`npm run typecheck && npm test && npm run lint && npm run knip &&
  npm run build && npm run budget`) and report the table with CSS. Every other budget line must pass.
- **Anything that binds port 4173 runs under the lock:** `flock /tmp/mathlings-4173.lock <cmd>`. That is the main
  e2e suite (its `webServer` serves on 4173, `playwright.config.ts:5`), `check:fit` and `lhci`. `check:kinds` and
  `e2e:kinds` take a required `PROBE_PORT` (your worktree's port: F 4330, Q1-Q4 4331-4334, INT 4335) and need no lock.
- **e2e:** `flock /tmp/mathlings-4173.lock env PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/d53321a8-e776-591a-ac22-419bc8effcae/scratchpad/pwb npm run e2e -- --workers=1 --grep-invert "visual\.spec\.ts"`.
  Playwright 1.58.1 wants chromium-1208 and the container has 1243; the shim is a folder of symlinks.
  `e2e/visual.spec.ts` snapshots are Tyler/docker-only: never run `npm run e2e:update`. **The known red is only the
  phone seesaw, `e2e/physics.spec.ts` "a seesaw loaded past its end stop" (phone-landscape).** Name it by title (it
  was line 74, then 86). Any other red is a failure.
- **Phone fit:** `flock /tmp/mathlings-4173.lock env PLAYWRIGHT_BROWSERS_PATH=<shim> npm run check:fit` (about
  14 minutes; 150 rows at f95f5cd).
- **Kinds (from F6):** `PROBE_PORT=<your port> env PLAYWRIGHT_BROWSERS_PATH=<shim> npm run check:kinds -- --kinds=<kind,kind>`
  and `PROBE_PORT=<your port> env PLAYWRIGHT_BROWSERS_PATH=<shim> npm run e2e:kinds -- <spec>`.
- **Lighthouse:** `flock /tmp/mathlings-4173.lock npm run lhci`, three runs. In this GPU-less container performance read
  0.78-0.82 after the 1a review. F7 records the F-tip median; the gate is that median − 0.03, with accessibility, best
  practices and SEO at 1.00. One build's score moves by 0.02-0.04 between runs here, so the F-tip median is of five
  runs (0.83: the gate is **0.80**), and INT-3 reports five runs with their spread.
- **Learner simulation (from F1):** `npm run sim` (section 3.3). It is CPU-heavy and four CPUs are shared: one
  simulation at a time per worktree, limited with `SIM_REGION` and `SIM_SEEDS`, vitest at two forks.
- **Narration:** never run `npm run narration:build` or edit `public/audio/narration*.json`. Run
  `npm run narration:lines` after any copy change and commit `scripts/narration/lines.json` and `pending.json`.
- **Godot:** GUT is not a gate here (no Godot binary); Tyler runs `bash godot/tools/verify.sh --tests-only`.
  `npm run godot:data` must leave `godot/data/*.json` byte-identical all wave (the export projects only default-kind
  items, `scripts/godot-data.ts`). `scripts/regions.json` changes only in F2.
- **Generated files** (`scripts/narration/{lines,pending}.json`, `godot/data/*.json`, `scripts/regions.json`): never
  hand-edit or hand-merge them. On a conflict take either side, then rerun the generator.
- Edit with the Write/Edit tools, never shell heredocs (they have corrupted regex escapes in this repo).

## 2. Conflicts, and how this plan resolves them

### 2.1 The same thing specified differently by the scouts

| Topic | Content (CT) | Runtime (RT) | Engine (EN) | Triage (TR) | **Resolution** |
|---|---|---|---|---|---|
| #50 variant word | `story` | `within_5_story` | `within_5_story` | `within_5_story` | **`story`** (E2) |
| #43 answer | three-way, mastering, pGuess 1/3 | Fair / Not fair | two-way, `supportOnly` | either, held beam | **Three-way `choice`, mastering** (E8) |
| #43 board | stones on blocks | stones off the pans, moved on at the verdict | — | `Lever.held` | **RT**, with F5's silent move and the sentence on the beam at every tier |
| #6 options | 3 cards | `Choice` widened | 4 cards | — | **4 cards, a `match` answer, `KIND_GUESS` 1/3** (E10) |
| #6 tiers | C/P/A | — | — | — | **C/P** (E10: a numeral target is cardinality) |
| #67 beam | tips live | tips live, read-outs off | — | commit-then-tip | **Tips live; containers carry the hard third; buttons enabled once both are on** (E9) |
| #36 geometry | band-20 bare facts | one frame within 10, or two frames plus a keypad | — | — | **One frame, one order on the board; reversed and past-10 items on the pad** (E13) |
| #36 reflection | live at C and P | live at C, on Done at P | — | — | **RT** |
| #38 payload | `start` = first addend as written | `start` = the bigger | — | — | **CT** |
| #38 evidence | count_on gains only on an efficient start | first try only | no evidence on inefficient | — | **A miss for count_on on an inefficient start, per-skill guess 0.5, facets** (E14; revision 1's "no evidence" let a coin-flipper master) |
| #31 skills | `[join, story]` / `[join]` | — | `[join]` | depends | **`[join]`** (E11) |
| #31 zero | results ≥ 1 | a 0 tile | — | — | **No 0 tile** |
| #53 tie | collapse off for the kind | collapse off, Ones 20 | — | child-made tie (W1) | **Collapse off for `another_way` only; Bundler unchanged** (E15) |
| Mathling names | onny, twinny, hefty | — | counton, twinny, weighty | — | **Onny, Twinny, Hefty** (E5) |
| Seesaw River order | attributes first | — | append | — | **Append** (E4) |
| Newton tie-break | teaching order | — | REGIONS order | — | **REGIONS order, pinned at INT-2** |
| E1 (own learning from mastering kinds) | — | — | adopt | — | **Not in F; an INT tool** (E16 d) |
| Guess table | `bktParamsFor` rows | `bktParamsFor` | `bktParamsFor` | `KIND_META.pGuess` | **`KIND_GUESS` + `SKILL_GUESS` in `mastery/kinds.ts`** (F1/F3) |
| Numeral speech | — | — | — | Newton says them | **The item's guide, on pointer choose** (E18) |
| Chaining (W2) | one ask | one ask | — | `speakSequence` | **One ask; no chaining** |
| Drop catch (W5) | — | — | — | Balance package or F | **F5** |
| Harness | — | — | copy the scratch sims | build-flag probe | **Tracked sim harness (F1); probe in its own outDir (F6)** |
| Budget | re-baseline | re-baseline | re-baseline | T1 at F, re-baseline at INT | **E1** |

### 2.2 Catalogue rows this plan changes (architecture §4)

#6 (type name, skills, four cards, `match`, C/P, counts 2-8, same-form right cards), #31 (`[join]` only, numeral
graded), #36 (one frame, one order on the board, reversed and past-10 on the pad, `doubles.off-by-one`), #38 (start
cards in written order, `from`, strategy tags, miss rule, per-skill guess, sums ≤ 19, re-demonstration, C/P), #43
(three-way, mastering, sentence on the beam at every tier, new tags, stones off the pans, true share), #50 (variant
word, within 10, both directions, tree branch, C/P), #53 (one ten broken, no auto-regroup, `pv.ones-digit-kept`) and
#67 (live beam, closed containers, picture buttons, enabled once both are on). INT-3 writes each row "as built".

### 2.3 Ordering mistakes and missing dependencies

1. **A supporting tag before the `recordKind` fix** would repeat the Spill capture. **Fix:** F1, before any 1b item.
2. **Tests that pin Wave 1a's world by "every skill but subitize"** (`story/story.test.ts:211-253`,
   `rewards/earn.test.ts:20-21,141-146`) change meaning when F2 adds three skills. **Fix:** F2 freezes them to the
   explicit 16 ids they hold today (every f95f5cd skill but subitize; 15 of them have items: no generator emits
   `story_problems_10`) and adds the post-1b scenario with an explicit all-skills playable set.
3. **On-ramp session tests a package cannot edit** (verified by the feasibility critic with one package's stub items
   at a time):
   - `shell/session.test.ts:277-292` breaks on Q2 (Seesaw River's ready root `attributes`) and Q1 (`doubles_near`
     is a ready root while count_on has no items); `:389-402` breaks on Q2.
   - `:304-325` ("a skill whose prerequisites the child knows is ready", three Lily Pond sessions) and `:495-515`
     ("offers a place ... down the chain of warm-up places") break on Q1 for the same reason.
   - `shell/App.test.tsx` "finishing the warm-up seeds the passed gates' prerequisites at 0.6 and writes nothing
     else" breaks on F2's DAG edit alone (the seeds gain `fluency.count_on`).

   **Fix:** F2 seeds `measurement.attributes` and `fluency.doubles_near` at 0.97 in `:277` and in all three sessions
   of `:304-325` and the `offerPlaceFor` maps of `:495-515`, `measurement.attributes` in `:389`, and re-pins the App
   seed test; assertions unchanged. INT-1 merges **Q3 before Q1**, so the merged tree never has doubles items
   without count_on items. F7 re-runs the scratch-landing check (item 13) to find anything else.
4. **`e2e/fit-probe.mjs`** `reachFactOffer` (`:185-214`) would throw at the first Which Is Heavier? item, and
   `seedSentenceTier` (`:228-238`) hard-codes 15 skills. **Fix:** F2 seeds `measurement.attributes` mastered before
   `reachFactOffer` and seeds every region skill from `scripts/regions.json` (which F2 extends with each region's
   `skills`). The on-ramp still serves relation's lowest rungs, which now include Fair Seesaw? cards, so **INT-2**
   teaches `reachFactOffer` to answer a judge card (a wrong verdict, then the right one) and adds Fair Seesaw? ids to
   `SENTENCE_SEED` if the climb lands on one.
5. **The exact ratchets** (`content/curriculum.test.ts:40-58, 84-87`) fail on Q1's branch (#31 clears
   `join_separate_10`). **Fix:** F2 switches them to no-new-violator mode, with the one predicted clearance
   (`PREDICTED_TO_CLEAR = [operations.join_separate_10]`); INT-2 makes them exact again.
6. **The pending-kind tests** (`content/curriculum.test.ts:139-144` "none is still pending" and
   `content/kinds.test.ts:44-50`'s `WAVE_1A` list) would turn red as soon as F3 declares the stubs, and an exact
   "these 8 are pending" would turn red as soon as a package clears one. **Fix:** F3 rewrites both in Wave 1a's
   no-new-violator form (`wave-0-1a.md:174`): every pending kind ∈ `WAVE_1B` with 0 items and an empty `PRODUCIBLE_*`
   row; every non-pending kind has items. INT-2 restores "no kind is pending".
7. **F3's payload rules met two existing checks:** the frame-capacity check (`content/index.ts:86`) and the Bamboo
   Bundler supply rule (`:145-148`, which rejects any `supply` with rods). **Fix:** F3 sets `frames = target > 10 ? 2 :
   1` on `double` (pad-only items never draw a frame), scopes the supply rule to `variant === "bundle"`, and gives
   `compare_quantity` its own `scatterSeed` (`core/types.ts:74`, `content/schema.ts:70-76`, `onlyOn` in the compare
   branch at `content/index.ts:157-158`), with a valid-row test for each.
8. **`answerKey`'s overloads** (`player/kernel.ts:131-134`) become false (a balance key can be a `Choice`, a compare key
   a card index), and `player/kernel.test.ts:180-195` builds the right answer by type, which is wrong for spots, both
   balance judge kinds and another_way. **Fix:** F4 restructures the key type, updates every caller, and exports
   `keyAnswer(activity): Answer` (the right Answer, built from `answerKey`), which that loop, `scenes/sceneDerive.test.ts`
   and the probe's states use; tested on synthetic items of all 8 kinds.
9. **`demonstrable`** (`shell/session.ts:87-90`) would call a spots card index 0 or 1 "not demonstrable". **Fix:** F4.
10. **"Show me with ..."** (`player/ActivityPlayer.tsx:74-97`) has no noun for spots or the heavier objects, and its
    test (`ActivityPlayer.test.tsx:658-671`) forbids "real things". **Fix:** F5 makes `concreteNoun` fall back to the
    concrete story's `pieces` before "real things" (byte-identical for every 1a kind) and adds `bird` → "birds".
11. **The strategy's path to the session** (`submit` runs from `onAnswered`, `shell/App.tsx:437-447`; `wouldMaster`
    and `masteredBy` take no strategy, `shell/session.ts:194,558-563`, `ActivityPlayer.tsx:124,264-267`, `App.tsx:840-844`;
    the three `praiseFor` calls, `ActivityPlayer.tsx:278,423,635`, and `audio/lines.ts:89` pass none). **Fix:** F4
    wires all of them (section 3.1 F4 (6)).
12. **The probe's tier and miss states** need a player seam. **Fix:** F6 adds it to `ActivityPlayer` after F5.
13. **Wave 1a's scratch-landing check** (`wave-0-1a.md:174`) found the last cross-package seams before the fork.
    **Fix:** F7 repeats it: in a throwaway copy of the F tip, add stub items for each package's kinds using only that
    package's files, one package at a time and all together, run `npm test`; every red outside the package's files is
    fixed in F before the fork.

### 2.4 Claims checked against the code at f95f5cd (by the planner)

- `recordKind` moves every skill of an item (`mastery/kinds.ts:61-71`) while the pool kinds count only mastering kinds
  (`shell/session.ts:305`); `kindCost` needs ≥ 2 kinds (`mastery/kinds.ts:143`), `rotationCost` skips the current kind
  (`:201`). The capture mechanism is real.
- `bktParamsFor(kind)` is an if-chain (`mastery/kinds.ts:216-222`) applied per skill in `nextState`
  (`shell/session.ts:321-325`); `BKT_DEFAULTS` pInit 0.2, pTransit 0.15, pSlip 0.1, pGuess 0.2
  (`core/constants.ts:32-37`); `blendedSuccess(candidate, mastery, params = BKT_DEFAULTS, eloSuccess)` and
  `selectNextItem(candidates, mastery, params, eloSuccess, cost)` (`mastery/select.ts:69-99`).
- `solvedFromAttempts(attempts)` sees only `activityId`, `skills`, `correct`, `guided` (`mastery/evidence.ts:139-145`);
  `Masters = (skill, id)` (`:39`); `rangeShown(skill, solved, ladders, masters?)` (`:166-177`).
- `Answer`, `Grade`, `answerKey` and `gradeAnswer` (`player/kernel.ts:13-26, 131-195`); the CONTENT key loop
  (`player/kernel.test.ts:180-195`).
- `onAnswered`/`onComplete` carry the celebrated `Grade` and `firstTry` (`player/useActivityMachine.ts:54-55,93,110`;
  `ActivityPlayer.tsx:296-297`), so the first try's strategy is `firstTry ? grade.strategy : undefined` without new
  state.
- `Scene.deriveAnswer: (s) => Answer` (`interaction/scene.ts:91`); `Scene.homeLabel` is one string
  (`interaction/scene.ts:109`); `moveEntityToSnap` emits `drop` `via: "key"` (`:341-355`).
- The ask bubble is `pointer-events-auto` (`player/GuideCorner.tsx:66`) and holds no button; the hint area is
  `pointer-events-none` with `auto` panels (`:185`), and the panels hold buttons (speak, "Show me with ...").
- `diagnoseBaseTen` (`player/diagnosers/baseTen.ts:25-32`); the base-ten break target (`scenes/baseTenScene.ts:61-62,134`).
- `NumberChoice` is a radio group whose choice never commits (`manipulatives/NumberChoice.tsx:1-12`); Counters' cards
  are plain buttons (`manipulatives/Counters.tsx:123-189`).
- Hop On the Log draws `FrogLog`/`FrogPond` decor (`game/decor/tenFrame.tsx:106,128`) over the cells `ownBoard` gives
  every ten-frame kind but fill_to (basket, `game/guides.ts:197-201`); `BoardTheme` already has `pond`
  (`game/guides.ts:111`). `game/decor/` holds only `makeTen.tsx` and `tenFrame.tsx`.
- `playwright.config.ts:55`: the phone project's own `testIgnore` replaces a top-level one; `knip.json` entries do not
  cover a root `playwright.kinds.config.ts`; `tsconfig.json` has no `allowJs` (a `.ts` importing `.mjs` fails).
- `TOTAL_JS_BUDGET` 252,850 B, entry 191,350 B, `UNNAMED_JS_BUDGET` 191,350 B, stylesheet 10,960 B
  (`scripts/check-bundle-budget.mjs:36-47`); `verify` ends with `budget` (`package.json:22`).
- The story bible's caption rule (4-10 words, never more than 14) and command words (Put, Tap, Hop to, Count)
  (`docs/design/story-bible.md:174-176`).
- The id freeze holds 597 ids from `617a3f8` (`content/ids.test.ts`); F2 adds f95f5cd's 1,066.

### 2.5 The critiques of revision 1: applied and rejected

Applied (P0 and P1 in full; every cheap P2): the pending-test form (2.3 item 6), the payload clashes (item 7), the
session re-pins and merge order (item 3), `keyAnswer` (item 8), the concrete-noun fallback (item 10), the strategy
wiring (item 11), `from` as the first rest (E14), the judge-kind contract (F4 (3)), the trimmed `check:kinds` on its own
port (E23), the coin-flip start (E14, E22), isolation and a positive control in SIM-4 (E22), story off #31 plus
facets (E11, E24), the re-demonstration (E14), Spots' content rule, buttons, names and tiers (E10), containers and
picture buttons for #67 (E9), `pv.ones-digit-kept` (E15), the corner on short screens (E19), the sentence on #43's
beam, its true share and button names (E8), R-VOICE's caption rule and command words (R-VOICE, E14), pointer-only
numeral speech (E18), the copy (E21), #36's tag, order and board orders (E13), SIM-3(b) at 4 for an only mastering kind
(section 3.3), the tier and random source in the learner signature (F1), `direct` and sums ≤ 19 (E14), the tray and
tag precedence and a random-below-start learner (Q1), the owner list (E25), the F2 file list and skill count (2.3 items
2-3), Q2/Q3 decor files and frozen board art, R-SANDBOX, per-project `testIgnore` and the knip entry, `compare.ts` under
`tsx`, the S1 signature, `solvedFromAttempts`' `itemById`, the strategy closure test, F3 in one commit, numerals 1-10 per
guide, heavier's buttons enabled once both are on, the silent move, the fit probe's judge card, the CSS report, one home
label for Nest Story, and the new skills' labels.

**Rejected critique notes, each with its evidence:**
- **Feasibility 12, in part: "F5 adds new `BoardTheme` values (`nest`, `pond`) for Q1."** Not added. Hop On the Log
  already draws its log and pond as decor (`game/decor/tenFrame.tsx:106-128`) over the basket cells `ownBoard` gives
  every ten-frame kind but fill_to (`game/guides.ts:197-201`), and Wave 1a's review accepted that board; `pond` already
  exists as Rhythm's number-line theme (`game/guides.ts:111`). Q1 draws the log, nest, branch and pond in
  `game/decor/tenFrame.tsx`, which it owns. `game/boards.tsx` and `SnapArt` are declared frozen (section 4); if a cell
  itself must look different, Q1 says so in its first report and INT adds the theme. The rest of the item (Q3's and
  Q2's decor files, frozen shared art) is applied.
- **Pedagogy 10, in part: "each button's label is spoken on focus and on long-press".** Not adopted. Speaking on focus
  talks over a screen reader that is already reading the button's name (the argument the same critique makes in its
  item 15 for numerals), and a long-press is a gesture no child is shown. The buttons are pictures of the objects under
  their pans, with an arrow, and the ask is spoken, so a pre-reader needs no words to choose; the accessible names
  carry the words. The picture buttons and the "Same" icon are adopted.
- **Pedagogy 7, in part: "no card name contains a digit or a number word".** Refined, not adopted as written: the same
  item's own example ("a group of three ... two apart") contains number words. A screen-reader child must hear the
  parts a sighted child sees, so names give the parts in number words and never the card's own total (E10), and the
  test asserts exactly that.
- **Pedagogy 15: "speak after a 600 ms settle (debounced)".** Not adopted: a delay keyed to how long a child rests on a
  choice is a timer on the child's input, and the screen reader already says the numeral. Pointer choice speaks;
  keyboard changes do not (E18).
- **Pedagogy 20, the alternative "count `direct` for `add_within_20` only".** Not taken: a child who drops Rhythm
  straight on the sum because they know the fact would never master counting on, and since `doubles_near` and
  `add_within_20` read `count_on`'s readiness (E3), Lily Pond would stay on its on-ramp for exactly the children who are
  ahead. `direct` stays efficient and the limit is owner-visible (E25), the critic's other option.
- **Pedagogy 23, "give `subitize` its K reading".** The other option was taken: counts capped at 2-8 so the PreK node
  stays honest (E10); 9-10 is listed for Tyler (E25).
- **Feasibility 8's alternative "`deriveAnswer` returns `Answer | null`".** Not taken: it changes `useInteraction.commit`
  and every caller for two kinds that render no Done. F4 (3) defines and tests the contract instead.

## 3. The plan

Dependency graph: **F1 → F2 → F3 → F4 → F5 → F6 → F7 → {Q1, Q2, Q3, Q4} → INT-1 → INT-2 → INT-3.**
F runs in one worktree on branch `wave1b/foundation` (suggested `/home/user/mathlings-wt/f1b`, `PROBE_PORT` 4330). The
packages run in parallel off the F tip (ports 4331-4334). INT runs in its own worktree on `wave1b/int`, starting at the
F tip (suggested `/home/user/mathlings-wt/int1b`, port 4335).

### 3.1 F: the foundation (sequential; full suite green after each step; only shared files)

After F a package touches only its family files. Every new kind is declared `pending: true` with 0 items. Default paths
are byte-identical: CONTENT, `lines.json` (except F5's numeral lines and F4's strategy praise for kinds with items, of
which there are none yet), `godot/data/*.json`, and every 1a item's behaviour.

**F1: engine evidence fixes and the learner simulation** (no content change)
- `mastery/kinds.ts` (+test):
  - `recordKind(runs, item, firstTry, masters: MastersItem)` and `kindRunsFromAttempts(attempts, itemById, masters)`
    with `type MastersItem = (item: Activity, skill: SkillId) => boolean` (distinct from `mastery/evidence.ts` `Masters`):
    a skill's run moves, or counts a success, only when `masters(item, skill)`. Required; the session passes
    `mastersSkill` at both sites (`shell/session.ts:258, 610`).
  - `KIND_GUESS: Record<KindKey, number>` (compare default and numerals 1/3, spill `SPILL_GUESS`, every other kind 0.1),
    `SKILL_GUESS: Partial<Record<KindKey, Partial<Record<SkillId, number>>>>` (empty in F1) and
    `bktParamsFor(kind, skill?) = { ...BKT_DEFAULTS, pGuess: SKILL_GUESS[kind]?.[skill] ?? KIND_GUESS[kind] }`;
    `nextState` passes the skill. Behaviour identical, tested on every `ALL_KINDS` row.
- S1 (`mastery/select.ts` +test, `shell/session.ts` +test): `params` widened to `BktParams | ((a: Activity, skill:
  SkillId) => BktParams)` in `blendedSuccess` and `selectNextItem`; the session passes `(a, s) => bktParamsFor(kindKey(a),
  s)` for learn selection, the warm-up test (`WARM_UP_BELOW`), review and stretch picks and the logged `predicted`
  (`shell/session.ts:504, 508-509, 572`). **Kept only if SIM-1 and SIM-2 against the f95f5cd baseline pass**;
  otherwise reverted in its own commit, with the numbers recorded.
- `shell/session.test.ts`: the kind-hold mirror in "simulated learners in every region" (`:829-890`) mirrors the new
  rule, its assertion kept. New test: a seeded 60% learner at Hammock Hollow, 200 items, is never served more than 6 learn
  items in a row of a kind that cannot master the skill it is served for (1a: 30). The ratchet (`:794-821`) unchanged.
- **The learner simulation, tracked** (`scripts/sim/`):
  - `harness.ts`: learners, places, starts (`cold`; `prior` = the places before it in REGIONS at 0.97; `in-place` =
    every other skill of the place and of the places before it at 0.97), seeds and metrics. `SIM_ROOT` imports another
    checkout's modules (for the f95f5cd comparison). A learner is `answer(item: Activity, tier: CpaLevel, rnd: () =>
    number): { correct: boolean; strategy?: string }`, where `tier` is the tier the session presents (its
    presentation's tier when the on-ramp sets one, else `effectiveLevel` as the player computes it) and `rnd` the seeded
    source. Demonstrations are answered right and logged guided.
  - Modes: `places.sim.ts`, `guess.sim.ts` (uniform guesser: right with probability 1 / the number of answers the item
    offers on a choice kind, 4 on spots and 3 on compare and the judge kinds, independent of `KIND_GUESS`; never right on
    a built answer; 100 items, 40 seeds), `heuristic.sim.ts` (learners from `scripts/sim/learners/index.ts`;
    **`SIM_ISOLATE=<kind>`** removes the home skill's other mastering kinds from the pool, answers its supporting kinds
    at their `bktParamsFor` guess and other skills at 75%; it also runs the positive control, a 90% learner on the same
    pool), `follow.sim.ts`, `saves.sim.ts`, `journey.sim.ts`.
  - `vitest.sim.config.ts` (node environment, forks, `maxForks` 2, long timeout, `server.fs.strict: false` for
    `SIM_ROOT`, include `scripts/sim/*.sim.ts` only); `package.json` `"sim"`.
  - `compare.ts <base.json> <run.json> [--kinds=…]`, run with `tsx` (as `godot:data` is; `tsconfig.json` has no
    `allowJs`), prints SIM-1 to SIM-10 as pass/fail with the numbers; `package.json` `"sim:compare"`.
  - `learners/index.ts` plus empty `learners/{tenFrame,balance,numberLine,baseTen,compare}.ts`
    (`export const HEURISTICS: Record<string, Heuristic> = {}`, with `Heuristic = { kinds: KindKey[]; answer: …;
    report?: true }`; `report` marks a learner reported against R instead of gated), so each package edits only its own.
  - `sim.test.ts` in `npm test`, under 10 s (one seed, one place, 20 items, plus a `compare.ts` case on tiny fixtures).
  - Metrics, all in the JSON: base-goal items (until every skill of `placeGoal` at the baseline commit, stored in the
    file, is mastered); goal items; tries per skill; per-kind learn and warm-up attempts before the goal and the index of
    the first; demonstrations followed by a try of the kind within 2 items; re-demonstrations; the longest learn run on a
    kind that cannot master the skill; guesser, heuristic and positive-control masteries; facets solved before mastery;
    Mathlings and rewards (journey); the five saves' first 20 items; the Newton-follower sequence.
- Measure and record in `scripts/sim/baseline-f95f5cd.json` (30 seeds, the engine scout's settings) and in
  `docs/curriculum/delivery/wave-1b.md` §0 "F as built": f95f5cd itself (through `SIM_ROOT` on a detached f95f5cd
  worktree); **R** (a uniform guesser on Bigger Bunch at Banana Grove, in-place: count, count_sequence and cardinality
  at 0.97, 100 items, 40 seeds); the S1 decision with numbers.
- Docs: copy this contract to `docs/curriculum/delivery/wave-1b.md`; a "Wave 1b foundation" row in
  `docs/curriculum/delivery/README.md`; `mastery/README.md`.
- **Done:** verify parts green (budget may fail on TOTAL only); knip clean; the Spill-capture test green; SIM-1 and
  SIM-2 at f95f5cd content pass; R recorded; CONTENT, `lines.json` and `godot/data` unchanged.

**F2: the skill graph, places and rewards for 1b; trim T1; re-pins; ratchet mode** (behaviour-neutral until items land)
- `mastery/dag.ts` (+test): the three nodes with labels and the two edges (E3); `mastery/dag.test.ts` pins the full
  post-1b edge list; `mastery/readiness.test.ts`: roots `count`, `subitize`, `attributes`; the standards regex covers
  "P-MATH 9".
- `rewards/catalog.ts` (+test): REGIONS (E4), MATHLINGS Onny, Twinny, Hefty (E5). `rewards/friends.ts` (+test).
  `rewards/rewardCatalog.ts` (+test): `SKILL_STICKER_ORDER` appends; counts 31/20/6/7/64. `rewards/earn.test.ts`,
  `rewards/CollectionView.test.tsx`.
- `story/lands.ts`: Hammock Hollow `warmUp` += `number_sense.subitize`; Lily Pond's warm-up comment. T1: `factSource`,
  `need` and `catchphrase` move into the test-only sidecar `story/placeNotes.ts` (a test bans app imports, the
  `5fbcac7` pattern); `story/types.ts` follows; `story/story.test.ts` keeps them complete and linted.
- Re-pins (2.3 items 2-3): `story/story.test.ts`, `rewards/earn.test.ts` (16 explicit ids, plus the post-1b scenarios:
  Jaguar Rocks asks for quick looks; a save that finished the Jungle in 1a keeps its stamps, the Jungle and the souvenir;
  Peeka and Fable are earnable); `shell/session.test.ts` (`:277`, `:304-325`, `:389`, `:495-515`); `shell/App.test.tsx`
  (the warm-up seed test); `placement/placement.ts` comment and `placement.test.ts`; `world/pick.test.ts` (every skill's
  reason sentence ≤ 14 words).
- `content/kinds.ts` `VARIETY_PENDING`: adds `fluency.count_on` (wave "2", "design gap: one kind, Count On From the Bigger
  (#38)"), `fluency.doubles_near` (wave "2", "design gap: one kind, Pond Reflection (#36); a fact_recall:doubles kind is
  the cheap second") and `measurement.attributes` (wave "3", "one kind, Which Is Heavier? (#67); the Wave 3 measurement
  families add the second"). `subitize`: "one kind, Jaguar Spots (#6); Peek Basket (#5) in Wave 2". `story_problems_10`:
  wave "2", "one kind, Nest Story (#50); Hop On the Log's \"how many now?\" (#30) or #45 is the second".
  `ONE_MASTERING_KIND` unchanged.
- `content/curriculum.test.ts`, **no-new-violator mode for the package phase**: `VARIETY_PENDING` must list every
  violator; a stale entry is allowed only for `PREDICTED_TO_CLEAR = [operations.join_separate_10]`; the hard-coded list
  becomes the F2 list; waves ∈ {"1b","2","3"}. `ONE_MASTERING_KIND` stays exact. **New exact invariant:** the kinds
  whose items carry a skill homed in another live place equal f95f5cd's computed list (`make_ten:hidden`,
  `number_line_jump:count_back`, `compare_quantity:numerals`, plus any others the computation finds); no 1b kind may join
  it (E16 d). Predicted post-1b exact sets, written in a comment: `VARIETY_PENDING` = subitize, compare_numerals,
  within_5, unknown_position, count_on, doubles_near, attributes, story_problems_10; `ONE_MASTERING_KIND` = make_ten,
  compare, one_more_less, number_bonds_10.
- `content/ids.test.ts` + `content/__fixtures__/ids-f95f5cd.json`: f95f5cd's 1,066 ids frozen too.
- `e2e/fit-probe.mjs` (2.3 item 4); `scripts/regions-data.ts` (+test) writes each region's `skills` into
  `scripts/regions.json`; `godot/data/*.json` unchanged.
- **Done:** verify parts green; knip; e2e green apart from the known red; `check:fit` 150 of 150; CONTENT, `lines.json`
  and `godot/data` unchanged; entry about 2.5 KB smaller (report it); SIM-2 against F1 unchanged.

**F3: the eight kinds' words, tiers, payloads, content rules and pending stubs** (**one commit**: growing `VARIANTS`
makes `KIND_TIERS`, every `*_KIND_META`, every `PRODUCIBLE_*` and `KIND_GUESS` incomplete at once)
- `core/kind.ts` (+test): `VARIANTS` (ten_frame_build += separate, double, story; number_line_jump += count_on;
  base_ten_compose += another_way; balance_equation += true_false, heavier; compare_quantity += spots: 30 kinds).
  `KIND_TIERS`: separate, double, another_way, true_false `CPA_ORDER`; story, count_on, heavier, spots
  `CONCRETE_PICTORIAL`, each with its reason. `tiersFor`: a `double` with target > 10 or `addends[0] > addends[1]` →
  `["abstract"]`. `numbersIn`: heavier → `[]` (band 5); spots keeps `a` and `b`.
- `core/types.ts` and `content/schema.ts` (both directions of `_typeCheck`): `addends?: [number, number]` (double);
  `tens?: number` (another_way); `objects?: [string, string]`, `ask?: "heavier" | "lighter"` (heavier); on
  `compare_quantity`: `targetForm?: SpotForm`, `scatterSeed?: number` (the target's arrangement) and `options?: { count:
  number; form: SpotForm; seed: number }[]`, with `SpotForm = "dice" | "frame" | "fingers" | "row" | "scatter"`.
  `HEAVIER_OBJECTS` (the named objects with their fixed masses) and `HEAVIER_CONTAINERS` (`basket`, `sack`, `box`) as
  exported constants in `core/types.ts` or a new `core/objects.ts`.
- `content/index.ts` `checkKind` (+test, one failing row per rule and one valid row for each kind):
  - Field placement: `prefill` on fill_to, join, separate, story; `scatterSeed` on scatter (ten_frame_build) and spots
    (compare_quantity); `supply` on bundle and another_way, and **the loose-ones-only supply rule scoped to `bundle`**.
  - separate: 2 ≤ prefill ≤ 10, 1 ≤ target < prefill, frames 1.
  - story: 1 ≤ prefill ≤ 9, 1 ≤ target ≤ 10, prefill ≠ target, frames 1; `nestSpaces` = 5 when prefill ≤ 4 and target
    ≤ 4, else 10 (exported `nestSpaces(item)`); prefill < nestSpaces; an add-to's target < nestSpaces.
  - double: `addends` a, b ≥ 1, |a − b| ≤ 1, a + b = target ≤ 20, `frames = target > 10 ? 2 : 1`.
  - count_on: interval 1, `step = target − start`, min(start, step) 1-3, max 4-17, target ≤ 19, `lineMax` 20.
  - another_way: `tens = floor(value/10) − 1 ≥ 1`, 20 ≤ value ≤ 99, `supply.rods ≥ floor(value/10)`, `supply.units ≥
    value − 10·tens`.
  - true_false: no `unknown`, `missing: "right"`, every operand and side value 0-10; exempt from the balanced-sides check
    (`content/index.ts:195-203`).
  - heavier: `objects` and `ask` required; `left`/`right` whole masses 1-4; `missing: "right"`; exempt from the
    balanced-sides check; a named object's mass equals its `HEAVIER_OBJECTS` mass; a container may carry any.
  - spots: 2 ≤ a ≤ 8; exactly 4 options; exactly one with count a; every count within ±2 of a and ≥ 1, at least two at
    ±1; at least one wrong option in `targetForm`; a right option in `targetForm` has `seed ≠ scatterSeed` and is never
    dice; dice only for counts ≤ 6; `b` = the largest option count.
  - Ids `${type}:${variant}-…`; no timer keys.
- **Cross-item rules** in a new F-owned test, `content/wave1b.test.ts` (vacuous at 0 items, binding when items land):
  true_false true share 30-40% and false items split a/b within one; heavier containers ≥ 50%, every hardest-third item
  (by `skillLadders`) a container, heavier and lighter asks each ≥ 35%, same 20-30%; spots right card in the target's form
  in 20-35% of items; count_on's hardest third holds both orders, each ≥ 1/3; story add and take each ≥ 40%; double board
  items (tiers not abstract-only) have `addends[0] ≤ addends[1]`.
- Pending stubs (the 1a pattern): a `pending: true` `KIND_META` row and an empty `PRODUCIBLE_*` row for each of the 8
  kinds in `content/generators/{tenFrame,numberLine,baseTen,balance,compare}.ts` and `player/diagnosers/{…}.ts`.
  `content/curriculum.test.ts:139-144` and `content/kinds.test.ts:44-50` in the ⊆ form (2.3 item 6), with
  `WAVE_1B` the 8 keys. `mastery/kinds.ts`: `KIND_GUESS` spots 1/3, true_false 1/3, heavier 1/3, the other five 0.1;
  `SKILL_GUESS` `number_line_jump:count_on` → `{ "fluency.count_on": 0.5 }`.
- `game/guides.ts` (+test): `regionByType` rules before the size rules (separate and story → hammock_hollow; double and
  count_on → fact_forest; spots → jaguar_rocks; the other three already resolve); `numberLineTheme`: count_on → "pond".
- **Done:** verify parts green; knip; `ALL_KINDS` 30 with 8 pending; CONTENT, `lines.json` and `godot/data` byte-identical.

**F4: answers, keys, grading, the oracle, strategy evidence and facets**
- `player/kernel.ts` (+test):
  - `Answer` += `{ kind: "match"; option: number }`; `position` gains `from?: number` (where counting started, E14;
    grading ignores it). true_false and heavier reuse `choice`. `Grade.strategy?: string`.
  - One total `answerKey(activity): AnswerKey` (`number | Choice`) with narrowed helpers; every caller updated with
    byte-identical output (hints, stories, diagnosers, sentences, `balanceLayout`, scene tests, `shell/session.ts`
    `demonstrable`: a match kind when its target count ≥ 2, a choice kind always).
  - **`keyAnswer(activity): Answer`**, the right Answer from the key, used by `player/kernel.test.ts:180-195`,
    `scenes/sceneDerive.test.ts` and the probe; tested on synthetic items of all 8 kinds.
  - Keys: separate, story, double, count_on → `target`; another_way → `value − 10·tens`, graded as `compose` with `tens
    === activity.tens && ones === key`; true_false → `"equal"` when the sides match, else `"a"` (left more) or `"b"`;
    heavier → the heavier side, a and b swapped for `ask: "lighter"`, `"equal"` for same masses; spots → the index of the
    option with count `a`. `export const JUDGE_KINDS` = true_false and heavier.
  - `gradeAnswer` branches; `Grade.strategy = strategyOf(activity, answer)` on right and wrong answers.
- `player/answerSpace.ts` + `player/kernel.equivalence.test.ts`: the oracle covers match options, choices for the judge
  kinds, compose ones 0-19 for another_way, positions with `from` over every tick. `UNPRODUCED` stays empty.
- **The judge-kind contract** (`scenes/sceneDerive.test.ts`, synthetic true_false and heavier items now, real items
  later): `gradeAnswer(judgeItem, a).correct` is false for every non-`choice` Answer, so a board cannot be graded right
  on its own; the CONTENT key/miss loop skips `JUDGE_KINDS` by kind key (an explicit list, asserted); the renderer test
  that no Done renders is the package's.
- Strategy:
  - `player/strategy.ts` (+test): `strategyOf(activity, answer): string | undefined` over per-family functions.
  - `player/diagnosers/numberLine.ts`: `strategyNumberLine`, the total mapping of E14, and the
    `PRODUCIBLE_STRATEGIES` row for count_on (`from-bigger`, `started-smaller`, `counted-all`, `direct`,
    `other-start`). Tests: from-bigger by a start card, by a drag and hop by hop (7, 8, 9 from 7); started-smaller hop
    by hop; a restart resets `from`.
  - `content/kinds.ts`: aggregate `PRODUCIBLE_STRATEGIES`; closure test: every emitted strategy is declared, never a
    misconception tag, not in `CORRECTIONS`, and every `STRATEGY_EVIDENCE[kind].efficient` tag is in
    `PRODUCIBLE_STRATEGIES[kind]`.
- Evidence (one rule in one place):
  - `core/types.ts` `Attempt.strategy?: string` (a tag, never a recording); `persistence/transfer.ts` `attemptSchema` +=
    `strategy: z.string().optional()` (round-trip test; no version bump).
  - `mastery/evidence.ts` (+test): `STRATEGY_EVIDENCE = { "number_line_jump:count_on": { skill: "fluency.count_on",
    efficient: ["count_on.from-bigger", "count_on.direct"] } }` and `countsAs(item, skill, correct, strategy):
    boolean` (= correct, and for a skill with a rule also an efficient strategy; a missing strategy is inefficient).
    `solvedFromAttempts(attempts, itemById?)` applies it; `type FacetOf = (skill: SkillId, id: string) => string |
    undefined`; `rangeShown(skill, solved, ladders, masters?, facetOf?)` also needs one own solved item per facet value
    present among the skill's own ladder items; `skillsShownBy` passes `facetOf` through.
  - `content/kinds.ts`: `RANGE_FACETS` (E24) and `facetOf` built from CONTENT.
  - `mastery/kinds.ts` `recordKind`/`kindRunsFromAttempts` use `countsAs` for the run's success.
  - `shell/session.ts` (+test): `Answered.strategy`; `submit` updates BKT per skill with `countsAs` (so an inefficient
    start is a miss for count_on and a success for add_within_20), records solved and the kind run the same way, logs
    the attempt with its strategy; Elo, `missesInRow` and the fact schedule stay on correctness. `wouldMaster(correct,
    guided, strategy?)` uses the same rule. **Re-demonstration** (E16 g): the session counts inefficient first tries in a
    row per strategy kind (rebuilt from the log on hydrate) and, at `REDEMO_AFTER_INEFFICIENT` (2), sets `demonstrate`
    on the next item of that kind (its demonstration rung, logged guided), then resets. Tests over synthetic count_on
    items: `countsAs`, `solvedFromAttempts`, `kindRunsFromAttempts` and a hydrate rebuild agree with the live rule;
    facets hold back mastery until each is solved; the re-demonstration fires once after two inefficient starts.
  - `scripts/sim/harness.ts` passes the learner's strategy to `submit`.
- The player and shell (2.3 item 11):
  - `player/useActivityMachine.ts`: `beatHoldMs` and `beatMs` take `(grade, firstTry)`.
  - `player/ActivityPlayer.tsx`: `masteredBy?(firstTry, demonstrated, strategy?)`; `celebrationFor(grade, firstTry)`;
    the three `praiseFor` calls (`:278`, `:423`, `:635`) pass the celebrated grade's `strategy`.
  - `shell/PlayScreen.tsx` passes them through; `shell/App.tsx` (+test): `handleAnswered` calls
    `s.wouldMaster(firstTry, demonstrated, firstTry ? grade.strategy : undefined)` and `s.submit({ correct: firstTry,
    guided, strategy })`; `masteredBy` (`:840-844`) forwards the strategy.
  - `game/story.ts` `praiseFor(activity, firstTry, level?, strategy?)` passes it to the family praise.
  - `audio/lines.ts` lists `praiseFor(item, firstTry, level, s)` for every `s` in `PRODUCIBLE_STRATEGIES[kindKey(item)]`
    (+ a test that every strategy praise is in the line set).
- **Done:** verify parts green; knip; every legacy hint, praise, sentence, diagnosis over `answerSpace`, ask and answer
  key dumped before and after (the F0.3 method) and byte-identical; CONTENT, `lines.json` and `godot/data` unchanged.

**F5: board and player seams**
- Skins (`game/story.ts`, `game/art.tsx`): `PieceSkin` += `bird`, `feather`, `leaf`, `mango`, `pineapple`, `basket`,
  `sack`, `box` (coconut, nut, stone, banana reused), each with a `SKIN_NOUN` entry and a `PieceArt` case; placeholder
  drawings `game/pieces/Bird.tsx` (Q1 owns it after) and `game/pieces/JungleObjects.tsx` (Q2). `counterSkin`: separate
  and double → froglet, story → bird, before the size rule. A per-entity hook `skinOf(activity, entity, tier) =
  entity.data.skin ?? skinFor(…)` at the four `game/Stage.tsx` sites (`:274, 590, 638, 751`). `PieceArt` looks
  `reflected` (flipped, translucent, a ripple line) and `plain` (a box with no detail), from `entity.data`.
- `player/ActivityPlayer.tsx` `concreteNoun`: `CONCRETE_NOUN[prop] ?? (story.pieces || "real things")` with the
  fingers case kept; `CONCRETE_NOUN.bird = "birds"`; the test (`ActivityPlayer.test.tsx:658-671`) gains a row per 1b
  kind's expected noun once items exist (INT-2) and asserts every 1a noun unchanged now.
- Lever mass (`game/physics/world.ts`, `game/usePhysics.ts`, + tests): `Body.mass` (default 1), `leverLoads` sums mass,
  init and sync read `entity.data.mass ?? 1`; every existing seesaw byte-identical, by test.
- `interaction/snap.ts` `resolveSnap` (+test): the drop test uses the snap's tilt offset as the press does (W5).
- `interaction/scene.ts` (+test): `Scene.demoTo?: string`, read by `game/Stage.tsx` `demoMove`; `moveEntityToSnap(s,
  entityId, snapId, opts?: { silent?: boolean })`, where `silent` emits no `drop` event (the renderer's own moves, E8).
- `manipulatives/abstractSentence.ts` `answeredOnPad(activity)`: spatial, and not true_false; used at
  `player/ActivityPlayer.tsx:498-499`, in `audio/lines.ts` (pad hint lines), in `game/stories/shared.ts`
  (`abstractPraise`) and in the CONTENT-wide tier loops.
- `player/GuideCorner.tsx` + `player/ActivityPlayer.tsx` (+tests), E19 (a): on short screens the ask and nudge bubbles
  are `pointer-events-none`; a press on the board tucks the ask bubble (the press still reaches the piece); the guide's
  button toggles it; the screen-reader copy stays. Tall screens unchanged.
- Speech (E18): `audio/numerals.ts` `speakNumeral(n, speaker)` (same gating, volume and rate as every line; nothing waits
  on it) and `numeralLines()` = the numerals 1-10 in the voice of every guide that hosts an item of
  `NUMBER_CHOICE_KINDS` (scatter, separate, story, double), registered in `audio/lines.ts`.
  `manipulatives/NumberChoice.tsx` gains `onChoose?(n: number, via: "pointer" | "key")`; `manipulatives/TenFrame.tsx`
  wires Firefly Count to speak on pointer choices only. Then `npm run narration:lines`.
- **Done:** verify parts green; knip; e2e green apart from the known red; `check:fit` 150 of 150; `lines.json` grows only
  by the numeral lines (report the pending delta by speaker); every 1a board unchanged in a live check of each station's
  first item, a Swap Sides seesaw and Firefly Count, apart from numeral speech and the short-screen bubble.

**F6: the kind probe, `check:kinds` and `e2e:kinds`**
- The probe build: `vite.config.ts` `define: { __PROBE__: JSON.stringify(process.env.MATHLINGS_PROBE === "1") }` and tests
  exclude `dist-probe/**`; `src/vite-env.d.ts` declares `__PROBE__`; `src/main.tsx` lazy-imports
  `shell/probe/ProbeView.tsx` only inside `if (__PROBE__ && …has("probe"))`; a guard test (the `shell/entry.test.ts`
  TypeScript-parser pattern) that nothing else imports the probe; `.gitignore`, `knip.json` and Biome ignore
  `dist-probe`. Nothing `audio/lines.ts` reaches may touch `__PROBE__` (`scripts/narration/export-lines.mjs` loads it
  through Vite SSR with no `define`).
- `shell/probe/ProbeView.tsx` (+test): `?probe=<activityId>&tier=<cpa>&state=<fresh|miss|offer>` renders the real frame
  and `PlayScreen` (extract the frame from `shell/App.tsx` if needed, behaviour-identical, `App.test.tsx` green).
  `state=miss` uses a new `ActivityPlayer` prop that opens the item as after one first-try miss, with a wrong answer from
  `player/answerSpace.ts`; `state=offer` passes a stub offer. `window.__probeKinds` lists, per non-pending kind and tier,
  the demonstration rung and two more ladder items.
- `npm run check:kinds` (`scripts/mobile/kinds-check.mjs` + `e2e/kinds-probe.mjs`): builds `dist-probe/` with
  `MATHLINGS_PROBE=1`, serves it on the required `PROBE_PORT`, and runs E23's matrix: no scroll or clip; Done visible
  where there is one; every piece, key and choice answers a tap at its centre (`elementFromPoint`); free pieces ≥ 24 CSS
  px apart on phones; axe (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) zero serious or critical. `--kinds` filters.
  `e2e/kinds-offenders.json` lists today's 1a failures as a no-new-violator ratchet (an unlisted failure fails; a
  listed one that passes must be deleted). Record the full run time in "F as built"; if over 30 minutes, trim the
  matrix further (states first, then sizes) and record what was dropped.
- `npm run e2e:kinds`: `playwright.kinds.config.ts` (testDir `e2e/kinds`, the main config's three projects, a
  `webServer` building and serving `dist-probe` on `PROBE_PORT`); **`/kinds\//` added to every project's `testIgnore`
  in `playwright.config.ts`** (the phone project's own list replaces a top-level one, `:55`); `knip.json` `entry` +=
  `playwright.kinds.config.ts`; `e2e/kinds/probe.ts` exports `openProbe(page, id, tier, state)`;
  `e2e/kinds/smoke.spec.ts` plays one 1a kind per family.
- **Done:** verify parts green; knip; main e2e green apart from the known red and running no kinds spec; `e2e:kinds`
  smoke green on the three projects; `check:kinds` passes on every 1a kind against the offender list; the shipped `dist/`
  has no probe code (grep plus the guard test).

**F7: the hint panels on short screens, the scratch landing, and the package baseline**
- E19 (b): `player/ActivityPlayer.tsx`, `player/GuideCorner.tsx` and, if the reservation route is chosen,
  `game/boardFit.ts` (+tests): on short screens the hint and correction panels dock where no control's tap centre is
  under them. Measured with `check:kinds` `miss` state on every 1a kind at the four phone sizes, before and after; the
  offender list may only shrink, and any 1a offender left is listed with its reason. `check:fit` stays green.
- The scratch landing (2.3 item 13): in a throwaway copy of the F tip, add stub items for each package's kinds through
  that package's own files (the engine scout's `engine/wave1bStubs.ts` is a start), one package at a time and all four
  together; run `npm test` each time. Fix in F every red outside the package's own files; record what was found.
- Freeze the package baseline: `npm run sim` at the F tip, every mode, 30 seeds (40 for guess and heuristic) →
  `scripts/sim/baseline.json` (with R). Record the F-tip Lighthouse median (`flock … npm run lhci`, three runs), the
  `check:kinds` run time and the budget table in "F as built" and the delivery README row.
- **Done:** verify parts green; knip; main e2e green apart from the known red; `check:fit` 150 of 150; `check:kinds` on
  every 1a kind green against the (shrunk) offender list; the scratch landing green or every red fixed; baseline
  committed.

### 3.2 The packages (parallel, after F7; disjoint ownership)

| Pkg | Kinds | Owns (create or edit; no other package touches these) |
|---|---|---|
| **Q1 TenFrame** | #31 separate, #50 story, #36 double | `scenes/tenFrameScene.ts`(+test), `manipulatives/TenFrame.tsx`(+test), `manipulatives/NumberChoice.tsx`(+test), `content/generators/tenFrame.ts`(+test), `content/hints/tenFrame.ts`(+test), `content/corrections/tenFrame.ts`(+test), `player/diagnosers/tenFrame.ts`(+test), `game/stories/tenFrame.ts`(+test), `manipulatives/sentences/tenFrame.ts`(+test), `game/decor/tenFrame.tsx`, `game/pieces/Froglet.tsx`, `game/pieces/Bird.tsx`, `scripts/sim/learners/tenFrame.ts`, `e2e/kinds/tenframe.spec.ts` |
| **Q2 Balance** | #43 true_false, #67 heavier | `scenes/balanceScene.ts`(+test), `manipulatives/BalanceScale.tsx`(+test), `manipulatives/balanceLayout.ts`, `content/generators/balance.ts`(+test), `content/hints/balance.ts`(+new test), `content/corrections/balance.ts`(+new test), `player/diagnosers/balance.ts`(+test), `game/stories/balance.ts`(+new test), `manipulatives/sentences/balance.ts`(+test), `game/pieces/JungleObjects.tsx`, `game/decor/balance.tsx` (new), `scripts/sim/learners/balance.ts`, `e2e/kinds/balance.spec.ts` |
| **Q3 Line + Base** | #38 count_on, #53 another_way | `manipulatives/numberLineLayout.ts`, `scenes/numberLineScene.ts`(+test), `manipulatives/NumberLine.tsx`(+test), `content/generators/numberLine.ts`(+test), `content/hints/numberLine.ts`(+new test), `content/corrections/numberLine.ts`(+new test), `player/diagnosers/numberLine.ts`(+test), `game/stories/numberLine.ts`(+new test), `manipulatives/sentences/numberLine.ts`(+test), `game/decor/numberLine.tsx` (new), `scenes/baseTenScene.ts`(+test), `manipulatives/BaseTenBlocks.tsx`(+test), `manipulatives/baseTenLayout.ts`, `content/generators/baseTen.ts`(+test), `content/hints/baseTen.ts`(+test), `content/corrections/baseTen.ts`(+new test), `player/diagnosers/baseTen.ts`(+test), `game/stories/baseTen.ts`(+new test), `manipulatives/sentences/baseTen.ts`(+test), `game/decor/baseTen.tsx` (new), `scripts/sim/learners/{numberLine,baseTen}.ts`, `e2e/kinds/line-base.spec.ts` |
| **Q4 Compare** | #6 spots | `manipulatives/Counters.tsx`(+test), `manipulatives/SpotCard.tsx` (new, +test), `manipulatives/spotNames.ts` (new, +test), `content/generators/compare.ts`(+test), `content/hints/compare.ts`(+new test), `content/corrections/compare.ts`(+new test), `player/diagnosers/compare.ts`(+test), `game/stories/compare.ts`(+new test), `scripts/sim/learners/compare.ts`, `e2e/kinds/compare.spec.ts` |

Every other file belongs to F or INT. READMEs (`manipulatives/`, `scenes/`, `player/`, `game/`, `content/`) are INT's: a
package writes its README paragraphs into its report's `contractNotes`, and INT pastes them. A package that needs a change
outside its list reports it under `outOfScope` **in its first report**, not its last.

**Rules for every package** (R-…):
- **R-NOREAD:** nothing tells the child the answer before they commit: read-outs, beam tilt (except #67, where the beam is
  the instrument and the answer buttons wait until both things are on), auto-grouping, captions, aria-live text, piece,
  space and card names that carry or continue to the answer, and a sentence that names the operation the story asks for.
  A render test per kind and tier asserts it. Named risks: #43's beam and read-out, #67's read-out and Pixel's colour,
  #31's and #50's spaces and piece names, #36's reflection at P, #53's running value, #38's landing label, #6's card
  names (no card's own total) and numerals.
- **R-EVIDENCE:** run the learner simulation (section 3.3) for the package's kinds and pass SIM-1 to SIM-10; paste the
  `npm run sim:compare` table in `verification`; write the kind's heuristic learners (with `report: true` only for the
  random-strategy learner) in the package's `scripts/sim/learners/<family>.ts`.
- **R-PHONE:** `check:kinds` for the package's kinds is green at every size, tier and state in E23's matrix: a choice
  row, `NumberChoice` row or start-card row sits beside the board on a sideways phone without covering a piece; every
  control answers a tap at its centre with the ask bubble up, after a miss, and with Newton's offer docked at 640x320;
  free pieces ≥ 24 CSS px apart. Each new board also needs a live check by touch, mouse and keyboard (screenshots listed).
- **R-VOICE:** every new line goes through the registered hooks (the family's story, hint and correction modules, which
  `audio/lines.ts` enumerates). Nothing waits on speech with a fixed timer, only `spokenDurationMs` (null when no voice
  speaks, so nothing may depend on hearing it). Legacy copy and speakers unchanged. Copy rules (story bible §7,
  `docs/design/story-bible.md:174-181`): every hint and correction caption 4-10 words, no sentence over 14 (a lint in
  each family's test); the command words are Put, Tap, Hop to and Count (a new one needs a recorded reason); no
  `BANNED_CHILD_WORDS` ("level" and "wrong" are banned); no idioms; process praise only. Corrections are static per tag
  and noun-free when a tag is shared across kinds. Narrowed rungs are true of any board state. Worked rungs are present
  tense and only at miss ≥ 4. Report the pending delta by speaker after `npm run narration:lines`.
- **R-IDS:** ids `${type}:${variant}-<params>`, unique, permanent, never colliding with a frozen id. The home skill first in
  `skills` (`regionOf`). Generators output easiest first, at least 24 items per kind.
- **R-PENDING:** clear the kind's `pending` flag and fill its `PRODUCIBLE_*` row in the same commit as its first items.
  Every declared tag needs a `CORRECTIONS` entry and must be producible from `player/answerSpace.ts`'s wrong answers.
- **R-GODOT:** never add a skill to, or edit, a default-kind item. If `npm run godot:data` changes `godot/data/*.json`, stop.
- **R-BUDGET:** `npm run budget` may fail on TOTAL JS only. The entry, stylesheet and unnamed-chunk lines must pass.
  Report entry, `boardScreens`, total and CSS deltas against the package base; a stylesheet over budget is a first-report
  item. Never edit `scripts/check-bundle-budget.mjs`.
- **R-BISECT:** every commit passes `npm run typecheck` and the tests it touches.
- **R-RATCHET:** do not edit `content/curriculum.test.ts`, `content/wave1b.test.ts`, `content/kinds.ts`, `content/kinds.test.ts`
  or any other F-owned test. The ratchets run in no-new-violator mode (F2, F3).
- **R-SANDBOX** (Q1, Q2, Q3): the exports free play imports keep their names, signatures and default behaviour —
  `buildTenFrameScene` (Q1); `BEAM_HALF`, `DISC_R`, `PAN_DROP`, `PIVOT_X`, `PIVOT_Y`, `SCENE_H` (Q2);
  `buildBaseTenScene`, `regroupOnesZone`, `TENS_ZONE`, `ONES_ZONE`, `settleBreakZone`, `unitHomesBounds`, `UNIT`,
  `buildNumberLineScene`, `AXIS_Y`, `canvasSize`, `tickX` (Q3) (`sandbox/boards.ts:25-30`, `sandbox/SandboxBoard.tsx:18-34`)
  — and `sandbox/*.test.*` stays green unchanged.
- **R-ART:** `game/boards.tsx`, `game/art.tsx` (`SnapArt`, `PieceArt`) and `game/Stage.tsx` are frozen; a package draws its
  scenery in its own `game/decor/<family>.tsx` and pieces in its own `game/pieces/*`.

### 3.3 The learner simulation (every package and INT)

Run it on the package branch with `npm run sim` (`SIM_REGION=<home place>[,<every place the kind's items enter>]`,
`SIM_SEEDS=1..30`, 40 for the guesser and heuristic modes, `SIM_ISOLATE=<kind>` for SIM-4). Compare with
`npm run sim:compare -- scripts/sim/baseline.json <run.json> --kinds=<the package's kinds>`.

| Id | Criterion |
|---|---|
| SIM-1 | **Ratchet:** a perfect learner, cold and prior, masters every skill of every place within its bound, counted two ways (`shell/session.test.ts` "attempts to mastery", green): (a) its own items, those whose kind can master it (`mastersSkill`), and (b) every item that lists it but a Wave 1b item whose kind cannot master it, so Wave 1a's items are counted as before F7 and a package's supporting items are no tries of the skill they support. The bound is max(6, the BKT floor on the skill's quickest mastering kind + 1 for the demonstration) (`rightAnswersToMaster`): 6 for every skill but `fluency.count_on`, 7 (its start is a one-in-two guess; a test pins that only it exceeds 6). At the F tip (a) and (b) differ for two Wave 1a skills, whose supporting items (b) still counts: making ten at Lily Pond after the places before it (6 by (b), 4 by (a): Under the Leaf's) and one more and one less at Jaguar Rocks after the places before it (6 and 4: Coconut Countdown's). `npm run sim:compare`'s SIM-1 counts (a) (`ratchetBound`). |
| SIM-2 | **No regression:** base-goal items at 75%, 90% and 100%, cold and prior, for the home place and every place the kind's items enter: median at most +1 and p90 at most +3 against `scripts/sim/baseline.json`. The full goal grows by the new skills; report it, no gate. |
| SIM-3 | **Served as learning:** (a) in-place at 75%: the kind's first non-demonstration learn or warm-up attempt comes within 10 items in ≥ 24 of 30 seeds. (b) cold at 75%: median non-demonstration learn or warm-up attempts of the kind before the place's goal **≥ 4 for a skill's only mastering kind** (#6, #36, #38 for count_on, #50, #67), with one own solve per facet before mastery in ≥ 27 of 30 seeds, and **≥ 2 for a second mastering kind** (#31); reported for a third (#43, #53). |
| SIM-4 | **Real evidence:** each named heuristic learner, in isolation (`SIM_ISOLATE`), masters the kind's home skill in ≤ 2 of 40 seeds within 100 items, cold and in-place; the positive control (90%, same pool) masters it in ≥ 38 of 40. The uniform guesser on a choice kind and a `report: true` learner are reported against R; above R is an INT item. `KIND_GUESS`/`SKILL_GUESS` name the honest guess; a guess of 1/2 or worse forces `supportOnly` unless the skill has a rule in `STRATEGY_EVIDENCE`. |
| SIM-5 | **Demonstration followed:** ≥ 80% of the kind's demonstrations are followed by a try of the kind within 2 items. |
| SIM-6 | **No capture:** a 60% learner is never served more than 6 learn items in a row of a kind that supports, but cannot master, the skill it is served for. |
| SIM-7 | **Never empty, no loop:** "simulated learners in every region", "finishes within 40 items, none more than 3 times" and "a finished place keeps the whole place in play" stay green. |
| SIM-8 | **Strategy replay (#38):** Q3 replays a recorded simulation session's attempt log (with strategies) through `createSession` and gets the same solved sets, kind runs and mastery; INT-2 adds the session-level test with real items. |
| SIM-9 | **Journey:** every Mathling earnable at INT (20 of 20, catalogue 64); on a package branch, report the skills still waiting. |
| SIM-10 | **Saves, Newton and re-demonstrations:** report the five saves' first 20 items, the Newton-follower sequence, and how often #38's demonstration replays; no assertion. |

### 3.4 INT (single owner, after all four packages)

- **INT-1, merge:** Q3, Q1, Q2, Q4, in that order (Q3 first so doubles items never land without count_on items),
  `--no-ff`, hand-written messages; never rebase, squash or cherry-pick; generated files regenerated inside each merge.
  After each merge: typecheck, test, `npm run sim` for the merged places (all criteria), `check:kinds` for the merged
  kinds on port 4335, and the budget table. Cross-package breaks get the smallest correct fix, each in its own commit;
  the engine scout's E1 is the named tool if a place is pulled off its base goal (with numbers).
- **INT-2, exact ratchets, copy and pins:** `VARIETY_PENDING` and `ONE_MASTERING_KIND` exact (predicted in F2), waves
  "2"/"3"; no kind pending (`content/curriculum.test.ts`, `content/kinds.test.ts`); the item floor; the cross-place list;
  `PRODUCIBLE_STRATEGIES` closure; `UNPRODUCED` empty; the concrete-noun rows for the 1b kinds. E21's copy. Pins: a fresh
  Seesaw River opens on Which Is Heavier?, Jaguar Rocks' first item is the Spots demonstration, a cold Lily Pond is on the
  on-ramp; the Newton-follower sequence re-read, not blindly re-pinned; 20 Mathlings and 64 rewards earnable; the
  session-level strategy replay with real count_on items (SIM-8); `reachFactOffer` answers a judge card and
  `SENTENCE_SEED` (2.3 item 4). Every package's `outOfScope`, `notDone` and open review issues, each delivered or
  rejected with a reason. READMEs and the architecture rows.
- **INT-3, budget, full gates and docs:** E1's re-baseline (T2/T3 only on "trim first"); full gates (verify with budget,
  knip, e2e with only the phone seesaw red, `check:fit`, `check:kinds` every kind, `e2e:kinds`, lhci at the F-tip median −
  0.03 with the rest at 1.00, `npm run sim` every place and mode, `godot:data` and `narration:lines` clean); docs:
  CLAUDE.md, `architecture.md`, the delivery README and "Hand to Tyler".

## 4. Shared files and their order

- `core/kind.ts`, `content/schema.ts`, `content/index.ts`, `content/wave1b.test.ts`: F3 only (a package that needs a
  payload rule changed reports it in its first report; INT makes it).
- `core/types.ts`: F3 (payloads, objects) → F4 (`Attempt.strategy`).
- `content/kinds.ts`: F2 (variety entries) → F3 (pending stubs) → F4 (`PRODUCIBLE_STRATEGIES`, `RANGE_FACETS`) → INT-2.
- `content/curriculum.test.ts`: F2 (no-new-violator, cross-place list) → F3 (pending form) → INT-2 (exact).
  `content/kinds.test.ts`: F3 → INT-2.
- `mastery/kinds.ts`: F1 (`recordKind`, `KIND_GUESS`, `SKILL_GUESS`) → F3 (rows) → F4 (`countsAs` runs).
  `mastery/select.ts`: F1. `mastery/dag.ts`: F2. `mastery/evidence.ts`: F4.
- `shell/session.ts` (+test): F1 → F2 (seeds) → F4 → INT. `shell/App.tsx` (+test): F2 (seed test) → F4 → F6 (frame
  extraction if needed) → INT. `shell/PlayScreen.tsx`: F4.
- `player/kernel.ts`, `player/answerSpace.ts`, `player/strategy.ts`, `player/kernel.equivalence.test.ts`,
  `player/kernel.test.ts`, `scenes/sceneDerive.test.ts`: F4 only.
- `player/ActivityPlayer.tsx`: F4 (strategy) → F5 (noun, pad predicate, tuck) → F6 (probe seam) → F7 (docking).
  `player/GuideCorner.tsx`: F5 → F7. `player/lifecycle.ts`, `player/useActivityMachine.ts`: F4.
- `game/story.ts`: F4 (praise signature) → F5 (skins, hook). `game/art.tsx`, `game/Stage.tsx`, `game/boards.tsx`,
  `interaction/*`, `game/physics/*`, `game/usePhysics.ts`: F5, then frozen (R-ART). `game/boardFit.ts`: F7.
- `game/guides.ts`: F3. `audio/lines.ts`: F4 (strategy praise) → F5 (numerals, pad lines). `audio/numerals.ts`,
  `manipulatives/abstractSentence.ts`, `game/stories/shared.ts`: F5.
- `story/lands.ts`, `story/types.ts`, `story/placeNotes.ts`, `story/story.test.ts`: F2 → INT-2 (topics, thanks).
  `rewards/*`, `world/pick.test.ts`, `placement/*`: F2 → INT-2 (pins).
- `e2e/fit-probe.mjs`, `scripts/regions-data.ts`: F2 → INT-2. `persistence/transfer.ts`: F4.
- `vite.config.ts`, `src/main.tsx`, `src/vite-env.d.ts`, `playwright.config.ts`, `playwright.kinds.config.ts`,
  `knip.json`, `.gitignore`, `package.json` (scripts), `shell/probe/*`, `e2e/kinds/{probe.ts,smoke.spec.ts}`,
  `e2e/kinds-probe.mjs`, `e2e/kinds-offenders.json`, `scripts/mobile/kinds-check.mjs`: F1 (`sim`) → F6 → F7 (offenders).
- `scripts/sim/harness.ts`, the `*.sim.ts` modes, `compare.ts`, `learners/index.ts`, `vitest.sim.config.ts`,
  `baseline*.json`: F1 → F4 (strategy) → F7 (baseline). The learner family files go to their packages after F1.
- Family files edited before the fork by F (stub rows in F3, `answerKey` callers in F4, `NumberChoice.onChoose` and
  Firefly speech in F5, placeholder pieces in F5) are owned by their package afterwards.
- READMEs: INT. `scripts/check-bundle-budget.mjs`: INT-3 only.
- Generated: `scripts/narration/{lines,pending}.json`, `godot/data/*.json` (must stay unchanged), `scripts/regions.json`
  (F2). Everyone regenerates; nobody hand-merges.
- Tyler only: `public/audio/narration{,-mouth}.json`, `e2e/visual.spec.ts-snapshots/*`.

## 5. Gotchas a later engineer would hit

Carried from Wave 1a and still true:
- The speaker is part of a line's id (`audio/lineId.ts`): moving a kind to another guide re-keys all its lines. Never
  commit `narration.json` from here.
- `content/schema.ts` is `.strict()` and validated at import: a bad row stops the app from booting.
- Ids are the persistence key (attempts, Elo, solved sets, fact slots). Only the freeze tests guard them.
- The worked rung reveals the answer, so demonstrated attempts are `guided` and skipped by the evidence.
- Removable prefill: `placePrefill` must run after `createScene` (tray origins).
- `TOTAL_JS_BUDGET` counts the lazy chunks too; lazy-splitting moves bytes, it does not remove them.
- Knip fails on exports that lose their last importer and on new unused exports.
- A REGION with no journey stage crashes `Station`; `JungleRegionId` is a closed union (no new station in 1b).
- `player/kernel.ts` and `player/diagnosers/*` (and now `player/strategy.ts`) import each other at runtime; the cycle is
  function-level only, so no module-load code may call across it.
- `regionByType` must equal `regionOf` for every item (a test holds them together).
- The F-owned kind tests are ratchets while packages land (F3); a scratch landing finds what they miss (F7).

New in 1b:
- **A held beam rests at the tilt of its loads** (`lever.ts:56-70`): never prop a judge board with both sides on.
- **Lever loads count one per body** unless `data.mass` is set (F5); every legacy seesaw relies on the default.
- **`demoMove` carries an axis marker one tick along** unless the scene sets `demoTo` (F5).
- **A renderer's own moves must be silent** (`moveEntityToSnap(…, { silent: true })`): a keyboard-path move emits `drop`
  events that reach the live region and the "child is already trying" rule.
- **`NumberChoice` has no 0**, and the tiles of a 20-picker do not fit beside a board on a sideways phone.
- **`hostBoard` returns null for every non-default kind**: a 1b kind served as a warm-up keeps its own board.
- **`KIND_HOLD_COST` 1.25 is exact only while no item has three skills.** No 1b item may.
- **`recordKind` moves only mastering runs** (F1), and counts a success only when `countsAs` (F4).
- **The guess is per kind and skill** (`bktParamsFor(kind, skill)`); a test mirroring BKT must pass the skill.
- **The first try's strategy is the celebrated grade's** when `firstTry` is true; a first-try miss needs none.
- **A facet holds a skill's mastery back** until every facet among its own items is solved once (E24); a generator that
  drops a facet's items silently drops the requirement too, so the cross-item test pins each kind's facet shares.
- **`SKILL_STICKER_ORDER` and `MATHLINGS` are append-only** (saved ids and art). Palette's hearts read each place's first
  skill.
- **`playableGraph` drops prerequisites with no items**, so a branch without count_on or subitize items behaves as if the
  restored edges were not there. Simulate on the merge (INT-1).
- **A fresh Seesaw River and a fresh Jaguar Rocks are no longer on the on-ramp** once heavier and spots have items (ready
  roots). Probes and tests that walk the on-ramp there must seed those skills.
- **zod strips unknown keys:** a new attempt field without its `attemptSchema` entry vanishes on backup restore.
- **The project-level `testIgnore` replaces the top-level one** in Playwright: a pattern must be in every project.
- **`node_modules` in a worktree is hard-linked:** never write into an existing file there.
- **Port 4173** is one machine-wide resource: lock it; the probe runs on each worktree's own port.
- **Simulations are CPU-bound** and the container has four CPUs shared by other agents: one at a time.
