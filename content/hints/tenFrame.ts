import type { ActivityOf, HintStep } from "../../core/types";
import { counted, isAre, range, rung, type ResolvedHint } from "./shared";

type TenFrame = ActivityOf<"ten_frame_build">;

/**
 * The ten-frame family's four-rung ladder, by kind. Every rung is said over the story board and over
 * the pictorial board, so it names "spaces" and "each one", never bananas, fireflies or frogs. Only the
 * worked rung says the answer.
 */
export function tenFrameHints(activity: TenFrame): Record<HintStep, ResolvedHint> {
  switch (activity.variant) {
    case "scatter":
      return scatterCount(activity.target);
    case "fill_to":
      return oneMoreOrLess(activity.prefill ?? 0, activity.target);
    case "join":
      return joinOn(activity.prefill ?? 0, activity.target);
    case "chain":
    case undefined:
      return tenFrameBuild(activity.target);
    case "separate":
    case "double":
    case "story":
      // Wave 1b's pending kinds have no items (validateContent refuses one): their ladders ship with them.
      throw new Error(`${activity.id}: ten_frame_build:${activity.variant} is still pending, so it has no hints`);
    default: {
      const _exhaustive: never = activity.variant;
      return _exhaustive;
    }
  }
}

function tenFrameBuild(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "Let's fill the spaces. Look at how many you need.",
      "Look at the spaces and the number you need."
    ),
    strategy: rung(
      "strategy",
      "Put one in each space, filling from the top-left in order.",
      "One in each space, left to right, top row first."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${target}. Fill ${counted(target, "space", "spaces")}.`,
      `Fill ${counted(target, "space", "spaces")} — the glowing ones show where.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I put one in each space and count one, two, all the way to ${target}. Now you try.`,
      `Filled ${counted(target, "space", "spaces")}, counting each one. Now you try!`,
      {
        workedExample: {
          steps: [
            "Start at the top-left space.",
            `Put one in and count: "one".`,
            `Keep putting them in and counting until you reach ${target}.`,
            `That makes ${target} in all.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/** The numbers a worked count says aloud, `from` to `to` ("5, 6, 7"). */
function countAloud(from: number, to: number): string {
  return range(from, to + 1).join(", ");
}

/**
 * Firefly Count: the count is the question, so no rung before the worked one may ring that many
 * spaces. The narrowed rung rings the top row only past five, where every count fills it, so the ring
 * says nothing about the total.
 */
function scatterCount(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "How many are there? Count each one, then tap that number.",
      "Count each one, then tap the number."
    ),
    strategy: rung(
      "strategy",
      "Tap each one as you count it. It moves into a space. You count it only once.",
      "Tap one, say its number. It moves into a space."
    ),
    narrowed:
      target > 5
        ? rung(
            "narrowed",
            "Move them all into the spaces. The top row holds 5. Count on from 5.",
            "The glowing top row is 5. Count on from 5.",
            { highlight: { kind: "pulse-cells", cells: range(0, 5) } }
          )
        : rung(
            "narrowed",
            "Move them all into the spaces. Then count the full spaces, one at a time.",
            "Move them all in, then count the full spaces."
          ),
    worked: rung(
      "worked",
      `Watch: I tap each one and count. ${countAloud(1, target)}. The last number is how many. Now you try.`,
      `${target} in all: the last number counted. Now you try!`,
      {
        workedExample: {
          steps: [
            "Tap one and say: one.",
            "Tap the next one and say the next number.",
            "Stop when none are left.",
            `The last number you say is how many: ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * The narrowed rung of a board the child builds to a number: it rings the spaces the answer fills,
 * from the first one, and says to fill those and empty the rest. The board is never reset after a
 * miss and this rung comes after several, so it must be true whatever the board holds now: following
 * it from any board ends on the answer.
 */
const FILL_THE_RING = "Fill the glowing spaces and leave the rest empty.";

/**
 * One More Banana: the strategy asks which way to go without saying it; the narrowed rung names the
 * way from the starting number and rings the spaces the answer fills.
 */
function oneMoreOrLess(prefill: number, target: number): Record<HintStep, ResolvedHint> {
  const more = target > prefill;
  const way = more ? "One more" : "One less";
  return {
    nudge: rung("nudge", "How many are there now? Count them.", "How many are there now?"),
    strategy: rung(
      "strategy",
      "Count them. Is the number you need one more, or one less?",
      "Count them. Do you need one more, or one less?"
    ),
    narrowed: rung(
      "narrowed",
      `You need ${way.toLowerCase()} than ${prefill}. ${FILL_THE_RING}`,
      `${way} than ${prefill}: fill only the glowing spaces.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: there ${isAre(prefill)} ${prefill}. ${way} than ${prefill} is ${target}. Now you try.`,
      `${way} than ${prefill} is ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count them: there ${isAre(prefill)} ${prefill}.`,
            more ? "Add one more." : "Take one away.",
            more ? `Count on one: ${prefill}, ${target}.` : `Count back one: ${prefill}, ${target}.`,
            `${way} than ${prefill} is ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Hop On the Log: count on from the ones already there. The narrowed rung rings every space the total
 * fills, the ones already full included, as the basket's narrowed rung does; only the worked rung says
 * the total.
 */
function joinOn(prefill: number, target: number): Record<HintStep, ResolvedHint> {
  const added = target - prefill;
  return {
    nudge: rung(
      "nudge",
      `${prefill} ${isAre(prefill)} already there. ${added} more join them. Put in ${added} more.`,
      `${prefill} already there. Put in ${added} more.`
    ),
    strategy: rung(
      "strategy",
      `Start at ${prefill}. Count on as you add each one.`,
      `Start at ${prefill}. Count on as you add each one.`
    ),
    narrowed: rung(
      "narrowed",
      `${FILL_THE_RING} Then count them all.`,
      "Fill only the glowing spaces. Count them all.",
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${prefill} ${isAre(prefill)} there. I add ${added} more. Count on: ${countAloud(prefill + 1, target)}. Now you try.`,
      `${prefill} and ${added} more make ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Start at ${prefill}.`,
            `Add ${added} more, one at a time.`,
            `Count on: ${countAloud(prefill + 1, target)}.`,
            `That makes ${target} in all.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
