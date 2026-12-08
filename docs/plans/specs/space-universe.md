# Starlit Space: the sky, space and the universe: design spec

- **Status:** design, revision 4 (2026-11-30: critique resolutions, see the section before §0); first written 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, 2026-11-29: *"And what about outer space and learning about the universe.."* in the same
  message as *"different zones need to stay within their zones but yet lead to other zones"* and *"the reward engine
  ... that will want kids to continue playing and repeating activities to sharpen their knowledge"*. His standing
  rules still hold: every number and piece belongs to its place; every land has its own animals, voices and painted
  art at the Jungle's level of detail; every board gets Blender-rendered, environment-themed art.
- **Scope:** what Starlit Space teaches and how it feels to play: its five areas, its graded science skills, its
  ungraded "wonder" toys about the universe beyond the K-2 standards, its animals and their true facts, its boards and
  pieces, the Star Rocket as the World's finale, its art, its narration, its tests and its build order. Also two
  placement decisions: where the Grade 3 math that lives in Starlit Space today goes, and whether the sky content
  leaves Rainy Wetlands.
- **Out of scope (sibling specs own these, and this spec plugs into their seams):** the science engine
  (`docs/plans/specs/science-engine.md`: answers, inquiry lifecycle, simulation framework, families, journal), zones,
  paths, the recommender, errands and the journal pages (`zones-and-paths.md`), rewards (`reward-engine.md`), voice
  packs (`voicepacks.md`), music and effects (`audio-music-sfx.md`), the math engine (`math-engine-upgrade.md`) and the
  reading engine (`reading-engine.md`).
- **Reads with:** `CLAUDE.md`; `docs/product/world-design.md` §2-§8; `docs/design/story-bible.md` §2, §7, §9;
  `docs/product/expansion-plan.md` §6-§8; `story/lands.ts` lines 731-818 (Starlit Space today) and 1381-1398 (Sun &
  Moon Hill); `story/skills.ts` lines 110-113 and 163; `world/graph.ts`; `world/land-maps.json`;
  `game/characters/roster.ts` lines 180-183; `scripts/sprites/cast.py` lines 117-120; `docs/product/piece-art-pipeline.md`.
- **Refines:** zones-and-paths §4.3 (Starlit Space). This spec keeps its direction and changes five details, listed in
  §0.2 with reasons. It also answers science-engine Q9 ("keep Sun & Moon Hill in the Wetlands, or move astronomy?"):
  move it.

---

## Revision 4 (2026-11-30): critique resolutions

This section answers the critique and is **binding**: where it disagrees with a later section it wins, and where it
disagrees with the whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md`) the plan wins. This spec is the one
design of Starlit Space; the zones spec's §4.3 now points here, and its ZP13 is dropped. The decision itself is plan
D4 and question Q3. Slices are re-cut: **Slice A** (Planet Parade's Wonder Deck and the parked Star Rocket) is
W3-SPACE-A, **Slice B** (Rocket Yard) is W3-SPACE-B, **Slice C** (Comet Slide, Moon Garden, Star Bridge) is
W4-SPACE-C.

### High issues

| # | Issue | Resolution | Plan package |
|---|---|---|---|
| H1 | Wonder toys cannot meet 56 px targets on a phone | No true scale on phones. **Line Up** compares planets two at a time (a pair on screen, a magnifier inset for the small one), with drawn size and hit size separate and true ratios told in speech ("Jupiter is about eleven Earths across"). The **orrery** starts planets at spread angles (one per 45°), keeps rings ≥ 56 px apart by drawing the outer planets on a second page, and offers a list of planet buttons beside the board. **Star Dots** spreads star positions for each figure while keeping its shape. Invariant 15 covers the orrery and every Star Dots figure at 667x375. | W3-SPACE-A |
| H2 | Slice A needs the science engine and later waves | Slice A is cut to what needs no science engine: the Wonder Deck at Planet Parade (orrery, Line Up as tap-to-pair using W1-STAGE's select-then-target, no `acceptsTags`; Star Dots; the Globe as a still picture with a Home Sky still inset, not `homeSkyScene`; Moon Hop; Telescope Looks) and the Star Rocket **parked at Planet Parade** until Rocket Yard opens. The Moon Diary moves to Slice C (Moon Garden) and uses science's `observations` store, which W1-DATA has created by then. The copy lint is `space/copyLint.ts`. Slice A needs Orbit and Lumi drawn (W3 GPU queue) and its part of the e2e. | W3-SPACE-A |
| H3 | Starlit Space can never be helped | Plan C15: `countedPlaces(land)` excludes Planet Parade from helped, stickers, the recommender, the World key and land dots; `openPlaceById` opens it without a graded session; the land is helped when its four graded places are; the land's host is explicit (`host: "lumi"` in `world/graph.ts`), never `livePlaces(land)[0]`. Tests: helped by the four graded places; Planet Parade gives no sticker; the host stays Lumi. | W1-STORY, W1-REWARD, W2-WORLD |
| H4 | Bundle gates cannot be met; install-time caching | Space content is its own lazy chunk (`content/lands/space.ts`, named budget ≤ 20 KB); the Wonder Deck and the rocket are a separate `space` chunk (≤ 25 KB), outside science's core budget. Space art is cached per land at run time (plan D13), not precached; "Ready for offline" fetches it. | W1-CONTENT, W1-QA, W3-SPACE-A |

### Medium issues

| # | Issue | Resolution |
|---|---|---|
| M1 | The southern-hemisphere transform is wrong | Star figures and any textured Moon **rotate 180°** in the south; a left-right mirror is used only for the sun-arc direction and for plain crescents. The e2e check is `data-sky-rotate`. The sky setting has three choices (north, south, near the equator); near the equator hides daylight-by-season items (plan Q13), and Star Bridge's grown-up copy says it pictures a mid-latitude place. |
| M2 | Grading routes on the model only | `science/dispatch.ts` routes on (model, ask); science's sky grader in `science/grade.ts` takes `sun_place`, `stars_place` and `cue`, and the space misconception tags move to `science/diagnose.ts`. One sky board: in Starlit Space places the space `homeSkyScene` is the board for the `sky` model (chosen by place); a test checks that every `sky` ask reaches exactly one grader and one board. |
| M3 | The prescribed code has circular imports | `s` and `guide` move to a leaf module `story/build.ts` (W2-WORLD) that `skills`, `lands`, `space` and `spaceSkills` import; `ChartedSkill` is imported from `story/types.ts`; a test imports `story/lands` on its own. |
| M4 | Abstract tiers use undefined charts | `SpaceReadSetup` adds `{ model: "sun_chart"; ask: "highest" \| "lowest" \| "which_time" }` and `{ model: "seen_when"; ask: "stars" \| "moon" }`, each with grading rows, tags, lines and art, and both join the closure test and invariant 10. |
| M5 | Concrete items are picture matching; the board shows the answer | The two sides are labelled by neutral landmarks (a tree on one side, a house on the other, swapped by the sky setting); the pattern taught is "the sun comes up by the tree". Concrete items predict first, then watch; pure matching items are ungraded `explore` runs. Cues use the child's own day (wake-up, lunchtime, bedtime); Nova's day is a scaffolded transfer item. |
| M6 | Five invariants fail on the spec's own content | `eng.changed-two` is dropped. The two corrections are rewritten: "From our hill, the sun seems to come up by the tree. Watch it climb." and "From our hill, start by the tree and follow the sun." FINALE_LINES use the `narrator` speaker, and `Beat.speaker` includes it (W1-CORE). Allowed hosts match by suffix (`animals.sandiegozoo.org`, `home.nps.gov`). |
| M7 | Fact and fiction line contradicted | "Real!" has a sound (a short motif and Orbit: "This is real!") and its own icon, a small photo-frame, not the magnifier. Real! facts are pictured realistically (a human astronaut; a photo-like station). The "no air in space" line is dropped from this land; the art notes say the ringed body at Planet Parade is story, not Saturn. |
| M8 | Engineering standards only partly taught | `rover.build` gains a build step (body, wheels, feet) and a "why does this shape help?" card (K-2-ETS1-2). `test_two` tests two designs on two grounds ("better on sand? on the hill?") to teach strengths and weaknesses (K-2-ETS1-3). The nose job is dropped until a cited source ranks the shapes. |
| M9 | Sibling hand-offs bigger than one line | §3.13 gains rows: science SC-09c drops Sun & Moon Hill's sky variants and `daylight` moves to Star Bridge; K-ESS3-3 is at Clean Pond Hill (agreed in science and zones revision 4); zones ZP11 and ZP14 depend on SU-08 instead of ZP13, and the static test scans `space/wonders/*`; W2-WORLD writes Starlit Space's data from this spec's `story/space.ts` instead of zones' inline block. |
| M10 | No repeat loop; five areas; looks never listed | Wonder looks come back on a fixed spaced schedule (days 1, 3, 7, 14 after first seen) with a new detail each time, never random, never counted, never required (plan C15). "Orbit asks, you point" is allowed as an ungraded game that records nothing. More space-themed areas (a Space Station holding ETS1 and `stars_night` transfer items) are a post-v1 candidate under plan Q10. Orbit's Sky Books are ungraded read-aloud books on the reading kit (plan §6.2). The 16 looks by id: `look_sun`, `look_moon_craters`, `look_earth_from_moon`, `look_mercury`, `look_venus_clouds`, `look_mars_red`, `look_jupiter_spot`, `look_saturn_rings`, `look_uranus_tilt`, `look_neptune_blue`, `look_space_station`, `look_milky_way`, `look_andromeda`, `look_comet_tail`, `look_moon_footprint`, `look_eclipse`; each needs one picture and two lines (an intro and a detail per re-look, 16 × 5 = 80 lines). |

### Low issues

`ConstellationId` moves into `core/space.ts`; SU-02 depends on W1-CORE's science types, not the reverse; invariant 1
splits (SU-01 checks each source URL is present, SU-15 checks the register); one shared `space/icons.tsx` with one
owner; the flash table lives in `space/flash.ts`, read by both packages. The Moon Diary shows entries only in the
order they were made, with no empty-day slots; invariant 14 takes the day and the frame clock from injected helpers.
Space copy uses curiosity, never "misses you". `stars_place` accepts any non-empty set of stars inside the evening and
night stops that includes a night stop. Co-play cards use the `CoPlayCard` shape, one per place, extras paged. The
mount table has one row per land (the fins are one part), and Observatory Peak contributes the telescope eyepiece.
The souvenir names match the reward catalogue (the Jungle's is the "Jungle helper" sticker). The Texas citation is
the 2021 science TEKS (to fetch under plan Q12), or Q5 rests on 1-ESS1-1 and Hobson et al. alone.

---

## 0. In one paragraph

Starlit Space becomes the land where a five-to-seven-year-old learns about the sky and space. What the K-2 standards
cover is **graded** and mastery-tracked like every other skill: the sun seems to rise, cross the sky and set
(1-ESS1-1); stars are seen at night and the Moon sometimes by day (1-ESS1-1); the Moon's shape changes in a pattern
that repeats (observation only); some seasons have more daylight than others (1-ESS1-2); and building and testing like
an engineer (K-2-ETS1-1, -2, -3), with landers, rovers and rocket noses. Everything beyond the band (planets, the Sun
as a star, Earth spinning, gravity, constellations, astronauts) is **wonder**: real, hands-on toys and true pictures
that a child can turn, line up, spin and join, but which are never graded, counted or required for anything. The
graded sky is always seen **from home** through a "Home Sky" window, because young children learn apparent motion from
an Earth-based view (Plummer 2009; Plummer and Krajcik 2010). The land's guides are real animals tied to the sky or to
spaceflight: a luna moth, a bat, a firefly and an owl that live by the sky's patterns, and a water bear (tardigrade)
whose relatives rode into space in 2007 and came home alive. The land keeps its story role. The Star Rocket stands in
the Rocket Yard and wears one souvenir from every land the child has helped, from the very first visit; it never
gates the trip. When every K-2 area in the World is helped, a calm finale plays once. The Grade 3 math that sits in Starlit Space
today moves to Observatory Peak, a post-v1 math land, and Sun & Moon Hill in the Wetlands hands its sky skill to
Starlit Space.

### 0.1 Decisions in one page

| Question | Decision | Why (section) |
|---|---|---|
| What subject is Starlit Space? | **Science**, one subject per land (world-design §7.1). | Tyler's request; the K-2 universe content is science (§2.1). |
| What is graded? | Seven skills: `science.space.sky_patterns` (gateway), `science.space.stars_night`, `science.space.moon_shapes` (new), `science.space.daylight`, `science.eng.define_problem`, `science.eng.shape_function`, `science.eng.compare_designs`. | NGSS 1-ESS1-1, 1-ESS1-2, K-2-ETS1-1/2/3; Texas TEKS Grade 2 (2017) for the Moon's appearance (§2.1). |
| What is wonder? | Planets and their order, sizes and speeds; the Sun is a star; Earth is a ball that spins; gravity on the Moon; star pictures (constellations); astronauts and the space station; comets; why the Moon's shape changes. | Beyond K-2 performance expectations (§2.1). Shown, explorable, never graded, counted or gating. |
| The five areas | Comet Slide (Nova the Bat, Day & Night), Moon Garden (Lumi the Luna Moth, Moon & Stars), Star Bridge (Twinkle the Firefly, Daylight & Seasons), Rocket Yard (Tardi the Water Bear, Build & Test, new id), Planet Parade (Orbit the Owl, Wonders). | §4.2. |
| Where does the sky appear? | Through a **Home Sky** window: the sky over a hill back home. Starlit Space itself is in space, where the sky is always black and stars always shine, which becomes a wonder fact, not a contradiction. | §3.6, §3.9. |
| Hemisphere | A grown-up setting, `north` (default) or `south`, mirrors Moon pictures, the sun's arc and the star pictures. No location is read or inferred. | §3.6. |
| The Grade 3 math | Moves to **Observatory Peak** (post-v1, Grade 3, charted only), as zones §4.7 proposes. | §3.17. |
| Sun & Moon Hill | Its skill `science.space.sky_patterns` moves to Comet Slide; the new `science.space.daylight` is homed at Star Bridge; the area becomes Clean Pond Hill (zones §4.6). Weather, Warm Ledge (sunlight warms, K-PS3) and Washaway Banks stay where they are. | §3.18. |
| The Star Rocket | One Blender rocket with one mount per land. A souvenir appears on it the moment it is owned, and never leaves. The trip to space never needs a souvenir. | §3.8. |
| The finale | A once-only story moment when every K-2 area in the World is helped. A celebration, never a gate. | §3.8. |
| Guides | Lumi, Nova, Twinkle and Orbit stay (their roles and catchphrases change); **Tardi the Water Bear** joins (Q4). No dogs, monkeys or other animals whose spaceflight harmed them. | §4.8. |
| Faces | No faces on the Sun, Moon, planets or stars. Facts carry a "Real!" badge; story moments never do. | Ganea et al. 2014 (§2.2, §3.9). |
| Launch | "Ready ... blast off!", started by the child's tap. No 3-2-1 countdown. | story-bible §9 refuses countdowns (§5.3). |
| Godot | **No parity.** Starlit Space is React-only; the Godot export already filters to Jungle regions. | §3.15. |

### 0.2 What this spec keeps and changes from zones §4.3

| Topic | zones §4.3 | This spec | Reason |
|---|---|---|---|
| Wonder place | A new `owls_telescope` area on a new fifth stage, 12 looks in a gallery | `planet_parade` (the ringed-planet platform) becomes the **Wonder Deck**: six hands-on toys plus 16 looks; the telescope is one toy inside it | The ringed planet is the natural home of a "planet parade"; the toys Tyler named (orrery, globe, star dots, planet order) need a board, not a gallery |
| Engineering | At `planet_parade`, guided by Spindle the Cross Spider | At a new `rocket_yard` on the fifth stage (the grassy clearing by the trees), guided by **Tardi the Water Bear** | The Star Rocket parks there, so building and testing sit beside it; the two Skylab spiders died during their mission, while many space-flown tardigrades came home alive (§4.8, Q4) |
| The Moon's shapes | A picture strip in the telescope, "never a quiz" | A graded skill, `science.space.moon_shapes`, limited to observing and continuing the pattern. The cause stays a wonder. | First graders can learn the monthly pattern (§2.2); the Texas Grade 2 (2017) standard names it; it gives Moon Garden a real concept to master and review |
| Kind ids | S21-S23 for engineering, S24 for care | S22-S24 for engineering, S25 for care, S26 for the Moon's shapes | The science spec already uses S21 for "dress for the weather" (science-engine §3.2) |
| Errand `fin_lengths` | Ends at `planet_parade` | Ends at `rocket_yard` | It follows engineering |
| Counts | 5 Starlit Space areas, one new stage | Same: 5 areas, one new stage | ZP5's pinned World counts (17 lands, 78 areas) do not change |

Everything else in zones §4.3 holds: the four night animals stay; the land is science; sky prerequisites rewire to
`number_sense.compare`; `science.space.daylight` uses the science spec's id; the souvenir is "a star compass"; the
vehicle line drops "built from"; Star Bridge's "one favour from every land" review is dropped (errands and friends'
visits do that work across the World).

---

## 1. Goal and the child's experience

### 1.1 Goal

- A child who loves space has a place in the World that is **about space**, with things to touch, turn and try, not
  a math land in a space costume.
- What the child is asked to learn is **true and age-appropriate**: the sky as seen from home (sun, Moon, stars,
  daylight) and engineering habits (say the problem, pick a shape that does the job, test two designs).
- What lies beyond the K-2 band is **there to explore freely**, so curiosity is fed without turning facts into a quiz.
- The child comes back for good reasons: a little star friend for each skill grows with spaced remembering (reward
  spec), the real Moon outside changes shape every few nights, the Star Rocket gains a part from every land the child
  helps, and the toys reward fiddling with new things to notice.
- Every non-negotiable holds (§5.3).

### 1.2 Three layers

| Layer | What it is | Graded? | Counts for anything? | Example |
|---|---|---|---|---|
| **Skills** | Four sky areas and one engineering area; standards-based concepts | Yes: BKT, Elo, range evidence, spaced review | Mastery, little stars, gifts, stamps, the souvenir | "Put the sun where it is when Nova wakes up." |
| **Wonders** | Six toys and 16 looks at Planet Parade | Never | Only a "seen" mark for the journal's Wonders page | Turn the orrery's crank and watch Mercury lap Earth. |
| **Story** | The Star Rocket, the finale, Lumi's arrival and farewell | Never | Reads owned souvenirs and helped lands; changes nothing | A shell porthole from the Reef appears on the rocket. |

### 1.3 One session, minute by minute: a six-year-old's first visit

She has played the Jungle for two weeks and helped Shell Beach in the Reef, so she owns Newton's compass and nothing
else from other lands. She is in first grade and cannot yet read most words.

| Time | What she sees | What she hears | What she does |
|---|---|---|---|
| 0:00 | Sky Isles. A signpost points **up**, with Lumi's face and the science magnifier. Beside it stands a small rocket with Newton's compass on its side. | Bluebell (Sky Isles host): "Up the Star Rocket pad, to the stars, for science!" | Taps the arrow. |
| 0:05 | The Star Rocket lifts off the pad, a 1.5 s trip she can skip with a tap. Under reduced motion it is a crossfade. | A soft whoosh (no rumble) and the land's music box. Lumi: "Ready ... blast off!" | Watches. |
| 0:10 | Starlit Space: the painted garden island among stars, with five stations: a crater full of flowers, a ringed planet, a comet platform, a star bridge, and a clearing where the rocket now stands. | Lumi (first arrival, once): "Blast off! Up here there is no blue sky, so the stars always shine. Every little star friend began up here." | Looks. One station has a soft glowing star: the recommender suggests Comet Slide. |
| 0:30 | Comet Slide. Nova hangs upside down from a tree. A round **Home Sky** window shows a green hill under a dawn sky. A small sunrise picture and the words "morning side" sit on the left; a sunset picture and "evening side" sit on the right. A dashed arc has five sun stops. | Nova: "Eep, eep! I fly at night, so I go to sleep when the sun comes up. Where is the sun when I am fast asleep, in the middle of the day?" A 56 px **Hear it again** button sits by the bubble. | Drags the glowing sun ball from the morning side to the top of the arc. A keyboard child picks it up with Space, steps right along the arc with the arrow keys and drops it with Space. |
| 1:10 | She presses **Done**. The celebration beat holds the board still: a check mark and the words "Just right". | Nova: "You moved the sun up high, step by step! In the middle of the day, the sun is high in the sky." | Taps **Keep going**. |
| 1:30 | Second item. Two cards over the window: the sun near the morning side, and the sun near the evening side. "What will the sky look like when I wake up?" She is at the concrete tier, so this prediction is free (never graded). | Each card speaks when she taps it: "The sun low on the morning side." "The sun low on the evening side." | Picks the morning-side card. |
| 2:00 | She presses the copper **Go** lever. The sun glides along the arc to the evening side and the sky turns from blue to dusk purple, with the word "evening" and a sunset icon. Nova unfolds her wings. | Nova: "A surprise! The sun went down on the evening side. Let's find out why it looked that way." | Watches. Then the reason cards appear: "The sun seems to cross the sky." "The sun hides behind the hill all day." She picks the first. |
| 3:00 | The explain step was graded and she was right. The outcome caption shows a little arc icon. | Nova: "You watched the sun cross the sky, from the morning side to the evening side!" | Keeps going. |
| 3:20 | Third item: put three sky pictures in order (the first is pinned). | | She gets it wrong once: midday last. |
| 3:40 | The hint ladder starts with a nudge, never a worked answer on the first miss. | Nova: "Which side does the sun start on?" | Fixes it. Praise leads with "You kept trying!" |
| 4:30 | Nova's thank-you moment: "You followed the sun across the sky!" The area's dot becomes a half ring. | | Taps **Let's go!** on a friend's offer: Orbit at Planet Parade. |
| 5:00 | Planet Parade, the **Wonder Deck**. Orbit the Owl beside a brass telescope. Six round toy buttons in a ring, each with a picture and a word: Planets, Line Up, Globe, Star Dots, Moon Hop, Telescope. | Orbit: "Hoo-hoo! Look closer, look farther! Tap anything." No question is asked. | Taps **Planets**. |
| 5:20 | The orrery: the Sun's glowing edge on the left, eight planets on rings. A big crank button. | Orbit: "Turn the crank. Each turn is one month." | Turns it eight times. Mercury laps the Sun again and again; Earth moves a little; Neptune barely moves. |
| 6:30 | She taps Saturn. It glows and a **Real!** badge appears beside a short caption. | Orbit: "Saturn. Its rings are made of ice and bits of rock." | Taps Earth. "Earth. This is our home. It is the third planet from the Sun." |
| 7:30 | **Globe**: a lit Earth beside a lamp, with a little flag for "our hill". Turn buttons and an 8-notch dial. A small Home Sky inset matches the flag's side. | Orbit: "Turn the Earth. When our hill turns into the light, it is morning." | Turns it. The inset shows the sun rising on the morning side, the same sky she just played with Nova. |
| 9:00 | **Star Dots**: seven stars numbered 1 to 7. | Orbit: "Long ago, people joined stars into pictures. Tap the stars in order." | Taps 1 to 7. Lines join into the Big Dipper, and a faint bear appears around it. "This is the Big Dipper. It is part of the Great Bear." |
| 10:30 | Back on the land page, she taps the Rocket Yard. The Star Rocket stands in the clearing, with Newton's compass and one empty-looking spot that is simply rocket, never an outline. | Lumi: "Your compass from the Jungle is on the rocket. Every land you help gives the rocket something new." | Taps the rocket; it says the same line again. |
| 11:00 | The Rest offer (zones §3.10) appears after the adventure. | The storyteller: "The stars say goodnight." | Taps Rest. The journal's Today page shows Nova's face and the Wonders page now holds Saturn, Earth and the Big Dipper. |

Her grown-up later sees a play-together card in the grown-ups' area: "Tonight, look at the Moon together. Is it thin,
half or round? Never look right at the Sun."

### 1.4 Three shorter vignettes

**A five-year-old at the Rocket Yard.** He has mastered counting but not comparing, so the sky areas are suggested
less. Rocket Yard has no grade-1 prerequisites. Tardi: "Squish, squish! My Moon lander keeps sinking in the soft dust.
Watch." He presses Go: the lander's small feet sink. Three picture cards: "the feet sink", "the paint is blue", "the
window is round". He picks the first (K-2-ETS1-1: name the problem). Next item: he chooses wide feet from a tray of
three, presses Go, and the lander stays up. Tardi: "You chose wide feet so it would not sink!" Two items later he
runs two rovers on red sand side by side and reads which went farther on a chart of footprints.

**Coming back after five days.** Her `sky_patterns` little star is napping (reward spec §3.5). The recommender offers
Comet Slide, a friend who misses her. The review item is a **transfer** item: the Home Sky window now sits in Twinkle's
bridge frame, with a different hill shape, and she is at the pictorial tier because her mastery is above 0.7: a still
picture of the dawn sky and three cards for "lunchtime". She answers first try. The little star wakes. The spacing
grows (reward spec §3.4), so the next review comes later.

**A child in the south half of the world.** Her grown-up set the Sky setting to "south". In Moon Garden the growing
Moon is lit on the left, as she sees it from home. The Star Dots toy starts with the Southern Cross. Star Bridge talks
about summer and winter by their pictures (snow, flowers, sun, falling leaves), never by month names, so her December
summer is never contradicted.

### 1.5 What a session here never does

- Never asks a question in the Wonder Deck, never counts how many wonders a child has seen, never locks a wonder.
- Never shows a clock time, an hour count or a month name in sky content.
- Never says "the sun goes to sleep", "the stars go away" or "the sun goes around the Earth".
- Never counts down. The rocket launches when the child taps.
- Never shows a face on the Sun, Moon, a planet or a star.
- Never tells a scary space fact: no black holes swallowing things, no dying Sun, no asteroid hitting Earth, no animal
  harmed in spaceflight.
- Never uses the words "mission", "level" or "score" (`BANNED_CHILD_WORDS` in `story/terms.ts`), nor "phase",
  "waxing", "waning" or "lunar" (jargon, §5.4).

---

## 2. Research basis

Sources were checked this session with a web search unless marked "from memory". `tea.texas.gov` and
`nextgenscience.org` did not resolve from this session's network, so official standard wording comes from mirrors
(California CDE, AMNH, state listings) and must be re-checked (gate in SU-15, like science SC-16).

### 2.1 Standards: what K-2 covers, and what it does not

| Standard | What it says (mirror wording) | Boundary | What this spec does |
|---|---|---|---|
| **1-ESS1-1** | "Use observations of the sun, moon, and stars to describe patterns that can be predicted." Clarification: the sun and moon appear to rise in one part of the sky, move across the sky, and set; stars other than our sun are visible at night but not during the day. (CDE https://www2.cde.ca.gov/cacs/id/web/28982; knowitall.org listing) | Star patterns are limited to stars being seen at night and not during the day. | `sky_patterns` (sun path) and `stars_night` (stars at night, the Moon by night and sometimes by day). Star pictures (constellations) are a wonder only. |
| **1-ESS1-2** | Relate the amount of daylight to the time of year. | Relative amounts of daylight only. | `daylight`: bars of lantern light compared by length, never hours. |
| **K-2-ETS1-1** | Ask questions, make observations and gather information to define a simple problem that a new or improved object or tool can solve. (nextgenscience.org topic page; Exploring Nature summary) | | `define_problem`: watch the rover or lander fail, then pick the picture of the problem. |
| **K-2-ETS1-2** | Develop a simple sketch, drawing or physical model to illustrate how the shape of an object helps it function as needed to solve a given problem. (CDE https://www2.cde.ca.gov/cacs/id/web/28977) | | `shape_function`: choose the wheel, foot or nose shape that does the job, then test it. |
| **K-2-ETS1-3** | Analyze data from tests of two objects designed to solve the same problem to compare the strengths and weaknesses of how each performs. (AMNH card deck) | | `compare_designs`: run two designs, read the result chart, pick the better one for the job. |
| **Texas TEKS Grade 2 (2017), 112.13(b)(8)(C)** | "Observe, describe, and record patterns of objects in the sky, including the appearance of the Moon." (shmoop and teachstarter listings; the TEA side-by-side PDF names a Grade 1 expectation to observe and record changes in the appearance of objects in the sky such as the Moon) | Observation of appearance; the cause is not part of it. | `moon_shapes`: observe and continue the Moon's shape pattern. The cause (sunlight on half the Moon as it travels round Earth) is a wonder. |
| **K-PS3-1, K-PS3-2** | Sunlight warms Earth's surface; design a structure that reduces the warming effect of sunlight. | | **Stays at Tinker Canyon's Warm Ledge** (science spec S3, Wave C), linked to Starlit Space by the canyon's launch-tower path and the `warm_rock` errand (§3.11). |
| Planets, the Sun as a star (5-ESS1-1), shadows and day and night from Earth's spin (5-ESS1-2), gravity (5-PS2-1), Moon phases from orbit, eclipses and seasons from tilt (MS-ESS1-1 to 3) | (from memory, consistent with the science and zones specs) | Outside K-2. | Wonders only (§3.7). |

The universe in K-2 is therefore narrow: the sky from home, daylight, and engineering. That is why this spec splits
graded skills from wonders. Grading planet order would be rote memory of content that no K-2 standard asks for, and
gating anything on it would break "mastery-gated, never coverage-gated".

### 2.2 How young children learn about the sky

| Finding | Source | What this spec does with it |
|---|---|---|
| First and second graders learned an accurate description of apparent celestial motion after a planetarium program that used kinesthetic techniques (pointing, tracing the sun's path). Most children believed the sun's path is the same in summer and winter. | Plummer (2009), *JRST* 46(2), 192-209, https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/ | The child moves the sun along its arc herself (concrete tier). The summer arc is drawn longer and higher in the Home Sky window as a visual, but it is not graded (1-ESS1-2 asks only about the amount of daylight). |
| A learning progression for celestial motion should start from an Earth-based perspective in the elementary grades. | Plummer and Krajcik (2010), *JRST* 47(7), https://deepblue.lib.umich.edu/handle/2027.42/84389 | Every graded sky board is the **Home Sky** window: the sky seen from a hill on Earth. The space view (globe, orrery) is a wonder toy. |
| Children build "initial models" from everyday observation: the sun goes behind the hills, clouds cover it. | Vosniadou and Brewer (1994), *Cognitive Science* 18(1) (PDF linked from science-engine §2.1) | Those models are the distractor cards in explain steps, each tagged with a misconception (§4.6). |
| More than half of the kindergartners interviewed held naive models of the day and night cycle; only six held a scientific model. | Saçkes (2015), *Educational Sciences: Theory and Practice*, https://files.eric.ed.gov/fulltext/EJ1100899.pdf | The cause of day and night (Earth spins) is not graded. It is offered in the Globe toy, where the Home Sky inset links the spin to what the child sees. |
| Young children's understanding of lunar concepts, including when the Moon can be seen and its predictable pattern of shapes, improved after inquiry with planetarium software. | Hobson, Trundle and Saçkes (2010), *J. Sci. Educ. Technol.* 19, 165-176, https://link.springer.com/doi/10.1007/s10956-009-9189-8 | `moon_shapes` and the Moon-by-day item are graded; the software-like "a few nights later" stepper is the concrete tier. |
| First graders recognised the Moon's pattern of appearance within one month in a classroom unit of sky observations. | Elon University news report on a first-grade unit, https://elon.edu/u/news/?p=916626 (secondary) | A play-together card asks the grown-up to look at the real Moon; the optional Moon Diary lets the child record what they saw (§3.7). |
| Anthropomorphic storybooks reduced younger children's learning of novel animal facts; anthropomorphic language with unrealistic pictures did the most harm. | Ganea, Canfield, Simons-Ghafari and Chou (2014), *Frontiers in Psychology* 5:283, https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00283/full | Celestial bodies have **no faces** and never talk. Facts are said in factual language and carry a **Real!** badge. Animal guides talk, but their facts are about the real animal (§3.9). |
| Children's drawings of a flat or "dual" Earth may partly reflect the interview method. | Nobes et al., critique of Vosniadou and Brewer (linked in zones §2.2) | "Earth is a ball" is shown in the Globe toy, never tested. |

### 2.3 Motivation, memory and curiosity

| Finding | Source | What this spec does with it |
|---|---|---|
| Competence, autonomy and relatedness support intrinsic motivation. | Ryan and Deci (2000), *American Psychologist* 55(1), 68-78, https://pubmed.ncbi.nlm.nih.gov/11392867/ | Competence: graded skills with visible growth in the child's little stars. Autonomy: every area open, wonders free, any toy in any order. Relatedness: five animal friends with their own voices. |
| Expected, tangible rewards for doing a task undermine free-choice intrinsic motivation. | Deci, Koestner and Ryan (1999), *Psychological Bulletin* 125(6), https://pubmed.ncbi.nlm.nih.gov/10589297/ | Wonders pay nothing. Nothing in space is announced as payment. Rocket parts arrive as story after a land is helped, and the trip never needs them. |
| Curiosity comes from a felt gap between what one knows and wants to know; children's scientific curiosity can be measured as a preference for uncertainty. | Loewenstein (1994), *Psychological Bulletin* 116(1) (from memory); Jirout and Klahr (2012), *Developmental Review* 32, https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Scientific%20curiosity.pdf | Each toy leaves a small open question ("Why does Mercury go round so fast?"), and Orbit answers only when the child taps. The real Moon outside keeps changing, so there is always something new to check. |
| Retrieval beats restudy on delayed tests. Spaced practice beats massed practice, and the best gap grows. | Roediger and Karpicke (2006), *Psychological Science* 17(3) (PDF linked from science-engine §2.1); Cepeda et al. (2006), *Psychological Bulletin* 132(3), https://pubmed.ncbi.nlm.nih.gov/16719566/; Cepeda et al. (2008), *Psychological Science* (from memory) | Review of a space skill is a new picture (transfer), not a replay of the same board, spaced by the reward spec's growing ladder and `mastery/retention.ts`. |

### 2.4 Math and reading foundations the land touches

| Finding | Source | Where it shows |
|---|---|---|
| Length learning follows a trajectory from direct comparison (align two objects) to ordering several; children taught in trajectory order did better than those taught in reverse order. | Szilágyi, Clements and Sarama (2013), *JRME* 44(3), https://nctm.org/Publications/journal-for-research-in-mathematics-education/2013/Vol44/Issue3/Young-Children_s-Understandings-of-Length-Measurement_-Evaluating-a-Learning-Trajectory; AERA Open (2021), https://doaj.org/article/cd82cdf4421d4386b2d392b762816184 | Daylight bars start as two bars side by side (direct comparison) and grow to four (ordering). The Line Up toy matches planets to their own shadow outlines, a direct size comparison. Math is never graded here; the math skills stay in their math lands. |
| Early readers move from reading by pictures to reading by letters (Ehri's phases); systematic phonics instruction helps (National Reading Panel). | From memory; the reading spec cites its sources | Printed planet and constellation names are labels beside spoken words, never needed to play. Nothing in space asks a child to decode. |

### 2.5 What the leading apps do: adopt, adapt, avoid

| App | What it does (checked where linked) | Verdict | What this spec takes |
|---|---|---|---|
| **Space by Tinybop** | Visit each planet, the Moon and the Sun; compare their size and mass; light on text; a free handbook with discussion questions. Rated 4+ by the store and 7+ by Common Sense Media. (https://www.commonsensemedia.org/app-reviews/space-by-tinybop; https://tinybop.com/apps/space) | **Adopt** open exploration; **adapt** for 5-year-olds | The Wonder Deck is hands-on with no questions. Each toy has one spoken sentence of direction, which reviewers found young children needed. Grown-ups get play-together cards. |
| **PBS Kids, Ready Jet Go!** | A space-science series for children about 3-8, with live-action segments by a JPL astrophysicist and free companion apps. (https://www.pbs.org/parents/shows/ready-jet-go/about/; https://www.space.com/31934-ready-jet-go-pbs-tv-show.html) | **Adopt** "the real thing" next to the story | The **Real!** badge and true Blender pictures sit beside the story world, clearly marked. |
| **Khan Academy Kids** | A library of read-aloud books beside activities (from memory). | **Adapt** | The telescope's 16 looks can later play as a read-aloud fact book with the reading engine's mini-book kit, at no extra engine cost (§3.7). |
| **Toca Boca** | No rules, scores, timers or levels (cited in zones §2.3). | **Adopt** for wonders only | The Wonder Deck has no goals. Graded areas keep their structure. |
| **ST Math** | Non-verbal puzzles where an animation shows the consequence of the child's answer (from memory). | **Adopt** | Rover and lander tests play the outcome; the chart comes from the same table. |
| **DreamBox** | Adaptive, manipulative-first math (from memory). | **Adopt** the adaptivity, already in the engine | The science spec's success-band selector and CPA tiers run unchanged. |
| **Duolingo ABC** | Short lessons, no ads; Duolingo's other apps lean on streaks (from memory). | **Adopt** short lessons; **avoid** streaks | An adventure is 3-5 items. No days-in-a-row anywhere. |
| **Teach Your Monster to Read** | Islands as stages with clear finishes; rewards per grapheme and island (cited in reward spec §2.3). | **Adapt** clear finishes; **avoid** per-item rewards | A helped area gives its guide's gift once; nothing per item. |
| **Endless Reader** | Every word speaks and animates (from memory). | **Adopt** | Every card, planet and star speaks on tap and focus. |
| **Reading Eggs** | A map of lessons and an egg currency spent in a shop (from memory). | **Avoid** the currency | No currency, no shop. |

### 2.6 What the research does not settle

- Whether showing Earth's spin to five-year-olds (the Globe toy) helps or confuses. Saçkes (2015) and Vosniadou and
  Brewer (1994) suggest most children this age hold naive models. This spec keeps the spin ungraded and always pairs
  it with the Earth-based view the child already knows. Child tests (§7.5) watch for confusion.
- Whether the Moon's shapes belong in grade 1 NGSS. The performance expectation's examples stop at rising and
  setting; the Texas standard and the studies above support observation of the pattern. This spec grades only the
  observed sequence (Q5).
- How many wonder facts a child keeps. Nothing is measured, by design: wonders are never quizzed.

---

## 3. Architecture

### 3.1 Where space sits

```
 story/space.ts (SPACE_LAND) ─┐                     story/spaceSkills.ts (SPACE_SKILLS)
                              ▼                                   ▼
 story/lands.ts (one import)  ─────────────▶  mastery/dag.ts (as areas open, SC-10)
                              │
 world/LandView.tsx ── station tap ──┬── graded place ──▶ shell/session.ts ──▶ ActivityPlayer (science families)
                                     │                                             │
                                     │                 science/dispatch.ts ──▶ science/space/* (plugin)
                                     │                                             │
                                     │              scenes/sim/{sky (SC-04), moon, rover, daylight}.ts
                                     │                                             │
                                     │              scenes/science/space/*Scene.ts on game/Stage.tsx
                                     │
                                     ├── wonder place ──▶ space/wonders/WonderDeck.tsx (no session, no grading)
                                     │                         └─▶ world/memory.ts wonders (seen ids only, ZP1)
                                     │
                                     └── Rocket Yard station ──▶ space/StarRocket.tsx (reads souvenirsOwned, RW-06)

 space/hemisphere.ts ──▶ mirror transform for Home Sky, Moon pictures, star pictures (render only)
 space/finale.ts ──▶ story/progress.ts (one rule line, ZP4)      space/lines.ts ──▶ audio/lines.ts (one source, VP1)
```

**Subject-agnostic and shared (owned by siblings):** answers and equivalence, the inquiry lifecycle (predict,
observe, explain), the six science families, `Stage`, the control tray, `InquiryFrame`, the science journal, the
recommender, errands, story moments, rewards, voice packs, the mixer.

**Space-only (owned here):** the space land and skill data, three simulation models (moon, rover, daylight) and four
new asks on the science spec's sky model, the space grading plugin, five scene builders, space content, the
hemisphere setting, the Wonder Deck, the Star Rocket and finale, space lines, play-together cards, space art.

### 3.2 Land, places and skills as data

Starlit Space's story block moves out of `story/lands.ts` into its own file, so this spec owns it without touching
the rest of that file. ZP5 replaces the inline block with one import, in the same change that re-scopes Starlit Space.

```ts
// story/space.ts (new). Starlit Space as data. Read by story/lands.ts (one line: `SPACE_LAND,` in LANDS).
import type { Land } from "./types";

export const SPACE_LAND: Land = {
  id: "space",
  order: 8,                       // unchanged: story order only; arrivals follow the map (zones §3.7)
  name: "Starlit Space",
  status: "charted",              // opens slice by slice (§8.3)
  teaches: "The sun, Moon and stars in our sky, daylight through the year, and building and testing like an engineer.",
  vehicle: "The Star Rocket, wearing a souvenir from every land you have helped.",
  souvenir: "a star compass",
  palette: "Deep blue, soft purple, lemon starlight, magenta nebula.",
  ambient: "Stars glow softly, the galaxy turns very slowly, a comet's tail sways.",
  sound: "Calm pads and a music box.",
  arrival: "Blast off! Up here there is no blue sky, so the stars always shine. Every little star friend began up here.",
  farewell: "You watched the sky so carefully! The stars spell a thank you, just for you.",
  places: [ /* comet_slide, moon_garden, star_bridge, rocket_yard, planet_parade: §4.2 */ ],
};
```

```ts
// story/spaceSkills.ts (new). Spread into CHARTED_SKILLS by story/skills.ts (one line, ZP5).
import type { ChartedSkill } from "./skills";
export const SPACE_SKILLS: readonly ChartedSkill[] = [
  s("science.space.sky_patterns", "The sun seems to rise, cross the sky and set", "1", ["number_sense.compare"], "home sky", true), // 1-ESS1-1, gateway
  s("science.space.stars_night", "Stars shine at night; the Moon is seen at night and sometimes by day", "1", ["science.space.sky_patterns"], "home sky"), // 1-ESS1-1
  s("science.space.moon_shapes", "The Moon's shape changes in a pattern that repeats", "1", ["science.space.sky_patterns"], "moon-flowers"), // 1-ESS1-1 pattern; TX TEKS 2.8(C) (2017)
  s("science.space.daylight", "Some seasons have more daylight than others", "1", ["science.space.sky_patterns", "number_sense.compare"], "lantern bridge"), // 1-ESS1-2
  s("science.eng.define_problem", "Say what the problem is", "K", [], "test track"), // K-2-ETS1-1
  s("science.eng.shape_function", "Choose a shape that does the job", "1", ["science.eng.define_problem"], "test track"), // K-2-ETS1-2
  s("science.eng.compare_designs", "Test two designs and compare", "2", ["science.eng.shape_function", "number_sense.compare"], "test track"), // K-2-ETS1-3
];
```

`s(...)` is the existing helper in `story/skills.ts`, exported for this file (one-word change, ZP5). Every
prerequisite sits in the Jungle (order 1) or in Starlit Space itself, so the story-order rule
(`story/story.test.ts:89`) holds. Each skill has exactly one home (§4.3).

### 3.3 Content model: space setups

Space setups are data in a new leaf file. `core/science.ts` (SC-03) adds them to its unions with one line each.

```ts
// core/space.ts (new). Types and constants only; core/ still depends on nothing.

/** The Moon's eight shapes in sky order. The order repeats. The id names the shape and whether it is growing or
 *  shrinking, never which side is lit: the hemisphere setting mirrors the picture (§3.6). */
export const MOON_CYCLE = [
  "dark", "thin_growing", "half_growing", "fat_growing",
  "round", "fat_shrinking", "half_shrinking", "thin_shrinking",
] as const;
export type MoonShape = (typeof MOON_CYCLE)[number];

export type Season = "spring" | "summer" | "autumn" | "winter";
export type Hemisphere = "north" | "south";

/** Times of day named by Nova's day, never by the clock. Each maps to sun stops on the Home Sky arc (§3.4). */
export type SunCue = "nova_sleeps" | "nova_fast_asleep" | "nova_wakes";

/** Rocket Yard parts and grounds. One slot varies per item; the others are held (one variable at a time). */
export type PartSlot = "feet" | "wheels" | "nose";
export type PartId =
  | "feet_small" | "feet_wide" | "feet_spiky"
  | "wheels_thin" | "wheels_wide" | "wheels_bumpy"
  | "nose_flat" | "nose_round" | "nose_pointy";
export type Ground = "moon_dust" | "red_sand" | "rocky_hill" | "launch_pad";
export type RoverJob = "land_softly" | "cross_sand" | "climb_hill" | "fly_high";

/** Added to RunSetup in core/science.ts. */
export type SpaceRunSetup =
  | { model: "rover"; job: RoverJob; slot: PartSlot; options: readonly PartId[];
      ask: "problem" | "build" | "test_two"; shown?: PartId; pair?: readonly [PartId, PartId] }
  | { model: "daylight"; seasons: readonly Season[]; ask: "hang_lantern" | "predict";
      lantern?: Season; scene?: "long_evening" | "short_day" };

/** Added to PatternSetup in core/science.ts: picture cards into ordered slots. */
export type SpacePatternSetup =
  | { model: "moon"; start: MoonShape; length: 3 | 4 | 5; locked: readonly number[]; ask: "next" | "order" | "back_again" }
  | { model: "sun_path"; stops: readonly (0 | 1 | 2 | 3 | 4)[]; locked: readonly number[]; ask: "order" }
  | { model: "daylight_order"; seasons: readonly Season[]; ask: "shortest_first" };

/** Added to SortSetup in core/science.ts. */
export interface SpaceSortSetup { model: "sky_things"; items: readonly ("sun" | "moon" | "stars")[];
  bins: readonly ("day_sky" | "night_sky" | "both")[] }

/** Added to ReadSetup in core/science.ts. */
export interface SpaceReadSetup { model: "moon_chart"; nights: readonly MoonShape[]; ask: "round" | "after_round" }

/** New asks on the science spec's sky model ({ model: "sky"; ask; at }): "sun_place" places the sun for a cue,
 *  "stars_place" places star sparkles on the stops where they can be seen. */
export type SpaceSkyAsk = "sun_place" | "stars_place";
```

`core/science.ts` changes (SC-03 lands them in its file, after this file exists):

- `RunSetup` gains `| SpaceRunSetup`; the sky case's `ask` gains `| SpaceSkyAsk` and an optional `cue?: SunCue`.
- `PatternSetup`, `SortSetup` and `ReadSetup` gain the space members.
- `ScienceKindId` gains `"S22" | "S23" | "S24" | "S25" | "S26"` (§0.2; S25 is zones' care kind, listed so the ids are
  settled once).

Catalogue keys follow the science spec: `${type}:${model}.${variant}`, for example `sci_pattern:moon.order`. Every
space item carries `place` (one of the five place ids) and skills homed at that place (science invariant 1).

### 3.4 Simulations, grading and equivalence

Three new pure models join the science spec's `scenes/sim/` folder, each with the `SimModel` shape of
science-engine §3.5 (finite domain, pure outcome, a band, cosmetic playback cues) and a test that enumerates its
domain. The sky itself is the science spec's `sky` model, unchanged; the new asks are grading rules only.

| Model (file) | Setup the child controls | Outcome | Playback (cosmetic, skipped under reduced motion) |
|---|---|---|---|
| `moon` (`scenes/sim/moon.ts`) | "A few nights later" steps; moon-flower cards placed in a row | the shape at each step: `MOON_CYCLE[(i + k) % 8]` | the Home Sky Moon swaps picture; the matching moon-flower opens |
| `rover` (`scenes/sim/rover.ts`) | one part from the tray (the other parts held) | band and distance in whole track marks, from the table below | `glide` or `drop` along the track, `wiggle` when stuck, dust puffs (none in calm) |
| `daylight` (`scenes/sim/daylight.ts`) | the season dial (4 notches) | lit planks from sunrise to sunset: winter 4, spring 5, autumn 5, summer 6, out of 10 | lanterns light one by one along the bridge |

The daylight bars are a mid-latitude picture ("where Twinkle lives"), honest in direction and roughly in proportion
(about 10 to 14 hours of daylight at 35-40 degrees, from memory), and never labelled with hours.

**The rover table** (`scenes/sim/rover.ts`). Distances are whole track marks (0-6), shown as footprints or tyre marks,
never numerals on the board. Directions are honest: wide pads spread weight on soft dust, wide or treaded wheels cross
soft sand, treads grip a loose slope, and a pointed nose meets less air.

| Job | Ground | Slot | Small/thin/flat | Wide/round | Spiky/bumpy/pointy |
|---|---|---|---|---|---|
| `land_softly` | `moon_dust` | feet | small: sinks (0) | wide: stays up (6) | spiky: sinks (1) |
| `cross_sand` | `red_sand` | wheels | thin: stuck (1) | wide: crosses (6) | bumpy: crosses (5) |
| `climb_hill` | `rocky_hill` | wheels | thin: slides back (1) | wide: slides back (2) | bumpy: climbs (6) |
| `fly_high` | `launch_pad` | nose | flat: low (2) | round: middle (4) | pointy: high (6) |

**Grading** (`science/space/grade.ts`, behind the science dispatch door). Every rule is equivalence against an
accepted set computed from the model, so the key cannot drift from what the child sees.

| Catalogue key | Correct when |
|---|---|
| `sci_run:sky.sun_place` | the sun sits on a stop for the cue: `nova_sleeps` → {0, 1} (dawn or morning, morning side), `nova_fast_asleep` → {2} (midday), `nova_wakes` → {4} (sunset, evening side) |
| `sci_run:sky.sun_next` | the science spec's rule (the next stop's picture) |
| `sci_pattern:sun_path.order` | the slots hold increasing stops from the locked first card (morning side to evening side) |
| `sci_run:sky.stars_place` | the stops with stars include {6, 7} (night, late night) and are inside {5, 6, 7}; dusk (5) is optional both ways |
| `sci_run:sky.moon_day` | the science spec's rule |
| `sci_sort:sky_things.day_night` | sun in `day_sky`; stars in `night_sky`; the Moon in `both` when that bin is offered, otherwise in either bin |
| `sci_pattern:moon.next` | the picked shape is the cycle's next after the last shown |
| `sci_pattern:moon.order` | the slots follow the cycle from the locked first slot (needed so a row that crosses the round Moon has one answer) |
| `sci_pattern:moon.back_again` | after `round` come `fat_shrinking`, then `half_shrinking` |
| `sci_read:moon_chart.*` | the picked night's shape is `round` (`round`), or is the shape right after a round one (`after_round`) |
| `sci_run:daylight.hang_lantern` | the season lantern hangs on its own bar (summer on the longest, winter on the shortest) |
| `sci_run:daylight.predict` | the card is in the accepted set: a long light evening → summer; a short day with an early dark → winter |
| `sci_pattern:daylight_order.shortest_first` | winter first, summer last; spring and autumn in the middle in **either** order (equal bars) |
| `sci_read:daylight.*` | the science spec's rule |
| `sci_run:rover.problem` | the explain card names the failure the run showed (the outcome band's problem card) |
| `sci_run:rover.build` | the chosen part's band meets the job (stays up, crosses, climbs, high); several parts may pass (wide or bumpy wheels on sand) |
| `sci_run:rover.test_two` | the picked design is the one with more track marks; authoring never pairs two equal designs (invariant 9) |

The hemisphere setting changes pictures only. Grading reads ids (`MoonShape`, stop numbers, seasons) that are the same
in both halves of the world (invariant 6).

### 3.5 Scenes and boards

Each board is a scene builder on the shared runtime, drawn on `game/Stage.tsx`, with a pure `deriveAnswer` and a
round-trip test (the recipe of `scenes/tenFrameScene.ts`). They register with the science spec's family builders as
per-model sub-builders (one line each in SC-06's files, or through a registry if SC-06 offers one).

| Builder (`scenes/science/space/`) | Board | Pieces (entity kind) | Snap targets | Family |
|---|---|---|---|---|
| `homeSkyScene.ts` | The **Home Sky** window: a round window framed in the place's theme (moon-flower vines at Moon Garden, a comet-tail rim at Comet Slide, star planks at Star Bridge), showing a hill under a sky. A "morning side" and an "evening side" each carry an icon and a word. | sun ball (`token`), star sparkles (`token`), Moon (`token`) | 5 sun stops on the arc (0-4); 8 sky stops for star sparkles, one per time notch | `sci_run` (sky), `sci_sort` (sky things, with day and night beds as bins) |
| `sunPathScene.ts` | A row of 3-5 frames under the window | sky picture cards (`card`) | ordered slots; the first locked | `sci_pattern` |
| `moonRowScene.ts` | Lumi's flower bed along the crater rim; a "few nights later" button in the tray | moon-flower cards in 8 shapes (`card`) | ordered slots, first locked; one "next" slot for `next` | `sci_pattern`, `sci_read` (moon chart) |
| `bridgeScene.ts` | Star Bridge's planks as a day strip; a season dial in the tray | season lanterns (`token`) | one hook per bar | `sci_run` (daylight), `sci_pattern` (daylight order) |
| `roverScene.ts` | A test track in the Rocket Yard, with a ground strip (grey dust, red sand, rocky hill, launch pad) and a flag; two lanes for `test_two` | parts in a tray (`tool`) | the rover's part socket | `sci_run` (rover) |

The tray, **Go**, **Watch again**, cards and the explain step come from the science spec's `InquiryFrame`,
`ControlTray` and `ChoiceCards` (science-engine §3.6-§3.7). The time notch control is the science spec's
radiogroup: eight notches with a picture, a word and a voice each (dawn, morning, midday, afternoon, sunset, dusk,
night, late night).

**The sky shown on the boards.** The sky's colour changes with the stop, but every stop also has its icon and word,
so colour never carries meaning alone. The summer arc is drawn longer and higher than the winter arc on Star Bridge,
matching the real sky, and is not graded.

### 3.6 The hemisphere and the Earth-based view

```ts
// space/hemisphere.ts (new)
export const SKY_SETTING_KEY = "skyHemisphere";                // its own key in the settings store
export async function loadHemisphere(db: IDBPDatabase<WonderlingsDB>): Promise<Hemisphere>; // "north" when unset or invalid
export async function saveHemisphere(db: IDBPDatabase<WonderlingsDB>, h: Hemisphere): Promise<void>;
/** The one picture transform: in the south, Moon pictures, the sun's arc and star pictures are mirrored left to right. */
export function mirrorFor(h: Hemisphere): 1 | -1;
export function constellationOrder(h: Hemisphere): readonly ConstellationId[]; // the Southern Cross first in the south
```

- **Why mirror.** Seen from the south half of the world, a growing Moon is lit on the left, and a child facing the
  sun's side of the sky sees it move from right to left (from memory; standard astronomy). The words never say
  "left" or "right": they say "morning side" and "evening side", which are true everywhere.
- **Why seasons by picture.** Summer is in June in the north and in December in the south. Star Bridge names seasons
  by word and icon (snowflake, blossom, sun, falling leaf), never by month (lint rule, §5.4).
- **No location.** The setting is a grown-up's choice of two words, stored as an enum under its own key, included in
  the backup, never sent anywhere. It is not inferred from the device time zone (Q7). `HemisphereSetting.tsx` is a
  two-button radiogroup mounted with one line in `settings/SettingsView.tsx`.
- **The Home Sky.** Every graded sky board shows the sky over a hill on Earth. Starlit Space's own painting is in
  space, where the sky is black and stars shine even near the Sun. Lumi's arrival line and a telescope look say so in
  plain words, so the land's starry sky teaches a contrast rather than a misconception (§3.9).

### 3.7 The Wonder Deck (ungraded)

Planet Parade is a wonder place (`Place.wonder: true`, zones ZP0): no skills, never helped, never counted. Tapping its
station opens the Wonder Deck instead of a session. It replaces zones ZP13's `space/wonders.ts` and
`space/WonderWindow.tsx` with the files below.

```ts
// space/wonders/data.ts (new). Fixed, ordered data; no randomness, no clock (zones' static test covers this folder).
export interface Fact { say: string; caption: string; source: string; previews?: string } // previews: the later standard, for grown-ups
export interface PlanetDef {
  id: "mercury" | "venus" | "earth" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune";
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;          // from the Sun
  diameterKm: number;                            // NASA planetary fact sheet
  periodDays: number;                            // one trip around the Sun
  fact: Fact;
  art: string;                                   // public/sprites/wonders/planets/<id>@2x.webp
}
export interface ConstellationDef {
  id: "big_dipper" | "cassiopeia" | "orion" | "cygnus" | "leo" | "southern_cross";
  hemisphere: "north" | "south" | "both";
  stars: readonly { x: number; y: number }[];    // projected from real positions, in join order
  lines: readonly [number, number][];
  picture: string;                               // the faint figure drawn after the last star
  fact: Fact;
}
export interface LookDef { id: string; art: string; fact: Fact }
export type WonderToyId = "planets" | "line_up" | "globe" | "star_dots" | "moon_hop" | "telescope";

// space/wonders/orbits.ts (new, pure)
export function planetAngle(p: PlanetDef, days: number): number;   // degrees: (days / periodDays) * 360, mod 360
export function hopHeight(world: "earth" | "moon"): number;         // Earth 1, Moon 6 (same push; about one sixth gravity)
```

| Toy | What the child does | What it shows (true) | Build |
|---|---|---|---|
| **Planets** (an orrery) | Turns a crank button; each turn is one month (30 days). Taps a planet to hear it. A "follow Earth" toggle marks Earth's ring. | Planets closer to the Sun go round faster; one trip of Earth is one year. Orbits are squeezed close: Orbit says "The real planets are much, much farther apart." | `Orrery.tsx`: SVG over Blender planet stills; positions from `planetAngle`; under reduced motion each turn jumps with no tween |
| **Line Up** | Moves each planet onto its own shadow outline; the shadows run from biggest to smallest. A second row orders by distance from the Sun. | True relative sizes: Jupiter about 11 Earths across; Uranus a little bigger than Neptune. | `PlanetLineup.tsx` on `Stage` (`deckScenes.ts`): planets are buttons with a 56 px hit ring even when drawn at 8 px (Mercury); a shadow accepts only its own planet (`acceptsTags`), and a wrong drop floats back while Orbit gives a clue ("That shadow is much bigger"). No marks, no count. |
| **Globe** | Turns Earth by buttons or an 8-notch dial. A little flag marks "our hill"; a Home Sky inset shows that hill's sky. | Earth is a ball that spins; one turn is one day; the side facing the Sun has day. The spin goes the true way, so sunrise is on the morning side of the inset. | `GlobeTurn.tsx`: a 24-frame Blender turntable in one sprite sheet; the dial is a radiogroup; the inset reuses `homeSkyScene` read-only |
| **Star Dots** | Taps numbered stars in order (5 to 8 stars). The next star twinkles gently if a tap is out of order; nothing is marked. | Real star patterns. People long ago joined them into pictures. The Big Dipper is part of the Great Bear. | `StarJoin.tsx` on `Stage`; star positions from real coordinates; lines in an `aria-hidden` overlay; the order and first picture follow the hemisphere |
| **Moon Hop** | Presses **Hop** on Earth, then on the Moon. Presses **Drop** to let go of a hammer and a feather. | The same push goes about six times higher on the Moon. On the Moon, with no air, the hammer and feather land together (Apollo 15). On Earth the feather drifts down later. | `MoonHop.tsx`: `game/physics/ballistic.ts` for show, time-scaled to 2.5 s; before and after stills under reduced motion |
| **Telescope** | Looks through the brass telescope at 16 true pictures, one tap each. | The looks of §4.7. | `TelescopeLooks.tsx`: a radiogroup of picture cards; each speaks and shows its caption with the **Real!** badge |

**Moon Diary** (Moon Garden, also ungraded). A small button beside Lumi's flower bed: "What did the Moon look like
tonight?" The child, with a grown-up, taps one of five pictures (no Moon to see, thin, half, nearly round, round) or
"too cloudy". The choice is written once to the science journal's `observations` store (SC-11) with the place, the
local day and the shape id, nothing else. `MoonDiary.tsx` shows the child's own entries as a row of pictures by day,
so the real pattern appears over weeks. It is never checked against an almanac (clouds, a missed night or a guess are
all fine) and never counted or praised by number. Lumi says only: "Thank you for looking at the real Moon!"

**What is stored.** Each toy opened and each look seen goes to zones' `memory.wonders` (`{ id, day }`, only grows), so
the journal's Wonders page lists them. Nothing else is written. No `Attempt`, no mastery, no facts store, no reward
rule reads wonders.

**Later, at no engine cost:** the 16 looks can play as a short read-aloud fact book ("Orbit's Sky Book") with the
reading engine's mini-book kit, once that ships.

### 3.8 The Star Rocket and the finale

```ts
// space/rocket.ts (new, pure)
export interface RocketPart {
  land: string;            // the land whose souvenir this is
  souvenir: string;        // "a shiny shell porthole" (from story/lands.ts, never copied)
  mount: "nose" | "porthole" | "fin_left" | "fin_right" | "window" | "bell" | "wheels" | "streamer" | "wheel"
       | "lantern" | "wings" | "gears" | "vane" | "compass" | "sail" | "ribbon" | "footprint";
  art: string;             // public/sprites/rocket/<land>@2x.webp, a render of the reward spec's keepsake model
  line: string;            // Lumi: "Your shiny shell porthole from the Coral Reef is on the rocket."
}
export const ROCKET_PARTS: readonly RocketPart[];   // one per land in WORLD_LANDS, in grid order
/** The parts to draw. Input: the souvenirs owned (reward spec, never revoked). Output: those parts, in mount order. */
export function partsOn(owned: ReadonlySet<string>): readonly RocketPart[];

// space/finale.ts (new, pure)
/** Due once, when every K-2 place (a place whose skills are all grade 2 or below) is helped and none is charted.
 *  Wonder places and places with any Grade 3 skill are ignored. */
export function finaleDue(input: { helpedPlaces: ReadonlySet<string>; places: readonly PlaceSummary[] }): boolean;
export const FINALE_LINES: readonly { speaker: CastId | "storyteller"; text: string }[];
```

- **Where the rocket appears.** Parked at the Rocket Yard station on the land painting (`StarRocket.tsx`, a stack of
  WebP layers: the body plus one layer per owned part), and as the vehicle of every trip up to space (`world/TripVehicle.tsx`,
  zones ZP8, imports `StarRocket`). Sky Isles' launch pad and Tinker Canyon's launch tower show it too.
- **Never a gate.** The rocket flies on the first visit with no parts. Parts only add. The body is whole without them,
  so nothing reads as "missing" (no outlines, no empty sockets).
- **Souvenirs that are already rocket parts.** Today's souvenirs (`story/lands.ts`) include a shiny shell porthole, a
  tiled star window, a pair of warm rocket fins, an apple-wood steering wheel, a set of copper gears, a brass bell, a
  library lantern and Newton's compass. The remaining ones (a balloon sail, jeep wheels, a rainbow streamer, petal
  wings, a weather vane, the star compass) get mounts that make sense on a storybook rocket. Folktale Farm's ribbon and
  Dino Valley's fossil footprint (zones §4.4-4.5) get mounts when those lands open.
- **The part moment.** When a land is helped, its `land_helped` moment (zones ZP4) shows the souvenir. The next time
  the child sees the rocket, Lumi says that part's line once (a "seen" key in world memory). One line, no fanfare.
- **The finale.** A new beat kind, `finale` (ZP0 adds it to `BeatKind`; ZP4 adds the rule `finaleDue`), plays once in
  Starlit Space: the full rocket flies a slow lap of the World map, each host waves from its tile, and the storyteller
  says the lines. It is skippable with a tap, still under reduced motion, and never blocks anything. Places that teach
  any Grade 3 skill (all of Polar Ice and Observatory Peak, three areas of Sunny Savanna) do not count, so a K-2 child
  can reach it (Q8).
  When a new K-2 land opens later, its part simply joins the rocket; the finale is not taken back or replayed.

### 3.9 Lore, fact and fiction

- **Lore** (story-bible §2, paragraph handed to zones ZP17): the storm scattered the Star Map, and every idea a child
  truly understands lights its little star again. Starlit Space is where the little stars began. Lore is said by the
  storyteller and the hosts in story moments.
- **Facts** are said in factual language, about real things, with a **Real!** badge (a magnifier icon and the word
  "Real!", never colour alone) and a source URL stored beside each one (shown to grown-ups only, §5.3).
- **No faces** on the Sun, Moon, planets or stars, in any art, story or board. Moon-flowers copy the Moon's shape, but
  the sky shows the true Moon (Ganea et al. 2014).
- **Contrast, not contradiction.** The land's painting is always starry because it is in space. "Up here there is no
  blue sky, so the stars always shine" (Lumi) and "At home, the bright daytime sky hides the stars" (a telescope look)
  make the difference the lesson.

### 3.10 Why a child comes back and repeats

| Motive (SDT) | Mechanism | What the repeat trains | Guardrail |
|---|---|---|---|
| Competence | Each of the seven skills has a little star friend (Wonderling) that grows with spaced remembering and naps when a review is due (reward spec §3.3-3.5) | Spaced retrieval of the sky model | Growth only after a spaced, first-try success; nothing shrinks |
| Competence | CPA tiers lift with mastery: act, then predict from a picture, then read a chart (`effectiveLevel`) | The same idea in a harder representation | Drop to concrete after misses, with the place's own noun ("Show me with the moon-flowers") |
| Curiosity | Review items are **transfer** items: a new frame, hill, starting Moon shape or season pair (`InquiryPlan.transfer`) | Using the model, not remembering a board | Never the same board twice in a row (`RECENT_WINDOW`) |
| Curiosity | Wonder toys with something to notice on every turn | Exploration and talk | No questions, no counts, no unlocks |
| Curiosity, relatedness | The real Moon outside keeps changing; play-together cards and the Moon Diary | Observation of the real sky, with a grown-up | Nothing is checked or counted |
| Relatedness | Five guides with voices, gifts and friendship memories (reward spec §3.7) | Coming back to a friend | Friends never get hungry or sad; "I miss you" at most once a day (zones) |
| Autonomy | Every area always open; any toy in any order; Rest at the end of each adventure | Choosing | The recommender only suggests |
| Story | The Star Rocket gains a part for each land helped | Helping in other lands | Never a gate; no part is ever removed |

### 3.11 Staying in the zone, and leading to other zones

- **In the zone.** Every space item carries a space `place`, its pieces come from `science/space/themes.ts`, and its
  guide gives the hints, the calming breath and the celebration in its own voice (science Q1 and zones Q4). Sessions
  scope by `Activity.place` (zones ZP2). The Wonder Deck is reachable only from Planet Parade.
- **Ways in.** Path 19 (Sky Isles, up, the Star Rocket pad) and zones' proposed path 24 (Tinker Canyon, up, the launch
  tower). Both show the parked rocket and Lumi's face.
- **Errands** (zones ZP9's catalogue; this spec proposes the data):

| Id | From | Note | To | Status |
|---|---|---|---|---|
| `warm_rock` | Canyon · Warm Ledge · `science.phys.sun_warmth` | Sunny's face, a sun and a warm rock | Space · Comet Slide · `sky_patterns`: where is the sun when the rock is warmest? (midday stop) | zones' errand, unchanged |
| `fin_lengths` | Sky · Kite Ridge · `measurement.length_units` | Albert's face, two fins as bars of ticks | Space · **Rocket Yard** · `compare_designs`: which fin is longer for the rocket? | zones' errand, new destination |
| `rover_tracks` | Space · Rocket Yard · `compare_designs` (two rovers' tracks) | Tardi's face, two rows of tyre marks | Sky · Kite Ridge · `measurement.length_units`: measure each track in cloud units | proposed here |

- **Leading out.** Lumi's farewell names a neighbour; the recommender's "next door" offers are Sky Isles and Tinker
  Canyon (zones §3.5).

### 3.12 What stays subject-agnostic

| Shared, unchanged | Space adds only |
|---|---|
| BKT, Elo, retention, the fact scheduler, range evidence | Seven SKILL_DAG nodes as areas open |
| Answers, equivalence, the inquiry lifecycle, families, `Stage`, tray, cards | Three models, four sky asks, five scene builders, one grading plugin |
| Recommender, errands, story moments, journal, rewards, voice packs, mixer | Data rows for each (§3.13) |
| The CPA policy (`player/cpa.ts`) | What each tier draws for space (§5.2) |

### 3.13 Seams shared with sibling specs

| Seam | File | Owner | What space needs |
|---|---|---|---|
| Space types in the science unions | `core/science.ts` | science SC-03 | Four union members, two `ask` values, `cue?`, kind ids S22-S26 |
| Model routing | `science/dispatch.ts` | science SC-05 | One registration line for `science/space/index.ts`, or one case per model |
| Family sub-builders | `scenes/science/*Scene.ts` | science SC-06 | One registration line per space builder |
| Content assembly | `content/science/index.ts` | science SC-09 | `...spaceItems()` |
| Skills into the DAG; stay in zone | `mastery/dag.ts`, `shell/session.ts` | science SC-10, zones ZP2 | Space nodes as areas open; place-scoped pools |
| Observations store | `science/journal.ts` | science SC-11 | `recordObservation` for the Moon Diary (kind `wonder:moon_diary`) |
| Land block, skills, cast ids, roster, map stage | `story/lands.ts`, `story/skills.ts`, `game/characters/types.ts`, `game/characters/roster.ts`, `world/land-maps.json` | zones ZP5 | One import each; `tardi` id and card; new roles and catchphrases; the `rocket_yard` stage; Sun & Moon Hill's skill removed; Grade 3 skills rehomed |
| `Place.wonder`, `BeatKind` | `story/types.ts` | zones ZP0 | `wonder?: true` (already planned); `"finale"` |
| Finale rule | `story/progress.ts` | zones ZP4 | One rule line calling `finaleDue` |
| Wonder memory | `world/memory.ts` | zones ZP1 | `memory.wonders` (already planned) |
| Opening the deck | `shell/useWorldNav.ts`, `world/LandView.tsx` | zones ZP7 | A `wonders` view for wonder places; the rocket in the Rocket Yard station slot |
| Trip vehicle | `world/TripVehicle.tsx` | zones ZP8 | `StarRocket` for trips to and from space |
| Errands | `world/errands.ts` | zones ZP9 | The three rows of §3.11 |
| Journal Wonders page | `story/journal/WonderPage.tsx` | zones ZP11 | Reads `wonders/data.ts` for pictures and lines |
| Little stars, gifts, den | `rewards/creatures.ts`, `rewards/keepsakes.ts`, `rewards/dens.ts` | reward RW-01, RW-06, RW-10 | Rows of §4.9; `souvenirsOwned()` for the rocket |
| Keepsake models | `scripts/blender/models/keepsakes.py` | reward RW-15 | Reused by `rocket.py` for rocket parts |
| Voice packs | `audio/lines.ts`, packs | voicepacks VP1, VP4 | One source call; a `space` pack; wonder lines heard in the journal go to `core` |
| Music and effects | `audio/sfx/*`, music sheets | audio spec SFX, MUSIC | §6.4 |
| Settings view | `settings/SettingsView.tsx` | reward RW-13 and audio ENGINE add lines there too | One mount line, after theirs |
| Play-together cards | `parent/coplay.ts` | (existing; no sibling owner) | One registration line |
| `desktop-1440` project | `playwright.config.ts` | zones ZP15 | Used for screenshots |

### 3.14 Modules and files

| File | New or changed | Purpose |
|---|---|---|
| `core/space.ts` | new | Space types and `MOON_CYCLE` |
| `story/space.ts`, `story/spaceSkills.ts`, `story/space.test.ts` | new | Land, places, skills; data tests |
| `scenes/sim/moon.ts`, `rover.ts`, `daylight.ts` (+ tests) | new | Pure models |
| `science/space/index.ts`, `grade.ts`, `diagnose.ts`, `misconceptions.ts`, `hints.ts`, `praise.ts`, `story.ts`, `themes.ts`, `tiers.ts`, `copyLint.ts` (+ tests) | new | The space plugin behind the dispatch door |
| `scenes/science/space/homeSkyScene.ts`, `sunPathScene.ts`, `moonRowScene.ts`, `bridgeScene.ts`, `roverScene.ts`, `sceneDerive.test.ts` | new | Boards |
| `content/science/space.ts` (+ test) | new | Generators and range ladders |
| `space/hemisphere.ts`, `space/HemisphereSetting.tsx` (+ tests) | new | The sky setting |
| `space/wonders/data.ts`, `orbits.ts`, `deckScenes.ts`, `WonderDeck.tsx`, `Orrery.tsx`, `PlanetLineup.tsx`, `GlobeTurn.tsx`, `StarJoin.tsx`, `MoonHop.tsx`, `TelescopeLooks.tsx`, `MoonDiary.tsx`, `RealBadge.tsx` (+ tests) | new | The Wonder Deck |
| `space/rocket.ts`, `space/StarRocket.tsx`, `space/finale.ts` (+ tests) | new | Rocket and finale |
| `space/lines.ts` (+ test) | new | Every space line, enumerated |
| `space/coplay.ts`, `space/FactSources.tsx` (+ tests) | new | Grown-up cards and the fact list |
| `space/art.json`, `space/art.test.ts`; `game/piece-sprites/space.json` | new | Art manifests |
| `scripts/blender/models/space.py`, `wonders.py`, `rocket.py` | new | Blender models that use the kit unchanged |
| `public/sprites/pieces/space/**`, `public/sprites/wonders/**`, `public/sprites/rocket/**` | new | Rendered WebP |
| `e2e/space.spec.ts` | new | End to end |
| `notebooks/space.py`; `docs/curriculum/space-facts.md` | new | The model notebook; the fact register |
| The one-line seams of §3.13 | changed by their owners | |

### 3.15 Platforms

| Platform | What it needs |
|---|---|
| **Web (browser)** | `space/` and `science/space/` load as lazy chunks when the child enters Starlit Space. Wonder art loads when the deck opens. All requests are same-origin under the existing CSP (`connect-src 'self'`); no NASA image or font is fetched at run time, because every picture is rendered offline in Blender. |
| **Installed desktop PWA** | Keyboard-first: every toy has a keyboard path (§5.1). At 1440x900 the orrery and globe draw larger (the board takes the space; hit sizes stay at least 56 px). The service worker precaches the space art once the land is entered. |
| **Capacitor phone and tablet** | Landscape (already locked). On short screens (`SHORT_SCREEN_QUERY`) the play screen is two columns, and the Wonder Deck uses the same split: the toy's controls left, its board right at `innerHeight − 128`. Line Up and Star Dots are checked at 667x375 so no two hit rings overlap (the known Free play stone gap must not repeat, invariant 15). No haptics plugin (science Q3). Android ships the `space` voice pack as an install-time asset pack (voicepacks §5.2). |
| **Godot desktop** | **No parity, stated.** Godot plays the Jungle's 7 activities only. `scripts/godot-data.ts` already exports only skills in Jungle `REGIONS`, so new space skills do not reach `godot/data/skills.json` and the drift guard stays green. One line in `godot/README.md`: "Starlit Space (science) is in the React build only." |

### 3.16 Performance and loading

| Budget | Value | Gate |
|---|---|---|
| Space code (both chunks, gzip) | ≤ 30 KB, inside the science spec's 45 KB science total | `scripts/check-bundle-budget.mjs` entry |
| Space content (gzip) | ≤ 15 KB, the science spec's per-land limit | same |
| Art | ≤ 2.5 MB WebP for pieces, wonders and the rocket (natives and the painting excluded) | `space/art.test.ts` sums the manifest |
| Globe | one 24-frame sprite sheet, ≤ 450 KB, one request | art test |
| Moving bodies | orrery 8 planets; Moon Hop 3 bodies; transform and opacity only | science SC-15 perf profile, extended to the deck |
| Long tasks | none over 50 ms while turning the orrery 20 times on the 4x-throttled phone profile | `e2e/space.spec.ts` perf case |

### 3.17 Where the Grade 3 math goes

| Option | For | Against | Verdict |
|---|---|---|---|
| Keep space-themed math areas in Starlit Space | Keeps the math with a space theme | Breaks one subject per land (world-design §7.1); leaves the universe without a home | No |
| Spread the four skills over existing math lands | No new land | Breaks the story-order rule (for example `time.elapsed` needs Snowy Mountains skills, but Sky Isles comes earlier); crowds K-2 lands with Grade 3 | No |
| **Observatory Peak**, a new post-v1 Grade 3 math land up from Snowy Mountains (zones §4.7) | Keeps every rule; its telescope dome, star clock and star steps keep a sky flavour for the math; the math spec's engines already cover all four (math-engine §4.7) | One more charted land on the map | **Yes (Q2)** |
| Drop them until Grade 3 is in scope | Simplest | `story/story.test.ts` requires each charted skill to have one home | No |

`base_ten.round`, `time.elapsed`, `data.line_plot` and `operations.patterns` move to Observatory Peak in ZP5's data
change. Lumi, Orbit, Nova and Twinkle stay in Starlit Space with new roles.

### 3.18 Where the earth and sky content goes

| Content | Today | After | Why |
|---|---|---|---|
| Sun, Moon and stars patterns (1-ESS1-1) | Rainy Wetlands, Sun & Moon Hill | Starlit Space: Comet Slide and Moon Garden | A sky land for the sky; the painting and the animals fit |
| Daylight through the year (1-ESS1-2) | Planned at Sun & Moon Hill (science spec) | Starlit Space: Star Bridge | Same |
| Sun & Moon Hill itself | Moss the Turtle, sky | Clean Pond Hill, K-ESS3-3, Moss stays (zones §4.6) | Fills a real gap in the Wetlands |
| Weather (K-ESS2-1) | Wetlands, Weather Tower | unchanged | Weather is Earth's air, not space |
| Sunlight warms (K-PS3-1, K-PS3-2) | Tinker Canyon, Warm Ledge (Wave C) | unchanged, linked by `warm_rock` and the launch-tower path | Ships sooner in Wave C; one home per skill |
| Earth events fast and slow (2-ESS1-1) | Wetlands, Washaway Banks | unchanged | Not about space |

`science.space.sky_patterns` keeps its id (no saves exist for a charted skill), and its prerequisite changes from
`science.earth.weather` (Wetlands, order 14) to `number_sense.compare` (Jungle, order 1), because Starlit Space
(order 8) may not depend on a later land. The science spec's Q7 rewiring table records it.

---

## 4. Content

### 4.1 The land

As in §3.2. Host: **Lumi** (first area's guide is the host in world-design §5; Moon Garden is listed first in the
grid of stations, and Lumi is already the host in `world/graph.ts`). Den (reward spec §4.4): the **Star Dome**, a
small observatory dome with star perches. Accessory for little stars: a comet tail (reward spec §4.2).

### 4.2 The five places

| Place (id) | Guide | Topic card | Skills | Stage | Props (pieces belong here) | Need / thanks |
|---|---|---|---|---|---|---|
| Moon Garden (`moon_garden`) | Lumi the Luna Moth. Sound "Flit, flit!". Catchphrase "Look up at night!" | SCIENCE · Moon & Stars | `stars_night`, `moon_shapes` | The rim of a moon crater full of moon-flowers (painting stage 460, 790) | Moon-flowers that bloom in each of the Moon's shapes; star sparkles; a Home Sky window wrapped in vines; day and night flower beds as bins | "Lumi flies at night. She wants her moon-flowers to bloom like the Moon." / "You found the Moon's pattern!" |
| Comet Slide (`comet_slide`) | Nova the Bat. "Eep, eep!". "Where is the sun now?" | SCIENCE · Day & Night | `sky_patterns` (gateway) | The comet platform (1150, 370) | A glowing sun ball on an arc of five stops; sky picture cards; Nova's roost branch | "Nova sleeps all day and wakes at sunset. Where will the sun be?" / "You followed the sun across the sky!" |
| Star Bridge (`star_bridge`) | Twinkle the Firefly. "Glow, glow!". "Long days, short days!" | SCIENCE · Daylight & Seasons | `daylight` | The deck of a bridge made of stars (1180, 700) | Firefly lanterns that light the planks from sunrise to sunset; four season lanterns (snowflake, blossom, sun, leaf); a season dial | "Twinkle's fireflies glow when it gets dark. Which season has the longest light?" / "You compared the daylight in every season!" |
| Rocket Yard (`rocket_yard`, new) | **Tardi the Water Bear** (new). "Squish, squish!". "Build it, then test it!" | SCIENCE · Build & Test | `define_problem`, `shape_function`, `compare_designs` | A grassy clearing where the Star Rocket stands (new stage, measured by hand on the painting, about 250, 560) | Lander feet (small, wide, spiky), rover wheels (thin, wide, bumpy), rocket noses (flat, round, pointy); grey dust, red sand, a rocky hill and a launch pad; a chart of footprints | "Tardi's rover keeps getting stuck. Can you build one that works?" / "You built it, tested it, and made it better!" |
| Planet Parade (`planet_parade`, `wonder: true`) | Orbit the Owl. "Hoo-hoo!". "Look closer, look farther!" | SCIENCE · Wonders | none | The ring of a big friendly planet (590, 360) | An orrery with a crank, planets and their shadows, a globe and lamp, star dots, a Moon hop, a brass telescope | "Orbit has a telescope and a box of sky toys. Come and look!" / (never helped) |

Each graded place has at least three kinds or variants (world-design §7.3): Moon Garden 7, Comet Slide 4, Star Bridge
5, Rocket Yard 3 variants over 4 jobs.

### 4.3 Skills

| Skill | Label | Grade | Prerequisites | Home | Standard | Little star (proposed name, reward spec Q3) |
|---|---|---|---|---|---|---|
| `science.space.sky_patterns` | The sun seems to rise, cross the sky and set | 1 | `number_sense.compare` | Comet Slide | 1-ESS1-1 | Sunpath |
| `science.space.stars_night` | Stars shine at night; the Moon by night and sometimes by day | 1 | `sky_patterns` | Moon Garden | 1-ESS1-1 | Nighty |
| `science.space.moon_shapes` | The Moon's shape changes in a pattern that repeats | 1 | `sky_patterns` | Moon Garden | 1-ESS1-1 (pattern); TX TEKS 2.8(C) (2017) | Moonbud |
| `science.space.daylight` | Some seasons have more daylight than others | 1 | `sky_patterns`, `number_sense.compare` | Star Bridge | 1-ESS1-2 | Daylong |
| `science.eng.define_problem` | Say what the problem is | K | none | Rocket Yard | K-2-ETS1-1 | Lookit |
| `science.eng.shape_function` | Choose a shape that does the job | 1 | `define_problem` | Rocket Yard | K-2-ETS1-2 | Shapey |
| `science.eng.compare_designs` | Test two designs and compare | 2 | `shape_function`, `number_sense.compare` | Rocket Yard | K-2-ETS1-3 | Tryit |

The land's gateway is `sky_patterns`. `define_problem` has no prerequisite, so a kindergartner has a graded place to
play from the first visit.

### 4.4 Kinds and variants

| Catalogue key | Kind | Place | Skill | Answer | Graded step | Concrete | Pictorial | Abstract |
|---|---|---|---|---|---|---|---|---|
| `sci_run:sky.sun_place` | S18 | Comet Slide | sky_patterns | `setup` | goal | drag the sun ball to the cue's stop | (derived) pick the sky picture for the cue | `sci_read:sun_chart` (below) |
| `sci_run:sky.sun_next` | S18 | Comet Slide | sky_patterns | `pick` + `setup` | explain (concrete), predict (pictorial) | free prediction, Go, explain cards | graded prediction from a still | sun chart |
| `sci_pattern:sun_path.order` | S18 | Comet Slide | sky_patterns | `sequence` | place | order 3-5 sky cards, first locked | same with smaller pictures and icon labels | (none: the pattern tier is pictorial at most) |
| `sci_read:sun_chart.highest` | S18 | Comet Slide | sky_patterns | `pick` | read | (derived only) | | a strip of sun-height bars for morning, midday, evening: which is highest? |
| `sci_run:sky.stars_place` | S18 | Moon Garden | stars_night | `setup` | goal | place star sparkles on the stops where you can see stars | pick the real picture (stars in a night sky, not a day sky) | a seen-when table with ticks |
| `sci_run:sky.moon_day` | S18 | Moon Garden | stars_night | `pick` | explain | step through a day and watch the Moon in a blue sky | "Can this picture be real?" (Moon in a blue sky: yes) | seen-when table |
| `sci_sort:sky_things.day_night` | S18 | Moon Garden | stars_night | `partition` | place | sun, Moon and stars into day, night and both beds | same with icon cards | (none) |
| `sci_pattern:moon.next` | S26 | Moon Garden | moon_shapes | `pick` | place | press "a few nights later", watch the Home Sky Moon, bloom the matching flower | a strip of 3-4 Moon pictures: which comes next? | moon chart |
| `sci_pattern:moon.order` | S26 | Moon Garden | moon_shapes | `sequence` | place | order 3-5 moon-flowers, first locked | same with Moon pictures | moon chart |
| `sci_pattern:moon.back_again` | S26 | Moon Garden | moon_shapes | `sequence` | place | after the round Moon, which two come next? | same | moon chart |
| `sci_read:moon_chart.round` / `.after_round` | S26 | Moon Garden | moon_shapes | `pick` | read | (derived only) | | Lumi's moon chart: a month of Moon icons in a row of nights |
| `sci_run:daylight.hang_lantern` | S18 | Star Bridge | daylight | `setup` | goal | turn the season dial and watch the planks light; hang each season lantern on its bar | (derived) pick which bar is summer | daylight chart |
| `sci_pattern:daylight_order.shortest_first` | S18 | Star Bridge | daylight | `sequence` | place | order the bars from shortest to longest (spring and autumn either way) | same with bar pictures | daylight chart |
| `sci_run:daylight.predict` | S18 | Star Bridge | daylight | `pick` | predict | (free at concrete) | a long light evening, or a short day: which season? | daylight chart |
| `sci_read:daylight.longest` / `.shortest` | S18 | Star Bridge | daylight | `pick` | read | | | the science spec's daylight chart |
| `sci_run:rover.problem` | S22 | Rocket Yard | define_problem | `pick` | explain | Go: watch it fail, then pick the problem card | from a still of the failure | a test chart showing the failure |
| `sci_run:rover.build` | S23 | Rocket Yard | shape_function | `setup` | goal | choose a part, Go, watch | predict which part will work from a still | `sci_read:test_results.rover` |
| `sci_run:rover.test_two` | S24 | Rocket Yard | compare_designs | `pick` | read | run both designs in two lanes, then read the footprint chart | predict, then read | the chart alone |

Explain steps that touch a cause beyond K-2 (where do the stars go in the day; why does the sun seem to move) use the
science spec's `reflect` mode: reason cards are offered, the child's pick is spoken back, and it is never graded.

### 4.5 Items per variant and range ladders

At least 12 items per variant (science spec SC-09). Hardest third marked for the range rule (`mastery/evidence.ts`).

| Variant | Easiest | Middle | Hardest (range evidence) |
|---|---|---|---|
| sun_place | cue `nova_fast_asleep` (midday) | sleeps or wakes, with the sun starting on the wrong side | a new frame and hill shape (transfer) |
| sun_path.order | 3 cards, morning to evening | 4 cards | 5 cards, starting at morning (not dawn) |
| stars_place | night stops only offered | all 8 stops | starting from midday, place the stars and the Moon |
| sky_things | sun and stars, two beds | add the Moon, three beds | a picture of a blue sky with a pale Moon among the cards |
| moon.next | 3 growing shapes | across the round Moon | across the dark Moon, which children find hardest |
| moon.order | 3 flowers | 4 | 5, crossing the round Moon |
| moon.back_again | round, then the next one | round, then the next two | starting from `fat_growing` |
| daylight.hang_lantern | summer and winter only | add spring | all four |
| daylight_order | two bars | three | four, with the equal pair |
| rover (all) | `land_softly`, 2 options | `cross_sand`, 3 options (two pass) | `climb_hill` (only bumpy passes), a new rover body (transfer) |

### 4.6 Misconception tags and corrections

All tags live in `science/space/misconceptions.ts`, are produced by `science/space/diagnose.ts`, and join the closure
test (`PRODUCIBLE_TAGS` keyed by catalogue key).

| Tag | Produced by | Correction (guide's words) | cpaHint |
|---|---|---|---|
| `sky.sun-moves-opposite` | sun placed on the evening side for `nova_sleeps` | "The sun comes up on the morning side. Watch it climb." | drop-to-concrete |
| `sky.sun-hides-behind-hill` | that explain card | "From our hill, the sun seems to go down on the evening side, then it is night." | stay |
| `sky.sun-path-backwards` | sun path in reverse order | "Start on the morning side and follow the sun across." | drop-to-concrete |
| `sky.stars-at-noon` | stars placed on a day stop | "In the day, the bright sky hides the stars. We see them at night." | stay |
| `moon.only-at-night` | Moon in the night bed when "both" is offered; "no" on a real daytime Moon picture | "Sometimes we can see the Moon in the day too!" | stay |
| `moon.random-shapes` | a non-adjacent next shape | "The Moon changes a little at a time. Look at the last one." | drop-to-concrete |
| `moon.keeps-growing` | after round, picks round or bigger | "After the round Moon, it gets thinner again." | stay |
| `moon.backwards` | order reversed from the locked first | "Start from the first flower and go a few nights later each time." | drop-to-concrete |
| `daylight.same-all-year` | equal bars hung for summer and winter | "Count the lanterns. Summer has more light than winter." | drop-to-concrete |
| `daylight.winter-long` | winter on the longest bar | "In winter it gets dark early. Its bar is the shortest." | stay |
| `eng.skip-problem` | a solution card picked as the problem | "First, what went wrong? Watch it again." | stay |
| `eng.colour-not-shape` | a colour or paint card picked as the problem | "Paint does not help it work. Look at its shape." | stay |
| `eng.thin-on-soft` | thin wheels or small feet on dust or sand | "Thin wheels sink in soft sand. Which wheels are wide?" | drop-to-concrete |
| `eng.first-is-best` | in test_two, picks the first lane regardless of the chart | "Look at the footprints. Which rover went farther?" | stay |
| `eng.changed-two` | a test where two parts changed (setup items) | "Change just one part, so the test is fair." | stay |

### 4.7 Wonder content and its sources

Each fact needs its source page before it ships (invariant 1). "Checked" means confirmed by this session's search;
"to fetch" means the page must be opened and quoted in `docs/curriculum/space-facts.md` before release.

| Look or toy line | Child words (Orbit) | Source | Status |
|---|---|---|---|
| The Sun is a star | "The Sun is a star. It is the closest star to Earth." | NASA, https://science.nasa.gov/sun/ | to fetch |
| Space has no blue sky | "Up in space there is no air, so the sky is black, even in sunshine." | NASA Space Place, "Why is the sky blue?" | to fetch |
| Stars by day | "At home, the stars are still there in the day. The bright sky hides them." | NASA scientist video on the Moon by day, https://www.nasa.gov/feature/episode-19-we-asked-a-nasa-scientist-why-can-you-see-the-moon-during-the-day | checked (stars lost against the bright daytime sky) |
| Earth is a ball that spins | "Earth is round like a ball. It spins all the way round once a day." | NASA Space Place | to fetch |
| The Moon's light | "The Moon makes no light. Sunlight lights it up." | NASA Space Place, Oreo Moon, https://spaceplace.nasa.gov/oreo-moon (each Moon lit on the side facing the Sun) | checked |
| The Moon's shapes | "The Moon's shapes take about a month to come round again." | NASA, https://science.nasa.gov/moon/moon-phases | to fetch |
| The Moon by day | "Some days you can see the Moon in the daytime too." | NASA (Moon up as much by day as by night) | checked |
| Footprints | "Astronauts walked on the Moon. There is no wind there to blow their footprints away." | a NASA Moon page on its missing atmosphere | to find (only secondary sources so far) |
| Planets go round the Sun | "Planets travel around the Sun. Earth is the third planet from the Sun." | NASA, https://science.nasa.gov/solar-system/ | to fetch |
| Jupiter | "Jupiter is the biggest planet." | NASA, https://science.nasa.gov/jupiter/ | to fetch |
| Saturn | "Saturn's rings are made of ice and bits of rock." | NASA, https://science.nasa.gov/saturn/ | to fetch |
| Mars | "Mars looks red because its dust is rusty." | NASA Space Place Mars colouring page, https://spaceplace.nasa.gov/coloring-pages/Mars.pdf ("rusty red colour ... iron oxide"); ESA, https://www.esa.int/ESA_Multimedia/Images/2025/02/How_Mars_turned_red | checked |
| Comets | "Comets are balls of ice and dust. Their tails point away from the Sun." | NASA Space Place, comets | to fetch |
| Floating astronauts | "On the space station, astronauts float, and water floats in little balls." | NASA | to fetch |
| Hammer and feather | "On the Moon, a hammer and a feather fell together. There is no air to slow the feather." | NASA NSSDC, https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html | checked |
| Moon hop | "The Moon pulls less than Earth, so the same hop goes much higher." | NASA Moon fact sheet (about one sixth of Earth's gravity, from memory) | to fetch |
| Fruit flies | "The first animals to go to space were fruit flies, in 1947. They came home safe." | NASA, A Brief History of Animals in Space; Smithsonian, https://howthingsfly.si.edu/ask-an-explainer/what-was-first-animal-be-launched-spaceship | checked by search (recovered alive) |
| Water bears | "Water bears are tiny. In 2007 some rode into space, and many were fine when they came home." | CORDIS, https://cordis.europa.eu/article/id/29839-water-bears-survive-space-environment-study-shows; Jönsson et al. (2008), *Current Biology* | checked |
| Star pictures | "Long ago, people joined stars into pictures." Per constellation: "This is the Big Dipper. It is part of the Great Bear." / "This is Cassiopeia, like a W." / "This is Orion. Look for the three stars of his belt." / "This is the Swan, also called the Northern Cross." / "This is Leo, the Lion." / "This is the Southern Cross." | IAU constellation pages (to fetch) | to fetch |

**Planet data** (`wonders/data.ts`, from the NASA planetary fact sheet, from memory; fetch before ship): diameters in km
Mercury 4,879, Venus 12,104, Earth 12,756, Mars 6,792, Jupiter 142,984, Saturn 120,536, Uranus 51,118, Neptune 49,528;
periods in days 88, 225, 365, 687, 4,331, 10,747, 30,589, 59,800. The orrery reads these, so a test can check the
ratios (invariant 11). Pronunciations follow NASA (for example "YOOR-uh-nus").

**What wonders never include:** black holes, the Sun's end, asteroid impacts, dinosaurs' extinction, star signs or
astrology, and any animal hurt in spaceflight.

### 4.8 The guides and their facts

Space has no native animals, so its guides are Earth animals with a true tie to the sky or to spaceflight. Each
guide's real behaviour **is** its area's pattern, which helps the fact and the lesson reinforce each other.

| Guide | Area | Animal fact (kept or new) | Sky or space tie | Source | Why this animal |
|---|---|---|---|---|---|
| Lumi the Luna Moth (host) | Moon Garden | "A grown-up luna moth has tiny mouthparts and does not eat." (kept) | "I fly at night. My name means moon." | MDC, https://mdc.mo.gov/discover-nature/field-guide/luna-moth (checked: adults do not eat); name for Luna, the Roman moon goddess, Clemson HGIC, https://hgic.clemson.edu/factsheet/luna-moth/ (to fetch) | A night flyer named for the Moon |
| Nova the Bat | Comet Slide | "Bats are the only mammals that can fly." (kept) | "Many bats sleep in the day and fly out in the evening." | San Diego Zoo (kept); a National Park Service bat page (to fetch) | Her day is the sun's path: asleep at sunrise, awake at sunset |
| Twinkle the Firefly | Star Bridge | "Each kind of firefly flashes its own pattern of light." (kept) | "Some fireflies flash together on early summer evenings." | NPS, https://www.nps.gov/grsm/learn/nature/fireflies.htm (checked: late May to early June evenings) | She glows in the long evenings of summer |
| Orbit the Owl | Planet Parade | "An owl can turn its head most of the way around." (kept) | "My big eyes help me see when it is dim." | San Diego Zoo owl page (to fetch) | A watcher of the night sky, with big eyes like a telescope |
| **Tardi the Water Bear** (new) | Rocket Yard | "Water bears are tiny animals that live in moss and water." | "In 2007 some water bears rode into space, and many were fine when they came home." | CORDIS (checked); Jönsson et al. 2008 | A real space traveller that came home alive; tough and tiny, a good engineer's mascot |

**Sensitivity.** The famous animal astronauts (Laika the dog, many early monkeys, the Skylab spiders Arabella and
Anita) died during or after their flights. This spec uses none of them as guides or facts. Fruit flies (1947) and
tardigrades (2007) returned alive, and are the only spaceflight animals mentioned.

**Roster and art changes** (data handed to ZP5 and ZP16):

| Id | `role` (roster) | Personality, voice and moves (unchanged unless new) | `cast.py` look |
|---|---|---|---|
| `lumi` | "Moon and stars in the Moon Garden" | unchanged | unchanged |
| `nova` | "Day and night on Comet Slide" | unchanged; note `cast.py` draws a fruit bat, and the bat fact stays general | unchanged |
| `twinkle` | "Daylight and seasons on the Star Bridge" | unchanged | unchanged |
| `orbit` | "Wonders at the Planet Parade" | unchanged | unchanged |
| `tardi` (new) | "Building and testing in the Rocket Yard" | "Tough little tinkerer"; voice "Small, steady, cheerful"; moves "Waving all eight stubby legs" | "tiny chubby water bear (tardigrade), soft translucent peach body, round snout, eight stubby legs with tiny claws" |

### 4.9 Rewards data (rows for the reward spec's tables)

| Table | Rows from space |
|---|---|
| Little stars (`rewards/creatures.ts`) | The seven names of §4.3, with emblems: a sun arc, a star, a Moon shape, a lantern bar, a magnifier, a wheel, two flags |
| Gifts (`rewards/keepsakes.ts`) | Moon Garden: a moon-flower. Comet Slide: a sun ball. Star Bridge: a firefly lantern. Rocket Yard: a pair of wide wheels. Planet Parade: none (wonder) |
| Souvenir | a star compass |
| Den | Star Dome (Lumi) |
| Friendship facts (second fact per guide) | The sky ties in §4.8 |

### 4.10 Art

| Asset | Count | How | Package |
|---|---|---|---|
| Land painting | 1 (exists, `land_space_14`) | Unchanged. One new stage (`rocket_yard`) measured by hand in `world/land-maps.json`. No repaint (Q14). | SU-13 measures; ZP5 commits |
| Natives | 5 (lumi, orbit, nova, twinkle, tardi) | `scripts/sprites/cast.py` NATIVES entries (tardi new), `queue_natives.sh` on the GPU machine, packed by `ship_animal.sh`; name-tag faces until drawn | SU-13 |
| Board pieces (`public/sprites/pieces/space/`) | about 45: sun ball (idle, lit); 8 moon-flowers in both mirrors (16); star sparkle; Moon token; firefly lantern (off, lit); 4 season lanterns; 9 rover parts; rover body, lander body, small rocket; 4 ground tiles; flag; footprint and tyre-mark stamps | Blender `scripts/blender/models/space.py` with the kit unchanged; cel-shaded, ink outline, WebP at 2x; no numerals or words | SU-12 |
| Home Sky frames | 3 (vines, comet rim, star planks) plus the hill | Blender, same family | SU-12 |
| Wonder pictures (`public/sprites/wonders/`) | 8 planets, the Sun's edge, the Moon, a comet, the space station with a floating astronaut animal, a hammer and feather, a fruit fly, a water bear, the telescope prop, the orrery rig, 6 constellation figures (line art), the globe sheet (24 frames) | Blender `wonders.py`. Planets use true colours and bands, no faces. Textures may be painted from NASA public-domain maps at build time; nothing is fetched at run time. | SU-12 |
| Star Rocket (`public/sprites/rocket/`) | body, 17 part layers | Blender `rocket.py`, importing the reward spec's keepsake models so a souvenir looks the same in the den and on the rocket | SU-12 |
| Icons | Real! badge, morning side, evening side, 8 time notches, 4 seasons | inline SVG in code | SU-05, SU-08 |

### 4.11 Play-together cards (grown-ups, read, not spoken)

One per area plus two for the deck (`space/coplay.ts`):

- Comet Slide: "Go outside in the morning and in the afternoon. Where is the sun each time? Point, but never look right at the Sun."
- Moon Garden: "Tonight, look at the Moon together. Is it thin, half or round? Look again in a few nights."
- Moon Garden: "Some days the Moon is up in the daytime. Look for it together on a clear morning or afternoon."
- Star Bridge: "At bedtime, is it still light outside or already dark? Ask again in another season."
- Rocket Yard: "Build a little car from a box. Try thin and wide wheels on a rug. Which rolls better?"
- Planet Parade: "Find the brightest star-like dot after sunset. It might be a planet!"
- Planet Parade: "Turn a ball near a lamp. Which side is in daytime?"

---

## 5. Accessibility, CPA and the non-negotiables

### 5.1 Accessibility, surface by surface

| Surface | Pointer and touch | Keyboard | Screen reader | Pre-reader | Motion and calm |
|---|---|---|---|---|---|
| Home Sky boards | Drag or tap-to-place; 56 px hits | Pick up with Space or Enter; arrows step along the arc's stops in order; Space drops | The sun is "the sun"; stops are "dawn, morning side", "midday, high in the sky", and so on; live region announces "sun at midday" | Every card and stop speaks on tap and focus | Glide replaced by before and after stills |
| Time notches | Tap a notch | Radiogroup with roving tabindex; arrows | Each notch is named with its word | Icon plus voice | Sky colour changes instantly |
| Moon row | Drag or tap-to-place | As above | Cards named by shape and growing or shrinking ("half Moon, growing") | Spoken names | Flower opening is a still swap |
| Star Bridge | Drag lanterns to hooks; dial | Radiogroup dial; pick up and drop | Bars named by season and "more" or "less light" after Done only, so the comparison stays the child's | Season icons and words; lanterns can be counted | Lanterns light all at once |
| Rocket Yard | Tray parts, Go, Watch again | Tray buttons, Go is a button | Outcome sentence from the table ("The wide wheels crossed the sand.") | Picture cards with voices | Before and after stills; no dust in calm |
| Orrery | Crank button; tap planets | Crank on Enter; planets in order from the Sun with Tab | "Mars, fourth from the Sun" | Voice on tap | One step per press; no continuous spin anywhere |
| Line Up, Star Dots | Tap-to-place, taps | Pick up and drop; stars in Tab order | Planets and stars named; "star 3 of 7" | Numbers are spoken | Lines draw instantly |
| Globe | Turn buttons, dial | Radiogroup | "Our hill in sunlight, morning" | Spoken | Frame steps only |
| Moon Hop | Hop and Drop buttons | Buttons | Outcome spoken ("On the Moon, the hop went much higher.") | Spoken | Before and after stills |

Also:

- **Colour never alone:** day and night beds carry a sun and a Moon icon and words; daylight is length plus lantern
  count plus season icon; Moon shapes differ by shape; the Real! badge has an icon and a word.
- **Contrast on night boards:** text, captions and focus rings sit on light panels framed outside the dark sky, and
  meet WCAG 2.2 contrast (4.5:1 text, 3:1 controls) in default, calm and high-contrast themes.
- **Flashing:** fireflies, star twinkles and the next-star hint flash at most once a second and over a small area,
  well under WCAG 2.3.1's three flashes a second (from memory). Twinkling is off in calm mode and under reduced motion.
  Twinkle timing uses a seeded pattern so screenshots are stable.
- **No fine motor demands:** Star Dots is tap-to-tap, never drag-a-path; nothing needs a long press.
- **Sound is never required:** the rocket's whoosh and Moon Hop's thump have captions; nothing depends on hearing.
- **Dyslexia-friendly:** the Atkinson font for every label; printed names are never needed.

### 5.2 CPA for space

| Skill | Concrete (act on it) | Pictorial (predict from a picture) | Abstract (read a chart) |
|---|---|---|---|
| sky_patterns | Move the sun ball along the arc; step the time notches and watch | Pick the sky picture for a cue, or the next picture | A strip of sun-height bars: when was the sun highest? |
| stars_night | Place star sparkles on the night stops; sort sky things into beds | "Can this picture be real?" | A seen-when table: which is seen only at night? |
| moon_shapes | Press "a few nights later" and bloom the matching flower | A strip of Moon pictures: which comes next? | Lumi's moon chart: which night was round, and what came after |
| daylight | Turn the season dial; hang lanterns on bars | A picture of a long light evening: which season? | A daylight bar chart: longest, shortest |
| engineering (3) | Choose a part, press Go, watch | Predict from a still which part will work | Read the footprint chart |

Pictorial pictures are icon renders of the same Blender assets (science-engine §3.8). Drop to concrete uses the
place's own noun: "Show me with the moon-flowers", "the sun ball", "the lanterns", "the rover". Wonders are outside
CPA: they are not concepts taught to mastery.

### 5.3 The non-negotiables, one by one

| Rule | How space keeps it |
|---|---|
| No timers | No countdown anywhere (the launch is "Ready ... blast off!" on the child's tap). Outcome playback is capped at 2.5 s and skippable, never a limit on the child. Days and nights are stepped by the child. |
| No punitive streaks | Nothing counts days or nights in a row, including the Moon Diary. |
| No leaderboards | None. |
| No loot or variable-ratio rewards | Wonders pay nothing. Rocket parts follow owned souvenirs only. Data order is fixed; a static test bans `Math.random`, `crypto`, `Date` and timers in `space/wonders/*`, `space/rocket.ts` and `space/finale.ts` (zones' static test pattern). |
| Process praise | "You moved the sun up high, step by step!", "You changed just one part and tested it!", "You kept trying!" Never "smart" or "clever" (`BANNED_CHILD_WORDS`). |
| CPA per concept | §5.2 for every graded skill. |
| Mastery-gated, never coverage-gated | Areas always open (`ALL_AREAS_OPEN`); wonders never unlock or gate; the rocket never gates the trip; the finale celebrates and blocks nothing. |
| COPPA-clean | Nothing leaves the device. The hemisphere is a two-word grown-up setting, not a location. The Moon Diary stores a shape id and a local day only. Fact source URLs are shown to grown-ups as plain text behind the parental gate, never as tappable links (kids' app store rules on links out, from memory). No third-party requests. |
| Voice-first | Every prompt, card, planet, star, chart row and outcome is spoken in its guide's voice; **Hear it again** everywhere. |
| Accessibility-first | §5.1. |

### 5.4 Copy rules for space (lint: `science/space/copyLint.ts`, run over every space string)

- **Banned:** "hours", "o'clock", month names, "left", "right" (in sky copy), "phase", "waxing", "waning", "lunar",
  "the sun goes around", "the sun goes to sleep", "the stars come out", "the stars go away", "mission", "countdown",
  "3, 2, 1", plus `BANNED_CHILD_WORDS` and zones' time-pressure words ("hurry", "quick", "before").
- **Required framing:** sky motion is "seems to" or "from our hill" in explain and correction lines.
- **Facts:** every line marked as a fact has a source (invariant 1).

---

## 6. Audio and narration

### 6.1 Line inventory

Every line is enumerated by `space/lines.ts` (and, for graded items, the science spec's `science/lines.ts` reading
`science/space/story.ts`), so the build fails until the space pack is rendered or the lines sit in voicepacks'
pending list.

| Source | Speaker | Lines (estimate) |
|---|---|---|
| Land: arrival, farewell, host back-line, five hellos, needs, thanks, catchphrases | lumi, nova, twinkle, orbit, tardi | 25 |
| Graded variants (asks at three tiers, four hint rungs and their abstract restatements, two praises, wonder line, outcome sentences, card says, explain cards) | the place's guide | 620 |
| Corrections (15 tags) | the place's guide | 15 |
| Wonder Deck: toy intros, 8 planet names and facts, 6 constellations, globe positions, Moon Hop outcomes, 16 looks, clues in Line Up | orbit | 120 |
| Moon Diary | lumi | 8 |
| Star Rocket: 17 part lines, launch and landing | lumi | 21 |
| Finale | storyteller and hosts | 8 |
| Errand intros at space places | as zones ZP14 | 4 |
| **Total** | | **about 820** |

At the science spec's rate (about 1,700-2,600 lines in 3.5-5.5 GPU hours), this is about two hours of rendering on
Tyler's machine.

### 6.2 Voices

- Lumi, Nova, Twinkle and Orbit already have rows in `scripts/narration/voices.json` (LibriTTS-R reader plus
  `energy` and `pace`), and the toon pass raises pitch by size (`toon.py`).
- **Tardi** needs a new row (voicepacks §6.4): a small, steady, cheerful voice, `energy` 1.0, `pace` 0.95.
- Facts are spoken by Orbit in plain factual language, not by the storyteller, to keep one voice per place. The
  storyteller speaks only the finale and the Rest line.

### 6.3 Clips

- **No phoneme clips** and no word-level composition: every space line is a whole sentence per speaker, so the
  existing render path covers it.
- **Proper nouns** (planet and constellation names, "tardigrade") pass a listening check against NASA
  pronunciations. If the TTS misreads one, the render text uses a respelling while the line id stays the display text
  (a `sayAs` field, requested from voicepacks VP2).
- **Planet names heard in the journal** (the Wonders page) are assigned to the `core` pack ("core wins", voicepacks
  §2.4); everything else goes to the `space` pack.

### 6.4 Non-speech sound (requests to the audio spec)

| Event | Sound | Rule |
|---|---|---|
| Rocket lift | a soft whoosh, no low rumble | under the narration duck; captioned |
| Orrery crank | one music-box tick per turn | the land's pentatonic scale (audio spec §1.2) |
| Star Dots | one note per star, rising through the pentatonic scale | deterministic |
| Moon Hop | a soft "boing", slower on the Moon | captioned |
| Rocket Yard | the area's instrument; the audio spec has none for a fifth place: **kalimba** proposed | |
| Wake of a little star | the reward spec's sound | |

### 6.5 Rendering order

1. Slice A lines (Wonder Deck, rocket, land, Moon Diary) render first, so the first slice ships voiced.
2. Rocket Yard lines with science Wave C.
3. Sky areas with their slice.
Until a batch renders, its lines are pending and play in the on-device voice (voicepacks §6.5); planet names must be
in the first batch, because device voices vary most on proper nouns.

---

## 7. Testing strategy

### 7.1 Unit invariants (build-failing; Vitest, co-located, each file imports `{ describe, it, expect, vi }` from "vitest")

| # | Invariant | File |
|---|---|---|
| 1 | Every fact (wonders, guides, looks, constellations) has a non-empty `source` on an allowed host (nasa.gov, science.nasa.gov, spaceplace.nasa.gov, nssdc.gsfc.nasa.gov, esa.int, cordis.europa.eu, si.edu, nps.gov, mdc.mo.gov, sandiegozoo.org, iau.org, clemson.edu), and the fact register lists it | `space/wonders/data.test.ts`, `story/space.test.ts` |
| 2 | Starlit Space has subject science, 5 places, one `wonder: true` with no skills; every other place has 1-3 skills and at least 3 variants | `story/space.test.ts` |
| 3 | Each of the 7 skills has exactly one home; no prerequisite comes from a land later in story order; the gateway is `sky_patterns` | `story/story.test.ts` (ZP5 counts) and `story/space.test.ts` |
| 4 | `MOON_CYCLE` has 8 entries and is cyclic: stepping 8 times returns to the start; `next` of the last is the first | `scenes/sim/moon.test.ts` |
| 5 | Every model is total over its domain, deterministic and under 1 ms | `scenes/sim/*.test.ts` |
| 6 | Grading never reads the hemisphere: every item grades the same for `north` and `south`, and mirroring is a render transform only | `science/space/grade.test.ts` |
| 7 | Stars rule: placements containing {6, 7} and inside {5, 6, 7} pass; any day stop fails | `science/space/grade.test.ts` |
| 8 | Daylight: summer > spring = autumn > winter; any order with spring and autumn swapped passes | `scenes/sim/daylight.test.ts` |
| 9 | Rover: every job has at least one passing and one failing part; `test_two` pairs never tie; the two designs differ in exactly one slot (the science spec's one-variable check) | `scenes/sim/rover.test.ts` |
| 10 | Every space tag is producible and has a correction; every variant has four hint rungs with speech and caption | the science closure and coverage tests |
| 11 | Planet order, diameters and periods match the fact sheet table; Uranus is bigger than Neptune; the orrery's angle after one Earth period is 360 for Earth | `space/wonders/orbits.test.ts` |
| 12 | The globe's frames turn west to east (counter-clockwise seen from above the North Pole), so the inset's sunrise is on the morning side | `space/wonders/orbits.test.ts` (frame metadata) |
| 13 | The Wonder Deck writes nothing but `memory.wonders` and the Moon Diary's one observation: a database spy over every toy | `space/wonders/WonderDeck.test.tsx` |
| 14 | No randomness or clock in `space/wonders/*`, `space/rocket.ts`, `space/finale.ts` | the static test pattern |
| 15 | At 667x375, no two hit rings in Line Up or Star Dots overlap, and every hit is at least 56 CSS px | `space/wonders/deckScenes.test.ts` |
| 16 | `partsOn` is monotone: more souvenirs owned never removes a part; zero owned still renders the rocket; the trip is offered with zero parts | `space/rocket.test.ts` |
| 17 | `finaleDue` is false while any K-2 place is unhelped or charted; true once all are helped; places with a Grade 3 skill and wonder places are ignored | `space/finale.test.ts` |
| 18 | Copy lint over every space string (§5.4) | `science/space/copyLint.test.ts` |
| 19 | Every space line is enumerated, has a speaker with a `voices.json` row, and is in the `space` or `core` pack | `space/lines.test.ts` |
| 20 | Every art manifest entry exists on disk; celestial assets carry `noFace: true`; total size within budget | `space/art.test.ts` |
| 21 | The hemisphere setting reads `north` when unset or invalid, saves only `north` or `south`, and rides in the backup snapshot | `space/hemisphere.test.ts` |
| 22 | Flash rate: every twinkle and glow animation has a period of at least 1 s | `space/wonders/data.test.ts` (animation table) |

### 7.2 Property and round-trip tests

- Every scene builder: `deriveAnswer` round-trips to the grader for every accepted answer, and a random wrong answer
  fails (`scenes/science/space/sceneDerive.test.ts`).
- The derived pictorial and abstract views (`science/space/tiers.ts`) take their keys from the model for every item.
- Simulated learners (science spec harness): a learner who knows the Moon pattern masters `moon_shapes` within the
  range rule; a guesser on three-card picks does not (pGuess from the answer space).

### 7.3 End to end (Playwright with `@axe-core/playwright`): `e2e/space.spec.ts`

1. World map to Starlit Space by the Sky Isles signpost; the rocket trip plays and is skippable; axe 0 on the land page.
2. Comet Slide by keyboard only: pick up the sun, step to midday, drop, Done; the celebration beat waits for "Keep
   going".
3. The same item by pointer, and by tap-to-place.
4. Moon Garden `moon.order` with a wrong first try: the first hint is a nudge, never the worked answer.
5. Rocket Yard: choose wide wheels, Go, outcome caption present; with reduced motion, a before and after still and no
   animation.
6. Wonder Deck: open every toy; turn the orrery five times by keyboard; complete Line Up by tap-to-place; complete
   Star Dots; axe 0 on each toy.
7. Hemisphere: set "south" in the grown-ups' area; Moon pictures carry `data-mirror="-1"`; Star Dots starts with the
   Southern Cross; grading unchanged.
8. Zero third-party requests across the whole flow (the existing CSP test).
9. Calm mode: no twinkle animations running (computed style), and the deck still works.
10. The finale with a fixture save where every K-2 area is helped: it plays once, is skippable, and does not replay.

### 7.4 Screenshots and fit

Baselines for the land page, each of the four graded boards, the Wonder Deck and each toy, and the Rocket Yard station,
at three sizes: phone 667x375 (`phone-landscape`), iPad 1180x820 (`ipad-landscape`) and desktop 1440x900 (zones' new
`desktop-1440` project). `npm run check:fit` gains the space land page and the deck. Known container caveat: text glyphs
differ between this Linux container and Windows (CLAUDE.md), so baselines are taken on the same platform as CI.

### 7.5 Checks with people

- **Facts:** every line in §4.7 read against its source page (`docs/curriculum/space-facts.md`), and NGSS and TEKS
  wording quoted from official pages, by someone with network access to them.
- **Listening:** Tyler listens to the planet names and each guide's first ten lines.
- **Art:** Tyler reviews the guides, the rocket and the planets at the Jungle's level of detail.
- **Children:** three to five children aged 5-7 with a grown-up present, watching for confusion between the space
  view (globe, orrery) and the Home Sky, between lore and fact, and for any fear of the dark sky. No recording, no
  data collection.

---

## 8. Build breakdown

> **Revision 4 (2026-11-30):** the waves, merge points and file ownership in this section are superseded by the
> whole-game plan (`docs/plans/2026-11-29-whole-game-plan.md` §5-§6), which runs every package below inside one of its
> wave packages with one owner per file per step. The scope, acceptance gates and sizes listed here still apply.


Sizes: **S** up to 2 days, **M** up to a week, **L** more than a week. Each file has one owner within this spec. A
one-line change in a sibling's file is listed as a hand-off and lands in that owner's window.

### 8.1 Work packages

| WP | What | Owns (creates or changes) | Depends on | Acceptance gates | Size |
|---|---|---|---|---|---|
| SU-01 | Land, places and skills as data | `story/space.ts`, `story/spaceSkills.ts`, `story/space.test.ts`. Hand-offs to ZP5: the `SPACE_LAND` import in `story/lands.ts`, the `SPACE_SKILLS` spread in `story/skills.ts`, the `tardi` id and roster rows, the `rocket_yard` stage | zones ZP0 (`Place.wonder`); Q1-Q4 answered or defaulted | Invariants 2, 3; every place has need, thanks, props, stage and topic; guide facts sourced | S |
| SU-02 | Space types | `core/space.ts`. Hand-off to SC-03: the union members and kind ids in `core/science.ts` | science SC-03 (or a draft of it) | `tsc` clean; the schema accepts one fixture item per variant | S |
| SU-03 | Models: moon, rover, daylight | `scenes/sim/moon.ts`, `rover.ts`, `daylight.ts` and their tests | SU-02; science SC-04 `types.ts` | Invariants 4, 5, 8, 9 | M |
| SU-04 | The space grading plugin | `science/space/index.ts`, `grade.ts`, `diagnose.ts`, `misconceptions.ts`, `hints.ts`, `praise.ts`, `story.ts`, `themes.ts`, `tiers.ts`, `copyLint.ts` and tests. Hand-off to SC-05: one registration line in `science/dispatch.ts` | SU-03; science SC-05 | Invariants 6, 7, 10, 18; tier keys from the models | M |
| SU-05 | Boards | `scenes/science/space/homeSkyScene.ts`, `sunPathScene.ts`, `moonRowScene.ts`, `bridgeScene.ts`, `roverScene.ts`, `sceneDerive.test.ts`; inline SVG icons. Hand-off to SC-06: registration lines | SU-04; science SC-06, SC-07 | Round trips; 56 px hits; keyboard paths headless; mirror does not change `deriveAnswer` | M |
| SU-06 | The sky setting | `space/hemisphere.ts`, `space/HemisphereSetting.tsx` and tests. Hand-off: one mount line in `settings/SettingsView.tsx` (after RW-13 and the audio ENGINE lines) | none | Invariant 21; axe 0 on the setting | S |
| SU-07 | Space content | `content/science/space.ts` and its test. Hand-off to SC-09: one line in `content/science/index.ts` | SU-04, SU-05; science SC-09 | At least 12 items per variant; ladders of §4.5; hardest third marked; transfer items flagged | M |
| SU-08 | The Wonder Deck | `space/wonders/data.ts`, `orbits.ts`, `deckScenes.ts`, `WonderDeck.tsx`, `Orrery.tsx`, `PlanetLineup.tsx`, `GlobeTurn.tsx`, `StarJoin.tsx`, `MoonHop.tsx`, `TelescopeLooks.tsx`, `MoonDiary.tsx`, `RealBadge.tsx` and tests. Replaces zones ZP13 | zones ZP1 (`memory.wonders`), ZP7 (the `wonders` view); science SC-11 (`recordObservation`, Moon Diary only); SU-06; works before the science engine | Invariants 1, 11-15, 22; reduced motion and calm honoured; axe 0 per toy | L |
| SU-09 | Star Rocket and finale | `space/rocket.ts`, `space/StarRocket.tsx`, `space/finale.ts` and tests. Hand-offs: one import in `world/TripVehicle.tsx` (ZP8), the station slot in `world/LandView.tsx` (ZP7), the rule line in `story/progress.ts` and `"finale"` in `BeatKind` (ZP4, ZP0) | reward RW-06 (`souvenirsOwned`); ZP0, ZP4, ZP7, ZP8 | Invariants 16, 17; skippable; once only; still under reduced motion | M |
| SU-10 | Lines | `space/lines.ts` and its test. Hand-off to VP1: one source call in `audio/lines.ts` | SU-04, SU-07, SU-08, SU-09 | Invariant 19; pending rule green | S |
| SU-11 | Grown-up cards and fact list | `space/coplay.ts`, `space/FactSources.tsx` and tests. Hand-offs: one registration line in `parent/coplay.ts`; one entry in `parent/ParentArea.tsx` (after RW-13) | SU-08 | URLs as plain text behind the gate; axe 0 | S |
| SU-12 | Pieces, wonders and rocket art | `scripts/blender/models/space.py`, `wonders.py`, `rocket.py`; `public/sprites/pieces/space/**`, `public/sprites/wonders/**`, `public/sprites/rocket/**`; `game/piece-sprites/space.json`; `space/art.json`, `space/art.test.ts` | the piece-art pipeline merged (the kit unchanged); reward RW-15 keepsake models for rocket parts | Invariant 20; Tyler's review | L (Blender machine) |
| SU-13 | Guides, voices and the map stage | GPU runs of `queue_natives.sh` for the five guides; `public/sprites/{lumi,orbit,nova,twinkle,tardi}/`. Hand-offs: the `tardi` row in `scripts/sprites/cast.py` and `DRAWN_NATIVES` (ZP16), the `tardi` row in `voices.json` (voicepacks §6.4), the measured `rocket_yard` stage (ZP5) | ZP5, ZP16 | The roster test matches `public/sprites/`; Tyler's review of each guide | L (GPU machine) |
| SU-14 | End to end, axe, screenshots | `e2e/space.spec.ts` and its baselines. Hand-off: entries in `scripts/mobile/fit-check.mjs` (after ZP15) and in `scripts/check-bundle-budget.mjs` (after SC-15) | SU-05 to SU-11; zones ZP15 (`desktop-1440`) | §7.3 and §7.4 green in the container and on Windows | M |
| SU-15 | Notebook, fact register, docs | `notebooks/space.py` (marimo reading DuckDB tables exported from the models: sun stops, Moon cycle, daylight bars, rover table, planet sizes and periods; sliders for orrery days, hemisphere and season; one panel per column; Okabe-Ito colours), `scripts/space/export-models.ts`, `docs/curriculum/space-facts.md`; one line in `godot/README.md`. Hand-offs to ZP17: paragraphs for world-design §3 (land 8) and story-bible §2 (lore) | SU-03, SU-08; network access to NASA, IAU, NGSS and TEA pages (Q15) | Every fact quoted from its page; the notebook runs headless and recomputes the tables | S |

### 8.2 Order

1. **Wave 1, in parallel now:** SU-01 (on defaults), SU-02 (against the science draft), SU-03, SU-06, SU-15's fact
   register, and SU-12 starting with planets and the rocket body (art takes longest).
2. **Wave 2, after zones ZP0, ZP1 and ZP7:** SU-08, SU-09, SU-11, and SU-10 for those lines.
3. **Wave 3, with science Wave C:** SU-04, SU-05 and SU-07 for the Rocket Yard (engineering needs only `sci_run`).
4. **Wave 4, with the sky slice:** SU-04, SU-05 and SU-07 for Comet Slide, Moon Garden and Star Bridge; SU-13; SU-14.

### 8.3 Slices that can ship

| Slice | What the child gets | Needs |
|---|---|---|
| **A. Wonders and the rocket** | Starlit Space opens with Planet Parade's Wonder Deck, the Moon Diary and the parked Star Rocket; the other four areas show as being painted | SU-01, SU-06, SU-08, SU-09, SU-10, SU-11, SU-12 (deck and rocket art), zones ZP0, ZP1, ZP7. **No science engine needed.** |
| **B. Rocket Yard** | Graded engineering (K-2-ETS1-1/2/3), the World's only engineering area | Slice A plus SU-02 to SU-05, SU-07 for rover items; science SC-01 to SC-10 (Wave C) |
| **C. The sky** | Comet Slide, Moon Garden, Star Bridge | Slice B plus the sky items; the science `sky` model (SC-04) |

### 8.4 Gates for each slice

Every invariant in §7.1 that touches the slice; axe 0; e2e green on Linux and Windows; facts verified for every line
in the slice; Tyler's art and listening review; the bundle budget green.

---

## 9. Risks and open questions

### 9.1 Risks

| # | Risk | Handling |
|---|---|---|
| 1 | Graded universe content looks thin to Tyler (four sky skills and three engineering skills). | The Wonder Deck carries the universe with six hands-on toys and 16 looks; the slice order ships it first. Q6 offers the choice. |
| 2 | A fact is wrong or out of date. | Every fact has a source and a "to fetch" status until quoted; the register is a release gate; invariant 1. |
| 3 | Children mix up lore ("little stars began up here") with facts about real stars. | Real! badges on facts, no faces on celestial bodies, story said by the storyteller and hosts; child tests watch for it (§7.5). |
| 4 | The starry island contradicts "stars are not seen in the day". | It is taught as a contrast: in space there is no blue sky (§3.6, §3.9). |
| 5 | Hemisphere differences make pictures wrong for some children. | The sky setting; season words by picture; "morning side" and "evening side" instead of left and right. |
| 6 | The Globe toy confuses five-year-olds (naive day and night models). | Ungraded; always paired with the Home Sky inset; child tests; Orbit's words stay at "our side turned to the Sun". |
| 7 | Line Up's true sizes make Mercury tiny on a phone. | 56 px hit rings drawn faintly; minimum drawn size 8 px; invariant 15. |
| 8 | Flashing fireflies and twinkles trouble a photosensitive child. | At most one flash a second over small areas; off in calm and reduced motion; invariant 22. |
| 9 | Shared-file collisions with the science, zones, reward and voicepacks packages. | Every shared change is a one-line hand-off in its owner's window (§3.13); the space data lives in its own files. |
| 10 | Kind-id collisions (S21). | Renumbered once here (§0.2) and recorded in `core/science.ts`. |
| 11 | Art volume (about 45 pieces, 30 wonder pictures, a rocket with 17 parts, 5 guides). | Manifest-driven Blender renders; name-tag faces until guides are drawn; slices gate only their own art. |
| 12 | Narration volume (about 820 lines). | Two GPU hours; slice A first; pending lines in the device voice except proper nouns, which render first. |
| 13 | The finale is unreachable if lands never open. | It is a bonus moment, never a goal shown to the child; the rocket shows progress land by land. |
| 14 | Space feels scary to some children (dark, vast). | Calm pads, a garden island, friendly animals, no scary facts (§4.7), Rest offered after each adventure. |

### 9.2 Questions only Tyler can answer

Each has a default. If nobody decides, the default ships.

| # | Question | Default |
|---|---|---|
| Q1 | Make Starlit Space a K-2 science land about the sky, space and building, keeping its finale role (zones Q1)? | **Yes.** |
| Q2 | Move its Grade 3 math (rounding, elapsed time, line plots, number patterns) to Observatory Peak, a post-v1 math land up from Snowy Mountains? | **Yes.** |
| Q3 | Move the sky out of Rainy Wetlands (Sun & Moon Hill becomes Clean Pond Hill), overriding the science spec's Q9 default? | **Yes.** |
| Q4 | The Rocket Yard's guide: Tardi the Water Bear (tardigrades rode to space in 2007 and many came home alive) instead of Spindle the Cross Spider (the two Skylab spiders died)? | **Tardi.** |
| Q5 | Grade the Moon's shape pattern (observe and continue it, never its cause), although NGSS's examples stop at rising and setting? | **Yes**, observation only. |
| Q6 | Planets, Earth's spin, gravity, star pictures and astronauts as ungraded toys and looks, never quizzed? | **Yes.** |
| Q7 | A grown-up sky setting, north (default) or south, with no guessing from the device's time zone? | **Yes, north by default.** |
| Q8 | The finale plays once when every K-2 area in the World is helped, ignoring areas that teach Grade 3? | **Yes.** |
| Q9 | Launch with "Ready ... blast off!" on the child's tap, with no 3-2-1 countdown? | **Yes.** |
| Q10 | Ship order: slice A (wonders and rocket) as soon as zones' navigation lands, B with science Wave C, C with the sky slice? | **Yes.** If you want the sky sooner, slice C can follow B directly instead of waiting for Wave D2. |
| Q11 | No faces on the Sun, Moon, planets or stars anywhere in the app? | **None.** |
| Q12 | Which star pictures: Big Dipper, Cassiopeia, Orion, the Swan, Leo and the Southern Cross, with no star signs? | **Those six.** |
| Q13 | Show fact sources to grown-ups as plain text behind the gate (no tappable links)? | **Yes.** |
| Q14 | Keep today's space painting and add the Rocket Yard as a measured stage with a Blender rocket, rather than repaint? | **Keep it.** |
| Q15 | Allow `www.nextgenscience.org`, `tea.texas.gov` and NASA hosts in the session's network settings so the fact and standard checks run in the cloud, or run SU-15 on your machine? | **Allow the hosts** (the same as science Q12). |
| Q16 | The Moon Diary: a button where a child, with a grown-up, taps what the real Moon looked like tonight, stored only on the device? | **Yes**, never counted or checked. |

---

## 10. Sources

Checked this session by web search unless marked otherwise. Pages behind `tea.texas.gov` and `nextgenscience.org`
could not be opened from this session's network.

**Standards**
- 1-ESS1-1, California CDE listing: https://www2.cde.ca.gov/cacs/id/web/28982 (from the code map); clarification
  listing: https://www.knowitall.org/standard/examples-patterns-could-include-sun-and-moon-appear-rise-one-part-sky-move-across-sky-and
- K-2-ETS1: https://nextgenscience.org/topic-arrangement/k-2engineering-design; CDE K-2-ETS1-2:
  https://www2.cde.ca.gov/cacs/id/web/28977; CDE K-2-ETS1-3: https://www2.cde.ca.gov/cacs/id/web/28978; AMNH card deck:
  https://www.amnh.org/content/download/207954/3088146/file/10-k-2.-engineering-design.pdf
- Texas TEKS Grade 2 (2017) 112.13(b)(8)(C): https://www.shmoop.com/teks/science/elementary/2nd-grade/TEKS-112-13-b-8/TEKS-112-13-b-8-C;
  TEA Grade 1 side-by-side (not opened): https://tea.texas.gov/academics/2017-2021-science-teks-grade-1-side-by-side-4-24-2023.pdf
- NASA JPL, NGSS engineering grades K-2: https://jpl.nasa.gov/edu/resources/collection/engineering-in-the-classroom/ngss-engineering-grades-k-2

**Learning research**
- Plummer (2009), *JRST* 46(2): https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/
- Plummer and Krajcik (2010), *JRST* 47(7): https://deepblue.lib.umich.edu/handle/2027.42/84389
- Vosniadou and Brewer (1994): https://indico.unina.it/event/73/contributions/1042/attachments/359/646/1994_-_Mental_Models_of_the_Day_Night_Cycle.pdf
- Saçkes (2015): https://files.eric.ed.gov/fulltext/EJ1100899.pdf
- Hobson, Trundle and Saçkes (2010): https://link.springer.com/doi/10.1007/s10956-009-9189-8
- First-grade Moon unit (secondary): https://elon.edu/u/news/?p=916626
- Ganea et al. (2014): https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00283/full
- Ryan and Deci (2000): https://pubmed.ncbi.nlm.nih.gov/11392867/
- Deci, Koestner and Ryan (1999): https://pubmed.ncbi.nlm.nih.gov/10589297/ (checked in the zones spec)
- Jirout and Klahr (2012): https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Scientific%20curiosity.pdf
- Cepeda et al. (2006): https://pubmed.ncbi.nlm.nih.gov/16719566/ (from the science spec); Roediger and Karpicke
  (2006), from the science spec; Loewenstein (1994) and Cepeda et al. (2008), from memory
- Szilágyi, Clements and Sarama (2013): https://nctm.org/Publications/journal-for-research-in-mathematics-education/2013/Vol44/Issue3/Young-Children_s-Understandings-of-Length-Measurement_-Evaluating-a-Learning-Trajectory;
  AERA Open (2021): https://doaj.org/article/cd82cdf4421d4386b2d392b762816184
- National Reading Panel and Ehri's phases: from memory (the reading spec cites them)

**Facts**
- Tardigrades in space: https://cordis.europa.eu/article/id/29839-water-bears-survive-space-environment-study-shows;
  https://www.nationalgeographic.com/science/article/tardigrades-become-first-animals-to-survive-vacuum-of-space
- Fruit flies, 1947: https://howthingsfly.si.edu/ask-an-explainer/what-was-first-animal-be-launched-spaceship; NASA,
  A Brief History of Animals in Space: https://www.nasa.gov/?p=596368
- The Moon by day: https://www.nasa.gov/feature/episode-19-we-asked-a-nasa-scientist-why-can-you-see-the-moon-during-the-day;
  Moon phases: https://science.nasa.gov/moon/moon-phases; Oreo Moon: https://spaceplace.nasa.gov/oreo-moon
- Mars: https://spaceplace.nasa.gov/coloring-pages/Mars.pdf; https://www.esa.int/ESA_Multimedia/Images/2025/02/How_Mars_turned_red
- Apollo 15 hammer and feather: https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html
- Luna moth: https://mdc.mo.gov/discover-nature/field-guide/luna-moth; https://hgic.clemson.edu/factsheet/luna-moth/
- Fireflies: https://www.nps.gov/grsm/learn/nature/fireflies.htm
- Planet diameters and periods: NASA planetary fact sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (from
  memory; to fetch)

**Apps**
- Space by Tinybop: https://www.commonsensemedia.org/app-reviews/space-by-tinybop; https://tinybop.com/apps/space
- Ready Jet Go!: https://www.pbs.org/parents/shows/ready-jet-go/about/; https://www.space.com/31934-ready-jet-go-pbs-tv-show.html
- Toca Boca and Tinybop's Explorer's Library: as cited in zones §2.3

**Repository**
- `story/lands.ts` 731-818, 1381-1398; `story/skills.ts` 110-113, 163; `world/graph.ts` 65, 110;
  `world/land-maps.json` (`space`); `game/characters/types.ts` (NATIVE_IDS); `game/characters/roster.ts` 180-183;
  `scripts/sprites/cast.py` 117-120; `scripts/godot-data.ts` (Jungle-only export); `settings/settings.ts`;
  `story/terms.ts` (`BANNED_CHILD_WORDS`); `docs/product/piece-art-pipeline.md`; sibling specs in `docs/plans/specs/`.
