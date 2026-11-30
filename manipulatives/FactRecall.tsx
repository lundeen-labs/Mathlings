import { useCallback, useState } from "react"; // the digits the child has typed so far
import type { Activity } from "../core/types"; // the activity union
import type { Answer, RendererProps } from "../player/kernel"; // what Done commits, and the renderer contract
import { useAutoCommit } from "../player/autoCommit"; // the right number, typed and left alone, answers by itself
import { PALETTE } from "../game/palette"; // the jungle colours
import { factBlank, factNumbers } from "../core/answerKey"; // a fact's three numbers and which one is the box, defined once
import { FingerHand, PieceArt } from "../game/art"; // the counting hand (Five-Finger Facts) and the story pieces
import { skinFor, type PieceSkin } from "../game/story"; // which story piece an item is counted with
import { useMediaQuery, useShortScreen } from "../game/viewport"; // the one definition of a sideways phone (max-height 500 px)

const INK = PALETTE.ink; // the outline and text colour

type FactSpec = Extract<Activity, { type: "fact_recall" }>; // a fact item

/** Narrow the activity union to fact_recall. Input: any activity. Returns it as a fact item; throws on any other type. */
function asFactRecall(activity: Activity): FactSpec {
  if (activity.type !== "fact_recall") {
    throw new Error(`FactRecall expected fact_recall, got ${activity.type}`); // the registry routed the wrong type here
  }
  return activity; // now typed as a fact item
}

const PAD_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const; // the number pad, in two rows of five

export interface FactRecallProps extends RendererProps {
  testHarness?: boolean; // accepted like every renderer's; the pad is plain DOM buttons already
}

/**
 * The Quick Facts picture at the concrete and pictorial tiers: the fact drawn as things to count
 * above the equation. Adding shows the two groups side by side; taking away shows the first group
 * with the taken ones crossed out. Concrete draws big coconut-brown counters, pictorial small dots.
 * Rows of five, so a group reads at a glance. Inputs: the two numbers, the sign and the tier.
 */
function FactPicture({ a, op, b, level }: { a: number; op: "+" | "-"; b: number; level: "concrete" | "pictorial" }) {
  const r = level === "concrete" ? 13 : 8; // a counter's radius
  const gap = r * 2 + 6; // the distance from one counter to the next
  const twoDigit = a > 20 || b > 20 || (op === "+" && a + b > 20);
  const rodW = level === "concrete" ? 14 : 9;
  const rodH = gap * 2 - 4;
  // Compact ten-bars + ones for two-digit endless facts so "Show me with real things" fits any phone screen.
  const group = (count: number, x0: number, crossFrom: number, key: string) => {
    if (!twoDigit) {
      return Array.from({ length: count }, (_, i) => {
        const cx = x0 + (i % 5) * gap + r + 2; // five to a row
        const cy = Math.floor(i / 5) * gap + r + 2; // the next row below
        const crossed = i >= crossFrom; // taken away
        return (
          <g key={`${key}${i}`} opacity={crossed ? 0.45 : 1}>
            {/* the counter */}
            <circle cx={cx} cy={cy} r={r} fill={level === "concrete" ? PALETTE.bark : PALETTE.sky} stroke={INK} strokeWidth={2.5} />
            {/* a slash through a taken one */}
            {crossed && <path d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />}
          </g>
        );
      });
    }
    const tens = Math.floor(count / 10);
    const ones = count % 10;
    const onesStartX = x0 + tens * (rodW + 4);
    return (
      <>
        {Array.from({ length: tens }, (_, i) => {
          const rx = x0 + i * (rodW + 4) + 2;
          const keepInRod = Math.max(0, Math.min(10, crossFrom - i * 10));
          if (keepInRod === 10) {
            return (
              <g key={`${key}t${i}`}>
                <rect x={rx} y={2} width={rodW} height={rodH} rx={3} fill={PALETTE.mint} stroke={INK} strokeWidth={2} />
              </g>
            );
          }
          if (keepInRod === 0) {
            return (
              <g key={`${key}t${i}`} opacity={0.45}>
                <rect x={rx} y={2} width={rodW} height={rodH} rx={3} fill={PALETTE.mint} stroke={INK} strokeWidth={2} />
                <path d={`M${rx} ${2}L${rx + rodW} ${2 + rodH}`} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            );
          }
          // Partial cross-out inside a regrouped ten-rod: top kept units solid, bottom taken units faded and slashed.
          const splitY = 2 + (keepInRod / 10) * rodH;
          return (
            <g key={`${key}t${i}`}>
              <rect x={rx + 1} y={3} width={rodW - 2} height={Math.max(0, splitY - 3)} rx={2} fill={PALETTE.mint} />
              <g opacity={0.45}>
                <rect x={rx + 1} y={splitY} width={rodW - 2} height={Math.max(0, 2 + rodH - splitY - 1)} fill={PALETTE.mint} />
                <path d={`M${rx} ${splitY}L${rx + rodW} ${2 + rodH}`} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
              </g>
              <line x1={rx} y1={splitY} x2={rx + rodW} y2={splitY} stroke={INK} strokeWidth={1.5} />
              <rect x={rx} y={2} width={rodW} height={rodH} rx={3} fill="none" stroke={INK} strokeWidth={2} />
            </g>
          );
        })}
        {Array.from({ length: ones }, (_, i) => {
          const cx = onesStartX + (i % 5) * gap + r + 2;
          const cy = Math.floor(i / 5) * gap + r + 2;
          const crossed = tens * 10 + i >= crossFrom;
          return (
            <g key={`${key}o${i}`} opacity={crossed ? 0.45 : 1}>
              <circle cx={cx} cy={cy} r={r} fill={level === "concrete" ? PALETTE.bark : PALETTE.sky} stroke={INK} strokeWidth={2.5} />
              {crossed && <path d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />}
            </g>
          );
        })}
      </>
    );
  };
  /** A group's drawn width in px. Input: the counter count. Returns up to five counters across, at least one; changes nothing. */
  const width = (n: number) =>
    twoDigit ? Math.floor(n / 10) * (rodW + 4) + (n % 10 > 0 ? Math.min(5, n % 10) * gap : 4) : Math.min(5, Math.max(1, n)) * gap; // a group's width
  /** A group's number of rows of five. Input: the counter count. Returns at least 1; changes nothing. */
  const rows = (n: number) => (twoDigit ? 2 : Math.max(1, Math.ceil(n / 5))); // a group's rows of five
  const adding = op === "+"; // two groups, or one with some crossed out
  const plusW = 34; // the room for the plus sign
  const total = adding ? width(a) + plusW + width(b) : width(a); // the picture's width
  const label = adding ? `${a} and ${b} more, to count together` : `${a}, with ${b} crossed out`; // what a screen reader hears
  const svgH = Math.max(rows(a), adding ? rows(b) : 0) * gap + 4;
  return (
    <svg
      data-testid="fact-picture"
      data-level={level}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${total + 4} ${svgH}`}
      width={total + 4}
      height={svgH}
      style={{ maxWidth: "100%", height: "auto" }}
    >
      {/* the first group (with the taken ones crossed out on a take-away) */}
      {group(a, 0, adding ? a : a - b, "a")}
      {adding && (
        <>
          {/* the plus sign between the groups */}
          <text x={width(a) + plusW / 2} y={r + 10} textAnchor="middle" fontSize={28} fontWeight={900} fill={INK}>
            +
          </text>
          {/* the second group */}
          {group(b, width(a) + plusW, b, "b")}
        </>
      )}
    </svg>
  );
}

/**
 * The Five-Finger Facts picture: the fact held up on hands. Adding shows two hands, the first with
 * `a` fingers up and the second with `b`, thumbs toward the middle, to count together; taking away
 * shows one hand with `a` fingers up, `b` of them folding down (a dashed outline where each stood).
 * Concrete: peach hands with nails; pictorial: the same hands in ink line with a dot on each counted
 * fingertip (crossed out on a folding one). Inputs: the two numbers (each 0-5), the sign and the tier.
 * The hands are drawn by `FingerHand` in game/art.tsx, 96 x 110 units each.
 */
function HandsPicture({ a, op, b, level }: { a: number; op: "+" | "-"; b: number; level: "concrete" | "pictorial" }) {
  const adding = op === "+"; // two hands, or one with fingers folding
  const pictorial = level === "pictorial"; // ink line and tip dots
  const plusW = 44; // the room for the plus sign between the hands
  const unitsW = adding ? 96 * 2 + plusW : 96; // the picture's width in drawing units
  const thing = pictorial ? "dot" : "finger"; // what is counted
  /** Words for a count. Input: a number. Returns e.g. "1 finger" or "3 dots" (plural unless 1); changes nothing. */
  const n = (k: number) => `${k} ${k === 1 ? thing : `${thing}s`}`; // "1 finger", "3 dots"
  const label = adding // the screen-reader label: a sum names both hands, a take-away names the folding fingers
    ? `One hand with ${n(a)} up and one hand with ${n(b)} up, to count together` // the sum
    : `One hand with ${n(a)} up, and ${b} of them ${pictorial ? "crossed out" : "folding down"}`; // the take-away
  return ( // draw the hands as one svg
    <svg // the picture's svg element
      data-testid="fact-picture" // test hook for the picture
      data-level={level} // which tier this picture is drawn at
      data-picture="hands" // marks this as the hands picture (not counters)
      role="img" // announced as an image
      aria-label={label} // the spoken description
      viewBox={`-6 0 ${unitsW} 110`} // drawing units: starts 6 left of zero, full width, 110 tall
      // Sized to the screen: about 190 px tall on a tablet, never under 88 px on a sideways phone; the width follows the drawing.
      style={{ height: "clamp(88px, 24vh, 200px)", width: "auto", maxWidth: "100%", flexShrink: 0 }}
    >
      {/* the first hand: a fingers up, b folding on a take-away; thumb toward the middle on a sum */}
      <FingerHand raised={a} taken={adding ? 0 : b} pictorial={pictorial} mirror={adding} />
      {adding && ( // only a sum shows the plus sign and the second hand
        // a fragment holding the plus sign and the second hand
        <>
          {/* the plus sign between the two hands */}
          <text x={90 + plusW / 2} y={70} textAnchor="middle" fontSize={40} fontWeight={900} fill={INK}>
            +
          </text>
          {/* the second hand, b fingers up, thumb toward the middle */}
          {/* the second hand, moved right past the first hand and the plus sign */}
          <g transform={`translate(${96 + plusW} 0)`}>
            {/* the second hand: b fingers up */}
            <FingerHand raised={b} pictorial={pictorial} />
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * The Missing Number picture: the number sentence drawn as groups, with the unknown one hidden in a
 * box. "? + 3 = 5" is a box, a plus, 3 pieces, an equals and 5 pieces; "8 − ? = 6" is 8 pieces, a
 * minus, the box and 6 pieces. The box is drawn like the pad's empty box (dashed, with "?"), so the
 * picture never shows the hidden number. Concrete: the item's story pieces (Seesaw River's stones,
 * from `skinFor`); pictorial: plain dots. Inputs: the item, the tier and the concrete piece skin.
 */
function BoxedPicture({ activity, level, piece }: { activity: FactSpec; level: "concrete" | "pictorial"; piece: PieceSkin }) {
  const nums = factNumbers(activity); // a, b and the result
  const blank = factBlank(activity); // which of them is in the box
  const op = activity.fact[1]; // the sign
  const r = level === "concrete" ? 14 : 8; // a piece's radius
  const gap = r * 2 + 6; // the distance from one piece to the next
  const signW = 34; // the room for a sign
  /** A group's drawn width in px. Input: the piece count. Returns up to five pieces across, at least one; changes nothing. */
  const width = (k: number) => Math.min(5, Math.max(1, k)) * gap; // a group's width: up to five across
  /** A group's number of rows of five. Input: the piece count. Returns at least 1; changes nothing. */
  const rows = (k: number) => Math.max(1, Math.ceil(k / 5)); // a group's rows of five
  const tallest = Math.max(...nums.map((k, i) => (i === blank ? 1 : rows(k)))); // the most rows any shown group needs
  const height = tallest * gap; // the picture's drawing height
  const boxW = Math.max(gap * 2, 48); // the box is two pieces wide
  const noun = level === "concrete" ? "stone" : "dot"; // what the pieces are called
  /** Words for a count. Input: a number. Returns e.g. "1 stone" or "5 dots" (plural unless 1); changes nothing. */
  const count = (k: number) => `${k} ${k === 1 ? noun : `${noun}s`}`; // "1 stone", "5 dots"
  /** One place of the sentence in words. Input: the place index (0, 1 or 2). Returns "a box of hidden ..." for the blank, else the count in words; changes nothing. */
  const part = (i: number) => (i === blank ? `a box of hidden ${noun}s` : count(nums[i])); // one place in words
  const label = `${part(0)} ${op === "+" ? "plus" : "take away"} ${part(1)} equals ${part(2)}`; // the picture read aloud
  const parts: Array<{ x: number; i: number }> = []; // where each of the three places starts
  let x = 0; // the drawing cursor
  for (let i = 0; i < 3; i++) { // walk the three places of the sentence, left to right
    parts.push({ x, i }); // this place starts here
    x += (i === blank ? boxW : width(nums[i])) + (i < 2 ? signW : 0); // its width, then the sign after it
  }
  const signs = [op === "+" ? "+" : "−", "="]; // the sign after the first place, then after the second
  // One shown group: k pieces in rows of five from x0.
  /** Draws one shown group. Inputs: the piece count, the x where it starts and a key prefix. Returns an array of svg pieces (story pieces at the concrete tier, dots at the pictorial tier) in rows of five; changes nothing. */
  const group = (k: number, x0: number, key: string) =>
    Array.from({ length: k }, (_, j) => { // one piece per count
      const cx = x0 + (j % 5) * gap + r + 2; // five to a row
      const cy = Math.floor(j / 5) * gap + r + 2; // the next row below
      return level === "concrete" ? ( // concrete tier draws story pieces, pictorial draws dots
        // the story piece, drawn by PieceArt in a box the piece's size
        <g key={`${key}${j}`} transform={`translate(${cx - r} ${cy - r})`}>
          {/* the story piece drawn at the box's size */}
          <PieceArt skin={piece} w={r * 2} h={r * 2} />
        </g>
      ) : ( // pictorial tier branch
        // a plain dot
        <circle key={`${key}${j}`} cx={cx} cy={cy} r={r} fill={PALETTE.sky} stroke={INK} strokeWidth={2.5} />
      );
    });
  return ( // draw the sentence as one svg
    <svg // the picture's svg element
      data-testid="fact-picture" // test hook for the picture
      data-level={level} // which tier this picture is drawn at
      data-picture="boxed" // marks this as the boxed picture
      role="img" // announced as an image
      aria-label={label} // the spoken description (never names the hidden number)
      viewBox={`0 0 ${x + 4} ${height + 4}`} // drawing area: the cursor's final x by the tallest group, with 4 units of margin
      // Sized to the screen: half again its drawing size on a tablet, a little under it on a sideways phone; the width follows.
      style={{ height: `clamp(${Math.round((height + 4) * 0.9)}px, ${(((height + 4) * 1.5) / 8).toFixed(1)}vh, ${Math.round((height + 4) * 1.5)}px)`, width: "auto", maxWidth: "100%", flexShrink: 0 }}
    >
      {parts.map(({ x: x0, i }) => // one entry per place of the sentence
        i === blank ? ( // the blank place is drawn as the box
          // the box hiding the unknown group: dashed, with a question mark
          <g key={`box${i}`} data-testid="fact-box">
            {/* the dashed white box */}
            <rect x={x0 + 2} y={2} width={boxW - 4} height={height - 2} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeDasharray="8 6" />
            {/* the question mark centred in the box */}
            <text x={x0 + boxW / 2} y={height / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize={30} fontWeight={900} fill={INK}>
              {/* the question mark shown in place of the hidden number */}
              ?
            </text>
          </g>
        ) : ( // any other place is a shown group
          // a shown group of pieces
          <g key={`grp${i}`} data-group={i}>
            {/* the group's pieces */}
            {group(nums[i], x0, `g${i}`)}
          </g>
        ),
      )}
      {/* the two signs, centred in the room after the first and second places */}
      {signs.map((s, k) => {
        const after = parts[k]; // the place this sign follows
        const w = after.i === blank ? boxW : width(nums[after.i]); // that place's width
        return ( // draw this sign
          // a sign, centred in the gap after its place and vertically centred on the first row
          <text key={`sign${k}`} x={after.x + w + signW / 2} y={Math.min(height, gap) / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize={28} fontWeight={900} fill={INK}>
            {/* the sign character */}
            {s}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * Fact-recall manipulative: shows a number sentence with a box ("3 + 5 = ?", Missing Number's
 * "? + 3 = 5" or "8 − ? = 6") and a child-friendly number pad. The child taps digits to fill the
 * box, then presses Done to commit the number as a `count` answer for the kernel to grade (the
 * kernel compares it with `factAnswer`, the blank's number). Above the sentence, at the concrete and
 * pictorial tiers, the fact is drawn: hands of raised fingers for Five-Finger Facts, the groups
 * around a hidden box for Missing Number, two groups to count for Quick Facts. The abstract tier
 * shows the sentence alone.
 *
 * Design: large, legible sentence, tap targets of at least 56 px, real buttons (so Tab, Enter and
 * a screen reader work), no motion (nothing to calm or reduce). Back clears the last digit; input
 * is capped at two digits (every answer here is 20 or less). On a sideways phone (`useShortScreen`)
 * the picture and sentence sit left of the pad, so the whole board fits one screen without scrolling.
 */
export default function FactRecall({ activity, onAnswer, cpaLevel }: FactRecallProps) {
  const spec = asFactRecall(activity); // the fact item
  const level = cpaLevel ?? spec.cpa; // the tier it is shown at
  const [a, op, b] = spec.fact; // the two numbers and the sign
  const nums = factNumbers(spec); // a, b and the result, from the answer key
  const blank = factBlank(spec); // which of them is the box
  const [input, setInput] = useState(""); // the digits typed so far
  const short = useShortScreen(); // a sideways phone: lay the sentence and the pad side by side
  const narrow = useMediaQuery("(max-width: 400px)"); // narrow portrait phone: keep 5x56+4x8=312 px inside viewport

  // A digit key: append it, up to two digits.
  const handleDigit = useCallback((digit: number) => {
    setInput((prev) => {
      if (prev.length >= 2) return prev; // two digits at most (K-2 facts never exceed 20)
      return prev + digit.toString(); // the next digit
    });
  }, []);

  // The Back key: remove the last digit.
  const handleBackspace = useCallback(() => {
    setInput((prev) => prev.slice(0, -1)); // drop the last one
  }, []);

  // Done: commit the typed number (or -1 for an empty box, which grades as a miss).
  const handleDone = useCallback(() => {
    const value = input === "" ? -1 : parseInt(input, 10); // the typed number
    onAnswer({ kind: "count", value } satisfies Answer); // the kernel grades it against the blank's number
  }, [onAnswer, input]);

  // The right number typed and left alone a moment answers by itself (player/autoCommit.ts); a wrong one waits for Done.
  useAutoCommit(input === "" ? null : { kind: "count", value: parseInt(input, 10) }, input, input !== "", () => {
    handleDone(); // the same commit Done makes
    return true; // answered
  });

  const opSymbol = op === "+" ? "+" : "−"; // the sign as printed

  // The picture above the sentence at the concrete and pictorial tiers, by kind.
  const picture =
    // abstract shows no picture; otherwise the variant picks which picture is drawn
    level === "abstract" ? null : spec.variant === "within_5" ? (
      <HandsPicture a={a} op={op} b={b} level={level} /> // Five-Finger Facts: fingers on hands
    ) : spec.variant === "missing" ? ( // Missing Number variant
      <BoxedPicture activity={spec} level={level} piece={skinFor(spec, "counter", "concrete")} /> // Missing Number: the groups around the box
    ) : ( // any other variant is Quick Facts
      <FactPicture a={a} op={op} b={b} level={level} /> // Quick Facts: two groups to count
    );

  // The box the typed digits fill: dashed and white while empty, solid and lemon once filled.
  const box = (
    <span // the box showing the typed digits
      data-testid="answer-display" // test hook for the typed number
      style={{ // inline styles
        display: "inline-block",
        minWidth: short ? 56 : 72, // room for two digits; narrower on a sideways phone
        padding: short ? "2px 8px" : "4px 12px", // less padding on a sideways phone
        borderRadius: 12, // rounded corners
        border: `4px ${input ? "solid" : "dashed"} ${INK}`, // solid outline once filled, dashed while empty
        background: input ? PALETTE.lemon : "#FFFFFF",
      }}
    >
      {/* the typed digits, or a question mark while empty */}
      {input || "?"}
    </span>
  );
  /** The sentence's content at one place. Input: the place index (0, 1 or 2). Returns the typed-number box for the blank, else the given number; changes nothing. */
  const place = (i: number) => (i === blank ? box : nums[i]); // a number, or the box where the blank is

  const gap = short ? 12 : 28; // the space between the parts: tighter on a sideways phone
  const compact = short || narrow;
  const key = compact ? 56 : 60; // a pad key's side, >= 56 px touch floor, fits 360px portrait without clipping
  const padGap = compact ? 8 : 12;

  return (
    <div
      data-testid="fact-recall"
      data-variant={spec.variant ?? "default"} // which fact kind this is
      data-layout={short ? "row" : "column"} // side-by-side on a sideways phone, stacked otherwise
      // A column on a tablet; on a sideways phone the sentence and the pad sit side by side, so all of it fits one screen.
      style={{ display: "flex", flexDirection: short ? "row" : "column", alignItems: "center", justifyContent: "center", gap: short ? 24 : gap, height: short ? "100%" : undefined }}
    >
      {/* The picture and the sentence */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap, minWidth: 0, flex: short ? "1 1 auto" : undefined }}>
        {/* the picture, if any */}
        {picture}

        {/* The number sentence, with the box in the blank's place */}
        <div // the number sentence
          data-testid="equation" // test hook for the sentence
          data-blank={blank} // which place is the blank
          style={{
            fontSize: short ? 34 : 48, // smaller on a sideways phone, so the sentence fits beside the pad
            fontWeight: 900, // heavy text
            color: INK, // ink colour
            textAlign: "center", // centred
            letterSpacing: short ? 1 : 4, // tighter there too
            whiteSpace: "nowrap", // never wrap the sentence
          }}
        >
          {/* the three places with the sign and equals between them */}
          {place(0)} {opSymbol} {place(1)} = {place(2)}
        </div>
      </div>

      {/* The pad and its two buttons */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap, flexShrink: 0 }}>
        {/* Number pad: ten real buttons, each at least 56 px */}
        <fieldset // groups the ten keys for assistive tech
          aria-label="Number pad" // read aloud as the number pad
          style={{ // grid styles
            margin: 0, // no outer margin
            padding: 0, // no padding
            border: 0, // hide the default fieldset border
            minWidth: 0, // let the grid shrink in a flex row
            display: "grid", // lay keys out in a grid
            gridTemplateColumns: "repeat(5, 1fr)", // five keys per row
            gap: padGap, // the space between keys
            maxWidth: "min(360px, 100%)", // keep the pad inside narrow portrait viewports
          }}
        >
          {PAD_KEYS.map((digit) => ( // one key per digit
            <button // a real button
              key={digit} // react list key
              type="button" // not a form submit
              data-testid={`pad-${digit}`} // test hook for this digit key
              aria-label={`${digit}`} // read aloud as the digit
              onClick={() => handleDigit(digit)} // tapping adds this digit
              style={{
                width: key, // the key's side
                height: key, // same height as width
                fontSize: 28, // big digit
                fontWeight: 800, // bold
                borderRadius: 16, // rounded corners
                border: `3px solid ${INK}`, // ink outline
                background: "#FFF8E7", // cream key face
                boxShadow: `0 4px 0 ${INK}, inset 0 2px 0 rgba(255,255,255,0.85)`, // a drop edge and crisp top highlight
                color: INK, // ink digit
                cursor: "pointer", // shows the pointer on hover
                display: "flex", // centre the digit with flex
                alignItems: "center", // centre vertically
                justifyContent: "center", // centre horizontally
              }}
            >
              {/* the digit this key types */}
              {digit}
            </button>
          ))}
        </fieldset>

        {/* Back and Done */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
          <button
            type="button"
            data-testid="fact-backspace" // test hook for Back
            aria-label="Delete last digit" // read aloud as deleting the last digit
            onClick={handleBackspace} // tapping removes the last digit
            style={{
              minWidth: 80, // wide enough to tap
              minHeight: 56, // at least 56 px tall
              padding: "12px 20px", // room around the label
              fontSize: 22, // readable label size
              fontWeight: 800,
              borderRadius: 16,
              border: `3px solid ${INK}`,
              background: PALETTE.peach, // peach face
              boxShadow: `0 4px 0 ${INK}`,
              color: INK,
              cursor: "pointer",
            }}
          >
            {/* the Back label */}
            ← Back
          </button>
          <button // the Done button
            type="button" // not a form submit
            data-testid="fact-done" // test hook for Done
            aria-label={`Done, submitting ${input || "nothing"}`} // read aloud with the number being submitted
            onClick={handleDone} // tapping commits the typed number
            style={{ // inline styles
              minWidth: 100, // wide enough to tap
              minHeight: 56, // at least 56 px tall
              padding: "12px 28px", // room around the label
              fontSize: 22, // readable label size
              fontWeight: 800, // bold
              borderRadius: 16, // rounded corners
              border: `3px solid ${INK}`, // ink outline
              background: PALETTE.golden, // golden face
              boxShadow: `0 4px 0 ${INK}`, // a drop edge under the button
              color: INK, // ink label
              cursor: "pointer", // shows the pointer on hover
            }}
          >
            {/* the Done label */}
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
