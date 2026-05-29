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
import { MAX_PLACE, asBaseTen, type BaseTenSpec } from "./baseTenLayout";

// Lazy so the @pixi/react + react-reconciler graph is only imported when the
// WebGL path actually renders (the DOM/test path never pays that cost).
const PixiBaseTenBlocks = lazy(() => import("./PixiBaseTenBlocks"));

/**
 * Shared interaction model: a {tens, ones} place-value count, clamped to a
 * canonical two-digit decomposition (each place 0..9), plus add/remove + commit.
 * Both the Pixi path and the DOM fallback drive this same hook so behaviour is identical.
 */
function useBaseTenState(_spec: BaseTenSpec, onAnswer: (a: Answer) => void) {
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);

  const addTen = useCallback(() => setTens((t) => Math.min(MAX_PLACE, t + 1)), []);
  const removeTen = useCallback(() => setTens((t) => Math.max(0, t - 1)), []);
  const addOne = useCallback(() => setOnes((o) => Math.min(MAX_PLACE, o + 1)), []);
  const removeOne = useCallback(() => setOnes((o) => Math.max(0, o - 1)), []);

  const commit = useCallback(() => {
    onAnswer({ kind: "compose", tens, ones });
  }, [tens, ones, onAnswer]);

  return { tens, ones, addTen, removeTen, addOne, removeOne, commit };
}

// --- DOM fallback path (test seam + real no-WebGL fallback, spec §17) -------

interface DomBaseTenProps {
  tens: number;
  ones: number;
  addTen: () => void;
  removeTen: () => void;
  addOne: () => void;
  removeOne: () => void;
}

const stepperBtn: React.CSSProperties = {
  minWidth: 56,
  minHeight: 56,
  borderRadius: 12,
  border: "2px solid #1f2937",
  background: "#f3f4f6",
  fontSize: 24,
  fontWeight: 700,
  cursor: "pointer",
};

const ROD_COLOR = "#0072b2"; // Wong blue
const CUBE_COLOR = "#e69f00"; // Wong orange

function DomBaseTen({ tens, ones, addTen, removeTen, addOne, removeOne }: DomBaseTenProps) {
  return (
    <div style={{ display: "flex", gap: 48, alignItems: "flex-end", padding: 16 }}>
      <Place
        label="Tens"
        color={ROD_COLOR}
        count={tens}
        countTestId="tens-count"
        addTestId="add-ten"
        removeTestId="remove-ten"
        addLabel="add a ten"
        removeLabel="remove a ten"
        glyph="rods"
        onAdd={addTen}
        onRemove={removeTen}
      />
      <Place
        label="Ones"
        color={CUBE_COLOR}
        count={ones}
        countTestId="ones-count"
        addTestId="add-one"
        removeTestId="remove-one"
        addLabel="add a one"
        removeLabel="remove a one"
        glyph="cubes"
        onAdd={addOne}
        onRemove={removeOne}
      />
    </div>
  );
}

interface PlaceProps {
  label: string;
  color: string;
  count: number;
  countTestId: string;
  addTestId: string;
  removeTestId: string;
  addLabel: string;
  removeLabel: string;
  glyph: "rods" | "cubes";
  onAdd: () => void;
  onRemove: () => void;
}

function Place({
  label,
  color,
  count,
  countTestId,
  addTestId,
  removeTestId,
  addLabel,
  removeLabel,
  glyph,
  onAdd,
  onRemove,
}: PlaceProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div
        aria-hidden="true"
        style={{
          display: "flex",
          gap: glyph === "rods" ? 6 : 4,
          minHeight: 120,
          alignItems: "flex-end",
          flexWrap: "wrap",
          maxWidth: 160,
          justifyContent: "center",
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              background: color,
              border: "2px solid #1f2937",
              borderRadius: 3,
              ...(glyph === "rods"
                ? { width: 14, height: 110 }
                : { width: 18, height: 18 }),
            }}
          />
        ))}
      </div>
      <div style={{ fontWeight: 700 }}>
        {label}: <span data-testid={countTestId}>{count}</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          data-testid={removeTestId}
          aria-label={removeLabel}
          onClick={onRemove}
          style={stepperBtn}
        >
          <span aria-hidden="true">−</span>
        </button>
        <button
          type="button"
          data-testid={addTestId}
          aria-label={addLabel}
          onClick={onAdd}
          style={{ ...stepperBtn, background: color, color: "#fff" }}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  );
}

// --- WebGL error boundary: fall back to the DOM steppers if Pixi fails -------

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

export interface BaseTenBlocksProps extends RendererProps {
  /** Force the accessible DOM steppers (used in tests / when WebGL is unavailable). */
  testHarness?: boolean;
}

/**
 * Base-ten place-value builder. The child adds tens-rods (each a column of 10 unit
 * cubes) and ones-cubes to compose the target `value`, then presses Done to commit
 * `{ kind: "compose", tens, ones }`. Each place is clamped to 0..9 (canonical
 * two-digit decomposition is the learning goal). The renderer never grades —
 * `gradeAnswer` marks correct when `tens * 10 + ones === activity.value`.
 *
 * Two render paths share one interaction model:
 *  - Pixi (`<Application>` owns the canvas lifecycle — no manual `Application.init()`).
 *  - DOM steppers (accessible <button> controls) when `testHarness` is set or WebGL throws.
 */
export default function BaseTenBlocks({
  activity,
  reducedMotion,
  onAnswer,
  testHarness,
}: BaseTenBlocksProps) {
  const spec = useMemo(() => asBaseTen(activity), [activity]);
  const { tens, ones, addTen, removeTen, addOne, removeOne, commit } = useBaseTenState(
    spec,
    onAnswer,
  );

  const dom = (
    <DomBaseTen
      tens={tens}
      ones={ones}
      addTen={addTen}
      removeTen={removeTen}
      addOne={addOne}
      removeOne={removeOne}
    />
  );

  return (
    <div data-testid="base-ten">
      {testHarness ? (
        dom
      ) : (
        <WebGLBoundary fallback={dom}>
          <Suspense fallback={dom}>
            <PixiBaseTenBlocks
              spec={spec}
              reducedMotion={reducedMotion}
              tens={tens}
              ones={ones}
              addTen={addTen}
              removeTen={removeTen}
              addOne={addOne}
              removeOne={removeOne}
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
