import type { Activity, CpaLevel, Expr } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_BALANCE } from "../../player/diagnosers/balance";

/** The balance family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const BALANCE_KIND_META: Record<KindKeyOf<"balance_equation">, KindMeta> = {
  "balance_equation:default": { name: "Make It Balance", row: 41 },
  "balance_equation:turnaround": { name: "Swap Sides", row: 42 },
  "balance_equation:any_slot": { name: "Mystery Stone", row: 44 },
  // Wave 1b (contract wave-1b.md E2): declared by the foundation, built by the family package.
  "balance_equation:true_false": { name: "Fair Seesaw?", row: 43, pending: true },
  "balance_equation:heavier": { name: "Which Is Heavier?", row: 67, pending: true },
};

const BALANCE_TAGS = PRODUCIBLE_BALANCE["balance_equation:default"];

export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      // Missing right hand (e.g. 2 + 3 = ?)
      items.push({
        id: `balance:${a}+${b}:r`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "right",
        skills: ["equality.relation"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.r`,
        misconceptionTags: [...BALANCE_TAGS],
      });
      // Missing left hand (e.g. ? + 3 = 5)
      items.push({
        id: `balance:${a}+${b}:l`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "left",
        skills: ["equality.relation"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.l`,
        misconceptionTags: [...BALANCE_TAGS],
      });
    }
  }
  return items;
}

type Side = "left" | "right";
type Slot = { missing: Side; unknown: Side };

/** The id's last part names where the box is: the missing side, then the operand ("rl" = right side, left operand). */
const slotCode = ({ missing, unknown }: Slot) => `${missing[0]}${unknown[0]}`;

/** Small numbers on the stones, the bigger ones as dots: the default kind's rule. */
const tierFor = (biggest: number): CpaLevel => (biggest <= 5 ? "concrete" : "pictorial");

/**
 * Swap Sides (#42, the equals sign with the turnaround fact): `a + b = b + a` with one operand of one
 * side in the box, its partner already on that side's pan. Every ordered pair of different numbers
 * with a sum up to 10, easiest first by the sum, the box moving through the four places in turn:
 * "3 + 5 = 5 + ?", "3 + 5 = ? + 3", "? + 5 = 5 + 3", "3 + ? = 5 + 3". Tagged `equality.relation`
 * only (contract §2.4: `operations.properties` lives in the Reef).
 */
function turnaroundItems(): Activity[] {
  const slots: Slot[] = [
    { missing: "right", unknown: "right" },
    { missing: "right", unknown: "left" },
    { missing: "left", unknown: "left" },
    { missing: "left", unknown: "right" },
  ];
  const items: Activity[] = [];
  for (let sum = 3; sum <= 10; sum++) {
    for (let a = 1; a < sum; a++) {
      const b = sum - a;
      if (a === b) continue; // the two parts must differ, or there is nothing to swap
      const slot = slots[items.length % slots.length];
      items.push({
        id: `balance_equation:turnaround-${a}+${b}-${slotCode(slot)}`,
        type: "balance_equation",
        variant: "turnaround",
        left: { left: a, op: "+", right: b },
        right: { left: b, op: "+", right: a },
        ...slot,
        skills: ["equality.relation"],
        cpa: tierFor(sum),
        promptAudio: `balance.turnaround.${a}.${b}.${slotCode(slot)}`,
        misconceptionTags: [...PRODUCIBLE_BALANCE["balance_equation:turnaround"]],
      });
    }
  }
  return items;
}

/**
 * Mystery Stone (#44, 1.OA.8): the box is an operand, of a sum or of a take-away, on either side of
 * the equals sign. Every fact `x + y = s` with `s` up to 10 gives one item, easiest first by `s`; the
 * shape moves through eight in turn, the sums first:
 *   "x + ? = s", "? + y = s", "s − ? = x", "s = x + ?", "s = ? + y", "x = s − ?", "? − y = x", "x = ? − y".
 * The last two have an unknown first number, which no pan can hold, so they are played only as the
 * sentence (`tiersFor`) and authored at the abstract tier. They join the turn only from a total of 6,
 * and come after the board shapes of the same total, so a child's first facts are all on the seesaw.
 */
function anySlotItems(): Activity[] {
  /** One shape: where the box is, the two sides for the fact x + y = s, and whether only the sentence can hold it. */
  type Shape = { slot: Slot; build: (x: number, y: number, s: number) => { left: Expr; right: Expr }; sentenceOnly?: true };
  const sum = (x: number, y: number): Expr => ({ left: x, op: "+", right: y });
  const takeAway = (s: number, y: number): Expr => ({ left: s, op: "-", right: y });
  const shapes: Shape[] = [
    { slot: { missing: "left", unknown: "right" }, build: (x, y, s) => ({ left: sum(x, y), right: s }) },
    { slot: { missing: "left", unknown: "left" }, build: (x, y, s) => ({ left: sum(x, y), right: s }) },
    { slot: { missing: "left", unknown: "right" }, build: (x, y, s) => ({ left: takeAway(s, y), right: x }) },
    { slot: { missing: "right", unknown: "right" }, build: (x, y, s) => ({ left: s, right: sum(x, y) }) },
    { slot: { missing: "right", unknown: "left" }, build: (x, y, s) => ({ left: s, right: sum(x, y) }) },
    { slot: { missing: "right", unknown: "right" }, build: (x, y, s) => ({ left: x, right: takeAway(s, y) }) },
    { slot: { missing: "left", unknown: "left" }, build: (x, y, s) => ({ left: takeAway(s, y), right: x }), sentenceOnly: true },
    { slot: { missing: "right", unknown: "left" }, build: (x, y, s) => ({ left: x, right: takeAway(s, y) }), sentenceOnly: true },
  ];
  const text = (e: Expr) => (typeof e === "number" ? String(e) : `${e.left}${e.op}${e.right}`);
  // A novice meets the small facts first, so those are all played on the seesaw: the sentence-only
  // shapes start at a total of SENTENCE_ONLY_FROM, and within one total they come after the board ones.
  const SENTENCE_ONLY_FROM = 6;
  const boardShapes = shapes.filter((sh) => !sh.sentenceOnly);
  const items: Activity[] = [];
  let turn = 0;
  for (let s = 2; s <= 10; s++) {
    const pool = s < SENTENCE_ONLY_FROM ? boardShapes : shapes;
    const facts: { item: Activity; sentenceOnly: boolean }[] = [];
    for (let x = 1; x < s; x++) {
      const y = s - x;
      const shape = pool[turn % pool.length];
      turn += 1;
      const { left, right } = shape.build(x, y, s);
      facts.push({
        sentenceOnly: shape.sentenceOnly === true,
        item: {
          id: `balance_equation:any_slot-${text(left)}=${text(right)}-${slotCode(shape.slot)}`,
          type: "balance_equation",
          variant: "any_slot",
          left,
          right,
          ...shape.slot,
          skills: ["equality.unknown_position"],
          cpa: shape.sentenceOnly ? "abstract" : tierFor(s),
          promptAudio: `balance.any_slot.${text(left)}.${text(right)}.${slotCode(shape.slot)}`,
          misconceptionTags: [...PRODUCIBLE_BALANCE["balance_equation:any_slot"]],
        },
      });
    }
    // A stable sort: the board shapes of this total first, in turn order, then its sentence-only ones.
    facts.sort((a, b) => Number(a.sentenceOnly) - Number(b.sentenceOnly));
    items.push(...facts.map((f) => f.item));
  }
  return items;
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged: Swap Sides, then Mystery Stone.
 */
export function balanceVariants(): Activity[] {
  return [...turnaroundItems(), ...anySlotItems()];
}
