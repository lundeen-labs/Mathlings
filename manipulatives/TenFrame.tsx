/**
 * Ten-frame manipulative — the REFERENCE adapter for the new `interaction/`
 * runtime. This is a thin shell: it builds the ten-frame {@link Scene} (see
 * {@link buildTenFrameScene}), binds it with {@link useInteraction}, and co-renders
 * the two backends. ALL interaction logic (drag, magnetic snap, keyboard placement,
 * answer derivation) lives in the runtime — this component owns none of it.
 *
 * The adapter pattern the other 6 renderer ports copy verbatim:
 *  1. `level = cpaLevel ?? activity.cpa` — honor the explicit CPA level, else the item's.
 *  2. `useInteraction(() => buildXScene(activity, level), onAnswer, { reducedMotion })`
 *     — lazy scene build (the hook inits it exactly once; re-keyed per item at the App
 *     level via `key={activity.id}`).
 *  3. Render `<DomBackend {...domProps} />` ALWAYS — the canonical accessible mirror.
 *  4. Render `<PixiBackend {...pixiProps} reducedMotion={...} />` only when NOT in the
 *     test harness — the visual skin, which self-guards WebGL and `aria-hidden`s its canvas.
 *  5. A "Done" button calls `commit` to derive + hand up the {@link Answer}.
 *
 * `testHarness` (kept exactly as the legacy renderer exposed it) forces the DOM-only
 * path: tests exercise the accessible mirror without loading Pixi/WebGL, so the suite
 * stays deterministic and headless. The mirror IS the interaction surface for
 * keyboard / switch / screen-reader users, so testing it is testing the real path.
 */

import { Suspense, lazy } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import DomBackend from "../interaction/backends/DomBackend";
import { buildTenFrameScene } from "../scenes/tenFrameScene";

// Lazy-import the Pixi backend so the @pixi/react + react-reconciler graph is only
// pulled in when the WebGL skin actually renders. The DOM/test path (testHarness)
// never mounts it, so it never pays that import cost — and the headless test
// environment never has to resolve react-reconciler. The other ports copy this line.
const PixiBackend = lazy(() => import("../interaction/backends/PixiBackend"));

export interface TenFrameProps extends RendererProps {
  /** Force the accessible DOM-only path (tests / no-WebGL). Mirrors the legacy prop. */
  testHarness?: boolean;
}

export default function TenFrame({
  activity,
  reducedMotion,
  onAnswer,
  cpaLevel,
  testHarness,
}: TenFrameProps) {
  // Honor an explicit CPA level, else the activity's own. The hook builds the scene
  // once (lazy ref); a per-item remount via App-level `key={activity.id}` rebuilds it.
  const level = cpaLevel ?? activity.cpa;

  const { domProps, pixiProps, commit } = useInteraction(
    () => buildTenFrameScene(activity, level),
    onAnswer,
    { reducedMotion },
  );

  return (
    <div data-testid="ten-frame" style={{ position: "relative" }}>
      {/* Always-mounted accessible DOM mirror — the canonical a11y + keyboard surface. */}
      <DomBackend {...domProps} />
      {/* Visual Pixi skin (self-guards WebGL, aria-hidden). Lazy + skipped in tests. */}
      {!testHarness && (
        <Suspense fallback={null}>
          <PixiBackend {...pixiProps} reducedMotion={reducedMotion} />
        </Suspense>
      )}
      <button type="button" data-testid="tenframe-done" onClick={commit}>
        Done
      </button>
    </div>
  );
}
