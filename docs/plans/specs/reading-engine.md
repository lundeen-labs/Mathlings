# The Reading Game Engine: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, *"all the reading zones also need reading game engine"* (2026-11-29), on top of
  his standing rules: every piece belongs to its land, every land has its own animals, voices and painted
  art at the Jungle's level of detail, and every board gets Blender-rendered art.
- **Scope:** the engine that plays the three reading lands (Word Waterfall, Alphabet Orchard, Storybook
  Town) and all 16 of their areas. It covers the audio model, the boards, grading without speech
  recognition, mastery, the concrete-pictorial-abstract (CPA) tiers for reading, content, accessibility,
  tests and the build plan.
- **Reads with:**
  - `docs/product/expansion-plan.md` §5, §7 and §8: the reading kinds R01 to R16 and the first plan for them.
  - `docs/product/world-design.md` §3 and §7.3: the three lands, their areas, guides and standards, and the
    rule that an area opens only with 3 or more kinds or variants.
  - `story/lands.ts` and `story/skills.ts`: the areas and skills as data.
  - `docs/plans/specs/voicepacks.md`: how audio is packed, loaded and rendered. That spec owns the audio
    transport, the `sounds` pack and the Sound Voice. This spec says what reading needs from them.
  - The math, science, world and reward specs being written beside this one in `docs/plans/specs/`. Where
    they define the same shared seam (the `Answer` union, the session's place scope, reward rules), §3.10
    says who owns what.
- **Supersedes:**
  - expansion-plan §2 and Q9 (Echo the Parrot as the reading guide). Each area's own animal guides it.
  - expansion-plan Wave D4 (on-device voice reading). No speech recognition is used (§1.4).
  - The Wave B and D split of the reading kinds. The new order is in §8.

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the adversarial critique of revision 3 and is **binding**: where it disagrees with a later
section, this section wins, and where it disagrees with the whole-game plan
(`docs/plans/2026-11-29-whole-game-plan.md`), the plan wins. Shared names, owners and waves now come from the plan's
contracts C1-C17 and its §6 waves; the RD work packages in §8 keep their scope, gates and sizes but run inside the
plan's packages (named in the last column).

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | Bundle budget ignored; reading content in the entry | Reading items, the word bank and generators load per land as lazy chunks (`content/lands/waterfall.ts`, `orchard.ts`, `town.ts`); only `content/manifest.json` is static. `reading/wordBank.ts` is split per land (`reading/words/<land>.ts`). Named budgets: reading core ≤ 25 KB, each land's content ≤ 20 KB, each board ≤ 16 KB; W1-QA adds the lines to `scripts/check-bundle-budget.mjs`, and the budget is a gate for every reading release. | W1-CONTENT, W1-READ, W1-QA |
| H2 | Picture library breaks the pieces-folder budget and the precache | Pictures live in `public/sprites/pictures/<land>/`, not `public/sprites/pieces/`, with their own gate (`pictures/size.test.ts`: ≤ 2.5 MB per land). One density in the pipeline's manifest format. Ids are namespaced (`pic-nut`, `pic-shell`) so they never clash with piece ids. They are excluded from the precache globs and cached at run time per land; the grown-ups' "Ready for offline" fetches all (plan D13; `scripts/narration/workbox.ts` and its test are owned by W1-QA). | W1-READ-ART, W1-QA |
| H3 | Tap-to-place cannot choose a bin; bins cannot be heard | Stage gains select-then-target: tap a piece to hold it, tap a bin or slot to drop it; a tapped bin says its keyword (`Snap.say`). Owned once by W1-STAGE for every subject. A touch-only e2e sorts cards into every bin. | W1-STAGE |
| H4 | Letter sets advance on exposure | A grapheme counts as known for set advance only with **2 first-try recalls on different local days** and DSR stability ≥ 3 days (not retrievability). Letter Garden serves the current set plus the next set's introduction items (`why: "new"`), outside `decodableNow`, so the first item of a new set always has a server. Invariant 21 (new): a simulated learner who misses every letter never advances a set. | W3-READ-ORCHARD (rule), W1-READ (`reading/sets.ts` stub) |
| H5 | Slide Rapids says the word before the commit | In graded items only the separated (optionally stretched) sounds play before the commit; the joined word plays as feedback after it. New low-guess variant `onset_rime_slide:two_words`: two blends in one item, each to its picture from four (guess 1/12). | W2-READ |
| H6 | Box Bridge count cannot fail; two variants only | The bridge always shows one or two more planks than the word has sounds, and the child taps "Done" (a raft icon) when finished. The Sound Voice says the word stretched and connected, never with pauses. Box Bridge opens in W2 with three variants: `sound_boxes:count`, `:which`, `:match` (pick the picture whose sounds fill these planks); `:letters` follows in W3. | W2-READ |
| H7 | The guide's demo carries the answer | Stage's demo rule (plan C8): a demo in a graded item moves a neutral demo stone (no picture, never in the options) to show the gesture; a first-ever item of a kind is an ungraded demo item. A test checks the demo never moves an accepted piece. | W1-STAGE, W1-READ |
| H8 | Practice attempts leak after reload or restore | Plan C4: `evidence: false` rows are skipped by `mastery/evidence.ts`, `mastery/calibration.ts`, the fact scheduler and every reward rule; the v4 snapshot schema keeps `evidence`, `variant`, `place`, `why` and `step`. Invariant 19 now covers hydration and export/restore. | W1-CONTENT, W1-DATA |
| H9 | Answers found by ear before the commit | Per-tier rules: at the concrete and bridge tiers pieces speak on pickup (support) and the item still counts for the sound skill, but a grapheme heard that way earns no fact credit; at the abstract (print) tier tiles are silent, and a help tap ("hear it") turns off first-try evidence for the item and fact credit for that grapheme. The whole word plays only after the commit. In print checks (`decode_match:word_to_picture`) the sound source replays the spoken prompt only, never the printed target. Invariants 7b-7d test each rule. | W1-READ, W2-READ |
| H10 | CPA cannot reach print; keyed to the wrong skill | Plan D8: `tierFor` is a function of the learner's state, frozen per item, and reading kinds are tier-neutral (`tiers` lists what each supports). Print tiers are served only when the item's graphemes are introduced for this learner. In the sound-only kinds print is optional support (a grown-up setting "Show the words"), never a tier the sound skill climbs into. Echo Library's three reads are a `run`, not CPA tiers. | W1-PLAY, W1-READ |
| H11 | Sound muted leaves reading unplayable; gated on the whole pack | With `audio: false`, a reading place shows a grown-up card "Turn sound on to play here" with the switch; children who read can use the print-only tiers where the kind has one. Readiness is `itemVoiceReady(item)` (voicepacks §2.7), never `packReady("sounds")`. | W1-READ, W1-VOICE |
| H12 | Not all reading zones; no space reading, errands or challenge pools | Comprehension (R17-R25, Folktale Farm and Dino Valley) has one owner, W4-READ-COMP, on this spec's mini-book and picture-card kit (plan §6.2). Space reading is Orbit's ungraded Sky Books at Planet Parade on the same kit. Reading errand items: `drum_beats` is redesigned in the zones spec (the note asks for a signal, the receiving task needs it). Challenge pool: each reading kind supplies `challengeItems(skill)` = the same skill with unseen words and one harder rung (rhyme `all` with five unseen pictures, `sound_sort` with a new keyword pool, `tile_build:missing` with a new rime). | W4-READ-COMP, W1-READ, W2-NAV |
| H13 | Shared seams clash with sibling specs | Adopted names (plan C1-C9): `player/caps.ts` `KindCaps` with `retrievalKeys` (plural; math adopts it); `player/guess.ts` `clamp(1/answerSpace, 0.05, 0.5)` for every subject (the 0.34 cap is dropped; invariant 10 now reads "every skill has a variant with guess ≤ 0.1 or its mastery needs a constructed answer"); `SKILL_SUBJECT` map in `mastery/dag.ts` (no `SkillNode.subject`); `Entity.say?: string` (a composed clip id; a multi-token tile names one composed clip) and `entity.data.tags` with `acceptsTags`. RD4 no longer edits `shell/session.ts`: reading's filter is `reading/readiness.ts` `decodableNow(item, learner)`, plugged into W1-SESSION's `scopePool` filter hook. | W1-CORE, W1-STAGE, W1-SESSION |
| H14 | Unowned files break `tsc` | Assigned: `manipulatives/abstractSentence.ts`, `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts` (W1-CORE); `interaction/backends/DomBackend.tsx`, `PixiBackend.tsx`, the `HintHighlight` switch in `game/Stage.tsx` with `pulse-entity` and `pulse-slot` (W1-STAGE); `content/index.ts` (W1-CONTENT); `story/skills.ts`, `mastery/dag.ts` (W1-STORY, then W2-WORLD's per-land files); the piece-art hook (`pieceArt`, which replaces "renderPiece") in W1-STAGE. | plan §6 |
| H15 | Waves contradict dependencies; R1 depends on four specs | Re-derived in the plan: W1 builds the reading core and Rhyme Rocks (rhyme needs no blending and no letters, so its prerequisites are empty); W2 the rest of Word Waterfall; W3 Alphabet Orchard; W4 Storybook Town and comprehension; W5 Syllable Mill. Critical path for Rhyme Rocks: W1-CORE → W1-STAGE, W1-PLAY, W1-GUIDE, W1-VOICE → W1-READ → M1 → Dash's frames and the narration render on the GPU machine → M1R. Risk 13 (new): the GPU queue, not code, gates R1; it starts at M1.0. | plan §6, §7 |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | Word bank cannot represent x, qu, ear-only words or blends | Graphemes may map to a phoneme sequence (`x` → /k s/, `qu` → /k w/). Words used only by ear carry `set: null` and band `pa`; their audio is the voicepacks part `say-pa`, fetched on entering Word Waterfall and bundled in the phone apps. Blends are modelled (`blend: true` on a grapheme pair) and gate set 8. |
| M2 | -s in set 12 makes example texts undecodable | -s (/s/ and /z/) and `s` as /z/ in "is" move to set 3; -ed and -ing stay in set 12. Every vignette text is re-checked by the decodability rule in invariant 3. |
| M3 | Copy breaks the slot rule and the Sound Voice rule | A guide never says a target sound or word inside its sentence. Corrections become two pieces: the guide's sentence ("Listen to the first sounds.") then the Sound Voice saying the targets alone ("cap" … "cat"). Praise that claims something unobservable ("You read it smoother!") is removed. Lines are recounted by W1-VOICE's generated coverage, not by estimate. |
| M4 | Standards claimed where only recognition is checked | §4 coverage marks each standard **full** or **recognition only** (RF.K.2.a produce, RF.K.2.d pronounce, RF.K.1.d name, RF.K.3.c read by sight are recognition only). `reading.text.fluency` is retargeted to `reading.text.connected` ("find and read words in a sentence"), graded by finding words among six in a sentence; echo reading is practice. The grown-up report says "recognises", never "reads aloud". |
| M5 | Invariant 10 unmeetable on phones | Per-skill table of the low-guess variant that fits 667x375 (pick cards are not movable pieces, so up to 6 fit in one row of 64 px cards): rhyme `all` (multi-pick, 5 cards, guess about 0.03); syllable `match` (two steps, 1/9); blend `two_words` (1/12); initial, final and medial `sound_sort` (4 cards into 2 pools, 1/16); segment `which` (two steps, 1/12); letters `match` (5 cards, multi-pick); cvc `tile_build` (3 slots from 6 tiles); connected text `find_word` (6 words, two finds, 1/30). |
| M6 | Static ladders, learner-dependent rungs | Ladders come from each item's explicit `rung` in the manifest (plan C10). `reading.phon.letter_sound` covers sets 1-6 only, so its hardest third is set 5-6; later sets' graphemes belong to `digraphs` and `vowels`. |
| M7 | Run serving undefined | W1-SESSION serves a `run` consecutively; leaving midway keeps the index and the run resumes at that page next visit; practice items are chosen least-recently-seen first and never the same book within 3 items. |
| M8 | Board sound effects clash with phoneme tokens | Pieces with `say` never play the pickup or snap effect. Audio priority: the prompt line, then a piece token, then the sound source; a token tapped during the prompt waits for the prompt's sentence to end (nothing is cut off). |
| M9 | Same-land review and warm-ups conflict with Z1 | Review and warm-up items are served only at their own place or re-dressed in the serving place's pieces when the kind has a theme there (plan C12). The Word Waterfall warm-up visits its gateway places in order with their own items. |
| M10 | A human voice reads every word and page | Plan Q5: book pages and sentences are read by each area's guide in its cartoon voice with a light pass; the human Sound Voice says only isolated sounds and target words. |
| M11 | Reading's records do not match rewards; bookshelf rewards completion | `booksRead`, `wordsRead` and `soundsKnown` are removed. Rewards read the attempt log only (plan C13). The bookshelf is a neutral history of books opened, with no marks. |

### Low issues

The reading sounds are 10-24 MB (voicepacks §2.7), not 5 MB; every Box Bridge word is stretched (about 400, not 150);
the reading skill count is 19 charted today; RD19 moves to `echo/` outside `reading/`, so invariant 16 can scan all of
`reading/`; Syllable Mill's answer is `position` or `sequence`; the cpaHint value is `drop-to-concrete`. Quiet-time
nudges are off in silent-reading steps (plan C7), and §5.3 now says "no time limits; pacing timers exist for the
celebration beat only". Screen-reader users get an honest note: decoding items name cards by picture position and
letter sounds read slowly, and some decoding is not possible by screen reader; invariant 7 forbids revealing which
picture matches the word. Each board's layout at 667x375 is in the fit check (W1-QA). Drums use `Space` only when the
drum has focus; Enter keeps pick-up and drop.

---

## 0. In one paragraph

A pre-reader cannot read a question, so in reading the sound is the lesson. Every reading board is a place
in its land (rhyme stones by the waterfall, letter fruit in the orchard, word labels in the town market). On
every board the child **hears** a word or a sound, **does** something with pieces (drag, tap, sort, build,
order), and **hears the result**. The area's own animal asks and praises in its cartoon voice. Every target
sound and word is said by one clear human voice, the Sound Voice, which comes from a land-themed object on
the board (a listening stone, a bell flower, a story horn) that the child can tap again at any time. The
engine never listens to the child. It grades what the child built, because it knows what every piece is. A
word bank of about 800 words, each with its letters, sounds, picture and audio, is the single source of
truth. A build-time check refuses any "decodable" item that uses a letter pattern the child has not been
taught. Reading skills use the same BKT, Elo and spaced review as math. Letters and sight words also get the
per-fact spaced scheduler. The tiers run from sound and picture, to sound with marks and letters, to print.
The engine is mostly subject-agnostic (new answer shapes, clip playlists, theme packs, guess rates and
retrieval keys) plus one `reading/` domain for what only reading needs.

---

## 1. Goal and the child's experience

### 1.1 Goal

A 5 to 7 year old who starts as a pre-reader can, by the end of the three lands:

1. hear and make rhymes, clap word beats, and hear the first, last and middle sound of a word;
2. blend sounds into a word and split a word into its sounds;
3. match every letter to its name and its sound;
4. build and read short words, then words with sh, ch and th, magic e and vowel teams;
5. know about 130 high-frequency words at a look;
6. read a short decodable sentence and show what it says;
7. read a short decodable book again and again until it is smooth.

These are the Common Core Foundational Skills (RF.K.1 to RF.2.4) in their own order. They follow the
Institute of Education Sciences (IES) K-3 practice guide, whose two "Strong" practices are teaching the
sounds in words linked to letters, and teaching decoding and word building (§2.1).

### 1.2 One session, minute by minute: a pre-reader at Word Waterfall

Sam is 5, cannot read yet, and opens Word Waterfall for the first time. The minute marks show roughly how
long things take. **Nothing on the screen measures time, and nothing waits on a clock.**

| About | Sam sees | Sam hears | Sam does |
|---|---|---|---|
| 0:00 | The World map. The Word Waterfall tile has the orange book icon, the word READING and six area dots. | Newton's World hello. | Taps the tile. |
| 0:05 | A leaf raft wash in river teal (skippable; none under reduced motion). The painted waterfall moves: spray, a rainbow, dripping ferns. Dash the Dipper bobs on a flat rock. | Dash, in his own cartoon voice: "Bob, bob! Listen! The waterfall sings. Every word here has sounds." | Taps Rhyme Rocks, the card that glows as the suggested place. |
| 0:15 | The play screen stands on the waterfall painting. Dash is on his rock. A smooth grey **listening stone** sits by the water. Three picture stones roll in from the river. | Dash: "Listen to my word." The listening stone glows, and the Sound Voice (calm, human, clear) says "cat." Dash: "Which stone rhymes with it?" As each stone lands, the Sound Voice names it: "hat ... sun ... cup." | Watches a see-through stone glide from "hat" to Dash's rock and back. This is the guide's demo on the first item of a session. |
| 0:40 | The board is live. | Nothing. Sam can tap the listening stone to hear "cat" again, as often as Sam likes. | Drags the sun stone to the rock. |
| 0:45 | The sun stone floats back to the river with a soft splash. No red, no buzzer. | Dash: "Hmm. Listen to the ends." The Sound Voice: "cat ... sun." (the nudge rung) | Taps the listening stone. Hears "cat." Drags the hat stone. |
| 0:55 | The two stones click together on the rock. A check mark and the words "cat, hat" appear. Ripples spread (none in calm mode). | The Sound Voice: "cat, hat." Dash: "You kept listening! Cat and hat end the same." | Waits while the praise plays. The next item comes when the praise ends. A keyboard player presses Keep going. |
| 1:10 | Six stones, and a mossy ring on the rock. | Dash: "Find every stone that rhymes with my word." The Sound Voice: "bee." Each stone is named as it lands. | Picks tree, key and knee, and leaves dog, sock and hat. Presses Done (a big wooden button). |
| 2:30 | Three stones and Dash. | Dash: "Which one does not rhyme?" Each stone is named. | Taps "fish" among "fan, man, fish". |
| 4:00 | After about six items, Dash points down the ledge. | Dash: "Kip is drumming down there. Want to clap with Kip?" | Goes back to the land page and taps Drum Ledge, or keeps playing at Rhyme Rocks. Either is fine; nothing is lost. |
| 4:30 | Drum Ledge. Kip the Kingfisher sits by three log drums in the spray. | Kip: "Rattle-tat! Clap the beats with me!" The Sound Voice: "banana." | Taps the log drum three times. Each tap makes a thump and pops a spray leaf onto the ledge. Presses Done. |
| 4:45 | Three leaves on the ledge. | The Sound Voice, slowly: "ba ... na ... na." Kip: "Three beats! You tapped once for each part." | |
| 7:00 | Sam opens Box Bridge, which the land page does not suggest yet. Every area is always open. | Sal the Salmon: "Swish! One sound in each box!" The engine sees that Sam is not ready for three-sound words, so the bridge has only **two** planks. The Sound Voice: "up." | Pushes one of Sal's little fish onto each plank while the Sound Voice stretches the word: "uuu ... p". |
| 9:30 | | | Taps the globe to leave. The journal now shows Rhyme Rocks with a half ring. Nothing is lost. |

### 1.3 One session: an early reader in Storybook Town

Rio is 6 and a half and has already played Word Waterfall and Alphabet Orchard.

| About | Rio sees | Rio hears | Rio does |
|---|---|---|---|
| 0:00 | Storybook Town's painting: brick, lamplight and turning pages. Penny the Pigeon is on the step. | Penny: "Coo, coo! Welcome to Storybook Town!" | Taps Echo Library. |
| 0:10 | A reading nook. Mimi the Mockingbird is on a lamp. A small book, *Pip Naps*, lies open on a lectern. A brass **story horn** is beside it. | Mimi: "Tweedle-dee! Read it again, with me!" | |
| 0:20 | **First read.** Page 1: a picture of Pip the cat on a mat, and the sentence "Pip is on a mat." | The story horn glows. The Sound Voice reads the sentence. Each word is underlined at the moment it is said, because the underline follows the audio. | Taps the page arrow when ready. Pages never turn by themselves. |
| 2:00 | **Second read.** The same book. | Mimi: "Now tap each word, and I'll say it." | Taps each word in order. Each tap says that word. A word tapped out of order is said too, without fuss. |
| 3:30 | **Third read.** Mimi steps back. | Mimi: "Read it to yourself. Tap a word if you want help." | Reads silently and taps "naps" for help. The engine notes that "naps" needed help and brings it back later. |
| 5:00 | The book closes and goes on Rio's bookshelf. Its spine shows three marks: heard, tapped along, read alone. | Mimi: "You read the whole book with me, three times!" | |
| 5:20 | Page 3 again, with no audio. | Mimi: "Find the word 'nap' on this page." | Taps "nap". This is the graded check: a pick among the words on the page, with "naps" and "map" as look-alikes. |
| 6:30 | Act-It-Out Stage. Ollie the Opossum at the theatre, with a cat, a red log and a blue log as props. A card says "The cat sits on the red log." | Ollie: "Ta-da! Read it, then act it!" The card is **not** read aloud, because reading it is the task. Rio can tap a word to hear it, and that tap is noted. | Drags the cat onto the red log. The cat curls up. Ollie: "Bravo! You read 'red' and found the red log." |
| 8:00 | Picture Match Market. Roxie the Raccoon, three fruit pictures and a word label "fig". | Roxie: "Read it, then find it!" | Drags the label onto the fig. |

### 1.4 The microphone: decided

**Decision: the reading engine never uses the microphone, and it never runs speech recognition.** Every
reading skill is checked by what the child does with pieces.

Reasons:

1. **Accuracy.** Speech recognition does much worse on children's speech than on adults'. Off-the-shelf
   Whisper-small has a word error rate of about 3% on adult read speech, but about 16% on ENNI and about
   18% on MyST, two corpora of children's speech (arXiv 2410.11865). Fine-tuning on children brings MyST
   (grades 3 to 5) down to about 9% (Kid-Whisper, Attia et al.). Our children are younger, and a single
   isolated sound or word is the hardest case.
2. **Harm.** A recogniser that mishears a right answer tells the child "no" when they were right. That is
   punitive feedback, and it is worst for children with speech-sound differences and children learning
   English.
3. **Platforms.** On-device browser recognition (`SpeechRecognition.processLocally`) is marked
   experimental by MDN. Caniuse lists it in Edge 139 and later and not in Firefox, and nothing shows it in
   iOS WebKit or the Capacitor web views. An offline model bundled with the app would add tens of MB.
4. **Privacy.** COPPA's 2025 amendments codify an exception for a child's voice recording: it may be
   collected without parental consent only if no other personal information is collected, it is used only
   to answer the child's request, and it is deleted straight away. The simplest way to stay clean is to
   collect nothing. The CSP (`connect-src 'self'`) already blocks every upload.
5. **It is not needed.** Each reading standard here can be shown by a choice, a sort, an order or a build
   (§1.5).

**Not built, and offered to the owner as an option (Q7):** "Say it, hear it". The child holds a mic button,
says the word, and hears their own voice played back once beside the Sound Voice. Nothing is analysed,
stored or graded. It would be off by default and switched on only by a grown-up behind the parental gate.
The existing grown-up name recorder (`profile/NameRecorder.tsx`) shows that on-device recording works. The
default is not to build it.

**Fluency is not measured.** Without speech, the engine cannot measure reading rate or accuracy aloud
(RF.1.4.b). Echo Library is repeated-reading **practice**. Its graded checks are word hunts and "what
happened" picks. The grown-up report says so in plain words.

### 1.5 How the engine checks without listening

| What the child does | What the engine knows | How it grades |
|---|---|---|
| Drags a picture to a place, or taps one card | the id of the card | it is in the item's accepted set |
| Puts every card that fits on the target | which cards are on it | exactly the accepted cards are on it |
| Puts tiles, words or parts in slots | the ids in slot order | it is one of the accepted orders |
| Sorts cards into bins, or pairs letters with baskets | which card is in which bin, or which pairs | every card is in a bin its rule allows; every pair is allowed |
| Taps a drum, or pushes counters into boxes | how many | it equals the beat or sound count |
| Slides a raft to a stop, or cuts a word | the stop or gap index | it is an accepted index |
| Moves actors on a stage and picks what they do | where each actor is and what it does, read as facts such as "cat on red log" | every required fact holds and no forbidden fact holds |
| Taps words in a book | which words were tapped for help | never graded; used to schedule review |

The engine also knows how likely a right answer is by luck, and BKT is told (§3.7).

---

## 2. Research basis

Each row says what was checked this session and what was not. "Not re-checked" means the claim comes from
memory or earlier repository research and must be confirmed before it is quoted in child or parent copy.

### 2.1 How children learn to read

| Finding | Source | What this engine does with it |
|---|---|---|
| Phonemic awareness teaching works, and works best in kindergarten (secondary summary: d = 0.86 on phonemic awareness, about 0.6 on reading, 0.95 in kindergarten). It works better **with letters** and when it focuses on one or two skills at a time. | National Reading Panel (2000), via Reading Rockets' summary: https://www.readingrockets.org/topics/phonological-and-phonemic-awareness/articles/phonemic-awareness-instruction. The NICHD report itself (https://www.nichd.nih.gov/publications/pubs/nrp/findings) does not resolve from this session's network, so the exact numbers are not re-checked. | Each kind trains one skill. Letters join sound tasks as early as the child knows them: the pictorial tier puts letters on baskets and boxes (§5.2). |
| Systematic phonics helps beginning readers (NRP: d of about 0.41, larger in kindergarten and grade 1). | NRP (2000), from memory; not re-checked. | A fixed scope and sequence of letter sets (§4.3), with every decodable item checked against it at build time. |
| The IES K-3 guide makes four recommendations. Phonological awareness linked to letters (2) and decoding and word building (3) are rated Strong. Daily connected text (4) is Moderate. Academic language (1) is Minimal. | Foorman et al. (2016), https://ies.ed.gov/ncee/wwc/PracticeGuide/21. The ratings for 2 to 4 are as recorded in `expansion-plan.md` §5; the rating for 1 is not re-checked. | Word Waterfall (sounds), Alphabet Orchard (letters and word building) and Storybook Town (connected text) follow recommendations 2, 3 and 4. Academic language is left to a later comprehension strand (Q12). |
| Ehri's phases: pre-alphabetic (visual cues), partial alphabetic (some letters, often the first and last), full alphabetic (every letter to its sound), consolidated alphabetic (chunks, syllables, morphemes). Orthographic mapping glues spelling, sound and meaning so a word can be read by sight. The phases overlap. | UF Literacy Institute handout, https://ufli.education.ufl.edu/wp-content/uploads/2022/01/EhriPhases.pdf; Ehri (2014), https://library.ecu.edu/wp-content/pv-uploads/sites/257/2019/07/ehri.pdf | The reading CPA tiers follow the phases (§5.2). Sight words are **built from their letters** and mapped sound by sound, not memorised as shapes. The irregular part of a word is marked and taught. |
| Elkonin boxes: counters first, one per **sound** (not per letter); letters replace counters once their sounds are known. A digraph shares one box. The child does the pushing. | Reading Rockets, https://www.readingrockets.org/classroom/classroom-strategies/elkonin-boxes | Box Bridge (counters), then the letters variant, then Digraph Docks' boxes (sh in one box). The child always moves the pieces; the guide only demonstrates. |
| Sounds you can hold (/s/, /m/, /f/, the vowels) are easier to blend than stops (/b/, /t/, /k/). A stop at the end of a word (at, up) is easier than at the start. Connected phonation ("sssaaannn") beat segmented phonation for teaching kindergartners to decode. | NCIL phonics toolkit, https://improvingliteracy.org/wp-content/uploads/2025/07/ncil-how-to-use-systematic-phonics-instruction-in-your-classroom.pdf; Reading Rockets on connected phonation, https://www.readingrockets.org/resources/resource-library/connected-phonation-more-effective-segmented-phonation-teaching. The study is attributed to Gonzalez-Frey and Ehri; its year (2020 or 2021) is not confirmed. | The letter sets begin with m, s, a, t (§4.3). The blending model is a **stretched** word ("sssuuunnn"), not beads of sound with gaps. Early words end in a stop rather than start with one. |
| Decodable text helps children try decoding and read more accurately, but thresholds such as "80% decodable" are policy, not evidence. Children can move on once they read accurately and smoothly. | Education Week (2020), https://www.edweek.org/teaching-learning/decodable-books-boring-useful-or-both/2020/03; Reading Rockets, https://www.readingrockets.org/classroom/choosing-and-using-texts/decodable-books | The decodability check is strict (100% taught patterns plus declared sight words), because a machine check costs nothing and a wrong word is a wrong lesson. Books stay short. Storybook Town moves on to wider vocabulary as the sets grow. |
| In technology-enhanced storybooks, multimedia that matches the text (narration, animated pictures, music, sound) adds a small benefit for comprehension (g = 0.17) and vocabulary (g = 0.20). Interactive extras (hotspots, games, dictionaries) were harmful. | Takacs, Swart and Bus (2015), Review of Educational Research, https://pmc.ncbi.nlm.nih.gov/articles/PMC4647204 | The mini-book has narration, read-along underlining and pictures that match the sentence, and no hotspots on the pictures. Tapping a word to hear it is the only interaction during reading. |
| Learning trajectories: a goal, a developmental path of levels of thinking, and tasks matched to each level. | Clements and Sarama (2004), Mathematical Thinking and Learning 6(2); summary at https://link.springer.com/referenceworkentry/10.1007/978-3-030-15789-0_72 | The math engine already works this way. For reading, the path is the RF order crossed with Ehri's phases. Each step is a skill node, and each item has a rung on its skill's ladder (§3.7). |

### 2.2 Why children come back

| Finding | Source | What this engine does with it |
|---|---|---|
| Retrieval beats re-study for long-term memory. | Roediger and Karpicke (2006), Psychological Science 17(3) (from memory); Karpicke and Roediger (2008), Science (40 Swahili-English pairs), discussed at https://www.psychologicalscience.org/observer/will-that-be-on-the-test | Review items ask the child to **produce** (build, find or sort), not to watch again. "Hear it again" is always there, but a review item never starts with the answer. |
| Spacing: the best gap between study sessions grows as the gap to the test grows (20 to 40% of a one-week delay, 5 to 10% of a one-year delay; over 1,350 people). | Cepeda et al. (2008), Psychological Science, https://scholarcommons.usf.edu/psy_facpub/1766 | Letters, digraphs and sight words go on the per-fact scheduler (`mastery/facts.ts`), whose intervals grow with each success. Skills decay and come back for review (`mastery/retention.ts`). |
| Engagement-contingent, completion-contingent and performance-contingent rewards that children expect lower their free-choice interest (d = -0.40, -0.36, -0.28; 128 studies). Unexpected rewards do not. | Deci, Koestner and Ryan (1999), Psychological Bulletin, https://pubmed.ncbi.nlm.nih.gov/10589297/ | Reading records (the bookshelf, the word jar) record what the child did. They are never announced in advance as payment. The reward spec owns the catalogue; this engine only supplies the facts (§3.9). |
| Self-determination theory: people keep at what meets their needs for competence, autonomy and relatedness. | Ryan and Deci (2000), American Psychologist 55(1) (from memory; not re-checked) | Competence: items in the 75-85% success band and visible "I can read this book now" progress. Autonomy: every area open, any book can be re-read, the child turns the pages. Relatedness: each land's own animals, who notice the child's work. |

### 2.3 What leading apps do: adopt, adapt, avoid

Most of these claims are the makers' own descriptions. Treat them as design input, not evidence.

| App | What it does | Call | Wonderlings version | Source |
|---|---|---|---|---|
| Khan Academy Kids | Read-along books highlight each word as it is spoken; children can listen, read with an adult or read alone; ELA activities adapt to the child. | **Adopt** the highlighting and the three modes. | The three reads in Echo Library: hear it, tap along, read alone. The underline follows the audio's own position, never a timer. | https://www.khanacademy.org/kids/ela; accessibility statement: https://khankids.zendesk.com/hc/en-us/articles/4914881968283-Our-Accessibility-Statement |
| Duolingo ABC | 700+ short lessons in alphabet, phonics and sight words; tracing; stories that get longer; offline. Claims a 28% gain after 9 weeks (company claim). | **Adapt** the short items and the growing stories. **Avoid** any streak or daily-goal mechanics. | Short items inside a place, books that grow with the letter sets, no streaks. | https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568 |
| Teach Your Monster to Read | Letter-sound matching, blending and segmenting inside a journey game, designed with University of Roehampton experts. No independent efficacy trial found. The related GraphoGame Rime beat business-as-usual in a UK randomised trial. | **Adopt** the idea that the child's journey through a world carries the phonics. **Avoid** long non-reading travel between items. | Lands and areas give the journey; every board is reading work. | https://teachyourmonster.org/teachers-area/how-is-it-educational; GraphoGame RCT: https://www.frontiersin.org/articles/10.3389/feduc.2020.00132 |
| Endless Reader (Originator) | Monsters scatter a word's letters and the child puts them back; animations act out the word. Common Sense Media calls it engaging but an ineffective way to learn sight words, because touching the e in "cake" plays a short e. | **Adapt** the joy of rebuilding a word with animated meaning. **Avoid** playing a letter's usual sound where the word breaks the rule. | Sight Word Stones builds the word from tiles; an irregular grapheme is marked and its tile says the sound it makes **in this word** ("said": the ai tile says /e/). | https://www.commonsensemedia.org/app-reviews/endless-reader |
| Reading Eggs | Lessons, books and rewards; its headline study is a six-week action study of 31 second graders in one school. | **Adapt** the lesson-then-book rhythm. **Avoid** golden-egg currency and shops. | A place ends with a short book; records instead of currency. | https://readingeggs.com/about/research |
| DreamBox (Reading Park, Reading Plus) | Adaptive K-2 reading (phonemic awareness, phonics, fluency, comprehension) and grades 3-12 silent reading. Its adaptivity reads how long a child takes. | **Adopt** continuous adaptivity. **Avoid** response time as a signal. | BKT with Elo, the success band and range evidence. No stopwatch is stored anywhere. | https://www.businesswire.com/news/home/20210719005142/en/DreamBox-Learning-Enters-ELA-Market-with-Acquisitions-of-Reading-Plus-and-Squiggle-Park |
| ST Math (MIND Research Institute) | Visual, language-independent puzzles; JiJi the penguin; animated feedback that shows why an answer works or does not. | **Adopt** feedback that shows the reason. | A miss replays both sounds side by side ("cat ... sun"); a wrong tile says its sound; the act-it-out stage shows what the child's arrangement says. | https://nautil.us/does-a-cartoon-penguin-make-math-education-great-again-236360 |
| Toca Boca | Open-ended play with no rules, no instructions and no tutorials. | **Adapt** for a no-fail mode. | A reading sandbox (§3.11): build any word from tiles and hear it, with nothing graded or stored. | https://www.tocaboca.com/for-parents/toca-boca-world |
| Tinybop (Explorer's Library) | Interactive models a child explores freely. | **Adapt** | The picture library can be browsed as a "word garden": tap a picture, hear its word, see its letters. | https://tinybop.com/apps |
| PBS KIDS (Super Why!, Ready To Learn) | Characters manipulate letters inside stories. A meta-analysis of 45 Ready To Learn studies found literacy gains, especially in vocabulary and phonological skills (PBS-reported). | **Adopt** characters who do the reading work inside a story. | Each area's need ("Dash's rhyme stones are mixed up") is the story frame; the guide models and thanks. | https://www.pbs.org/parents/thrive/studying-the-link-between-literacy-and-childrens-media |

---

## 3. Architecture

### 3.1 Principles

1. **One engine, three subjects.** Reading uses the existing spine unchanged where it can: registry,
   lifecycle reducer, the hint ladder, CPA policy, `Stage`, scenes, BKT, Elo, retention and the fact
   scheduler. Everything that a science or math kind would also need is generic and lives in the shared
   modules. Only phonics knowledge lives in `reading/`.
2. **Data over branches.** A land's look is a theme pack (data), not new `if` branches in `game/guides.ts`
   and `game/story.ts`. This fixes the code-map finding that each new land needed about eight file edits.
3. **The Sound Voice says every target.** Guides say the frames around it. A target sound is never
   cartoon-processed and never falls back to a device voice.
4. **The engine knows every piece.** Grading reads ids, sets, orders and facts. No grading depends on
   audio, timing or gesture paths.
5. **Assessment-aware accessibility.** A piece's accessible name never gives away the thing the item is
   checking.

### 3.2 How one reading item runs

```mermaid
flowchart LR
  S[shell/session.ts<br/>pick item, place-scoped,<br/>readiness filter] --> P[player/ActivityPlayer]
  P --> R[registry: reading renderer]
  R --> B[scenes/reading/* builder<br/>Scene with card, tile, token entities]
  B --> ST[game/Stage<br/>buttons, keyboard, aria-live]
  P --> A[audio/packs/compose<br/>prompt playlist: guide frame + Sound Voice token]
  ST -- pickup event --> R
  R -- play the piece's token --> A
  ST -- Done --> D[scene.deriveAnswer<br/>pick, partition, pairs, sequence, count, setup]
  D --> G[gradeAnswer -> reading/grade.ts<br/>accepted sets + diagnose]
  G --> L[lifecycle reducer<br/>celebrating or hinting]
  L --> H[reading/hints.ts<br/>4 rungs, each a playlist]
  L --> C[onComplete -> session.submit<br/>BKT, Elo, facts per grapheme or word, attempt log]
```

### 3.3 Modules and files

New domain folders keep the repository's flat layout (at most two levels):

| Folder | Holds | Depends on |
|---|---|---|
| `reading/` | Phonics knowledge as pure data and functions: phonemes, graphemes, the word bank, the letter sets, rimes, sight words, word chains, decodability, accepted answers, diagnosis, corrections, hints, copy frames, labels, theme packs, readiness, sound tokens, books. No React. | core |
| `reading/generators/` | One generator file per land: `waterfall.ts`, `orchard.ts`, `town.ts`. Each exports `items(): Activity[]` with range ladders. | reading, core |
| `reading/books/` | The decodable mini-books as data, one file per letter set band. | reading |
| `scenes/reading/` | Scene builders: `pickScene`, `sortScene`, `boxScene`, `tileScene`, `ladderScene`, `swapScene`, `drumScene`, `slideScene`, `letterScene`, `actScene`, `sentenceScene`, `splitScene`. Each is `(activity, tier, ctx) → Scene` with a pure `deriveAnswer`. | interaction, reading, core |
| `manipulatives/reading/` | The renderers, one per kind family, plus `ReadingPiece.tsx` (a piece drawn as its land's art with a picture or live text on it), `SoundSource.tsx` (the land's listening object) and `MiniBook.tsx`. | player, scenes, game, audio, pictures |
| `pictures/` | The shared picture-noun library's metadata (`catalog.ts`: name, accessible text, naming agreement, keyed by sprite id), `Picture.tsx` (draws one through `pieceSprite`) and the mouth cards (`mouthCards.ts`). Used by reading now and by science and math later. | core, game (`pieceSprites`) |
| `scripts/blender/models/pic_<category>.py` | New model files only, one per picture category (`pic_animals.py`, `pic_food.py`, ...), built with the piece pipeline's style kit (`stylekit.py`) and rendered by its `build.py` like any other family. The kit itself is never edited by reading work. | the piece pipeline |
| `scripts/reading/` | Reading audio checks: an automatic pre-check for stops, a word check of rendered adult audio, the stretched-word respellings. | Python |

Changes to shared files are listed per work package in §8. Each is a small, generic change, such as a
new union member or a delegating `case`.

### 3.4 Types

#### 3.4.1 `core/reading.ts` (new, no imports, like `core/types.ts`)

```ts
/** A word in the word bank: its lowercase spelling, with a suffix for a second meaning ("read_past"). */
export type WordId = string;
/** A sound: "m", "s", "a" (short a, /ae/), "ay" (long a), "sh", "th" (voiceless), "dh" (voiced th), ... */
export type PhonemeId = string;
/** A spelling of a sound: "m", "ck", "sh", "a_e" (split digraph), "igh", "ee". */
export type GraphemeId = string;
/** A file in the shared picture library: "pic.cat". */
export type PictureId = string;
export type BookId = string;
export type SentenceId = string;
/** A step in the phonics scope and sequence (reading/scope.ts), 1 = m s a t. */
export type LetterSet = number;

/** A sound token the Sound Voice says, as `{class:key}` slots in narration copy (voicepacks §2.7). */
export type SoundToken =
  | { class: "phoneme"; phoneme: PhonemeId; form: "clipped" | "held" } // "held" only for sounds you can hold
  | { class: "letter"; grapheme: GraphemeId }                           // the letter's name: "em"
  | { class: "word"; word: WordId; form: "plain" | "stretched" }        // "stretched" = connected phonation
  | { class: "part"; word: WordId; part: "onset" | "rime" | `syllable${number}` };
```

#### 3.4.2 New `Activity` members (`core/types.ts`)

Every reading item carries `place` (it always lives outside the Jungle) and a `variant` (curriculum
architecture §5.1.1: the catalogue key is `type:variant`). `ActivityBase` gains two optional generic fields
that math and science can use too:

```ts
export interface ActivityBase {
  // ...existing fields
  /** Catalogue key part: `${type}:${variant ?? "default"}` (architecture §5.1). */
  variant?: string;
  /** Items served one after another as one run, such as the rungs of a word ladder or a book and its checks. */
  run?: { id: string; index: number; of: number };
}

type ReadingBase = ActivityBase & { place: string; variant: string };

export type ReadingActivity =
  | (ReadingBase & { type: "rhyme_pair"; variant: "match" | "odd" | "all" | "finish"; target: WordId; options: WordId[] })
  | (ReadingBase & { type: "syllable_clap"; variant: "tap" | "match" | "join"; word: WordId; options?: WordId[] })
  | (ReadingBase & { type: "onset_rime_slide"; variant: "onset_rime" | "phonemes" | "pick"; word: WordId; options: WordId[] })
  | (ReadingBase & { type: "sound_sort"; variant: "first" | "last" | "middle" | "pick" | "where"; sounds: PhonemeId[]; cards: WordId[] })
  | (ReadingBase & { type: "sound_boxes"; variant: "count" | "letters" | "which"; word: WordId; options?: WordId[] })
  | (ReadingBase & { type: "sound_swap"; variant: "first" | "last" | "middle" | "delete"; from: WordId; to: WordId; tray: PhonemeId[] })
  | (ReadingBase & { type: "letter_match"; variant: "case" | "sound" | "keyword" | "find"; letters: GraphemeId[]; target?: GraphemeId })
  | (ReadingBase & { type: "tile_build"; variant: "picture" | "hear" | "missing"; word: WordId; tiles: GraphemeId[] })
  | (ReadingBase & { type: "word_chain"; variant: "first" | "middle" | "last" | "read"; chain: WordId[]; step: number; tiles: GraphemeId[] })
  | (ReadingBase & { type: "vowel_switch"; variant: "magic_e" | "sort" | "pick"; words: WordId[] })
  | (ReadingBase & { type: "digraph_magnet"; variant: "build" | "sort" | "count"; words: WordId[]; digraphs: GraphemeId[] })
  | (ReadingBase & { type: "sight_word"; variant: "find" | "build" | "in_sentence"; word: WordId; options: WordId[]; sentence?: SentenceId })
  | (ReadingBase & { type: "syllable_split"; variant: "cut" | "join" | "affix"; word: WordId; options?: WordId[] })
  | (ReadingBase & { type: "decode_match"; variant: "word_to_picture" | "picture_to_word" | "label"; target: WordId; options: WordId[] })
  | (ReadingBase & { type: "act_it_out"; variant: "act"; sentence: SentenceId })
  | (ReadingBase & { type: "sentence_build"; variant: "order" | "caption"; sentence: SentenceId; options?: SentenceId[] })
  | (ReadingBase & { type: "echo_read"; variant: "book" | "find_word" | "what_happened"; book: BookId; page?: number; target?: WordId });

export type Activity = MathActivity | ReadingActivity /* | ScienceActivity */;
```

Seventeen kinds: the sixteen of the expansion plan, plus `sentence_build` (Tyler named sentence building).
`content/schema.ts` gets the matching Zod members, so `_typeCheck` keeps the schema and the type equal.

#### 3.4.3 Answer shapes (`player/answers.ts`, shared)

The science spec (`docs/plans/specs/science-engine.md` §3.4) already proposes a widened, subject-agnostic
`Answer` union in a new `player/answers.ts`, re-exported by `player/kernel.ts`, with a `canonical()` form
for equivalence grading. Reading uses that union as it stands and adds **one** member, `practice`. No
other reading shape needs a new member:

| Reading need | Shared member it uses |
|---|---|
| tap one card | `pick` |
| choose every card that fits (every stone that rhymes) | `partition` with one bin, the target: `{ rock: ["tree", "key", "knee"] }` |
| sort cards into pools or baskets | `partition` |
| match each letter to its sound basket or its partner case | `pairs` |
| tiles, words or parts in slot order | `sequence` (an empty slot is `""`) |
| drum taps, counters in boxes | `count` |
| a raft stop, a cut between letters | `position` (several cuts: `sequence` of gap indexes as strings) |
| actors on a stage and what they do | `setup`: `placed` maps each actor to its zone ("cat" → "red_log.on"); `controls` maps each actor to its action ("cat" → "nap") |

```ts
// player/answers.ts: the shared union (science §3.4) plus reading's one member
  | { kind: "practice"; helped: string[] }; // a practice pass (a first or second read): word ids tapped for help

// player/kernel.ts: Grade gains two optional fields beside science's `revealed` and `rule`
export interface Grade {
  correct: boolean;
  misconceptionTag?: string;
  revealed?: true;            // science
  rule?: string;              // science
  /** Per-fact outcomes for the spaced scheduler, such as each grapheme of a built word. Never shown. */
  facts?: { key: string; ok: boolean }[];
  /** False for a practice pass (a first or second read, letter tracing): BKT and Elo do not move. */
  evidence?: boolean;
}
```

`gradeAnswer` gets one `case` per reading kind, each calling `gradeReading(activity, answer)` in
`reading/grade.ts`. Grading is **by acceptance**: first canonicalise the answer (sort a set, trim empty
slots, sort facts), then compare with what the item accepts:

```ts
// reading/grade.ts
export type Acceptance =
  | { kind: "pick"; anyOf: string[] }                  // any rhyme in the options is right
  | { kind: "sequence"; anyOf: string[][] }            // "The cat naps." and nothing else; or two orders
  | { kind: "partition"; binOf: Record<string, string | null> } // card id -> its right bin (null: left out)
  | { kind: "pairs"; allowed: [string, string][] }
  | { kind: "count"; value: number }
  | { kind: "position"; anyOf: number[] }               // "rabbit" cuts at 3; a defensible second cut also counts
  | { kind: "setup"; must: string[]; mustNot: string[] } // facts read off the stage: "on(cat,red_log)", "does(cat,nap)"
  | { kind: "practice" };                               // always "correct", never evidence

export function acceptanceFor(a: ReadingActivity, bank: WordBank): Acceptance;
export function gradeReading(a: ReadingActivity, answer: Answer, bank: WordBank): Grade;
```

`acceptanceFor` is computed from the word bank, never typed by hand: a rhyme is right when its rime
(the phonemes from the last vowel on) equals the target's. A property test (§7.1) feeds every accepted
answer and a sample of the rest.

#### 3.4.4 Scene additions (`interaction/scene.ts`)

```ts
export type EntityKind =
  | "counter" | "rod" | "unit" | "marker" | "weight" | "key" | "slot" // existing
  | "card"    // a picture card: a stone, a pebble, a fruit, a label
  | "tile"    // a letter or grapheme tile; a digraph is one tile
  | "token"   // a sound token without print (a fish, a bubble)
  | "word"    // a printed word card
  | "drum"    // a tap target that counts taps
  | "prop";   // an act-it-out actor or object

export interface Entity {
  // ...existing fields
  /** Sound tokens or line ids to play when the piece is picked up (by tap, drag or key). Kept as strings so
   *  interaction/ does not import audio/. */
  says?: string[];
  /** Free tags a snap can test: "rime:at", "first:m", "color:red". */
  tags?: string[];
}

export interface SnapTarget {
  // ...existing fields
  /** The slot's place in a row (tiles, words, sound boxes). Absent for bins. */
  order?: number;
  /** What this slot stands for, read by deriveAnswer: a bin's sound, a prop place. */
  value?: string;
  /** Extra acceptance by tag. Used only for prop places (a shelf takes books, not cats). Never used to
   *  refuse a wrong answer: a wrong tile still goes in, so the child can see and hear the result. */
  acceptsTags?: string[];
}

export type Constraint =
  | { type: "axis"; from: Vec2; to: Vec2 }   // existing: also the slide rafts and the syllable cutter
  | { type: "rect"; bounds: Rect }
  | { type: "path"; points: Vec2[]; tolerance: number } // new: letter tracing (practice only)
  | { type: "none" };
```

A drum is a tap target, not a drag: `tapEntity` on a `drum` increments `data.taps` and emits
`{ type: "tap"; entityId }`. `SceneEvent` gains that one member. Arena gestures do not change.

**Removing a placed piece** already works: tapping a placed piece sends it back to its tray
(`createScene` records `_originX/_originY`). Sound Swap uses this to pop a sound out of a word.

#### 3.4.5 Sound tokens and playlists

The audio transport belongs to voicepacks (`audio/packs/compose.ts` plays line pieces and tokens in order;
`packReady("sounds")`). The reading engine adds:

```ts
// reading/tokens.ts: every token reading content can need, for the sounds pack export (voicepacks VP11)
export function tokenKey(t: SoundToken): string; // "phoneme:m:held", "letter:m", "word:cat:plain", "part:banana:syllable1"
export function allReadingTokens(items: readonly ReadingActivity[], books: readonly MiniBook[]): SoundToken[];

// reading/copy.ts: a prompt is a playlist of guide lines and tokens
export type Beat = { line: string; speaker: string } | { token: SoundToken } | { pause: "short" | "long" };
export function promptFor(a: ReadingActivity, tier: CpaLevel): { beats: Beat[]; caption: string };
```

- **Slots.** In copy, a token is a slot: `"Listen to my word: {word:cat}."` (voicepacks §2.7). The guide's
  pieces go in the land pack in the guide's voice, and the token goes in the `sounds` pack.
- **Copy rule for slots.** A slot ends a sentence or stands alone ("Listen: {word:cat}."). It never sits in
  the middle of a guide's sentence, so the guide's recorded pieces keep their natural tune.
- **Pauses.** `short` (250 ms) and `long` (600 ms) separate sounds when a word is segmented ("/k/ ... /a/
  ... /t/"). They pace audio. They never limit what the child may do or when.
- **Named choices.** Every item that shows picture cards says each card's word as it lands. A picture is
  never the only cue for its word (§5.1).
- **No device voice for sounds.** Per voicepacks, a phoneme or part token never falls back. The session
  never serves a reading item until `packReady("sounds")` and its land's pack are ready (§3.8). Whole
  words may fall back to an on-device voice, which says words correctly.

#### 3.4.6 Hints carry playlists

`ResolvedHint` (in `content/hintLibrary.ts`) gains an optional `beats?: Beat[]`. When present, the player
plays it instead of `speech`. `speech` and `caption` stay required, so the pre-reader rule and
`assertHintCoverage` hold as they do now.

`HintHighlight` gains `{ kind: "pulse-entity"; entityId: string }` and `{ kind: "pulse-slot"; order:
number }`. Both are drawn by the existing hint ring in `Stage`, which never relies on colour alone.

### 3.5 The audio model

#### 3.5.1 Two kinds of voice

| Voice | Says | Processing | Pack |
|---|---|---|---|
| The area's guide (Dash, Kip, Bea, Mimi and the rest) | asks, praise, hints, corrections, "tap me", story beats | the cartoon pass (`toon.py`), 70% speed | the land's pack |
| The Sound Voice (`soundvoice`, voicepacks §2.7 and Q7) | every target phoneme, letter name, word, word part and book page | no cartoon pass. Phonemes at natural speed; words and pages slowed like every line | `sounds` (tokens), the land's pack (book pages) |

Hints and corrections in reading lands are said by **the area's guide**, not Newton (§3.6.2). Tyler's rule
is that each land has its own animals and voices, and a hint in Dash's voice keeps the child in Dash's
place.

#### 3.5.2 Where the Sound Voice comes from on screen

A voice with no face would be odd, and a guide's cartoon mouth moving while a calm human voice speaks would
be odder. So each reading land has a **sound source**: a piece of its scenery that glows while the Sound
Voice speaks and that the child taps to hear the target again.

| Land | Sound source | Label (accessible name) |
|---|---|---|
| Word Waterfall | a smooth listening stone by the water | "Listening stone: hear it again" |
| Alphabet Orchard | a bell flower on the letter tree | "Bell flower: hear it again" |
| Storybook Town | a brass story horn on the lectern | "Story horn: hear it again" |

It is a real button of at least 64 CSS px, reachable by keyboard, and it is always live. Tapping it replays
the item's target (the word or the sound), not the whole prompt. Tapping the guide replays the whole prompt
(the existing "tap me" behaviour).

#### 3.5.3 How a child hears /k/ without letters

1. **The sound itself.** The Sound Voice says a clipped /k/: a burst with no vowel after it. Sounds you can
   hold (/s/, /m/, /f/, the vowels) also have a held form ("sssss") for stretching and blending.
2. **A keyword picture.** Each phoneme has one keyword word with a picture: /k/ is "kite". The sound is
   introduced as "/k/ ... kite", and the keyword picture stands for the sound on baskets, pools and
   bubbles.
3. **A mouth card.** Each phoneme has a picture of a cartoon mouth making it (lips, teeth, tongue), rendered
   from one Blender mouth rig with one shape per phoneme (§4.6). It helps children who are hard of hearing
   and children who confuse similar sounds (/f/ and /th/).
4. **A caption.** "/k/ as in kite", for grown-ups and readers. It is never the only cue.
5. **Letters later.** At the pictorial tier the letter joins the keyword picture on the basket. At the
   abstract tier the letter alone stands for the sound.

#### 3.5.4 Blending and segmenting

| Interaction | Board | What the child does | What is heard | Answer |
|---|---|---|---|---|
| Blend onset and rime | Slide Rapids: an onset raft and a rime raft on a water slide, three stops (apart, close, joined) | Drags a raft along the slide (axis constraint, tick snaps), then taps the picture that matches | Apart: "/s/ ... un" (two tokens with a long pause). Close: "sssun" (the stretched word). Joined: "sun" (the plain word). | `pick` among 3 pictures whose distractors share the onset (sock) or the rime (bun) |
| Blend each sound | Slide Rapids, three rafts | The same, with three rafts | "/k/ ... /a/ ... /t/", then "caaat", then "cat" | `pick` |
| Segment by counting | Box Bridge: planks as boxes, Sal's little fish as counters | Pushes one fish onto a plank per sound while the word is stretched | The stretched word as the child starts; each fish placed says nothing (the child must hold the word) | `count` |
| Segment with letters | Box Bridge, letters variant | Puts a letter tile on each plank | Each tile says its sound when picked up | `sequence` |
| Hear one sound's place | Sound Pools: three pools for first, middle and last | Drops one pebble in the pool where the sound is heard ("Where is /t/ in 'sat'?") | The word, and the sound | `pick` of a pool |
| Swap a sound | Swap Spring: a word made of sound bubbles | Taps one bubble out and drags in a bubble from the tray | Each bubble says its sound on pickup. When the word is full, the Sound Voice says it. A non-word is said as its sounds with pauses ("/h/ ... /o/ ... /g/"), because only real words have clips | `sequence` of phonemes |

A worked hint for blending or segmenting is the same board played by the guide: the see-through demo piece
moves, and the stretched and segmented tokens play in step with it (I do, then we do, then you do).

#### 3.5.5 Book pages and read-along underlining

- Each page's sentence is one Sound Voice clip, rendered whole for natural phrasing, in the land's pack.
- Word timings come from forced alignment against the known text (voicepacks §2.7: torchaudio
  `forced_align` with the MIT-licensed `WAV2VEC2_ASR_BASE_960H`). They are stored per part as
  `<part>.<hash>.words.json`.
- The underline reads the audio element's own position on each animation frame, as lip sync does today. It
  never runs on a timer. If the audio stalls, the underline waits.
- Tapping a word plays that word's token (`word:<id>:plain`), not a slice of the page clip.

#### 3.5.6 Line and token counts

Estimates, to be replaced by the real counts once the word bank exists.

| What | How many | Audio, roughly |
|---|---|---|
| Phonemes (clipped; plus held for the 20 or so that can be held) | about 45 + 20 | 1 min |
| Letter names | 26 | 0.5 min |
| Words, plain | about 800 | 13 min |
| Words, stretched (model words for hints and demos only) | about 150 | 5 min |
| Word parts (onsets, rimes, syllables) | about 450 | 5 min |
| Guide frames: asks, praise, hints and corrections for 16 areas, each in its guide's voice | about 600 | 25 min |
| Book pages (36 books of 5 to 8 pages) and act-it-out sentences | about 360 | 20 min |
| **Total** | **about 2,400 clips** | **about 70 min, roughly 17 MB WebM or 25 MB MP3** across the `sounds` pack and the three land packs |

Most guide frames are shared across items because the target word is a slot. Per-item copy appears only
where an item really needs it (a book's title, a sentence).

### 3.6 Player and lifecycle changes

§3.6.1 and §3.6.2 are built once, by science SC-02 (the lifecycle owner in §3.10). They are written here as
reading's requirements.

#### 3.6.1 Listen first

Today `PROMPT_DONE` fires on mount, so the board is live while the word is still being said. A reading
kind declares `listenFirst: true` in its capabilities (§3.7.1). `useActivityMachine` then sends
`PROMPT_DONE` when the prompt playlist ends, **or** at the child's first touch, whichever comes first. A
touch never cuts the audio off. The reducer does not change: `presenting` still moves to `awaitingAttempt`
on `PROMPT_DONE`. No clock is involved; the end of the audio is an event.

#### 3.6.2 The cast of a place

`player/ActivityPlayer.tsx` gets one function, `castFor(activity)`, which returns the hint giver, the calmer
(the breath offer) and the milestone flyer. In the Jungle it returns Newton, Zen and Journey, as now. In a
reading place it returns the place's guide for all three. Whether the Coral Reef also switches is the
world spec's call (default: yes, per Tyler's rule that every land has its own animals).

#### 3.6.3 Practice commits

When a grade has `evidence: false` (a first or second read, letter tracing), the player celebrates with
process praise and advances, and `onComplete` passes `evidence: false` to the session, which logs the
attempt as practice and moves no mastery.

#### 3.6.4 Misconceptions can drop the tier

`CORRECTIONS[tag].cpaHint` is authored today but read only as a data attribute. It becomes live: a tag
with `cpaHint: "drop-to-concrete"` sets `forceConcrete` for the retry in `effectiveLevel`. Example: a child
who counts letters instead of sounds in "ship" gets the counters board back, not the letter board.

#### 3.6.5 "Show me with ..." follows the land

The drop-to-concrete button's noun comes from the place's theme pack (`concreteNoun`: "stones", "fish",
"fruit"), not from the Jungle-only `CONCRETE_NOUN` table.

### 3.7 Mastery, BKT and spaced review

#### 3.7.1 Capabilities per kind

The generic code reads a small interface, `KindCaps`, in `player/caps.ts` (RD1), which math and science fill
in too. Reading's entries are in `reading/caps.ts` (RD5).

```ts
export interface KindCaps {
  tiers: readonly CpaLevel[];        // which CPA tiers the kind draws
  listenFirst: boolean;
  /** The chance of a right answer by luck for this item, for BKT's pGuess. */
  guess(a: Activity): number;
  /** Spaced-retrieval keys the item exercises: "grapheme:sh", "word:said". Empty for most kinds. */
  retrievalKeys(a: Activity): string[];
  /** The item's rung on its skill's ladder: higher is harder (range evidence, mastery/evidence.ts). */
  rung(a: Activity): number;
}
```

- `shell/session.ts` `bktParamsFor` becomes `pGuess = min(0.34, caps.guess(item))`. This replaces the
  special case for `compare_quantity` (1 in 3), keeps today's 0.1 for large answer spaces, and gives a
  pick among three the 1 in 3 it deserves.
- The fact scheduler runs for any item with retrieval keys, not just `fact_recall`. `reviewScore` uses the
  lowest retrievability of the item's keys. `submit` updates each key from `Grade.facts` when present (so
  "cat" built as "cot" fails only the vowel), otherwise from `correct`.
- `fact_recall` keeps its behaviour: its key is its activity id, as now.

#### 3.7.2 Skills

The 25 reading skills already charted in `story/skills.ts` join `SKILL_DAG` as their land opens. Each
`SkillNode` gains `subject` (from expansion-plan §7: one graph, namespaced ids, a filtered view per
subject). Each land keeps its gateway: `reading.pa.segment`, `reading.phon.cvc_build`,
`reading.words.decode`. No reading skill needs a math skill, and no math skill needs a reading skill.

One prerequisite clash is fixed by the order in §8, not by a data change: `reading.pa.segment` needs
`reading.pa.blend`, which the old plan left until Wave D1. Here Slide Rapids (blend) ships in the first
slice, so the Waterfall gateway is never waiting on a skill the child cannot play.

#### 3.7.3 Ladders and range evidence

Mastery still needs BKT at 0.95 and four distinct first-try items, one from the hardest third of the
skill's ladder (`mastery/evidence.ts`). Reading rungs:

| Skill | Easiest rung | Hardest rung |
|---|---|---|
| pa.rhyme | match, distractors differ in both onset and rime | odd one out with a same-onset distractor ("cat, cap, hat") |
| pa.syllable | 1 to 2 beats | 3 to 4 beats; words where letters and beats disagree ("strength" is 1) |
| pa.initial / final / medial | sounds you can hold, 2 bins | stops and similar pairs (/b/ and /p/), 3 bins |
| pa.blend | onset and rime with a held onset ("sss ... un") | three sounds starting with a stop |
| pa.segment | 2 sounds | 4 sounds, a blend ("stop"), a digraph ("ship") |
| phon.letter_sound | letter set 1 | the latest introduced set |
| phon.cvc_build | letter set 1 words, picture shown | latest set, "hear" variant with no picture |
| words.sight | words with no irregular part ("and") | irregular words ("said", "was") among look-alikes ("saw") |
| words.decode | set 1 to 2 words, distractors far apart | latest set, distractors that differ in one letter |

A skill whose items are mostly picks (rhyme, initial sound) must also have at least one variant with a
large answer space (pick every rhyme of six, sort four cards into three bins), so mastery cannot come from
lucky taps (invariant 10, §7.1).

#### 3.7.4 Letter sets and readiness: mastery-gated, never locked

`reading/scope.ts` holds the letter sets in order (§4.3). A set counts as **introduced** for this child once
its letters have been met in Letter Garden (a fact state exists for each of its grapheme keys). The next
set is introduced when every grapheme of the current set has retrievability of at least 0.8. All of this is
derived from the facts store, so nothing new is saved.

Any item that shows print to read (`tile_build`, `word_chain`, `decode_match`, `sight_word`, books,
sentences) is served only if every grapheme it uses is introduced, and every sight word it uses has been
met. This is a filter in the session (`reading/readiness.ts` `servable(item, learner)`), like the existing
unlock check.

Every area stays open (`ALL_AREAS_OPEN`). A child who opens Picture Match Market before learning any
letters gets the on-ramp: set 1 words only, the concrete tier (tap a letter to hear its sound), and the
guide's suggestion: "Bea's Letter Garden has the letter sounds. Want to go there?" The suggestion is a line
and a glowing signpost, never a lock.

#### 3.7.5 Placement in reading

The first visit to a reading land runs a short, skippable, silent warm-up of 3 to 6 items for that land
(`placement/placement.ts` gains `gatewayOrder(subject, landId)`), seeding P(known) as the math warm-up does:

- Word Waterfall: rhyme pick, first sound pick, count the sounds in a two-sound word.
- Alphabet Orchard: letter sound pick (set 1), build "mat".
- Storybook Town: decode pick (set 2), sight word find ("the").

#### 3.7.6 What the attempt log gains

Reading needs the attempt fields the expansion plan already lists (`kind`, `variant`, `cpa`, `hints`,
`tag`, `place`), plus `practice?: true` and `keys?: string[]` (the retrieval keys touched). Ids only, never
audio and never times. The rewards spec and the parent report read the same fields.

### 3.8 Sessions and zones

- **Zones stay in their zones.** A reading place's session pool is the items whose `place` is that place,
  plus review items from the same land. The world spec owns the general rule (the session today scopes by
  skill overlap, which would pull another land's items into a zone once skills are shared). Reading needs
  only this: no Jungle item appears at Rhyme Rocks, and no Rhyme Rocks item appears in the Jungle.
- **Zones lead to other zones.** `reading/readiness.ts` exports `suggestion(learner, placeId)`: when an
  item's prerequisite is weak, it names the area that teaches it and a line for the current guide ("Bea's
  Letter Garden has the letter sounds."). The world spec decides how the suggestion shows on the map (a
  signpost glow, footprints). The lines are enumerated like every other line.
- **Audio readiness.** The session serves no reading item until `packReady("sounds")` and the land's pack
  parts for its skills are ready. While they load, the area card shows its guide resting with a calm
  progress shape (no numbers, no countdown), and the child can still explore the land page.

### 3.9 What the engine hands to rewards

The rewards spec owns every catalogue and rule. The reading engine supplies deterministic facts derived
from the attempt log, in `reading/records.ts`:

- `booksRead(attempts)`: for each book, which of the three reads are done (heard, tapped along, read
  alone). This drives the bookshelf spine marks. They never decay.
- `wordsRead(attempts)`: the set of words the child has decoded or built correctly at least once. This
  drives a word jar. It only grows.
- `soundsKnown(facts)`: the introduced letter sets, as a letter garden that fills in.

Re-reading a book is the pedagogy (repeated reading), so a book read again is celebrated by its guide
every time, with process praise ("You read it smoother!"). The praise is not a prize and is the same every
time.

### 3.10 Who owns the shared seams

The math, science and world specs need some of the same changes. The science spec's §3.12 names owners for
most of them; this table agrees with it and adds reading's needs:

| Seam | Owner | Reading needs |
|---|---|---|
| Widened `Answer` in `player/answers.ts`, `canonical()`, extra `Grade` fields | one engine-core package across the reading, math and science specs; if none exists, science SC-01 | the `practice` member and `Grade.facts`, `Grade.evidence` (§3.4.3), landed in the same change |
| Exhaustive switches over `Activity["type"]` | each subject in the same change that adds its variants, with one delegating `case` per kind (science SC-03's pattern) | RD1 adds the 17 reading cases, each calling `reading/dispatch.ts` |
| Lifecycle phases, listen first, the hint guide per land | science SC-02 (one owner, as the science spec says) | listen first ends at the prompt's last beat or the first touch (§3.6.1); `castFor` gives the place's guide in reading places (§3.6.2) |
| Pieces that speak, Stage overlays | science SC-07 (`onPieceVoice` on `Stage`) | each entity's `says` tokens played on pickup; a `renderPiece` hook so reading pieces are drawn without editing `game/art.tsx` |
| `KindCaps` (`guess`, `retrievalKeys`, `rung`, `tiers`, `listenFirst`) | the engine-core package, or RD1 here if it lands first | math fills `compare_quantity` (1/3) and `fact_recall` (its id as key) |
| `Scene`: `EntityKind` members, `says`, `tags`, `order`, `value`, the `path` constraint, the `tap` event | RD2 (this spec) | science adds its own kinds beside them |
| IndexedDB v4 and `Attempt` fields | one migration across specs (science §3.12) | **no new store**: letters and sight words use the existing `facts` store; the attempt fields in §3.7.6 |
| Session pool scoping by place, cross-zone suggestions on the map | the world spec | `servable` and `suggestion` from `reading/readiness.ts` |
| Audio transport, packs, the Sound Voice, `compose.ts`, the sounds pack export | voicepacks | `allReadingTokens` and the copy |
| Reward catalogue, earning rules, announcements | the rewards spec | `reading/records.ts` |
| Piece and board art (Blender) | the piece-art pipeline (`docs/product/piece-art-pipeline.md`: `scripts/blender/stylekit.py`, `build.py`, `game/pieceSprites.tsx`; `game/art.tsx`, `game/boards.tsx`) | the piece roles in §4.5, and new model files for the picture library (§4.6) that use the kit without changing it |

### 3.11 What stays subject-agnostic, and what is reading-only

| Generic (shared files) | Reading-only (`reading/`, `scenes/reading/`, `manipulatives/reading/`) |
|---|---|
| Answer shapes, acceptance-style grading entry point, `Grade.facts` and `evidence` | Word bank, phonemes, graphemes, letter sets, rimes, sight words, word chains |
| `KindCaps`: guess rates, retrieval keys, rungs, tiers, listen-first | Decodability and readiness rules |
| Scene additions: cards, tiles, tokens, drums, props, slot order and value, tags, the path constraint | Reading grading, diagnosis, corrections, hint copy |
| Prompt playlists (guide lines plus tokens), hint playlists | Prompt frames per guide, the sound source per land |
| `castFor(activity)`, the theme-pack hook for concrete nouns | Reading theme packs per place |
| Practice commits, `cpaHint` driving the concrete drop | Books, act-it-out stages and sentences |
| A no-fail sandbox board on `Stage` (exists) | The reading sandbox: build any word from tiles and hear it, sounded out or blended. Never graded, never stored. |

### 3.12 Platforms

| Platform | What reading needs | Notes |
|---|---|---|
| Web browser | The `sounds` pack and the land's pack on entering a reading land (voicepacks §4.1); picture files for the land's words, cached on first use; nothing else new. | The reading sounds are about 5 MB in all (voicepacks §2.7). Pictures are about 4 MB per land at the sizes a device uses. |
| Installed desktop PWA | Keyboard-first play is the main path: arrow keys aim, Space or Enter picks up and drops, and the sentence in a book is one tab stop with left and right arrows between words. Layout at 1440x900 shows bigger pictures (160 px). | Voicepacks keeps every land's voices on disk for an installed desktop app. |
| Phone (Capacitor and browsers), 667x375 held sideways | The two-column short layout (`SHORT_SCREEN_QUERY`): prompt and sound source on the left, board on the right. At most 4 movable cards and 3 bins or slots at once; pictures at 96 px inside pieces of at least 64 px. Books show the picture on the left and the sentence on the right, wrapping to two lines. | All packs ship inside the native apps (voicepacks §5.2 and §5.3); no network is ever needed. |
| Tablet (iPad 1180x820, Android tablets) | Pictures at 128 px; up to 6 cards. Touch, Apple Pencil and stylus work as pointers. | Fire HD 8 memory budget applies (voicepacks §4.3). |
| Godot desktop build | **Explicit non-parity.** Reading is not ported. Godot keeps its 7 math activities (architecture §5.3). Godot's web export has no screen reader, and reading leans on audio playlists and accessible print. | The `godot:data` export filters out every `reading.*` skill, and its parity test checks only the subjects Godot plays (RD18). |

---

## 4. Content

### 4.1 The 16 areas, their kinds and their themes

Every piece belongs to its place. "Pieces" are the land's things; the picture on a card comes from the
shared picture library (§4.6) and is placed on the land's piece art.

| Land / Area | Guide (voice) | Kind: variants | Skill and standard | Board, pieces and sound source | Answer | Slice |
|---|---|---|---|---|---|---|
| Waterfall / Rhyme Rocks | Dash the Dipper ("Bob, bob!") | `rhyme_pair`: match, odd, all, finish | reading.pa.rhyme, RF.K.2.a | A flat rock by the falls; picture stones; Dash's rhyme rock as the target; the listening stone | pick, partition | R1 |
| Waterfall / Drum Ledge | Kip the Kingfisher ("Rattle-tat!") | `syllable_clap`: tap, match, join | reading.pa.syllable, RF.K.2.b | Drum-shaped stones and log drums; spray leaves that pop out per beat; chunk leaves that join | count, pick | R1 |
| Waterfall / Sound Pools | Paddle the Platypus ("Paddle, paddle!") | `sound_sort`: first, last, middle, pick, where | reading.pa.initial, .final, .medial, RF.K.2.d, RF.1.2.c | Three still pools; picture pebbles; each pool wears its keyword picture and a position icon | partition, pick | R1 |
| Waterfall / Box Bridge | Sal the Salmon ("Swish!") | `sound_boxes`: count, letters, which | reading.pa.segment (gateway), RF.K.2.d, RF.1.2.d | Rope-bridge planks as boxes; Sal's little fish as counters; letter tiles on planks later | count, sequence, pick | R1 (letters variant R2) |
| Waterfall / Slide Rapids | Ripple the River Otter ("Wheee!") | `onset_rime_slide`: onset_rime, phonemes, pick | reading.pa.blend, RF.K.2.c | A water slide with an onset raft and a rime raft; three stops; picture stones at the bottom | pick | R1 |
| Waterfall / Swap Spring | Nell the Newt ("Blip!") | `sound_swap`: first, last, middle, delete | reading.pa.substitute, RF.K.2.e | A bubbling spring; sound bubbles that pop out and in; a tray of new bubbles | sequence | R2 |
| Orchard / Letter Garden | Bea the Honeybee ("Buzz, buzz!") | `letter_match`: case, sound, keyword, find; tracing as practice | reading.print.letters, reading.phon.letter_sound, RF.K.1.d, RF.K.3.a | The biggest letter tree; letter fruit (big and small); picture baskets; the bell flower | pairs, pick | R2 |
| Orchard / Tile Workshop | Nutmeg the Squirrel ("Chitter-chatter!") | `tile_build`: picture, hear, missing | reading.phon.cvc_build (gateway), RF.K.3.a-b, RF.1.3.b | A workbench in an apple barn; wooden letter tiles; three slots under a picture | sequence | R2 |
| Orchard / Word Ladder | Inchy the Inchworm ("Inch, inch!") | `word_chain`: first, middle, last, read | reading.phon.word_chain, RF.K.3.d | A ladder on an apple tree; each rung a word, one letter changing; Inchy climbs | sequence, pick | R2 |
| Orchard / Vowel Switch | Hazel the Hedgehog ("Snuffle, snuffle!") | `vowel_switch`: magic_e, sort, pick | reading.phon.vowels, RF.1.2.a, RF.1.3.c, RF.2.3.b | Word signs by the orchard pond; a stone switch; an "e" acorn tile; long and short pools | sequence, partition, pick | R3 |
| Orchard / Digraph Docks | Dabble the Duck ("Quack, quack!") | `digraph_magnet`: build, sort, count | reading.phon.digraphs, RF.1.3.a | A wooden dock; boats that need names; letter magnets that stick in pairs (sh, ch, th, wh) | sequence, partition, count | R3 |
| Town / Sight Word Stones | Penny the Pigeon ("Coo, coo!") | `sight_word`: find, build, in_sentence | reading.words.sight, RF.K.3.c, RF.1.3.g, RF.2.3.f | Stepping stones into town; word stones; a cover leaf the child lifts by tapping (never a timer) | pick, sequence | R3 |
| Town / Picture Match Market | Roxie the Raccoon ("Chirr, chirr!") | `decode_match`: word_to_picture, picture_to_word, label | reading.words.decode (gateway), RF.1.3.b | A striped market stall; word labels; fruit and toy pictures on the stall | pick, partition | R3 |
| Town / Syllable Mill | Millie the Dormouse ("Squeak!") | `syllable_split`: cut, join, affix | reading.words.multisyllable, RF.1.3.d-f, RF.2.3.c-d | A turning windmill; word sacks; the mill blade as the cutter (axis with a stop between each pair of letters); -s, -ed, -ing and un- tags | position or set, sequence | R4 |
| Town / Act-It-Out Stage | Ollie the Opossum ("Ta-da!") | `act_it_out`: act; `sentence_build`: order, caption | reading.text.sentences, RF.K.4, RF.1.4.a | The front of the town theatre; props and actors from the picture library; sentence cards; word cards to order | setup, sequence, pick | R3 |
| Town / Echo Library | Mimi the Mockingbird ("Tweedle-dee!") | `echo_read`: book (three reads), find_word, what_happened | reading.text.fluency, RF.1.4.b-c, RF.2.4.b | A reading nook; a lectern with the mini-book; the story horn; the child's bookshelf | practice, pick | R3 |

Every area has at least three `type:variant`s, so each meets world-design §7.3.

### 4.2 CPA tiers per kind

See §5.2 for the policy. Each kind draws at least two tiers, or says why not (architecture invariant 2).

| Kind | Concrete (sound and picture) | Pictorial (sound, marks and letters as support) | Abstract (print) |
|---|---|---|---|
| rhyme_pair | pictures, each word spoken | pictures with the rime's letters under each (-at) | printed words; tap to hear |
| syllable_clap | drum taps, no print | a beat box per syllable under the picture | the word split into printed syllables |
| onset_rime_slide | pictured rafts, sounds only | the onset letter on the first raft | onset letter and rime letters; pick the printed word |
| sound_sort | pools wear keyword pictures | pools also wear the letter | printed words sorted by letter |
| sound_boxes | fish counters | dots that turn into letters as placed | letter tiles straight into boxes |
| sound_swap | sound bubbles with no print | bubbles show letters | letter tiles |
| letter_match | big textured fruit with a keyword picture | letter and keyword | letter alone |
| tile_build | tiles under sound boxes and a picture | picture and slots only | hear the word, no picture |
| word_chain | a picture on each rung | rungs show the word and a picture | printed rungs only |
| vowel_switch | picture pairs (cap, cape) | pictures with the vowel marked | printed pairs |
| digraph_magnet | sound boxes with a pair magnet | magnets with pictures | printed words |
| sight_word | the word with a picture or gesture (for "up") and the irregular part marked | the word, irregular part marked | the word alone among look-alikes |
| syllable_split | sacks with a picture and spoken parts | printed word with vowel dots | printed word only |
| decode_match | every letter can be tapped to hear its sound | only the first two letters can be tapped | the word is read with no audio; a tap on a letter still plays its sound, and the tap is noted |
| act_it_out | the sentence with a picture beside each noun (rebus) | nouns pictured, other words printed | print only; tap a word to hear it (noted) |
| sentence_build | word cards each with a picture where possible; the sentence is heard | word cards; the sentence is heard | word cards; match a picture, nothing heard |
| echo_read | first read: hear it with the underline | second read: tap along | third read: read alone, tap for help |

### 4.3 The letter sets (default scope and sequence)

Sounds you can hold come first, then stops, with stops at the end of words before the start (§2.1). This is
the recommended default for expansion-plan Q7; Tyler can replace it (Q3 here).

| Set | Graphemes | Example words | Grade band |
|---|---|---|---|
| 1 | m, s, a, t | am, at, sat, mat, Sam | K |
| 2 | f, i, n, p | fin, pin, sip, tin, nap, fan | K |
| 3 | o, d, c, k | dot, cat, kit, cod, pod | K |
| 4 | g, u, b, r | bug, rug, gum, rub, bag | K |
| 5 | e, h, l, ck | hen, leg, duck, lock | K |
| 6 | j, w, v, y, z, x, qu | jam, web, van, yes, zip, box, quit | K |
| 7 | sh, ch, th (both sounds), wh, ng | ship, chin, thin, this, whip, ring | 1 |
| 8 | consonant blends (st, sp, fl, cl, tr, nd, mp) | stop, flag, hand, jump | 1 |
| 9 | magic e: a_e, i_e, o_e, u_e | cape, bike, rope, cute | 1 |
| 10 | vowel teams: ee, ea, ai, ay, oa, igh | feet, seat, rain, day, boat, night | 1 to 2 |
| 11 | r-controlled and other vowels: ar, or, er/ir/ur, oo, ou/ow, oi/oy | car, fork, bird, moon, cow, boy | 2 |
| 12 | two-syllable patterns and endings: -s, -ed, -ing, un-, re- | rabbit, picnic, jumped, unlock | 1 to 2 |

Lowercase first in tiles and words; capitals are paired with their small letters in Letter Garden.

### 4.4 The word bank

`reading/wordBank.ts` (with `content/wordBank.ts` as a one-line re-export, because expansion-plan §5 and
voicepacks VP11 name that path) holds every word as typed data:

```ts
export interface WordEntry {
  id: WordId;
  spelling: string;                 // "cape"
  graphemes: GraphemeId[];          // ["c", "a_e", "p"]
  spans: number[][];                // where each grapheme sits in the spelling: [[0],[1,3],[2]]
  phonemes: PhonemeId[];            // ["k", "ay", "p"], one per grapheme
  syllables: [number, number][];    // phoneme index ranges per syllable
  set: LetterSet;                   // computed: the earliest set covering its graphemes (checked, not typed)
  picture?: PictureId;              // absent for words with no clear picture ("the", "said")
  sight?: "dolch.preprimer" | "dolch.primer" | "dolch.1" | "dolch.2" | "dolch.noun";
  irregular?: number[];             // grapheme indexes that break the taught pattern ("said": the ai)
  dialect?: "pin-pen" | "cot-caught" | "mary-merry"; // never used in a vowel contrast
  aoa?: number;                     // age of acquisition in years, from published norms (to check: Kuperman et al. 2012)
}
```

Rules, all build-failing (§7.1):

- graphemes and spans rebuild the spelling exactly;
- one phoneme per grapheme, every phoneme in the inventory;
- every picture word has a picture in the library and an age of acquisition of 6 or below;
- every word with a `sight` tag is in the stored Dolch list file;
- every rhyme family used in items has at least four picture words;
- no "x" word in sound boxes (x is two sounds) unless the item says so.

Sizes by slice (estimates): R1 about 220 picture words; R2 about 200 more (CVC words, keywords, chains);
R3 about 250 more (digraphs, magic e, book words) plus the Dolch pre-primer, primer and grade 1 lists (133
words); R4 about 120 two-syllable and affixed words plus Dolch grade 2. In all, about 800 words and about
550 pictures.

**Sight words.** The default list is Dolch (1936; book 1948): 220 "service words" and 95 nouns. It is
believed to be out of copyright, but this is not confirmed (Q4). The list is stored once with its source,
and a checksum test guards it.

### 4.5 Piece roles for the Blender piece pipeline

The piece-art pipeline renders each role per place as blank art. Letters and words are live text drawn on
top (crisp at every size, real text for accessibility); pictures come from the picture library.

| Role | Waterfall | Orchard | Town |
|---|---|---|---|
| card (holds a picture) | picture stone, picture pebble | apple, pear | market crate label, book card |
| bin or target | rhyme rock, pool | picture basket | stall tray, shelf |
| slot or box | bridge plank | tile slot under a picture, ladder rung | sentence strip slot, word sack |
| tile (holds a letter) | (letters variant) wooden tag on a plank | wooden tile, letter fruit, pair magnet, e acorn | stone tile |
| token (a sound without print) | Sal's little fish, sound bubble | (none) | (none) |
| drum | log drum | (none) | (none) |
| raft | onset raft, rime raft | (none) | (none) |
| word card | (none) | word sign | word stone, word label, word card |
| prop | (none) | (none) | theatre actors and objects (from the picture library on a stand) |
| book | (none) | (none) | the mini-book on a lectern, the bookshelf |
| sound source | listening stone | bell flower | story horn |
| board | flat rock, drum ledge, pools, bridge, slide, spring | tree, workbench, ladder, pond switch, dock | step path, market stall, mill, theatre front, reading nook |

### 4.6 The picture-noun library (Blender)

One shared library of single-object pictures in one consistent style, used on any land's pieces.

```ts
// pictures/catalog.ts
export interface PictureEntry {
  id: PictureId;               // "pic.cat"
  name: string;                // the one word the picture must be named by: "cat"
  alt: string;                 // accessible text: "a cat"
  category: "animal" | "food" | "object" | "body" | "nature" | "vehicle" | "toy" | "clothing" | "place";
  sprite: string;              // the piece-sprite id: family "pic_animals", asset "cat" (game/piece-sprites/pic_animals.json)
  sizes: readonly [96, 128, 160, 256]; // webp sizes shipped
  agreement?: number;          // share of raters who named it `name`; at least 0.9 to be used in sound items
}
```

- **Style.** The piece pipeline's style kit (`docs/product/piece-art-pipeline.md`): its orthographic
  camera, fixed light rig, cel bands, ink outline and single glint, so pictures match the boards. One object, centred, filling about 80% of the frame, transparent
  background, no text, no shadow on the background. Readable as a silhouette at 96 px.
- **Unambiguous.** A cat must not read as "kitten", and a mug must not read as "cup". Each picture is shown
  to adult raters (and, informally, the owner's family) with the question "What is this?" A picture with
  under 90% agreement is redrawn or dropped from sound items. Even so, every item names its cards aloud
  (§3.4.5), because the sound task is about the word, not the guess.
- **Neutral.** No brand shapes. People are avoided; where a body part is needed (hand, leg), it is drawn
  without skin-tone cues or with the cast's animal style.
- **Mouth cards.** One stylised mouth rig with a shape for each phoneme renders the 45 mouth cards in the
  same look.
- **Books and stages** are composed at run time from library pictures on a crop of the land's painting, so
  no page needs bespoke art.
- **Volume.** About 550 pictures and 45 mouth cards. At about 15 KB per WebP at 128 px, a device's set is
  about 10 MB in all, fetched per land.

### 4.7 Mini-books

```ts
// reading/books.ts
export interface MiniBook {
  id: BookId;
  title: string;                        // "Pip Naps"
  place: string;                        // "echo_library" (others later)
  set: LetterSet;                       // the latest letter set it uses
  sight: WordId[];                      // sight words it uses, which must be met first
  pages: { art: BookArt; tokens: Token[] }[];
  checks: { findWord: WordId[]; whatHappened: { page: number; options: PictureId[]; answer: PictureId } };
}
export type Token = { word: WordId; text: string; after?: "," | "." | "!" | "?" };
export interface BookArt { backdrop: string; actors: { picture: PictureId; x: number; y: number }[] }
```

36 books: three per set from set 2 to set 12, plus three rhyme couplet books used by Rhyme Rocks'
"finish" variant. Books are 5 to 8 pages with one sentence per page through set 6 and up to two sentences
after. They are set in the three reading lands and star their animals ("Pip" is a placeholder name).

### 4.8 Misconception tags

Each tag gets a `CORRECTIONS` entry (speech, caption, icon, `cpaHint`) and is wired into `PRODUCIBLE_TAGS`
(keyed by `type:variant`, per architecture §5.1.5).

| Tag | Shows up as | The correction says (in the guide's voice) | cpaHint |
|---|---|---|---|
| rhyme.same-first-sound | picks "cap" for "cat" | "Cap starts like cat. Rhymes end the same." | stay |
| rhyme.meaning | picks "bone" for "dog" | "A dog likes a bone! Listen to the ends." | stay |
| syll.counted-letters | 6 taps for "banana" | "Tap once for each part we say." | drop |
| syll.first-beat-only | 1 tap for a long word | "Let's say the whole word." | drop |
| pa.wrong-position | sorts by the last sound when asked for the first | "Listen to the very start." | stay |
| pa.letter-name | puts "elephant" with /l/ | "We hear the sound, not the letter's name." | stay |
| seg.letters-not-sounds | 4 fish for "ship" | "Sh is one sound. Listen: sh ... i ... p." | drop |
| seg.skipped-vowel | 2 fish for "cat" | "Listen for the middle sound." | drop |
| blend.onset-match | picks "sock" for "s ... un" | "Listen to the end of the word." | stay |
| blend.rime-match | picks "bun" for "s ... un" | "Listen to the very start." | stay |
| letter.reversal-bd | b for d (or p and q) | "Look where the line is: b has its tummy after the line." | stay |
| letter.name-vs-sound | picks by the letter's name | "This is the letter's sound: /m/." | stay |
| build.order | "tac" for "cat" | "Say it slowly. Which sound comes first?" | drop |
| build.vowel | "cot" for "cat" | "Listen to the middle: /a/." | stay |
| build.final-dropped | "ca" for "cat" | "Listen to the very end." | stay |
| chain.two-changed | changes two letters on a rung | "Change just one letter." | stay |
| vowel.long-short | picks "cap" for "cape" | "The e makes the a say its name." | stay |
| digraph.split | s and h in two boxes | "S and h stick together: sh." | drop |
| digraph.wrong-pair | ch for sh | "Listen: sh, like a quiet finger." | stay |
| sight.sounded-out | picks "sed" for "said" | "Said is a tricky word. The ai says /e/ here." | stay |
| sight.look-alike | "saw" for "was" | "Look at the first letter." | stay |
| decode.first-letter-guess | picks the picture with the same first letter | "Read every letter, all the way to the end." | stay |
| sentence.missed-word | blue log instead of red | "Read every word. Which log is it?" | stay |
| sentence.swapped-roles | "the dog sits on the cat" acted the wrong way round | "Who sits? Read it again." | stay |
| sentence.order | words in the wrong order | "Start with the word with a big letter." | stay |
| split.digraph | cuts between s and h | "Sh stays together." | stay |
| split.vowel-team | cuts inside "ee" | "Ee stays together." | stay |

The "adds a vowel to a consonant" (buh) misconception cannot be seen without speech. The engine prevents it
instead: every phoneme clip passes the no-trailing-vowel gate (§6.3).

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility

| Need | How the reading engine meets it |
|---|---|
| Every piece a real button | Every card, tile, token, drum, raft, word and prop is a `Stage` piece (an SVG button). Book words are buttons. The sound source is a button. |
| Keyboard and pointer | Tap-to-place, drag and keyboard pick-up, aim and drop for all boards (`Stage` already). The drum is Space or Enter per beat. Rafts move with the arrow keys between stops. A book's sentence is one tab stop: left and right arrows move between words, and Enter says the word. Tracing is optional practice and never needed to finish an area. |
| Targets of 56 CSS px or more | `Stage`'s `MIN_HIT_PX` (56) for every piece. The sound source and picture cards are at least 64 px. On a phone, the board shows at most 4 movable cards so this holds (fit gate, §7.3). |
| Voice-first for pre-readers | Every prompt, hint and correction is spoken. Every picture card is named aloud as it appears and when picked up. Every tile says its sound when picked up. The target can be heard again at any time from the sound source. No instruction exists only as text. |
| Colour never alone | Sound Pools use a keyword picture, a position icon (three boxes with the first, middle or last one filled) and, at the pictorial tier, the letter. Long and short vowel pools use an icon (a long bar or a short dot) and a word. The hint ring is patterned. A wrong piece floats back home; there is no red. |
| Dyslexia-friendly print | Atkinson Hyperlegible stays the UI font. For print the child reads, the recommended default is Andika (SIL Open Font Licence, designed for beginning readers), self-hosted (Q5). Letter spacing about 0.12 em in words, no italics, no justified text, one sentence per line where it fits. Tiles have a baseline mark, so b, d, p and q are never ambiguous, and they never rotate or mirror. |
| Screen-reader users | Pictures are named by their `alt` text. Tiles are named by the letter's name ("letter tile, m"). The live region announces what moved where. Highlight changes in books are not announced (the audio already says the word). |
| Assessment-aware names | In items that check reading (decode_match, sight_word find, act_it_out, sentence_build caption, echo_read find_word), a word card's accessible name is its letters by name ("word card: c, a, t"), never the word, until the item is answered. A sighted child sees the letters; a screen-reader user hears them; both must blend. A test checks this for every item (§7.1, invariant 7). |
| Reduce motion | No bouncing letters or flying tiles: pieces move straight to their slot. Rafts jump to stops. Drums show a beat mark instead of shaking. The book underline moves word to word with no transition, and pages turn instantly. |
| Calm mode | No particles, softer cheers, the same check mark and words. |
| Hard of hearing | Captions on every line and sound ("/k/ as in kite"), mouth cards and keyword pictures. This is a partial support: phonological awareness is about hearing, and this engine does not teach Cued Speech or sign. Said plainly in the grown-up area. |
| Children learning English | Pictures named aloud, one idea per sentence, no idioms (story-bible §7). The Sound Voice uses General American English (Q2). Vowel contrasts avoid pairs that merge in common accents (pin and pen, cot and caught). |
| Motor differences | No drag is ever required (tap-to-place). No double taps, long presses, rhythm accuracy or speed. Drum taps are counted, never timed. |

### 5.2 The CPA policy for reading

The tiers follow Ehri's phases:

| Tier | What carries the meaning | Phase it serves | When |
|---|---|---|---|
| Concrete | sound, pictures and physical tokens; no print is needed | pre-alphabetic: hearing sounds in words | the authored tier for every new skill |
| Pictorial | sound plus marks: boxes, dots, the letter beside its keyword picture | partial alphabetic: some letters as cues | P(known) above 0.7 (`CPA_PROGRESS_MASTERY`) |
| Abstract | print: letters and words; audio on request, and noted when used in a reading check | full alphabetic: every letter to its sound | the next step above 0.7 on the pictorial tier |

`effectiveLevel` is unchanged: misses drop the tier back, "Show me with stones" forces the concrete tier,
and a misconception with `cpaHint: "drop-to-concrete"` does the same (§3.6.4). Reading scenes draw all three
tiers themselves; the math-only `AbstractPad` is not used, and `scenes/tier.ts` stays math-only.

### 5.3 The non-negotiables, one by one

| Non-negotiable | Check |
|---|---|
| No timers | No clock in any reading board. Drum taps are counted, not timed. The book underline follows the audio's own position. Pages never turn by themselves. Peeks are lifted by the child's tap and stay until tapped again. No words-per-minute anywhere. The celebration waits for its praise to finish, as now. The schema rejects any `timeLimit`, `countdown` or `expires` field (architecture invariant 4). |
| No punitive streaks | No streaks, no daily goals. Leaving mid-item loses nothing. |
| No leaderboards | Nothing compares children. The bookshelf and word jar show only this child's own reading. |
| No loot or variable-ratio rewards | The engine produces deterministic facts (books read, words read, sounds known). The rewards spec's `noVariableRatio.test.ts` covers any catalogue built on them. |
| Process praise | Praise names what the child did: "You listened to the end of each word." "You read every letter." Never "smart" or "clever" (`BANNED_CHILD_WORDS`). After a miss: "You kept listening!" |
| CPA per concept | Every kind has at least two tiers (§4.2). The table says what each tier draws. |
| Mastery-gated, never coverage-gated | Mastery needs BKT at 0.95 plus range evidence. Letter sets advance only on letter-sound retrievability. Print items are served only when their letters are introduced. Areas are open; readiness gives an on-ramp, not a lock. |
| COPPA-clean | No microphone. Requests are same-origin static files (voicepacks §5.4). The attempt log holds ids, never audio and never times. No child text is collected. |
| Voice-first | §5.1. Every line is in the enumerated set, so a missing clip fails the build rather than going silent. Phonemes never fall back to a device voice. |
| Accessibility-first | §5.1. |
| Every piece belongs to its land | Theme packs per place (§4.1, §4.5): stones and pebbles at the waterfall, fruit and tiles in the orchard, labels and books in the town. |
| Each land its own animals and voices | The area guide asks, praises and hints. The Sound Voice is the land's sound source, not a borrowed Jungle animal. |
| Blender-rendered, environment-themed art | Piece roles per place (§4.5), the picture library and mouth cards (§4.6), all in the piece pipeline's look. |

---

## 6. Audio and narration that the offline pipeline must produce

Voicepacks owns the rendering, packing and gates. This section is the reading order for it.

### 6.1 Enumerable lines

All reading copy is enumerable from content, so `audio/lines.ts` can list it and a content change without a
render fails the test:

- `reading/copy.ts` frames per kind, variant, tier and guide: ask, re-ask ("tap me"), praise (first try and
  after a miss), the four hint rungs, the worked example's step lines, corrections, the suggestion lines
  ("Bea's Letter Garden has the letter sounds.").
- Story beats from `story/lands.ts` for the three lands (need, thanks, arrival, farewell), as for any land.
- Book titles and pages, act-it-out sentences and sentence-build sentences, from `reading/books/` and
  `reading/sentences.ts`.
- `reading/tokens.ts` `allReadingTokens()` for the `sounds` pack.

### 6.2 Clips per class

| Class | Speaker | Form | Pack | Notes |
|---|---|---|---|---|
| Guide frames | each area's guide | cartoon pass, 70% | land | about 600 lines |
| phoneme, clipped | Sound Voice | natural speed, peak −3 dBFS | sounds | stops: a burst with no vowel after it |
| phoneme, held | Sound Voice | natural speed | sounds | only for sounds you can hold, about 1.2 s |
| letter | Sound Voice | | sounds | the letter's name |
| word, plain | Sound Voice | slowed like other lines | sounds | about 800 |
| word, stretched | Sound Voice | connected phonation ("sssuuunnn") from a respelling | sounds | about 150 model words; respellings in `scripts/reading/stretch.json` |
| part | Sound Voice | | sounds | onsets, rimes and syllables, about 450 |
| page or sentence | Sound Voice | slowed like other lines, with word timings | land | about 360 |

### 6.3 Gates for reading audio

1. **No trailing vowel on stops.** Before a human listens, `scripts/reading/stop_check.py` measures the
   voiced energy after each stop's burst and flags any clip with more than 60 ms of voicing after the burst
   (a schwa). Flagged clips are re-rendered (up to three takes), then recorded by a grown-up if they still
   fail (voicepacks §2.7). Then every clip goes through `review_sounds.py`. Pass rule: 0 trailing vowels on
   /b p d t g k/.
2. **Held sounds are steady.** A held phoneme shows no glide into another sound (formant drift check plus
   listening).
3. **Words are the right words.** `scripts/reading/word_check.py` runs an offline recogniser on the GPU
   machine over the **rendered adult audio only** (never a child's voice) and flags any plain word that is
   not recognised as itself. Flagged words go to a human. This catches text-to-speech slips ("read" said as
   "red").
4. **Stretched words** are checked by ear only.
5. **Loudness**: −18 LUFS for words and pages; peaks for phonemes (voicepacks §2.7).
6. **Word timings**: every page clip has a timing for every token, in order, with no overlaps (a unit test
   on the JSON).

### 6.4 Per-guide voices

All 16 reading guides already have a row in `scripts/narration/voices.json` and a LibriTTS-R reader. The
reading lines need no new voices except the Sound Voice, which voicepacks picks (its Q7). Where voicepacks'
example names Echo as the reading carrier voice, that predates the native guides: the carrier lines belong
to each area's guide.

### 6.5 Rendering order

Render one land at a time, after its content is final: the `sounds` tokens for the slice first (they gate
every reading item), then the land pack. Rough GPU time at the measured rate of about 7.5 s per clip: R1
about 1.5 h, R2 about 1.5 h, R3 about 2 h.

---

## 7. Testing strategy

### 7.1 Unit invariants (build-failing, in `validateContent` or co-located tests)

| # | Invariant | Where |
|---|---|---|
| 1 | **Decodability:** every print item uses only graphemes of sets up to its own, plus declared sight words that are met first. A planted item with an untaught pattern fails. | `reading/decodable.test.ts` |
| 2 | **Word bank integrity:** graphemes and spans rebuild the spelling; one phoneme per grapheme; every phoneme in the inventory; `set` matches its graphemes. | `reading/wordBank.test.ts` |
| 3 | **Rhymes and distractors:** rimes come from phonemes; no distractor shares the rime; an odd-one-out has exactly one defensible answer; a same-onset distractor appears only on the hardest rung. | `reading/generators/*.test.ts` |
| 4 | **Sound counts:** sound boxes equal the phoneme count; digraphs are one box; no x words unless declared. | same |
| 5 | **Audio coverage:** every token and line any item, hint, correction or book can play is enumerated; the `sounds` pack covers every token; no token resolves to a device voice. | `reading/tokens.test.ts`, voicepacks' `lines.test.ts` |
| 6 | **Picture coverage:** every picture word has a library entry with all sizes on disk, `alt` text and agreement of at least 0.9; no two cards in one item share a name. | `pictures/catalog.test.ts` |
| 7 | **Assessment-aware names:** in reading-check items, no entity label and no live-region text contains the target word before the answer. | `scenes/reading/labels.test.ts` |
| 8 | **Round trip:** for every kind and tier, the scene built from an item, with the accepted answer placed, derives an answer that grades correct, and an empty board grades as untouched. | `scenes/reading/sceneDerive.test.ts` |
| 9 | **Equivalence:** every answer in `acceptanceFor` grades correct; a generated sample of the rest grades wrong; `setup` grading accepts every arrangement that satisfies the facts. | `reading/grade.test.ts` |
| 10 | **Guess rates:** every kind's `guess` is in (0, 0.34]; every reading skill has at least one variant with `guess` of 0.1 or less. | `reading/caps.test.ts` |
| 11 | **Copy:** every caption is 4 to 10 words, present tense, no idioms, no banned words; every slot ends a sentence or stands alone; no `{` survives export. | `reading/copy.test.ts` |
| 12 | **No timers:** no `timeLimit`, `countdown`, `expires` or `autoTurn` field anywhere in reading content. | `content/schema.test.ts` |
| 13 | **Hint ladder:** four rungs per item, each with speech, caption and beats; the first miss is never worked; the worked rung is the only one whose beats contain the answer token. | `reading/hints.test.ts` |
| 14 | **Misconception closure** both ways for every reading `type:variant`. | `content/index.ts` |
| 15 | **Sight word list** matches the stored Dolch file's checksum. | `reading/sightWords.test.ts` |
| 16 | **No microphone:** no file in `reading/`, `scenes/reading/` or `manipulatives/reading/` imports or calls `getUserMedia`, `MediaRecorder` or `SpeechRecognition`. | `reading/privacy.test.ts` |
| 17 | **Variety:** every reading area has at least 3 `type:variant`s, every skill at least 2, and every kind meets its item floor. | `content/index.ts` |
| 18 | **Readiness:** `servable` never serves an item with an unintroduced grapheme; with no letters introduced, Picture Match Market still serves set 1 concrete items. | `reading/readiness.test.ts` |
| 19 | **Practice never moves mastery:** a session submitting `evidence: false` leaves BKT, Elo and the solved set unchanged. | `shell/session.test.ts` |
| 20 | **Facts:** a built "cot" for "cat" fails only `grapheme:a`; sight word reviews space out (each success lengthens the interval). | `shell/session.test.ts` |

### 7.2 End to end (Playwright with `@axe-core/playwright`)

One spec per land (`e2e/reading-waterfall.spec.ts`, `e2e/reading-orchard.spec.ts`,
`e2e/reading-town.spec.ts`), with tiny silent fixture packs (voicepacks VP12's pattern) so CI needs no audio:

- **Play every kind three ways:** touch (`phone-landscape`, `ipad-landscape`), mouse (desktop) and keyboard
  only (desktop). Each reaches the celebration beat.
- **First miss never solves:** a scripted wrong answer shows the nudge, not the worked rung.
- **Audio order:** a spy on `compose` records the beats of the first prompt: the guide's frame, then the
  token, then the guide's task, then each card's name. Picking up a tile plays its sound token.
- **No microphone, ever:** an init script replaces `navigator.mediaDevices.getUserMedia` and
  `SpeechRecognition` with spies; every reading spec asserts neither was called.
- **No third-party requests:** the existing network audit, run through every reading area.
- **Book reader:** pages turn only on the child's tap; the underline moves with the (fixture) audio's
  position; tapping a word plays its token; the third read records help taps.
- **Readiness:** a fresh profile opening Picture Match Market gets set 1 items and the suggestion line.
- **Assessment-aware names:** in a decode item, the accessibility tree has no node whose name is the target
  word until after the commit.
- **Reduce motion and calm mode:** with `prefers-reduced-motion`, no CSS animation or transition runs on
  reading boards; in calm mode no particles render.
- **axe:** 0 violations on every board at every tier, the hint panel, the correction panel, the book reader
  and the bookshelf.
- **Offline:** after one visit, reload offline and play one item (voicepacks G6).

### 7.3 Screenshots and fit

- Baselines for every board at each tier, the book reader, each hint rung and the bookshelf, at
  **667x375** (`phone-landscape`), **1180x820** (`ipad-landscape`) and **1440x900** (a new
  `desktop-1440` project added by RD17; the existing `desktop-chromium` stays at 1280x800).
- `npm run check:fit` gains the reading boards on its six phone sizes: no piece under 56 px, nothing off
  screen, no overlap between pieces and the sound source.

### 7.4 Content checks by people

- Picture naming (agreement of at least 0.9) before a picture is used in sound items.
- The listening gate for every sound clip (§6.3).
- A read-through of every book by the owner before it ships.

---

## 8. Build breakdown

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Sizes: **S** up to 1 day, **M** 2 to 4 days, **L** 1 to 2 weeks (the same scale as the voicepacks spec).
Each file has one owner where possible. Where a shared file is touched, the package lists it; such edits
are small and additive (a union member, a `case`, one registration line).

### 8.1 Slices

| Slice | Ships | Areas |
|---|---|---|
| R0 Foundations | shared seams, word bank, picture library start, test harness | none playable |
| R1 Hear it | Word Waterfall opens | Rhyme Rocks, Drum Ledge, Sound Pools, Box Bridge, Slide Rapids (Swap Spring stays charted) |
| R2 Letters to words | Alphabet Orchard opens | Letter Garden, Tile Workshop, Word Ladder; Swap Spring and Box Bridge's letters variant |
| R3 Words to stories | Storybook Town opens | Sight Word Stones, Picture Match Market, Act-It-Out Stage, Echo Library; Orchard's Vowel Switch and Digraph Docks |
| R4 Big words | the last area | Syllable Mill |

A land opens only when its guides are drawn (`placeGuide` needs a drawn guide) and its packs are rendered.
The art pipeline's queue for the reading natives (`scripts/sprites/queue_natives.sh`) should start with
Dash, Kip, Paddle, Sal and Ripple.

### 8.2 Work packages

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| RD1 | Shared types, answers and delegating cases | `core/reading.ts` (new); `core/types.ts` (variant, run, `ReadingActivity`); `content/schema.ts` (Zod members); `reading/dispatch.ts` (new); one delegating `case` per reading kind in `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `game/guides.ts` and `game/story.ts`; the `practice` member and the `Grade` fields in `player/answers.ts`; `player/caps.ts` (the `KindCaps` interface and the math entries) if the engine-core package has not added it | the engine-core answers package or science SC-01 (`player/answers.ts`); coordinate per §3.10 | `npm run typecheck` clean; every existing test green; no reading item in `CONTENT`; Zod and type stay equal (`_typeCheck`) | M |
| RD2 | Scene and interaction additions | `interaction/scene.ts` (kinds, `says`, `tags`, `order`, `value`, `acceptsTags`, `path`, the `tap` event); `interaction/snap.ts` (tag check); `interaction/path.ts` (new, tracing); tests | RD1 | Existing interaction and `Stage` tests green; new tests for drum taps, ordered slots, tag-accepting prop places and path progress | M |
| RD3 | Player hooks for reading | `player/cpa.ts` (`cpaHint` drives the concrete drop); `content/hintLibrary.ts` (`ResolvedHint.beats`, `pulse-entity`, `pulse-slot`); the reading parts of `player/ActivityPlayer.tsx` that science SC-02 does not cover (the sound source slot, the theme pack's concrete noun, playing hint beats, the practice-commit path in `player/useActivityMachine.ts`). Listen first, `castFor` and the per-land hint guide come from science SC-02; pieces that speak and `renderPiece` from science SC-07. | RD1, RD2; science SC-02 and SC-07; voicepacks VP5 (`compose`) | A practice commit celebrates and reports `evidence: false`; a `drop-to-concrete` tag forces the concrete tier on the retry; hint beats play in order and stop with `stopSpeaking`; with SC-02 landed, a reading item's `PROMPT_DONE` comes at the prompt's end or the first touch, never from a timer. Jungle and Reef e2e unchanged. | M |
| RD4 | Session and mastery hooks | `shell/session.ts` (`pGuess` from caps, retrieval keys for any kind, practice attempts, readiness filter hook, place-scoped pool for reading places); `mastery/dag.ts` (`subject` on `SkillNode`); `placement/placement.ts` (`gatewayOrder(subject, landId)`) | RD1; the world spec for general place scoping | Invariants 19 and 20; `compare_quantity` still gets 1/3; math sessions behave exactly as before (existing session tests green) | M |
| RD5 | Word bank and phonics core | `reading/phonemes.ts`, `graphemes.ts`, `wordBank.ts`, `scope.ts`, `rimes.ts`, `sightWords.ts` (+ the Dolch data file), `chains.ts`, `decodable.ts`, `tokens.ts`, `caps.ts`, `readiness.ts`, `README.md`; `content/wordBank.ts` (re-export) | RD1 | Invariants 1 to 4, 10, 15, 18; R1 word list (about 220 picture words) complete | L |
| RD6 | Picture-noun library and mouth cards | `pictures/catalog.ts`, `pictures/Picture.tsx`, `pictures/mouthCards.ts` + tests; new model files `scripts/blender/models/pic_*.py` and `mouth.py`; their outputs `public/sprites/pieces/pic_*/**` and manifests `game/piece-sprites/pic_*.json` (generated by the pipeline's `build.py`) | the piece pipeline's style kit and `build.py` (exists); RD5 for the word list | Invariant 6 for the slice's words; a contact sheet of every picture at 96 px reviewed by the owner; naming agreement recorded | L (per slice) |
| RD7 | Reading grading, diagnosis, hints, copy and themes | `reading/grade.ts`, `diagnose.ts`, `corrections.ts`, `hints.ts`, `copy.ts`, `labels.ts`, `themes.ts`, `records.ts` + tests | RD1, RD5 | Invariants 7 (label policy), 9, 11, 13, 14 for every kind; corrections table (§4.8) complete | L |
| RD8 | Board kit: cards and bins | `scenes/reading/pickScene.ts`, `sortScene.ts`; `manipulatives/reading/PictureChoice.tsx`, `SortBins.tsx`, `ReadingPiece.tsx`, `SoundSource.tsx` + tests | RD2, RD3, RD7 | Invariant 8 for rhyme_pair, sound_sort, decode_match, sight_word find, syllable match; keyboard and touch unit tests; reduced-motion test | M |
| RD9 | Board kit: boxes, tiles, ladders and swaps | `scenes/reading/boxScene.ts`, `tileScene.ts`, `ladderScene.ts`, `swapScene.ts`; `manipulatives/reading/SoundBoxes.tsx`, `TileBuilder.tsx`, `WordLadder.tsx`, `SoundSwap.tsx`, `VowelSwitch.tsx`, `DigraphMagnets.tsx` + tests | RD2, RD3, RD7 | Invariant 8 for each kind; a tile says its sound on pickup; removing a placed bubble returns it to the tray | L |
| RD10 | Board kit: beats, slides and letters | `scenes/reading/drumScene.ts`, `slideScene.ts`, `letterScene.ts`; `manipulatives/reading/SyllableDrums.tsx`, `SoundSlide.tsx`, `LetterGarden.tsx`, `TracePath.tsx` + tests | RD2, RD3, RD7 | Drum taps counted, never timed; slider stops play the three forms; tracing is practice only (`evidence: false`) | M |
| RD11 | Board kit: text | `reading/books.ts`, `reading/sentences.ts`; `scenes/reading/actScene.ts`, `sentenceScene.ts`, `splitScene.ts`; `manipulatives/reading/MiniBook.tsx`, `ActItOut.tsx`, `SentenceBuilder.tsx`, `SyllableSplitter.tsx` + tests | RD2, RD3, RD7; voicepacks word timings | The underline follows media position (fake media clock in tests); pages never auto-turn; `setup` grading equivalence; the sentence is one tab stop | L |
| RD12 | Reading audio checks | `scripts/reading/stop_check.py`, `word_check.py`, `stretch.json`, `README.md` | RD5; voicepacks VP11 | The stop check flags a planted schwa and passes a clean stop on fixture WAVs; run on the GPU machine for each slice | M |
| RD13 | Open Word Waterfall (R1) | `reading/generators/waterfall.ts` + test; the waterfall entry in `story/lands.ts` (status, live places); the waterfall nodes in `mastery/dag.ts`; the reading registrations in `shell/App.tsx`; `e2e/reading-waterfall.spec.ts` | RD3 to RD10, RD12; voicepacks VP11 and the land pack render; Dash, Kip, Paddle, Sal and Ripple drawn; rewards entries from the rewards spec | §7.2 for the five areas; axe 0; fit gate; screenshots at the three sizes; listening gate passed; owner plays it | M |
| RD14 | Open Alphabet Orchard (R2) | `reading/generators/orchard.ts` + test; the orchard entry in `story/lands.ts`; its nodes in `mastery/dag.ts`; Swap Spring live; `e2e/reading-orchard.spec.ts` | RD13; Bea, Nutmeg, Inchy and Nell drawn | as RD13 for Letter Garden, Tile Workshop, Word Ladder and Swap Spring; letter sets 1 to 6 playable | M |
| RD15 | Open Storybook Town (R3) and the book set | `reading/generators/town.ts` + test; `reading/books/*.ts` (36 books); the town entry and Vowel Switch and Digraph Docks in `story/lands.ts`; their nodes in `mastery/dag.ts`; `e2e/reading-town.spec.ts` | RD11, RD14; Penny, Roxie, Ollie, Mimi, Hazel and Dabble drawn | as RD13; every book passes decodability; the owner has read every book | L |
| RD16 | Syllable Mill (R4) | `reading/generators/mill.ts` + test; Syllable Mill live in `story/lands.ts`; its node in `mastery/dag.ts`; e2e additions | RD15; Millie drawn | as RD13; letter sets 11 and 12 | M |
| RD17 | Reading e2e harness and baselines | `e2e/reading.helpers.ts` (audio, mic and network spies, fixture packs), the `desktop-1440` project in `playwright.config.ts`, the reading boards in the fit check script | RD8 (first board) | The helpers run green on a fixture board in every project | M |
| RD18 | Godot non-parity guard | the `godot:data` exporter's subject filter and its drift test | RD4 | Godot export contains no `reading.*` skill; GUT parity unchanged | S |
| RD19 | (Not scheduled) "Say it, hear it" | `reading/echo/**`, one grown-up setting | an owner decision (Q7) | never stores, never analyses, never sends; off by default; e2e spy proves no use while off | S to M |

### 8.3 Order

- **Wave 1 (parallel):** RD1, RD5, RD6 (the art is the longest pole, so start it first), RD17.
- **Wave 2:** RD2, RD3, RD4, RD7, RD12.
- **Wave 3:** RD8, RD9 (boxes first), RD10, then RD13 (Word Waterfall).
- **Wave 4:** the rest of RD9, then RD14 (Alphabet Orchard).
- **Wave 5:** RD11, then RD15 (Storybook Town).
- **Wave 6:** RD16, RD18.

Files shared between land packages (`story/lands.ts`, `mastery/dag.ts`, `shell/App.tsx`) take one
self-contained block per land, so the packages rebase without conflict.

---

## 9. Risks and open questions

### 9.1 Risks

| # | Risk | Handling |
|---|---|---|
| 1 | Chatterbox may not make clean stop consonants. A stop with a trailing vowel teaches "buh". | The automatic stop check, the listening gate and a grown-up recording as fallback (§6.3, voicepacks §2.7). Reading items are not served until their tokens pass. |
| 2 | A picture is named differently by the child (kitten for cat), which breaks a rhyme or sound task. | Naming agreement of at least 0.9; every card named aloud as it appears; the pictorial tier shows the word's letters. |
| 3 | The guides are not drawn yet, so a land cannot host. | Lands open in the order their guides are drawn (§8.1). The reading natives go to the front of the art queue. |
| 4 | Pick items can be guessed. | `pGuess` from the answer space; at least one low-guess variant per skill (invariant 10); range evidence still needs four distinct items. |
| 5 | Accessible names give the answer away in decoding items. | The label policy and invariant 7. |
| 6 | Content volume: about 800 words, 550 pictures, 36 books, about 2,400 clips. | Spread over four slices; generated from the word bank wherever possible; books composed from library pictures. |
| 7 | Accent and dialect: some children merge pin and pen, or cot and caught. | General American Sound Voice; `dialect` tags keep those words out of vowel contrasts. |
| 8 | Without speech, fluency cannot be measured. | Echo Library is practice; the report says "practice, not a fluency score" (§1.4). |
| 9 | The shared seams collide with the math and science specs. | §3.10: one owner per seam; the first spec to land defines the generic members. |
| 10 | Licences: Dolch, the print font, the aligner model, any picture model. | Dolch status checked (Q4); Andika is OFL (to confirm); the aligner is MIT per voicepacks; pictures are our own Blender models or CC0 only. |
| 11 | Phone memory and storage with pictures added to voices. | Pictures per land, about 4 MB per land at phone sizes; voicepacks' memory budget. |
| 12 | Children who are deaf or hard of hearing cannot do most phonological tasks. | Captions, mouth cards and keyword pictures as partial support, and an honest note in the grown-up area. |

### 9.2 Open questions for Tyler

Each has a default. If nobody decides, the default ships.

| # | Question | Default |
|---|---|---|
| Q1 | Who says the target sounds and words? | The Sound Voice (voicepacks Q7: the clearest of five LibriTTS-R candidates you listen to), shown as each land's sound source. Animals say everything around it. |
| Q2 | Which accent? | General American, avoiding vowel pairs that merge in common accents. |
| Q3 | Phonics order | The continuous-first letter sets in §4.3, starting m, s, a, t. |
| Q4 | High-frequency list | Dolch (1936 and 1948), after confirming it is out of copyright. If it is not, a list built from public word-frequency data. |
| Q5 | Print font for reading | Andika (Open Font Licence, made for beginning readers) for words and letters the child reads; Atkinson Hyperlegible stays for everything else. |
| Q6 | Lowercase or capitals first? | Lowercase first; capitals paired in Letter Garden. |
| Q7 | Microphone | None. No speech recognition ever. "Say it, hear it" (hear your own voice back, nothing stored or analysed) is not built unless you ask for it, and then only behind a grown-up switch that is off by default. |
| Q8 | Hints in reading lands from the area's own guide instead of Newton? | Yes. |
| Q9 | Move Slide Rapids (blending) into the first reading slice? | Yes: blending is core, and Box Bridge's skill depends on it. |
| Q10 | Books: how many, and who writes them? | 36 short books written as data, starring the reading lands' animals, checked by the decodability test; you read each before it ships. |
| Q11 | Is letter tracing graded? | No: practice only, so it never blocks a child who cannot trace. |
| Q12 | Comprehension and vocabulary (listening to stories, information books such as one about the Moon) | Not in this engine's slices. The mini-book and act-it-out kit can carry them later, in any land, when a comprehension strand is designed. |
| Q13 | Picture naming checks with children | Adult raters plus an informal check with your family; nothing is collected beyond a sheet you keep. |
| Q14 | Download pictures per land, or ship them all? | Per land on the web; all inside the native apps (like the voices). |

---

## 10. Sources

Checked this session unless marked otherwise.

- National Reading Panel findings: https://www.nichd.nih.gov/publications/pubs/nrp/findings (not reachable from this session's network); summary used: https://www.readingrockets.org/topics/phonological-and-phonemic-awareness/articles/phonemic-awareness-instruction
- IES practice guide (Foorman et al., 2016): https://ies.ed.gov/ncee/wwc/PracticeGuide/21
- Ehri's phases: https://ufli.education.ufl.edu/wp-content/uploads/2022/01/EhriPhases.pdf; Ehri (2014): https://library.ecu.edu/wp-content/pv-uploads/sites/257/2019/07/ehri.pdf
- Elkonin boxes: https://www.readingrockets.org/classroom/classroom-strategies/elkonin-boxes
- Continuous sounds and connected phonation: https://improvingliteracy.org/wp-content/uploads/2025/07/ncil-how-to-use-systematic-phonics-instruction-in-your-classroom.pdf; https://www.readingrockets.org/resources/resource-library/connected-phonation-more-effective-segmented-phonation-teaching
- Decodable text: https://www.edweek.org/teaching-learning/decodable-books-boring-useful-or-both/2020/03; https://www.readingrockets.org/classroom/choosing-and-using-texts/decodable-books
- Takacs, Swart and Bus (2015): https://pmc.ncbi.nlm.nih.gov/articles/PMC4647204
- Learning trajectories (Clements and Sarama, 2004): https://link.springer.com/referenceworkentry/10.1007/978-3-030-15789-0_72
- Retrieval practice: https://www.psychologicalscience.org/observer/will-that-be-on-the-test (Roediger and Karpicke 2006 from memory)
- Spacing (Cepeda et al., 2008): https://scholarcommons.usf.edu/psy_facpub/1766
- Rewards and intrinsic motivation (Deci, Koestner and Ryan, 1999): https://pubmed.ncbi.nlm.nih.gov/10589297/
- Self-determination theory (Ryan and Deci, 2000): from memory, not re-checked
- Children's speech recognition: Kid-Whisper, https://arxiv.org/abs/2309.07927v3; screening review with Whisper error rates on child corpora, https://arxiv.org/pdf/2410.11865
- COPPA 2025 amendments: https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule; FTC audio recordings policy (2017): https://ftc.gov/system/files/documents/public_statements/1266473/coppa_policy_statement_audiorecordings.pdf
- On-device recognition: https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally; https://caniuse.com/mdn-api_speechrecognition_processlocally
- Dolch list history: https://www.wikipedia.org/wiki/Dolch_word_list (copyright status not confirmed)
- Apps: Khan Academy Kids https://www.khanacademy.org/kids/ela and https://khankids.zendesk.com/hc/en-us/articles/4914881968283-Our-Accessibility-Statement; Duolingo ABC https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568; Teach Your Monster to Read https://teachyourmonster.org/teachers-area/how-is-it-educational; GraphoGame Rime trial https://www.frontiersin.org/articles/10.3389/feduc.2020.00132; Endless Reader review https://www.commonsensemedia.org/app-reviews/endless-reader; Reading Eggs https://readingeggs.com/about/research; DreamBox https://www.businesswire.com/news/home/20210719005142/en/DreamBox-Learning-Enters-ELA-Market-with-Acquisitions-of-Reading-Plus-and-Squiggle-Park; ST Math https://nautil.us/does-a-cartoon-penguin-make-math-education-great-again-236360; Toca Boca https://www.tocaboca.com/for-parents/toca-boca-world; Tinybop https://tinybop.com/apps; PBS KIDS https://www.pbs.org/parents/thrive/studying-the-link-between-literacy-and-childrens-media
- Repository sources: `docs/product/expansion-plan.md`, `docs/product/expansion-research.json` (reading features R01 to R16), `docs/product/world-design.md`, `docs/curriculum/architecture.md`, `docs/plans/specs/voicepacks.md`, `story/lands.ts`, `story/skills.ts`, and the code named in each section.
