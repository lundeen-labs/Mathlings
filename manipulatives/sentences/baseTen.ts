import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type BaseTen = ActivityOf<"base_ten_compose">;

/** "tens×10 + ones = ?" ("30 + 4 = ?"). */
export function baseTenSentence(a: BaseTen): AbstractSentence {
  const tens = Math.floor(a.value / 10);
  const ones = a.value % 10;
  return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: 2 };
}

/** A typed number commits ⌊n/10⌋ tens and n mod 10 ones, as the base-ten scene derives it. */
export function baseTenAnswer(_a: BaseTen, value: number): Answer {
  return { kind: "compose", tens: Math.floor(value / 10), ones: value % 10 };
}

/** The number that belongs in the box. */
export function baseTenKey(a: BaseTen): number {
  return a.value;
}
