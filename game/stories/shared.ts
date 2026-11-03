import type { Story } from "../story";
import {
  abstractSentence,
  correctEntry,
  filledSentence,
  type SpatialActivity,
} from "../../manipulatives/abstractSentence";

/** "banana" for one, "bananas" for more. */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** The ask at the abstract tier, the same for every spatial family: the number in the box. */
export function abstractStory(): Story {
  return { ask: "Can you help me? What number goes in the box?", icon: "🔢", prop: "plain", pieces: "numbers" };
}

/** The praise at the abstract tier: it names the step and shows the finished sentence. */
export function abstractPraise(activity: SpatialActivity, lead: string): string {
  const sentence = filledSentence(abstractSentence(activity), correctEntry(activity));
  return `${lead}You found the missing number: ${sentence}!`;
}
