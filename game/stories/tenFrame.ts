import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";

type TenFrame = ActivityOf<"ten_frame_build">;

/** Beaker's basket of bananas, the barrel of monkeys, Atlas's nut crates for the teens; dots when drawn. */
export function tenFrameStory(activity: TenFrame, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (level === "pictorial") {
    return {
      ask: `Let's draw it! Put ${activity.target} ${plural(activity.target, "dot", "dots")} in the ten-frame.`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  const n = activity.target;
  if (n > 10) {
    return {
      ask: `Let's fill my crates with ${n} nuts together. Ten nuts fill one crate.`,
      icon: "🥜",
      prop: "nut",
      pieces: "nuts",
    };
  }
  if (activity.layout === "chain") {
    return {
      ask: `Ooh! A barrel of monkeys! Hook ${n} ${plural(n, "monkey", "monkeys")} onto the branch!`,
      icon: "🐒",
      prop: "monkey",
      pieces: "monkeys",
    };
  }
  return {
    ask: `Ooh, bananas! Put ${n} ${plural(n, "banana", "bananas")} in my basket!`,
    icon: "🍌",
    prop: "banana",
    pieces: "bananas",
  };
}

export function tenFramePraise(activity: TenFrame, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  if (level === "pictorial") {
    return `${lead}You put in ${activity.target} ${plural(activity.target, "dot", "dots")}, one at a time!`;
  }
  const n = activity.target;
  if (n > 10) return `${lead}You filled the crates with ${n} nuts, one at a time!`;
  if (activity.layout === "chain") return `${lead}You hooked ${n} ${plural(n, "monkey", "monkeys")}, one at a time!`;
  return `${lead}You put in ${n} ${plural(n, "banana", "bananas")}, one at a time!`;
}
