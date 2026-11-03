import type { ActivityOf, Expr } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence, type SentenceToken } from "./shared";

type Balance = ActivityOf<"balance_equation">;

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** Both sides, with the missing side written as the box. */
export function balanceSentence(a: Balance): AbstractSentence {
  const left = a.missing === "left" ? [UNKNOWN] : exprTokens(a.left);
  const right = a.missing === "right" ? [UNKNOWN] : exprTokens(a.right);
  return { tokens: [...left, op("="), ...right], maxDigits: 2 };
}

/** A typed number commits the count on the missing pan, as the balance scene derives it. */
export function balanceAnswer(_a: Balance, value: number): Answer {
  return { kind: "count", value };
}

/** The number that belongs in the box. */
export function balanceKey(a: Balance): number {
  return evalExpr(a[a.missing]);
}
