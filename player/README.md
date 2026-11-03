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
  `unknown` field). The `partition` answer (two parts of a whole) exists in the union but no kind
  grades it yet: it is wrong for every item until the make-ten family adds its branch.
- **`diagnose.ts`** — `diagnose(activity, answer)`, the wrong answer → misconception tag the kernel
  attaches to a miss. `diagnose` only dispatches on type: each family's checks live in
  **`diagnosers/<family>.ts`** (`tenFrame`, `makeTen`, `compare`, `numberLine`, `baseTen`, `fact`,
  `balance`), with that family's diagnosis table in `diagnosers/<family>.test.ts`. Each family module
  also exports `PRODUCIBLE_<FAMILY>`, every tag it can emit per kind (`Record<KindKeyOf<T>, …>`; a
  pending kind lists none); `content/kinds.ts` gathers them into `PRODUCIBLE_TAGS` and `producibleTags`.
- **`answerSpace.ts`** — the grader's property-test oracle (curriculum invariant 3, "accept every correct
  form"): `answerSpace(item)`, every answer a child could commit (and samples of the other answer kinds),
  and `isCorrectByMath(item, answer)`, which substitutes the answer into the item's arithmetic and never
  calls `gradeAnswer` or `answerKey`. It already holds Coconut Spill to the contract's true partition (two
  parts, each at least one, making the whole, not the shown split in either order).
  `kernel.equivalence.test.ts` holds the grader to it for every CONTENT item and answer, and checks
  diagnosis closure from below: a wrong answer's tag is always one its kind declares, and every declared tag
  is produced by some wrong answer (one known exception, `equality.operator-on-equals` on whole-side balance
  items, is listed in the test until Mystery Stone's operand boxes make it reachable).
- **`registry.ts`** — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`ActivityPlayer.tsx`** — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`. The tier it shows is `effectiveLevel`
  kept to the item's own tiers (`core/kind.ts` `clampTier`: a compare item stays on its bananas, a
  scatter count never reaches the pad, an unknown minuend is always the sentence), and "Show me with
  ..." appears only when the item has a concrete tier to switch to (`tiersFor`).

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.
