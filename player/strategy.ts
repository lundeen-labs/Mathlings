import type { Activity } from "../core/types";
import type { Answer } from "./kernel";
import { strategyNumberLine } from "./diagnosers/numberLine";

/**
 * How an answer was reached, as a strategy tag, or undefined when the kind names no strategy. Read from
 * the answer alone (Count On From the Bigger's `from`, where the counting started), on right and wrong
 * answers alike: `gradeAnswer` puts it on the grade, the session logs it on the attempt and the evidence
 * rule (`mastery/evidence.ts` `countsAs`) decides with it whether a right answer shows the skill.
 *
 * A strategy tag is never a misconception tag: it has no correction and no hint, and a right answer
 * with any strategy is celebrated as right. Each family's strategies live beside its diagnoser
 * (`diagnosers/<family>.ts`, with its `PRODUCIBLE_STRATEGIES_<FAMILY>` row); this function only
 * dispatches on type. Like `diagnose`, it is called from the kernel and calls into the family modules,
 * which import the kernel back: the cycle is function-level only, so no module-load code calls across it.
 */
export function strategyOf(activity: Activity, answer: Answer): string | undefined {
  switch (activity.type) {
    case "number_line_jump":
      return strategyNumberLine(activity, answer);
    case "ten_frame_build":
    case "make_ten":
    case "base_ten_compose":
    case "balance_equation":
    case "compare_quantity":
    case "fact_recall":
      return undefined; // no kind of these families names a strategy yet
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
