# shell/

The app shell: boots a learning session and mounts the activity player. The seam
between the DOM app and the engine.

## Responsibility

- **`session.ts`** — the learning loop. `createSession()` hydrates per-skill mastery from
  IndexedDB, picks a DAG-aware item (`selectNextItem`), and on `submit()` updates BKT, persists,
  and advances. The just-served item is excluded from the next pick (anti-repeat). `close()`
  releases the DB connection.
- **`App.tsx`** — registers the shipped renderers (TenFrame for now), creates the session,
  renders the current activity through `<ActivityPlayer>`, reads `useReducedMotion`, and advances
  on completion. `src/App.tsx` re-exports this as the app entry.

## Public interface

`createSession()` → `Session` ({ `current`, `submit`, `mastery`, `close` }); `<App>` (default export).

## Depends on

`content/` (CONTENT), `mastery/` (BKT + selection), `persistence/` (IndexedDB), `player/`
(ActivityPlayer + registry), `manipulatives/` (TenFrame), `a11y/` (reduced-motion).

## Not yet (later milestones)

Home/world-map, settings, parental gate, Mathlings collection (M4); audio narration of prompts,
celebration timing/polish (M5). The current shell advances immediately on a correct answer.
