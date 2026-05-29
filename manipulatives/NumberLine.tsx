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
import { asNumberLine, canvasSize, type NumberLineSpec } from "./numberLineLayout";

// Lazy so the @pixi/react + react-reconciler graph is only imported when the
// WebGL path actually renders (the DOM/test path never pays that cost).
const PixiNumberLine = lazy(() => import("./PixiNumberLine"));

/**
 * Shared interaction model: the marker's current tick, a setter that "hops" it,
 * and a commit that reports the landing tick. Both the Pixi path and the DOM
 * fallback drive this same hook so behaviour is identical.
 */
function useNumberLineState(spec: NumberLineSpec, onAnswer: (a: Answer) => void) {
  const [pos, setPos] = useState<number>(spec.start);

  const commit = useCallback(() => {
    onAnswer({ kind: "position", value: pos });
  }, [pos, onAnswer]);

  return { pos, setPos, commit };
}

// --- DOM fallback path (test seam + real no-WebGL fallback, spec §17) -------

function DomNumberLine({
  max,
  pos,
  setPos,
}: {
  max: number;
  pos: number;
  setPos: (n: number) => void;
}) {
  const { width } = canvasSize(max);
  return (
    <div
      role="group"
      aria-label="number line"
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 4,
        width,
        padding: 12,
      }}
    >
      {Array.from({ length: max + 1 }, (_, n) => {
        const here = pos === n;
        return (
          <button
            key={n}
            type="button"
            data-testid={`tick-${n}`}
            aria-label={`jump to ${n}`}
            aria-pressed={here}
            onClick={() => setPos(n)}
            style={{
              minWidth: 44,
              minHeight: 56,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              borderRadius: 8,
              border: "2px solid #6b7280",
              background: here ? "#e69f00" : "#f3f4f6",
              color: "#111827",
              fontWeight: 700,
            }}
          >
            <span aria-hidden="true" style={{ fontSize: 18 }}>
              {here ? "●" : "|"}
            </span>
            <span aria-hidden="true">{n}</span>
          </button>
        );
      })}
    </div>
  );
}

// --- WebGL error boundary: fall back to the DOM line if Pixi fails ----------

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

export interface NumberLineProps extends RendererProps {
  /** Force the accessible DOM line (used in tests / when WebGL is unavailable). */
  testHarness?: boolean;
}

/**
 * Number-line manipulative. A marker starts at `activity.start`; the child taps
 * a tick to hop the marker there, then presses Done to commit
 * `{ kind: "position", value: <landing tick> }`. Teaches counting-on as jumps.
 *
 * Two render paths share one interaction model:
 *  - Pixi (`<Application>` owns the canvas lifecycle — no manual `Application.init()`).
 *  - DOM line (accessible <button> ticks) when `testHarness` is set or WebGL throws.
 */
export default function NumberLine({
  activity,
  reducedMotion,
  onAnswer,
  testHarness,
}: NumberLineProps) {
  const spec = useMemo(() => asNumberLine(activity), [activity]);
  const { pos, setPos, commit } = useNumberLineState(spec, onAnswer);

  const dom = <DomNumberLine max={spec.max} pos={pos} setPos={setPos} />;

  return (
    <div data-testid="number-line">
      {testHarness ? (
        dom
      ) : (
        <WebGLBoundary fallback={dom}>
          <Suspense fallback={dom}>
            <PixiNumberLine spec={spec} reducedMotion={reducedMotion} pos={pos} setPos={setPos} />
          </Suspense>
        </WebGLBoundary>
      )}
      <button type="button" onClick={commit}>
        Done
      </button>
    </div>
  );
}
