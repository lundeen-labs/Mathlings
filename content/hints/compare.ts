import type { ActivityOf, HintHighlight, HintStep } from "../../core/types";
import { rung, type ResolvedHint } from "./shared";

/** The compare family's four-rung ladder. */
export function compareHints(activity: ActivityOf<"compare_quantity">): Record<HintStep, ResolvedHint> {
  return activity.variant === "numerals" ? compareNumerals(activity.a, activity.b) : compareQuantity(activity.a, activity.b);
}

/**
 * The highlight Number Showdown's renderer answers by showing what each numeral stands for under it
 * (`manipulatives/Counters.tsx`): the hint reveals the quantities beneath, at the abstract tier too.
 */
export const REVEAL_QUANTITIES = { kind: "pulse-snap", snapId: "numeral-quantities" } as const satisfies HintHighlight;

/**
 * Number Showdown: two numerals. Every rung reveals what is under the numbers (`REVEAL_QUANTITIES`;
 * bananas or dots, whichever the tier draws, so the words are "look under each number"), from the
 * first miss on: at the abstract tier the first hint is the only one shown there, since a second miss
 * drops the item to the pictorial tier. The rungs name the counting-order strategy and say which is
 * bigger only on the worked rung.
 */
function compareNumerals(a: number, b: number): Record<HintStep, ResolvedHint> {
  const same = a === b;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  return {
    nudge: rung(
      "nudge",
      "Look under each number to see how many. Which number is bigger?",
      "Look under each number. Which is bigger, or are they the same?",
      { highlight: REVEAL_QUANTITIES }
    ),
    strategy: rung(
      "strategy",
      "Look under each number and count. When we count, a bigger number comes later.",
      "Count what is under each number. A bigger number comes later when we count.",
      { highlight: REVEAL_QUANTITIES }
    ),
    narrowed: rung(
      "narrowed",
      "Count under one number, then the other. Tap the one with more, or Same.",
      "Count under each number. Tap the one with more, or Same.",
      { highlight: REVEAL_QUANTITIES }
    ),
    worked: rung(
      "worked",
      same
        ? `Watch: ${a} and ${b} are the same number, so tap Same. Now you try.`
        : `Watch: I count ${small}, then on to ${big}. ${big} comes later, so ${big} is bigger. Now you try.`,
      same ? `${a} and ${b} are the same. Now you try!` : `${big} is bigger than ${small}. Now you try!`,
      {
        highlight: REVEAL_QUANTITIES,
        workedExample: {
          steps: same
            ? [`Count under ${a}: ${a}.`, `Count under ${b}: ${b}.`, "They are the same, so tap Same.", "Now you try."]
            : [`Count under ${small}: ${small}.`, `Count under ${big}: ${big}.`, `${big} is more than ${small}.`, `Tap ${big}.`, "Now you try."],
        },
      }
    ),
  };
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
