import type { SceneEvent } from "../interaction/scene";
import type { Activity, CpaLevel, HintHighlight } from "../core/types"; // the activity, CPA level and hint highlight types
import { balanceAnswer, compareAnswer, factAnswer, missingPart } from "../core/answerKey"; // the expected numbers (and the compare side), defined once
import { diagnose } from "./diagnose";

/**
 * What a child commits from a manipulative. Each renderer maps its interaction
 * to one of these shapes; `gradeAnswer` is the single source of truth for
 * correctness so renderers stay free of grading logic.
 */
export type Answer =
  | { kind: "count"; value: number } // ten-frame fill, fact recall, balance value
  | { kind: "position"; value: number } // number-line landing tick
  | { kind: "choice"; value: "a" | "b" | "equal" } // compare quantity
  | { kind: "compose"; tens: number; ones: number }; // base-ten composition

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

/**
 * Grade a committed answer against an activity. Total over the discriminated
 * union — adding an activity variant forces a case here (compile error otherwise).
 * Every expected number comes from `core/answerKey.ts`, the one definition the hints and praise share.
 */
export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  let correct: boolean;
  switch (activity.type) {
    case "ten_frame_build":
      // The count on the frame when Done is pressed (pieces already there included) must be the target.
      correct = answer.kind === "count" && answer.value === activity.target;
      break;
    case "make_ten":
      // "how many more make the whole?": the missing part (the complement of ten for Make Ten).
      correct = answer.kind === "count" && answer.value === missingPart(activity);
      break;
    case "compare_quantity": {
      // The side with more, or "equal", from the answer key (the same rule as before: a > b is "a", a < b is "b").
      correct = answer.kind === "choice" && answer.value === compareAnswer(activity);
      break;
    }
    case "base_ten_compose":
      // The value must match; started from loose pieces, every ten must also be bundled (fewer than 10 singles).
      correct =
        answer.kind === "compose" && // a tens-and-ones answer
        answer.tens * 10 + answer.ones === activity.value && // that makes the number
        (activity.loose !== true || answer.ones < 10); // and, for Bamboo Bundler, with every ten tied
      break;
    case "number_line_jump":
      correct = answer.kind === "position" && answer.value === activity.target;
      break;
    case "fact_recall": // Quick Facts and missing-operand facts
      // The blank's number: the result for Quick Facts, a missing operand for "? + 3 = 5".
      correct = answer.kind === "count" && answer.value === factAnswer(activity);
      break;
    case "balance_equation":
      // The hidden side's value, or the one hidden number inside it ("? + 3 = 8").
      correct = answer.kind === "count" && answer.value === balanceAnswer(activity);
      break;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
  // Only wrong answers carry a misconception tag; correct answers stay tag-free.
  return correct ? { correct: true } : { correct: false, misconceptionTag: diagnose(activity, answer) };
}
