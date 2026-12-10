# The Math Game Engine Upgrade: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29. Nothing in this spec is built yet. Four math areas are being built in
  parallel right now (§0.1); this spec folds them in instead of duplicating them.
- **Asked for by:** Tyler, *"the math game engine needs to be improved ... the reward engine system needs to
  be implemented meticulously and sagaciously that will want kids to continue playing and repeating
  activities to sharpen their knowledge"* (2026-11-29). His standing rules also apply: every number and
  piece belongs to its environment; every land has its own animals, voices and painted art at the Jungle's
  level of detail; every board gets Blender-rendered, environment-themed art.
- **Scope:** the engine that plays every math area in every math land: the Jungle's 7, the Coral Reef's 4,
  Sky Isles, Sunny Desert, Snowy Mountains, Sunny Savanna and Polar Ice (31 areas). It covers the activity
  catalogue, the board engines, grading, feedback, worked examples, the CPA fade, error analysis, item
  variety, practice modes, theming per place, narration, accessibility, tests and the build plan.
  Starlit Space is out of scope: the space spec decides what it teaches, and §4.7 notes which engines would
  serve it if it keeps math areas.
- **Reads with:**
  - `docs/curriculum/architecture.md`: the 84-kind catalogue (§4), the content model (§5.1), the waves
    (§5.3). This spec keeps its kind ids (`type:variant`) and row numbers (#1 to #92).
  - `docs/product/world-design.md` §3 and §7.3 (an area opens only with 3 or more kinds or variants).
  - `docs/plans/specs/science-engine.md` and `docs/plans/specs/reading-engine.md`: they share the `Answer`
    union, the lifecycle, the scene additions and the attempt fields with this spec. §3.16 agrees with their
    owner tables.
  - `docs/plans/specs/voicepacks.md`: packs, token slots and the render pipeline. §6 says what math needs.
  - `docs/product/piece-art-pipeline.md`: the Blender piece pipeline that draws every board piece.
- **Supersedes:**
  - architecture.md §5.2 (15 new renderer families). This spec builds **9 board engines** that serve all
    91 K-2 kinds plus the Grade 3 extension (§3.3).
  - architecture.md §5.2's last paragraph and CLAUDE.md's description of an always-mounted `DomBackend`:
    production boards mount only `game/Stage.tsx`.
  - architecture.md #5 (Peek Basket with a leaf cover). Quick looks are never hidden or flashed (§2.4, Q7).
  - architecture.md #11 (graded numeral tracing). Tracing is practice only, as in reading (Q10).

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the critique and is **binding**: where it disagrees with a later section it wins, and where it
disagrees with the whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md`) the plan wins. Shared names, owners and
waves come from the plan's contracts C1-C17 and §6. Every figure below was re-read from the merged tree on
2026-11-30: 14 kinds, 11 playable areas, 1,960 items, entry 176,112 B of 191,350 B, total JS 291,803 B of 335,570 B
(the figures in §0-§3.19 that say 7 kinds, 1,130 items or 191,036 B are stale and superseded by these).

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | Theme packs have no consumer; fallback art needs `art.tsx` | W1-GUIDE switches `boardThemeFor`, `numberLineTheme`, `skinFor` and `CONCRETE_NOUN` to `themeFor(place)` (it owns `game/guides.ts` and `game/story.ts` in W1.1, with a test that fails if a place branch is left). `numberLookFor` in `game/padArt.tsx` belongs to the art workstream: a hand-off asks it to read `themeFor(place).numberLook`; until then a legacy adapter maps today's looks. `NumberLook` is one open shared type in `themes/types.ts`. The fallback is `game/rolePlaceholder.tsx` (a generic, role-shaped piece, W1-STAGE), not `PieceArt.svg?: PieceSkin`. `math/themes/jungle.ts` and `reef.ts` move to W1-GUIDE. A land never releases with placeholders (plan D11). | W1-GUIDE, W1-STAGE |
| H2 | Practice modes duplicate the reward spec | Plan D2: the reward spec owns little stars and their growth, the "You remembered" line, the tricky game (Spot the slip becomes its "help your little star" round, gated at mastery 0.95) and the `Why` union (plan C5, including `challenge`, `note`, `contrast`, `practice`). §3.11 keeps only what math supplies: slip item generators, the facts set per land and `challengeItems(skill)`. The Facts Garden is folded into each little star's per-fact view (plan Q14); "Harder, please" is replaced by the tricky badge; the Remember walk is waking napping stars. | W1-REWARD, W5-TRICKY |
| H3 | Facts Garden growth uses `reps` | Moot after H2; the per-fact view shows the reward spec's spaced-success stages (distinct later-day first-try successes from the attempt log), never DSR `reps`. Tests: a miss, a same-sitting repeat and a not-yet-due success never change a stage. | W1-REWARD |
| H4 | Judge items can carry a skill to mastery | Plan D7: mastery needs at least one constructed answer (guess ≤ 0.2) from the hardest third. W1-CONTENT's property test bounds a random answerer below 1% within 200 judge or pick items. | W1-CONTENT |
| H5 | Ownership not disjoint; critical path through science sims | Plan §6. W1-CORE alone owns the shared switch files and the `RENDERER_LOADERS` placeholder lines (so ME-02's `tsc` gate passes); per-land data is split into one file per land in W2 (a "skills ledger" per land file); W1-STAGE lands Stage seams without waiting for science sims; `shell/App.tsx` has one owner per wave; `core/types.ts` changes for Grade 3 belong to that wave's `.0` step. | plan §5-§6 |
| H6 | Wrong budget watched; renderer location escapes the board budget | Renderers stay top-level PascalCase (`manipulatives/Track.tsx`, `Bins.tsx`, `Strip.tsx`, `Balance.tsx`, `Value.tsx`, `Pick.tsx`, `Shapes.tsx`, `Clock.tsx`), so `BOARD_NAMES` finds them; scene builders may live in `scenes/math/`. No chunk is named `index-*` except the entry (theme packs are `math/themes/<land>.ts`, not an index). `warmRenderers` warms only the current land's engines. Per-engine and per-land targets add up inside the total JS budget (plan C17); a re-baseline is plan Q6. | W1-MATH, W1-QA |
| H7 | The slot rule breaks story-problem wording | Plan D16: CGI story asks are recorded as whole lines per item; composition is used for hints, praise and number tokens. §6.1's estimate is recounted by W1-VOICE coverage with story asks as whole lines (more GPU time, plan Q8). The copy lint runs on every line in this spec; the 11-word lines in §1.3 and §3.6 are rewritten to 10 words or fewer. | W1-VOICE, W1-MATH |
| H8 | The playtest plan exports children's logs | Plan D17: analysis runs only in the grown-up area on the family's device; nothing is exported for analysis, and the sentence in §7.6 that read grown-up exports is withdrawn. ME-30's notebook reads simulated learners only. | — |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | Lazy content has no owner; mastery depends on load order | W1-CONTENT owns `content/index.ts`, the lazy land loader and every `CONTENT` consumer; ladders come from the static manifest's `rung` (plan C10), with a test that mastery does not depend on which lands are loaded. |
| M2 | CPA cannot deliver four views | Plan D8: `tierFor` concrete < 0.55, bridge 0.55-0.7, pictorial 0.7-0.85, abstract > 0.85; items are tier-neutral; tested with a simulated learner. |
| M3 | The consequence beat gives the answer away | Until the narrowed rung the beat shows direction and rough size only ("stops short", "goes past", "tips left"), never a countable outline. Payloads: laid units are `setup.placed` with positions; cuts are `setup.placed` cut ids; measure-iterate and fraction-share consequences read those. The property is stated per kind. |
| M4 | Contrast items praise the misconception's answer | A contrast is a pair on one board: both questions side by side, the child answers the one missed; it is `evidence: false`. The missed question returns later for evidence. A bot test: contrast items never raise P(known) for the tagged skill. |
| M5 | Strategy evidence blocks children who know facts | Recall (a direct correct placement) meets the strategy for `count_on`, `doubles_near` and `make_ten`; only the count-all tag withholds evidence. A "knows the facts" bot masters all three. |
| M6 | Widening `Op` mis-grades silently | W1-CORE adds `core/math.ts` `applyOp` with an exhaustive switch, used by the kernel and content validation, before any Grade 3 work. |
| M7 | Shared seams claimed by several specs | One seam table: plan §4.1. `KindCaps` lives in `player/caps.ts` with `retrievalKeys` (plural, reading's name) and `rung` (on `ActivityBase`, read through caps); one place-theme resolver (C9). |
| M8 | Answer and geometry shapes undefined | Plan C2 adds `multiPick {ids}` and `setup.placed[].turn`; W1-STAGE adds polygon geometry with cover and overlap tests and owns both backends. |
| M9 | Visual items have no non-visual path | Quick looks: a screen reader steps through the groups one by one, recorded `evidence: false` for subitize; shape hunts describe each shape by sides and corners; graph and clock reads speak the bars and hands as text. A test: every child-facing control (Yes, No, Fair, Not fair, My turn, Next step, Show me again, Rest, Keep playing, Visit) has an icon, a spoken label and tap-to-hear. "Harder, please" and "Fewer coins?" are removed with H2. |
| M10 | Phone caps not backed by arithmetic | §3.18 gets a per-engine table from the short-screen geometry (board 247 px tall, 56 px pitch): two ten-frames page as one frame at a time on a phone; trays page; `check:fit` enforces it. The seesaw-tray fix is W0-BASE's. |
| M11 | Errands and space math missing | Errand support is in the core (`ActivityBase.errand`, plan C1); math errand generators (`banana_count`, `pearl_tower`, `fin_lengths`) are written by the land's math package, with W2-NAV owning the errand state. Observatory Peak's four areas (rounding, elapsed time, line plots, number patterns) are in W5 behind Q2; "all math areas play" means 35 areas including them. `math/bridges.ts` is dropped: the zones recommender is the one bridge. |
| M12 | Scaffolded attempts leak | Demo and completion attempts are logged `evidence: false` and skipped by Elo, solved sets, DSR, rewards and strategy records (plan C4); fading from completion to full needs a first-try success, not a play count. |
| M13 | Invariant 1 fails on live content | W1-MATH tops up `make_ten` and `ten_frame_build:chain` to 12 items before the invariant is switched on. |
| M14 | Compare problems cannot place the unknown | `bar_model` gains `unknown: "difference" \| "larger" \| "smaller"` for compare and `"whole" \| "part"` for put-together and take-apart; a coverage invariant checks all 11 CGI cells. |

### Low issues

Worked examples demo on item A and the child solves item B with the same structure and different numbers. The token
list adds one thousand, "oh", a.m. and p.m., fraction words and final-form unit words; frames are counted per dressing
place; when a guide's tokens are missing the session prefetches or waits instead of switching to the device voice.
Growth and buds are pure functions of the attempts and `now`, shown only inside the star. Fluency and subitizing
claims are relabelled ("quick looks: structure and counting", "facts: accuracy, spaced") unless Q9 adds the child's
own hide button. Slips are a `slip?: { tag }` field, not a key suffix. Every side fix has an owner: `regionOf` for
Reef items (W1-GUIDE), the CORRECTIONS entries (each engine package through `math/corrections.ts`, spread by
`content/misconceptions.ts`), and the first-solve signal is for grown-up records only, never an earning rule. Godot
is filtered by type, layout and place, not by `variant` (plan D18).

---

## 0. In one paragraph

A child plays math by moving the land's own things: bananas into a basket, fish into a bar, logs into a
bundle, coins onto Yuki's stall. Today 8 activity kinds do this, all with hand-wired boards. This upgrade
grows the catalogue to the 91 K-2 kinds of the curriculum architecture, plus the Grade 3 kinds Savanna and
Polar Ice need, while building only **9 board engines**: Grid, Track, Bins, Strip, Balance, Value, Pick,
Shapes and Clock. A kind is data: a payload type, a variant and an engine. A place is data too: a theme pack
says which pieces, board, number look, nouns and story contexts the place uses, so every engine looks like
the place it is played in. On top of the engines the play gets better in five ways. A **consequence beat**
shows what the child's answer does before any praise or hint. **Worked examples** are played on the board
by the place's guide and fade from demo, to a part-done board, to a full problem. The **CPA fade** adds a
bridge view that links numerals to pictures, and drops a tier when a miss shows a conceptual mix-up. A
miss with a known misconception brings a **contrast item** next, and mastered skills get optional **Spot
the slip** items. **Story contexts** per place, seeded layouts and variant rotation keep repetition from
feeling the same. Children sharpen what they know in **practice modes**, such as a calm Facts Garden whose
plants grow with spaced recall and never wilt. Everything stays inside the non-negotiables: no timers, no
streaks, no chance, process praise, mastery-gated and COPPA-clean.

### 0.1 Work already in flight, folded in

| Area | Work in flight (2026-11-29) | Kinds it adds | How this spec uses it |
|---|---|---|---|
| Octopus Cave | merged on `main` (`3776bc7`) | `number_path` (Inky's pearl path to 120) | becomes the Track engine's folded-rows layout; gains 2 variants (§4.1) |
| Coral Garden | `agent/coral-garden` (committed, not merged) | `bar_model` (6 join and leave problem types), `add_three` | `bar_model` becomes a Bins layout; `add_three` plays on the Grid engine; 3 variants added |
| Jaguar Rocks, Hammock Hollow | `agent/jungle-bonds-looks` (work in progress) | `quick_look` (open arrangements, never flashed), `number_bond` | `quick_look` becomes a Pick variant family; `number_bond` a Bins layout |
| Toucan Treetops | `agent/toucan-treetops` (work in progress) | `pattern_strip` (copy, extend, unit, grow), `sort_bins` (sort, match) | `pattern_strip` is the Strip engine's first kind; `sort_bins` the Bins engine's |

These branches land as they are. Nothing in this spec blocks them. After they merge, ME-01 moves their
answer shapes onto the shared union (§3.5), and the engine packages absorb their scene builders with a
round-trip test proving the grades do not change (§7.1).

---

## 1. Goal and the child's experience

### 1.1 Goal

1. **Every math area plays.** All 31 math areas open, each with at least 3 `type:variant` kinds
   (world-design §7.3). Today 7 play, 4 are in flight and 20 are charted.
2. **The full K-2 catalogue.** The 91 kinds of architecture.md §4, plus 18 Grade 3 kinds for Savanna's three
   upper areas and Polar Ice (§4.7, behind Q2). Target pool: about 6,000 K-2 items (today 1,130).
3. **Few engines.** 9 board engines serve every kind. A new kind is a payload, a generator, a hint builder
   and one catalogue row. A new place is a theme pack and a story bank, never a new `if` branch.
4. **Every piece belongs to its place.** Each place's theme pack names the art for every piece role its
   engines draw, rendered by the Blender piece pipeline.
5. **Better play.** Consequence beats, worked examples on the board, the CPA fade with a bridge view,
   misconception-aware next items, Spot the slip, story contexts, and practice modes.
6. **Sustainable audio.** Math narration is composed from frames and number tokens in each guide's voice, so
   the full math world needs about 5 to 6 hours of audio instead of about 110 (§6.1).

### 1.2 What changes for the child

| Today | After this upgrade |
|---|---|
| Done, then a check mark or a hint. | Done, then the board shows what the answer does (the bar stops short, the seesaw tips, the frog lands on 12 and says "twelve"), then praise or a hint. |
| The worked rung is a list of text steps. | The guide does the steps on the board with a see-through piece, one step per tap, then says "Your turn." |
| A new kind starts cold. | The first item of a new kind is a demo, the next a half-done board, then the full board. |
| Pictorial is dots; abstract is a sentence. | Between them, a bridge view labels each group with its numeral and writes the sentence under the picture. |
| After a miss the next item is whatever the selector picks. | After a recognised mix-up, the next item is its contrast: the same numbers asked the other way. |
| Replaying a finished area cycles its four easiest items. | Replays climb to the area's hardest rungs, rotate variants and offer "Harder, please". |
| Newton gives every hint in every land. | The place's own guide gives hints in its own voice; Newton stays in the Jungle. |
| Practice means more of the same. | A calm Facts Garden per land, a Stretch mode, a Remember walk and free play boards. |

### 1.3 One session, minute by minute: a six-year-old at Coral Garden

Ada is six, in first grade. She has played for two weeks and has mastered adding within 20 and taking away
within 10. The times below are only a story; nothing in the game measures or limits time.

| When | What Ada sees | What she hears | What she does |
|---|---|---|---|
| 0:00 | The World map. The Coral Reef has an orange ring: she was here last. | Newton: "Welcome back, Ada!" (her name lives only on this device) | Taps the Reef. |
| 0:20 | The Reef's painted page: Shelly, Otto, Clementine and Inky on their stages. | Shelly: "Click, clack! Let's look in the pools!" | Taps Clementine's card. |
| 0:40 | The play screen stands on the reef painting. Clementine on her brain coral. Anemone rooms (a bar model) and a tray of clownfish. Nothing can be moved yet. | Clementine, while fish swim in as she names them: "Bloop! Eight red fish play here. Five blue fish play too. How many more red fish?" | Listens. The first touch ends the listening part (§3.6). |
| 1:00 | This is her first "how many more" item, so Clementine shows the move with a see-through fish (the demo; it never counts for or against her). | "Watch: I line up the blue fish under the red ones." | Watches, then taps "My turn". |
| 1:30 | She lines up blue fish under red fish and drops 13 fish into the difference room. | Each fish says "fish" as it lands; the room says "thirteen" when she stops. | Taps Done. |
| 1:40 | **Consequence beat:** the 13 fish push the difference room past the end of the red row; the extra part shows a dotted outline and a ripple pattern. | Clementine: "Thirteen goes past all the red fish." | Looks. |
| 1:50 | The nudge rung, with a pulsing ring (a pattern, never colour alone) around the red fish that have no blue partner. | "Look at the red fish with no blue fish under them." | Takes fish back out (tap a placed fish to send it home) and leaves 3. Done. |
| 2:10 | The fish swim a loop; a check mark and a caption. | "You kept trying! You matched them up and found the extra fish." | Taps "Keep going" (or the beat ends when Clementine finishes). |
| 2:40 | **Contrast item** (her miss was tagged `story.compare-as-total`): the same 8 and 5, asked "How many fish in all?" | The same voice and story frame, with the other question. | Puts 13 in the whole room. Right on the first try. |
| 3:30 | Another "how many more" item, at the pictorial tier: dots in the rooms and a plain bar drawing. | "Eight red dots, five blue dots. How many more red dots?" | Lines them up and leaves 3. Right first try. |
| 5:00 | A **review** item from a skill she mastered last week, three schools of fish, in the **bridge view** (review items always get it): dots for each school, a numeral on each, and "7 + 5 + 3 = ?" written under them. | — | Drags the 3 school next to the 7 school and sees ten. Right first try. Clementine: "You remembered! You made ten first." |
| 6:30 | Two items later, the same skill at the abstract tier (it is above 0.7): "6 + 4 + 5 = ?" on the AbstractPad, its keys drawn as bubbles. | — | Answers 15. |
| 9:00 | After about 12 items, a calm stop offer (counted in items, never in time). | "That was a lot of helping. Rest, keep playing, or visit the Sea Garden?" | Chooses the Sea Garden. |
| 9:20 | **Facts Garden**: a sea-floor garden, a clam number pad, one plant per fact she has met. One plant has a closed bud: that fact is due. | "Seven take away three." | Answers 4. The bud opens. No score, no clock. |
| 10:30 | She misses 13 − 6. The fact's shell picture appears above the pad (the concrete drop). | "Let's count the shells together." | Gets it. The same fact comes back three facts later. Its plant stays the size it was. |
| 12:00 | — | — | Taps Rest. The garden stays as it is. Nothing waits for her, counts down or asks her to come back. |

### 1.4 Three shorter vignettes

**A five-year-old at Jaguar Rocks.** Sage shows a die face of five on a sunny rock and three spot cards
below. The die is never hidden or flashed. Sam, five, taps the card with the same spots arranged as a
ten-frame row. The spots fly to pair up (the consequence), and Sage says "Four and one makes five", naming
the parts Sam's eye can see (conceptual subitizing). If he counts one by one, that is fine: no timer, no
penalty.

**A seven-year-old at Summit Market.** Yuki asks for 45 cents for a cup of cocoa. Mia drags four dimes and
five pennies onto the stall. Every combination that makes 45 cents is right; Yuki says "You found a way to
make 45 cents!" A small "Fewer coins?" card offers a challenge. It is optional practice and never counts
against her.

**A seven-year-old who has finished Kite Ridge.** Every Kite Ridge skill is mastered. His area card shows
"Harder, please". That mode serves Kite Ridge's top rungs at the abstract tier, "another way" items and a
Spot the slip item, where Albert's friend measured from the end of the ruler instead of zero and asks
"Is it right?". Nothing locks, nothing expires, and the normal session stays available.

### 1.5 What a session never does

It never times, counts down, compares children, counts streaks, gives a random prize, says "wrong", "smart"
or "level", hides a piece on a timer, auto-solves a first miss, serves an item from another place's look,
or sends anything off the device.

---

## 2. Research basis

### 2.1 How children learn math, and what each finding changes

| Finding (source) | What it means here |
|---|---|
| Early math follows **learning trajectories**: developmental levels a child moves through in order. The Building Blocks curriculum, built on them, had a significant positive effect in a cluster-randomised trial in 42 schools (Clements, Sarama, Spitler, Lange and Wolfe 2011, *JRME* 42(2); What Works Clearinghouse review: meets standards without reservations). | Every kind declares a **range ladder** whose rungs follow the trajectory (count to 5, then 10, then 20; scattered after lined-up). Mastery needs the hardest third (`mastery/evidence.ts`). Areas map to trajectory levels (§4.1). |
| **Concreteness fading**: start with concrete objects, then fade toward abstract symbols, linking the two on the way (Fyfe, McNeil, Son and Goldstone 2014, *Educational Psychology Review* 26, 9-25). A 2020 analysis in the same journal warns it may not generalise as widely as claimed. | Four views per engine: concrete (the place's things), pictorial (marks), a **bridge** (marks plus numerals plus the sentence) and abstract (the sentence). The fade runs both ways (`player/cpa.ts`). We measure it rather than assume it (§7.6). |
| **Worked examples** help most early in learning, and a **fading** procedure that hands steps over one at a time eases the move to solving alone (Renkl and Atkinson 2003, *Educational Psychologist* 38, 15-22). | The worked rung becomes an on-board demonstration. A new kind starts with a demo, then a part-done board, then a full board (§3.7). |
| **Feedback** is among the strongest influences on learning, but only feedback about the task and how to improve it; praise, rewards and punishment rank lowest (Hattie and Timperley 2007, *Review of Educational Research* 77(1), 81-112). | The **consequence beat** shows the task-level result of the answer before any words, and every hint says what to try next, not how well the child did. |
| Praise for intelligence lowers motivation after setbacks compared with praise for effort, across six studies (Mueller and Dweck 1998, *JPSP* 75(1), 33-52). | Process praise only: praise names what the child did. A copy lint bans ability words (§5.4). |
| **Incorrect examples** next to correct ones: an earlier study helped fourth and fifth graders, but a 342-child study found no main effect, and comparing could overwhelm some children (Durkin and Rittle-Johnson 2012, *Learning and Instruction* 22). | **Spot the slip** exists but is gated: only for skills already above 0.7 P(known), at most 1 item in 8, never right after a miss (§3.9). |
| Children's problem types (join, separate, part-part-whole, compare, each with the unknown in different places: 11 addition and subtraction types) and their strategies (modelling, counting, facts) (Carpenter, Fennema and colleagues, *Children's Mathematics: Cognitively Guided Instruction*, 1999). | The Bins engine's bar and bond layouts cover every type, not only result-unknown. The in-flight Coral Garden covers the 6 join and leave types; this spec adds put-together, take-apart and compare (§4.1). |
| Playing a **linear number board game** for four short sessions closed the number-estimation gap between low-income and middle-income preschoolers; a colour version of the game did not (Siegler and Ramani 2008, *Developmental Science*). Number-line estimates move from logarithmic to linear between kindergarten and grade 2, and linear estimates go with math achievement (Siegler and Booth 2004, *Child Development* 75). | The Track engine: hop stop by stop, saying each number; the pearl path, the lily-pad line and the trail all use one linear model. A "Where does it land?" estimate variant uses a tolerance (#18). |
| **Subitizing**, seeing how many at once, comes in a perceptual form (up to about 4 or 5) and a conceptual form (seeing parts: 4 and 1 make 5) and underpins counting, arithmetic and place value (Clements 1999, *Teaching Children Mathematics* 5). | Quick looks use structured arrangements (dice, ten-frame, fingers, domino) and name the parts. They never flash (no timers); a matching variant checks seeing structure without speed (§2.4). |
| **Retrieval practice** improves long-term retention more than restudy (Roediger and Karpicke 2006, *Psychological Science* 17(3)). Elementary-school children show robust retrieval-practice effects too (Karpicke, Blunt and Smith 2016, *Frontiers in Psychology* 7). | Practice modes are retrieval, not re-showing answers. A first-try success on a review item gets its own beat: "You remembered!" |
| **Spacing**: the best gap between study sessions grows with how long the learning must last (about 20% of the retention interval for a few weeks, about 5% at a year) (Cepeda, Vul, Rohrer, Wixted and Pashler 2008, *Psychological Science* 19(11)). | A mastered skill's review gap grows with each successful review (per-skill stability, §3.12). Today every skill comes back every 4.5 to 5.8 days forever. |
| **Interleaving** different problem types in practice beat blocked practice on a delayed test, 61% versus 38% (d = 0.83), in a cluster-randomised trial of 787 seventh graders (Rohrer, Dedrick, Hartwig and Cheung 2020, *Journal of Educational Psychology* 112(1)). | Sessions mix the place's variants and engines, and contrast items put look-alike problem types side by side. The trial was with older children, so we keep blocks short for new kinds (two successes first, §3.10). |

### 2.2 Why children come back

| Finding (source) | What it means here |
|---|---|
| **Self-determination theory**: motivation and well-being grow when three needs are met: competence, autonomy and relatedness (Ryan and Deci 2000, *American Psychologist* 55(1), 68-78). | Competence: the consequence beat, visible growth in the Facts Garden, "Harder, please". Autonomy: every area open, the child picks the mode and when to stop. Relatedness: each place's guide speaks to the child by name, gives the hints and praises the work. |
| Expected, tangible rewards contingent on doing, finishing or performing a task undermined free-choice intrinsic motivation (d = −0.40, −0.36 and −0.28) across 128 experiments (Deci, Koestner and Ryan 1999, *Psychological Bulletin* 125(6)). | Nothing is announced as payment. The Facts Garden is an **informational record** of what the child remembers, not a prize for answering: it grows only with spaced recall, never with volume, and its copy never says "answer to grow" (§3.11). The reward catalogue stays with the rewards spec; §3.11 lists only the signals the engine gives it. |

### 2.3 What the leading apps do: adopt, adapt, avoid

| App | What it does (checked source) | Adopt | Adapt | Avoid |
|---|---|---|---|---|
| **ST Math** (MIND) | Each puzzle animates the mathematical result of the child's action as feedback; the animation cannot be skipped; timers and avatars were removed because they distracted some children (ST Math help centre, "Formative Feedback"; Education Week 2021). The only randomised trial found a negligible effect (architecture.md §1.1). | The consequence beat. | Tap skips it; reduced motion shows a before-and-after still. | Unskippable animations; restarting a level after misses. |
| **DreamBox** | Tracks each interaction and the strategy used, not only right or wrong, and adapts in real time (DreamBox "Adaptive learning" page). | Strategy tags on attempts for three strategy skills. | The rule is written down and shown to grown-ups (`mastery/evidence.ts`). | An opaque model; reported answer-validation errors (architecture.md §1.1), which our equivalence tests guard against. |
| **Khan Academy Kids** | One Learning Path that serves more basic lessons with scaffolding when a child struggles, rotating subjects; built with Stanford GSE; free (Khan Academy Kids help centre). | Struggle leads to scaffolding, not repetition. | The scaffold is visible on the board (demo, part-done, bridge view). | Auto-repeated instructions without a setting; an endless flow with no stop points. |
| **Duolingo Math** | Short lessons with illustrations; children move clock hands to see times change; sound, haptics and text on correct answers (Duolingo blog; TechRadar review). | Moving clock hands to set a time (the Clock engine). | — | Streaks, gems and leagues. |
| **Endless Numbers** (Originator) | Numbers as characters, equation puzzles, "no high scores, failures, limits or stress" (App Store listing; Common Sense Media). | A no-fail tone and animated groups that show an equation's meaning. | Free play boards per engine carry the no-fail mode; graded items still need a right answer. | Paywalled number packs. |
| **Teach Your Monster to Read** (Usborne Foundation) | The child designs a monster; no in-app purchases or ads (App Store listing). | No ads, no purchases. | Relatedness comes from each place's own animal, not a customised avatar (the rewards spec owns any avatar). | — |
| **Reading Eggs** | Golden Eggs are an in-program currency spent in a shop; monthly limited-edition clothing and furniture (Reading Eggs help centre). | — | — | Currency, shops and limited-time items (they create fear of missing out). |
| **Toca Boca** | Digital toys with "no rules, no levels, and no winning or losing" (Toca Boca magazine; Kidscreen). | Free play boards with no grading or saving (`sandbox/`). | Each engine gets a free play version in each land's look. | — |
| **Tinybop** | Explorer's Library apps are "a working model of the thing we're trying to show", with no rules, levels or points (Joan Ganz Cooney Center podcast; App Store). | Boards as working models: a seesaw that really tips, a bar that really stops short. | — | — |
| **PBS KIDS** (Ready To Learn) | Story-embedded math with familiar characters was associated with gains at home and in a 900-child preschool study; the digital-only arm of that study showed no measurable gains (WestEd reports; Education Week 2013). | Story contexts with the place's characters. | Parent play-together cards (`parent/coplay.ts`) gain one card per engine, because content alone may not be enough. | — |

### 2.4 What the research does not settle

- **Quick looks without flashing.** Subitizing research uses brief exposure, and Wonderlings bans timers. The
  in-flight `quick_look` keeps arrangements in view. A child can still count one by one; that is a valid
  strategy, so quick-look items count as correct or not, with no speed signal. The match variant
  (same count, different arrangement) checks seeing structure without speed.
- **Ages.** The interleaving trial was in grade 7; the worked-example fading work was with older learners;
  the retrieval-practice study in children was in elementary school. We apply them gently to ages 5 to 7 and
  measure from the on-device attempts log (§7.6).
- **Vendor evidence.** Most app evidence is vendor-produced. We adopt mechanisms, not claimed effect sizes.

---

## 3. Architecture

### 3.1 Principles

1. **Few engines, many kinds.** A board engine is a scene builder plus a renderer, configured by data. Kinds
   choose an engine; they never fork one.
2. **Data over branches.** A place's look is a theme pack. Copy is a story bank. Neither adds an `if` to
   `game/guides.ts`, `game/story.ts`, `game/art.tsx`, `game/boards.tsx` or `game/padArt.tsx`.
3. **One grading authority.** `gradeAnswer` decides; it canonicalises and compares with an accepted set.
   Renderers never grade. The grade also carries the **consequence**: what the answer does on the board.
4. **Shared where it should be.** Anything reading or science also needs (answers, lifecycle beats, scene
   additions, guess rates, attempt fields) lives in shared modules with one owner (§3.16). Only math
   knowledge lives in `math/`.
5. **Stay in the zone.** Every item served in a place is dressed by that place's theme, including warm-ups
   for prerequisite skills (§3.14).
6. **The React app is the source build.** Godot keeps its 7 activities (explicit non-parity, §3.18).

### 3.2 Three layers: type, variant, engine

```mermaid
flowchart LR
  T["type (payload + grader)<br/>bar_model, coins, clock ..."] --> V["variant (mechanic)<br/>bar_model:compare, coins:pay ..."]
  V --> K["KindSpec row<br/>math/catalog.ts: skills, standards,<br/>tiers, caps, range ladder, wave"]
  K --> E["engine (scene builder + renderer)<br/>Grid, Track, Bins, Strip, Balance,<br/>Value, Pick, Shapes, Clock"]
  P["place theme pack<br/>math/themes/&lt;land&gt;.ts"] --> E
  S["story bank<br/>math/stories/&lt;land&gt;.ts"] --> E
  E --> ST["game/Stage.tsx<br/>buttons, keyboard, aria-live,<br/>hint ring, consequence layer"]
```

- **Type** is the item's data shape and what the grader reads (`core/types.ts`). Existing types keep their
  names, so saved activity ids and the attempt log stay valid.
- **Variant** is the mechanic within a type. The catalogue key is `${type}:${variant ?? "default"}`
  (architecture.md §5.1). Items without a variant keep their ids.
- **Engine** is how it is played. Several types share one engine: `sort_bins`, `number_bond`, `bar_model`,
  `graph`, `position` and `equal_groups` all play on Bins.

### 3.3 The nine board engines

Counts are approximate: §4.1 is the source of truth. "Absorbs" means the existing or in-flight scene
builder and renderer become thin wrappers over the engine, with their round-trip tests unchanged.

| Engine | The board | Runtime parts it needs | Answer kinds | Kinds served (architecture #) | Absorbs | About |
|---|---|---|---|---|---|---|
| **Grid** | Slots in rows and columns with capacity: ten-frames, double frames, hammock rows, arrays, tile floors, partner rows, tally rows | locked prefill, groups of colour or shape, move between frames, mirrored rows, tap to send home | count, partition, setup | 1-4, 14, 19, 26, 30-33, 36, 37, 40, 48-50, 92; G3 arrays, area, perimeter | `tenFrameScene`, `makeTenScene`, `addThreeScene` (in flight), `TenFrame`, `MakeTen` | 25 |
| **Track** | One path of stops: straight line, vine, kelp stalk, folded rows of ten (pearl path, hundred chart), ruler; plus lengths laid along an axis | axis marker, label slots, free jumps (open line), tolerance, end-to-end unit pieces | position, count, sequence, setup | 7-10, 16-18, 29, 38, 39, 62-65, 68-74; G3 fractions on a line | `numberLineScene`, `numberPathScene`, `NumberLine`, `NumberPath` | 24 |
| **Bins** | Containers: baskets (sort), nests (bond: one whole, two parts), rooms (bar model), columns (graph), zones round a landmark (position), groups (equal groups) | bins with a value, item attributes for defensible sort rules, count pads on bins, stacking order in columns | partition (with counts), count | 25, 34, 35, 45-47, 79-83, 85-87; G3 share and group | `numberBondScene`, `barModelScene`, sort bins (in flight) | 18 |
| **Strip** | An ordered row of slots filled from a tray: pattern strips, ordering, place-value cards, number sentences | ordered slots, token tray; the **AbstractPad** is this engine's numeral-entry mode | sequence, count | 20-24, 35 (sentences), 61; number patterns; the abstract tier of every engine | pattern strip (in flight), `AbstractPad`, `abstractSentence` | 8 |
| **Balance** | Two pans and a beam that tips by comparison | judge mode (Fair or Not fair), an unknown in any slot, object skins with weights | count, pick | 41-44, 67 | `balanceScene`, `BalanceScale` | 5 |
| **Value** | Pieces with values and exchange rules: units, rods and flats; logs and bundles; pearl strings; coins and notes | exchange (10 ones for 1 ten; 1 ten for 10 ones; coins never auto-exchange), trays with live totals in the bridge view | compose, amount | 51-60, 66, 77, 78; coin counting | `baseTenScene`, `BaseTenBlocks` | 15 |
| **Pick** | Cards to choose (one of N, or several), a numeral pad, judge buttons, with a still picture from any engine above | radiogroups, multi-select, the place's number look on keys | pick, count, partition (one bin) | 5, 6, 12, 13, 15, 27, 28, quick looks, clock read, fraction names; G3 times facts | `Counters`, `FactRecall`, `QuickLook` (in flight) | 12 |
| **Shapes** | Free pieces that turn and snap into outlines; pegs and a band; cut lines and shading; a scene to hunt in | turning (a Turn button and the R key; never two fingers), a lattice, peg-to-peg bands, region selection | setup, sequence, partition | 84, 88-91; shape make; G3 unit fractions shaded | new | 8 |
| **Clock** | A dial with geared hands (the hour hand follows the minute hand), a sundial skin, a digital card | dial constraint with 5-minute steps | time | 75, 76; clock match; times of day | new | 4 |

That is about 119 kinds on 9 engines, counting the Grade 3 extension. Trace (#11) uses the reading spec's
`path` constraint and is practice only. Position (#87) is a Bins layout, not a tenth engine.

### 3.4 Content model

#### 3.4.1 `ActivityBase` additions (`core/types.ts`, shared with reading and science)

```ts
export interface ActivityBase {
  // ...existing: id, skills, cpa, promptAudio, misconceptionTags?, place?
  /** Catalogue key part: `${type}:${variant ?? "default"}` (architecture.md §5.1). Reading adds the same field. */
  variant?: string;
  /** Position on the kind's range ladder, 0 = easiest. Replaces inferring the ladder from generator order. */
  rung?: number;
  /** The story context that dresses this item: a bank and an entry in math/stories/<land>.ts. */
  story?: { bank: string; entry: number };
  /** Items played one after another as a run (Spot the slip: judge, then fix). Same field as reading's. */
  run?: { id: string; index: number; of: number };
}
```

#### 3.4.2 Variants and optional fields on existing types

Each line keeps today's payload and adds only optional fields, so every existing item parses unchanged.

| Type | Variants (catalogue #) | Optional fields added |
|---|---|---|
| `ten_frame_build` | `basket` (default, #1), `chain` (#2, = today's `layout: "chain"`), `scatter` (#3), `fill_to` (#4), `join` (#30), `separate` (#31), `double` (#36), `bridge_ten` (#37), `story` (#50) | `start?: number` (locked prefill), `second?: number` (the other addend) |
| `add_three` (in flight) | `make_ten_first` (default, #40), `turnaround` (the ten pair at the two ends, today's `operations.properties` items) | none |
| `number_line_jump` | `jump` (default), `leap` (#29), `count_on_from` (#7), `decades` (#8), `count_back` (#9), `count_on` (#38), `how_far` (#39), `estimate` (#18), `compare` (#62, #63), `open` (#64), `skip` (#65), `length_sum` (#74); G3 `fraction` | `range?: [number, number]`, `labels?: "all" \| "ends" \| "tens"`, `tolerance?: number`, `other?: number`, `denominator?: number` |
| `number_path` | `walk` (default, live), `fill` (#16), `bars` (#17) | `gaps?: number[]` |
| `make_ten` | `fill` (default, #26), `spill` (#32), `hidden` (#33) | `whole?: number` (default 10) |
| `base_ten_compose` | `build` (default, #51), `bundle` (#52), `another_way` (#53), `ten_more_less` (#54), `add_tens` (#55), `add_2d_1d` (#56), `regroup_add` (#57), `unbundle` (#58), `hundreds` (#59), `add_1000` (#60), `add_several` (#66) | `operands?: number[]`, `op?: Op`, `tensExactly?: number` |
| `balance_equation` | `fill` (default, #41), `turnaround` (#42), `true_false` (#43), `any_slot` (#44), `heavier` (#67) | `hole?: { side: "left" \| "right"; at: "whole" \| "a" \| "b" }`, `objects?: [string, string]` |
| `compare_quantity` | `groups` (default, #13), `numerals` (#15), `symbols` (#62 at the abstract tier) | `show?: "groups" \| "numerals"` |
| `fact_recall` | `sum` (default, #27), `within_5` (#28); G3 `times` | none (G3 widens `Op` to `"+" \| "-" \| "×" \| "÷"`) |
| `quick_look` (in flight) | `name` (default), `match` (#6), `parts` | `options?: number[]` |
| `pattern_strip` (in flight) | `copy`, `extend`, `unit`, `grow` (today's `mode`), `translate` (#23), `number` (skip-count strips) | `numbers?: number[]` |
| `sort_bins` (in flight) | `sort`, `match` (today's `mode`), `odd_one_out` (#25), `secret_rule` (#82), `count_bins` (#83), `flat_solid` (#85), `sides_corners` (#86) | `items` move from `TreetopPiece` to theme item ids with attributes (§3.13) |
| `number_bond` (in flight) | `build` (default, #34), `family` (#35) | none |
| `bar_model` (in flight) | `join_leave` (default, the 6 in-flight types, #45), `part_whole` (put together and take apart), `compare` (#46), `two_step` (#47) | `compare?: "more" \| "fewer"` |

#### 3.4.3 New types

```ts
// core/types.ts (new members). Every one also gets a Zod member in content/schema.ts (_typeCheck keeps them equal).
type CoinId = "penny" | "nickel" | "dime" | "quarter" | "dollar";
type GraphQuestion = "most" | "fewest" | "how_many" | "how_many_more" | "total";
type Relation = "above" | "below" | "beside" | "in_front" | "behind" | "next_to" | "between";

export type MathActivityNew =
  | (ActivityBase & { type: "pairs"; variant: "line_up" | "odd_even"; a: number; b?: number })               // #14, #48
  | (ActivityBase & { type: "measure"; variant: "compare" | "order" | "iterate" | "ruler" | "two_units" | "estimate";
      objects: { id: string; length: number; start?: number }[]; unit?: { id: string; length: number };
      ask: "longer" | "shorter" | "order" | "length"; tolerance?: number })                                    // #68-73
  | (ActivityBase & { type: "clock"; variant: "set" | "read" | "match" | "day_part";
      hour: number; minute: number; dayPart?: "morning" | "afternoon" | "evening" | "night" })                // #75, #76
  | (ActivityBase & { type: "coins"; variant: "sort" | "count" | "pay" | "fewest";
      purse: CoinId[]; price?: number /* cents */ })                                                         // #77, #78
  | (ActivityBase & { type: "graph"; variant: "build" | "read" | "line_plot"; style: "picture" | "bar";
      columns: { id: string; count: number }[]; question: GraphQuestion; pair?: [string, string] })          // #79, #80
  | (ActivityBase & { type: "array_grid"; variant: "build" | "rows_columns" | "repeated_add"
      | "equal_groups" | "split" | "area" | "perimeter"; rows: number; cols: number; split?: number })        // #49, #92; G3
  | (ActivityBase & { type: "equal_groups"; variant: "make" | "share" | "group" | "missing";
      groups: number; each: number })                                                                        // G3
  | (ActivityBase & { type: "shape_board"; variant: "hunt" | "puzzle" | "geoboard" | "make" | "prints";
      target: string /* shape or outline id */; pieces?: string[]; scene?: string })                         // #84, #88, #89
  | (ActivityBase & { type: "fraction"; variant: "share" | "judge" | "name" | "more_shares" | "unit" | "build"
      | "compare" | "equivalent" | "whole"; whole: "round" | "rect" | "bar"; parts: number;
      shaded?: number; other?: [number, number] })                                                           // #90, #91; G3
  | (ActivityBase & { type: "position"; variant: "place" | "find"; relation: Relation; landmark: string })     // #87
  | (ActivityBase & { type: "place_cards"; variant: "expand" | "compose"; value: number })                    // #61
  | (ActivityBase & { type: "tally"; variant: "make" | "count"; value: number });                             // #19

export type Activity = /* the 8 live types */ | /* the 6 in-flight types */ | MathActivityNew
  /* | ReadingActivity | ScienceActivity (their specs) */;
```

`core/math.ts` (new, no imports beyond `core/types`) holds the arithmetic every grader, diagnoser, hint
builder and scene shares, the way the in-flight `core/garden.ts` does for Coral Garden: `barKey`,
`tenPair`, `coinValue`, `clockAngle`, `fractionOf`, `arrayTotal`. The in-flight `core/garden.ts` and
`core/treetops.ts` move into it.

#### 3.4.4 The catalogue (`math/catalog.ts`)

```ts
export type EngineId = "grid" | "track" | "bins" | "strip" | "balance" | "value" | "pick" | "shapes" | "clock";
export type Wave = "live" | "w1" | "w2" | "w3" | "w4" | "w5";

export interface KindSpec {
  key: string;                    // "ten_frame_build:scatter"
  no?: number;                    // architecture.md §4 row, when the kind is from that catalogue
  engine: EngineId;
  skills: SkillId[];
  standards: string[];            // "K.CC.5"; ELOF "P-MATH 2" for PreK strands
  tiers: CpaLevel[];              // at least 2, or concreteOnly with a reason
  concreteOnly?: string;
  caps: KindCaps;                 // shared with reading and science (§3.12)
  range: [number, number];        // the numbers this kind may use, checked against every item
  minItems: number;               // architecture.md invariant 8
  home: string;                   // the place id that teaches it
  dressable?: string[];           // other places that may dress it as a warm-up (§3.14)
  wave: Wave;                     // kinds of a later wave are declared but generate nothing yet
}
export const CATALOGUE: readonly KindSpec[];
export function kindOf(a: Activity): KindSpec;   // throws on an item with no catalogue row
```

`math/dispatch.ts` is the one door every shared exhaustive switch calls for a math type, as
`science/dispatch.ts` is for science: `gradeMath`, `diagnoseMath`, `hintsForMath`, `consequenceOfMath`,
`storyForMath`, `praiseForMath`, `sentenceForMath`, `themeForMath`, `strategyOfMath`. Each new type adds one
delegating `case` in `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`,
`content/misconceptions.ts`, `game/guides.ts`, `game/story.ts` and `manipulatives/abstractSentence.ts`, in
the same change that adds the type, so `tsc` never breaks.

### 3.5 Answers, acceptance and the consequence

#### 3.5.1 The shared `Answer` union

The science spec (§3.4) proposes `player/answers.ts` with `pick`, `set`, `partition`, `pairs`, `sequence`
and `setup` beside today's four, plus `canonical()`. Reading adds `practice`. Math adds two members and one
optional field:

```ts
// player/answers.ts (shared; math's additions)
  | { kind: "time"; hour: number; minute: number }          // clock set and read (hour 1-12, minute 0-55 by 5)
  | { kind: "amount"; pieces: Record<string, number> };     // coins and notes by kind: { dime: 4, penny: 5 }
// partition gains: counts?: Record<string, number>        // sort, then count each bin (Toucan Treetops, graphs)
// compose gains:   hundreds?: number                      // flats (Switchback Trail); absent = 0
```

**Migration of in-flight shapes.** The Toucan Treetops branch adds `sequence { value: string[] }` and
`sort { bins: string[][]; counts }` to `player/kernel.ts`. ME-01 renames them to the shared
`sequence { ids }` and `partition { bins, counts }`, with bins keyed by bin id. A golden test grades the
canonical right answer and three wrong answers of every item before and after, and must match exactly.

#### 3.5.2 Grading by acceptance

```ts
// math/accept.ts
export type MathAcceptance =
  | { kind: "value"; value: number; tolerance?: number }              // counts, positions, estimates
  | { kind: "values"; anyOf: number[] }                               // several right numbers
  | { kind: "sequence"; anyOf: string[][] }                           // patterns, orders, place cards
  | { kind: "partition"; rule: "fixed"; binOf: Record<string, string[]>; counts?: Record<string, number> }
  | { kind: "partition"; rule: "own"; attributes: string[] }          // every bin all-alike on one attribute
  | { kind: "amount"; total: number; exactly?: Record<string, number> } // any coins summing to the price
  | { kind: "time"; hour: number; minute: number }
  | { kind: "pick"; anyOf: string[] }
  | { kind: "setup"; check: (s: Setup) => boolean };                  // shape tilings, cuts, geoboard polygons

export function acceptanceFor(a: MathActivity): MathAcceptance;       // computed from the payload, never typed by hand
export function gradeMath(a: MathActivity, answer: Answer): Grade;    // canonicalise, then test acceptance
```

Every acceptance has a property test that feeds every equivalent right answer and a sample of the rest
(§7.2). Examples the tests pin down:

| Kind | Every one of these is right |
|---|---|
| `balance_equation:true_false` | `6 = 5 + 1` and `5 + 1 = 6` are both Fair (the Todo Math failure, architecture.md move 7) |
| `coins:pay` 45¢ | 4 dimes and 5 pennies; 1 quarter and 2 dimes; 9 nickels; 45 pennies when the purse has them |
| `sort_bins:sort` (`rule: "own"`) | sorting by kind, or by shape, or by size, when each bin is all-alike on that attribute |
| `number_line_jump:open` | any jumps that start at the start and end at the target (+10 +10 +3, or +20 +3) |
| `shape_board:puzzle` | any arrangement that covers the outline with no overlap, in any order and turn |
| `fraction:share` (halves of a square) | a straight cut down the middle, or a diagonal cut |
| `array_grid:build` "3 rows of 4" | exactly 3 rows of 4 (rows are asked for); "an array of 12" accepts 3 × 4, 4 × 3, 2 × 6, 6 × 2 |
| `measure:estimate` | any landing within the item's tolerance (at least one tick, about 10% of the range) |

#### 3.5.3 `Grade` additions

```ts
// player/kernel.ts (Grade, shared fields from the sibling specs plus math's)
export interface Grade {
  correct: boolean;
  misconceptionTag?: string;
  revealed?: true; rule?: string;                         // science
  facts?: { key: string; ok: boolean }[]; evidence?: boolean; // reading (evidence: false = practice, BKT does not move)
  /** Math: which accepted form matched ("swapped", "quarter-dime-dime"), so praise can say "another way". */
  form?: string;
  /** Math: what the answer does on the board, for the consequence beat (§3.6). */
  consequence?: Consequence;
}
```

#### 3.5.4 The consequence

```ts
// math/consequence.ts: pure; computed by the grader, animated by the engine, never decides correctness
export type Consequence =
  | { kind: "fits" }                                        // exactly right: pieces settle into place
  | { kind: "short"; by: number }                           // the bar or frame stops short of the whole
  | { kind: "over"; by: number }                            // the basket overflows; extra pieces bounce out
  | { kind: "landed"; at: number }                          // the marker's stop says its number
  | { kind: "tips"; toward: "left" | "right" | "level" }    // the seesaw
  | { kind: "unequal"; bigger: string }                     // shares: whose piece is bigger
  | { kind: "gaps"; gaps: number; overlaps: number }        // units laid along a length
  | { kind: "reads"; text: string };                        // the board reads the answer back: "You made 3:15"
export function consequenceOf(a: MathActivity, answer: Answer): Consequence;
```

A property test checks that `consequenceOf` is total over every variant and answer kind, and that it is
`fits` exactly when the grade is correct.

### 3.6 Feedback beats

One item, from the child's side:

1. **Listen first** (the science spec's SC-02 owns this phase). The ask plays, with story pieces arriving
   as their words are said. The first touch, or the ask's last word, makes the board live. Tapping the guide
   replays the ask at any time.
2. **Play.** Pieces say their noun or number when picked up (science SC-07's `onPieceVoice`). The aria-live
   region reports placements in words.
3. **Done.** An untouched Done gets a hint, never a graded miss (exists).
4. **Consequence.** The engine animates `grade.consequence` in at most about 1.2 seconds and the guide says
   one line about it ("Thirteen goes past all the red fish."). A tap skips the animation. Under reduced
   motion or calm mode it is a before-and-after still with the same line. The board is not interactive
   during the beat; that pause is the length of a sentence and never limits what the child may do.
5. **Then** the existing paths: celebrating (process praise, chime, held beat; keyboard users press
   "Keep going") or hinting (the ladder `nudge → strategy → narrowed → worked`; the first miss is never
   worked).

**Lifecycle change** (requested from SC-02, or done by ME-04 if SC-02 has not started): `celebrating` and
`hinting` gain `beat: "consequence" | "main"`, entered as `consequence` when the grade carries one, and a
new event `CONSEQUENCE_DONE` moves to `main`. The reducer stays pure; `useActivityMachine` holds the beat
until the line ends or the child taps.

**"You remembered!"** When the session served the item as a review (`why: "review"`, §3.12) and the first
try is right, the praise leads with "You remembered!" before the process praise. It is the same every time:
informational, never a prize.

### 3.7 Worked examples and their fading

**The worked rung on the board.** `ResolvedHint.workedExample` gains `moves`:

```ts
// content/hintLibrary.ts (type change only; builders live in math/<engine>.hints.ts)
export interface DemoMove {
  say: string;                    // the guide's line for this step (spoken and captioned)
  entityId?: string; toSnapId?: string;   // a see-through piece carried from here to there
  show?: HintHighlight;           // or only a ring
}
workedExample?: { steps: string[]; moves?: DemoMove[] };
```

The guide plays one move per step on the live board, through the existing `demonstrating` channel. "Next
step" and "Show me again" are buttons; nothing advances on a timer. After the last step the board resets
to the item's start and the guide says "Your turn." The item can no longer be a first-try success, as
today.

**Fading across a new kind** (`math/scaffold.ts`):

| The child's history with this `type:variant` | Scaffold | Counts as evidence? |
|---|---|---|
| Never played | `demo`: the guide plays the moves of a worked example first, then the child does the same item | no (`evidence: false`) |
| Played once or twice, not yet right first try | `completion`: part of the solution is placed and locked (8 + 5 with 2 already moved across) | no |
| Right first try once, or played three times | `full` | yes |

Each engine exposes `completionPrefill(activity)`. The scaffold is chosen at serve time from the attempts
log and recorded on the attempt (`scaffold`), so evidence and range checks only read full items.

### 3.8 The CPA fade

`CpaLevel` stays `concrete | pictorial | abstract`. The **bridge** is an overlay on the pictorial tier, not a
fourth level, so `player/cpa.ts` and every existing renderer keep their contract.

| Engine | Concrete (the place's things) | Pictorial (plain marks) | Bridge (pictorial plus) | Abstract |
|---|---|---|---|---|
| Grid | bananas, coconuts, fish, nests | dots in frames | a numeral on each group; the sentence under the frame | AbstractPad: `8 + 5 = ?` |
| Track | lily pads, clams, pearls, trail stones | plain ticks with numerals | each jump labelled (+3) | `8 + ? = 13` |
| Bins | baskets, nests, anemone rooms, cloud columns | circles and dots | a numeral on each bin; the bond or bar with numbers | the sentence, or the bond with numerals only |
| Strip | feathers, berries, flowers | shapes | letters under the shapes (A B A B) | letters only, or numbers for number patterns |
| Balance | log seesaw, clam seesaw, stones | marks | marks with the equation under them | the equation, Fair or Not fair |
| Value | bamboo and nuts, logs, snowballs, coins | sticks, dots, squares; coin circles | "3 tens 4 ones", "45¢" under the tray | numerals and expanded form |
| Pick | the place's picture above the cards | dots above | dots with the equation | the equation only |
| Shapes | flatbread, cactus arms, sandstone tiles | outlines | outlines with attribute words ("4 sides") | the attribute words or the fraction name |
| Clock | the sundial and the cloud clock | a plain face | the face with the digital time under it | the digital time and its words |

Rules:

- **Progress** as today: one step more abstract above `CPA_PROGRESS_MASTERY` (0.7).
- **Bridge** shows on the pictorial tier while the skill's P(known) is between 0.55 and 0.7, and always on
  the pictorial tier of a review item.
- **Drop on a concept miss.** A misconception whose `CORRECTIONS[tag].cpaHint` is `drop-to-concrete` drops
  one tier on that miss. Today `cpaHint` is authored but never read. `effectiveLevel` gains `missTags`.
- **Drop on request.** "Show me with ..." takes its noun from the theme pack ("Show me with the pearls"),
  replacing the Jungle-only `CONCRETE_NOUN` table.
- **Concrete-only kinds** declare it with a reason (Position, #87: the relation words are the abstraction).

### 3.9 Error analysis and misconception-aware next items

**Diagnosis.** Each engine's `diagnose` maps a wrong answer to one tag. `PRODUCIBLE_TAGS` moves from
`Activity['type']` keys to `type:variant` keys (architecture.md §5.1.5). The build-time closure test
(declared tags ⊇ producible tags, every tag has a correction) then covers every variant. About 60 new tags
(§4.5).

**Contrast items** (`math/next.ts`):

```ts
export interface ContrastRule {
  tag: string;                                                  // "story.compare-as-total"
  /** A candidate that differs from the missed item in the feature the mix-up confuses, and little else. */
  isContrast(missed: MathActivity, candidate: MathActivity): boolean;
}
export function contrastFor(missed: Activity, tag: string, pool: readonly Activity[]): Activity[];
```

| Tag | The contrast item |
|---|---|
| `story.compare-as-total` | the same two numbers asked "how many in all" |
| `story.keyword-add` ("left" read as add) | the same story with the other unknown |
| `numberline.counted-start` | a hop item that starts on a stop other than 0 or 1 |
| `baseten.tens-ones-swapped` | the reversed number (34 after 43) |
| `pv.ten-as-one` (moved one stop for +10) | a +1 item from the same start, then a +10 |
| `equality.operator-on-equals` | a Fair item with the sum on the left (`8 = 5 + 3`) |
| `money.bigger-coin-bigger-value` | a sort with a dime next to a nickel |
| `time.hands-swapped` | an hour-only item, then a half-hour item at the same hour |

Session rules: after a tagged miss, the next new item is a contrast candidate if one has predicted success
of at least 0.6. At most 2 contrast items per tag per session, and at most a third of a session's items.
Contrast items are ordinary items, recorded with `why: "contrast"`.

**Spot the slip** (`math/slip.ts`). A variant suffix `:spot` on eligible kinds: a friend of the land (a
background animal, never the guide) shows a finished board with one common slip from the kind's tags, and
asks "Is it right? Can you help?" The child taps Yes or No (a judge step, guess rate 1/2), then fixes it
(the normal grader). Rules: only when the skill's P(known) is at least 0.7; at most 1 item in 8; never
right after a miss; never on a first encounter of the kind. Copy never calls the friend silly and never uses
"wrong" (it is a banned child word).

**For grown-ups.** `math/records.ts` exports `errorSummary(attempts)`: the most frequent tag per skill over
the last 20 attempts, with its correction's plain words. The rewards and records spec draws it in the
Progress report. Nothing is shown to the child.

### 3.10 Variety, so repetition never feels the same

1. **Story contexts per place** (`math/stories/<land>.ts`). Each place has a bank of things (with
   singular, plural and art), actions (join, separate, compare, share) and frames with number slots. The
   generator crosses numbers, unknown position and context, so "8 and 5" can be clownfish at Coral Garden,
   balloons at Balloon Port or logs at Pine Hollow. A copy lint checks every frame (§5.4).
2. **Seeded looks.** `seed = hash(item.id)` picks the scatter positions, which context entry, which
   background animal and the guide's pose. The same item always looks the same; different items look
   different. Seeds affect looks only, never grading or rewards.
3. **Variant rotation.** The selector adds a soft cost for the same variant twice in a row and the same
   engine three in a row, but only after two first-try successes on the current variant (architecture.md
   §6 risk "variety hurts practice").
4. **Range ladders past mastery.** Stretch practice ranks unsolved items first, then higher rungs, then the
   least recently seen, then variants not seen lately. It never falls back to the first item of the pool
   (today's probe cycled four "count to 3" items forever).
5. **Representation rotation.** Replays of a mastered skill move up the CPA tiers (exists) and include
   "another way" items (`base_ten_compose:another_way`, `coins:pay` with a different purse).

### 3.11 Practice modes for sharpening

All four are optional, untimed and open from the land page and from the end-of-session offer.

| Mode | What it is | Items | Evidence |
|---|---|---|---|
| **Facts Garden** (one per land with facts: Lily Garden in the Jungle, Sea Garden at the Reef, Snow Garden in the Mountains, Times Garden in the Savanna) | A calm garden and the land's number pad. One plant per fact the child has met. A plant's size is its fact's spaced-recall count (`reps` in `mastery/facts.ts`, capped at 5 stages). A due fact shows a closed bud that opens when recalled. | Due facts first (DSR), then new facts from skills at 0.5 P(known) or more, mixed operations. A miss shows the fact's picture, and the fact returns three facts later. | yes (retrieval) |
| **Harder, please** | On a mastered area's card. | The area's top rungs at the abstract tier, "another way" items, and Spot the slip. | yes |
| **Remember walk** | "Visit friends" inside one land. | Spaced reviews of that land's mastered skills only, most-forgotten first. | yes |
| **Free play** | Each engine in each land's look, never graded, never saved (`sandbox/`). | Open boards: build any number, hop anywhere, pay any amount, set any time. | no |

**Garden rules.** Growth is deterministic and never goes down. Plants never wilt, starve or wait for the
child. A plant grows only after a spaced success, so many answers in one sitting do not grow it. The
garden is finite (one plant per fact in the land's set) and ends in a calm "Your garden has every fact"
line. Copy describes ("Your garden shows the facts you know"), never offers ("Answer to grow!"). The
growth function sits under `rewards/noVariableRatio.test.ts`'s checks (no chance, no clock).

**Signals for the rewards spec** (read-only, from `math/records.ts`): `masteredSkills`, `remembered` (a
first-try review), `keptGoing` (solved after a hint, cumulative), `gardenStage(factKey)`, and the first
time each kind is solved. The rewards spec decides what, if anything, they earn.

### 3.12 Mastery, evidence and scheduling

| Change | Where | Why |
|---|---|---|
| **Guess rate from the answer space** (`KindCaps.guess`): pick of N gives 1/N, judge gives 1/2, pad and built boards give 0.1 | `player/guess.ts` (shared, SC-01), `shell/session.ts` `bktParamsFor` | Today only `compare_quantity` is special; a Fair or Not fair item would be over-credited at 0.1. |
| **Retrieval keys** (`KindCaps.retrievalKey`): `fact_recall`, Facts Garden items and coin values use the DSR fact scheduler | `shell/session.ts` (replaces `type === "fact_recall"`) | Spaced recall for every fact-like item. |
| **Strategy evidence**: `fluency.count_on`, `fluency.doubles_near` and `fluency.make_ten` (on `bridge_ten`) gain evidence only with the efficient strategy tag; correctness always updates the content skill | `math/strategy.ts` (tags from the scene's pickup and drop events), `mastery/evidence.ts` | DreamBox-style strategy sensitivity, with the rule written down. The child never hears that a strategy was "wrong". |
| **Per-skill stability**: a mastered skill's half-life starts at 14 days and grows by the DSR growth rule with each spaced, successful review; it never shrinks below 14 days | `mastery/stability.ts` (new, derived from the attempts trace on load, no schema change), `mastery/retention.ts` (half-life argument) | Cepeda et al. 2008: the best gap grows. |
| **Why an item was served**: `current()` returns `{ item, why: "new" \| "review" \| "stretch" \| "contrast" \| "warmup" \| "practice" }` | `shell/session.ts` | Drives "You remembered!" and lets tests check the mix. |
| **Submit carries more**: `{ correct, tag?, hints, cpa, strategy?, scaffold, why }`; scaffolded items do not move BKT | `shell/session.ts`, `core/types.ts` `Attempt` optional fields (one change with science's `step`, `cpa`, `hints`, `tag`, `kind`) | Contrast items, strategy evidence and the grown-up error summary need it. All fields are enums or small numbers: no recordings, no text. |
| **Stretch ranking** (§3.10 item 4) | `shell/session.ts` `pickStretch` | Repetition that climbs. |

### 3.13 Theme packs: every piece belongs to its place

```ts
// math/themes/types.ts
export type PieceRole =
  | "counter" | "counter.locked" | "cell" | "stop" | "marker" | "label" | "bin" | "item" | "slot" | "token"
  | "pan" | "weight" | "object" | "one" | "ten" | "hundred" | "coin.penny" | "coin.nickel" | "coin.dime"
  | "coin.quarter" | "note.dollar" | "card" | "key" | "tile" | "peg" | "band" | "share" | "unit"
  | "face" | "hand.hour" | "hand.minute";

export interface PieceArt { sprite?: string; state?: string; svg?: PieceSkin }  // a Blender sprite id when rendered; the SVG skin until then

export interface MathPlaceTheme {
  place: string;                                  // "coral_garden"; the Jungle uses its region ids
  land: string;
  hintVoice: CastId;                              // the place's guide; Newton in the Jungle (Q1)
  calmer: CastId; milestone: CastId;              // Zen and Journey in the Jungle; the place's guide elsewhere (Q1)
  numberLook: NumberLook;                         // lily | clam | bubble | pearl | cloud | stone | snow | seed | ice
  boards: Partial<Record<EngineId, { frame: string; backdrop?: string }>>;
  pieces: Partial<Record<PieceRole, PieceArt>>;
  items?: Record<string, { art: PieceArt; attrs: Record<string, string>; one: string; many: string }>; // sortables
  nouns: Partial<Record<PieceRole, { one: string; many: string }>>; // what the guide calls each piece
  concreteNoun: string;                           // "Show me with the pearls"
  stories: string;                                // the place's bank in math/stories
  helper?: CastId;                                // Spot the slip's friend (a background animal, never the guide)
  cues: { fits: string; tip: string; hop: string; drop: string };   // mixer cue names (audio-music-sfx spec)
}

// math/themes/index.ts
export function themeFor(a: Activity): MathPlaceTheme;  // by a.place, else the Jungle region; never undefined
```

- **The legacy adapter.** `math/themes/jungle.ts` and `reef.ts` start as exact copies of today's branch
  values (`boardThemeFor`, `numberLineTheme`, `numberLookFor`, `skinFor`, `CONCRETE_NOUN`), so the first
  change is behaviour-neutral (screenshot baselines unchanged).
- **The art files are not edited here.** `game/art.tsx`, `game/boards.tsx` and `game/padArt.tsx` belong to
  the Blender art workstream. That workstream switches them from sprite-id branches to `themeFor(...)`
  lookups in its own change; this spec publishes the roles and the asset manifest
  (`math/themes/assets.json`) it renders against.
- **In-flight per-area files** (`game/gardenArt.tsx`, `gardenStory.ts`, `gardenSprites.ts`,
  `rocksArt.tsx`, `hammockArt.tsx`, `areaStory.ts`, `bondSnapArt.tsx`, `areaSprites.tsx`, the treetops art)
  fold into their land's theme pack and story bank after they merge.
- **Side fixes.** `regionOf` stops returning a Jungle region for Reef items (the play screen's
  `data-region` is wrong outside the Jungle today), and Newton, Zen and Journey appear outside the Jungle
  only if Q1 says so.
- **Completeness test.** For every item, every piece role its engine's scene uses has art in its place's
  theme (a sprite or a declared SVG fallback), and every item name has a noun (§7.1).

### 3.14 Staying in the zone, and leading to the next one

- **Pools by place.** A place's session serves only items whose `place` (or Jungle region) is that place.
  Today a session scopes by skill overlap, so once two places share a skill an item could arrive in another
  land's look. The world spec owns the session scope; this spec supplies the data.
- **Warm-ups dressed in the place.** When a place's skills are not ready, the on-ramp (architecture.md §3.3)
  serves warm-up items for the nearest prerequisite skills. `math/warmups.ts` exports
  `warmUpsFor(place)`: prerequisite kinds whose engine the place's theme can draw, generated in the place's
  look and story bank (Tower Cliffs counts bamboo nuts on a ten-frame). Warm-ups are recorded with
  `why: "warmup"` and update the prerequisite's BKT as usual.
- **Leading to other zones.** `math/bridges.ts` exports, per place, the places that teach the next skills
  in the skill graph and whether a signpost joins them. The world spec turns that into footprints on a
  signpost or the guide's invitation. The math engine itself never moves the child to another place.

### 3.15 Modules and files

New folders keep the repository's flat layout (at most two levels).

| Folder or file | Holds | Depends on |
|---|---|---|
| `core/math.ts` | The shared arithmetic of math payloads (absorbs in-flight `core/garden.ts` and `core/treetops.ts`). | core |
| `math/` | Pure math knowledge, no React: `catalog.ts`, `dispatch.ts`, `accept.ts`, `consequence.ts`, `scaffold.ts`, `next.ts`, `slip.ts`, `strategy.ts`, `records.ts`, `warmups.ts`, `bridges.ts`, `copy.ts`, `lines.ts`, and one logic file per engine (`grid.ts`, `track.ts`, `bins.ts`, `strip.ts`, `balance.ts`, `value.ts`, `pick.ts`, `shapes.ts`, `clock.ts`: grade, diagnose, consequence, sentence and strategy for that engine's kinds) plus `<engine>.hints.ts`. | core, player (types) |
| `math/themes/` | `types.ts`, `index.ts`, `assets.json`, and one pack per land: `jungle.ts`, `reef.ts`, `sky.ts`, `desert.ts`, `mountains.ts`, `savanna.ts`, `polar.ts`. | math, game (types only) |
| `math/stories/` | `types.ts`, `index.ts`, and one bank per land. | math |
| `content/math/` | One generator file per land (`jungle.ts`, `reef.ts`, ...) and `slips.ts`; each exports `items(): Activity[]` with explicit rungs. `index.ts` assembles them. | content, math |
| `scenes/math/` | One scene builder per engine: `gridScene.ts`, `trackScene.ts`, `binsScene.ts`, `stripScene.ts`, `balanceScene.ts`, `valueScene.ts`, `pickScene.ts`, `shapeScene.ts`, `clockScene.ts`, each `(activity, tier, ctx) → Scene` with a pure `deriveAnswer` and `completionPrefill`. | interaction, math |
| `manipulatives/math/` | One renderer per engine (`Grid.tsx`, `Track.tsx`, ...), each a lazy chunk. | player, scenes, game |
| `practice/` | `practice.ts` (pure pickers), `garden.ts` (deterministic growth), `FactsGarden.tsx`, `PracticeView.tsx`. | mastery, math, player, game |
| `sandbox/mathBoards.ts` | Free play board configs per engine and land. | sandbox, scenes |

The old files (`scenes/tenFrameScene.ts`, `manipulatives/TenFrame.tsx` and so on) become one-line re-exports
of the engine versions, so imports elsewhere keep working; knip flags them for removal one release later.

### 3.16 Seams shared with sibling specs

This table agrees with reading §3.10 and science §3.12.

| Seam | Files | Owner | Math needs |
|---|---|---|---|
| Widened `Answer`, `canonical()`, extra `Grade` fields, guess rates | `player/answers.ts`, `player/kernel.ts`, `player/guess.ts` | **One engine-core package.** ME-01 here and SC-01 in science are the same package: whichever starts first builds the union of all three specs' needs; the other adopts it. | `time`, `amount`, `partition.counts`, `compose.hundreds`, `Grade.form`, `Grade.consequence`; the in-flight migrations |
| Exhaustive switches over `Activity["type"]` | `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `game/guides.ts`, `game/story.ts`, `manipulatives/abstractSentence.ts` | Each subject, one delegating case per type, in the change that adds its types (ME-02 for math) | the math cases call `math/dispatch.ts` |
| Lifecycle phases, listen first, place guide as hint voice | `player/lifecycle.ts`, `player/useActivityMachine.ts`, `player/ActivityPlayer.tsx` | science SC-02 | the consequence beat (§3.6), `why: "review"` praise, scaffold and bridge props, the theme's concrete noun |
| Stage overlays, pieces that speak | `game/Stage.tsx` | science SC-07 | a `consequence` layer, demo-move playback and a Turn control (ME-04, landed after or with SC-07) |
| Scene additions | `interaction/scene.ts`, `interaction/snap.ts` | reading RD2 for cards, tiles, tags, slot order and value, the `path` constraint and the `tap` event | ME-03 adds `turn`, `length`, a `dial` constraint, `selectable` and exchange rules, as a second additive change |
| `KindCaps` | `player/guess.ts` or `math/catalog.ts` | engine core | guess, retrievalKey, tiers, listenFirst for every math kind |
| Attempt fields | `core/types.ts` | one change across specs | `strategy`, `scaffold`, `why` beside science's `step`, `cpa`, `hints`, `tag`, `kind` |
| Session pool by place, cross-zone suggestions | `shell/session.ts`, world screens | the world spec | `warmUpsFor`, `bridges`, `contrastFor`, stretch ranking, `why` (ME-17 lands the math parts in `shell/session.ts`, one owner at a time with SC-10) |
| Narration packs, token slots, compose | `audio/lines.ts`, `audio/packs/*`, `scripts/narration/*` | voicepacks (VP1, VP11) | a `num` and `op` token class in each guide's own voice (§6) |
| Sound cues | the mixer's files | audio-music-sfx spec | the cue names in each theme pack |
| Rewards, records views | `rewards/*`, the Progress report | the rewards spec | the read-only signals of §3.11 |
| Piece and board art | `game/art.tsx`, `game/boards.tsx`, `game/padArt.tsx`, `scripts/blender/**`, `public/sprites/pieces/**` | the Blender art workstream | the roles and `math/themes/assets.json` (§4.6) |

### 3.17 What stays subject-agnostic

| Generic (shared files) | Math-only (`math/`, `scenes/math/`, `manipulatives/math/`, `content/math/`, `practice/`) |
|---|---|
| Answer shapes, acceptance-style grading entry, `Grade.form` and `consequence` (any subject may fill them) | Arithmetic, accepted forms, consequences, diagnosis, contrast rules, slips |
| The consequence beat in the lifecycle | Engine scenes and renderers |
| Scaffold fading (`demo`, `completion`, `full`) as a session concept | Each engine's completion prefill and demo moves |
| Stretch ranking, `why`, per-skill stability, guess rates | Strategy tags for the three strategy skills |
| Theme resolution by `place` | Math theme packs and story banks |
| The bridge overlay as a pictorial-tier flag | What each math engine draws in it |

### 3.18 Platforms

| Platform | What math needs | Notes |
|---|---|---|
| Web browser | Each engine is its own lazy chunk (as every board is since `1fa9e47`). A land's content and art load when the child enters it. | The app entry is at 191,036 of 191,350 bytes gzip on the Coral Garden branch: no engine code, catalogue rows or content may join the entry (§3.19). |
| Installed desktop PWA | Keyboard-first: every engine's key map in §5.1. At 1440x900 the board draws at full scale. | Mouse and touchpad as pointers; no hover-only actions. |
| Phone (Capacitor and browsers), 667x375 sideways | The short-screen two-column layout (`SHORT_SCREEN_QUERY`). Per-engine caps: Grid at most 20 cells plus a tray of 10; Track at most 21 stops in view (the pearl path pages by rows); Bins at most 4 bins and 10 items; Shapes at most 8 tiles; the clock face at least 240 px. Trays page with an arrow when their pieces would sit closer than 56 px (this also fixes the known seesaw-tray gap). | Turning a tile is a button or a key, never a two-finger twist. No haptics plugin (science Q3). |
| Tablet (iPad 1180x820, Android) | Bigger trays; touch, Apple Pencil and stylus act as pointers. | Fire HD 8 memory budget (voicepacks §4.3). |
| Godot desktop build | **Explicit non-parity.** Godot keeps its 7 activities. `scripts/godot-data.ts` exports only items whose type is one of Godot's 7, with no `place` and no `variant`, and its parity test checks that filter. | Godot's web export has no screen reader; the React app is the accessible build. |

### 3.19 Performance and loading

- **Content per land.** About 6,000 K-2 items cannot all be generated and validated at module load. Land
  generators load with the land (`content/math/<land>.ts` by dynamic import); the Jungle and core load at
  start. `validateContent` runs in full in tests and at build time; at run time only the Zod schema check
  runs. Gate: generating and checking one land under 50 ms on the throttled profile.
- **Budgets.** Each engine chunk is checked by `scripts/check-bundle-budget.mjs`. Piece art per land is
  budgeted (Q11).

---

## 4. Content

### 4.1 The 31 areas: kinds, skills and themes

Legend: **live** plays today; **flight** is being built in parallel (§0.1); **W1 to W5** are this spec's
waves (§8.1). Each area lists at least 3 `type:variant` kinds. Skills marked NEW are from architecture.md
§2.2 and move into `SKILL_DAG` with their area. Standard codes for PreK strands use ELOF (check numbering
before external use, architecture.md §6).

#### Wonderlings Jungle (PreK to Grade 1)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Banana Grove (Beaker, "Ooh!") | `ten_frame_build:basket` (#1 live), `:chain` (#2 live), `:scatter` (#3), `compare_quantity:groups` (#13 live), `number_line_jump:count_on_from` (#7), `:decades` (#8), `:count_back` (#9), `number_path:fill` as banana-leaf stepping stones (#10) | count, cardinality, compare (K.CC.4-6); count_sequence NEW (K.CC.1-2); numerals_20 NEW (K.CC.3) | baskets on a wooden platform; bananas; fireflies that fly into a frame row as counted; a vine with knots; coconuts that drop | Grid, Track, Pick | live + W1 |
| Jaguar Rocks (Sage, "One quick look!") | `quick_look:name` (flight), `:match` (#6), `:parts`, `ten_frame_build:fill_to` (#4), `compare_quantity:numerals` (#15) | subitize (ELOF P-MATH 2); one_more_less NEW (K.CC.4c); compare_numerals NEW (K.CC.7) | spot cards and dice dots on stone tablets; a sunny flat rock; jaguar-rosette counters | Pick, Grid | flight + W1 |
| Toucan Treetops (Palette, "What comes next?") | `pattern_strip:copy`, `:extend`, `:unit`, `:grow` (flight; #20-22, #24), `:translate` (#23), `sort_bins:sort`, `:match` (flight; #81), `:odd_one_out` (#25), `:secret_rule` (#82), `:count_bins` (#83) | match (K.CC.4a), repeat, extend_create (ELOF P-MATH 8), growing, sort_classify (K.MD.3) | feathers, berries, flowers, leaves and mangoes (each a different shape as well as colour); nests and baskets on branches | Strip, Bins | flight + W2 |
| Hammock Hollow (Zen, "Slowly, one at a time.") | `number_bond:build` (flight, #34), `:family` (#35), `ten_frame_build:join` (#30), `:separate` (#31), `:story` (#50), `make_ten:spill` (#32), `:hidden` (#33), `fact_recall:within_5` (#28) | join_separate_10 (K.OA.1), story_problems_10 (K.OA.2), number_bonds_10 (K.OA.3), within_5 (K.OA.5) | coconuts that drop into the hammock and roll out; frogs hopping on and off a log; a leaf that covers some coconuts (lifted by tap, never by timer) | Bins, Grid, Pick | flight + W1 |
| Lily Pond (Rhythm, "Plip, plop!") | `make_ten:fill` (#26 live), `fact_recall:sum` (#27 live), `number_line_jump:leap` (#29 live), `:count_on` (#38), `ten_frame_build:double` (#36), `:bridge_ten` (#37); the Lily Garden (Facts Garden) | make_ten (K.OA.4), add_within_20 (1.OA.6); count_on NEW (1.OA.5); doubles_near NEW (1.OA.6) | lily pads in rows of five; coconuts; the pond's reflection for doubles; lily-pad number keys | Grid, Track, Pick | live + W1 |
| Tower Cliffs (Atlas, "Hmm-hmm.") | `base_ten_compose:build` (#51 live), `:bundle` (#52), `:another_way` (#53), `number_line_jump:compare` 0-100 (#62) | teen (K.NBT.1), two_digit (1.NBT.2); compare_two_digit NEW (1.NBT.3) | bamboo bundles of ten and nuts on a cliff ledge; a tie that bundles ten; a vine to 100 | Value, Track | live + W1 |
| Seesaw River (Pixel, "Blink, blink!") | `balance_equation:fill` (#41 live), `:true_false` (#43), `:any_slot` (#44), `:heavier` (#67) | equality.relation (1.OA.7); unknown_position NEW (1.OA.8); measurement.attributes NEW (K.MD.1-2) | the log seesaw; river stones; jungle objects for heavier and lighter (a coconut, a feather, a rock) | Balance | live + W1 |

#### Coral Reef (Grade 1)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Shell Beach (Shelly, "Click, clack!") | the live tide line, clam seesaw and clam pad; `ten_frame_build:separate` as a tide-pool frame (#31), `make_ten:hidden` as shells under sand (#33) | take_away_10 (1.OA.1, 1.OA.6), part_whole (1.OA.4) | clams on a sandbar; tide pools shaped like ten-frames; waves that carry shells away | Track, Balance, Pick, Grid | live + W1 |
| Kelp Forest (Otto, "Splish!") | the live kelp line, clam seesaw and bubble pad; `number_line_jump:how_far` (#39); `bar_model:part_whole` as an otter raft | missing_addend (1.OA.4), within_20 (1.OA.6) | bubbles along a kelp stalk; otters floating in a raft; the Sea Garden (Facts Garden) | Track, Balance, Pick, Bins | live + W1 |
| Coral Garden (Clementine, "Bloop!") | `bar_model:join_leave` (flight, #45), `add_three:make_ten_first` (flight, #40), `add_three:turnaround`, `bar_model:part_whole`, `:compare` (#46), `balance_equation:turnaround` (#42) | story_problems_20 (1.OA.1), add_three (1.OA.2), properties (1.OA.3) | anemone rooms; schools of clownfish, blue tang and puffers (one shape per school); coral ten-frames; numbers in bubbles, the unknown in an open clam | Bins, Grid, Balance | flight + W1 |
| Octopus Cave (Inky, "Wiggle, wiggle!") | `number_path:walk` (live), `:fill` (#16), `base_ten_compose:add_tens` as pearl strings (#55) | count_120 (1.NBT.1), ten_more_less (1.NBT.5); subtract_tens NEW (1.NBT.6) | the glowing pearl path in rows of ten; strings of ten pearls; loose pearls | Track, Value | live + W1 |

#### Sky Isles (Grades 1 and 2)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Cloud Meadow (Bluebell, "Tweet, tweet!") | `graph:build` picture and bar (#79), `graph:read` (how many more), `graph:line_plot` (#80) | picture_graph (1.MD.4), bar_graph (2.MD.10); line_plot_whole NEW (2.MD.9) | cloud columns that stack puffs; birds, kites and raindrops to sort; bars as ribbons with a pattern per column | Bins (+ Track axis) | W3 |
| Kite Ridge (Albert, "Whoosh!") | `measure:compare` (#68), `:order` (#69), `:iterate` (#70), `:ruler` (#71), `:two_units` (#72), `:estimate` (#73) | compare_length (1.MD.1), length_units (1.MD.2), ruler (2.MD.1); two_units NEW (2.MD.2); estimate NEW (2.MD.3) | kite tails and wings; feather units laid end to end; a kite-string ruler with knots (numerals are live text) | Track (lengths) | W3 |
| Balloon Port (Hummy, "Hmmmmm!") | `number_line_jump:skip` (#65), `:length_sum` (#74), `pattern_strip:number`, `tally:make` and `tally:count` as rope knots in fives (#19, on Grid) | length_problems (2.MD.5-6), fives_tens (2.NBT.2); skip_count.hundreds NEW (2.NBT.2) | balloons tied in fives and tens; ropes in lengths; a balloon basket deck | Track, Strip, Grid | W3 |
| Sundial Peak (Gus, "Honk!") | `clock:set` (#75), `:read` (#76), `:match`, `:day_part` (a.m. and p.m. by the sun's place) | hour_half (1.MD.3), five_minutes (2.MD.7) | the cloud clock; the sundial's shadow; a sun that moves to match the time | Clock (+ Bins for day parts) | W3 |

#### Sunny Desert (Kindergarten to Grade 2)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Oasis (Cammie, "Hrrumph!") | `shape_board:hunt` (#84), `sort_bins:flat_solid` (#85), `shape_board:prints` (a solid to its print in the sand), `position:place` (#87) | shapes_2d (K.G.2, K.G.4), shapes_3d (K.G.3); position NEW (K.G.1) | palm fronds, water jars, dates and rocks as shapes; sand blocks, balls and cans as solids; a palm-root island | Shapes, Bins, Pick | W4 |
| Cactus Garden (Rosie, "Beep, beep!") | `sort_bins:sides_corners` (#86), `shape_board:geoboard` (#89), `shape_board:hunt` for four-sided shapes, `sort_bins:odd_one_out` with shapes | attributes (1.G.1), quadrilaterals (2.G.1) | shapes made of cactus arms; pegs as round stones; a desert-vine band | Bins, Shapes | W4 |
| Dune Ridge (Finn, "Yip!") | `shape_board:puzzle` (#88), `shape_board:make` (two shapes make a new one), `array_grid:rows_columns` (#92) | compose (K.G.5-6, 1.G.2), rows_columns (2.G.2) | sandstone tiles that turn and fit; a tent floor in rows and columns | Shapes, Grid | W4 |
| Sunset Tent (Tilly, "Slow and steady.") | `fraction:share` (#90), `:judge` (#91), `:name`, `:more_shares` | halves_quarters (1.G.3), thirds (2.G.3) | flatbread and melons on a rug; a ribbon that marks a cut (no knives) | Shapes, Pick | W4 |

#### Snowy Mountains (Grades 1 and 2)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Switchback Trail (Gracie, "Maa!") | `base_ten_compose:hundreds` (#59), `place_cards:expand` (#61), `number_line_jump:compare` 0-1000 (#63), `base_ten_compose:ten_more_less` with flats | hundreds (2.NBT.1), compare_three_digit (2.NBT.4), mental_ten_hundred (2.NBT.8); expanded_form NEW (2.NBT.3) | trail stones (ones), stone rows (tens), flat slabs (hundreds); wooden trail signs as place cards | Value, Strip, Track | W3 |
| Pine Hollow (Marty, "Wheep!") | `base_ten_compose:add_tens` (#55), `:add_2d_1d` (#56), `:regroup_add` (#57), `:add_several` (#66), `number_line_jump:open` (#64) | add_100 (1.NBT.4), add_100_regroup (2.NBT.5); add_several NEW (2.NBT.6) | logs; bundles of ten logs (ten loose logs snap into a new bundle); a log pile of a hundred | Value, Track | W3 |
| Snow Lodge (Luna, "Prrr.") | `base_ten_compose:unbundle` (#58), `:add_1000` (#60), `number_line_jump:open` subtracting | subtract_100 (2.NBT.5), add_subtract_1000 (2.NBT.7) | snowballs; trays of ten; crates of a hundred; some roll away; the Snow Garden (Facts Garden) | Value, Track | W3 |
| Summit Market (Yuki, "Mmmrr.") | `coins:sort` (#77), `:count`, `:pay` (#78), `:fewest` (practice only), `bar_model:two_step` (#47) | coins, amounts (2.MD.8), two_step (2.OA.1) | coins drawn by size and edge (values as live text from the bridge tier); a dollar note; cocoa cups and mittens; the stall tray | Value, Bins | W3 |

#### Sunny Savanna (Grade 2; Grade 3 behind Q2)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Acacia Shade (Mo, "Peep!") | `pairs:odd_even` (#48), `array_grid:build` (#49), `:repeated_add`, `pairs:line_up` in rows of two | odd_even (2.OA.3), arrays (2.OA.4) | weaver-bird nests in rows and columns; meerkats pairing up | Grid | W4 |
| Waterhole (Gigi, "Hmm-mmm.") | `equal_groups:make`, `array_grid:equal_groups`, `number_line_jump:skip` as equal jumps, `fact_recall:times` (×2, ×5, ×10); the Times Garden | equal_groups (3.OA.1), facts_2_5_10 (3.OA.7) | zebras drinking in equal groups; stepping stones across the water | Bins, Grid, Track, Pick | W5 |
| Termite Towers (Ziggy, "Neigh!") | `equal_groups:share`, `:group`, `:missing`, `fact_recall:times` (×3, ×4, ×6) | share_group (3.OA.2), missing_factor (3.OA.6), facts_3_4_6 (3.OA.7) | seeds shared among friends; mound blocks in equal stacks | Bins, Pick | W5 |
| Baobab Bridge (Leo, "Rrroar!") | `array_grid:split` (break a fact into easy facts), `fact_recall:times` (×7, ×8, ×9), `pick` "which two easy facts" | distributive (3.OA.5), facts_7_8_9, fluency_100 (3.OA.7) | bridge planks in arrays that split | Grid, Pick | W5 |

#### Polar Ice (Grade 3, behind Q2)

| Area (guide, sound) | Kinds: variants (#) | Skills (standards) | Board and pieces | Engines | Wave |
|---|---|---|---|---|---|
| Igloo Village (Frost, "Yip, yip!") | `array_grid:area` (tile), `:area` (rows times columns), `:perimeter` | area.tile (3.MD.5-6), area.multiply (3.MD.7), area.perimeter (3.MD.8) | igloo floors tiled with ice squares; snow-fence posts round the edge | Grid | W5 |
| Puffin Cliffs (Poppy, "Purr-uh!") | `fraction:unit`, `:build` (unit parts laid along a bar, the Track's end-to-end units), `:name` | fractions.unit, fractions.build (3.NF.1) | fish bars cut into equal parts | Shapes, Track, Pick | W5 |
| Aurora Pond (Bo, "Hruff!") | `number_line_jump:fraction`, `fraction:compare`, `fraction:build` on the line | fractions.number_line (3.NF.2), fractions.compare (3.NF.3d) | ice floes spaced along a line from 0 to 1 | Track, Shapes | W5 |
| Whale Bay (Bella, "Wheee-oo!") | `fraction:equivalent`, `:whole`, `number_line_jump:fraction` past 1 | fractions.equivalent (3.NF.3a-b), fractions.whole_numbers (3.NF.3c) | ice bars in halves, quarters and eighths that line up | Shapes, Track | W5 |

Grade 3 standard codes are from memory; check them against the published CCSS before they are quoted.

### 4.2 Skills to add

Each skill moves from `story/skills.ts` (or is added, if NEW) into `SKILL_DAG` when its area opens, with
`domain`, `grade`, `standards` and `topic` metadata (architecture.md §2.3). `story.test.ts` keeps one home
per skill and no prerequisite from a later land.

| Area | NEW skill ids (architecture.md §2.2) |
|---|---|
| Banana Grove | `number_sense.count_sequence`, `number_sense.numerals_20` |
| Jaguar Rocks | `number_sense.one_more_less`, `number_sense.compare_numerals` |
| Lily Pond | `fluency.count_on`, `fluency.doubles_near` |
| Tower Cliffs | `place_value.compare_two_digit` |
| Seesaw River | `equality.unknown_position`, `measurement.attributes` |
| Octopus Cave | `base_ten.subtract_tens` |
| Cloud Meadow | `data.line_plot_whole` |
| Kite Ridge | `measurement.two_units`, `measurement.estimate` |
| Balloon Port | `skip_count.hundreds` |
| Oasis | `geometry.position` |
| Switchback Trail | `place_value.expanded_form` |
| Pine Hollow | `base_ten.add_several` |

The new edges on live skills from architecture.md §2.3 item 4 land with the first area that needs them
(for example `fluency.add_within_20` gains `fluency.count_on` with Lily Pond's W1 kinds).

### 4.3 Story context banks

Each place's bank (`math/stories/<land>.ts`) has at least 6 things, 4 join actions, 4 separate actions,
2 compare frames and 2 share frames where its kinds need them. Frames keep number slots at the end of a
sentence or standing alone (the voicepacks slot rule, §6.1).

| Place | Things | A join frame | A separate frame |
|---|---|---|---|
| Coral Garden | clownfish, blue tang, puffers, sea stars | "{a} fish play here. More swim over: {b}." | "{a} fish play here. Some swim off: {b}." |
| Balloon Port | red balloons, blue balloons, ropes | "Hummy ties on more balloons: {b}." | "Some balloons float away: {b}." |
| Pine Hollow | logs, pine cones, cabin planks | "Marty carries more logs: {b}." | "Marty burns some logs: {b}." |
| Hammock Hollow | coconuts, frogs, leaves | "More coconuts drop in: {b}." | "Some coconuts roll out: {b}." |
| Summit Market | cocoa, mittens, scarves | "Yuki sells one more cup." | "A friend buys some mittens: {b}." |

### 4.4 Items per kind and range ladders

| Engine | Ladder example | Items per kind | Kinds | About |
|---|---|---|---|---|
| Grid | 1-5 lined up, 1-5 scattered, 6-10, 11-20; frames 1 then 2 | 40-120 | 25 | 1,900 |
| Track | 0-10, 0-20, 0-100, 0-120, 0-1000; steps 1, 2, 5, 10, 100 | 40-120 | 24 | 1,800 |
| Bins | sums to 10, then 20; two bins then three; picture then bar | 30-80 | 18 | 900 |
| Strip | AB, AAB, ABB, ABC; counting patterns by 2, 5, 10 | 24-60 | 8 | 300 |
| Balance | one-step, then the unknown anywhere, then minus | 40-80 | 5 | 300 |
| Value | teens, two-digit, regrouping, hundreds; coins to 25¢, to 100¢ | 40-120 | 15 | 1,000 |
| Pick | quick looks 1-5, then 6-10; facts by family | 24-300 | 12 | 900 |
| Shapes | prototype shapes, then turned and skinny ones; 2 then 4 then 3 shares | 24-60 | 8 | 300 |
| Clock | hour, half hour, five minutes | 24-144 | 4 | 300 |

About 7,700 items in all, about 6,400 of them K-2. The schema floor is 24 per kind (12 where the range is
small, architecture.md §4).

### 4.5 Misconception tags added

About 60, each with a correction (speech, caption, icon, `cpaHint`) and a hint-ladder builder. They are the
tags in architecture.md §4's "Diagnoses" column, grouped by engine. Examples beyond those already live:

| Engine | Tags |
|---|---|
| Grid | `count.double-counted`, `count.skipped`, `count.no-cardinal`, `count.recounted-all` (strategy), `doubles.not-used` (strategy), `bridge.no-fill` (strategy), `array.row-column-swap` |
| Track | `count.restarted-at-one`, `numberline.wrong-direction`, `skip.lost-place`, `skip.decade-crossing`, `estimate.log-compression`, `measure.unaligned-ends`, `measure.gaps-overlaps`, `ruler.start-at-one`, `ruler.counted-ticks` |
| Bins | `story.keyword-add`, `story.compare-as-total`, `story.stopped-after-first-step`, `bond.part-as-whole`, `bond.parts-exceed-whole`, `graph.reads-tallest-as-answer`, `sort.rule-switch`, `position.left-right-swap` |
| Strip | `pattern.position-copy`, `pattern.no-unit`, `pattern.last-item-repeat`, `pattern.repeat-not-grow`, `pv.digit-face-value` |
| Balance | `equality.operator-on-equals`, `equality.answer-next`, `measure.bigger-is-heavier` |
| Value | `pv.ten-not-unit`, `pv.no-regroup`, `pv.smaller-from-larger`, `pv.zero-placeholder`, `pv.digit-concatenate`, `money.bigger-coin-bigger-value`, `money.count-coins-not-value` |
| Pick | `subitize.arrangement-bound`, `compare.digit-shape`, `fact.added-not-subtracted` |
| Shapes | `shape.orientation`, `shape.prototype`, `shape.non-defining-attribute`, `fraction.unequal-parts-halves`, `fraction.more-parts-bigger` |
| Clock | `time.hands-swapped`, `time.hour-hand-ahead`, `time.minute-as-hour` |

### 4.6 Blender-rendered assets per land

Model files are `scripts/blender/models/<land>.py`, one per land, owned by the art workstream (the reef's
exists, and `jungle.py` is being written). Ids are unique across families (the pipeline refuses a clash).
The ids already rendered keep their names: Jungle `banana`, `coconut`, `bamboo`, `nut`, `lilypad`, `stone`;
Reef `shell`, `clam`, `bubble`, `fish-round`, `fish-long`, `fish-puffer`, `pearl`, `pearl-gold`. New ids take
a land prefix (`sky-cloud-puff`) so two lands never fight over a word like "tile". Each state is a separate
still (`lit`, `locked`). No numerals or words in any image: numbers are live text over the art. Shape, not
colour alone, tells pieces apart. The pictorial tier keeps plain marks.

| Land | Assets the engines need (states) |
|---|---|
| Jungle | rendered: `banana`, `coconut`, `bamboo`, `nut`, `lilypad`, `stone`; new: `jungle-basket`, `jungle-firefly` (lit), `jungle-frog-token`, `jungle-tie`, `jungle-seesaw`, `jungle-feather`, `jungle-berry`, `jungle-flower`, `jungle-leaf`, `jungle-mango`, `jungle-nest`, `jungle-spot-card`, `jungle-dice-tablet`, `jungle-hammock-slot`, `jungle-leaf-cover`, `jungle-object-rock` |
| Reef | rendered: `shell`, `clam`, `bubble`, `fish-round`, `fish-long`, `fish-puffer`, `pearl`, `pearl-gold`; new: `reef-anemone-room`, `reef-pearl-string`, `reef-tide-pool-cell`, `reef-otter-token` |
| Sky | `sky-cloud-puff`, `sky-cloud-column`, `sky-bird`, `sky-kite`, `sky-raindrop`, `sky-ribbon-bar` (patterns), `sky-kite-tail`, `sky-feather-unit`, `sky-ruler-string`, `sky-balloon`, `sky-rope`, `sky-cloud-clock-face`, `sky-hand-hour`, `sky-hand-minute`, `sky-sun-marker`, `sky-sundial` |
| Desert | `desert-tile-triangle`, `-square`, `-rectangle`, `-hexagon`, `-trapezoid`, `-rhombus`, `desert-solid-cube`, `-sphere`, `-cylinder`, `-cone`, `desert-print`, `desert-peg-stone`, `desert-vine-band`, `desert-flatbread` (cut states), `desert-melon`, `desert-ribbon-cut`, `desert-rug-cell` |
| Mountains | `mountains-trail-stone`, `mountains-stone-row`, `mountains-slab`, `mountains-trail-sign`, `mountains-log`, `mountains-log-bundle`, `mountains-log-pile`, `mountains-snowball`, `mountains-snow-tray`, `mountains-snow-crate`, `mountains-coin-penny`, `-nickel`, `-dime`, `-quarter`, `mountains-note-dollar`, `mountains-cocoa`, `mountains-mitten`, `mountains-stall-tray` |
| Savanna | `savanna-weaver-nest`, `savanna-meerkat-token`, `savanna-zebra-token`, `savanna-seed`, `savanna-mound-block`, `savanna-plank` |
| Polar | `polar-ice-square`, `polar-fence-post`, `polar-fish-bar` (part states), `polar-ice-floe`, `polar-ice-bar` |

Each engine package fixes each piece's box from its scene constants times the Stage's `MAX_SCALE` of 2
(piece-art-pipeline "Sizes and densities"). About 150 assets with about 1.5 states each at about 5 KB is
about 1.1 MB, close to today's 1.5 MB folder budget once science and reading add theirs (Q11). Until a
sprite is rendered, the theme pack's declared SVG fallback draws the piece; the completeness test (§7.1)
lists every fallback so none is forgotten.

### 4.7 The Grade 3 extension, and Starlit Space

Savanna's Waterhole, Termite Towers and Baobab Bridge and all four Polar Ice areas teach Grade 3, which
architecture.md §2.1 puts outside v1. Tyler asked for every math land to play, so this spec designs them
(the W5 rows above) and asks Q2. Their engine needs are small: `Op` widens to `×` and `÷`; `equal_groups`
and `fraction` are new payloads on Bins, Grid, Track and Shapes; the fraction bar build is the Track's
end-to-end units with a unit of 1/b.

If the space spec keeps math areas in Starlit Space, the engines already cover them: rounding is a Track
variant (which ten is nearer), elapsed time is Clock plus a Track timeline, line plots are `graph:line_plot`
and number patterns are `pattern_strip:number`.

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility per engine

Every piece is a real button on `game/Stage.tsx` with a hit of at least 56 CSS px, reachable by tap-to-place,
drag and keyboard. Each engine adds only the keys below. Physical number keys work wherever a pad shows;
there is never an on-screen keyboard.

| Engine | Keyboard | Screen reader |
|---|---|---|
| Grid | Tab to the tray; Space picks up; arrows aim among cells; Space drops; Backspace sends a placed piece home | Placements announced in words ("banana in the basket, row 1"); "how many" items announce each piece without a running total, so the count is still the child's |
| Track | Arrows move one stop; Page Up and Page Down move a row of ten on folded paths; Home and End; Space sets the marker | Each stop is named by its number; lengths are announced as "longer than" or "shorter than" only after Done |
| Bins | Pick an item; arrows choose a bin; Space drops; each bin's count field takes number keys | Bins are named by their label and icon, never by colour |
| Strip | Pick a token; arrows choose a slot; Space drops | Slots are "first", "second"; patterns are read as piece names |
| Balance | As Grid; judge items are two buttons, Fair and Not fair | The beam's state is announced after Done: "left side lower" |
| Value | As Grid, plus a Trade button on a full group of ten | Totals are announced only at the bridge tier and above |
| Pick | Arrows within a radiogroup; Space selects; Done | Cards are named by what they show ("dice card", "ten-frame card"); quick-look cards are not named by their count |
| Shapes | Pick a tile; arrows move one lattice cell; R or the Turn button turns it; geoboard: arrows move between pegs, Space hooks the band | Tiles are named by shape; "hunt" items name each shape in the scene only after the child chooses it |
| Clock | Focus a hand; arrows move the minute hand 5 minutes or the hour hand 1 hour (the other hand follows) | The time is read back after Done ("You made 3:15") |

Colour is never alone: graph columns and bins carry an icon and a pattern; fraction shading is hatched;
the hint ring is a dashed, pulsing outline. Numerals use Atkinson Hyperlegible (distinct 1, l, 0, O). Calm
mode drops particles and consequence motion; reduced motion shows before-and-after stills. Every prompt has
a caption and an icon, so math is fully playable on mute.

**Assessment-aware naming.** A piece's accessible name never gives away the number the item asks for. The
completeness test checks that no entity name or live-region message contains the answer numeral for "how
many", "which is more" or quick-look items before Done.

### 5.2 The CPA policy for math

Every kind generates at least two tiers or declares `concreteOnly` with a reason. The fade follows §3.8:
concrete, then pictorial, then the bridge overlay, then abstract; a concept miss or "Show me with ..."
drops back. The first item of a new kind is always concrete (the demo scaffold).

### 5.3 Equivalence and fairness

Every grader accepts every correct form (§3.5.2), and every accepted form has a property test. A judge item
(Fair or Not fair) is scored with a guess rate of 1/2, so it cannot carry a skill to mastery on its own.

### 5.4 The non-negotiables, one by one

| Rule | How this design keeps it | The test that enforces it |
|---|---|---|
| No timers | No countdowns or time limits anywhere. The consequence beat is skippable by tap. Demos advance by button. Quick looks are never hidden or flashed. Nothing expires. | Zod rejects `timeLimit`, `countdown`, `expires`, `seconds` and `ms` fields on any item; `gradeMath` is a pure function of (activity, answer); a lint bans "hurry", "fast", "faster", "quickly" and "beat the clock" in child copy ("quick look", the topic's name, is allowed). |
| No punitive streaks | Nothing counts consecutive answers or days. "You remembered!" is per item. | `rewards/noVariableRatio.test.ts` extended to `practice/` and `math/records.ts`. |
| No leaderboards or comparison | No other child exists in the app. | — (no code path) |
| No loot or variable ratio | Seeds change looks only. Garden growth is deterministic and never decreases. | The same file's chance and clock bans extended to `practice/garden.ts` and `math/scaffold.ts`; a property test that growth is monotone. |
| Process praise | Praise names the work: "You lined them up and found the extra fish." | `math/copy.test.ts`: praise templates contain an action phrase; `BANNED_CHILD_WORDS` (level, quest, score, points, streak, smart, clever, wrong) never appear. |
| CPA per concept | Every engine draws four views; the fade runs both ways. | Catalogue invariant: at least 2 tiers per kind; scene tests at every tier. |
| Mastery-gated, never coverage-gated | Every area stays open (`ALL_AREAS_OPEN`); practice and stretch are optional; mastery needs range evidence from full items only. | Session simulation: a fresh profile can play every area; scaffolded items never move BKT. |
| COPPA-clean | Attempts gain enum fields only. Strategy is a tag from pickup and drop events, never a recording. Nothing leaves the device. | `e2e/privacy.spec.ts` (zero third-party requests) per land; a schema test that `Attempt` holds no strings beyond ids and enum tags. |
| Voice-first | Every ask, hint, consequence line and garden line is spoken and re-hearable by tapping the guide; pieces say their noun or number. | `math/lines.test.ts`: every caption a child can see has a spoken line. |
| Accessibility-first | §5.1. | axe on every engine at every phase (§7.4); hit-size and naming tests (§7.1). |

---

## 6. Audio and narration

### 6.1 Composed math lines

Today the Jungle and Reef say 9,845 lines for 1,130 items, about 8.7 per item, at about 6 seconds each.
At that density the 7,700 items of §4.4 would need about 67,000 lines, about 110 hours of audio and about
1.6 GB as WebM (voicepacks §1 measures 14.4 MB per hour). That cannot ship.

Math needs no phoneme clips and no Sound Voice: every number and math word is said by the guide who asks.
Math therefore **composes** lines from two parts, both rendered offline by the existing pipeline in each
guide's own cartoon voice:

- **Frames**: the guide's words per variant and tier ("Fill the basket to"), with number slots.
- **Number tokens**: the numbers 0 to 120 in two forms per guide, `cont` (a list intonation, for numbers
  inside an equation) and `final` (a falling intonation, for a number that ends a sentence); the hundreds 100
  to 900 in `cont`; operator and relation words (plus, minus, take away, makes, is the same as, times,
  shared into); unit words (cents, dollars, o'clock, half past, quarter past, quarter to, minutes,
  centimetres, inches).

`{num:13}` in copy picks the `final` form at the end of a sentence and `cont` inside an equation.
`{eq:8+5=13}` expands to `[8 cont][plus][5 cont][makes][13 final]` with short pauses. 345 is
`[three hundred cont][45 final]`. A slot always ends a sentence or stands alone (the voicepacks slot rule),
so the guide's recorded frame keeps its natural tune.

**Estimate** (32 voices: 31 math guides plus Newton):

| Class | Count | Typical length | Audio |
|---|---|---|---|
| Frames (about 95 K-2 variants × 1.5 voices × 22 frames) | about 3,100 | 3 s | 2.6 h |
| Story frames (about 40 per place × 31) | about 1,240 | 3 s | 1.0 h |
| Corrections (about 80 tags × 2.5 voices) | about 200 | 3 s | 0.2 h |
| Garden and practice lines | about 210 | 2.5 s | 0.1 h |
| Number and word tokens (about 275 per voice × 32) | about 8,800 | 0.6 s | 1.5 h |
| **Total** | **about 13,500** | | **about 5.4 h, about 80 MB WebM** |

This is an estimate from the measured 115.5 ms of audio per character and today's line lengths; ME-30's
notebook recomputes it from `math/lines.ts` as content lands. Existing Jungle and Reef lines keep playing as
they are until a re-render moves them to frames (no rush: they work).

**Asks stay whole where it matters most.** The first ask of each variant at each tier is a whole sentence per
guide when its numbers are fixed by the variant (Q3). Composition is used for item-specific numbers,
hints, worked steps, consequences and practice.

### 6.2 What `math/lines.ts` enumerates

`mathNarrationLines()` lists every frame and token any math item, hint, consequence or practice screen can
say, with its speaker and where it is heard (voicepacks `heard`: `land:<land>@<skill>`), so `audio/lines.ts`
adds one source line (VP1) and the packs put math lines in each land's pack. Line kinds: `ask`, `praise`,
`hint`, `correction`, `story`, `consequence`, `demo`, `practice`, plus the token classes `num` and `op`.
New `emotion.json` kinds for `consequence` (calm, curious) and `demo` (calm, clear) are a request to VP2.

### 6.3 Voices

- Every guide speaks its own place's asks, praise, hints, consequences and worked steps (Q1), in its own
  LibriTTS-R reader with its `energy` and `pace` tone, through `toon.py` at the baked-in 70% speed.
- Number tokens go through the same pass. A listening gate (ME-20) checks 20 composed lines per voice for
  joins that sound broken before a voice's tokens ship. If a voice fails, its items use whole lines.
- Numbers may fall back to the on-device voice while a land's pack loads, because device voices say numbers
  correctly. The fallback stays on-device only.

### 6.4 Non-speech cues

Each theme pack names four cues: `fits` (pieces settle), `tip` (the seesaw), `hop` (a marker moves a stop),
`drop` (a piece lands). The audio-music-sfx spec owns the sounds and the effect bus. Every cue has a visible
counterpart, so nothing depends on sound.

### 6.5 Render order and pending lines

Lines for a land are rendered on Tyler's GPU machine when the land's content lands, through voicepacks'
per-pack pending rule (VP4). Math tokens for a new guide render first, because every later frame for that
guide depends on them.

---

## 7. Testing strategy

### 7.1 Unit invariants (build-failing, in `validateContent`, `math/catalog.test.ts` or co-located tests)

Every test file imports `{ describe, it, expect, vi }` from `"vitest"`, by repository convention.

1. **Catalogue closure.** Every item has a catalogue row (`kindOf` never throws); every row of a shipped
   wave generates at least `minItems` items; every item's numbers sit inside its row's `range`.
2. **Variety** (architecture invariant 1). Every live math skill has at least 2 kinds; every open area has at
   least 3 `type:variant` kinds.
3. **CPA** (invariant 2). Every kind generates at least 2 tiers or declares `concreteOnly` with a reason.
4. **No timers** (invariant 4). The schema rejects timer fields; graders are pure.
5. **Copy** (invariant 5). Every prompt and hint sentence is 4 to 10 words, present tense, no idioms, no
   banned child words; every slot ends a sentence or stands alone.
6. **Standards** (invariant 7). Every live math skill has at least one standard code.
7. **Misconception closure** keyed by `type:variant`, both ways (extends today's check).
8. **Hint coverage**: four rungs with non-empty speech and caption, and `moves` on every worked rung.
9. **Theme completeness**: every piece role an item's scene uses has art or a declared fallback in its place's
   theme; every item has a story noun.
10. **Zone**: every item's place theme exists; warm-up items carry the serving place.
11. **Naming**: no entity name or live message contains the answer numeral for read-type items before Done;
    every entity has a hit of at least 56 px at the smallest board scale.
12. **Determinism**: the same item id gives the same seed, layout and story entry.
13. **Narration closure**: `math/lines.ts` covers every frame and token any item can say.

### 7.2 Property tests

- **Equivalence**: for every engine's acceptance, generated equivalent answers are all accepted and a
  sample of near misses is not (§3.5.2 table as fixtures).
- **Round trip**: for every variant and tier, building the scene, placing the key and running `deriveAnswer`
  grades correct; placing a known wrong answer grades wrong with the expected tag (extends
  `scenes/sceneDerive.test.ts`).
- **Consequence**: total over variants and answer kinds; `fits` if and only if correct.
- **Golden grades**: ME-01's before-and-after grading snapshot of every item (the in-flight migration).
- **Garden**: growth is monotone non-decreasing over any attempt sequence and ignores the clock.

### 7.3 Session simulations (headless learners, `shell/sessionSim.test.ts`)

| Bot | Checks |
|---|---|
| Always right | never dead-ends; after mastery, stretch reaches the top rungs; at least 60 distinct items in any 100 after mastery, or every item when the area has fewer (today 22 of 118) |
| Adds instead of subtracting | contrast items at most 2 per tag per session and at most a third of items; the CPA drops to concrete; the worked rung appears only from the fourth miss |
| Random answers | never reaches mastery on judge items alone (guess rate 1/2) |
| New to a kind | first item is a demo, then completion, and neither moves BKT |
| Plays only Kite Ridge | 500 picks, all Kite Ridge-dressed; warm-ups carry `why: "warmup"` |
| Variety | no variant three times in a row after two first-try successes; no engine four in a row |

### 7.4 End to end (Playwright with `@axe-core/playwright`)

- `e2e/math-engines.spec.ts`: for each engine, a fixture item played three ways (pointer, keyboard only,
  reduced motion), with axe reporting 0 violations at presenting, consequence, hinting and celebrating.
- `e2e/math-<land>.spec.ts` per land: every area opens, plays one item per variant and reaches the
  celebration; `e2e/privacy.spec.ts` stays green (zero third-party requests).
- **Screenshots** at three sizes: `phone-landscape` (667x375, exists), `ipad-landscape` (1180x820, exists)
  and a new `desktop-1440` project (1440x900; the existing desktop project is 1280x800). One still per engine
  per land at the concrete and bridge tiers, under `e2e/visual-still.css`.
- The known container failures (glyph baselines, the phone physics gap) are tracked as they are today; the
  tray paging in §3.18 should retire the 56 px stone gap.

### 7.5 Fit and budgets

`npm run check:fit` gains each engine's largest board in each land on its 6 phone sizes. The bundle budget
checks each engine chunk and the entry. The piece-sprite test checks the per-land art budget (Q11).

### 7.6 Checks with people, and what we measure

A family playtest per wave, with nothing collected beyond a paper sheet Tyler keeps. From the on-device
attempts log (grown-up export) we look at: first-try success over the first 10 items of a new kind; how
many attempts to the first correct on a new kind (architecture.md §6 says more than 3 means the design is
wrong); how often contrast items are followed by a first-try success; how often children choose a practice
mode. ME-30's marimo notebook reads exported logs into DuckDB for this.

---

## 8. Build breakdown

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Sizes: **S** up to 1 day, **M** 2 to 4 days, **L** 1 to 2 weeks. Each file has one owner at a time. "Shared"
marks a seam another spec also needs (§3.16): if its owner lands first, the package here shrinks to adopting
it. No package edits `game/art.tsx`, `game/boards.tsx`, `game/padArt.tsx`, `scripts/blender/**` or
`public/sprites/pieces/**`.

### 8.1 Waves

| Wave | Content | Exit |
|---|---|---|
| **W0 (in flight)** | Coral Garden, Jaguar Rocks, Hammock Hollow and Toucan Treetops merge from their branches. | Their own gates. |
| **W1: engine core and the Jungle and Reef** | ME-01 to ME-05, ME-15, ME-16, ME-17, ME-20; engines Grid, Track, Balance, Value and Pick; ME-21 and ME-22. | Every Jungle and Reef area has at least 3 kinds; about 45 kinds; consequence beats, scaffolds and contrast items live. |
| **W2: practice and the Jungle's new families** | Bins and Strip engines; ME-19 (Facts Garden, Harder please, Remember walk, free play); Toucan Treetops and Hammock Hollow variants. | All 11 Jungle and Reef areas complete; Lily and Sea Gardens open. |
| **W3: measurement, time, data, base ten to 1000, money** | Track lengths, Clock, Bins graphs, Value flats and coins, Strip place cards; ME-23 Sky Isles, ME-25 Snowy Mountains. | 8 more areas; about 75 kinds. |
| **W4: geometry and arrays** | Shapes engine, Grid arrays, Bins position; ME-24 Sunny Desert; Acacia Shade in ME-26. | The full K-2 catalogue (91 kinds) plays in 24 areas. |
| **W5: Spot the slip and Grade 3** | ME-18; ME-26's three Grade 3 areas and ME-27 (after Q2). | All 31 math areas play. |
| **Alongside** | ME-28 (end to end per wave), ME-29, ME-30, ME-31. | — |

### 8.2 Work packages

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| ME-01 | **Engine core (shared; the same package as science SC-01)** | `player/answers.ts` + test (new), `player/guess.ts` + test (new), `player/kernel.ts` (union re-export, `Grade` fields), `player/gradeSnapshot.test.ts` (new), the in-flight `pattern_strip` and `sort_bins` `deriveAnswer`s (shape rename only), `manipulatives/abstractSentence.ts` (answer cases) | W0 merged | `tsc` clean; all tests green; golden grades identical for every item; `canonical()` property tests | M |
| ME-02 | **Math content model and the dispatch door** | `core/math.ts` (new; absorbs `core/garden.ts`, `core/treetops.ts`), `core/types.ts` (fields of §3.4.1, variants' optional fields, the 12 new types, `Attempt` fields in one change with science), `content/schema.ts` + test, `math/catalog.ts` + test, `math/dispatch.ts` + test; one delegating case per new type in `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `game/guides.ts`, `game/story.ts`, `manipulatives/abstractSentence.ts` | ME-01 | `tsc` clean after one change; `_typeCheck` compiles; invariants 1, 3, 4, 6 tested; existing suites green; no behaviour change | M |
| ME-03 | **Runtime additions for math** | `interaction/scene.ts` (`turn`, `length`, `dial` constraint, `selectable`), `interaction/snap.ts` (exchange rules generalising group-of-ten), `interaction/geometry.ts` (rotation, dial angle), tests | RD2 if it is in progress (additive second change); otherwise none | scene, snap and geometry tests; keyboard paths for turn and dial; existing scene tests unchanged | M |
| ME-04 | **Consequence beat and worked demos on the board** | `math/consequence.ts` + property test, `math/demo.ts` + test, `player/feedback/ConsequenceCaption.tsx` + test (new); `game/Stage.tsx` (`consequence` layer, demo-move playback, Turn control; landed with or after SC-07); `player/lifecycle.ts` and `player/useActivityMachine.ts` (the `beat` field and `CONSEQUENCE_DONE`, only if SC-02 has not landed it) | ME-02 | reducer tests for the new beat; consequence totality; skip by tap; reduced-motion still; axe clean in a Vitest harness | M |
| ME-05 | **Scaffolds and the CPA fade** | `math/scaffold.ts` + test (new), `player/cpa.ts` (`missTags`, `bridgeShown`) + test, `scenes/tier.ts` (bridge flag), `player/ActivityPlayer.tsx` (scaffold, bridge, theme concrete noun, "You remembered!"; after SC-02) | ME-02, ME-15 | CPA precedence tests extended; demo and completion never move BKT; "Show me with" uses the theme noun | M |
| ME-06 | **Grid engine** | `scenes/math/gridScene.ts`, `manipulatives/math/Grid.tsx`, `math/grid.ts`, `math/grid.hints.ts` + tests (new); `scenes/tenFrameScene.ts`, `scenes/makeTenScene.ts`, in-flight `scenes/addThreeScene.ts`, `manipulatives/TenFrame.tsx`, `manipulatives/MakeTen.tsx` become re-exports; `shell/App.tsx` (its loader lines) | ME-02, ME-03, ME-04 | round trip for every Grid variant at every tier; completion prefill per variant; old scene tests green through the wrappers; chunk within budget | L |
| ME-07 | **Track engine** (lines, folded paths, lengths) | `scenes/math/trackScene.ts`, `manipulatives/math/Track.tsx`, `math/track.ts`, `math/track.hints.ts` + tests (new); `scenes/numberLineScene.ts`, `scenes/numberPathScene.ts`, `manipulatives/NumberLine.tsx`, `manipulatives/NumberPath.tsx` and their layouts become re-exports; `shell/App.tsx` (its lines) | ME-02, ME-03, ME-04 | as ME-06; tolerance and open-line property tests; paging on phone | L |
| ME-08 | **Bins engine** (sort, bond, bar, graph, position, groups) | `scenes/math/binsScene.ts`, `manipulatives/math/Bins.tsx`, `math/bins.ts`, `math/bins.hints.ts` + tests (new); in-flight `numberBondScene.ts`, `barModelScene.ts` and the sort-bins scene and their renderers become re-exports; `shell/App.tsx` (its lines) | ME-02, ME-03, ME-04 | as ME-06; own-rule sort property tests; every bin has an icon and a pattern | L |
| ME-09 | **Strip engine and the general AbstractPad** | `scenes/math/stripScene.ts`, `manipulatives/math/Strip.tsx`, `math/strip.ts`, `math/strip.hints.ts`, `math/sentence.ts` + tests (new); `manipulatives/AbstractPad.tsx` (tokens for signs, units, time, money, fractions) and the in-flight pattern-strip files become re-exports; `shell/App.tsx` (its lines) | ME-02, ME-04 | every engine's kinds have an abstract sentence; one unknown per sentence; round trips | M |
| ME-10 | **Balance engine** | `scenes/math/balanceScene.ts`, `manipulatives/math/Balance.tsx`, `math/balance.ts`, `math/balance.hints.ts` + tests (new); `scenes/balanceScene.ts`, `manipulatives/BalanceScale.tsx`, `balanceLayout.ts` become re-exports | ME-02, ME-04 | judge mode guess rate 1/2; both orientations of every equation accepted | M |
| ME-11 | **Value engine** (base ten, flats, coins) | `scenes/math/valueScene.ts`, `manipulatives/math/Value.tsx`, `math/value.ts`, `math/value.hints.ts` + tests (new); `scenes/baseTenScene.ts`, `manipulatives/BaseTenBlocks.tsx`, `baseTenLayout.ts` become re-exports | ME-02, ME-03, ME-04 | every coin combination accepted; trade buttons by keyboard; flats fit on phone | L |
| ME-12 | **Pick engine** | `scenes/math/pickScene.ts`, `manipulatives/math/Pick.tsx`, `math/pick.ts`, `math/pick.hints.ts` + tests (new); `manipulatives/Counters.tsx`, `manipulatives/FactRecall.tsx` and in-flight `QuickLook.tsx` become re-exports (number looks still come from `game/padArt.tsx`, read only) | ME-02, ME-04 | radiogroup axe; card names never give the count; facts unchanged | M |
| ME-13 | **Shapes engine** | `scenes/math/shapeScene.ts`, `manipulatives/math/Shapes.tsx`, `math/shapes.ts`, `math/shapes.hints.ts` + tests (new); `shell/App.tsx` (its lines) | ME-02, ME-03, ME-04 | tiling, geoboard and cut property tests; Turn by key and button; 8 tiles at 56 px on phone | L |
| ME-14 | **Clock engine** | `scenes/math/clockScene.ts`, `manipulatives/math/Clock.tsx`, `math/clock.ts`, `math/clock.hints.ts` + tests (new); `shell/App.tsx` (its lines) | ME-02, ME-03, ME-04 | geared hands; 5-minute steps by key; read-back line | M |
| ME-15 | **Theme packs: types, resolver, legacy adapter, asset manifest** | `math/themes/types.ts`, `index.ts`, `assets.json`, `assets.test.ts` (new) | ME-02 | `themeFor` never undefined; Jungle and Reef screenshots unchanged after the adapter; manifest lists every role with art or fallback; handoff note to the art workstream | M |
| ME-16 | **Story banks and copy** | `math/stories/types.ts`, `math/stories/index.ts`, `math/copy.ts`, `math/copy.test.ts` (new) | ME-02 | copy lint (invariant 5, banned words, slot rule); praise names an action | M |
| ME-17 | **Session and mastery for math** | `math/next.ts`, `math/strategy.ts`, `math/records.ts`, `math/warmups.ts`, `math/bridges.ts` + tests (new); `mastery/stability.ts` + test (new); `mastery/retention.ts` (half-life argument); `mastery/evidence.ts` (strategy hook, coordinated with SC-10's `extra` hook); `shell/session.ts` (submit fields, `why`, rotation cost, stretch ranking, contrast, scaffold history; one owner at a time with SC-10 and the world spec); `shell/sessionSim.test.ts` (new) | ME-02, ME-05 | §7.3 bots green; Jungle and Reef sessions otherwise unchanged; review gaps grow in a simulated month | L |
| ME-18 | **Spot the slip** | `math/slip.ts` + test, `content/math/slips.ts` + test (new) | ME-06 to ME-12, ME-17 | gating rules tested (0.7, 1 in 8, never after a miss, never first encounter); copy lint | M |
| ME-19 | **Practice modes** | `practice/practice.ts`, `practice/garden.ts`, `practice/FactsGarden.tsx`, `practice/PracticeView.tsx` + tests (new); `sandbox/mathBoards.ts` + test (new); `rewards/noVariableRatio.test.ts` (adds the practice files to its scan); one mount line in `shell/App.tsx` and one entry line in `world/LandView.tsx` (the world spec's file) | ME-12, ME-17 | garden monotone and clock-free; no IndexedDB writes from free play (spy test); axe clean; finite garden ends calmly | L |
| ME-20 | **Composed math narration** | `math/lines.ts` + test (new), `scripts/narration/numbers.json` (token respellings), `scripts/narration/review_numbers.py` (the 20-line listening gate per voice); requests to VP1 (one source line in `audio/lines.ts`), VP2 (`emotion.json` kinds) and VP11 (`num` and `op` token classes in `compose.ts`) | ME-16; voicepacks VP1, VP2, VP11 | every math string enumerated; slot rule holds; per-area line counts within §6.1 | M |
| ME-21 | **Jungle content** (all 7 areas to their §4.1 rows) | `content/math/jungle.ts`, `math/stories/jungle.ts`, `math/themes/jungle.ts` + tests (new); `content/index.ts` (one line); `mastery/dag.ts` and `story/skills.ts` (the Jungle's NEW skills and edges); `story/lands.ts` (the Jungle's records only); `story/story.test.ts` (counts); `e2e/math-jungle.spec.ts` | the engines each variant uses; ME-15, ME-16 | §4.1 Jungle rows play; every area at least 3 kinds; items per kind at least the floor | L |
| ME-22 | **Reef content** | `content/math/reef.ts`, `math/stories/reef.ts`, `math/themes/reef.ts` + tests; the same shared single lines for the Reef; `e2e/math-reef.spec.ts` | as ME-21 | §4.1 Reef rows; reef hints in the reef guides' voices after Q1 | M |
| ME-23 | **Sky Isles content** | `content/math/sky.ts`, `math/stories/sky.ts`, `math/themes/sky.ts` + tests; Sky Isles' skills and records; `e2e/math-sky.spec.ts` | ME-07, ME-08, ME-09, ME-14 | four areas open; graphs and lengths property tests; Sky asset fallbacks listed | L |
| ME-24 | **Sunny Desert content** | `content/math/desert.ts`, `math/stories/desert.ts`, `math/themes/desert.ts` + tests; Desert skills and records; `e2e/math-desert.spec.ts` | ME-08, ME-12, ME-13, ME-06 | four areas open | L |
| ME-25 | **Snowy Mountains content** | `content/math/mountains.ts`, `math/stories/mountains.ts`, `math/themes/mountains.ts` + tests; Mountains skills and records; `e2e/math-mountains.spec.ts` | ME-07, ME-08, ME-09, ME-11 | four areas open; the Snow Garden | L |
| ME-26 | **Sunny Savanna content** (Acacia Shade in W4; the three Grade 3 areas in W5 after Q2; `Op` widening) | `content/math/savanna.ts`, `math/stories/savanna.ts`, `math/themes/savanna.ts` + tests; Savanna skills and records; `e2e/math-savanna.spec.ts` | ME-06, ME-08, ME-12, ME-07; Q2 for W5 | Acacia Shade opens in W4; G3 areas open in W5; the Times Garden | L |
| ME-27 | **Polar Ice content** (Grade 3, after Q2) | `content/math/polar.ts`, `math/stories/polar.ts`, `math/themes/polar.ts` + tests; Polar skills and records; `e2e/math-polar.spec.ts` | ME-06, ME-07, ME-13; Q2 | four areas open; fraction equivalence property tests | L |
| ME-28 | **Engine end to end, screenshots, fit and budgets** | `e2e/math-engines.spec.ts` (new), `playwright.config.ts` (the `desktop-1440` project), `scripts/mobile/fit-check.mjs` (math screens), `scripts/check-bundle-budget.mjs` (engine chunks) | ME-06 to ME-14 per wave | §7.4 and §7.5 green on Linux and Windows | M |
| ME-29 | **Godot non-parity filter** | `scripts/godot-data.ts`, `scripts/godot-data.test.ts`, `godot/README.md` (one line) | ME-02 | Godot export unchanged in content; filter test | S |
| ME-30 | **Engine notebook** (the standing visualise-every-explanation rule) | `notebooks/math_engine.py` (marimo, new): DuckDB tables of kinds per engine, items per kind and rung, lines per area and voice, assets per land, and exported attempt summaries; sliders for items per kind and frames per variant; one panel per column | ME-02, ME-20 | runs headless; every column has its own panel; recomputes §6.1 | S |
| ME-31 | **Docs** | `CLAUDE.md` (engine summary, the 9 engines), `docs/curriculum/architecture.md` (a dated note pointing §5.2 to this spec) | each wave | docs match code | S |

### 8.3 Order and the critical path

1. **W0** lands first (other agents).
2. **ME-01 → ME-02** (one owner at a time on the shared switch files).
3. In parallel: **ME-03, ME-04, ME-15, ME-16**; then **ME-05, ME-17, ME-20**.
4. Engines in parallel by different people: **ME-06, ME-07, ME-10, ME-11, ME-12**, then **ME-08, ME-09**.
5. **ME-21, ME-22** (W1 and W2), **ME-19** (W2).
6. **ME-14**, then **ME-23, ME-25** (W3). **ME-13**, then **ME-24** and Acacia Shade (W4).
7. **ME-18**, **ME-26** (Grade 3 part), **ME-27** (W5).

The critical path is ME-01, ME-02, ME-04, an engine, then its land. Theme art never blocks: the fallback
draws the piece until its sprite ships.

### 8.4 Release gates per land

All areas of the land play, each with at least 3 kinds. Every item replays identically. The §7.1
invariants and §7.2 properties pass. axe reports 0 violations on every engine phase. Screenshots exist at
667x375, 1180x820 and 1440x900. The land's lines are enumerated, and pending lines follow VP4. Every piece
role has a rendered sprite or a listed fallback. The bundle and art budgets hold. The family playtest found
no item where the first-try rate of the first 10 items of a new kind is under 50%.

---

## 9. Risks and open questions

### 9.1 Risks

| Risk | Why it matters | Mitigation | What would show the design is wrong |
|---|---|---|---|
| Engines grow into configuration monsters | Nine engines carry about 119 kinds. | A variant that needs more than two new options gets its own builder inside the engine's scene file; engines stay scene builder plus a thin renderer. | An engine file passes about 1,500 lines, or two variants of one engine keep breaking each other's tests. Then split it. |
| In-flight branches disagree with the shared union | Toucan's `sequence { value }` and `sort` already differ from the science spec's shapes. | ME-01 migrates them with a golden grading snapshot of every item. | Any grade changes in the snapshot. |
| Composed numbers sound choppy | Splicing cartoon voices could sound robotic, which Tyler has rejected before. | Two intonation forms, slots only at sentence ends, a 20-line listening gate per voice, whole-sentence asks. | Tyler or the family hears broken joins in more than 1 line in 10. Then use whole lines for hints too and accept larger packs. |
| The app entry is at 99.8% of its budget | One wrong import pulls engines or content into the entry. | Engines and land content are lazy; the budget script names each chunk. | The entry grows after ME-02. |
| 6,000 items slow the start on low-end tablets | Content is assembled and validated at module load today. | Per-land content chunks; full validation in tests and build only (§3.19). | Generating and checking one land takes over 50 ms on the throttled profile. |
| Variety thins out practice | New mechanics cost a 5-year-old learning time; evidence gets noisy. | Rotation only after two first-try successes; demos for new kinds; Elo per item. | Attempts to the first correct on a new kind average over 3, or mastery takes over 1.5 times today's attempts. |
| Strategy tags are unreliable | Gesture traces may not show the strategy. | Only three strategy skills; the tag never affects the content skill. | Playtest observation disagrees with the tag in over a quarter of cases. Then record tags but stop using them as evidence. |
| Spot the slip confuses young children | Durkin and Rittle-Johnson found no main effect, and comparing can overwhelm. | Gated at 0.7, at most 1 in 8, never after a miss. | First-try success on the fix step is under 50%. Then keep it in "Harder, please" only. |
| The Facts Garden becomes a collecting loop | Plants could pull children to grind facts. | Growth only from spaced recall, finite garden, calm end, no chance, descriptive copy. | Children answer many facts in one sitting to grow plants, or ask for more plant types. Then show growth only on the next visit. |
| Art throughput | About 150 assets across 7 lands, while science and reading need theirs. | SVG fallbacks per role; the manifest lists what is missing; art never blocks a wave. | A land ships with more than a third of its roles on fallbacks. |
| Grade 3 scope creep | Seven Grade 3 areas double the work after K-2. | They are the last wave, behind Q2, and the engines already cover them. | K-2 waves slip because of Grade 3 work. |
| Quick looks without flashing measure counting, not subitizing | Children can count slowly. | The match variant checks structure; quick looks count only as right or not. | Playtests show children always count one by one even after mastery. Then treat quick looks as counting practice and say so in the grown-ups' key. |

### 9.2 Open questions for Tyler

Each has a default. If nobody decides, the default ships.

| # | Question | Default |
|---|---|---|
| Q1 | Outside the Jungle, should each place's own guide give the hints, the calm-down breath and the mastery celebration, instead of Newton, Zen and Journey? | **Yes**, the same answer as the science and reading specs. Newton, Zen and Journey stay in the Jungle. Reef hints move to Shelly, Otto, Clementine and Inky at the next reef render. |
| Q2 | Build the Grade 3 areas (Savanna's Waterhole, Termite Towers and Baobab Bridge, and all of Polar Ice) now, or keep them charted after K-2? | **Build them as the last wave (W5)**, because every math land should play. The skill graph suggests them only after the K-2 gateways; they stay open, as every area is. |
| Q3 | May hints, worked steps and item numbers be spoken by joining a guide's recorded frame and number words, so math audio stays about 80 MB instead of about 1.6 GB? | **Yes, after the listening gate**: 20 joined lines per voice that you hear and approve. The first ask of each variant stays a whole sentence. |
| Q4 | Allow Spot the slip, where a friend of the land shows a finished board with one slip and the child helps fix it? | **Yes, gated**: only for skills the child already knows well, at most 1 item in 8, never right after a miss. |
| Q5 | A Facts Garden per land where each known fact is a plant that grows with spaced recall and never wilts? | **Yes**: Lily Garden, Sea Garden, Snow Garden and Times Garden. |
| Q6 | Score the strategy for three strategy skills (count on, doubles, make ten first)? | **Yes, for those three only.** The child never hears that a way was wrong; correct answers always count for the content skill. |
| Q7 | Quick looks: keep everything in view (no flashing, no cover)? | **Yes**, as the Jaguar Rocks agent built it. The match variant checks seeing structure. |
| Q8 | Money: US coins and the dollar note only? | **Yes** (CCSS 2.MD.8 names dollars, quarters, dimes, nickels and pennies). Other currencies wait for the languages spec. |
| Q9 | Morning and evening at Sundial Peak through the sun's place in the sky, rather than the letters a.m. and p.m.? | **Both**: the sun picture at concrete and pictorial, the letters at the abstract tier. |
| Q10 | Numeral tracing: practice only, never graded? | **Yes**, matching reading's letter tracing. |
| Q11 | Raise the piece-art budget from 1.5 MB in all to a per-land budget? | **300 KB per land folder**, about 4 MB in all for 14 lands, precached per land like the voices. |
| Q12 | Add a 1440x900 desktop screenshot size beside today's 1280x800? | **Add it.** |
| Q13 | Godot stays at its 7 activities? | **Yes** (architecture.md §5.3). |
| Q14 | Offer a calm stop after about 12 items ("a good place to rest"), counted in items, never in time? | **Yes**, with a grown-up setting: 8, 12, 16 items or off. It never ends the session for the child. |

---

## 10. Sources

Checked with web searches on 2026-11-29 unless marked.

- Clements, Sarama, Spitler, Lange and Wolfe (2011), Building Blocks cluster-randomised trial, *JRME* 42(2);
  WWC review: https://ies.ed.gov/ncee/wwc/Study/77947 and https://ies.ed.gov/ncee/WWC/Docs/SingleStudyReviews/wwc_sarama_070114.pdf
- Fyfe, McNeil, Son and Goldstone (2014), "Concreteness fading in mathematics and science instruction: a
  systematic review", *Educational Psychology Review* 26, 9-25: https://pc.cogs.indiana.edu/?p=885 ;
  DOI 10.1007/s10648-014-9249-3. The 2020 critique: https://link.springer.com/article/10.1007/s10648-020-09581-7
- Renkl and Atkinson (2003), "Structuring the transition from example study to problem solving",
  *Educational Psychologist* 38: https://asu.elsevierpure.com/en/publications/structuring-the-transition-from-example-study-to-problem-solving--2
- Hattie and Timperley (2007), "The power of feedback", *Review of Educational Research* 77(1), 81-112:
  https://www.uky.edu/~gmswan3/575/Hattie_Timperly_2007.pdf
- Mueller and Dweck (1998), *JPSP* 75(1), 33-52: https://www.columbia.edu/cu/psychology/courses/3615/Readings/Mueller_Dweck.pdf
- Durkin and Rittle-Johnson (2012), incorrect examples and decimal magnitude:
  https://ir.vanderbilt.edu/handle/1803/11934 (dissertation of the same study)
- Carpenter, Fennema and colleagues, *Children's Mathematics: Cognitively Guided Instruction*:
  https://Sde.idaho.gov/academic/math/files/elementary-resources/Cognitively-Guided-Problem-Types.pdf ;
  https://en.wikipedia.org/wiki/Cognitively_Guided_Instruction
- Siegler and Ramani (2008), linear number board games: https://pubmed.ncbi.nlm.nih.gov/18801120/ ;
  https://ies.ed.gov/ncee/WWC/Study/73675
- Siegler and Booth (2004), numerical estimation: https://kilthub.cmu.edu/articles/journal_contribution/Development_of_numerical_estimation_in_young_children_/6614306
- Clements (1999), "Subitizing: What is it? Why teach it?", *Teaching Children Mathematics* 5:
  https://dreme.stanford.edu/?p=1709
- Roediger and Karpicke (2006), *Psychological Science* 17(3): https://psychology.ecu.edu/wp-content/pv-uploads/sites/216/2019/03/Roediger-Karpicke-2006.pdf
- Karpicke, Blunt and Smith (2016), retrieval practice in elementary school children, *Frontiers in
  Psychology* 7: https://pmc.ncbi.nlm.nih.gov/articles/PMC4786565
- Cepeda, Vul, Rohrer, Wixted and Pashler (2008), *Psychological Science* 19(11):
  https://pubmed.ncbi.nlm.nih.gov/19076480/
- Rohrer, Dedrick, Hartwig and Cheung (2020), interleaved mathematics practice RCT, *Journal of Educational
  Psychology* 112(1): https://ies.ed.gov/ncee/wwc/Study/88770
- Ryan and Deci (2000), *American Psychologist* 55(1): https://pubmed.ncbi.nlm.nih.gov/11392867/
- Deci, Koestner and Ryan (1999), *Psychological Bulletin* 125(6): https://pubmed.ncbi.nlm.nih.gov/10589297/
- ST Math formative feedback: https://help.stmath.com/hc/en-us/articles/360025827294 ; Education Week
  (2021): https://edweek.org/teaching-learning/opinion-the-case-for-game-based-math-learning/2021/05 ;
  EdSurge (2015): https://edsurge.com/news/2015-06-09-is-st-math-all-it-s-cracked-up-to-be
- DreamBox adaptive learning: https://www.dreambox.com/adaptive-learning
- Khan Academy Kids Learning Path: https://khankids.zendesk.com/hc/en-us/articles/360041615571
- Duolingo Math launch: https://blog.duolingo.com/duolingo-launches-math-app/ ;
  https://www.techradar.com/computing/websites-apps/duolingo-math
- Endless Numbers: https://www.commonsensemedia.org/app-reviews/endless-numbers ;
  https://apps.apple.com/app/id804360921
- Teach Your Monster to Read: https://apps.apple.com/eg/app/id828392046
- Reading Eggs rewards: https://support.readingeggs.com/support/solutions/articles/266676-how-do-rewards-work-in-the-program-
- Toca Boca design: https://tocaboca.com/magazine/the-playful-side-of-apps/ ; https://kidscreen.com/?p=49360
- Tinybop: https://joanganzcooneycenter.org/2018/05/07/podcast-transcript-app-fairy-talks-to-tinybop/ ;
  https://apps.apple.com/us/app/homes-by-tinybop/id922609543
- PBS KIDS Ready To Learn math studies: https://wested.org/resources/pbs-kids-mathematics-transmedia-suites-in-preschool-homes-a-report-to-the-cpb-pbs-ready-to-learn-initiative/ ;
  https://www.edweek.org/teaching-learning/pbs-math-supplement-boosts-math-skills-for-young-children/2013/11
- Repository grounding (read 2026-11-29): `core/types.ts`, `player/kernel.ts`, `player/lifecycle.ts`,
  `player/cpa.ts`, `content/index.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`,
  `shell/session.ts`, `mastery/dag.ts`, `story/lands.ts`, `story/skills.ts`, `game/guides.ts`,
  `game/story.ts`, `interaction/scene.ts`, `docs/product/piece-art-pipeline.md`, the four in-flight agent
  worktrees, and the sibling specs in `docs/plans/specs/`. Measured: 1,130 items in 8 kinds on `main`
  (Jungle 597, Shell Beach 135, Kelp Forest 166, Octopus Cave 232); 9,845 narration lines in
  `scripts/narration/lines.json`.
