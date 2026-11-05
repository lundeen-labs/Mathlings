# scenes/

Scene builders for the `interaction/` runtime: `(activity, cpaLevel) → Scene`, one module per spatial
family (`tenFrameScene`, `makeTenScene`, `numberLineScene`, `baseTenScene`, `balanceScene`). Each scene
carries a pure `deriveAnswer` that produces exactly the `Answer` `gradeAnswer` checks.

- `tier.ts` — `sceneTier` (concrete and pictorial build a scene; abstract is answered on the pad) and
  `markSize` (the pictorial tier shrinks pieces to plain marks).
- `prefill.ts` — pieces already on the board when it is built. `lockedPrefill(cells, n, make)` builds
  locked pieces into their cells before `createScene` (make-ten's addend: not draggable, not a keyboard
  stop, `data.locked = 1`, left out of the answer). `placePrefill(scene, moves)` moves removable pieces
  onto their snaps after `createScene`, so each keeps the tray origin a tap sends it back to.
- Every family module also exports `solveTo(scene, activity, value)` (play the board to `value` the
  way a child would) and `keyAndMiss(activity)` (the kernel's answer key, `numberKey` or the balance family's
  `boxKey`, and a neighbouring value the board can hold). `sceneDerive.test.ts` answers every spatial CONTENT
  item at both scene tiers through them, so a family that adds a kind teaches the round-trip test about it in its
  own module; the board solved to its key must commit the key answer's shape (`keyAnswer(a).kind`). The two
  judge kinds (Fair Seesaw?, Which Is Heavier?) are skipped there by an explicit list held equal to the kernel's
  `JUDGE_KINDS`: they are answered only by their verdict, and the test's judge-kind contract holds that every
  non-choice answer on them is wrong and exactly one verdict, the key answer, is right (synthetic items until
  their package ships them).
- `tenFrameScene.ts` builds the ten-frame family's boards:
  - **Firefly Count** (`scatter`): a dusk meadow where the fireflies start, scattered from `scatterSeed`
    (the same item always scatters the same way), and the jar's ten spaces, named "a space in the jar"
    (or "a space in the ten-frame" at the pictorial tier) with no digit, so placing the last firefly never
    announces the count the child is asked for. Organising them is not graded; the numeral is.
  - **One More Banana** (`fill_to`): the `prefill` bananas start in the basket as removable pieces
    (`placePrefill` after `createScene`), named 1 to `prefill` in cell order with their homes at the end of
    the tray, so a tap takes one back out; `trayBox(frames)` is the tray's whole extent, which the
    renderer adds to the board's bounds so a banana taken out never lands off the board. A one-less item
    sets `demoTakesOut`, so the guide's demonstration takes a banana out.
  - **Hop On the Log** (`join`): the frogs already on the log are locked pieces (`lockedPrefill`), counted
    in the total the child builds, and the pond holds the frogs to add.
  - `solveTo` plays a board in either direction: it sends placed pieces home (the last first) while the
    board holds too many and places free ones while it holds too few, so it reaches a value below the
    prefill as well as above it.
- `balanceScene.ts` and `makeTenScene.ts` set `homeLabel` where a piece sent home goes somewhere other
  than a tray ("in the basket" on a take-away pan, "on the sand" or "below the groups" on Coconut Spill),
  and a take-away pan sets `demoTakesOut`.

Depends on: `core`, `interaction`, `manipulatives` (layout geometry), `player` (the `Answer` type).
