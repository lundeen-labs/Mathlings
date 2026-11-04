import type { ActivityOf, CpaLevel } from "../../core/types";
import { answerKey } from "../../player/kernel";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";
import { onBoard } from "./tenFrame"; // a warm-up on another place's cells names that board

type MakeTen = ActivityOf<"make_ten">;

/**
 * Rhythm's raft of coconuts, filled up to ten; dots in the ten-frame when drawn. The two number-bond
 * kinds live at Hammock Hollow, so Zen asks for them, slowly ("Mmm, slowly." is Zen's sound): Under the
 * Leaf (bananas, some hidden under a leaf) and Coconut Spill (coconuts in two shells). Their copy names
 * the item's own whole, never ten.
 */
export function makeTenStory(activity: MakeTen, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (activity.variant === "hidden") return underTheLeafStory(activity.whole ?? 10, level);
  if (activity.variant === "spill") return coconutSpillStory(activity.whole ?? 10, level);
  if (level === "pictorial") {
    return {
      ask: `${activity.addend} ${plural(activity.addend, "dot is", "dots are")} in the ten-frame. Add dots to fill it up to 10!`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Plip, plop! ${activity.addend} ${plural(activity.addend, "coconut is", "coconuts are")} ${onBoard(activity, "on my raft")}. Add more to fill it up to 10!`,
    icon: "🥥",
    prop: "coconut",
    pieces: "coconuts",
  };
}

/** Under the Leaf: how many of the whole are hiding? The child puts that many on the leaf. */
function underTheLeafStory(whole: number, level: CpaLevel): Story {
  if (level === "pictorial") {
    return {
      ask: `${whole} dots in all. How many are under the leaf? Put that many dots on it.`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Mmm, slowly. I have ${whole} bananas in all. How many hide under the leaf? Put that many on it!`,
    icon: "🍃",
    prop: "banana",
    pieces: "bananas",
  };
}

/** Coconut Spill: move the pieces between the two shells (groups) to make the whole another way. */
function coconutSpillStory(whole: number, level: CpaLevel): Story {
  if (level === "pictorial") {
    return {
      ask: `${whole} dots in two groups. Move some to make ${whole} a new way!`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Mmm, slowly. ${whole} coconuts sit in my two shells. Move some to make ${whole} a new way!`,
    icon: "🥥",
    prop: "coconut",
    pieces: "coconuts",
  };
}

export function makeTenPraise(activity: MakeTen, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const whole = activity.whole ?? 10;
  // The praise cannot see which split the child made, so it names the step: a new way to make the whole.
  if (activity.variant === "spill") return `${lead}You found a new way to make ${whole}!`;
  if (activity.variant === "hidden") return `${lead}${activity.addend} and ${answerKey(activity)} make ${whole}!`;
  return `${lead}${activity.addend} and ${answerKey(activity)} make 10!`;
}
