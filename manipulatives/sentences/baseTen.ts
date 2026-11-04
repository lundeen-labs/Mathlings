import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { asBaseTen } from "../baseTenLayout";
import { num, op, UNKNOWN, type AbstractSentence, type SentenceToken } from "./shared";

type BaseTen = ActivityOf<"base_ten_compose">;

/**
 * The most digits the pad takes: those of the number to build (the ask says it, so the pad's size
 * gives nothing away), and never fewer than two, so a slip of one more digit can still be typed.
 */
function maxDigitsFor(a: BaseTen): number {
  return Math.max(2, String(asBaseTen(a).value).length);
}

/**
 * "tens×10 + ones = ?" ("30 + 4 = ?"). Bamboo Bundler writes one 10 for each bundle and then the loose
 * ones ("10 + 10 + 3 = ?", "10 + 0 = ?"), so the sentence still shows the bundles the child ties, and
 * says its own strategy (count the bundles by tens, then the ones), since the generic rule has no count
 * for a sum of three or more numbers.
 */
export function baseTenSentence(a: BaseTen): AbstractSentence {
  const tens = Math.floor(a.value / 10);
  const ones = a.value % 10;
  if (a.variant === "bundle") {
    const tokens: SentenceToken[] = [];
    for (let i = 0; i < tens; i++) tokens.push(num(10), op("+"));
    tokens.push(num(ones), op("="), UNKNOWN);
    return { tokens, maxDigits: maxDigitsFor(a), strategy: "Count on by tens for the tens, then count on the ones." };
  }
  return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: maxDigitsFor(a) };
}

/** A typed number commits ⌊n/10⌋ tens and n mod 10 ones, as the base-ten scene derives it. */
export function baseTenAnswer(_a: BaseTen, value: number): Answer {
  return { kind: "compose", tens: Math.floor(value / 10), ones: value % 10 };
}
