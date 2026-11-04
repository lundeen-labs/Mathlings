# worldmap/

The app's **home screen**: the jungle journey map from Tyler's BrainBuddies spec ("Learning
Journey Maps"), mapped onto Mathlings in `docs/plans/2026-10-16-jungle-revamp.md`, with the labels,
Newton's pick and the always-open rule of `docs/curriculum/architecture.md` §3.

## Contents

- `WorldMapView.tsx`: a dirt trail winds through six stations, one per `rewards/catalog.ts`
  `Region`, each guided by its jungle animal: Banana Grove (Beaker the Monkey), Lily Pond
  (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla), Seesaw River (Pixel the Chameleon), and,
  since Wave 1a, Jaguar Rocks (Sage the Jaguar) and Hammock Hollow (Zen the Sloth) at interim spots
  until their stages are painted. Every station is open, always: no locks, padlocks, counters or
  progress bars.
  - **The label chip** (§3.2) over each guide's head: a subject pill (number blocks and MATH) and the
    topic, read from the station's place in `story/lands.ts` (`mapLines.ts` `stationLabel`), in Atkinson
    at 16-20 px (`chipFontPx`) on a 70% ink plate, at most two lines and at most 1.6 times the guide's
    width (`chipMaxWidth`; wider only where a phone's 56 px guide cannot hold the topic in two lines at
    16 px). `placeChips` nudges each chip up, sideways, or (when both are blocked) down beside its
    guide's head, clear of the other chips, every guide (grown as when focused), the title, the button
    bar, the globe, the sound button and the signposts, preferring spots off the path and water (`FOCAL`,
    measured on the paintings, `chipField`: a soft cost, so when every spot clear of the chips, guides and
    buttons lies over them, the chip takes the one that covers least); a chip nearer another guide's head
    than its own counts as covering it. Newton is not one of its obstacles.
    Only when its usual form finds no spot clear of the chips, guides and buttons does a chip try its
    **narrow form** (`narrowChip`, `chipNarrowWidth`: its narrowest two-line split, the pill alone or with
    the first words on line one), then both forms in a **wide reach**: two chip heights up, and down
    beside its guide's body to just under its stage, read there as a caption. Each chip is measured by a
    never-seen ruler in its usual form (`data-chip-ruler`), so the drawn chip may be narrow without the
    solver losing its usual size. The nudges are packed one number each and sorted once per try, so a
    solve costs about 1-15 ms on the development machine (the whole arrangement is solved only when the
    screen or a chip's size changes; a change of focus places one chip).
  - **Where a chip hides.** On every tablet and laptop size measured (1024x768, 1112x834, 1180x820,
    1280x720, 1280x800, 1280x860, 1366x768, 1366x1024, 1440x900, 1536x864, 1920x1080, 1133x744 and upright
    768x1024, 810x1080, 820x1180, 834x1194, 1024x1366) and on the 667x375, 740x360 and 915x412 sideways
    phones and 390x844 / 393x852 upright phones, all six chips show. On smaller phones a chip with no clear
    spot in either form is hidden at rest: 640x320 Tower Cliffs and Hammock Hollow; 844x340 and 360x800
    Hammock Hollow; 390x664 and 375x667 Jaguar Rocks and Hammock Hollow (Jaguar Rocks' shows when its
    station is focused); 360x640 Lily Pond and Hammock Hollow; 360x560 Lily Pond, Jaguar Rocks and Hammock
    Hollow (measured live on 2026-11-04 with each station focused in turn: no chip over another chip or
    guide, no tap target covered, on any of 29 sizes). The name is always spoken and is the station's
    accessible name.
  - **The focused chip** (`chipsShown`): the station being pointed at (keyboard focus, a hover or a touch,
    focus put back by `returnTo` included), or else Newton's stop, shows its chip when it has a spot clear
    of every guide and button, placed on its own if the arrangement gave it none (a chip it then covers is
    hidden while it is focused); when even that spot would meet a guide or a button it stays hidden, so a
    chip is never drawn over another place. In **calm mode** only the station being pointed at shows its
    chip, none at load. Newton's offer bubble still shows in calm mode: it is his speech, which calm mode
    keeps on every screen (`HostSpeech` takes `calm` only to still his pose), and the pick's mark is the
    still ring. The focused guide grows (`FOCUS_GROW`), its chip does not.
  - **Departures from §3.2 awaiting the owner's sign-off:** on phones the chip may be wider than 1.6 times
    the 56 px guide (16 px text and two lines cannot both fit in 90 px) and some chips hide until a clear
    spot exists, as listed above; the chip is placed over the guide's head at a fixed offset (the guide's
    grown head), not on a head bone, so it does not follow the guide's idle bob. Moving it with the head
    bone is deferred until the rigs expose one. When nothing up or sideways is clear, a chip drops beside or
    below its guide's stage: Seesaw River's chip, on every upright iPad (768x1024 to 1024x1366), sits under
    Pixel over the river, and on most landscape tablets it is nudged over the river because Pixel stands in
    it. Newton is not an obstacle to the solver, so on phones and upright tablets the chip of the place he
    stands beside can cover his head while he waits there (`journey.test.ts` pins the upright guide-and-Newton
    overlaps as an exact list; the chips over Newton are recorded in architecture.md §6, not pinned).
  - **Newton's pick** (§3.3): the `suggested` prop is `world/pick.ts` `newtonsPick(...).regionId`, `null`
    for none; left out, the map works one out from mastery alone. Newton walks to it (he starts there),
    `PickMark` draws a glowing leaf trail from his stop to the guide's stage (a still ring under reduced
    motion or calm mode), and once he stands there he asks "Want to visit Lily Pond?": in a bubble placed
    like a chip (`placeBubble`, drawn only where it covers nothing), in a status line for screen readers,
    and aloud when `audioEnabled`. The offer waits while the map is inert (a story moment over it) or
    `offerWait` is true, and is made once per visit to the map. Focus put back on the station the child
    came from (`returnTo`) does not pull Newton off his pick.
  - **One welcome for every place:** a tap (or Enter) on any station, the pick or not, makes Newton say
    "Let's explore Tower Cliffs!" and then its subject and topic ("Math, tens and ones.", `mapLines.ts`
    `tapLine`). With that line's recorded clip ready the map holds the start for the clip's length (at most
    `TAP_HOLD_MAX_MS`, 4 s; a second tap goes at once); with no clip yet (the line is in the pending-render
    ledger, or the sprite has not loaded), or sound off, Newton says nothing and the place opens at once: a
    device voice gives no end signal, so its line would be cut by the activity's first ask. The welcome comes first so a hold cut at 4 s, when the
    activity's own opening line takes over, can only cut the topic (a test checks the welcome fits at
    Newton's recorded pace).
  - `STATION_LOOK` keeps the spoken "practise" sentence; `startStation` is where Newton starts when there
    is no pick (the first station in trail order that is not finished).
  - The title shows the child's buddy: its picture, or for a Mathling without one (an empty `src`) its name.
- `journey.ts`: the trail geometry (landscape 1664 by 928, portrait 928 by 1664 for phones), each
  station's stage and its stop on the path, a Catmull-Rom curve sampled with running length, and
  Newton's walk (`walkFrame`: pace, hop height, landing squash, facing). The two interim stations
  stand inside the box the four painted stages span, so the map is framed exactly as before (a
  test compares `mapPlacement` with and without them).
- `JourneyScene.tsx`: the drawn trail and the spec's props: Newton's carved bark numbers, Beaker's
  vine lab, the lily pond, the bamboo towers, the river.
- `mapLines.ts`: what the map says and every line it speaks of its own, in Newton's voice:
  `stationLabel`, `spokenLabel` ("Banana Grove. Math, counting.", the station's accessible name),
  `offerLine`, `welcomeLine`, `tapLine`, and `mapLines()` (every station's tap line, and the offer of
  every station with something to play), which `audio/lines.ts` lists for narration.

The jungle behind it is `game/environment`'s `JungleBackdrop`, its parallax camera looking toward
the focused station.

## DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"` (`data-still` while reduced motion or calm mode holds it still;
  `data-suggested` = the pick's region id, empty for none).
- One `<button data-testid="region-${region.id}">` per region (ids are the stable catalog ids); its
  accessible name is the label's spoken form ("Banana Grove. Math, counting."), its description the
  "practise" sentence (with "Newton suggests this place." on the pick), and `data-suggested` says whether
  it is the pick. `data-testid="chip-${region.id}"` positions the chip (`data-clear`, `data-shown`,
  `data-narrow`); `topic-${region.id}` is the chip (`data-calm-hidden`, `data-crowded`) and
  `subject-${region.id}` its pill; `[data-chip-ruler]` inside the button is the never-seen copy the solver
  measures. Tap → `onStartRegion(id)`, for every station; there is no `aria-disabled`, `data-locked` or
  locked notice. No digit appears on the map outside the topic chips and their rulers.
- `data-testid="map-host"`: Newton, with `data-station` and `data-walking`.
- `data-testid="map-voice"`: the status line with Newton's latest words; `map-offer`: his bubble
  (`data-region`, `data-clear`); `pick-trail` / `pick-ring` (`data-region`): the pick's mark.
- `data-testid="map-buddy"`: the buddy in the title (an `img`, or `data-name-card` for a name card).
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).

## Tests

`WorldMapView.test.tsx` (chips, the narrow form and the wide reach, the solver on two iPad layouts
measured live, calm mode's pointing, the pick, the welcome and the hold, `mapLines`), `journey.test.ts`
(the chips as the solver places them, at their topics' sizes: clear of each other, every guide and Newton
at every stop on landscape tablets and laptops, and of each other and the guides on upright tablets), and the browser spec `e2e/map.spec.ts` (every station opens
an activity or the practice fallback by pointer and keyboard, no progress numerals, the pick announced,
chips at most two lines and clear on every project, every chip shown and clear on eight tablet and laptop
sizes, no chip over another place or tap target with any station focused, axe clean).
