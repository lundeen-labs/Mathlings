import type { Activity, Expr } from "../core/types";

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
}

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

/**
 * Grade a committed answer against an activity. Total over the discriminated
 * union — adding an activity variant forces a case here (compile error otherwise).
 */
export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  switch (activity.type) {
    case "ten_frame_build":
      return { correct: answer.kind === "count" && answer.value === activity.target };
    case "make_ten":
      // "how many more to reach ten?" — the complement of the addend.
      return { correct: answer.kind === "count" && answer.value === 10 - activity.addend };
    case "compare_quantity": {
      const want = activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
      return { correct: answer.kind === "choice" && answer.value === want };
    }
    case "base_ten_compose":
      return {
        correct: answer.kind === "compose" && answer.tens * 10 + answer.ones === activity.value,
      };
    case "number_line_jump":
      return { correct: answer.kind === "position" && answer.value === activity.target };
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      const result = op === "+" ? a + b : a - b;
      return { correct: answer.kind === "count" && answer.value === result };
    }
    case "balance_equation":
      // The hidden side's value in content is the answer key; the child supplies it.
      return {
        correct: answer.kind === "count" && answer.value === evalExpr(activity[activity.missing]),
      };
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
