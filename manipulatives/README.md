# manipulatives/

Concept-as-mechanic renderers — the visual surfaces a child *manipulates* to answer
an activity. Each renderer implements the single `RendererProps` contract from
`player/kernel.ts` and never grades itself; it only commits an `Answer` upward.

## The contract

```ts
interface RendererProps {
  activity: Activity;        // the item to play (discriminated union on `type`)
  reducedMotion: boolean;    // honoured per a11y/motion.ts — gates tweens, never logic
  onAnswer: (answer: Answer) => void; // commit the child's response
}
```

`ActivityPlayer` mounts the renderer registered for `activity.type`, calls
`gradeAnswer` on each commit, and shows color+icon feedback. Renderers stay free of
correctness logic.

## TenFrame

Renders `ten_frame_build` activities (`{ target; frames: 1 | 2 }`, plus each kind's own fields). A
ten-frame is a 2×5 grid (10 cells); `frames: 2` stacks two frames (20 cells) for teen numbers. The
scene (`scenes/tenFrameScene.ts`) is played on the shared `game/Stage.tsx`: the child drags a piece into
a cell or taps it (tap-to-place; a tap on a placed piece sends it back), and from the keyboard Tabs to a
piece, presses Enter to pick it up, an arrow to aim and Enter to drop (Enter with no aim taps it).
**Done** commits `{ kind: "count", value: <filled cells> }`; Done on a board the child has not touched
asks for a hint instead (`onUntouchedDone`). `TenFrame.tsx` supplies only each kind's board drawing,
its accessible name and the Done row; all gesture, keyboard and answer logic is the runtime's.

Five kinds share the board (`variant`, `core/kind.ts`):

| Kind | Board | The answer |
|---|---|---|
| default (Fill the Basket) | Beaker's basket; Atlas's nut crates past ten | the cells filled |
| `chain` (Barrel of Monkeys) | two chains of five on a branch | the links filled |
| `scatter` (Firefly Count) | a jar holding the ten-frame beside a dusk meadow; exactly `target` fireflies scattered there (`scatterSeed`); a firefly tapped into the jar glows | the numeral picked on `NumberChoice` |
| `fill_to` (One More Banana) | Sage's basket, one per ten, starting with `prefill` **removable** bananas (`placePrefill` after `createScene`) | the whole basket, prefill included |
| `join` (Hop On the Log) | Zen's log with `prefill` **locked** frogs (`lockedPrefill`), one frog waiting in the pond under each empty space | every frog on the log |

Firefly Count is the one kind whose board is not graded: moving the fireflies into the frame is a
counting aid (counted ones leave the meadow, so none is counted twice or missed), and the answer is the
numeral. `NumberChoice.tsx` is that numeral: the numerals 1 to `max` (10 or 20) as one native radio
group in a fieldset with a visible legend ("How many fireflies?"), tiles of 60 px in rows of five, the
chosen one marked by colour, a check mark and a thicker border. Choosing never commits (arrowing
through the group is never an answer); Done commits the numeral, and Done with none chosen asks for a
hint. The numerals and Done sit side by side, to the right on a wide screen (clear of the guide's and
Newton's corner bubbles). On a sideways phone the row is too wide to start right of the guide and
Newton in the bottom-left corner, so the numerals go to the right edge and Done sits to their left at
the top of the row, above the guide's head; the DOM keeps the numerals first, so Tab order is still
choose, then Done (the legend is then read only by a screen reader; the guide's ask already says it).
The tiles' resting lip is a class, not an inline style, so the keyboard focus ring (a white outline in
a thick ink ring) shows. The fireflies are named by letter ("firefly A"), never by number, and the jar's
spaces are all "a space in the jar" ("a space in the ten-frame" for dots), so neither a name nor the
"firefly J placed in ..." announcement says the count. One More Banana's bananas are named in their
spaces' order (1 to `prefill` in the basket, the tray's on from there), so a screen reader never hears
"banana 10" in a basket of one. The stage fits a board to where its pieces start, and the basket's
bananas start in the cells but go home to the tray's end, so One More Banana passes the whole tray
(`trayBox`) in its drawn bounds: a banana taken out always lands on the board, never under Done or off
the screen (`TenFrame.test.tsx` checks every item at both board tiers).

The narrowed hint of One More Banana and Hop On the Log rings every space the answer fills, from the
first one, and says to fill those and leave the rest empty. The board is never reset after a miss, so
the rung has to be true whatever the board holds; `content/hints/tenFrame.test.ts` follows it from every
board count, in and out of order, and checks it always ends on the answer.

CPA tiers (from `cpaLevel`, kept to the kind's tiers with `clampTier`): concrete story pieces;
pictorial dots in ink-outlined frames (the same cells and moves); abstract, the sentence on the
`AbstractPad` ("5 + 2 = ?", "4 + 1 = ?", "4 − 1 = ?", "4 + 3 = ?"). A scattered count has no sentence
(`KIND_TIERS` stops it at pictorial), so an abstract request draws it pictorially. The board is keyed on
the tier, so a tier change builds a fresh scene. The drawings of the Wave 1a boards live in
`game/decor/tenFrame.tsx` (the jar, the glows, the meadow, the log, the pond) and their pieces in
`game/pieces/{Firefly,Froglet}.tsx`.

Extra prop: `testHarness?: boolean` — kept for API compatibility with the earlier Pixi build; the stage is
DOM/SVG only now, so it has no effect. `reducedMotion` and calm mode stop the motion (the flight into a
cell, the celebration) and never change the committed answer.

## NumberLine

Renders `number_line_jump` (`{ start; target; step? }`). A horizontal line of integer ticks
`0..MAX` (`MAX = max(10, target)`) with a marker that starts at `start`. The child taps a tick to
hop the marker there, then presses **Done** to commit `{ kind: "position", value: <marker tick> }`.
`gradeAnswer` checks `value === target`. Dual-path (Pixi `PixiNumberLine.tsx` + DOM ticks);
`numberLineLayout.ts` holds `asNumberLine` + axis/tick geometry (`tickX`, `canvasSize`).

## BaseTenBlocks

Renders `base_ten_compose` (`{ value }`, 11–99). **Ported to the `interaction/` runtime** (thin
adapter copying the TenFrame reference): the child *drags* **ten-rods** into a **tens zone** and
**unit-cubes** into a **ones zone** (`scenes/baseTenScene.ts` builds the two `SnapTarget`s + tray).
The ones zone is capacity-10, so when it fills with ten units the runtime regroups them
(`collapseGroupOfTen`) into one rod, which the adapter relocates into the tens zone — the
place-value carry IS the manipulative. **Done** commits `{ kind: "compose", tens, ones }` where
`tens` = rods in the tens zone and `ones` = units in the ones zone; the regroup keeps `tens*10 + ones`
invariant so the value is conserved across a carry. `gradeAnswer` checks `tens*10 + ones === value`.
The accessible DOM mirror (`interaction/backends/DomBackend.tsx`) is always mounted; the Pixi skin is
`lazy()`-loaded and skipped under `testHarness`. `baseTenLayout.ts` is retained for rod/cube/tray
geometry; the legacy `PixiBaseTenBlocks.tsx` + stepper path were removed.

## BalanceScale

Renders `balance_equation` (`{ left; right; missing }`). Ported to the new `interaction/`
direct-manipulation runtime — a thin adapter over `scenes/balanceScene.ts` (`buildBalanceScene`).
The non-missing side is shown as a labelled static read-out (e.g. `3 + 4 (7)`); the child **drags
weights from a tray onto the missing pan** (one high-capacity `weight` snap, `PAN_SNAP_ID`) instead
of the old `+`/`−` stepper. The committed answer is the pan's occupant count, so `gradeAnswer`
(`value === evalExpr(activity[missing])`) is unchanged. A separate `aria-live="polite"` read-out reads
"needs more" / "balanced" / "too many" (never color alone). The beam tilt now runs through `tilt()`
from `interaction/tween.ts`, which is **reduced-motion-gated** (set-the-target-and-done in one step) —
fixing the legacy bug where the beam animated regardless of the reduced-motion preference. **Done**
(`data-testid="balance-done"`) commits `{ kind: "count", value: <weights on the pan> }`.
The accessible DOM mirror (`interaction/backends/DomBackend.tsx`) is always mounted (pan snap +
draggable weight buttons + ArrowUp-to-pan keyboard placement); the Pixi skin is `lazy()`-loaded and
skipped under `testHarness`. `balanceLayout.ts` is retained for `asBalance`, a local `evalExpr`, and
beam/pan geometry; the legacy `PixiBalanceScale.tsx` was removed.

## Counters

Renders `compare_quantity` (`{ a; b }`). Two groups of counter dots side by side; the child picks
which group has more (or that they're the same) via three buttons. **DOM-only** (no Pixi) — a single
choice, so it commits immediately on tap (no Done): `{ kind: "choice", value: "a" | "b" | "equal" }`.
`gradeAnswer` resolves the expected choice from `a` vs `b`. Each group renders exactly its count as
dots paired with a visible number + per-group aria-label.

## The abstract tier (AbstractPad)

At the abstract CPA tier a spatial activity is answered on `AbstractPad.tsx`: a number sentence with
one box and a number pad. `abstractSentence.ts` is the dispatcher: `abstractSentence` and
`answerFromEntry` switch on type and call the family's builder in `sentences/<family>.ts` (`tenFrame`,
`makeTen`, `numberLine`, `baseTen`, `balance`: each exports `<family>Sentence` and `<family>Answer`);
`correctEntry`, the number in the box, is the kernel's `answerKey`. The text helpers (`filledSentence`,
`sentenceText`, `spokenSentence`) and `abstractHint` stay in `abstractSentence.ts`; the token model
(`SentenceToken`, `AbstractSentence`, `num`, `op`, `UNKNOWN`) is in `sentences/shared.ts` and the two
types are re-exported from `abstractSentence.ts`. Each family's sentence-shape tests sit beside it.

`abstractHint` re-says the hint ladder about the sentence (`sentenceHint` does it for a sentence and
its key). The strategy, narrowed and worked rungs say a counting strategy: the family builder's own
when its sentence sets `strategy` (a kind the generic rule does not fit, such as counting by tens),
else the generic rule in `abstractSentence.ts`.

## Layout

`layout.ts` holds the ten-frame geometry (`COLS`, `ROWS`, `CELL`, `cellLayout`, `canvasSize`) and
`asTenFrame`. Each spatial manipulative has its own `*Layout.ts` (`numberLineLayout`, `baseTenLayout`,
`balanceLayout`) holding its union-narrow + Pixi geometry, so the Pixi and DOM paths can't drift and
no two manipulatives share mutable geometry.
