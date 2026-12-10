# worldmap/

The app's **home screen**: the jungle journey map from Tyler's BrainBuddies spec ("Learning
Journey Maps"), mapped onto Wonderlings in `docs/plans/2026-10-16-jungle-revamp.md`.

## Contents

- `WorldMapView.tsx`: a dirt trail winds through four stations, one per `rewards/catalog.ts`
  `Region`, each guided by its jungle animal: Banana Grove (Beaker the Monkey), Lily Pond
  (Rhythm the Frog), Tower Cliffs (Atlas the Gorilla), Seesaw River (Pixel the Chameleon).
  Newton the Elephant, the Jungle's host, is not on the painting: his face sits beside the title
  "Wonderlings Jungle", as every land page shows its host (2026-11-03). Each station
  is one button: guide, name, what is practised, a progress bar that fills with sparkles, the
  whole-number `X / Y` count, and when locked a padlock with the words "After <station>".
  Also `regionUnlocked`, `blockingRegion` and `startStation` (the station a keyboard player starts on).
- `journey.ts`: the map geometry on each painting (landscape 1664 by 928, portrait 928 by 1664): each
  place's stage, Newton's spot (`host`), and `mapPlacement`/`fitBox`, which fit the painting to the screen.
- `JourneyScene.tsx`: the drawn trail and the spec's props: Newton's carved bark numbers, Beaker's
  vine lab, the lily pond, the bamboo towers, the river.

The jungle behind it renders through `game/environment`'s WebGL2 `LivingPainting` driven by `useHabitatInteraction` ("jungle" biome weather, water/canopy ripples, and stage habitat anchors).

## DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"` (`data-still` while reduced motion or calm mode holds it still).
- One `<button data-testid="region-${region.id}">` per region (ids are the stable catalog ids); its
  text includes the station name and `${mastered} / ${total}`. Tap → `onStartRegion(id)`; a locked
  station explains in `data-testid="locked-notice"` instead.
- `data-testid="map-host"`: Newton, standing on his spot (`aria-hidden`: scenery, not a control).
- `open-sandbox` (Free play, Palette), `open-collection` (Jungle Friends), `open-settings` (Grown-ups, Sage).
- Tests: `WorldMapView.test.tsx`, `journey.test.ts`.

## Progress Log

### 2026-12-10
- Wired interactive Jungle biome ripples, wind gusts, and stage habitat anchors into `JourneyScene.tsx`.
- Synced `worldmap/README.md` test inventory (`WorldMapView.test.tsx`, `journey.test.ts`).
