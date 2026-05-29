import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Answer, RendererProps } from "../player/kernel";
import { asBalance, type BalanceSpec } from "./balanceLayout";

// Lazy so the @pixi/react + react-reconciler graph is only imported when the
// WebGL path actually renders (the DOM/test path never pays that cost).
const PixiBalanceScale = lazy(() => import("./PixiBalanceScale"));

type BalanceState = "balanced" | "needs more" | "too many";

function balanceState(childCount: number, shownValue: number): BalanceState {
  if (childCount === shownValue) return "balanced";
  return childCount < shownValue ? "needs more" : "too many";
}

/**
 * Shared interaction model: the count of weights the child has placed on the
 * MISSING pan, plus add/remove (clamped at 0) and commit. Both the Pixi path
 * and the DOM fallback drive this same hook so behaviour is answer-identical.
 */
function useBalanceState(spec: BalanceSpec, onAnswer: (a: Answer) => void) {
  const [childCount, setChildCount] = useState(0);

  const add = useCallback(() => setChildCount((c) => c + 1), []);
  const remove = useCallback(() => setChildCount((c) => Math.max(0, c - 1)), []);

  const commit = useCallback(() => {
    onAnswer({ kind: "count", value: childCount });
  }, [childCount, onAnswer]);

  const state = balanceState(childCount, spec.shownValue);
  return { childCount, add, remove, commit, state };
}

// --- DOM fallback path (test seam + real no-WebGL fallback, spec §17) -------

function DomBalanceScale({
  spec,
  childCount,
  state,
  add,
  remove,
}: {
  spec: BalanceSpec;
  childCount: number;
  state: BalanceState;
  add: () => void;
  remove: () => void;
}) {
  const known = (
    <div
      data-testid="balance-known"
      style={{
        padding: "12px 16px",
        borderRadius: 12,
        border: "2px solid #0072B2",
        background: "#e5e7eb",
        fontSize: 24,
        fontWeight: 700,
        minWidth: 88,
        textAlign: "center",
      }}
    >
      <span>{spec.shownLabel}</span>
      <div aria-hidden="true" style={{ fontSize: 18, marginTop: 4 }}>
        {"●".repeat(spec.shownValue)}
      </div>
    </div>
  );

  const child = (
    <div
      style={{
        padding: "12px 16px",
        borderRadius: 12,
        border: "2px solid #E69F00",
        background: "#fff7ed",
        fontSize: 24,
        fontWeight: 700,
        minWidth: 88,
        textAlign: "center",
      }}
    >
      <span data-testid="weight-count">{childCount}</span>
      <div aria-hidden="true" style={{ fontSize: 18, marginTop: 4 }}>
        {"●".repeat(childCount)}
      </div>
    </div>
  );

  return (
    <div role="group" aria-label="balance scale">
      <div
        style={{
          display: "flex",
          gap: 24,
          alignItems: "flex-start",
          justifyContent: "center",
        }}
      >
        {spec.missing === "left" ? child : known}
        {spec.missing === "left" ? known : child}
      </div>

      <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 12 }}>
        <button
          type="button"
          data-testid="remove-weight"
          aria-label="remove a weight"
          onClick={remove}
          style={{ minWidth: 44, minHeight: 44, fontSize: 24, borderRadius: 8 }}
        >
          <span aria-hidden="true">−</span>
        </button>
        <button
          type="button"
          data-testid="add-weight"
          aria-label="add a weight"
          onClick={add}
          style={{ minWidth: 44, minHeight: 44, fontSize: 24, borderRadius: 8 }}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>

      <p
        data-testid="balance-state"
        aria-live="polite"
        style={{ textAlign: "center", marginTop: 8, fontWeight: 700 }}
      >
        {state}
      </p>
    </div>
  );
}

// --- WebGL error boundary: fall back to the DOM scene if Pixi fails ----------

class WebGLBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// --- Public component -------------------------------------------------------

export interface BalanceScaleProps extends RendererProps {
  /** Force the accessible DOM scene (used in tests / when WebGL is unavailable). */
  testHarness?: boolean;
}

/**
 * Pan-balance manipulative. The known pan shows the visible side's label and
 * weights; the child adds/removes weights on the missing pan with +/- controls.
 * The beam tilts toward the heavier pan and sits level when the counts match.
 * Pressing Done commits `{ kind: "count", value: <childCount> }` — the kernel
 * grades it against `evalExpr(activity[activity.missing])`.
 *
 * Two render paths share one interaction model:
 *  - Pixi (`<Application>` owns the canvas lifecycle — no manual `Application.init()`),
 *    with DOM +/- controls alongside the canvas.
 *  - DOM scene (accessible <button> controls) when `testHarness` is set or WebGL throws.
 */
export default function BalanceScale({
  activity,
  reducedMotion,
  onAnswer,
  testHarness,
}: BalanceScaleProps) {
  const spec = useMemo(() => asBalance(activity), [activity]);
  const { childCount, add, remove, commit, state } = useBalanceState(spec, onAnswer);

  const dom = (
    <DomBalanceScale
      spec={spec}
      childCount={childCount}
      state={state}
      add={add}
      remove={remove}
    />
  );

  return (
    <div data-testid="balance">
      {testHarness ? (
        dom
      ) : (
        <WebGLBoundary fallback={dom}>
          <Suspense fallback={dom}>
            <PixiBalanceScale spec={spec} reducedMotion={reducedMotion} childCount={childCount} />
          </Suspense>
          {/* +/- controls + state live in the DOM regardless of the canvas so they
              stay keyboard-accessible and screen-reader-readable. */}
          <DomControls
            childCount={childCount}
            state={state}
            shownLabel={spec.shownLabel}
            shownValue={spec.shownValue}
            add={add}
            remove={remove}
          />
        </WebGLBoundary>
      )}
      <button type="button" onClick={commit}>
        Done
      </button>
    </div>
  );
}

/**
 * Accessible controls + live state rendered alongside the Pixi canvas (the
 * canvas carries the scale visual; these carry the interaction + aria cues).
 * Mirrors the DOM-fallback testids so behaviour and a11y are identical on both
 * paths.
 */
function DomControls({
  childCount,
  state,
  shownLabel,
  shownValue,
  add,
  remove,
}: {
  childCount: number;
  state: BalanceState;
  shownLabel: string;
  shownValue: number;
  add: () => void;
  remove: () => void;
}) {
  return (
    <div>
      <div
        data-testid="balance-known"
        style={{ textAlign: "center", fontWeight: 700, marginTop: 8 }}
      >
        <span>{shownLabel}</span> <span aria-hidden="true">({shownValue})</span>
      </div>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 8 }}>
        <button
          type="button"
          data-testid="remove-weight"
          aria-label="remove a weight"
          onClick={remove}
          style={{ minWidth: 44, minHeight: 44, fontSize: 24, borderRadius: 8 }}
        >
          <span aria-hidden="true">−</span>
        </button>
        <span data-testid="weight-count" style={{ fontSize: 24, fontWeight: 700, minWidth: 32, textAlign: "center" }}>
          {childCount}
        </span>
        <button
          type="button"
          data-testid="add-weight"
          aria-label="add a weight"
          onClick={add}
          style={{ minWidth: 44, minHeight: 44, fontSize: 24, borderRadius: 8 }}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      <p
        data-testid="balance-state"
        aria-live="polite"
        style={{ textAlign: "center", marginTop: 8, fontWeight: 700 }}
      >
        {state}
      </p>
    </div>
  );
}
