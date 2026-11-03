/**
 * Every kind's metadata and producible tags in one place, gathered from the family modules that own
 * them: each family's catalogue entries live in `generators/<family>.ts` (`<FAMILY>_KIND_META`) and
 * the tags its diagnoser can emit per kind in `player/diagnosers/<family>.ts` (`PRODUCIBLE_<FAMILY>`).
 * Both tables are typed `Record<KindKey, …>`, so a kind declared in `core/kind.ts` without an entry
 * here is a compile error.
 */

import type { Activity } from "../core/types";
import { kindKey, type KindKey } from "../core/kind";
import { TEN_FRAME_KIND_META } from "./generators/tenFrame";
import { NUMBER_LINE_KIND_META } from "./generators/numberLine";
import { MAKE_TEN_KIND_META } from "./generators/makeTen";
import { BASE_TEN_KIND_META } from "./generators/baseTen";
import { BALANCE_KIND_META } from "./generators/balance";
import { COMPARE_KIND_META } from "./generators/compare";
import { FACT_KIND_META } from "./generators/fact";
import { PRODUCIBLE_TEN_FRAME } from "../player/diagnosers/tenFrame";
import { PRODUCIBLE_NUMBER_LINE } from "../player/diagnosers/numberLine";
import { PRODUCIBLE_MAKE_TEN } from "../player/diagnosers/makeTen";
import { PRODUCIBLE_BASE_TEN } from "../player/diagnosers/baseTen";
import { PRODUCIBLE_BALANCE } from "../player/diagnosers/balance";
import { PRODUCIBLE_COMPARE } from "../player/diagnosers/compare";
import { PRODUCIBLE_FACT } from "../player/diagnosers/fact";

/** What the content knows about a kind. */
export interface KindMeta {
  /** The kind's name in the catalogue (`docs/curriculum/architecture.md` §4). */
  name: string;
  /** Its row in the catalogue; absent for a shipped kind the catalogue does not list. */
  row?: number;
  /**
   * Declared but not built yet: the kind has no items (`validateContent` rejects one) and the
   * curriculum invariants skip it. The family package clears the flag when the kind ships.
   */
  pending?: true;
  /**
   * Why the kind is played at one CPA tier only (invariant 2 wants at least two the child can reach).
   * Set only on a kind that really reaches one tier; `content/curriculum.test.ts` rejects a stale reason.
   */
  concreteOnly?: string;
  /** A lower item floor than {@link ITEM_FLOOR}, with the reason (invariant 8). Set only below the floor. */
  minItems?: { count: number; reason: string };
}

/** Invariant 8: every shipped kind has at least this many items, unless its `minItems` says otherwise. */
export const ITEM_FLOOR = 24;

/** Invariant 1: every engine skill is trained by at least this many kinds. */
export const MIN_KINDS_PER_SKILL = 2;
/** Invariant 1: every live place offers at least this many kinds. */
export const MIN_KINDS_PER_PLACE = 3;

/** A skill or place that has fewer kinds than invariant 1 asks for, the wave that fixes it, and why. */
export interface VarietyPending {
  wave: "1a" | "1b" | "2" | "3" | "4" | "5";
  reason: string;
}

/**
 * Invariant 1 (variety: no skill is one drill, no place is one game): the skills and live places that
 * fall short today, keyed by skill id or place id. While the Wave 1a packages land, the test is "no new
 * violator": a violator must be listed here, and an entry its package has fixed may stay until INT makes
 * the list exact and prunes it (contract `docs/curriculum/delivery/wave-0-1a.md` §2.3 item 12). At INT
 * the list should hold only the six skills whose second kind comes in a later wave.
 */
export const VARIETY_PENDING: Readonly<Record<string, VarietyPending>> = {
  // Skills whose second kind lands with a Wave 1a package.
  "number_sense.compare": { wave: "1a", reason: "Number Showdown (#15, P5) is tagged compare_numerals and compare" },
  "fluency.make_ten": { wave: "1a", reason: "a number-bond kind of whole 10 (#32 or #33, P4) also trains making ten" },
  "place_value.teen": { wave: "1a", reason: "Bamboo Bundler (#52, P5) bundles teen numbers" },
  "place_value.two_digit": { wave: "1a", reason: "Bamboo Bundler (#52, P5) bundles past twenty" },
  "equality.relation": { wave: "1a", reason: "Swap Sides (#42, P4) is tagged the equals sign" },
  "number_sense.count_sequence": { wave: "1a", reason: "Start Here, Vine Climb by Tens and Coconut Countdown (#7-#9, P5)" },
  "number_sense.one_more_less": { wave: "1a", reason: "One More Banana (#4, P3) and Coconut Countdown (#9, P5)" },
  "operations.number_bonds_10": { wave: "1a", reason: "Coconut Spill and Under the Leaf (#32, #33, P4)" },
  // Skills whose second kind comes later.
  "number_sense.subitize": { wave: "2", reason: "no kind yet: Jaguar Spots (#6) ships in Wave 1b and Peek Basket (#5) after it" },
  "operations.join_separate_10": { wave: "1b", reason: "Hop On the Log (#30) in 1a, Hop Off the Log (#31) in 1b" },
  "operations.story_problems_10": { wave: "1b", reason: "Hop On the Log (#30) in 1a, Nest Story (#50) in 1b" },
  "number_sense.compare_numerals": { wave: "2", reason: "design gap: the catalogue gives it one kind, Number Showdown (#15)" },
  "fluency.within_5": { wave: "2", reason: "design gap: the catalogue gives it one kind, Five-Finger Facts (#28)" },
  "equality.unknown_position": { wave: "2", reason: "design gap: the catalogue gives it one kind, Mystery Stone (#44)" },
  // Places whose third kind lands with a Wave 1a package.
  place_valley: { wave: "1a", reason: "Bamboo Bundler (#52, P5) joins the basket's teen numbers and the base-ten blocks" },
  balance_bay: { wave: "1a", reason: "Swap Sides and Mystery Stone (#42, #44, P4) join the seesaw" },
  jaguar_rocks: { wave: "1a", reason: "opened with Wave 1a: One More Banana (P3), Coconut Countdown and Number Showdown (P5)" },
  hammock_hollow: { wave: "1a", reason: "opened with Wave 1a: Hop On the Log (P3), Coconut Spill and Under the Leaf (P4), Five-Finger Facts (P5)" },
};

export const KIND_META: Record<KindKey, KindMeta> = {
  ...TEN_FRAME_KIND_META,
  ...NUMBER_LINE_KIND_META,
  ...MAKE_TEN_KIND_META,
  ...BASE_TEN_KIND_META,
  ...BALANCE_KIND_META,
  ...COMPARE_KIND_META,
  ...FACT_KIND_META,
};

/**
 * Every tag the diagnosers can emit, per kind. Drives the content invariant that each item declares
 * its kind's list, and the closure check that `CORRECTIONS` maps every producible tag.
 */
export const PRODUCIBLE_TAGS: Record<KindKey, readonly string[]> = {
  ...PRODUCIBLE_TEN_FRAME,
  ...PRODUCIBLE_NUMBER_LINE,
  ...PRODUCIBLE_MAKE_TEN,
  ...PRODUCIBLE_BASE_TEN,
  ...PRODUCIBLE_BALANCE,
  ...PRODUCIBLE_COMPARE,
  ...PRODUCIBLE_FACT,
};

/** Every tag the diagnosers can emit for this item's kind. */
export function producibleTags(activity: Activity): readonly string[] {
  return PRODUCIBLE_TAGS[kindKey(activity)];
}
