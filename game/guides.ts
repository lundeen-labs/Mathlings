/**
 * Who hosts each activity: the jungle cast from Tyler's BrainBuddies spec, mapped onto Mathlings'
 * regions by `docs/plans/2026-10-16-jungle-revamp.md` ("The cast"); Jaguar Rocks and Hammock Hollow
 * joined with Wave 1a (`docs/curriculum/delivery/wave-0-1a.md` D1).
 *
 * | region id      | jungle name    | guide                | what lives there                          |
 * |----------------|----------------|----------------------|-------------------------------------------|
 * | number_meadow  | Banana Grove   | Beaker the Monkey    | counting bananas, comparing bunches, vines |
 * | fact_forest    | Lily Pond      | Rhythm the Frog      | make ten with coconuts, adding within 20   |
 * | place_valley   | Tower Cliffs   | Atlas the Gorilla    | bamboo tens and nut ones, teen crates      |
 * | balance_bay    | Seesaw River   | Pixel the Chameleon  | the log seesaw with river stones           |
 * | jaguar_rocks   | Jaguar Rocks   | Sage the Jaguar      | one more and one less, bigger numbers      |
 * | hammock_hollow | Hammock Hollow | Zen the Sloth        | adding to and taking from, number bonds    |
 *
 * Around every activity: Newton the Elephant gives the hint ladder, Echo the Parrot reads the
 * prompt again, Zen the Sloth offers a slow breath on a third miss and Journey the Butterfly flies
 * in when a skill is mastered.
 *
 * The region an activity belongs to comes from its skill (the same skill-to-region table the
 * world map and the session use), so the guide is always the one whose region the child entered.
 */

import type { Activity } from "../core/types";
import { kindKey } from "../core/kind";
import type { AnimalId } from "./characters";
import { REGIONS } from "../rewards/catalog";

export type JungleRegionId = "number_meadow" | "fact_forest" | "place_valley" | "balance_bay" | "jaguar_rocks" | "hammock_hollow";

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
  jaguar_rocks: { id: "jaguar_rocks", name: "Jaguar Rocks", guide: "sage" },
  hammock_hollow: { id: "hammock_hollow", name: "Hammock Hollow", guide: "zen" },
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
 * Where an activity lives by its kind alone (teen ten-frames are in Tower Cliffs): the same table the
 * content's skill tags follow, so it equals `regionOf` for every item (a test holds the two together).
 * The story copy is chosen by it, so the Godot build can mirror it. Each Wave 1a kind is placed by its
 * home skill (the first in its `skills`, contract §3): One More Banana and Number Showdown at Jaguar
 * Rocks; Hop On the Log, Coconut Spill, Under the Leaf and Five-Finger Facts at Hammock Hollow; the
 * three counting lines on Beaker's vines up to 20; Bamboo Bundler on the cliffs; the two balance
 * kinds on the river. Wave 1b's eight the same way (contract `wave-1b.md` E3, E4), each rule before the
 * size rules so a kind keeps its place at every size: Hop Off the Log and Nest Story at Hammock Hollow
 * (adding to and taking from, story problems); Pond Reflection and Count On From the Bigger at Lily Pond
 * (doubles, counting on); Jaguar Spots at Jaguar Rocks (quick looks); Another Way to Build on the cliffs;
 * Fair Seesaw? and Which Is Heavier? on the river.
 */
export function regionByType(activity: Activity): JungleRegionId {
  switch (activity.type) {
    case "ten_frame_build":
      if (activity.variant === "fill_to") return "jaguar_rocks"; // one more and one less, at any size
      if (activity.variant === "join") return "hammock_hollow"; // frogs hop on the log
      if (activity.variant === "separate" || activity.variant === "story") return "hammock_hollow"; // frogs hop off; the nest
      if (activity.variant === "double") return "fact_forest"; // Pond Reflection, its doubles past ten too
      if (activity.variant === "scatter") return "number_meadow"; // Firefly Count: how many, to 10
      return activity.target > 10 ? "place_valley" : "number_meadow";
    case "number_line_jump":
      // Counting on from the bigger: Rhythm's pond, whatever the sum.
      if (activity.variant === "count_on") return "fact_forest";
      // Counting on, by tens and back: Banana Grove's vines, whatever the size.
      if (activity.variant === "count_on_from" || activity.variant === "decades" || activity.variant === "count_back") return "number_meadow";
      // Leap Frog crosses ten at Lily Pond; the grove's vine and bed stay within 10.
      return activity.target > 10 ? "fact_forest" : "number_meadow";
    case "compare_quantity":
      if (activity.variant === "spots") return "jaguar_rocks"; // Sage's spot cards: quick looks
      return activity.variant === "numerals" ? "jaguar_rocks" : "number_meadow";
    case "make_ten":
      return activity.variant === "spill" || activity.variant === "hidden" ? "hammock_hollow" : "fact_forest"; // number bonds of any whole
    case "fact_recall":
      return activity.variant === "within_5" ? "hammock_hollow" : "fact_forest";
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
export type BoardTheme = "basket" | "chain" | "crate" | "raft" | "pond" | "vines" | "bed" | "cliff" | "river";

/**
 * How a number-line activity is played in the place it belongs to (Tyler, 2026-10-18: every game
 * must belong to its place): at Lily Pond, Leap Frog (Rhythm leaps lily pad to lily pad); in Banana
 * Grove, Beaker swings vine to vine counting on, and counting back is Five Little Monkeys Jumping
 * on the Bed (one falls off each hop back, and the bed shows how many are still jumping).
 */
export type NumberLineTheme = "pond" | "vines" | "bed";

export function numberLineTheme(activity: Activity): NumberLineTheme {
  if (activity.type !== "number_line_jump") return "pond";
  // Count On From the Bigger: Rhythm hops the lily pads from the bigger number, past ten as well.
  if (activity.variant === "count_on") return "pond";
  // Start Here and Vine Climb by Tens swing along Beaker's vines, past ten as well.
  if (activity.variant === "count_on_from" || activity.variant === "decades") return "vines";
  // Coconut Countdown: the bed holds ten monkeys, so a count back from past ten swings back along the vines.
  if (activity.variant === "count_back") return activity.start > 10 ? "vines" : "bed";
  if (regionOf(activity) === "fact_forest") return "pond";
  return (activity.step ?? activity.target - activity.start) < 0 ? "bed" : "vines";
}

/**
 * The host-region board override. A warm-up item from another place (the on-ramp of an area whose
 * skills are not ready yet: at Tower Cliffs, counting how many on a ten-frame) is drawn on the board
 * of the place the child is in, so it belongs to that place's scene. The container changes, and so does
 * the one phrase of the ask that names it (`stories/tenFrame.ts` `onBoard`: "in my basket" becomes "on
 * the raft" or "in the crate"); the item's pieces, the rest of its words and its guide's voice stay its
 * own. `audio/lines.ts` lists each such ask in the item's guide's voice (`shell/sessionLines.ts`
 * `hostedAskLines`), so it enters the pending-render ledger like any new line.
 *
 * The board is read where the board is drawn (`game/Stage.tsx` calls `boardThemeFor(activity)`), so the
 * host travels with the item: `hostedBy` returns a copy of the item with the same fields (it grades,
 * reads and is spoken exactly as the item) that carries the host, and `boardThemeFor` reads it. The
 * copy is remembered only as long as something holds it.
 */
const BOARD_HOSTS = new WeakMap<Activity, JungleRegionId>();

/**
 * A copy of `activity` drawn on `host`'s board (see `BOARD_HOSTS`). Inputs: the item and the region the
 * child is playing in. Returns the item itself when the host is not a Jungle region or is the item's own
 * region, else a new object with the same fields. Changes nothing.
 */
export function hostedBy(activity: Activity, host: string): Activity {
  if (!isJungleRegion(host) || host === regionOf(activity)) return activity;
  const copy: Activity = { ...activity };
  BOARD_HOSTS.set(copy, host);
  return copy;
}

/** The region whose board an item is drawn on: the host set by `hostedBy`, else the item's own region. */
export function boardHostOf(activity: Activity): JungleRegionId {
  return BOARD_HOSTS.get(activity) ?? regionOf(activity);
}

/**
 * The board of a hosted item, when the host has a board of that shape: a cell board (a ten-frame laid
 * flat, a make-ten frame) takes the host's cells (Beaker's basket, Rhythm's raft, Atlas's crates).
 * The other boards keep the item's own, because their decor is drawn by the renderer from the item
 * itself (a number line's pond, vines or bed, which its ask names) or no other place has one (the
 * bamboo mats, the seesaw). Only the default kinds take a host's cells: a Wave 1a kind draws its own
 * board round its cells (Firefly Count's meadow and jar, Under the Leaf's leaf, Coconut Spill's shells),
 * which no host theme was checked against, so it keeps its own until one is. Returns null when the item
 * keeps its own board.
 */
function hostBoard(activity: Activity, host: JungleRegionId): BoardTheme | null {
  const kind = kindKey(activity);
  const cells = (kind === "ten_frame_build:default" && activity.type === "ten_frame_build" && activity.target <= 10) || kind === "make_ten:default";
  if (!cells) return null;
  if (host === "number_meadow") return "basket";
  if (host === "fact_forest") return "raft";
  if (host === "place_valley") return "crate";
  return null; // Seesaw River has no cell board; Jaguar Rocks and Hammock Hollow are not painted yet
}

/**
 * The board for an activity: Beaker's woven banana basket, Atlas's nut crates (teen ten-frames),
 * Rhythm's coconut raft, the lily pads on the pond log, the bamboo and nut mats on Tower Cliffs, and
 * the log seesaw on Seesaw River. A warm-up hosted by another place (`hostedBy`) is drawn on that
 * place's board when it has one of the same shape.
 */
export function boardThemeFor(activity: Activity): BoardTheme {
  const host = BOARD_HOSTS.get(activity);
  const hosted = host === undefined ? null : hostBoard(activity, host);
  return hosted ?? ownBoard(activity);
}

/** The board of the place an activity belongs to. */
function ownBoard(activity: Activity): BoardTheme {
  switch (activity.type) {
    case "ten_frame_build":
      // One More Banana keeps Sage's basket at every size: its teen items are bananas, never Atlas's crates.
      if (activity.variant === "fill_to") return "basket";
      return activity.target > 10 ? "crate" : activity.layout === "chain" ? "chain" : "basket";
    case "make_ten":
      return "raft";
    case "number_line_jump":
      return numberLineTheme(activity);
    case "base_ten_compose":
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
