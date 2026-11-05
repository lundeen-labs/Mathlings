import type { ActivityOf } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import { numberKey, type Answer } from "../kernel";

/**
 * Every tag `diagnoseMakeTen` can emit, per kind (see `PRODUCIBLE_TEN_FRAME` for the rules). Make Ten
 * keeps its own "reach ten" tags; the two number-bond kinds use the `bond.*` tags, whose copy never
 * names ten (most of their wholes are not ten), and each lists only the tags its board can produce:
 *   hidden  the leaf takes up to the whole, so the whole, the shown part and any count past the
 *           hidden part are all reachable;
 *   spill   the coconuts never outnumber the whole, so only the shown split, one shell holding them
 *           all and coconuts left on the sand are (no part-past-the-whole, no repeated part, and no
 *           count slip: a split short of the whole is coconuts in neither group, not a miscount).
 */
export const PRODUCIBLE_MAKE_TEN: Record<KindKeyOf<"make_ten">, readonly string[]> = {
  "make_ten:default": ["maketen.filled-to-ten-total", "maketen.repeated-addend", "maketen.off-by-one"],
  "make_ten:spill": ["bond.repeated-split", "bond.part-as-whole", "bond.left-out"],
  "make_ten:hidden": ["bond.part-as-whole", "bond.repeated-part", "bond.off-by-one", "bond.parts-exceed-whole"],
};

/** Make-ten family: a wrong count of the counters added, or a wrong split of a spill. */
export function diagnoseMakeTen(activity: ActivityOf<"make_ten">, answer: Answer): string | undefined {
  if (activity.variant === "spill") return diagnoseSpill(activity, answer);
  if (answer.kind !== "count") return undefined;
  if (activity.variant === "hidden") return diagnoseHidden(activity, answer.value);
  const { value } = answer;
  const addend = activity.addend;
  const complement = numberKey(activity);
  // Order: the two conceptual reversals first, then the count slip.
  if (value === 10) return "maketen.filled-to-ten-total";
  if (value === addend) return "maketen.repeated-addend";
  if (Math.abs(value - complement) === 1) return "maketen.off-by-one";
  return undefined;
}

/**
 * Under the Leaf ("8 in all, 5 you can see, how many hide?"), a wrong count of the bananas put on the
 * leaf. The conceptual reversals first (the whole taken for the part, the part you see said again),
 * then the count slip, then a hidden part so big that the two parts pass the whole.
 */
function diagnoseHidden(activity: ActivityOf<"make_ten">, value: number): string | undefined {
  const whole = activity.whole ?? 10;
  const hidden = numberKey(activity);
  if (value === whole) return "bond.part-as-whole";
  if (value === activity.addend) return "bond.repeated-part";
  if (Math.abs(value - hidden) === 1) return "bond.off-by-one";
  if (value > hidden) return "bond.parts-exceed-whole";
  return undefined;
}

/**
 * Coconut Spill ("find another way to make 7"), a split the grader refused: the way it was shown (in
 * either order) first, then every coconut in one shell, then coconuts left out on the sand (any number
 * of them: the two parts fall short of the whole, so some are in neither group). A split the board
 * cannot make (more coconuts than the whole, a negative part) gets no tag.
 */
function diagnoseSpill(activity: ActivityOf<"make_ten">, answer: Answer): string | undefined {
  if (answer.kind !== "partition" || answer.parts.length !== 2) return undefined;
  const whole = activity.whole ?? 10;
  const [p, q] = answer.parts;
  if (p < 0 || q < 0) return undefined;
  if (p + q === whole && (p === activity.addend || q === activity.addend)) return "bond.repeated-split";
  if (p + q === whole && (p === 0 || q === 0)) return "bond.part-as-whole";
  if (p + q < whole) return "bond.left-out";
  return undefined;
}
