/**
 * Every kind's metadata and producible tags in one place, gathered from the family modules that own
 * them: each family's catalogue entries live in `generators/<family>.ts` (`<FAMILY>_KIND_META`) and
 * the tags its diagnoser can emit per kind in `player/diagnosers/<family>.ts` (`PRODUCIBLE_<FAMILY>`).
 * Both tables are typed `Record<KindKey, …>`, so a kind declared in `core/kind.ts` without an entry
 * here is a compile error.
 */

import type { Activity, SkillId } from "../core/types";
import { kindKey, type KindKey } from "../core/kind";
import { TEN_FRAME_KIND_META } from "./generators/tenFrame";
import { NUMBER_LINE_KIND_META } from "./generators/numberLine";
import { MAKE_TEN_KIND_META } from "./generators/makeTen";
import { BASE_TEN_KIND_META } from "./generators/baseTen";
import { BALANCE_KIND_META } from "./generators/balance";
import { COMPARE_KIND_META } from "./generators/compare";
import { FACT_KIND_META } from "./generators/fact";
import { PRODUCIBLE_TEN_FRAME } from "../player/diagnosers/tenFrame";
import { PRODUCIBLE_NUMBER_LINE, PRODUCIBLE_STRATEGIES_NUMBER_LINE } from "../player/diagnosers/numberLine";
import { PRODUCIBLE_MAKE_TEN } from "../player/diagnosers/makeTen";
import { PRODUCIBLE_BASE_TEN } from "../player/diagnosers/baseTen";
import { PRODUCIBLE_BALANCE } from "../player/diagnosers/balance";
import { PRODUCIBLE_COMPARE } from "../player/diagnosers/compare";
import { PRODUCIBLE_FACT } from "../player/diagnosers/fact";
import { answerKey } from "../player/kernel"; // Which Is Heavier?'s "same" facet is its key's "equal"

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
  /**
   * Skills this kind's items train but can never master alone, each with the reason: the mechanic is
   * not the skill itself (see {@link mastersSkill}).
   */
  supportOnly?: Partial<Record<SkillId, string>>;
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
 * fall short today, keyed by skill id or place id, each with the wave that fixes it. An exact ratchet
 * since Wave 1a's integration (contract `docs/curriculum/delivery/wave-0-1a.md` §2.3 item 12): the list
 * must equal the real violators in CONTENT, so a kind that fixes an entry deletes it in the same change,
 * and a new violator fails the test. While Wave 1b's packages land, the test runs in no-new-violator mode
 * (one predicted entry, adding to and taking from, may go stale on Hop Off the Log's branch; INT-2 makes it
 * exact again, `content/curriculum.test.ts`). Every live place has 3 kinds or more, so only skills are listed: the
 * six whose second kind comes in a later wave (Wave 1b, or a catalogue gap for Wave 2 to design), and the
 * three skills Wave 1b adds (counting on, doubles, heavier and lighter), each with one kind in 1b. Each
 * reason describes the skill once Wave 1b's kinds have landed (contract `docs/curriculum/delivery/wave-1b.md`
 * §3.1 F2).
 */
export const VARIETY_PENDING: Readonly<Record<string, VarietyPending>> = {
  "number_sense.subitize": { wave: "2", reason: "one kind, Jaguar Spots (#6); Peek Basket (#5) in Wave 2" },
  "operations.join_separate_10": { wave: "1b", reason: "Hop On the Log (#30) in 1a, Hop Off the Log (#31) in 1b" },
  "operations.story_problems_10": {
    wave: "2",
    reason: "one kind, Nest Story (#50); Hop On the Log's \"how many now?\" (#30) or #45 is the second",
  },
  "number_sense.compare_numerals": { wave: "2", reason: "design gap: the catalogue gives it one kind, Number Showdown (#15)" },
  "fluency.within_5": { wave: "2", reason: "design gap: the catalogue gives it one kind, Five-Finger Facts (#28)" },
  "equality.unknown_position": { wave: "2", reason: "design gap: the catalogue gives it one kind, Mystery Stone (#44)" },
  // Wave 1b's three new skills (contract wave-1b.md E3): each gets one kind in 1b.
  "fluency.count_on": { wave: "2", reason: "design gap: one kind, Count On From the Bigger (#38)" },
  "fluency.doubles_near": { wave: "2", reason: "design gap: one kind, Pond Reflection (#36); a fact_recall:doubles kind is the cheap second" },
  "measurement.attributes": { wave: "3", reason: "one kind, Which Is Heavier? (#67); the Wave 3 measurement families add the second" },
};

/**
 * Invariant 1 counts every kind that trains a skill, supporting kinds included. These skills meet it but
 * have one kind that can master them (`mastersSkill`): the others only support them. An exact ratchet
 * like {@link VARIETY_PENDING} (fix-verify, 2026-11-05): the list must equal the skills with items, not
 * already in `VARIETY_PENDING`, that have fewer than {@link MIN_KINDS_PER_SKILL} mastering kinds.
 */
export const ONE_MASTERING_KIND: Readonly<Record<string, VarietyPending>> = {
  "fluency.make_ten": {
    wave: "2",
    reason: "Make Ten (#26) masters it; Under the Leaf's wholes of ten only support it; Make a Ten First (#37) is the second",
  },
  "number_sense.compare": {
    wave: "2",
    reason: "Bigger Bunch (#13) masters it; Number Showdown's bare numerals only support it; Line Them Up (#14, Pairs) is the second",
  },
  "number_sense.one_more_less": {
    wave: "2",
    reason: "One More Banana (#4) masters it; Coconut Countdown's count-backs of one only support it; design gap: no second kind in the catalogue",
  },
  "operations.number_bonds_10": {
    wave: "2",
    reason: "Under the Leaf (#33) masters it; Coconut Spill is one guess in two and only supports it; Bond Nest (#34, NumberBond) is the second",
  },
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

/**
 * Every strategy tag (`player/strategy.ts` `strategyOf`) a kind can emit, gathered from the family
 * modules' `PRODUCIBLE_STRATEGIES_<FAMILY>` rows; a kind that names no strategy has no row. A strategy
 * tag is never a misconception tag: none is in {@link PRODUCIBLE_TAGS} or has a correction (the closure
 * test in `player/strategy.test.ts`).
 */
export const PRODUCIBLE_STRATEGIES: Partial<Record<KindKey, readonly string[]>> = {
  ...PRODUCIBLE_STRATEGIES_NUMBER_LINE,
};

/**
 * Range facets (contract wave-1b.md E24): for a skill whose evidence comes from one kind, how its items
 * divide, so that mastery needs one own first-try solve in each facet present among its own items
 * (`mastery/evidence.ts` `rangeShown`), besides the four-item range. Each function names an item's facet,
 * or undefined for an item outside the facets (another kind's). No Wave 1a skill has facets.
 *   story_problems_10  "add" (more birds fly in) or "take" (some fly away)
 *   doubles_near       "double" (n + n) or "near" (n + n+1, either order)
 *   count_on           "bigger-first" or "smaller-first", as the sum is written (only efficient starts
 *                      solve counting on, `STRATEGY_EVIDENCE`)
 *   attributes         "heavier", "lighter" or "same" (two of the same mass, whatever the ask)
 *   subitize           "scattered" or "structured", the target card's form
 */
export const RANGE_FACETS: Partial<Record<SkillId, (a: Activity) => string | undefined>> = {
  "operations.story_problems_10": (a) =>
    a.type === "ten_frame_build" && a.prefill !== undefined ? (a.target > a.prefill ? "add" : "take") : undefined,
  "fluency.doubles_near": (a) =>
    a.type === "ten_frame_build" && a.addends !== undefined ? (a.addends[0] === a.addends[1] ? "double" : "near") : undefined,
  "fluency.count_on": (a) =>
    a.type === "number_line_jump" && a.step !== undefined ? (a.start > a.step ? "bigger-first" : "smaller-first") : undefined,
  "measurement.attributes": (a) =>
    a.type === "balance_equation" && a.ask !== undefined ? (answerKey(a) === "equal" ? "same" : a.ask) : undefined,
  "number_sense.subitize": (a) =>
    a.type === "compare_quantity" && a.targetForm !== undefined ? (a.targetForm === "scatter" ? "scattered" : "structured") : undefined,
};

/**
 * The facet lookup `rangeShown` reads (`mastery/evidence.ts` `FacetOf`: skill and item id to facet), over
 * the given items (the session passes all of CONTENT). Built here from {@link RANGE_FACETS} rather than
 * from CONTENT directly: `content/index.ts` imports this module and validates with its tables as it loads,
 * so this module cannot import CONTENT back.
 */
export function facetLookup(items: readonly Activity[]): (skill: SkillId, id: string) => string | undefined {
  const byId = new Map(items.map((a) => [a.id, a] as const));
  return (skill, id) => {
    const facet = RANGE_FACETS[skill];
    const item = byId.get(id);
    return facet === undefined || item === undefined ? undefined : facet(item);
  };
}

/** Every tag the diagnosers can emit for this item's kind. */
export function producibleTags(activity: Activity): readonly string[] {
  return PRODUCIBLE_TAGS[kindKey(activity)];
}

/**
 * Whether a right answer on this item can master `skill`: the skill is the item's home (its first skill),
 * and its kind is not marked `supportOnly` for it. An item that also trains a skill homed elsewhere
 * (Number Showdown's numerals beside comparing two groups, Under the Leaf's wholes of ten beside making
 * ten) is evidence for that skill, but the skill is mastered only with a right answer on a kind of its
 * own (`mastery/evidence.ts` `rangeShown`; wave review, 2026-11-04).
 */
export function mastersSkill(activity: Activity, skill: SkillId): boolean {
  return activity.skills[0] === skill && KIND_META[kindKey(activity)].supportOnly?.[skill] === undefined;
}
