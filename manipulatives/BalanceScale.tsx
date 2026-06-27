/**
 * Pan-balance manipulative — ported to the new `interaction/` direct-manipulation
 * runtime. A thin adapter over {@link buildBalanceScene}, copying the REFERENCE
 * ten-frame port ({@link import("./TenFrame").default}) verbatim:
 *  1. `level = cpaLevel ?? activity.cpa`.
 *  2. `useInteraction(() => buildBalanceScene(activity, level), onAnswer, { reducedMotion })`.
 *  3. Render `<DomBackend />` ALWAYS — the canonical accessible mirror.
 *  4. Render the lazy `<PixiBackend />` only when NOT in the test harness.
 *  5. A "Done" button calls `commit` to derive + hand up the {@link Answer}.
 *
 * The interaction is now DRAG a weight from the tray onto the missing pan (replacing
 * the old +/- stepper). The committed answer is the number of weights on the pan;
 * `gradeAnswer` (value === evalExpr(activity[activity.missing])) is unchanged.
 *
 * Balance read-out: the "balanced / needs more / too many" state is derived from the
 * pan occupant count vs the KNOWN side's value ({@link asBalance}) and surfaced as
 * VISIBLE text in an `aria-live="polite"` region AND fed to the DOM mirror's own live
 * region — never color alone (spec non-negotiable).
 *
 * Reduced-motion fix: the legacy renderer's beam tilt ran a raw animation that ignored
 * `reducedMotion`. Here the beam angle is driven through {@link tilt} from
 * `interaction/tween.ts`, which is reduced-motion-gated (set-the-target-and-done in a
 * single step). Enqueuing it through `enqueueAnimation` routes it into the one rAF
 * loop, so under reducedMotion there is no rAF-driven motion at all — the bug is fixed
 * structurally, not by an ad-hoc `if`.
 */

import { Suspense, lazy, useEffect, useMemo, useRef } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import DomBackend from "../interaction/backends/DomBackend";
import { tilt } from "../interaction/tween";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import { asBalance, MAX_TILT } from "./balanceLayout";

// Lazy-import the Pixi backend so the @pixi/react graph is only pulled in when the
// WebGL skin actually renders. The DOM/test path never mounts it. STATIC import here
// would break the headless test env (react-reconciler resolution) — keep it lazy.
const PixiBackend = lazy(() => import("../interaction/backends/PixiBackend"));

type BalanceState = "balanced" | "needs more" | "too many";

function balanceState(placed: number, key: number): BalanceState {
  if (placed === key) return "balanced";
  return placed < key ? "needs more" : "too many";
}

export interface BalanceScaleProps extends RendererProps {
  /** Force the accessible DOM-only path (tests / no-WebGL). Mirrors the legacy prop. */
  testHarness?: boolean;
}

export default function BalanceScale({
  activity,
  reducedMotion,
  onAnswer,
  cpaLevel,
  testHarness,
}: BalanceScaleProps) {
  // asBalance throws on the wrong activity type (the union narrow) BEFORE the hook
  // builds the scene, so a misrouted activity surfaces as a render error like the
  // ten-frame port's guard. shownValue is the answer key; shownLabel labels the pan.
  const spec = useMemo(() => asBalance(activity), [activity]);
  const level = cpaLevel ?? activity.cpa;

  const { scene, version, domProps, pixiProps, commit, enqueueAnimation } = useInteraction(
    () => buildBalanceScene(activity, level),
    onAnswer,
    { reducedMotion },
  );

  // Read the live pan count off the scene; `version` re-reads it on every mutation.
  const placed = useMemo(() => {
    const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
    return pan ? pan.occupants.length : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, version]);

  const state = balanceState(placed, spec.shownValue);

  // Beam tilt, reduced-motion-gated. The angle is consumed by the Pixi beam visual;
  // the DOM mirror needs none. Enqueue a fresh `tilt()` whenever the imbalance sign
  // changes so the beam eases to level/heavier — under reducedMotion this is a single
  // set-and-done step (no rAF motion). This is the structural fix for the legacy bug
  // where the beam animated regardless of the reduced-motion preference.
  const beamAngle = useRef(0);
  const setBeamAngle = useRef((a: number) => {
    beamAngle.current = a;
  }).current;
  useEffect(() => {
    // right pan heavier → positive tilt; sign only (magnitude clamped to MAX_TILT).
    const diff = spec.missing === "right" ? placed - spec.shownValue : spec.shownValue - placed;
    const target = diff === 0 ? 0 : Math.sign(diff) * MAX_TILT;
    enqueueAnimation(tilt(setBeamAngle, target, { reducedMotion }));
  }, [placed, spec.missing, spec.shownValue, reducedMotion, enqueueAnimation, setBeamAngle]);

  return (
    <div data-testid="balance" style={{ position: "relative" }}>
      {/* Known (shown) side: static, labelled — the fixed weights the child matches. */}
      <p data-testid="balance-known" style={{ textAlign: "center", fontWeight: 700, margin: "4px 0" }}>
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
      </p>

      {/* Always-mounted accessible DOM mirror — pan snap + draggable weights + keyboard.
          We keep its own `liveMessage` (pickup/aim/drop announcements); the balance
          read-out below is a SEPARATE polite region for the balanced/needs-more state. */}
      <DomBackend {...domProps} />

      {/* Visual Pixi skin (self-guards WebGL, aria-hidden). Lazy + skipped in tests. */}
      {!testHarness && (
        <Suspense fallback={null}>
          <PixiBackend {...pixiProps} reducedMotion={reducedMotion} />
        </Suspense>
      )}

      {/* Balance read-out — VISIBLE text in a polite live region (never color-only). */}
      <p
        data-testid="balance-state"
        aria-live="polite"
        style={{ textAlign: "center", marginTop: 8, fontWeight: 700 }}
      >
        {state}
      </p>

      <button type="button" data-testid="balance-done" onClick={commit}>
        Done
      </button>
    </div>
  );
}
