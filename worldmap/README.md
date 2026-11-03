# worldmap/

The app's **home screen**: the jungle journey map from Tyler's BrainBuddies spec ("Learning
Journey Maps"), mapped onto Mathlings in `docs/plans/2026-10-16-jungle-revamp.md`.

## Contents

- `WorldMapView.tsx`: a dirt trail winds through four stations, one per `rewards/catalog.ts`
  `Region`, each guided by its jungle animal: Banana Grove (Beaker the Monkey), Lily Pond
  (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla), Seesaw River (Pixel the Chameleon).
  Newton the Elephant hosts: he hops along the trail to the station the child hovers, taps or
  tabs to, and greets them there (still poses under reduced motion and calm mode). Each station
  is one button: guide, name, what is practised, a progress bar that fills with sparkles, the
  whole-number `X / Y` count, and when locked a padlock with the words "After <station>".
  Also `regionUnlocked`, `blockingRegion` and `startStation` (where Newton starts).
- `journey.ts`: the trail geometry (landscape 1000 by 600, portrait 600 by 2100 for phones), a
  Catmull-Rom curve sampled with running length, and Newton's walk (`walkFrame`: pace, hop
  height, landing squash, facing).
- `JourneyScene.tsx`: the drawn trail and the spec's props: Newton's carved bark numbers, Beaker's
  vine lab, the lily pond, the bamboo towers, the river.

The jungle behind it is `game/environment`'s `JungleBackdrop`, its parallax camera looking toward
the focused station.

## DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"` (`data-still` while reduced motion or calm mode holds it still).
- One `<button data-testid="region-${region.id}">` per region (ids are the stable catalog ids); its
  text includes the station name and `${mastered} / ${total}`. Tap → `onStartRegion(id)`; a locked
  station explains in `data-testid="locked-notice"` instead.
- `data-testid="map-host"`: Newton, with `data-station` and `data-walking`.
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).
