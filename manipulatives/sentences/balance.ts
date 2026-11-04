import type { ActivityOf, Expr } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence, type SentenceToken } from "./shared";

type Balance = ActivityOf<"balance_equation">;

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

/** The missing side: the box alone, or its expression with the unknown operand as the box ("5 + ?"). */
function missingTokens(a: Balance): SentenceToken[] {
  const side = a[a.missing];
  if (a.unknown === undefined || typeof side === "number") return [UNKNOWN];
  return a.unknown === "left" ? [UNKNOWN, op(side.op), num(side.right)] : [num(side.left), op(side.op), UNKNOWN];
}

/**
 * The counting strategy for the shapes the generic rule in `abstractSentence.ts` does not fit (it
 * names a count only when the box is a whole side, or the second number of "a ± ? = c"):
 *   Swap Sides "3 + 5 = 5 + ?"   the same two numbers, in a new order (counting 3 + 5 would land on 8);
 *   "? + 3 = 8"                  start at 3 and count on until you reach 8 (the parts can swap);
 *   "? − 3 = 5"                  start at 5 and count on 3 (put back what was taken away).
 * Every other shape keeps the generic rule. Each count named here counts to the box.
 */
function strategyFor(a: Balance): string | undefined {
  const side = a[a.missing];
  if (a.unknown === undefined || typeof side === "number") return undefined;
  if (a.variant === "turnaround") return "Both sides have the same two numbers, in a new order.";
  if (a.unknown !== "left") return undefined;
  const total = a.missing === "left" ? a.right : a.left;
  if (typeof total !== "number") return undefined;
  return side.op === "+" ? `Start at ${side.right} and count on until you reach ${total}.` : `Start at ${total} and count on ${side.right}.`;
}

/** Both sides, with the box where the unknown is: the whole missing side, or one operand of it. */
export function balanceSentence(a: Balance): AbstractSentence {
  const left = a.missing === "left" ? missingTokens(a) : exprTokens(a.left);
  const right = a.missing === "right" ? missingTokens(a) : exprTokens(a.right);
  const strategy = strategyFor(a);
  return { tokens: [...left, op("="), ...right], maxDigits: 2, ...(strategy === undefined ? {} : { strategy }) };
}

/** A typed number commits the count on the missing pan, as the balance scene derives it. */
export function balanceAnswer(_a: Balance, value: number): Answer {
  return { kind: "count", value };
}
