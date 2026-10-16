import { useCallback } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";

type CompareSpec = Extract<Activity, { type: "compare_quantity" }>;

/** Narrow the activity union inline (no layout file — Counters has no Pixi path). */
function asCompare(activity: Activity): CompareSpec {
  if (activity.type !== "compare_quantity") {
    throw new Error(`Counters expected compare_quantity, got ${activity.type}`);
  }
  return activity;
}

const DOT = 36; // dot diameter (group regions stay well clear of ≥44px tap targets below)

/**
 * Shared interaction hook: a single CHOICE commit. Unlike the build-then-commit
 * manipulatives there is no local toggle state — the child taps one of three
 * buttons and that tap is the answer.
 */
function useCounterChoice(onAnswer: (a: Answer) => void) {
  return useCallback(
    (value: "a" | "b" | "equal") => {
      onAnswer({ kind: "choice", value });
    },
    [onAnswer],
  );
}

function DotGroup({
  side,
  label,
  count,
  color,
}: {
  side: "a" | "b";
  label: string;
  count: number;
  color: string;
}) {
  return (
    <fieldset
      data-testid={`group-${side}`}
      aria-label={`group ${label} has ${count}`}
      style={{
        margin: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        padding: 12,
        borderRadius: 12,
        border: "3px solid var(--color-ink, #1f2937)",
        background: "var(--color-bg, #ffffff)",
        minWidth: 140,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 8,
          maxWidth: DOT * 3 + 8 * 2,
          minHeight: DOT,
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            data-testid={`${side}-dot`}
            aria-hidden="true"
            style={{
              width: DOT,
              height: DOT,
              borderRadius: "50%",
              background: color,
              border: "2px solid var(--color-ink, #1f2937)",
            }}
          />
        ))}
      </div>
      <span style={{ fontSize: 28, fontWeight: 700, color: "var(--color-ink, #1f2937)" }}>
        {count}
      </span>
    </fieldset>
  );
}

const choiceButtonStyle: React.CSSProperties = {
  minWidth: 88,
  minHeight: 56,
  padding: "12px 20px",
  fontSize: 20,
  fontWeight: 700,
  borderRadius: 12,
  border: "3px solid var(--color-ink, #1f2937)",
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
  cursor: "pointer",
};

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no Pixi path. */
  testHarness?: boolean;
}

/**
 * Compare-quantity manipulative. Two groups of counter dots sit side by side
 * (Group A = `a` dots, Group B = `b` dots). The child taps which group has MORE,
 * or that they are the SAME. A single CHOICE → commit immediately on tap (no Done
 * button). Color is never the only cue: each group shows its count and an aria-label,
 * and each choice button carries an explicit aria-label. The renderer never grades.
 */
export default function Counters({ activity, onAnswer }: CountersProps) {
  const spec = asCompare(activity);
  const choose = useCounterChoice(onAnswer);

  return (
    <div
      data-testid="counters"
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}
    >
      <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
        <DotGroup side="a" label="A" count={spec.a} color="var(--color-correct, #0072B2)" />
        <DotGroup side="b" label="B" count={spec.b} color="var(--color-retry, #E69F00)" />
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          type="button"
          data-testid="choose-a"
          aria-label="group A has more"
          onClick={() => choose("a")}
          style={choiceButtonStyle}
        >
          A has more
        </button>
        <button
          type="button"
          data-testid="choose-equal"
          aria-label="they are the same"
          onClick={() => choose("equal")}
          style={choiceButtonStyle}
        >
          Same
        </button>
        <button
          type="button"
          data-testid="choose-b"
          aria-label="group B has more"
          onClick={() => choose("b")}
          style={choiceButtonStyle}
        >
          B has more
        </button>
      </div>
    </div>
  );
}
