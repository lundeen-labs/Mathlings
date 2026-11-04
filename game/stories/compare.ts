import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";

type Compare = ActivityOf<"compare_quantity">;

/**
 * Beaker's two banana bunches: Bigger Bunch has one presentation, so its copy ignores the tier.
 * Number Showdown is Sage's, at Jaguar Rocks (sharp eyes): two numerals, and the ask follows what is
 * under them (bananas, dots, or nothing at the abstract tier).
 */
export function compareStory(activity: Compare, level: CpaLevel): Story {
  if (activity.variant === "numerals") return numeralsStory(level);
  return {
    ask: "Ooh, two banana bunches! Which bunch has more? Or are they the same?",
    icon: "🍌",
    prop: "banana",
    pieces: "bunches",
  };
}

function numeralsStory(level: CpaLevel): Story {
  const under = level === "concrete" ? " The bananas show how many." : level === "pictorial" ? " The dots show how many." : "";
  return {
    ask: `Look closely at the two numbers. Which number is bigger? Or are they the same?${under}`,
    icon: "🔢",
    prop: "banana",
    pieces: "numbers",
  };
}

export function comparePraise(activity: Compare, lead: string, _level: CpaLevel): string {
  if (activity.variant === "numerals") {
    const { a, b } = activity;
    return a === b ? `${lead}${a} and ${b} are the same number!` : `${lead}${Math.max(a, b)} is bigger than ${Math.min(a, b)}!`;
  }
  return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
}
