import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type NumberLine = ActivityOf<"number_line_jump">;

/**
 * "start + d = ?" forward, "start - d = ?" back. The pad takes as many digits as the line's last
 * number has (the line runs 0 to max(10, start, target)), so Vine Climb by Tens' "0 + 100 = ?" fits.
 *
 * Vine Climb by Tens says its own strategy: the generic rule would count on 40 ones for "0 + 40 = ?",
 * which is right arithmetic but not the skill, so the tens are counted instead.
 */
export function numberLineSentence(a: NumberLine): AbstractSentence {
  const forward = a.target >= a.start;
  const distance = Math.abs(a.target - a.start);
  const sentence: AbstractSentence = {
    tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
    maxDigits: String(Math.max(10, a.start, a.target)).length,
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
