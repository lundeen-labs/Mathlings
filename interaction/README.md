# interaction

Backend-agnostic interaction kernel. The pure core (no React, no Pixi) is
referentially-transparent TypeScript the rendering layer drives; the binding hook
+ DOM backend wire that core to React.

- `geometry.ts` — `Vec2`/`Rect`, `dist`/`clamp`, point-in-rect/circle hit tests, vector ops, `closestPointOnSegment` (axis-constrained dragging).
- `pointer.ts` — per-pointer state machine; tracks cumulative-max `travel` from the press origin (the slop test).
- `arena.ts` — deterministic, rule-based gesture disambiguation (tap / drag / pan).
- `scene.ts` — backend-agnostic scene graph (`Entity`/`SnapTarget`/`Scene`) + pure behaviors (`beginDrag`/`dragTo`/`endDrag`/`tapEntity`/`moveEntityToSnap`/`entityAt`); every mutation bumps `version`. Optional scene fields a board sets: `hitMin` (the smallest hit box), `hitOffset(e)` (where a piece is drawn away from its `pos`, so `entityAt` tests a press against the drawn piece: the Stage sets it from the seesaw's `carrierOffset`, so a stone on a tilted pan is picked where it is seen), `homeLabel` (where a piece sent home goes, as the live region says it: "in the basket", "on the sand", "below the groups"; default "in the tray") and `demoTakesOut` (the item asks for placed pieces to be taken out, so the guide's demonstration carries the last placed piece home: One More Banana's one-less baskets, Mystery Stone's take-away pans). Wave 1b F5: `snapOffset(snap)` (where a slot is drawn away from its `pos`, a pan on a tilted seesaw, so `resolveSnap` catches a drop where the slot is seen) and `demoTo` (the snap the demonstration carries a piece to: Count On From the Bigger's bigger addend). `moveEntityToSnap(s, id, snap, { silent: true })` is a renderer's own move: the same move and version bump, but no `drop` event, so no live message, touch or physics flight hears it.
- `snap.ts` — magnetic `resolveSnap` (measured from where a slot is drawn, `Scene.snapOffset`) + base-ten regroup (`collapseGroupOfTen`/`breakRod`).
- `tween.ts` — spring/juice animations behind a single reduced-motion gate.
- `useInteraction.ts` — binds a `Scene` to backends + pointer input + a single rAF loop. Scene built once (lazy ref); React reads mutations via `useSyncExternalStore` keyed on `scene.version`; all mutations funnel through `apply(fn)` → notify. Exposes `domProps`/`pixiProps`, `commit()` (→ `deriveAnswer`), and a `pointerHandlers` bag.
- `backends/backend.ts` — `DomBackendProps` / `PixiBackendProps` / `InteractionBackend` contracts.
- `backends/DomBackend.tsx` — the always-mounted accessible DOM mirror: one focusable `<button>` per draggable entity (label + glyph + occupancy text, ≥44px), one addressable region per snap, Arrow-key keyboard drag (pick up / aim / drop via `onMoveToSnap`), and an `aria-live="polite"` announcer. State is never color-only.

Pure kernel (`geometry`/`pointer`/`arena`/`scene`/`snap`/`tween`) depends on: none. `useInteraction` + `backends/` depend on React + `player/kernel` (`Answer`).
