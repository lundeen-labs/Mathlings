import type { Activity, ActivityOf, CpaLevel } from "../../core/types";
import { boardThemeFor } from "../guides";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";

type TenFrame = ActivityOf<"ten_frame_build">;

/**
 * Beaker's basket of bananas, the barrel of monkeys, Atlas's nut crates for the teens; dots when drawn.
 * The Wave 1a kinds each speak in their own place's voice: Beaker's fireflies at dusk (Firefly Count),
 * Sage's banana basket at Jaguar Rocks (One More Banana, whispered and watchful) and Zen's log at
 * Hammock Hollow (Hop On the Log, soft and slow). Firefly Count never says the count: it is the answer.
 */
export function tenFrameStory(activity: TenFrame, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  switch (activity.variant) {
    case "scatter":
      return fireflyStory(level);
    case "fill_to":
      return oneMoreStory(activity.prefill ?? 0, activity.target, level);
    case "join":
      return hopOnStory(activity.prefill ?? 0, activity.target, level);
    case "chain":
    case undefined:
      return basketStory(activity, level);
    default: {
      const _exhaustive: never = activity.variant;
      return _exhaustive;
    }
  }
}

function basketStory(activity: TenFrame, level: CpaLevel): Story {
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
    ask: `Ooh, bananas! Put ${n} ${plural(n, "banana", "bananas")} ${onBoard(activity, "in my basket")}!`,
    icon: "🍌",
    prop: "banana",
    pieces: "bananas",
  };
}

/**
 * Where the pieces go, in the words of the board they are drawn on: the item's own words on its own
 * board, else the host's (a warm-up drawn on another place's cells: Rhythm's raft at Lily Pond, Atlas's
 * crate at Tower Cliffs, Beaker's basket at Banana Grove), so the ask never names a basket over a raft.
 * The voice stays the item's guide, so another guide's board is "the raft", never "my raft". Inputs: the
 * activity and its own words. Changes nothing.
 */
export function onBoard(activity: Activity, own: string): string {
  const board = boardThemeFor(activity);
  if (board === boardThemeFor({ ...activity })) return own; // drawn on its own board (a plain copy carries no host)
  switch (board) {
    case "raft":
      return "on the raft";
    case "crate":
      return "in the crate";
    case "basket":
      return "in the basket";
    default:
      return own; // a board no other place draws keeps the item's own words
  }
}

function fireflyStory(level: CpaLevel): Story {
  if (level === "pictorial") {
    return { ask: "Let's draw it! Put the dots in the ten-frame as you count. How many are there?", icon: "✏️", prop: "dot", pieces: "dots" };
  }
  return {
    ask: "Ooh, fireflies at dusk! Tap each one into my jar as you count. How many are there?",
    icon: "✨",
    prop: "firefly",
    pieces: "fireflies",
  };
}

function oneMoreStory(prefill: number, target: number, level: CpaLevel): Story {
  if (level === "pictorial") {
    return {
      ask: `Look closely. There ${plural(prefill, "is 1 dot", `are ${prefill} dots`)}. Make it ${target}.`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Look closely. My basket has ${prefill} ${plural(prefill, "banana", "bananas")}. Can you make it ${target}?`,
    icon: "🍌",
    prop: "banana",
    pieces: "bananas",
  };
}

function hopOnStory(prefill: number, target: number, level: CpaLevel): Story {
  const added = target - prefill;
  if (level === "pictorial") {
    return {
      ask: `${prefill} ${plural(prefill, "dot is", "dots are")} in the ten-frame. Put in ${added} more.`,
      icon: "✏️",
      prop: "dot",
      pieces: "dots",
    };
  }
  return {
    ask: `Slowly now. ${prefill} little ${plural(prefill, "frog rests", "frogs rest")} on my log. Help ${added} more hop on.`,
    icon: "🐸",
    prop: "froglet",
    pieces: "frogs",
  };
}

export function tenFramePraise(activity: TenFrame, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const n = activity.target;
  const prefill = activity.prefill ?? 0;
  const pictorial = level === "pictorial";
  switch (activity.variant) {
    case "scatter":
      return `${lead}You counted ${n} ${pictorial ? plural(n, "dot", "dots") : plural(n, "firefly", "fireflies")}, one at a time!`;
    case "fill_to": {
      const piece = pictorial ? "dot" : "banana";
      return n > prefill
        ? `${lead}You added one ${piece}. One more than ${prefill} is ${n}!`
        : `${lead}You took one ${piece} away. One less than ${prefill} is ${n}!`;
    }
    case "join":
      return `${lead}${prefill} and ${n - prefill} more make ${n} ${pictorial ? plural(n, "dot", "dots") : "frogs"}!`;
    case "chain":
    case undefined:
      if (pictorial) return `${lead}You put in ${n} ${plural(n, "dot", "dots")}, one at a time!`;
      if (n > 10) return `${lead}You filled the crates with ${n} nuts, one at a time!`;
      if (activity.layout === "chain") return `${lead}You hooked ${n} ${plural(n, "monkey", "monkeys")}, one at a time!`;
      return `${lead}You put in ${n} ${plural(n, "banana", "bananas")}, one at a time!`;
    default: {
      const _exhaustive: never = activity.variant;
      return _exhaustive;
    }
  }
}
