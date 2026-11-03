import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type NumberLine = ActivityOf<"number_line_jump">;

/** "start + d = ?" forward, "start - d = ?" back. */
export function numberLineSentence(a: NumberLine): AbstractSentence {
  const forward = a.target >= a.start;
  const distance = Math.abs(a.target - a.start);
  return {
    tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
    maxDigits: 2,
  };
}

/** A typed number commits the landing position, as the number-line scene derives it. */
export function numberLineAnswer(_a: NumberLine, value: number): Answer {
  return { kind: "position", value };
}

/** The number that belongs in the box. */
export function numberLineKey(a: NumberLine): number {
  return a.target;
}
