import { kindKey, type Activity, type Expr, type HintStep, type SkillId } from "../core/types"; // the activity types and the kind key
import { activitySchema, assertNoTimer } from "./schema"; // the schema check and the no-timer check
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
  numberLineJumpItems,
  leapFrogItems,
  compareQuantityItems,
} from "./generators";
import { waveOneAItems } from "./kinds"; // the kinds added by curriculum wave 1a
import { producibleTags } from "../player/diagnose"; // the misconception tags a board can produce
import { CORRECTIONS } from "./misconceptions";
import { hintsFor, type ResolvedHint } from "./hintLibrary";
import { SKILL_DAG } from "../mastery/dag"; // the playable skills, with their standards
import { REGIONS } from "../rewards/catalog"; // the live places and their skills
import { isSpatialActivity } from "../manipulatives/abstractSentence"; // which kinds are drawn on a board with tiers

/** The four hint rungs every item must resolve with non-empty copy (spec §8). */
const HINT_RUNGS: HintStep[] = ["nudge", "strategy", "narrowed", "worked"];

/**
 * Build-failing hint-coverage invariant (spec §18): every rung must carry
 * non-empty `speech` AND `caption` so a pre-reader is never left without a
 * spoken cue or on-screen text. Exported so the guard can be unit-tested against
 * a hand-built (intentionally blank) rung record without a `hintsFor` seam.
 */
export function assertHintCoverage(
  hints: Record<HintStep, ResolvedHint>,
  id: string,
): void {
  for (const rung of HINT_RUNGS) {
    const h = hints[rung];
    if (!h || h.speech.trim() === "" || h.caption.trim() === "") {
      throw new Error(
        `Incomplete hint coverage for ${id}: rung "${rung}" needs non-empty speech and caption`,
      );
    }
  }
}

/** Evaluate an Expr to its numeric value. The unknown side of a balance
 *  equation is encoded in the content data as its intended answer, so both
 *  sides are fully evaluable here. */
function evalExpr(e: Expr): number {
  if (typeof e === "number") return e;
  return e.op === "+" ? e.left + e.right : e.left - e.right;
}

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    assertNoTimer(item, item.id); // invariant 4: no item may carry a clock, checked before the schema
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
    if (item.type === "balance_equation") {
      const lhs = evalExpr(item.left);
      const rhs = evalExpr(item.right);
      if (lhs !== rhs) {
        throw new Error(
          `Unbalanced balance_equation ${item.id}: left=${lhs} != right=${rhs}`,
        );
      }
    }

    // ---- Misconception closure (spec §18) ----
    const declared = item.misconceptionTags ?? [];
    // (a) Every declared tag must resolve to a child-facing correction, else a
    //     diagnosed misconception would have nothing to say.
    for (const tag of declared) {
      if (!CORRECTIONS[tag]) {
        throw new Error(
          `Missing CORRECTIONS entry for misconception tag "${tag}" declared by ${item.id}`,
        );
      }
    }
    // (b) Every tag the diagnoser CAN emit for this type must be declared, so a
    //     diagnoser can never surface a tag the item didn't carry.
    for (const producible of producibleTags(item)) { // the type's tags plus the ones this kind's fields open
      if (!declared.includes(producible)) {
        throw new Error(
          `Item ${item.id} is missing producible misconception tag "${producible}"`,
        );
      }
    }

    // ---- Hint coverage (spec §18) ----
    assertHintCoverage(hintsFor(item), item.id);
  }
}

/**
 * Kinds drawn in one presentation only, each with the reason (invariant 2 allows these). Every other
 * kind must be drawn at two or more CPA tiers: the spatial boards (story pieces, plain marks, the
 * AbstractPad sentence) and Quick Facts (dots, then the bare equation).
 */
export const SINGLE_TIER_KINDS: Readonly<Record<string, string>> = {
  "compare_quantity:default": "Bigger Bunch compares two drawn bunches by sight; Number Showdown is its abstract form.", // the concrete compare
  "compare_quantity:numerals": "Number Showdown is the abstract form of comparing; its hint shows the bananas underneath.", // the abstract compare
  "compare_quantity:numeral_vs_group": "Count and Compare is the bridge itself: one side drawn, one side written.", // the pictorial bridge
};

/** The fewest items a kind may ship with (docs/curriculum/architecture.md §4: "at least 24 per kind"). */
export const MIN_ITEMS_PER_KIND = 24;

/**
 * Kinds whose standard allows fewer distinct problems than {@link MIN_ITEMS_PER_KIND}, each with its own floor and
 * the reason (the doc's "except where the range is small"). Every other kind must reach the full floor.
 */
export const SMALL_RANGE_KINDS: Readonly<Record<string, { floor: number; reason: string }>> = {
  "make_ten:default": { floor: 9, reason: "Make Ten asks for the partner of ten: there are nine of them, 1 + 9 to 9 + 1 (K.OA.4)." }, // the nine partners of ten
  "ten_frame_build:scatter": { floor: 10, reason: "Firefly Count counts a scattered set, which K.CC.5 asks for only up to 10: one item per set of 1 to 10." }, // scattered sets stop at 10
};

/** Every kind (`type:variant`) present in the items, with the items of each. */
function kindsOf(items: readonly Activity[]): Map<string, Activity[]> {
  const kinds = new Map<string, Activity[]>(); // kind key → its items
  for (const item of items) { // group each item under its kind
    const key = kindKey(item); // "type:variant"
    kinds.set(key, [...(kinds.get(key) ?? []), item]); // append to the kind's list
  }
  return kinds; // hand back the grouped map
}

/** The distinct kinds among the items that practise any of the given skills. */
function kindsFor(items: readonly Activity[], skills: readonly SkillId[]): Set<string> {
  return new Set(items.filter((i) => i.skills.some((s) => skills.includes(s))).map(kindKey)); // each kind once
}

/**
 * The catalogue invariants of docs/curriculum/architecture.md §5.1 that look across items, not at one:
 *   1. Variety: every playable skill has at least 2 kinds, and every live place at least 3.
 *   2. CPA: every kind is drawn at 2 or more tiers, or is listed in {@link SINGLE_TIER_KINDS} with a reason.
 *   Size: every kind has at least MIN_ITEMS_PER_KIND (24) items, or its floor in SMALL_RANGE_KINDS, with the reason.
 *   7. Standards: every playable skill names at least one standard code, and every item's skills are
 *      playable skills (an item can never practise a skill the graph does not know).
 * Throws on the first breach, naming the skill, place or kind, so the build fails loudly.
 */
export function validateCatalogue(items: readonly Activity[]): void {
  for (const item of items) { // invariant 7, items side
    // invariant 7, items side: every skill an item names must be a playable skill, or the build fails
    for (const s of item.skills) if (SKILL_DAG[s] === undefined) throw new Error(`Item ${item.id} practises ${s}, which is not a playable skill in SKILL_DAG`);
  }
  for (const node of Object.values(SKILL_DAG)) { // invariants 7 (skills side) and 1 (per skill)
    if (node.standards.length === 0) throw new Error(`Skill ${node.id} names no standard code`); // invariant 7
    const kinds = kindsFor(items, [node.id]); // the kinds that practise this skill
    if (kinds.size < 2) throw new Error(`Skill ${node.id} has ${kinds.size} kind(s): every skill needs at least 2 (${[...kinds].join(", ")})`); // invariant 1
  }
  for (const region of REGIONS) { // invariant 1, per live place
    const kinds = kindsFor(items, region.skills); // the kinds a child meets in this place
    // invariant 1, per place: fewer than 3 kinds in a live place fails the build
    if (kinds.size < 3) throw new Error(`Place ${region.id} has ${kinds.size} kind(s): every place needs at least 3`);
  }
  for (const [key, kindItems] of kindsOf(items)) { // invariant 2, per kind
    const tiered = kindItems.every((i) => isSpatialActivity(i) || i.type === "fact_recall"); // drawn at three tiers
    // invariant 2, per kind: a kind not drawn at three tiers needs a reason in SINGLE_TIER_KINDS, or the build fails
    if (!tiered && SINGLE_TIER_KINDS[key] === undefined) throw new Error(`Kind ${key} is drawn at one tier and has no reason in SINGLE_TIER_KINDS`);
    const floor = SMALL_RANGE_KINDS[key]?.floor ?? MIN_ITEMS_PER_KIND; // this kind's fewest items: 24, or its small-range floor
    // the per-kind item floor: a kind with fewer items than its floor fails the build
    if (kindItems.length < floor) throw new Error(`Kind ${key} has ${kindItems.length} items: it needs at least ${floor}`);
  }
}

function assembleContent(): Activity[] {
  const items: Activity[] = [
    ...tenFrameBuildItems(),
    ...makeTenItems(),
    ...factRecallItems(),
    ...baseTenItems(),
    ...balanceEquationItems(),
    ...numberLineJumpItems(),
    ...leapFrogItems(),
    ...compareQuantityItems(),
    ...waveOneAItems(), // curriculum wave 1a: 16 kinds on the existing boards
  ];
  validateContent(items); // fail the build/import on any invalid content row
  validateCatalogue(items); // fail the build on a skill, place or kind that breaks invariants 1, 2 or 7
  return items;
}

// Validated at module load — importing this module throws on invalid content.
export const CONTENT: Activity[] = assembleContent();
