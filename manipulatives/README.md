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

Renders `ten_frame_build` activities (`{ target; frames: 1 | 2 }`). A ten-frame is a
2×5 grid (10 cells); `frames: 2` stacks two frames (20 cells) for teen numbers. The
child taps an empty cell to fill it and taps a filled cell to empty it (toggle), then
presses **Done** to commit `{ kind: "count", value: <filledCount> }`.

Extra prop: `testHarness?: boolean` — forces the DOM path (see below).

### Two render paths, one interaction model

`useTenFrameState` holds the `boolean[]` of filled cells plus `toggle`/`commit`.
Both paths drive that same hook, so behaviour is pixel- and answer-identical:

- **Pixi path (default)** — `PixiTenFrame.tsx`. `@pixi/react` v8: `extend({ Container, Graphics })`
  registers the classes as `pixiContainer` / `pixiGraphics` JSX; cells are drawn with the
  v8 `Graphics` chain (`g.roundRect(...).fill(...).stroke(...)`, **not** v7 `beginFill`);
  taps use `eventMode="static"` + `onPointerTap`.
- **DOM fallback path** — accessible `<button data-testid="cell-N" aria-pressed>` cells.
  Used when `testHarness` is true **or** WebGL is unavailable. A React error boundary
  (`WebGLBoundary`) wraps the Pixi subtree and renders the DOM grid as its fallback
  (spec §17), so the same DOM path is both the unit-test seam and the real no-WebGL fallback.
  The Pixi module is `lazy()`-imported, so the DOM/test path never loads
  `@pixi/react` / `react-reconciler`.

### StrictMode lifecycle

We never call `Application.init()` in a bare `useEffect`. `@pixi/react`'s `<Application>`
component owns the Pixi `Application` lifecycle (init on mount, destroy on unmount), which
is what makes the canvas safe under React 19 StrictMode's intentional double-mount — the
context7 `/pixijs/pixi-react` v8 docs show the canvas owned declaratively by `<Application>`,
with no manual init/destroy effect to double-fire. Any per-cell resource is keyed to a ref
inside the component and cleaned up by React, not by a hand-rolled effect.

### `reducedMotion`

Per `a11y/motion.ts`, `reducedMotion` makes fills instant (no scale/alpha entrance tween).
It gates animation only — the committed answer is identical with it on or off.

## NumberLine

Renders `number_line_jump` (`{ start; target; step?; interval? }`) on the shared `Stage`, a thin
adapter over `scenes/numberLineScene.ts`. A horizontal line from 0 to `lineMax(activity)` with a tick
every `interval` (default 1; 10 on Vine Climb by Tens, whose ticks are the knots 0, 10, 20, …, one
`TICK_GAP` apart). `lineMax` is `max(10, start, target)` (so a count back from past ten keeps its start
on the line), except on the two counting-on kinds, which run to their band whatever the target: Start
Here to 20, Vine Climb by Tens to 100. Sized to the target, their answer would be the last tick on 62 of
68 items, and the board's name ("knots numbered 0 to 50") would say it before the ask. The pad's
`maxDigits` is the digits of `lineMax`. The marker starts
on `start` and the child drags it (or picks it up and hops it with the arrow keys, one tick per hop)
to a tick, then presses **Done** to commit `{ kind: "position", value: <marker tick> }`. `gradeAnswer`
checks `value === target`. `numberLineLayout.ts` holds `asNumberLine` (start, target, step, max,
interval) and the geometry (`tickValues`, `tickX(n, interval)`, `canvasSize(max, interval)`); with no
interval they are the whole-number line free play's frog log uses. The pictorial tier draws one hop
arc per tick the marker has moved (`hopArcs(start, at, interval)`).

The board is the place's game (`numberLineTheme`): Rhythm's lily pads (Leap Frog), Beaker's vines
(counting on, and the three Wave 1a counting lines), or the Five Little Monkeys bed (counting back
within ten). The Wave 1a kinds, all on the vines at Banana Grove: **Start Here** (`count_on_from`,
count on 1 to 3 from 6 to 17), **Vine Climb by Tens** (`decades`, `interval: 10`, up to 100) and
**Coconut Countdown** (`count_back`, back 1 to 3 from 11 to 20). Their asks give the start and the
count, never the landing.

On the pad Vine Climb by Tens writes "20 + 30 = ?" and its strategy rung counts the tens ("Start at 20
and count on by tens, 3 tens in all."). The catalogue's abstract form is the count itself ("10, 20,
?"); the pad's sentences are equations with one box (`sentences/shared.ts` has no separator token, and
`abstractSentence.test.ts` checks both sides of the equals sign), so the sequence form waits on a pad
that can show one.

## BaseTenBlocks

Renders `base_ten_compose` (`{ value; supply? }`, 10–99). **Ported to the `interaction/` runtime** (thin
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

The tray is the item's `supply` (`asBaseTen(a).supply`), else `STANDARD_SUPPLY` (9 tens, 10 ones).
The ones have `supply.units + 10` tray homes: the supplied ones, then ten spare for the ones a ten
breaks into (`unitHomes(supply)`, `unitHomesBounds(supply)`, `settleBreakZone(scene, tier, supply)`).
**Bamboo Bundler** (`bundle`, 10–33) supplies loose bamboo sticks only (`rods: 0`, a few more than the
number): every ten is ten sticks tied into a bundle by the same group-of-ten regroup
(`regroupOnesZone(scene, tier)` gives the tied ten the tier's body, a tower or a thin stick), so the
child builds each ten from ones. Its pad sentence writes a 10 per bundle ("10 + 10 + 3 = ?"). Its asks
and praise name the tier's pieces (loose bamboo sticks tied into bundles, or squares joined into
sticks of ten); its one hint ladder says the place-value words for both ("Ten ones make one ten").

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
dots paired with a visible number + per-group aria-label. Bigger Bunch reads no tier.

**Number Showdown** (`variant: "numerals"`) reads `cpaLevel`: two numeral cards that are the choices
(named by their side, "7 on the left is bigger", so a same-number pair's two cards are told apart) with
**Same** between them, and under each numeral what it stands for: bananas when concrete, dots when
pictorial, nothing when abstract. Its items are authored at the written-numeral end (dots to 5, the
bare numerals to 10), since Bigger Bunch is the compare concept's concrete board; bananas come with the
drop to concrete. When the hint ladder's highlight is `REVEAL_QUANTITIES` (`content/hints/compare.ts`,
on every rung from the first miss) the quantities show at every tier, as dots on the bare numerals; a
shown quantity is the card's accessible description ("7 bananas"). On a short screen the cards start
below the floating Map and sound buttons (`short:pt-16`; they reach 58 px into the board).

## FactRecall

Renders `fact_recall` (`{ fact: [a, op, b] }`): the equation with a box and a number pad of ten
≥ 56 px keys, **Back** and **Done** (`{ kind: "count", value }`). DOM-only. By tier: the fact as
coconuts to count (concrete), dots (pictorial), or the bare equation (abstract). On a short screen
(`useShortScreen`, a phone held sideways, 320 to 335 px of board) the fact starts 60 px down, below the
floating Map and sound buttons, the picture or hands stand beside the equation at about half size, and
Back and Done stand beside the keys, so every key, Back and Done stay on screen and free to tap; the
keys keep their 56 px.

**Five-Finger Facts** (`variant: "within_5"`, every number 0 to 5) draws its concrete tier on hands:
a sum is two hands with each number's fingers up (index finger first, thumb fifth); a take-away is
one hand with the first number up and the taken fingers crossed out (pale and dashed, as the dots
picture crosses out the taken dots), so the
fingers still up are the answer. Its pictorial and abstract tiers are Quick Facts' dots and equation.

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
