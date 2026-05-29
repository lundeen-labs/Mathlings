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
import { CELL, COLS, GAP, PAD, asTenFrame, canvasSize, type TenFrameSpec } from "./layout";

// Lazy so the @pixi/react + react-reconciler graph is only imported when the
// WebGL path actually renders (the DOM/test path never pays that cost).
const PixiTenFrame = lazy(() => import("./PixiTenFrame"));

/**
 * Shared interaction model: a boolean[] of filled cells, plus toggle + commit.
 * Both the Pixi path and the DOM fallback drive this same hook so behaviour is identical.
 */
function useTenFrameState(spec: TenFrameSpec, onAnswer: (a: Answer) => void) {
  const cellCount = spec.frames * COLS * 2;
  const [filled, setFilled] = useState<boolean[]>(() => new Array(cellCount).fill(false));

  const toggle = useCallback((index: number) => {
    setFilled((prev) => {
      const next = prev.slice();
      next[index] = !next[index];
      return next;
    });
  }, []);

  const commit = useCallback(() => {
    const value = filled.reduce((sum, on) => (on ? sum + 1 : sum), 0);
    onAnswer({ kind: "count", value });
  }, [filled, onAnswer]);

  return { cellCount, filled, toggle, commit };
}

// --- DOM fallback path (test seam + real no-WebGL fallback, spec §17) -------

function DomTenFrame({
  cellCount,
  frames,
  filled,
  toggle,
}: {
  cellCount: number;
  frames: 1 | 2;
  filled: boolean[];
  toggle: (index: number) => void;
}) {
  const { width } = canvasSize(frames);
  return (
    <div
      role="group"
      aria-label="ten frame"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`,
        gap: `${GAP}px`,
        width,
        padding: PAD,
      }}
    >
      {Array.from({ length: cellCount }, (_, i) => {
        const on = filled[i];
        return (
          <button
            key={i}
            type="button"
            data-testid={`cell-${i}`}
            aria-pressed={on}
            aria-label={`cell ${i + 1}, ${on ? "filled" : "empty"}`}
            onClick={() => toggle(i)}
            style={{
              width: CELL,
              height: CELL,
              borderRadius: 8,
              border: "2px solid #9ca3af",
              background: on ? "#4f46e5" : "#e5e7eb",
            }}
          >
            <span aria-hidden="true">{on ? "●" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

// --- WebGL error boundary: fall back to the DOM grid if Pixi fails ----------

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

export interface TenFrameProps extends RendererProps {
  /** Force the accessible DOM grid (used in tests / when WebGL is unavailable). */
  testHarness?: boolean;
}

/**
 * Ten-frame manipulative. Children tap cells to fill them (toggle), then press
 * Done to commit `{ kind: "count", value: <filledCount> }`. `frames:2` renders
 * two stacked frames (20 cells) for teen numbers.
 *
 * Two render paths share one interaction model:
 *  - Pixi (`<Application>` owns the canvas lifecycle — no manual `Application.init()`).
 *  - DOM grid (accessible <button> cells) when `testHarness` is set or WebGL throws.
 */
export default function TenFrame({ activity, reducedMotion, onAnswer, testHarness }: TenFrameProps) {
  const spec = useMemo(() => asTenFrame(activity), [activity]);
  const { cellCount, filled, toggle, commit } = useTenFrameState(spec, onAnswer);

  const dom = (
    <DomTenFrame cellCount={cellCount} frames={spec.frames} filled={filled} toggle={toggle} />
  );

  return (
    <div data-testid="ten-frame">
      {testHarness ? (
        dom
      ) : (
        <WebGLBoundary fallback={dom}>
          <Suspense fallback={dom}>
            <PixiTenFrame
              spec={spec}
              reducedMotion={reducedMotion}
              filled={filled}
              toggle={toggle}
            />
          </Suspense>
        </WebGLBoundary>
      )}
      <button type="button" onClick={commit}>
        Done
      </button>
    </div>
  );
}
