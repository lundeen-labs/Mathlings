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
  `Session` exposes `current` / `presentation` / `submit` / `mastery` / `wouldMaster` / `owned` / `close`.
  **Note:** when given a shared `db`, the session reuses that connection, so the shell does **not** call
  `close()` on it (that would close the shared db) — the shell closes the db once on unmount.

  New learning adds three costs to the success-band distance: the rung on the item's kind ladder
  (`mastery/evidence.ts`, band-sorted), the kind rotation (`mastery/kinds.ts`: a skill holds its kind
  until two first-try successes) and readiness (`mastery/select.ts` `readinessCost`).

  `presentation()` says how to show the current item (`Presentation`):
  - `servedFrom`: `learn`, `warm-up`, `review`, `stretch` or `replay`.
  - **The on-ramp** (`onRamp`). In an area none of whose unmastered skills with items is ready yet, new
    learning serves the area's own items at the lowest rung of their kind ladders, with `cpa: "concrete"`
    and `hintStart: "strategy"`. While the area's own item is predicted below `WARM_UP_BELOW` (0.5), a
    warm-up from the place's `warmUp` skills comes first (`warmUp: true`, from all the content, drawn on
    this area's board: `host` is the region), at most `MAX_WARM_UPS_IN_ROW` (2) in a row. Banana Grove,
    the root area, is never on the on-ramp; an area becomes ready as soon as one of its skills is.
  - `demonstrate`: the first item of a kind this learner has never played (`mastery/kinds.ts`, rebuilt
    from the attempt log). The player shows the worked example first, and `submit` logs the attempt with
    `guided: true`: BKT, Elo, the solved sets and the fact schedules skip it.
  - `offer`: after `OFFER_AFTER_MISSES` (3) first-try misses in a row while the area is on the on-ramp,
    the next item that is not a demonstration carries Newton's offer of a warm-up place (`placeId`,
    `placeName`, `line`, `speaker`). Never forced; the count starts again after each offer.
  Fact items keep their spaced-review slot under `factKey` (the fact, not the item id).
- **`sessionLines.ts`** — the session's own lines and where they lead: `offerPlaceFor(regionId,
  mastery)` (the home of the area's first unmastered warm-up skill, else of its first warm-up skill; only a
  place with something to play, never the area itself), `offerLine(placeName)` ("Want to try Banana Grove
  for a bit?", said by `OFFER_SPEAKER`, Newton), `junglePlace(regionId)`, and `sessionLines()`: one offer
  line per place an offer can name, which `audio/lines.ts` lists for narration, so a new offer target
  enters the pending-render ledger by itself when its place gains items.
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
  With each item App reads `session.presentation()` and passes `demonstrate`, `hintStart`, `cpa` and
  `host` to the player. When it carries an offer, `OfferBubble` floats Newton's offer in the bottom-right
  corner, clear of the board's slots and of the guide's corner: "Keep playing" closes it, the next item clears it, "Let's go!" carries the
  session's mastery over and starts the offered place. Newton says the line once the guide has asked for
  the item. `src/App.tsx` re-exports this as the app entry.

## Public interface

`createSession(db?, regionId?, now?)` → `Session` ({ `current`, `presentation`, `submit`, `mastery`, `wouldMaster`,
`owned`, `close` }); the `Presentation`, `SessionOffer` and `ServedFrom` types; `WARM_UP_BELOW`,
`MAX_WARM_UPS_IN_ROW`, `OFFER_AFTER_MISSES`; `leastRecentlyServed`. `sessionLines.ts`: `sessionLines`,
`offerPlaceFor`, `offerLine`, `OFFER_SPEAKER`, `junglePlace`. `<App>` (default export).

## Depends on

Every domain: `content/`, `mastery/`, `persistence/` (db + transfer), `player/`, `manipulatives/`,
`rewards/`, `settings/`, `worldmap/`, `parent/`, `a11y/`.

## Not yet (M5)

Audio narration of prompts (Howler), canvas ARIA mirroring + captions, Framer Motion shell
transitions, PWA install, celebration timing/polish. The current shell advances on a correct answer
and shows a static celebration banner.
