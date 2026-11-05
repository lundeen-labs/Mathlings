import type { SceneEvent } from "../interaction/scene";
import type { Activity, ActivityOf, CpaLevel, Expr, HintHighlight } from "../core/types";
import { kindKey, type KindKey } from "../core/kind";
import { diagnose } from "./diagnose";
import { strategyOf } from "./strategy";

/**
 * A three-way choice: the side with more, or "equal" (a compare item); the side that goes down, or
 * "equal" for "it balances" (Fair Seesaw?); the heavier or lighter side, or "equal" for "they weigh
 * the same" (Which Is Heavier?). "a" is always the left side, "b" the right.
 */
type Choice = "a" | "b" | "equal";

/**
 * What a child commits from a manipulative. Each renderer maps its interaction
 * to one of these shapes; `gradeAnswer` is the single source of truth for
 * correctness so renderers stay free of grading logic.
 */
export type Answer =
  | { kind: "count"; value: number } // ten-frame fill, fact recall, balance value
  // Number-line landing tick. `from` is where the counting started (Count On From the Bigger: the tick of
  // the start card chosen last, or else the first tick the marker rested on after leaving its bank). The
  // grader ignores it; it names the strategy (`player/strategy.ts`).
  | { kind: "position"; value: number; from?: number }
  | { kind: "choice"; value: Choice } // compare quantity, and the two judge kinds (Fair Seesaw?, Which Is Heavier?)
  // Jaguar Spots: the option card chosen, by its index in the item's `options` (the order shown).
  | { kind: "match"; option: number }
  | { kind: "compose"; tens: number; ones: number } // base-ten composition
  // Two parts of a whole (Coconut Spill: "find another way to make 7"): the coconuts in the left shell,
  // then in the right. Only a spill grades it (`isAnotherWay`); it is wrong for every other kind.
  | { kind: "partition"; parts: number[] };

export interface Grade {
  correct: boolean;
  /** Optional misconception id for diagnostic feedback (spec §8). */
  misconceptionTag?: string;
  /**
   * How the answer was reached, on right and wrong answers alike (`strategyOf`: Count On From the Bigger
   * names where the counting started, `count_on.from-bigger` and so on). A strategy tag is never a
   * misconception tag: it has no correction, and the evidence rule (`mastery/evidence.ts` `countsAs`)
   * reads it. Absent for every kind that names no strategy.
   */
  strategy?: string;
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
 * The two judge kinds: the child gives a verdict on a seesaw the board shows (Fair Seesaw?: does it
 * balance, or which side goes down; Which Is Heavier?: which thing is heavier or lighter, or are they the
 * same). Their answer is a `choice` and only a choice can be right: the board itself is never graded, so
 * nothing built on the pans counts as an answer (the judge-kind contract, `scenes/sceneDerive.test.ts`).
 */
export const JUDGE_KINDS: readonly KindKey[] = ["balance_equation:true_false", "balance_equation:heavier"];

/** Whether the item is one of the {@link JUDGE_KINDS}. */
function isJudge(activity: Activity): boolean {
  return JUDGE_KINDS.includes(kindKey(activity));
}

/** What a right answer carries: a number, or a three-way choice. */
export type AnswerKey = number | Choice;

/**
 * The answer key: what a correct answer carries. One definition, so the grader, the diagnosers, the
 * hint copy, the abstract sentence's box, the praise and the scene tests can never drift apart:
 *   ten_frame_build  the target count (a prefill is part of the count); Hop Off the Log's frogs left,
 *                    Nest Story's birds in the nest now and Pond Reflection's sum are the target too
 *   make_ten         the missing part, `(whole ?? 10) - addend`; for a spill, the left shell of
 *                    {@link anotherWay} (one correct partition, the right shell being the rest)
 *   number_line_jump the landing tick, `target` (Count On From the Bigger: the sum)
 *   base_ten_compose the value the tens and ones make; Another Way to Build: the ones that go with
 *                    the item's `tens` ("34 with only 2 tens": 14)
 *   fact_recall      the result of the fact
 *   balance_equation the box ({@link boxKey}); Fair Seesaw?: "equal" when the sides balance, else the
 *                    side with more, which goes down ("a" left, "b" right); Which Is Heavier?: the
 *                    heavier side (the lighter for an `ask` of "lighter"), or "equal" for the same mass
 *   compare_quantity the side with more, or "equal"; Jaguar Spots: the index in `options` of the card
 *                    with as many spots as the target card
 * Total over every kind; {@link numberKey} and {@link boxKey} narrow it for a caller that holds a
 * number kind, and {@link keyAnswer} turns it into the right Answer.
 */
export function answerKey(activity: Activity): AnswerKey {
  switch (activity.type) {
    case "ten_frame_build":
      return activity.target;
    case "make_ten":
      return activity.variant === "spill" ? anotherWay(activity)[0] : (activity.whole ?? 10) - activity.addend;
    case "number_line_jump":
      return activity.target;
    case "base_ten_compose":
      return activity.variant === "another_way" ? activity.value - 10 * askedTens(activity) : activity.value;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return op === "+" ? a + b : a - b;
    }
    case "balance_equation":
      return isJudge(activity) ? judgeKey(activity) : boxKey(activity);
    case "compare_quantity":
      if (activity.variant === "spots") return matchingOption(activity);
      return activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * The number in a balance sentence's box: the missing side's value, or its `unknown` operand
 * (`slotValue`). The key of every balance kind but the two judge kinds, whose key is a verdict
 * ({@link answerKey}); on a judge item, which has no box, it is the right side's value.
 */
export function boxKey(activity: ActivityOf<"balance_equation">): number {
  return slotValue(activity, activity.missing, activity.unknown);
}

/**
 * The answer key of a kind whose key is a number (every kind but compare's two choice kinds and the two
 * judge kinds). Throws, naming the item, when the key is a choice: a caller that holds a number kind
 * never meets one.
 */
export function numberKey(activity: Activity): number {
  const key = answerKey(activity);
  if (typeof key !== "number") throw new Error(`${activity.id}: the answer key is the choice "${key}", not a number`);
  return key;
}

/** Another Way to Build's tens, which content always sets (`content/index.ts` `checkKind`). */
function askedTens(activity: ActivityOf<"base_ten_compose">): number {
  if (activity.tens === undefined) throw new Error(`${activity.id}: Another Way to Build needs the tens it asks for`);
  return activity.tens;
}

/** A judge item's verdict (see {@link answerKey}). */
function judgeKey(activity: ActivityOf<"balance_equation">): Choice {
  const left = slotValue(activity, "left");
  const right = slotValue(activity, "right");
  if (left === right) return "equal";
  const leftDown = left > right; // the heavier, or larger, side goes down
  if (activity.variant === "heavier" && activity.ask === "lighter") return leftDown ? "b" : "a";
  return leftDown ? "a" : "b";
}

/** Jaguar Spots: the index of the option card with as many spots as the target card (`a`). */
function matchingOption(activity: ActivityOf<"compare_quantity">): number {
  const option = (activity.options ?? []).findIndex((o) => o.count === activity.a);
  if (option < 0) throw new Error(`${activity.id}: no option card has ${activity.a} spots`);
  return option;
}

/**
 * The right Answer, built from the key: the shape the item's board commits, so a test or a probe can
 * answer any item right without knowing its kind. Count On From the Bigger's position starts on the
 * bigger addend (the efficient start, so the answer is also evidence for counting on); Another Way to
 * Build's composition uses the tens the item asks for.
 */
export function keyAnswer(activity: Activity): Answer {
  const key = answerKey(activity);
  if (typeof key !== "number") return { kind: "choice", value: key };
  switch (activity.type) {
    case "make_ten":
      return activity.variant === "spill" ? { kind: "partition", parts: [key, (activity.whole ?? 10) - key] } : { kind: "count", value: key };
    case "number_line_jump":
      if (activity.variant !== "count_on") return { kind: "position", value: key };
      return { kind: "position", value: key, from: Math.max(activity.start, activity.step ?? activity.target - activity.start) };
    case "base_ten_compose":
      return activity.variant === "another_way"
        ? { kind: "compose", tens: askedTens(activity), ones: key }
        : { kind: "compose", tens: Math.floor(key / 10), ones: key % 10 };
    case "compare_quantity":
      return { kind: "match", option: key };
    case "ten_frame_build":
    case "fact_recall":
    case "balance_equation":
      return { kind: "count", value: key };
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
      correct = answer.kind === "count" && answer.value === answerKey(activity);
      break;
    case "balance_equation":
      // A judge kind is answered only by its verdict; every other balance kind by the box's value (the
      // hidden side, or an operand of it).
      correct = isJudge(activity)
        ? answer.kind === "choice" && answer.value === answerKey(activity)
        : answer.kind === "count" && answer.value === answerKey(activity);
      break;
    case "compare_quantity":
      correct =
        activity.variant === "spots"
          ? answer.kind === "match" && answer.option === answerKey(activity)
          : answer.kind === "choice" && answer.value === answerKey(activity);
      break;
    case "base_ten_compose":
      // Another Way to Build asks for its tens exactly ("34 with only 2 tens"), then the ones that make the
      // value; every other kind accepts any mix of tens and ones that makes it.
      correct =
        activity.variant === "another_way"
          ? answer.kind === "compose" && answer.tens === activity.tens && answer.ones === answerKey(activity)
          : answer.kind === "compose" && answer.tens * 10 + answer.ones === answerKey(activity);
      break;
    case "number_line_jump":
      correct = answer.kind === "position" && answer.value === answerKey(activity); // `from` is never graded
      break;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
  // Only wrong answers carry a misconception tag; correct answers stay tag-free. A strategy is named on
  // right and wrong answers alike (a right sum counted on from the smaller addend is the case that matters).
  const grade: Grade = correct ? { correct: true } : { correct: false, misconceptionTag: diagnose(activity, answer) };
  const strategy = strategyOf(activity, answer);
  return strategy === undefined ? grade : { ...grade, strategy };
}
