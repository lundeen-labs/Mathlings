import type { SceneEvent } from "../interaction/scene";
import type { Activity, ActivityOf, CpaLevel, Expr, HintHighlight } from "../core/types";
import { diagnose } from "./diagnose";

/** A compare item's answer: the side with more, or "equal". */
type Choice = "a" | "b" | "equal";

/**
 * What a child commits from a manipulative. Each renderer maps its interaction
 * to one of these shapes; `gradeAnswer` is the single source of truth for
 * correctness so renderers stay free of grading logic.
 */
export type Answer =
  | { kind: "count"; value: number } // ten-frame fill, fact recall, balance value
  | { kind: "position"; value: number } // number-line landing tick
  | { kind: "choice"; value: Choice } // compare quantity
  | { kind: "compose"; tens: number; ones: number } // base-ten composition
  // Two parts of a whole (Coconut Spill: "find another way to make 7"): the coconuts in the left shell,
  // then in the right. Only a spill grades it (`isAnotherWay`); it is wrong for every other kind.
  | { kind: "partition"; parts: number[] };

export interface Grade {
  correct: boolean;
  /** Optional misconception id for diagnostic feedback (spec §8). */
  misconceptionTag?: string;
}

/** The single interface every activity renderer implements. */
export interface RendererProps {
  activity: Activity;
  reducedMotion: boolean;
  /** Called when the child commits an answer. */
  onAnswer: (answer: Answer) => void;
  /**
   * The CPA level to render this item at. Optional and additive — when absent a
   * renderer falls back to `activity.cpa`. The policy that computes it lives in
   * `player/cpa.ts` (`effectiveLevel`); a renderer branches its visual layer on it.
   */
  cpaLevel?: CpaLevel;
  /**
   * A declarative overlay directive a renderer may honor to draw attention to the
   * relevant part of its manipulative during a hint. Optional — renderers that
   * don't support overlays simply ignore it.
   */
  hintHighlight?: HintHighlight;
  /** Calm / low-stimulation mode — the stage drops particles and celebration motion. */
  calmMode?: boolean;
  /**
   * True through the celebration beat. The board stays on screen (non-interactive)
   * and celebrates — confetti, placed pieces dance — instead of vanishing.
   */
  celebrating?: boolean;
  /**
   * Done pressed before the child moved anything. The player answers with a hint instead of
   * grading an empty board as a miss. Without it (the warm-up), an untouched board commits as usual.
   */
  onUntouchedDone?: () => void;
  /** Every pickup / drop on the board, for the guide to notice (each one counts as a touch). */
  onSceneEvent?: (ev: SceneEvent) => void;
  /**
   * True while the guide demonstrates how to play (the first item of a session): a board draws a
   * see-through piece carried to its slot and back. Renderers without a board ignore it.
   */
  demonstrating?: boolean;
  /** True through the celebration of a mastered skill: the board throws the big confetti burst. */
  bigCelebration?: boolean;
}

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/**
 * The value at a slot of a balance equation: a whole side's value, or, given `operand`, one operand of
 * that side's expression ("3 + 5 = 5 + ?": side "right", operand "right" is 3). Content stores the
 * box's intended value in its slot, so every slot is evaluable and both sides' values are equal.
 */
export function slotValue(
  activity: ActivityOf<"balance_equation">,
  side: "left" | "right",
  operand?: "left" | "right",
): number {
  const e = activity[side];
  if (operand === undefined) return evalExpr(e);
  if (typeof e === "number") throw new Error(`${activity.id}: side "${side}" is a number, so it has no operand "${operand}"`);
  return e[operand];
}

/**
 * Coconut Spill's rule (contract D4): a true partition of the whole into two parts, each at least one,
 * that is not the split the child was shown in either order (3 + 4 and 4 + 3 are the same way). With
 * the parts making the whole, "neither part is the shown addend" rules out both orders of the shown split.
 */
export function isAnotherWay(activity: ActivityOf<"make_ten">, answer: Answer): boolean {
  if (answer.kind !== "partition" || answer.parts.length !== 2) return false;
  const whole = activity.whole ?? 10;
  const [p, q] = answer.parts;
  return p >= 1 && q >= 1 && p + q === whole && p !== activity.addend && q !== activity.addend;
}

/**
 * The other way a spill's worked hint shows (and what its answer key names): the split of the whole,
 * two parts of at least one, that is nearest the shown one (the fewest coconuts moved) and is not the
 * shown split in either order. On a tie it grows the smaller shell (the left one when they are equal),
 * the way a tap moves a coconut. Returned as [left shell, right shell]. A whole below 4 has no other way.
 */
export function anotherWay(activity: ActivityOf<"make_ten">): [number, number] {
  const whole = activity.whole ?? 10;
  const shown = activity.addend;
  const grow = shown <= whole - shown ? 1 : -1; // the smaller shell's direction wins a tie
  for (let moved = 1; moved < whole; moved++) {
    for (const p of [shown + grow * moved, shown - grow * moved]) {
      if (p >= 1 && p <= whole - 1 && p !== shown && p !== whole - shown) return [p, whole - p];
    }
  }
  throw new Error(`${activity.id}: ${whole} has no second way to split into two parts`);
}

/**
 * The answer key: what a correct answer carries. One definition, so the grader, the diagnosers, the
 * hint copy, the abstract sentence's box, the praise and the scene tests can never drift apart:
 *   ten_frame_build  the target count (a prefill is part of the count)
 *   make_ten         the missing part, `(whole ?? 10) - addend`; for a spill, the left shell of
 *                    {@link anotherWay} (one correct partition, the right shell being the rest)
 *   number_line_jump the landing tick, `target`
 *   base_ten_compose the value the tens and ones make
 *   fact_recall      the result of the fact
 *   balance_equation the box: the missing side's value, or the `unknown` operand of it (`slotValue`)
 *   compare_quantity the side with more, or "equal"
 */
export function answerKey(activity: ActivityOf<"compare_quantity">): Choice;
export function answerKey(activity: Exclude<Activity, { type: "compare_quantity" }>): number;
export function answerKey(activity: Activity): number | Choice;
export function answerKey(activity: Activity): number | Choice {
  switch (activity.type) {
    case "ten_frame_build":
      return activity.target;
    case "make_ten":
      return activity.variant === "spill" ? anotherWay(activity)[0] : (activity.whole ?? 10) - activity.addend;
    case "number_line_jump":
      return activity.target;
    case "base_ten_compose":
      return activity.value;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return op === "+" ? a + b : a - b;
    }
    case "balance_equation":
      return slotValue(activity, activity.missing, activity.unknown);
    case "compare_quantity":
      return activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * Grade a committed answer against an activity. Total over the discriminated
 * union — adding an activity variant forces a case here (compile error otherwise).
 */
export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  let correct: boolean;
  switch (activity.type) {
    case "make_ten":
      // A spill is answered in two parts (any other way to make the whole); every other make-ten kind is
      // "how many more make the whole?", the missing part.
      correct =
        activity.variant === "spill"
          ? isAnotherWay(activity, answer)
          : answer.kind === "count" && answer.value === answerKey(activity);
      break;
    case "ten_frame_build":
    case "fact_recall":
    case "balance_equation": // the hidden side (or operand); the child supplies its value
      correct = answer.kind === "count" && answer.value === answerKey(activity);
      break;
    case "compare_quantity":
      correct = answer.kind === "choice" && answer.value === answerKey(activity);
      break;
    case "base_ten_compose":
      correct = answer.kind === "compose" && answer.tens * 10 + answer.ones === answerKey(activity);
      break;
    case "number_line_jump":
      correct = answer.kind === "position" && answer.value === answerKey(activity);
      break;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
  // Only wrong answers carry a misconception tag; correct answers stay tag-free.
  return correct ? { correct: true } : { correct: false, misconceptionTag: diagnose(activity, answer) };
}
