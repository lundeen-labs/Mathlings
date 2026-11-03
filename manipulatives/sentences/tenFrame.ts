import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type TenFrame = ActivityOf<"ten_frame_build">;

/**
 * The number sentence of each ten-frame kind:
 *   default, chain  "(t-1) + 1 = ?" (t ≤ 5), "5 + (t-5) = ?" (6–10), "10 + (t-10) = ?" (teens): anchored to 5 and 10
 *   fill_to         "n + 1 = ?" or "n − 1 = ?": the basket's start, and one more or one less
 *   join            "p + a = ?": the frogs already on the log, and the ones that hop on
 *   scatter         never written: a scattered count stops at the pictorial tier (`KIND_TIERS`), so
 *                   it falls back to the anchored sentence, which no child is shown
 * The generic counting strategy fits all of them ("Start at 4 and count on 1."), so none sets its own.
 */
export function tenFrameSentence(a: TenFrame): AbstractSentence {
  const t = a.target;
  const start = a.prefill ?? 0;
  if (a.variant === "fill_to") {
    return { tokens: [num(start), op(t > start ? "+" : "-"), num(1), op("="), UNKNOWN], maxDigits: 2 };
  }
  if (a.variant === "join") return { tokens: [num(start), op("+"), num(t - start), op("="), UNKNOWN], maxDigits: 2 };
  const [x, y] = t <= 5 ? [t - 1, 1] : t <= 10 ? [5, t - 5] : [10, t - 10];
  return { tokens: [num(x), op("+"), num(y), op("="), UNKNOWN], maxDigits: 2 };
}

/** A typed number commits the count the ten-frame scene derives (the whole frame, prefill included). */
export function tenFrameAnswer(_a: TenFrame, value: number): Answer {
  return { kind: "count", value };
}
