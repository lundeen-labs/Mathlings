# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types. `answerKey(activity)` is the
  one answer key, total over every kind (`AnswerKey` = a number or a three-way `Choice`): the target,
  the missing part of `whole ?? 10`, the landing tick, the value (Another Way to Build: the ones that go
  with its `tens`), the fact's result, the balance box, the side with more; the two judge kinds'
  verdict (Fair Seesaw?: `"equal"` when the sides balance, else the side that goes down; Which Is
  Heavier?: the heavier side, the lighter for a lighter ask, `"equal"` for the same mass); and Jaguar
  Spots' card, the index in `options` of the one with as many spots as the target. The diagnosers, the
  hint copy, the abstract box (`correctEntry`), the praise and the scene solvers all read it through two
  narrowed helpers, so they cannot drift from the grader: `numberKey` (the key of a number kind; throws,
  naming the item, on a choice) and `boxKey` (a balance sentence's box, the missing side or its unknown
  operand). `keyAnswer(activity)` builds the right `Answer` from the key in the shape each board
  commits (a count on starts on the bigger addend; Another Way to Build uses its tens), for tests and
  the kind probe. `JUDGE_KINDS` (`balance_equation:true_false`, `:heavier`) are graded only by a
  `choice`: no board is ever graded right on its own (the contract is tested in
  `scenes/sceneDerive.test.ts`). `slotValue(activity, side, operand?)` is a balance side's value or one
  operand of it (the `unknown` field). The `partition` answer (two parts of a whole) is graded only for a
  Coconut Spill (`make_ten:spill`, `isAnotherWay`): two parts, each at least one, making the whole, and
  not the shown split in either order (2 + 3 and 3 + 2 are the same way). `anotherWay` is the worked
  split, and `answerKey(spill)` is its left shell. A partition answer is wrong for every other item, and a
  `match` answer (`{ kind: "match", option }`, a Jaguar Spots card) for every kind but spots. A
  `position` may carry `from`, where the counting started; the grader ignores it. `Grade.strategy` is
  `strategyOf(activity, answer)`, on right and wrong answers alike.
- **`strategy.ts`** — `strategyOf(activity, answer)`, how an answer was reached, as a strategy tag
  (Wave 1b E14: only Count On From the Bigger names one, from the answer's `from`: `count_on.from-bigger`,
  `.started-smaller`, `.counted-all`, `.direct` or `.other-start`). It dispatches on type to the family
  function beside its diagnoser (`diagnosers/numberLine.ts` `strategyNumberLine`, with
  `PRODUCIBLE_STRATEGIES_NUMBER_LINE`, gathered into `content/kinds.ts` `PRODUCIBLE_STRATEGIES`, and
  `countOnFrom(steps)`, E14's rule for where counting started, from the moves the board traces). A
  strategy tag is never a misconception tag: no correction, no hint; the evidence rule
  (`mastery/evidence.ts` `countsAs`) reads it. `strategy.test.ts` holds the closure: what is emitted is
  declared, what is declared is emitted, and none is a producible misconception tag or has a correction.
  Like `diagnose`, it imports the family modules that import the kernel: the cycle is function-level only.
- **`wave1bSamples.ts`** — test-only: one synthetic item of each of Wave 1b's eight kinds (shaped as
  `checkKind` asks), `countOnItem` and the twelve-item `COUNT_ON_LADDER`, for the kernel, oracle,
  strategy, evidence and session tests before the packages ship real items. No app module imports it.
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
  parts, each at least one, making the whole, not the shown split in either order). For Wave 1b it also
  sweeps every Jaguar Spots card (a `match` answer, and one match sample on every other item), every
  landing from every start of a count on (`position` with `from`), the judge kinds' verdicts (worked out
  from the seesaw's two sides) and Another Way to Build's compositions (graded on its tens exactly);
  `kernel.equivalence.test.ts` runs them on the synthetic items too.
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
  "fingers" for Five-Finger Facts' hands; since Wave 1b F5 "birds" for a bird prop, and else the story's own
  `pieces` before "real things", for kinds whose prop names nothing); a test holds every kind with a concrete
  tier off "real things", and another pins every Wave 1a kind's nouns as they were. The pad is the abstract
  tier only where `manipulatives/abstractSentence.ts` `answeredOnPad` says so: a judge card's sentence tier
  (Fair Seesaw?) gets the board's hint and correction words, not the pad's.
  The session's presentation arrives as four props:
  - `demonstrate`: the first item of a kind the child has never played. Once the guide's ask has been
    heard (its bubble time), Newton's bubble shows the item's worked hint as one spoken line and its
    caption (re-said about the sentence on the pad; the numbered steps, text a pre-reader cannot read,
    stay with the worked rung after four misses) and the guide plays its demonstration, before any try
    and counting no miss. The Stage's ghost shows the move the item asks for (`game/Stage.tsx`
    `demoMove`): a free piece into its first open slot, the marker one tick along (or to the slot the scene
    names, `Scene.demoTo`: Count On From the Bigger's bigger addend), or, where the scene says the item
    takes pieces out (`Scene.demoTakesOut`: a one-less basket, a take-away pan), the last placed piece
    carried home.
    While it shows, the board glows where Newton means (the narrowed rung's highlight: the spaces to
    fill, the ticks to hop, the pan or the mat) until the first try, since the worked rung marks nothing.
    A press on the board, or a key that acts on it, before it opens means the child is already trying:
    it never opens on that item (so it never lands over an attempt under way). `onAnswered`, `onComplete` and `masteredBy` get a third
    argument, `demonstrated`: whether the demonstration opened before the first try, so the session
    records only a shown one as guided. `masteredBy` also gets the celebrated grade's `strategy` (Wave 1b
    F4: a count on started on the smaller addend masters no counting on), and the celebration's length
    (`useActivityMachine`'s `beatMs`, `beatHoldMs`, which now take the celebrated grade and `firstTry`),
    the spoken praise and the praise card all read `praiseFor(..., grade.strategy)`. The child's first press while it is up (anywhere but the guide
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
  (a tap on it tucks it). On a sideways phone (Wave 1b F5, E19 (a)) the ask and the "tap me" nudge let
  presses through (`GuideCorner` `short`: they hold no buttons), and the first press on the board tucks
  the ask (`tuckAskKey`), so one press reaches the piece under it and clears the ask; the guide's button
  still toggles it, the screen reader's copy stays, and tall screens are unchanged.
  **Newton's hint docks on a sideways phone** (Wave 1b F7, E19 (b); `GuideCorner` `dock`, `HintDock`), so after a
  miss no piece, key or choice is under it. When a hint or the demonstration first opens on a short screen the
  player docks it for the rest of the item (the player is keyed on the item, so the board shrinks once and never
  jumps back as the bubble opens and tucks): beside a board of pieces in a column at the left (`"column"`): an
  empty column the board gives up (`data-testid="hint-dock"`, `HINT_DOCK_WIDTH`, last in the board's row, which a
  short screen reverses), under "← Map" and above the guide's buttons, where the corner draws the hint area, so the
  board starts right of the Map button without `short:ml-32`; over a number pad (the facts, a board's sentence
  tier), which needs the whole width, in the band the pad keeps clear above its sentence between "← Map" and the
  sound button (`"top"`, at most 126 px tall, never down to the keys). Docked, the panels are drawn small
  (`HintPanel` / `CorrectionPanel` `compact`, a small Zen), and "Show me with ..." reads "Show me" beside the
  concrete prop's picture (its accessible name stays "Show me with bananas"; 56 px floor; Tab and a tap reach
  it): in the column it stands in the guide's row beside Newton (`GuideCorner` `hintAction`), so the words above
  it have the column's whole height (a first miss's words fit: `npm run check:kinds` fails `fit:hint-scrolls`
  otherwise; the tallest Wave 1a first miss takes 133 of about 144 px at 640 x 320), and over a pad it is a small
  tile, picture over words, beside them in the band. The words have a box of their own (`DockedWords`,
  `hint-notes`, or `demonstration` before a first try): a group named "Newton's hint"; when a later rung (Zen's
  breath, the worked example) is taller than the room it scrolls, takes keyboard focus (`tabIndex` 0, axe
  `scrollable-region-focusable`; `useScrollMore` reads whether it scrolls and whether more is below), is ringed on
  its frame (`.jg-words`), and while more is below its foot fades with a small chevron over it (`hint-more`);
  a new hint starts at the top. Pads dock as the note opens; a board of pieces docks from a layout effect (before
  paint) that first notes how large the board is drawn and what of it is already out of reach (`game/boardFit.ts`
  `slotWidth`, `boardReach`), and 120 ms after docking (`DOCK_SETTLE_MS`, once the board has re-fitted) asks
  `boardKeepsClear`: if the column put a piece, key, choice or slot out of reach that was not (under the floating
  "← Map" or sound button, or under a neighbour's hit box), cut the board off further, or packed a piece (free or
  placed) under 24 px from its nearest neighbour that was not, the board gets its room back, once, and the bubble
  floats exactly as before (big words, "Show me with ..." in full under them: small ones would sit its wide panels
  lower, over what only the button covered). The words' box and its frame (`display: contents` when not docked)
  are always in the tree, so docking or falling back never remounts a panel, and Newton says the hint once.
  Newton's hint and correction panels are spoken through one stable callback, so a line is said once
  when its panel opens, not again on each re-render.
  `missedWith` (Wave 1b F6) opens the item as after one first-try miss with that (wrong) answer: it is committed
  once, when it is first set (as the board opens or later), through the same `machine.commit` a press on Done
  takes, so the correction and the first hint rung show exactly as after a real miss and a right answer afterwards
  is not a first try; the board opens fresh. Only the kind probe's `miss` state sets it (`shell/probe/`, once the
  board has settled); a session never does.

## Public interface

`gradeAnswer`, `answerKey` / `numberKey` / `boxKey` / `keyAnswer`, `JUDGE_KINDS`, `strategyOf`,
`registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `AnswerKey` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.
