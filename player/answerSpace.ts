/**
 * The grader's property test oracle (invariant 3, `docs/curriculum/architecture.md` §5.1: "accept every
 * correct form; never a dead end"). Two pure functions:
 *   answerSpace(item)       every answer a child could commit to the item, and a few of every other kind
 *   isCorrectByMath(item, a) whether that answer is right, worked out from the item's own arithmetic
 * `isCorrectByMath` never calls `gradeAnswer` or `answerKey`: it substitutes the answer into the item and
 * checks the sum, so `player/kernel.equivalence.test.ts` can hold the grader to it for every item.
 */

import type { Activity, Expr } from "../core/types";
import { lineMax } from "../manipulatives/numberLineLayout"; // where the drawn line ends (imports only core types: no cycle)
import type { Answer } from "./kernel";

/** The value of one side of an equation. */
function value(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/** Every number the item shows or asks about, to size its answer space. */
function numbersOf(activity: Activity): number[] {
  switch (activity.type) {
    case "ten_frame_build":
      return [activity.target, activity.prefill ?? 0];
    case "number_line_jump":
      return [activity.start, activity.target];
    case "make_ten":
      return [activity.whole ?? 10, activity.addend];
    case "base_ten_compose":
      return [activity.value];
    case "balance_equation":
      return [value(activity.left), value(activity.right)];
    case "compare_quantity":
      return [activity.a, activity.b];
    case "fact_recall":
      return [activity.fact[0], activity.fact[2]];
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

const range = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let n = from; n <= to; n += step) out.push(n);
  return out;
};

/**
 * Every answer a child could commit, plus samples of the other answer kinds (a renderer cannot send them,
 * but the grader must still refuse them):
 *   count     0 to twice the item's biggest number, and at least 0 to 20
 *   position  every tick of the line as drawn: 0 to its end (`lineMax`), in steps of its interval
 *   choice    a, b and equal
 *   compose   tens 0..10 by ones 0..19 for a base-ten item, so a non-canonical form such as 2 tens and
 *             14 ones is in it; two samples otherwise
 *   partition every two-part split of the whole for a make-ten item; one sample otherwise
 */
export function answerSpace(activity: Activity): Answer[] {
  const biggest = Math.max(...numbersOf(activity).map((n) => Math.abs(n)));
  const counts = range(0, Math.max(20, 2 * biggest)).map((v): Answer => ({ kind: "count", value: v }));
  const interval = activity.type === "number_line_jump" ? (activity.interval ?? 1) : 1;
  // The end of the line the child sees (Start Here's 0..20, Vine Climb's 0..100), so a landing past the target is swept too.
  const lineEnd = activity.type === "number_line_jump" ? lineMax(activity) : Math.max(10, biggest);
  const positions = range(0, lineEnd, interval).map((v): Answer => ({ kind: "position", value: v }));
  const choices: Answer[] = (["a", "b", "equal"] as const).map((v) => ({ kind: "choice", value: v }));
  const composes: Answer[] =
    activity.type === "base_ten_compose"
      ? range(0, 10).flatMap((tens) => range(0, 19).map((ones): Answer => ({ kind: "compose", tens, ones })))
      : [
          { kind: "compose", tens: 0, ones: 0 },
          { kind: "compose", tens: 1, ones: 3 },
        ];
  const whole = activity.type === "make_ten" ? (activity.whole ?? 10) : 0;
  const partitions: Answer[] =
    activity.type === "make_ten"
      ? range(0, whole).flatMap((p) => range(0, whole).map((q): Answer => ({ kind: "partition", parts: [p, q] })))
      : [{ kind: "partition", parts: [1, 1] }];
  return [...counts, ...positions, ...choices, ...composes, ...partitions];
}

/** Whether a count `v` put in the box makes the equation true: the box's slot, substituted, then both sides compared. */
function balances(activity: Extract<Activity, { type: "balance_equation" }>, v: number): boolean {
  const other = activity.missing === "left" ? activity.right : activity.left;
  const side = activity[activity.missing];
  if (activity.unknown === undefined) return v === value(other); // the whole missing side is the box
  if (typeof side === "number") return false; // an operand of a number does not exist (validateContent rejects such an item)
  return value({ ...side, [activity.unknown]: v }) === value(other); // the operand in the box
}

/** Whether the answer is right, from the item's own arithmetic. Never calls the grader or the answer key. */
export function isCorrectByMath(activity: Activity, answer: Answer): boolean {
  switch (activity.type) {
    case "ten_frame_build":
      // The frame, the counters already in it included, holds the asked-for number.
      return answer.kind === "count" && answer.value === activity.target;
    case "make_ten": {
      const whole = activity.whole ?? 10;
      if (activity.variant === "spill") {
        // A true partition (contract D4): two parts, each at least one, making the whole, not the split shown in either order.
        if (answer.kind !== "partition" || answer.parts.length !== 2) return false;
        const [p, q] = answer.parts;
        const shown = (p === activity.addend && q === whole - activity.addend) || (q === activity.addend && p === whole - activity.addend);
        return p >= 1 && q >= 1 && p + q === whole && !shown;
      }
      return answer.kind === "count" && activity.addend + answer.value === whole; // the part that, added on, makes the whole
    }
    case "number_line_jump":
      // The marker lands where the hop from the start ends.
      return answer.kind === "position" && answer.value === activity.start + (activity.step ?? activity.target - activity.start);
    case "base_ten_compose":
      return answer.kind === "compose" && answer.tens * 10 + answer.ones === activity.value; // any mix of tens and ones that makes the value
    case "fact_recall": {
      if (answer.kind !== "count") return false;
      const [a, op, b] = activity.fact;
      return op === "+" ? answer.value - b === a : answer.value + b === a; // the answer, put back, gives the fact
    }
    case "balance_equation":
      return answer.kind === "count" && balances(activity, answer.value);
    case "compare_quantity":
      if (answer.kind !== "choice") return false;
      return answer.value === "equal" ? activity.a === activity.b : answer.value === "a" ? activity.a > activity.b : activity.b > activity.a;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
