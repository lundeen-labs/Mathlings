import type { ActivityOf, Expr } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import { answerKey, slotValue, type Answer } from "../kernel";

type Balance = ActivityOf<"balance_equation">;

/**
 * Every tag `diagnoseBalance` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). On the
 * default kind `equality.operator-on-equals` is never produced (one side is a number and the other
 * its expression, so the expression's sum is the key); it stays declared, with its `UNPRODUCED`
 * ratchet entry, until it is dropped from both together. Swap Sides and Mystery Stone name the same
 * reading of an operand box `equality.total-in-box`, whose copy fits their boards.
 */
export const PRODUCIBLE_BALANCE: Record<KindKeyOf<"balance_equation">, readonly string[]> = {
  "balance_equation:default": ["equality.operator-on-equals", "equality.off-by-one"],
  "balance_equation:turnaround": ["properties.turnaround-unknown", "equality.total-in-box", "equality.off-by-one"],
  "balance_equation:any_slot": ["equality.wrong-operation", "equality.total-in-box", "equality.off-by-one"],
};

/** Balance family: a wrong count for the missing side, or for the unknown operand of it. */
export function diagnoseBalance(activity: Balance, answer: Answer): string | undefined {
  if (answer.kind !== "count") return undefined;
  if (activity.variant === "turnaround") return diagnoseTurnaround(activity, answer.value);
  if (activity.variant === "any_slot") return diagnoseAnySlot(activity, answer.value);
  const { value } = answer;
  const correct = answerKey(activity);
  // The "full visible side" is whichever side is an Expr (the operator
  // expression). Computing its arithmetic sum instead of supplying the
  // relational term is the "= means the answer goes here" misconception.
  const exprSide = typeof activity.left === "number" ? "right" : "left";
  const fullSide = slotValue(activity, exprSide);
  if (value === fullSide) return "equality.operator-on-equals";
  if (Math.abs(value - correct) === 1) return "equality.off-by-one";
  return undefined;
}

/** The operand of an expression that is not in the box ("3 + ? = 8": 3). */
function knownOperand(side: Exclude<Expr, number>, unknown: "left" | "right"): number {
  return unknown === "left" ? side.right : side.left;
}

/**
 * Swap Sides ("3 + 5 = 5 + ?", the box 3). The number already beside the box (5, which is also the
 * number in the same place on the other side) means the swap was not seen; the sum (8), what a whole
 * side makes, in the box is the "= means the answer goes here" reading; then the count slip.
 */
function diagnoseTurnaround(activity: Balance, value: number): string | undefined {
  const side = activity[activity.missing];
  if (typeof side === "number" || activity.unknown === undefined) return undefined; // validateContent refuses both
  if (value === knownOperand(side, activity.unknown)) return "properties.turnaround-unknown";
  if (value === slotValue(activity, activity.missing)) return "equality.total-in-box";
  if (Math.abs(value - answerKey(activity)) === 1) return "equality.off-by-one";
  return undefined;
}

/**
 * Mystery Stone (an operand in the box, with + or −). The other operation on the two numbers shown
 * first ("3 + ? = 8" answered 11; "8 − ? = 5" answered 13; "? − 3 = 5" answered 2), then what a whole
 * side makes (the other side's total) copied into the box (the "= means the answer goes here" reading,
 * `equality.total-in-box`), then the count slip.
 */
function diagnoseAnySlot(activity: Balance, value: number): string | undefined {
  const side = activity[activity.missing];
  if (typeof side === "number" || activity.unknown === undefined) return undefined; // validateContent refuses both
  const other = slotValue(activity, activity.missing === "left" ? "right" : "left");
  const known = knownOperand(side, activity.unknown);
  // The box is found by one operation on the two numbers shown; the wrong operation is the other one.
  const wrongOperation =
    side.op === "+"
      ? other + known // the box was the total less the known part
      : activity.unknown === "right"
        ? side.left + other // "8 − ? = 5": the box was 8 less 5
        : Math.abs(other - known); // "? − 3 = 5": the box was 5 and 3 more
  if (value === wrongOperation) return "equality.wrong-operation";
  if (value === other) return "equality.total-in-box";
  if (Math.abs(value - answerKey(activity)) === 1) return "equality.off-by-one";
  return undefined;
}
