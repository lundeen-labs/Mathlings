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
  so `current()` is null only for an empty pool. A place whose skills have no items (none since Wave 1a's
  families shipped; Jaguar Rocks and Hammock Hollow had none while they were being built) has an empty
  pool, never the whole content: `App` shows its empty-state screen ("Nothing to practise here right now"), whose row keeps 8% of room on
  its right so Newton's bubble pops in (to about 108% of its width) without passing the screen's edge.
  `Session` exposes `current` / `presentation` / `submit` / `mastery` / `wouldMaster` / `declineOffer` /
  `owned` / `close`.
  **Note:** when given a shared `db`, the session reuses that connection, so the shell does **not** call
  `close()` on it (that would close the shared db) — the shell closes the db once on unmount.

  New learning adds four costs to the success-band distance: the rung (`mastery/evidence.ts`: the skill's
  height on the item's kind ladder, band-sorted; a kind never played starts on its demonstration rung,
  the easiest item that is a choice or has an answer of 2 or more: `demonstrable`), the kind
  rotation (`mastery/kinds.ts`: a skill holds its kind until two first-try successes), whether the kind
  can still show the skill's hardest third (`reachCost`) and readiness (`mastery/select.ts`
  `readinessCost`). Readiness, for the selector, the on-ramp and the offer alike, is `readyFor` over the
  skill graph without prerequisites that have no items. In a region, new learning is chosen only from
  items that train one of the area's own skills still to master, while one is left: an item that adds
  only a skill homed elsewhere (Coconut Countdown's number order at Jaguar Rocks, Coconut Spill's
  number bonds at Lily Pond) cannot hold the area once its own skill is known. Without that rule the
  on-ramp's floor served Coconut Countdown's lowest rungs dozens of times at Jaguar Rocks. A skill this
  pool cannot master (`mastery/evidence.ts` `skillsShownBy`: its own items alone never show its range,
  such as number order at Jaguar Rocks or making ten at Hammock Hollow) counts as done: it is never new
  learning here, and its items join stretch. Without that, a finished place looped on four to nine such
  items for good (fix-verify, 2026-11-05). Stretch goes round the place's kinds (the kind served longest
  ago first, then the item served longest ago), so every kind keeps coming back; a perfect learner plays
  at least 50 different items in the 60 after the goal at every place (`session.test.ts`). A skill rotates
  only among kinds that can master it (`kindsBySkill(pool, mastersSkill)`), so it is never moved onto a
  supporting kind before its range is shown, and only such a kind ever holds a skill's kind run
  (`recordKind` and `kindRunsFromAttempts` take `mastersSkill`; Wave 1b F1): before that a supporting kind
  took the run, so the kind that could master the skill paid the hold, and a 60% learner at Hammock Hollow
  played Coconut Spill up to 44 times in a row (`session.test.ts` holds it at 6). BKT updates each skill
  with its kind's guess (`bktParamsFor(kind, skill)`); the selector, the warm-up rule and the logged
  prediction still use `BKT_DEFAULTS` (predicting with the kind's guess was measured and reverted: it made
  the Spill the easiest-looking item for a struggling child; `docs/curriculum/delivery/wave-1b.md` §0,
  "F as built"). The learner simulation that measures all this is `scripts/sim/` (`npm run sim`). A learner
  who misses every tenth item finishes every area within 40 items, no item served more than 3 times
  (`session.test.ts`). A perfect learner masters every skill within 6
  of its own items, demonstrations included (1.5 times the 7-kind baseline of 4, the tripwire in
  `docs/curriculum/architecture.md` §6); `session.test.ts` holds it as a ratchet.

  `presentation()` says how to show the current item (`Presentation`):
  - `servedFrom`: `learn`, `warm-up`, `review`, `stretch` or `replay`.
  - **The on-ramp** (`onRamp`). In an area none of whose unmastered skills with items is ready yet, new
    learning serves the area's own items at the lowest rung of their kind ladders, with `cpa: "concrete"`
    and `hintStart: "strategy"`. While the area's own item is predicted below `WARM_UP_BELOW` (0.5), a
    warm-up from the place's `warmUp` skills comes first (`warmUp: true`, from all the content, drawn on
    this area's board: `host` is the region), at most `MAX_WARM_UPS_IN_ROW` (2) in a row. A warm-up is
    on the floor of its own ladder: it climbs one rung per item from the lowest, never by the warm-up
    skill's height, with no lean toward another kind, and opens a kind never played (a demonstration)
    only when no played kind of the warm-up skills has an item to give. Banana Grove,
    the root area, is never on the on-ramp; an area becomes ready as soon as one of its skills is (by its
    own P(known) or by its prerequisites with items).
  - `demonstrate`: the first item of a kind this learner has never played (`mastery/kinds.ts`, rebuilt
    from the attempt log). The player shows the worked example first, and `submit` logs the attempt with
    `guided: true`: BKT, Elo, the solved sets and the fact schedules skip it. The player reports whether
    the demonstration actually opened (`submit({ correct, guided })`, `wouldMaster(correct, guided)`): an
    answer given before it opened is an ordinary attempt. Either way the kind counts as played.
    **Re-demonstration** (Wave 1b F4, contract E16 g): on a kind with a strategy rule (`mastery/evidence.ts`
    `STRATEGY_EVIDENCE`: Count On From the Bigger), `REDEMO_AFTER_INEFFICIENT` (2) right first tries in a row
    answered the slow way (a start on the smaller addend, from 0 or elsewhere) present the next item of the
    kind as its demonstration rung with `demonstrate` set, logged guided; anything else on the kind (an
    efficient start, a miss, a demonstration) starts the count again, and a reload rebuilds it from the log.
  - **Strategy evidence** (Wave 1b F4, E14): `Answered.strategy` is the first try's strategy tag
    (`Grade.strategy`; `App.tsx` passes `firstTry ? grade.strategy : undefined`). `submit` updates each skill's
    BKT with `countsAs` (a right sum counted on from the smaller addend is a miss for counting on and a success
    for adding within 20), records the solved sets and the kind run the same way, logs the attempt with its
    strategy and updates `lastSeen`; Elo, the misses in a row, the hints, Newton's offer and the fact schedule
    stay on correctness. `wouldMaster(correct, guided, strategy)` reads the same rule. A skill with range facets
    (`content/kinds.ts` `RANGE_FACETS`) needs one own solve per facet (`facetLookup(CONTENT)`).
  - `offer`: after `OFFER_AFTER_MISSES` (3) first-try misses in a row while the area is on the on-ramp,
    the next item that is not a demonstration carries Newton's offer of a warm-up place (`placeId`,
    `placeName`, `line`, `speaker`). Never forced, and never nagging: the count starts again after each
    offer, and each one turned down (`declineOffer()`, called by "Keep playing", or answering the item it
    came with) doubles the misses the next waits for: 3, then 6 more, then 12 more.
  Fact items keep their spaced-review slot under `factKey` (the fact, not the item id).
- **`sessionLines.ts`** — the session's own lines and where they lead: `offerPlaceFor(regionId,
  mastery)` (down the chain of warm-up places, nearest first and unmastered warm-up skills first, the first
  place with a ready skill still to learn: Seesaw River offers a fresh child Banana Grove, not Lily Pond,
  whose skills are not ready either; when none is ready, the nearest warm-up place; only a place with
  something to play, never the area itself, and a warm-up skill names its home only once the skill itself has
  items, so Hammock Hollow's quick-looks warm-up offers Jaguar Rocks only once Jaguar Spots ships, Wave 1b E7),
  `offerLine(placeName)` ("Want to try Banana Grove
  for a bit?", said by `OFFER_SPEAKER`, Newton), `junglePlace(regionId)`, and `sessionLines()`: one offer
  line per place an offer can name, which `audio/lines.ts` lists for narration, so a new offer target
  enters the pending-render ledger by itself when its place gains items. `isWarmUpItem(item, warmUp)` is
  the warm-up rule (every skill of the item is a warm-up skill of the place) the session builds its warm
  pool with, and `hostedAskLines(items)` lists, by the same rule, each warm-up's ask where it names the
  host's board ("Put 6 bananas on the raft!"), in the item's guide's voice: `audio/lines.ts` lists them
  under the kind `hosted`.
- **`App.tsx`** — a dep-free **view-state machine** over one shared IndexedDB connection. Views:
  `home` (world map), `activity` (region session through `PlayScreen`), `collection`
  (kid-facing, ungated), and a grown-up area (`parent` hub → `settings` / export-restore) **guarded by
  the parental gate**. Loads settings (calm mode → `html[data-calm]`; `reducedMotion` = OS ‖ setting),
  and surfaces a Mathling celebration banner. Every screen a child reaches after the map is a lazy chunk;
  the three that draw boards (the play screen, the warm-up and free play) share one, `boardScreens.ts`
  (2026-11-04: Wave 1a's kinds took the entry to 210,482 B gzip, past its 191,350 B budget; the split
  brought it to 162,859 B and the board chunk is 52,097 B. One chunk for the three screens, instead of the
  five Rollup cuts on its own, left all scripts together at 248,404 B, 1,509 B less than before the split).
  `entry.test.ts` walks the static imports from `src/main.tsx` and fails if the entry reaches the player,
  a renderer, the Stage, a scene builder, the interaction runtime or the physics. While the chunk loads
  the first time (from the offline cache) the play screen shows nothing in its place, inside its own
  `Suspense`, so "← Map" and the sound button stand and nothing moves or spins.
  The story (map moments, journal, the grown-ups' learning path) is derived from mastery plus the
  rewards owned: `stampsKept(rewardIds)` passes the places and lands already helped (their thank-you
  sticker, background or land sticker is owned) as `placesKept` / `landsKept`, so a stamp stays when a
  place later asks for more (a skill that had nothing to play gained items). The owned rewards are read
  at boot, after a restore and when My Jungle opens; during play the stamps follow mastery.
  With each item App reads `session.presentation()` and passes `demonstrate`, `hintStart`, `cpa` and
  `host` to the player, and the player's `demonstrated` report back to `submit`. The player is keyed on a
  session serial plus the item id, so a new session always mounts a fresh player, even on the item that
  was on screen. When the item carries an offer, `PlayScreen`'s `OfferBubble` shows Newton's offer as the player's
  `aside`, in the flow, so the board fits the room left and the offer never covers it: a slim row above
  the board on a tablet, laptop or upright phone (on an upright phone, below `sm`, Newton's picture steps
  out and the two buttons share one row, each picture above its words, so the row stays one card tall);
  on a sideways phone a narrow card (each button's picture above its one-line words) in a column at the
  board's right, with a board of pieces starting right of the floating "← Map" button, so a tap on the
  top-left space never leaves the activity. A number pad (Quick Facts, a board's sentence tier) keeps that
  room instead and starts below the button. The column is `pointer-events: none` and only the card takes
  taps, so its empty lower part never swallows a tap meant for the board (fix-verify, 2026-11-05: it took
  Done's). The card's padding and line height are tight so it fits under the sound button at 640x320;
  `e2e/fit-probe.mjs` reaches the offer at Tower Cliffs and beside Seesaw River's Quick Facts on every
  phone size and checks that the screen fits, its buttons, every cell and every key answer a tap, and no
  cell's centre lands outside the board or on "← Map". (The guide's ask bubble can still
  cover pieces at an item's start, for its reading time or until tapped; that is `GuideCorner`'s.)
  "Keep playing" closes it, tells the session (`declineOffer`) and moves focus to the item's question; the next item clears it anyway;
  "Let's go!" stops the old session taking answers, waits for an answer it is still saving, carries its
  mastery over and starts the offered place. Newton says the line once the guide has asked for the item.
  **Newton's pick** on the Jungle map (`world/pick.ts` `newtonsPick`) is worked out here from mastery,
  each skill's `lastSeenAt` (kept from the mastery rows at boot and after a restore, and re-read from the
  database when the child comes back from a session) and the recent places (`settings/recentAreas.ts`:
  the last two places played, newest first, saved by `startRegion` under the settings key `recentAreas`
  before each session opens, so a place started by a tap, a story moment or "Let's go!" all count). App
  passes `suggested={pick.regionId}` to the map and `pick` to the grown-ups' `ParentArea`, which shows
  its reason. Newton's "Welcome back, {name}!" and the map's offer are both his: App holds the map's
  `offerWait` true from the map's first render until the hello has been said (it plays only with a name
  and sound on), so the offer never starts first and neither line cuts the other off.
  `src/App.tsx` re-exports this as the app entry.
- **`Screen.tsx`, `ActivityFrame.tsx`, `documentFlags.ts`** — the frame every screen but the map stands in
  (`Screen`: one screen tall, never scrolling, in front of its painting or the child's chosen background), the
  play screen in that frame (`ActivityFrame`: "← Map" top-left, the sound button top-right, the friendship
  banner, the lazy `PlayScreen` in its own boundary) and the `<html>` calm and motion flags
  (`useDocumentFlags`). Moved out of `App.tsx` unchanged (Wave 1b F6) so the kind probe draws a board in exactly
  the frame a child sees; their imports sit last in `App.tsx`'s list, where they cost no entry bytes.
- **`probe/`** — the **kind probe** (Wave 1b F6, contract `docs/curriculum/delivery/wave-1b.md` E23), only in the
  `MATHLINGS_PROBE=1` build: `src/main.tsx` renders `ProbeView` instead of the app inside
  `if (__PROBE__ && …has("probe"))`, and the shipped build drops the branch and its chunk (`entry.test.ts` holds
  that only `src/main.tsx` imports `probe/`, with `import()` in that branch, and that only it reads the flag).
  `?probe=<id>&tier=<cpa>&state=<fresh|miss|offer>` opens any item in `ActivityFrame` and `PlayScreen` with a fresh
  profile's settings: `fresh` as a session's first item, `miss` as after one first-try miss (the player's
  `missedWith`, `probeKinds.ts` `missAnswer`: a wrong answer from `player/answerSpace.ts` that brings Newton's
  correction where one exists), `offer` with a stub of Newton's offer docked (`offerStub`: the offer the session
  can make with the longest place name). `?probe` alone lists every kind and tier. `window.__probeKinds`
  (`probeKinds()`) is every shipped kind at every tier it is drawn at, with its demonstration rung and two more
  items along its ladder; `window.__probe` is what is open and its answer key. `npm run check:kinds` and
  `npm run e2e:kinds` read them (`e2e/kinds-probe.mjs`, `e2e/kinds/`). It opens no database and saves nothing.
  As on a child's screen (Wave 1b F7), the item is drawn once both faces of the app's font have loaded, and the
  `miss` state's wrong answer comes 700 ms after the board is drawn, on a board that has settled (drawn before the
  font, a board re-fitted when it swapped in; missed as it opened, pieces were still dropping into place).

## Public interface

`createSession(db?, regionId?, now?)` → `Session` ({ `current`, `presentation`, `submit`, `mastery`, `wouldMaster`,
`declineOffer`, `owned`, `close` }); the `Presentation`, `SessionOffer`, `Answered` and `ServedFrom` types;
`WARM_UP_BELOW`, `MAX_WARM_UPS_IN_ROW`, `OFFER_AFTER_MISSES`; `demonstrable`; `leastRecentlyServed`. `sessionLines.ts`: `sessionLines`,
`offerPlaceFor`, `offerLine`, `OFFER_SPEAKER`, `junglePlace`, `isWarmUpItem`, `hostedAskLines`. `<App>` (default export).
`PlayScreen.tsx`: `<PlayScreen>` (default export; the player's props plus `offer: PlayOffer | null`), `PlayOffer`,
`PlayScreenProps`. `boardScreens.ts`: `PlayScreen`, `PlacementView`, `SandboxView`, read only through `React.lazy`.
`Screen.tsx`: `Screen`. `ActivityFrame.tsx`: `<ActivityFrame>` (default export), `ActivityFrameProps`.
`documentFlags.ts`: `useDocumentFlags(calm, reducedMotion, playMotion)`. `probe/` (probe build only):
`<ProbeView>` (default export), and in `probeKinds.ts` `probeKinds`, `missAnswer`, `offerStub`, `readProbeQuery`,
`PROBE_STATES` and the `ProbeKind`, `ProbeQuery`, `ProbeState` types.

## Depends on

Every domain: `content/`, `mastery/`, `persistence/` (db + transfer), `player/`, `manipulatives/`,
`rewards/`, `settings/`, `worldmap/`, `parent/`, `a11y/`.

## Not yet (M5)

Audio narration of prompts (Howler), canvas ARIA mirroring + captions, Framer Motion shell
transitions, PWA install, celebration timing/polish. The current shell advances on a correct answer
and shows a static celebration banner.
