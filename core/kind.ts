/**
 * The activity-kind model. A kind is one mechanic of one activity type, keyed `${type}:${variant}`;
 * an item with no `variant` is its type's original kind, `${type}:default`. Kinds key the per-family
 * tables (the tags a diagnoser can emit, the catalogue metadata in `content/kinds.ts`), the CPA tiers a
 * renderer draws, and the range band an item sits in.
 *
 * Every variant word of a wave is declared here once, up front, by the wave's foundation (Wave 1a:
 * contract `docs/curriculum/delivery/wave-0-1a.md` §2.1; Wave 1b: `wave-1b.md` E2 and §3.1 F3), so no
 * family package edits this file: a family ships a kind by adding its items and clearing the kind's
 * `pending` flag in its own generator module.
 *
 * Pure, and free of other domains: it imports only types from `./types`.
 */

import type { Activity, ActivityOf, ActivityType, CpaLevel, Expr } from "./types";

/**
 * The variant words of every activity type: the kinds that shipped before Wave 1b in catalogue order
 * (`docs/curriculum/architecture.md` §4), then Wave 1b's eight (contract `wave-1b.md` E2), appended so
 * every earlier kind keeps its place in `ALL_KINDS`. `chain` (Barrel of Monkeys) and `leap` (Leap Frog)
 * are the two kinds that shipped before the kind model; their items carry the word explicitly and their
 * ids are unchanged. Wave 1b's words:
 *   separate     Hop Off the Log (#31): frogs hop off Zen's log, how many are left?
 *   double       Pond Reflection (#36): a double or near double, the pond reflecting the bank
 *   story        Nest Story (#50): add-to and take-from stories within 10 (not "within_5_story": its
 *                skill is story problems within 10)
 *   count_on     Count On From the Bigger (#38)
 *   another_way  Another Way to Build (#53): a two-digit number with one ten broken into ones
 *   true_false   Fair Seesaw? (#43): does it balance, or which side goes down?
 *   heavier      Which Is Heavier? (#67): the seesaw measures two things
 *   spots        Jaguar Spots (#6): find the card with as many spots as Sage's
 */
export const VARIANTS = {
  ten_frame_build: ["chain", "scatter", "fill_to", "join", "separate", "double", "story"],
  number_line_jump: ["leap", "count_on_from", "decades", "count_back", "count_on"],
  make_ten: ["spill", "hidden"],
  base_ten_compose: ["bundle", "another_way"],
  balance_equation: ["turnaround", "any_slot", "true_false", "heavier"],
  compare_quantity: ["numerals", "spots"],
  fact_recall: ["within_5"],
} as const;

// Compile-time: VARIANTS lists every activity type, and nothing that is not one.
const _everyType: Record<ActivityType, readonly string[]> = VARIANTS;
const _noStrayType: [Exclude<keyof typeof VARIANTS, ActivityType>] extends [never] ? true : never = true;
void _everyType;
void _noStrayType;

/** The variant words of one activity type. */
export type VariantOf<T extends ActivityType> = (typeof VARIANTS)[T][number];

/** The kind keys of one activity type ("make_ten:default" | "make_ten:spill" | "make_ten:hidden"). */
export type KindKeyOf<T extends ActivityType> = T extends ActivityType ? `${T}:${VariantOf<T> | "default"}` : never;

/** Every kind key: each type's default kind plus each of its variants. */
export type KindKey = KindKeyOf<ActivityType>;

/** The kind of an item: `${type}:${variant}`, or `${type}:default` when it has no variant. */
export function kindKey<A extends Activity>(activity: A): KindKeyOf<A["type"]> {
  return `${activity.type}:${activity.variant ?? "default"}` as KindKeyOf<A["type"]>;
}

/** Every kind, per type in VARIANTS order: the default kind first, then each variant. */
export const ALL_KINDS: readonly KindKey[] = (Object.keys(VARIANTS) as ActivityType[]).flatMap((type) => [
  `${type}:default` as KindKey,
  ...(VARIANTS[type] as readonly string[]).map((variant) => `${type}:${variant}` as KindKey),
]);

// ---- Range bands -------------------------------------------------------------------------------

/**
 * The shared range scale every kind's ladder climbs (DreamBox-style "build to 5, 10, 20, 100, 1000").
 * The selector sorts a skill's items by band so a new kind appended to CONTENT does not jump to the
 * hardest third of the skill's ladder just by its position.
 */
export const RANGE_BANDS = [5, 10, 20, 100, 1000] as const;
export type RangeBand = (typeof RANGE_BANDS)[number];

function exprNumbers(e: Expr): number[] {
  if (typeof e === "number") return [e];
  return [e.left, e.right, e.op === "+" ? e.left + e.right : e.left - e.right];
}

/**
 * Every number an item asks the child to handle: the quantities shown, built or found. Which Is Heavier?
 * asks for none: its `left` and `right` are the hidden masses the seesaw measures, never a number the
 * child sees, so every item sits in the first band and its authored order is its ladder. Jaguar Spots'
 * `a` is the target card's count and `b` its biggest option card's, so the band holds every card.
 */
function numbersIn(activity: Activity): number[] {
  switch (activity.type) {
    case "ten_frame_build":
      return [activity.target, activity.prefill ?? 0];
    case "number_line_jump":
      return [activity.start, activity.target];
    case "make_ten":
      return [activity.whole ?? 10, activity.addend];
    case "base_ten_compose":
      return [activity.value];
    case "balance_equation":
      if (activity.variant === "heavier") return [];
      return [...exprNumbers(activity.left), ...exprNumbers(activity.right)];
    case "compare_quantity":
      return [activity.a, activity.b];
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      return [a, b, op === "+" ? a + b : a - b];
    }
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/** The smallest band holding every number the item asks the child to handle (the first band when it asks for none). */
export function rangeBand(activity: Activity): RangeBand {
  const biggest = Math.max(0, ...numbersIn(activity).map((n) => Math.abs(n)));
  const band = RANGE_BANDS.find((b) => biggest <= b);
  if (band === undefined) throw new Error(`${activity.id} reaches ${biggest}, past the largest range band (1000)`);
  return band;
}

// ---- CPA tiers ---------------------------------------------------------------------------------

/** The three tiers in CPA order: concrete story pieces, pictorial marks, the abstract number sentence. */
const CPA_ORDER: readonly CpaLevel[] = ["concrete", "pictorial", "abstract"];
const CONCRETE_PICTORIAL: readonly CpaLevel[] = ["concrete", "pictorial"];
const CONCRETE_ONLY: readonly CpaLevel[] = ["concrete"];

/**
 * The tiers each kind's renderer can draw, in CPA order. A kind is played only at these tiers: the
 * player clamps its presentation level into them (`clampTier`), and narration renders lines only for
 * them. Five spatial families and fact recall draw all three; legacy compare draws one (Counters shows
 * the bananas with their numerals and reads no tier); a scatter count has nothing to write as a
 * sentence and a spill has two unknowns where the pad holds one, so both stop at pictorial.
 *
 * Wave 1b (contract `wave-1b.md` §3.1 F3): Hop Off the Log ("7 − 2 = ?"), Pond Reflection (the pad holds
 * its reversed near doubles and doubles past ten, `tiersFor`), Another Way to Build ("34 = 20 + ?") and
 * Fair Seesaw? (the sentence and the same three buttons) draw all three. Four stop at pictorial:
 *   story     Nest Story: the sentence would name the operation the story asks the child to find (E12)
 *   count_on  Count On From the Bigger: the pad cannot show which number the child started on (E14)
 *   heavier   Which Is Heavier?: there is no number to write, only the seesaw's tilt (E9)
 *   spots     Jaguar Spots: a numeral target is cardinality (K.CC.4), not a quick look (E10)
 */
export const KIND_TIERS: Record<KindKey, readonly CpaLevel[]> = {
  "ten_frame_build:default": CPA_ORDER,
  "ten_frame_build:chain": CPA_ORDER,
  "ten_frame_build:scatter": CONCRETE_PICTORIAL,
  "ten_frame_build:fill_to": CPA_ORDER,
  "ten_frame_build:join": CPA_ORDER,
  "ten_frame_build:separate": CPA_ORDER,
  "ten_frame_build:double": CPA_ORDER,
  "ten_frame_build:story": CONCRETE_PICTORIAL, // the sentence would name the operation to find
  "number_line_jump:default": CPA_ORDER,
  "number_line_jump:leap": CPA_ORDER,
  "number_line_jump:count_on_from": CPA_ORDER,
  "number_line_jump:decades": CPA_ORDER,
  "number_line_jump:count_back": CPA_ORDER,
  "number_line_jump:count_on": CONCRETE_PICTORIAL, // the pad cannot show where counting started
  "make_ten:default": CPA_ORDER,
  "make_ten:spill": CONCRETE_PICTORIAL,
  "make_ten:hidden": CPA_ORDER,
  "base_ten_compose:default": CPA_ORDER,
  "base_ten_compose:bundle": CPA_ORDER,
  "base_ten_compose:another_way": CPA_ORDER,
  "balance_equation:default": CPA_ORDER,
  "balance_equation:turnaround": CPA_ORDER,
  "balance_equation:any_slot": CPA_ORDER,
  "balance_equation:true_false": CPA_ORDER,
  "balance_equation:heavier": CONCRETE_PICTORIAL, // there is no number, only the seesaw's tilt
  "compare_quantity:default": CONCRETE_ONLY,
  "compare_quantity:numerals": CPA_ORDER,
  "compare_quantity:spots": CONCRETE_PICTORIAL, // a numeral target is cardinality, not a quick look
  "fact_recall:default": CPA_ORDER,
  "fact_recall:within_5": CPA_ORDER,
};

/** "? − 3 = 5": the unknown is a minuend, which no pan of stones can hold (a pan cannot go below zero). */
function unknownMinuend(activity: ActivityOf<"balance_equation">): boolean {
  if (activity.unknown !== "left") return false;
  const side = activity[activity.missing];
  return typeof side !== "number" && side.op === "-";
}

/**
 * "Climb from 0 to 60 by tens": its number sentence would be "0 + 60 = ?", which prints the answer, so
 * the climb from 0 is played on the vine only (wave review, 2026-11-04).
 */
function decadesFromZero(activity: Activity): boolean {
  return activity.type === "number_line_jump" && activity.variant === "decades" && activity.start === 0;
}

/**
 * Pond Reflection's facts with no picture (contract `wave-1b.md` E13): one ten-frame holds ten, so a
 * double past ten has no board, and the board draws the smaller addend on the bank first, so a near
 * double written bigger first ("4 + 3") is the same picture as "3 + 4" and is asked on the pad only.
 */
function padOnlyDouble(activity: Activity): boolean {
  if (activity.type !== "ten_frame_build" || activity.variant !== "double") return false;
  const [first, second] = activity.addends ?? [0, 0];
  return activity.target > 10 || first > second;
}

/**
 * The tiers this item can be played at, in CPA order: its kind's tiers, except that a balance item
 * whose unknown is a minuend ("? − 3 = 5") is played only as the abstract sentence, a climb by tens
 * from 0 never as the sentence, and a double past ten or a near double written bigger first only as the
 * sentence.
 */
export function tiersFor(activity: Activity): readonly CpaLevel[] {
  if (activity.type === "balance_equation" && unknownMinuend(activity)) return ["abstract"];
  if (decadesFromZero(activity)) return CONCRETE_PICTORIAL;
  if (padOnlyDouble(activity)) return ["abstract"];
  return KIND_TIERS[kindKey(activity)];
}

/**
 * The tier to draw an item at, given the level the CPA policy asked for: that level when the item has
 * it, else the nearest tier it does have, the more concrete one on a tie (support first).
 */
export function clampTier(activity: Activity, level: CpaLevel): CpaLevel {
  const tiers = tiersFor(activity);
  if (tiers.includes(level)) return level;
  const at = CPA_ORDER.indexOf(level);
  const distance = (tier: CpaLevel) => Math.abs(CPA_ORDER.indexOf(tier) - at);
  let nearest = tiers[0];
  for (const tier of tiers) if (distance(tier) < distance(nearest)) nearest = tier; // strict: the earlier (more concrete) tier wins a tie
  return nearest;
}
