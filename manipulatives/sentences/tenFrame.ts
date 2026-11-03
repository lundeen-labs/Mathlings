import type { ActivityOf } from "../../core/types";
import type { Answer } from "../../player/kernel";
import { num, op, UNKNOWN, type AbstractSentence } from "./shared";

type TenFrame = ActivityOf<"ten_frame_build">;

/** "(t-1) + 1 = ?" (t ≤ 5), "5 + (t-5) = ?" (6–10), "10 + (t-10) = ?" (teens): anchored to 5 and 10. */
export function tenFrameSentence(a: TenFrame): AbstractSentence {
  const t = a.target;
  const [x, y] = t <= 5 ? [t - 1, 1] : t <= 10 ? [5, t - 5] : [10, t - 10];
  return { tokens: [num(x), op("+"), num(y), op("="), UNKNOWN], maxDigits: 2 };
}

/** A typed number commits the count the ten-frame scene derives. */
export function tenFrameAnswer(_a: TenFrame, value: number): Answer {
  return { kind: "count", value };
}

/** The number that belongs in the box. */
export function tenFrameKey(a: TenFrame): number {
  return a.target;
}
