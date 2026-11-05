import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import { PALETTE } from "../game/palette";
import { useShortScreen } from "../game/viewport";
import { useFitBoxSize } from "../game/boardFit";

const INK = PALETTE.ink;
/**
 * A paper plate under the fact's words and signs, so they read the same over any painting behind the play
 * screen (Hammock Hollow has no painting of its own and plays over the journey map's dark bush).
 */
const PLATE = { background: "#FFFFFF", border: `3px solid ${PALETTE.ink}`, borderRadius: 14 } as const;

type FactSpec = Extract<Activity, { type: "fact_recall" }>;

/** Narrow the activity union to fact_recall. */
function asFactRecall(activity: Activity): FactSpec {
  if (activity.type !== "fact_recall") {
    throw new Error(`FactRecall expected fact_recall, got ${activity.type}`);
  }
  return activity;
}

const PAD_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;
/** A pad key's side on a short screen: the smallest a child's press target may be. */
const KEY_SHORT_PX = 56;
/** On a short screen, the room left above the fact for the floating Map and sound buttons. */
const SHORT_TOP_PX = 60;
/**
 * The gap between pad keys elsewhere: 12 px on a tablet, narrower on a phone held upright, so five
 * 60 px keys fit a 360 px screen (a 12 px gap made the row 348 px wide, 8 px past the board's edge).
 */
const PAD_GAP_TALL = "clamp(4px, 2vw, 12px)";
/** The tall layout's height in CSS px (measured at 1180 x 820): coconuts or dots, Five-Finger hands, the bare fact. */
const FACT_TALL_PICTURE_PX = 420;
const FACT_TALL_HANDS_PX = 500;
const FACT_TALL_BARE_PX = 340;

export interface FactRecallProps extends RendererProps {
  testHarness?: boolean;
}

/**
 * Fact-recall manipulative — the *abstract* CPA stage for addition/subtraction
 * fluency. Shows a math fact (e.g. "3 + 5 = ?") and a child-friendly number pad.
 * The child taps digits to build their answer, then presses Done to commit.
 *
 * Design: large, legible equation, oversized tap targets (≥56px), no keyboard
 * required (pre-readers tap). A backspace clears the last digit. Done commits
 * the entered number as a `count` answer for the kernel to grade.
 */
/**
 * The concrete and pictorial tiers: the fact drawn as things to count above the equation. Adding
 * shows the two groups side by side; taking away shows the first group with the taken ones crossed
 * out. Concrete draws big coconuts, pictorial small dots. Rows of five, so a group reads at a glance.
 */
function FactPicture({ a, op, b, level, short }: { a: number; op: "+" | "-"; b: number; level: "concrete" | "pictorial"; short: boolean }) {
  // On a sideways phone the picture stands beside the equation, so it is drawn smaller.
  const r = level === "concrete" ? (short ? 9 : 13) : short ? 6 : 8;
  const gap = r * 2 + 6;
  const group = (count: number, x0: number, crossFrom: number, key: string) =>
    Array.from({ length: count }, (_, i) => {
      const cx = x0 + (i % 5) * gap + r + 2;
      const cy = Math.floor(i / 5) * gap + r + 2;
      const crossed = i >= crossFrom;
      return (
        <g key={`${key}${i}`} opacity={crossed ? 0.45 : 1}>
          <circle cx={cx} cy={cy} r={r} fill={level === "concrete" ? PALETTE.bark : PALETTE.sky} stroke={INK} strokeWidth={2.5} />
          {crossed && <path d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />}
        </g>
      );
    });
  const width = (n: number) => Math.min(5, Math.max(1, n)) * gap;
  const rows = (n: number) => Math.max(1, Math.ceil(n / 5));
  const adding = op === "+";
  const plusW = short ? 26 : 34;
  const total = adding ? width(a) + plusW + width(b) : width(a);
  const label = adding ? `${a} and ${b} more, to count together` : `${a}, with ${b} crossed out`;
  return (
    <svg
      data-testid="fact-picture"
      data-level={level}
      role="img"
      aria-label={label}
      width={total + 4}
      height={Math.max(rows(a), adding ? rows(b) : 0) * gap + 4}
    >
      <rect data-testid="fact-picture-plate" x={0} y={0} width={total + 4} height={Math.max(rows(a), adding ? rows(b) : 0) * gap + 4} rx={10} fill="#FFFFFF" />
      {group(a, 0, adding ? a : a - b, "a")}
      {adding && (
        <>
          <text x={width(a) + plusW / 2} y={r + 10} textAnchor="middle" fontSize={short ? 22 : 28} fontWeight={900} fill={INK}>
            +
          </text>
          {group(b, width(a) + plusW, b, "b")}
        </>
      )}
    </svg>
  );
}

/** The fingers in counting order: index, middle, ring, little finger, then the thumb. */
const FINGERS = [
  { x: 24, top: 16 }, // index
  { x: 40, top: 8 }, // middle
  { x: 56, top: 14 }, // ring
  { x: 72, top: 26 }, // little finger
] as const;
const KNUCKLE_Y = 66; // where a finger meets the palm
const FINGER_W = 14;

type FingerState = "up" | "taken" | "down";

/**
 * One finger, upright from the knuckle line (`top` is its tip), or curled short against the palm when
 * down. A taken finger keeps its upright shape but pale, dashed and crossed out, as the dots picture
 * crosses out the taken dots, so the fingers still up are the ones to count.
 */
function Finger({ state, x, top, h, tilt }: { state: FingerState; x: number; top: number; h?: number; tilt?: string }) {
  const y = state === "down" ? KNUCKLE_Y - 14 : top;
  const height = h !== undefined && state !== "down" ? h : KNUCKLE_Y + 6 - y;
  const taken = state === "taken";
  return (
    <g data-finger={state} transform={state === "down" ? undefined : tilt} opacity={taken ? 0.75 : 1}>
      <rect
        x={x}
        y={y}
        width={FINGER_W}
        height={height}
        rx={7}
        fill={state === "up" ? PALETTE.golden : PALETTE.lemon}
        stroke={INK}
        strokeWidth={3}
        strokeDasharray={taken ? "5 4" : undefined}
      />
      {taken && <path d={`M${x - 4} ${y + 4}L${x + FINGER_W + 4} ${y + height - 10}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

/**
 * One cartoon hand in a 100 × 130 box: `up` fingers raised (counted index first, the thumb fifth) and,
 * of those, the last `taken` crossed out (taken away). Every other finger is curled down.
 */
function Hand({ up, taken = 0, testId, height }: { up: number; taken?: number; testId: string; height: number }) {
  const state = (i: number): FingerState => (i >= up ? "down" : i >= up - taken ? "taken" : "up");
  return (
    <svg data-testid={testId} data-up={up - taken} width={Math.round((height * 100) / 130)} height={height} viewBox="0 0 100 130" aria-hidden="true">
      {FINGERS.map((f, i) => (
        <Finger key={i} state={state(i)} x={f.x} top={f.top} />
      ))}
      {/* the thumb, tilted out from the palm's left side (down: tucked short against it) */}
      <Finger state={state(4)} x={6} top={58} h={40} tilt="rotate(-28 13 98)" />
      <rect x={18} y={KNUCKLE_Y} width={70} height={58} rx={20} fill={PALETTE.golden} stroke={INK} strokeWidth={3} />
    </svg>
  );
}

/** A hand's drawn height in CSS px: full size, and on a short screen (a phone held sideways). */
const HAND_PX = 143;
const HAND_SHORT_PX = 72;

/** "1 finger", "3 fingers". */
function fingers(n: number): string {
  return `${n} ${n === 1 ? "finger" : "fingers"}`;
}

/**
 * Five-Finger Facts (`fact_recall:within_5`) at the concrete tier: the fact on hands. Adding shows a
 * hand for each number with that many fingers up; taking away shows one hand with the first number up
 * and the taken ones crossed out, so the fingers still up are the answer.
 */
function FactHands({ a, op, b, short }: { a: number; op: "+" | "-"; b: number; short: boolean }) {
  // 143 px tall, or 72 on a sideways phone, where the hands stand beside the equation.
  const height = short ? HAND_SHORT_PX : HAND_PX;
  const label = op === "+" ? `A hand with ${fingers(a)} up, and a hand with ${fingers(b)} up, to count together` : `A hand with ${fingers(a)} up, and ${b} of them crossed out`;
  return (
    <div data-testid="fact-hands" data-level="concrete" role="img" aria-label={label} style={{ display: "flex", alignItems: "center", gap: short ? 6 : 12 }}>
      {op === "+" ? (
        <>
          <Hand up={a} testId="hand-a" height={height} />
          <span aria-hidden="true" style={{ ...PLATE, fontSize: short ? 28 : 40, fontWeight: 900, color: INK, padding: "0 10px" }}>
            +
          </span>
          <Hand up={b} testId="hand-b" height={height} />
        </>
      ) : (
        <Hand up={a} taken={b} testId="hand-a" height={height} />
      )}
    </div>
  );
}

export default function FactRecall({ activity, onAnswer, cpaLevel }: FactRecallProps) {
  const spec = asFactRecall(activity);
  const level = cpaLevel ?? spec.cpa;
  /** Five-Finger Facts draws the concrete fact on hands; Quick Facts on coconuts. */
  const onHands = spec.variant === "within_5" && level === "concrete";
  const [a, op, b] = spec.fact;
  const [input, setInput] = useState("");

  const handleDigit = useCallback((digit: number) => {
    setInput((prev) => {
      // Cap at 2 digits (K-2 math never exceeds 20).
      if (prev.length >= 2) return prev;
      return prev + digit.toString();
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setInput((prev) => prev.slice(0, -1));
  }, []);

  const handleDone = useCallback(() => {
    const value = input === "" ? -1 : parseInt(input, 10);
    onAnswer({ kind: "count", value } satisfies Answer);
  }, [onAnswer, input]);

  const opSymbol = op === "+" ? "+" : "−";
  /**
   * A phone held sideways leaves the board 320 to 335 px of height, and the floating Map and sound
   * buttons reach 58 px into it. There the fact starts below them, the picture stands beside the
   * equation in one row, and Back and Done stand beside the keys, so every key, Back and Done stay on
   * screen and free to tap (the keys keep their 56 px). Elsewhere each part sits below the last.
   */
  const short = useShortScreen();
  /**
   * A fit box lower than the tall layout needs (a phone held upright, above all with Newton's note in a row
   * over the board) gets the small sizes, in the same column order: smaller picture and equation, 56 px
   * keys and tight gaps (fix-verify, 2026-11-05: at 360 x 560 with the note, Back and Done sat 154 px below
   * the screen). The heights are the tall layout's, measured at 1180 x 820.
   */
  const fit = useFitBoxSize();
  const tallNeeds = onHands ? FACT_TALL_HANDS_PX : level === "abstract" ? FACT_TALL_BARE_PX : FACT_TALL_PICTURE_PX;
  const small = short || (fit !== null && fit.height < tallNeeds);

  return (
    <div
      data-testid="fact-recall"
      data-short={short || undefined}
      data-small={small || undefined}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: small ? 8 : 28, paddingTop: short ? SHORT_TOP_PX : 0 }}
    >
      <div
        data-testid="fact-top"
        style={{ display: "flex", flexDirection: short ? "row" : "column", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: short ? 16 : small ? 8 : 28 }}
      >
        {onHands ? <FactHands a={a} op={op} b={b} short={small} /> : level !== "abstract" && <FactPicture a={a} op={op} b={b} level={level} short={small} />}

        {/* Equation display */}
        <div
          data-testid="equation"
          style={{
            ...PLATE,
            fontSize: small ? 36 : 48,
            fontWeight: 900,
            color: INK,
            textAlign: "center",
            letterSpacing: small ? 2 : 4,
            padding: small ? "0 10px" : "2px 14px",
          }}
        >
          {a} {opSymbol} {b} ={" "}
          <span
            data-testid="answer-display"
            style={{
              display: "inline-block",
              minWidth: small ? 56 : 72,
              padding: small ? "2px 10px" : "4px 12px",
              borderRadius: 12,
              border: `4px ${input ? "solid" : "dashed"} ${INK}`,
              background: input ? PALETTE.lemon : "#FFFFFF",
            }}
          >
            {input || "?"}
          </span>
        </div>
      </div>

      {/* Over the guide's buttons (z-30), under its bubbles (z-38): on a sideways phone the frog or Newton may
          overlap the bottom-left key, which must still take the tap (player/GuideCorner.tsx; fix-verify, 2026-11-05). */}
      <div data-testid="fact-keys" className="relative z-[35]" style={{ display: "flex", flexDirection: short ? "row" : "column", alignItems: "center", gap: short ? 8 : small ? 8 : 28 }}>
      {/* Number pad */}
      <fieldset
        aria-label="Number pad"
        style={{
          margin: 0,
          padding: 0,
          border: 0,
          minWidth: 0,
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: small ? 8 : PAD_GAP_TALL,
          maxWidth: 360,
        }}
      >
        {PAD_KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            data-testid={`pad-${digit}`}
            aria-label={`${digit}`}
            onClick={() => handleDigit(digit)}
            className="jg-key shadow-[0_4px_0_var(--color-jg-ink)]" // the lip as a class, so the house focus ring's shadow wins
            style={{
              width: small ? KEY_SHORT_PX : 60,
              height: small ? KEY_SHORT_PX : 60,
              fontSize: 28,
              fontWeight: 800,
              borderRadius: 16,
              border: `3px solid ${INK}`,
              background: "#FFF8E7",
              color: INK,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {digit}
          </button>
        ))}
      </fieldset>

      {/* Action buttons */}
      <div
        data-testid="fact-actions"
        style={{ display: "flex", flexDirection: short ? "column" : "row", alignItems: short ? "stretch" : undefined, gap: small ? 8 : 16, flexWrap: "wrap", justifyContent: "center" }}
      >
        <button
          type="button"
          data-testid="fact-backspace"
          aria-label="Delete last digit"
          onClick={handleBackspace}
          className="jg-key shadow-[0_4px_0_var(--color-jg-ink)]" // the lip, and the house focus ring
          style={{
            minWidth: short ? 56 : 80,
            minHeight: 56,
            padding: short ? "8px 12px" : small ? "8px 20px" : "12px 20px",
            fontSize: short ? 26 : 22,
            fontWeight: 800,
            borderRadius: 16,
            border: `3px solid ${INK}`,
            background: PALETTE.peach,
            color: INK,
            cursor: "pointer",
          }}
        >
          {/* On a short screen the backspace glyph alone, as the sentence pad's, so Back and Done fit beside the
              keys next to a docked note (fix-verify, 2026-11-05); the accessible name says what it does. */}
          {short ? <span aria-hidden="true">⌫</span> : "← Back"}
        </button>
        <button
          type="button"
          data-testid="fact-done"
          aria-label={`Done, submitting ${input || "nothing"}`}
          onClick={handleDone}
          className="jg-key shadow-[0_4px_0_var(--color-jg-ink)]" // the lip, and the house focus ring
          style={{
            minWidth: short ? 88 : 100,
            minHeight: 56,
            padding: short ? "8px 14px" : small ? "8px 28px" : "12px 28px",
            fontSize: 22,
            fontWeight: 800,
            borderRadius: 16,
            border: `3px solid ${INK}`,
            background: PALETTE.golden,
            color: INK,
            cursor: "pointer",
          }}
        >
          Done
        </button>
      </div>
      </div>
    </div>
  );
}
