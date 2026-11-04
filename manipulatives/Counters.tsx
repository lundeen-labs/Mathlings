import { useCallback } from "react";
import type { Activity, CpaLevel } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { PieceArt } from "../game/art";
import { PALETTE } from "../game/palette";
import { REVEAL_QUANTITIES } from "../content/hints/compare";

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

// `jg-key` gives the house's two-tone focus ring (src/index.css), which reads on the 3 px ink border.
const choiceClass =
  "jg-key min-h-14 min-w-24 cursor-pointer rounded-[18px] border-[3px] border-jg-ink bg-white px-5 py-3 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]";

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no scene. */
  testHarness?: boolean;
}

/** One quantity drawn under a numeral: bananas at the concrete tier, dots otherwise, in rows of five. */
function Quantity({ side, count, skin }: { side: "a" | "b"; count: number; skin: "banana" | "dot" }) {
  const box = skin === "banana" ? 34 : 22;
  const gap = 6;
  return (
    <span
      data-testid={`${side}-quantity`}
      data-skin={skin}
      aria-hidden="true"
      style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(5, count)}, ${box}px)`, gap, minHeight: box }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} data-testid={`${side}-dot`} style={{ width: box, height: box, display: "inline-flex" }}>
          {skin === "banana" ? (
            <PieceArt skin="banana" w={box} h={box} />
          ) : (
            <svg width={box} height={box} viewBox="0 0 22 22" role="presentation">
              <circle cx={11} cy={11} r={9} fill={PALETTE.sky} stroke={PALETTE.ink} strokeWidth={2.5} />
            </svg>
          )}
        </span>
      ))}
    </span>
  );
}

/** "7 bananas", "1 dot": what a revealed quantity is, for a screen reader. */
function quantityWords(count: number, skin: "banana" | "dot"): string {
  return `${count} ${skin}${count === 1 ? "" : "s"}`;
}

/**
 * Number Showdown (`compare_quantity:numerals`) at Jaguar Rocks: two numerals on cards, and the child
 * taps the bigger one, or Same. What each numeral stands for is drawn under it by tier: bananas
 * (concrete), dots (pictorial), nothing at the abstract tier, the numerals alone. Every hint rung
 * reveals the quantities beneath at every tier (`REVEAL_QUANTITIES`), as dots when the tier has none.
 * A card's name is the choice it makes and its side ("7 on the left is bigger"), and a revealed
 * quantity is its description, so the numeral is never only a colour or a picture. On a short screen
 * (a phone held sideways) the cards start below the floating Map and sound buttons.
 */
function NumeralShowdown({ spec, level, reveal, onAnswer }: { spec: CompareSpec; level: CpaLevel; reveal: boolean; onAnswer: (a: Answer) => void }) {
  const choose = useCounterChoice(onAnswer);
  const skin: "banana" | "dot" | null = level === "concrete" ? "banana" : level === "pictorial" || reveal ? "dot" : null;
  // The side is in the name, so a same-number pair ("3 and 3") never has two buttons called the same.
  const card = (side: "a" | "b", n: number, mat: string) => (
    <button
      type="button"
      data-testid={`choose-${side}`}
      aria-label={`${n} on the ${side === "a" ? "left" : "right"} is bigger`}
      aria-describedby={skin === null ? undefined : `numeral-${side}-quantity`}
      onClick={() => choose(side)}
      className="jg-key flex min-h-40 min-w-36 cursor-pointer flex-col items-center gap-3 rounded-[24px] border-[3px] border-jg-ink px-5 py-3 text-jg-ink shadow-[0_5px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]"
      style={{ background: mat }}
    >
      <span data-testid={`numeral-${side}`} aria-hidden="true" style={{ fontSize: 88, fontWeight: 900, lineHeight: 1 }}>
        {n}
      </span>
      {skin !== null && (
        <>
          <Quantity side={side} count={n} skin={skin} />
          <span id={`numeral-${side}-quantity`} className="sr-only">
            {quantityWords(n, skin)}
          </span>
        </>
      )}
    </button>
  );
  return (
    <div data-testid="counters" data-variant="numerals" data-tier={level} data-reveal={skin !== null ? "true" : undefined} className="flex flex-col items-center gap-6 short:pt-16">
      <div className="flex flex-wrap items-center justify-center gap-6">
        {card("a", spec.a, "#FFF9DA")}
        <button type="button" data-testid="choose-equal" aria-label="they are the same" onClick={() => choose("equal")} className={choiceClass}>
          Same
        </button>
        {card("b", spec.b, "#F3EEFF")}
      </div>
    </div>
  );
}

/**
 * Compare-quantity in Banana Grove. Two banana bunches sit side by side (bunch A has
 * `a` bananas, bunch B has `b`). The child taps which bunch has MORE, or that they
 * are the SAME. A single CHOICE commits on tap (no Done button). Colour is never the
 * only cue: each bunch shows its letter and its count and has an aria-label, and each
 * choice button carries an explicit aria-label. The renderer never grades.
 *
 * Number Showdown (`variant: "numerals"`) plays two numerals instead, by tier (see
 * {@link NumeralShowdown}); Bigger Bunch keeps one presentation and reads no tier.
 */
export default function Counters({ activity, onAnswer, cpaLevel, hintHighlight }: CountersProps) {
  const spec = asCompare(activity);
  const choose = useCounterChoice(onAnswer);
  if (spec.variant === "numerals") {
    const reveal = hintHighlight?.kind === "pulse-snap" && hintHighlight.snapId === REVEAL_QUANTITIES.snapId;
    return <NumeralShowdown spec={spec} level={cpaLevel ?? spec.cpa} reveal={reveal} onAnswer={onAnswer} />;
  }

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
