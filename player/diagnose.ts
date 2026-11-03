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
 * Each family's checks live in `diagnosers/<family>.ts`; this function only dispatches on type. Each
 * family module also lists the tags it can emit per kind (`PRODUCIBLE_<FAMILY>`); `content/kinds.ts`
 * gathers those lists into `PRODUCIBLE_TAGS` and `producibleTags(item)`.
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
