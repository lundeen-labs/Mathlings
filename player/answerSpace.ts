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
 *   position  every tick of the line as drawn: 0 to its end (`lineMax`), in steps of its interval; on
 *             Count On From the Bigger also every landing from every tick counting started on (`from`)
 *   choice    a, b and equal (the judge kinds' three verdicts among them)
 *   compose   tens 0..10 by ones 0..19 for a base-ten item, so a non-canonical form such as 2 tens and
 *             14 ones (Another Way to Build's) is in it; two samples otherwise
 *   partition every two-part split of the whole for a make-ten item; one sample otherwise
 *   match     every option card of a Jaguar Spots item; one sample otherwise
 */
export function answerSpace(activity: Activity): Answer[] {
  const biggest = Math.max(...numbersOf(activity).map((n) => Math.abs(n)));
  const counts = range(0, Math.max(20, 2 * biggest)).map((v): Answer => ({ kind: "count", value: v }));
  const interval = activity.type === "number_line_jump" ? (activity.interval ?? 1) : 1;
  // The end of the line the child sees (Start Here's 0..20, Vine Climb's 0..100), so a landing past the target is swept too.
  const lineEnd = activity.type === "number_line_jump" ? lineMax(activity) : Math.max(10, biggest);
  const ticks = range(0, lineEnd, interval);
  const positions = ticks.map((v): Answer => ({ kind: "position", value: v }));
  // Where the counting started is part of a Count On answer (the strategy), so every start is swept too.
  const started: Answer[] =
    activity.type === "number_line_jump" && activity.variant === "count_on"
      ? ticks.flatMap((from) => ticks.map((v): Answer => ({ kind: "position", value: v, from })))
      : [];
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
  const matches: Answer[] =
    activity.type === "compare_quantity" && activity.variant === "spots"
      ? (activity.options ?? []).map((_, option): Answer => ({ kind: "match", option }))
      : [{ kind: "match", option: 0 }];
  return [...counts, ...positions, ...started, ...choices, ...composes, ...partitions, ...matches];
}

/** Whether a count `v` put in the box makes the equation true: the box's slot, substituted, then both sides compared. */
function balances(activity: Extract<Activity, { type: "balance_equation" }>, v: number): boolean {
  const other = activity.missing === "left" ? activity.right : activity.left;
  const side = activity[activity.missing];
  if (activity.unknown === undefined) return v === value(other); // the whole missing side is the box
  if (typeof side === "number") return false; // an operand of a number does not exist (validateContent rejects such an item)
  return value({ ...side, [activity.unknown]: v }) === value(other); // the operand in the box
}

/**
 * The verdict a judge item's seesaw shows, from its two sides: "equal" when they weigh the same, else the
 * side that goes down ("a" left, "b" right) or, asked which is lighter, the side that goes up.
 */
function verdict(activity: Extract<Activity, { type: "balance_equation" }>): "a" | "b" | "equal" {
  const left = value(activity.left);
  const right = value(activity.right);
  if (left === right) return "equal";
  const up = activity.variant === "heavier" && activity.ask === "lighter";
  return (left > right) !== up ? "a" : "b";
}

/** Whether the answer is right, from the item's own arithmetic. Never calls the grader or the answer key. */
export function isCorrectByMath(activity: Activity, answer: Answer): boolean {
  switch (activity.type) {
    case "ten_frame_build":
      // Pond Reflection: the bank's frogs and the pond's together, its two addends' sum.
      if (activity.variant === "double" && activity.addends) {
        return answer.kind === "count" && answer.value === activity.addends[0] + activity.addends[1];
      }
      // The frame, the counters already in it included, holds the asked-for number (Hop Off the Log's
      // frogs left on the log, Nest Story's birds in the nest now).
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
      if (answer.kind !== "compose" || answer.tens * 10 + answer.ones !== activity.value) return false; // the tens and ones make the value
      return activity.variant !== "another_way" || answer.tens === activity.tens; // Another Way to Build: with exactly the tens it asks for
    case "fact_recall": {
      if (answer.kind !== "count") return false;
      const [a, op, b] = activity.fact;
      return op === "+" ? answer.value - b === a : answer.value + b === a; // the answer, put back, gives the fact
    }
    case "balance_equation":
      // The judge kinds are answered by the verdict their seesaw shows; every other kind by the box's number.
      if (activity.variant === "true_false" || activity.variant === "heavier") return answer.kind === "choice" && answer.value === verdict(activity);
      return answer.kind === "count" && balances(activity, answer.value);
    case "compare_quantity":
      // Jaguar Spots: the chosen card shows as many spots as the target card.
      if (activity.variant === "spots") return answer.kind === "match" && activity.options?.[answer.option]?.count === activity.a;
      if (answer.kind !== "choice") return false;
      return answer.value === "equal" ? activity.a === activity.b : answer.value === "a" ? activity.a > activity.b : activity.b > activity.a;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
