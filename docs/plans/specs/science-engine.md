# The science game engine: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, *"...there needs to be a science game engine..."* (with, from the same request:
  zones that stay in their zones yet lead to other zones, and a reward system that makes children want to
  repeat activities to sharpen their knowledge).
- **Scope:** the three science lands and all 13 of their areas: Discovery Grove (life science), Tinker Canyon
  (physical science) and Rainy Wetlands (earth science). The inquiry loop, the simulations, sorting, the
  science journal, how science mastery is judged, and the build plan.
- **Out of scope:** the reading engine, the math-engine upgrade, the reward catalogue, the World's
  travel and invitation UI, and where outer space lives. Those are sibling specs. This spec names the seams
  it shares with them (§3.12) and does not design their side.
- **Reads with:** `CLAUDE.md`, `docs/product/expansion-plan.md` §6-§8 (the science strand and Wave C),
  `docs/product/expansion-research.json` key `4` (20 science kinds with NGSS links), `docs/product/world-design.md`
  §3 and §5, `story/lands.ts` (the 13 areas as data), `story/skills.ts` (the science skill nodes) and the sibling
  spec `docs/plans/specs/voicepacks.md` (where science lines are stored and loaded).

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the critique of the first draft and is **binding**: where it disagrees with a later section it
wins, and where it disagrees with the whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md`) the plan wins.
Shared names, owners and waves now come from the plan's contracts C1-C17 and §6. The SC packages in §8 keep their
scope, gates and sizes but run inside the plan's packages; the first playable science area is **Push Park** in Wave 1
(W1-SCI), then the rest of Wave C in W2 and D2 in W3.

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | Themed pieces have no way onto the screen | Stage gains `pieceArt(entity, tier)` and `snapArt(snap)` hooks that draw a Blender sprite by id through `game/pieceSprites.tsx` `pieceSprite(id, state)`; `game/art.tsx` is never edited. `science/themes.ts` `ArtRef`s are sprite ids. A test renders every science piece and bin through the hook. §3.6 item 5 now lists four Stage seams (overlay, onPieceVoice, pieceArt, snapArt). | W1-STAGE, W1-SCI |
| H2 | Bundle cannot absorb science; dispatch is static | `science/dispatch.ts` is a lazy registry: the family chunk registers its grader, diagnoser, story and theme when it loads, and the player grades only after the renderer chunk has loaded, so the entry never imports science. Content is per land (`content/lands/{canyon,grove,wetlands}.ts`); the session awaits the land chunk. Named budgets: science core ≤ 25 KB (not 45), each land ≤ 20 KB, each family board ≤ 16 KB. | W1-CORE, W1-CONTENT, W1-QA |
| H3 | Every science guide is undrawn; the screen falls back to a Jungle animal and Newton | `guideForPlace(activity)` returns the place's `CastId` with a drawn flag; `GuideCorner` and `ActivityPlayer` render the name-tag `HostFace` on the play screen when undrawn and speak in the cast's voice; hints, calm-down and the mastery flight are the place's guide (plan Q1). Test: no Jungle `AnimalId` on a science screen. A science area releases only when its guide is drawn (plan D11). | W1-GUIDE |
| H4 | The stronger mastery rule can make a skill unmasterable; step and tier never reach the session | `CompletedItem` (plan C3) carries `step` and the shown `cpa`; `solved` is keyed by `(id, step)`. Build-failing invariant in `content/science/validate.ts`: every science skill's ladder holds items whose graded steps span at least 2 kinds and at least 2 transfer items, at tiers reachable both below and above 0.7. | W1-CORE, W1-PLAY, W1-SESSION, W1-SCI |
| H5 | CPA undefined for four families | Per family: **sort** objects on the board → picture cards → word-and-icon cards; **give** tokens → a picture checklist → a "what is missing?" icon chart; **match** objects → pictures → an icon table; **pattern** pieces → pictures → an icon strip. A test renders every (family × tier) pair. | W2-SCI |
| H6 | Lifecycle drops data; dead and abusable transitions | Plan C7: every phase carries `graded?`; `REPLAY` ("Watch again") never grades; `RUN` works from hinting; `HINT_REQUESTED` works in predicting, observing and explaining; `gradeAnswer(activity, answer, step)` takes the step; a wrong graded prediction shows its correction in the reveal-then-explain path; the tier is frozen for the item (the concrete demo replaces the mid-item fallback). The transition table and tests gain these rows. | W1-PLAY |
| H7 | Placement models have no enumerable domain | Models split into **control models** (push, ramp, sky, torch, pluck, heat, grow: small, fully enumerated in tests) and **placement models** (flow, erosion, shade build, carry: at most 12 cells and 3 tools per item, property-based sampling plus hand-picked cases, fixed pGuess 0.1). §3.5, §3.14 and §7.1 follow this split. | W1-SCI (rules), W2/W3-SCI |
| H8 | Package files overlap; dependencies point the wrong way; files unowned | Plan §6: the shared switch files, the dispatch stubs and the `RENDERER_LOADERS` placeholders belong to W1-CORE alone; dispatch is split by concern (grade, story, theme registries) and filled by the subject chunk; grading logic lands before tiers and evidence; the lines test runs after renderers exist. Previously unowned: `rewards/noVariableRatio.test.ts` (W1-REWARD), `e2e/privacy.spec.ts`, `lighthouserc.json`, the workbox config (W1-QA), `player/GuideCorner.tsx` (W1-PLAY), `parent/coplay.ts` (W2-REWARD), the journal button (W2-NAV), `scienceSkills()` and `observationCount()` (W1-SCI). | plan §6 |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | Stale against 14 math kinds; second sort and pattern engines | Rebased on the merged union. One shared answer shape (plan C2: `sequence {ids}`, `partition {bins, counts}`). Science sorts extend the existing `manipulatives/SortBins.tsx` with science themes and the test bench; science patterns extend `PatternStrip.tsx`. No `manipulatives/science/SortBins.tsx` or `PatternCopy.tsx`. |
| M2 | Space conflicts; only three lands allowed | Land and place unions are derived from `story/lands` subjects; models and asks are a registry new files can add to. Wonder places follow plan C15. Sun & Moon Hill becomes Clean Pond Hill (plan Q3), so SC-09c drops the sky variants and `science.space.sky_patterns` and `daylight` move to Starlit Space. **K-ESS3-3 lives at Clean Pond Hill, not Washaway Banks** (this spec's former Q13 default is withdrawn: one home per skill, and the zones spec's place gives it a full area). K-2-ETS1 is taught at Rocket Yard. §4.4 coverage is updated. |
| M3 | Voice-first gaps; outcome speech cut off | Every control has its own icon and shape and says its label on focus (I'm ready: an ear; Let's find out: a play arrow; I found out: a light bulb; Watch again: a circle arrow; Done: a check). After the second distinct run the guide says "What did you find out? Tap the light bulb." `RUN_DONE` waits for the outcome line; the before-and-after still and caption stay until the next run. An e2e plays a full loop by spoken cues and icons only. |
| M4 | Give items can be gamed | Any token may be dropped; the item is graded on Done, and the correction follows. A test: a give item reached by trying tokens is not first-try correct. |
| M5 | Standards covered by tasks that do not match | Added: Drum Hollow `sci_run:signal.design` (choose drum or lantern for far or at night, then test, 1-PS4-4); Family Nest `sci_run:mimic.tool` (choose a tool shape for a job like an animal part, then test, 1-LS1-1); a rope pull at Push Park; `count_kinds` compares two habitats (2-LS4-1); K-ESS3-2 framed as "get ready for the storm"; a child recipient in Needs Garden (K-LS1-1 "including humans"). `seeds_pollen` (2-LS2-2) uses "build a carrier" with two designs. The CVS claim in §2.1 is reworded to "one variable changed, others held". Anything not done is marked "partly covered" in §4.4. |
| M6 | Two outcomes teach things that are untrue | Seed Trail starts from seedlings: sprouting depends on water and warmth, growing on water and light. Warm Ledge's egg is replaced by an egg in a solar cooker box (to be source-checked in SC-16). Both are in the fact register. |
| M7 | CPA policy contradicts review claims; shared ids | Science tier policy: review picks a pictorial-predict or transfer view explicitly; derived views have their own ids (`${id}@pictorial`, `${id}@abstract`) for Elo, `solved`, `recent` and the journal. §3.14 and §9.1 now describe the policy, not a ratio. |
| M8 | Sprite caching in the wrong file | Plan D13: runtime caching per land in `scripts/narration/workbox.ts` (W1-QA owns it and its test), outside the precache; "Ready for offline" fetches all; an offline e2e opens a science land never visited after that button. |
| M9 | Seams other specs expect | W1-PLAY lands `beat`/`CONSEQUENCE_DONE` and `preludeFor(activity)`; the Stage `overlay` is the shared layer math uses; the place filter is W1-SESSION's `scopePool`, not SC-10's; the `observations` store is in W1-DATA's single v4 step. |
| M10 | Phone layout not shown to fit; dark pieces | §3.15 gains a per-phase layout table at 667x375 (prompt bubble 64 px, cards 3 × 56 px, tray 56 px, Go 64 px; Watch again, I found out and hint share one 56 px row; journal and sound in the top bar), each phase a `check:fit` target. Unlit pieces are named "something in the dark" until the lantern reaches them, then announced in the live region. |
| M11 | No new science areas, no wonder path, no real-world link | The wonder path is plan C15 (and Starlit Space's Planet Parade). Each science area gets a co-play card; the Wetlands gets a Weather Diary (enum taps only, on device). More science areas come as whole lands through the plan's new-land checklist, next Ocean Deep (plan Q10). **Disagreement:** the critique suggested science runs inside the Coral Reef and the Jungle; this spec declines, because each land keeps one subject (zones rule Z2: a land's pieces, voices and story stay whole), and ocean life gets its own land instead. |

### Low issues

`recordObservation(entry, now)` takes the clock; `SimPlayback` uses requestAnimationFrame timestamps only, and the
lint names that exception. Journal entries are never deleted; after 30 per place, older ones are summarised per
variant (plan Q19), and the stamp is a static mark, not a flight. No haptics (plan Q16). Curiosity bridges point only
to live places of open lands (tested), and compare variants need 2 distinct settings before "I found out!", with
praise built from the runs that happened. A manual smoke test on a budget Android phone and an iPad with recorded
frame times gates the torch, erosion and grow playbacks.

---

## 0. In one paragraph

A science item is not a question with a right answer. It is a small investigation: the area's guide
**wonders** aloud, the child **predicts** (optional, never graded on the first go), **tries** something on a
board that reacts (push a cart, aim a lantern, water a pot, place rocks on a riverbank), **observes** the
result, which is played back and spoken, and **explains** it by choosing a picture card that says why.
Every outcome comes from a tiny, pure lookup table (`scenes/sim/`), not a physics engine, so a result always
replays the same, NGSS limits are built in, grading is exact and the board runs on a cheap phone. The
existing `game/physics` world animates the result for show only. Each item grades **exactly one step**, so
BKT, Elo, spaced review and the hint ladder work unchanged. A science skill counts as mastered only when the
child has shown it in **two kinds of evidence** (for example a planned test that worked and a prediction about
a new picture) and on **one transfer item** with objects they have not seen. Each try writes a picture
record into an on-device **science journal**. Six renderer families (run, sort, give, match, read a chart,
copy a pattern) cover all 20 science kinds. The families reuse the accessible `Stage`, where every piece is a
real button. Everything is themed to its place: ore carts in the canyon, dewdrops in the grove, raindrops
in the wetlands.

---

## 1. Goal and the child's experience

### 1.1 Goal

1. Children aged 5 to 7 *do* science: they change one thing, watch what happens, and say why. They
   never just tap the answer to a fact.
2. The engine covers every K-2 NGSS performance expectation the 13 areas claim (§4.4), with each
   expectation's assessment boundary enforced in code.
3. A child who has mastered a science skill can predict a new case and explain it. Remembering one
   board does not count.
4. Repeating an area is worth it: each repeat is a new investigation (new objects, new settings, a
   harder tier), spaced review brings concepts back as predictions, and the journal fills with real
   observations. No timers, streaks, currency or random rewards.
5. It runs on a two-year-old budget Android phone, an iPad, an installed desktop PWA and the
   Capacitor apps, from the same code. Every piece is a button, every result is spoken and captioned, and
   reduced motion is respected.

### 1.2 One session, minute by minute

A six-year-old opens the app on a phone held sideways. Times are typical. Nothing waits on a clock, and the
child can stop at any point.

| Time | What the child sees | What the child hears | What the child does |
|---|---|---|---|
| 0:00 | The World map. Tinker Canyon's tile shows red rock, Bruno's face and one empty ring per area (not started yet). | Nothing until a tap. | Taps Tinker Canyon. |
| 0:05 | A 300 ms wash in canyon orange (none under reduced motion), then the land page: the painted canyon, Bruno on his flat rock, five area cards. | Bruno (cartoon bighorn voice): "Welcome to Tinker Canyon! Here we test how things work." | Taps the Push Park card. |
| 0:15 | The play screen stands on the canyon painting. Left column: Bruno in his corner with a speech bubble. Right: the board, a rail track running right, a copper ore cart at the start, two cactus markers, and a copper flag far along. Under the bubble: a large **I'm ready** button. | Bruno: "Baa-bump! I wonder... what makes a cart roll farther?" (the **wonder**) | Taps the cart. It wiggles. Bruno says "A copper ore cart." The cart name is also its button name for a screen reader. |
| 0:25 | Three big picture cards replace the bubble text: a cart that barely moves, a cart past one cactus, a cart past both. A smaller card: **Let's find out!** | Bruno: "Before we push: what will a big push do?" Each card speaks when tapped or focused. | Taps "past both cactuses". The card gets a thick dashed outline and a check shape (never colour alone). This is a **free prediction**: nothing is graded. |
| 0:35 | A control tray appears beside the board: three hand buttons (small, medium and big hands, labelled Gentle, Medium and Big), and a large copper lever labelled **Go**. | Bruno: "Pick a push, then pull the lever." | Taps Big, then Go. |
| 0:37 | Bruno butts the cart. It rolls along the rails, raises a dust puff and stops past the second cactus. Under reduced motion it appears at its stop at once, with a faint ghost at the start and an arrow between. | A soft rolling sound (from the mixer's effect bus, when sound is on). Bruno: "Whoosh! The big push sent the cart far, past two cactuses." Then: "Just like you thought!" | Watches. A **Watch again** button replays it. A small journal stamp flies to the journal button (a still under reduced motion). |
| 0:50 | The prediction cards are gone. The tray is still live. | Bruno: "Try a different push!" | Taps Gentle, then Go. The cart moves a little. Bruno: "A gentle push moved the cart a little way." |
| 1:05 | An **I found out!** button has appeared since the first run. | | Taps it. |
| 1:10 | Three reason cards: a big hand with a long arrow ("A bigger push makes it go farther"), a red cart ("The cart is red"), a cart with a smiling face ("Carts always go far"). | Each card speaks on tap or focus. Bruno: "Why did the cart go farther?" | Taps the first card, then **Done**. This is the graded step for this item (an **explain** item). |
| 1:15 | The celebration beat: the cart hops, small confetti (none in calm mode), a check mark beside the words. | Bruno: "You tried two pushes and compared them. That's how scientists find out!" (process praise) | Waits, or taps **Keep going** (keyboard users get no timer). |
| 1:30 | New item, same area: the flag is now between the cactuses. | Bruno: "Can you make the cart stop right at the flag?" | Taps Big, Go. The cart rolls past the flag. This item is a **goal** item: the first run counts. |
| 1:40 | The hint panel (first rung, **nudge**), with Bruno's face. | Bruno: "It went past the flag. What could you change?" | Taps Medium, Go. The cart stops at the flag. |
| 1:55 | Celebration (after a miss). | Bruno: "You changed the push and tested again until it worked!" | |
| 2:10 | A **pictorial** item: no cart to push. A still picture shows a gentle push on a heavy boulder, and three outcome cards. | Bruno: "Look at the picture. Where will the boulder stop?" | Picks the "a little way" card, then Done. The run plays as feedback whether the child was right or not. Here it was right. |
| 3:00 | A **transfer** item: a tumbleweed rolling left toward a cactus, and arrows to push left or right. | Bruno: "The tumbleweed is rolling toward the cactus! Which way should you push to send it back?" | Pushes right. Only the direction changes in this item, never the strength (the K-PS2-1 boundary). |
| 4:00 | After four or five items, an **abstract** item: a picture chart where each push type has a row of cart-length icons. | Bruno: "Which push made the cart go farthest?" | Picks Big. |
| 5:00 | The child taps the journal button (beside the sound button). The journal opens on Tinker Canyon, Push Park: "My tests". Four entries, each a small picture of the result with a play button. | Tapping an entry plays its sentence in Bruno's voice: "Big push: the cart went far." Entries where the child predicted show "I thought: far" and the result side by side, marked "just like I thought" or "a surprise!". | Taps two entries, then closes the journal. |
| 6:00 | A gentle card in the left column: Tucker the Woodpecker's face and a drum. | Bruno: "Tucker in Drum Hollow makes the rocks shake with sound! Want to visit?" (a curiosity bridge, §3.11) | Taps **Not now**. Nothing is lost. Or taps the card and goes. |

Most of the session above is the child trying, watching and choosing. The minutes add up to roughly six
items. Nothing counted down, and nothing scolded.

### 1.3 Two shorter vignettes

**Discovery Grove, Needs Garden (life science).** A droopy sunflower and a sleepy rabbit kit sit on
Dottie's flower stage. Dottie the Ladybug: "Tip, tap! The garden looks tired. What does each one need?" The
tray holds dewdrop water, a sunbeam, a seed packet, a lettuce leaf and a leaf hut. The child drags the
sunbeam and water onto the sunflower. It perks up in three still stages (a cross-fade under reduced
motion). They try the seed packet on the sunflower too, and it slides back with "Plants make their own
food; they don't eat seeds." That correction is tagged `needs.plants-eat-food`. Then they give the rabbit water,
the leaf and the hut. Nothing ever dies. A thing that is missing a need droops and waits.

**Rainy Wetlands, Weather Tower (earth science).** Hattie the Heron shows tomorrow's forecast card: a rain
cloud and wind lines. "Frahnk! Rain and wind tomorrow. What should I wear on my walk?" The child dresses
Hattie with rain boots and a raincoat. An umbrella would also count, because any set that keeps her dry is
accepted. Then the child presses **Go outside**. Rain falls on the painting, and Hattie stays dry and does a
happy splash. Later items tally a week of weather icons ("Were there more sunny days or rainy days?"). That is
counting, not a timed chart.

---

## 2. Research basis

Sources were checked with web search on 2026-11-29. The NGSS host pages (`nextgenscience.org`) and the
California CDE mirror (`www2.cde.ca.gov`) do **not** resolve from this session's network, so NGSS wording below
comes from search snippets of those pages or from the AMNH card deck cited in the code map. Every exact
NGSS sentence must be re-checked before narration copy is written (work package SC-16, open question Q12).

### 2.1 Learning science

| Source | What it found | What this engine does with it |
|---|---|---|
| White & Gunstone (1992), *Probing Understanding*, Falmer; the Predict-Observe-Explain (POE) method ([NZCER summary](https://arbs.nzcer.org.nz/node/7187); [TU Delft](https://interactivetextbooks.tudelft.nl/showthephysics/Pedagogy/PoE.html)) | Learners predict and give a reason, observe, then reconcile. Predicting first makes observation closer. Works best with demonstrations whose results are immediate and visible. | The core loop: wonder, predict, try, observe, explain (§3.3). Every simulation resolves in under 3 seconds, so the result is immediate. |
| Weisberg, Hirsh-Pasek & Golinkoff (2013), "Guided play: Where curricular goals meet a playful pedagogy", *Mind, Brain, and Education* 7(2); Weisberg et al. (2016), "Guided Play: Principles and Practices", *Current Directions in Psychological Science* ([PDF](https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Guided%20Play%202016.pdf)) | Guided play keeps child autonomy and exploration, inside an environment an adult designed around a learning goal. It sits between free play and direct instruction. | The board is free to poke and test (autonomy). The guide's question, the pieces on offer and the hint ladder are the designed goal. |
| Bonawitz, Shafto, Gweon, Goodman, Spelke & Schulz (2011), "The double-edged sword of pedagogy", *Cognition* 120(3) ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3369499)) | After a teacher demonstrated one function of a toy, preschoolers explored narrowly and found less. | **Demonstration rule:** the guide's first-item demo (`demonstrating`) shows *how to work a control*, never *what happens*. Results are never shown before the child tries. |
| Klahr & Nigam (2004), "The equivalence of learning paths in early science instruction", *Psychological Science* 15 ([PDF](https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/KlahrNigam.PsychSci.pdf)); Chen & Klahr (1999), "All other things being equal", *Child Development* 70(5) ([PDF](https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/chen-klahr.pdf)) | Explicit instruction in the control-of-variables strategy (CVS) beat pure discovery for 7 to 10 year olds, and it transferred to new experiments months later. | Fair-test items (Seed Trail, Push Park) teach "change only one thing" explicitly on the **strategy** hint rung and with a worked example. Discovery alone is not trusted for CVS. Transfer items test CVS on new materials. |
| Legare (2012), "Exploring explanation", *Child Development* 83(1); Legare, Gelman & Wellman (2010) ([catalog](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_964268201)) | A surprising outcome triggers children's explanations, and the explanation they give predicts how they explore next. | A prediction that does not match is framed as **"It surprised us! Let's find out why"** and always leads to the explain step. Each area authors some discrepant events on purpose (a glowworm seen without the lantern, a heavy boulder barely moving). |
| Rittle-Johnson (2006), "Promoting transfer: Effects of self-explanation and direct instruction", *Child Development* 77(1) ([PDF](https://cdn.vanderbilt.edu/vu-sub/wp-content/uploads/sites/280/2023/08/04183033/ATME_Rittle-Johnson_2006.pdf)) | Self-explanation is studied as a route to transfer (this search confirmed the aims, not the effect sizes). | The explain step is a light self-explanation that a pre-reader can do: choose the reason card. |
| Vosniadou & Brewer (1994), "Mental models of the day/night cycle", *Cognitive Science* 18(1) ([PDF](https://indico.unina.it/event/73/contributions/1042/attachments/359/646/1994_-_Mental_Models_of_the_Day_Night_Cycle.pdf)) | Young children explain the sun's disappearance with initial models built from everyday observation (it goes behind the hills, clouds cover it). | Sun & Moon Hill teaches the **pattern** (1-ESS1-1), never the cause (Earth's spin is Grade 5). Distractor cards are these initial models, so a pick of one tags the misconception. |
| Teacher-facing summaries of plant misconceptions citing Barman et al. (2006) and Roth (1984) ([OSU Beyond Penguins](https://beyondpenguins.ehe.osu.edu/?p=2290); [NSTA](https://www.nsta.org/blog/summer-eating-and-learning-about-needs-seeds)) | Children often think plants eat food from the soil, or need milk the way they do. (These are secondary sources; the primary studies still need checking.) | Needs Garden offers food tokens to plants as a distractor (`needs.plants-eat-food`). K-LS1-1's own example is that animals need food and plants do not. |
| Ryan & Deci (2000), "Self-determination theory and the facilitation of intrinsic motivation", *American Psychologist* 55(1) ([PubMed](https://pubmed.ncbi.nlm.nih.gov/11392867/)) | Autonomy, competence and relatedness underlie self-motivation. | Autonomy: free testing, choosing what to test, own-rule sorting. Competence: the 80% success band and visible, honest results. Relatedness: each land's own animals, and the journal a grown-up can share. |
| Deci, Koestner & Ryan (1999), meta-analysis of 128 studies, *Psychological Bulletin* 125(6) ([PubMed](https://pubmed.ncbi.nlm.nih.gov/10589297/)) | Tangible rewards tied to engagement, completion or performance reduced free-choice intrinsic motivation (d = -0.40, -0.36, -0.28). | No reward per run, per prediction or per journal entry. The result *is* the reward. The journal is a record, never a currency. Rewards follow the reward spec's mastery-only rules. |
| Roediger & Karpicke (2006), "Test-enhanced learning", *Psychological Science* 17(3) ([PDF](https://psychology.ecu.edu/wp-content/pv-uploads/sites/216/2019/03/Roediger-Karpicke-2006.pdf)); Cepeda, Pashler, Vul, Wixted & Rohrer (2006), *Psychological Bulletin* 132(3) ([PubMed](https://pubmed.ncbi.nlm.nih.gov/16719566/)) | Retrieval beats restudy on delayed tests. Spaced practice beats massed practice. | Science review items are **retrieval of the model**: a prediction about a new picture, or a transfer item. Re-running the same board is not review. They are spaced by `mastery/retention.ts`. |
| Klentschy (2008), *Using Science Notebooks in Elementary Classrooms*, NSTA Press; *Science Notebook Essentials* ([PDF](https://www.indps.k12.wi.us/cms_files/resources/Science%20Notebook%20Essentials%20by%20Klentschy.pdf)) | Drawing and recording observations helps children see what is there (citing Harlen 2001). Practitioner evidence, not outcome trials. | The on-device science journal records what the child tried and saw, as pictures plus a spoken sentence (§3.9). |
| W3C, WCAG 2.2 SC 2.5.8 Target Size (Minimum) ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)) and SC 2.3.3 Animation from Interactions ([W3C](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions)) | The minimum target is 24×24 CSS px. Motion triggered by interaction should be possible to turn off. | Wonderlings already uses 56 px. Every playback has an end-state version for reduced motion (§5.1). |

### 2.2 NGSS boundaries the graders enforce

| Expectation | Boundary as found | Confirmed how | Enforced by |
|---|---|---|---|
| K-PS2-1 pushes and pulls | "Limited to different relative strengths or different directions, but not both at the same time"; no non-contact pushes or pulls such as magnets | Search snippet of the CA CDE copy of NGSS | `validate.ts`: a push item varies exactly one of strength or direction. No magnet pieces exist. |
| K-PS3-1 sunlight warms surfaces | Relative measures only, such as warmer or cooler | Search snippets of the NGSS page and the CDE copy | Warmth is a rank (`warmer`, `cooler`). A lint fails the build on any numeral before "°" or on the word "degrees" in science copy. |
| 2-LS2-1 plants need sunlight and water | One variable at a time | Search snippets of the CDE copy and the South Dakota framework | `oneVariable.ts` checks every fair-test item and every fair-test answer. |
| 1-ESS1-1 sun, moon and stars | Star patterns limited to stars seen at night, not during the day | AMNH card deck and CDE (code map) | The sky model draws stars only at night stops and never names constellations. |
| 1-ESS1-2 daylight through the year | Relative amounts of daylight only, never hours | Code map, from the same sources | Daylight is a bar compared by length. The lint bans "hours" in sky copy. |
| K-PS2-2, 1-PS4-3, 1-LS3-1, 2-PS1-2, 2-LS4-1, 2-ESS1-1, 2-ESS2-2 | No friction as a mechanism; no speed of light; no metamorphosis or hybrids; quantitative tests limited to length; no required species names; no quantitative timescales; no quantitative map scale | From memory and `expansion-research.json`; **to verify** | One rule each in `validate.ts` (§7.1). |

### 2.3 What the leading apps do: adopt, adapt, avoid

The reading apps the brief lists (Duolingo ABC, Teach Your Monster to Read, Endless Reader, Reading Eggs) and
DreamBox have no science strand that bears on this engine. They are covered in the reading and math specs.

| Product | What it does (as found) | Call | Wonderlings version |
|---|---|---|---|
| Toca Lab: Elements (Toca Boca) ([Toca](https://tocaboca.com/for-parents/toca-lab-ios); [Cooney Center](https://joanganzcooneycenter.org/?p=10255)) | "Digital toys, not games": no rules or time limits, a series of small experiments with temperature, mixing and energy. A reviewer found the open-endedness thin on point of view ([148Apps](https://148apps.com/reviews/toca-lab-review)). | Adopt open play; avoid pointlessness | Free Tinker Benches (§3.10) are no-fail toys on the same simulations. Graded items add the guide's question, which supplies the point of view. |
| Plants by Tinybop ([Tinybop](https://tinybop.com/apps/plants); [Common Sense](https://www.commonsensemedia.org/app-reviews/plants-by-tinybop)) | Open-ended biomes. The child spins through days, nights, seasons and years to see life cycles, and a parent handbook has discussion questions. Light on text. | Adopt and adapt | Time is a control the child steps by hand (Seed Trail days, Sun & Moon Hill's 8 stops). Grown-ups get a play-together prompt per area (`parent/coplay.ts` seam). |
| PBS KIDS *Elinor Wonders Why* ([PBS](https://pbs.org/parents/shows/elinor); [Kidscreen](https://kidscreen.com/2020/09/08/bringing-science-to-the-kid-level-in-elinor-wonders-why)) | Observe, question, experiment. Browser games use binoculars and magnifiers to observe nature. | Adopt | The guide's catchphrase is a question ("What does it need to grow?"). Every area opens with a wonder line, and a magnifier test bench appears in sorting. |
| ST Math (MIND Research Institute) ([help](https://help.stmath.com/hc/en-us/articles/360025827294); [parent guide](https://info.mindresearch.org/hubfs/Landing%20Pages/Region%20Specific%20Landing%20Pages/ST_Math_Parent_Guide_En.pdf)) | Animated "informative feedback" shows the consequence of every answer, right or wrong. The animation cannot be skipped. Pause and replay exist. Independent evidence is mixed ([Nautilus](https://nautil.us/does-a-cartoon-penguin-make-math-education-great-again-236360)). | Adapt | Every committed prediction plays its real outcome. A tap skips it (forcing a child to watch conflicts with autonomy and calm mode), and **Watch again** is unlimited. |
| Khan Academy Kids ([App Store](https://apps.apple.com/app/khan-academy-kids-learning/id1378467217); [Khan blog](https://blog.khanacademy.org/?p=74)) | Free, no ads. Its science is mostly nonfiction books (National Geographic Young Explorer, Bellwether) about animals and nature. | Adapt | Each area's guide states one sourced true fact (already authored in `lands.ts`). Science is done, not just read. |
| Pet and plant apps that decay in real time (a Tamagotchi pattern) | Needs fall while the child is away, which drives return visits by guilt. | **Avoid** | Banned by the non-negotiables (story-bible §9: no pets that get hungry or sad). Plants droop only inside an item, and only until the child gives the need. Nothing changes between visits. |
| Physics puzzle games with 3-star ratings and fail screens | Score per level and replay for stars. | **Avoid** | No stars per item, no fail screen, no "level". A miss is "Hmm, it went past the flag." |

---

## 3. Architecture

### 3.1 Where science sits

```
 shell/session.ts ──picks──▶ Activity (sci_run | sci_sort | sci_give | sci_match | sci_read | sci_pattern)
        ▲                          │ place, skills, cpa, setup, inquiry plan
        │ submit({correct})        ▼
 player/useActivityMachine ◀─ player/lifecycle.ts (+ predicting, observing, explaining)
        │                          ▲ COMMIT / RUN / RUN_DONE / PREDICT / EXPLAIN_START
        ▼                          │
 player/registry ──▶ manipulatives/science/<Family>.tsx ──▶ InquiryFrame (wonder, cards, tray, Go, caption)
                                   │                         │
                                   ▼                         ▼
                     scenes/science/*Scene.ts         science/SimPlayback.tsx ──▶ game/physics (show only)
                       (Scene, deriveAnswer)                 ▲
                                   │                         │ playback cues
                                   ▼                         │
                         science/grade.ts ◀── scenes/sim/<model>.ts (pure outcome tables)
                                   │
                         Grade {correct, misconceptionTag, revealed}
```

**Subject-agnostic, shared with reading and math:** the new answer kinds (`pick`, `set`, `partition`, `pairs`,
`sequence`, `setup`), equivalence grading, the listen-first beat, the new lifecycle phases, pieces that speak,
guess rate from answer space, the stay-in-zone pool filter, the evidence-rule hook in `mastery/evidence.ts`, and
optional `Attempt` fields.

**Science-only:** the simulation models and their tables, NGSS boundary validators, the inquiry plan on each item,
the science families' renderers, the science journal, science themes and assets, and science copy.

**Unchanged:** BKT (`mastery/bkt.ts`), the success-band selector (`mastery/select.ts`), Elo (`mastery/calibration.ts`),
retention (`mastery/retention.ts`), the DSR fact scheduler (`mastery/facts.ts`), the attempts trace, the renderer
registry and `game/Stage.tsx`'s button-per-piece model.

### 3.2 Content model

Science setups are data only, in a new leaf file `core/science.ts`, so that `core/` still depends on nothing.

```ts
// core/science.ts (new): science item data. Types only.

/** The 20 science kinds of expansion-plan §6, plus S21 (dress for the weather, K-ESS3-2). */
export type ScienceKindId =
  | "S1" | "S2" | "S3" | "S4" | "S5" | "S6" | "S7" | "S8" | "S9" | "S10"
  | "S11" | "S12" | "S13" | "S14" | "S15" | "S16" | "S17" | "S18" | "S19" | "S20" | "S21";

/** The one step of an item that BKT reads. Every other step is play and is never graded. */
export type GradedStep = "goal" | "predict" | "explain" | "place" | "read" | "copy";

export type CardId = string;   // a row in content/science/cards.ts (picture + spoken words)
export type PieceId = string;  // a row in content/science/tables.ts (an object, creature or tool)
export type CellId = `${number},${number}`;

export interface InquiryPlan {
  kind: ScienceKindId;
  /** Catalogue key `${type}:${model}.${variant}`, e.g. "sci_run:push.strength". */
  variant: string;
  graded: GradedStep;                        // exactly one (schema invariant)
  wonder: string;                            // the guide's question, per variant (narration-enumerated)
  predict?: { mode: "free" | "graded"; cards: CardId[] }; // graded: the key is DERIVED from the sim
  explore?: boolean;                         // free test runs before the graded step (graded must be "explain")
  explain?: { cards: CardId[]; accepted: CardId[]; mode: "graded" | "reflect" };
  transfer?: boolean;                        // objects or context new to this skill: counts for the transfer rule
}

export type Strength = "gentle" | "medium" | "big";
export type Heading = "left" | "right";
export type SunTime = "morning" | "noon" | "afternoon";
export type SkyStop = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;  // dawn, morning, midday, afternoon, sunset, dusk, night, late night

/** A board that reacts: the child sets controls or places tools, presses Go and watches. */
export type RunSetup =
  | { model: "push"; object: PieceId; vary: "strength" | "direction"; start: number; flag?: number;
      held: { strength?: Strength; heading?: Heading } }             // the variable NOT varied is held
  | { model: "ramp"; object: PieceId; mat: number; maxBlocks: 3 | 4 | 5; bumperCells?: CellId[] }
  | { model: "shade"; mode: "compare" | "build"; sun: SunTime; surfaces: PieceId[];
      target?: CellId[]; tools?: PieceId[] }
  | { model: "torch"; hidden: { piece: PieceId; cell: CellId }[]; ask: "find_all" | "seen_now" }
  | { model: "beam"; objects: PieceId[]; ask: "through" | "shadow" }
  | { model: "pluck"; source: "string" | "drum"; ask: "make" | "stop" | "feel" }
  | { model: "heat"; substance: PieceId; ask: "result" | "undo" }
  | { model: "grow"; pots: { water: boolean; sun: boolean }[]; days: 3 | 4 | 5 | 6; ask: "watch" | "fair" | "which" }
  | { model: "carry"; carrier: PieceId; load: "pollen" | "seed"; from: CellId; plants: CellId[] }
  | { model: "sky"; ask: "sun_next" | "stars_when" | "moon_day"; at: SkyStop }
  | { model: "flow"; w: number; h: number; heights: number[]; tiles: PieceId[]; goal: "reach_bay" | "fill_pond" | "dam" }
  | { model: "erosion"; force: "rain" | "wind"; slope: number[]; budget: number; maxLoss: number };

export interface SortSetup {
  model: "habitat" | "material" | "beam_sort" | "change" | "water_state" | "fast_slow" | "needs_who" | "prepare";
  items: PieceId[];
  bins: string[];                  // bin ids: "pond" | "forest" | "desert", "can_go_back" | "cannot", ...
  rule: "fixed" | "own";           // own: any bins that are each all-alike by one listed property
  properties?: string[];           // for "own": "hardness" | "texture" | "flex"
}
export interface GiveSetup {
  model: "needs" | "dress" | "rebuild" | "find_water";
  to: PieceId[];                   // recipients (a sunflower and a rabbit kit; Hattie; a silhouette)
  offer: PieceId[];                // the tokens in the tray, distractors included
  forecast?: "sun" | "rain" | "wind" | "snow" | "storm";
}
export interface MatchSetup { model: "family" | "signal" | "parts"; left: PieceId[]; right: PieceId[] }
export interface ReadSetup {
  model: "tally" | "push_chart" | "growth_chart" | "daylight" | "test_results";
  rows: { label: CardId; marks: number }[];   // whole numbers only (K-ESS2-1)
  ask: CardId[];                               // answer cards
}
export interface PatternSetup { model: "drum" | "light"; beats: ("short" | "long")[] }  // 2 to 5 beats
```

`core/types.ts` gains six union variants, one per **renderer family**. Twenty kind-level variants would put
twenty cases into every exhaustive switch in shared files. With six, the detail lives in `science/`. Every shared
switch gets one case per family that calls `science/dispatch.ts`, which routes on `setup.model`:

```ts
// science/dispatch.ts (new): the single door from shared code into science.
export function gradeScience(a: ScienceActivity, step: GradedStep, answer: Answer): Grade;
export function diagnoseScience(a: ScienceActivity, answer: Answer): string | undefined;
export function producibleScienceTags(catalogueKey: string): readonly string[];
export function hintsForScience(a: ScienceActivity): HintLadder;
export function storyForScience(a: ScienceActivity, level: CpaLevel): Story;
export function praiseForScience(a: ScienceActivity, step: GradedStep, firstTry: boolean): string;
export function themeForScience(a: ScienceActivity): SciencePlaceTheme;
```

```ts
// core/types.ts (changed)
import type { RunSetup, SortSetup, GiveSetup, MatchSetup, ReadSetup, PatternSetup, InquiryPlan } from "./science";

export type Subject = "math" | "reading" | "science";

export type Activity =
  | /* the 7 math variants, unchanged */
  | (ActivityBase & { type: "sci_run"; setup: RunSetup; inquiry: InquiryPlan })
  | (ActivityBase & { type: "sci_sort"; setup: SortSetup; inquiry: InquiryPlan })
  | (ActivityBase & { type: "sci_give"; setup: GiveSetup; inquiry: InquiryPlan })
  | (ActivityBase & { type: "sci_match"; setup: MatchSetup; inquiry: InquiryPlan })
  | (ActivityBase & { type: "sci_read"; setup: ReadSetup; inquiry: InquiryPlan })
  | (ActivityBase & { type: "sci_pattern"; setup: PatternSetup; inquiry: InquiryPlan });

export interface Attempt {
  activityId: string; skills: SkillId[]; correct: boolean; predicted: number; ts: number;
  // Optional, enum-only, never free text (shared with the reward and reading specs):
  step?: "goal" | "predict" | "explain" | "place" | "read" | "copy" | "answer";
  cpa?: CpaLevel;
  hints?: number;          // hint rungs seen before the graded step was right
  tag?: string;            // the first misconception tag on the graded step
  kind?: string;           // catalogue key
}
```

**Schema invariants** (`content/schema.ts` Zod refinements plus `content/science/validate.ts`):

1. Every `sci_*` item has a `place` that is one of the 13 science areas, and its skills have that place as their home.
2. Exactly one graded step. `explore: true` requires `graded: "explain"`. A graded prediction requires
   `cpa !== "concrete"` and explain cards (a wrong prediction always leads to explaining the surprise).
   Concrete predictions are always free.
3. Every `CardId` and `PieceId` resolves in the tables, and every card has non-empty `say` and `caption`.
4. The accepted answers are not empty and are not all of the offered cards (at least one distractor).
5. The NGSS boundaries in §2.2 and §7.1.
6. No numerals with units of temperature or time anywhere in science copy.

### 3.3 The inquiry loop as a state machine

The lifecycle in `player/lifecycle.ts` stays pure and total. It gains three phases and four events. A math item
has no `inquiry` plan, and its transitions stay exactly as they are today (a test pins this).

```ts
// player/lifecycle.ts (changed)
export type ActivityPhase =
  | { name: "presenting" }                                         // WONDER: listen first
  | { name: "predicting"; missCount: number; graded: boolean }     // optional, untimed, skippable when free
  | { name: "awaitingAttempt"; missCount: number; runs: number }   // TRY
  | { name: "observing"; missCount: number; source: "run" | "reveal" } // OBSERVE: the outcome plays
  | { name: "explaining"; missCount: number; graded: boolean }     // EXPLAIN: reason cards
  | { name: "diagnosing"; misconceptionTag?: string; missCount: number } // unchanged, never produced
  | { name: "hinting"; step: HintStep; misconceptionTag?: string; missCount: number;
      back: "awaitingAttempt" | "explaining" }
  | { name: "celebrating"; grade: Grade; firstTry: boolean }
  | { name: "advancing"; grade: Grade; firstTry: boolean };

export type ActivityEvent =
  | { type: "PROMPT_DONE" }                 // math: on mount (unchanged); inquiry: wonder line ended, I'm ready, or a board touch
  | { type: "COMMIT"; grade: Grade }        // the graded step's answer
  | { type: "HINT_REQUESTED" } | { type: "BEAT_DONE" } | { type: "RETRY" }
  | { type: "PREDICT"; card: string | null } // a free prediction, or null for "Let's find out!"
  | { type: "RUN" }                         // Go pressed
  | { type: "RUN_DONE"; grade?: Grade }     // playback ended or skipped; carries the goal grade on goal items
  | { type: "EXPLAIN_START" };              // "I found out!"

/** What the reducer needs to know about an item's loop. Absent for math, which keeps today's machine. */
export interface LoopShape {
  graded: GradedStep;
  predict?: "free" | "graded";
  explain?: "graded" | "reflect";
  explore: boolean;
  run: boolean;                             // the family has a Go button (sci_run)
}
export function reduceActivity(phase: ActivityPhase, ev: ActivityEvent, loop?: LoopShape): ActivityPhase;
```

`Grade` gains `revealed?: true`, which is set when a graded prediction was committed and the outcome is now going to be
shown.

**Transition table** (inquiry items only; `m` is the miss count on the graded step):

| From | Event | Condition | To |
|---|---|---|---|
| presenting | PROMPT_DONE | `predict` present | predicting (graded per plan) |
| presenting | PROMPT_DONE | no `predict` | awaitingAttempt (runs 0) |
| predicting (free) | PREDICT card or null | | awaitingAttempt |
| predicting (graded) | COMMIT correct | | observing (source "reveal"); firstTry stays `m == 0` |
| predicting (graded) | COMMIT wrong | | observing (source "reveal", `m+1`); the item is now firstTry false and is **not retried** |
| awaitingAttempt | RUN | `run` | observing (source "run") |
| awaitingAttempt | COMMIT | non-run family | today's `commit()` (celebrating or hinting) |
| awaitingAttempt | EXPLAIN_START | `explore` and `runs >= 1` | explaining (graded) |
| awaitingAttempt | HINT_REQUESTED | | hinting (rung from `m`, back to awaitingAttempt) |
| observing (run) | RUN_DONE with grade | graded `goal`, correct | explaining (reflect) if `explain`, else celebrating(firstTry `m == 0`) |
| observing (run) | RUN_DONE with grade | graded `goal`, wrong | hinting (rung from `m+1`, back to awaitingAttempt) |
| observing (run) | RUN_DONE, no grade | `explore` | awaitingAttempt (runs + 1); no miss is counted |
| observing (reveal) | RUN_DONE | prediction was wrong | explaining (ungraded: the child explains the surprise) |
| observing (reveal) | RUN_DONE | prediction was right | explaining (reflect) if `explain` is present, else celebrating(firstTry `m == 0`) |
| explaining (graded) | COMMIT correct | | celebrating(firstTry `m == 0`) |
| explaining (graded) | COMMIT wrong | | hinting (rung from `m+1`, back to explaining) |
| explaining (ungraded) | COMMIT any | | celebrating(firstTry as already fixed) |
| hinting | RETRY | | the `back` phase, with `m` kept |
| hinting | COMMIT | | as from the `back` phase |
| observing | RUN | | observing (Watch again replays; no state change) |

**Hard invariants** (tested exhaustively, in the same style as `ladderStep`):

- The first miss never reaches the `worked` rung. The reveal after a graded prediction is not a hint rung. It is
  the observation the item exists for, and the graded step has already closed as a miss.
- Free predictions, explore runs and reflect explanations never change `m`, so they can never cost first-try
  credit.
- Every path ends in `celebrating`. No inquiry path dead-ends, and there is no "fail" phase.
- No transition depends on time. `observing` ends on `RUN_DONE`, which the playback sends when its animation
  finishes or when the child taps to skip. Under reduced motion the playback finishes on the next frame.

**Listen first.** `useActivityMachine` today dispatches `PROMPT_DONE` on mount. For an item with a plan (and, if the
reading spec agrees, for any item flagged `listenFirst`), it dispatches `PROMPT_DONE` when the wonder line finishes,
when the child taps **I'm ready**, or on the first touch of the board, whichever comes first. With audio off it
dispatches on mount, as today. There is no wait timer.

### 3.4 Answers and grading

New answer kinds go into a subject-agnostic file. `player/kernel.ts` re-exports the widened union.

```ts
// player/answers.ts (new; shared with the reading spec, which needs the same shapes)
export type Answer =
  | { kind: "count"; value: number } | { kind: "position"; value: number }        // math, unchanged
  | { kind: "choice"; value: "a" | "b" | "equal" } | { kind: "compose"; tens: number; ones: number }
  | { kind: "pick"; id: string }                                   // one card of N
  | { kind: "set"; to: Record<string, string[]> }                  // tokens given to each recipient
  | { kind: "partition"; bins: Record<string, string[]> }          // items per bin
  | { kind: "pairs"; pairs: [string, string][] }                   // left id to right id
  | { kind: "sequence"; ids: string[] }                            // beats, in order
  | { kind: "setup"; controls: Record<string, string>; placed: Record<string, string> }; // control values; tool to cell

/** Canonical forms, so equivalent answers compare equal (sorted ids, sorted bins, order-free pairs). */
export function canonical(a: Answer): string;

// player/kernel.ts (changed)
export interface Grade { correct: boolean; misconceptionTag?: string; revealed?: true; rule?: string }
// gradeAnswer: the six sci_* cases delegate to science/grade.ts → gradeScience(activity, step, answer).
```

Grading in `science/grade.ts` is equivalence against an **accepted set**, not one key:

| Family / step | Correct when |
|---|---|
| `sci_run` goal | the goal predicate holds on the **sim outcome** of the child's setup: `stop === flag`, `shaded ⊇ target`, `lostSoil <= maxLoss`, `river reaches bay` |
| `sci_run` predict | the picked card is in `acceptedFromSim(setup)`. The card table maps each outcome band to cards, so the answer key cannot drift from the simulation. |
| any explain | the picked card is in `explain.accepted` |
| `sci_sort` fixed | every item sits in the bin its tag names (several bins may be allowed per item: a duck in pond *or* forest) |
| `sci_sort` own | every item is placed, at least 2 bins are used, and every bin is all-alike on one of `properties`. `rule` names the property found, so praise can say "You sorted by bendy and stiff!" |
| `sci_give` | each recipient's tokens cover all of its needs and include no contra token (food for a plant). Alternatives count: umbrella **or** raincoat. |
| `sci_match` | every pair is in the allowed pair table (two allowed parents for some babies) |
| `sci_read` | the picked card is in the accepted set computed from `rows` (the largest row, the smaller one) |
| `sci_pattern` | the sequence equals the target beats |

`science/diagnose.ts` maps a wrong answer to one tag: the distractor card's own `misconception`, or a rule
(the push was smaller than needed: `push.smaller-goes-farther`; two things changed: `fairtest.changed-two`). It plugs
into `player/diagnose.ts` and `PRODUCIBLE_TAGS`, keyed by the catalogue key. The existing closure test then covers
science.

### 3.5 Simulations: a tiny deterministic model, not a physics engine

**Decision:** every outcome is a pure function over a small, finite, discrete setup. `game/physics` (the
fixed-step world already in the app) animates the outcome for show only. There is no Matter.js, Box2D, Rapier or
any other engine.

Why:

- **Deterministic and replayable.** The same setup gives the same result every time (expansion-plan Wave C
  acceptance 2). That is what makes a child's prediction testable and a hint honest.
- **NGSS boundaries become code.** A push has 3 strengths and 2 headings, and nothing else can vary.
- **Gradable and testable.** Each model's whole domain can be enumerated in a unit test.
- **Cheap.** An outcome costs microseconds. Playback reuses the one rAF loop and the sleeping world that `Stage`
  already runs.
- **Accessible by construction.** The words come from the outcome table, so the spoken and captioned result is
  the true result, even when nothing animates.

```ts
// scenes/sim/types.ts (new)
export interface SimModel<S, O> {
  id: RunSetup["model"];
  /** Every legal setup for an item, finite (the child's choices: notches, cells, toggles). */
  domain(setup: RunSetup): readonly S[];
  /** The outcome. Pure: no Math.random, no Date, no floats in O, no I/O. */
  outcome(s: S): O;
  /** The outcome's band, which keys the spoken sentence, the caption and the prediction cards. */
  band(o: O): string;
  /** Cosmetic cues for game/physics: what moves where, in whole steps. Ignored under reduced motion. */
  playback(s: S, o: O): PlaybackCue[];
}

export type PlaybackCue =
  | { at: number; cmd: "glide" | "hop" | "drop" | "fly"; body: string; to: { x: number; y: number } }
  | { at: number; cmd: "wiggle" | "shake" | "jump"; body: string; strength?: number }
  | { at: number; cmd: "swap"; body: string; state: string }    // plant stage, butter melted, soil gone
  | { at: number; cmd: "light"; cells: CellId[] }                 // lit cells (static mask; no per-frame recompute)
  | { at: number; cmd: "particles"; preset: "dust" | "rain" | "splash" | "petals"; count: number };
```

**Models and their tables** (each a file in `scenes/sim/`, each with a test that enumerates its domain):

| Model | Setup the child controls | Outcome | Physics used for show |
|---|---|---|---|
| `push` | strength {gentle, medium, big} **or** heading {left, right}; object fixed per item (light cart, heavy boulder) | stop cell, band little/some/far | `glide` along the rail, `wiggle` at stop, dust |
| `ramp` | block count 1-5; optional bumper cell | roll distance in cells, whether it reaches the mat, whether the bumper turned it | `fly` down the ramp, `glide` on, `wiggle` |
| `shade` | awning or umbrella placed on grid cells; sun time fixed per item | shaded cell set; warmth rank per surface (`warmer` in sun, `cooler` in shade) | static shadow polygons; the lizard `jump`s when its ledge is shaded |
| `torch` | lantern aim, 8 directions; lantern on or off | lit cells; seen = lit ∪ glows | static darkness mask cut by the cone |
| `beam` | object placed in the beam | through / some / blocks / bounces; shadow present | static beam and shadow shapes |
| `pluck` | pluck, hold to damp | vibrating iff plucked and not held; sound iff vibrating; sand jumps iff the drum is struck | `shake`, sand `jump` |
| `heat` | warm or cool | substance state from a finite-state machine (butter solid ⇄ melted; egg raw → cooked, one way) | `swap` with a cross-fade |
| `grow` | water on/off, sun on/off per pot; **Next day** button (days stepped by hand) | stage 0-3 per pot by day; grows iff water ∧ sun; droops otherwise, never dies | `swap` per day |
| `carry` | drag the pollen or seed onto the carrier, then route the carrier along cells | pollinated or planted cells | `hop` along the route |
| `sky` | 8 time-of-day stops (a notch control) | sun, moon and stars positions; stars only at night stops | `glide` along a fixed arc |
| `flow` | river, pond and dam tiles placed on a height grid | wet cells; whether water reaches the bay or pools behind a dam | `swap` cells to wet in order |
| `erosion` | rocks, roots and walls placed within a budget; rain or wind | soil lost in whole units | `swap` soil cells; rain particles (0 in calm or reduced motion) |

**Reduced motion and calm mode:** the world is created `instant`, so every body jumps to its end. The playback
then shows a **before and after**: a 30% opacity ghost at the start and a still arrow to the end. The caption and
voice are identical. `RUN_DONE` fires on the next frame.

**Performance budget** (gated in SC-15, §7.3):

- An outcome is computed in under 1 ms on the 4× throttled CI profile (in practice microseconds).
- Playback is capped at 2.5 s, with at most 12 moving bodies and 30 particles (0 in calm or reduced motion). It animates
  transform and opacity only, with no animated SVG filters. The darkness mask and shadows change only when the child
  moves something, never per frame.
- No long task over 50 ms during playback under a 4× CPU throttle on the phone-landscape project.
- Each board has at most 150 SVG nodes. Piece sprites are WebP, at most 256 px and 25 KB each.
- Science code loads lazily per family (`lazy()` renderers). The total for science code is at most 45 KB gzip, and
  each land's content at most 15 KB gzip, enforced by new entries in `scripts/check-bundle-budget.mjs`.

### 3.6 Interaction: controls, pieces and the test bench

The board stays `game/Stage.tsx`, with one SVG button per piece, 56 px hits, drag, tap-to-place and keyboard
pick-up, aim and drop. Science adds:

1. **The control tray** (`manipulatives/science/ControlTray.tsx`, DOM, beside the board). It holds the variables the
   child changes, as real controls:

   | Control | Semantics | Used by |
   |---|---|---|
   | Notches (2-8) | `role="radiogroup"`; each notch a `role="radio"` button ≥ 56 px with picture, word and voice; roving tabindex; arrow keys move | push strength, ramp blocks, sky stops |
   | Toggle | `<button aria-pressed>` with an icon that changes shape, not just colour | lantern on/off, water on/off, sun cover |
   | Aim rose | 8 direction buttons around the lantern, a radiogroup | lantern aim |
   | Next day | a button with a sun-and-moon icon; the day count is spoken ("Day 3") and shown as dots | grow |
   | Go | the largest button on the screen, themed (a copper lever, a watering can, a rain cloud) | every `sci_run` |
   | Watch again | replays the last outcome | every `sci_run` |

   The tray is outside the SVG, so `Stage.tsx` needs no new input code.

2. **Placed tools** (awnings, rocks, river tiles, bumpers) are ordinary Stage pieces snapping to grid cells. The
   runtime gains:
   - `EntityKind` additions `"token" | "card" | "tool"` (`interaction/scene.ts`);
   - an optional `SnapTarget.acceptsTags?: string[]` matched against `entity.data.tags` (a river tile can go on low
     ground, a seed only on soil);
   - an optional `Entity.say?: string`, the line the piece speaks when it is focused or tapped.

3. **The test bench.** In sorting areas (Materials Market, Glow Cave beam sort, Habitat Hills) the board has one extra
   snap, a stump-and-magnifier "test bench". Putting an object on it runs the property probe: squish, bend, the light
   test or a feel of the surface. The object reacts and the guide says its property: "Squish! The sponge is soft." The
   child then moves it to a bin. This keeps the "feel it" action a real button with a real drop, on every input, with
   no long-press.

4. **Pieces that speak.** `Stage` gains one prop, `onPieceVoice?(entity)`, called on focus and tap. The family renderer
   plays `entity.say` through the narration player. The same hook serves the reading spec.

5. **One overlay.** `Stage` gains `overlay?: ReactNode`: aria-hidden SVG drawn above the pieces and below the hint ring,
   where `SimPlayback` draws the moving outcome (carts, light cones, rain). It is the only other `Stage` change.

### 3.7 The six renderer families

| Family (`type`) | Renderer | Scene builder | Answer | Kinds |
|---|---|---|---|---|
| `sci_run` | `manipulatives/science/SimRun.tsx` | `scenes/science/runScene.ts` (one sub-builder per model) | `setup` (+ `pick` for predict and explain) | S1, S2, S3, S4, S5, S6 (test), S11, S14, S15, S18, S19, S20 |
| `sci_sort` | `SortBins.tsx` | `sortScene.ts` | `partition` | S6 (sort), S8, S11 (can it go back?), S13, S19 (solid or liquid), S20 (fast or slow), S12 (who needs it), S21 (prepare for a storm) |
| `sci_give` | `GiveTokens.tsx` | `giveScene.ts` | `set` | S12, S21 (dress), S10 (rebuild), S19 (find the water) |
| `sci_match` | `MatchPairs.tsx` | `matchScene.ts` | `pairs` | S16 (family, signal, parts) |
| `sci_read` | `ReadChart.tsx` | none (DOM table drawn as pictures) | `pick` | S17 tally, S18 daylight, abstract tier of S1/S2/S14/S20, S9 test results |
| `sci_pattern` | `PatternCopy.tsx` | `patternScene.ts` | `sequence` | S7 (drum, light) |

Each family is one `registerRenderer` line in `shell/App.tsx`. Every renderer is wrapped by `InquiryFrame.tsx`, which
draws, in order: the wonder bubble with **Hear it again**, the prediction cards, the tray and **Go**, the outcome
caption with an icon and the "just like you thought" or "a surprise" chip, the reason cards, and the journal stamp. On
short screens (`SHORT_SCREEN_QUERY`) the frame is the left column and the board takes the right at full height, the same
split the math play screen uses.

**Cards** (`ChoiceCards.tsx`) are a radiogroup of picture buttons, each at least 56 px tall. Tapping a card speaks it and
selects it. **Done** commits. A pre-reader can therefore hear every option before choosing, and a stray tap is never a
commitment.

### 3.8 CPA for science

The policy (`player/cpa.ts` `effectiveLevel`) is unchanged. Science defines what each tier draws, and a pure
`science/tiers.ts` derives the tier's view of any item from the same simulation:

| Tier | The child... | Graded step | How it is derived |
|---|---|---|---|
| Concrete | acts on the thing: pushes the cart, waters the pot, sorts real objects on a themed board | `goal`, `place`, or `explain` after free exploration | authored |
| Pictorial | predicts from a picture: a still of the setup and 2-3 outcome cards; the run then plays as feedback | `predict` (graded) | `tierView(item, "pictorial")` freezes the setup, lists outcome bands from `domain`, and takes the key from `outcome` |
| Abstract | reads a chart, tally or results table and concludes | `read` | `tierView(item, "abstract")` runs the sim over the varied variable and draws the rows (cart-length icons, leaf counts, tally marks) |

So `effectiveLevel` can lift any concrete item one tier for a child above 0.7 mastery without hand-authoring the other
tiers, and the answer key is always the simulation's. A derived pictorial view reuses its variant's reason cards for the
explain step, so it meets the same schema rules as an authored one. The attempt records the tier and step that were
actually played (`Attempt.cpa`, `Attempt.step`). **Drop to concrete:** after two misses at pictorial or abstract,
the **Show me with the carts** button (its noun comes from the place theme, not the Jungle-only `CONCRETE_NOUN`) opens
the concrete run as an ungraded demonstration. `CORRECTIONS.cpaHint = "drop-to-concrete"` now triggers it automatically
for conceptual tags such as `push.smaller-goes-farther`.

Pictorial science pictures are illustrated cards (flat icon renders of the same Blender assets, §4.3), not the math
dots-and-sticks skins. This matches the padArt decision that numbers wear the place's look while marks stay plain where
CPA needs it.

### 3.9 The science journal (on-device)

A new IndexedDB store records what the child tried and saw. The existing field journal derives everything and stores
nothing. This store is a separate record of the child's own investigations.

```ts
// persistence/db.ts (changed): v4 adds `observations`. One migration step, coordinated across specs (§3.12).
observations: { key: number; value: Observation; indexes: { byPlace: string; byTs: number } };

export interface Observation {
  ts: number;
  day: string;                     // local date "2026-11-29": groups entries; no time of day is shown
  place: string;                   // place id
  kind: string;                    // catalogue key
  setup: Record<string, string | number | boolean>; // enum ids and whole numbers only (Zod-checked)
  outcome: string;                 // the outcome band; the sentence is looked up, never stored as text
  predicted?: string;              // the prediction card id, if the child made one
  matched?: boolean;               // shown as "just like I thought" or "a surprise!", never as a mark
}
```

- **Written by** `science/journal.ts` `recordObservation()`, once per run in graded items (explore runs included)
  and once per sort, give or match commit. Free-play benches never write (`sandbox/` stays write-free).
- **Capped** at the latest 30 entries per place, pruned on write. Entries are records, not rewards, so pruning takes
  nothing a child earned.
- **Shown by** `story/ObservationsPage.tsx`, mounted from the existing journal's science land pages with one line in
  `story/JournalView.tsx`: "My tests" per place, each entry a picture of the result, the sentence, a 56 px play button
  that speaks it in the guide's voice, and the prediction chip.
- **Backed up** in the snapshot (`persistence/transfer.ts` v4; v3 files still import with no observations). Never
  synced. It holds no name, no free text, no drawings, no recordings and no images.

### 3.10 Free exploration: Tinker Benches

`sandbox/` gains one no-fail bench per science land (`sandbox/scienceBoards.ts`). It uses the same simulations and
controls, with no question, no grading and no journal writes, just like the math free-play boards. The Canyon bench has a
cart, a ramp, a lantern and a drum; the Grove bench has pots, sun and water; the Wetlands bench has a rain cloud, a sand
bank and rocks.

### 3.11 Staying in the zone, and leading to the next one

- **Stay in the zone.** `shell/session.ts` scopes a place's pool by `Activity.place` first: an item that carries a place
  is served only in that place, and only Jungle items (which carry none) are served in Jungle regions. Today the pool is
  filtered by skill overlap, which would leak items between places once two areas share a skill. Review and stretch use
  the same scoped pool.
- **Lead to other zones.** `science/bridges.ts` is a table of **curiosity bridges**: after a place-helped beat, or after
  a celebration when the area is mastered, the guide may suggest one neighbouring area that shares an idea. A test
  enforces that every bridge goes to the same land or to a land joined by a `WORLD_PATHS` signpost, so the suggestion is
  always "take this arrow". The invitation UI belongs to the World spec. Science supplies only the data and the lines.

| From | To (neighbour) | Line (the from-guide speaks) |
|---|---|---|
| Needs Garden (grove) | Weather Tower (wetlands) | "Rain gives plants water! Hattie counts rainy days in the wetlands." |
| Habitat Hills (grove) | Water Map Bay (wetlands) | "Frogs live in ponds. Zip is mapping every pond!" |
| Seed Trail (grove) | Warm Ledge (canyon) | "Seeds need sun. Sunny knows all about sunshine." |
| Family Nest (grove) | Banana Grove (jungle) | "The jungle animals have families too!" |
| Push Park (canyon) | Glow Cave (canyon) | "Ringo is testing light, deep in the cave." |
| Warm Ledge (canyon) | Needs Garden (grove) | "Sunlight helps plants grow. Dottie has a garden!" |
| Drum Hollow (canyon) | Drum Ledge (waterfall, reading) | "Dash claps word drums at the waterfall!" |
| Materials Market (canyon) | Push Park (canyon) | "Which cart is heavy? Bruno will help you push!" |
| Weather Tower (wetlands) | Seed Trail (grove) | "After the rain, Chip's seeds sprout!" |
| Sun & Moon Hill (wetlands) | Needs Garden (grove). Warm Ledge would fit the idea better, but the canyon is not a wetlands neighbour. | "The sun helps Dottie's flowers grow." |
| Water Map Bay (wetlands) | Shell Beach (reef) | "The river runs all the way to the sea!" |
| Washaway Banks (wetlands) | Oasis (desert) | "Wind blows the sand in the desert too." |

Bridges are offers. **Not now** is always there, nothing is lost by declining, and an offer is never repeated in the
same session.

### 3.12 Seams shared with sibling specs

| Seam | Files | Who should own the change | Science needs |
|---|---|---|---|
| Widened `Answer` and equivalence grading | `player/answers.ts`, `player/kernel.ts`, `interaction/scene.ts` (imports `Answer`), `manipulatives/abstractSentence.ts` (exhaustive over answers) | **One** engine-core package across the reading, math and science specs. If none exists when work starts, SC-01 here. | `pick`, `set`, `partition`, `pairs`, `sequence`, `setup` |
| Lifecycle phases and listen first | `player/lifecycle.ts`, `player/useActivityMachine.ts`, `player/ActivityPlayer.tsx` | SC-02 here. Reading needs listen first too; one owner. | §3.3 |
| Pieces that speak; Stage overlay | `game/Stage.tsx` | SC-07 here. Reading needs `onPieceVoice`. Note that `game/art.tsx`, `game/boards.tsx` and `game/padArt.tsx` belong to the Blender art agents; this spec does not touch them. | §3.6 items 4 and 5 |
| IndexedDB v4 | `persistence/db.ts`, `persistence/transfer.ts` | One migration step across specs (rewards and reading may add stores). SC-11 here owns `observations`. | §3.9 |
| `Attempt` optional fields | `core/types.ts` | The reward spec's richer log and this spec use the same enum-only fields. | `step`, `cpa`, `hints`, `tag`, `kind` |
| Narration storage | `audio/lines.ts`, `audio/packs/*`, `scripts/narration/*` | The voicepacks spec (VP1-VP6). Science lines go to the `grove`, `canyon` and `wetlands` land packs. | `science/lines.ts` exports `scienceNarrationLines()` and `scienceItemLines(activity)`. VP1 adds the one-line source. |
| Sound effects | the mixer's files, `public/audio/sfx/**` | The audio mixer spec (`docs/plans/specs/audio-music-sfx.md`, being written). | the cue list in §6.4, played on the effect bus |
| Hint guide per land | `game/guides.ts` `HINT_GUIDE`, `player/ActivityPlayer.tsx` | SC-02, after Q1 | the place's guide speaks hints in science lands |
| Exhaustive switches over `Activity["type"]` | `player/kernel.ts` (`gradeAnswer`), `player/diagnose.ts` (`diagnose`, `PRODUCIBLE_TAGS`), `content/hintLibrary.ts` (`hintsFor`), `content/misconceptions.ts`, `game/guides.ts` (`regionByType`, `boardThemeFor`), `game/story.ts` (`storyFor`, `praiseFor`, `skinFor`), `manipulatives/abstractSentence.ts` (`isSpatialActivity`) | SC-03, in the **same change** that adds the six variants, so `tsc` never breaks: one delegating case per family to `science/dispatch.ts`. Later packages fill in `science/` only. | §3.13 |
| Rewards | `rewards/*` | The reward spec | science exposes `scienceSkills(placeId)` and `observationCount(placeId)` (read-only). `placeHelped` and `landHelped` already work for any land. |
| Space | `story/lands.ts`, `world/graph.ts` | The space spec | The `sky` model is land-agnostic. If astronomy moves to Starlit Space, only the items' `place` and theme change. |

### 3.13 Theming: every piece belongs to its place

`science/themes.ts` is data, one record per science place. Adding a land means adding records, not new branches:

```ts
export interface SciencePlaceTheme {
  place: string; land: "grove" | "canyon" | "wetlands";
  board: { ground: ArtRef; frame: ArtRef; decor: ArtRef[] };     // drawn in Stage's decor slot
  pieces: Record<PieceId, { art: ArtRef; icon: ArtRef; states?: Record<string, ArtRef>; say: string }>;
  controls: { go: ArtRef; goLabel: string; notch: ArtRef; toggle: ArtRef };
  bins?: Record<string, { art: ArtRef; icon: ArtRef; pattern: "dots" | "stripes" | "waves" | "zigzag"; label: string }>;
  concreteNoun: string;                                           // "Show me with the carts"
  sfx: { run: string; land: string };                             // mixer cue names
}
```

The guide hosts, speaks and cheers through the existing `placeGuide(activity.place)` path. Until a native's frames
ship (`DRAWN_NATIVES` lists only the four reef animals today), the guide shows the existing name-tag face. That is a
dependency on the sprite pipeline, not a blocker for the engine. In science lands the calm-down helper and the mastery
flight are the place's guide, not Zen and Journey (Q1).

### 3.14 Skills, sessions and mastery judgement

**Skill graph changes** (`mastery/dag.ts`, `story/skills.ts`):

- The science nodes move into `SKILL_DAG` area by area as each area opens, as the reef's did, with
  `SKILL_SUBJECT[id] = "science"`.
- Prerequisites that point at charted math skills are rewired to live ones until those math skills open, so no science
  area waits on an unplayable skill: `science.matter.properties` [`data.sort_classify`] becomes [`number_sense.compare`];
  `science.life.diversity` [..., `data.sort_classify`] becomes [..., `number_sense.count`]; `science.space.sky_patterns`
  [`science.earth.weather`] becomes [`number_sense.compare`] (the research's proposal). A test lists each rewiring with
  its restore condition.
- Two new nodes, each still with one home: `science.space.daylight` (1-ESS1-2, Sun & Moon Hill) and
  `science.earth.weather_prepare` (K-ESS3-2, Weather Tower). Tests that pin skill counts are updated.

**Session changes** (`shell/session.ts`):

- The stay-in-zone filter (§3.11).
- `bktParamsFor(activity)` reads the answer space instead of the type: `pGuess = clamp(1 / options, 0.1, 0.5)`, where
  `options` is the card count for a pick, or for a goal item the number of setups in `domain` divided by the number
  that meet the goal (3 strengths with one right answer gives 1/3). A sort, give, match or pattern is 0.1.
- Review of a mastered science skill draws from its **retrieval items**: pictorial predict, abstract read and
  transfer items. Concrete explore items are never chosen for review.

**What "mastered" means for science.** The existing rule stays: P(known) ≥ 0.95, held under it until the range is
shown, with 4 distinct first-try items and one from the hardest third. Science adds two conditions through a hook in
`mastery/evidence.ts` (`rangeShown(skill, solved, ladders, extra?)`), supplied by `science/evidence.ts`:

1. **Two kinds of evidence:** the first-try items include at least two different graded steps (for example a goal
   and a prediction, or a placement and a reading).
2. **One transfer:** at least one is a `transfer: true` item, with objects or a context the child has not met in
   that skill's concrete items (a boulder instead of a cart; a cactus wren instead of a duck).

Items are authored easiest first: concrete explore, concrete goal, pictorial predict, transfer, abstract read. The
"hardest third" rule therefore already leans on prediction and transfer. A child cannot master a science skill by
replaying one board or by tapping through reason cards. This is how science mastery avoids becoming flashcards:
**predict a new case, explain an observed one, transfer to new things.**

**Why repeating stays worthwhile (and stays honest):** every kind has 25-60 generated items (object × setting ×
held variable), so a repeat is a new investigation. `effectiveLevel` lifts a strong child to the picture and
chart tiers. Review comes back as a prediction days later, spaced by retention. The journal keeps the child's
own history of tests. Rewards stay mastery-only (the reward spec), with no reward per run.

**Placement:** no science warm-up. Every science area starts with concrete explore items, which are low stakes and
let BKT and Elo calibrate within the first 4-6 items.

### 3.15 Platforms

| Platform | What science needs | Notes |
|---|---|---|
| Web PWA | Lazy family chunks; each land's piece sprites cached when the child first enters the land; narration through the voicepacks land packs | Piece-sprite runtime caching goes beside the mixer's rule in `vite.config.ts`, which the mixer owns; science asks for one `CacheFirst` route for `/sprites/pieces/science/<land>/` |
| Installed desktop PWA (1440×900) | Keyboard-first: every control in a radiogroup with arrow keys; Tab order wonder → cards → tray → Go → board → explain | The same build. Mouse hover never reveals anything a tap does not. |
| Capacitor phone (667×375 landscape) | Two-column short-screen layout; Go at the bottom of the left column (thumb reach); cards stacked ≤ 3 high | Android: `navigator.vibrate(30)` pulses with a drum hit when sound or haptics are on (WebView supports it). iOS WKWebView has no `vibrate`, so the visible shake and caption carry it. No new native dependency unless Q3 says otherwise. Voicepacks ship in the app. |
| Capacitor tablet (1180×820) | The board scales up; the cards keep their size | No orientation lock change |
| Godot desktop | **Explicit non-parity.** Godot stays at the Jungle's 7 activities (architecture.md §5.3). `scripts/godot-data.ts` already exports Jungle skills only, and its test stays green. | `godot/README.md` gains one line saying science is React-only |

---

## 4. Content

### 4.1 Catalogue: every area, its kinds, variants and theme

Each area opens with at least three `type:variant`s (world-design §7.3). Guides are the natives already in
`story/lands.ts`, each in its own voice (`scripts/narration/voices.json`).

**Discovery Grove (life science).** Host Dottie. Palette blossom pink, leaf green, sunny yellow. Board ground: garden
beds on a petal stage. Go: a watering can or a dandelion puff.

| Area (guide) | Kind and family | Variants | Skills (standards) | Pieces (themed) | Wave |
|---|---|---|---|---|---|
| Needs Garden (Dottie the Ladybug, "Tip, tap!") | S12 `sci_give:needs`; S12 `sci_sort:needs_who` | `give` (a plant and an animal), `fix` (a droopy one: which need is missing?), `who` (sort cards into plants need, animals need, both) | `science.life.needs` (K-LS1-1, K-ESS3-1) | dewdrop water, sunbeam, seed packet, lettuce leaf, aphid snack for a ladybug, leaf hut; sunflower, bean sprout, rabbit kit, caterpillar, robin chick, snail (happy and droopy states) | C |
| Habitat Hills (Clover the Rabbit, "Thump, thump!") | S13 `sci_sort:habitat` | `place` (put each creature in pond, forest or desert), `why` (explain: "A fish needs water"), `count_kinds` (how many kinds live by the pond?) | `science.life.habitats` (K-ESS3-1); `science.life.diversity` (2-LS4-1, count only, no species names required) | 3 home bins (pond, forest, desert) with icon, pattern and word; 24 creature cards: frog, duck, fish, dragonfly, deer, owl, squirrel, woodpecker, lizard, tortoise, cactus wren, jackrabbit... | C |
| Seed Trail (Chip the Chipmunk, "Chip, chip!") | S14 `sci_run:grow`; S15 `sci_run:carry` | `watch` (water and sun on one pot, step the days), `fair` (two pots, change only one thing), `which` (pictorial: which pot will grow?), `pollen` (a bee carries pollen flower to flower), `seeds` (seeds hitch a ride on fur, or a chipmunk buries them) | `science.life.plant_growth` (2-LS2-1); `science.life.seeds_pollen` (2-LS2-2) | clay pots, watering can, sun and shade cloth, bean seeds (4 growth stages + droop), bee, burrs, chipmunk cheek pouch, flowers | D2 |
| Family Nest (Rory the Robin, "Cheer-up!") | S16 `sci_match` | `family` (baby to parent; then "which one is different?"), `signal` (baby's call to the parent's response), `parts` (an animal part to what it helps do, and the human tool like it: shell to helmet) | `science.life.parents_young` (1-LS3-1, 1-LS1-2, 1-LS1-1; no metamorphosis or hybrids) | 20 parent and baby card pairs, 10 part and tool cards; chirps as spoken lines | D2 |

**Tinker Canyon (physical science).** Host Bruno. Palette red rock, sandy orange, copper. Board ground: sandstone,
rails and crates. Go: a copper lever.

| Area (guide) | Kind and family | Variants | Skills (standards) | Pieces (themed) | Wave |
|---|---|---|---|---|---|
| Push Park (Bruno the Bighorn, "Baa-bump!") | S1 `sci_run:push`; S2 `sci_run:ramp` | `strength`, `direction`, `stop` (stop a rolling cart: a push the other way), `height` (blocks under the ramp so the cart reaches the mat), `bumper` (place a bumper to turn it) | `science.phys.push_pull` (K-PS2-1); `science.phys.ramps` (K-PS2-2) | copper ore cart (light), boulder (heavy), tumbleweed, rails, plank ramp, sandstone blocks, cactus markers, copper flag, rubber bumper | C |
| Warm Ledge (Sunny the Lizard, "Ahh, sunshine!") | S3 `sci_run:shade`; S11 `sci_run:heat`; S11 `sci_sort:change` | `compare` (touch two rocks: which is warmer, sun or shade?), `build` (place an awning so the ledge is shaded: K-PS3-2), `predict` (morning or afternoon: which side is shady?), `melt` (what happens to ice, butter and a crayon in the sun?), `undo` (can it go back? sort) | `science.phys.sun_warmth` (K-PS3-1, K-PS3-2); `science.matter.heat_change` (2-PS1-4) | sandstone rocks, sand pile, water bowl, canvas awning, parasol, ice cube, butter pat, crayon, egg on a warm stone (no flames); warm and cool shown as sun or snowflake icon plus word plus hatch | C |
| Glow Cave (Ringo the Ringtail, "Peep, peep!") | S5 `sci_run:torch`; S6 `sci_run:beam`; S6 `sci_sort:beam_sort` | `find` (aim the lantern to find things), `glow` (what can you see with the lantern off? glowworms, fireflies), `through` (glass, wax paper, wood or a tin mirror in the beam), `shadow` (which makes a dark shadow?), `sort` | `science.phys.light` (1-PS4-2); `science.phys.light_materials` (1-PS4-3; no speed of light) | lantern, glass jar, wax paper, wooden board, tin mirror, quartz, leaf, glowworm, firefly, mushroom; cave darkness mask | C |
| Drum Hollow (Tucker the Woodpecker, "Rat-a-tat!") | S4 `sci_run:pluck`; S7 `sci_pattern` | `make` (pluck the string: see it shake, hear it), `stop` (touch it to stop the sound), `feel` (sand jumps on the drum), `copy_drum`, `copy_light` (lantern flashes at most 2 per second), `send` (send Tucker's message across the canyon) | `science.phys.sound` (1-PS4-1); `science.phys.signals` (1-PS4-4) | hollow log drum, canyon harp (one string on a bow), sand grains, lantern, rope bridge | D2 |
| Materials Market (Patch the Pack Rat, "Ooh, shiny!") | S8 `sci_sort:material`; S9 `sci_read:test_results`; S10 `sci_give:rebuild` | `by_rule` (hard or soft, rough or smooth, bendy or stiff), `own_rule` (the child picks how to sort; any all-alike sort counts), `bench` (feel each on the test bench first), `best` (which material keeps the rain off? pick from test pictures), `rebuild` (take the hut apart and build a raft from the same pieces: nothing lost, nothing added) | `science.matter.properties` (2-PS1-1); `science.matter.choose` (2-PS1-2; quantities only as lengths, otherwise qualitative); `science.matter.rebuild` (2-PS1-3) | wood, copper, cloth, rubber, sponge, stone, felt, wire, feather, glass marble; crate bins; build blocks | C |

**Rainy Wetlands (earth science).** Host Hattie. Palette reed green, rain grey, pond blue. Board ground: boardwalk
and reeds. Go: a rain cloud or a paddle.

| Area (guide) | Kind and family | Variants | Skills (standards) | Pieces (themed) | Wave |
|---|---|---|---|---|---|
| Weather Tower (Hattie the Heron, "Frahnk!") | S17 `sci_read:tally`; S21 `sci_give:dress`; S21 `sci_sort:prepare` | `tally` (count a week of weather icons; more sunny or rainy?), `cooler` (were mornings cooler or warmer? relative only), `dress` (dress Hattie for the forecast; any set that works counts), `prepare` (a storm is coming: what do we do first? sort) | `science.earth.weather` (K-ESS2-1, whole numbers and warmer/cooler only); `science.earth.weather_prepare` (K-ESS3-2) | weather icons (sun, cloud, rain, wind, snow), tally board, rain boots, raincoat, umbrella, sun hat, scarf, mittens; storm-prep cards (bring the boat in, close the windows, stay inside) | D2 |
| Sun & Moon Hill (Moss the Turtle, "Plunk!") | S18 `sci_run:sky`; S18 `sci_read:daylight` | `sun_next` (scrub the 8 stops: where will the sun be next?), `stars_when` (when can you see the stars?), `moon_day` (the moon is sometimes up in the day too), `daylight` (which season has the longest daylight bar?) | `science.space.sky_patterns` (1-ESS1-1); `science.space.daylight` (1-ESS1-2, relative only) | layered sky (8 stops), sun, moon, stars (night only), the hill and the log, season daylight bars with season icons | D2 |
| Water Map Bay (Zip the Dragonfly, "Zzzip!") | S19 `sci_run:flow`; S19 `sci_give:find_water`; S19 `sci_sort:water_state` | `build` (lay river tiles from the hill to the bay, then let the water run), `find` (tap every place that has water), `solid_liquid` (ice and snow or running water? sort) | `science.earth.water_maps` (2-ESS2-2, no map scale; 2-ESS2-3) | land, hill, river, pond and bay tiles; ice, snow, puddle and stream cards | D2 |
| Washaway Banks (Benny the Beaver, "Slap, slap!") | S20 `sci_run:erosion`; S20 `sci_sort:fast_slow`; S20 `sci_run:flow` (dam) | `defend` (place rocks and plants so less soil washes away), `compare` (pictorial: which bank loses less?), `fast_slow` (sort changes: a mudslide is fast, a river carving rock is slow), `dam` (what does Benny's dam do to the river? animals change their home: K-ESS2-2) | `science.earth.erosion` (2-ESS2-1, 2-ESS1-1, K-ESS2-2) | sand, soil, river rocks, reed roots, a fence of sticks, the beaver dam; gentle cartoons only for volcano and earthquake cards, which a grown-up setting can hide (Q4) | D2 |

**Wave C** (the first science release) opens six areas across two lands: Needs Garden, Habitat Hills, Push Park, Warm
Ledge, Glow Cave and Materials Market. They depend only on `number_sense.count` and `number_sense.compare`, none of
them needs sound, and they cover the expansion plan's Wave C kinds (S12, S13, S1, S3, S8, S5) plus the variants needed
for three per area (S2, S6, S9, S10, S11). **Wave D2** opens the other seven.

### 4.2 Items per kind

Generators live in `content/science/<land>.ts` and are combinatorial: object × held variable × target × tier. Each
variant needs at least 12 items, enough for the four-distinct-items rule, Elo bands and review variety. The target is
25-60 per kind, about 600 science items in total. Every generator declares its range ladder easiest first (concrete
explore, concrete goal, pictorial, transfer, abstract), so `skillLadders` reads the order that the mastery rule depends
on.

### 4.3 Art (Blender-rendered, environment-themed)

All piece art comes from the Blender piece-art pipeline (`scripts/blender/`, owned by the art agents) in the house's
glossy 2.5D style. Science supplies a manifest; it does not model anything itself.

```jsonc
// science/assets.json (new): one entry per piece, read by the Blender pipeline and checked by science/assets.test.ts
{ "id": "canyon.ore_cart", "land": "canyon", "look": "small copper ore cart on iron wheels, riveted, warm sandstone dust",
  "states": ["rest", "rolling"], "icon": true, "px": 192 }
```

Renders land at `public/sprites/pieces/science/<land>/<id>[@<state>].webp`, plus `<id>.icon.webp` for the pictorial tier.

| Land | Pieces | With states | Icons | Board art (decor) |
|---|---|---|---|---|
| Grove | about 60 (6 organisms, 6 tokens, 24 creatures, pots and seeds, 20 family pairs drawn as cards) | organisms happy and droopy; seed 4 stages + droop | all | flower stage, garden beds, 3 habitat bins, potting bench, nest branch |
| Canyon | about 55 (carts, boulder, tumbleweed, ramp, blocks, awnings, substances, light objects, drum, harp, materials) | cart rest and rolling; butter, ice and crayon solid and melted; egg raw and cooked; string still and shaking | all | rails, sandstone ledge, cave mouth and darkness mask, hollow log, market crates |
| Wetlands | about 45 (weather icons, clothing, sky bodies, map tiles, erosion pieces, dam) | soil present and washed; tiles dry and wet; Hattie dressed in each item | all | weather tower, hill with log, boardwalk bay, riverbank |

Until a render exists, the piece draws as a labelled name-tag shape. The assets test lists what is missing and never
fails the unit run, which matches the undrawn-animal fallback. The e2e screenshot gate (§7.3) runs only on areas whose
assets are complete.

### 4.4 Standards coverage

The 13 areas cover these K-2 NGSS performance expectations: K-PS2-1, K-PS2-2, K-PS3-1, K-PS3-2, K-LS1-1, K-ESS2-1,
K-ESS2-2, K-ESS3-1, K-ESS3-2, 1-PS4-1, 1-PS4-2, 1-PS4-3, 1-PS4-4, 1-LS1-1, 1-LS1-2, 1-LS3-1, 1-ESS1-1, 1-ESS1-2,
2-PS1-1, 2-PS1-2, 2-PS1-3, 2-PS1-4, 2-LS2-1, 2-LS2-2, 2-LS4-1, 2-ESS1-1, 2-ESS2-1, 2-ESS2-2 and 2-ESS2-3. The
design variants (awning build, ramp, rebuild, erosion defence, signal device) also exercise K-2-ETS1-2 and K-2-ETS1-3;
they are tagged as secondary standards and not graded separately. Not covered: K-ESS3-3 (reduce human impact). A
"keep the river clean" variant for Washaway Banks is a candidate (Q13).

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility

| Requirement | How science meets it |
|---|---|
| Every manipulable thing is a button | Board pieces are `Stage` SVG buttons. Controls are DOM radios and toggles. Cards are radios. Go, Watch again, I'm ready, I found out, Next day and Done are buttons. There are no gesture-only actions: no long-press, swipe or pinch. |
| ≥ 56 CSS px targets | `MIN_HIT_PX` on the board; the tray and cards are sized in CSS with `min-block-size: 56px`; a test measures every interactive element on each family's screen at 667×375. |
| Keyboard and pointer | Tab order wonder → cards → tray → Go → board → explain. Radiogroups use arrow keys. Board pieces keep Stage's pick up, aim and drop. |
| Results narrated | Each outcome's sentence (from the outcome table) is spoken by the guide, shown as a caption with an icon, and placed in an `aria-live="polite"` region. A screen reader hears the result even with narration off. |
| Colour never alone | Warm and cool: sun or snowflake icon, word and hatch. Lit and dark: a lantern icon and a dotted edge. Bins: icon, pattern and word. Prediction match: a shape chip ("just like I thought" with a ring; "a surprise" with a star burst), never a red or green mark. Okabe-Ito palette. |
| Reduced motion | Every playback has a before-and-after still (§3.5). The world is `instant`, particles are off and the stamp does not fly. `prefers-reduced-motion` and the app's own setting are both honoured. |
| Calm mode | No particles or confetti, softer sound cues and one beat of praise. |
| Flashing | Lantern signals at most 2 flashes per second; no lightning flashes in storms (a soft glow instead). Meets WCAG 2.3.1 (three flashes or below). |
| Sound-dependent kinds | Drum Hollow shows the vibration as zig-zag shake lines (drawn still under reduced motion), captions every sound ("Twang! The string shakes."), and pulses haptics on Android. Every item can be completed with audio off (Q11 default). |
| Dyslexia-friendly font | Atkinson Hyperlegible everywhere; short captions; never more than one new science word per line. |
| Charts for screen readers | `sci_read` renders a real `<table>` (rows and headers) drawn as pictures, so a screen-reader child reads the same data a sighted child reads. |
| Gentle content | Living things droop but never die. Storms are cosy, with no danger shown. Volcano and earthquake cards are gentle and can be hidden by a grown-up (Q4). No flames: heat is a sun or a warm stone. |

### 5.2 Non-negotiables, one by one

| Non-negotiable | Holds? | How |
|---|---|---|
| No timers | Yes | No transition depends on time (§3.3). Playback ends by itself or on a tap, and nothing waits for the child. Days are stepped by hand. A lint test bans `setTimeout`, `setInterval` and `Date.now` in `science/`, `scenes/sim/` and `content/science/`; the celebration timer stays where it is. |
| No punitive streaks | Yes | Nothing counts consecutive anything. The journal shows tests, not runs in a row. |
| No leaderboards | Yes | Nothing is compared between children. |
| No loot or variable-ratio rewards | Yes | Outcomes are deterministic and never random. Rewards come from the reward spec's mastery-only rules. `noVariableRatio.test.ts` is extended to scan `science/` and `scenes/sim/`. |
| Process praise, never ability praise | Yes | Praise names what the child did, per graded step: "You changed one thing and tested it!", "You watched carefully and found out why!", "You sorted by bendy and stiff!". `BANNED_CHILD_WORDS` (smart, clever, wrong, fail, level, score...) is enforced on all science copy. |
| CPA per concept | Yes | Concrete act → pictorial predict → abstract read, derived from one simulation (§3.8), with drop-to-concrete. |
| Mastery-gated, never coverage-gated | Yes | A place is helped when its skills are mastered, under the stronger science evidence rule (§3.14), never when every item has been played. Every area stays open (`ALL_AREAS_OPEN`). |
| COPPA-clean | Yes | Observations hold enum ids and whole numbers only, Zod-checked. There is no free text, image, audio or camera. Everything stays in on-device IndexedDB, the backup is a local file, there is no sync and no third-party request (the CSP stays `connect-src 'self'`; the zero-third-party e2e covers science screens). |
| Voice-first for pre-readers | Yes | Every wonder, card, control, piece, outcome, hint and journal entry is spoken. Cards speak on tap before **Done** commits. **Hear it again** is always there. |
| Accessibility-first | Yes | §5.1. |
| Every land its own animals | Yes, with Q1 | Each area's native guide hosts, speaks outcomes and hints (default), calms and celebrates. Jungle characters do not appear on science play screens. |

---

## 6. Audio and narration

### 6.1 Where it goes

Science lines are ordinary narration lines, keyed by (text, speaker), rendered offline on Tyler's GPU machine
through Chatterbox, the toon pass (each animal's pitch, throat and bounce) and the baked 70% speed. They are stored in
the voicepacks spec's land packs `grove`, `canyon` and `wetlands`. Until a pack renders, its lines play in the on-device
voice and count as the voicepacks spec's per-pack pending lines (its §7), not as a new hand-written rule.

`science/lines.ts` enumerates every line from `CONTENT` and the science tables, and is pure and deterministic:

```ts
export function scienceNarrationLines(items: readonly Activity[]): { text: string; speaker: string; kind: ScienceLineKind }[];
export function scienceItemLines(item: Activity): string[];   // for the voicepacks loader's prepareItemVoice
export type ScienceLineKind = "ask" | "piece" | "control" | "card" | "outcome" | "compare" | "hint" | "correction" | "praise" | "bridge" | "ui";
```

**Lines are per variant, not per item.** The specifics of an item (where the flag stands, which creatures are in the
tray) are shown, not spoken in the ask. The outcome sentence names them from a finite table ("past two cactuses").
That keeps the line count bounded no matter how many items the generators produce.

### 6.2 What must be rendered, per area

| Kind | Per area (typical) | Example (speaker = the area's guide) |
|---|---|---|
| ask: wonder per variant, per tier | 12-16 | "Can you make the cart stop right at the flag?" |
| ui: I'm ready, Let's find out, Try another, I found out, Watch again, Next day | 6 | "Let's find out!" |
| control labels | 6-10 | "A big push." |
| piece names | 12-24 | "A copper ore cart." |
| cards: prediction, reason, chart answers | 15-25 | "A bigger push makes it go farther." |
| outcome sentences (the finite outcome table; also the journal sentences) | 20-40 | "The big push sent the cart far, past two cactuses." |
| compare: just like you thought, it surprised us | 2 | "It surprised us! Let's find out why." |
| hints: 4 rungs × variants, plus pictorial and abstract restatements | 20-28 | strategy: "Change only one thing: the push. Keep the cart the same." |
| corrections, one per misconception tag | 6-10 | "Plants make their own food. They need water and sun." |
| praise, per graded step and after a miss | 8 | "You kept testing and changing it until it worked!" |
| bridges | 1-2 | "Tucker in Drum Hollow makes the rocks shake with sound!" |
| **Total per area** | **about 130-200** | |

The 13 areas come to about 1,700-2,600 lines. At the voicepacks spec's measured 115.5 ms of audio per character and
about 35 characters per line, that is about 1.9-2.9 hours of audio, roughly 27-42 MB as WebM, or about 9-14 MB per land
pack. At the expansion plan's measured render rate (about 7.4 s of GPU time per clip), that is about 3.5-5.5 GPU hours.
Wave C (6 areas) is a little under half of it.

### 6.3 Voices and tone

- Each area's guide speaks its own lines in its own LibriTTS-R reader and `energy` / `pace` tone (`voices.json`). All
  13 science guides already have voices assigned.
- New line kinds need emotion settings (`scripts/narration/emotion.json`, owned by voicepacks VP2): `outcome` and
  `piece` calm and clear (exaggeration 0.6), `compare` bright (1.0), `card` neutral (0.5), `bridge` warm (1.0).
- Outcome sentences avoid sounds the toon pass smears: no long strings of consonants, and every number said as a word.

### 6.4 Non-speech sound (the mixer's effect bus)

Science needs these effect cues, synthesized live (Web Audio, no files) or from the mixer's own assets. They are
defined in `science/sfx.ts` as cue names and parameters, and played by the mixer:

| Cue | Used by | Synthesis | Without sound |
|---|---|---|---|
| `roll` | push, ramp | low brown-noise rumble, length = playback | dust puffs, caption |
| `thud` | stop, bumper | short sine drop | wiggle |
| `pluck` | harp string | Karplus-Strong string at one pitch per string length | shake lines, "Twang!" caption |
| `drum` | log drum, signals | filtered noise burst + 90 Hz sine | sand jumps, "Boom!" caption, Android haptic |
| `rain` | erosion, weather | soft noise patter, at most 2 s | rain sprites (none in calm mode) |
| `pour` | flow | rising filtered noise | wet cells, caption |
| `warm` | heat | a gentle rising tone (no frying sounds) | the swap, caption |

Signal items (S7) ask the child to copy what they **saw or heard**, so the light version is complete without sound.

---

## 7. Testing strategy

### 7.1 Unit invariants (Vitest; co-located; import `{ describe, it, expect, vi }` from `"vitest"`)

| Test | What it proves |
|---|---|
| `scenes/sim/<model>.test.ts` (12 files) | The outcome is total over the whole domain of every generated item, returns only enums and whole numbers, and is monotone where science says so: a bigger push never goes less far, a taller ramp never rolls shorter, shade is never warmer than sun, a pot without water or sun never grows. |
| `scenes/sim/determinism.test.ts` | No `Math.random`, `crypto`, `Date`, `performance.now` or timers in `scenes/sim/`, `science/` or `content/science/` (source scan, as `noVariableRatio.test.ts` does). Two runs over every domain return identical outcomes and identical playback cues. |
| `scenes/sim/oneVariable.test.ts` | The one-variable check is true and false in the right cases (0, 1 and 2 variables changed). |
| `content/science/validate.test.ts` | Every item meets §3.2's invariants and §2.2's boundaries: no push item varies strength and direction together; no magnets; no numeral with ° or "degrees"; no "hours" in sky copy; fair tests change one thing; 2-PS1-2 quantities are lengths only; no 2-LS4-1 item needs a species name; no metamorphosis animal in S16. |
| `player/lifecycle.test.ts` (extended) | Every row of the §3.3 table. Math transitions are unchanged (snapshot of today's table). The first miss never reaches `worked`. Free predictions, explore runs and reflect explanations never change `m`. Every path reaches `celebrating`. A graded prediction miss is never retried. |
| `player/useActivityMachine.test.tsx` (extended) | Listen first: `PROMPT_DONE` waits for the line's end, I'm ready or a board touch, and with audio off fires on mount. No timer is armed for inquiry phases. |
| `science/grade.test.ts` | Property tests: any own-rule sort with all-alike bins is accepted, and a mixed bin is rejected; any clothing set that keeps Hattie dry is accepted; a pictorial prediction's key equals the sim outcome for every generated item. |
| `science/tiers.test.ts` | `tierView` for every concrete item at pictorial and abstract derives keys equal to the simulation; abstract rows match `domain` × `outcome`. |
| `scenes/science/sceneDerive.test.ts` | For every science scene builder, a scripted correct setup's `deriveAnswer` grades correct and a scripted miss grades wrong with its tag (the existing round-trip pattern). |
| `player/diagnose.test.ts` + content closure | Science tags are closed both ways: CORRECTIONS ⊇ declared ⊇ producible, keyed by catalogue key; every hint rung has speech and caption. |
| `science/evidence.test.ts` + `mastery/evidence.test.ts` | A science skill stays under 0.95 until two kinds of graded step and one transfer item are solved on the first try. Math skills are unaffected. |
| `shell/session.test.ts` (extended) | Stay in zone: a science place never serves another place's item, even with a shared skill. Review of a mastered science skill picks only retrieval items. pGuess follows the answer space. |
| `science/bridges.test.ts` | Every bridge goes to the same land or a `WORLD_PATHS` neighbour, and every target place exists. |
| `persistence/db.test.ts`, `transfer.test.ts` (extended) | v3 → v4 migration keeps everything and adds `observations`; snapshot v4 round-trips; v3 imports. The observation schema rejects any string outside the allowed enums (a COPPA payload test). |
| `science/journal.test.ts` | One record per run or commit; the 30-per-place cap; sandbox writes nothing. |
| `science/lines.test.ts` | Every spoken string a science screen can say is in `scienceNarrationLines` (render the six families over all items in happy-dom and collect `speakText` calls). |
| `science/assets.test.ts` | Every piece referenced by content has a manifest entry. Missing renders are reported, not failed. |
| `rewards/noVariableRatio.test.ts` (extended scan list) | Science files contain no chance or clock use. |
| Copy lint | `BANNED_CHILD_WORDS` and the story-bible writing rules over all science copy. |

### 7.2 End to end (Playwright + `@axe-core/playwright`)

One spec per land, `e2e/science-grove.spec.ts`, `science-canyon.spec.ts` and `science-wetlands.spec.ts`, run on the
existing projects (desktop-chromium, ipad-landscape 1180×820, phone-landscape 667×375 touch) plus a science-only
1440×900 desktop viewport set in the spec. Each spec:

1. Plays a full inquiry loop per family present in the land: wonder, predict, run, observe, explain, celebrate.
   Once it plays with the **keyboard only**, and once with **touch only** on the phone project.
2. Runs axe at each phase (wonder, predicting, observing, explaining, hinting, celebrating), expecting 0 violations.
3. Repeats one loop with `reducedMotion: "reduce"` and asserts that the before-and-after still is shown, that the
   outcome caption and live region text match, and that `RUN_DONE` arrives within one frame.
4. Repeats one loop with sound off and asserts that captions are present for every sound cue.
5. Asserts that a graded prediction miss shows the outcome, then the explain step, then the celebration, with the session
   recording firstTry false.
6. Opens the journal and checks the new entries and their play buttons.
7. Takes screenshots (`toHaveScreenshot`) of each family's screen at 667×375, 1180×820 and 1440×900, in the default
   and calm themes, for areas whose assets are complete.

`npm run check:fit` gains a science play screen per family on its six phone sizes. The zero-third-party-requests e2e
also visits a science area.

### 7.3 Performance gate

`e2e/science-perf.spec.ts`, on phone-landscape with a 4× CPU throttle through CDP (`Emulation.setCPUThrottlingRate`):

- Run the push, torch, erosion and grow playbacks. Record long tasks with a `PerformanceObserver` and expect none over
  50 ms.
- Expect at least 30 fps during playback, measured by counting rAF ticks.
- Tap to Go response under 100 ms.

`scripts/check-bundle-budget.mjs` gets entries for the science family chunks (total ≤ 45 KB gzip) and the per-land
content chunks (≤ 15 KB each). Lighthouse CI covers one science route.

---

## 8. Work packages

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Sizes: **S** up to 1 day, **M** 2 to 4 days, **L** 1 to 2 weeks. Each file has one owner. A package that must touch
another domain's file names the line it adds. "Shared" marks a seam that the reading and math specs need too (§3.12):
if their engine-core package lands first, this spec's package shrinks to adopting it.

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| SC-01 | **Answers and equivalence (shared)** | `player/answers.ts` + test (new); `player/kernel.ts` (union re-export, `Grade.revealed`, `Grade.rule`, `sci_*` delegation stub); `interaction/scene.ts` (`EntityKind` additions, `acceptsTags`, `Entity.say`) + test; `manipulatives/abstractSentence.ts` (exhaustive cases for the new answers); `player/guess.ts` + test (pGuess from answer space) | none | `tsc` clean; all existing tests green; `canonical()` property tests; math grading unchanged (snapshot) | M |
| SC-02 | **Inquiry lifecycle and player plumbing** | `player/lifecycle.ts`, `player/useActivityMachine.ts`, `player/inquiry.ts` (new: `loopShape(activity)`), `player/ActivityPlayer.tsx` (new phases, listen first, place-theme concrete noun, place guide as hint guide and calmer in science lands after Q1), their tests | SC-01, SC-03 | §3.3 table fully tested; math transitions snapshot-equal; no timer in inquiry phases; axe on the phase panels | M |
| SC-03 | **Science content model and the dispatch door** | `core/science.ts` (new); `core/types.ts` (6 variants, `Subject`, optional `Attempt` fields); `content/schema.ts` (Zod variants + refinements) + test; `science/dispatch.ts` (new; first version returns safe defaults); in the same change, one delegating case per family in `player/kernel.ts`, `player/diagnose.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `game/guides.ts`, `game/story.ts` and `manipulatives/abstractSentence.ts` (the §3.12 switch row) | SC-01 | `tsc` clean after one change; schema `_typeCheck` compiles; invariants 1-4 of §3.2 tested; no change to math or reef behaviour (existing suites green). Does not touch `game/art.tsx`, `game/boards.tsx` or `game/padArt.tsx`. | M |
| SC-04 | **Simulation models** | `scenes/sim/types.ts`, `push.ts`, `ramp.ts`, `shade.ts`, `torch.ts`, `beam.ts`, `pluck.ts`, `heat.ts`, `grow.ts`, `carry.ts`, `sky.ts`, `flow.ts`, `erosion.ts`, `oneVariable.ts`, one test each, `determinism.test.ts` (all new) | SC-03 (types only; can start against a draft) | domain totality, monotonicity and determinism tests; outcome < 1 ms on the throttled profile | L |
| SC-05 | **Grading, diagnosis, hints and corrections** | `science/grade.ts`, `science/diagnose.ts`, `science/misconceptions.ts`, `science/hints.ts`, `science/praise.ts`, `science/tiers.ts`, `science/evidence.ts` + tests (new); wires them behind `science/dispatch.ts` (its grade, diagnose, hint and praise functions) | SC-03, SC-04 | grade, tier and evidence property tests; closure test covers science; copy lint clean | M |
| SC-06 | **Science scene builders** | `scenes/science/runScene.ts` (+ per-model placement builders), `sortScene.ts`, `giveScene.ts`, `matchScene.ts`, `patternScene.ts`, `sceneDerive.test.ts` (all new) | SC-01, SC-04, SC-05 | round-trip tests for every builder; every piece ≥ 56 px hit; keyboard path covered headlessly | M |
| SC-07 | **Inquiry UI shell** | `manipulatives/science/InquiryFrame.tsx`, `ChoiceCards.tsx`, `ControlTray.tsx` (new); `science/SimPlayback.tsx` (new, drives `game/physics` with `instant` under reduced motion); `game/Stage.tsx` (`overlay` and `onPieceVoice` props only) + tests | SC-02, SC-03, SC-04 | component tests for radiogroups, live region and before/after still; Stage tests unchanged plus the two props; axe clean in a Vitest harness | L |
| SC-08 | **The six family renderers** | `manipulatives/science/SimRun.tsx`, `SortBins.tsx`, `GiveTokens.tsx`, `MatchPairs.tsx`, `ReadChart.tsx`, `PatternCopy.tsx` + tests (new); `shell/App.tsx` (six `registerRenderer` lines) | SC-06, SC-07; SC-11's `recordObservation` signature (a stub is enough to start) | each renderer plays a fixture item end to end in happy-dom via `testHarness`; each run or commit calls `recordObservation` once; lazy chunks build | L |
| SC-09 | **Content assembly and tables** | `content/science/index.ts`, `cards.ts`, `tables.ts`, `validate.ts` + tests (new); `content/index.ts` (one `...scienceItems()` line) | SC-03, SC-05 | §7.1 validate tests; `CONTENT` loads; item counts ≥ 12 per variant | M |
| SC-09a | **Discovery Grove content** | `content/science/grove.ts` + test (new) | SC-09 | Needs Garden and Habitat Hills (Wave C), Seed Trail and Family Nest (D2) generators; boundaries pass | M |
| SC-09b | **Tinker Canyon content** | `content/science/canyon.ts` + test (new) | SC-09 | Push Park, Warm Ledge, Glow Cave and Materials Market (C), Drum Hollow (D2) | M |
| SC-09c | **Rainy Wetlands content** | `content/science/wetlands.ts` + test (new) | SC-09 | all four areas (D2) | M |
| SC-10 | **Skills, sessions and stay-in-zone** | `mastery/dag.ts` (science nodes as areas open, `SKILL_SUBJECT`), `mastery/evidence.ts` (`extra` hook), `story/skills.ts` (prerequisite rewiring, 2 new nodes), `story/lands.ts` (areas un-charted, lands opened as they ship), `shell/session.ts` (place filter, pGuess via `player/guess.ts`, retrieval-only review), tests incl. `story.test.ts` count updates | SC-03, SC-05, SC-09 | §7.1 session and evidence tests; `godot-data.test.ts` green; reef and Jungle sessions unchanged | M |
| SC-11 | **Science journal** | `persistence/db.ts` (v4 `observations`, coordinated, §3.12), `persistence/transfer.ts` (snapshot v4), `science/journal.ts`, `story/ObservationsPage.tsx` + tests (new); `story/JournalView.tsx` (one mount line) | SC-03 (publish the `recordObservation` signature on day 1) | migration and snapshot tests; COPPA payload test; axe on the page; every entry has a play button | M |
| SC-12 | **Themes, assets manifest and bridges** | `science/themes.ts`, `science/story.ts` (asks and copy per variant), `science/assets.json`, `science/assets.test.ts`, `science/bridges.ts` + tests (new); wires `storyForScience` and `themeForScience` behind `science/dispatch.ts` | SC-03 | bridges-neighbour test; every content piece has a manifest entry; every place theme has a concrete noun, Go label and bin patterns. Touches no `game/` file. | M |
| SC-13 | **Narration lines and sound cues** | `science/lines.ts` + test, `science/sfx.ts` (new); a request to voicepacks VP1 for the one-line source in `audio/lines.ts` and to VP2 for the new `emotion.json` kinds (landed by their owners) | SC-05, SC-09; voicepacks VP1 and VP2; the mixer's effect bus | every science string spoken on screen is enumerated; line counts per area within §6.2; pending lines go through voicepacks' per-pack rule | M |
| SC-14 | **Tinker Benches (free play)** | `sandbox/scienceBoards.ts` + test (new); `sandbox/boards.ts` (one list entry per land) | SC-07, SC-08 | no IndexedDB writes (spy test); never graded; axe clean | S |
| SC-15 | **E2E, axe, screenshots and performance** | `e2e/science-grove.spec.ts`, `science-canyon.spec.ts`, `science-wetlands.spec.ts`, `science-perf.spec.ts` (new); `scripts/mobile/fit-check.mjs` (science screens); `scripts/check-bundle-budget.mjs` (science entries) | SC-08 to SC-11 per land | §7.2 and §7.3 green on Linux and Windows | M |
| SC-16 | **NGSS citations and docs** | `docs/curriculum/ngss-k2-science.md` (new: each PE's exact wording, clarification and boundary, with URLs); `godot/README.md` (one line: science is React-only) | network access to nextgenscience.org (Q12) | every PE in §4.4 quoted from the official page; each boundary mapped to its `validate.ts` rule | S |
| SC-17 | **Size and evidence notebook** (the standing visualise-every-explanation rule) | `notebooks/science_engine.py` (marimo, new): DuckDB tables of items per variant, lines per area, assets per land and sim outcome tables, with sliders for items per variant and line length; one panel per column | SC-09, SC-13 | runs headless; every column has its own panel | S |

**Order.**

1. **Wave 1, in parallel:** SC-01, and SC-04 against a draft of `core/science.ts` (pure files, no shared edits).
2. **Wave 2:** SC-03 (one change: variants, schema and the dispatch door), then in parallel SC-02, SC-05, SC-11 and SC-12.
3. **Wave 3:** SC-06, SC-07, SC-09, then SC-09a and SC-09b (the Wave C areas only), SC-10 and SC-13.
4. **Wave 4:** SC-08, SC-14, then SC-15 for Grove and Canyon. Wave C ships here.
5. **Wave 5 (D2):** SC-09c, the D2 areas of SC-09a and SC-09b, SC-15 for Wetlands, SC-16 and SC-17.

**Wave C release gates.** All six Wave C areas play. Each item replays identically. Warm and cool always carry an icon and
a word. NGSS wording is verified (SC-16). Science mastery shows in the grown-ups' World key and the Progress report when the
reward spec lands it. axe reports 0 violations. The performance gate is green. The bundle is within budget.

---

## 9. Risks and open questions

### 9.1 Risks

| Risk | Mitigation |
|---|---|
| **Shared-file collisions** with the reading, math and reward specs: the `Answer` union, the lifecycle, `Stage.tsx`, the IndexedDB version and `Attempt` fields | §3.12 names one owner per seam. SC-01 and SC-02 are written so a shared engine-core package can absorb them. One coordinated v4 migration. |
| **Narration volume** (about 1,700-2,600 lines, 3.5-5.5 GPU hours) and the dependency on voicepacks | Lines are per variant, not per item. Wave C renders first. Until a pack renders, lines play in the device voice under voicepacks' pending rule. |
| **Art volume** (about 160 pieces plus states and icons) and 13 undrawn guides | Manifest-driven Blender renders; a name-tag fallback for pieces and faces; screenshots gate only completed areas. |
| **Prediction items feeling like a quiz** | Concrete predictions are never graded. Graded predictions are at most one item in three. A miss is framed as "a surprise" and always shows what happened. |
| **Guessing through reason cards** (pGuess 1/3) | The pGuess follows the card count. The evidence rule needs two kinds of graded step and a transfer item. |
| **Low-end phone performance** (the darkness mask, rain) | Static masks that change only on a move; particle caps; the 4× throttle gate. |
| **Children who cannot hear** Drum Hollow | Visible shaking, captions and the light version of signals. Every item is completable with sound off. |
| **Unverified NGSS wording and boundaries** | SC-16 is a release gate. Graders cite their rule ids, so a wording change touches one table. |
| **Sky content as the only astronomy in K-2** | The sky model is portable to a space land (the space spec). K-2 NGSS supports only the sun, moon and stars patterns and daylight, so anything more is ungraded curiosity content and must never gate. |

### 9.2 Open questions for Tyler (each has a default; if nobody decides, the default ships)

| # | Question | Recommended default |
|---|---|---|
| Q1 | In science lands, should the place's own animal give the hints, calm-down breaths and mastery celebration, instead of Newton, Zen and Journey? | **Yes.** The place's guide does all three in its own voice. Newton stays the Jungle's hint guide. This follows "every land has its own animals and voices", at no extra line cost, because science hint lines are per area anyway. |
| Q2 | May a picture prediction count as a miss when it does not match? | **Yes, at the pictorial tier only**, at most one item in three. It is framed as "It surprised us! Let's find out why", the outcome always plays, and the child then explains. Concrete-tier predictions are never graded. |
| Q3 | Add the `@capacitor/haptics` plugin so drums buzz on iPhone and iPad too? | **No new dependency for now.** Android WebView vibrates through `navigator.vibrate`; iOS relies on the visible shaking and captions. Revisit after Wave D2. |
| Q4 | Gentle volcano and earthquake cards at Washaway Banks? | **Include**, as gentle cartoons with no one hurt, behind a grown-up setting to hide them (expansion-plan Q10). |
| Q5 | Should a planted seed keep growing between visits? | **No.** Days are stepped by the child inside the item. Nothing changes while the child is away, so nothing can wilt from absence. |
| Q6 | Which areas open first? | **Wave C:** Needs Garden, Habitat Hills, Push Park, Warm Ledge, Glow Cave and Materials Market. **Wave D2:** the other seven. |
| Q7 | Rewire science prerequisites to live math skills until `data.sort_classify` and the sky's math prerequisites open? | **Yes**, with a test that lists each rewiring and when it reverts. |
| Q8 | How many journal entries to keep, and should they be in the backup file? | **30 per place, included in the backup file, never synced.** |
| Q9 | Keep Sun & Moon Hill in Rainy Wetlands, or move astronomy to Starlit Space? | **Keep it in the Wetlands for Wave D2.** The sky model is land-agnostic, so the space spec can move or copy it to Starlit Space later without engine work. |
| Q10 | Dress Hattie for the weather, or pack a bag? | **Dress Hattie.** Children enjoy dressing an animal, and it keeps the piece in its place. |
| Q11 | Must every sound item work with sound off? | **Yes**: captions, visible shaking and the light version of signals. |
| Q12 | NGSS wording must be quoted from nextgenscience.org, which this cloud session cannot reach (nor the CDE mirror). Allow `www.nextgenscience.org` in the session's network settings, or run SC-16 on your machine? | **Allow the host for SC-16**, so the check happens in CI-like conditions and the citations are committed with their URLs. |
| Q13 | Add a K-ESS3-3 "keep the river clean" variant at Washaway Banks? | **Yes, in Wave D2**, as a fourth variant (sort: what helps the river, what hurts it). It needs no new model. |
| Q14 | Should a child be able to say why out loud (microphone)? | **No.** Reason cards only. This matches the no-microphone decision for Waves A to C. |
