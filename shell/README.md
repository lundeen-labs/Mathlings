# shell/

The app shell: boots a learning session and mounts the activity player. The seam
between the DOM app and the engine.

## Responsibility

- **`session.ts`** — the learning loop. `createSession(db?, regionId?, now?, bypassLocks?, rand?)`
  hydrates mastery, facts, the Elo model **and the endless ladders** (both replayed from the attempts
  trace) and serves from three streams:
  1. **New learning** — a DAG-fringe curriculum item at the success band (no-repeat window of 6,
     random tie-break).
  2. **Review** — decayed skills / due facts, interleaved every 4th item.
  3. **Endless** — once a region's curriculum is mastered, `generateEndless` for the
     least-recently-served kind in the region at `ladder tier + pacing offset`, searching easier then
     (bounded) harder tiers until the item is in-region and unlocked. The session returns `null` only
     when nothing in scope is unlocked (a locked region), never because content ran out.
  On `submit()` it updates BKT, DSR (endless facts feed the matching curriculum fact slot), the
  attempts trace, Elo, the kind's ladder, the level counter, awards Mathlings, and advances.
  `Session` exposes `current` / `submit` / `mastery` / `owned` / `progress` / `ladders` / `close`.
  **Note:** when given a shared `db`, the session reuses that connection, so the shell does **not**
  call `close()` on it — the shell closes the db once on unmount.
- **`LevelBanner.tsx`** — "Level N", a 5-step `progressbar` (text equivalent "k of 5"), a worded
  challenge-level label, and a polite `status` line on level-up. No motion, no score, no timer.
- **`App.tsx`** — a dep-free **view-state machine** over one shared IndexedDB connection. Views:
  `home` (world map), `activity` (region session through `<ActivityPlayer>` + `<LevelBanner>`),
  `collection` (kid-facing, ungated), and a grown-up area (`parent` hub → `settings` /
  export-restore) **guarded by the parental gate**. `src/App.tsx` re-exports this as the app entry.

## Public interface

`createSession(...)` → `Session`; `SessionProgress` (`level`, `inLevel`, `roundSize`, `challenge`,
`endless`, `tier`); `<LevelBanner>`; `<App>` (default export).

## Depends on

Every domain: `content/` (incl. `endless`), `mastery/` (incl. `ladder`), `persistence/`, `player/`,
`manipulatives/`, `rewards/`, `settings/`, `worldmap/`, `parent/`, `a11y/`.
