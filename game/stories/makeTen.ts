import type { ActivityOf, CpaLevel } from "../../core/types";
import { answerKey } from "../../player/kernel";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";

type MakeTen = ActivityOf<"make_ten">;

/** Rhythm's raft of coconuts, filled up to ten; dots in the ten-frame when drawn. */
export function makeTenStory(activity: MakeTen, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (level === "pictorial") {
    return {
      ask: `${activity.addend} ${plural(activity.addend, "dot is", "dots are")} in the ten-frame. Add dots to fill it up to 10!`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Plip, plop! ${activity.addend} ${plural(activity.addend, "coconut is", "coconuts are")} on my raft. Add more to fill it up to 10!`,
    icon: "🥥",
    prop: "coconut",
    pieces: "coconuts",
  };
}

export function makeTenPraise(activity: MakeTen, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  return `${lead}${activity.addend} and ${answerKey(activity)} make 10!`;
}
