/**
 * NumberChoice — "say how many" as a tap: the numerals 1 to `max` as one radio group, laid out like a
 * ten-frame (rows of five), each a tile of at least 56 px. Firefly Count's graded answer is the numeral
 * picked here; the board above it is only a counting aid.
 *
 * Accessibility: real radio inputs in a fieldset with a visible legend, so a screen reader announces
 * "How many fireflies? radio group, 7, 7 of 10" and the arrow keys move the choice inside the group
 * (one Tab stop for the whole group). The input is visually hidden inside its tile, and the tile draws
 * the input's focus ring and its chosen state; the chosen tile changes colour AND shows a check mark and
 * a thicker border, so colour is never the only cue. Choosing never commits: the Done button below it
 * does, so arrowing through the numerals is never an answer.
 *
 * `onChoose` hears every choice and how it was made (contract wave-1b.md E18): `"pointer"` when the
 * tile itself was pressed, `"key"` for anything else (the arrow keys and Space, which a screen reader
 * already reads, and an assistive tool's click). A renderer says the numeral aloud on pointer only.
 */

import { useId, useRef } from "react";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
/** The numerals on a row: five, the ten-frame's row. */
const PER_ROW = 5;
/** A tile's side, above the 56 px target minimum. */
const TILE = 60;
/** An unchosen tile stands on a lip of ink; the chosen one is pressed down (no lip). */
const RESTING_SHADOW = "shadow-[0_4px_0_var(--color-jg-ink)]";
/** The keyboard focus ring: a white outline inside a thick ink ring, readable on wood and on grass. */
const FOCUS_RING =
  "has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white has-[:focus-visible]:shadow-[0_0_0_8px_var(--color-jg-ink)]";

export interface NumberChoiceProps {
  /** The biggest numeral offered (1 to `max`). */
  max: 10 | 20;
  /** The chosen numeral, or null when none is chosen yet. */
  value: number | null;
  onChange: (value: number) => void;
  /** The question, shown and read as the group's name ("How many fireflies?"). */
  legend: string;
  /** No choosing while the board celebrates. */
  disabled?: boolean;
  /** Every new choice and how it was made: the tile pressed (`"pointer"`) or anything else (`"key"`). */
  onChoose?: (n: number, via: "pointer" | "key") => void;
}

export default function NumberChoice({ max, value, onChange, legend, disabled = false, onChoose }: NumberChoiceProps) {
  const name = useId();
  // The tile a pointer is pressing: its change was made by pointer. Any key clears it first, so an arrow
  // or Space change is a key change, and a change with no press before it (an assistive click) is too.
  const pressed = useRef<number | null>(null);
  const choose = (n: number) => {
    const via = pressed.current === n ? "pointer" : "key";
    pressed.current = null;
    onChange(n);
    onChoose?.(n, via);
  };
  return (
    <fieldset data-testid="number-choice" className="m-0 flex min-w-0 flex-col items-center gap-2 border-0 p-0" disabled={disabled}>
      {/* On a sideways phone the guide's ask already says it; the legend stays for screen readers. */}
      <legend className="mb-2 text-center text-xl font-black text-jg-ink short:sr-only">{legend}</legend>
      {/* A sideways phone parts the rows a little more, so the row of Done beside them clears the corner below. */}
      <div className="grid gap-2 short:gap-y-3" style={{ gridTemplateColumns: `repeat(${PER_ROW}, ${TILE}px)` }}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
          const chosen = value === n;
          return (
            <label
              key={n}
              data-testid={`number-choice-${n}`}
              data-chosen={chosen ? "true" : undefined}
              // The resting shadow is a class, not an inline style, so the focus ring's shadow can win.
              className={`relative flex cursor-pointer items-center justify-center rounded-2xl text-3xl font-black text-jg-ink ${chosen ? "" : RESTING_SHADOW} ${FOCUS_RING}`}
              style={{
                width: TILE,
                height: TILE,
                border: `${chosen ? 5 : 3}px solid ${INK}`,
                background: chosen ? PALETTE.golden : "#FFF8E7",
                transform: chosen ? "translateY(3px)" : undefined,
              }}
              onPointerDown={() => {
                pressed.current = n;
              }}
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={chosen}
                onChange={() => choose(n)}
                onKeyDown={() => {
                  pressed.current = null;
                }}
                className="sr-only"
              />
              {n}
              {chosen && (
                <span aria-hidden="true" className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm" style={{ border: `2px solid ${INK}` }}>
                  ✓
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
