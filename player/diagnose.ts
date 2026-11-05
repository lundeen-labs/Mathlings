import type { Activity, Expr } from "../core/types";
import type { Answer } from "./kernel";
// The expected numbers, defined once for the grader, the diagnoser, the hints and the praise.
import { balanceAnswer, balanceOtherSide, compareAnswer, evalExpr, factAnswer, factBlank, factNumbers, missingPart, wholeOf } from "../core/answerKey"; // compareAnswer: the side with more, or "equal"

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
 */
export function diagnose(activity: Activity, answer: Answer): string | undefined {
  switch (activity.type) {
    case "ten_frame_build": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const target = activity.target;
      if (Math.abs(value - target) === 1) return "tenframe.off-by-one";
      if (value === target + 10 || value === target - 10) return "tenframe.frame-confusion";
      return undefined;
    }

    case "make_ten": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const addend = activity.addend;
      const whole = wholeOf(activity); // 10 for Make Ten, n for Coconut Spill and Under the Leaf
      const complement = missingPart(activity); // the part the child should supply
      // Order: the two conceptual reversals first, then the count slip.
      if (value === whole) return whole === 10 ? "maketen.filled-to-ten-total" : "bond.part-as-whole"; // gave the whole, not the part
      if (value === addend) return "maketen.repeated-addend";
      if (Math.abs(value - complement) === 1) return "maketen.off-by-one";
      return undefined;
    }

    case "compare_quantity": {
      if (answer.kind !== "choice") return undefined;
      const want = compareAnswer(activity); // the right side ("a", "b") or "equal", from the answer key
      const chose = answer.value; // what the child tapped
      if (want === "equal") { // equal amounts: any picked side is a miss
        // Equal quantities but the child picked a side.
        return chose !== "equal" ? "compare.missed-equal" : undefined;
      }
      if (chose === "equal") return "compare.false-equal"; // said "same" for two different amounts
      // Unequal quantities: did the child pick the side with FEWER (the side that is not the answer)?
      const fewer = want === "a" ? "b" : "a"; // the smaller side
      if (chose === fewer) return "compare.chose-fewer"; // picked the smaller side
      return undefined; // anything else: nothing to diagnose
    }

    case "number_line_jump": {
      if (answer.kind !== "position") return undefined;
      const { value } = answer;
      const { start, target, step } = activity;
      const tick = activity.tick ?? 1; // the gap between marked stops (10 on the vine of tens)
      if (value === start) return tick > 1 ? "skip.lost-place" : "numberline.didnt-move"; // on a vine of tens the correction speaks in tens
      if (value === target + 1 || value === target - 1) return "numberline.off-by-one";
      if (tick > 1 && Math.abs(value - target) === tick) return "skip.lost-place"; // one stop too far or short when counting by tens
      if (step != null && step < 0 && value === start + Math.abs(step)) {
        return "numberline.added-not-subtracted";
      }
      // Moved the wrong way relative to the intended direction of travel.
      const intendedForward = target >= start;
      const movedForward = value > start;
      const movedBackward = value < start;
      if ((intendedForward && movedBackward) || (!intendedForward && movedForward)) {
        return "numberline.wrong-direction";
      }
      return undefined;
    }

    case "base_ten_compose": {
      if (answer.kind !== "compose") return undefined;
      const { tens, ones } = answer;
      const value = activity.value;
      if (activity.loose === true && tens * 10 + ones === value) return "pv.ten-not-unit"; // the right amount, but ten singles left untied
      if (ones * 10 + tens === value) return "baseten.tens-ones-swapped";
      if (tens === Math.floor(value / 10)) return "baseten.miscounted-ones";
      return "baseten.miscounted-tens";
    }

    case "fact_recall": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const [a, op, b] = activity.fact;
      const blank = factBlank(activity); // which of a, b, c the child supplies
      if (blank !== 2) { // a number inside the fact is missing
        // A missing number inside the fact ("? + 3 = 5", "8 - ? = 6").
        const [na, nb, nc] = factNumbers(activity); // a, b and the result
        const visible = blank === 0 ? [nb, nc] : [na, nc]; // the two numbers the child can see
        if (value === visible[0] + visible[1]) return "fact.added-the-visible"; // put the two shown numbers together
        if (value === nc && op === "+") return "bond.part-as-whole"; // gave the total instead of the missing part
        if (Math.abs(value - factAnswer(activity)) === 1) return "fact.missing-off-by-one"; // one away from the missing number, said without a direction
        return undefined; // no pattern matched
      }
      if (op === "+") {
        if (value === a + b + 1 || value === a + b - 1) return "fact.count-on-error";
        if (value === a || value === b) return "fact.returned-addend";
        return undefined;
      }
      // op === "-"
      if (value === a + b) return "fact.added-not-subtracted";
      if (Math.abs(value - (a - b)) === 1) return "fact.off-by-one";
      return undefined;
    }

    case "balance_equation": {
      if (answer.kind !== "count") return undefined;
      const { value } = answer;
      const correct = balanceAnswer(activity); // the whole hidden side, or the hidden number inside it
      if (activity.term !== undefined) { // the missing number is inside the hidden side's sum
        // One number inside the hidden side's sum ("? + 3 = 8", "3 + 5 = 5 + ?").
        const other = activity.missing === "left" ? activity.right : activity.left; // the full, visible side
        const hidden = activity[activity.missing]; // the side holding the unknown
        if (activity.variant === "turnaround" && typeof other !== "number") { // turnaround items can copy the other side's place
          const samePlace = activity.term === "left" ? other.left : other.right; // the number in the same place on the other side
          if (value === samePlace && samePlace !== correct) return "properties.turnaround-unknown"; // copied position, not amount
        }
        if (value === balanceOtherSide(activity)) return "bond.part-as-whole"; // gave the whole side's total, not the missing part
        if (typeof hidden !== "number") { // the hidden side is a sum, not a bare number
          const known = activity.term === "left" ? hidden.right : hidden.left; // the number already on the hidden side
          if (value === known) return "maketen.repeated-addend"; // repeated the number that is already there
        }
        if (Math.abs(value - correct) === 1) return "equality.off-by-one"; // one away from the right number
        return undefined; // no pattern matched
      }
      // The "full visible side" is whichever side is an Expr (the operator
      // expression). Computing its arithmetic sum instead of supplying the
      // relational term is the "= means the answer goes here" misconception.
      const exprSide: Expr =
        typeof activity.left === "number" ? activity.right : activity.left;
      const fullSide = evalExpr(exprSide);
      if (value === fullSide) return "equality.operator-on-equals";
      if (Math.abs(value - correct) === 1) return "equality.off-by-one";
      return undefined;
    }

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

/**
 * Every tag `diagnose` can emit for THIS item: its type's tags plus the ones its kind's fields
 * open (a whole other than ten, a vine of tens, loose singles, a hidden number inside a sum, a
 * blank inside a fact). The content closure (`content/index.ts`) requires each item to declare
 * exactly these, so the diagnoser can never surface a tag the item did not carry.
 */
export function producibleTags(activity: Activity): string[] {
  const tags = [...PRODUCIBLE_TAGS[activity.type]]; // the type's own tags
  switch (activity.type) { // add the tags this kind of item opens
    case "make_ten": // make ten
      if (wholeOf(activity) !== 10) tags.push("bond.part-as-whole"); // gave the whole instead of the part
      break; // leave the switch
    case "number_line_jump": // number line
      if ((activity.tick ?? 1) > 1) tags.push("skip.lost-place"); // a stop too far or short on a skip-count line
      break; // leave the switch
    case "base_ten_compose": // base ten
      if (activity.loose === true) tags.push("pv.ten-not-unit"); // left ten singles untied
      break; // leave the switch
    case "balance_equation": // balance equation
      if (activity.term !== undefined) { // the unknown is inside the hidden side's sum
        tags.push("bond.part-as-whole", "maketen.repeated-addend"); // gave the total, or repeated the known number
        if (activity.variant === "turnaround") tags.push("properties.turnaround-unknown"); // copied the place, not the amount
      }
      break; // leave the switch
    case "fact_recall": // fact recall
      if (factBlank(activity) !== 2) tags.push("fact.added-the-visible", "bond.part-as-whole", "fact.missing-off-by-one"); // added the shown numbers, gave the total, or one away
      break; // leave the switch
    default:
      break; // the other types add nothing to their base tags
  }
  return [...new Set(tags)]; // each tag once, in a stable order
}
