import type { Activity } from "../../core/types";
import type { KindKeyOf } from "../../core/kind";
import type { KindMeta } from "../kinds";
import { PRODUCIBLE_FACT } from "../../player/diagnosers/fact";

/** The fact-recall family's kinds (see `TEN_FRAME_KIND_META` for the rules). */
export const FACT_KIND_META: Record<KindKeyOf<"fact_recall">, KindMeta> = {
  "fact_recall:default": { name: "Quick Facts", row: 27 },
  "fact_recall:within_5": { name: "Five-Finger Facts", row: 28 },
};

const FACT_TAGS = PRODUCIBLE_FACT["fact_recall:default"];

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  // 1. Addition facts within 20, easiest first (the order the skill's ladder climbs): sums to 10,
  // then the zero facts (nothing to count on), then sums past 10. Sums to 10 start pictorial (the
  // fact drawn as dots to count) and fade to the bare equation as the skill grows.
  const additions: [number, number][] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) additions.push([a, b]);
  const rank = ([a, b]: [number, number]) => (a + b > 10 ? 2 : a === 0 || b === 0 ? 1 : 0);
  additions.sort((x, y) => rank(x) - rank(y) || x[0] + x[1] - (y[0] + y[1]) || x[0] - y[0]);
  for (const [a, b] of additions) {
    items.push({
      id: `fact:${a}+${b}`,
      type: "fact_recall",
      fact: [a, "+", b],
      skills: ["fluency.add_within_20"],
      cpa: a + b <= 10 && a > 0 && b > 0 ? "pictorial" : "abstract",
      promptAudio: `fact.${a}.add.${b}`,
      misconceptionTags: [...FACT_TAGS],
    });
  }
  // 2. Subtraction facts within 20
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({
        id: `fact:${a}-${b}`,
        type: "fact_recall",
        fact: [a, "-", b],
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.sub.${b}`,
        misconceptionTags: [...FACT_TAGS],
      });
    }
  }
  return items;
}

/**
 * Five-Finger Facts at Hammock Hollow (#28, K.OA.5): every sum and difference within 5 (both numbers
 * and the answer 0 to 5; never 0 + 0 or 0 − 0), drawn on hands, as dots or as the bare fact. Each item's
 * `fact` is the same triple as the identical Quick Facts item (`fact:2+3`), so the two share one
 * spaced-review schedule (contract D4: P1's `factKey` reads the triple). Easiest first: the facts with
 * a zero or with nothing left (nothing to count), then adding two numbers by their sum, then taking
 * away (some fingers stay up), so the skill's hardest third, which decides its mastery, is real facts.
 * Every item is authored pictorial: the CPA policy moves one tier at most, so a fact authored on hands
 * could never be shown bare, and fluency is the bare fact. The hands stay one miss (or one "Show me")
 * away, and the on-ramp of a place not ready yet starts them on hands (wave review, 2026-11-04).
 */
function within5Items(): Activity[] {
  const rows: { fact: [number, "+" | "-", number]; rank: number }[] = [];
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; b <= 5 - a; b++) {
      if (a + b === 0) continue;
      rows.push({ fact: [a, "+", b], rank: a > 0 && b > 0 ? 2 : 0 });
    }
  }
  for (let a = 1; a <= 5; a++) {
    for (let b = 0; b <= a; b++) rows.push({ fact: [a, "-", b], rank: b === 0 ? 0 : b === a ? 1 : 3 });
  }
  const size = ({ fact: [a, op, b] }: { fact: [number, "+" | "-", number] }) => (op === "+" ? a + b : a);
  rows.sort((x, y) => x.rank - y.rank || size(x) - size(y) || x.fact[0] - y.fact[0] || x.fact[2] - y.fact[2]);
  return rows.map(({ fact: [a, op, b] }) => ({
    id: `fact_recall:within_5-${a}${op}${b}`,
    type: "fact_recall",
    variant: "within_5",
    fact: [a, op, b],
    skills: ["fluency.within_5"],
    cpa: "pictorial",
    promptAudio: `within5.${a}.${op === "+" ? "add" : "sub"}.${b}`,
    misconceptionTags: [...PRODUCIBLE_FACT["fact_recall:within_5"]],
  }));
}

/**
 * The items of the family's Wave 1a kinds, which CONTENT appends after every legacy family so the
 * legacy order (each skill's range ladder) is unchanged.
 */
export function factVariants(): Activity[] {
  return within5Items();
}
