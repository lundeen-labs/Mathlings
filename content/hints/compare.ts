import type { ActivityOf, HintStep } from "../../core/types";
import { rung, type ResolvedHint } from "./shared";

/** The compare family's four-rung ladder. */
export function compareHints(activity: ActivityOf<"compare_quantity">): Record<HintStep, ResolvedHint> {
  return compareQuantity(activity.a, activity.b);
}

function compareQuantity(a: number, b: number): Record<HintStep, ResolvedHint> {
  const winner = a > b ? "bunch A" : a < b ? "bunch B" : "neither — they're the same";
  return {
    nudge: rung(
      "nudge",
      "Look at both bunches. Which one has more?",
      "Which bunch has more? Or are they the same?"
    ),
    strategy: rung(
      "strategy",
      "Count both bunches, then see which number is bigger.",
      "Count each bunch, then compare the two numbers."
    ),
    narrowed: rung(
      "narrowed",
      "Count bunch A, then bunch B, and tap the one with more.",
      "Count one bunch, then the other — tap the bigger bunch (or 'Same').",
      { highlight: { kind: "pulse-snap", snapId: "compare-sides" } }
    ),
    worked: rung(
      "worked",
      `Watch: bunch A has ${a}, bunch B has ${b}. ${a === b ? "They're the same." : `${Math.max(a, b)} is more than ${Math.min(a, b)}, so ${winner} has more.`} Now you try.`,
      `${a} vs ${b}: ${a === b ? "same" : `${winner} has more`}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count bunch A: ${a}.`,
            `Count bunch B: ${b}.`,
            a === b
              ? `${a} equals ${b}, so they are the same.`
              : `${Math.max(a, b)} is bigger than ${Math.min(a, b)}.`,
            a === b ? "Tap 'Same'." : `Tap '${a > b ? "A" : "B"} has more'.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
