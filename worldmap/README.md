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
    bar, the globe, the sound button and the signposts, and never onto the path or water (`FOCAL`, measured
    on the paintings); a chip nearer another guide's head than its own counts as covering it. Where no
    spot is clear (the smallest phones) the chip shows only while its station is focused
    (`chipsShown`), as calm mode does for every chip; the name is always spoken. The focused guide grows
    (`FOCUS_GROW`), its chip does not.
  - **Newton's pick** (§3.3): the `suggested` prop is `world/pick.ts` `newtonsPick(...).regionId`, `null`
    for none; left out, the map works one out from mastery alone. Newton walks to it (he starts there),
    `PickMark` draws a glowing leaf trail from his stop to the guide's stage (a still ring under reduced
    motion or calm mode), and once he stands there he asks "Want to visit Lily Pond?": in a bubble placed
    like a chip (`placeBubble`, drawn only where it covers nothing), in a status line for screen readers,
    and aloud when `audioEnabled`. The offer waits while the map is inert (a story moment over it) or
    `offerWait` is true, and is made once per visit to the map. Focus put back on the station the child
    came from (`returnTo`) does not pull Newton off his pick.
  - **One welcome for every place:** a tap (or Enter) on any station, the pick or not, makes Newton say
    its label and "Let's explore Tower Cliffs!" (`mapLines.ts` `tapLine`). With that line's recorded clip
    ready the map holds the start for the clip's length (at most `TAP_HOLD_MAX_MS`, 4 s; a second tap goes
    at once); with no clip yet (the line is in the pending-render ledger), or sound off, the place opens at once.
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
  it is the pick. `data-testid="chip-${region.id}"` positions the chip (`data-clear`, `data-shown`);
  `topic-${region.id}` is the chip (`data-calm-hidden`, `data-crowded`) and `subject-${region.id}` its
  pill. Tap → `onStartRegion(id)`, for every station; there is no `aria-disabled`, `data-locked` or
  locked notice. No digit appears on the map outside the topic chips.
- `data-testid="map-host"`: Newton, with `data-station` and `data-walking`.
- `data-testid="map-voice"`: the status line with Newton's latest words; `map-offer`: his bubble
  (`data-region`, `data-clear`); `pick-trail` / `pick-ring` (`data-region`): the pick's mark.
- `data-testid="map-buddy"`: the buddy in the title (an `img`, or `data-name-card` for a name card).
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).

## Tests

`WorldMapView.test.tsx` (chips, the solver, the pick, the welcome and the hold, `mapLines`),
`journey.test.ts`, and the browser spec `e2e/map.spec.ts` (every station opens an activity or the
practice fallback by pointer and keyboard, no progress numerals, the pick announced, chips at most
two lines and clear on every project, axe clean).
