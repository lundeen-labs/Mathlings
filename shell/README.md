# shell/

The app shell: boots a learning session and mounts the activity player. The seam
between the DOM app and the engine.

## Responsibility

- **`session.ts`** — the learning loop. `createSession(db?, regionId?, now?)` hydrates per-skill mastery
  and the collected-Mathling set from IndexedDB, picks an item (`selectNextItem`, optionally
  scoped to one world-map region's skills), and on `submit()` updates BKT, persists, **awards any
  Mathlings whose skill just crossed the mastery threshold** (deterministic, persisted, returned for a
  celebration), and advances. The last three items are excluded from the next pick (anti-repeat).
  Nothing is locked: every region serves an item from a cold start, and when new learning, review and
  stretch practice all come up empty the least recently served item is replayed (`leastRecentlyServed`),
  so `current()` is null only for an empty pool. A place whose skills have no items yet (Jaguar Rocks and
  Hammock Hollow, opened with Wave 1a before their families ship) has an empty pool, never the whole
  content: `App` shows its empty-state screen ("Nothing to practise here right now"), whose row keeps 8% of room on
  its right so Newton's bubble pops in (to about 108% of its width) without passing the screen's edge.
  `Session` exposes `current` / `submit` / `mastery` / `owned` / `close`. **Note:** when given a shared
  `db`, the session reuses that connection, so the shell does **not** call `close()` on it (that would
  close the shared db) — the shell closes the db once on unmount.
- **`sessionLines.ts`** — `sessionLines()`, every line the session speaks of its own (the easier-way
  offer and the like), which `audio/lines.ts` lists for narration. Empty until those lines ship.
- **`App.tsx`** — a dep-free **view-state machine** over one shared IndexedDB connection. Views:
  `home` (world map), `activity` (region session through `<ActivityPlayer>`), `collection`
  (kid-facing, ungated), and a grown-up area (`parent` hub → `settings` / export-restore) **guarded by
  the parental gate**. Registers all five renderers at module load, loads settings (calm mode →
  `html[data-calm]`; `reducedMotion` = OS ‖ setting), and surfaces a Mathling celebration banner.
  The story (map moments, journal, the grown-ups' learning path) is derived from mastery plus the
  rewards owned: `stampsKept(rewardIds)` passes the places and lands already helped (their thank-you
  sticker, background or land sticker is owned) as `placesKept` / `landsKept`, so a stamp stays when a
  place later asks for more (a skill that had nothing to play gained items). The owned rewards are read
  at boot, after a restore and when My Jungle opens; during play the stamps follow mastery.
  `src/App.tsx` re-exports this as the app entry.

## Public interface

`createSession(db?, regionId?, now?)` → `Session` ({ `current`, `submit`, `mastery`, `wouldMaster`, `owned`, `close` });
`<App>` (default export).

## Depends on

Every domain: `content/`, `mastery/`, `persistence/` (db + transfer), `player/`, `manipulatives/`,
`rewards/`, `settings/`, `worldmap/`, `parent/`, `a11y/`.

## Not yet (M5)

Audio narration of prompts (Howler), canvas ARIA mirroring + captions, Framer Motion shell
transitions, PWA install, celebration timing/polish. The current shell advances on a correct answer
and shows a static celebration banner.
