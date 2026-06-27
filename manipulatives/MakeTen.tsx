/**
 * Make-ten manipulative — ported to the new `interaction/` runtime, structurally
 * identical to {@link import("./TenFrame").default}. A 2×5 ten-frame with the first
 * `addend` cells PRE-FILLED by locked counters; the child drags the COMPLEMENT of
 * new counters from the tray into the empty cells to make ten. All interaction
 * (drag, magnetic snap, keyboard placement, answer derivation) lives in the runtime
 * + the scene ({@link buildMakeTenScene}); this component owns none of it.
 *
 * Same adapter pattern the other ports use: build the scene at the effective CPA
 * level, bind it with {@link useInteraction}, always render the accessible DOM mirror,
 * render the lazy Pixi skin only outside the test harness, and a "Done" button commits
 * the derived {@link Answer} (the child-added count) up to the player.
 */

import { Suspense, lazy } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import DomBackend from "../interaction/backends/DomBackend";
import { buildMakeTenScene } from "../scenes/makeTenScene";

// Lazy-import the Pixi backend (see TenFrame): the @pixi/react graph is only pulled
// in when the WebGL skin renders. The DOM/test path (testHarness) never mounts it,
// so the headless test environment never resolves react-reconciler.
const PixiBackend = lazy(() => import("../interaction/backends/PixiBackend"));

export interface MakeTenProps extends RendererProps {
  /** Force the accessible DOM-only path (tests / no-WebGL). Mirrors the legacy prop. */
  testHarness?: boolean;
}

export default function MakeTen({
  activity,
  reducedMotion,
  onAnswer,
  cpaLevel,
  testHarness,
}: MakeTenProps) {
  // Honor an explicit CPA level, else the activity's own.
  const level = cpaLevel ?? activity.cpa;

  const { domProps, pixiProps, commit } = useInteraction(
    () => buildMakeTenScene(activity, level),
    onAnswer,
    { reducedMotion },
  );

  return (
    <div data-testid="make-ten" style={{ position: "relative" }}>
      {/* Always-mounted accessible DOM mirror — the canonical a11y + keyboard surface. */}
      <DomBackend {...domProps} />
      {/* Visual Pixi skin (self-guards WebGL, aria-hidden). Lazy + skipped in tests. */}
      {!testHarness && (
        <Suspense fallback={null}>
          <PixiBackend {...pixiProps} reducedMotion={reducedMotion} />
        </Suspense>
      )}
      <button type="button" data-testid="maketen-done" onClick={commit}>
        Done
      </button>
    </div>
  );
}
