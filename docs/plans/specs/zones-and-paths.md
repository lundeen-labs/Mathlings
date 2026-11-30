# Zones and paths: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, 2026-11-29: *"what about outer space and learning about the universe.. and there's a lot
  more themed areas you're not including ... different zones need to stay within their zones but yet lead to other
  zones"*. His standing rules still hold: every number and piece belongs to its place; every land has its own
  animals, voices and painted art at the Jungle's level; every board gets Blender-rendered, environment-themed art.
- **Scope:** how each land stays whole (its pieces, cast, voices, sound, story and souvenir), and how the World pulls
  a child onward and across subjects: signposts, trips, arrivals, a "what next" recommender over the whole skill
  graph, errands that one land's friend asks and another land's friend finishes, return-home rituals, and the field
  journal as the thread through it all. Also an audit of the 14 lands and 64 areas against the K-2 standards, with
  new lands and areas where there is a real gap or a strong reason to delight, including outer space.
- **Out of scope:** the reading engine (`docs/plans/specs/reading-engine.md`), the science engine
  (`docs/plans/specs/science-engine.md`), the math engine upgrade (`docs/plans/specs/math-engine-upgrade.md`), the reward catalogue and earning rules (the
  rewards spec), voice packs (`docs/plans/specs/voicepacks.md`) and music and effects
  (`docs/plans/specs/audio-music-sfx.md`). This spec defines new kinds for the reading and science engines to build
  (§4.8) and names every shared seam (§3.13). It does not design their insides.
- **Reads with:** `CLAUDE.md`, `docs/product/world-design.md`, `docs/design/story-bible.md`,
  `docs/curriculum/architecture.md` §2-§3, `docs/product/expansion-plan.md` §2-§8, `story/lands.ts`,
  `story/skills.ts`, `story/progress.ts`, `world/graph.ts`, `world/state.ts`, `shell/session.ts`, `shell/App.tsx`.
- **Supersedes:** world-design §4 "arrive_land after the previous land is helped" and the order-based "next land"
  lines; story-bible §2's "the Star Rocket is built from every souvenir" (already fixed in world-design §7.5, not yet
  in `story/lands.ts`); Starlit Space as a Grade 3 math land (§4.3, owner question Q1).

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the critique and is **binding**: where it disagrees with a later section it wins, and where it
disagrees with the whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md`) the plan wins. The ZP packages in §8
keep their scope and gates but run inside the plan's packages: W1-SESSION (ZP2), W1-STORY (ZP4 and the W1 part of
ZP5), W1-NAV (ZP1, ZP3, ZP7's core, ZP12's Rest), W2-WORLD (ZP5), W2-NAV (ZP8-ZP12), W1-VOICE (ZP14, made incremental),
W1-QA (ZP15's infrastructure). ZP13 is dropped: the space spec's SU-08 replaces it.

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | Review calls press on the child's feelings | Plan D14. Review and visit calls are news or curiosity from the friend ("Shelly found new shells at Shell Beach"), never a need. The heart badge is removed; the one review symbol is the reward spec's napping little star. At most one spoken review call per local day across all pages; a "Not now" on any offer silences that offer for the day. The copy lint bans "miss you", "missed you", "lonely", "sad", "waiting for you", "need you" and "come back" in calls. Radesky et al. 2022 (JAMA Network Open, doi 10.1001/jamanetworkopen.2022.17641) is cited in §2.1 and §5.3. | W1-STORY, W1-NAV, W1-REWARD |
| H2 | Exponential narration enumeration | ZP4 adopts voicepacks VP17: every beat is a list of pieces with one speaker each, and no piece names two places. The next-friend hand-off is the next guide's own clip, one per place. `allStoryPieces()` is linear; a test bounds it under 50 ms with every place live. The `land:<land>@story` tags in §6.3 become `story`. | W1-STORY, W1-VOICE |
| H3 | Starlit Space is designed twice | §4.3 is reduced to a pointer: `docs/plans/specs/space-universe.md` is the design (Rocket Yard with Tardi the Water Bear, Planet Parade's Wonder Deck, graded `moon_shapes`, kind ids S22-S26, `fin_lengths` ending at Rocket Yard, the sky setting). ZP13 and the Spindle lines are dropped; §1.4, §4.8, §4.10, §6.1 and §6.2 follow the space spec's counts. Science Q9, this spec's Q1 and Q11 and space Q3 are one question, plan Q3. Science bridge lines are never spoken inside play: science bridges supply data to the recommender, and their words become offer calls. | W2-WORLD, W3-SPACE-A |
| H4 | First release and waves contradict dependencies | Re-derived in the plan: W1 delivers Z1 (exact-place pools), Z3 (moments in every land), L1 (a choice nearby), L4 (Rest), the recommender and hear-first; W2 delivers errands, signposts with badges and path lines, trips, the journal and the zone probe. ZP14 is incremental: each package registers its own line source in `audio/lineSources.ts` (W1-VOICE). The errand intro uses `preludeFor`, which W1-PLAY owns, so it no longer waits for science SC-02. The claim that the first release delivers "every rule" is withdrawn. | plan §6 |
| H5 | Ownership not split; `tsc` breaks; orphan files | New `StoryInput` fields (`here`, `arrived`) are optional with today's behaviour as the default. `session.current()` stays an `Activity` and `session.why()` is added beside it. Orphans assigned: `settings/settings.ts` and `SettingsView.tsx` (W2-REWARD, which adds every W2 setting), `parent/*` additions (W2-REWARD), `shell/App.test.tsx` key pins (each wave's shell package), `world/state.ts hostLine` (W1-NAV), `world/copy.test.ts` (W1-NAV), the rewards read-only helpers `errandsDelivered`, `wondersSeen`, `landsArrived` (W1-REWARD), `scripts/godot-data.ts` (W1-CONTENT), `rewards/rewardCatalog.ts` (W1-REWARD), `DRAWN_NATIVES` (W2-WORLD, then each land package), `world/land-maps.json` (W2-WORLD, then each land package). `RestView` is built in W1-NAV with the `rest` view. | plan §6 |
| H6 | A wonder place with no skills breaks readers | Plan C15: `countedPlaces(land)` excludes wonder places from helped, land-helped, stickers, the recommender, the World key and land dots; `openPlaceById` opens them without starting a graded session; story tests accept 0 skills for wonder places. `story/progress.ts` placeState and `rewards/rewardCatalog.ts` are assigned (W1-STORY, W1-REWARD). | W1-STORY, W1-REWARD |
| H7 | Errand items leak into mastery, packs and Godot | Every errand item carries the receiving `place`, so Z1 holds; `scopePool` serves an errand item only while its note is held. Errand items have `rung: null` in the manifest, so they never join a ladder. `scripts/godot-data.ts` excludes items with `errand`. Tests for each. | W1-CONTENT, W2-NAV |
| H8 | Errands are decorative; two grade the wrong skill; one fact is wrong | Rule: the receiving task can be solved only with the carried information, and it assesses the receiving skill. A validity test rejects an errand whose receiving item can be answered from the note's marks alone. `banana_count`: Shelly asks "Bring me as many shells as Beaker's bananas", and the note carries only the count. `drum_beats` is redesigned: the note says "come when it is dark" and Tucker's task is choosing lantern or drum and testing (1-PS4-4). `ten_hens` is dropped. `warm_rock` becomes "sun or shade?" (no midday claim; sunlit rock is warmest in the early afternoon). Z2 for notes: a note is a paper card drawn in the sender's land; the receiving item uses only the receiving land's pieces, so `plant_leaves` and `dino_eggs` draw the receiving land's objects. | W2-NAV |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | Exact-place pools can starve spaced review | A review offer for any due skill stays on every land page until taken (spoken at most once a day). ZP3 adds a simulation to the notebook: due reviews offered per week for learners who stay in one land; the gate is every due review offered within 7 days. Re-dressing a decayed prerequisite in the current land's look is plan Q25 (default no). |
| M2 | Taps start or travel at once; compass words | Every station and signpost has a hear-first ear button (≥ 56 px) that speaks the badge and the destination; the arrow highlights and shows the receiver's face. Compass words stay only in screen-reader labels, never in speech. |
| M3 | Too many badges | At most one badge per station and arrow, by priority note > review > pick > tricky; one review symbol (the napping star). A component test counts badges. |
| M4 | Rest depends on mastery events | Every visit is an adventure arc: 6-8 items, or the end of a place visit, ends with a Rest choice; mastery moments add to it. The §1.3 vignette is rewritten so Push Park is not helped on a first visit. |
| M5 | Narration count leaves out large sources | The inventory is produced by W1-VOICE's coverage script, not estimated. It counts next-friend pieces, next-door lines, Jungle guide hellos (7 places), the Star Map text, the Today summary and the Q1 re-voicing of the Reef's hints (862 items). The core floor is budgeted against voicepacks G18. |
| M6 | The zone probe cannot see what is drawn | The probe builds every item's scene through `scenes/*` at each tier and renders in happy-dom, reading `[data-skin]` and the Stage `pieceArt` sprite ids; it checks the land's sound scene against the audio spec. |
| M7 | Android Back has no plugin | `@capacitor/app` with a back-button handler in `shell/useWorldNav.ts` (back = up one view; on the World map it asks the grown-up gate before exit). W1-QA owns `package.json`; W1-NAV owns the handler; the APK check runs `mobile:sync`. |
| M8 | The copy lint contradicts content | Banned are time-pressure phrases ("hurry", "quick, before", "last chance", "time is running out"), not single words; the guide's sound word is exempt from the length rule; the lint runs over the reused hellos. |
| M9 | Reading lands cite standards wrongly; no builder | Bone Hall drops RI.K.6 (labels and captions are RI.K.7 and RI.1.5); picking a picture does not claim SL.K.3. Comprehension has one owner, W4-READ-COMP (plan §6.2). Takacs, Swart and Bus 2015 is cited for the read-aloud books. |
| M10 | Living dinosaur hosts | Dino Valley's guides are living animals with a fossil hobby: Tess the Tortoise, Peep the Chicken (a living dinosaur relative, with a sourced fact), Croc the Crocodile and Hero the Heron. Dinosaurs appear only in the books, fossils and the museum models (plan Q4). |
| M11 | The journal's map and day limits form a collecting loop | The Star Map draws only paths walked and notes delivered, never empty slots or faint unwalked paths. A sender offers its note whenever it is eligible at the end of a visit, so offers are predictable. §5.3: day-based limits are never shown or hinted to the child. |

### Low issues

The current-state paragraph now says 7 Jungle and 4 Reef places play; `pearl_tower` goes Reef to Jungle and its note
shows tens sticks and ones dots (or says the number only). Named lazy chunks and budgets for the journal tabs,
RestView, NoteCard and the recommender data are in plan C17; today's attempts are read through the `byTs` index; a
Lighthouse run covers launching into a non-Jungle land. The journal has 4 tabs (Today, Star Map, Notes, Lands; the
subject pages, Wonders and My tests sit inside Lands) so it fits 667 px. Far offers are spoken by this land's host
("Kip at the waterfall has something for you"). More themed lands open through the plan's new-land checklist (§9).

---

## 0. In one paragraph

Each land is a closed world. A place plays only its own items, drawn in its own pieces, guided and hinted by its own
animals, with its own sounds. A story moment pops up only in the land the child is in. Only one thing crosses a
border: the **field journal**, with its notes, stamps and Star Map, voiced by the storyteller. The World still pulls
the child onward, in five ways. **Signposts** say what lies past each arrow. A deterministic **recommender** offers up
to three choices: one here, one next door, and at most one farther away (a note to deliver, or a friend who misses
the child). The friend calls in their own voice, and the child is free to choose anything else. **Errands** are notes
that one land's friend writes and another land's friend uses: a rain tally from the Wetlands becomes a picture graph
in Sky Isles, and the beats of a word clapped at the Waterfall become a drum message in Tinker Canyon. **Arrivals and
returns** follow the map, not the old saga order. A **Rest** ritual gives every session a calm end. Outer space
becomes a real K-2 science land: the sun, moon and stars as seen from Earth, a rover workshop for engineering, and an
ungraded telescope of wonders. Two reading lands fill the biggest gap in the curriculum, stories and information
books: Folktale Farm and Dino Valley. Rewards stay where they are, earned by mastery alone: errands pay in story,
never in prizes.

---

## 1. Goal and the child's experience

### 1.1 Goal

- A child always knows **where they are** (one painting, one cast, one sound world) and **what they could do next**
  (a friend calling, a glowing arrow), without reading a word.
- A child who loves one subject is **invited**, never pushed, into the others, for a reason that makes sense in the
  story: a friend needs something.
- Repetition comes back **with a purpose**: a mastered skill is used again to help someone in another land, at the
  moment spaced retrieval says it is due.
- Every session can **end well**: a natural stopping point, a short goodnight, a page that shows what the child did
  today, and no lure to come back for a prize.

### 1.2 The eight rules

These rules are the design. Every section below implements one or more of them, and §7 tests each one.

| # | Rule | What it means in practice |
|---|---|---|
| Z1 | **A place plays only its own items.** | A session's pool is the items whose `place` is that place (Jungle regions: items with no `place` whose skills overlap the region). Review and stretch draw from the same pool. |
| Z2 | **Everything seen or heard in play belongs to the land.** | Pieces, boards, number looks, the guide, the hint-giver, the calmer, the celebration flyer, ambience and music. The only exception is the plain marks of the pictorial and abstract tiers (dots, sticks, numerals), which are land-neutral by CPA design. |
| Z3 | **Story moments belong to the land you are in.** | A pop-up moment (arrival, thanks, farewell, an errand) appears only in its own land. News about another land is never a pop-up. It shows as a call or a badge on the arrow that leads there. |
| Z4 | **Only the journal crosses borders.** | Notes, stamps and the Star Map travel with the child, drawn as plain paper with line icons and voiced by the storyteller. No piece from one land is ever drawn in another. |
| L1 | **There is always a choice nearby.** | Up to three offers. One is in this land if any area here plays. The others are one arrow away, except one farther offer (a note to deliver or a friend who misses the child), which shows only its first arrow. |
| L2 | **Every arrow says what is past it.** | The host names the path and the neighbour ("Down the river under the canopy! This way to Word Waterfall, for reading!"). |
| L3 | **Friends ask for each other.** | Errands link two lands, usually two subjects. Each half is a real graded item in its own place. |
| L4 | **Every road leads home, and every session can rest.** | A small house on the arrow toward the Jungle in every land; Newton's welcome home; a Rest button and a Rest offer at the end of each adventure. |

### 1.3 One session, minute by minute

A 6-year-old in Grade 1, playing on a tablet held sideways, in a release where Word Waterfall and Tinker Canyon play.
Yesterday the child stopped at Word Waterfall. `{name}` is the name a grown-up gave, said with the grown-up's
recording or an on-device voice.

| Time | Sees | Hears | Does |
|---|---|---|---|
| 0:00 | The app opens on Word Waterfall's painting, where the child stopped (Q5). Dash the Dipper stands by the land's title. | Dash: "Bob, bob! Welcome back, {name}!" | Watches. |
| 0:05 | Three badges. Kip's station at Drum Ledge wears a **star** (the pick). Rhyme Rocks wears a **heart**: Dash misses the child, because rhymes are due for review. The south arrow shows Bruno's face and the magnifier icon. A small **house** marks the west arrow, the way home to the Jungle. | Kip, in his own voice, from his station: "Rattle-tat! I am Kip the Kingfisher. Clap the beats with me!" (his existing hello). | Taps Kip's station. Any other station would get the same welcome. |
| 0:10-4:30 | Drum Ledge: a word picture, then log drums to tap once per beat. | Kip asks; the word is said in the Sound Voice; praise names the work ("You clapped one beat for each part!"). | Plays six items. One of them is "wood-peck-er", three beats. |
| 4:30 | Taps "← Map". A story moment opens over Word Waterfall's page (rule Z3: this land's moment). A paper **note** shows Kip's face and three drum marks. | Kip: "Tucker the Woodpecker sends drum messages in the canyon. Will you take him my three beats?" | Two big buttons: **I'll carry it** and **Not now**. Taps "I'll carry it". |
| 4:40 | The note folds and slides into the journal button (it simply appears there with reduced motion). The south arrow gains a **note** badge. | Storyteller: "Kip's note is in your journal." | Taps the south arrow. |
| 4:45 | | Dash: "Down the river into the canyon! This way to Tinker Canyon, for science!" | |
| 4:48 | A mine cart rattles across the screen in under 2 seconds. A tap skips it. With reduced motion or calm mode it is a 300 ms fade. | The `travel` sound (audio spec). | Waits, or taps to skip. |
| 4:50 | Tinker Canyon's red-rock painting. The north arrow, the way they came, glows for this visit. Drum Hollow wears a note badge. | First arrival in this land, so Bruno, the host, gives the land's arrival moment: "Welcome to Tinker Canyon! Here we test how things work." Then Tucker calls: "Rat-a-tat! Is that a note for me?" | Taps Drum Hollow. |
| 5:00 | The errand item, on Drum Hollow's own board: a hollow log drum and a woodpecker across the canyon. | Tucker: "A note from Kip! Three beats: wood-peck-er. Send it across the canyon!" | Taps the drum three times. The far woodpecker taps back three times, with visible shaking and a caption. The item is graded on `science.phys.signals`. |
| 5:30-8:00 | Two more Drum Hollow items, from the canyon's own pool. | Tucker's process praise. | Plays. |
| 8:00 | Back on the canyon page, Tucker's thank-you moment. The journal button sparkles once (nothing with reduced motion). | Tucker: "You carried Kip's beats all the way here! Now my friend knows the word." | Taps "Look in journal" or "Later". |
| 8:10 | The journal's **Notes** page: Kip's note now has two stamps, Kip's and Tucker's. The **Star Map** has a new dotted line from the Waterfall to the Canyon. | Storyteller: "You carried Kip's note to Tucker." | Closes the journal. |
| 8:20 | New offers. Push Park wears the star. The **up** arrow (the canyon's launch tower to Starlit Space) shows Nova the Bat. | Bruno: "Baa-bump! I am Bruno the Bighorn. Push it, or pull it?" | Plays Push Park until about 12:00. Every answer updates mastery as always. |
| 12:00 | After Push Park's adventure arc ends, Bruno's moment has a third button, **Rest**, beside "Keep going". | Bruno: "You pushed harder to roll farther!" | Taps **Rest**. |
| 12:05 | The canyon dims to evening; stars come out (a still picture with reduced motion). The journal opens on **Today**: the faces of Kip, Tucker and Bruno. | Bruno: "Baa... bump... Good night!" Storyteller: "Today you played with Kip, Tucker and Bruno. You carried Kip's note to Tucker." | Taps a face to hear that friend say thank you. One button remains: **Play again**. There is no countdown, no "come back tomorrow for", and nothing is lost by closing. |

What did not happen: nothing was locked, nothing was timed, no item from one land appeared in another, no prize was
promised for carrying the note, and no one was told to hurry.

### 1.4 Two shorter vignettes

**Today's build (only the Jungle and the Coral Reef play).** A Kindergartner counts eight bananas into Beaker's basket
at Banana Grove. Back on the Jungle map, Beaker asks: "Shelly is sharing shells at the reef. Will you take her my count
of eight?" The west arrow gains a note badge, and the beach path walk (the Jungle's vehicle, on foot) takes the child to
the reef. Shelly: "Click, clack! A note from Beaker! I have eight shells too. Two crabs want one each." The item is a
take-away within 10 on Shell Beach's own clams. This errand (`banana_count`, §4.9) can ship before any reading or
science land opens, and it proves the whole system with two lands.

**Outer space.** From Sky Isles a child takes the **up** arrow. The Star Rocket rises through the clouds. Lumi the Luna
Moth: "Flit, flit! You flew to Starlit Space!" Three offers. At Comet Slide, Nova the Bat says "Eep, eep! Where will the
sun be next?". At Planet Parade, Spindle the Cross Spider says "Let's build a rover that won't get stuck!". At Owl's
Telescope, Orbit the Owl says "Hoo-hoo! Look through my telescope!". The child picks the telescope: a Blender-rendered
Saturn turns slowly. Orbit says one true thing, "Hoo-hoo! Saturn wears rings of ice and rock," and nothing is asked. The
Wonder page of the journal gains Saturn. Then the child plays Comet Slide. A hill horizon sits under a sky window, and
a scrubber has eight stops from morning to night. The child drags the sun to where it is at midday. Stars appear only
at the night stops.

### 1.5 What a grown-up sees

- **World key** rows for the new lands, still behind the parental gate (numbers live only there).
- **Why this suggestion:** one sentence per offer, for example "Suggested because rhymes were mastered 9 days ago and
  are due for review."
- **Notes carried:** "Kip → Tucker (reading → science), delivered." This is a list, never a score.
- Two settings (Q5, Q6): "Open where we left off" or "Open at home", and "Offer a rest after each adventure" (on by
  default; it is an offer, never a stop).

---

## 2. Research basis

Checked with web searches this session unless marked "from memory".

### 2.1 Motivation, memory and stopping

| Finding | Source | What this spec does with it |
|---|---|---|
| Expected rewards tied to engagement, completion or performance undermined free-choice intrinsic motivation in 128 experiments (d = -0.40, -0.36, -0.28). | Deci, Koestner and Ryan (1999), *Psychological Bulletin* 125(6), https://pubmed.ncbi.nlm.nih.gov/10589297/ | Errands pay in story (a stamp on the note, a thank-you), never in a promised prize. No errand is offered as "do this to get X". The rewards spec must not attach a collectible to each errand (§3.13). |
| Choice raised intrinsic motivation, effort and perceived competence across 41 studies. The effect was strongest when 2 to 4 choices were made in a row, with diminishing returns from about 5. Choices between activities helped less than small instructionally irrelevant ones. | Patall, Cooper and Robinson (2008), *Psychological Bulletin* 134(2), https://pubmed.ncbi.nlm.nih.gov/18298272/ (the counts come from the abstract and a secondary summary; check the full paper before quoting numbers) | At most three offers at a time. The child also makes small, low-stakes choices (which note to carry, which friend to visit). A choice between activities is not assumed to motivate by itself. |
| Autonomy, competence and relatedness drive intrinsic motivation. | Ryan and Deci (2000), self-determination theory (from memory) | Autonomy: offers, never orders. Competence: offers follow the 75-85% success band. Relatedness: friends call the child, ask for each other and say thank you. |
| A young child's bond with a responsive character predicted faster, more accurate math, and transfer was better with socially contingent replies (N = 217, mean age 4.87). | Calvert et al. (2019), *Child Development*, doi 10.1111/cdev.13341; summary https://college.georgetown.edu/news-story/study-finds-childrens-math-learning-improves-by-interacting-with-intelligent-characters/ | Each friend calls in their own voice, reacts to the note the child brings, and remembers it in the journal. |
| Curiosity arises from a perceived gap between what one knows and wants to know. Children's scientific curiosity can be measured as a preference for uncertainty. | Loewenstein (1994), *Psychological Bulletin* 116(1); Jirout and Klahr (2012), *Developmental Review* 32, https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Scientific%20curiosity.pdf | Path lines name what is past an arrow but not all of it. A note is half a story that another friend finishes. Telescope wonders are shown, never quizzed. |
| Retrieval practice beat restudying for retention after 2 days and 1 week, although restudy felt better. | Roediger and Karpicke (2006), *Psychological Science* 17(3), https://pubmed.ncbi.nlm.nih.gov/16507066/ | A friend's visit and an errand bring a mastered skill back as retrieval (doing it), not re-teaching. |
| The best gap between study sessions grows with how long the memory must last, from about 20-40% of a 1-week delay to about 5-10% of a 1-year delay (over 1,350 learners). | Cepeda, Vul, Rohrer, Wixted and Pashler (2008), *Psychological Science* 19(11), https://pubmed.ncbi.nlm.nih.gov/19076480/ | The recommender's review term reads the existing retention model. Errands are re-offered only when the receiving skill is due. Expanding gaps for skills belong to the mastery and rewards work (§3.13). |
| Learning built into the core mechanic beat "sugar-coated" games, and children chose to play the integrated version about 7 times longer. | Habgood and Ainsworth (2011), cited in story-bible §2 (not re-checked) | The note's content is the receiving item's data (Kip's three beats become Tucker's three drum taps), not a token for a reward. |
| An integrated science and literacy curriculum showed gains in science vocabulary, with mixed results on other measures. | Cervetti, Barber, Dorph, Pearson and Goldschmidt (2012), *Journal of Research in Science Teaching* 49(5), doi 10.1002/tea.21015 (via secondary summaries) | Reading-to-science errands are built because they are good stories and plausible learning, not on a claim of large effects. |
| Natural stopping points and daily routines made screen-time transitions easier for children aged 1-5. Two-minute warnings made them worse. | Hiniker, Suh, Cao and Kientz (2016), CHI, https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/ | The Rest ritual and a Rest choice at the end of each adventure. There is never a countdown or a "time is nearly up" warning. |
| Most preschoolers kept watching when the next video launched by itself. | Hiniker et al. (2018), CHI, "Coco's Videos", https://faculty.washington.edu/alexisr/CocosVideos.pdf | Nothing starts by itself: no autoplay of the next area or the next land. Offers wait for a tap. |
| About one third of young children have extremely intense interests, which last 6 months to 3 years. | DeLoache, Simcock and Macari (2007), *Developmental Psychology*, https://pubmed.ncbi.nlm.nih.gov/18020834/ (the abstract does not list dinosaurs; press coverage does) | Each land's vehicle becomes a visible trip, a hook for children who love vehicles. Dino Valley is proposed as a high-delight host for information texts. |
| Learning trajectories: a goal, a path of levels of thinking, and tasks for each level. | Clements and Sarama (2004), summary at https://link.springer.com/referenceworkentry/10.1007/978-3-030-15789-0_72 | The recommender follows the skill graph's prerequisite order. It never jumps a child past what the graph says is ready. |
| Systematic phonics and phonemic awareness (National Reading Panel); Ehri's phases of word reading. | Cited and checked in reading-engine §2 | Folktale Farm and Dino Valley read aloud to the child, so comprehension and vocabulary grow while decoding is still being learned. |

### 2.2 The sky and space at ages 5 to 7

| Finding | Source | What this spec does with it |
|---|---|---|
| 1-ESS1-1: "Use observations of the sun, moon, and stars to describe patterns that can be predicted." The California clarification gives the sun and moon appearing to rise, cross the sky and set, and stars seen at night but not by day. One listing limits star patterns to that. | CA CDE, https://www2.cde.ca.gov/cacs/id/web/28982; NGSS page https://nextgenscience.org/pe/1-ess1-1-earths-place-universe (not fetched) | The graded sky content stays inside this boundary (§4.3). |
| 1-ESS1-2: relate the amount of daylight to the time of year, relative amounts only. | Recorded in the science spec and expansion-plan §6 | Daylight is compared as longer or shorter bars, never hours. |
| First and second graders (N = 63) learned an accurate description of apparent celestial motion in a planetarium program that used kinesthetic pointing. Star motion improved for only about half. Many first graders did not believe the sun and moon rise and set on opposite sides. | Plummer (2009), *JRST*, https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/ | Sky items take an Earth-based view (a hill horizon under a sky window), and the child drags the sun along its arc (a kinesthetic gesture). Star motion is not graded. |
| Children aged 6-11 drew flat, disc or "dual" earths in interviews. Later work argues some of this is an artefact of the method. | Vosniadou and Brewer (1992), *Cognitive Psychology* 24(4); critique Nobes et al., https://ueaeprints.uea.ac.uk/82846/7/2022_CUP_Nobes_Frede_Panagiotaki.pdf | "Earth is a ball" is shown, not tested: a turning 3D globe seen from the rocket window in the telescope wonders. |
| K-2 engineering design (K-2-ETS1-1 to 3: define a simple problem, sketch or build a solution where shape helps function, compare two designs by testing) and K-ESS3-3 (communicate solutions that reduce human impact) exist in NGSS. | https://nextgenscience.org/topic-arrangement/k-2engineering-design; NJ Kindergarten framework https://www.nj.gov/education/standards/stamp/docs/Framework_Kindergarten_Science.docx | These are the two science gaps in today's 13 areas. Engineering goes to Starlit Space's rover workshop; K-ESS3-3 goes to the Wetlands (§4.3, §4.6). |
| Planets, the sun as a star (5-ESS1-1), moon phases and seasons from orbit (middle school) fall outside the K-2 performance expectations (from memory; consistent with the science spec's recall). | NGSS grade 5 and MS ESS1 (not re-checked) | They are **wonders**: shown and spoken, never graded, never counted, never gating (§4.3). |

### 2.3 What the leading apps do: adopt, adapt, avoid

| App | What it does (checked) | Adopt | Adapt | Avoid |
|---|---|---|---|---|
| Khan Academy Kids | A personalised Learning Path that cycles math, language arts and social-emotional topics; a Library with original and nonfiction books; Kodi Bear narrates and hints; children collect bugs, hats and toys as they complete lessons. https://khankids.zendesk.com/hc/en-us/articles/360014856151 | Cycling across subjects; a library of information books. | Cycling becomes an **offer** to try a neighbour's subject, not a fixed path. | A collectible per lesson (overjustification). |
| Duolingo ABC | A linear phonics path; children cannot choose where to start; stories "dropped from the airship" are collected. https://www.commonsensemedia.org/app-reviews/duolingo-abc-learn-to-read | Short units that revisit earlier ones. | | A lock-step path (every area here stays open). |
| Teach Your Monster to Read | Islands as stages; four graphemes finish an island; rewards for each grapheme and each island; monster accessories. https://www.teachyourmonster.org/wp-content/uploads/2025/12/TYMTR1-gameguide-2025_KL_01.pdf | Places with a clear finish (a land's souvenir). | | Rewards per item. |
| Reading Eggs | Lesson maps; Golden Eggs as a currency spent in shops; critter cards per lesson. https://kb.readingeggs.com/3-rewards-systems | Progress visible on the map (our dots). | | Currency, shops, per-lesson critters. |
| DreamBox (K-2) | The child picks a theme, story and task, then plays lessons along a story path; lesson icons show the kind of activity; tokens in "My House". https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281610570899 | The child chooses the story to follow; icons that say what kind of play waits. | Errands are the "story path" across lands. | Tokens. |
| ST Math | Language-free puzzles; JiJi the penguin crosses the screen after each success and leads to the next puzzle. https://play.stmath.com/academy/courses/essentials/before_day_1/jiji_penguin | A character who reacts and moves the story on. | Our friend calls from the next station instead of walking the child there. | Restarting a level after two misses. |
| Toca Boca | "No rules, scores, timers or levels." https://tocaboca.com/magazine/open-ended-play/ | The telescope of wonders and free play. | | |
| Tinybop Explorer's Library | Working models of real things; "no rules, no levels"; built against gambling-style loops; meant to spark talk with parents. https://joanganzcooneycenter.org/2018/05/07/podcast-transcript-app-fairy-talks-to-tinybop/ | Wonders as explorable pictures; a co-play prompt for each land (the parent cards). | | |
| PBS KIDS | Characters carried across media. A transmedia math supplement raised preschool scores on the researchers' own measure but not on the standard REMA short form. https://ies.ed.gov/ncee/wwc/study/90092 | The same friends appear on the map, in play and in the journal. | | Claiming large learning effects for cross-media characters. |

---

## 3. Architecture

### 3.1 Where it sits

```
 story/lands.ts, story/skills.ts, world/graph.ts      data: lands, places, skills, paths (subject per land)
        │
 world/routes.ts  ── hops, first arrow, home arrow     pure, from WORLD_PATHS
 world/memory.ts  ── where the child has been          one settings key, Zod-checked, in the snapshot
        │
 world/recommend.ts  ── offers (≤ 3)                    pure, deterministic; reads mastery, retention, attempts, memory
 world/errands.ts    ── the errand catalogue            data; errandState.ts derives each errand's status
 story/progress.ts   ── beats, per land                 pure; gets the "next friend" from the recommender by injection
        │
 shell/useWorldNav.ts ── the glue (travel, beats, offers, notes, rest)   replaces inline code in shell/App.tsx
        │
 world/LandView.tsx, worldmap/WorldMapView.tsx, world/WorldView.tsx, world/BeatLayer.tsx, world/Signposts.tsx,
 world/Trip.tsx, world/RestView.tsx, story/journal/*  ── screens
        │
 shell/session.ts  ── a place-scoped pool (rule Z1), delivery of an errand item, and why each item was picked
```

Nothing here depends on a subject's engine. The recommender reads skills, places, lands and the attempts log. An
errand refers to items by id. The errand's intro line plays through the listen-first prelude that the science spec
adds to the player (§3.13).

### 3.2 Staying in the zone

**Z1, the session pool.** `shell/session.ts` changes how it scopes the pool. Today it filters by skill overlap, which
leaks another land's items into a place once two places share a skill (science §3.11 and reading §3.8 both ask this
spec to own the fix).

```ts
// shell/session.ts (changed)
export type SessionScope =
  | string                                                    // a Jungle region id or any place id (today's call sites)
  | { place: string; deliver?: { errand: string; note: string } };

/** The items a place may serve: rule Z1. Errand-only items are never in the pool. */
export function placePool(content: readonly Activity[], placeId: string): Activity[] {
  const region = REGIONS.find((r) => r.id === placeId);       // the Jungle's four stations carry no `place`
  if (region) return content.filter((c) => c.place === undefined && !c.errand && c.skills.some((s) => region.skills.includes(s)));
  return content.filter((c) => c.place === placeId && !c.errand); // every other place: exact match
}

// Session.current() returns { item, why } (math-engine-upgrade §3.10 table, ME-17). This spec adds one value:
//   why: "new" | "review" | "stretch" | "contrast" | "warmup" | "practice" | "note"
// "note" marks an errand item served to deliver a note. It is never shown as a label.
```

- `pickReview` and `pickStretch` use the same scoped pool. Cross-land review happens because the **child** moves (a
  friend's call, an errand), never because an item crosses a border.
- With `deliver`, the first item served is the errand item (`Activity.errand` matches), with `why: "note"`, then the
  normal pool.
- Warm-up items (math §3.14) carry the serving place, so they pass rule Z1 unchanged.
- An invariant test (§7.1) asserts that every item outside the Jungle carries a `place`, and that no item's `place`
  is a Jungle region.

**Z2, the zone manifest.** `world/zoneManifest.ts` lists what each land may show and say in play. A test walks
`CONTENT` and asks each subject's **zone probe** what an item draws. It fails the build when anything belongs to
another land.

```ts
// world/zoneManifest.ts (new)
export interface ZoneManifest {
  land: string;
  cast: readonly CastId[];          // who may appear or speak in play (the land's natives; Newton only in the Jungle, Q4)
  boards: readonly string[];        // board theme ids drawn here ("tide", "kelp", "clam", ...)
  pieces: readonly string[];        // concrete-tier piece skins drawn here ("shell", "bubble", ...)
  numberLooks: readonly string[];   // pad and number-line looks ("clam", "bubble", "lily")
  soundScene: string;               // the mixer's scene id for play here (audio spec SoundLandId)
}
export const NEUTRAL_MARKS = ["dot", "stick", "square", "pin", "numeral", "tally", "bar"] as const; // CPA marks, any land

// world/zoneProbe.ts (new): each subject registers how to read an item's look, without the world importing its engine
export interface ZoneUse { board?: string; pieces: string[]; numberLook?: string; cast: CastId[] }
export type ZoneProbe = (item: Activity, tier: CpaLevel) => ZoneUse;
export function registerZoneProbe(match: (item: Activity) => boolean, probe: ZoneProbe): void;
```

- The math probe (`world/probes/math.ts`) reads the functions in `game/guides.ts` and `game/story.ts` (`placeGuide`,
  `boardThemeFor`, `numberLineTheme`, `skinFor`) and `game/padArt.tsx` (`numberLookFor`) **read-only**. This spec
  never edits those files.
- The reading and science specs register their own probes from their theme records (`science/themes.ts`, reading's
  place themes).
- When an art agent adds a skin, the test fails until the skin is listed under its land. That is the point: **a jungle
  banana can never reach the reef unnoticed.**

**Z2, the cast in play.** Today Newton gives every hint, Zen offers breaths and Journey flies in at mastery in every
land (`game/guides.ts` `HINT_GUIDE`, `CALMER`, `MILESTONE`). The reading and science specs both ask that outside the
Jungle these roles go to the place's own guide (reading Q8, science Q1). This spec makes it a zone rule and asks the
same question once (Q4). The manifest test reads one constant, `CAST_STAYS_HOME`, so the rule turns on in one line once
Tyler answers.

**Z3, story moments.** See §3.7: `nextBeat` takes the land the child is in and returns only that land's moments.

**Z4, the journal.** See §3.9. A note is a `NoteCard` drawn from `NEUTRAL_MARKS`, plus a small neutral icon set and
the sender's face. It is never drawn with another land's pieces. The journal's voice is the **storyteller** (the
narrator whose voice stays human, `scripts/narration/PIPELINE.md`), which belongs to no land.

**Pictures named by words.** A picture card in a reading item (a banana in a rhyme set) is content, not a piece. It is
drawn in the receiving place's card style (a picture stone at Rhyme Rocks), so rule Z2 still holds.

### 3.3 The world graph

New lands, paths and the rocket links (content in §4.2). The data change is in `world/graph.ts` and `story/lands.ts`.
The code needs only what follows.

```ts
// world/graph.ts (changed)
export interface WorldLand {
  // ...id, subject, host, col, row...
  /** "later": beyond the v1 K-2 band (Grade 3). Shown as being painted while SHOW_UNBUILT_LANDS is on (Q9). */
  band?: "later";
}

// world/routes.ts (new): pure, from WORLD_PATHS only
export function neighbours(landId: string): string[];                 // one arrow away
export function hops(from: string, to: string): number;               // shortest number of arrows; Infinity if none
export function route(from: string, to: string): Signpost[];          // arrow by arrow; ties go to the earlier path in WORLD_PATHS
export function firstArrow(from: string, to: string): Signpost | undefined;
export function homeArrow(landId: string): Signpost | undefined;      // first arrow toward HOME_LAND; none in the Jungle
export function pathKey(a: string, b: string): string;                // "jungle|reef", sorted, for the travel memory
```

**Up and down paths** (the rocket) are drawn on the World map as a small rocket badge on both tiles, not as a trail
across the map. Two "down" arrows in Starlit Space stack on one edge, as world-design §4 already allows.

### 3.4 World memory

One settings key, Zod-checked, small and bounded. It is already carried by the backup snapshot, because
`persistence/transfer.ts` copies the whole `settings` store. **No IndexedDB migration is needed**, so this spec stays
out of the cross-spec v4 migration.

```ts
// world/memory.ts (new)
export const WORLD_MEMORY_KEY = "worldMemory";
export interface WorldMemory {
  v: 1;
  /** The land the child was last in: the app opens there (Q5) and the World map rings it. */
  land: string;
  /** Lands arrived in at least once, sorted: each land's arrival moment is said once, by its host. */
  arrived: string[];
  /** Paths walked, as pathKey()s: solid lines on the journal's Star Map. At most WORLD_PATHS.length. */
  walked: string[];
  /** Telescope wonders seen, with the local day, for the Wonder page and the Today page. Only grows. */
  wonders: { id: string; day: string }[];
  /** One row per errand ever accepted. */
  notes: NoteRecord[];
  /** The local day Newton last welcomed the child home (at most once a day). */
  homeDay?: string;
}
export interface NoteRecord {
  errand: string;
  round: number;                          // 0, 1, 2 ...: picks the note value in a fixed cycle, never at random
  note: string;                           // the note key written in the first land
  state: "carrying" | "delivered";
  offeredDay?: string;                    // the last local day it was offered: at most one offer a day per errand
  deliveredDay?: string;                  // for the Today page
}
export function loadWorldMemory(db): Promise<WorldMemory>;            // a fresh memory (land = HOME_LAND) when none or invalid
export function saveWorldMemory(db, m: WorldMemory): Promise<void>;
```

`currentLandId` in `shell/App.tsx` (a plain `useState` today) and `storyState().currentLand` (used to open the
journal) both give way to `memory.land`. `storyState().currentLand` stays for the saga's own use.

### 3.5 The recommender

`world/recommend.ts` is pure and deterministic. A static test bans `Math.random`, `crypto`, `Date` and `setTimeout` in
it, as `rewards/noVariableRatio.test.ts` does for rewards. It extends architecture.md §3.3 ("Newton's pick") from one
land to the World.

```ts
export type OfferReason = "new" | "review" | "note" | "continue" | "explore";

export interface Offer {
  placeId: string;
  landId: string;
  reason: OfferReason;
  hops: number;                     // 0 = this land
  arrow?: Signpost;                 // when hops ≥ 1: the arrow to take from here
  badge: "star" | "heart" | "note"; // star: the pick; heart: a friend misses you; note: a note is for them
  call: { text: string; speaker: CastId };  // the friend's own call, an enumerated line (§6.1)
  why: string;                      // one sentence for grown-ups
  score: number;                    // for tests and the notebook only
}

export interface RecommendInput {
  here: string;                                         // the land the child is in
  story: StoryState;                                    // live and helped places
  pKnown: Readonly<Record<SkillId, number>>;
  retrievability: Readonly<Record<SkillId, number>>;    // from mastery/retention.ts, now
  dueReview: ReadonlySet<SkillId>;
  recent: { places: readonly string[]; subjects: readonly Subject[] }; // newest first, from the attempts log (today)
  carrying: readonly NoteRecord[];                      // notes in the pocket
  playable: (placeId: string) => boolean;               // live place of an open land
}

export function recommend(input: RecommendInput): Offer[]; // 0 to 3 offers, best first
```

**Candidates.** Live places of open lands that are no more than one arrow away. Added to them: every place that is
owed a note, and the single most-forgotten place with a due skill, at any distance. Charted places and wonder places
are never candidates (the telescope is offered by its own station, §4.3).

**Score** (weights in one exported constant, so the notebook in §8 can explore them):

| Term | Value | Weight |
|---|---|---|
| fringe | readiness (product of prerequisite P(known), with prerequisites outside `SKILL_DAG` counted as 1) if at least 0.6 and the place has an unmastered skill; 0.3 × readiness below 0.6 (the on-ramp of architecture §3.3 still works there) | 0.40 |
| due | 1 − the lowest retrievability among the place's mastered skills that are due; else 0 | 0.25 |
| variety | 1 if the place's subject differs from the subject of most of the last 12 items today; plus 0.5 if not among the last 2 places played; capped at 1 | 0.15 |
| continue | 1 if played in the last session in this land and not yet helped | 0.10 |
| note | 1 if the child carries a note for it | 0.30 |
| distance | − hops | 0.10 |

**Selection.**
1. **Here:** the best place in this land, when this land has a live place.
2. **Next door:** the best place one arrow away. When a place of a different subject scores within 0.1 of the best,
   it wins: this is how the World leads across subjects.
3. **Farther:** the best note delivery or friend's visit two or more arrows away, when one exists.
4. The three are ordered by score. The first wears the **star**. A note offer wears the **note** badge whatever its
   rank, and a review offer wears the **heart**.
5. **Nothing ready, nothing due:** one `explore` offer, which is stretch practice in this land's best place. In
   Starlit Space it is the telescope.

The function is total. It returns an empty list only when no live place exists anywhere, which cannot happen once the
Jungle plays.

**What the child hears.** On arriving at a land page: first the host's arrival or "back" line, then the top offer's
call. That is never more than two lines. Then silence until the child taps something. Calls reuse existing lines
wherever possible: a "new" call is the guide's existing hello, and a "review" call is the existing visit-back line.
Only a note call ("Is that a note for me?") is new (§6.1). Once the child taps "Not now" on an offer, it stops speaking
for the session. It never repeats inside one visit.

### 3.6 Errands

An errand joins a place in one land (**from**) to a place in another (**to**). Both halves are ordinary graded items
of their own places. Only the note crosses.

```ts
// world/errands.ts (new): data only
export type NeutralIcon = "dot" | "tick" | "beat" | "drop" | "sun" | "cloud" | "leaf" | "egg" | "star" | "moon";
export interface NoteCard {
  from: CastId;                               // the sender's face
  marks: { icon: NeutralIcon; count: number }[]; // e.g. [{ icon: "beat", count: 3 }]; drawn as marks, never as pieces
  says: string;                               // storyteller caption: "Kip's note: three beats, wood-peck-er."
}
export interface NoteDef {
  key: string;                                // "beats3_woodpecker"
  fromItems: readonly string[];               // item ids in the first place whose completion writes this note
  toItem: string;                             // the errand-only item in the second place that uses it
  card: NoteCard;
  intro: string;                              // the receiving guide, before the item's own ask
}
export interface Errand {
  id: string;
  from: string;                               // place id
  to: string;                                 // place id, in another land
  notes: readonly NoteDef[];                  // finite; rounds cycle through them in order
  offer: string;                              // the sender's line: "Will you take him my three beats?"
  thanks: string;                             // the receiver's process praise: "You carried Kip's beats all the way here!"
}
export const ERRANDS: readonly Errand[];      // §4.9

// core/types.ts (changed): one optional field
export interface ActivityBase {
  // ...
  /** Present only on an errand-only item: served only to deliver this note (never in a normal pool). */
  errand?: { id: string; note: string };
}
```

**Lifecycle**, derived in `world/errandState.ts` from `WorldMemory`, the attempts log and which places are live:

| Status | When | What the child sees |
|---|---|---|
| dormant | either place is not live | nothing |
| ready | both live, and no note of it is being carried | nothing yet |
| offered | the child just finished a session in **from** that completed one of a note's `fromItems`, the errand was not offered today, and fewer than 3 notes are carried | the sender's moment on **from**'s land page (Z3), with **I'll carry it** and **Not now** |
| carrying | accepted | the note in the journal; a note badge on the first arrow toward **to** and on **to**'s station |
| delivered | the `toItem` was completed, with the note as its data | the receiver's thank-you moment in **to**'s land; two stamps on the note; a line on the Star Map |

- **Not now** costs nothing. The errand returns to `ready` and may be offered again on a later day.
- **Rounds.** A delivered errand becomes `ready` again for round + 1 only when the receiving skill is mastered and due
  for review, or on a later day after the child completes a sending item again. A round's note is the sending item's
  own value when it maps to one, else `notes[round % notes.length]`. There is no chance anywhere.
- **Notes never expire.** The pocket holds 3 (Q8). A fourth offer simply waits, and nothing is taken away.
- **Grading.** Each half updates its own skill's BKT, Elo and attempt log as usual, on the first try. The errand adds no
  extra mastery credit, so it cannot be farmed.
- **The receiving item's readiness.** An errand is offered only when the receiving place's skills have readiness of at
  least 0.6, or have been practised. The errand item follows the place's CPA policy (`effectiveLevel`), so a new learner
  meets it concrete.

### 3.7 Story moments in every land

`story/progress.ts` changes so that moments follow the map and the land the child is in.

```ts
// story/types.ts (changed)
export type BeatKind =
  | "prologue" | "arrive_land" | "first_visit" | "place_helped" | "land_helped" | "visit_back"
  | "note_offer" | "note_delivered" | "welcome_home";

export interface Beat {
  // ...key, kind, landId, placeId, speaker, lines...
  ask?: { say: string; button: string; placeId?: string; landId?: string };
  note?: { errand: string; note: string };   // note_offer and note_delivered show the card
  canRest?: true;                            // place_helped and land_helped show a third button, Rest
}
export interface Place {
  // ...
  /** A wonder place: no skills, never helped, never counted, never gating (Starlit Space's telescope). */
  wonder?: true;
}

// story/progress.ts (changed)
export interface StoryInput {
  // ...pKnown, dueReview, earned, bypassLocks, today...
  here: string;                                         // the land the child is in
  arrived: ReadonlySet<string>;                         // from WorldMemory
  visitedPlaces?: ReadonlySet<string>;                  // places with any attempt: first_visit is due for the others
  nextFriend?: (fromPlace: string) => Place | undefined; // injected from the recommender (no story → world import)
  notes?: { offer?: NoteRecord & { errand: Errand }; delivered?: NoteRecord & { errand: Errand } };
}
export function nextBeat(input: StoryInput, seen: ReadonlySet<string>): Beat | null; // only beats whose landId === input.here (Z3)
```

| Moment | Changes |
|---|---|
| `arrive_land` | Fires on the **first arrival by any route** (not "when the land of order − 1 is helped"). Spoken by the land's **host**, not Newton (Newton lives in the Jungle). On later visits the land page says the host's short "back" line once per visit, instead of repeating the arrival line (`world/state.ts` `hostLine` changes; today it repeats the arrival on every World-map visit). |
| `first_visit` | Declared today but never produced. Now: the first time a child opens a place, the guide's hello and the place's `need` play before the session, with **Let's help!** |
| `place_helped` | The ask names `nextFriend(place)`: the recommender's best place in this land or next door, not the next place in saga order. **Let's go!** to another land plays the trip, then starts that place. Shows **Rest**. |
| `land_helped` | Spoken by the host. Lines: the farewell, the souvenir, and the next-door suggestion. **Farewell lines are rewritten** so that none names a land that is not a neighbour: today 8 of them point along the saga order to lands with no path from there (§4.2). Shows **Rest**. |
| `visit_back` | Unchanged wording ("I miss you!"). It shows as a modal moment only in the place's own land, once a day. Elsewhere it is a heart offer on the arrow (§3.5). **Let's visit!** resolves any live place, not only Jungle regions. |
| `note_offer`, `note_delivered` | §3.6. |
| `welcome_home` | §3.10. |

`allStoryBeats()` (the narration enumeration) adds every (place, next-friend candidate) pair with the candidate in the
same land or one arrow away, the note moments of every errand and note, and the welcome-home lines. The set stays
finite and is rendered offline (§6).

`finishBeat` in the shell resolves `ask.placeId` through `openPlaceById` and `REGIONS`. Today it looks only in
`REGIONS`, so "Let's go!" toward Shell Beach does nothing.

### 3.8 Signposts, trips and arrivals

- **Badges on an arrow** (`world/Signposts.tsx`): **star** (the pick is past it), **note**, **heart**, and **house**
  (the way home). Each is a shape with a word in the label, never a colour alone. Labels read like "Go south to Tinker
  Canyon. Science. Five places. Tucker has a note waiting. The way home is west." Only one star exists on screen at a
  time.
- **The path line** (rule L2): before the existing "This way to X, for Y!" line, the host says the path's own words,
  for example "Down the river under the canopy!". Each line is built from `WorldPath.what`, rewritten for children
  where needed. Today `what` is only a mouse tooltip.
- **The vehicle trip** (`world/Trip.tsx`, `world/vehicles.ts`). The destination land's vehicle (`Land.vehicle`:
  raft, mine cart, balloon, Star Rocket) crosses a band of the destination's sky in under 2 seconds. A tap, Enter or
  Escape skips it. With reduced motion or calm mode it stays today's 300 ms fade. One Blender-rendered sprite per
  vehicle and a CSS transform: no physics and no frame sequence.
- **Arriving at the opposite edge.** After a signpost trip, the arrow back to the land the child came from wears a
  "came from" glow for this visit. Keyboard focus goes to the host, then the top offer, never to the back arrow.
- **The World map.** Lands with an offer glow, and the pick's land wears a star badge. The orange "here" ring
  (`HERE_RING`) follows `memory.land`. Up and down paths show as rocket badges.

### 3.9 The journal as the thread

`story/JournalView.tsx` becomes a tabbed book. Tabs are 56 px or more, each with an icon and a word, and paged without
scrolling. Everything is derived, except what `WorldMemory` holds.

| Tab | Shows | Derived from | Voice |
|---|---|---|---|
| **Today** | The faces of friends played with today, notes carried today, wonders seen today. No counts, no times, no "in a row". | Attempts with a timestamp from the local day (item to place through `CONTENT`), memory notes and wonders | Storyteller: "Today you played with Kip and Tucker." Tap a face: the friend's thank-you. |
| **Star Map** | The World as constellations. Each land is a constellation whose stars sit where its stages are on its painting (`world/land-maps.json`), so every land has its own shape. A star's shape is the area dot (ring, half or star). Walked paths are solid lines, unwalked ones faint dots. Delivered notes are dash-dot arcs with a small note icon. Two levels: tap a constellation (56 px) to open its stars, which fits a phone. | `storyState`, `landDots`, memory `walked` and `notes` | Storyteller names the land. Tap a star: that guide's hello. |
| **Notes** | Each note: the sender, the receiver, the marks, the stamps; the first arrow toward the receiver ("Take the south arrow"). | Memory `notes`, `routes.firstArrow` | Storyteller reads the card. |
| **Lands** | Today's land pages: stamps, the friend's fact, the souvenir. "Coming soon" lands show a **paintbrush, not a padlock** (today's journal draws `LockIcon`, against world-design §4). | `storyState` | The friend's fact on tap. |
| **Wonders** | The telescope pictures seen, each with Orbit's line. Only grows. | Memory `wonders` | Orbit's line on tap (the journal may carry a friend's voice, Z4). |

The science spec's "My tests" page mounts as one more tab slot (science §3.9). The journal opens on Today when
something happened today, else on the land the child is in.

### 3.10 Rituals: welcome back, welcome home, rest

- **Welcome back** (at launch, once). The app opens in `memory.land` (Q5). That land's host says "{sound} Welcome back,
  {name}!", composed like `audio/speakWithName.ts`: a template piece, the name, the rest. In the Jungle this is Newton,
  exactly as today.
- **Welcome home** (once a local day). On the first arrival in the Jungle from another land, Newton says "Welcome home,
  explorer! Look at today's page?", with **Yes!** and **Later**. Yes opens the journal on Today.
- **Rest.** A moon button sits on every land page, on the Jungle map and on the World map, and **Rest** appears in the
  place-helped and land-helped moments. The Rest view (`world/RestView.tsx`) does these things in order:
  1. The land's painting dims to evening behind a layer of still stars (no motion with reduced motion; no sparkle in
     calm mode).
  2. The host says a one-line goodnight.
  3. The journal's Today page shows, and the storyteller reads its one summary line.
  4. One button stays: **Play again**.
  There is no countdown, no "your friends will be sad", no "come back tomorrow for", and no automatic closing. The
  music goes to the mixer's quiet scene.
- **No warnings.** The app never warns that a session is ending (Hiniker et al. 2016). A grown-up who wants shorter
  sessions gets an offer to rest after each adventure (Q6), not a timer.

### 3.11 Shell wiring

`shell/App.tsx` is already the busiest file, and the audio, voicepack and reading specs each add lines to it. This spec
moves its world logic out into a hook instead of adding more.

```ts
// shell/useWorldNav.ts (new)
export interface WorldNav {
  memory: WorldMemory;
  landId: string;                       // memory.land
  offers: Offer[];                      // recommend(...) for landId
  beat: Beat | null;                    // nextBeat(...) for landId (Z3)
  trip: { landId: string; key: number; vehicle: VehicleId } | null;
  go(to: string, via: "signpost" | "world" | "offer"): void;           // trip, arrival, memory write
  startPlace(placeId: string, opts?: { deliver?: NoteRecord }): void;   // createSession with a place scope
  finishBeat(beat: Beat, choice: "go" | "later" | "rest" | "carry"): void;
  rest(): void;
  playAgain(): void;
}
export function useWorldNav(deps: { db; mastery; owned; settings; ready: boolean }): WorldNav;
```

`App.tsx` loses `currentLandId`, `trip`, `greetLand`, `openLand`, `endTrip`, `finishBeat` and the `beat` memo (about 60
lines). It gains one `useWorldNav` call, a `rest` entry in the `View` union, and props passed through (about 25
lines). The VP6 one-liners from voicepacks (telling the loader where the child is) then move into `useWorldNav.go`, so
they become one line in one place.

**A nav bar on every land.** `world/LandNavBar.tsx` gives every land page, the Jungle map and the World map the same
buttons: Journal, Rest, Grown-ups, and a slot for the rewards view, whose label the rewards spec owns. Free play
appears only on a land that has its own free-play boards, so the Jungle's math boards never open in the reef (Z2).
The math spec's practice entry (ME-19, "one entry line in `world/LandView.tsx`") goes into this bar's practice slot.
Today Journal, My Jungle, Free play and Grown-ups exist only on the Jungle map.

### 3.12 What stays subject-agnostic

| Generic (this spec) | Subject-specific (each engine) |
|---|---|
| Place-scoped pools, the `"note"` value of `why` | How an item is graded, hinted and drawn |
| Recommender: skills, readiness, retention, places, hops | Readiness rules inside a subject, such as reading's `servable(item)` (applied as a filter before the recommender sees a place) |
| Errand lifecycle, note cards, routes, badges | The errand items themselves (generated by each subject's families, §4.9) |
| Beats, rituals, journal tabs | The science journal page; reading's bookshelf |
| Zone manifest and test | Each subject's zone probe and theme records |

### 3.13 Seams shared with sibling specs

| Seam | Files | Owner | What this spec needs |
|---|---|---|---|
| Session pool scoping | `shell/session.ts` | **This spec (ZP2)**, as science §3.11, reading §3.8 and math §3.14 asked | Reading's `servable`, science's "retrieval items only for review" and math's warm-ups apply inside the scoped pool. ZP2 lands first; ME-17 and SC-10 rebase on it (`shell/session.ts` has one owner at a time). |
| Why an item was served | `shell/session.ts` | Math ME-17 (`current()` returns `{ item, why }`) | ZP2 adds the value `"note"`. |
| `Activity.errand` field | `core/types.ts`, `content/schema.ts` | ZP0 (one optional field) | Lands in the same change window as the engine-core `Answer` widening, so `core/types.ts` is touched once. |
| Listen-first prelude | `player/lifecycle.ts`, `useActivityMachine.ts`, `ActivityPlayer.tsx` | Science SC-02 | One hook `preludeFor(activity)`; ZP10 supplies the errand intro playlist. |
| The cast in play outside the Jungle | `game/guides.ts`, `player/ActivityPlayer.tsx` | Science SC-02, after Q4 | The zone test turns on with `CAST_STAYS_HOME`. |
| Rewards | `rewards/*` | The rewards spec | Read-only facts: `errandsDelivered(memory)`, `wondersSeen(memory)`, `landsArrived(memory)`. **Ask:** no collectible per errand or per visit; story is the payment (§2.1). |
| Journal pages | `story/JournalView.tsx` | ZP11 | Science SC-11 mounts "My tests" in a tab slot; reading's bookshelf likewise. |
| Narration lines | `audio/lines.ts` (VP1) | Voicepacks | One source call to `worldNarration()` (ZP14). Every new line is heard on the map → `core`, except in-play errand intros and in-land beats → the land pack. |
| Travel sound | the mixer | Audio spec | `travel` already plays the destination's motif. Optional request: a short vehicle sound per vehicle, below the speech band. |
| Vehicles and wonder art | `scripts/blender/` (being written by the piece-art agents) | Piece-art pipeline | New model files that use the kit **without changing it**, after the pipeline merges (ZP8, ZP13). |
| Sky model and science kinds | `scenes/sim/` sky model, science families | Science spec | Science §3.12 already says that moving astronomy to Starlit Space changes only the items' `place` and theme. §4.3 lists the variants. |
| Comprehension kinds | reading families (mini-book kit, picture cards, sequence) | Reading spec | Reading Q12 left comprehension and vocabulary for later. §4.4-4.5 define the areas and kinds (R17-R25). |
| Bridges between places | `science/bridges.ts`, `math/bridges.ts` | Science and math specs | Bridges become offers, not a second system. The recommender reads them as a small variety bonus between the two places (and math's "signpost joins them" flag picks the arrow that gets the badge). |

### 3.14 Platforms

| Platform | What it needs | Notes |
|---|---|---|
| Web PWA | `WorldMemory` in IndexedDB settings; vehicle and wonder sprites lazy per land; the top next-door offer's land voice pack and painting **prefetched when idle** (same origin, under the existing CSP `connect-src 'self'`) | No network beyond the origin. No geolocation and no real-time sky: the sky is always a simulation. |
| Installed desktop PWA (1440×900) | Keyboard first. Land page focus order: host, top offer, other stations, signposts clockwise, nav bar, globe. Enter on an arrow travels. Escape skips a trip and closes a moment ("Later"). | There is no browser back button, so "← Map" and the globe are always present. Hover never reveals anything a tap does not. |
| Capacitor phone (667×375) | Short-screen layouts: offers as one row of up to three guide faces at 56 px or more; nav bar on one row; Star Map in two levels; Rest view on one screen | **No local notifications**: `@capacitor/local-notifications` is never added, and no errand or visit ever reaches the child outside the app. Android hardware Back: activity → land page → World map. |
| Capacitor tablet (1180×820) | The same layouts as the iPad e2e project | The painting fills the page held sideways, as today. |
| Godot desktop | **Explicit non-parity.** Godot plays the Jungle only (CLAUDE.md, `scripts/godot-data.ts`). It gets no world graph, errands or journal tabs. | One line in `godot/README.md`. The `godot:data` drift test stays Jungle-only and green. |

---

## 4. Content

### 4.1 Coverage audit: K-2 standards against the 14 lands and 64 areas

**Math (Common Core K-2).** Coverage is nearly complete, but four skills already designed in
`docs/curriculum/architecture.md` §2 are not in `story/skills.ts`, so no place teaches them.

| Domain | Covered by | Gap |
|---|---|---|
| Counting and cardinality (K.CC) | Jungle: Banana Grove, Jaguar Rocks, Toucan Treetops; Reef: Octopus Cave (1.NBT.1) | none |
| Operations and algebraic thinking (K-2.OA) | Jungle: Lily Pond, Seesaw River, Hammock Hollow; Reef; Savanna (odd/even, arrays); Mountains (two-step) | `equality.unknown_position` (1.OA.8) is designed for Seesaw River, not charted |
| Base ten (K-2.NBT) | Jungle: Tower Cliffs; Reef: Octopus Cave; Mountains; Sky: Balloon Port | none |
| Measurement and data (K-2.MD) | Sky: Kite Ridge, Balloon Port, Sundial Peak, Cloud Meadow; Mountains: Summit Market; Jungle: Toucan Treetops (K.MD.3) | `measurement.attributes` (K.MD.1-2, heavier and lighter) designed for Seesaw River; `data.line_plot_whole` (2.MD.9) designed for Cloud Meadow, but only the Grade 3 line plot is charted, in Starlit Space |
| Geometry (K-2.G) | Desert | `geometry.position` (K.G.1, above, below, beside) designed for Oasis, not charted |

The fix is data, with no new land: chart the four skills at the places the math spec names (`equality.unknown_position`
and `measurement.attributes` at Seesaw River, `geometry.position` at Oasis, `data.line_plot_whole` at Cloud Meadow;
math-engine-upgrade §4). The math spec's packages own this change.

**Reading (Common Core ELA K-2).** The 16 reading areas are all Foundational Skills (RF). The other strands have no
home at all. This is the biggest gap in the World.

| Strand | Covered by | Gap |
|---|---|---|
| Foundational skills (RF) | Word Waterfall, Alphabet Orchard, Storybook Town | RF.K.1.a-c (follow words left to right, spaces between words) are only implied; the reading spec can add a variant at Act-It-Out Stage |
| Literature (RL): key details, retelling, characters, settings, events | none | **Folktale Farm** (§4.4) |
| Informational text (RI): key details, main topic, text features, comparing two texts | none | **Dino Valley** (§4.5) |
| Speaking and listening (SL): understanding a text read aloud, asking and answering | none | Folktale Farm (listening only; no microphone, ever) |
| Language (L): sorting words into categories, opposites, action words, position words | none | Folktale Farm |
| Writing (W) | none | Out of scope: composition would collect a child's own content. A later, ungraded "make a picture story" toy could cover some of it. |

**Science (NGSS K-2).** All but four performance expectations have an area.

| Grade | Expectations | Where | Gap |
|---|---|---|---|
| K | K-PS2-1, K-PS2-2, K-PS3-1, K-PS3-2, K-LS1-1, K-ESS2-1, K-ESS2-2, K-ESS3-1, K-ESS3-2 | Canyon (Push Park, Warm Ledge), Grove (Needs Garden, Habitat Hills), Wetlands (Weather Tower, Washaway Banks) | **K-ESS3-3** (reduce human impact) |
| 1 | 1-PS4-1 to 4, 1-LS1-1, 1-LS1-2, 1-LS3-1, 1-ESS1-1, 1-ESS1-2 | Canyon (Glow Cave, Drum Hollow), Grove (Family Nest), Wetlands (Sun & Moon Hill) | none, but the sky sits in a wet marsh |
| 2 | 2-PS1-1 to 4, 2-LS2-1, 2-LS2-2, 2-LS4-1, 2-ESS1-1, 2-ESS2-1 to 3 | Canyon (Materials Market, Warm Ledge), Grove (Seed Trail, Habitat Hills), Wetlands (Water Map Bay, Washaway Banks) | none |
| K-2 | K-2-ETS1-1, -2, -3 (engineering design) | none | **all three** |

**The universe.** The only astronomy in the World is one Grade 1 skill at Sun & Moon Hill in Rainy Wetlands. The land
named Starlit Space teaches Grade 3 rounding, elapsed time, line plots and number patterns, and none of it is about
space. K-2 NGSS supports only the sky as seen from Earth (1-ESS1-1 and 1-ESS1-2) plus the K-2 engineering practices.
The rest of the universe (planets, the sun as a star, the Moon's craters, astronauts) is beyond the band. It can be
shown as wonder but must not be graded.

### 4.2 Proposed lands and area changes

| Change | Subject | Why | Grid |
|---|---|---|---|
| **Starlit Space** becomes the land of the sky, space and building (§4.3). Its four Grade 3 math skills move to Observatory Peak (Q1). | science | Tyler's request; fills K-2-ETS1; gathers 1-ESS1-1/2 in one place with a fitting painting; a telescope of wonders for the universe beyond K-2 | row 0, col 3 (unchanged) |
| **Folktale Farm**, new (§4.4) | reading | RL, SL and L have no home | row 2, col 5 |
| **Dino Valley**, new (§4.5) | reading | RI has no home; dinosaurs are a classic intense interest | row 3, col 5 |
| **Sun & Moon Hill becomes Clean Pond Hill** in Rainy Wetlands (§4.6) | science | Fills K-ESS3-3; Moss the Turtle stays, and so do the area id and stage | unchanged |
| **Observatory Peak**, new, post-v1 (§4.7) | math (Grade 3) | Gives the Grade 3 finale skills a home that fits them | row 0, col 2, up from Snowy Mountains |
| Four math skills charted (§4.1) | math | Designed in architecture.md and the math spec, missing from data; the math spec's packages chart them | no grid change |
| Farewell lines rewritten | all | 8 of 13 farewells point to lands with no path from there: Coral Reef ("the clouds are calling us up"), Sky Isles, Sunny Desert, Snowy Mountains, Sunny Savanna, Polar Ice, Storybook Town, Tinker Canyon | data only |

**New paths** (25 in all, 50 arrows):

| # | From | Way | To | What (said by the host) |
|---|---|---|---|---|
| 20 | waterfall | east | farm | "Over the footbridge to the farm gate!" |
| 21 | town | south | farm | "Down the lane past the market to the barns!" |
| 22 | farm | south | dino | "Down the fern trail into the valley!" |
| 23 | canyon | east | dino | "Along the fossil trail out of the red rock!" |
| 24 | canyon | up | space | "Up the launch tower on the canyon rim!" |
| 25 | mountains | up | observatory | "Up the cable car to the summit dome!" |

**World counts after the change:** 17 lands (math 8, reading 5, science 4), 78 areas (math 35, reading 25,
science 18 including one wonder place), 25 paths, 50 arrows. The pinned tests in `world/graph.test.ts`,
`world/state.test.ts` and `story/story.test.ts` change with the data, and each new number is derived in a comment.

### 4.3 Starlit Space: the sky, space and building

**Revision 4:** this section is now a pointer. `docs/plans/specs/space-universe.md` is the single design of Starlit
Space: a K-2 science land of five areas (Comet Slide, Moon Garden, Star Bridge, Rocket Yard with Tardi the Water Bear,
and Planet Parade's ungraded Wonder Deck), kind ids S22-S26 (S21 stays the science spec's "dress for the weather"),
graded `moon_shapes`, the sky setting, the Star Rocket and the finale. The decision is the whole-game plan's D4 and
question Q3. The earlier text of this section (engineering at an unnamed place with Spindle the Cross Spider, 12
telescope wonders, a never-graded Moon) is withdrawn; ZP13 is dropped and the space spec's SU-08 replaces it. World
counts: 17 lands, 78 areas, 25 paths, as before.

### 4.4 Folktale Farm (reading: stories and words)

A sunny farm of red barns, hay bales, a duck pond, a wooden goat bridge and a vegetable patch. Every story is a gentle
public-domain folk tale, told by its own animal. The rule in story-bible §2 applies: no villain, no danger, no loss.
The troll learns to share the bridge, and no one is eaten.

| Place | Guide (new native) | Topic card | Skills (standard) | Kinds and variants | Pieces and board |
|---|---|---|---|---|---|
| Hen House | Henny the Hen | READING · Retell a Story | `reading.comp.retell` (RL.K.2, RL.1.2, SL.K.2) | R17 `story_sequence`: 3, 4 and 5 cards | Story cards pegged on a hen-house line; egg-basket slots |
| Goat Bridge | Barley the Goat | READING · Who, Where, What | `reading.comp.story_elements` (RL.K.3, RL.1.3) | R18 `story_who_where`: who, where, what happened | Character, place and event cards on the bridge rails |
| Clover Meadow | Daisy the Cow | READING · Listen & Answer | `reading.comp.key_details` (RL.K.1, SL.K.2, SL.K.3) | R19 `listen_detail`: who, what, why | Picture answers as daisies in the meadow |
| Wool Barn | Wooly the Sheep | READING · Word Sorts | `reading.vocab.categories` (L.K.5a, L.1.5a), `reading.vocab.opposites` (L.K.5b) | R20 `word_sort`: category, opposites pairs, odd one out | Hay-bale bins; word pictures as wool tags |
| Mouse Hole | Squeak the Mouse | READING · Action & Place Words | `reading.vocab.actions` (L.K.5d, L.1.5d), `reading.vocab.position` (L.K.1e) | R21 `act_word`: act it out, shades of meaning, in/on/under | Squeak and props in a barn corner; position slots in, on, under and beside the hay |

- **Stories:** The Little Red Hen (Henny), Three Billy Goats Gruff, told gently (Barley), The Enormous Turnip (Daisy),
  Stone Soup (Wooly), The Lion and the Mouse (Squeak), and The Tortoise and the Hare, which carries the app's process
  praise: steady work wins.
- **How it is told:** each story is read aloud by its guide, page by page, using the reading engine's mini-book kit.
  It is listening comprehension, so a pre-reader can play every area, and print is optional.
- **Prerequisites:** none for retell, details and word sorts. `story_elements` needs `retell`; opposites need
  categories. The gateway is `reading.comp.key_details`.
- **Land data:** host Henny; vehicle "a hay wagon pulled by a little red tractor"; souvenir "a golden storybook
  ribbon"; arrival "Cluck! Welcome to the farm. Every barn has a story."; farewell "Every story is told! Thank you for
  listening so well."
- **Why a farm:** farm animals are the classic picture-book cast, and they carry the most-told folk tales.

### 4.5 Dino Valley (reading: fact books)

A warm fern valley with a sleeping volcano far away (it never erupts), fossil cliffs, nests and a little field
museum. The guides are dinosaurs. Their facts come from natural history museums (Smithsonian NMNH, AMNH,
the Natural History Museum in London), each with a URL like every native's `factSource`. Every book is about
dinosaurs and fossils, so the land stays in its zone.

| Place | Guide (new native) | Topic card | Skills (standard) | Kinds and variants | Pieces and board |
|---|---|---|---|---|---|
| Fossil Trail | Trixie the Triceratops | READING · Fact Finding | `reading.info.key_details` (RI.K.1, RI.1.1) | R22 `fact_detail`: what, where, how | Fact cards on trail posts; answers as fossil stones |
| Bone Hall | Steggy the Stegosaurus | READING · Labels & Pictures | `reading.info.text_features` (RI.K.6, RI.K.7, RI.1.5, RI.1.6) | R23 `text_feature`: drag the label, pick the caption, what the picture shows that the words do not | A skeleton with label tags; caption plaques |
| Nest Hill | Maia the Maiasaura | READING · What Is It About? | `reading.info.main_topic` (RI.K.2, RI.1.2) | R24 `main_topic`: one page, two pages, pick the title | Nests with eggs as answer slots |
| Twin Book Bridge | Brachio the Brachiosaurus | READING · Same & Different | `reading.info.compare_texts` (RI.K.9, RI.1.9) | R25 `two_texts`: same or different, pick what only one book tells, match facts | Two fact books on a log bridge; matching pebbles |

- **Books:** about 8 short fact books (3-5 pages each), read aloud by the guides: Three Horns, Plates on My Back,
  Good Mother Nests, Long Neck, Long Lunch, Footprints in Stone, Bones Become Stone, Babies from Eggs, and Big and
  Small Dinosaurs.
- **Prerequisites:** text features, main topic and compare need `key_details`. The gateway is `key_details`.
- **Land data:** host Trixie; vehicle "a fern-green trolley along the fossil trail"; souvenir "a fossil footprint";
  arrival "Stomp, stomp! Welcome to Dino Valley. Every rock has a story."; farewell "You found every fact! The ferns
  wave goodbye."

### 4.6 Rainy Wetlands: Clean Pond Hill

`sun_moon_hill` keeps its id, stage and guide. Moss the Turtle's fact about painted turtles stays true.

- **Name:** Clean Pond Hill. **Topic card:** SCIENCE · Caring for Earth.
- **Skill:** `science.earth.care` (K-ESS3-3). Prerequisite `science.life.needs`, which is earlier in story order.
- **Kinds:** S24 `care_choice`, with variants `helps_or_hurts` (partition), `pick_fix` (the right fix for a problem)
  and `before_after` (which picture shows the pond after the clean-up).
- **Pieces:** litter pieces (cans, a plastic bag, a bottle), a recycling cart and a reuse jar, on a hill that slopes to
  the pond. The pond animals droop and never die (expansion-plan §6).
- **need:** "Litter rolls down the hill into the pond. Moss needs help." **thanks:** "The pond is clean! You chose ways
  to help." **catchphrase:** "Keep the pond clean, slowly." (today: "Watch the sky, slowly."). Moss's roster role changes
  to match.
- `wetlands.teaches` drops "patterns of the sun, moon and seasons".

### 4.7 Observatory Peak (post-v1, Grade 3)

A snowy summit with a white observatory dome and cable car, charted only, shown as being painted (Q9). It receives the
four Grade 3 skills, each in its own area:

| Area | Skill |
|---|---|
| Telescope Dome | `base_ten.round` |
| Star Clock | `time.elapsed` |
| Snow Gauge | `data.line_plot` |
| Star Steps | `operations.patterns`, the land's gateway |

Proposed natives, for later: Glide the Flying Squirrel, Pika, Ermine and Nightjar, all mountain animals. Its painting,
art and voices wait for the Grade 3 decision. Its only job now is to give those skills one honest home, since
`story/story.test.ts` requires one.

### 4.8 New kinds handed to the engines

Each kind is built by its subject's engine, on its renderer families and answer shapes (reading §3.4.3; science §3.4).
This spec fixes only what the child does, the skill, the standard and the place.

| Id | Kind | The child... | Answer | Family | CPA |
|---|---|---|---|---|---|
| R17 | `story_sequence` | hears a story, then puts 3-5 picture cards in order | `sequence` | mini-book kit + sequence slots | pictures → pictures with one word → printed sentence strips |
| R18 | `story_who_where` | after a story, picks who it was about, where it happened, or what happened first | `pick` | picture cards | pictures → pictures with labels → word cards |
| R19 | `listen_detail` | hears one page, answers a who, what or why question by picking a picture | `pick` | picture cards | as R18 |
| R20 | `word_sort` | sorts word pictures into category bins, pairs opposites, or finds the odd one out | `partition`, `pairs`, `pick` | sort bins | pictures → pictures with words → words |
| R21 | `act_word` | picks the animal acting out a word, the strongest of three verbs, or puts Squeak in, on or under the hay | `pick`, `setup` | stage with props | concrete scene → picture → word |
| R22 | `fact_detail` | hears a fact card and picks the detail | `pick` | picture cards | as R18 |
| R23 | `text_feature` | drags a label to a part, or picks the caption | `pairs`, `pick` | label slots | pictures with spoken labels → printed labels |
| R24 | `main_topic` | picks what a page or book is mostly about | `pick` | picture cards | as R18 |
| R25 | `two_texts` | hears two fact cards and marks same or different, or picks what only one tells | `pick`, `pairs` | two-card board | as R18 |
| S21 | `problem_pick` | watches a short scene (the rover sinks in sand) and picks the picture of the problem | `pick` | science "pick" family | act → picture → chart |
| S22 | `build_for_job` | chooses a part (wide wheels, a pointy nose), presses Go, and watches a lookup-table outcome | `setup` | science "run" family | act → predict from a picture → read the result chart |
| S23 | `test_two` | runs two designs and reads which went farther on a bar chart, then picks the better one for the job | `pick` | "run" + "read a chart" | act → picture → chart |
| S24 | `care_choice` | sorts actions into helps or hurts the pond, or picks the fix | `partition`, `pick` | science "sort" family | act → picture → chart |
| Sky variants | `sky_cycle:*`, `sky_sort`, `sky_order`, `daylight:*` | as the science spec's S18, split across three places | `setup`, `partition`, `sequence` | science "run" and "sort" | as the science spec |

Copy rules for every kind: the writing rules (story-bible §7) and `BANNED_CHILD_WORDS`, plus a new rule that no
errand, offer or call ever uses time pressure ("hurry", "quick", "before").

### 4.9 Errand catalogue

Two errands ship as soon as ZP9 lands, with only today's Jungle and Reef. The rest stay dormant until both their places
play. Every note value is finite, so every intro line can be rendered offline.

| Id | From (land · place · skill) | The note | To (land · place · skill) | Subjects | Arrows | Ships |
|---|---|---|---|---|---|---|
| `banana_count` | Jungle · Banana Grove · `number_sense.count` (count 5-10 bananas) | Beaker's face, N dots (5-10) | Reef · Shell Beach · `subtraction.take_away_10` (N shells, some taken away) | math → math | 1 | now |
| `pearl_tower` | Reef · Octopus Cave · `number_sense.count_120` (pearl path counts 23, 31, 34, 42, 47) | Inky's face, N as tally marks | Jungle · Tower Cliffs · `place_value.two_digit` (build N with tens and ones) | math → math | 1 | now |
| `drum_beats` | Waterfall · Drum Ledge · `reading.pa.syllable` (1-3 beat words) | Kip's face, beats, the word said aloud | Canyon · Drum Hollow · `science.phys.signals` (send the beats as a drum message) | reading → science | 1 | with Waves B and C |
| `rain_graph` | Wetlands · Weather Tower · `science.earth.weather` (a week's tally, 5 fixed weeks) | Hattie's face, drops, suns, clouds | Sky · Cloud Meadow · `data.picture_graph` (graph it; which weather came most?) | science → math | 3 | with Wetlands and Sky |
| `plant_leaves` | Grove · Seed Trail · `science.life.plant_growth` (sunny pot and dark pot) | Chip's face, leaves per pot | Jungle · Banana Grove · `number_sense.compare` (which pot has more?) | science → math | 1 | with Grove |
| `fin_lengths` | Sky · Kite Ridge · `measurement.length_units` (two fins in cloud units) | Albert's face, two bars of ticks | Space · Planet Parade · `science.eng.compare_designs` | math → science | 1 | with Sky and Space |
| `warm_rock` | Canyon · Warm Ledge · `science.phys.sun_warmth` (which rock is warm, and when) | Sunny's face, a sun and a rock | Space · Comet Slide · `science.space.sky_patterns` (where is the sun when the rock is warmest?) | science → science | 1 | with Canyon and Space |
| `ten_hens` | Waterfall · Rhyme Rocks · `reading.pa.rhyme` ("ten hens in a pen") | Dash's face, ten dots | Jungle · Lily Pond · `fluency.make_ten` (make ten for the hens) | reading → math | 1 | with Wave B |
| `wheat_seeds` | Farm · Hen House · `reading.comp.retell` (Little Red Hen planted wheat) | Henny's face, a seed | Grove · Needs Garden · `science.life.needs` (what does the wheat need?) | reading → science | 3 | with Farm and Grove |
| `dino_eggs` | Dino · Nest Hill · `reading.info.main_topic` (Babies from Eggs) | Maia's face, an egg | Grove · Family Nest · `science.life.parents_young` (which babies hatch from eggs?) | reading → science | 2 | with Dino and Grove |

Each errand item (`toItem`) is generated by its receiving place's own family, with the note value as its data, and
carries `errand: { id, note }`. It is validated like any item (schema, balance, misconception closure, hint coverage).
The note content must be the real data of the second task. That is the intrinsic-integration test in §7.1.

### 4.10 Art

| Asset | Count | How | Owner of the pipeline |
|---|---|---|---|
| Vehicle sprites for trips | 17 (one per land; the Jungle's is "on foot", drawn as Newton's footprints) | Blender, the piece kit's cel shading and ink outline, one view each, WebP at 2x | Piece-art pipeline (new model files only, ZP8) |
| Telescope wonder pictures | 12 | Blender: planets, the Moon, Earth as a ball, a comet, a floating astronaut animal, a web | ZP13 |
| Telescope prop and fifth stage in Starlit Space | 1 prop, 1 measured stage | Blender prop; the stage measured by hand in `world/land-maps.json` | ZP5, ZP13 |
| New land paintings | 2 for v1 (Folktale Farm, Dino Valley) + 1 later (Observatory Peak) | The local land-art pipeline (`scripts/sprites/generate.py land <id>`, `pack.py land <id>`; `docs/product/land-art-pipeline.md`) | ZP16 |
| New natives | 10 for v1 (Spindle; Henny, Barley, Daisy, Wooly, Squeak; Trixie, Steggy, Maia, Brachio) + 4 later | `scripts/sprites/cast.py` NATIVES entries and `queue_natives.sh`; name-tag face until drawn | ZP16 (and ZP5 for ids) |
| Boards and pieces for the new kinds | per area (§4.3-4.6) | Blender piece pipeline, environment-themed | The reading and science specs' art packages |
| UI icons (star, heart, note, house badges; note card; Star Map) | about 10 | Inline SVG in code | ZP8, ZP9, ZP11 |
| Rest view star layer | 1 per land | A shared SVG star layer over a dimmed painting; no new painting | ZP12 |

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility, surface by surface

| Surface | Requirement |
|---|---|
| Offers on stations | Badges are shapes (star, heart, note) with the meaning in the accessible name: "Drum Ledge. Kip the Kingfisher. Suggested." Never colour alone. At most one star on screen. A badge never shrinks a target below 56 px. |
| Signposts | 64 px arrows as today. Badges add to the label: "The way home is west." The "came from" glow is a still outline with reduced motion. |
| Story moments | **I'll carry it**, **Not now**, **Rest** and **Let's go!** are each 56 px or more, with an icon and a word. Escape means "Later". Every line is captioned. A moment never closes by itself. |
| Note card | Its accessible name reads the caption: "Kip's note: three beats, wood-peck-er." The marks are drawn shapes, and counts are said in words. No numerals on maps or notes (world-design §4). |
| Trips | Under 2 seconds; tap, Enter or Escape skips. Reduced motion or calm mode: a 300 ms fade. No flashing; the rocket's flame never flickers faster than 3 times a second. |
| Journal | Tabs are buttons in a tablist, with arrow keys between them. The Star Map's constellations are buttons (56 px) at the first level, and its stars at the second. A text list mirrors the map for screen readers: "Coral Reef: four places, one helped. Paths walked: to the Jungle." |
| Rest view | One focusable button (**Play again**) after the goodnight. The goodnight and summary are captioned. Calm mode: no sparkle. |
| Telescope | The picture turns only without reduced motion. Orbit's line is captioned. The next look is a button; nothing advances by itself. |
| Fonts | Atkinson Hyperlegible for all UI. Reading print in Folktale Farm and Dino Valley follows the reading spec (Andika, Q5 there). |
| Voice-first | Every offer, badge, note, journal card and moment speaks on tap. A pre-reader never needs to read to travel, carry a note or end a session. |

### 5.2 CPA

- Errand items follow their receiving place's CPA policy (`player/cpa.ts` `effectiveLevel`). A new learner gets the
  concrete tier, and a child who has mastered the skill gets pictures or symbols. Spaced retrieval through an errand
  therefore often lands on the abstract tier, which is the point.
- Note cards are drawn with pictorial marks only. They never pre-empt the receiving item's tier.
- New kinds (§4.8) each declare their three tiers: concrete → pictorial → abstract. For reading that means pictures
  → pictures with words → print. For science it means act → predict from a picture → read a chart.
- Wonders are explicitly outside CPA: they are pictures to look at, not a concept being taught to mastery.

### 5.3 The non-negotiables, one by one

| Rule | How this design keeps it |
|---|---|
| No timers | No countdowns, no expiring notes, no "before tomorrow". Trips are skippable animations, not something to beat. The sky simulation never reads the device clock. The once-a-day limits only reduce prompts; they never make anything disappear. |
| No punitive streaks | Nothing counts days in a row. The Today page shows today only, and an empty day shows nothing missed. A static test bans "streak", "in a row" and "days" counts in `world/` and `story/journal/` copy. |
| No leaderboards | No comparison with anyone. Notes are between two friends, not ranked. |
| No loot or variable-ratio rewards | The recommender, errand offers, note values and wonder order are all deterministic, and a static test bans randomness and the clock in those modules. Errands pay in story, never in a prize. |
| Process praise | Thank-yous name what the child did: "You carried Kip's beats all the way here!", "You chose ways to help." Never "smart" or "clever" (`BANNED_CHILD_WORDS`). |
| CPA per concept | §5.2. |
| Mastery-gated, never coverage-gated | Stamps, souvenirs and the Star Map's stars read mastery only. Errands, visits and wonders never unlock or gate anything. Every area stays open (`ALL_AREAS_OPEN`). Offers are suggestions. |
| COPPA-clean | `WorldMemory` holds ids and local days only: no name, no free text, no location, no recordings. It lives on the device and in the grown-up's own backup file. No push or local notifications. No third-party requests (the existing privacy e2e runs through every new flow). |
| Voice-first | §5.1. Every new line is enumerated and rendered (§6). |
| Accessibility-first | §5.1. Every new control is a real button with keyboard and pointer, 56 px or more, colour never alone, dyslexia-friendly fonts, reduced motion and calm mode honoured. |
| Motivation without compulsion | Repetition comes from competence (offers in the success band), relatedness (friends asking), autonomy (three choices, "Not now" free) and spaced retrieval (due skills and errand rounds). Nothing starts by itself (no autoplay), and every session has a calm end (Rest). |

---

## 6. Audio and narration

### 6.1 Line inventory

Every line is listed ahead of time by `world/lines.ts` `worldNarration()`, which `audio/lines.ts` calls once (VP1). The
pending-batch rule in `audio/lines.test.ts` covers lines whose places are not open yet. Line ids hash the text and the
speaker, so reused lines cost nothing.

| Source | Speaker | About how many | Heard → pack | New or reused |
|---|---|---|---|---|
| Path lines (rule L2) | each land's host, at each arrow | 50 | map → `core` | new |
| Signpost "This way to X, for Y!" | host | 50 | map → `core` | 38 reused, 12 new |
| Host "back" line ("You're back!") | host | 17 | map → `core` | new |
| Welcome back with name (template pieces) | host | 17 × 2 pieces | launch → `core` | 2 reused (Newton), the rest new |
| Welcome home | Newton | 2 | map → `core` | new |
| Offer calls: new, review, continue | guide | 0 | map → `core` | reused: the guide's hello and the visit-back lines |
| Offer call: note | each receiving guide | about 10 | map → `core` | new |
| First-visit moment (hello + need) | guide | about 70 needs | land after play → the land pack | the need lines are new as speech |
| Errand offer, thanks | sender, receiver | 20 | map → `core` | new |
| Errand intros (per note value) | receiver | about 55 | play → the receiver's land pack | new |
| Note captions, journal Notes and Today lines | storyteller | about 55 + 78 + 10 | shell → `core` | new |
| Rest goodnight | host | 17 | map → `core` | new |
| Rest summary frame | storyteller | 3 templates (composed from Today lines) | shell → `core` | new |
| Telescope wonders | Orbit | 12 | heard in Starlit Space and in the journal; the journal makes it `shell`, so the one clip goes to `core` ("core wins", voicepacks §2.4) | new |
| New land data (arrivals, farewells, hellos, needs, thanks for Starlit Space, Folktale Farm, Dino Valley, Clean Pond Hill) | hosts and guides | about 60 | map → `core`; after play → land packs | new |
| Rewritten farewells | hosts | 8 | land after play → land packs | new |

Total: about 600 new lines, about 25 minutes of audio. That is one evening of rendering on Tyler's GPU machine, in the
incremental render that voicepacks §6 designs. The books in Folktale Farm and Dino Valley (about 14 books, page by
page) are the reading engine's line source, not this spec's.

### 6.2 Voices for new speakers

New natives get a LibriTTS-R reader through `scripts/narration/pick_voices.py`, `energy` and `pace` rows in
`voices.json`, and the toon pass (`toon.py`), whose pitch rise is set by body size (voicepacks §6.4):

- Spindle: tiny, quick, curious.
- Henny: bustling, warm.
- Barley: gruff but kind.
- Daisy: slow, gentle.
- Wooly: soft, sleepy.
- Squeak: tiny, bright.
- Trixie: big and cheerful. Dinosaurs get the toon pass's smallest pitch rise, so they sound big but friendly, never
  scary.
- Steggy: big, careful.
- Maia: big, motherly.
- Brachio: slow and low, with a long "hello".

The storyteller keeps its human voice. Its new journal and rest lines are its first lines outside story moments.

### 6.3 Packs and the "heard" tags

- Map, launch and journal lines carry `map`, `launch` or `shell`, so they go to `core`. This follows voicepacks §2.1:
  the first thing heard in a land must not be the device voice.
- Errand intros carry `land:<receiver land>@<skill>`.
- First-visit and note-delivered moments carry `land:<land>@story`.
- The recommender prefetches the top next-door land's pack when idle (§3.14), so a call heard on the map is followed
  by that land's play lines already in place.

### 6.4 Sound effects requested from the audio spec

Each request lies outside the speech band, is optional, and has a caption:
- `note_fold`: a paper fold, about 300 ms.
- `star_light`: a soft chime when the Star Map gains a star. It plays when the journal opens, never during play.
- `rest`: the mixer's quiet scene plus one lullaby phrase from the land's motif.
- Vehicle foleys inside `travel`: raft splash, mine-cart rattle, rocket rumble, hay-wagon clop.

Every effect obeys the mixer's ducking rule: narration always wins.

---

## 7. Testing strategy

All unit tests are Vitest, co-located, and import `{ describe, it, expect, vi }` from `"vitest"`, as the repository
does.

### 7.1 Unit invariants (build-failing)

| Test file | Invariant |
|---|---|
| `world/routes.test.ts` | `hops` is symmetric. Every land is reachable from the Jungle. `homeArrow` points one step closer to the Jungle in every land except the Jungle. Up and down paths are paired. Ties are broken by path order. |
| `world/memory.test.ts` | Zod round trip. Invalid or missing memory gives a fresh memory with `land = HOME_LAND`. Sizes are bounded. A snapshot export then import keeps the memory. |
| `world/recommend.test.ts` | Over generated learner states (every subset of mastered skills for the open lands, three due patterns, each land as `here`): never more than 3 offers; at least one offer here when here has a live place; every `new`/`continue` offer at most one arrow away; at most one far offer, and it is a note or a review; never a charted, wonder or unopened place; same input gives same output; after 12 items of one subject with a ready neighbour of another subject within 0.1, the neighbour wins. |
| `world/recommend.static.test.ts` | No `Math.random`, `crypto`, `Date`, `setTimeout` or `performance.now` in `recommend.ts`, `errands.ts`, `errandState.ts` or `space/wonders.ts` (the `noVariableRatio` pattern). |
| `world/errands.test.ts` | For every errand: both places exist and are in different lands; there is a route; every `fromItems` and `toItem` id exists in `CONTENT` with the right `place` once its place is live; every `toItem` carries `errand`; every note value appears in the `toItem`'s data (intrinsic integration); note marks use `NeutralIcon` only; offer, thanks and intro lines are non-empty and pass the copy lint; at least half the errands cross subjects. |
| `world/errandState.test.ts` | Lifecycle transitions; at most one offer a day per errand; the pocket cap; rounds cycle in order; "Not now" loses nothing. |
| `world/zones.test.ts` | Z1: every non-Jungle item has a `place`, and `placePool` never returns another place's item. Z2: for every item at every tier, the probe's board, pieces, number look and cast are in its land's manifest or in `NEUTRAL_MARKS`; the cast check is on when `CAST_STAYS_HOME` is set (Q4). Z4: no note icon is a piece skin. |
| `shell/session.test.ts` | Pools are scoped by place; review and stretch stay in scope; `deliver` serves the errand item first with `why: "note"`; errand-only items never appear without `deliver`. |
| `story/progress.test.ts` (or the beats section of `story/story.test.ts`) | `nextBeat` returns only beats of `here` (Z3). Arrival happens once, on first arrival by any route, spoken by the host. `first_visit` is produced. `place_helped` and `land_helped` name a same-land or neighbour place. No farewell names a land that is not a neighbour (string check against land names). `allStoryBeats` is finite and includes the new moments. |
| `story/story.test.ts` | Updated counts (17 lands, 78 areas). A wonder place has `wonder: true` and no skills, and every other place has 1 to 5 skills. Every skill still has exactly one home. The story-order prerequisite rule holds for the moved and new skills. |
| `world/graph.test.ts`, `world/state.test.ts` | 25 paths, 50 arrows; per-land arrow counts; `worldLines()` count recomputed in a comment (1 + 16 pages + 50 arrows + 71 hellos + new lines). |
| `story/journal/derive.test.ts` | Today uses only today's attempts (an injected clock in the test, never in the module). Nothing counts days. The Star Map's star shapes equal `landDots`. Walked lines equal `memory.walked`. |
| `world/copy.test.ts` | Every new child-facing line passes `BANNED_CHILD_WORDS` and the time-pressure list ("hurry", "quick", "before", "last chance") and is 4-10 words per sentence (writing rules). "Quest" and "mission" never appear; the child word for an errand is "note" (`story/terms.ts`). |

### 7.2 End to end (Playwright with `@axe-core/playwright`), `e2e/zones.spec.ts` and `e2e/journal.spec.ts`

1. **Travel.** From the Jungle, take the west signpost. The trip plays (desktop) or fades (a reduced-motion context).
   The Reef's arrival moment shows once and is spoken by Shelly, not Newton. Leave and return: no arrival moment, one
   "back" line. The arrow back to the Jungle has the "came from" outline and the house badge.
2. **Offers.** On the Reef page exactly one star badge exists. Activating the starred station starts that place.
   Choosing another station starts it with the same welcome.
3. **Errand.** Complete a Banana Grove item that writes a note (a test hook seeds mastery so it is offered). Accept it.
   The note appears in the journal's Notes tab. The west arrow shows a note badge. At the Reef, Shell Beach serves the
   errand item first, with Shelly's intro caption. After it, the delivered moment shows, and the journal shows two
   stamps and a Star Map arc.
4. **Zone purity.** On the Reef's play screen there is no element with a Jungle piece skin (`[data-skin]` in the
   Jungle manifest) and, once Q4 is answered, no `[data-animal="newton"]`.
5. **Rest.** The Rest button opens the Rest view. Assert: no numerals, no countdown text, one focusable button.
   **Play again** returns to the same land.
6. **Resume.** Reload the page: the app opens in the land last visited (Q5 default) and its host says the
   welcome-back line.
7. **Keyboard only.** Tab order on a land page is host, top offer, stations, arrows clockwise, nav bar, globe. Enter
   travels. Escape skips a trip and closes a moment.
8. **axe** on the World map with glows, a land page with offers and badges, each journal tab, a note-offer moment, the
   Rest view and the telescope. Zero serious or critical violations.
9. **Privacy.** The existing zero-third-party-requests check runs across the whole errand flow.

### 7.3 Screenshots

Each screen is shot in the three sizes the brief names: the `phone-landscape` project (667×375, touch), the
`ipad-landscape` project (1180×820, touch) and a new `desktop-1440` project (1440×900). The screens are a land page
with three offers and badges, the World map with a pick, a note-offer moment, the journal's Today, Star Map (both
levels) and Notes tabs, the Rest view, and the telescope. Visual baselines exist for desktop today. This spec adds
phone and tablet baselines for these screens only, generated in the Playwright container, where text glyphs differ from
Windows. Today's Linux visual failures are a known glyph artefact (CLAUDE.md), so baselines are made and compared in the
same container. `npm run check:fit` adds the journal tabs, the Rest view and a land page with offers to its 6 phone
sizes.

### 7.4 Gates

| Gate | Command |
|---|---|
| Types, tests, lint, build, bundle budget | `npm run verify` |
| End to end and axe | `npm run e2e` (Linux container and Windows) |
| Fit | `npm run check:fit` |
| Narration coverage | `npm run narration:coverage` (voicepacks VP4) shows the new lines as pending until rendered |
| Knip | `npm run knip`: no unused exports from the new modules |

---

## 8. Work packages

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Each package lists the files it owns. Where two packages must touch one file, they land in sequence, and the table
says so. Sizes: S is up to 2 days, M up to a week, L more than a week.

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| ZP0 | Shared types | `core/types.ts` (`ActivityBase.errand`), `content/schema.ts` (its Zod field), `story/types.ts` (`BeatKind`, `Beat.note`, `Beat.canRest`, `Place.wonder`, `ask.landId`) | none; lands in the same window as the engine-core `Answer` change | `tsc` clean; schema tests; no behaviour change | S |
| ZP1 | World memory and routes | `world/memory.ts`, `world/routes.ts`, and their tests | none | §7.1 routes and memory tests; snapshot round trip | S |
| ZP2 | Stay in the zone: session scope | `shell/session.ts`, `shell/session.test.ts` | ZP0 | Pools by place; review and stretch in scope; `deliver` with `why: "note"`; reading, science and math filters plug in; lands before ME-17 and SC-10 touch the file | M |
| ZP3 | The recommender | `world/recommend.ts`, `world/recommend.test.ts`, `world/recommend.static.test.ts`, `world/calls.ts` (call line selection) | ZP1 | §7.1 property tests; deterministic; static ban | M |
| ZP4 | Story moments in every land | `story/progress.ts`, beats tests in `story/story.test.ts` | ZP0, ZP1 (ZP3 injected through `nextFriend`) | Z3; arrival once by any route, by the host; `first_visit`; neighbour-only next lines; `allStoryBeats` finite | M |
| ZP5 | World data | `story/lands.ts` (Starlit Space re-scoped, Clean Pond Hill, Folktale Farm, Dino Valley and Observatory Peak as charted, farewells rewritten, vehicle text), `story/skills.ts` (space, engineering, care and comprehension skills; Grade 3 skills rehomed; the math spec adds its own skills in its own blocks), `world/graph.ts` (3 lands, 6 paths, `band`), `world/land-maps.json` (Starlit Space's fifth stage), `game/characters/types.ts` and `game/characters/roster.ts` (new native ids and cards), count pins in `world/graph.test.ts`, `world/state.test.ts`, `story/story.test.ts`, `world/landMaps.test.ts` | ZP0; Q1, Q2, Q3, Q11 answered or defaulted | All data tests green with the new counts; no prerequisite from a later land; every skill one home | M |
| ZP6 | Zone integrity | `world/zoneManifest.ts`, `world/zoneProbe.ts`, `world/probes/math.ts`, `world/zones.test.ts` | ZP2; the piece-art pipeline merged (it reads `game/` functions read-only) | Z1, Z2 and Z4 green over all of `CONTENT`; adding a jungle skin to a reef item fails the test (a fixture proves it) | M |
| ZP7 | Navigation shell and moment layer | `shell/useWorldNav.ts` (+ test), `world/BeatLayer.tsx`, `world/OfferBadges.tsx`, `world/LandNavBar.tsx`, `world/LandView.tsx`, `world/WorldView.tsx`, `worldmap/WorldMapView.tsx`, `story/StoryMoment.tsx` (note slot, third button), `shell/App.tsx` (wiring) | ZP1, ZP3, ZP4 | App.tsx net shorter; moments on every land page; "Let's go!" opens any live place; nav bar everywhere; component tests for offers and badges. Lands in a quiet window agreed with audio ENGINE and voicepacks VP6, whose one-liners move into `useWorldNav.go`. | L |
| ZP8 | Signposts, trips, arrivals | `world/Signposts.tsx` (badges, path line, came-from), `world/Trip.tsx`, `world/vehicles.ts`, `world/TripVehicle.tsx`, `public/sprites/vehicles/**`, `scripts/blender/models/vehicles/*.py` (new files that use the kit unchanged) | ZP1, ZP5; the piece-art pipeline merged | Trips under 2 s, skippable, a fade under reduced motion; labels include badges; vehicle art reviewed by Tyler | M + art |
| ZP9 | Errands | `world/errands.ts`, `world/errandState.ts` (+ test), `world/errands.test.ts`, `world/NoteCard.tsx`, `content/errands/jungleReef.ts` (the two shippable errands' receiving items) and its one registration line in `content/index.ts` | ZP0, ZP2, ZP4, ZP7 | §7.1 errand tests; e2e 3 green with `banana_count` and `pearl_tower` | M |
| ZP10 | Errand intro in play | `world/errandPrelude.ts` and the `preludeFor` call in the player (one line, under science SC-02's prelude seam) | science SC-02, ZP9 | The intro plays before the ask, captioned, skippable by the first touch | S |
| ZP11 | The journal as the thread | `story/journal/TodayPage.tsx`, `StarMapPage.tsx`, `NotesPage.tsx`, `WonderPage.tsx`, `story/journal/derive.ts` (+ test), `story/JournalView.tsx` (tabs, a slot for science's "My tests", voice on tap, paintbrush instead of padlock), `story/StoryViews.test.tsx` | ZP1, ZP9 (notes); ZP13 for wonders (the tab is empty until then) | Derivation tests; axe on every tab; fits 667×375 | L |
| ZP12 | Rituals | `world/rituals.ts` (lines and rules), `world/RestView.tsx` (+ test), `shell/rituals.ts` (welcome back and welcome home, called from `useWorldNav`) | ZP7, ZP11 | e2e 5 and 6; no countdown text; once-a-day welcome home | M |
| ZP13 | **Dropped in revision 4** (the space spec's SU-08 replaces it). Was: Starlit Space wonders | `space/wonders.ts` (12 looks with NASA sources), `space/WonderWindow.tsx` (+ test), `public/sprites/wonders/**`, the telescope prop, Blender model files that use the kit unchanged | ZP5; the piece-art pipeline | Every fact has a source URL; nothing graded or stored except `memory.wonders`; reduced motion honoured | M |
| ZP14 | Narration sources | `world/lines.ts` (`worldNarration()`), `world/state.ts` (`worldLines()` extended), one source call in `audio/lines.ts` (VP1's file, one line) | ZP3, ZP4, ZP9, ZP11, ZP12, ZP13 | Every new line enumerated with speaker and heard tag; the pending-batch rule green; coverage lists them | S |
| ZP15 | End to end and pictures | `e2e/zones.spec.ts`, `e2e/journal.spec.ts`, `playwright.config.ts` (a `desktop-1440` project), screenshot baselines, `scripts/mobile/fit-check.mjs` (new screens) | ZP7-ZP12 | §7.2 and §7.3 green in the container and on Windows | M |
| ZP16 | New lands' art and voices | Paintings for Folktale Farm and Dino Valley (`scripts/sprites/generate.py` runs, `public/sprites/lands/{farm,dino}/`, entries in `world/land-maps.json` after ZP5), native frames (`cast.py` entries, `DRAWN_NATIVES` as each ships), voices (`voices.json` rows through voicepacks §6.4) | ZP5; the reading slices that build R17-R25 | Each land reviewed by Tyler at the Jungle's level of detail; the native test matches `public/sprites/` | L (GPU machine) |
| ZP17 | Docs, terms and the notebook | `docs/product/world-design.md` (§2 grid and paths, §3 lands, §4 movement, §8 build order), `docs/design/story-bible.md` (§2 lore, §6 moments, terms), `story/terms.ts` ("note" and "errand" terms; time-pressure words), `godot/README.md` (one line), `notebooks/zones.py` (marimo, reading a DuckDB table of offers produced by `scripts/world/export-offers.ts`: sliders for the score weights, a learner-state picker, one panel per column, Okabe-Ito colours) | ZP3 for the notebook | Docs match the code; the notebook runs and every column has its own panel (the standing "visualise every explanation" rule) | S |

**Order.**
- **Wave 1, in parallel:** ZP0, ZP1, ZP5 (on defaults if Tyler has not answered), and ZP17's docs.
- **Wave 2:** ZP2, ZP3, ZP4, ZP6.
- **Wave 3:** ZP7 (in an agreed quiet window for `shell/App.tsx`), ZP8.
- **Wave 4:** ZP9, ZP10, ZP11, ZP12.
- **Wave 5:** ZP13, ZP14, ZP15, ZP17's notebook.
- **With the reading and science slices:** ZP16, and the science spec's packages that build the sky variants and S21-S24.

**First shippable value.** ZP0-ZP4, ZP7, ZP9, ZP11, ZP12, ZP14 and ZP15 deliver every rule with only today's Jungle and
Reef: two errands, offers, moments on the Reef page, the journal and Rest. Every later land plugs in as data.

---

## 9. Risks and open questions

### 9.1 Risks

| # | Risk | Handling |
|---|---|---|
| 1 | Offers turn into nagging. | At most two lines spoken on arrival, then silence. "Not now" silences an offer for the session. At most one star on screen. Nothing speaks during play. |
| 2 | Errands feel like chores, or turn into prizes. | They are optional, never timed and never expire, and they pay in story. The rewards spec is asked not to attach a collectible per errand (§3.13). Notes are capped at 3 in the pocket so the list never grows into a to-do list. |
| 3 | A child gets stuck in one corner of the map. | Far offers (notes, friends' visits) show the first arrow. The house badge always points home. The globe is always one tap away. |
| 4 | `shell/App.tsx` conflicts with the audio, voicepack and reading work. | ZP7 lands as an extraction (net fewer lines) in an agreed window. Other specs' one-liners move into `useWorldNav`. |
| 5 | Moving the sky from the Wetlands to Starlit Space conflicts with the science spec's catalogue (S18 at Sun & Moon Hill, its bridge table). | The science spec already allows it (§3.12 there: "only the items' place and theme change"). Its bridges become recommender variety terms (§3.13). |
| 6 | Space facts go wrong or confuse young children. | Graded content stays inside 1-ESS1-1/2 with an Earth-based view (Plummer 2009). Wonders are never quizzed. Every fact needs a NASA source before it ships. |
| 7 | The art load grows: 2 paintings, 10 natives, 17 vehicles, 12 wonders. | Lands show as being painted until their art ships. Name-tag faces cover undrawn natives. Vehicles fall back to today's fade. |
| 8 | Narration volume. | About 600 new lines, mostly reused hellos and visit-back lines for calls; a pending batch until rendered; core-pack lines first. |
| 9 | Recomputed counts break many pinned tests at once. | ZP5 changes every pin in one commit, each new number derived in a comment. |
| 10 | Folk tales carry villains and danger. | Gentle retellings only (story-bible §2). Tyler reads each before it ships (Q13). |

### 9.2 Questions only Tyler can answer

Each has a default. If nobody decides, the default ships.

| # | Question | Default |
|---|---|---|
| Q1 | Should Starlit Space become a K-2 science land about the sky, space and building, with its Grade 3 math moving to a new post-v1 Observatory Peak? | Yes. |
| Q2 | Starlit Space's animals: keep the night animals (moth, owl, bat, firefly) as sky watchers, and add Spindle the Cross Spider for the rover workshop? | Yes. |
| Q3 | New reading lands: Folktale Farm (stories and words) after Storybook Town, then Dino Valley (fact books)? | Yes, in that order. |
| Q4 | Outside the Jungle, do the place's own animals give hints, breaths and the mastery flight, instead of Newton, Zen and Journey? This is the same question as reading Q8 and science Q1. | Yes. Newton hints only in the Jungle. |
| Q5 | At launch, open where the child left off, or always at home in the Jungle? | Where they left off, with the host's welcome back. A grown-up setting switches to "always at home". |
| Q6 | Offer **Rest** at the end of each adventure? A grown-up "offer rest after this many adventures" setting? | Rest is always offered at adventure ends. The setting exists, off by default, and only ever offers. |
| Q7 | Show ungraded space wonders beyond K-2 (planets, the Sun is a star, the Moon's craters)? | Yes, in the telescope only, never graded or counted. |
| Q8 | How many notes can the journal pocket hold? | 3. |
| Q9 | Show post-v1 Grade 3 lands (Polar Ice, Observatory Peak) on the World map as being painted? | Yes, as today's rule shows every land. |
| Q10 | Add a spoken path line before each signpost line (12 new arrows plus 38 existing)? | Yes. |
| Q11 | Turn Sun & Moon Hill into Clean Pond Hill (K-ESS3-3) with Moss the Turtle? | Yes. |
| Q12 | A second rocket path, up from Tinker Canyon to Starlit Space? | Yes. |
| Q13 | Which folk tales? | The Little Red Hen, Three Billy Goats Gruff (gentle), The Enormous Turnip, Stone Soup, The Lion and the Mouse, The Tortoise and the Hare, each read by you before it ships. |
| Q14 | Dinosaurs as Dino Valley's animals, with museum-sourced facts? | Yes. |

---

## 10. Sources

Checked this session unless marked "from memory". The repository sources are the files named in each section.

- Deci, Koestner and Ryan (1999): https://pubmed.ncbi.nlm.nih.gov/10589297/
- Patall, Cooper and Robinson (2008): https://pubmed.ncbi.nlm.nih.gov/18298272/
- Ryan and Deci (2000), self-determination theory: from memory
- Calvert et al. (2019): https://college.georgetown.edu/news-story/study-finds-childrens-math-learning-improves-by-interacting-with-intelligent-characters/
- Loewenstein (1994) and Jirout and Klahr (2012): https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Scientific%20curiosity.pdf
- Roediger and Karpicke (2006): https://pubmed.ncbi.nlm.nih.gov/16507066/
- Cepeda et al. (2008): https://pubmed.ncbi.nlm.nih.gov/19076480/
- Habgood and Ainsworth (2011): as cited in `docs/design/story-bible.md` (not re-checked)
- Cervetti et al. (2012): doi 10.1002/tea.21015 (secondary summaries only)
- Hiniker et al. (2016): https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/ and https://depts.washington.edu/chilllab/?p=178
- Hiniker et al. (2018), Coco's Videos: https://faculty.washington.edu/alexisr/CocosVideos.pdf
- DeLoache, Simcock and Macari (2007): https://pubmed.ncbi.nlm.nih.gov/18020834/
- Clements and Sarama (2004): https://link.springer.com/referenceworkentry/10.1007/978-3-030-15789-0_72
- National Reading Panel and Ehri's phases: as checked and cited in `docs/plans/specs/reading-engine.md` §10
- NGSS 1-ESS1-1: https://www2.cde.ca.gov/cacs/id/web/28982 and https://nextgenscience.org/pe/1-ess1-1-earths-place-universe (the NGSS page not fetched)
- NGSS K-2 engineering design: https://nextgenscience.org/topic-arrangement/k-2engineering-design; K-ESS3-3: https://www.nj.gov/education/standards/stamp/docs/Framework_Kindergarten_Science.docx
- Plummer (2009): https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/
- Vosniadou and Brewer (1992), and the critique: https://ueaeprints.uea.ac.uk/82846/7/2022_CUP_Nobes_Frede_Panagiotaki.pdf
- Skylab 3 spiders: https://www.airandspace.si.edu/collection-objects/spider-arabella-skylab-3/nasm_A19740484001
- Common Core ELA strands (RL, RI, SL, L) for Kindergarten: state reproductions, e.g. https://www.michigan.gov/documents/mde/ELA_Grade_K_388004_7.pdf (the official corestandards.org page not fetched)
- Khan Academy Kids: https://khankids.zendesk.com/hc/en-us/articles/360014856151-Teacher-Guide-Using-Khan-Academy-Kids-in-the-Classroom
- Duolingo ABC: https://www.commonsensemedia.org/app-reviews/duolingo-abc-learn-to-read
- Teach Your Monster to Read: https://www.teachyourmonster.org/wp-content/uploads/2025/12/TYMTR1-gameguide-2025_KL_01.pdf
- Reading Eggs: https://kb.readingeggs.com/3-rewards-systems
- DreamBox K-2: https://dreamboxlearning.zendesk.com/hc/en-us/articles/27281610570899
- ST Math: https://play.stmath.com/academy/courses/essentials/before_day_1/jiji_penguin
- Toca Boca: https://tocaboca.com/magazine/open-ended-play/
- Tinybop: https://joanganzcooneycenter.org/2018/05/07/podcast-transcript-app-fairy-talks-to-tinybop/
- PBS KIDS transmedia study and its WWC review: https://ies.ed.gov/ncee/wwc/study/90092
