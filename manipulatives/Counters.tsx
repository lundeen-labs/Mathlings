import { useCallback } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { PieceArt } from "../game/art";

type CompareSpec = Extract<Activity, { type: "compare_quantity" }>;

/** Narrow the activity union inline (Counters has no scene). */
function asCompare(activity: Activity): CompareSpec {
  if (activity.type !== "compare_quantity") {
    throw new Error(`Counters expected compare_quantity, got ${activity.type}`);
  }
  return activity;
}

const BANANA = 40; // one banana's box (the groups stay well clear of the ≥44px choice targets below)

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

/** One banana bunch on a leaf mat, with its letter and its count written under it. */
function Bunch({ side, label, count, mat }: { side: "a" | "b"; label: string; count: number; mat: string }) {
  return (
    <fieldset
      data-testid={`group-${side}`}
      aria-label={`bunch ${label} has ${count} ${count === 1 ? "banana" : "bananas"}`}
      className="m-0 flex min-w-40 flex-col items-center gap-2 rounded-[24px] border-[3px] border-jg-ink px-4 pb-3 pt-2 text-jg-ink"
      style={{ background: mat, boxShadow: "0 5px 0 var(--color-jg-ink)" }}
    >
      <span aria-hidden="true" className="text-lg font-black">
        Bunch {label}
      </span>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 6,
          maxWidth: BANANA * 3 + 6 * 2,
          minHeight: BANANA,
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} data-testid={`${side}-dot`} aria-hidden="true" style={{ width: BANANA, height: BANANA }}>
            <PieceArt skin="banana" w={BANANA} h={BANANA} />
          </span>
        ))}
      </div>
      <span aria-hidden="true" style={{ fontSize: 30, fontWeight: 900 }}>
        {count}
      </span>
    </fieldset>
  );
}

const choiceClass =
  "min-h-14 min-w-24 cursor-pointer rounded-[18px] border-[3px] border-jg-ink bg-white px-5 py-3 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]";

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no scene. */
  testHarness?: boolean;
}

/**
 * Compare-quantity in Banana Grove. Two banana bunches sit side by side (bunch A has
 * `a` bananas, bunch B has `b`). The child taps which bunch has MORE, or that they
 * are the SAME. A single CHOICE commits on tap (no Done button). Colour is never the
 * only cue: each bunch shows its letter and its count and has an aria-label, and each
 * choice button carries an explicit aria-label. The renderer never grades.
 */
export default function Counters({ activity, onAnswer }: CountersProps) {
  const spec = asCompare(activity);
  const choose = useCounterChoice(onAnswer);

  return (
    <div data-testid="counters" className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-start justify-center gap-8">
        <Bunch side="a" label="A" count={spec.a} mat="#FFF9DA" />
        <Bunch side="b" label="B" count={spec.b} mat="#F3EEFF" />
      </div>
      <div className="flex flex-wrap justify-center gap-4">
        <button type="button" data-testid="choose-a" aria-label="bunch A has more" onClick={() => choose("a")} className={choiceClass}>
          A has more
        </button>
        <button type="button" data-testid="choose-equal" aria-label="they are the same" onClick={() => choose("equal")} className={choiceClass}>
          Same
        </button>
        <button type="button" data-testid="choose-b" aria-label="bunch B has more" onClick={() => choose("b")} className={choiceClass}>
          B has more
        </button>
      </div>
    </div>
  );
}
