import type { ActivityOf, CpaLevel } from "../../core/types";
import type { Story } from "../story";
import { abstractPraise, abstractStory, plural } from "./shared";

type BaseTen = ActivityOf<"base_ten_compose">;

/** Atlas's bamboo tens and nut ones; sticks of ten and single squares when drawn. */
export function baseTenStory(activity: BaseTen, level: CpaLevel): Story {
  if (level === "abstract") return abstractStory();
  if (activity.variant === "bundle") return bundleStory(activity, level);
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

/** Bamboo Bundler: only loose ones in the tray, and ten of them tie into one bundle. */
function bundleStory(activity: BaseTen, level: "concrete" | "pictorial"): Story {
  if (level === "pictorial") {
    return {
      ask: `Let's build ${activity.value} with single squares. Ten squares join into one stick of ten.`,
      icon: "✏️",
      prop: "square",
      pieces: "squares",
    };
  }
  return {
    ask: `Let's make ${activity.value} with loose bamboo sticks together. Ten sticks tie into one bundle.`,
    icon: "🎋",
    prop: "cane",
    pieces: "bamboo sticks",
  };
}

export function baseTenPraise(activity: BaseTen, lead: string, level: CpaLevel): string {
  if (level === "abstract") return abstractPraise(activity, lead);
  const tens = Math.floor(activity.value / 10);
  const ones = activity.value % 10;
  if (activity.variant === "bundle") {
    const bundles = level === "pictorial" ? `${tens} ${plural(tens, "stick", "sticks")} of ten` : `${tens} ${plural(tens, "bundle", "bundles")} of ten`;
    const loose = level === "pictorial" ? `${ones} ${plural(ones, "square", "squares")}` : `${ones} loose ${plural(ones, "stick", "sticks")}`;
    return ones === 0 ? `${lead}${bundles} ${plural(tens, "makes", "make")} ${activity.value}!` : `${lead}${bundles} and ${loose} make ${activity.value}!`;
  }
  return `${lead}${tens} ${plural(tens, "ten", "tens")} and ${ones} ${plural(ones, "one", "ones")} make ${activity.value}!`;
}
