# The reward and practice-motivation engine: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29, second pass. Nothing in this spec is built yet.
- **What the second pass changed:** every repository claim was re-read against the working tree (several line
  numbers were wrong and are fixed; the catalogue now holds 48 items, not 45, because Octopus Cave opened); the
  research was re-searched, so most findings and app facts are now (S); three findings were added that change the
  design (storage and retrieval strength, §2.2; material rewards for helping, §2.1; spacing in young children, §2.2);
  and four sections are new: the rule register (§3.19), the sound and animation budget (§3.10.5), the snapshot caps
  (§3.11.3) and the journal seam (§3.15).
- **Asked for by:** Tyler, *"...the reward engine system needs to be implemented meticulously and sagaciously that
  will want kids to continue playing and repeating activities to sharpen their knowledge"* (2026-11-29). His
  standing rules also apply: every number and piece belongs to its environment; every land has its own animals,
  voices and painted art at the Jungle's level of detail; every board and piece gets Blender-rendered,
  environment-themed art.
- **Scope:** what a child owns, sees grow and is thanked for, in every land and every subject; why a child comes
  back and repeats a skill they already know; what grown-ups see. It covers the living record of each skill (a
  small starlight creature per skill that grows with spaced remembering and naps when a review is due), friendships
  with each place's guide, owned items (stickers, gifts, souvenirs, backgrounds, themes, companions), each land's
  den, the "tricky game" for mastered skills, celebrations, the grown-up report, data, tests and the build plan.
- **Out of scope** (sibling specs own them; §3.15 lists the seams): the activity engines (`math-engine-upgrade.md`,
  `reading-engine.md`, `science-engine.md`), the journal, Star Map, errands, offers and the Rest ritual
  (`zones-and-paths.md`), voice packs (`voicepacks.md`), music and effects (`audio-music-sfx.md`), the Blender piece
  pipeline (`docs/product/piece-art-pipeline.md`).
- **Reads with:** `CLAUDE.md` (non-negotiables), `docs/product/expansion-plan.md` §4 (the first rewards plan),
  `docs/design/story-bible.md` §2, §5, §8, §9 (lore, progression rules, the feature list, what we refuse),
  `docs/plans/longevity/evidence-without-tracking.md` §5.1-5.2 (Attempt v2 and the grown-up report),
  `docs/plans/longevity/stores-and-compliance.md` D6 (Android backup stays on).
- **Supersedes:**
  - expansion-plan §4 earning rules `activitiesCompleted` and `keptGoing` (counts of volume and of hint use). They
    are replaced by spaced growth and per-place friendship memories (§2.1, §3.7). `friendHearts` becomes friendship
    depth (§3.7).
  - expansion-plan §4 "every locked item shows its rule in plain words" **for the child**. Grown-ups see every rule;
    the child hears a curiosity line instead of a contingency (§3.10.4). This resolves the conflict with
    story-bible §8 "Rewards are surprises after the fact".
  - `rewards/FriendshipMoment.tsx` (a banner that hides after 4.5 s, `FRIENDSHIP_SHOW_MS`): replaced by a card the
    child dismisses (§3.10).
  - The Jungle-only friendship hearts in `rewards/friends.ts` for place guides: replaced by memories (§3.7). The
    Jungle friends with no place of their own (Newton, Echo, Journey) keep today's heart rule (§3.7.4).

**Evidence labels.** (S) checked with a web search in this session. (C) checked in a sibling spec, which is named.
(R) read in this repository, with a file and line. (M) from memory, not re-checked: verify before quoting.
(U) my inference, estimate or simulation. The second pass re-searched the research and the apps; what is still (M)
is listed at the end of §10.

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the critique of the second pass and is **binding**: where it disagrees with a later section it
wins, and where it disagrees with the whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md`) the plan wins. This
spec is now **the one reward engine** for every subject (plan D2): math's Facts Garden becomes each little star's
per-fact view, math's Spot the slip becomes the tricky game's "help your little star" round, and the `Why` union,
the "You remembered" line and every child-facing reward line live here. The RW packages in §8 run inside W1-REWARD,
W1-REWARD-UI, W1-DATA, W2-REWARD and W5-TRICKY.

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | "Today" content is stale (14 skills, 48 items) | At HEAD 27 skills play in 11 places with 11 guides; the catalogue formula gives 65 items. Every "today" table (§4.1 creatures, §4.3 gifts, §4.5 tricky games, §3.7.4 memories, §3.8 and §6.1 counts) is **generated** from `story/lands.ts` and `SKILL_DAG` by `rewards/creatures.ts` and the catalogue, and `rewards/coverage.test.ts` fails when a live skill or place lacks a row, so the tables cannot drift again. The 13 skills without rows (Jaguar Rocks, Toucan Treetops, Hammock Hollow, Coral Garden) get theirs in W1-REWARD. The revocation fix covers every skill without a Wonderling, not only the Reef's. | W1-REWARD |
| H2 | "The spark adds 0 ms" cannot be built | W1-PLAY adds one seam to `useActivityMachine`: a pending `holdUntil` event may extend the celebration once, carrying the spark clip's measured length. The spark is silent apart from its caption by default; it speaks only when the extension is granted. §3.10.5 is restated against the real beat (the longer of the guide's celebration animation, 1,500-3,500 ms, and the praise hold, capped at `PRAISE_HOLD_CAP_MS`), not `CELEBRATE_MS`. Invariant 20: the next item's question never starts before a spoken spark clip ends. | W1-PLAY, W1-REWARD-UI |
| H3 | Parasocial pressure and promises before the fact | Plan D14. No signal after an absence or tied to a nap names a feeling of the guide's; the zones spec's heart badge and "I miss you!" are removed (zones revision 4 H1), and `rewards/copy.test.ts` lints their lines too. Invitations carry no promise: "Shh, Bitsy is napping. Shall we play at Shell Beach?". Banned: "to wake", "wake up when you", "if you play", "so she will". The peek glimmer is dropped. The family playtest's release gate records worry words and "how do I get" questions. | W1-REWARD, W1-STORY |
| H4 | Packages are not disjoint; circular dependencies | Deleting `FriendshipMoment.tsx`, `MyJungleView.tsx` and `CollectionView.tsx` happens in W2-SHELL, the package that owns `shell/App.tsx` in W2, with `rewards/friends.test.ts` updated there. `rewards/noVariableRatio.test.ts` has one owner (W1-REWARD); its scan reads the files in `RULES` plus a `SCANNED_DIRS` list in the same file, and math, zones and space ask for additions as hand-offs. Coverage invariants 10 and 11 split: each package tests its own coverage, and the whole-world coverage runs in each wave's QA package. RW-07's register lists only files that exist in its wave. Session simulations run through the real session in W1-SESSION's `shell/sessionSim.test.ts`. `seedCreatures` takes the sticker-to-skill map as an argument, so persistence never imports rewards. `rewards/lines.ts` is the single source of child copy. Owners named: `worldmap/WorldMapView.tsx` (W1-NAV), `rewards/index.ts` (W1-REWARD), the `onCompleted` signature (W1-PLAY, plan C3). | plan §6 |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | The variable-ratio defence covers only randomness | §5.3.1 now argues interval schedules too. Every growth step is shown with its cause ("You remembered it on another day, so Bitsy grew"), and a test fails if a stage step renders without that line (plan D15). **Partial disagreement on daily play:** growth is gated on calendar spacing because spacing is what strengthens memory (Cepeda et al. 2008), so a daily player reaches a stage in fewer days (1, 4, 11, 25) than a weekly player (7, 14, 21, 35) but needs **more sessions** for it (25 against 5); per session, daily play earns nothing extra, so there is no pull to come back daily. Grown-ups can hide growth (`growthShown`, plan Q11). Release gate: the family playtest compares free-choice play with growth shown and hidden. |
| M2 | Bundle plan covers only the entry | Named budgets (plan C17): reward engine chunk ≤ 18 KB, reward views ≤ 15 KB each. `useRewards` and `announce` load behind a lazy boundary; submits made before the recorder loads are queued and replayed in order; the `creatures` keys are read at boot (a few hundred bytes) so `earned` never falls back. |
| M3 | Naps and the session can disagree | One `isSkillDue(skill, facts, now)` in `mastery/retention.ts` (W1-SESSION) serves the session's review score, App's due review, the map and `isNapping`; for fact-only skills it uses the facts' DSR. Invariant: every napping skill has an item its place's session will serve next as a review. |
| M4 | Each skill's rewards run out | After starlight each remembering lengthens the star's awake time (its next nap comes later, from DSR stability), and the den's light reflects how much is remembered now, never a count. Seams: reading's bookshelf is a neutral history (reading revision 4 M11); science's observation journal is read only. One cross-subject table of entry points: the tricky badge is the only challenge entry (no "Harder, please"), threshold mastery 0.95; waking napping stars is the only review entry; the per-fact view lives inside the star; at most one signal per station card. |
| M5 | iOS Safari deletes storage after 7 days | Cited from voicepacks §5 as (C). On iOS Safari without install, grown-ups see an add-to-Home-Screen and backup prompt before the first little star comes home (plan Q17); risk 5 gains the eviction case and a test plan. The certificate uses `@capacitor/share` in the apps and a download on the web. |
| M6 | Up to 5 star buttons at one station | A station cluster: one button of ≥ 56 px per place opens its stars; its shape shows how many are home and asleep (never a numeral). The Jungle map and the land pages with stars join `check:fit` on all 6 phone sizes; `worldmap/WorldMapView.tsx` belongs to W1-NAV. |

### Low issues

`dayIndex` and `now` clamp to the largest value seen; future-dated rows never count for growth; old rows' `day` is
fixed once at the v4 migration. Invariant 19 reads "every function named in `RULES` is exported, pure and tested".
Importing a v3 backup runs `seedCreaturesFrom(snapshot, stickerSkillMap)`. The stage word "bright" becomes "glowing".
`own_way` needs a lower-tier first try at that place before an abstract one. A den detour keeps the session alive and
returns to the same item (an e2e step checks it).

---

## 0. In one paragraph

Every skill a child can learn has a **little star**: a small starlight creature (a Wonderling for math, a Wordling for
reading, a Wonderling for science) that hides in its place until the child truly knows the idea, then comes home to
that land's **den**. It is the child's living record of what they know. It **grows** only when the child remembers
the idea on a later day, with the gaps getting longer each time (1, 3, 7, then 14 days at least), so five stages take
25 days or more and no amount of play in one sitting can rush it. When a review is due, the little star **naps**,
content and cosy, and playing with that idea again wakes it. It never shrinks, never gets hungry, sad or sick, and
nothing is ever taken back. Each place's guide keeps a short **scrapbook of memories** with the child (the day you met,
the day you kept trying, the day you did it with just numbers, the day you remembered it later), and the friendship
deepens with those, not with volume. A mastered place offers its guide's **tricky game** (harder numbers, a new
context, or the little star itself trying and slipping so the child can help), and the first success teaches the
little star a trick. Size and sleep mean two different things on purpose: how big a little star is shows how well the
idea is stored (it only ever grows), and whether it is awake shows how easy the idea is to recall right now (it dips
with time and comes back with one try). This is Bjork and Bjork's split between storage strength and retrieval
strength, drawn as a creature. Gifts, souvenirs, stickers, backgrounds and themes are earned by mastery alone, built
automatically for every land from `story/lands.ts`. Nothing is promised in advance: the child hears what they did and
what it shows, after the fact. Every rule is a pure function of the attempt log and mastery, every high-water mark is
stored so nothing is lost, and grown-ups see every rule and a plain-words progress report.

### 0.1 Decisions in one page

| Question | Decision | Why |
|---|---|---|
| What is the living thing? | One **little star** per skill. Math: Wonderling. Reading: Wordling. Science (and Starlit Space): Wonderling. Each is composited from layers: the family's body for its stage, the skill's emblem and tint, the land's accessory (a leaf hat in the Jungle, a shell in the Reef). | Lore says a Wonderling comes out of hiding when a child truly understands its idea (story-bible §2). Layers make every skill in every land look like it belongs there without one hand-made creature per skill. |
| Where does it live? | In its own land: beside its guide on the land page, and in the land's **den** (Jungle Treehouse, Reef Grotto, ...). A World-level **den hall** shows a door per land. | Zones rule Z2: what is seen in a land belongs to it. |
| How does it grow? | Five stages after it comes home: home, growing, big, bright, starlight. A stage step needs the **first try of that skill on a later day** to be right, with at least 1, 3, 7 and 14 calendar days since the previous step. | Retrieval after a gap is the learning (Roediger and Karpicke 2006, S); the best gap grows with the retention wanted (Cepeda et al. 2008, S); with young children an expanding schedule beat an equal one at a one-day delay (Vlach, Sandhofer and Bjork 2014, S). Massed play cannot grow it. Speed is never read. |
| When does it nap? | When a review of its skill is due: the same retention rule the session already uses (`mastery/retention.ts`). Any graded item of that skill wakes it, right or not. A miss never makes it nap. | The review is due anyway; the nap makes it visible and warm. Practising always wakes, so a nap can never follow a mistake. |
| What deepens a friendship? | Up to 6 memories per place guide, each a first time something real happened at that place (met, kept going after a miss, did it the abstract way, place helped, remembered it on a later day, solved the tricky game). Depth unlocks a second true animal fact, a special hello by name, and a "picture of us". | Relatedness (Ryan and Deci 2000, S; Calvert et al. 2019, C). Memories reward different kinds of effort once each, so grinding or failing on purpose gains almost nothing. |
| Repeat a mastered skill? | Naps (review at the right time), growth (remember on later days), the guide's **tricky game** (desirable difficulty; one trick per little star), errands from other lands (zones spec), the math Facts Garden (math spec). | Each repeat trains something: retrieval, spacing, transfer or fluency. |
| What is owned? | Stickers, companions (little stars), gifts (one per place, from its props), souvenirs (one per land), backgrounds (one per place and land), themes (one per land, plus today's). All mastery-earned, generated per land. Calm, high-contrast and default themes always owned. | Today stickers are built for every open land (48 items in all; R: `rewards/rewardCatalog.ts:258-270, 338`), but companions, backgrounds, themes and friendships are Jungle-only (R: `rewards/rewardCatalog.ts:273-322`, `rewards/friends.ts`), and the count-based items run out at 8 mastered skills (R: `rewards/rewardCatalog.ts:44-47`) while 14 skills already play. |
| Count-based rewards? | **None new.** No rewards for activities completed, hints used, sessions or days. The 4 existing milestone stickers and 4 count themes stay owned and earnable (old saves). | Completion-contingent and engagement-contingent rewards undermined interest (d = -0.36, -0.40; Deci, Koestner and Ryan 1999, S). |
| Does the child hear how to earn things? | No. A locked spot says "Who will sit here? We will see!" After the fact, the guide says what the child did and what it shows. Grown-ups see every rule. | Expected rewards undermined preschoolers' later free drawing; unexpected ones did not (Lepper, Greene and Nisbett 1973, S). |
| Announcements | In play, at most one **spark** per item (a corner vignette inside the existing celebration beat). Between items, at most one **card** (dismissed by the child, never by a timer), at most 3 cards a session; the rest wait on the den's "new" ribbons and the journal's Today page. Place and land gifts ride inside the zones spec's thank-you moments. | Pre-readers need time and voice, and a flood of prizes becomes the point. |
| Never take back | Owned items, little-star stages, memories and stamps are stored high-water marks. Restores, content changes, review slips and log pruning never lower them. | Today a review slip removes a Reef stamp and souvenir (R: `shell/App.tsx:326`, `story/progress.ts:75`). |
| Data | IndexedDB v4 adds `creatures`, `memories` and `dens` (in one v4 step with science's `observations`); the snapshot gains them. Attempts gain optional `place` and `day` (with the fields the other specs add). | Derivations stay pure over the log; stored rows guarantee nothing is lost. |
| Grown-ups | A Progress report, a "How things come home" page with every rule, a printable certificate per land helped, and one setting: "Show napping little stars" (on). | Expansion plan §4 records views; evidence-without-tracking §5.2. |
| Godot | Explicit non-parity: Godot keeps its 8-Wonderling collection. | The React app is the source build (architecture.md §5.3). |

---

## 1. Goal and the child's experience

### 1.1 Goal

1. A child aged 5 to 7 **sees what they know**, as living things in the world they play in, without reading a word
   or seeing a number.
2. A child **wants to come back to ideas they already know**, at about the moment memory research says a review
   helps most, because a little star is napping, a friend has a tricky game, or a friend in another land needs help.
3. Repeating **sharpens** knowledge: every repeat is a retrieval, a later-day retrieval, a harder or new-context
   item, or a different representation, never the same easy item on a loop (today's stretch loop cycles four
   "count to 3" items forever: R, code map probe of `shell/session.ts:177-181`).
4. Effort and persistence are recognised as much as success, so a child who struggles still sees their world grow.
5. Nothing in it is a compulsion loop: no chance, no streaks, no countdowns, no comparison, no loss, no currency, no
   guilt, no notifications.
6. It works for every land and subject from data, on web, installed desktop, phones and tablets.

### 1.2 The ten rules

These rules are the design. Every section implements one or more of them, and §7 tests each.

| # | Rule | In practice |
|---|---|---|
| R1 | **Rewards read mastery, spaced remembering and first-time effort. Nothing else.** | Never minutes, sessions, days in a row, item counts, hint counts, speed or chance. |
| R2 | **Growth needs a later day.** | A little star grows only when the first try of its skill on a later calendar day is right, with gaps of at least 1, 3, 7 and 14 days. |
| R3 | **Practising always wakes; a miss never hurts.** | A nap ends with any graded item of that skill. Stages, memories, items and stamps never go down. |
| R4 | **Nothing is promised before; everything is explained after.** | Child copy never says "to get", "earn" or "unlock". After the fact it names the work and what it shows. |
| R5 | **Effort counts once per place.** | "Kept going" and the other memories are firsts at each place: different contexts, never volume. |
| R6 | **The child chooses.** | Which friend to wake, which den to visit, where things sit, whether to play the tricky game. "Not now" is always free. |
| R7 | **Celebrations are short, kind and in budget.** | One spark per item, one card between items, three cards a session. Never a timer, never a flash. |
| R8 | **Everything belongs to its land.** | Little stars wear their land's accessory, dens are each land's own, gifts come from each place's props, voices are each guide's. |
| R9 | **Grown-ups see every rule and every number.** | The child sees shapes and hears words. Numbers and rules live behind the parental gate. |
| R10 | **Every land and subject plugs in as data.** | Opening a place creates its little stars, gift, background and memories; a coverage test fails if authored data is missing. |

### 1.3 One session, minute by minute

Today's build plus this spec: the Jungle and the Coral Reef play. A 6-year-old in Grade 1, three weeks after first
launch, on a tablet held sideways. Yesterday the child stopped at the Reef (the zones spec opens where the child left
off, its Q5). `{name}` is the name a grown-up gave. Creature names are drafts (Q3).

| Time | Sees | Hears | Does |
|---|---|---|---|
| 0:00 | The Coral Reef's painting. At Shell Beach's station, beside Shelly, two little stars wearing tiny shells: **Minny** (take away within 10) hops; **Bitsy** (parts and whole) is curled up with a moon and "zzz" mark beside her. Shell Beach wears the zones spec's heart badge (a review is due). | Shelly: "Click, clack! Welcome back, {name}!" (zones welcome-back) | Taps Bitsy. |
| 0:04 | Bitsy breathes slowly (still under reduced motion). | Shelly: "Shh. Bitsy is napping." Then: "Play at Shell Beach to wake her up?" Buttons: **Let's play** and **Not now**. | Taps Let's play. |
| 0:08 | Shell Beach's board. The first item is a parts-and-whole review (the wake focus, §3.12). | Shelly asks, as today. | Answers right on the first try. |
| 0:30 | The celebration beat, as today, plus a **spark** in the corner: Bitsy uncurls, stretches and grows a little taller. | Shelly's praise: "You remembered how the parts make the whole!" Then: "Bitsy woke up, and she is growing big!" Shelly's sting under it. | Watches; the beat ends as today (or the child taps "Keep going" if playing by keyboard). |
| 0:35-4:00 | More Shell Beach items: reviews and stretch from this place only (zones Z1). | Process praise. | Plays. One item is hard: a miss, a nudge hint, then right. |
| 2:10 | During that item's beat, a spark: a small paper leaf flutters into Shelly's corner. | Shelly: "You kept trying with my shells. I will remember that!" | Nothing to do. |
| 4:00 | Back on the Reef page. Shell Beach was helped last week, so its card wears a **Tricky** badge (a spiral-star icon and the word). | Silence until a tap (the zones spec says a land page speaks at most two lines). | Taps Tricky. |
| 4:05 | Shelly's tricky game: a finished tide pool. Minny has taken 4 shells from 9 and left 6. | Shelly: "Minny tried this one. Is it right? Can you help?" | Taps **No**, then moves one shell back. |
| 4:30 | A spark: Minny does a cartwheel. | Shelly: "You found Minny's slip and fixed it! Minny learned a new trick." | Plays two more tricky items; no more tricks (one per little star). |
| 6:00 | Kelp Forest. New learning: a missing part within 20. | Otto asks, in his voice. | Plays. On the fourth item the skill is mastered: the big celebration (`celebrate3`). |
| 8:30 | After the beat, a **card**: Gappy (missing part), a little star with a tiny shell, steps out of the kelp. Two big buttons: **Keep going** and **See your grotto**. The next item waits behind the card. | Otto: "Splish! Gappy came home! You know how to find the missing part now." | Taps the card's speaker (Otto's face) to hear it again, then **See your grotto**. |
| 8:40 | The **Grotto**, the Reef's den: a Blender-rendered sea cave with coral perches and a shell shelf. Gappy has a new ribbon (a ribbon icon and the word "new"). Shelly's gift from last week, a tide-pool shell, sits on the shelf. The souvenir stand is part of the furniture, empty, with no outline that says "missing". | Storyteller: "This is your grotto." | Drags Gappy to the top perch. A keyboard child presses Enter, an arrow key, Enter. |
| 9:00 | Taps Minny: Minny does her cartwheel. Taps an empty perch. | "Minny can do a cartwheel!" Then: "Who will sit here? We will see!" | Taps the back arrow. |
| 9:10-11:30 | More Kelp Forest items. | Otto. | Plays. |
| 11:30 | Kelp Forest's adventure ends; the zones spec's thank-you moment shows **Rest**. | Otto's thanks. | Taps **Rest**. |
| 11:35 | The zones Rest view: the Reef dims to evening; the journal's Today page shows Shelly and Otto. This spec adds one row of faces: Gappy (came home), Bitsy (woke and grew), Minny (learned a trick). No numbers. | Storyteller: "Today you played with Shelly and Otto. Gappy came home, Bitsy grew, and Minny learned a trick." | **Play again** is the only button. The child puts the tablet down. Nothing counts down, nothing asks them to come back. |

What did not happen: no prize was promised before any task; nothing was counted; no clock ran; nothing shrank or was
lost; the little stars did not ask the child to stay; no item from the Jungle appeared at the Reef.

### 1.4 Coming back after three weeks away

The family was on holiday. The app opens in the Jungle (where the child stopped). Newton says the welcome back, as
today. Several Jungle stations have napping little stars (moon marks). Nothing speaks about them unless tapped. In
the Treehouse, most little stars are curled up; the storyteller says, once, "Shh. Lots of your little stars are
napping. They wake up when you play with them." Every one is the same size as before. Every gift, sticker, stamp and
background is where it was.

The child taps Tally (counting) and plays Banana Grove. The first counting item is a miss: the child has slipped. A
hint, then right. Spark: "Tally woke up to watch you play." Tally does not grow today (the first try of the day was a
miss), and nothing shrinks. Two days later, the first counting item is right: "You remembered! Tally is glowing
bright!" The engine asked for nothing; the child chose a friend and the review did its work.

### 1.5 A reading land, when Word Waterfall opens

At Rhyme Rocks, Dash the Dipper's place, the little star for rhymes is **Rhymo**, a Wordling: rounder, with a sound-wave
crest, wearing a water-drop accessory. Its den is the **Falls Cave**, behind the waterfall. Dash's tricky game uses
word families the child has not met at Rhyme Rocks yet (a transfer item from the reading engine). Dash's memory for
"own way" says "You found the rhyme from just the letters!" (the reading engine's print tier). Nothing in this spec
changes for reading: the creature table gains a row, `story/lands.ts` opens the place, and everything else follows.

### 1.6 What a grown-up sees

Behind the parental gate:

- **Progress report** (§3.14, RW-13): per subject and skill, in plain words with every number captioned: learning now,
  got it (mastered, with the date), remembering (each little star's stage, explained as "remembered on 2 later days,
  over 9 days"), ready for a short review (napping, "normal and healthy"), kept going (items finished after a miss
  this week), a tricky spot (the most common misconception, with a play-together card), next up.
- **How things come home**: every item in every land, its rule in one sentence ("Bitsy comes home when parts and
  whole is mastered: 95% sure, across 4 different questions, one of them hard"), and whether the child has it.
- **Certificate** for each land helped, with the child's name, made on the device, printed or saved by the grown-up.
- **Setting**: "Show napping little stars" (on by default). Off means little stars never nap; reviews still come.

---

## 2. Research basis

### 2.1 Motivation

| Finding | Source | What this spec does |
|---|---|---|
| Three needs drive intrinsic motivation and well-being: competence, autonomy and relatedness. | Ryan and Deci (2000), *American Psychologist* 55(1), 68-78 (S) | Competence: growth that tracks real remembering. Autonomy: the child picks whom to wake, what to arrange, whether to try the tricky game. Relatedness: each guide's scrapbook and voice. |
| In 128 experiments, engagement-contingent, completion-contingent and performance-contingent rewards undermined free-choice intrinsic motivation (d = -0.40, -0.36, -0.28), as did tangible rewards overall. | Deci, Koestner and Ryan (1999), *Psychological Bulletin* 125(6), 627-668 (S) | No reward for playing, finishing, minutes or counts (R1). Items come from mastery, are not announced, and are framed as a record (R4). |
| In the same meta-analysis, tangible rewards were more harmful for children than for college students, and positive verbal feedback, which raised free-choice interest overall (d = 0.33), raised it less for children. Unexpected tangible rewards were analysed as their own group and did not undermine interest. | Deci, Koestner and Ryan (1999) (S for the age results and the feedback effect; M for the unexpected-reward result, which is in the paper's tables and was not shown by the search) | Every acknowledgement is unexpected and informational. Praise names the work; it is not relied on as the motivator for young children. The motivator is the activity, the friend and the visible record of what the child knows. |
| 20-month-olds given a **material** reward for helping later helped less than those given praise or nothing. | Warneken and Tomasello (2008), *Developmental Psychology* 44(6), 1785-1788 (S) | The whole world is framed as helping friends, so this matters: a guide's **thanks and memory come first** and are the acknowledgement; a gift is a small keepsake inside that thanks, never named in advance, never the reason given (§3.8, §9.1 risk 11). |
| Preschoolers who drew for an *expected* certificate later drew less in free play; an *unexpected* certificate did not reduce interest. 51 children; observed 1-2 weeks later. | Lepper, Greene and Nisbett (1973), *JPSP* 28, 129-137 (S) | The child never hears "do X to get Y". A locked spot is a curiosity line; the rule is shown to grown-ups only. |
| Rewards are felt as informational (about competence) or controlling (pressure to act); informational ones support motivation. | Cognitive evaluation theory (Deci and Ryan 1985), as summarised in Deci, Koestner and Ryan (1999) (S) | Every reward line says what the child can now do ("You know how to make ten now"), never what to do next. A little star wears its idea's emblem, so the creature *is* information about competence, not a token for it. |
| Games pull players in by satisfying autonomy, competence and relatedness, and need satisfaction predicted enjoyment and short-term well-being across four studies. | Ryan, Rigby and Przybylski (2006), *Motivation and Emotion* 30(4), 347-363 (S; adults and older players) | The reasons to come back are the three needs, not schedules: choosing whom to wake (autonomy), seeing an idea grow because it was remembered (competence), and a friend who remembers you (relatedness). |
| Four-year-olds praised generically ("you are a good drawer") persisted less after a setback than those praised for the act ("you did a good job drawing"). | Cimpian, Arce, Markman and Dweck (2007), *Psychological Science* 18, 314-316 (S) | Reward copy names actions, never traits; the copy lint bans trait words (§5.4). |
| Fifth graders praised for intelligence chose easier problems and did worse after failure than those praised for effort. | Mueller and Dweck (1998), *JPSP* 75(1) (S; older children than ours) | Same rule. The tricky game is framed as play, never as proof of ability. |
| Parents' share of process praise at 1 to 3 years predicted children's incremental mindset at 7 to 8 (53 families; correlational). | Gunderson et al. (2013), *Child Development* (S) | Process praise, everywhere, including the grown-up report's suggested words. |
| Praise helps children's intrinsic motivation when it is sincere, points to causes the child controls, supports autonomy and conveys competence without leaning on comparison; otherwise it can undermine it. | Henderlong and Lepper (2002), *Psychological Bulletin* 128(5), 774-795 (S) | Reward lines are true and specific (they name what the log shows the child did), never generic, never comparative, and never said when nothing happened. |
| Children worked harder to learn for a teachable agent than for themselves ("protégé effect"), most for lower achievers. | Chase, Chin, Oppezzo and Schwartz (2009), *J. Science Education and Technology* 18(4) (S) | In the tricky game, the child's own little star can try and slip, and the child helps it (Q8). |
| Children's parasocial relationship with an intelligent character, and their math talk with it, predicted quicker, more accurate math answers; socially contingent replies helped transfer to real objects (217 children aged 3 to 6, three studies). | Calvert et al. (2019), *Child Development* 91(5), "Young children's mathematical learning from intelligent characters" (S) | Guides remember the child: scrapbook memories that name real things the child did, a special hello by name. |
| 80% of apps used by 160 children aged 3-5 had manipulative design: parasocial pressure, time pressure, lures, navigation constraints; lower-SES children met more of it. | Radesky et al. (2022), *JAMA Network Open* 5(6) e2217641 (S) | Guides never say they are sad, never ask the child to stay, never dangle a prize. Banned phrases in §5.4. |
| Natural stopping points eased screen transitions for children aged 1-5; two-minute warnings made them worse. | Hiniker et al. (2016), CHI (C: zones §2.1) | Cards wait for the child; no timer anywhere; the Rest page shows what came home today. |
| Choice raised intrinsic motivation, effort and perceived competence (41 studies), with diminishing returns past about 5 choices in a row. | Patall, Cooper and Robinson (2008), *Psychological Bulletin* 134(2) (C: zones §2.1) | Small real choices: whom to wake, where a little star sits, which companion. Never more than a few at once. |
| Curiosity comes from a gap between what one knows and wants to know. | Loewenstein (1994) (C: zones §2.1) | Empty perches and the peeking glimmer invite wonder, with no promise attached. |
| A course gamified with badges, coins and a leaderboard left students less motivated, satisfied and empowered over 16 weeks, with lower final exam scores mediated by lower intrinsic motivation (71 students). | Hanus and Fox (2015), *Computers & Education* 80, 152-161 (S; undergraduates) | No leaderboards, coins or badge counts. |
| Learning built into the core mechanic beat "sugar-coated" games; children chose the integrated version about 7 times longer. | Habgood and Ainsworth (2011) (C: story-bible §2) | The tricky game and naps are learning items, not mini-games bolted on. |

### 2.2 Memory, practice and mastery

| Finding | Source | What this spec does |
|---|---|---|
| Testing beat restudying on delayed tests (2 days, 1 week), though restudy felt better. | Roediger and Karpicke (2006), *Psychological Science* 17(3), 249-255 (S) | Growth counts a *retrieval* on a later day. Waking is done by playing (producing), never by watching. |
| The best gap between sessions grows with how long memory must last: about 20-40% of a 1-week delay, about 5-10% of a 1-year delay (over 1,350 learners). | Cepeda, Vul, Rohrer, Wixted and Pashler (2008), *Psychological Science* 19(11), 1095-1102 (S) | Minimum gaps grow: 1, 3, 7, 14 days. With per-skill stability (math spec §3.12), naps come further apart as a skill is remembered. |
| Retrieval practice also helps elementary children. | Karpicke, Blunt and Smith (2016), *Frontiers in Psychology* (C: math-engine-upgrade §2) | The same growth rule for every subject, Kindergarten up. |
| Spacing helped 3-year-olds' memory and category learning; in a follow-up, an **expanding** schedule beat an equal one when generalisation was tested a day later (no difference when tested at once). | Vlach, Sandhofer and Kornell (2008), *Cognition* 109(1), 163-167; Vlach, Sandhofer and Bjork (2014), *J. Experimental Child Psychology* 123, 129-137 (S) | The spacing effect is not only an adult finding: the expanding 1-3-7-14 ladder is grounded in work with children younger than ours. It also explains why growth is judged on a *later* day, never the same one. |
| Spacing, interleaving and testing are "desirable difficulties": harder during practice, better at a delay, but only when the learner can meet them. The New Theory of Disuse separates storage strength (how well something is learned) from retrieval strength (how easy it is to recall now); losing retrieval strength makes the next recall build more storage. | Bjork and Bjork (2011), "Making things hard on yourself, but in a good way", in *Psychology and the Real World*; Bjork and Bjork (1992) (S) | The design's core mapping: a little star's **size is storage strength** (it never shrinks), its **nap is low retrieval strength** (it comes and goes). Waking it on a later day is exactly the recall that builds storage, so it is the moment that grows the creature. The tricky game's predicted success floor (0.6) keeps the difficulty desirable, not discouraging. |
| Interleaved math practice beat blocked practice in a classroom RCT. | Rohrer, Dedrick, Hartwig and Cheung (2020) (C: story-bible §5) | Reviews keep arriving inside new learning (`REVIEW_CADENCE`), and naps send the child to a mix of places. |
| Mastery learning had positive effects across 108 controlled evaluations, larger for weaker students. | Kulik, Kulik and Bangert-Drowns (1990) (C: story-bible §5) | "Home" means mastered with range shown (`mastery/evidence.ts`), and effort memories reach weaker learners early. |
| Learning trajectories have three parts: a goal, a developmental progression of levels of thinking, and tasks matched to each level. | Clements and Sarama (2004), *Mathematical Thinking and Learning* 6(2), 81-89 (S) | A tricky game stays on the skill's own ladder (top rungs, abstract tier), inside the success band's lower edge. A little star never moves a child along a trajectory faster than the engine does: it only shows where the child already is. |
| Explicit, systematic phonemic-awareness and phonics teaching improved reading and spelling, and even preschoolers responded when it was age-appropriate and entertaining; guided repeated oral reading built fluency. | National Reading Panel (2000), NICHD findings summary (S) | Wordlings come home only on the reading engine's mastery of those skills; the reward layer adds no reading content of its own. |
| Word reading develops through overlapping phases, from pre-alphabetic (visual cues) through partial and full alphabetic to consolidated (syllables and morphemes). | Ehri (2014), *Scientific Studies of Reading* 18(1), 5-21 (S) | The reading "own way" memory is the print tier (a child decoding from letters alone, the full-alphabetic step); a Wordling's tricky game is a transfer word family. |
| 1-ESS1-1: "Use observations of the sun, moon, and stars to describe patterns that can be predicted." Assessment boundary: star patterns are limited to stars being seen at night and not during the day. | CA CDE listing of CA NGSS 1-ESS1-1 (S); nextgenscience.org page found but not opened | Starlit Space's Wonderlings (zones §4.3) come home on the science engine's mastery inside these boundaries; a Wonderling's tricky game is the science engine's transfer item. |

### 2.3 What leading apps do: adopt, adapt, avoid

Most of these are the makers' own descriptions (help centres, store listings, interviews): design input, not
evidence of effect.

| App | What it does (source) | Call | Wonderlings version |
|---|---|---|---|
| Khan Academy Kids | As children complete lessons and master topics they collect bugs, hats, toys and clothes, shown in each character's own room (Ollo's bath toys, Reya's bugs, Kodi's hats). Free, no ads. (S: khankids.zendesk.com 360006764812) | **Adopt** a room per friend that fills with what the child learned. **Avoid** lesson-completion as an earning rule. | Each land's den fills as little stars come home; rules read mastery and spaced remembering only, and every rule is on the grown-up page. |
| DreamBox Math and Reading (K-2) | Math: a token per completed lesson, spent in an Arcade of games; an avatar in My House. Reading Park: a token, a Monster Friend card or a sticker per lesson, kept in a Treehouse; a sticker book that appears after "several more lessons". Grades 3+: a "Week Streak" for 5 lessons in a week. (S: dreamboxlearning.zendesk.com 27281610570899, 27281539301139, 27281974691475) | **Adapt** the treehouse and sticker book. **Avoid** tokens per lesson, an arcade bought with them and any week streak. | A den per land and a sticker book per land, filled by mastery; no tokens, no shop, nothing per lesson, nothing per week. |
| Duolingo ABC | Free, no ads, no in-app purchases, offline; "mini games and rewards work in tandem with bite-sized lessons"; reviewers say its gamification mirrors the main app. (S: App Store id1440502568; MakeUseOf review) The main Duolingo app's daily streak works through loss aversion (R: `docs/research/engagement-ux.md` §1.5). | **Adopt** free, ad-free, offline. **Avoid** streaks, daily goals and any loss on absence. | Absence costs nothing; return is a nap to wake, never a streak to save. |
| Teach Your Monster to Read | The child customises "their monster", an in-game friend they teach to read; stars are spent in a shop on accessories; a choice of accessory or treat each time a grapheme is learned and a world is finished. No ads. (S: hbook.com review; App Store id828392046; teachyourmonster.org game guide via C: zones §2.3) | **Adopt** a friend the child teaches (protégé effect). **Adapt** clear finishes. **Avoid** stars as currency, a shop and a reward per grapheme. | The child helps their own little star in the tricky game (§3.6); a place helped gives one keepsake inside the guide's thanks; no currency. |
| Reading Eggs | Golden Eggs earned by completing lessons and spent in a shop on avatar items and an apartment; critter cards per lesson; certificates. (S: Reading Eggs help centre) | **Avoid** currency, shops and per-lesson payment. **Adopt** a certificate, for grown-ups. | Dens fill from mastery, not purchases. A printable certificate per land, made on the device. |
| ST Math | JiJi the penguin's path is the feedback: the animation shows why an answer works or fails, and changes with the wrong answer; students can pause and replay it. (S: help.stmath.com 360025827294; play.stmath.com "3 things") | **Adopt** feedback that is the result. **Adapt**: ST Math makes the animation unskippable; we keep every beat short and skippable. | A spark shows the little star doing what the child just did (waking, growing, a trick), inside the existing beat. |
| Endless Reader (Originator) | Friendly monsters; "no high scores, failures, limits or stress"; children go at their own pace. (S: App Store id722910739) | **Adopt** the no-stress tone. | No scores; tricks and naps are gentle animations; nothing can be failed. |
| Toca Boca | "Digital toys", not games: no rules, scores, timers, levels, winning or losing; children invent their own rules. (S: Toca Boca help centre FAQ 28; Gulf News, Quartz interviews) | **Adopt** for the den: arranging is free play, never graded. | Dens are a calm toy: tap, drag, swap; nothing is scored. |
| Tinybop | "Design for quiet" instead of gamification or badges; each app is "an explorable explanation", a working model of the thing it shows. (S: Joan Ganz Cooney Center podcast transcript, 2018; Common Sense Media) | **Adapt** | A tapped little star acts out its idea (Tenny pairs two groups to make ten), a tiny working model, not a badge. |
| PBS KIDS Games | 280+ games with familiar characters; children collect rewards and unlock digital toys as they play. (S: PBS news release 2016; App Store id1050773989) Content alone may not be enough at home; co-play matters (C: math-engine-upgrade §2.3). | **Adopt** characters who remember the child. **Adapt** co-play. **Avoid** unlocks for playing. | The grown-up report links each tricky spot to a play-together card (`parent/coplay.ts`). |
| Animal Crossing: New Horizons (non-educational reference) | A home that fills with collected things; after a long absence, weeds and cockroaches appear, and Nintendo's reminder emails were criticised as guilt trips. (S: games press, TheGamer and Kotaku; timings are fan-reported) | **Adopt** a home that fills. **Avoid** any penalty, mess or guilt on absence. | Napping is cosy, nothing decays, nobody leaves, and the app sends nothing. |

### 2.4 What the research does not settle

- **Do naps feel like guilt?** No study tests a napping-creature review signal. The design keeps it warm (sleep is
  healthy, the creature smiles, nothing is lost), lets grown-ups turn it off, and puts it through the family
  playtest before release (§9.1 risk 1).
- **Learned regularities.** After a few weeks a child learns that mastering a place brings a gift: the reward becomes
  expected. The design limits this by keeping items rare (per place and land), never naming them in advance, and
  framing them as records. Whether that is enough for 5-7 year olds is an open question (U).
- **Best gap ladder for children.** Cepeda's ridgeline comes from older learners; Vlach's child studies used gaps of
  minutes to a day and tested a day later, not weeks. The 1-3-7-14 ladder is a minimum that the existing scheduler's
  natural review times already exceed (§3.4); it is a tunable constant (`SPACED_GAP_DAYS`), and the notebook (RW-17)
  shows what changing it does.
- **Storage and retrieval strength are constructs, not measurements.** BKT's `pKnown` and the retention model's
  retrievability are the engine's estimates of the two. The creature draws the estimates honestly, but a nap means
  "the model expects a review to help now", not "the child forgot". The grown-up copy says exactly that.
- **Helping and material thanks.** Warneken and Tomasello's result is about toddlers and one session. Whether a small
  keepsake from a friend, given after the fact inside a thank-you, undermines a 6-year-old's wish to help is not
  tested. The design leads with the social thanks and keeps keepsakes rare; risk 11 says what would make us drop them.

---

## 3. Architecture

### 3.1 Where it sits

```
 attempts (IndexedDB, append-only) ──┐
 mastery rows (pKnown, lastSeenAt) ──┤      rewards/attemptView.ts   (normalise old and new rows)
 creatures / memories / dens rows ───┤               │
                                     ▼               ▼
                          rewards/derive.ts  ── pure: stages, naps(now), tricks, memories, owned items
                                     │
            rewards/engine.ts (lazy) │ record(attempt) → persist high-water marks → RewardEvent[]
                                     ▼
  shell/session.ts submit() ──► SubmitResult { wonderlings, items, events }
                                     │
               rewards/useRewards.ts │ rewards/announce.ts: plan sparks, cards, beat gifts, "later"
                                     ▼
   player/ActivityPlayer (Spark slot) · rewards/RewardCard · zones StoryMoment (gift slot)
   world land pages (little stars at stations) · rewards/DenView · DenHall · Sticker book · Chooser · Scrapbooks
   journal Today row (zones) · parent/ProgressReport · parent/RewardRules · parent/Certificate
```

The earning rules (`growth.ts`, `memories.ts`, `friendship.ts`, `earn.ts`, `derive.ts`, `events.ts`, `announce.ts`)
are pure and never read the clock: `now` is an argument where a nap needs it. `engine.ts` and `useRewards.ts` are the
only reward modules that touch IndexedDB or receive a clock.

### 3.2 Core types

```ts
// rewards/model.ts (new)
import type { CpaLevel, SkillId } from "../core/types";

export type Family = "wonderling" | "wordling" | "wonderling";           // from the skill's subject (§3.3)
export type Stage = "hiding" | "peeking" | "home" | "growing" | "big" | "bright" | "starlight";
export const GROWTH: readonly Stage[] = ["home", "growing", "big", "bright", "starlight"];
/** Minimum calendar days between the previous step and the next counted remembering (R2). */
export const SPACED_GAP_DAYS = [1, 3, 7, 14] as const;
export const PEEK_ITEMS = 2;                // distinct first-try items before a silent glimmer
export const CARDS_PER_SESSION = 3;         // R7
export const SPARKS_PER_ITEM = 1;           // R7

/** Why the session served an item. Values from the math spec (ME-17) and zones (ZP2); this spec adds "challenge". */
export type Why = "new" | "review" | "stretch" | "contrast" | "warmup" | "practice" | "note" | "challenge";

/** What every reward rule reads: one attempt, normalised (rewards/attemptView.ts). */
export interface AttemptFact {
  activityId: string;
  skills: readonly SkillId[];
  firstTry: boolean;     // Attempt.correct: the first try was right
  ts: number;            // epoch ms, as logged
  day: string;           // local "YYYY-MM-DD": Attempt.day, or localDay(ts) for old rows
  dayIndex: number;      // whole days since 2000-01-01 for that local date; gaps are differences
  place?: string;        // Attempt.place, else the item's place in CONTENT, else its Jungle region
  why?: Why;             // undefined on rows written before ME-17
  cpa?: CpaLevel;        // undefined on old rows
}

/** IndexedDB `creatures` (keyPath "skill"): high-water marks only; derivation can only raise them. */
export interface CreatureRow {
  skill: SkillId;
  homeAt: number; homeDay: string;          // the first time the skill was mastered (0 and "" if before records)
  wins: { at: number; day: string }[];      // counted later-day rememberings, oldest first, at most 4
  trickAt?: number;                         // the first tricky-game success
  seen: Stage;                              // the highest stage already shown to the child
  trickSeen: boolean;
}

export type MemoryKind = "met" | "kept_going" | "own_way" | "helped" | "remembered" | "tricky";
/** IndexedDB `memories` (keyPath "id" = `${place}:${kind}`, index byPlace). */
export interface MemoryRow { id: string; place: string; kind: MemoryKind; at: number; day: string; seen: boolean }

/** IndexedDB `dens` (keyPath "land"): the child's arrangement. Free play: never graded. */
export interface DenRow { land: string; v: 1; spots: Record<string, string> } // spot id → creature or item id

export interface CreatureView {
  skill: SkillId; id: string; name: string; family: Family; land: string; place: string;
  stage: Stage; napping: boolean; trick: boolean; isNew: boolean;         // isNew: stage > seen
}

export interface RewardState {
  creatures: ReadonlyMap<SkillId, CreatureView>;
  memories: ReadonlyMap<string, readonly MemoryRow[]>;     // by place
  owned: ReadonlySet<string>;                               // rewardsOwned ids, plus always-owned
  everHome: ReadonlySet<SkillId>;                           // feeds StoryInput.earned (never take back)
}

export type RewardEvent =
  | { kind: "peek"; skill: SkillId }                                  // silent: the station glimmers
  | { kind: "home"; skill: SkillId; place: string; items: string[] }  // card
  | { kind: "grew"; skill: SkillId; to: Stage }                       // spark
  | { kind: "woke"; skill: SkillId; remembered: boolean }             // spark
  | { kind: "trick"; skill: SkillId }                                 // spark
  | { kind: "memory"; place: string; memory: MemoryKind }             // spark (except "met" and "helped": silent)
  | { kind: "gift"; place: string; items: string[] }                  // rides in the place_helped moment
  | { kind: "souvenir"; land: string; items: string[] };              // rides in the land_helped moment
```

### 3.3 Little stars: one per skill, composited per land

`rewards/creatures.ts` is a table with one row per skill, authored as each land opens.

```ts
export interface CreatureDef {
  skill: SkillId;
  id: string;            // stable; the 8 Jungle Wonderlings keep their ids ("tally", "tenny", ...) so old saves match
  name: string;          // short, decodable, warm, concept-themed (Q3); never a trait word
  phrase: string;        // what the child practises, as "how to make ten" / "rhymes" (spoken token, §6.2)
  emblem: string;        // the idea's glyph on its tummy: ten-frame, pearl string, rhyme wave, seed ...
  tint: string;          // a token from a11y theme colours; never the only cue for anything
}
export function creatureFor(skill: SkillId): CreatureDef | undefined;
export function familyOf(skill: SkillId): Family;  // subject of the skill's home land (world/graph.ts), see below
export function homePlaceOf(skill: SkillId): { land: string; place: string } | undefined; // story/lands.ts
```

- **Subject comes from the skill's home.** Every skill has exactly one home place (R: `story/story.test.ts:78`), and
  every land has one subject (R: `world/graph.ts:64-79`). So `familyOf` needs no new map: math → Wonderling, reading →
  Wordling, science → Wonderling. Starlit Space becomes science in the zones spec (its Q1), so its little stars are
  Wonderlings.
- **Layers, not one drawing per creature.** A little star is drawn as five stacked WebP layers in one SVG: the
  family body at its stage, the skill emblem, the land accessory, the eyes (open or closed), and for starlight a halo.
  Napping swaps the eyes layer and adds a moon-and-"zzz" mark; a learned trick is a short pose sequence of the body.
  Art per family: 5 stages × (awake, napping) × 3 poses; per land: one accessory; per skill: one emblem. §4.8 counts
  the files.
- **Stage is shown by size and shape, not colour**: each stage has a body shape (a bud, a small round, a tall round,
  round with glow rays, round with a halo) and an accessible name ("Bitsy, growing big").

### 3.4 Growth: the spaced-remembering ladder

```ts
// rewards/growth.ts (new, pure)
export function homeOf(skill: SkillId, row: CreatureRow | undefined, pKnown: number, rangeShown: boolean,
                       masteredAt: AttemptFact | undefined): { at: number; day: string } | null;
export function countWins(skill: SkillId, home: { at: number; day: string }, facts: readonly AttemptFact[]):
  { at: number; day: string }[];
export function stageOf(home: unknown | null, wins: number, peek: boolean): Stage;
```

`countWins` walks the skill's attempts after it came home, in time order:

```
wins = []; prevDayIndex = dayIndex(home.day); seenDays = {}
for f in facts with skill in f.skills and f.ts > home.at, by ts:
    if f.day in seenDays: continue          // only the FIRST try of this skill on each day counts
    seenDays.add(f.day)
    if wins.length == 4: break
    if f.firstTry and f.dayIndex - prevDayIndex >= SPACED_GAP_DAYS[wins.length]:
        wins.push({ at: f.ts, day: f.day }); prevDayIndex = f.dayIndex
stage = GROWTH[wins.length]                 // home, growing, big, bright, starlight
```

- The first try of the day is the honest test of remembering: later tries that day test re-learning. A missed first
  try simply does not count that day. Nothing goes down (R3).
- Any item of the skill counts, however it was served (a review, a tricky game, an errand, the Facts Garden), because
  the retrieval happened after the gap either way.
- Calendar days come from the `day` written with the attempt, so a time-zone change cannot shift past gaps. A device
  clock set back gives negative gaps, which never count; set forward, it still needs right first tries. There is
  nothing to win by changing the clock.
- **Stored high-water marks.** `wins` and the stage are saved in the creature row whenever they rise. On load the
  stage is `max(stored, derived)`, so pruning old attempts (evidence-without-tracking EG13) or renaming item ids
  never lowers a stage.

**When stages arrive** (U: a simulation in `scripts/rewards/export-sim.ts`, assuming every counted first try is
right; real children take longer):

| How the child meets the skill after mastery | growing | big | bright | starlight |
|---|---|---|---|---|
| Every day (a favourite place) | day 1 | day 4 | day 11 | day 25 |
| Every 2 days | day 2 | day 6 | day 14 | day 28 |
| Once a week | day 7 | day 14 | day 21 | day 35 |
| Only when napping, fixed 14-day half-life (today's engine) | day 5 | day 10 | day 20 | day 35 |
| Only when napping, half-life ×2 per review (math spec §3.12) | day 5 | day 15 | day 34 | day 71 |

The floor is 25 days from home to starlight whatever the play pattern. Starlight therefore means "remembered on four
later days, over at least three and a half weeks", which is what the grown-up report says.

**Peeking.** Before home, once the child has answered `PEEK_ITEMS` (2) distinct items of the skill right first try
(`mastery/evidence.ts` solved sets), its station shows a soft glimmer. It is silent unless tapped ("Something is
peeking out! It likes taking away."). It gives a weaker learner something to see early, and promises nothing.

### 3.5 Naps and waking

```ts
// rewards/growth.ts (continued)
export function isNapping(input: {
  home: boolean;                 // ever home
  pKnown: number;                // current P(known)
  lastPracticedAt: number;       // latest attempt touching the skill (or mastery lastSeenAt)
  halfLifeMs: number;            // mastery/stability.ts skillHalfLifeMs (math ME-17), else 14 days
  nowMs: number;                 // passed in: this module never reads a clock
  enabled: boolean;              // grown-up setting "Show napping little stars"
}): boolean {
  if (!input.home || !input.enabled) return false;
  const p = Math.max(input.pKnown, MASTERY_THRESHOLD);     // a slipped skill naps on time, not on correctness
  return retrievability({ pKnown: p }, input.nowMs - input.lastPracticedAt, input.halfLifeMs) < REVIEW_THRESHOLD;
}
```

- For a mastered skill this is exactly `isDueForReview` (R: `mastery/retention.ts`), so a napping little star and the
  zones spec's heart badge ("a friend misses you") always agree. A test checks it.
- For a skill that slipped below mastery after a review miss, the creature still naps by time only: `max(pKnown,
  0.95)`. So a nap can never be caused by a mistake, and any attempt resets `lastPracticedAt` and wakes it (R3).
- **Why size and sleep are separate.** Size reads storage (stages: counted later-day rememberings, never lower);
  sleep reads retrieval (time since practice against the half-life). A child who stops for a month comes back to a
  big, sleepy friend, which is the truthful picture (Bjork and Bjork, §2.2): what was learned is still there, and one
  try brings it back. Nothing in the design lets time make a creature smaller.
- A freshly mastered skill naps about 4.5 days after it was last played (14 × log2(0.75/0.6) = 4.5 days; R and U). With
  the math spec's per-skill stability, a well-remembered skill naps less and less often: "the more days you
  remember, the longer they stay awake" (the grown-up copy).
- **Waking** is a display event, not an owned thing: the engine compares `isNapping` before and after an attempt and
  emits `woke`, with `remembered: true` when the attempt was a right first try.

### 3.6 The tricky game and tricks

- **What it is.** A helped place's card wears a **Tricky** badge (a spiral-star icon and the word). Tapping it starts a
  session in that place whose items are served with `why: "challenge"`. The same game opens from a little star in the
  den ("Play Shelly's tricky game with Minny?").
- **What it serves.** Each subject engine supplies its own challenge pool; this spec only names the contract:

  | Subject | Challenge items (owner) |
  |---|---|
  | Math | the "Harder, please" pool: a place's top rungs at the abstract tier, "another way" items and Spot the slip (`:spot`) (math-engine-upgrade §3.9, §3.11; ME-19) |
  | Reading | transfer items: word families and words the child has not met at that place, at the print tier (reading-engine; its owner names the variants) |
  | Science | transfer items with objects or organisms not seen at that place, and predict-from-a-chart items (science-engine §1.1 goal 3) |

- **Rules.** Predicted success at least 0.6, so it is tricky but doable. "Too tricky? Let's play the usual way." is
  always on screen and switches the session to normal items. The hint ladder, CPA drop-back and celebration beat are
  unchanged. The items update BKT, Elo and the log like any other.
- **The little star can be the one who slips** (Q8): in a Spot-the-slip item, the child's own little star is shown
  trying and getting it a bit off ("Minny tried this one. Is it right? Can you help?"). Only after it is home, never
  the guide, never called silly. This uses the protégé effect (§2.1).
- **Tricks.** The first right first try with `why: "challenge"` on a skill's item teaches that skill's little star its
  trick (`trickAt`). One trick per little star, so the game is played for itself afterwards. The first tricky success
  at a place is also that guide's `tricky` memory.

### 3.7 Friendship memories

#### 3.7.1 The six memories

Each place's guide keeps a scrapbook of at most six memories with the child. Each is the **first time** something
happened at that place, derived from the attempt log and creature rows, then stored.

| Kind | Predicate at place P (pure, `rewards/memories.ts`) | Shown | Example line (P's guide) |
|---|---|---|---|
| `met` | the first attempt at P | silent; first scrapbook page | "The day we met! Click, clack!" |
| `kept_going` | the first attempt at P whose first try missed (the child finished the item) | spark | "You kept trying with my shells. I will remember that!" |
| `own_way` | the first right first try at P on the abstract tier | spark | Otto: "You did it with just numbers! Splish!" (reading: "with just the letters"; science: "from the chart") |
| `helped` | every skill of P has come home | inside the zones place_helped moment | (the place's existing thanks line) |
| `remembered` | the first counted later-day remembering of any skill of P | spark (merged with `grew` when both happen) | "You remembered it on another day!" |
| `tricky` | the first `why: "challenge"` right first try at P | spark (merged with `trick`) | "You solved my tricky game!" |

- One of each per place, so 64 places give a child many first times across contexts, but never a reason to repeat
  the same thing (R5). A child who misses on purpose gains at most one memory per place, said once.
- Memories look back; none asks for anything (§5.4).

#### 3.7.2 Depth and what it opens

Depth is the number of memories (0 to 6), drawn as a garland of six leaves in the land's style: filled leaves for
memories, outlined for not yet. No numerals, no "x of 6".

| Depth | Opens (once, stored implicitly by the memories) |
|---|---|
| 2 | The guide's **second true fact** about their animal, on a scrapbook page, with a source URL like `factSource` today (Q7). |
| 4 | A **special hello by name** at the guide's station: "Hello again, {name}, my shell friend!" (composed like `audio/speakWithName.ts`). |
| 6 | **A picture of us**: a scrapbook page of the guide and the child's chosen companion together, composited from shipped sprites. |

None of these gates any learning, area, land or item.

#### 3.7.3 The scrapbook

`rewards/ScrapbookView.tsx`, opened by tapping a guide's face in the den hall's Friends tab or in their land's den.
One page per memory (date as a picture of the land's sky, never a number), plus the fact and picture pages. Each page
is spoken by its guide on open and on tap.

#### 3.7.4 Jungle friends without a place

`rewards/friends.ts` lists the ten Jungle animals (R: `rewards/friends.ts`, `FRIENDS`). They fall into three groups:

| Animals | Place today | Rule from this spec |
|---|---|---|
| Beaker, Rhythm, Atlas, Pixel | Banana Grove, Lily Pond, Tower Cliffs, Seesaw River (live) | memories (§3.7.1) replace hearts; a v4 boot marks the memories the log already shows as seen |
| Sage, Palette, Zen | Jaguar Rocks, Toucan Treetops, Hammock Hollow (charted, `story/lands.ts:163-197`) | today's hearts until their place opens; then memories, exactly like the four above |
| Newton, Echo, Journey | none (host and hint guide; word friend; the mastery flight) | today's hearts, unchanged, until the zones spec's Q4 (who gives hints and the mastery flight outside the Jungle) is answered |

Hearts already shown are never hidden: for a friend that moves from hearts to memories, depth is
`max(memories.length, friendshipHearts(friend, owned))`, capped at 6. Owned Wonderling ids are never removed, so the
floor never drops, and it needs no stored row.

### 3.8 Owned items for every land

`rewards/rewardCatalog.ts` is regenerated from `story/lands.ts`, `rewards/creatures.ts`, `rewards/keepsakes.ts` and
`world/land-maps.json`. The earning rule types stay the five that exist (R: `rewards/rewardTypes.ts:28-33`), so
`noVariableRatio.test.ts`'s list does not change.

| Kind | Per | Id (existing ids kept) | Rule | Where it shows |
|---|---|---|---|---|
| Sticker | skill | `sticker.skill.<wonderlingId or skill>` | `skillMastered` | Sticker book; its art follows the little star's stage (no new id per stage) |
| Sticker | place | `sticker.place.<place>` | `placeHelped` | Sticker book |
| Sticker | land | `sticker.land.<land>` | `landHelped` | Sticker book |
| Sticker | legacy milestones | `sticker.milestone.{1,3,5,7}` | `skillsMasteredCount` | "Skills grown" section; no new count milestones |
| Companion (character) | skill | `<creatureId>` (`tally` ...) | `skillMastered` | The play-screen corner and the map title, chosen in Choose |
| Gift (new kind `gift`) | place | `gift.<place>` | `placeHelped` | The land's den shelf; one prop from the place's `props` line (§4.3) |
| Souvenir (kind `gift`) | land | `gift.souvenir.<land>` | `landHelped` | The den's souvenir stand; the Star Rocket (zones ZP8 reads it) |
| Background | place | `background.<place>` (Jungle ids kept) | `placeHelped` | Behind maps and the play screen; non-Jungle places use their land painting at that place's stage |
| Background | land | `background.land.<land>` (`background.jungle_map` kept) | `landHelped` | Same |
| Theme | land | `theme.land.<land>` | `landHelped` | `html[data-theme]`; the land's palette, contrast-checked |
| Theme | legacy | `theme.rainy_season` ... at 2/4/6/8 skills | `skillsMasteredCount` | Unchanged |
| Theme | always | `theme.default`, `theme.calm`, `theme.high_contrast` | `alwaysOwned` | Never a reward |

- **Rules read "ever home", not current mastery.** `isRuleMet` takes the `everHome` set (creature rows), so a review
  slip can never make an unowned item unreachable or a place look unhelped. Owned items are never re-checked
  (R: `rewards/earn.ts:64-66`, unchanged).
- **`StoryInput.earned` comes from `everHome`** instead of the 8 Jungle Wonderlings (R: `shell/App.tsx:326`). This fixes
  the Reef's stamp and souvenir disappearing after one review miss.
- **Counts.** Today's catalogue has 48 items (27 stickers, 8 characters, 6 backgrounds, 7 themes; computed, the
  comments at `rewards/rewardCatalog.ts:270, 338` still say 24 and 45 from before Octopus Cave opened). With this
  spec, the 2 open lands (7 live places, 14 skills) give 69: 27 stickers (14 skill, 7 place, 2 land, 4 milestones),
  14 companions, 9 keepsakes (7 gifts, 2 souvenirs), 10 backgrounds (1 always, 7 place, 2 land) and 9 themes (3
  always, 4 legacy, 2 land). The finished World gives about 600 (U).

### 3.9 Dens: habitat building

`rewards/dens.ts` holds one record per land; `rewards/DenView.tsx` draws it; `rewards/denArrange.ts` holds the pure
arrangement and keyboard logic.

```ts
export interface DenDef {
  land: string;
  name: string;                // child word: "Treehouse", "Grotto" ... (§4.4)
  art: ArtRef | "fallback";    // Blender-rendered interior; "fallback" = the land painting, dimmed, with wooden shelves
  perches: SpotDef[];          // one per live skill of the land, in story order
  shelves: SpotDef[];          // one per live place (gifts)
  stand: SpotDef;              // the souvenir
}
export interface SpotDef { id: string; x: number; y: number; size: number } // painting coordinates; size ≥ 56 CSS px
export function arrange(den: DenRow, move: { from: string; to: string }): DenRow;  // swap; pure
export function defaultSpots(def: DenDef, state: RewardState): Record<string, string>;
```

- **What is in a den.** Every little star of the land that is home (and napping ones, curled up), every gift of its
  places, and its souvenir. A perch appears once the child has met its place (the `met` memory), so the den never
  shows a long row of empty spots for places the child has not seen. Empty perches are part of the furniture (a bare
  branch, an empty coral ledge), never an outline labelled "missing".
- **What the child does.** Tap a little star: it says its line ("Tenny loves making ten!") and, if learned, does its
  trick. Tap a gift: its guide's thank-you line. Move things: tap an item then a spot (tap-to-place), drag with a
  pointer, or keyboard (Enter picks up, arrows move by direction like `game/Stage.tsx`, Enter drops, Escape cancels).
  Swaps only, so the layout is always tidy and every spot keeps a 56 px target.
- **A full den** says once, in the storyteller's voice: "Everyone is home. Your grotto is full of light." (finite,
  calm end: story-bible §8 reward rules).
- **Den hall.** On the World map and in the nav bar on the World screen, the rewards slot opens the den hall: a door
  per land (open lands as painted doors, unbuilt lands with the paintbrush mark), up to five little-star faces peeking
  from each door, and a moon mark on a door whose land has a napping little star. Tapping a door travels to that land's
  den (the zones trip). The hall also holds the Friends, Stickers and Choose tabs (today's My Jungle tabs).
- **Label.** The nav bar's rewards slot (zones ZP7 asks this spec for the label) reads the land's den name with a
  little round-door icon on a land page, and "Dens" on the World map.

### 3.10 Events, announcements and the celebration budget

#### 3.10.1 Diff

`rewards/events.ts` `diffRewards(before, after, ctx)` returns the `RewardEvent`s between two states. Backfill on the
first launch after this ships marks everything already derived as seen, with no events, as today's story backlog does
(R: `shell/App.tsx:152-168`), so an existing child gets no flood.

#### 3.10.2 Plan

```ts
// rewards/announce.ts (new, pure)
export interface Plan {
  spark?: RewardEvent;            // in the current item's celebration beat
  card?: RewardEvent;             // between this item and the next
  beatGift?: RewardEvent;         // folded into the zones place_helped / land_helped moment
  later: RewardEvent[];           // den "new" ribbons and the journal Today row
}
export function planAnnouncements(events: readonly RewardEvent[], shown: { cards: number }): Plan;
```

- Spark priority: `grew` > `trick` > `woke` > `memory`. Two events about the same little star merge into one line
  ("Bitsy woke up, and she is growing big!").
- Card: `home` (one card per item, even if two skills came home: "Gappy and Subby came home!"). After
  `CARDS_PER_SESSION` cards, further `home` events go to `later`.
- `gift` and `souvenir` never make their own card: the zones moment that thanks the child shows them in a gift slot
  (§3.15, ZP4/ZP7), so the child hears one moment, not two.
- `peek` and `met` are silent.

#### 3.10.3 The surfaces

| Surface | When | Looks | Sounds | Words | Child action |
|---|---|---|---|---|---|
| **Spark** (`rewards/Spark.tsx`) | inside the existing beat (`CELEBRATE_MS` 1400, calm 900; or until "Keep going" for keyboard players) | the little star or a scrapbook leaf in the guide's corner; one pose, ≤ 1 s | the guide's sting (audio spec §1.6, -28 LUFS, ≤ 0.7 s), ducked under speech | one line, ≤ 12 words, after the praise | none; it adds no time to the beat |
| **Card** (`rewards/RewardCard.tsx`) | after the beat, before the next item mounts | the little star stepping out of its place; entrance ≤ 400 ms (opacity and scale) | the land's `reward` cue (audio spec, ≤ 3.5 s, -23 LUFS, at most every 4 s) | the guide's line (≤ 14 words) and the name | **Keep going** (focused first) or **See your <den>**; tap the guide to hear it again; Escape = Keep going. **No timeout.** |
| **Beat gift** | in the zones thank-you moment | the gift next to the guide | none extra | "This is for your treehouse: my banana basket." | the moment's own buttons |
| **New ribbon** | in dens, stickers, Choose | a ribbon icon and the word "new" | none | read on focus | cleared when seen |
| **Today row** | the zones Today page and Rest | faces of little stars that came home, woke, grew or learned a trick today | storyteller | one summary sentence | tap a face to hear its line |

Reduced motion: no scale, no particles, opacity only, ≤ 200 ms. Calm mode: no particles, cue 6 dB down and low-passed
(audio spec), sparks without sting. Nothing flashes more than three times a second. Sparks never take focus; cards
are `role="dialog"` with focus on Keep going and returned to the board after.

#### 3.10.4 Before the fact: curiosity, not contingency

A child never hears a rule. Locked or empty things say what they are, with wonder:

| Thing | Child hears | Grown-up page says |
|---|---|---|
| An empty perch | "Who will sit here? We will see!" | "A little star comes home here when <skill> is mastered." |
| A dashed sticker | "This sticker shows something you will know one day." | "Earned by mastering <skill>." |
| A peeking glimmer | "Something is peeking out! It likes <phrase>." | "Shown after 2 different first-try right answers." |
| An unearned theme in Choose | "A colour from <land>." | "Earned by helping every place in <land>." |

#### 3.10.5 Sound and animation budget

The budget is a table of constants in `rewards/budget.ts`, read by the views and checked by tests. Existing numbers
come from the code (R: `core/constants.ts:40-41` `CELEBRATE_MS` 1400 and calm 900; `game/particles.ts:53, 93, 104`
`MAX_PARTICLES` 240, `CELEBRATION` 70, `BIG_CELEBRATION` 110) and the audio spec (cue lengths, loudness, rate limits).

| Surface | Longest motion | Moving things at once | Particles (calm, reduced motion) | Sound | Rate limit |
|---|---|---|---|---|---|
| Spark | 1 s, inside the beat; adds 0 ms to it | 1 (the little star or one leaf) | 0, added to the beat's existing burst (0, 0) | the guide's sting, ≤ 0.7 s, -28 LUFS, ducked under speech | 1 per item |
| Card | entrance ≤ 400 ms (opacity, scale 0.9 to 1); idle breathing 4 s cycle, 2% scale | 2 (the little star and its guide) | ≤ 24 once on entrance (0, 0) | the land's `reward` cue, ≤ 3.5 s, -23 LUFS short-term | 3 per session; the `reward` cue at most every 4 s (audio spec) |
| `celebrate3` (mastery) | unchanged | unchanged | `BIG_CELEBRATION` unchanged | unchanged | unchanged: the card follows the beat, it does not add a second burst |
| Little star at a station | idle hop 600 ms every 6 s or slower; napping breath 5 s cycle | 1 per station; at most 3 animated stations on screen | 0 | none until tapped; tap: its chirp ≤ 0.5 s, -30 LUFS | chirp at most every 600 ms per star |
| Den | a moved item glides ≤ 250 ms; a trick ≤ 1.2 s | 1 (the item moving or the star doing its trick) | 0 | chirps and the guide's sting on tap | as above |
| Gift in a moment | fade in ≤ 300 ms | 1 | 0 | none beyond the moment's own | 1 per moment |
| Today row, ribbons | none (static) | 0 | 0 | storyteller on tap | n/a |

Global rules: never a flash above 3 per second (WCAG 2.3.1), never screen shake, camera zoom or a full-screen wipe;
reduced motion turns every motion above into an opacity change of at most 200 ms and stops idle loops (a still
pose stands in); calm mode sets particles to 0, removes stings from sparks and lowers the cue 6 dB low-passed (audio
spec). With the Sound switch off nothing in this table plays, and every line still shows as a caption.

### 3.11 Data model and migration

#### 3.11.1 IndexedDB v4

One v4 step across specs (science §3.12 asks for one). Whichever of science SC-11 and this spec's RW-03 lands first
writes the whole block, creating every v4 store; the other adds nothing to `db.ts`.

```ts
// persistence/db.ts (changed): DB_VERSION = 4
if (step(4)) {
  db.createObjectStore("creatures", { keyPath: "skill" });
  const memories = db.createObjectStore("memories", { keyPath: "id" });
  memories.createIndex("byPlace", "place");
  db.createObjectStore("dens", { keyPath: "land" });
  const observations = db.createObjectStore("observations", { autoIncrement: true }); // science SC-11
  observations.createIndex("byPlace", "place");
  observations.createIndex("byTs", "ts");
  if (oldVersion >= 1) void seedCreatures(tx);   // every collected Wonderling and every mastered skill becomes "home"
}
```

`seedCreatures` writes one `home` row per `collection` row (using `unlockedAt`), per owned `sticker.skill.*` row
without one (using `earnedAt`; this is how a Reef skill mastered and then slipped is still remembered, because
Reef skills have stickers but no Wonderling today), and per mastery row at or above 0.95 without one (using
`lastSeenAt`, or 0 and "" when unknown). It never deletes. Wins, tricks and memories are derived
from the attempt log at the next boot and marked seen (§3.10.1), so a child who has played for months finds their
little stars already grown, with no burst of announcements.

`rewardsOwned` rows gain an optional `seenAt` (schemaless; no migration) for the "new" ribbon. `OwnedReward.kind`
gains `"gift"`.

#### 3.11.2 Attempt fields

This spec needs two optional fields beyond those the sibling specs already ask for. All land in the one
`core/types.ts` change across specs (math §3.16, science §3.12):

| Field | Holds | Asked by |
|---|---|---|
| `why` | why the item was served | math ME-17; zones adds `"note"`; **this spec adds `"challenge"`** |
| `cpa` | the tier served | science, math |
| `hints`, `tag`, `kind`, `step`, `strategy`, `scaffold` | as in the sibling specs | science, math |
| **`place`** | the place the item was played in | **this spec** (memories per place must survive content changes) |
| **`day`** | local `YYYY-MM-DD` at write time (`story/progress.ts` `localDay`) | **this spec** (gaps in calendar days; stable across time-zone changes) |

All are ids, enums or small numbers: no text, no recordings, no durations (the evidence doc's D6: no response time).
`rewards/attemptView.ts` reads old rows without them: `day` from `localDay(new Date(ts))`; `place` from the item's `place` in
`CONTENT`, else, for a Jungle item only, from `regionOf` (which answers a Jungle region even for Reef items, R:
`game/guides.ts` `regionOf`, so it is never consulted for an item that has a `place`); an activity id no longer in
`CONTENT` gets no place and counts for growth but for no place memory.

#### 3.11.3 Backup

`persistence/transfer.ts` snapshot v4 adds `creatures`, `memories`, `dens` (and science's `observations`). A v3 file
imports, then seeds and derives as in §3.11.1. On Android, Auto Backup stays on (stores-and-compliance D6), so a new
phone keeps everything.

Restore is untrusted input (engineering-health item 4 asks for caps), so the snapshot's Zod schemas bound every new
row:

```ts
// persistence/transfer.ts (changed)
const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""));
const ID = z.string().min(1).max(64).regex(/^[a-z0-9_.:-]+$/);           // ids only: never free text
const creatureRow = z.object({
  skill: ID, homeAt: z.number().int().min(0), homeDay: DAY,
  wins: z.array(z.object({ at: z.number().int().min(0), day: DAY })).max(4),
  trickAt: z.number().int().min(0).optional(),
  seen: z.enum(["hiding", "peeking", "home", "growing", "big", "bright", "starlight"]),
  trickSeen: z.boolean(),
}).strict();
const memoryRow = z.object({
  id: ID, place: ID, kind: z.enum(["met", "kept_going", "own_way", "helped", "remembered", "tricky"]),
  at: z.number().int().min(0), day: DAY, seen: z.boolean(),
}).strict();
const denRow = z.object({ land: ID, v: z.literal(1), spots: z.record(ID, ID) }).strict();
// arrays: creatures ≤ 1,000, memories ≤ 6 × 1,000, dens ≤ 64; spots per den ≤ 128
```

`.strict()` rejects any extra key, so a crafted file cannot smuggle a name or free text into a reward store (the
COPPA payload test, §7.1 invariant 17). Restore stays a true replace, as today (R: `persistence/transfer.ts:202-203`
clears and rewrites every store): the three new stores join the `replaced` list, because a restore is a grown-up's
explicit choice behind the gate, not play. After a restore, boot derivation raises every mark the restored log
supports, so a restored file can never show less than its own attempts prove. The restore confirmation already warns
that it replaces what is on the device; it gains one sentence: "Little stars, dens and friends come from the file too."

### 3.12 Session and player hooks

```ts
// shell/session.ts (changed, in the owner queue after ZP2 and ME-17)
export interface SubmitResult {
  wonderlings: Wonderling[];          // kept for old callers; empty once App uses events
  items: RewardItem[];            // every item this answer earned (today: written but never returned, R: session.ts:273-280)
  events: RewardEvent[];
}
export interface SessionOptions {
  now?: () => number;
  rewards?: RewardRecorder;       // injected by useRewards (lazy chunk); the session holds only this interface
  focus?: { skill: SkillId };     // started from a napping little star: serve that skill's best item first, why "review"
}
submit(grade: { correct: boolean; hints?: number; cpa?: CpaLevel; tag?: string }): Promise<SubmitResult>;
```

```ts
// rewards/engine.ts (new, lazy)
export interface RewardRecorder {
  /** After mastery and the attempt are written: raise high-water marks, save new items, return events. */
  record(attempt: AttemptFact, after: { pKnown: Readonly<Record<SkillId, number>> }): Promise<RewardEvent[]>;
  state(nowMs: number): RewardState;
}
export function createRewardRecorder(db: IDBPDatabase<WonderlingsDB>, opts: { napsShown: boolean }): Promise<RewardRecorder>;
```

- The recorder's writes happen inside `submit`, before it returns, so nothing earned is lost if the child closes the
  app during the card.
- **"You remembered!" praise.** `rewards/acknowledge.ts` `rememberedLine(skill, gapDays)` returns the line ids for a
  right first try served with `why: "review"`: "You remembered how to make ten!" and, when the gap is 7 days or more,
  "...after a long time!". Time words stay relative ("a long time"), never a number of days. The player's praise path
  (science SC-02 owns `player/`; math ME-17 asks for the same `why: "review"` praise) calls it.
- **The spark slot.** `ActivityPlayer` gains one optional prop, `spark?: SparkProps`, rendered in the guide corner
  during the beat (one line in SC-02's window).
- **The next item waits for the card.** `useRewards` holds the planned card; `App.tsx` does not mount the next
  `ActivityPlayer` until it is dismissed, so the next ask is never spoken under the card.

### 3.13 Shell wiring

```ts
// rewards/useRewards.ts (new)
export interface Rewards {
  recorder: RewardRecorder | null;            // null until the lazy chunk loads (a few hundred ms after boot)
  state: RewardState | null;
  card: RewardEvent | null; dismissCard(): void;
  spark: RewardEvent | null;                   // for the item now celebrating
  today(day: string): TodayRow;                // for the zones Today page
  openDen(land: string): void; openHall(): void;
}
export function useRewards(deps: { db; settings; ready: boolean; nowMs: () => number }): Rewards;
```

`App.tsx` changes (in the zones ZP7 quiet window): `FriendshipMoment` is removed; `earned` comes from
`rewards.state.everHome`; `handleComplete` passes `SubmitResult.events` to `planAnnouncements`; the `View` union gains
`den` and `hall` (replacing `collection`); the next item waits for `card`.

### 3.14 Modules and files

| File | New / changed | Holds |
|---|---|---|
| `rewards/model.ts` | new | the types and constants of §3.2 |
| `rewards/creatures.ts` | new | the creature table (§3.3), `familyOf`, `homePlaceOf` |
| `rewards/attemptView.ts` | new | `toFact(row)`: old and new attempts to `AttemptFact` |
| `rewards/growth.ts` | new | home, wins, stage, peek, naps, tricks (pure) |
| `rewards/memories.ts`, `rewards/friendship.ts` | new | memories per place; depth and openings (pure) |
| `rewards/keepsakes.ts` | new | one gift per place, one souvenir per land: name, art, the guide's line |
| `rewards/derive.ts`, `rewards/events.ts`, `rewards/announce.ts`, `rewards/acknowledge.ts` | new | state, diff, plan, "remembered" lines (pure) |
| `rewards/rules.ts` | new | the rule register `RULES` (§3.19): every rule's function, grown-up sentence and test name |
| `rewards/budget.ts` | new | the sound and animation budget constants (§3.10.5) |
| `rewards/engine.ts`, `rewards/useRewards.ts` | new | persistence and the React hook |
| `rewards/dens.ts`, `rewards/denArrange.ts` | new | den data and the pure arrangement |
| `rewards/DenView.tsx`, `rewards/DenHall.tsx`, `rewards/ScrapbookView.tsx`, `rewards/FriendGarland.tsx`, `rewards/RewardCard.tsx`, `rewards/Spark.tsx` | new | the views (each its own lazy chunk; the garland is small and also mounts in the journal) |
| `rewards/lines.ts` | new | `rewardNarration()`: every line of §6 |
| `rewards/simulate.ts` | new (test support) | seeded simulated learners for property tests and the notebook |
| `rewards/rewardCatalog.ts`, `rewardTypes.ts`, `earn.ts`, `catalog.ts`, `award.ts` | changed | the generated catalogue; `everHome`; `gift` kind |
| `rewards/StickerBookView.tsx`, `ChooserView.tsx`, `rewardArt.tsx` | changed | one section per open land; voiced labels; layered creature art |
| `rewards/MyJungleView.tsx`, `CollectionView.tsx`, `FriendshipMoment.tsx` | removed | replaced by `DenHall`, `DenView`, `RewardCard` |
| `rewards/friends.ts` | changed | legacy hearts for Newton, Echo and Journey only |
| `persistence/db.ts`, `persistence/transfer.ts` | changed | v4 stores; snapshot v4 |
| `shell/session.ts` | changed | `SubmitResult`, `SessionOptions.rewards` and `focus`, attempt fields |
| `parent/ProgressReport.tsx`, `parent/RewardRules.tsx`, `parent/Certificate.tsx`, `progress/summaries.ts` | new | the grown-up views and their pure numbers |
| `settings/settings.ts`, `settings/SettingsView.tsx` | changed | `napsShown` (default true) |
| `scripts/blender/models/creatures.py`, `dens.py`, `keepsakes.py` | new | Blender models that use the piece kit unchanged |
| `public/sprites/creatures/**`, `public/sprites/dens/**`, `public/sprites/keepsakes/**`, `rewards/art.json` | new | rendered layers and their manifest |
| `notebooks/rewards.py`, `scripts/rewards/export-sim.ts` | new | the marimo and DuckDB notebook (CLAUDE.md rule) |

### 3.15 Seams shared with sibling specs

| Seam | Files | Owner | This spec needs | This spec gives |
|---|---|---|---|---|
| Attempt fields | `core/types.ts` | the one cross-spec change (math ME-02 / science SC-01) | `place`, `day`, `why: "challenge"` | — |
| IndexedDB v4 | `persistence/db.ts`, `transfer.ts` | one v4 step; first of SC-11 or RW-03 | `creatures`, `memories`, `dens` | `observations` created in the same block if RW-03 is first |
| Session scope, `why`, `focus` | `shell/session.ts` | ZP2, then ME-17, then RW-08 (one owner at a time) | `why` served and stored; place-scoped pools; a `focus` option | — |
| Per-skill stability | `mastery/stability.ts` | math ME-17 | `skillHalfLifeMs(facts, skill)` | naps use it; until it lands, the fixed 14 days |
| Challenge pools | math `practice/`, reading and science engines | ME-19; reading and science owners | items served with `why: "challenge"`; child label "Tricky game" | the trick and `tricky` memory rules |
| Spot the slip by the little star | `math/slip.ts` and siblings | math ME-12 (slip) | Q8: allow the skill's little star (once home) as the one who slips | the creature's art and name token |
| Praise for reviews | `game/story.ts` praise path, `player/` | science SC-02 | calls `rememberedLine` | `rewards/acknowledge.ts` |
| Spark slot | `player/ActivityPlayer.tsx` | science SC-02 | one optional prop | `rewards/Spark.tsx` |
| Gifts in moments | `story/types.ts` (`Beat.gift?`), `story/StoryMoment.tsx` | zones ZP0 and ZP7 | a gift slot in place_helped and land_helped | `planAnnouncements().beatGift` |
| Nav bar label | `world/LandNavBar.tsx` | zones ZP7 | — | the label and icon (§3.9) |
| Little stars at stations | `world/LandStation`, `world/LandView.tsx`, `worldmap/WorldMapView.tsx` | zones ZP7 | a `stationStars(placeId)` slot | `rewards/StationStars.tsx` (part of RW-10) |
| Today row | `story/journal/TodayPage.tsx` | zones ZP11 | one row slot | `rewards.today(day)` |
| Friends in the journal | `story/JournalView.tsx` land pages (today they show each met guide's fact, R: `story/JournalView.tsx`) | zones ZP11 | one slot per guide on its land page: the six-leaf garland, which opens that guide's scrapbook | `rewards/FriendGarland.tsx` (part of RW-11) and `ScrapbookView` |
| Star Map glow (optional) | `story/journal/StarMapPage.tsx` | zones ZP11 | — | `starGlow(skill): 0..5` from the stage, if ZP11 wants it |
| Souvenirs on the Star Rocket | `world/TripVehicle.tsx` | zones ZP8 | — | `souvenirsOwned()` (never revoked, unlike `storyState().souvenirs`) |
| Errands | `world/errands.ts` | zones ZP9 | no reward per errand (zones' ask, agreed) | an errand item still counts for growth like any item |
| Facts Garden | `practice/garden.ts` | math ME-19 | no reward from garden growth (avoids double counting) | the same "never shrinks" rule, tested by its own spec |
| Lines and packs | `audio/lines.ts`, `audio/packs/*` | voicepacks VP1 | one source call; a `heard` tag `den:<land>` mapped to the land pack | `rewardNarration()` |
| Reward cue, stings | the mixer | audio spec ENGINE | the existing `reward` cue and guide stings; no new event | — |
| Piece and den art | `scripts/blender/**`, `public/sprites/**` | the piece-art pipeline | the kit, unchanged, after it merges | new model files |

### 3.16 What stays subject-agnostic

Everything in `rewards/` keys on `SkillId`, place id and land id. Subject appears only in `familyOf` (from the land)
and in the `own_way` memory's line (from the tier's name for that subject). Opening a land needs data, not code:

| Automatic from `story/lands.ts` and `SKILL_DAG` | Authored when a land opens (the coverage test lists what is missing) |
|---|---|
| Stickers, companions, backgrounds, land theme from the land palette, perches and shelves (fallback den), stages, naps, memories | Creature rows (name, phrase, emblem, tint), gift and souvenir names and lines, den name and Blender art, the land accessory, each guide's second fact with its source, the lines in §6 |

The coverage test (`rewards/coverage.test.ts`) joins story-bible §11's land-opening checklist.

### 3.17 Platforms

| Platform | Needs | Notes |
|---|---|---|
| Web browser | Reward views and art are lazy chunks; a land's creature and den art loads when the child enters it. The app entry is near its budget (191,036 of 191,350 bytes gzip on a branch, math §3.18), so the session gains only the `RewardRecorder` interface; `engine.ts` and `derive.ts` load after first paint. | Storage can be evicted by the browser. `navigator.storage.persist()` is asked only from the grown-ups' area (a "Keep progress safe on this device" button), because some browsers show a permission prompt a child should not see. Whether Safari's storage limits apply to a home-screen install is unverified (M); the backup reminder lives in Grown-ups. |
| Installed desktop PWA | Keyboard-first dens and scrapbooks; at 1440x900 the den shows every perch at once. | Mouse and touchpad act as pointers; nothing is hover-only. |
| Phone (Capacitor and browsers), 667x375 sideways | Short-screen layout (`SHORT_SCREEN_QUERY`): the den pages its perches (at most 6 a page, arrow buttons ≥ 56 px); the card is a two-column sheet (little star left, words and buttons right). | Art is bundled per platform; no network. Android Auto Backup carries the stores to a new phone (stores D6). |
| Tablet (iPad 1180x820, Android) | Full den, bigger perches. Touch, Apple Pencil and stylus act as pointers. | Fire HD 8 memory: one land's den layers resident at a time (U: about 3 MB decoded). |
| Godot desktop build | **Explicit non-parity.** Godot keeps its 8-Wonderling collection and Jungle stamps. No dens, growth, naps or memories. `godot/README.md` says so. | The React app is the source build and the accessible one. |

### 3.18 Performance

- Boot derivation is one pass over the attempt log: O(attempts × skills per item). At 20,000 rows it is estimated
  under 40 ms on a mid-range phone (U); the RW-07 benchmark test fails above 80 ms in CI.
- Each submit updates only the item's skills and place: O(1) apart from the write.
- Den art: WebP layers at 1x and 2x, about 25 KB per creature layer set and 300 KB per den (U).

### 3.19 The rule register: every rule as a pure function

Every rule that decides what a child sees, owns or hears is one exported pure function, listed in
`rewards/rules.ts` (`RULES`, a typed array of `{ id, fn, file, grownUpText, test }`). The grown-up "How things come
home" page renders `grownUpText` from this list, and `rewards/rules.test.ts` fails if a rule has no test, no
grown-up sentence, or reads anything outside its "Reads" column. "Facts" are `AttemptFact[]` (the normalised log,
§3.2); "rows" are the stored high-water marks; `now` is passed in, never read.

| Id | Function (file) | Reads | Returns | Stored? | Pinned by |
|---|---|---|---|---|---|
| G1 home | `homeOf(skill, row, pKnown, rangeShown, masteredAt)` (`growth.ts`) | rows, mastery, facts | when the little star came home, or null | yes, `creatures.homeAt` | invariants 3, 9 |
| G2 peek | `isPeeking(skill, solved, home)` (`growth.ts`) | `mastery/evidence.ts` solved sets | true after `PEEK_ITEMS` distinct first-try items, before home | no (derived) | unit: 1 item false, 2 true, home false |
| G3 wins | `countWins(skill, home, facts)` (`growth.ts`) | facts | counted later-day rememberings (≤ 4) | yes, `creatures.wins` (max with derived) | invariants 4, 5, 6 |
| G4 stage | `stageOf(home, wins, peek)` (`growth.ts`) | G1-G3 | `Stage` | `seen` only | invariant 3 |
| G5 nap | `isNapping({ home, pKnown, lastPracticedAt, halfLifeMs, nowMs, enabled })` (`growth.ts`) | mastery, facts, `now`, setting | true when a review is due | no | invariant 7 |
| G6 wake | `wokeBy(before, after, fact)` (`events.ts`) | two G5 results and the fact | `{ remembered }` or null | no | unit: any attempt wakes; right first try sets `remembered` |
| G7 trick | `trickOf(skill, home, facts)` (`growth.ts`) | facts (`why: "challenge"`) | the first right first try after home, or null | yes, `creatures.trickAt` | unit: second success adds nothing |
| M1-M6 memories | `memoryAt(place, kind, facts, creatures)` (`memories.ts`) | facts, rows | the first fact meeting §3.7.1's predicate, or null | yes, `memories` | invariant 8 |
| F1 depth | `depthOf(memories, legacyHearts)` (`friendship.ts`) | M1-M6, `friendshipHearts` | 0 to 6 | no | unit: monotone; legacy floor |
| F2 openings | `openingsAt(depth)` (`friendship.ts`) | F1 | second fact, special hello, picture of us | no | unit: 2, 4, 6 |
| O1 ever home | `everHome(rows)` (`derive.ts`) | rows | the set of skills ever home | via G1 | invariant 9 |
| O2 items | `isRuleMet(rule, everHome)` (`earn.ts`, the five existing rule types) | O1, `story/lands.ts` | met or not | yes, `rewardsOwned` | today's `earn.test.ts`, invariant 3 |
| O3 tricky offered | `trickyOffered(place, everHome)` (`derive.ts`) | O1, the place's skills | true once the place is helped | no | unit |
| O4 den full | `denFull(land, state)` (`dens.ts`) | O1, O2 | true when every live skill and place of the land is home | no | unit |
| A1 remembered line | `rememberedLine(skill, gapDays, why)` (`acknowledge.ts`) | the fact, the previous fact of the skill | line ids, or none | no | unit: only `why: "review"` right first try |
| A2 plan | `planAnnouncements(events, shown)` (`announce.ts`) | events, cards shown this session | spark, card, beat gift, later | no | invariant 12 |
| A3 new | `isNew(row)` (`derive.ts`) | `seen` / `seenAt` | ribbon or not | `seen` | unit |
| A4 today | `todayRow(day, events)` (`derive.ts`) | events of that local day | faces for the Today page | no | unit |

Two properties hold for the whole register and are tested over it, not rule by rule: **the same inputs give the
same outputs under any system clock and any number of runs** (invariant 1), and **adding facts can only add to what
is stored** (invariant 3). Nothing in the register reads a count of sessions, minutes, days in a row, hints or speed;
the static scan in invariant 2 is run over every file the register names.

---

## 4. Content

### 4.1 Little stars for every skill that plays today

Standards are the Common Core codes the skills teach (for the two Octopus Cave skills, R: `mastery/dag.ts:26-27`;
the rest are my mapping, U). Names are drafts for Tyler (Q3); the 8 Jungle names exist today (R: `rewards/catalog.ts`).

| Skill | Standard | Land, area | Guide (voice) | Little star | Emblem | Accessory | Blender assets |
|---|---|---|---|---|---|---|---|
| `number_sense.count` | K.CC.4-5 | Jungle, Banana Grove | Beaker ("Ooh!") | Tally | tally marks | leaf hat | Wonderling body set; emblem; Jungle leaf hat |
| `number_sense.cardinality` | K.CC.4b | Jungle, Banana Grove | Beaker | Howmany | a ringed group | leaf hat | emblem |
| `number_sense.compare` | K.CC.6 | Jungle, Banana Grove | Beaker | Moreless | two bunches | leaf hat | emblem |
| `fluency.make_ten` | K.OA.4 | Jungle, Lily Pond | Rhythm ("Plip, plop!") | Tenny | ten-frame | leaf hat | emblem |
| `fluency.add_within_20` | 1.OA.6 | Jungle, Lily Pond | Rhythm | Sumo | plus of lily pads | leaf hat | emblem |
| `place_value.teen` | K.NBT.1 | Jungle, Tower Cliffs | Atlas ("Hmm-hmm.") | Teenie | one bundle and nuts | leaf hat | emblem |
| `place_value.two_digit` | 1.NBT.2 | Jungle, Tower Cliffs | Atlas | Rodney | bundles and nuts | leaf hat | emblem |
| `equality.relation` | 1.OA.7 | Jungle, Seesaw River | Pixel ("Blink, blink!") | Equa | a level seesaw | leaf hat | emblem |
| `subtraction.take_away_10` | K.OA.2 | Reef, Shell Beach | Shelly ("Click, clack!") | Minny | a shell leaving a pool | small shell | emblem; Reef shell |
| `subtraction.part_whole` | K.OA.3 | Reef, Shell Beach | Shelly | Bitsy | a split pool | small shell | emblem |
| `subtraction.missing_addend` | 1.OA.4 | Reef, Kelp Forest | Otto ("Splish!") | Gappy | a raft with a gap | small shell | emblem |
| `subtraction.within_20` | 1.OA.6 | Reef, Kelp Forest | Otto | Subby | bubbles popping | small shell | emblem |
| `number_sense.count_120` | 1.NBT.1 | Reef, Octopus Cave | Inky ("Wiggle, wiggle!") | Pearly | a pearl path | small shell | emblem |
| `place_value.ten_more_less` | 1.NBT.5 | Reef, Octopus Cave | Inky | Hopten | a pearl string up and down | small shell | emblem |

### 4.2 Families and accessories for every land

| Land | Subject | Family | Accessory (one Blender model) | Naming pattern (Q3) | Example |
|---|---|---|---|---|---|
| Wonderlings Jungle | math | Wonderling | leaf hat | the idea, made cuddly | Tally, Tenny |
| Coral Reef | math | Wonderling | small shell | same | Minny, Pearly |
| Sky Isles | math | Wonderling | cloud puff | same | Inchy (length), Ticky (time) |
| Sunny Desert | math | Wonderling | star tile | same | Squarey, Halfie |
| Snowy Mountains | math | Wonderling | knitted scarf | same | Hundo, Penny-Coin |
| Sunny Savanna | math | Wonderling | acacia flower | same | Evvy (odd and even), Rowsy (arrays) |
| Polar Ice | math | Wonderling | snowflake earmuffs | same | Tiley, Fracky |
| Starlit Space | science (zones Q1) | Wonderling | comet tail | the wonder | Nighty (stars at night), Sunpath |
| Word Waterfall | reading | Wordling | water drop | the sound game | Rhymo, Clappy |
| Alphabet Orchard | reading | Wordling | apple leaf | the letter work | Lettie, Tilo |
| Storybook Town | reading | Wordling | bookmark | the word work | Seeword, Storia |
| Discovery Grove | science | Wonderling | petal | the living thing | Sprout, Nesty |
| Tinker Canyon | science | Wonderling | copper gear | the force or material | Pushy, Glowy |
| Rainy Wetlands | science | Wonderling | reed | the weather or water | Drizzle, Rivery |
| Folktale Farm, Dino Valley (zones Q3) | reading | Wordling | straw hat; fossil | same | when they open |

### 4.3 Gifts: one prop from each place

A place's gift is one thing from its `props` line in `story/lands.ts`, modelled in Blender with the piece kit, so it
matches the board pieces the child played with (Tyler's "every piece belongs to its environment").

| Place | Guide | Gift | Guide's line when given |
|---|---|---|---|
| Banana Grove | Beaker | a banana basket | "Ooh! This is for your treehouse: my banana basket." |
| Lily Pond | Rhythm | a lily pad and a coconut | "Plip, plop! A lily pad for your treehouse." |
| Tower Cliffs | Atlas | a bamboo bundle of ten | "Hmm-hmm. A bundle of ten, for your treehouse." |
| Seesaw River | Pixel | a little log seesaw | "Blink, blink! A seesaw that always balances." |
| Shell Beach | Shelly | a tide-pool shell | "Click, clack! A tide-pool shell for your grotto." |
| Kelp Forest | Otto | a curl of kelp | "Splish! Some kelp to float in your grotto." |
| Octopus Cave | Inky | a string of ten pearls | "Wiggle, wiggle! Ten pearls for your grotto." |
| Every other place | its guide | the first prop named in its `props` line (for example Cloud Meadow: a cloud puff; Rhyme Rocks: a picture stone; Needs Garden: a watering card) | authored when the place opens |

Souvenirs are the existing ones (R: `story/lands.ts`): Newton's compass, a shiny shell porthole, a balloon sail, a
tiled star window, a brass bell, a pair of jeep wheels, a pair of warm rocket fins, a rainbow streamer, an apple-wood
steering wheel, a library lantern, a pair of petal wings, a set of copper gears, a weather vane; Starlit Space's
becomes "a star compass" (zones §4.3). Each is a Blender model on the den's stand.

### 4.4 Dens

| Land | Den (child word) | Scene (Blender interior) | Spoken by |
|---|---|---|---|
| Wonderlings Jungle | Treehouse | a wooden treehouse room with branch perches and a vine shelf | storyteller; Newton's hello on first visit |
| Coral Reef | Grotto | a sea cave with coral ledges and a shell shelf | storyteller; Shelly |
| Sky Isles | Cloud Nest | a nest on a cloud, with balloon-basket shelves | storyteller; Bluebell |
| Sunny Desert | Star Tent | a striped tent with tiled shelves | Cammie |
| Snowy Mountains | Lodge Loft | a log loft with a brass-bell beam | Gracie |
| Sunny Savanna | Hollow Tree | a baobab hollow with woven-nest shelves | Mo |
| Polar Ice | Igloo | an ice room with snow ledges | Frost |
| Starlit Space | Star Dome | a small observatory dome with star perches | Lumi |
| Word Waterfall | Falls Cave | a cave behind the waterfall | Dash |
| Alphabet Orchard | Barn Loft | an apple barn loft | Bea |
| Storybook Town | Library Attic | a cosy attic with book shelves | Penny |
| Discovery Grove | Burrow | a flowered burrow | Dottie |
| Tinker Canyon | Workshop | a mine workshop with gear shelves | Bruno |
| Rainy Wetlands | Reed Hut | a hut on stilts among reeds | Hattie |

Until a den's Blender scene ships, `art: "fallback"` draws the land's painting, dimmed, behind generic wooden
shelves, so every land works the day it opens. Release gate: a land's den ships with its Blender scene (Q10).

### 4.5 Tricky games for the places that play today

The variants are the engines' (math spec §3.9-3.11 and §4.1); this table names what each guide's tricky game draws on.

| Place | Tricky game draws on | Pieces and board (the place's own) | The little star's role |
|---|---|---|---|
| Banana Grove | top counting and comparing rungs at the abstract tier; Spot the slip | banana baskets, bunches | Tally miscounts by one; the child fixes it |
| Lily Pond | make ten at the abstract tier; "another way" | lily pads in fives, coconuts | Tenny makes nine; the child adds one |
| Tower Cliffs | two-digit "another way" (34 as 2 tens and 14 ones) | bamboo bundles, nuts | Rodney swaps tens and ones |
| Seesaw River | a turnaround balance (`8 = 5 + 3`) | the log seesaw, river stones | Equa puts the sum on the wrong side |
| Shell Beach | take away and part-whole at the top rungs; Spot the slip | shells in tide pools | Minny takes away one too many |
| Kelp Forest | missing part and subtract within 20, abstract | otter rafts, bubble pad | Gappy finds the wrong part |
| Octopus Cave | ten more and ten less from a far start; counting back across a row | the pearl path | Pearly hops one pearl instead of a string |

For reading and science places, the tricky game is their engines' transfer items (§3.6), drawn on the place's board.

### 4.6 Friendship facts

Depth 2 opens each guide's second true fact. Each needs a source like `factSource` today (zoo, park service or
Audubon pages, as the first facts were checked: CLAUDE.md 2026-11-02). Today: 7 live guides. Finished World: about 70.
Facts are written in the guide's voice and pass the copy lint.

### 4.7 Grown-up content

- **How things come home**: generated from `describeRule` (R: `rewards/rewardCatalog.ts:104`) plus the stage and
  memory rules in plain words.
- **Progress report**: the evidence doc's §5.2 sections, plus "Remembering" (stages explained) and "Ready for a short
  review" (naps explained as normal). Every number captioned with how it is computed.
- **Certificate**: one per land helped: the child's name (from `profile`), the land's painting, its souvenir, the
  little stars that came home there. Made as a PNG on the device, printed or shared by the grown-up through the
  platform's share sheet (evidence doc EG8 for Android).

### 4.8 Art list (Blender, using the piece kit unchanged)

| Asset | Count | Layers or frames | Path |
|---|---|---|---|
| Family bodies | 3 families × 5 stages | awake, napping eyes; 3 trick poses each; 1x and 2x | `public/sprites/creatures/<family>/<stage>_<pose>@2x.webp` |
| Emblems | one per skill (14 today) | 1 | `public/sprites/creatures/emblems/<skill>@2x.webp` |
| Land accessories | one per land (14 + 2 proposed) | 1 per stage size | `public/sprites/creatures/accessories/<land>_<stage>@2x.webp` |
| Halo, nap mark, peeking glimmer | 3 | 1 | `public/sprites/creatures/fx/*` |
| Gifts | one per place (7 today) | idle, lit | `public/sprites/keepsakes/<land>/<place>@2x.webp` |
| Souvenirs | one per land | idle, lit | `public/sprites/keepsakes/<land>/souvenir@2x.webp` |
| Dens | one per land | day and evening (for Rest), perch and shelf coordinates in `rewards/art.json` | `public/sprites/dens/<land>/*` |

Models live in new files `scripts/blender/models/creatures.py`, `dens.py` and `keepsakes.py` that import the kit
(`docs/product/piece-art-pipeline.md`) without changing it, after the pipeline merges. `rewards/art.test.ts` checks
that every live skill, place and land has its files on disk.

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility, surface by surface

| Surface | Rules |
|---|---|
| Little stars at stations | Real buttons, 56 px or more; accessible name "Bitsy, growing big, napping". Stage by shape and size, nap by a moon-and-"zzz" mark; never by colour alone. Idle hop stops under reduced motion; napping breath stays as a still image. |
| Spark | An `aria-live="polite"` caption with the same words as the speech; never takes focus; adds no time to the beat. |
| Card | `role="dialog"`, `aria-modal`, focus on **Keep going**, Escape = Keep going, focus returns to the board; both buttons 56 px or more with icon and word; tap the guide to hear it again; no timeout. |
| Den | Every little star, gift and spot is a button. Tap-to-place, drag and keyboard pick-up, aim, drop (Stage's model). Live region: "Tenny is on the top branch." Pages of at most 6 spots on a short screen. |
| Den hall, Sticker book, Choose, Scrapbook | Every item is voiced on focus and on tap, not only screen-reader text (fixes R: `rewards/StickerBookView.tsx:79`, `ChooserView.tsx:133`). Tabs and page arrows 56 px with icon and word. |
| Grown-up views | Tables with captions; WCAG 2.2 AA; printable. |
| Everywhere | Atkinson font; Okabe-Ito meaning in themes; land themes pass contrast checks (`a11y/themes.css` test); calm mode stills idle motion; nothing flashes more than 3 times a second. |

### 5.2 CPA

- Rewards never change which tier an item is served at; `player/cpa.ts` stays the authority.
- The `own_way` memory recognises the first success on the abstract tier at each place: the reward notices the CPA
  climb without pushing it.
- Tricky games use the abstract tier and still drop back to concrete after misses (`CPA_FALLBACK_MISSES`).
- Little stars and dens are decoration, not pieces: the pictorial and abstract tiers' plain marks are untouched.

### 5.3 The non-negotiables, one by one

| Rule | How this design keeps it | Proof (test) |
|---|---|---|
| **No timers** | No countdown, expiry, "before tomorrow" or auto-dismiss. Cards wait for the child (fixes `FRIENDSHIP_SHOW_MS`, R: `rewards/FriendshipMoment.tsx:40, 47`). Naps read elapsed time as a memory model, never as a deadline: nothing expires or is lost when a nap goes unanswered (§5.3.1). | `RewardCard.test.tsx` with fake timers: still shown after 10 minutes. Static scan: no `setTimeout`/`setInterval` in reward views except animation frames gated by reduced motion. Property test: for any log, advancing `now` by any amount changes only `napping` flags, never a stage, memory, trick or owned item. |
| **No punitive streaks** | Nothing counts consecutive days, sessions or answers. Growth needs *gaps*, the opposite of a streak, and longer absences still count. A missed day or a missed first try costs nothing. | Property test: removing any day of play from a log never lowers any stage, memory or owned item. Copy lint bans "in a row", "every day", "streak", "don't break". |
| **No leaderboards** | No comparison with anyone, anywhere. Grown-up report has no percentiles or "ahead/behind". | Static scan of `rewards/`, `parent/ProgressReport.tsx`: no "rank", "percentile", "other children". |
| **No loot or variable-ratio rewards** | Every rule is a fixed function of mastery, later-day remembering and first-time effort. No chance, no surprises from randomness, no rarity, no currency, no shop. "Unexpected" means not announced, never random (§5.3.1). | `noVariableRatio.test.ts` extended to every file in the rule register (§3.19): no `Math.random`, `crypto`, `Date`, `performance.now`; rule types unchanged; same log gives the same state under any clock; a rule-name ban adds "surprise", "mystery", "rare", "bonus", "jackpot", "spin". |
| **Process praise** | Every reward line names an action ("you kept trying", "you remembered", "you found Minny's slip"). Trait words banned. | `rewards/copy.test.ts`: `BANNED_CHILD_WORDS` plus "good at", "genius", "best", "natural"; every line has an action verb from an allow list. |
| **CPA per concept** | §5.2. | `player/cpa.test.ts` unchanged and green; challenge items keep drop-back (RW-08 test). |
| **Mastery-gated, never coverage-gated** | Home means mastered with range shown. Stages, tricks and memories never open or close an area, land or activity. `ALL_AREAS_OPEN` stays. The only reward input to selection is `focus`, which the child chooses (waking a little star) and which only moves that skill's best item to the front. | Static test: no module under `mastery/` imports `rewards/`. Session test: the same seeded session with the recorder on and off serves the identical item sequence (without `focus`). |
| **COPPA-clean** | All state is on the device: ids, enums, small numbers, local days. No name in reward stores (the certificate reads `profile` on demand and is made on the device). No network, no notifications. | Schema test: reward rows hold no strings beyond ids, enums and day strings. `e2e/privacy.spec.ts` runs through every reward flow: zero third-party requests. |
| **Voice-first** | Every word a child can see in rewards is spoken: cards, sparks, dens, stickers, scrapbooks, curiosity lines. | `rewards/lines.test.ts`: every visible child string maps to a line in `rewardNarration()`. |
| **Accessibility-first** | §5.1; accessibility themes always owned. | axe on every reward view at three sizes; the always-owned theme tests (R: `rewards/noVariableRatio.test.ts:56-75`). |
| **Motivation without compulsion** | §5.5. | The simulation notebook shows cards per session stay at or under 3 and growth cannot be massed. |

#### 5.3.1 The two hard cases, argued in full

**Naps use the clock. Is that a timer?** A timer, in the sense the research warns about, is time pressure on the
child: a countdown, an expiry, a "come back by" deadline, or a loss when time runs out (Radesky et al. 2022 list
time pressure among manipulative designs, §2.1). Naps are none of these, and the design holds four lines that make
the difference testable:

1. Time can only change `napping`. It can never lower a stage, remove a memory, trick or item, or move a creature out
   of its den (property test above).
2. A nap has no end state. A little star asleep for a year is the same as one asleep for a day: same size, same
   smile, same words. There is no "very sleepy", no second stage of neglect.
3. Nothing reaches the child outside the app: no notification, no badge on the icon, no email (the app has no
   channel for any of these, and `e2e/privacy.spec.ts` checks that no request leaves the device).
4. No line says or implies that the child caused the nap or should prevent it. "Napping" is described as healthy
   ("Shh. Bitsy is napping."), and the copy lint bans "tired", "lonely", "sad", "waiting for you", "miss you" in
   reward lines (§5.4). The zones spec's "a friend misses you" badge is the one place a feeling is named, and it is
   that spec's, worded and tested there.

Sleep is also the right picture of the science: forgetting in the retention model is a drop in retrieval strength,
not a loss of what was learned (§2.2), and a child who sees a big, sleepy friend sees exactly that.

**Growth arrives on some days and not others. Is that a variable-ratio schedule?** A variable-ratio schedule pays
out after an unpredictable number of responses, by chance, independently of how well the response was done; it is
the slot-machine pattern loot boxes use. Here:

- **No chance anywhere.** The same log always gives the same growth (invariant 1); there is no random draw, and the
  static scan proves no randomness or clock can enter a rule (invariant 2).
- **Contingent on competence, not on effort count.** Growth follows a *right first try after a gap*: the child's own
  remembering. Playing more on the same day cannot produce it (invariant 4). That is performance feedback, which the
  meta-analysis treats as informational when it conveys competence (§2.1), not a payout schedule.
- **Rare and bounded.** At most four growth steps per skill, ever, at least 25 days apart in total; one trick per
  skill; six memories per guide. There is no infinite tail to chase.
- **The engine cannot tune it.** No rule reads engagement (sessions, minutes, returns), so nothing can be adjusted to
  maximise play; a reviewer can read every rule in `rewards/rules.ts` and on the grown-up page.

### 5.4 Copy rules for reward lines

- **Never before the fact:** "to get", "earn", "unlock", "win", "prize", "reward", "if you", "so you can", "next time
  you", "collect them all", "almost", "nearly", "only", "last chance".
- **Never pressure from a character:** "come back", "don't go", "don't leave", "I'm sad", "lonely", "hungry",
  "tired", "sleepy because", "waiting for you", "miss you" (the zones spec's existing review line is its own and is not a reward line).
- **Never numbers or counts** to the child: no numerals, no "x of y", no "all 14".
- **Always:** an action the child did, or what the child now knows. Relative time only ("on another day", "after a
  long time").
- `story/terms.ts` gains: little star (child "little star"; grown-up "Star creature: Wonderling, Wordling or
  Wonderling"), den, napping ("ready for a short review"), the five stage words, trick ("tricky game solved"),
  memory, gift, tricky game. "Level" stays banned: stages are never called levels.

### 5.5 Why a child repeats, and what the repeat trains

| Repeat motive | SDT need | What it trains | Compulsion pattern it is not |
|---|---|---|---|
| Wake a napping little star | relatedness, competence | spaced retrieval at the moment a review is due | not a hungry pet: nothing is harmed by waiting |
| Watch it grow on later days | competence | expanding-gap retrieval | not a streak: gaps, not consecutive days |
| The guide's tricky game | competence, autonomy | transfer, harder rungs, error detection | not a lure: never announced as a prize, one trick only |
| A friend's scrapbook | relatedness | different kinds of effort at each place | not a count: once per place |
| Arrange the den | autonomy | nothing (free play) | not a shop: nothing is bought |
| An errand from another land (zones) | relatedness | retrieval in a new context | not a reward per errand (zones' rule) |
| The Facts Garden (math) | competence | fluency with spaced recall | not grinding: growth only after spaced success |

Patterns refused, checked: variable ratio, streaks and loss aversion, daily login, countdowns and expiry, near-miss
effects, "almost there" progress bars, limited-time items, social comparison, parasocial guilt, completion counters,
autoplay, notifications, sunk-cost loss on quitting, currency and shops, purchases (story-bible §9; Radesky et al.
2022).

---

## 6. Audio and narration

### 6.1 Line inventory

Counts are estimates (U). "Today" is the Jungle and Reef: 7 live places, 14 skills, 7 guides. "World" assumes about
70 places, 150 skills and 75 guides.

| Kind | Speaker | Today | World | `heard` (voicepacks §2.2) | Pack |
|---|---|---|---|---|---|
| Creature tokens: name, phrase ("how to make ten"), tap line | the home place's guide | 42 | 450 | `den:<land>` and `land:<land>@<skill>` | land |
| Card, spark and moment templates (came home, 4 growth lines, 2 wake lines, trick, 6 memories, nap, wake invite, peek, gift, special hello, picture of us, tricky invite and "too tricky") | each place guide | 7 × 22 = 154 | 1,650 | `land:<land>@<skill>` for in-play; `den:<land>` for den | land |
| Second facts | each place guide | 7 | 75 | `den:<land>` | land |
| "You remembered" praise (2 per skill phrase pattern) | each place guide | 14 | 150 | `land:<land>@<skill>` | land |
| Item names (stickers, gifts, souvenirs, backgrounds, themes, companions) | storyteller | 84 | 600 | `shell` | core |
| Den names and hall, tabs, curiosity lines, "everyone is home", napping summary | storyteller | 30 | 60 | `shell` | core |
| Today row templates | storyteller | 4 | 4 | `shell` | core |
| **Total** | | about 335 | about 2,990 | | |

At about 2.5 s a line, today's batch is about 14 minutes of audio and the World's about 2 hours (U). Only item names
and den hall lines (about 100 today, 660 World) go to `core`.

### 6.2 Composition

Lines with a name are composed, never rendered with the name inside, like `audio/speakWithName.ts`: the template
piece in the guide's voice, then the token (the creature's name or phrase, rendered once in that guide's voice), then
the rest. For example Otto: "Splish!" + "Gappy" + "came home!" + "You know" + "how to find the missing part" + "now."
Each piece is an enumerated line with its own id (voicepacks `compose.ts`). The child's own name (the special hello)
uses the existing name pieces and the grown-up's recording or the device voice, as today. No line's text contains a
slot brace (voicepacks privacy guard).

### 6.3 Voices

- Each guide speaks in its own LibriTTS-R reader with the cartoon pass (`scripts/narration/toon.py`), as today.
- The storyteller (human, no toon pass) names items and dens, so labels are clear for pre-readers.
- Little stars do not speak words; they chirp. Their chirps are synthesized at runtime from the land's scale (audio
  spec's sting generator), one figure per family, so no new recordings are needed.
- `voices.json` needs no new speakers.

### 6.4 Rendering and fallback

- `rewardNarration()` is one new source in `audio/lines.ts` (voicepacks VP1). The voicepacks pending rule treats a new
  land's reward lines as part of that land's pending pack until rendered on the GPU machine.
- Until rendered, reward lines fall back to the on-device voice, which is acceptable for these words (no phonemes).
- The `reward` cue and the guide stings come from the audio spec; this spec adds no sound event.

---

## 7. Testing strategy

### 7.1 Unit invariants (build-failing)

1. **Determinism:** the same attempt log, rows and `now` give the same `RewardState`, under any system clock.
2. **Clock and chance free:** static scan of `growth.ts`, `memories.ts`, `friendship.ts`, `earn.ts`, `derive.ts`,
   `events.ts`, `announce.ts`, `acknowledge.ts`, `rewardCatalog.ts`, `rewardTypes.ts`: no `Math.random`, `crypto`,
   `Date`, `performance.now`, `setTimeout`, `setInterval` (extends `noVariableRatio.test.ts`).
3. **Monotone:** for any log and any extension of it, every stage, memory, trick, `everHome` member and owned item is
   still there and no stage is lower (seeded property test, 1,000 logs).
4. **No massing:** any number of attempts within one local day raises a stage by at most one.
5. **Ladder floor:** starlight needs at least 25 calendar days after home; each step needs its gap.
6. **First try of the day:** a day whose first try of the skill missed never counts, whatever follows that day.
7. **Naps:** `isNapping` equals `isDueForReview` for mastered skills; any attempt wakes; no attempt sequence makes a
   little star nap sooner than it would with no attempt; `napsShown: false` means never.
8. **Memories:** at most one per kind per place; `met` before any other; `helped` only when every skill is home.
9. **Never take back:** after a review slip, `storyState` still shows the place helped and the souvenir owned (fixes
   the Reef revocation; `story/story.test.ts` case with `earned` from `everHome`).
10. **Catalogue coverage:** every live skill has a creature row, emblem and sticker; every live place a gift,
    background and sticker; every open land a den, souvenir, theme and accessory; every art file exists
    (`rewards/coverage.test.ts`, `rewards/art.test.ts`).
11. **Subject-agnostic:** a synthetic reading land fixture (two places, three skills) gets Wordlings, gifts, a fallback
    den and memories with no code change.
12. **Announcement budget:** at most one spark per item and three cards per session over any event sequence; gifts
    never make a card.
13. **Copy lint and voice coverage:** §5.4 bans; every visible child string has a narration line; no slot braces.
14. **Accessibility is never a reward:** today's tests, unchanged.
15. **Migration:** v3 to v4 seeds creature rows from `collection`, owned `sticker.skill.*` rows and mastery; a fixture
    with a Reef skill mastered and then slipped seeds it as home; nothing deleted; v4 opens on v4; snapshot v4 round
    trip; a v3 snapshot imports and derives.
16. **Session:** `submit` returns every earned item and the events; attempts carry `place`, `day`, `why`; `focus`
    serves the skill first; selection is unchanged when the recorder is absent.
17. **Schema:** reward rows hold only ids, enums, numbers and day strings; the snapshot schemas are `.strict()` and
    reject a crafted file with an extra key, a long string or too many rows.
18. **Performance:** boot derivation over 20,000 synthetic attempts under 80 ms in CI.
19. **Rule register:** every exported function of the files in `RULES` is in `RULES`; every entry has a test that
    exists and a grown-up sentence that passes the grown-up copy check; the "How things come home" page renders one
    row per entry.
20. **Budget:** every reward view reads its durations, particle counts and rate limits from `rewards/budget.ts`;
    component tests with fake timers assert the spark adds 0 ms to `CELEBRATE_MS`, the card's entrance is at most
    400 ms, and reduced motion and calm mode produce 0 particles.
21. **Time only naps:** for any log and any two values of `now`, the derived states differ only in `napping` flags.

### 7.2 Simulated learners

`rewards/simulate.ts` (seeded, deterministic) plays learner profiles (fast, steady, struggling, holiday gap, plays only
one place) through the real session against fake IndexedDB for 120 simulated days. Assertions: cards per session at
most 3; a struggling learner gets at least `met` and `kept_going` memories at every place they play within their first
three sessions there; no learner's stages exceed the ladder; the share of sessions with a nap to wake stays between 0.2
and 0.8 for a steady learner (U, tunable). The same runs feed the notebook.

### 7.3 End to end (Playwright with `@axe-core/playwright`): `e2e/rewards.spec.ts`, `e2e/den.spec.ts`

1. Seed a database one item short of mastering `subtraction.missing_addend`; master it; the card appears, is voiced
   (audio spy), waits after 2 minutes on Playwright's clock, dismisses by keyboard and by tap; the next ask plays only
   after dismissal; axe 0.
2. Seed a mastered skill and move the page clock 6 days (`page.clock`); the little star naps on the land page; tap it,
   "Let's play"; the first item is that skill; answer right; the spark shows; the den shows it awake and one stage up.
3. Answer the review wrong first; the little star wakes ("to watch you play"), does not grow, does not shrink.
4. Den arrangement by pointer drag, tap-to-place and keyboard only; reload; the arrangement persists.
5. Tricky game: badge on a helped place; a Spot-the-slip item with the little star; first success teaches a trick; a
   second success teaches nothing new.
6. A review slip on a Reef skill: the Shell Beach stamp, the Grotto's gift and the souvenir stay.
7. Reduced motion and calm mode: no particles, opacity-only entrances (computed-style check).
8. Privacy: the existing zero-third-party-requests check runs through flows 1-6.
9. Grown-up: the Progress report and "How things come home" render behind the gate; numbers only there.

### 7.4 Screenshots

Baselines at **phone 667x375** (`phone-landscape`), **iPad 1180x820** (`ipad-landscape`) and **desktop 1440x900**
(the zones spec's `desktop-1440` project): the card, a spark mid-beat (still frame), the Treehouse and the Grotto
(day), a napping station, the den hall, the sticker book's Reef section, a scrapbook page, the Progress report.
`scripts/mobile/fit-check.mjs` gains the den, card and den hall on its 6 phone sizes. Visual baselines are taken on
the Windows machine as today (the Linux container renders text glyphs differently: CLAUDE.md Coral Reef gates).

### 7.5 Gates

`npm run verify` green (typecheck, vitest, Biome, build, bundle budget with the entry unchanged); e2e green on Windows
and Linux; axe 0 on every reward view; `npm run check:fit` green; `npm run knip` with no new unused files; the family
playtest (§9.1 risk 1) before the nap feature ships beyond a test build.

---

## 8. Work packages

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Sizes: S up to 2 days, M up to a week, L more than a week. Files are disjoint between packages of this spec; where a
sibling spec's file gets a line, the sibling package is named and the change lands in its window.

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| RW-01 | Model, terms and the creature table | `rewards/model.ts`, `rewards/creatures.ts` + test; additive terms in `story/terms.ts` (after zones ZP17's terms, same file) | none | `tsc` clean; every `SKILL_DAG` skill has a creature; 8 legacy ids unchanged; names pass the copy lint | S |
| RW-02 | Attempt view | `rewards/attemptView.ts` + test | none (uses the new fields once the cross-spec `core/types.ts` change lands) | old rows normalise (day from `ts`, place from `CONTENT` and `regionOf`); new rows pass through | S |
| RW-03 | Persistence v4 | `persistence/db.ts`, `persistence/db.test.ts`, `persistence/transfer.ts`, `persistence/transfer.test.ts` | RW-01; coordinate with science SC-11 (one v4 block) | invariants 15 and 17; science's `observations` present whichever lands first; the `.strict()` snapshot schemas and caps of §3.11.3; the three stores in the restore's `replaced` list | M |
| RW-04 | Growth and naps | `rewards/growth.ts` + test | RW-01, RW-02; reads `mastery/stability.ts` (ME-17) when present | invariants 3-7; the stage table of §3.4 reproduced | M |
| RW-05 | Memories and friendship | `rewards/memories.ts`, `rewards/friendship.ts` + tests; `rewards/friends.ts` (legacy rows only) | RW-02, RW-04 | invariant 8; depth openings; the legacy-hearts floor of §3.7.4; Newton, Echo and Journey unchanged | M |
| RW-06 | Catalogue for every land | `rewards/rewardCatalog.ts`, `rewardTypes.ts`, `earn.ts`, `catalog.ts`, `award.ts`, `keepsakes.ts`, `coverage.test.ts`, `noVariableRatio.test.ts`, `openPlaces.test.ts`, `rewardCatalog.test.ts`, `earn.test.ts` | RW-01 | invariants 2, 10, 11, 14; rule types unchanged; `everHome` drives rules | M |
| RW-07 | Derive, diff, plan, recorder, rule register | `rewards/derive.ts`, `events.ts`, `announce.ts`, `acknowledge.ts`, `engine.ts`, `simulate.ts`, `rules.ts` + tests (`rules.test.ts`) | RW-03 to RW-06 | invariants 1, 12, 18, 19, 21; §7.2 simulations green; backfill marks seen | M |
| RW-08 | Session integration | `shell/session.ts`, `shell/session.test.ts` | RW-07; zones ZP2 and math ME-17 have landed in this file | invariant 16; selection unchanged without a recorder | M |
| RW-09 | Card, spark and the budget | `rewards/RewardCard.tsx`, `rewards/Spark.tsx`, `rewards/budget.ts` + tests; removes `rewards/FriendshipMoment.tsx`; one optional prop in `player/ActivityPlayer.tsx` (science SC-02's window) | RW-07 | invariant 20; no timeout; focus rules; reduced motion and calm; axe 0 | M |
| RW-10 | Dens and stars at stations | `rewards/dens.ts`, `denArrange.ts`, `DenView.tsx`, `StationStars.tsx` + tests | RW-06, RW-07 | keyboard, pointer and tap-to-place; 56 px; fallback den for any land; full-den line | L |
| RW-11 | Den hall, stickers, Choose, scrapbooks | `rewards/DenHall.tsx`, `StickerBookView.tsx`, `ChooserView.tsx`, `ScrapbookView.tsx`, `FriendGarland.tsx`, `rewardArt.tsx` + tests; removes `MyJungleView.tsx`, `CollectionView.tsx` and their tests | RW-05, RW-06, RW-10 | every item voiced on tap and focus; one sticker section per open land; axe 0 | L |
| RW-12 | Shell wiring | `rewards/useRewards.ts` + test; `shell/App.tsx` lines (zones ZP7's quiet window); one label in `world/LandNavBar.tsx` (ZP7); the station slot in `world/LandView.tsx` (ZP7); the Today row in `story/journal/TodayPage.tsx` (ZP11); the guide garland slot in `story/JournalView.tsx` (ZP11); the gift slot in `story/StoryMoment.tsx` (ZP7) | RW-08 to RW-11; ZP7, ZP11 | the next item waits for a card; `earned` from `everHome`; reward views lazy; the entry chunk does not grow beyond the interface | M |
| RW-13 | Grown-up views and the nap setting | `parent/ProgressReport.tsx`, `parent/RewardRules.tsx`, `parent/Certificate.tsx`, `progress/summaries.ts` + tests; one entry in `parent/ParentArea.tsx`; `settings/settings.ts`, `settings/SettingsView.tsx` (`napsShown`; after the audio spec's settings lines) | RW-04 to RW-07 | numbers only behind the gate; every number captioned; certificate made on the device; setting honoured everywhere | M |
| RW-14 | Lines and copy lint | `rewards/lines.ts`, `rewards/lines.test.ts`, `rewards/copy.test.ts`; one source call in `audio/lines.ts` (voicepacks VP1); `den:<land>` heard tag in voicepacks' `packOf` (VP owner, one line) | RW-01, RW-05, RW-06 | invariant 13; the pending rule covers new land batches | S |
| RW-15 | Art | `scripts/blender/models/creatures.py`, `dens.py`, `keepsakes.py`; `public/sprites/creatures/**`, `dens/**`, `keepsakes/**`; `rewards/art.json`, `rewards/art.test.ts` | the piece-art pipeline merged; RW-01, RW-06 | files on disk for the Jungle and the Reef; Tyler reviews the little stars, Treehouse and Grotto at the Jungle's level of detail | L (Blender machine) |
| RW-16 | End to end and pictures | `e2e/rewards.spec.ts`, `e2e/den.spec.ts`, their baselines; additive entries in `scripts/mobile/fit-check.mjs` (after zones ZP15) | RW-09 to RW-13, RW-15 | §7.3 and §7.4 green in the container and on Windows | M |
| RW-17 | Notebook and docs | `notebooks/rewards.py` (marimo reading DuckDB tables from `scripts/rewards/export-sim.ts`: stage timelines per learner profile, naps per day, cards per session; sliders for the gap ladder, half-life growth and card budget; one panel per column; Okabe-Ito colours), `scripts/rewards/export-sim.ts`, `rewards/README.md`; `docs/design/story-bible.md` (lore paragraph for Wordlings and Wonderlings, reward rules, feature rows 11-13; after zones ZP17), `docs/product/expansion-plan.md` §4 superseded note, one line in `godot/README.md` | RW-07 for the notebook | the notebook runs headless and recomputes §3.4's table; docs match the code | S |

**Order.**

- **Wave 1, in parallel:** RW-01, RW-02, RW-06 (pure; no shared files).
- **Wave 2:** RW-03 (with SC-11), RW-04, RW-05, RW-14.
- **Wave 3:** RW-07; RW-15 starts once the piece-art pipeline merges.
- **Wave 4:** RW-08 (after ZP2 and ME-17 in `shell/session.ts`), RW-09 (in SC-02's window), RW-10, RW-11, RW-13.
- **Wave 5:** RW-12 (after ZP7 and ZP11), RW-16, RW-17's notebook.

**First shippable value.** RW-01 to RW-14 with the fallback den deliver, for today's Jungle and Reef: little stars for
all 14 skills, growth and naps, memories with all 7 guides, Reef gifts and souvenir, the Reef revocation fix, cards
that wait for the child, voiced reward screens, and the grown-up rules page. RW-15 then replaces the fallback art, and
every later land plugs in as data.

---

## 9. Risks and open questions

### 9.1 Risks

| # | Risk | Mitigation | Signal to act on |
|---|---|---|---|
| 1 | **Naps feel like neglect** to some children ("I made Tally tired"). | Warm framing (smiling, cosy, "napping" not "tired"); nothing lost; no character says it is sad; a grown-up setting; a family playtest with 5-7 year olds before release, watching for worry words. | Any child in the playtest expresses guilt or worry; then default `napsShown` off and keep naps only in the den. |
| 2 | **The den becomes a collect-them-all chase.** | Perches appear only after a place is met; no counters or "x of y"; a calm "everyone is home" end; items only from mastery. | Children ask "how do I get more?" more than they ask to play; then hide empty perches entirely. |
| 3 | **Too many celebrations** turn the game into the prizes. | The budget (R7), sparks inside the existing beat, gifts folded into existing moments. | Playtesters skip cards without looking; then lower `CARDS_PER_SESSION` to 2. |
| 4 | **Deliberate misses** for the `kept_going` memory. | Once per place, said once, never announced. | Simulated and observed: more than one first-try miss in a row on easy rungs after the memory exists; then nothing to change (the memory is already spent). |
| 5 | **Storage eviction** in a browser takes things back. | Ask `persist()` from Grown-ups; backup reminder there; native apps; Android Auto Backup. | Reports of lost progress on web; then add an install prompt for grown-ups. |
| 6 | **Cross-spec collisions** in `shell/session.ts`, `shell/App.tsx`, `player/ActivityPlayer.tsx`, `persistence/db.ts`, `core/types.ts`. | One owner at a time, named in §3.15; one v4 block; one attempt-field change. | A package cannot land without editing a file outside its row; then re-sequence, never co-edit. |
| 7 | **Art volume** (14 dens, 3 families, ~150 emblems). | Layered composition; fallback den; one accessory per land. | RW-15 takes longer than two weeks for two lands; then ship the fallback den for the Reef first. |
| 8 | **Narration volume** (about 3,000 lines for the finished World). | Composition with tokens; den lines in land packs. | The Reef batch exceeds 20 minutes of audio; then shorten templates. |
| 9 | **Entry bundle budget.** | Only an interface in the session; everything else lazy. | `npm run budget` fails; then move the recorder injection out of the entry entirely. |
| 10 | **Item ids change** between releases and old attempts stop mapping to places. | `place` stored on attempts; high-water marks in rows. | Coverage test warns about unmapped activity ids in a seeded old log. |
| 11 | **Keepsakes crowd out helping.** The world is framed as helping friends, and material rewards for helping reduced later helping in toddlers (Warneken and Tomasello 2008). | The guide's thanks and memory lead; a gift is one small prop inside that thanks, never named before, one per place, and never the reason a guide gives for asking. | Playtesters ask "what will Shelly give me?" before playing a place; then keepsakes become den decorations that appear without being handed over (no gift line), and the thanks stays. |
| 12 | **Restoring an older backup** lowers what a child sees. | Restore is a grown-up's explicit, gated choice, as today; the confirmation says so; boot derivation raises every mark the restored log supports. | A grown-up reports a child upset after a restore; then add "Keep what is on this device" as a second restore choice. |

### 9.2 Questions only Tyler can answer

Each has a default. If nobody decides, the default ships.

| # | Question | Default |
|---|---|---|
| Q1 | Reading ideas come home as **Wordlings** and science ideas as **Wonderlings**, beside the Wonderlings, all called "little stars" together? | Yes. |
| Q2 | Should little stars **nap** when a review is due, with a grown-up setting to turn naps off? | Yes, on by default, after the family playtest (risk 1). |
| Q3 | Creature names: drafts per land (for example Minny, Bitsy, Gappy, Subby, Pearly and Hopten for the Reef), approved by you when each land opens? | Yes; the Reef's six names as drafted unless you change them. |
| Q4 | Should a child ever hear **how** to get something ("master counting to get this")? | No. Children hear curiosity lines; grown-ups see every rule. |
| Q5 | Drop the planned count rewards (25/50/100/200 activities; kept going 5/15/30) in favour of spaced growth and per-place memories? | Yes. Items already owned stay owned. |
| Q6 | One **den per land** (Treehouse, Grotto, ...) plus a den hall, instead of one Treehouse holding everything? | Yes. |
| Q7 | A sourced **second fact** for every guide, opened by friendship? | Yes, written and checked as each land opens. |
| Q8 | In a tricky game, may the child's **own little star** be the one who slips, so the child helps it? | Yes, only after it is home, never the guide, never called silly. |
| Q9 | A printable **certificate** with the child's name for each land helped? | Yes, made on the device, behind the gate. |
| Q10 | May a land's rewards ship with the **fallback den** (its painting with shelves) before its Blender den is rendered? | No for release builds; yes for test builds. |
| Q11 | Cards per session: at most **3**? | Yes. |
| Q12 | Keep Newton, Echo and Journey's Jungle hearts as they are until the "who hints outside the Jungle" question (zones Q4) is settled? | Yes. |
| Q13 | Should guides give a small **keepsake** (one prop from their place) inside their thank-you, or should thanks be words and a memory only? | Keepsakes, inside the thanks, never named before (risk 11 says when to drop them). |

---

## 10. Sources

Checked with a web search in this session (S). Where only an abstract, a publisher page or a secondary summary was
seen, the claim in this spec is limited to what that page says.

Motivation and praise:

- Deci, Koestner and Ryan (1999), *Psychological Bulletin* 125(6), 627-668: https://pubmed.ncbi.nlm.nih.gov/10589297/ ;
  full text https://home.ubalt.edu/ntygmitc/642/Articles%20syllabus/Deci%20Koestner%20Ryan%20meta%20IM%20psy%20bull%2099.pdf
  (age and verbal-feedback results seen in search summaries; the unexpected-reward result is M, see below)
- Lepper, Greene and Nisbett (1973), *JPSP* 28, 129-137: https://typeset.io/pdf/undermining-children-s-intrinsic-interest-with-extrinsic-3qn44yqiou.pdf
- Warneken and Tomasello (2008), *Developmental Psychology* 44(6), 1785-1788, doi 10.1037/a0013860:
  https://scholars.duke.edu/publication/1458228
- Ryan and Deci (2000), *American Psychologist* 55(1): https://pubmed.ncbi.nlm.nih.gov/11392867/
- Ryan, Rigby and Przybylski (2006), *Motivation and Emotion* 30(4), 347-363, doi 10.1007/s11031-006-9051-8:
  https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf
- Henderlong and Lepper (2002), *Psychological Bulletin* 128(5), 774-795: https://pubmed.ncbi.nlm.nih.gov/12206194/
- Cimpian, Arce, Markman and Dweck (2007), *Psychological Science* 18: https://bps.org.uk/research-digest/how-praise-children
  (secondary summary)
- Mueller and Dweck (1998): https://www.columbia.edu/cu/psychology/courses/3615/Readings/Mueller_Dweck.pdf
- Gunderson et al. (2013), *Child Development*: https://pmc.ncbi.nlm.nih.gov/articles/PMC3655123
- Chase, Chin, Oppezzo and Schwartz (2009): https://link.springer.com/doi/10.1007/s10956-009-9180-4
- Calvert et al. (2019), *Child Development* 91(5), doi 10.1111/cdev.13341:
  https://college.georgetown.edu/news-story/study-finds-childrens-math-learning-improves-by-interacting-with-intelligent-characters/
- Hanus and Fox (2015), *Computers & Education* 80, 152-161, doi 10.1016/j.compedu.2014.08.019: https://dblp.org/rec/journals/ce/HanusF15
  (abstract and secondary summaries)
- Radesky et al. (2022), *JAMA Network Open* 5(6): https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/

Memory, practice and the curriculum frames:

- Roediger and Karpicke (2006), *Psychological Science* 17(3): https://pubmed.ncbi.nlm.nih.gov/16507066/
- Cepeda, Vul, Rohrer, Wixted and Pashler (2008), *Psychological Science* 19(11): https://pubmed.ncbi.nlm.nih.gov/19076480/
- Vlach, Sandhofer and Kornell (2008), *Cognition* 109(1), 163-167:
  https://babytalk.psych.ucla.edu/wp-content/uploads/sites/271/2021/03/Vlach_Sandhofer_Kornell_2008.pdf
- Vlach, Sandhofer and Bjork (2014), *J. Experimental Child Psychology* 123, 129-137, doi 10.1016/j.jecp.2014.01.004:
  https://escholarship.org/uc/item/9zk913gq
- Bjork and Bjork (2011), "Making things hard on yourself, but in a good way: creating desirable difficulties to
  enhance learning": https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf
- National Reading Panel (2000), NICHD findings: https://www.nichd.nih.gov/publications/pubs/nrp/findings
- Ehri (2014), *Scientific Studies of Reading* 18(1), 5-21, doi 10.1080/10888438.2013.819356:
  https://www.readingrockets.org/research-by-topic/orthographic-mapping-acquisition-sight-word-reading-spelling-memory-and-vocabulary
- Clements and Sarama (2004), *Mathematical Thinking and Learning* 6(2), 81-89, doi 10.1207/s15327833mtl0602_1
  (seen through later citations: https://files.eric.ed.gov/fulltext/ED594902.pdf)
- CA NGSS 1-ESS1-1 with its assessment boundary: https://www2.cde.ca.gov/cacs/id/web/28982 ; the NGSS page
  https://nextgenscience.org/pe/1-ess1-1-earths-place-universe was found by the search but not opened.

Apps (makers' pages and store listings unless noted):

- Khan Academy Kids: https://khankids.zendesk.com/hc/en-us/articles/360006764812
- DreamBox Math K-2 environment and Arcade: https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281610570899 ,
  https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281539301139 ; Reading Park Treehouse:
  https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281974691475 ; Grades 3-5 Week Streak:
  https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281623991571
- Duolingo ABC: https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568 ;
  https://www.makeuseof.com/tag/duolingo-abc-teach-kids-how-to-read/ (review)
- Teach Your Monster to Read: https://hbook.com/story/teach-your-monster-to-read-app-review (review);
  https://apps.apple.com/au/app/id828392046
- Reading Eggs: https://support.readingeggs.com/support/solutions/articles/266676-how-do-rewards-work-in-the-program- ;
  https://kb.readingeggs.com/3-rewards-systems
- ST Math formative feedback: https://help.stmath.com/hc/en-us/articles/360025827294 ;
  https://play.stmath.com/raft/resources/curriculum/stmath_camp/Modules/3_things/index.html
- Endless Reader: https://apps.apple.com/app/id722910739
- Toca Boca, "a digital toy or a game": https://tocaboca.helpshift.com/hc/en/16-other-toca-boca-apps/faq/28-a-digital-toy-or-a-game---what-is-the-difference
- Tinybop: https://joanganzcooneycenter.org/2018/05/07/podcast-transcript-app-fairy-talks-to-tinybop/ ;
  https://www.commonsensemedia.org/app-reviews/the-human-body-by-tinybop
- PBS KIDS Games: https://www.pbs.org/about/about-pbs/blogs/news/new-app-offers-free-access-to-pbs-kids-games-anytime-anywhere ;
  https://apps.apple.com/app/id1050773989
- Animal Crossing: New Horizons absence effects (games press; timings are fan-reported):
  https://kotaku.com/what-happens-when-you-abandon-your-animal-crossing-new-1844574997 ;
  https://www.thegamer.com/nintendo-animal-crossing-new-horizons-hiatus-guilt-trip-email/

Checked in sibling specs (C), with their URLs there:

- Patall, Cooper and Robinson (2008); Hiniker et al. (2016); Loewenstein (1994); the Teach Your Monster to Read game
  guide: `docs/plans/specs/zones-and-paths.md` §2 and §10.
- Karpicke, Blunt and Smith (2016); Endless Numbers; PBS KIDS co-play: `docs/plans/specs/math-engine-upgrade.md` §2.
- Kulik, Kulik and Bangert-Drowns (1990); Rohrer et al. (2020); Habgood and Ainsworth (2011): `docs/design/story-bible.md`.
- Android Auto Backup decision D6: `docs/plans/longevity/stores-and-compliance.md`.

From memory, still to verify before quoting (M): the Deci, Koestner and Ryan (1999) result that unexpected tangible
rewards did not undermine interest (in the paper's tables; the search summaries did not show the figure); Bjork and
Bjork (1992), the New Theory of Disuse, seen only as described in the 2011 chapter's search snippets; whether
Safari's storage limits apply to home-screen web apps; the exact current earning rules of Duolingo ABC (its listing
says only "mini games and rewards").

Repository (R), read in this pass at the lines cited: `rewards/rewardCatalog.ts`, `rewards/rewardTypes.ts`,
`rewards/earn.ts`, `rewards/friends.ts`, `rewards/FriendshipMoment.tsx`, `rewards/noVariableRatio.test.ts`,
`rewards/rewardCatalog.test.ts`, `rewards/StickerBookView.tsx`, `rewards/ChooserView.tsx`, `shell/session.ts`,
`shell/App.tsx`, `mastery/retention.ts`, `mastery/dag.ts`, `persistence/db.ts`, `persistence/transfer.ts`,
`story/progress.ts`, `story/lands.ts`, `core/types.ts`, `core/constants.ts`, `game/particles.ts`, `game/guides.ts`.
