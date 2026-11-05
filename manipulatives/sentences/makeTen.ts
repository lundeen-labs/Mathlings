import type { ActivityOf } from "../../core/types";
import { numberKey, type Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type MakeTen = ActivityOf<"make_ten">;

/**
 * Make Ten: "addend + ? = 10". Under the Leaf: "whole = addend + ?" ("8 = 5 + ?", the whole first as
 * in a number bond), whose generic strategy counts on from the part in sight to the whole. A spill is
 * never played on the pad (`tiersFor` stops it at pictorial: the pad holds one unknown, a split has
 * two); its sentence is "whole = ? + rest", the box being the left shell of the key's way, so the box
 * and the key still agree.
 */
export function makeTenSentence(a: MakeTen): AbstractSentence {
  const whole = a.whole ?? 10;
  if (a.variant === "hidden") return { tokens: [num(whole), op("="), num(a.addend), op("+"), UNKNOWN], maxDigits: 2 };
  if (a.variant === "spill") return { tokens: [num(whole), op("="), UNKNOWN, op("+"), num(whole - numberKey(a))], maxDigits: 2 };
  return { tokens: [num(a.addend), op("+"), UNKNOWN, op("="), num(10)], maxDigits: 2 };
}

/**
 * A typed number commits the count of counters added, as the make-ten scene derives it; for a spill it
 * is the left shell, the right shell holding the rest of the whole.
 */
export function makeTenAnswer(a: MakeTen, value: number): Answer {
  if (a.variant === "spill") return { kind: "partition", parts: [value, (a.whole ?? 10) - value] };
  return { kind: "count", value };
}
