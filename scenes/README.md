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
  way a child would) and `keyAndMiss(activity)` (the kernel's `answerKey` and a neighbouring value the
  board can hold). `sceneDerive.test.ts` answers every spatial CONTENT item at both scene tiers through them,
  so a family that adds a kind teaches the round-trip test about it in its own module.

Depends on: `core`, `interaction`, `manipulatives` (layout geometry), `player` (the `Answer` type).
