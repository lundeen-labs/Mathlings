/**
 * The answer key of every activity kind, in one place (one definition per quantity): the grader
 * (`player/kernel.ts`), the diagnoser (`player/diagnose.ts`), the hints, the praise and the
 * abstract number sentence all read the expected number from here, so they can never disagree.
 * Pure: no imports beyond the types, no state.
 */

import type { Activity, Expr } from "./types"; // activity and expression types

type Of<T extends Activity["type"]> = Extract<Activity, { type: T }>; // narrow the union to one type

/** The value of a side of an equation: a number, or `left op right`. */
export function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right; // a literal, or one sum or difference
}

/** The whole the two parts of a make-ten item make: 10 for Make Ten, `whole` for Coconut Spill and Under the Leaf. */
export function wholeOf(activity: Of<"make_ten">): number {
  return activity.whole ?? 10; // the original kind always makes ten
}

/** The missing part of a make-ten item: what the child adds to the known part to make the whole. */
export function missingPart(activity: Of<"make_ten">): number {
  return wholeOf(activity) - activity.addend; // whole minus the part already shown
}

/** The three numbers of a fact, `a op b = c`, as a tuple in that order. */
export function factNumbers(activity: Of<"fact_recall">): [number, number, number] {
  const [a, op, b] = activity.fact; // the two operands and the sign
  return [a, b, op === "+" ? a + b : a - b]; // the result follows the sign
}

/** Which of `a`, `b`, `c` the child supplies (the result when the item names none). */
export function factBlank(activity: Of<"fact_recall">): 0 | 1 | 2 {
  return activity.blank ?? 2; // 2 = the result, the original Quick Facts
}

/** The number the child must supply for a fact item. */
export function factAnswer(activity: Of<"fact_recall">): number {
  return factNumbers(activity)[factBlank(activity)]; // the blank's number
}

/** The number the child must supply for a seesaw item: the missing side, or one number inside it. */
export function balanceAnswer(activity: Of<"balance_equation">): number {
  const side = activity[activity.missing]; // the side with the unknown
  if (activity.term === undefined || typeof side === "number") return evalExpr(side); // the whole side is unknown
  return activity.term === "left" ? side.left : side.right; // one number of the side's sum is unknown
}

/**
 * The number already sitting on the hidden side of a seesaw item when it opens: the known number of
 * that side's sum when the unknown is one number inside it (`term`), else 0 (the whole side is empty).
 * Swap Sides `a + b = b + ?` opens with b stones on the right pan; Mystery Stone `? + 3 = 8` with 3.
 * Input: a seesaw item. Returns a count of stones. Pure.
 */
export function balanceKnownTerm(activity: Of<"balance_equation">): number {
  const side = activity[activity.missing]; // the side with the unknown
  if (activity.term === undefined || typeof side === "number") return 0; // the whole side is unknown: its pan starts empty
  return activity.term === "left" ? side.right : side.left; // the other number of the side's sum is already there
}

/** The number on the side of a seesaw item the child does not fill (what the unknown side must equal). */
export function balanceOtherSide(activity: Of<"balance_equation">): number {
  return evalExpr(activity.missing === "left" ? activity.right : activity.left); // the full, visible side
}

/** How many pieces a ten-frame item already has on the frame when it opens (0 when it starts empty). */
export function framePrefill(activity: Of<"ten_frame_build">): number {
  return activity.start ?? 0; // Hop On, Hop Off and One More Banana open with pieces on the frame
}

/**
 * How the count on a ten-frame changes from the opening board to the answer: positive when pieces
 * are added (Hop On the Log, one more), negative when pieces are taken off (Hop Off the Log, one less).
 */
export function frameChange(activity: Of<"ten_frame_build">): number {
  return activity.target - framePrefill(activity); // the answer minus what was already there
}

/**
 * The tens and ones a base-ten item's number is built from when every ten is tied (34 is 3 tens
 * and 4 ones): the answer the build board's Done reads and the one Bamboo Bundler requires (fewer
 * than ten loose ones). Input: a base-ten item. Returns `{ tens, ones }`.
 */
export function composeParts(activity: Of<"base_ten_compose">): { tens: number; ones: number } {
  return { tens: Math.floor(activity.value / 10), ones: activity.value % 10 }; // the tens digit and the ones digit
}

/**
 * The side a compare item's right answer names: "a" when the first side has more, "b" when the
 * second has more, "equal" when they are the same. Bigger Bunch, Number Showdown and Count and
 * Compare all read their answer here (`a` and `b` are the two amounts in every compare variant).
 * Input: a compare item. Returns the choice the grader accepts. Pure.
 */
export function compareAnswer(activity: Of<"compare_quantity">): "a" | "b" | "equal" {
  if (activity.a > activity.b) return "a"; // the first side has more
  if (activity.a < activity.b) return "b"; // the second side has more
  return "equal"; // the two amounts are the same
}
