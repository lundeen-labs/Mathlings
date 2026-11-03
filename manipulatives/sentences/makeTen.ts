import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type MakeTen = ActivityOf<"make_ten">;

/** "addend + ? = 10". */
export function makeTenSentence(a: MakeTen): AbstractSentence {
  return { tokens: [num(a.addend), op("+"), UNKNOWN, op("="), num(10)], maxDigits: 2 };
}

/** A typed number commits the count of counters added, as the make-ten scene derives it. */
export function makeTenAnswer(_a: MakeTen, value: number): Answer {
  return { kind: "count", value };
}

/** The number that belongs in the box. */
export function makeTenKey(a: MakeTen): number {
  return 10 - a.addend;
}
