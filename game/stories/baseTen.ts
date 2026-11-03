import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";

type BaseTen = ActivityOf<"base_ten_compose">;

/** Atlas's bamboo tens and nut ones; sticks of ten and single squares when drawn. */
export function baseTenStory(activity: BaseTen, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (level === "pictorial") {
    return {
      ask: `Let's build ${activity.value}! Use sticks of ten and single squares.`,
      icon: "✏️",
      prop: "stick",
      pieces: "sticks and squares",
    };
  }
  return {
    ask: `Let's build ${activity.value} together. Bamboo sticks are tens and nuts are ones.`,
    icon: "🎋",
    prop: "bamboo",
    pieces: "bamboo and nuts",
  };
}

export function baseTenPraise(activity: BaseTen, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const tens = Math.floor(activity.value / 10);
  const ones = activity.value % 10;
  return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
}
