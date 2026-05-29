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

## Layout

`layout.ts` holds the shared geometry (`COLS`, `ROWS`, `CELL`, `cellLayout`, `canvasSize`)
and `asTenFrame` (narrows the `Activity` union to the ten-frame variant) so the Pixi and
DOM paths can't drift.
