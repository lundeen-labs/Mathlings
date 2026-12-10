# Wonderlings: the whole-game plan (math, reading, science, space, zones, rewards)

- **Status:** plan, 2026-11-30 (dated for the 2026-11-29 request it answers). Nothing in it is built yet.
- **Asked for by:** Tyler, 2026-11-29: *"And what about outer space and learning about the universe..and there's a lot
  more themed areas you're not including but all the reading zones also need reading game engine and there needs to
  be a science game engine and the math game engine needs to be improved and different zones need to stay within
  their zones but yet lead to other zones and the reward engine system needs to be implemented meticulously and
  sagaciously that will want kids to continue playing and repeating activities to sharpen their knowledge"*. His
  standing rules still hold: every number and piece belongs to its environment; every land has its own animals,
  voices and painted art at the Jungle's level; every board gets Blender-rendered, environment-themed art.
- **What this is:** the synthesis of six design specs and their adversarial critiques. Each spec was revised
  (revision 4, 2026-11-30) to resolve every high and medium critique issue; each now opens with a
  "Revision 4: critique resolutions" section. **Where a spec and this plan disagree, this plan wins**, and the spec's
  revision-4 section says so. The specs:
  - `docs/plans/specs/reading-engine.md` (reading engine, three reading lands, comprehension handed to §4.6 here)
  - `docs/plans/specs/science-engine.md` (science engine, three science lands plus Starlit Space's engine needs)
  - `docs/plans/specs/math-engine-upgrade.md` (nine board engines, every math area)
  - `docs/plans/specs/zones-and-paths.md` (stay-in-zone rules, recommender, errands, journal, rituals, new lands)
  - `docs/plans/specs/reward-engine.md` (little stars, growth and naps, friendships, dens, the tricky game)
  - `docs/plans/specs/space-universe.md` (Starlit Space as a K-2 science land plus ungraded wonders)
  - Unchanged siblings it schedules: `docs/plans/specs/voicepacks.md` (rev. 3) and
    `docs/plans/specs/audio-music-sfx.md`.
- **Interactive board:** `notebooks/whole_game_plan.py` (marimo, DuckDB tables `wg_areas` and `wg_packages`,
  filters by subject, land, wave and status, a chart of areas by status per land, packages by wave).

---

## 1. The vision in one paragraph

Wonderlings is one living World of seventeen lands where a five-to-eight-year-old learns K-2 math, reading and
science by handling the idea itself: counting bananas into baskets in the Jungle, sliding sound rafts at the
Waterfall, pushing carts in Tinker Canyon, watching where the sun stands from a hill in Starlit Space. Each land is
whole (its own animals, voices, painted art, pieces and sounds, and nothing from another land leaks in), and every
land leads somewhere: a friend's note to carry, a path with a picture of what is past it, a choice nearby and a
gentle way to rest. Three engines (math, reading, science) share one content model, one player, one mastery engine
and one reward engine, so a new area is mostly data. Children come back because ideas they already know keep
something worth doing: a little star that only grows when they remember on a later day, a nap that any try ends, a
guide's tricky game that asks for one step harder, a den to arrange. Nothing is timed, nothing is random, nothing is
lost, nothing leaves the device.

## 2. Where we are (measured 2026-11-29 / 2026-11-30)

| What | Number | Source |
|---|---|---|
| Lands in the World | 14 (8 math, 3 reading, 3 science) | `world/graph.ts` |
| Areas (places) designed | 64 | `story/lands.ts` (dumped with tsx) |
| Lands that play | 2: Wonderlings Jungle and Coral Reef | `story/lands.ts` |
| Areas that play | 11: the Jungle's 7 (Banana Grove, Lily Pond, Tower Cliffs, Seesaw River, Jaguar Rocks, Toucan Treetops, Hammock Hollow) and the Reef's 4 (Shell Beach, Kelp Forest, Coral Garden, Octopus Cave) | `story/lands.ts` |
| Activity kinds | 14, all math (`ten_frame_build`, `number_line_jump`, `make_ten`, `base_ten_compose`, `balance_equation`, `compare_quantity`, `fact_recall`, `number_path`, `bar_model`, `add_three`, `pattern_strip`, `sort_bins`, `number_bond`, `quick_look`) | `core/types.ts` (the brief's "7 kinds" is stale) |
| Skills that play | 27 in `SKILL_DAG`; 90 more charted in `story/skills.ts` | `mastery/dag.ts`, `story/skills.ts` |
| Items | 1,960 | measured on the merged tree by the math critique |
| Reward catalogue | 65 items by the catalogue formula (44 stickers, 8 characters, 6 backgrounds, 7 themes) | reward critique |
| Drawn animals | 10 Jungle companions + 4 natives (Shelly, Otto, Clementine, Inky); 53 natives undrawn | `game/characters/types.ts` |
| Narration | 9,845 lines the app can say; 4,681 with a clip; Newton speaks every hint (about 6,000 lines) | voicepacks §1, zones critique |
| Bundle (gzip) | app entry 176,112 B of 191,350 B (92%); all JS 291,803 B of 335,570 B (87%, about 43.7 KB headroom for every spec together); per board chunk budget 16,000 B | `scripts/check-bundle-budget.mjs` |
| Tests | vitest 1,255; e2e 98 passing, 5 failing that also fail on the base commit (4 stale `visual.spec.ts` baselines, the phone seesaw tray) | `CLAUDE.md` |
| Story beat enumeration | 711 ms for 11 live places, doubling with each new place (exponential loop in `story/progress.ts:211`) | zones critique |
| Work in flight in this tree | the sound engine and music (uncommitted: `audio/*`, `settings/*`, `player/*`, `interaction/scene.ts`, `scripts/narration/workbox.ts`, `scripts/check-bundle-budget.mjs`); the Blender piece pipeline (`game/art.tsx`, `game/boards.tsx`, `game/padArt.tsx`, `scripts/blender/`, `public/sprites/pieces/`) | `git status` |

The gap Tyler named, in numbers: 53 of 64 areas do not play; no reading or science kind exists; 12 of 14 lands have no
drawn animal; the reward system covers 8 of 27 live skills with a creature; the only cross-land movement is the
signpost; nothing outer-space is K-2.

## 3. Decisions this plan makes, each with its reason

| # | Decision | Reason |
|---|---|---|
| D1 | **One shared engine core** for all subjects: one `Activity` union and Zod schema, one `Answer` union (`player/answers.ts`), one `KindCaps` table (`player/caps.ts`, field `retrievalKeys`, plural), one guess-rate function (`player/guess.ts`), one `Grade` and one `CompletedItem` that flows player → shell → session → attempt log → rewards. It is built once, by one package (W1-CORE), before any subject work. | Every critique found the three engine specs claiming the same files (`player/kernel.ts`, `interaction/scene.ts`, `player/answers.ts`) with incompatible names. One owner, one shape, built first, removes the conflict. |
| D2 | **One reward engine that every subject feeds through the attempt log** (`AttemptFact`), never through subject events. Rewards own: little stars (one per skill), growth and naps, the "You remembered" line, friendships, dens, the tricky game. Math's Facts Garden becomes the per-fact view inside a little star; math's Spot the slip becomes the tricky game's "help your little star" round, gated at mastery (0.95), not 0.7. | Tyler asked for the reward system to be "meticulous". Two competing growth systems with different spacing rules would teach the child two contradictory rules. |
| D3 | **One navigation model** (zones spec): a place plays only its own items (exact-place pools); everything seen and heard belongs to its land; a deterministic recommender offers at most 3 choices; friends' notes (errands) carry real data the receiving task needs; every visit ends in a Rest choice; a pre-reader hears every badge before it moves them. | "Stay within their zones but lead to other zones." |
| D4 | **Starlit Space becomes a K-2 science land with five areas**: Comet Slide (day and night, the gateway), Moon Garden (stars at night, the Moon's shapes), Star Bridge (daylight through the seasons), Rocket Yard (new: build and test, K-2-ETS1, Tardi the Water Bear) and Planet Parade (an ungraded Wonder Deck: planets, spin, gravity, astronauts, 16 telescope looks). Its Grade 3 math (rounding, elapsed time, line plots, number patterns) moves to **Observatory Peak**, a post-v1 math land. Sun & Moon Hill in the Wetlands becomes **Clean Pond Hill** (K-ESS3-3, caring for Earth). | Tyler asked about "outer space and learning about the universe". K-2 standards cover only the sky seen from Earth and engineering design; everything else is honest wonder, never graded. One home per skill. |
| D5 | **Three new lands** (17 in all): Folktale Farm (reading: listening comprehension and vocabulary, read-aloud folk tales), Dino Valley (reading: informational texts about fossils; its guides are **living** animals, a tortoise, a chicken, a crocodile and a heron, never living dinosaurs), Observatory Peak (post-v1, Grade 3 math). A **new-land checklist** (§9) makes further themed lands a repeatable process; the next candidate is Ocean Deep (science), asked as Q10. | "A lot more themed areas you're not including." The reading strand lacked RL and RI standards entirely; dinosaur guides that "live here" risk teaching that dinosaurs are alive. |
| D6 | **No microphone and no speech recognition.** Reading is graded by pick, multi-pick, partition, sequence, count, position and setup against accepted-answer sets. | Child speech recognition errs on about 1 word in 6; a misheard right answer is a punishment; COPPA is cleanest when nothing is captured. |
| D7 | **Mastery needs evidence, not exposure.** P(known) ≥ 0.95, at least 4 distinct first-try items, at least one success on the hardest rung, and at least one **constructed** answer (guess rate ≤ 0.2, never a two-way judge). Science skills also need two kinds of graded step and one transfer item. Reading letter sets advance only after 2 first-try recalls on different days per grapheme. Ladders come from an explicit `rung` per item in a static manifest, never from load order. | The critiques showed random answering reaches mastery on judge items about 80% of the time, and retrievability is 1.0 right after any review. |
| D8 | **The CPA tier is a function of the learner, frozen per item.** `tierFor(skill state, item)`: concrete below 0.55, bridge (pictures with numerals) 0.55-0.7, pictorial 0.7-0.85, abstract above 0.85, bounded by the tiers the kind supports; a concept-miss tag with `cpaHint` drops one tier on the retry. Authored `cpa` becomes the item's minimum tier. Derived science views get their own ids (`id@pictorial`). | `effectiveLevel` moves at most one step from the authored tier, so concrete-authored items never reached abstract. |
| D9 | **Stage gets the seams every engine needs, once** (W1-STAGE): `pieceArt` and `snapArt` render hooks that draw Blender sprites by id from `game/pieceSprites.tsx` (no edit to `game/art.tsx`), `overlay`, `onPieceVoice`, a `consequence` layer, select-then-target tapping (tap a piece, tap a bin), slots that say their label, and a demo rule (a demo never moves an accepted piece in a graded item). | Themed pieces had no route onto the screen without editing the art agents' files; sorting by tap was impossible. |
| D10 | **The place's own animal speaks** in its own voice everywhere outside the Jungle: hosting, hints, praise, calm-down. Undrawn animals show a name-tag face on the play screen too. Newton stays the Jungle's hint guide. | Tyler: "every land has its own animals, voices". Today a science screen would fall back to a Jungle animal and Newton's voice. |
| D11 | **No land releases with placeholder art.** Placeholders (role-shaped generic pieces, name-tag faces) are allowed in development builds and e2e only. A land's release gate includes its painting, its natives' frames, its Blender pieces and its rendered narration. | Tyler's standing art rule. |
| D12 | **Content loads per land.** Each land's items are a lazy chunk (`content/lands/<land>.ts`, discovered by `import.meta.glob`); a small static manifest (`content/manifest.json`: id, skills, place, rung, kind) is all the app loads at start. Subject graders, scenes and copy load with their board chunk. Per-chunk budgets are added for every subject and land. | The entry is at 92% and total JS at 87% with six specs still to land. |
| D13 | **Land art and pictures are cached per land at run time**, not precached at install: piece sprites, pictures and wonder art live under `public/sprites/<kind>/<land>/` outside the precache globs; entering a land fetches its folder, and a grown-up "Ready for offline" button fetches all. Phone apps bundle everything. | Precaching every land's art would make every install fetch about 30 MB before the service worker activates. |
| D14 | **Calls and badges never press on feelings.** No "I miss you", "lonely", "waiting for you" or promises before the fact ("play to wake her"). Visit-back calls are news ("Shelly found new shells"). At most one spoken review call per day; at most one badge per station (note > review > pick > tricky), and one review symbol (the napping little star). | Radesky et al. 2022 (JAMA Network Open) list parasocial pressure as manipulative design for 3-5 year olds. |
| D15 | **Every growth line states its cause** ("You remembered it on another day, so Bitsy grew"), and grown-ups can hide growth entirely. | A rule the child is never told looks intermittent from the child's side; stating the cause makes the contingency informational (Deci, Koestner and Ryan 1999). |
| D16 | **Story-problem asks are recorded as whole lines**; composition (frames plus number tokens) is used for hints, praise and number words only. | The slot rule broke natural CGI wording; a five-year-old must hear "Eight red fish play here" as one sentence. |
| D17 | **Analysis never leaves the family's device.** Playtest analysis runs in the grown-up area on the device; there is no analysis export. | The export carries the child's name by default (COPPA). |
| D18 | **Godot stays Jungle-only**, filtered by type, layout and place, never by the presence of `variant`. | The Godot build has no screen reader; the React app is the accessible build. |

## 4. Cross-system architecture

```mermaid
flowchart TB
  subgraph Data["Data (per land, lazy)"]
    LD["story/lands/&lt;land&gt;.ts<br/>places, guides, wonder flag"]
    SK["story/skills/&lt;land&gt;.ts + mastery/dag.ts<br/>skills, subject, gateways"]
    CL["content/lands/&lt;land&gt;.ts<br/>items (lazy chunk)"]
    MF["content/manifest.json<br/>id, skills, place, rung, kind (static)"]
  end
  subgraph Core["Shared engine core (W1-CORE)"]
    T["core/types.ts Activity union<br/>content/schema.ts Zod"]
    A["player/answers.ts Answer union<br/>player/caps.ts KindCaps<br/>player/guess.ts"]
    K["player/kernel.ts gradeAnswer<br/>→ subject dispatch (lazy registry)"]
  end
  subgraph Subjects["Subject engines (lazy chunks)"]
    M["math/ + scenes/math/<br/>Track, Bins, Grid, Strip, Balance,<br/>Value, Pick, Shapes, Clock"]
    R["reading/ + scenes/reading/<br/>picture choice, sorts, boxes, slides,<br/>tiles, ladders, books"]
    S["science/ + scenes/sim/ + scenes/science/<br/>sim run, sort, give, match, read, pattern"]
    SP["space/ (on science)<br/>moon, rover, daylight models; Wonder Deck"]
  end
  subgraph Play["Player (W1-PLAY) and Stage (W1-STAGE)"]
    LC["player/lifecycle.ts<br/>present → listen → attempt → predict/observe/explain<br/>→ consequence → celebrate or hint"]
    ST["game/Stage.tsx<br/>pieceArt, snapArt, overlay, onPieceVoice,<br/>consequence, select-then-target"]
    G["game/guides.ts guideForPlace<br/>themes/registry.ts themeFor(place)"]
  end
  subgraph Learn["Mastery and session"]
    SE["shell/session.ts<br/>scopePool(place) exact, why(), async land load"]
    EV["mastery/evidence.ts (rung ladders, D7)<br/>bkt, calibration, retention.isSkillDue, facts DSR"]
    CPA["player/cpa.ts tierFor (D8)"]
  end
  subgraph Persist["Persistence v4 (W1-DATA)"]
    DB["persistence/db.ts<br/>attempts + place, day, why, step, cpa, evidence<br/>creatures, memories, dens, observations"]
  end
  subgraph Rewards["One reward engine (W1-REWARD)"]
    RR["rewards/rules.ts register<br/>growth, naps, memories, friendship, dens"]
    RV["RewardCard, Spark, StationStars, Den, Sticker book"]
  end
  subgraph World["Navigation (W1-NAV, W2-NAV)"]
    NV["shell/useWorldNav.ts, world/recommend.ts<br/>LandView, WorldView, Rest, journal, errands"]
  end
  subgraph Audio["Audio (voicepacks, mixer)"]
    V["audio/lines.ts + audio/lineSources.ts<br/>packs, itemVoiceReady, Sound Voice"]
  end
  LD --> SE
  SK --> EV
  MF --> EV
  CL --> SE
  T --> K
  A --> K
  K --> M & R & S
  S --> SP
  SE --> LC
  LC --> ST
  G --> ST
  CPA --> LC
  LC -- CompletedItem --> SE
  SE --> DB
  SE --> EV
  DB -- AttemptFact --> RR
  RR --> RV
  NV --> SE
  RR --> NV
  M & R & S & RR & NV --> V
```

### 4.1 The shared contracts (binding on every spec)

| # | Contract | Shape (summary) | Owner (first wave) |
|---|---|---|---|
| C1 | Content model | `ActivityBase`: `id`, `type`, `variant?`, `skills`, `place` (required for every new item), `cpa` (minimum tier), `tiers` (supported), `rung`, `run?` (`{ id, index, length }`), `errand?`, `evidence?` (default true), `transfer?`. Catalogue key `${type}:${variant ?? "default"}`. Kinds register a `KindSpec` (skills, standards, tiers, caps, ladder, wave) in their subject's catalogue (`math/catalog.ts`, `reading/catalog.ts`, `science/catalog.ts`), all read through `content/kinds.ts`. | W1-CORE |
| C2 | Answer union | `pick {id}`, `multiPick {ids}`, `set {ids}`, `partition {bins, counts?}`, `pairs {pairs}`, `sequence {ids}`, `count {value}`, `position {value}`, `setup {controls, placed: {id, slot, turn?}[]}`, `time {h, m}`, `amount {cents}`, `practice {}`. Toucan's `sequence {value}` and `sort` become `sequence {ids}` and `partition {bins, counts}` with a golden test that every existing item grades the same. | W1-CORE |
| C3 | Grade and CompletedItem | `Grade { correct, misconceptionTag?, facts?: {key, correct}[], evidence, step?, revealed?, consequence?, rule }`. `CompletedItem { activityId, correct (first try), evidence, step?, cpa (shown tier), hints, tag?, facts?, why }` is the only thing the player hands the shell (`onCompleted`, a new optional prop beside today's `onComplete` until W1-NAV switches). | W1-CORE (types), W1-PLAY (emits), W1-SESSION (consumes) |
| C4 | Attempt log v4 | adds enum-only `place`, `day` (fixed at write; old rows fixed once at the v4 migration), `why`, `step`, `cpa`, `hints`, `tag`, `evidence`, `variant`. Strict Zod snapshot schema, version bump. `evidence: false` rows are excluded from BKT, Elo replay, solved sets, the fact scheduler, strategy records and every reward rule. | W1-DATA |
| C5 | Why | `new`, `review`, `stretch`, `challenge`, `note`, `contrast`, `practice`, `warmup`. `session.current()` stays an `Activity`; `session.why()` sits beside it. | W1-CORE |
| C6 | KindCaps | `{ guess(a), retrievalKeys(a): string[], rung(a), tiers, listenFirst, gradedSteps, constructed }`; `pGuess = clamp(1 / answerSpace, 0.05, 0.5)` for every subject. | W1-CORE |
| C7 | Lifecycle | phases carry `graded?: Grade`; `REPLAY` never grades; `HINT_REQUESTED` handled in every interactive phase; `RUN` allowed from hinting; one `holdUntil` extension of the celebration (for the reward spark); tier frozen once presenting ends; quiet-time nudges off in silent-reading and observing steps. | W1-PLAY |
| C8 | Stage seams | D9 above. Snap targets become buttons only in target mode; a tapped slot says its label; Enter/Space keep pick-up/drop, and drums use `D`/`Space` only when focus is on the drum. | W1-STAGE |
| C9 | Guide and theme resolver | `guideForPlace(activity)` → `{ cast: CastId, drawn, voiceId }`; `themeFor(place)` → board, pieces by role (sprite ids), `numberLook` (one open shared type in `themes/types.ts`), concrete noun, nouns, hint guide, sound scene. Subject packs register (`math/themes/*`, `reading/themes.ts`, `science/themes.ts`). | W1-GUIDE |
| C10 | Mastery evidence | D7. `rangeShown(skill, solved, manifestLadder)`; `solved` keyed by `(id, step)`; recall counts as meeting a strategy skill (only count-all withholds). | W1-CONTENT |
| C11 | CPA | D8; `player/cpa.ts tierFor`. Reading print tiers gated on introduced graphemes; print is optional support in the sound-only kinds. | W1-PLAY |
| C12 | Pools and sessions | `scopePool(place)` exact match (Z1); review items of the same land may be served at the serving place only when the kind has a theme there ("re-dressing"), otherwise as a review offer; `createSession` awaits the land chunk; submits made before the reward recorder loads are queued; one `isSkillDue(skill, facts, now)` used by the session, naps, badges and the map. | W1-SESSION |
| C13 | Reward feed | rewards read `AttemptFact` (from the log) plus mastery; subjects supply only `challengeItems(skill)` and slip generators; the `Why` display, the "remembered" line and every child-facing reward line live in `rewards/lines.ts`. | W1-REWARD |
| C14 | Narration | voicepacks' piece contract (VP17): every line is a list of pieces with one speaker each; enumeration is linear; story asks are whole lines (D16); phonemes never fall back to a device voice; a land is gated by `itemVoiceReady(item)`, not the whole pack; with sound muted, reading lands show a grown-up card "Turn sound on to play here". Every subject's lines register in `audio/lineSources.ts`. | W1-VOICE |
| C15 | Wonder places | `Place.wonder: true`; `countedPlaces(land)` excludes them from "helped", stickers, the recommender, the World key and land dots; they are opened by `openPlaceById` but never start a graded session; looks come back on a fixed, spaced schedule with a new detail, never random, never counted. | W1-STORY |
| C16 | Persistence | one v4 migration step: `creatures`, `memories`, `dens`, `observations`, attempt fields; `seedCreaturesFrom(snapshot, stickerSkillMap)` runs on upgrade and on importing an older backup; `now` and day indexes clamp to the largest seen (device-clock moves cannot grow a star). | W1-DATA |
| C17 | Bundle and cache | D12, D13; named budgets per subject core (≤ 25 KB), per land content (≤ 20 KB), per board (16 KB), reward chunks (≤ 18 KB), journal and world chunks (≤ 15 KB each); renderers stay top-level PascalCase in `manipulatives/` so the board budget finds them; no chunk named `index-*` except the entry. | W1-QA |

## 5. How the waves work

- **Worktrees.** Every package runs in its own git worktree on its own branch, cut from the wave's start commit.
- **Disjoint files.** A file is owned by exactly one package per wave step. A file not listed is frozen for the
  step. A package that needs a line in a file it does not own writes it as a **hand-off** (a short patch named in its
  PR) that the file's owner applies; the owner of `shell/App.tsx` in each wave is the wave's shell package.
- **Steps.** Each wave has a short `.0` step (one package: additive union members, schema, loader stubs for the
  wave's new kinds, so `tsc` is clean before parallel work starts) and a parallel `.1` step. Merge points are named
  (M1.0, M1, M1R, ...).
- **Land files.** W2-WORLD splits `story/lands.ts`, `story/skills.ts` and the land blocks of `mastery/dag.ts` into
  one file per land (`story/lands/<land>.ts`, `story/skills/<land>.ts`, `mastery/dag/<land>.ts`, each imported by an
  index the W2-WORLD package writes once). From W3 every land package owns its own land files.
- **Standard gates (every package):** `npm run verify` (typecheck, vitest, Biome lint, build, bundle budget);
  `npm run knip` clean; Playwright with `@axe-core/playwright` 0 violations on every screen the package touches, on
  the three projects `phone-landscape` (667x375, touch), `ipad` (1180x820) and `desktop-1440` (1440x900, added in
  W1-QA); screenshot baselines for those screens at those three sizes; `npm run check:fit` for any new screen;
  narration enumerable: every new child-facing string appears in `allNarrationLines()` with a speaker, and new lines
  follow the pending-batch rule (voicepacks VP4); no new `Date.now`, timer or random call in scanned reward, world or
  space folders (`rewards/noVariableRatio.test.ts`).
- **Where work runs.** **Cloud container:** all code, tests, e2e, Blender piece, picture, den and wonder renders
  (the piece kit runs headless), bundle work. **Tyler's Windows GPU machine:** narration renders (Kokoro/LibriTTS-R
  plus `toon.py`), land paintings (local Qwen-Image, `generate.py land`), natives' sprite frames
  (`queue_natives.sh`), the listening and look reviews. Each wave lists its GPU queue (§7).

## 6. The build waves

### Wave 0: settle the tree (in flight, other agents)

| Package | What | Owns | Gate |
|---|---|---|---|
| W0-AUDIO | Land the sound engine and music work now uncommitted in this tree | the files it has open: `audio/*`, `settings/*`, `player/ActivityPlayer.tsx`, `player/useActivityMachine.ts`, `interaction/scene.ts` (`setSceneTap`), `scripts/narration/workbox.ts`, `scripts/check-bundle-budget.mjs`, `parent/ParentArea.tsx`, `core/constants.ts`, `knip.json`, `package.json` | its own verify and e2e |
| W0-ART | Land the Blender piece pipeline | `game/art.tsx`, `game/boards.tsx`, `game/padArt.tsx`, `game/pieceSprites.tsx`, `scripts/blender/**`, `public/sprites/pieces/**` | its own gates |
| W0-BASE | Fix the base failures so later gates mean something: re-baseline the 4 stale `visual.spec.ts` screenshots (Windows and Linux), page the Free play seesaw tray so every stone is 56 px apart on a phone | `e2e/visual.spec.ts` baselines, `sandbox/boards.ts`, `sandbox/SandboxView.tsx` | e2e fully green on Linux and Windows |
| VP0 | The legacy sprite can never play mismatched audio (voicepacks) | `audio/sprite.ts` + test | voicepacks VP0 gate |

**Merge point M0:** all four merged; the base is green. Nothing in W1 starts before M0, because W1 edits files W0
holds.

### Wave 1: the smallest set that makes the most difference

Goal: every engine core exists once; the reward engine runs for every live skill; one reading area (Rhyme Rocks) and
one science area (Push Park) play; the math engines that unblock the most areas (Track and Bins) exist; every land can
show its own guide and pieces.

**W1.0 (one package, about 3 days; publishes its interfaces on day 1 so W1.1 can draft against them)**

| Package | Absorbs | Owns | Depends on | Gates |
|---|---|---|---|---|
| **W1-CORE** shared content model and answers | SC-01, SC-03 (types and dispatch), ME-01, ME-02 (types), RD1, ZP0 | `core/types.ts`, `core/kinds.ts` (new: `KindSpec`, `CompletedItem`, `Why`), `core/math.ts` (new: exhaustive `applyOp`; re-exports `core/garden.ts`, `core/treetops.ts`), `core/reading.ts` (new, types), `core/science.ts` (new, types; land and model unions derived from data, models a registry), `content/schema.ts` + test, `content/kinds.ts` (new), `player/answers.ts` + test (new), `player/kernel.ts`, `player/caps.ts` (new), `player/guess.ts` (new), `player/diagnose.ts`, `player/gradeSnapshot.test.ts` (new), `content/hintLibrary.ts`, `content/misconceptions.ts` (spreads subject correction tables), `game/story.ts` and `game/guides.ts` (delegating cases only), `manipulatives/abstractSentence.ts`, the shape rename in `manipulatives/SortBins.tsx`, `manipulatives/PatternStrip.tsx` and their scenes, `story/types.ts` (`Place.wonder`, `BeatKind` additions, `Beat.speaker` includes `narrator`), `math/dispatch.ts`, `reading/dispatch.ts`, `science/dispatch.ts` (lazy registries: a subject chunk registers its grader, story and theme when it loads), `shell/App.tsx` (placeholder `RENDERER_LOADERS` entries only) | M0 | `tsc` clean; every test green; golden grades identical for all 1,960 items; no behaviour change; entry chunk grows ≤ 1 KB; a static test that no app module imports `content/index.ts` eagerly from the entry graph |

**Merge point M1.0.**

**W1.1 (parallel, one worktree each)**

| Package | Absorbs | Owns | Depends on | Package-specific gates |
|---|---|---|---|---|
| **W1-PLAY** lifecycle and player | SC-02, RD3, ME-04 (reducer), ME-05 (cpa), RW-09 (player hook) | `player/lifecycle.ts`, `player/useActivityMachine.ts`, `player/ActivityPlayer.tsx`, `player/inquiry.ts` (new), `player/cpa.ts`, `player/GuideCorner.tsx`, `player/feedback/**` (adds `ConsequenceCaption.tsx`), `core/constants.ts`, their tests | M1.0 | the full transition table (C7) tested, including REPLAY, hint from predicting and explaining, RUN from hinting, tier frozen, `holdUntil`; math transitions snapshot-equal; `tierFor` simulated-learner test (D8); no timer in inquiry phases; nudges silent in reading and observing steps |
| **W1-STAGE** board seams | SC-07 (Stage), RD2, ME-03, ME-04 (layer) | `game/Stage.tsx`, `game/rolePlaceholder.tsx` (new), `interaction/scene.ts`, `interaction/snap.ts`, `interaction/geometry.ts` (rotation, dial, polygon cover), `interaction/path.ts` (new), `interaction/backends/DomBackend.tsx`, `interaction/backends/PixiBackend.tsx`, their tests | M1.0 | existing Stage and interaction tests green; a touch-only test sorts cards into every bin by tap; a slot says its label; the demo never moves an accepted piece in a graded item; `pieceArt` renders a sprite id from `game/pieceSprites.tsx` without touching `game/art.tsx` |
| **W1-GUIDE** guides and themes per place | ME-15, SC-12 (resolver part), RD7 (theme seam), the guide fix the science critique asked for | `game/guides.ts`, `game/story.ts` (`skinFor`, `CONCRETE_NOUN` and story lookups switched to `themeFor`), `game/characters/HostFace.tsx` (new, moved from `world/LandPainting.tsx`), `world/LandPainting.tsx` (import only), `themes/types.ts`, `themes/registry.ts`, `themes/index.ts` (new), `math/themes/jungle.ts`, `math/themes/reef.ts` (legacy adapter), tests | M1.0 | `themeFor` never undefined; Jungle and Reef screenshots unchanged; a test that no Jungle `AnimalId` appears on a non-Jungle play screen; hints speak in the place guide's voice outside the Jungle (Q1 default) |
| **W1-CONTENT** lazy content and rung ladders | the lazy-content work no spec owned; SC-10 (evidence hook), ME-17 (ladder part), ME-29 | `content/index.ts` (keeps an eager `CONTENT` for tests and scripts only), `content/lands/index.ts` (new, `import.meta.glob` loader), `content/lands/jungle.ts`, `content/lands/reef.ts` (new wrappers over today's generators), `content/manifest.ts`, `content/manifest.json`, `scripts/content/build-manifest.ts` (new), `mastery/evidence.ts`, `mastery/calibration.ts`, `placement/placement.ts`, `scripts/godot-data.ts` + test | M1.0 | a test that mastery state does not depend on which lands are loaded; the random-answerer property test (P(mastery) < 1% within 200 judge or pick items); evidence filter tests; Godot export content unchanged |
| **W1-SESSION** stay in the zone, why, run serving | ZP2, RD4 (session), SC-10 (session), ME-17 (core), RW-08 (hook) | `shell/session.ts`, `shell/session.test.ts`, `shell/sessionSim.test.ts` (new), `mastery/retention.ts` (`isSkillDue`, half-life argument) | M1.0 | exact-place pools over all content; runs served in order and resumable; practice selection never repeats a book within 3 items; contrast items `evidence: false`; review exposure simulation (a learner who stays in one land is offered every due review within 7 days); math sessions otherwise unchanged |
| **W1-DATA** persistence v4 | RW-03, SC-11 (store) | `persistence/db.ts`, `persistence/db.test.ts`, `persistence/transfer.ts`, `persistence/transfer.test.ts` | M1.0 | one v4 step; v3 backup imports and seeds creatures; strict schemas with caps; the Reef revocation fix (no stamp or souvenir lost after one miss); clock clamp |
| **W1-REWARD** reward engine core | RW-01, RW-02, RW-04, RW-05, RW-06, RW-07, RW-14 | `rewards/model.ts`, `creatures.ts`, `attemptView.ts`, `growth.ts`, `memories.ts`, `friendship.ts`, `friends.ts`, `rewardCatalog.ts`, `rewardTypes.ts`, `earn.ts`, `catalog.ts`, `award.ts`, `keepsakes.ts`, `derive.ts`, `events.ts`, `announce.ts`, `acknowledge.ts`, `engine.ts`, `simulate.ts`, `rules.ts`, `budget.ts`, `lines.ts`, `index.ts`, `README.md` and their tests, including `coverage.test.ts`, `copy.test.ts`, `noVariableRatio.test.ts` (its scan list is read from `rules.ts` plus a `SCANNED_DIRS` constant in the same file); `story/terms.ts` (additive) | M1.0 | tables generated from `story/lands.ts` and `SKILL_DAG` (a creature for each of the 27 live skills, a coverage test that fails when a skill lacks one); invariants of reward §7.1; copy lint bans feelings after absence and promises before the fact (D14); growth lines state their cause (D15) |
| **W1-REWARD-UI** the card, the spark, stars at stations | RW-09 (views), RW-10 (stars only) | `rewards/RewardCard.tsx`, `rewards/Spark.tsx`, `rewards/StationStars.tsx`, `rewards/useRewards.ts` and tests (new files only; the App lines are a hand-off to W1-NAV) | M1.0 (draft against W1-REWARD's interface) | the spark is silent apart from its caption unless `holdUntil` extends the beat by the measured clip; the next item's question never starts before a spoken spark ends; one star button per place (a cluster) of ≥ 56 px |
| **W1-READ** reading core and Rhyme Rocks | RD4 (readiness), RD5 (R1 subset), RD7, RD8 (picture choice), RD13 (part) | `reading/**` (phonemes, rimes, wordBank for Rhyme Rocks, tokens, caps, catalog, readiness `decodableNow`, grade, diagnose, corrections, hints, copy, labels, themes, records, lines, README), `scenes/reading/pickScene.ts`, `manipulatives/PictureChoice.tsx`, `pictures/catalog.ts`, `pictures/Picture.tsx`, `content/lands/waterfall.ts`, `e2e/reading-rhyme.spec.ts`, tests | M1.0 | Rhyme Rocks plays four variants (`rhyme_pair:match`, `:odd`, `:all` as multi-pick, `:finish`) with a variant whose guess ≤ 0.1 (`all`: every rhyme among 5 cards); the blended or target word is never played before the commit in a graded item; muted → grown-up card; mic and network spies prove no microphone and no outbound request |
| **W1-READ-ART** pictures for Rhyme Rocks (Blender, cloud) | RD6 (slice) | `scripts/blender/models/pictures/*.py` (new folder after W0-ART), `public/sprites/pictures/waterfall/**`, `pictures/manifest.json`, `pictures/size.test.ts` | W0-ART | about 60 pictures, single density, namespaced ids (`pic-nut`); their own size gate; contact sheet reviewed |
| **W1-SCI** science core and Push Park | SC-04 (push, ramp), SC-05, SC-06 (run), SC-07 (inquiry UI), SC-08 (SimRun), SC-09b (Push Park) | `science/**` (catalog, grade, diagnose, misconceptions, hints, praise, tiers, evidence, story, themes for Push Park, lines, `SimPlayback.tsx`, `ui/InquiryFrame.tsx`, `ui/ChoiceCards.tsx`, `ui/ControlTray.tsx`), `scenes/sim/types.ts`, `scenes/sim/push.ts` (push and a rope pull), `scenes/sim/ramp.ts`, `scenes/sim/determinism.test.ts`, `scenes/science/runScene.ts`, `manipulatives/SimRun.tsx`, `content/lands/canyon.ts`, `e2e/science-push-park.spec.ts`, tests | M1.0 | Push Park plays with push and pull, at least 3 variants, two graded step kinds and a transfer item per skill; predict is never graded at the concrete tier; Watch again never grades; every control has an icon, a shape and a spoken label; reduced motion shows a still before and after; a full loop passes with spoken cues and icons only |
| **W1-MATH** the two engines that unblock the most areas | ME-07, ME-08, ME-04 (consequence), ME-16 (Jungle/Reef copy), ME-21/ME-22 (floors only) | `math/catalog.ts`, `math/consequence.ts`, `math/copy.ts`, `math/stories/jungle.ts`, `math/stories/reef.ts`, `scenes/math/trackScene.ts`, `scenes/math/binsScene.ts`, `manipulatives/Track.tsx`, `manipulatives/Bins.tsx` (new), wrappers: `scenes/numberLineScene.ts`, `scenes/numberPathScene.ts`, `scenes/numberBondScene.ts`, `scenes/barModelScene.ts`, `manipulatives/NumberLine.tsx`, `manipulatives/NumberPath.tsx`, `manipulatives/NumberBond.tsx`, `manipulatives/BarModel.tsx`, `manipulatives/SortBins.tsx`; generator top-ups in `content/generators.ts`, `content/gardenGenerators.ts`, `content/treetopsItems.ts` | M1.0 | old scene tests green through the wrappers; every live kind at its item floor (make_ten and ten_frame_build:chain reach 12); Track lengths and Bins graphs/groups round-trip at every tier; the consequence shows direction and rough size only until the narrowed rung; compare problems express difference, larger and smaller unknowns |
| **W1-STORY** story moments in every land, counted places, the first new areas live | ZP4, ZP5 (W1 subset), SU-01 (wonder flag only) | `story/progress.ts`, `story/story.test.ts`, `story/lands.ts`, `story/skills.ts`, `mastery/dag.ts` (`SKILL_SUBJECT`; `reading.pa.rhyme`, `science.phys.push_pull`, `science.phys.ramps` move into `SKILL_DAG`) | M1.0 | `countedPlaces`; linear `allStoryPieces()` under 50 ms with every place live; arrival by the land's host on the first visit by any route; Word Waterfall and Tinker Canyon open with one live place each; no "miss you" lines |
| **W1-NAV** navigation shell (sole owner of `shell/App.tsx` from M1.0 to M1R) | ZP1, ZP3, ZP7 (part), ZP12 (Rest) | `shell/App.tsx`, `shell/App.test.tsx`, `shell/useWorldNav.ts`, `world/memory.ts`, `world/routes.ts`, `world/recommend.ts`, `world/calls.ts`, `world/LandView.tsx`, `world/WorldView.tsx`, `worldmap/WorldMapView.tsx`, `world/RestView.tsx`, `world/OfferBadges.tsx`, `world/HearButton.tsx` (new), `world/state.ts` (`hostLine`), `world/copy.test.ts`, tests | M1.0 | App.tsx net shorter; hear-first ear button (≥ 56 px) on every station and arrow; no compass words in speech; every visit (6-8 items, or the end of a place visit) offers Rest; at most one badge per station; switches App to `onCompleted` and wires the reward views from W1-REWARD-UI |
| **W1-VOICE** narration sources and the piece contract | voicepacks VP1, VP17, VP5 (readiness), VP11 (sounds slots) | as voicepacks §10 assigns, plus `audio/lineSources.ts` (new registry listing `reading/lines`, `science/lines`, `rewards/lines`, `world/lines`, `math/lines`) | M1.0 | every W1 string enumerated; `itemVoiceReady(item)`; muted behaviour; story pieces linear |
| **W1-QA** test projects, budgets, caching | ZP15, RD17, SC-15, ME-28 (infra parts) | `playwright.config.ts` (`desktop-1440`), `e2e/helpers/spies.ts` (mic, network, audio), `e2e/privacy.spec.ts`, `e2e/offline.spec.ts`, `scripts/mobile/fit-check.mjs`, `scripts/check-bundle-budget.mjs` (named budgets, C17), `scripts/narration/workbox.ts` + test (per-land runtime caching, D13), `lighthouserc.json`, `knip.json`, `package.json` (scripts and the `@capacitor/app` dependency for Android Back) | M1.0 | the new budgets fail a planted oversize chunk; offline e2e opens a land the child has never visited after "Ready for offline"; privacy e2e sees zero third-party requests |

**Merge point M1** (merge order: STAGE, PLAY, GUIDE, CONTENT, DATA, SESSION, STORY, VOICE, QA, REWARD, REWARD-UI,
MATH, READ, READ-ART, SCI, then NAV last because it wires App).

**W1 release gate M1R:** Rhyme Rocks and Push Park pass their e2e with axe on all three sizes; Dash and Bruno are
drawn; their narration (Sound Voice words, Dash's and Bruno's lines) is rendered and passed the listening gate; the
reward engine shows little stars for all 27 live skills plus the three new ones; Tyler plays both new areas.

### Wave 2: finish the first lands of each subject

| Package | Absorbs | Owns | Gates |
|---|---|---|---|
| **W2-CORE** (step 2.0) | additive kinds for W2 | `core/*.ts` types, `content/schema.ts`, `player/caps.ts` rows, `shell/App.tsx` loader stubs | `tsc` clean before 2.1 |
| **W2-READ** the rest of Word Waterfall | RD9 (boxes), RD10 (drums, slides), RD8 (sound sort on Bins), RD13 | `reading/**`, `scenes/reading/{boxScene,drumScene,slideScene,swapScene}.ts`, `manipulatives/{SoundBoxes,SyllableDrums,SoundSlide,SoundSwap}.tsx`, `content/lands/waterfall.ts`, `e2e/reading-waterfall.spec.ts` | Drum Ledge, Sound Pools, Slide Rapids, Box Bridge (more planks than sounds, no pauses in the stretched word, 3 variants), Swap Spring all play; tiles silent at the abstract tier; whole words only after the commit |
| **W2-READ-ART** | RD6 (R1) | `public/sprites/pictures/waterfall/**`, `scripts/blender/models/pictures/*.py`, `pictures/manifest.json` | every R1 word has a picture |
| **W2-SCI** Tinker Canyon Wave C and two Grove areas | SC-04, SC-06, SC-08, SC-09a/b, SC-11 (page), SC-14 | `science/**`, `scenes/sim/{shade,torch,heat}.ts`, `scenes/science/{sortScene,giveScene,matchScene}.ts`, `manipulatives/{GiveTokens,MatchPairs,ReadChart}.tsx`, the science themes of `manipulatives/SortBins.tsx` (extending the shared board), `story/ObservationsPage.tsx`, `sandbox/scienceBoards.ts`, `content/lands/{canyon,grove}.ts`, `e2e/science-{canyon,grove}.spec.ts` | Warm Ledge (seedling-free, the solar-cooker egg), Glow Cave (unlit pieces named "something in the dark"), Materials Market, Needs Garden (with a child recipient), Habitat Hills (two-habitat comparison) play; give items graded on Done; CPA per non-sim family rendered at every tier |
| **W2-MATH** every Jungle and Reef area to 3+ kinds; Strip, Balance, Value, Pick | ME-09 to ME-12, ME-21, ME-22 | `scenes/math/{stripScene,balanceScene,valueScene,pickScene}.ts`, `manipulatives/{Strip,Balance,Value,Pick}.tsx`, wrappers over today's balance, base-ten, counters, fact and quick-look files, `content/math/{jungle,reef}.ts`, `math/stories/*`, `content/lands/{jungle,reef}.ts` | §4.1 Jungle and Reef rows play; quick looks have a non-visual path (step through the groups, `evidence: false` for subitize) |
| **W2-REWARD** dens, sticker book, grown-up rules | RW-10, RW-11, RW-13 | `rewards/{dens,denArrange,DenView,DenHall,StickerBookView,ChooserView,ScrapbookView,FriendGarland,rewardArt}.tsx/ts`, `parent/{ProgressReport,RewardRules,Certificate}.tsx`, `progress/summaries.ts`, `settings/settings.ts`, `settings/SettingsView.tsx` (`growthShown`, `napsShown`) | fallback dens for every open land; one sticker section per open land; every rule shown to grown-ups |
| **W2-WORLD** world data and the land-file split | ZP5, SU-01 | `story/lands/*.ts`, `story/skills/*.ts`, `mastery/dag/*.ts` and their index files (the split), `story/build.ts` (leaf helpers `s` and `guide`), `story/space.ts`, `story/spaceSkills.ts`, `world/graph.ts`, `world/land-maps.json`, `game/characters/types.ts`, `game/characters/roster.ts`, every count pin test | 17 lands, 25 paths; Starlit Space re-scoped (D4); Clean Pond Hill; Folktale Farm, Dino Valley and Observatory Peak charted; farewells point only to neighbours; a test that imports `story/lands` alone |
| **W2-NAV** journal, errands, signposts, rituals | ZP8, ZP9, ZP10, ZP11, ZP12 | `story/journal/**`, `story/JournalView.tsx`, `story/StoryMoment.tsx`, `world/{errands,errandState,NoteCard,errandPrelude,Signposts,Trip,vehicles,TripVehicle,rituals}.ts(x)`, `content/errands/jungleReef.ts`, `shell/rituals.ts`, `public/sprites/vehicles/**` | journal fits 667x375 with 4 tabs (subject pages inside Lands); two errands whose receiving task cannot be solved without the note; Star Map shows only walked paths; a review offer stays on a land page until taken, spoken at most once a day |
| **W2-SHELL** | the App owner for W2 | `shell/App.tsx`, `shell/App.test.tsx`; deletes `rewards/FriendshipMoment.tsx`, `rewards/MyJungleView.tsx`, `rewards/CollectionView.tsx` with their imports | App test pins the new settings keys |
| **W2-QA** | | `scripts/mobile/fit-check.mjs`, `scripts/check-bundle-budget.mjs`, baselines | as standard |

**Merge point M2; release M2R** after the GPU queue for W2 (§7).

### Wave 3: measurement, letters, the rest of science, space begins

| Package | Absorbs | Gates (owned files are the package's land files plus its engine files) |
|---|---|---|
| W3-CORE (3.0) | additive kinds | `tsc` clean |
| W3-MATH-SKY | ME-14 (Clock), ME-23 | Cloud Meadow, Kite Ridge, Balloon Port, Sundial Peak play; `manipulatives/Clock.tsx`, `content/lands/sky.ts`, `math/themes/sky.ts`, `story/lands/sky.ts` |
| W3-MATH-MOUNTAINS | ME-25 | Switchback Trail, Pine Hollow, Snow Lodge, Summit Market play (US coins); `content/lands/mountains.ts`, `math/themes/mountains.ts`, `story/lands/mountains.ts` |
| W3-READ-ORCHARD | RD14 (letters, tiles, ladder), RD9 (rest) | Letter Garden, Tile Workshop, Word Ladder, Swap Spring's letters variant; letter sets advance by evidence (D7); `content/lands/orchard.ts`, `reading/sets.ts`, `story/lands/orchard.ts` |
| W3-SCI-GROVE-WETLANDS | SC-09a (D2), SC-09c, Clean Pond Hill | Seed Trail (seedlings), Family Nest, Weather Tower (with a Weather Diary co-play card), Water Map Bay, Washaway Banks, Clean Pond Hill; Drum Hollow (signal design variant); `content/lands/{grove,wetlands,canyon}.ts`, `story/lands/{grove,wetlands}.ts` |
| W3-SPACE-A | SU-08 (reduced), SU-09, SU-11 | Planet Parade's Wonder Deck (orrery with spread starting angles, planets compared in pairs, star dots spread for 56 px, globe as a still with the Home Sky inset), the Star Rocket parked at Planet Parade; `space/**`, `content/lands/space.ts` (empty graded pool), `story/lands/space.ts` |
| W3-SPACE-B | SU-02 to SU-05, SU-07 (Rocket Yard) | Rocket Yard plays (build a rover, test on two grounds for strengths and weaknesses) |
| W3-NAV | world additions for new lands | signposts and trips for the opened lands |
| W3-SHELL, W3-QA | App owner; budgets | |

### Wave 4: K-2 complete

| Package | What |
|---|---|
| W4-MATH-DESERT | ME-13 (Shapes), ME-24, Acacia Shade (ME-26 part): Oasis, Cactus Garden, Dune Ridge, Sunset Tent, Acacia Shade. The K-2 math catalogue is complete. |
| W4-READ-TOWN | RD11, RD15: Sight Word Stones, Picture Match Market, Act-It-Out Stage, Echo Library (practice reads modelled as a run, not tiers; its graded skill is word recognition in connected text), Vowel Switch, Digraph Docks; 36 decodable books with -s and s as /z/ introduced at sets 3-4 |
| W4-READ-COMP | the reading comprehension kit (§6.2): Folktale Farm (5 areas) and Dino Valley (4 areas), read-aloud books by the guides; Orbit's ungraded Sky Books at Planet Parade on the same mini-book kit |
| W4-SPACE-C | Comet Slide, Moon Garden, Star Bridge (sky models with 180° rotation for the south, neutral landmarks, the child's own day) |
| W4-SHELL, W4-QA | |

### Wave 5: after K-2

| Package | What |
|---|---|
| W5-TRICKY | the tricky game across every subject (reward-owned; math slips, reading and science transfer items supplied by subjects) |
| W5-G3 | Grade 3 after Q2: Waterhole, Termite Towers, Baobab Bridge, Polar Ice's 4 areas, Observatory Peak's 4 areas; `Op` widened through `applyOp` |
| W5-READ-MILL | Syllable Mill (R4), letter sets 11-12 |
| W5-SHELL, W5-QA | |

### 6.1 What each wave opens

| Wave | Areas newly playable | Playable after the wave |
|---|---|---|
| now | 11 (Jungle 7, Reef 4) | 11 |
| W1 | Rhyme Rocks, Push Park | 13 |
| W2 | Drum Ledge, Sound Pools, Slide Rapids, Box Bridge, Swap Spring; Warm Ledge, Glow Cave, Materials Market, Needs Garden, Habitat Hills | 23 |
| W3 | Sky Isles 4, Snowy Mountains 4, Letter Garden, Tile Workshop, Word Ladder, Seed Trail, Family Nest, Drum Hollow, Wetlands 4 (with Clean Pond Hill), Planet Parade (wonder), Rocket Yard | 43 |
| W4 | Desert 4, Acacia Shade, Storybook Town 4, Vowel Switch, Digraph Docks, Folktale Farm 5, Dino Valley 4, Comet Slide, Moon Garden, Star Bridge | 66 |
| W5 | Savanna 3, Polar Ice 4, Observatory Peak 4 (post-v1), Syllable Mill | 78 |

The notebook holds the per-area table and recomputes these counts.

### 6.2 Reading comprehension, fact books and space reading (one owner)

The reading spec builds the foundational strand (RF) and the mini-book kit; it does not build comprehension. The
comprehension strand has one owner, **W4-READ-COMP**, on the reading engine's kit: R17 `story_sequence`, R18
`story_who_where`, R19 `listen_detail`, R20 `word_sort`, R21 `act_word` (Folktale Farm) and R22 `fact_detail`, R23
`text_feature`, R24 `main_topic`, R25 `two_texts` (Dino Valley), with the standards corrected in the zones spec's
revision 4 (no RI.K.6 for labels; SL.K.3 is not claimed by a picture pick). Books are read aloud page by page by the
area's guide (Q5), pages never auto-turn, and print is optional, so a pre-reader plays every area (Takacs, Swart and
Bus 2015 for the picture-book design). **Space reading:** Orbit's Sky Books (the Sun, the Moon, the planets, life on
the space station) are ungraded wonder books at Planet Parade on the same kit, so universe content also reaches the
reading strand without breaking the stay-in-zone rule. **Errand items** are generated by each subject's own
families (math `banana_count`, `pearl_tower`; reading `drum_beats` redesigned in the zones spec; science
`fin_lengths`), and every errand's receiving task needs the carried data. **Challenge and transfer pools** for the
tricky game are supplied by each subject package as `challengeItems(skill)` (C13) in the wave that opens the skill.

## 7. Cloud container versus Tyler's GPU machine

| Wave | Cloud container (code, tests, Blender) | Tyler's Windows GPU machine |
|---|---|---|
| W0 | merges, baselines (Linux) | Windows baselines; next narration render after VP0 |
| W1 | every W1 package; Blender pictures for Rhyme Rocks; Push Park piece sprites (carts, ramps, ropes) | Dash and Bruno sprite frames (`queue_natives.sh`); narration: the Sound Voice words for Rhyme Rocks, Dash's and Bruno's lines, all 30 little stars' lines, the Reef's hints re-voiced in the reef guides' voices (Q1); listening gate |
| W2 | engines, content, dens (Blender), vehicles (Blender), R1 pictures | Kip, Paddle, Sal, Ripple, Nell, Sunny, Ringo, Patch, Dottie, Clover frames; narration for those places; Folktale Farm and Dino Valley paintings (they are new lands) |
| W3 | Sky, Mountains, Orchard, science D2, space A and B; space pieces, wonder art and rocket parts (Blender) | Sky, Mountains, Orchard, Grove, Wetlands and Space natives (including Tardi); narration; the Rocket Yard stage measured on the painting |
| W4 | Desert, Town, comprehension kit, sky boards | Desert, Town, Farm and Dino Valley natives; books narrated by their guides; listening gates |
| W5 | Grade 3 engines and content | Savanna, Polar and Observatory Peak natives and painting |

## 8. Risks that cut across the specs

| # | Risk | Handling |
|---|---|---|
| X1 | The bundle runs out before K-2 is complete. | D12 and C17: no subject code in the entry; per-chunk budgets; any re-baseline is Q6. |
| X2 | The GPU queue (natives, narration, paintings) is the critical path; code is ready weeks earlier. | Waves release on M*R gates; cloud work continues into the next wave; GPU queues are listed per wave and start at the previous wave's merge point. |
| X3 | The shared core takes longer than three days and blocks everyone. | W1-CORE publishes its interfaces on day 1; W1.1 packages draft against them; only merging waits. |
| X4 | Children over-collect (rewards become the goal). | D14, D15; Q11's grown-up switch; a release gate in the family playtest compares free-choice play with rewards shown and hidden. |
| X5 | Two specs drift again. | This plan's contracts C1-C17 are the single source; every spec's revision-4 section points here; a docs test greps the specs for the retired names (`retrievalKey` singular, `sequence {value}`, `sort` answer, `Spindle`, `S21` for space). |
| X6 | iOS Safari evicts storage after 7 days when the app is not installed. | Before the first little star comes home, grown-ups on iOS Safari see an add-to-Home-Screen and backup prompt (Q17). |

## 9. The new-land checklist (definition of done)

A themed land opens only when every line holds:

1. Data: `story/lands/<land>.ts`, `story/skills/<land>.ts`, `mastery/dag/<land>.ts`; one home per skill; prerequisites
   only from earlier lands; farewells point only to neighbours.
2. Painting at the Jungle's level (`generate.py land <id>`, chosen and measured by hand), stages in `land-maps.json`.
3. Natives: 4-6 real animals with sourced facts, frames drawn, `DRAWN_NATIVES` updated, a `voices.json` row each.
4. Boards: every area has 3+ `type:variant` kinds on existing engines (or a named engine package), CPA at every tier.
5. Pieces: Blender sprites for every piece role, themed to the land; numbers in the land's number look.
6. Sound scene and music sheet (audio spec).
7. Zone manifest passes Z1-Z4; errands into and out of the land carry needed data.
8. Rewards: creatures, family, den, gifts, souvenir, tricky game rows generated and covered.
9. Narration rendered and passed the listening gate; `itemVoiceReady` for every item.
10. Tests: e2e with axe at the three sizes, fit check, bundle budget, screenshots; Tyler plays it.

## 10. Open questions for Tyler (each ships with its default if unanswered)

| # | Question | Default that ships |
|---|---|---|
| Q1 | Outside the Jungle, does each place's own animal give hints, praise and calm-down in its own voice (Newton stays the Jungle's)? | Yes. |
| Q2 | Build Grade 3 (Savanna's upper areas, Polar Ice, Observatory Peak)? | Yes, last (W5), Observatory Peak post-v1. |
| Q3 | Starlit Space becomes a K-2 science land of five areas, its Grade 3 math moves to Observatory Peak, and Sun & Moon Hill becomes Clean Pond Hill? (merges science Q9, zones Q1 and Q11, space Q3) | Yes. |
| Q4 | Add Folktale Farm and Dino Valley (reading), with Dino Valley's guides living animals and dinosaurs only in books and fossils? | Yes. |
| Q5 | Who reads book pages and sentences: each area's guide in its cartoon voice, with the human Sound Voice kept for phonemes and target words? (Tyler asked for voices "not actual human like".) | Guides read pages; the Sound Voice says only sounds and target words. |
| Q6 | May the total JS budget be re-baselined once (measured + 15%) when W3 lands, if the per-chunk plan is not enough? | No re-baseline before W3; then yes, once, with the measured numbers shown. |
| Q7 | Build the "Say it, hear it" microphone option? | Not built. |
| Q8 | Story-problem asks recorded as whole lines (more GPU time) instead of composed? | Whole lines. |
| Q9 | Quick looks: may the child hide the picture themselves when ready (no timer), so it becomes a memory task? | Yes, as an optional button. |
| Q10 | Which themed land comes next after the 17? | Ocean Deep (science: ocean life), built with the §9 checklist after v1. |
| Q11 | Show growth and naps to the child? | Yes; grown-ups can hide either. |
| Q12 | Allow `www.nextgenscience.org`, `tea.texas.gov` and NASA pages in the session's network so standards and facts are quoted exactly? | Until allowed, wording is marked "to verify" and blocks that land's release, not its build. |
| Q13 | Sky setting: north, south, or near the equator (no location read)? | Three choices; near the equator hides daylight-by-season items. |
| Q14 | Fold the Facts Garden into each little star's per-fact view? | Yes. |
| Q15 | Spot the slip as the tricky game's "help your little star" round, at mastery? | Yes. |
| Q16 | Haptics on Android (needs the VIBRATE permission and a store note)? | No haptics. |
| Q17 | On iOS Safari without install, prompt grown-ups to add to Home Screen and back up before the first little star? | Yes. |
| Q18 | Land art cached per land on first entry, with a grown-up "Ready for offline" button? | Yes. |
| Q19 | Keep every journal entry (old ones summarised per variant after 30)? | Yes, nothing deleted. |
| Q20 | US coins only in Summit Market? | Yes. |
| Q21 | Andika for printed reading text, Atkinson for everything else? | Yes. |
| Q22 | Reading letter-set order: continuous sounds first, -s and s as /z/ at sets 3-4? | Yes. |
| Q23 | A private, never-shown response time to inform fact scheduling only? | No; facts are labelled "accuracy, spaced" in the grown-ups' key. |
| Q24 | Rocket Yard's guide is Tardi the Water Bear (space-flown tardigrades came home alive), not Spindle the spider? | Tardi. |
| Q25 | May a decayed prerequisite from another land be reviewed in the current land's look (re-dressed), instead of only through a review offer that leads to its home place? | No; a review offer stays on every land page until taken. |

## 11. Where each critique issue went

Every spec's revision-4 section lists each high and medium issue with its resolution and the wave and package that
implement it. The cross-cutting issues resolved here are:

- Ownership conflicts across specs (all six critiques): §5 and §6 (one owner per file per step, hand-offs, a `.0`
  step per wave, land files split in W2).
- Bundle and caching (reading, science, math, space, rewards, zones): D12, D13, C17, W1-QA.
- Guides and themes for undrawn animals (science, math, space): D10, D11, C9, W1-GUIDE.
- Mastery by guessing or exposure (reading, math, science): D7, C10, W1-CONTENT's property test.
- CPA reachability (reading, math, science): D8, C11, W1-PLAY.
- Parasocial pressure and promises (zones, rewards, space): D14, W1-REWARD's lint, W1-NAV, W1-STORY.
- The exponential story enumeration (zones): C14, W1-STORY.
- Duplicated reward systems (math, rewards): D2.
- Space designed twice and kind-id collisions (zones, space, science): D4; kind ids are S22-S26 for space, S21 stays
  "dress for the weather"; the zones spec's §4.3 now points to the space spec.
- COPPA in playtest analysis (math): D17.
