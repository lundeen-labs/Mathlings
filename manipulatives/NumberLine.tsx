/**
 * Number-line manipulative — ported to the new `interaction/` runtime, following
 * the TenFrame reference adapter verbatim. A thin shell: it builds the number-line
 * {@link Scene} (see {@link buildNumberLineScene}), binds it with
 * {@link useInteraction}, and co-renders the two backends. ALL interaction logic
 * (axis-constrained drag, magnetic tick snap, keyboard placement, answer
 * derivation) lives in the runtime — this component owns none of it.
 *
 * The adapter pattern (identical to {@link import("./TenFrame").default}):
 *  1. `level = cpaLevel ?? activity.cpa` — honor the explicit CPA level, else the item's.
 *  2. `useInteraction(() => buildNumberLineScene(activity, level), onAnswer, { reducedMotion })`.
 *  3. Render `<DomBackend {...domProps} />` ALWAYS — the canonical accessible mirror.
 *  4. Render `<PixiBackend {...pixiProps} reducedMotion={...} />` only when NOT in the
 *     test harness — the visual skin, which self-guards WebGL and `aria-hidden`s its canvas.
 *  5. A "Done" button calls `commit` to derive + hand up the {@link Answer}.
 *
 * `testHarness` (kept exactly as the legacy renderer exposed it) forces the DOM-only
 * path so the suite stays deterministic and headless — the DOM mirror IS the
 * keyboard / switch / screen-reader interaction surface, so testing it is testing
 * the real path. The marker is an axis-constrained entity that drags onto integer
 * ticks; the keyboard path picks it up and steers it with Arrow keys.
 */

import { Suspense, lazy } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import DomBackend from "../interaction/backends/DomBackend";
import { buildNumberLineScene } from "../scenes/numberLineScene";

// Lazy-import the Pixi backend so the @pixi/react + react-reconciler graph is only
// pulled in when the WebGL skin actually renders. The DOM/test path (testHarness)
// never mounts it, so the headless test environment never has to resolve
// react-reconciler. This mirrors the TenFrame port's critical lazy-import gotcha.
const PixiBackend = lazy(() => import("../interaction/backends/PixiBackend"));

export interface NumberLineProps extends RendererProps {
  /** Force the accessible DOM-only path (tests / no-WebGL). Mirrors the legacy prop. */
  testHarness?: boolean;
}

export default function NumberLine({
  activity,
  reducedMotion,
  onAnswer,
  cpaLevel,
  testHarness,
}: NumberLineProps) {
  // Honor an explicit CPA level, else the activity's own. The hook builds the scene
  // once (lazy ref); a per-item remount via App-level `key={activity.id}` rebuilds it.
  const level = cpaLevel ?? activity.cpa;

  const { domProps, pixiProps, commit } = useInteraction(
    () => buildNumberLineScene(activity, level),
    onAnswer,
    { reducedMotion },
  );

  return (
    <div data-testid="number-line" style={{ position: "relative" }}>
      {/* Always-mounted accessible DOM mirror — the canonical a11y + keyboard surface. */}
      <DomBackend {...domProps} />
      {/* Visual Pixi skin (self-guards WebGL, aria-hidden). Lazy + skipped in tests. */}
      {!testHarness && (
        <Suspense fallback={null}>
          <PixiBackend {...pixiProps} reducedMotion={reducedMotion} />
        </Suspense>
      )}
      <button type="button" data-testid="numberline-done" onClick={commit}>
        Done
      </button>
    </div>
  );
}
