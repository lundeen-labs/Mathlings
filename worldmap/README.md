# worldmap/

The app's **home screen**: the jungle journey map from Tyler's BrainBuddies spec ("Learning
Journey Maps"), mapped onto Mathlings in `docs/plans/2026-10-16-jungle-revamp.md`.

## Contents

- `WorldMapView.tsx`: a dirt trail winds through six stations, one per `rewards/catalog.ts`
  `Region`, each guided by its jungle animal: Banana Grove (Beaker the Monkey), Lily Pond
  (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla), Seesaw River (Pixel the Chameleon), and,
  since Wave 1a, Jaguar Rocks (Sage the Jaguar) and Hammock Hollow (Zen the Sloth) at interim spots
  until their stages are painted. Each station's card reads its subject and topic from its place in
  `story/lands.ts` (`stationLabel`); `STATION_LOOK` keeps only the colour dot and the spoken
  "practise" sentence.
  Newton the Elephant hosts: he hops along the trail to the station the child hovers, taps or
  tabs to, and greets them there (still poses under reduced motion and calm mode). Each station
  is one button: the guide on its stage under a see-through card with the subject and topic
  ("MATH Counting"); the place's name is spoken, not printed. Every station is open, always: no
  locks, padlocks, counters or progress bars. Also `startStation` (where Newton starts: the first
  station in trail order that is not finished).
- `journey.ts`: the trail geometry (landscape 1664 by 928, portrait 928 by 1664 for phones), each
  station's stage and its stop on the path, a Catmull-Rom curve sampled with running length, and
  Newton's walk (`walkFrame`: pace, hop height, landing squash, facing). The two interim stations
  stand inside the box the four painted stages span, so the map is framed exactly as before (a
  test compares `mapPlacement` with and without them).
- `JourneyScene.tsx`: the drawn trail and the spec's props: Newton's carved bark numbers, Beaker's
  vine lab, the lily pond, the bamboo towers, the river.
- `mapLines.ts`: `mapLines()`, every line the map speaks of its own (Newton's pick, the spoken station
  labels), which `audio/lines.ts` lists for narration. Empty until those lines ship.

The jungle behind it is `game/environment`'s `JungleBackdrop`, its parallax camera looking toward
the focused station.

## DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"` (`data-still` while reduced motion or calm mode holds it still).
- One `<button data-testid="region-${region.id}">` per region (ids are the stable catalog ids); its
  accessible name is "<place>: <subject>, <topic>" and `data-testid="topic-${region.id}"` holds the
  card. Tap → `onStartRegion(id)`, for every station; there is no `aria-disabled`, `data-locked` or
  locked notice. No digit appears on the map outside the topic cards.
- `data-testid="map-host"`: Newton, with `data-station` and `data-walking`.
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).
