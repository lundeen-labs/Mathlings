/**
 * # Endless levels — procedural, tiered item generation for every activity kind
 *
 * ## Overview
 * The authored curriculum (`content/generators.ts`) is a finite pool: 9 make-ten
 * items, 37 comparisons, 50 balance equations. Once a region's skills cross the
 * mastery threshold the selector has nothing left to serve, so the game used to
 * dead-end ("Nothing to practice here right now"). This module removes the dead
 * end: for ANY activity kind and ANY difficulty tier `t ∈ ℕ` it generates a fresh,
 * schema-valid {@link Activity}, so play can continue forever.
 *
 * ## Principles
 * - **Descriptor tables, not branches.** Each kind owns an ordered array of tier
 *   descriptors (number ranges, operations, forms). Tier `t` reads row
 *   `min(t, rows − 1)`, so difficulty climbs through the table and then saturates
 *   at the renderer's physical ceiling (ten-frame ≤ 20, base-ten ≤ 99, a balance
 *   pan ≤ 16 stones, the number pad ≤ 2 digits, a number line ≤ 20 ticks).
 * - **Same contracts as authored content.** Generated items carry the producible
 *   misconception tags, map to the same skills as the curriculum, and pass
 *   `validateContent` (schema + balance + misconception closure + hint coverage);
 *   a property test sweeps tiers 0..200 for every kind.
 * - **Variety over repetition.** Draws reject any problem whose signature is in the
 *   caller's recent window; small pools fall back to "anything but the last one".
 * - **Injectable randomness.** `rand` defaults to `Math.random`; tests inject a
 *   deterministic PRNG. Nothing here seeds a global generator.
 *
 * Id format: `endless:<kind>:t<tier>:<signature>` — parsed back by
 * {@link parseEndlessId} so the attempts trace can replay the per-kind ladder.
 */

import type { Activity, ActivityType, Op, SkillId } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

/** Uniform float in [0, 1). `Math.random` in production; a seeded PRNG in tests. */
export type Rand = () => number;

/** Every endless item id starts with this, so the trace can tell it from curriculum. */
export const ENDLESS_ID_PREFIX = "endless:";

/** Kinds that can run endlessly — all seven (the registry is total over the union). */
export const ENDLESS_KINDS = [
  "ten_frame_build",
  "make_ten",
  "number_line_jump",
  "compare_quantity",
  "fact_recall",
  "base_ten_compose",
  "balance_equation",
] as const satisfies readonly ActivityType[];

/** Max draws before giving up on the no-repeat window (small pools saturate it). */
const MAX_DRAWS = 32;

// ---------------------------------------------------------------- utilities --

/** Integer uniform in [lo, hi] (inclusive). Returns lo when the range is empty. */
function int(rand: Rand, lo: number, hi: number): number {
  if (hi <= lo) return lo;
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** One element of a non-empty array. */
function pickOne<T>(rand: Rand, xs: readonly T[]): T {
  return xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))];
}

/** The tier descriptor row for tier `t` (saturating at the last row). */
function row<T>(table: readonly T[], tier: number): T {
  return table[Math.max(0, Math.min(table.length - 1, Math.floor(tier)))];
}

/** A drawn problem: the kind-specific fields plus a short signature for no-repeat. */
interface Draw<A extends Activity> {
  signature: string;
  fields: Omit<A, "id" | "cpa" | "promptAudio" | "misconceptionTags">;
  cpa: Activity["cpa"];
  audio: string;
}

type KindOf<K extends ActivityType> = Extract<Activity, { type: K }>;

// ------------------------------------------------------------ tier tables ----

/** Ten-frame build: target ranges climb from subitizable 1-5 to teen numbers. */
const TEN_FRAME_TIERS: ReadonlyArray<{ min: number; max: number }> = [
  { min: 1, max: 5 },
  { min: 3, max: 8 },
  { min: 6, max: 10 },
  { min: 8, max: 14 },
  { min: 11, max: 17 },
  { min: 13, max: 20 },
];

/** Make ten: easiest bonds first (5+5, 9+1), the "hard middle" (6+4, 7+3) last. */
const MAKE_TEN_TIERS: ReadonlyArray<readonly number[]> = [
  [5, 9, 1],
  [8, 2, 5, 9, 1],
  [7, 3, 8, 2],
  [6, 4, 7, 3],
  [6, 4, 7, 3, 8, 2, 9, 1, 5],
];

/** Number line: forward hops from 0, then counting on, then back, then to 20. */
const NUMBER_LINE_TIERS: ReadonlyArray<{
  startMin: number;
  startMax: number;
  jumpMin: number;
  jumpMax: number;
  /** Probability of a backward (subtraction) hop. */
  back: number;
  ceiling: number;
}> = [
  { startMin: 0, startMax: 0, jumpMin: 1, jumpMax: 5, back: 0, ceiling: 10 },
  { startMin: 1, startMax: 5, jumpMin: 1, jumpMax: 5, back: 0, ceiling: 10 },
  { startMin: 3, startMax: 10, jumpMin: 1, jumpMax: 5, back: 0.5, ceiling: 10 },
  { startMin: 0, startMax: 15, jumpMin: 2, jumpMax: 7, back: 0.5, ceiling: 15 },
  { startMin: 0, startMax: 20, jumpMin: 3, jumpMax: 10, back: 0.5, ceiling: 20 },
];

/** Compare: big gaps between small piles → near-misses and equalities up to 20. */
const COMPARE_TIERS: ReadonlyArray<{ min: number; max: number; gaps: readonly number[] }> = [
  { min: 1, max: 5, gaps: [3, 4] },
  { min: 1, max: 10, gaps: [2, 3] },
  { min: 1, max: 10, gaps: [0, 1, 2] },
  { min: 5, max: 15, gaps: [0, 1, 2] },
  { min: 8, max: 20, gaps: [0, 1] },
];

/** Base-ten: teens, then decades, then any two-digit number, then ones-heavy builds. */
const BASE_TEN_TIERS: ReadonlyArray<{ min: number; max: number; decadesOnly?: boolean; onesAtLeast?: number }> = [
  { min: 11, max: 19 },
  { min: 20, max: 90, decadesOnly: true },
  { min: 20, max: 59 },
  { min: 11, max: 99 },
  { min: 21, max: 99, onesAtLeast: 6 },
];

/**
 * Balance: `a + b = ?` with tiny addends → the equals sign on the LEFT
 * (`? = a + b`, the relational reading McNeil's equivalence studies target) →
 * subtraction → mostly equals-first subtraction (key ceiling 10, see BALANCE_MAX_KEY).
 */
const BALANCE_TIERS: ReadonlyArray<{
  maxPart: number;
  maxTotal: number;
  ops: readonly Op[];
  forms: ReadonlyArray<"sum-first" | "equals-first">;
}> = [
  { maxPart: 3, maxTotal: 6, ops: ["+"], forms: ["sum-first"] },
  { maxPart: 5, maxTotal: 10, ops: ["+"], forms: ["sum-first", "equals-first"] },
  { maxPart: 9, maxTotal: 10, ops: ["+"], forms: ["sum-first", "equals-first"] },
  { maxPart: 9, maxTotal: 10, ops: ["+", "-"], forms: ["sum-first", "equals-first"] },
  { maxPart: 9, maxTotal: 10, ops: ["-", "-", "+"], forms: ["equals-first", "equals-first", "sum-first"] },
];

/**
 * Answer ceiling of every balance item. The pan stacks 5 stones per row upward
 * from the plate (`discPositions`); a third row would draw through the beam, so
 * the key stays ≤ 10 and harder tiers add subtraction and the equals-first form
 * instead of bigger totals.
 */
export const BALANCE_MAX_KEY = 10;

/**
 * Fact recall tiers as small strategy functions (each returns `[a, op, b]`).
 * 0-4 stay inside the K-1 "within 20" band; 5+ are 2.NBT.B.5 two-digit facts and
 * are only reachable once place value is mastered (see {@link tierCap}).
 */
const FACT_TIERS: ReadonlyArray<(rand: Rand) => [number, Op, number]> = [
  // 0: sums to 5
  (r) => {
    const a = int(r, 0, 5);
    return [a, "+", int(r, 0, 5 - a)];
  },
  // 1: sums to 10
  (r) => {
    const a = int(r, 0, 10);
    return [a, "+", int(r, 0, 10 - a)];
  },
  // 2: subtraction within 10
  (r) => {
    const a = int(r, 2, 10);
    return [a, "-", int(r, 1, a)];
  },
  // 3: addition crossing ten (sum 11-18, both single digits)
  (r) => {
    const a = int(r, 2, 9);
    return [a, "+", int(r, Math.max(2, 11 - a), 9)];
  },
  // 4: subtraction crossing ten (teen minus single digit, answer < 10)
  (r) => {
    const a = int(r, 11, 18);
    return [a, "-", int(r, a - 9, 9)];
  },
  // 5: two-digit ± one-digit, no regrouping
  (r) => {
    const tens = int(r, 2, 8) * 10;
    const ones = int(r, 0, 8);
    if (r() < 0.5) return [tens + ones, "+", int(r, 1, 9 - ones)];
    const top = tens + int(r, 1, 9);
    return [top, "-", int(r, 1, top % 10)];
  },
  // 6: decades ± decades
  (r) => {
    if (r() < 0.5) {
      const a = int(r, 1, 8);
      return [a * 10, "+", int(r, 1, 9 - a) * 10];
    }
    const a = int(r, 2, 9);
    return [a * 10, "-", int(r, 1, a - 1) * 10];
  },
  // 7: two-digit ± one-digit WITH regrouping
  (r) => {
    if (r() < 0.5) {
      const a = int(r, 1, 8) * 10 + int(r, 2, 9);
      return [a, "+", int(r, 10 - (a % 10), 9)];
    }
    const a = int(r, 2, 9) * 10 + int(r, 0, 7);
    return [a, "-", int(r, (a % 10) + 1, 9)];
  },
  // 8+: two-digit ± two-digit within 100
  (r) => {
    if (r() < 0.5) {
      const a = int(r, 11, 78);
      return [a, "+", int(r, 11, 99 - a)];
    }
    const a = int(r, 31, 99);
    return [a, "-", int(r, 11, a - 10)];
  },
];

/** Fact tiers ≥ this index are two-digit facts (2.NBT.B.5). */
const FACT_TWO_DIGIT_TIER = 5;

// --------------------------------------------------------- kind generators --

function tenFrameDraw(tier: number, rand: Rand): Draw<KindOf<"ten_frame_build">> {
  const { min, max } = row(TEN_FRAME_TIERS, tier);
  const target = int(rand, min, max);
  const skills: SkillId[] =
    target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"];
  return {
    signature: `${target}`,
    fields: { type: "ten_frame_build", target, frames: target > 10 ? 2 : 1, skills },
    cpa: "concrete",
    audio: `build.${target}`,
  };
}

function makeTenDraw(tier: number, rand: Rand): Draw<KindOf<"make_ten">> {
  const addend = pickOne(rand, row(MAKE_TEN_TIERS, tier));
  return {
    signature: `${addend}`,
    fields: { type: "make_ten", addend, skills: ["fluency.make_ten"] },
    cpa: "concrete",
    audio: `make_ten.${addend}`,
  };
}

function numberLineDraw(tier: number, rand: Rand): Draw<KindOf<"number_line_jump">> {
  const spec = row(NUMBER_LINE_TIERS, tier);
  const back = rand() < spec.back;
  let start: number;
  let jump: number;
  if (back) {
    start = int(rand, Math.max(spec.startMin, spec.jumpMin), Math.min(spec.startMax, spec.ceiling));
    jump = int(rand, spec.jumpMin, Math.min(spec.jumpMax, start));
  } else {
    start = int(rand, spec.startMin, Math.min(spec.startMax, spec.ceiling - spec.jumpMin));
    jump = int(rand, spec.jumpMin, Math.min(spec.jumpMax, spec.ceiling - start));
  }
  const target = back ? start - jump : start + jump;
  return {
    signature: `${start}${back ? "-" : "+"}${jump}`,
    fields: {
      type: "number_line_jump",
      start,
      target,
      step: back ? -jump : jump,
      skills: ["number_sense.count"],
    },
    cpa: "pictorial",
    audio: `jump.${start}.${target}`,
  };
}

function compareDraw(tier: number, rand: Rand): Draw<KindOf<"compare_quantity">> {
  const { min, max, gaps } = row(COMPARE_TIERS, tier);
  const gap = pickOne(rand, gaps);
  // Place the smaller pile so the larger one still fits under `max`.
  const lo = int(rand, min, Math.max(min, max - gap));
  const hi = lo + gap;
  const [a, b] = rand() < 0.5 ? [lo, hi] : [hi, lo];
  return {
    signature: `${a}v${b}`,
    fields: { type: "compare_quantity", a, b, skills: ["number_sense.compare"] },
    cpa: "concrete",
    audio: `compare.${a}.${b}`,
  };
}

function factDraw(tier: number, rand: Rand): Draw<KindOf<"fact_recall">> {
  const t = Math.max(0, Math.min(FACT_TIERS.length - 1, Math.floor(tier)));
  const [a, op, b] = FACT_TIERS[t](rand);
  const skills: SkillId[] =
    t >= FACT_TWO_DIGIT_TIER ? ["fluency.add_within_20", "place_value.two_digit"] : ["fluency.add_within_20"];
  return {
    signature: `${a}${op}${b}`,
    fields: { type: "fact_recall", fact: [a, op, b], skills },
    cpa: "abstract",
    audio: `fact.${a}.${op === "+" ? "add" : "sub"}.${b}`,
  };
}

function baseTenDraw(tier: number, rand: Rand): Draw<KindOf<"base_ten_compose">> {
  const spec = row(BASE_TEN_TIERS, tier);
  let value: number;
  if (spec.decadesOnly) {
    value = int(rand, spec.min / 10, spec.max / 10) * 10;
  } else if (spec.onesAtLeast !== undefined) {
    value = int(rand, Math.floor(spec.min / 10), Math.floor(spec.max / 10)) * 10 + int(rand, spec.onesAtLeast, 9);
  } else {
    value = int(rand, spec.min, spec.max);
  }
  return {
    signature: `${value}`,
    fields: {
      type: "base_ten_compose",
      value,
      skills: value <= 19 ? ["place_value.teen"] : ["place_value.two_digit"],
    },
    cpa: "concrete",
    audio: `compose.${value}`,
  };
}

function balanceDraw(tier: number, rand: Rand): Draw<KindOf<"balance_equation">> {
  const spec = row(BALANCE_TIERS, tier);
  const op = pickOne(rand, spec.ops);
  const form = pickOne(rand, spec.forms);
  let a: number;
  let b: number;
  if (op === "+") {
    a = int(rand, 1, Math.min(spec.maxPart, spec.maxTotal - 1));
    b = int(rand, 1, Math.min(spec.maxPart, spec.maxTotal - a));
  } else {
    // Largest key is a − 1, so a ≤ maxTotal + 1 keeps the answer on the pan.
    a = int(rand, 3, Math.min(spec.maxPart + 4, spec.maxTotal + 1));
    b = int(rand, 1, a - 1); // answer a − b ≥ 1 so the child always places a stone
  }
  const key = op === "+" ? a + b : a - b;
  const expr = { left: a, op, right: b };
  const fields: Draw<KindOf<"balance_equation">>["fields"] =
    form === "sum-first"
      ? { type: "balance_equation", left: expr, right: key, missing: "right", skills: ["equality.relation"] }
      : { type: "balance_equation", left: key, right: expr, missing: "left", skills: ["equality.relation"] };
  return {
    signature: `${form === "sum-first" ? "" : "="}${a}${op}${b}`,
    fields,
    cpa: "pictorial",
    audio: `balance.${a}.${op === "+" ? "add" : "sub"}.${b}.${form === "sum-first" ? "r" : "l"}`,
  };
}

/** Strategy table: one generator per kind (exhaustive over {@link ENDLESS_KINDS}). */
const DRAWERS: { readonly [K in (typeof ENDLESS_KINDS)[number]]: (tier: number, rand: Rand) => Draw<KindOf<K>> } = {
  ten_frame_build: tenFrameDraw,
  make_ten: makeTenDraw,
  number_line_jump: numberLineDraw,
  compare_quantity: compareDraw,
  fact_recall: factDraw,
  base_ten_compose: baseTenDraw,
  balance_equation: balanceDraw,
};

/** Number of distinct descriptor rows per kind (tiers past this saturate). */
export const TIER_ROWS: Readonly<Record<ActivityType, number>> = {
  ten_frame_build: TEN_FRAME_TIERS.length,
  make_ten: MAKE_TEN_TIERS.length,
  number_line_jump: NUMBER_LINE_TIERS.length,
  compare_quantity: COMPARE_TIERS.length,
  fact_recall: FACT_TIERS.length,
  base_ten_compose: BASE_TEN_TIERS.length,
  balance_equation: BALANCE_TIERS.length,
};

/**
 * Where a kind's ladder starts once its curriculum is mastered: roughly the tier
 * the authored pool already covered, so the first endless item is not a step back.
 */
export const START_TIER: Readonly<Record<ActivityType, number>> = {
  ten_frame_build: 3,
  make_ten: 2,
  number_line_jump: 2,
  compare_quantity: 2,
  fact_recall: 3,
  base_ten_compose: 2,
  balance_equation: 2,
};

/**
 * Highest tier a kind may reach for this learner: the last distinct descriptor
 * row (past it every tier draws the same problems, so a higher rating would only
 * make the ladder slow to come back down after a struggle), further limited by
 * gates — two-digit facts need the place value gateway.
 */
export function tierCap(kind: ActivityType, mastered: ReadonlySet<SkillId>): number {
  const saturation = TIER_ROWS[kind] - 1;
  if (kind === "fact_recall" && !mastered.has("place_value.two_digit")) {
    return Math.min(saturation, FACT_TWO_DIGIT_TIER - 1);
  }
  return saturation;
}

// ------------------------------------------------------------------ public --

export interface EndlessOptions {
  rand?: Rand;
  /** Signatures (or full ids) to avoid — the caller's recent window. */
  avoid?: ReadonlySet<string>;
}

/** Build the endless id for a kind, tier and problem signature. */
export function endlessId(kind: ActivityType, tier: number, signature: string): string {
  return `${ENDLESS_ID_PREFIX}${kind}:t${Math.max(0, Math.floor(tier))}:${signature}`;
}

/** Parsed endless id, or null for curriculum ids. */
export interface EndlessIdParts {
  kind: ActivityType;
  tier: number;
  signature: string;
}

const ENDLESS_ID_RE = /^endless:([a-z_]+):t(\d+):(.+)$/;
const KIND_SET: ReadonlySet<string> = new Set(ENDLESS_KINDS);

export function parseEndlessId(id: string): EndlessIdParts | null {
  const m = ENDLESS_ID_RE.exec(id);
  if (m === null || !KIND_SET.has(m[1])) return null;
  return { kind: m[1] as ActivityType, tier: Number(m[2]), signature: m[3] };
}

/** True when an id came from this generator (vs. the authored curriculum). */
export function isEndlessId(id: string): boolean {
  return id.startsWith(ENDLESS_ID_PREFIX);
}

/**
 * Generate one endless item of `kind` at `tier`. Draws until the problem's
 * signature is outside `avoid` (up to {@link MAX_DRAWS}); a tiny pool that is
 * fully inside the window yields its last draw rather than looping.
 */
export function generateEndless(kind: ActivityType, tier: number, options: EndlessOptions = {}): Activity {
  const rand = options.rand ?? Math.random;
  const avoid = options.avoid ?? new Set<string>();
  const t = Math.max(0, Math.floor(tier));
  const drawer = DRAWERS[kind] as (tier: number, rand: Rand) => Draw<Activity>;
  let draw = drawer(t, rand);
  for (let i = 1; i < MAX_DRAWS; i += 1) {
    const id = endlessId(kind, t, draw.signature);
    if (!avoid.has(draw.signature) && !avoid.has(id)) break;
    draw = drawer(t, rand);
  }
  return {
    ...draw.fields,
    id: endlessId(kind, t, draw.signature),
    cpa: draw.cpa,
    promptAudio: draw.audio,
    misconceptionTags: PRODUCIBLE_TAGS[kind],
  } as Activity;
}
