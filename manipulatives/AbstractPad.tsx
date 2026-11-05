/**
 * AbstractPad — the ABSTRACT CPA tier shared by the five spatial activities. The
 * child sees only the number sentence (for example `6 + ☐ = 10`), drawn big, and
 * types the missing number on a large numeral pad; Done commits it.
 *
 * Grading is untouched: the commit goes through {@link answerFromEntry}, which
 * produces exactly the {@link Answer} the activity's concrete scene derives, so
 * `gradeAnswer`, misconception diagnosis and the hint ladder run as they do for
 * the concrete and pictorial tiers.
 *
 * Pad style follows FactRecall's: keys of at least 56px (64px here), tap-only, no
 * text input (so a tablet never raises its on-screen keyboard). Every key is a real
 * button, so Tab + Enter works; with focus on the pad a hardware keyboard may also
 * type digits, Backspace and Delete. Entry is up to two digits, with Back (delete one) and Clear (delete
 * all). Done stays disabled until a digit is entered.
 *
 * Hint highlight: when a hint carries any highlight, the unknown box gets the same
 * orange-and-dashed hint ring the Stage draws on slots. The ring is aria-hidden
 * (the hint panel's text announces the hint) and pulses only when motion is allowed.
 *
 * Compact layouts (fix-verify, 2026-11-05: on a sideways phone the 0, Clear, backspace and Done keys sat
 * below the screen, so no abstract item could be answered): on a short screen, or a fit box lower than the
 * tall pad needs ({@link PAD_TALL_PX}: a 1024 x 600 tablet, a phone held upright), the sentence is smaller
 * and the keys 56 px. Where the box is wide enough ({@link PAD_WIDE_PX}) the ten digits stand in two rows
 * of five with Clear, backspace and Done in a column beside them, as Quick Facts does; in a narrower box
 * (a phone held upright) the keys stand four to a row, Clear and backspace after 9 and 0, with Done below.
 * On a short screen the pad also starts below the floating Map and sound buttons.
 */

import { useCallback, useMemo, useState } from "react";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import { PALETTE } from "../game/palette";
import { useShortScreen } from "../game/viewport";
import { useFitBoxSize } from "../game/boardFit";
import { abstractSentence, answerFromEntry, spokenSentence } from "./abstractSentence";

const INK = PALETTE.ink;
/** A key's face: cream, like the carved bark numbers of Newton's math station. */
const KEY_FACE = "#FFF8E7";
const PAD_ROWS: readonly (readonly number[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
const KEY = 64; // px — above the 56px pad minimum and the 44px target minimum
/** A key's side in the compact layout: the smallest a child's press target may be. */
const KEY_COMPACT = 56;
/** The digits in the compact layout: two rows of five. */
const COMPACT_DIGITS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
/** The height the tall layout needs (sentence, four rows of keys, Done); a lower fit box gets a compact one. */
export const PAD_TALL_PX = 520;
/** The width the wide compact layout needs (five keys, Clear, backspace and Done beside them: 444 px). */
export const PAD_WIDE_PX = 450;
/** The narrow compact layout: four 56 px keys to a row. */
const NARROW_COLUMNS = 4;
/** The narrow compact layout's keys, in order: the digits, then Clear and backspace in the last row. */
const NARROW_DIGITS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
/** On a short screen, the room left above the sentence for the floating Map and sound buttons (as Quick Facts). */
const SHORT_TOP_PX = 60;

const keyStyle: React.CSSProperties = {
  width: KEY,
  height: KEY,
  fontSize: 30,
  fontWeight: 900,
  borderRadius: 16,
  border: `3px solid ${INK}`,
  background: KEY_FACE,
  boxShadow: `0 4px 0 ${INK}`,
  color: INK,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
};

export type AbstractPadProps = Pick<
  RendererProps,
  "activity" | "onAnswer" | "reducedMotion" | "calmMode" | "celebrating" | "hintHighlight"
>;

export default function AbstractPad({
  activity,
  onAnswer,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  hintHighlight,
}: AbstractPadProps) {
  const sentence = useMemo(() => abstractSentence(activity), [activity]);
  const [entry, setEntry] = useState("");
  const motion = !reducedMotion && !calmMode;
  const short = useShortScreen();
  const fit = useFitBoxSize();
  const compact = short || (fit !== null && fit.height < PAD_TALL_PX);
  const wide = compact && (fit === null || fit.width >= PAD_WIDE_PX); // the keys beside each other, else four to a row
  const key = compact ? KEY_COMPACT : KEY;
  const keyFace: React.CSSProperties = compact ? { ...keyStyle, width: KEY_COMPACT, height: KEY_COMPACT, fontSize: 28 } : keyStyle;

  const typeDigit = useCallback(
    (digit: number) => {
      setEntry((prev) => {
        // A lone leading zero is replaced, so "0" then "7" reads 7, not "07".
        const base = prev === "0" ? "" : prev;
        return base.length >= sentence.maxDigits ? prev : base + String(digit);
      });
    },
    [sentence.maxDigits],
  );
  const back = useCallback(() => setEntry((prev) => prev.slice(0, -1)), []);
  const clear = useCallback(() => setEntry(""), []);
  const commit = useCallback(() => {
    if (entry === "" || celebrating) return;
    onAnswer(answerFromEntry(activity, Number.parseInt(entry, 10)));
  }, [activity, entry, celebrating, onAnswer]);

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (celebrating) return;
    if (/^[0-9]$/.test(ev.key)) {
      ev.preventDefault();
      typeDigit(Number(ev.key));
    } else if (ev.key === "Backspace") {
      ev.preventDefault();
      back();
    } else if (ev.key === "Delete") {
      ev.preventDefault();
      clear();
    }
  };

  const digitKey = (digit: number) => (
    <button
      key={digit}
      type="button"
      data-testid={`abstract-key-${digit}`}
      aria-label={String(digit)}
      disabled={celebrating}
      onKeyDown={onKeyDown}
      onClick={() => typeDigit(digit)}
      style={keyFace}
    >
      {digit}
    </button>
  );
  const clearKey = (
    <button
      type="button"
      data-testid="abstract-clear"
      aria-label="Clear the number"
      disabled={celebrating}
      onKeyDown={onKeyDown}
      onClick={clear}
      style={{ ...keyFace, fontSize: compact ? 15 : 17 }}
    >
      Clear
    </button>
  );
  const backKey = (
    <button
      type="button"
      data-testid="abstract-back"
      aria-label="Delete the last digit"
      disabled={celebrating}
      onKeyDown={onKeyDown}
      onClick={back}
      style={{ ...keyFace, fontSize: 26 }}
    >
      <span aria-hidden="true">⌫</span>
    </button>
  );

  return (
    <div
      data-testid="abstract-pad"
      data-activity-type={activity.type}
      data-compact={compact ? (wide ? "wide" : "narrow") : undefined}
      className="flex flex-col items-center"
      style={{ gap: compact ? 8 : 24, paddingTop: short ? SHORT_TOP_PX : 0 }}
    >
      <p className="sr-only" data-testid="abstract-spoken">
        {spokenSentence(sentence)}
      </p>
      {/* On a paper plate, so the sentence reads the same over any painting behind the play screen (the two
          places with no painting of their own play over the journey map's dark bush; wave review, 2026-11-04). */}
      <div
        data-testid="abstract-sentence"
        aria-hidden="true"
        className="flex flex-wrap items-center justify-center gap-3"
        style={{ fontSize: compact ? 36 : 56, fontWeight: 900, color: INK, lineHeight: 1.1, background: "#FFFFFF", border: `3px solid ${INK}`, borderRadius: 18, padding: compact ? "2px 12px" : "4px 16px" }}
      >
        {sentence.tokens.map((t, i) =>
          t.kind === "unknown" ? (
            <span key={i} style={{ position: "relative", display: "inline-flex" }}>
              <span
                data-testid="abstract-unknown"
                data-highlight={hintHighlight !== undefined ? "true" : undefined}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: compact ? 72 : 96,
                  height: compact ? 56 : 84,
                  padding: "0 10px",
                  borderRadius: 14,
                  border: `4px ${entry === "" ? "dashed" : "solid"} ${INK}`,
                  background: entry === "" ? "#FFFFFF" : PALETTE.lemon,
                  color: INK,
                }}
              >
                {entry === "" ? "?" : entry}
              </span>
              {hintHighlight !== undefined && (
                <span
                  aria-hidden="true"
                  data-testid="hint-ring"
                  data-pulse={motion ? "true" : "false"}
                  className={motion ? "hint-ring-pulse" : undefined}
                  style={{
                    position: "absolute",
                    inset: -12,
                    borderRadius: 20,
                    border: `6px solid ${PALETTE.orange}`,
                    outline: `2px dashed ${INK}`,
                    outlineOffset: -11,
                    pointerEvents: "none",
                  }}
                />
              )}
            </span>
          ) : (
            <span key={i}>{t.kind === "number" ? t.value : t.symbol === "-" ? "−" : t.symbol}</span>
          ),
        )}
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="abstract-live">
        {entry === "" ? "" : `Your number: ${entry}`}
      </div>

      {/* Over the guide's buttons (z-30), under its bubbles (z-38): on a sideways phone the frog or Newton may
          overlap a corner key, which must still take the tap (player/GuideCorner.tsx). */}
      {compact && !wide ? (
        <div data-testid="abstract-keys" className="relative z-[35] flex flex-col items-center" style={{ gap: 8 }}>
          <fieldset aria-label="Number pad" style={{ margin: 0, padding: 0, border: 0, minWidth: 0, display: "grid", gridTemplateColumns: `repeat(${NARROW_COLUMNS}, ${key}px)`, gap: 8 }}>
            {NARROW_DIGITS.map((digit) => digitKey(digit))}
            {clearKey}
            {backKey}
          </fieldset>
          <div data-testid="abstract-actions" style={{ width: NARROW_COLUMNS * key + (NARROW_COLUMNS - 1) * 8 }}>
            <DoneButton testId="abstract-done" onClick={commit} disabled={celebrating || entry === ""} compact />
          </div>
        </div>
      ) : compact ? (
        <div data-testid="abstract-keys" className="relative z-[35] flex items-center" style={{ gap: 12 }}>
          <fieldset aria-label="Number pad" style={{ margin: 0, padding: 0, border: 0, minWidth: 0, display: "grid", gridTemplateColumns: `repeat(5, ${key}px)`, gap: 8 }}>
            {COMPACT_DIGITS.map((digit) => digitKey(digit))}
          </fieldset>
          <div data-testid="abstract-actions" className="flex flex-col" style={{ gap: 8, width: key * 2 + 8 }}>
            <div className="flex" style={{ gap: 8 }}>
              {clearKey}
              {backKey}
            </div>
            <DoneButton testId="abstract-done" onClick={commit} disabled={celebrating || entry === ""} compact />
          </div>
        </div>
      ) : (
        <div data-testid="abstract-keys" className="relative z-[35] flex flex-col items-center" style={{ gap: 24 }}>
          <fieldset
            aria-label="Number pad"
            style={{
              margin: 0,
              padding: 0,
              border: 0,
              minWidth: 0,
              display: "grid",
              gridTemplateColumns: `repeat(3, ${key}px)`,
              gap: 12,
            }}
          >
            {PAD_ROWS.flat().map((digit) => digitKey(digit))}
            {clearKey}
            {digitKey(0)}
            {backKey}
          </fieldset>

          <DoneButton testId="abstract-done" onClick={commit} disabled={celebrating || entry === ""} />
        </div>
      )}
    </div>
  );
}
