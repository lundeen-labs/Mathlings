/**
 * Base-ten blocks manipulative — ported to the new `interaction/` runtime, copying
 * the REFERENCE ten-frame adapter ({@link import("./TenFrame").default}) verbatim.
 * This is a thin shell: it builds the base-ten {@link import("../scenes/baseTenScene").buildBaseTenScene}
 * scene, binds it with {@link useInteraction}, co-renders the two backends, and
 * adds ONE base-ten-specific concern the runtime is generic about — the
 * place-value GROUP-OF-TEN regroup ({@link regroupOnesZone}) run after every scene
 * mutation, so the tenth unit dropped in the ones zone immediately becomes a rod in
 * the tens zone. ALL gesture/keyboard/snap logic still lives in the runtime.
 *
 * Adapter pattern (identical to TenFrame):
 *  1. `level = cpaLevel ?? activity.cpa`.
 *  2. `useInteraction(() => buildBaseTenScene(activity, level), onAnswer, { reducedMotion })`.
 *  3. Render `<DomBackend {...domProps} />` ALWAYS — the canonical accessible mirror.
 *  4. Render the lazy `<PixiBackend />` only when NOT `testHarness` (visual skin).
 *  5. A "Done" button calls `commit` to derive + hand up the {@link Answer}
 *     (`{ kind: "compose", tens, ones }`).
 *
 * Regroup wiring: a `useEffect` keyed on the scene `version` calls
 * {@link regroupOnesZone}; when it carries (10 ones → 1 ten) the scene's version
 * bumps, so we force one extra render via a local `regroupTick` to flush the DOM
 * mirror. `deriveAnswer` also regroups defensively, so a commit is always correct
 * even if a render was skipped.
 */

import { Suspense, lazy, useEffect, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import DomBackend from "../interaction/backends/DomBackend";
import { buildBaseTenScene, regroupOnesZone } from "../scenes/baseTenScene";

const PixiBackend = lazy(() => import("../interaction/backends/PixiBackend"));

export interface BaseTenBlocksProps extends RendererProps {
  /** Force the accessible DOM-only path (tests / no-WebGL). Mirrors the legacy prop. */
  testHarness?: boolean;
}

export default function BaseTenBlocks({
  activity,
  reducedMotion,
  onAnswer,
  cpaLevel,
  testHarness,
}: BaseTenBlocksProps) {
  const level = cpaLevel ?? activity.cpa;

  const { scene, version, domProps, pixiProps, commit } = useInteraction(
    () => buildBaseTenScene(activity, level),
    onAnswer,
    { reducedMotion },
  );

  // Force a re-render after a regroup mutates the scene out-of-band of React's
  // store notify (regroupOnesZone bumps version but is called from an effect).
  const [, setRegroupTick] = useState(0);
  useEffect(() => {
    if (regroupOnesZone(scene)) setRegroupTick((t) => t + 1);
  }, [scene, version]);

  return (
    <div data-testid="base-ten" style={{ position: "relative" }}>
      {/* Always-mounted accessible DOM mirror — the canonical a11y + keyboard surface. */}
      <DomBackend {...domProps} />
      {/* Visual Pixi skin (self-guards WebGL, aria-hidden). Lazy + skipped in tests. */}
      {!testHarness && (
        <Suspense fallback={null}>
          <PixiBackend {...pixiProps} reducedMotion={reducedMotion} />
        </Suspense>
      )}
      <button type="button" data-testid="baseten-done" onClick={commit}>
        Done
      </button>
    </div>
  );
}
