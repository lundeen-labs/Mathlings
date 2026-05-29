# worldmap/

The app's **home screen** (spec §12). A light world map where each region ≈ a
skill cluster — no heavy narrative, just a friendly way for a pre-reader to pick
where to play.

## Contents

- `WorldMapView.tsx` — presentational default export `WorldMapView`. Renders each
  `rewards/catalog.ts` `Region` as a large tappable card showing the region name,
  a decorative icon, and `X / Y` mastery progress (`Y` = `region.skills.length`,
  `X` = count of those skills with `isMastered(mastery[skill])`, guarding skills
  absent from the mastery map). Progress is shown as text **and** a visual bar so
  color is never the only cue. Also exposes a Collection entry and a Grown-ups
  (settings) entry.

## Architecture

Presentational only (M4 view contract). It takes `mastery: MasteryState` plus
callbacks and owns no state, persistence, or navigation — the shell (Phase 3)
wires those. This keeps it a pure unit testable with `@testing-library/react`
and `vi.fn()` callbacks.

### Props

```ts
interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  onOpenSettings: () => void;
}
```

### DOM contract (tests + shell wiring depend on these)

- Container `data-testid="world-map"`.
- One `<button data-testid="region-${region.id}">` per region; its text includes
  the region name and the `${mastered} / ${total}` fraction. Tap → `onStartRegion(id)`.
- `<button data-testid="open-collection">` (accessible name /collection/i) → `onOpenCollection`.
- `<button data-testid="open-settings">` (accessible name /grown|settings/i) → `onOpenSettings`.

Depends on: `core/`, `mastery/` (types + `isMastered`), `rewards/catalog.ts` (`REGIONS`).
