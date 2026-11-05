/**
 * Who hosts each activity: the jungle cast from Tyler's BrainBuddies spec, mapped onto Mathlings'
 * four regions by `docs/plans/2026-10-16-jungle-revamp.md` ("The cast").
 *
 * | region id      | jungle name   | guide                | what lives there                         |
 * |----------------|---------------|----------------------|------------------------------------------|
 * | number_meadow  | Banana Grove  | Beaker the Monkey    | counting bananas, comparing bunches, hops |
 * | fact_forest    | Lily Pond     | Rhythm the Frog      | make ten with coconuts, adding within 20  |
 * | place_valley   | Tower Cliffs  | Atlas the Gorilla    | bamboo tens and nut ones, teen crates     |
 * | balance_bay    | Seesaw River  | Pixel the Chameleon  | the log seesaw with river stones          |
 *
 * Around every activity: Newton the Elephant gives the hint ladder, Echo the Parrot reads the
 * prompt again, Zen the Sloth offers a slow breath on a third miss and Journey the Butterfly flies
 * in when a skill is mastered.
 *
 * The region an activity belongs to comes from its skill (the same skill-to-region table the
 * world map and the session use), so the guide is always the one whose region the child entered.
 */

import type { Activity } from "../core/types";
import type { AnimalId } from "./characters";
import { REGIONS } from "../rewards/catalog";
import { makeTenBoard } from "../scenes/makeTenScene"; // which board a make-ten item is played on, defined once

export type JungleRegionId = "number_meadow" | "fact_forest" | "place_valley" | "balance_bay" | "hammock_hollow"; // the Jungle's live areas

export interface JungleRegion {
  id: JungleRegionId;
  /** The jungle name the child sees. */
  name: string;
  /** The region's host. */
  guide: AnimalId;
}

export const JUNGLE_REGIONS: Record<JungleRegionId, JungleRegion> = {
  number_meadow: { id: "number_meadow", name: "Banana Grove", guide: "beaker" },
  fact_forest: { id: "fact_forest", name: "Lily Pond", guide: "rhythm" },
  place_valley: { id: "place_valley", name: "Tower Cliffs", guide: "atlas" },
  balance_bay: { id: "balance_bay", name: "Seesaw River", guide: "pixel" },
  hammock_hollow: { id: "hammock_hollow", name: "Hammock Hollow", guide: "zen" }, // curriculum wave 1a: Zen's hollow
};

/** The patient teacher who gives every hint (spec: "Wise Elephant ... patient teacher"). */
export const HINT_GUIDE: AnimalId = "newton";
/** Offers a slow breath after a third miss (spec: "Zen the Sloth ... breathing techniques, patience"). */
export const CALMER: AnimalId = "zen";
/** Flies in when a skill is mastered (spec: "celebrates learning milestones as personal growth"). */
export const MILESTONE: AnimalId = "journey";

function isJungleRegion(id: string): id is JungleRegionId {
  return Object.hasOwn(JUNGLE_REGIONS, id);
}

/**
 * Where an activity lives by its type alone (teen ten-frames are in Tower Cliffs): the same table
 * the content's skill tags follow. The story copy is chosen by it, so the Godot build can mirror it.
 */
export function regionByType(activity: Activity): JungleRegionId {
  switch (activity.type) {
    case "ten_frame_build":
      // Frogs hop on and off Zen's log in Hammock Hollow; One More Banana (to 20 as well) and Firefly Count are
      // Banana Grove's; the original kind's teen crates are Tower Cliffs; the rest is Banana Grove.
      if (activity.variant === "join" || activity.variant === "separate") return "hammock_hollow";
      if (activity.variant === "fill_to" || activity.variant === "scatter") return "number_meadow"; // one more, one less; counting a scattered set
      return activity.target > 10 ? "place_valley" : "number_meadow";
    case "number_line_jump":
      // Banana Grove's counting kinds (counting on, by tens, back) go past 10 too; Leap Frog crosses ten at Lily Pond.
      if (activity.variant === "count_on_from" || activity.variant === "decades" || activity.variant === "count_back") return "number_meadow";
      return activity.target > 10 ? "fact_forest" : "number_meadow"; // the grove's vine and bed stay within 10
    case "compare_quantity":
      return "number_meadow";
    case "make_ten":
      // Two parts of a whole other than ten are Zen's coconuts; making ten stays at Lily Pond.
      return (activity.whole ?? 10) !== 10 ? "hammock_hollow" : "fact_forest";
    case "fact_recall":
      if (activity.variant === "within_5") return "hammock_hollow"; // Five-Finger Facts
      if (activity.variant === "missing") return "balance_bay"; // the unknown in any place lives with the seesaw
      return "fact_forest";
    case "base_ten_compose":
      return "place_valley";
    case "balance_equation":
      return "balance_bay";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The region an activity belongs to: its first skill's region, else the content table by type. */
export function regionOf(activity: Activity): JungleRegionId {
  for (const skill of activity.skills) {
    const region = REGIONS.find((r) => r.skills.includes(skill));
    if (region !== undefined && isJungleRegion(region.id)) return region.id;
  }
  return regionByType(activity);
}

/** The guide who hosts this activity. */
export function guideFor(activity: Activity): AnimalId {
  return JUNGLE_REGIONS[regionOf(activity)].guide;
}

/** Which board an activity is played on, so its slots and frame are drawn as that place. */
export type BoardTheme = "basket" | "chain" | "crate" | "raft" | "pond" | "vines" | "bed" | "stones" | "palm" | "cliff" | "river" | "jar" | "log" | "shells" | "leaf" | "bundler"; // bundler: Bamboo Bundler's rack, tie ring and loose pile; jar: Firefly Count; log: Zen's frog log; shells: Coconut Spill; leaf: Under the Leaf; stones: Start Here; palm: Coconut Countdown

/**
 * How a number-line activity is played in the place it belongs to (Tyler, 2026-10-18: every game
 * must belong to its place): at Lily Pond, Leap Frog (Rhythm leaps lily pad to lily pad); in Banana
 * Grove, Beaker swings vine to vine counting on, and counting back is Five Little Monkeys Jumping
 * on the Bed (one falls off each hop back, and the bed shows how many are still jumping).
 * The curriculum's Banana Grove kinds each have their own board: Start Here (`count_on_from`) is
 * a row of stepping stones 0 to 20 that Beaker hops along from the stone he starts on; Vine Climb
 * by Tens (`decades`) is the vine with a knot every 10; Coconut Countdown (`count_back`) is a
 * coconut palm over the stones that drops one coconut for every stone Beaker hops back.
 */
export type NumberLineTheme = "pond" | "vines" | "bed" | "stones" | "palm";

/**
 * Which number-line board an activity plays on. Input: any activity. Returns the theme: the
 * curriculum kinds by their variant, Lily Pond's lines by region, and the original Banana Grove
 * lines by the direction of the jump. A non number-line activity gets "pond" (never drawn).
 */
export function numberLineTheme(activity: Activity): NumberLineTheme {
  if (activity.type !== "number_line_jump") return "pond";
  if (activity.variant === "count_on_from") return "stones"; // Start Here: stepping stones
  if (activity.variant === "decades") return "vines"; // Vine Climb by Tens: a knot every ten
  if (activity.variant === "count_back") return "palm"; // Coconut Countdown: coconuts drop as Beaker hops back
  if (regionOf(activity) === "fact_forest") return "pond";
  return (activity.step ?? activity.target - activity.start) < 0 ? "bed" : "vines";
}

/**
 * The board for an activity: Beaker's woven banana basket, Atlas's nut crates (teen ten-frames),
 * Rhythm's coconut raft, the lily pads on the pond log, the bamboo and nut mats on Tower Cliffs, and
 * the log seesaw on Seesaw River, the glass jar Firefly Count fills, and Zen's log in Hammock Hollow
 * that frogs hop on and off.
 */
export function boardThemeFor(activity: Activity): BoardTheme {
  switch (activity.type) {
    case "ten_frame_build":
      if (activity.variant === "join" || activity.variant === "separate") return "log"; // frogs hop on and off Zen's log
      if (activity.layout === "scatter") return "jar"; // fireflies fly into a glass jar
      return activity.target > 10 ? "crate" : activity.layout === "chain" ? "chain" : "basket";
    case "make_ten":
      return makeTenBoard(activity); // Rhythm's raft of ten, Zen's two coconut shells, or the basket and the leaf
    case "number_line_jump":
      return numberLineTheme(activity);
    case "base_ten_compose":
      if (activity.loose === true) return "bundler"; // Bamboo Bundler: loose sticks, a tie ring and a bundles rack
      return "cliff";
    case "balance_equation":
      return "river";
    case "compare_quantity":
    case "fact_recall":
      return "basket";
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
