import { useCallback } from "react"; // a stable tap handler
import type { Activity } from "../core/types"; // the item union
import type { Answer, RendererProps } from "../player/kernel"; // what the board commits, and the props every renderer takes
import { NumberSignArt, PieceArt } from "../game/art"; // the banana drawing and Number Showdown's wooden number sign
import { COMPARE_REVEAL_SNAP } from "../content/hintLibrary"; // the hint highlight that shows the bananas under each numeral

type CompareSpec = Extract<Activity, { type: "compare_quantity" }>; // a compare item

/** Narrow the activity union inline (Counters has no scene). Input: any item. Returns it as a compare item, or throws. */
function asCompare(activity: Activity): CompareSpec {
  if (activity.type !== "compare_quantity") {
    throw new Error(`Counters expected compare_quantity, got ${activity.type}`); // a wiring mistake: only compare items reach this board
  }
  return activity; // the compare item
}

const BANANA = 40; // one banana's box in a bunch (the bunches stay well clear of the 56 px choice targets below)
const SMALL_BANANA = 25; // one banana's box in the row shown under a numeral (five to a row, as wide as the sign)
const SIGN_W = 136; // a number sign's width in px
const SIGN_H = 150; // a number sign's height in px

/**
 * Shared interaction hook: a single CHOICE commit. Unlike the build-then-commit
 * manipulatives there is no local toggle state: the child taps one choice and that
 * tap is the answer. Input: the player's commit. Returns the tap handler.
 */
function useCounterChoice(onAnswer: (a: Answer) => void) {
  return useCallback(
    (value: "a" | "b" | "equal") => {
      onAnswer({ kind: "choice", value }); // the tap is the answer
    },
    [onAnswer],
  );
}

/** One banana bunch on a leaf mat, with its letter and its count written under it (Bigger Bunch). */
function Bunch({ side, label, count, mat }: { side: "a" | "b"; label: string; count: number; mat: string }) {
  return (
    <fieldset
      data-testid={`group-${side}`} // the bunch, for tests
      aria-label={`bunch ${label} has ${count} ${count === 1 ? "banana" : "bananas"}`} // its letter and amount, for a screen reader
      className="m-0 flex min-w-40 flex-col items-center gap-2 rounded-[24px] border-[3px] border-jg-ink px-4 pb-3 pt-2 text-jg-ink" // a rounded leaf mat
      style={{ background: mat, boxShadow: "0 5px 0 var(--color-jg-ink), inset 0 3px 0 rgba(255,255,255,0.72)" }} // the mat's colour, bevel and ink shadow
    >
      <span aria-hidden="true" className="text-lg font-black">
        Bunch {label}
      </span>
      <div
        style={{
          display: "flex", // the bananas in rows
          flexWrap: "wrap", // wrapping to the next row
          justifyContent: "center", // centred on the mat
          gap: 6, // a little space between bananas
          maxWidth: BANANA * 3 + 6 * 2, // three to a row
          minHeight: BANANA, // one banana tall even when empty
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

// Bigger Bunch's three choice buttons: at least 56 px tall, white with an ink outline and shadow, pressing down when tapped.
const choiceClass =
  "min-h-14 min-w-24 cursor-pointer rounded-[18px] border-[3px] border-jg-ink bg-white px-5 py-3 text-xl font-black text-jg-ink shadow-[0_5px_0_var(--color-jg-ink),inset_0_2px_0_rgba(255,255,255,0.85)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)]";

/**
 * The classes of a tappable side (a number sign, the bunch, Same): an ink outline that thickens on
 * keyboard focus, and the press-down bounce only when motion is allowed (reduced motion and calm
 * mode keep the board still). Input: whether motion is allowed. Returns the class string.
 */
function sideClass(motion: boolean): string {
  const base = "cursor-pointer rounded-[22px] text-jg-ink focus-visible:outline focus-visible:outline-[4px] focus-visible:outline-offset-4 focus-visible:outline-jg-ink"; // the shared look and the focus ring
  return motion ? `${base} transition-transform duration-100 hover:scale-105 active:translate-y-1` : base; // the bounce, when motion is allowed
}

/**
 * The bananas a written numeral stands for, in rows of five under its sign: the hint's reveal
 * (Number Showdown's narrowed and worked rungs, Count and Compare's numeral side) and the
 * celebration. Inputs: the side, how many bananas, and whether they may pop in. One image to a
 * screen reader ("7 bananas"); the bananas inside are decorative.
 */
function RevealRow({ side, count, motion }: { side: "a" | "b"; count: number; motion: boolean }) {
  return ( // draw the reveal row
    // the picture of bananas for one side's number
    <div
      role="img" // one picture: the amount the numeral means
      aria-label={`${count} ${count === 1 ? "banana" : "bananas"}`} // read as a number of bananas
      data-testid={`reveal-${side}`} // the reveal under this side
      className="flex flex-wrap justify-center" // rows of bananas, centred under the sign
      style={{ gap: 2, width: SMALL_BANANA * 5 + 2 * 4 }} // five to a row (133 px, inside the 136 px sign), so the rows read as fives
    >
      {Array.from({ length: count }, (_, i) => ( // one banana per counted item
        // one revealed banana slot
        <span
          key={i} // the banana's place in the row
          data-testid={`reveal-${side}-banana`} // one revealed banana
          aria-hidden="true" // the row's label carries the amount
          className={motion ? "jg-pop" : undefined} // a small pop as each banana appears, only when motion is allowed
          style={{ width: SMALL_BANANA, height: SMALL_BANANA, animationDelay: motion ? `${i * 40}ms` : undefined }} // one after another
        >
          {/* the banana drawing */}
          <PieceArt skin="banana" w={SMALL_BANANA} h={SMALL_BANANA} />
        </span>
      ))}
    </div>
  );
}

/**
 * A numeral on a wooden sign, as a real button (Number Showdown's two sides, Count and Compare's
 * first side). The numeral is large text in the app font (Atkinson Hyperlegible) over the drawn
 * sign; the button's accessible name is the numeral itself ("7"). When `revealed`, the bananas it
 * stands for show under the sign. Inputs: the side, its number, the tap handler, the reveal, motion.
 */
function NumberSign({ side, value, onChoose, revealed, motion }: { side: "a" | "b"; value: number; onChoose: () => void; revealed: boolean; motion: boolean }) {
  return ( // draw the sign and its reveal
    // column holding the sign button and the reveal row
    <div data-testid={`side-${side}`} className="flex flex-col items-center gap-2">
      {/* the sign button, the tap target */}
      <button
        type="button" // a real button: Tab reaches it, Enter and Space press it
        data-testid={`choose-${side}`} // the side's choice
        data-numeral={value} // the number written on it, for tests and tools
        aria-label={String(value)} // the accessible name is the numeral
        onClick={onChoose} // the tap is the answer
        className={`relative ${sideClass(motion)}`} // the sign is the tap target (136 by 150 px)
        style={{ width: SIGN_W, height: SIGN_H, background: "transparent", border: "none", padding: 0 }} // the drawing is the button's face
      >
        {/* layer holding the sign drawing */}
        <span aria-hidden="true" className="absolute inset-0">
          {/* the wooden sign drawing */}
          <NumberSignArt w={SIGN_W} h={SIGN_H} />
        </span>
        {/* layer holding the numeral text */}
        <span
          aria-hidden="true" // the button's label already says the numeral
          className="absolute inset-x-0 flex items-center justify-center" // centred on the plank
          style={{ top: SIGN_H * 0.2, bottom: 0, fontSize: 84, fontWeight: 900, lineHeight: 1, fontFamily: "inherit" }} // large and bold in the app font
        >
          {/* the numeral written on the sign */}
          {value}
        </span>
      </button>
      {/* the reveal row, shown only while the bananas are revealed */}
      {revealed && <RevealRow side={side} count={value} motion={motion} />}
    </div>
  );
}

/**
 * Count and Compare's second side: a bunch of bananas on a leaf mat, as a real button. Its count is
 * not written (counting it is the task); a screen reader hears "a bunch of 5 bananas", because the
 * bananas cannot be seen. Inputs: the count, the tap handler, motion.
 */
function BunchChoice({ count, onChoose, motion }: { count: number; onChoose: () => void; motion: boolean }) {
  return ( // draw the bunch button
    // column holding the bunch button
    <div data-testid="side-b" className="flex flex-col items-center gap-2">
      {/* the bunch button, the tap target */}
      <button
        type="button" // a real button: Tab reaches it, Enter and Space press it
        data-testid="choose-b" // the bunch's choice
        aria-label={`a bunch of ${count} ${count === 1 ? "banana" : "bananas"}`} // the amount, for a listener who cannot see the bananas
        onClick={onChoose} // the tap is the answer
        className={`flex flex-col items-center justify-center border-[3px] border-jg-ink px-2 py-3 ${sideClass(motion)}`} // a leaf-mat frame, narrow padding so both sides fit a phone
        style={{ minWidth: SIGN_W, minHeight: SIGN_H, background: "#FFF9DA", boxShadow: "0 5px 0 var(--color-jg-ink)" }} // the same size as a sign, never smaller than 56 px
      >
        {/* layer holding the banana drawings */}
        <span
          aria-hidden="true" // the button's label carries the amount
          style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6, maxWidth: BANANA * 3 + 6 * 2 }} // three to a row
        >
          {Array.from({ length: count }, (_, i) => ( // one banana per counted item
            // one banana slot
            <span key={i} data-testid="b-dot" style={{ width: BANANA, height: BANANA }}>
              {/* the banana drawing */}
              <PieceArt skin="banana" w={BANANA} h={BANANA} />
            </span>
          ))}
        </span>
      </button>
    </div>
  );
}

/** The "Same" choice under the two sides of Number Showdown and Count and Compare. Inputs: the tap handler, motion. */
function SameButton({ onChoose, motion }: { onChoose: () => void; motion: boolean }) {
  return ( // draw the Same button
    // the button for equal amounts
    <button
      type="button" // a real button
      data-testid="choose-equal" // the "same" choice
      aria-label="they are the same" // the accessible name says what it means
      onClick={onChoose} // the tap is the answer
      className={`min-h-14 min-w-32 border-[3px] border-jg-ink bg-white px-6 py-3 text-2xl font-black shadow-[0_5px_0_var(--color-jg-ink)] ${sideClass(motion)}`} // at least 56 px tall
    >
      {/* the button's visible label */}
      Same
    </button>
  );
}

export interface CountersProps extends RendererProps {
  /** Accepted for prop-shape parity with other renderers; Counters has no scene. */
  testHarness?: boolean;
}

/**
 * Compare-quantity in Banana Grove, in three kinds. The renderer never grades: each tap commits
 * `{ kind: "choice", value: "a" | "b" | "equal" }` at once (no Done button).
 *
 *   Bigger Bunch (no variant)   two banana bunches, A and B, each with its letter and count, and
 *                               three choice buttons (A has more, Same, B has more).
 *   Number Showdown (numerals)  two numerals on wooden signs; tap the bigger numeral, or Same.
 *   Count and Compare           a numeral on a sign beside a bunch of bananas; tap the side with
 *     (numeral_vs_group)        more, or Same.
 *
 * In the last two the hint's narrowed and worked rungs (highlight `COMPARE_REVEAL_SNAP`) and the
 * celebration show the bananas under each numeral, so the written number meets its amount. Colour
 * is never the only cue: every side has a written numeral or drawn bananas and an accessible name.
 * Reduced motion and calm mode keep the board still (no bounce, no pop).
 */
export default function Counters({ activity, onAnswer, reducedMotion, calmMode, hintHighlight, celebrating }: CountersProps) {
  const spec = asCompare(activity); // the compare item
  const choose = useCounterChoice(onAnswer); // the tap handler
  const motion = !reducedMotion && calmMode !== true; // the board moves only when both allow it
  // The bananas under each numeral show on the reveal rungs and through the celebration.
  const revealed = celebrating === true || (hintHighlight?.kind === "pulse-snap" && hintHighlight.snapId === COMPARE_REVEAL_SNAP);

  if (spec.variant === "numerals" || spec.variant === "numeral_vs_group") { // the two numeral kinds share one layout
    // The two sides above Same, centred in the upper part of the board: over the place's stage on a
    // tablet, and clear of the guide's hint bubble, which covers the lower part of a tall phone's board.
    return (
      // the compare board frame
      <div
        data-testid="counters" // the compare board
        data-variant={spec.variant} // which kind, for tests and tools
        data-revealed={revealed ? "true" : undefined} // whether the bananas under the numerals show
        className="flex flex-col items-center justify-center gap-5" // the sides, then Same, centred
        style={{ height: "min(100%, max(52vh, 300px))" }} // the upper part of the board, never under 300 px (a sideways phone)
      >
        {/* row holding the two sides */}
        <div className="flex items-start justify-center gap-6">{/* the two sides, always side by side (they fit a 320 px phone) */}
          {/* the first side, a numeral sign */}
          <NumberSign side="a" value={spec.a} onChoose={() => choose("a")} revealed={revealed} motion={motion} />
          {spec.variant === "numerals" ? ( // second side: a numeral for Number Showdown, a bunch otherwise
            <NumberSign side="b" value={spec.b} onChoose={() => choose("b")} revealed={revealed} motion={motion} /> // Number Showdown: a second numeral
          ) : ( // otherwise Count and Compare: a bunch
            <BunchChoice count={spec.b} onChoose={() => choose("b")} motion={motion} /> // Count and Compare: a bunch to count
          )}
        </div>
        {/* the Same button under the two sides */}
        <SameButton onChoose={() => choose("equal")} motion={motion} />
      </div>
    );
  }

  // Bigger Bunch: two bunches side by side, then the three choices under them.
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
