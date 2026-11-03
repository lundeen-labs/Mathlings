import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";

type Compare = ActivityOf<"compare_quantity">;

/** Beaker's two banana bunches. Compare has one presentation, so the copy ignores the tier. */
export function compareStory(_activity: Compare, _level: CpaLevel): Story {
  return {
    ask: "Ooh, two banana bunches! Which bunch has more? Or are they the same?",
    icon: "🍌",
    prop: "banana",
    pieces: "bunches",
  };
}

export function comparePraise(activity: Compare, lead: string, _level: CpaLevel): string {
  return `${lead}You looked carefully at ${activity.a} and ${activity.b}!`;
}
