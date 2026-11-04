import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { lineMax } from "../numberLineLayout";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type NumberLine = ActivityOf<"number_line_jump">;

/**
 * "start + d = ?" forward, "start - d = ?" back. The pad takes as many digits as the line's last
 * number has (`lineMax`), so any landing the board has can be typed: Vine Climb by Tens' line runs to
 * 100 on every item, so its pad takes three digits whether the answer is 30 or 100.
 *
 * Vine Climb by Tens says its own strategy: the generic rule would count on 40 ones for "0 + 40 = ?",
 * which is right arithmetic but not the skill, so the tens are counted instead. The catalogue's
 * abstract form is the count itself ("10, 20, ?"); the pad's sentences are equations (one box, an
 * equals sign, both sides checked), so the strategy rung says the count by tens over "20 + 30 = ?".
 */
export function numberLineSentence(a: NumberLine): AbstractSentence {
  const forward = a.target >= a.start;
  const distance = Math.abs(a.target - a.start);
  const sentence: AbstractSentence = {
    tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
    maxDigits: String(lineMax(a)).length,
  };
  if (a.variant === "decades") {
    const tens = distance / (a.interval ?? 10);
    sentence.strategy = `Start at ${a.start} and count on by tens, ${tens} ${tens === 1 ? "ten" : "tens"} in all.`;
  }
  return sentence;
}

/** A typed number commits the landing position, as the number-line scene derives it. */
export function numberLineAnswer(_a: NumberLine, value: number): Answer {
  return { kind: "position", value };
}
