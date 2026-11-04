import type { ActivityOf, Expr, HintStep } from "../../core/types";
import { answerKey, slotValue } from "../../player/kernel";
import { rung, type ResolvedHint } from "./shared";

type Balance = ActivityOf<"balance_equation">;

/** The balance family's four-rung ladder: the whole missing side, Swap Sides, or Mystery Stone. */
export function balanceHints(activity: Balance): Record<HintStep, ResolvedHint> {
  const side = activity[activity.missing];
  if (activity.unknown === undefined || typeof side === "number") return balanceEquation(activity);
  if (activity.variant === "turnaround") return swapSides(activity, side, activity.unknown);
  return mysteryStone(activity, side, activity.unknown);
}

function exprText(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

/** An expression with its unknown operand filled in, minus written "−" ("8 − 3"). */
function filledText(side: Exclude<Expr, number>, unknown: "left" | "right", value: number): string {
  const left = unknown === "left" ? value : side.left;
  const right = unknown === "right" ? value : side.right;
  return `${left} ${side.op === "-" ? "−" : "+"} ${right}`;
}

/** The numbers said when counting from `from` to `to`, one step at a time, either way ("7, 6, 5"). */
function countFrom(from: number, to: number): string {
  const step = to > from ? 1 : -1;
  const said: number[] = [];
  for (let n = from + step; step > 0 ? n <= to : n >= to; n += step) said.push(n);
  return said.join(", ");
}

/** The legacy kind's nudge (frozen copy), a fresh rung each time. */
const nudge = () => rung("nudge", "Make both sides weigh the same.", "Make it level — both sides equal.");
/** The operand kinds' nudge: the same words, without "level" (a banned child word, `story/terms.ts`). */
const nudgeEven = () => rung("nudge", "Make both sides weigh the same.", "Both sides must weigh the same.");
/** "1 was", "3 were". */
const wasWere = (n: number) => `${n} ${n === 1 ? "was" : "were"}`;

function balanceEquation(activity: Balance): Record<HintStep, ResolvedHint> {
  const { missing } = activity;
  const knownSide = missing === "left" ? "right" : "left";
  const knownVal = slotValue(activity, knownSide);
  const answer = answerKey(activity);
  const knownText = exprText(activity[knownSide]);
  return {
    nudge: nudge(),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    narrowed: rung(
      "narrowed",
      `Count the side that shows ${knownText}. Then build the glowing empty side until it is the same.`,
      "Count the full side. Build the glowing side to match it.",
      { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
    ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "Level means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Swap Sides ("3 + 5 = 5 + ?"): both sides hold the same two numbers, swapped round, so the box is the
 * number of the other side that is not beside it yet. Before the worked rung no rung says the box's
 * number; the narrowed rung names only the number already beside the box, which is never the box's.
 * Board words true of both boards: "side", "glowing side".
 */
function swapSides(activity: Balance, side: Exclude<Expr, number>, unknown: "left" | "right"): Record<HintStep, ResolvedHint> {
  const known = exprText(activity[activity.missing === "left" ? "right" : "left"]);
  const beside = unknown === "left" ? side.right : side.left;
  const key = answerKey(activity);
  const filled = filledText(side, unknown, key);
  return {
    nudge: nudgeEven(),
    strategy: rung(
      "strategy",
      "Both sides use the same two numbers. They just swap places.",
      "Same two numbers, swapped round."
    ),
    narrowed: rung(
      "narrowed",
      `The glowing side already has ${beside}. Which number from the other side is not there yet?`,
      `The glowing side has ${beside}. Find the other number.`,
      { highlight: { kind: "pulse-snap", snapId: `balance-${activity.missing}` } }
    ),
    worked: rung(
      "worked",
      `Watch: ${known} has the same numbers as ${filled}. So the missing number is ${key}. Now you try.`,
      `${known} = ${filled}. Now you try!`,
      {
        workedExample: {
          steps: [`One side is ${known}.`, `The other side has ${beside} already.`, `Swap the numbers round: ${filled}.`, `So the missing number is ${key}.`, "Now you try."],
        },
      }
    ),
  };
}

/**
 * Mystery Stone: an operand in the box. On a sum the glowing side holds the known part and the child
 * counts on to the other side's total; on a take-away ("8 − ? = 5") the child takes off until the
 * glowing side matches; an unknown first number ("? − 3 = 5") is put back together by counting on
 * what was taken away. Before the worked rung no rung says the box's number unless the board already
 * shows it (the known part or the total can equal the box, as in "4 + ? = 8").
 */
function mysteryStone(activity: Balance, side: Exclude<Expr, number>, unknown: "left" | "right"): Record<HintStep, ResolvedHint> {
  const total = slotValue(activity, activity.missing === "left" ? "right" : "left");
  const key = answerKey(activity);
  const filled = filledText(side, unknown, key);
  const glow = { highlight: { kind: "pulse-snap" as const, snapId: `balance-${activity.missing}` } };
  if (side.op === "+") {
    const given = unknown === "left" ? side.right : side.left;
    return {
      nudge: nudgeEven(),
      // No ring on this rung (only the narrowed one rings the pan), so it names the side by its "?".
      strategy: rung("strategy", "Count what is on the side with the question mark. Then count on until both sides match.", "Count on until both sides match."),
      narrowed: rung("narrowed", `The glowing side has ${given}. Count on from ${given} until you reach ${total}.`, `Count on from ${given} to ${total}.`, glow),
      worked: rung(
        "worked",
        `Watch: the glowing side has ${given}. I count on: ${countFrom(given, total)}. That is ${key} more. Now you try.`,
        `${filled} = ${total}. Now you try!`,
        { ...glow, workedExample: { steps: [`The glowing side has ${given}.`, `Count on to ${total}: ${countFrom(given, total)}.`, `That is ${key} more.`, `So ${filled} = ${total}.`, "Now you try."] } }
      ),
    };
  }
  if (unknown === "right") {
    return {
      nudge: nudgeEven(),
      strategy: rung("strategy", "Take off one at a time. Stop when both sides match.", "Take off one at a time until both sides match."),
      narrowed: rung("narrowed", `The glowing side starts with ${side.left}. Take off one at a time until it has ${total}.`, `Take off until it has ${total}.`, glow),
      worked: rung(
        "worked",
        `Watch: I take off one at a time. I count back: ${countFrom(side.left, total)}. That is ${key} taken off. Now you try.`,
        `${filled} = ${total}. Now you try!`,
        { ...glow, workedExample: { steps: [`The glowing side starts with ${side.left}.`, `Take off one at a time: ${countFrom(side.left, total)}.`, `That is ${key} taken off.`, `So ${filled} = ${total}.`, "Now you try."] } }
      ),
    };
  }
  // "? − 3 = 5": only ever on the pad, where these rungs are re-said about the sentence.
  return {
    nudge: rung("nudge", "Read both sides. They must be the same amount.", "Both sides are the same amount."),
    strategy: rung("strategy", "Some were taken away. Put them back to find how many there were.", "Put back what was taken away."),
    narrowed: rung("narrowed", `${wasWere(side.right)} taken away and ${total} ${total === 1 ? "is" : "are"} left. Put the ${side.right} back on.`, `Put the ${side.right} back on.`, glow),
    worked: rung(
      "worked",
      `Watch: ${total} and ${side.right} more make ${key}. So the missing number is ${key}. Now you try.`,
      `${filled} = ${total}. Now you try!`,
      { workedExample: { steps: [`${total} ${total === 1 ? "is" : "are"} left.`, `${wasWere(side.right)} taken away.`, `Put them back: ${total} and ${side.right} make ${key}.`, `So ${filled} = ${total}.`, "Now you try."] } }
    ),
  };
}
