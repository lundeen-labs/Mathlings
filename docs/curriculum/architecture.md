# Mathlings Curriculum Architecture: PreK to Grade 2

**Status:** design, 2026-10-31. **Repo grounding:** `mastery/dag.ts` (8 live skills), `story/skills.ts` (59 charted skills), `story/lands.ts` (8 lands), `core/types.ts` (7 activity kinds), `content/generators.ts`, `player/diagnose.ts` (`PRODUCIBLE_TAGS`), `worldmap/WorldMapView.tsx` (`regionUnlocked`, `regionProgress`, `STATION_LOOK`), `placement/placement.ts`.

**Where Mathlings is today (measured from the generator loops):**
- 7 activity kinds, plus 2 layout variants: Barrel of Monkeys (`layout: "chain"`) and Leap Frog.
- About 598 items: fact_recall 297, base_ten_compose 89, number_line_jump 59, Leap Frog 24, balance_equation 50, compare_quantity 42, ten_frame_build 28, make_ten 9.
- 8 live skills in 4 Jungle regions, and 51 more skills charted but not playable yet.
- Regions are gated by `isUnlocked` (prerequisite mastery), and each banner shows a mastered/total counter.

**After Wave 0's remainder and Wave 1a (2026-11-04; contract `docs/curriculum/delivery/wave-0-1a.md`, log `docs/curriculum/delivery/README.md`):**
- No locks anywhere: `isUnlocked`, `regionUnlocked`, the padlocks, the counters and the `bypassLocks` setting are gone, and a session never returns null for a place with items. Newton's pick suggests a place, and the on-ramp serves an unready place's lowest rungs, warm-ups and his offer (section 3.3).
- 22 kinds (`core/kind.ts` `ALL_KINDS`: the 9 that existed, counting Barrel of Monkeys and Leap Frog, plus 13 new), 1,066 items.
- 17 skills in `SKILL_DAG` (15 with items; `number_sense.subitize` waits for its Quick Looks kinds, and `operations.story_problems_10` for a kind that asks "how many now?"), homed in 6 live Jungle places, each labelled "Math · topic" from its `Place`.
- The doc's 16-kind first wave shipped as 13: the deferrals and the interim prerequisite edges are listed in sections 2.3 and 4.

**What this document delivers:**
- A PreK-2 scope and sequence that maps to Common Core codes and extends the skill graph by 27 new SkillIds.
- A world in which every area is open, labelled "Subject · Topic", and guided by a suggestion rather than a lock.
- A catalogue of 84 activity kinds (12 times today's 7), backed by 15 renderer families, 7 of which already exist.
- A target item pool of about 6,000 (10 times today's).
- A first wave of 16 kinds that reuse existing renderers.
- The changes to the content model, a delivery plan in waves, and the risks.

---

## 1. What the leaders do

### 1.1 Comparison

| App | Scope (math) | Distinct activity types (mechanics) | Adaptivity | Evidence | Main weakness |
|---|---|---|---|---|---|
| **Khan Academy Kids** | PreK-2, plus reading, SEL and logic. Math topics: counting, number sense, add and subtract, shapes and patterns, comparing, measurement, time, number lines, place value. **No published math scope and sequence.** | About 10 formats: guided games, videos, books, songs, tracing, creative, logic and memory, collections, printables, assignments. The per-mechanic catalogue is not published. Claims "4,000+ activities" in the FAQ, "5,000+" on the App Store, "1,000+" in an editors' blurb. | A one-button Learning Path that adapts from age, level and past performance, plus a Library. **Algorithm not published.** | Common Sense Media 5 stars and Editor's Choice. **No efficacy study of the Kids app.** The Khan studies cover grades 3-12. | Too easy for older children and repetitive. An endless flow with no end points. Gets stuck when the device is muted. Parents ask for a toggle on the auto-repeated instructions. |
| **DreamBox Math** | PreK/K-8. K: 5 domains, 13 concepts. G1: 20 concepts. G2: 26 end-of-year skills. Strands **recur each grade at a larger range** (Build to 10, then 20, 50, 100; place value to 100, 500, 1000). | About 12 lesson families (build-a-number, hundreds chart, number line, strategy, compare, place value, number pairs, patterns, data and measurement, geometry, plus embedded assessment). Common Sense counts 1,200+ activities for K-5. | "Intelligent Adaptive Learning" with continuous assessment instead of a placement test. It **responds to the strategy a child uses**: units named "Build … Optimally". Algorithm not published. | The strongest in the set. SRI (K-1, more than 500 students): effect size +0.11; WWC "potentially positive"; Evidence for ESSA "Strong". NC randomized study (more than 10,000 students): K-2 significant on the Number Knowledge Test. Mostly vendor-hosted. | Parents and kids report answer-validation errors, confusing lessons and frustration. The expert review calls it practice-heavy rather than instructional. Paid. |
| **ST Math (JiJi)** | PreK-8. K: 18 default objectives plus challenge sets. G1 and G2 journeys mapped to CCSS codes. Strong spatial thread every grade (position, rotation, symmetry). | About 21 named game families (Dot Count, Push Box, Tug Boat, Pattern Monkey, Number Line Journey, place-value petals, Composite Shapes, Upright JiJi…). Each objective holds 3-8 games with levels. A Texas K-5 edition lists 179 objectives. | A fixed mastery-gated journey. **Language-free visual-to-symbolic ladder per objective.** A level restarts after 2 misses. "Adapts" is claimed, but no model is published. | Quasi-experimental studies, mostly MIND-funded: effect size 0.17 nationally, 0.41 in Los Angeles. **The only randomized trial (Rutherford et al. 2014) found a negligible, non-significant effect.** No K-2-specific evidence. | Restart-after-2-misses gating. Needs a teacher to supply words and symbols. A 16-picture password. A hard dashboard. |
| **SplashLearn** | PreK-5 math plus reading. 13 game categories. Per-grade unit order **not published**. | About 9 formats (count, sort and compare, shapes, add with visuals, multiple choice and drag, visual models, fact practice, word problems, reward layer). The company quotes 4,000+, 9,000+ and 15,000+ activities on different pages. | A "Learning Path" of daily milestones that adds practice on struggle. Model not published. Parents cannot customise the sequence. | ESSA Level III, correlational: more problems solved per week went with higher in-platform mastery. Company-authored. | Repetitive. The reward (an aquarium) is "completely disconnected from the learning process" (Common Sense). Timed format. Upsell prompts during play. |
| **Todo Math (Enuma) / Kitkit School** | PreK-2. Lettered levels A-G (counting to 10 up to 2-digit add and subtract and multiplication readiness). Strands include clocks and calendars and logic (memory, pictographs). | About 15 named activities (tracing, counting, number line in fives, Shape Finder, Equation Maker, Matrix, Keep the Change, Word Grocery…). "2,000+ activities". Kitkit: 2,400 activities in 22 sessions. | Placement test, then levels, with manual level changes. Continuous adaptivity not described. Strong accommodations: left-handed mode, dyslexic font, fine-motor input options. | Kitkit co-won the $10M Global Learning XPRIZE (Tanzania, more than 3,000 children, 15 months). Todo Math has no independent study. | Equation Maker **rejects valid forms such as 6 = 5 + 1**. Finished levels cannot be revisited. Subscription friction. |

### 1.2 Design moves Mathlings copies or beats

| # | Move | What the leader does (source) | What Mathlings does, and why it beats it |
|---|---|---|---|
| 1 | **Spiral strands with a growing number range** | DreamBox runs one strand per idea and widens the range each grade: Build to 10, 20, 50, 100; Place Value to 100, 500, 1000; Number Pairs, then Number Pairs to 200 (DreamBox Curriculum Guide 2023, info.discoveryeducation.com/…/DreamBox-Math-Curriculum-Guide-2023.pdf). | Each activity kind declares a **range ladder** (for example, the ten-frame from 5 up to 20, the number line from 10 up to 1000). The selector climbs the ladder per skill, so one mechanic keeps serving across grades with no new UI. Unlike DreamBox, the ladder is visible to grown-ups as a strand chart. |
| 2 | **A visual-to-symbolic ladder per objective, language-free first** | ST Math moves each objective from pictures with no words or symbols to symbols (Dot Count → Dot Count Symbolic; Push Box → Select Box Symbolic) (ST Math Educator Implementation Guide, play.stmath.com/…/educator_implementation_guide.pdf). | **CPA per activity kind is a build-failing invariant**: concrete (story props), pictorial (marks), abstract (the number sentence on `AbstractPad`). It runs **both ways**: a miss drops one tier, which already exists as `player/cpa.ts` `effectiveLevel`. ST Math only climbs. Words are spoken (voice-first), so the screen can stay language-light without needing a teacher, which was the EdSurge 2015 complaint about ST Math. |
| 3 | **Feedback that shows the consequence** | ST Math animates what the answer does (the bridge falls short, the boat tips) (same guide). | Every renderer gets a **consequence beat** before the celebration or the hint. The seesaw tips toward the heavy side. Leap Frog lands on the wrong pad and the pad's number is spoken. The bar stops short of the whole. ST Math restarts a level after 2 misses; Mathlings **never restarts**. The hint ladder (`nudge → strategy → narrowed → worked`) continues from where the child is. |
| 4 | **Score the strategy, not only the answer** | DreamBox's units say "Build 1 to 10 Optimally", and DreamBox states that it responds to the strategy used, not only right or wrong (dreambox.com/math/kindergarten; Common Sense review). | Each attempt records a **strategy tag** next to `correct`. Examples: `made-ten-first` versus `counted-all` on bridge-ten, `jumped-ten` versus `ten-ones` on the open number line, `used-rod` versus `ten-units`. Strategy skills (make ten, count on, doubles, place-value add) gain BKT evidence **only** from the efficient strategy, while correctness still counts for the content skill. DreamBox's rule is unpublished; Mathlings' rule is written in `mastery/evidence.ts` and shown to grown-ups. |
| 5 | **One button plus an open library, a guide per domain** | Khan Kids has one Learning Path button and a browsable Library. Five animal guides each own a domain: Peck for numbers, Sandy for puzzles and memory (khanacademy.org/kids; App Store id1378467217). | **Newton's pick** is the one button: he walks to the suggested area. **The map is the library**: every area is open. Each place has one guide who owns one topic, labelled "Math · Topic" above the guide's head. Unlike Khan Kids, the suggestion has a stated reason the grown-up area can show ("suggested: Lily Pond, because counting is strong and making ten is next"). |
| 6 | **Rewards tied to the learning** | Splash Math's aquarium reward was called "completely disconnected from the learning process" (commonsensemedia.org/app-reviews/1st-grade-splash-math-game). Khan Kids uses collections, not points. | Keep the existing rule: a Mathling is earned when a skill is mastered, deterministically (`rewards/catalog.ts`). Extend it with **living scenery**: the guide's place visibly changes as its skills grow (baskets fill, the tower rises). Progress is shown as part of the world, never as a number. No loot, no variable ratio. |
| 7 | **Accept every correct form; never a dead end** | Todo Math's Equation Maker rejects `6 = 5 + 1` (gettingsmart.com/?p=70193). DreamBox users report answer-validation errors (Common Sense user reviews). Todo's finished levels cannot be revisited (Getting Smart). | **Grader equivalence property tests** become a build gate: every orientation of an equation, every coin combination, every valid partition and every valid sort rule is accepted. **Every area and every activity is always replayable.** |
| 8 | **Never blocked by sound; adjustable repetition** | Khan Kids can get stuck when the device is muted (educationalappstore.com). Parents asked for a toggle on the auto-repeated instructions (support.khanacademy.org community post 31023561323661). | Every prompt has a caption and an icon, so the game is fully playable on mute. A grown-up setting chooses whether the prompt repeats automatically or plays on tap (Echo the Parrot). The narration volume control (mute, quieter, louder) is on the map, not buried. |

---

## 2. Scope and sequence: PreK, K, 1, 2

### 2.1 Principles

- **The spine is CCSS-M** (K-2 codes below; `docs/research/curriculum.md`). **PreK uses the Head Start ELOF preschool math goals**, written here as P-MATH n. The goal numbers are from the 2015 framework; check them against the published ELOF before quoting them externally.
- **Number gets the most time**, as CCSS says ("more learning time should be devoted to number than to any other topic", K critical areas). The sequence follows the Clements and Sarama learning trajectories already cited in `story/skills.ts`.
- **Domains:** Counting and Cardinality (CC); Patterns and Logic (PL, PreK-K, ELOF); Operations and Algebraic Thinking (OA); Number and Base Ten (NBT); Measurement, Time, Money and Data (MD); Geometry and Equal Shares (G).
- **Time, money and fractions are justified** because they are CCSS K-2 standards: time is 1.MD.3 and 2.MD.7; money is 2.MD.8; equal shares are 1.G.3 and 2.G.3. In K-2, fractions are taught only as equal shares of shapes.
- **Grade 3 skills already charted** (Savanna's multiplication facts, Polar Ice, Starlit Space) are **out of this scope**. They stay charted and are not shown on the map until they ship (see 3.2).

### 2.2 Units and skills in teaching order

Legend: **live** = in `SKILL_DAG` today; **charted** = in `story/skills.ts`; **NEW** = proposed here.

#### PreK (ages 3-5): foundations

| Unit | SkillId | Status | Standard | Prerequisites |
|---|---|---|---|---|
| PK1 Match and count | `number_sense.match` | NEW | P-MATH 3; K.CC.4a | none |
| | `number_sense.count` | live | P-MATH 1, 4; K.CC.4, K.CC.5 (to 5) | none |
| PK2 Quick looks | `number_sense.subitize` | live (1a), no kind until 1b | P-MATH 2 (to 5, then structured to 10) | none |
| PK3 Patterns | `patterns.repeat` | NEW | P-MATH 8 | none |
| PK4 Sort and describe | `data.sort_classify` | NEW | P-MATH 9; K.MD.3 | `number_sense.count` |
| | `measurement.attributes` | NEW | P-MATH 9; K.MD.1, K.MD.2 | none |
| PK5 Where things are | `geometry.position` | NEW | P-MATH 11; K.G.1 | none |

#### Kindergarten

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| K1 How many | `number_sense.cardinality` | live | K.CC.4b, K.CC.5 | `count` |
| | `number_sense.count_sequence` | live (1a) | K.CC.1, K.CC.2 | `count` |
| | `number_sense.numerals_20` | NEW | K.CC.3 | `cardinality` |
| | `number_sense.one_more_less` | live (1a) | K.CC.4c | `cardinality` |
| K2 Compare | `number_sense.compare` | live | K.CC.6 | `cardinality` |
| | `number_sense.compare_numerals` | live (1a) | K.CC.7 | `compare`, `numerals_20` (interim: `compare` only, see 2.3) |
| K3 Add to and take from | `operations.join_separate_10` | live (1a) | K.OA.1 | `cardinality` |
| | `operations.story_problems_10` | live (1a), no kind until 1b (Hop On the Log asks no "how many now?"; Nest Story #50) | K.OA.2 | `join_separate_10` |
| | `operations.number_bonds_10` | live (1a) | K.OA.3 | `join_separate_10` |
| | `fluency.make_ten` | live (add prerequisite `number_bonds_10`) | K.OA.4 | `cardinality`, `number_bonds_10` |
| | `fluency.within_5` | live (1a) | K.OA.5 | `number_bonds_10`, `subitize` (interim: `number_bonds_10` only, see 2.3) |
| K4 Teen numbers | `place_value.teen` | live | K.NBT.1 | `cardinality` |
| K5 Patterns | `patterns.extend_create` | NEW | ELOF and NCTM (no CCSS K code) | `patterns.repeat` |
| K6 Shapes | `geometry.shapes_2d` | charted | K.G.2, K.G.4 | `count` |
| | `geometry.shapes_3d` | charted | K.G.3 | `shapes_2d` |
| | `geometry.compose` | charted (grade label K/1) | K.G.5, K.G.6, 1.G.2 | `attributes` (change to `shapes_2d` for K entry) |

#### Grade 1

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| 1-1 Strategies to 20 | `fluency.count_on` | NEW (Wave 1b, with #38) | 1.OA.5 | `count_sequence`, `join_separate_10` |
| | `fluency.doubles_near` | NEW | 1.OA.6 (doubles strategy) | `count_on` |
| | `fluency.within_10` | NEW (per-fact DSR track) | 1.OA.6 fluency | `within_5`, `make_ten` |
| | `fluency.add_within_20` | live, gateway | 1.OA.6 | `make_ten` (+ `count_on`) |
| | `operations.add_three` | charted | 1.OA.2 | `add_within_20` |
| | `operations.properties` | charted | 1.OA.3 | `add_three` |
| 1-2 Subtraction | `subtraction.take_away_10` | charted | 1.OA.1, 1.OA.6 | `cardinality` (+ `join_separate_10`) |
| | `subtraction.part_whole` | charted | 1.OA.4, 1.OA.6 | `take_away_10`, `make_ten` |
| | `subtraction.missing_addend` | charted | 1.OA.4 | `part_whole` |
| | `subtraction.within_20` | charted, gateway | 1.OA.6 | `missing_addend`, `add_within_20` |
| | `operations.story_problems_20` | charted | 1.OA.1 (all 15 problem types, including compare) | `within_20` |
| 1-3 Equals | `equality.relation` | live, gateway | 1.OA.7 | `add_within_20` |
| | `equality.unknown_position` | live (1a) | 1.OA.8 | `equality.relation` (the `missing_addend` edge is dropped, see 2.3) |
| 1-4 Tens and ones | `number_sense.count_120` | charted | 1.NBT.1 | `count_sequence` |
| | `place_value.two_digit` | live, gateway | 1.NBT.2 | `teen` |
| | `place_value.compare_two_digit` | NEW | 1.NBT.3 | `two_digit` |
| | `place_value.ten_more_less` | charted | 1.NBT.5 | `two_digit` |
| | `base_ten.add_100` | charted | 1.NBT.4 | `two_digit`, `add_within_20` |
| | `base_ten.subtract_tens` | NEW (Wave 2, Octopus Cave) | 1.NBT.6 | `ten_more_less` |
| 1-5 Length, time, data | `measurement.compare_length` | charted | 1.MD.1 | `compare` (+ `attributes`) |
| | `measurement.length_units` | charted | 1.MD.2 | `compare_length` |
| | `time.hour_half` | charted | 1.MD.3 | `count` |
| | `data.picture_graph` | charted | 1.MD.4 | `compare` (+ `sort_classify`) |
| 1-6 Shapes and halves | `geometry.attributes` | charted | 1.G.1 | `shapes_2d` |
| | `fractions.halves_quarters` | charted, gateway | 1.G.3 | `attributes`, `compare` |
| 1-7 Growing patterns | `patterns.growing` | NEW | readiness for 2.NBT.2 and 3.OA.9 | `extend_create`, `count_sequence` |

#### Grade 2

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| 2-1 Hundreds | `place_value.hundreds` | charted, gateway | 2.NBT.1 | `two_digit` |
| | `skip_count.fives_tens` | charted, gateway | 2.NBT.2 | `two_digit` |
| | `skip_count.hundreds` | NEW | 2.NBT.2 | `fives_tens`, `hundreds` |
| | `place_value.expanded_form` | NEW | 2.NBT.3 | `hundreds` |
| | `place_value.compare_three_digit` | charted | 2.NBT.4 | `hundreds` |
| | `place_value.mental_ten_hundred` | charted | 2.NBT.8 | `ten_more_less`, `hundreds` |
| 2-2 Add and subtract within 100 | `base_ten.add_100_regroup` | charted | 2.NBT.5 | `add_100` |
| | `base_ten.subtract_100` | charted, gateway | 2.NBT.5 | `add_100_regroup`, `within_20` |
| | `base_ten.add_several` | NEW | 2.NBT.6 | `add_100_regroup` |
| | facts from memory | per-fact DSR in `mastery/facts.ts` (no new SkillId) | 2.OA.2 | — |
| 2-3 Within 1000, two steps | `base_ten.add_subtract_1000` | charted | 2.NBT.7 | `subtract_100`, `hundreds` |
| | `operations.two_step` | charted | 2.OA.1 | `subtract_100`, `story_problems_20` |
| 2-4 Measure | `measurement.ruler` | charted | 2.MD.1 | `length_units`, `add_within_20` |
| | `measurement.two_units` | NEW | 2.MD.2 | `ruler` |
| | `measurement.estimate` | NEW | 2.MD.3 | `ruler` |
| | `measurement.length_problems` | charted | 2.MD.4, 2.MD.5, 2.MD.6 | `ruler`, `within_20` |
| 2-5 Time and money | `time.five_minutes` | charted | 2.MD.7 | `hour_half`, `fives_tens` |
| | `money.coins` | charted | 2.MD.8 | `fives_tens` |
| | `money.amounts` | charted | 2.MD.8 | `coins`, `add_100` |
| 2-6 Data | `data.bar_graph` | charted | 2.MD.10 | `picture_graph`, `within_20` |
| | `data.line_plot_whole` | NEW | 2.MD.9 | `ruler`, `picture_graph` |
| 2-7 Shapes and shares | `geometry.quadrilaterals` | charted | 2.G.1 | `attributes` |
| | `geometry.rows_columns` | charted | 2.G.2 | `compose`, `add_within_20` |
| | `fractions.thirds` | charted | 2.G.3 | `halves_quarters` |
| 2-8 Equal groups | `multiplication.odd_even` | charted | 2.OA.3 | `add_within_20` |
| | `multiplication.arrays` | charted | 2.OA.4 | `rows_columns`, `odd_even` |

**Totals in scope:**
- 8 live skills, 33 charted K-2 skills (Coral Reef, Sky Isles, Sunny Desert and Snowy Mountains in full, plus Savanna's `odd_even` and `arrays`), and 27 NEW skills: **68 skills** in all.
- 18 charted Grade 3 skills stay charted and out of scope.

### 2.3 How the skill graph is extended

1. **One graph.**
   - Merge the NEW SkillIds and the K-2 charted ones into `SKILL_DAG`. The existing `story.test.ts` check (no cycles, graphs kept together) runs over the merged graph.
   - Add metadata to `SkillNode`: `domain`, `grade: "PK" | "K" | "1" | "2" | "3"`, `standards: string[]` (CCSS or ELOF codes), `topic` (the child-facing topic word).
2. **Prerequisites stop being locks.** `isUnlocked` is no longer called by the map or the session. The edges feed:
   - `readiness(skill)`: the product of the prerequisites' P(known). It drives Newton's pick and the on-ramp (section 3.3).
   - the existing selector's starting difficulty.
3. **Gateways keep one job:** they mark the guardian Mathlings and the checkpoints `placement/placement.ts` probes. Placement gains one PreK gate (`number_sense.subitize`) ahead of `number_sense.count`.
4. **New edges on live skills:**
   - `fluency.make_ten` gains `operations.number_bonds_10`.
   - `fluency.add_within_20` gains `fluency.count_on`.
   - `subtraction.take_away_10` gains `operations.join_separate_10`.
   - `geometry.compose` K entry: `shapes_2d`.
   - `data.picture_graph` gains `data.sort_classify`.
   - `measurement.compare_length` gains `measurement.attributes`.
5. **Mathlings catalogue:** one Mathling per skill, so 60 new creatures across the 68 skills. Their art is a separate stream (see 6). A skill mastered before its creature is drawn earns a placeholder card **with the creature's name only**, never invented art.

**As built in Wave 1a (2026-11-04).** `mastery/dag.ts` holds 17 skills, every one with `domain`, `grade`, `standards` and `topic`: the 8 that shipped before the roadmap and 9 new ones (`count_sequence`, `one_more_less`, `compare_numerals`, `subitize`, `join_separate_10`, `story_problems_10`, `number_bonds_10`, `within_5`, `unknown_position`). Readiness is `mastery/readiness.ts` (`READY_THRESHOLD` 0.6, an unseen prerequisite at the 0.2 prior); the selector, the on-ramp and Newton's offer read it over `mastery/select.ts` `playableGraph`, which drops prerequisites nothing trains, so a skill with no items yet never holds another back, and Newton's pick (`world/pick.ts`) counts only skills that have items in a place's fringe. `placement/placement.ts` probes the explicit `PLACEMENT_GATES` [count, add_within_20, two_digit, equality.relation]; the PreK `subitize` gate in item 3 waits for a subitize kind. Nine name-only Mathling cards joined (Nexty, Oneup, Biggie, Peeka, Hopsy, Fable, Bondi, Fivey, Riddle; ids permanent), 17 in all.

**Wave review fixes (2026-11-04).** A skill is mastered only with a right answer on a kind of its own (`content/kinds.ts` `mastersSkill`, read by `mastery/evidence.ts` `rangeShown`): the item's first skill, unless its kind marks that skill `supportOnly`. So a supporting kind never masters a skill alone: Number Showdown never masters comparing two groups, Under the Leaf never masters making ten, and Coconut Countdown (`supportOnly` for `count_sequence`) never masters counting forward and by tens, nor `one_more_less`, which only its ten count-backs of one train now. `story_problems_10` has no kind, like `subitize`: Hop On the Log never asks "how many now?", so it is no story-problem evidence until it does (`VARIETY_PENDING` lists it as "no kind yet"), and Fable cannot be earned yet. 15 skills have items.

**Fix-verify pass (2026-11-05).** A skill's range must now be shown on its own kinds: `MASTERY_OWN_ITEMS` (2) of the four right answers on a kind that masters it, the hardest-third one among them (`mastery/evidence.ts` `rangeShown`); a supporting kind counts towards the four but never shows the range alone. Coconut Spill is `supportOnly` for number bonds (a right answer is one guess in two), so Under the Leaf shows the bond. A skill rotates only among the kinds that can master it (`kindsBySkill(pool, mastersSkill)`), so the attempts-to-mastery ratchet still holds at 6. `content/kinds.ts` `ONE_MASTERING_KIND` is an exact ratchet beside `VARIETY_PENDING`: the four skills that meet invariant 1 but have one mastering kind (make ten, comparing groups, one more and one less, number bonds), each with the wave of its second. A place treats a skill its own items cannot master (`skillsShownBy`: number order at Banana Grove's Coconut Countdowns and at Jaguar Rocks, comparing groups at Jaguar Rocks, making ten at Hammock Hollow) as done: it is never new learning there and its items join stretch, which goes round every kind of the place. Before, a finished place looped on 4 to 9 such items for good.

Edges as built. Of item 4 only `fluency.make_ten ← operations.number_bonds_10` shipped. The new skills' edges are the table's, except these **interim edges**, each kept until the prerequisite it stands in for ships (the comment above `SKILL_DAG` lists them too):

| Skill | Edge in the table | Interim edge (1a) | Why, and when it changes |
|---|---|---|---|
| `number_sense.compare_numerals` | `compare`, `numerals_20` | `compare` | `numerals_20` is not charted or built yet; add it with Trail Tracing (#11) or Label the Basket (#12). |
| `fluency.within_5` | `number_bonds_10`, `subitize` | `number_bonds_10` | `subitize` has no kind in 1a, so its readiness would sit at the 0.2 prior and hold within_5 back for good; restore the edge when Jaguar Spots (#6) or Peek Basket (#5) ships. |
| `fluency.add_within_20` | `make_ten`, `count_on` | `make_ten` | `count_on` moved to Wave 1b with its only kind, #38 (decision D3); an edge to a skill nothing trains would keep Lily Pond on the on-ramp. |
| `equality.unknown_position` | `equality.relation`, `missing_addend` | `equality.relation` | **Not interim: the table's edge is a contradiction.** `missing_addend` is a Coral Reef skill and `unknown_position` is homed in the Jungle (Seesaw River), so the land-order test (`story/story.test.ts`: "never asks for a skill before the land that teaches its prerequisites") can never pass with that edge. Resolved by dropping it: Mystery Stone (#44) teaches the unknown in every slot from the equals sign and the stones on the pans, and the Reef's `missing_addend` can list `unknown_position` as a prerequisite instead when it ships (Wave 2). |

`subitize` is a root with no kind until Wave 1b. The other new edges are exactly the table's: `count_sequence ← count`, `one_more_less ← cardinality`, `join_separate_10 ← cardinality`, `story_problems_10 ← join_separate_10`, `number_bonds_10 ← join_separate_10`. `mastery/dag.test.ts` pins the whole edge list.

---

## 3. The world

### 3.1 Areas and their labels

Every area's label is **"Math · Topic"**, shown above the guide's head. The `subject` field is generic: if a later subject ships, it becomes "Reading · Letters" and so on. Every v1 area is honestly Math. Patterns and sorting are math (ELOF P-MATH 8 and 9), so they are not given a separate "Logic" subject.

**Mathlings Jungle (PreK-1 number core): 7 places, 3 of them new**

| Place (id) | Guide | Label above the guide | Skills, in teaching order | Band |
|---|---|---|---|---|
| Banana Grove (`number_meadow`) | Beaker the Monkey | Math · Counting | `count`, `count_sequence`, `cardinality`, `numerals_20` | PK-K |
| **Jaguar Rocks** (`jaguar_rocks`, NEW) | Sage the Jaguar (cast; sharp eyes for quick looks) | Math · Quick Looks | `subitize`, `one_more_less`, `compare`, `compare_numerals` | PK-K |
| **Toucan Treetops** (`toucan_treetops`, NEW) | Palette the Toucan (cast; colours and patterns) | Math · Patterns & Sorting | `match`, `patterns.repeat`, `patterns.extend_create`, `data.sort_classify` | PK-K |
| **Hammock Hollow** (`hammock_hollow`, NEW) | Zen the Sloth (cast; drops and gathers coconuts slowly) | Math · Adding & Taking Away | `join_separate_10`, `number_bonds_10`, `story_problems_10`, `fluency.within_5` | K |
| Lily Pond (`fact_forest`) | Rhythm the Frog | Math · Adding to 20 | `make_ten`, `count_on`, `doubles_near`, `add_within_20` | K-1 |
| Tower Cliffs (`place_valley`) | Atlas the Gorilla | Math · Tens & Ones | `teen`, `two_digit`, `compare_two_digit` | K-1 |
| Seesaw River (`balance_bay`) | Pixel the Chameleon | Math · Equal Sides | `measurement.attributes` (heavier and lighter), `equality.relation`, `equality.unknown_position` | PK-1 |

**As built in Wave 1a (2026-11-04): 6 live stations** (`rewards/catalog.ts` REGIONS, in this order; topics from each `Place` in `story/lands.ts`):

| Place (id) | Guide | Label | Skills as built | Warm-up skills (`warmUp`) |
|---|---|---|---|---|
| Banana Grove (`number_meadow`) | Beaker | Math · Counting | `count`, `count_sequence`, `cardinality`, `compare` | none (the root place, never on the on-ramp) |
| Lily Pond (`fact_forest`) | Rhythm | Math · Adding to 20 | `make_ten`, `add_within_20` | `cardinality`, `number_bonds_10`, `count_sequence`, `join_separate_10` |
| Tower Cliffs (`place_valley`) | Atlas | Math · Tens & Ones | `teen`, `two_digit` | `cardinality` |
| Seesaw River (`balance_bay`) | Pixel | Math · Equal Sides | `equality.relation`, `equality.unknown_position` | `add_within_20` |
| Jaguar Rocks (`jaguar_rocks`) | Sage | Math · More & Less (interim; "Quick Looks" once its kinds ship in 1b) | `subitize` (no kind yet), `one_more_less`, `compare_numerals` | `cardinality` |
| Hammock Hollow (`hammock_hollow`) | Zen | Math · Adding & Taking Away | `join_separate_10`, `number_bonds_10`, `story_problems_10`, `within_5` | `cardinality` |

Jaguar Rocks and Hammock Hollow opened in 1a, not in waves 2 and 1b (decision D1), at interim journey stops with no painted stage. `compare` stays at Banana Grove, so Jaguar Rocks teaches comparing numerals, not bunches; `numerals_20`, `count_on` and `doubles_near` wait for their kinds. A place asks only for its skills that some item trains (`story/progress.ts` `placeGoal`), so Jaguar Rocks can be thanked without `subitize` until its kinds ship.

**Coral Reef (Grade 1 subtraction and story problems)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Shell Beach | Shelly the Hermit Crab | Math · Taking Away | `take_away_10`, `part_whole` |
| Kelp Forest | Otto the Sea Otter | Math · Subtracting to 20 | `missing_addend`, `within_20` |
| Coral Garden | Clementine the Clownfish | Math · Story Problems | `story_problems_20`, `add_three`, `properties` |
| Octopus Cave | Inky the Octopus | Math · Counting to 120 | `count_120`, `ten_more_less`, `base_ten.subtract_tens` |

**Sky Isles (measurement, time, data)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Cloud Meadow | Bluebell the Bluebird | Math · Graphs | `picture_graph`, `bar_graph`, `data.line_plot_whole` |
| Kite Ridge | Albert the Albatross | Math · Measuring Length | `compare_length`, `length_units`, `ruler`, `two_units`, `estimate` |
| Balloon Port | Hummy the Hummingbird | Math · Skip Counting | `length_problems`, `fives_tens`, `skip_count.hundreds` |
| Sundial Peak | Gus the Goose | Math · Telling Time | `hour_half`, `five_minutes` |

**Sunny Desert (shapes and equal shares)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Oasis | Cammie the Camel | Math · Shapes | `geometry.position`, `shapes_2d`, `shapes_3d` |
| Cactus Garden | Rosie the Roadrunner | Math · Shape Sides & Corners | `attributes`, `quadrilaterals` |
| Dune Ridge | Finn the Fennec Fox | Math · Building Shapes | `compose`, `rows_columns` |
| Sunset Tent | Tilly the Tortoise | Math · Equal Shares | `halves_quarters`, `thirds` |

**Snowy Mountains (base ten to 1000, money)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Switchback Trail | Gracie the Mountain Goat | Math · Hundreds | `hundreds`, `expanded_form`, `compare_three_digit`, `mental_ten_hundred` |
| Pine Hollow | Marty the Marmot | Math · Adding to 100 | `add_100`, `add_100_regroup`, `add_several` |
| Snow Lodge | Luna the Snow Leopard | Math · Subtracting to 100 | `subtract_100`, `add_subtract_1000` |
| Summit Market | Yuki the Yak | Math · Money | `coins`, `amounts`, `two_step` |

**Sunny Savanna (in scope only for):** Acacia Shade, Mo the Meerkat, "Math · Odd, Even & Arrays" (`odd_even`, `arrays`).

**Single source of truth for labels:** `subject` and `topic` move from `STATION_LOOK` in `worldmap/WorldMapView.tsx` into `Place` in `story/types.ts`. A schema test requires both on every place. The label's spoken form ("Banana Grove. Math, counting.") is the station's `aria-label` and is also read aloud on tap, once its line is rendered (as built: §3.2 departure 7).

### 3.2 Label and word-box placement

- **Above the guide's head:** one rounded chip with a small subject pill (icon plus "MATH") and the topic in Atkinson at 16-20px. It sits on a 70% opaque ink plate, is at most 1.6 times the guide's width, and has at most 2 lines. It is anchored to the guide's head bone so it moves with the guide. The place name is spoken and appears on tap, not as a second permanent banner.
- **Nothing numeric on the map.** No "0/3", no "01" or "02", no progress bars. Progress shows as living scenery (move 6) and in the grown-up area (per-skill table with percentages).
- **Collision rule:** chips never overlap each other or another guide. The layout solver nudges a chip up or sideways, never over the painted focal points: water, the path, the guide's stage.
- **Calm mode** hides the chips until a station is focused or tapped, so the scenery is clear.
- **Lands with no shipped activities are not shown**, so nothing on the map is unplayable or locked. A land appears on the map the day its first place ships.

**As built in Wave 1a (2026-11-04), departures awaiting the owner's sign-off** (`worldmap/README.md` holds the live measurements):
1. On phones a chip may be wider than 1.6 times the 56 px guide: 16 px text and two lines cannot both fit in 90 px ("Adding & Taking Away" needs about 122 px in two lines). The cap is `chipMaxWidth`: 1.6 times the guide, or the narrowest two-line width when that is wider.
2. A chip with no clear spot in either its usual or its narrow two-line form is hidden until one exists (small phones only); its name is still spoken and is in the station's accessible name. Every tablet and laptop size measured shows all six.
3. The chip sits at a fixed offset over the guide's grown head, not on a head bone, so it does not follow the idle bob. The head-bone anchor waits for the rigs to expose one.
4. Water and the path are a soft cost, not a wall: when every spot clear of the chips, guides and buttons lies over them, a chip takes the one that covers least. When nothing up or sideways is clear, it drops beside or below its guide's stage. Seesaw River's chip, on every upright iPad (768x1024 to 1024x1366), sits under Pixel over the river, and on most landscape tablets it is nudged over the river, because Pixel stands in it.
5. Newton is not an obstacle to the solver: on phones and upright tablets the chip of the place he stands beside can cover his head while he waits there (risk in §6).
6. A closing number keeps the word before it ("Adding to 20" never leaves a bare "20" on a line: `chipTopic`), so nothing numeric stands alone on the map.
7. The label's spoken form is heard on tap only once its line has a recorded clip (`worldmap/WorldMapView.tsx`, `451b9a4`). With no clip yet (all six `tapLine`s are in the pending-render ledger) the map says nothing and the place opens at once: the device voice gives no end signal, so the line would be cut by the activity's first ask. This departs from decision D2 ("new lines play in the on-device voice until Tyler renders them") for these six lines only; they are heard as soon as Tyler renders them (wave review, 2026-11-04).

### 3.3 Always open, with a suggested next area

1. **No locks.** `regionUnlocked`, `blockingRegion`, the padlock, the "practise more in X first" wording and the grown-up "Bypass locks" setting are removed. Every shown place is tappable at any time.
2. **Newton's pick.** One area at a time is suggested. Newton walks to it, a soft leaf trail glows, and he says "Want to visit Lily Pond?" The score is:
   - `0.5 × fringe` (ready, meaning readiness ≥ 0.6, and not mastered),
   - `+ 0.3 × due-review weight` (the existing `mastery/retention.ts` retrievability),
   - `+ 0.2 × variety` (not the area of the last 2 sessions),
   - with ties broken by the order of the scope and sequence.

   The grown-up area shows the pick's reason in one sentence.
3. **Choosing elsewhere is never punished.** Choosing another area gets the same welcome as the pick ("Let's explore Tower Cliffs!"). It never says "not ready".
4. **The on-ramp inside any area.** When the child enters an area whose skills are not ready, the selector serves, in order:
   1. the area's own skills at the **lowest rung of their range ladder**, at the concrete tier, with the hint ladder starting at `strategy`;
   2. if predicted success is still below 0.5, **warm-up items** from the place's `warmUp` list (the nearest prerequisite skills), drawn with this area's props. For example, at Tower Cliffs, counting bamboo nuts on a ten-frame.
   3. After 3 first-try misses in a row, Newton offers, never forces: "Want to try Banana Grove for a bit?"

   Every answer still updates BKT, so mastery earned in any area counts everywhere.
5. **Skipping ahead is rewarded honestly.** A child who masters `two_digit` without the place's earlier skills gets that Mathling. The scenery reflects the skills actually mastered.

**As built in Wave 1a (2026-11-04).**
- No locks: `isUnlocked`, the selector's `bypassLocks`, `regionUnlocked`, the padlocks, the counters, the settings key and `ALL_AREAS_OPEN` are deleted, and `createSession` never returns null for a place with items (the least recently served item is replayed when nothing else is due).
- Newton's pick is `world/pick.ts` `newtonsPick`, with the weights above. The fringe counts only skills that have items, and the variety part reads the last two places played (`settings/recentAreas.ts`, settings key `recentAreas`). `shell/App.tsx` passes the pick to the map (`suggested`: Newton walks there, a leaf trail, a still ring under reduced motion or calm mode) and to the grown-ups' area, which shows the reason.
- The on-ramp is `shell/session.ts` `presentation()`. In a place none of whose unmastered skills with items is ready, it serves the lowest rung, concrete, with hints from `strategy`. Warm-ups from the place's `warmUp` list come first while the prediction is below 0.5, at most 2 in a row, drawn on this place's board. Newton's offer comes after 3 first-try misses in a row, then waits for 6 and then 12 more after each one turned down.
- A place's new learning trains its own unfinished skills first: an item that adds only a skill homed elsewhere cannot hold the place.

---

## 4. The activity catalogue: 84 kinds

**How to read the tables:**
- **Id** is `type:variant`. Existing types keep their names, so saved activity ids and the attempt log stay valid.
- **C / P / A** describes the concrete, pictorial and abstract forms. "A: AbstractPad" means the number sentence answered on `manipulatives/AbstractPad.tsx`.
- **Renderer:** reuse means an existing renderer or scene (`TenFrame`, `NumberLine`, `BaseTenBlocks`, `BalanceScale`, `MakeTen`, `Counters`, `FactRecall`, `AbstractPad`), each with an option. Otherwise it names a new renderer family (section 5.2).
- **W1** (★) marks the first wave: no new renderer, only a scene option, generator and diagnoser.
- **Non-negotiable checks:** no activity has a timer or countdown. "Peek" (quick looks) lifts the cover only when the child taps, as often as they like, with no time limit on answering. Every mechanic is a direct manipulation; none is a worksheet row.

### 4.1 Counting and Cardinality (19)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 1 | `ten_frame_build:basket` | Fill the Basket (existing) | Drag bananas into a 5- or 10-frame basket to the spoken number | `count`, `cardinality`, `teen` | bananas / dots / AbstractPad | `tenframe.off-by-one`, `tenframe.frame-confusion` | TenFrame | live |
| 2 | `ten_frame_build:chain` | Barrel of Monkeys (existing) | Hook monkeys arm to arm in two chains of five | `count`, `cardinality` | monkeys / dots / — | same as #1 | TenFrame (chain) | live |
| 3 | `ten_frame_build:scatter` | Firefly Count | Tap each scattered firefly. It lights and flies into a ten-frame row as it is counted (a count organiser), then say how many | `cardinality` (K.CC.5, scattered to 10) | fireflies / dots (two tiers: the child already answers with the numeral on `NumberChoice`, so there is no separate abstract tier; decided at Wave 1a's integration, `core/kind.ts` `KIND_TIERS`) | `count.double-counted`, `count.skipped` (as shipped; the organiser is ungraded, the numeral is; since the wave review the spoken corrections name every firefly, never the jar's spaces, which can hold fewer than were counted) | TenFrame + scatter start layout. Since the wave review a skill rotating off its kind tries a kind never played, and the kind holding most of the skill, first (`mastery/kinds.ts` `rotationCost`), so Firefly Count (27 of the skill's 37 items) follows Fill the Basket before Barrel of Monkeys; the dusk moon is a crescent, never one more glow to count | live (1a) |
| 4 | `ten_frame_build:fill_to` | One More Banana | A basket holds n. Add one or take one away to reach the spoken target. **As shipped (1a):** Sage's basket starts with n **removable** bananas (`placePrefill`), the target is n ± 1 up to 20 (a second frame past ten), and the whole basket is graded; 37 items | `one_more_less` | bananas / dots / "n+1 = ?" | `onemore.no-change`, `onemore.wrong-direction`, `tenframe.off-by-one` (as shipped; the `count.recounted-all` strategy tag waits for strategy evidence) | TenFrame `fill_to` (removable prefill) | live (1a) |
| 5 | `counters:peek` | Peek Basket | A leaf covers a dot arrangement. The child taps to peek (unlimited), then picks the matching amount | `subitize` | bananas in dice or frame patterns / dots / numeral | `subitize.counted-by-ones` (strategy), `count.off-by-one` | Counters + cover overlay | |
| 6 | `counters:spots` | Jaguar Spots | Match one spot arrangement to another with the same count (dice, ten-frame, finger and scattered forms) | `subitize`, `cardinality` | spots / dots / numeral | `subitize.arrangement-bound` (only matches identical layouts) | Counters (choice, generalised to "match") | ★ |
| 7 | `number_line_jump:count_on_from` | Start Here | Beaker starts on stone n (not 1) and hops forward to the target, counting on aloud. **As shipped (1a):** starts 6 to 17, hops of 1 to 3, a 0-20 vine whatever the target (`lineMax`), so the answer is rarely the last tick; 36 items | `count_sequence` (K.CC.2) | stones / ticks / "14 + 3 = ?" | `numberline.didnt-move`, `numberline.off-by-one`, `count.restarted-at-one`, `numberline.wrong-direction` | NumberLine, generator only | live (1a) |
| 8 | `number_line_jump:decades` | Vine Climb by Tens | Climb a vine with a knot every 10; place the marker at 40. **As shipped (1a):** `interval` 10, starts 0 to 80, a 0-100 vine; 32 items | `count_sequence` (K.CC.1) | vine / ticks / "20 + 30 = ?" (the pad has no separator for "10, 20, ?", so the abstract tier is the adding sentence; the strategy hint counts the tens). A climb from 0 is never played as its sentence ("0 + 60 = ?" would print the answer; `core/kind.ts` `tiersFor`, wave review) | `skip.didnt-move`, `skip.lost-place`, `numberline.wrong-direction` (the lost-place correction counts on from the knot the child is on, not from ten) | NumberLine, `interval` 10 | live (1a) |
| 9 | `number_line_jump:count_back` | Coconut Countdown | Count back from 10 or 20 to a target as coconuts drop. **As shipped (1a):** starts 11 to 20, back 1 to 3, the line ends at the start (`max(10, start, target)`), no falling-coconut decor yet (so the ask says "Ooh! I'm on knot 15. Count back 3!", not "Coconut countdown"); 30 items | `count_sequence` (supporting only: counting back never masters counting forward or by tens on its own, `KindMeta.supportOnly`), and `one_more_less` (supporting) only on the ten count-backs of one (wave review) | coconuts / ticks / numeral | `numberline.didnt-move`, `numberline.off-by-one` (as shipped: a landing past the start cannot happen on this line, so `numberline.wrong-direction` and `added-not-subtracted` are not declared; owner decision in section 6) | NumberLine, backward | live (1a) |
| 10 | `number_path:missing` | Stepping Stones | Some stones have lost their numbers; drag numeral tiles onto them | `count_sequence`, `numerals_20` | stones / plain track / number row | `sequence.teen-reversal` (31 for 13), `sequence.skipped` | NumberLine + label slots (new option) | |
| 11 | `trace:numeral` | Trail Tracing | Trace a numeral along a dotted jungle trail. **Motor alternative:** tap the dots in order | `numerals_20` (K.CC.3) | trail / dotted numeral / — | `numeral.reversed` (shape-based check on the path direction) | **Trace** (new) | |
| 12 | `counters:label_set` | Label the Basket | Drag a numeral tag onto the basket with that many | `numerals_20` | baskets / dot cards / numerals only | `numeral.reversed`, `count.off-by-one` | Counters (drag to target) | |
| 13 | `compare_quantity:groups` | Bigger Bunch (existing) | Choose the bunch with more, or say they are the same | `compare` | bananas / dots / — | `compare.chose-fewer`, `compare.false-equal`, `compare.missed-equal` | Counters | live |
| 14 | `pairs:line_up` | Line Them Up | Drag two groups into two rows, one-to-one. The extras stick out | `compare` (K.CC.6 matching) | monkeys and bananas / dots / — | `compare.spread-length` (judged by row length, a conservation error) | **Pairs** (new: two-row snap) | |
| 15 | `compare_quantity:numerals` | Number Showdown | Two numerals 1-10. Choose the bigger; the hint reveals the quantities beneath. **As shipped (1a):** authored with dots for pairs up to 5 and bare numerals above; the cards are named with their side ("3 on the left is bigger"); bananas come with the drop to concrete; 26 items | `compare_numerals`, `compare` (K.CC.7; `compare` supporting only: comparing two groups is mastered only with a right answer on Bigger Bunch, so Jaguar Rocks never earns Banana Grove's Mathling on bare numerals) | bananas / dots / numerals | `compare.chose-smaller-number`, `compare.false-equal-numbers`, `compare.missed-equal` (as shipped, worded about numbers; `compare.digit-shape` is not built) | Counters, reads `cpaLevel` | live (1a) |
| 16 | `hundred_chart:fill` | Hundred Grove Gaps | A 1-120 chart with missing tiles: drag the right tile in | `count_120` (1.NBT.1) | fruit chart / grid / numbers | `sequence.decade-transition` (after 39 comes 40, not 310) | **HundredChart** (new) | |
| 17 | `hundred_chart:path` | Monkey Bars | Move Beaker +1 (right) or +10 (down) to reach a target number | `ten_more_less`, `count_120` | bars / grid / "47 + 10" | `pv.ten-as-one` (moved one square for +10) | HundredChart | |
| 18 | `number_line_jump:estimate` | Where Does It Land? | A 0-10, 0-20 or 0-100 line with only its ends labelled. Drag the marker to where n belongs; graded within a tolerance | `count_sequence`, `two_digit` (number-line estimation; ST Math "Estimate On Number Line") | vine / plain line / — | `estimate.log-compression` (small numbers spread too wide) | NumberLine + tolerance grading | |
| 19 | `tally:bundle` | Tally Sticks | Make tally marks; every fifth is a crossbar, then count by fives and ones | `count`, `fives_tens` | sticks / marks / numeral | `tally.no-bundle`, `count.off-by-one` | **Pairs** (stack mode) | |

### 4.2 Patterns and Logic (6)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 20 | `pattern_strip:copy` | Feather Copy | Copy Palette's feather pattern on an empty strip below | `patterns.repeat` | feathers / shapes / letters (AB) | `pattern.position-copy` (copied colours, not order) | **PatternStrip** (new) | |
| 21 | `pattern_strip:extend` | What Comes Next | Extend AB, ABB, AAB, ABC patterns | `repeat`, `extend_create` | feathers / shapes / letters | `pattern.no-unit`, `pattern.last-item-repeat` | PatternStrip | |
| 22 | `pattern_strip:unit` | Find the Repeat | Draw a vine around the part that repeats (the core unit) | `extend_create` | feathers / shapes / letters | `pattern.no-unit` | PatternStrip | |
| 23 | `pattern_strip:translate` | Drum to Shapes | Hear or see a clap-stomp pattern, then build it with shapes. Each beat is shown as an icon too, so it works muted | `extend_create` | sounds and icons / shapes / letters | `pattern.no-unit` | PatternStrip | |
| 24 | `pattern_strip:growing` | Growing Tower | Towers of 1, 3, 5 blocks: build the next | `patterns.growing` | blocks / squares / number sequence | `pattern.repeat-not-grow` | PatternStrip + blocks | |
| 25 | `sort_bins:odd_one_out` | Which Doesn't Belong | Pick the one that doesn't fit. **Every defensible answer is accepted**; Newton names the rule the child used | `sort_classify`, `attributes` | fruit and animals / shapes / numbers | `sort.no-rule` | **SortBins** (new) | |

### 4.3 Operations and Algebraic Thinking (25)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 26 | `make_ten:fill` | Make Ten (existing) | Locked coconuts plus drag in the missing part to 10 | `make_ten` | coconuts / dots / "7 + ? = 10" | `maketen.filled-to-ten-total`, `maketen.repeated-addend`, `maketen.off-by-one` | MakeTen | live |
| 27 | `fact_recall:sum` | Quick Facts (existing) | Number pad answer, with a dots picture at the pictorial tier | `add_within_20`, `within_10` | — / dots / equation | `fact.count-on-error`, `fact.returned-addend`, `fact.off-by-one` | FactRecall | live |
| 28 | `fact_recall:within_5` | Five-Finger Facts | Sums and differences within 5, pictured as a hand before the bare fact. **As shipped (1a):** numbers 0 to 5; each fact shares the spaced-review schedule of the same Quick Facts fact (`factKey`, decision D4); on a sideways phone the hands stand beside the equation and Back and Done beside the keys; 40 items. Since the wave review every fact is authored pictorial (dots), so every one can reach the bare equation (the CPA policy moves one tier at most); the hands are one miss or one "Show me" away, and the on-ramp starts them on hands. The ladder runs zero and nothing-left facts first, then sums, then take-aways, so its hardest third (which decides mastery) is real facts. The facts still share Quick Facts' review schedule whatever tier they were answered at (not split; see section 6) | `within_5` (K.OA.5) | fingers / dots / equation | `fact.count-on-error`, `fact.returned-addend`, `fact.added-not-subtracted`, `fact.off-by-one` | FactRecall, generator only | live (1a) |
| 29 | `number_line_jump:leap` | Leap Frog (existing) | Hop on from 5-9 across 10 | `add_within_20` | frog / ticks / AbstractPad | `numberline.*` | NumberLine | live |
| 30 | `ten_frame_build:join` | Hop On the Log | Frogs sit on a log (locked); drag more on; say how many now. **As shipped (1a):** the built total is graded at the concrete and pictorial tiers (the locked frogs count in it) and the child is not asked "how many now"; the sentence is the abstract tier. Owner decision open: add a `NumberChoice` "How many frogs now?" after the join, as Firefly Count does, or keep the built total. Until it asks, it is no story-problem evidence (wave review): its items train `join_separate_10` only, `story_problems_10` has no kind (like `subitize`) and Fable cannot be earned yet | `join_separate_10` (`story_problems_10` taken off at the wave review) | frogs / dots / "4 + 3 = ?" | `join.repeated-start` (the start put on again, only for a start of 2 or more), `tenframe.off-by-one` | TenFrame join (locked prefill) | live (1a) |
| 31 | `ten_frame_build:separate` | Hop Off the Log | Swipe frogs off into the pond; say how many are left | `join_separate_10`, `take_away_10` | frogs / dots / "7 − 2 = ?" | `story.added-not-subtracted`, `tenframe.off-by-one` | TenFrame + remove gesture (drag off a snap) | ★ |
| 32 | `make_ten:spill` | Coconut Spill | n coconuts spill into two shells; drag them to find another way to make n (a true partition: two parts, each at least 1, making n, not the shown split in either order) | `number_bonds_10` (K.OA.3) only: a spill finds no complement, so since the wave review its wholes of 10 no longer train `fluency.make_ten`, and BKT reads it as a one-in-two guess (`mastery/kinds.ts` `SPILL_GUESS`); since the fix-verify pass (2026-11-05) it is `supportOnly` for number bonds too: it counts towards the bond's four right answers but never shows its range alone (Under the Leaf does); the strategy hint names the group to take from | coconuts / two groups of dots (two tiers: the pad holds one unknown) | `bond.repeated-split`, `bond.part-as-whole`, `bond.left-out` | MakeTen generalised to whole n (`partition` answer) | live (1a) |
| 33 | `make_ten:hidden` | Under the Leaf | n bananas in all; some are hidden under a leaf. How many are hiding? | `number_bonds_10`, plus `fluency.make_ten` for a whole of 10 (`missing_addend` is the Reef's) | bananas / dots / "8 = 5 + ?" | `bond.part-as-whole`, `bond.repeated-part`, `bond.off-by-one`, `bond.parts-exceed-whole` | MakeTen generalised + leaf cover | live (1a) |
| 34 | `number_bond:build` | Bond Nest | A whole nest and two part nests: drag counters, then numerals, into the parts | `number_bonds_10`, `part_whole` | eggs / dots / numbers | `bond.part-as-whole`, `bond.parts-exceed-whole` | **NumberBond** (new) | |
| 35 | `number_bond:family` | Fact Family Nest | Given 3, 5, 8, build all four number sentences | `part_whole` (1.OA.4) | eggs / dots / sentences | `bond.subtract-smaller-from-larger-only`, `equality.operator-on-equals` | NumberBond + AbstractPad | |
| 36 | `ten_frame_build:double` | Pond Reflection | Place frogs on the top bank; the pond reflects them below; say the double. Near doubles add one | `doubles_near` | frogs / dots / "6 + 6", "6 + 7" | `doubles.not-used` (strategy: counted all), `fact.off-by-one` | TenFrame, frames 2, mirrored | ★ |
| 37 | `ten_frame_build:bridge_ten` | Make a Ten First | 8 + 5 in two frames: move 2 across to fill the 8, then read 10 + 3. **Scored on strategy** | `make_ten`, `add_within_20` | coconuts / dots / "8 + 5 = 10 + ?" | `bridge.no-fill` (strategy), `maketen.filled-to-ten-total` | TenFrame, frames 2, move between frames | |
| 38 | `number_line_jump:count_on` | Count On From the Bigger | Start on the larger addend and hop the smaller. Strategy tag if the child started on the smaller | `count_on` | frog / ticks / AbstractPad | `count_on.started-smaller` (strategy), `numberline.off-by-one` | NumberLine | ★ (moved to 1b with `count_on`, D3) |
| 39 | `number_line_jump:how_far` | How Far to Hop? | Frog on 8, fly on 13: drag the hop length (subtraction as missing addend) | `missing_addend` (1.OA.4) | frog / ticks / "8 + ? = 13" | `numberline.counted-start` (counts the start pad) | NumberLine + answer = hop size | |
| 40 | `ten_frame_build:three_addends` | Three Baskets | Three small groups: drag two that make 10 together first | `add_three` (1.OA.2, 1.OA.3) | three fruits / dots / "4 + 3 + 6" | `add3.left-to-right-only` (strategy) | TenFrame, frames 2, three colours | |
| 41 | `balance_equation:fill` | Make It Balance (existing) | Drop stones to make both sides equal; missing side left or right | `equality.relation` | stones / marks / equation | `equality.operator-on-equals`, `equality.off-by-one` | BalanceScale | live |
| 42 | `balance_equation:turnaround` | Swap Sides | Is 3 + 5 the same as 5 + 3? Build both pans and watch them balance | `equality.relation` (1.OA.3; `operations.properties` stays out of the Jungle, its prerequisite add_three is the Reef's) | stones / marks / "3 + 5 = 5 + ?" | `properties.turnaround-unknown`, `equality.total-in-box`, `equality.off-by-one` | BalanceScale, operand box (`unknown`), locked operand prefill. Since the wave review the seesaw weighs only on Done; since the fix-verify pass (2026-11-05) it waits on two blocks, propped at the tilt of its starting stones (never level with unequal pans), with the read-out empty, and the ask says "Add the stones you think are missing. Then press Done to see if it balances!" A move after a Done props it again, and the guide's demonstration never lets it weigh. Make It Balance keeps its live seesaw | live (1a) |
| 43 | `balance_equation:true_false` | Fair Seesaw? | A seesaw shows an equation; the child taps Fair or Not fair; the beam then shows the consequence | `equality.relation` (1.OA.7) | stones / marks / "7 = 8 − 1" | `equality.operator-on-equals` (rejects `6 = 5 + 1`), `equality.answer-next` | BalanceScale, judge mode | ★ |
| 44 | `balance_equation:any_slot` | Mystery Stone | An unknown in any of 3 slots, with + and − (`? − 3 = 5`; an unknown first number is answered on the pad only) | `unknown_position` (1.OA.8) | stones / marks / equation | `equality.wrong-operation`, `equality.total-in-box`, `equality.off-by-one` (`equality.operator-on-equals` is produced by no kind: the operand boxes name that miss `equality.total-in-box`) | BalanceScale, operand box, take-away pans; weighs only on Done, on its blocks until then, as #42 | live (1a) |
| 45 | `bar_model:join_separate` | Vine Bars | Story problem read aloud; drag bar pieces to show parts and whole, then answer | `story_problems_20` (1.OA.1: add-to and take-from types) | animals on vines / plain bars / equation | `story.keyword-add` ("left" means subtract), `bond.part-as-whole` | **BarModel** (new) | |
| 46 | `bar_model:compare` | How Many More? | Two bars side by side; drag the difference bar (compare problem types, the hardest) | `story_problems_20`, `bar_graph` | two vines / bars / equation | `story.compare-as-total`, `story.keyword-more` | BarModel | |
| 47 | `bar_model:two_step` | Two-Stop Story | Two-step story within 100 | `two_step` (2.OA.1) | props / bars / equation | `story.stopped-after-first-step` | BarModel | |
| 48 | `pairs:odd_even` | Partner Up | Animals pair up two by two; is anyone left without a partner? | `odd_even` (2.OA.3) | meerkats / dots in pairs / "odd or even" | `oddeven.last-digit-guess`, `count.off-by-one` | Pairs | |
| 49 | `array_grid:build` | Seed Rows | Plant an r × c array (up to 5 × 5); write the repeated addition | `arrays` (2.OA.4) | seeds / squares / "3 + 3 + 3" | `array.row-column-swap`, `array.counted-by-ones` (strategy) | **ArrayGrid** (new) | |
| 50 | `ten_frame_build:within_5_story` | Nest Story | Birds land in or leave a 5-frame nest during a spoken story | `story_problems_10` (K.OA.2) | birds / dots / sentence | `story.keyword-add` | TenFrame | ★ |

### 4.4 Number and Base Ten (16)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 51 | `base_ten_compose:build` | Tower of Tens (existing) | Bamboo tens and nut ones, 11-99 | `teen`, `two_digit` | bamboo and nuts / sticks and dots / AbstractPad | `baseten.tens-ones-swapped`, `baseten.miscounted-ones`, `baseten.miscounted-tens` | BaseTenBlocks | live |
| 52 | `base_ten_compose:bundle` | Bamboo Bundler | Drag 10 loose sticks into a tie; they become one bundle (unitising). **As shipped (1a):** values 10 to 33, a tray of loose sticks only (`supply`: no rods, at least `value` sticks), `teen` items up to 19 and `two_digit` above; the hints say "Ten ones make one ten"; `game/pieces/Cane.tsx` is still a placeholder drawing; 24 items | `teen`, `two_digit` (K.NBT.1, 1.NBT.2a) | sticks / marks / AbstractPad | `baseten.bundle-tens-ones-swapped` (drops to concrete), `baseten.bundle-miscounted-ones`, `baseten.bundle-miscounted-tens` (as shipped, with their own corrections; `pv.ten-not-unit` is not built) | BaseTenBlocks (group-of-ten exists), `supply` | live (1a) |
| 53 | `base_ten_compose:another_way` | Another Way to Build | Build 34 using exactly 2 tens (2 tens and 14 ones) | `two_digit`, regrouping readiness | bamboo / sticks / "34 = 20 + 14" | `pv.only-canonical` | BaseTenBlocks + constraint | ★ |
| 54 | `base_ten_compose:ten_more_less` | One More Bundle | A built number: add or remove one bundle and say the new number | `ten_more_less` (1.NBT.5) | bamboo / sticks / "47 + 10" | `pv.ten-as-one`, `baseten.tens-ones-swapped` | BaseTenBlocks, prefilled | ★ (moved to Wave 2, Octopus Cave, D3) |
| 55 | `base_ten_compose:add_tens` | Stack the Tens | 30 + 20 and 70 − 30 with rods only | `add_100`, `subtract_tens` | bamboo / sticks / equation | `pv.digit-concatenate` (30 + 20 = 3020) | BaseTenBlocks | ★ (moved to Wave 2 with `subtract_tens`, D3) |
| 56 | `base_ten_compose:add_2d_1d` | Nut Pile Merge | 46 + 7: merge piles; 10 loose nuts snap into a new bundle | `add_100` (1.NBT.4) | bamboo / sticks / equation | `pv.no-regroup`, `baseten.miscounted-ones` | BaseTenBlocks (group-of-ten collapse) | |
| 57 | `base_ten_compose:regroup_add` | New Ten Tower | Two-digit addition with regrouping | `add_100_regroup` (2.NBT.5) | bamboo / sticks / vertical form | `pv.no-regroup`, `pv.carried-to-ones` | BaseTenBlocks | |
| 58 | `base_ten_compose:unbundle` | Untie a Bundle | 52 − 27: untie a bundle into 10 ones, then take away | `subtract_100` (2.NBT.5) | bamboo / sticks / vertical form | `pv.smaller-from-larger` (52 − 27 = 35) | BaseTenBlocks + unbundle gesture | |
| 59 | `base_ten_compose:hundreds` | Hundred Rafts | Flats (100), rods and units to 999 | `hundreds` (2.NBT.1) | log rafts / squares / AbstractPad | `pv.zero-placeholder` (305 read as 35), `baseten.tens-ones-swapped` | BaseTenBlocks + flat piece | |
| 60 | `base_ten_compose:add_1000` | Rope Bridge Sums | Add or subtract within 1000 with flats | `add_subtract_1000` (2.NBT.7) | rafts / squares / vertical form | `pv.no-regroup`, `pv.smaller-from-larger` | BaseTenBlocks | |
| 61 | `place_cards:expand` | Number Expanders | Drag hidden-place cards 300 + 40 + 5 to stack into 345, and back apart | `expanded_form` (2.NBT.3) | cards on rafts / cards / numerals | `pv.zero-placeholder`, `pv.digit-face-value` | **PlaceCards** (AbstractPad variant) | |
| 62 | `number_line_jump:compare_2d` | Who's Further Along? | Place two numbers on a 0-100 vine, then choose >, < or = | `compare_two_digit` (1.NBT.3) | vine / ticks / "47 ? 74" | `pv.compare-ones-first`, `compare.symbol-direction` | NumberLine + sign choice | |
| 63 | `number_line_jump:compare_3d` | Mountain Markers | Same on 0-1000 | `compare_three_digit` (2.NBT.4) | trail / ticks / sign | `pv.compare-ones-first` | NumberLine | |
| 64 | `number_line_jump:open` | Open Vine | An empty line: the child chooses jump sizes to add or subtract within 100. **Strategy scored** (jump of ten versus ten ones) | `add_100`, `subtract_100`, `fives_tens` | vine / open line / equation | `pv.ten-ones-only` (strategy), `numberline.wrong-direction` | NumberLine + free jumps | |
| 65 | `number_line_jump:skip` | Skip-Hop Trail | Hop by 5s, 10s or 100s to a target; name the landing spots | `fives_tens`, `skip_count.hundreds` | hummingbird / ticks / sequence | `skip.lost-place`, `skip.decade-crossing` | NumberLine, steps 5, 10, 100 | ★ (moved to Wave 3, Balloon Port, D3) |
| 66 | `base_ten_compose:add_several` | Basket Totals | Add up to four 2-digit numbers by grouping tens first | `add_several` (2.NBT.6) | bamboo / sticks / column sum | `pv.no-regroup`, `add3.left-to-right-only` | BaseTenBlocks | |

### 4.5 Measurement, Time, Money and Data (14)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 67 | `balance_equation:heavier` | Which Is Heavier? | Put two jungle objects on the seesaw; it tips; choose heavier, lighter or same | `measurement.attributes` (K.MD.2) | objects / silhouettes / — | `measure.bigger-is-heavier` (size taken for weight) | BalanceScale, object skin | ★ |
| 68 | `measure:compare` | Snake Line-Up | Drag two snakes so their ends line up, then pick the longer | `compare_length` (K.MD.2, 1.MD.1) | snakes / bars / — | `measure.unaligned-ends` | **Measure** (new) | |
| 69 | `measure:order_three` | Tallest Trees | Order three by length; then compare two using the third as a go-between | `compare_length` (1.MD.1, transitivity) | trees / bars / — | `measure.no-transitivity` | Measure | |
| 70 | `measure:iterate` | Leaf Lengths | Lay leaves end to end along a snake with no gaps or overlaps; count them | `length_units` (1.MD.2) | leaves / units / numeral | `measure.gaps-overlaps`, `count.off-by-one` | Measure | |
| 71 | `measure:ruler` | Ruler Ridge | Measure with a ruler, including objects not starting at 0 | `ruler` (2.MD.1) | kite string / ruler / number | `ruler.start-at-one`, `ruler.counted-ticks` | Measure | |
| 72 | `measure:two_units` | Big Steps, Small Steps | Measure the same path in big and small units; which count is bigger, and why | `two_units` (2.MD.2) | footprints / units / numbers | `measure.unit-size-inverse` | Measure | |
| 73 | `measure:estimate` | Guess, Then Check | Estimate a length, then measure; graded within a tolerance, and the gap is shown, never scored | `estimate` (2.MD.3) | object / bar / number | `estimate.unit-confused` | Measure + tolerance | |
| 74 | `number_line_jump:length_sum` | Kite String Sums | Add and compare lengths on a ruler-like line | `length_problems` (2.MD.5, 2.MD.6) | string / ruler line / equation | `numberline.off-by-one`, `story.compare-as-total` | NumberLine, generator plus length skin | |
| 75 | `clock:set` | Sundial Clock | Drag the hands to show a spoken time (hour, half hour, 5 minutes); the sun moves to match | `hour_half`, `five_minutes` | sundial / clock face / digital | `time.hands-swapped`, `time.hour-hand-ahead` (2:50 read as 3:50) | **Clock** (new) | |
| 76 | `clock:read` | What Time Is It? | Read an analog clock, choose the matching digital card and morning or evening | `hour_half`, `five_minutes` (2.MD.7 a.m./p.m.) | scene clock / face / digital | `time.minute-as-hour`, `time.count-by-ones` (strategy) | Clock | |
| 77 | `coins:sort` | Market Coin Sort | Sort coins by name and value (a dime is smaller but worth more) | `money.coins` | coins / coin icons / ¢ | `money.bigger-coin-bigger-value` | **CoinTray** (new) | |
| 78 | `coins:pay` | Pay Yuki | Drag coins and notes to pay a price; **every correct combination accepted**; strategy tag for fewest coins | `money.amounts` (2.MD.8) | coins / icons / $ and ¢ | `money.count-coins-not-value`, `money.mixed-units` | CoinTray | |
| 79 | `graph:build` | Cloud Graph | Sort sky things into columns, then stack them into a picture or bar graph; answer "how many more" | `picture_graph`, `bar_graph` (1.MD.4, 2.MD.10) | pictures / bars / numbers | `graph.reads-tallest-as-answer`, `data.miscounted-bar` | **GraphBuilder** (new) | |
| 80 | `graph:line_plot` | Feather Line Plot | Measure feathers and put an X above each length | `line_plot_whole` (2.MD.9) | feathers / X marks / numbers | `lineplot.x-per-value-not-item` | GraphBuilder + NumberLine axis | |

### 4.6 Geometry and Equal Shares (11)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 81 | `sort_bins:sort` | Toucan Sorting Bins | Sort by one attribute into labelled bins; the rule is spoken plus an icon | `sort_classify` (K.MD.3) | fruit / shapes / labels | `sort.rule-switch` (changes rule midway) | SortBins | |
| 82 | `sort_bins:secret_rule` | Toucan's Secret Rule | Items are already sorted; place the new one (infer the rule) | `sort_classify`, `attributes` | fruit / shapes / labels | `sort.no-rule` | SortBins | |
| 83 | `sort_bins:count_bins` | Sort and Count | Sort, then count each bin and tap the bin with more | `sort_classify`, `compare` | fruit / dots / numbers | `count.off-by-one`, `compare.chose-fewer` | SortBins | |
| 84 | `shape_select:hunt` | Shape Hunt | Tap every triangle in a desert scene, including rotated, skinny and big ones | `shapes_2d` (K.G.2) | scene shapes / outlines / names | `shape.orientation` ("upside-down isn't a triangle"), `shape.prototype` | **ShapeBoard** (select mode) | |
| 85 | `sort_bins:flat_solid` | Flat or Solid | Sort objects into flat and solid; match a solid to its face prints in the sand | `shapes_3d` (K.G.3) | objects / outlines / names | `shape.face-as-solid` | SortBins | |
| 86 | `sort_bins:sides_corners` | Sides and Corners | Sort shapes by number of sides or corners; colour and size are distractors | `attributes`, `quadrilaterals` (1.G.1, 2.G.1) | tiles / outlines / numbers | `shape.non-defining-attribute` (sorted by colour) | SortBins | |
| 87 | `position:place` | Where's Sage? | Place Sage above, below, beside, in front of or behind the rock as Cammie says | `geometry.position` (K.G.1) | 3D-ish props / flat icons / words | `position.left-right-swap`, `position.front-behind` | **PositionScene** (new) | |
| 88 | `shape_board:puzzle` | Oasis Tiles | Fill an outline with pattern-block tiles; rotate pieces to fit (mental rotation, as in ST Math Upright JiJi) | `compose` (K.G.6, 1.G.2) | tiles / outlines / count of pieces | `shape.no-rotation` | ShapeBoard | |
| 89 | `shape_board:geoboard` | Rubber-Band Shapes | Stretch a band on pegs to make a shape with given sides or corners | `attributes`, `quadrilaterals` (K.G.5, 2.G.1) | pegs / dots / attribute words | `shape.prototype`, `shape.non-defining-attribute` | ShapeBoard (pegs) | |
| 90 | `fraction_cut:share` | Fair Shares | Cut a flatbread or rectangle into 2, 4 or 3 **equal** shares; unequal cuts show who gets more | `halves_quarters`, `thirds` (1.G.3, 2.G.3) | food / shapes / words "half", "fourth", "third" | `fraction.unequal-parts-halves`, `fraction.more-parts-bigger` | **FractionCut** (new) | |
| 91 | `fraction_cut:judge` | Is It Fair? | Shown a cut shape: equal shares or not? Includes equal shares that look different | `halves_quarters` | food / shapes / words | `fraction.unequal-parts-halves`, `fraction.congruent-only` | FractionCut, judge mode | |
| 92 | `array_grid:rows_columns` | Tile the Tent Floor | Split a rectangle into rows and columns of equal squares; count them | `rows_columns` (2.G.2) | rugs / grid / count | `array.uneven-partition`, `array.counted-by-ones` | ArrayGrid | |

**Count:**
- 92 rows. Removing the 8 existing kinds (rows 1, 2, 13, 26, 27, 29, 41 and 51 are today's 7 kinds plus Barrel of Monkeys) leaves **84 new kinds**.
- With the existing ones, that is **91 distinct kinds plus 1 layout variant**, against 7 today: **13 times**.

**First wave (★, 16 kinds):** #3, 4, 6, 7, 8, 9, 15, 28, 30, 31, 32, 33, 36, 38, 42, 43, 44, 50, 52, 53, 54, 55, 65, 67.
- That list has 24 entries. To ship fastest, cut it to the **16 that only need a generator plus a scene option already supported**: #3, 4, 7, 8, 9, 15, 28, 30, 32, 33, 42, 44, 52, 54, 55, 65.
- The other 8 starred kinds each need one small runtime addition: a remove gesture (#31), judge mode (#43), mirrored frames (#36), match-choice generalisation (#6), a strategy tag (#38), a weight skin (#67), a constraint (#53), and the story skin (#50). They open wave 1b.

**Wave 1a as shipped (2026-11-04): 13 kinds, not 16.** #3, 4, 7, 8, 9, 15, 28, 30, 32, 33, 42, 44 and 52 are live. The deferrals (decision D3 in `docs/curriculum/delivery/wave-0-1a.md`):
- **#54, #55 and `base_ten.subtract_tens` move to Wave 2**, homed at Octopus Cave in the Coral Reef with `ten_more_less`. Re-homing all three at Tower Cliffs would have changed the world table and re-keyed their narration when they moved back.
- **#65 moves to Wave 3** (Balloon Port, Hummy the Hummingbird). `skip_count.fives_tens` is the Sky Isles' only gateway, so it cannot open in the Jungle.
- **`fluency.count_on` and #38 move to 1b.** #38 is count_on's only kind, and the doc's 1a exit check "strategy tag on #38" moves with it.
- `operations.properties` stays out of the Jungle: its prerequisite `add_three` is the Reef's, so #42 is tagged `equality.relation` only.

With the 9 kinds that existed (counting Barrel of Monkeys and Leap Frog) that is **22 kinds and 1,066 items**. Every kind clears the item floor of 24, apart from the three legacy kinds pinned with a reason: Fill the Basket 20, Barrel of Monkeys 8, Make Ten 9. Five skills still have one kind and `subitize` has none; they are the exact `VARIETY_PENDING` list in `content/kinds.ts`, each with its wave and reason:
- compare_numerals, within_5 and unknown_position are design gaps (the catalogue gives each a single kind) and wait for Wave 2.
- join_separate_10 and story_problems_10 get their second kinds, #31 and #50, in 1b.
- subitize gets Jaguar Spots (#6) in 1b and Peek Basket (#5) after it.

No kind is `pending`.

**Item pool:**
- Each kind generates across its range ladder and CPA tiers. The target is 40-120 items per kind. The schema enforces at least 24 per kind, except where the range is small (#22: at least 12).
- That gives about 6,000-7,000 items in total, roughly **10 times today's 598**.

---

## 5. Content model changes and delivery plan

### 5.1 Content model

1. **`Activity` union (`core/types.ts`).**
   - Keep the 7 existing variants and **add an optional `variant` string** to each (for example `"scatter"`, `"fill_to"`, `"true_false"`). Existing items carry no variant, and their ids are unchanged.
   - Add **10 new variants** for the new renderer families: `pattern_strip`, `sort_bins`, `pairs`, `number_bond`, `bar_model`, `hundred_chart`, `clock`, `measure`, `coins`, `graph`, `array_grid`, `shape_board`, `fraction_cut`, `position`, `trace`, `place_cards`.
   - Each new variant has a typed payload, such as `{ type: "clock"; mode: "set" | "read"; hour; minute; meridiem? }`.
   - The catalogue key is `` `${type}:${variant ?? "default"}` ``.
2. **Answers (`player/kernel.ts`).** The `Answer` union gains `choice`, `set` (an unordered selection), `sequence`, `partition` (bins), `time`, `amount` (multiset of coins), `measure` (a value with a tolerance) and `shape` (pieces and placements). `gradeAnswer` is **equivalence-based**: canonicalise, then compare. Examples: `6 = 5 + 1` and `5 + 1 = 6`; any coin multiset whose sum is the price; any valid sort rule from the item's `acceptedRules`.
3. **Strategy evidence.**
   - `Attempt` gains an optional `strategy?: string`. Renderers derive it from the gesture trace, for example "moved 2 across before counting".
   - `mastery/evidence.ts` maps (skill, strategy) to evidence. Strategy skills only gain from efficient strategies, while correctness always updates the content skill.
   - COPPA: the record holds a tag, never a recording.
4. **Generators (`content/generators/*.ts`, one file per family).** Each exports `items(): Activity[]` and declares a **range ladder** (move 1), the CPA tier per rung and `promptAudio` keys. `content/index.ts` assembles them by registry, so adding a kind means editing one file plus one registry line, as the project guide already requires.
5. **Diagnosis and hints.**
   - `PRODUCIBLE_TAGS` is keyed by `type:variant`.
   - About 60 new tags (the ones listed in section 4), each with a `CORRECTIONS` entry: speech, caption and icon.
   - `hintsFor` gets a builder per family that produces all four rungs.
6. **New build-failing invariants** (in `validateContent` and the tests), added to the existing hint-coverage and misconception-closure checks:
   1. **Variety:** every in-scope skill has at least 2 activity kinds, and every place at least 3.
   2. **CPA:** every kind generates at least 2 tiers, or declares `concreteOnly` with a reason (for example #87 Position).
   3. **Equivalence:** a property test per grader feeds every equivalent correct answer, and all must pass. This is the Todo Math and DreamBox lesson.
   4. **No timers:** the schema rejects any `timeLimit`, `countdown` or `expires` field.
   5. **Copy:** every prompt and hint caption is 4-10 words, present tense, no idioms, as in the story bible's writing rules (a lint).
   6. **Labels:** every place has `subject` and `topic`.
   7. **Standards:** every in-scope skill has at least 1 standard code, and every kind has at least 1 skill.
   8. **Item floor:** the per-kind minimum item counts from section 4.
7. **Places (`story/types.ts`).** `Place` gains `subject`, `topic` and `warmUp: SkillId[]`. `REGIONS` in `rewards/catalog.ts` is derived from the open places, never typed twice.
8. **Session and map.**
   - `shell/session.ts` uses readiness and the on-ramp (3.3) instead of `isUnlocked`.
   - `worldmap/WorldMapView.tsx` drops the lock and counter code and renders the label chip and Newton's pick.
   - The settings `bypassLocks` field is migrated away (snapshot v2 keeps importing).

### 5.2 Renderer families

| Family | Status | Kinds served |
|---|---|---|
| TenFrame / MakeTen | exists, gains options | 13 |
| NumberLine | exists, gains label slots, free jumps, tolerance | 16 |
| BaseTenBlocks | exists, gains flat and unbundle | 13 |
| BalanceScale | exists, gains judge mode and object skin | 6 |
| Counters, FactRecall, AbstractPad | exist | 7 |
| **SortBins** | new | 9 |
| **PatternStrip** | new | 5 |
| **Pairs** | new | 3 |
| **NumberBond** | new | 2 |
| **BarModel** | new | 3 |
| **HundredChart** | new | 2 |
| **Measure** | new | 6 |
| **Clock** | new | 2 |
| **CoinTray** | new | 2 |
| **GraphBuilder** | new | 2 |
| **ArrayGrid** | new | 2 |
| **ShapeBoard** | new (select, tiles, pegs) | 3 |
| **FractionCut** | new | 2 |
| **PositionScene**, **Trace**, **PlaceCards** | new, small | 3 |

Every new family is a **scene builder on the existing `interaction/` runtime**: it uses the always-mounted `DomBackend` and the shared Stage. So keyboard, screen reader, reduced motion and calm mode come with it rather than being rebuilt per renderer.

### 5.3 Waves

Effort: S ≤ 2 days, M 3-5 days, L 1-2 weeks, XL 2-4 weeks (single developer; estimates).

| Wave | Content | Effort | Exit check |
|---|---|---|---|
| **0: open world** | Remove locks, counters and `bypassLocks`. Add readiness, Newton's pick and the on-ramp. Move subject and topic into `Place` and draw the label chip. | M | Every place tappable on a fresh profile. Map shows no numerals. Session never returns `null` in any area. Playwright pass on the map. |
| **1a: 16 reuse kinds** | The 16 kinds listed in section 4. Add the K skills `count_sequence`, `one_more_less`, `compare_numerals`, `join_separate_10`, `number_bonds_10`, `story_problems_10`, `within_5`, `count_on`, `unknown_position`, `subtract_tens` to `SKILL_DAG` with standards metadata. Add invariants 1, 2, 3, 4 and 7. | L | 23 kinds playable. About 1,800 items. All invariants green. Strategy tag on #38. **Shipped 2026-11-04 with Wave 0's remainder:** 13 new kinds, 22 in all, 1,066 items; the 9 skills other than `count_on` and `subtract_tens`; Jaguar Rocks and Hammock Hollow opened early (D1); invariants 1, 2, 3, 4, 6, 7 and 8 green (the copy lint is the existing 14-word sentence rule). The strategy tag moved to 1b with #38. |
| **1b: small runtime additions** | The other 8 starred kinds, with `count_on` joining the graph for #38 (moved from 1a) and its `add_within_20` edge restored. Hammock Hollow is already open (1a); Jaguar Rocks' topic becomes "Quick Looks" when #6 ships. | M | 31 kinds (30 counted as 1a shipped them: 22 + 8). |
| **2: number core families** | SortBins, PatternStrip, Pairs, NumberBond, BarModel, HundredChart, Trace. Open Toucan Treetops and the Coral Reef (Jaguar Rocks opened in 1a). Also #54, #55 and `subtract_tens` at Octopus Cave (moved from 1a). | XL | About 55 kinds. Jungle and Reef complete. |
| **3: measurement, time, data, money** | Measure, Clock, GraphBuilder, CoinTray, PlaceCards. Open the Sky Isles, Switchback Trail and Summit Market. Also #65 at Balloon Port (moved from 1a). | XL | About 72 kinds. |
| **4: geometry and arrays** | ShapeBoard, FractionCut, ArrayGrid, PositionScene. Open the Sunny Desert, Acacia Shade, Pine Hollow and Snow Lodge. | XL | All 91 kinds. The full PreK-2 scope playable. |
| **5: evidence** | On-device pre and post probes per strand. Grown-up strand chart with percentages and the reason for Newton's pick. Formal Playwright and axe suite per renderer family. | L | Per-strand gain is visible to grown-ups, measured locally only. |

The Godot build (`godot/`) stays at its current 7 activities. Matching all 91 kinds there would roughly double every wave, so the React app is the source build.

---

## 6. Risks, and what would make this design wrong

| Risk | Why it matters | Mitigation | What would show the design is wrong |
|---|---|---|---|
| **Open areas let a young child wander into work far above their level** | A 4-year-old at Snow Lodge meets 3-digit regrouping. | The on-ramp (range ladder floor, warm-up skills, Newton's offer after 3 misses). | In playtests, first-try success below 50% across the first 10 items in an unready area, or the child leaving within 2 minutes, in more than 1 in 4 visits. Then add a soft "near-ready" ring of places around Newton's pick (still never a lock). |
| **Variety hurts practice** | A new mechanic costs a 5-year-old learning time. With 91 kinds, practice per mechanic may thin out, and BKT sees noisier evidence. | The selector rotates kinds within a skill only after 2 successes on the current kind. Each kind's first item opens with the `worked` demonstration. Elo per item absorbs the difficulty differences between kinds. **As built (1a, `mastery/kinds.ts`):** the hold is exact: while any of an item's skills is held on another kind, the item costs `KIND_HOLD_COST` (1.25) in full, never averaged or halved across its skills. That is more than everything else that can tell two items of one skill apart (Elo at half weight, rung and solved costs, reach, a second skill's readiness and, since the wave review, the rotation order: 1.245 at most), so while the held kind has an item to serve, another kind of that skill never wins. The rotation order (`rotationCost`, wave review): once a skill has its successes on the current kind, a kind already played pays `ROTATE_SEEN_COST` (0.05) and every other kind `ROTATE_SHARE_COST` (0.02) times the share of the skill's items it does not hold, so a kind never played, and the kind carrying most of the skill, comes first (Firefly Count after Fill the Basket, not Barrel of Monkeys by content order). A supporting kind never masters a skill alone (`mastersSkill`, §2.3), and Coconut Spill is a one-in-two guess for BKT. A demonstrated first-of-kind attempt is logged `guided` and is not evidence: BKT, Elo, the solved sets and the fact schedules skip it, and it opens only when the child has not already tried (an answer before it opens counts as an ordinary attempt). | Time to first correct on a new kind stays above 3 attempts, or mastery takes more than 1.5 times the attempts of today's 7-kind baseline for the same skill (measure it from the `attempts` log). |
| **Build size and grading quality** | 15 renderer families is a lot of surface. DreamBox's most common complaint is wrong grading. | Invariant 3 (equivalence property tests). One shared scene runtime. Families shipped in waves. | Any grading defect found in playtest that the property tests missed means the canonicaliser model is too narrow. Widen the tests before adding kinds. |
| **The "better than the leaders" claim rests on design, not efficacy** | Most competitor evidence is vendor-produced. ST Math's only randomized trial was null. DreamBox's K-1 effect is small (+0.11). | Wave 5's local pre and post probes. The claim is stated only as "covers the full CCSS K-2 scope with every strand manipulable, transparent and adaptive", not as proven better outcomes. | Probes show no per-strand gain over 4 weeks of normal use. |
| **Peek (quick looks) slipping toward a timer** | Subitizing research uses brief exposure; Mathlings bans timers. | Child-controlled peek with unlimited repeats, a strategy tag rather than a time score, and no penalty. | If peek-and-count makes the subitizing item meaningless (children count during long peeks), keep it as concrete-only practice and assess subitizing through #6 Jaguar Spots instead. |
| **Zen's two roles** | Zen hosts Hammock Hollow and also offers the slow breath on a third miss. | Keep both: the breath line is Zen's character at every place. | Children treat Zen's breath as "go to Hammock Hollow". Then the place moves to Rhythm's far bank. |
| **Patterns and position have no CCSS K-2 code** | The standards metadata check (invariant 7) needs a code. | Use ELOF P-MATH codes. | ELOF numbering differs from what is cited here; check before external use. |
| **Labels to pre-readers** | "Math · Counting" is text, and most PreK children cannot read it. | Every chip has an icon and is spoken on focus or tap. Grown-ups are the main readers. | Playtests show children ignore or are distracted by the chips. Then calm mode's hide-until-focus behaviour becomes the default for the child profile. |
| **60 new Mathlings need art** | The rewards rely on creatures, and the art must follow the BrainBuddies jungle spec and the Lucas and Friends style. | Name-only cards until drawn. Art is a separate stream. | The children's motivation drops when cards are blank. |
| **Godot falls behind** | Godot users see 7 kinds against 91. | Declare the React app the source build. | Tyler decides Godot is the shipping target. Then every wave's effort roughly doubles. |
| **The guide's bubbles and Newton's panels cover pieces** (measured 2026-11-04, fresh profile, first item of every place, `elementFromPoint` at each control's centre, 21 controls on a ten-frame) | A covered piece takes no tap: the first tap only tucks the bubble. On a sideways phone the guide's first ask covers 4 to 10 controls (640x320: 10; 667x375: 5; 844x340: 10; 932x400: 4) and stays until read (over 3 s) or tapped; after a miss the hint panels cover up to 10 there. On tablets the panels cover 3 to 4 at 1024x768 and 1180x820 and none at 1280x860; Seesaw River's first board, none. On a phone held upright (360x560) the ask covers Seesaw River's first board's Back and Done (a Quick Facts pad: the bubble, 86vw wide, spans y 386 to 466 and the buttons y 416 to 479, so only their bottom 13 px take a press until it closes). The floating "← Map" and sound buttons covered no control on any of these first boards at 7 sizes. | The bubble and the panels tuck when pressed themselves (not on a button inside them), and on any press while the demonstration is up; a press on the board leaves the hint panels open until their hold ends (P1; `tuckDemo` in `player/ActivityPlayer.tsx`). The hint area's own empty space no longer takes presses (`player/GuideCorner.tsx`: `pointer-events-none` on the area, `auto` on its panels), so the room beside a short button reaches the board (P4's Make Ten Done). Each Wave 1a board keeps its pieces clear of the corner where it can. Not done (a layout change across every board, not local): docking the bubble and panels beside the board on short screens, or reserving the corner in the board's fit, or a `tuckKey` that closes every bubble. P4 also reports the legacy whole-side seesaw tray under the panels after a miss on a left pan. | Playtests show children tapping a covered piece repeatedly, or abandoning an item while a panel is up. Then dock the panels on short screens first (`useShortScreen`), as Newton's offer already is. |
| **Label chips cover Newton** | On phones and upright tablets the chip over the guide beside Newton's stop can cover his head and eyes; on phones his bubble is never drawn, so his face and the spoken line are the child's only cue. On upright tablets Newton waiting at three stops also stands at the edge of a neighbouring guide's focused box (measured 2026-11-04 with the journey test's model, 768x1024 to 1024x1366: Tower Cliffs' guide at Seesaw River's stop by 12-16 x 21-30 px and at Jaguar Rocks' stop by 12-16 x 45-65 px; Lily Pond's guide at Hammock Hollow's stop by 28-40 x 3-4 px), so he partly hides that guide while he waits. | Landscape tablets and laptops are clear at every stop, chips and guides alike (`worldmap/journey.test.ts`); the upright guide overlaps are pinned there as an exact list, so a new one fails. His line is spoken and in a status line. Moving the portrait stops is not done here: it changes the map's layout and Tyler's visual baselines. | Children on phones miss Newton's suggestion, or upright playtests show the hidden guide untapped. Then add his box at his current stop to `placeChips` as a soft cost (P2's proposal), and move the three portrait stops off their neighbours. |
| **Practice per skill in Wave 1a** (P1's measurement, the ratchet in `shell/session.test.ts`) | Variety must not slow mastery (row 2). | Attempts to mastery for a perfect learner, demonstrations included: counting 6, how many 5, compare 5, make ten 5, facts to 20 6, teen 4-5, two-digit 5, the equals sign 5; the ratchet holds every skill to 6, and still does after the wave review's mastering-kind rule and rotation order, and after the fix-verify pass's two own answers (a skill now rotates only among its mastering kinds; without that, comparing groups and number bonds took 7). The per-skill figures here are INT-3's, not re-measured. It rests on `KIND_HOLD_COST` 1.25 (charged in full), the hardest third read by ladder position only, a first-of-kind demonstration of the easiest rung with an answer of 2 or more, warm-ups on the floor of their own ladder, and Newton's offer backing off (3 misses, then 6, then 12). | The ratchet fails after a later wave's kinds join, or the `attempts` log shows more than 1.5 times the 7-kind baseline. |

**Assumptions this design depends on:**
1. CCSS K-2 plus ELOF is the right spine for the families Mathlings serves.
2. Mastery that is per-skill and independent of activity kind (BKT plus Elo) stays valid when evidence comes from many mechanics.
3. Strategy tags can be derived reliably from gesture traces.
4. An always-open map with a suggestion produces as much learning as a gated path.

Assumptions 2 and 4 can be measured from the existing `attempts` log once wave 1a ships. They should be checked before waves 3 and 4 commit XL effort.

**Open after Wave 1a's integration** (from the package reviews; each needs an owner decision or a change across several modules):
- Hop On the Log (#30) grades the built total and never asks "how many now" (row 30). Since the wave review it trains `join_separate_10` only, so `story_problems_10` has no kind and Fable cannot be earned until the question is asked and graded (or Nest Story, #50, ships in 1b). `join_separate_10`'s topic, "Adding & taking away", is also met with no taking-away item until Hop Off the Log (#31, 1b).
- Coconut Countdown (#9) cannot diagnose adding instead of subtracting: its line ends at the start (the contract's `max(10, start, target)`), so a landing past the start is impossible. Running the line to 20 (`lineMax`) and declaring `numberline.added-not-subtracted` and `wrong-direction` for the kind needs the owner's sign-off.
- Vine Climb by Tens' abstract tier is the sentence "20 + 30 = ?", not the count "20, 30, ?": the pad's token model has no separator. A climb from 0 is never played as its sentence ("0 + 60 = ?" printed the answer; wave review).
- Choosing a numeral on `NumberChoice` (Firefly Count) is not spoken, so a pre-reader who counts right but cannot read the numeral fails the item. Renderers have no speech route of their own yet.
- Coconut Spill by taps alone moves coconuts into one shell only (drag and keyboard work both ways). The runtime takes Scene hooks (INT-2 added `hitOffset`, `homeLabel`, `demoTakesOut`), so a `tapTarget` hook is not the blocker: which shell a tap fills is an owner decision (the other shell, or the smaller, or alternating), and it changes the hint copy that names the moves.
- The locked pictorial dot is drawn as an empty-looking ring, so Hop On the Log's frogs already on the log look like empty spaces on the dots tier (P3's request). Not changed: the same drawing is legacy Make Ten's pictorial prefill, so a fill changes Tyler's visual baselines; it waits for his regeneration of them.
- The first-launch warm-up logs no attempts, so a kind it played is demonstrated again on the first visit.
- **Left from the wave review (2026-11-04), each with its reason:**
  - Bamboo Bundler ties ten sticks into a bundle automatically, so counting out 14 sticks by ones is graded as unitising, and its bundle diagnoses cannot occur on the boards. A tie the child makes (tap the tie, or drag ten onto it) or a "1 ten and how many ones?" question after the build is a new interaction in the runtime's group-of-ten behaviour; it needs an owner decision on which.
  - On the pad the guide's ask ("What number goes in the box?") never says the numbers; the sentence is spoken only after a miss. Saying it with the ask needs two lines spoken in a row (the player has no chaining; `speakText` stops what is playing), and new pending lines for every spatial item's sentence. Same owner question as `NumberChoice`'s numerals.
  - Jaguar Rocks and Hammock Hollow have no host board: a warm-up there keeps its own place's board and words (a fresh child tapping either first meets Beaker's basket). Their own props wait for their stage paintings (art).
  - Phone trays pack pieces closer than their 56 px hit boxes (stones 23 px apart on Swap Sides and Mystery Stone, sticks 19-22 px on Bamboo Bundler, 20-25 px for bananas and fireflies with Newton's offer docked). axe's WCAG 2.2 `target-size` reports it; the e2e axe run uses 2.1 tags, so no gate fails. The pieces in a tray are interchangeable, so a child can still play. Laying trays of more than 10 pieces in rows changes every board's fit on phones (the legacy seesaw and Tower of Tens trays too), so it is its own change, with `target-size` added to the phone axe run in the same commit.
  - A take-away pan's drop catch is measured from the level pan, so a short upward mouse drag of a stone on a tilted pan lands it back (1 of 6 stones at 160 px on 6 − ? = 1). Since the wave review the beam is held level until Done on these kinds, so this happens only after a wrong Done; the fix is to add the pan's tilt offset to `resolveSnap`'s drop test as INT-2 did for the press.
  - The pad nudge's spoken line starts "what number" in lower case when the box comes first ("Read the number sentence again. what number minus 1 equals 5?"). The audio is the same, and capitalising it would change rendered legacy lines (the copy-stability guard), so only the caption was fixed (its missing full stop).
  - A Five-Finger Fact answered on hands or dots still moves the shared Quick Facts review slot of the same fact (`factKey`, D4). Splitting it needs the tier the item was answered at in the session's `Answered` report.
  - A backup or save from before the reward catalogue (no thank-you stickers) whose eight original skills are all mastered now shows Banana Grove and Seesaw River unstamped and the Jungle unfinished: their places ask for the new skills too, and their stickers were never earned to keep the stamps (contract "What a place asks for, and stamps that stay"). Mastery is intact. Owner call: count only a place's pre-1a skills for such a save, seed its kept stamps from mastery, or let stamps follow mastery.
- **Left from the fix-verify pass (2026-11-05), each with its reason:**
  - A supporting kind still moves the skill's P(known) (held at 0.94 by the range gate), so a skill practised mostly elsewhere is finished at its home by two own answers, one of them in the hardest third, not by every kind of its own: number order can be finished on two forward counts with no count by tens. Weighting a supporting kind's BKT update down would change every place's attempts-to-mastery ratchet, so it waits for an owner decision with the `attempts` log's evidence (assumption 2 below).
  - On the smallest sideways phone (640 x 320) a number pad fills the board's width beside Newton's docked offer, and after a miss Newton's hint button sits beside the guide: the frog, or Newton, stands partly behind the pad's bottom-left key. The keys win the tap (the guide's corner is in layers: bubbles and hint panels z-38 over the keys z-35 over the guide's buttons z-30, `player/GuideCorner.tsx`), so every key, Back and Done can be pressed, and the hint panels stay readable; the guide's buttons are tappable only where no key covers them (at 640 x 320 after a miss, a sliver of Newton's). Moving the corner, or a corner-aware pad layout, is its own change.
  - A stone moved after a wrong Done while the beam still wobbles props it at that point of the swing (`Lever.held` keeps the angle it has); it reads as "propped", not "balanced", and the next Done weighs.
  - Fixed after the pass (2026-11-05): the phone banana drag e2e (`e2e/physics.spec.ts`, "a dragged banana falls into its cell", 667 x 375) failed from `52e72d1` on, because the guide's ask bubble now pops in once the device voice starts its line and, mid-pop, covered the first banana's centre by about a pixel, so the test's raw mouse press landed on the bubble. The test now waits until the banana itself takes a press at its centre (`document.elementFromPoint`) before pressing: a wait, not a looser assertion. 3 of 3 runs green on desktop, iPad and phone. At rest the bubble covers no tap centre (`check:fit`).
- Selection predicts success with `BKT_DEFAULTS` while BKT updates with `bktParamsFor(kind)` (pGuess 1/3 for compare): the selector, the warm-up rule and the logged prediction use a different model from the one that moves P(known).
- The first-of-kind demonstration shows the worked rung's past-tense caption ("Filled 2 spaces ...") over an empty board.
- The grown-ups' reason names a skill by its topic ("make ten"), the chooser by its phrase ("making ten"); the chooser's longer phrases break the reason's 14-word cap, so aligning them needs a new sentence frame.
- The bundle (`npm run budget`, 2026-11-04, after the board screens became one lazy chunk, `shell/boardScreens.ts`): the app entry is 162,859 B gzip of its 191,350 B budget, but all scripts together are 248,404 B of 252,850 B, 4,446 B left. Content, hints, corrections and the stories stay in the entry (the content check and the narration read them), and the lazy split moved bytes out of the entry but cut the total by only 1,509 B. After the wave review's fixes: entry 164,248 B (86%), board chunk 52,676 B, all scripts 250,374 B (99%, **2,476 B left**). After the fix-verify pass (2026-11-05): entry 164,975 B (86%), board chunk 53.8 kB, all scripts 252,150 B (**700 B left**): the pads' compact layouts, the seesaw's blocks and the fit-box hook. This wave added about 25 KB, roughly 1.5 KB a kind, so Wave 1b's 8 kinds cannot land under today's total. **Decision for Tyler before 1b starts** (contract D5): a dated, reasoned re-baseline of `TOTAL_JS_BUDGET` in `scripts/check-bundle-budget.mjs` (the cap exists to keep first load small, and the entry is still 14% under its own budget), or trimming first (per-family renderer chunks; moving hints, corrections and stories out of the entry behind the content check).
- Lighthouse performance (2026-11-04, the agent container, no GPU; since the wave review 0.78-0.81, last bullet). It scored 53 against the 98 recorded on 2026-10-16 (accessibility, best practices and SEO stay 100). It was already 52 at `7f1fed3`, before this wave, and 54 just before the lazy split.
  - The cause is the living painting (`game/environment/LivingPainting.tsx`, 2026-10-17). Its full-screen WebGL2 shader redraws at 30 fps, and without a GPU Chrome renders it in software, so the main thread never idles: total blocking time over 30 s, time to interactive over 40 s. A 5 s CPU profile of the first-launch screen is 80% native work beside the draw calls, and it goes when the loop stops.
  - With reduced motion forced (`--force-prefers-reduced-motion`) the page scores 83-85 (3 runs; 84-86 before the split, whose first and largest contentful paint came about 0.15 s later).
  - The rest of the gap to 98 is the first-launch name screen: its largest paint (3.5 s) waits for the entry and then its own lazy chunk.
  - Not changed at INT-3, because it is a design choice and `e2e/living.spec.ts` checks the painting moves in this same GPU-less Chromium. The options: stop the loop where WebGL reports a major performance caveat (`failIfMajorPerformanceCaveat`), with the living e2e moved to a GPU runner; or draw a still frame after a quiet spell. Either way, measure Lighthouse on a machine with a GPU before reading 53 as a regression.
  - **Fixed at the wave review, without changing GPU devices:** where the WebGL renderer is a CPU rasteriser (`WEBGL_debug_renderer_info` names SwiftShader, llvmpipe, softpipe or Microsoft Basic Render: `isSoftwareRenderer`), the painting draws at a quarter of the resolution and 10 frames a second. It still moves, so `e2e/living.spec.ts` stays green. Three Lighthouse runs here: performance 0.79, 0.81, 0.78; total blocking time 0.30-0.36 s (was over 30 s); accessibility, best practices and SEO 1. What remains is the name screen's largest paint at 3.8 s: about 0.45 s of server time and 3.4 s of render delay, behind the entry chunk's script evaluation (about 1.7 s under Lighthouse's 4x CPU throttle) and the name screen's own lazy chunk. Prefetching that chunk at boot did not move it (measured, not kept); a smaller entry is the lever, the same question as the total script budget.
- `game/pieces/Cane.tsx` is a placeholder; Coconut Countdown has no falling-coconut decor; a pictorial locked dot (Hop On the Log) looks like an empty space.