import type { Activity } from "../core/types";
import type { Answer } from "./kernel";
import { diagnoseTenFrame } from "./diagnosers/tenFrame";
import { diagnoseMakeTen } from "./diagnosers/makeTen";
import { diagnoseCompare } from "./diagnosers/compare";
import { diagnoseNumberLine } from "./diagnosers/numberLine";
import { diagnoseBaseTen } from "./diagnosers/baseTen";
import { diagnoseFact } from "./diagnosers/fact";
import { diagnoseBalance } from "./diagnosers/balance";

/**
 * Infer a misconception id from a WRONG answer by comparing the answer's shape
 * against the activity's parameters. PURE — no side effects, no I/O. Returns
 * `undefined` when the wrong answer matches no diagnostic pattern (the engine
 * falls back to generic encouragement). Checks within each type are ordered so
 * the most specific / conceptually diagnostic pattern wins.
 *
 * Only ever called on answers already graded wrong (spec §8): on a correct
 * answer the value coincides with the target and several branches would
 * spuriously fire, so the kernel gates this behind `!correct`.
 *
 * Each family's checks live in `diagnosers/<family>.ts`; this function only dispatches on type.
 */
export function diagnose(activity: Activity, answer: Answer): string | undefined {
  switch (activity.type) {
    case "ten_frame_build":
      return diagnoseTenFrame(activity, answer);
    case "make_ten":
      return diagnoseMakeTen(activity, answer);
    case "compare_quantity":
      return diagnoseCompare(activity, answer);
    case "number_line_jump":
      return diagnoseNumberLine(activity, answer);
    case "base_ten_compose":
      return diagnoseBaseTen(activity, answer);
    case "fact_recall":
      return diagnoseFact(activity, answer);
    case "balance_equation":
      return diagnoseBalance(activity, answer);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * Every tag `diagnose` can EVER emit for a given activity type. Drives content
 * invariants and the closure check that `CORRECTIONS` maps every producible tag.
 */
export const PRODUCIBLE_TAGS: Record<Activity["type"], string[]> = {
  ten_frame_build: ["tenframe.off-by-one", "tenframe.frame-confusion"],
  make_ten: [
    "maketen.filled-to-ten-total",
    "maketen.repeated-addend",
    "maketen.off-by-one",
  ],
  compare_quantity: [
    "compare.chose-fewer",
    "compare.false-equal",
    "compare.missed-equal",
  ],
  number_line_jump: [
    "numberline.didnt-move",
    "numberline.off-by-one",
    "numberline.added-not-subtracted",
    "numberline.wrong-direction",
  ],
  base_ten_compose: [
    "baseten.tens-ones-swapped",
    "baseten.miscounted-ones",
    "baseten.miscounted-tens",
  ],
  fact_recall: [
    "fact.count-on-error",
    "fact.returned-addend",
    "fact.added-not-subtracted",
    "fact.off-by-one",
  ],
  balance_equation: ["equality.operator-on-equals", "equality.off-by-one"],
};
