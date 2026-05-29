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

Renders `number_line_jump` (`{ start; target; step? }`). A horizontal line of integer ticks
`0..MAX` (`MAX = max(10, target)`) with a marker that starts at `start`. The child taps a tick to
hop the marker there, then presses **Done** to commit `{ kind: "position", value: <marker tick> }`.
`gradeAnswer` checks `value === target`. Dual-path (Pixi `PixiNumberLine.tsx` + DOM ticks);
`numberLineLayout.ts` holds `asNumberLine` + axis/tick geometry (`tickX`, `canvasSize`).

## BaseTenBlocks

Renders `base_ten_compose` (`{ value }`, 11–99). Two steppers build the value from **tens-rods**
(10-cube columns) and **ones-cubes**; both places clamp 0–9 (canonical two-digit decomposition is
the goal). **Done** commits `{ kind: "compose", tens, ones }`; `gradeAnswer` checks
`tens*10 + ones === value`. Dual-path (`PixiBaseTenBlocks.tsx` + DOM steppers); `baseTenLayout.ts`
holds `asBaseTen` + rod/cube/tray geometry.

## BalanceScale

Renders `balance_equation` (`{ left; right; missing }`). The non-missing side is shown as a labelled
group of weights (e.g. `3 + 4`); the child adds/removes weights on the missing pan. The beam tilts
toward the heavier pan and sits level when equal; an `aria-live` indicator reads
"needs more" / "balanced" / "too many" (never color alone). **Done** commits
`{ kind: "count", value: <weights placed> }`; `gradeAnswer` checks `value === evalExpr(activity[missing])`.
Dual-path (`PixiBalanceScale.tsx` + DOM `+`/`−`); `balanceLayout.ts` holds `asBalance`, a local
`evalExpr`, and beam/pan geometry.

## Counters

Renders `compare_quantity` (`{ a; b }`). Two groups of counter dots side by side; the child picks
which group has more (or that they're the same) via three buttons. **DOM-only** (no Pixi) — a single
choice, so it commits immediately on tap (no Done): `{ kind: "choice", value: "a" | "b" | "equal" }`.
`gradeAnswer` resolves the expected choice from `a` vs `b`. Each group renders exactly its count as
dots paired with a visible number + per-group aria-label.

## Layout

`layout.ts` holds the ten-frame geometry (`COLS`, `ROWS`, `CELL`, `cellLayout`, `canvasSize`) and
`asTenFrame`. Each spatial manipulative has its own `*Layout.ts` (`numberLineLayout`, `baseTenLayout`,
`balanceLayout`) holding its union-narrow + Pixi geometry, so the Pixi and DOM paths can't drift and
no two manipulatives share mutable geometry.
