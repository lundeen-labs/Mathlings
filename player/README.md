# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types. `answerKey(activity)` is the
  one answer key (the target, the missing part of `whole ?? 10`, the landing tick, the value, the
  fact's result, the balance box, the side with more): the diagnosers, the hint copy, the abstract
  box (`correctEntry`), the praise and the scene solvers all read it, so they cannot drift from the
  grader. `slotValue(activity, side, operand?)` is a balance side's value or one operand of it (the
  `unknown` field). The `partition` answer (two parts of a whole) is graded only for a Coconut Spill
  (`make_ten:spill`, `isAnotherWay`): two parts, each at least one, making the whole, and not the shown
  split in either order (2 + 3 and 3 + 2 are the same way). `anotherWay` is the worked split, and
  `answerKey(spill)` is its left shell. A partition answer is wrong for every other item.
- **`diagnose.ts`** — `diagnose(activity, answer)`, the wrong answer → misconception tag the kernel
  attaches to a miss. `diagnose` only dispatches on type: each family's checks live in
  **`diagnosers/<family>.ts`** (`tenFrame`, `makeTen`, `compare`, `numberLine`, `baseTen`, `fact`,
  `balance`), with that family's diagnosis table in `diagnosers/<family>.test.ts`. Each family module
  also exports `PRODUCIBLE_<FAMILY>`, every tag it can emit per kind (`Record<KindKeyOf<T>, …>`; a
  pending kind lists none, as Wave 1b's eight do until their packages ship them, and the ten-frame
  diagnoser emits nothing for its three); `content/kinds.ts` gathers them into `PRODUCIBLE_TAGS` and
  `producibleTags`.
- **`answerSpace.ts`** — the grader's property-test oracle (curriculum invariant 3, "accept every correct
  form"): `answerSpace(item)`, every answer a child could commit (and samples of the other answer kinds),
  and `isCorrectByMath(item, answer)`, which substitutes the answer into the item's arithmetic and never
  calls `gradeAnswer` or `answerKey`. It already holds Coconut Spill to the contract's true partition (two
  parts, each at least one, making the whole, not the shown split in either order).
  `kernel.equivalence.test.ts` holds the grader to it for every CONTENT item and answer, and checks
  diagnosis closure from below: a wrong answer's tag is always one its kind declares, and every declared tag
  is produced by some wrong answer. Its `UNPRODUCED` exceptions list is empty: the default balance kind no
  longer declares `equality.operator-on-equals`, which its items could never produce (the expression's sum
  is the key), and the operand boxes name that miss `equality.total-in-box`. The tag's correction stays,
  with its rendered narration (`content/misconceptions.test.ts` `KEPT_UNPRODUCED`).
- **`registry.ts`** — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`lifecycle.ts`** — the pure activity reducer and the hint-ladder policy. `ladderStep(miss, start)`
  climbs one rung per miss from `start` (`HintStart`: "nudge", the default, or "strategy" on the
  session's on-ramp, or "narrowed") and holds at "narrowed"; "worked" is reachable only at
  `WORKED_EXAMPLE_THRESHOLD` (4) misses whatever the start, so the first miss never auto-solves.
  `reduceActivity(phase, event, start)`; `useActivityMachine` takes `hintStart` and closes over it.
- **`ActivityPlayer.tsx`** — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`. The tier it shows is `effectiveLevel`
  kept to the item's own tiers (`core/kind.ts` `clampTier`: a compare item stays on its bananas, a
  scatter count never reaches the pad, an unknown minuend is always the sentence), and "Show me with
  ..." appears only when the item has a concrete tier to switch to (`tiersFor`). It names what that tier
  draws (`concreteNoun`, from the item's concrete story: "bananas", "Beaker", "bamboo sticks", and
  "fingers" for Five-Finger Facts' hands); a test holds every kind with a concrete tier off "real things".
  The session's presentation arrives as four props:
  - `demonstrate`: the first item of a kind the child has never played. Once the guide's ask has been
    heard (its bubble time), Newton's bubble shows the item's worked hint as one spoken line and its
    caption (re-said about the sentence on the pad; the numbered steps, text a pre-reader cannot read,
    stay with the worked rung after four misses) and the guide plays its demonstration, before any try
    and counting no miss. The Stage's ghost shows the move the item asks for (`game/Stage.tsx`
    `demoMove`): a free piece into its first open slot, the marker one tick along, or, where the scene
    says the item takes pieces out (`Scene.demoTakesOut`: a one-less basket, a take-away pan), the last
    placed piece carried home.
    While it shows, the board glows where Newton means (the narrowed rung's highlight: the spaces to
    fill, the ticks to hop, the pan or the mat) until the first try, since the worked rung marks nothing.
    A press on the board, or a key that acts on it, before it opens means the child is already trying:
    it never opens on that item (so it never lands over an attempt under way). `onAnswered`, `onComplete` and `masteredBy` get a third
    argument, `demonstrated`: whether the demonstration opened before the first try, so the session
    records only a shown one as guided. The child's first press while it is up (anywhere but the guide
    and Newton; a key only when it acts on the board, never Tab) tucks the bubbles away so the worked
    example never sits over a piece; Newton stays in the corner and tapping him shows it again. At any
    time, a tap on a bubble itself (the guide's ask, Newton's hint; not on a button inside it, such as
    "Show me with ...") tucks it too, so a piece under a bubble is always one tap away. The tuck raises
    `GuideCorner`'s `celebrating` for one render, the signal on which it closes every bubble.
  - `hintStart`: where the ladder starts ("strategy" on the on-ramp).
  - `cpa`: a tier to start at instead of the authored one and the mastery nudge (the on-ramp's
    concrete); misses and "Show me with ..." still drop toward concrete.
  - `host`: the region the child is playing in when the item is a warm-up from another place. The
    renderer gets `game/guides.ts` `hostedBy(activity, host)`, a copy with the same fields that
    `boardThemeFor` draws on the host's board (Beaker's basket, Rhythm's raft or Atlas's crates for a
    default ten-frame of up to ten or a default make-ten frame; a Wave 1a kind, which draws its own
    board round its cells, keeps it); the guide, its voice, the words and the grading stay the item's own.
  `aside` is a note laid out beside the board, in the flow (Newton's offer): above it, or on a sideways
  phone in a narrow column at its right under the sound button. The board fits the room left, so the
  note never covers a piece, a slot or Done; beside a docked note the board also starts right of the
  floating "← Map" button (`short:ml-32`), since a narrower board is centred further left and would
  otherwise slide under it. The guide's own ask bubble can still pass over pieces for its reading time
  (a tap on it tucks it).
  Newton's hint and correction panels are spoken through one stable callback, so a line is said once
  when its panel opens, not again on each re-render.

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.
