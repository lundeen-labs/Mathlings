import type { SkillId } from "../core/types";

/** A school grade band: PreK, Kindergarten, Grade 1, 2 or 3. */
export type GradeBand = "PK" | "K" | "1" | "2" | "3";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
  /** The grade the skill is taught in (docs/curriculum/architecture.md §2.2). */
  grade: GradeBand;
  /**
   * The standards the skill teaches: Common Core codes (K.CC.5) or, for PreK, Head Start ELOF goals
   * (P-MATH 3). Invariant 7 (content/index.ts) requires at least one on every playable skill.
   */
  standards: string[];
}

/** Build one node: the id is written once, so it can never disagree with its key. */
const n = (id: SkillId, label: string, grade: GradeBand, standards: string[], prerequisites: SkillId[], gateway = false): [SkillId, SkillNode] => [
  id, // the key
  { id, label, prerequisites, grade, standards, ...(gateway ? { gateway } : {}) }, // the node, gateway only when true
];

/**
 * The playable skills. Prerequisites order the suggestions and the selector's start; since the
 * world opened (ALL_AREAS_OPEN) they no longer lock anything. Grades and codes follow
 * docs/curriculum/architecture.md §2.2; the wave 1a skills (count_sequence and the rest) came over
 * from `story/skills.ts` or the curriculum plan when their activities shipped.
 */
export const SKILL_DAG: Record<SkillId, SkillNode> = Object.fromEntries([
  n("number_sense.count", "Counting & cardinality", "PK", ["P-MATH 1", "K.CC.4", "K.CC.5"], [], true), // count to 5, then 10
  n("number_sense.cardinality", "Cardinality", "K", ["K.CC.4b", "K.CC.5"], ["number_sense.count"]), // the last number said is how many
  n("number_sense.count_sequence", "Count on and back", "K", ["K.CC.1", "K.CC.2"], ["number_sense.count"]), // wave 1a: count from any number, by tens
  n("number_sense.one_more_less", "One more, one less", "K", ["K.CC.4c"], ["number_sense.cardinality"]), // wave 1a: each next number is one more
  n("number_sense.compare", "Compare quantities", "K", ["K.CC.6"], ["number_sense.cardinality"]), // which group has more
  // wave 1a: compare written numerals 1 to 10 (K.CC.7). Its other prerequisite, numerals_20, ships with Trail Tracing (wave 2).
  n("number_sense.compare_numerals", "Compare written numbers", "K", ["K.CC.7"], ["number_sense.compare"]),
  n("operations.join_separate_10", "Add to and take from within 10", "K", ["K.OA.1"], ["number_sense.cardinality"]), // wave 1a: Hammock Hollow
  n("operations.story_problems_10", "Story problems within 10", "K", ["K.OA.2"], ["operations.join_separate_10"]), // wave 1a: Hammock Hollow
  n("operations.number_bonds_10", "Number bonds: two parts make a whole", "K", ["K.OA.3"], ["operations.join_separate_10"]), // wave 1a: Hammock Hollow
  // wave 1a: Hammock Hollow. Its other prerequisite, subitize, ships with Jaguar Rocks (wave 1b).
  n("fluency.within_5", "Add and subtract within 5", "K", ["K.OA.5"], ["operations.number_bonds_10"]),
  n("fluency.make_ten", "Make ten", "K", ["K.OA.4"], ["number_sense.cardinality", "operations.number_bonds_10"]), // the partner to ten
  n("fluency.add_within_20", "Add within 20", "1", ["1.OA.6"], ["fluency.make_ten"], true), // facts to 20
  n("place_value.teen", "Teen numbers as ten + ones", "K", ["K.NBT.1"], ["number_sense.cardinality"]), // 11 to 19 as ten and some ones
  n("place_value.two_digit", "Two-digit place value", "1", ["1.NBT.2"], ["place_value.teen"], true), // tens and ones to 99
  n("equality.relation", "Equal sign as a relation", "1", ["1.OA.7"], ["fluency.add_within_20"], true), // = means "the same as"
  // wave 1a: the unknown in any place (1.OA.8). Its other prerequisite, missing_addend, ships with the Coral Reef (wave 2).
  n("equality.unknown_position", "The unknown in any place", "1", ["1.OA.8"], ["equality.relation"]),
]);

export function prerequisitesOf(id: SkillId): SkillId[] {
  return SKILL_DAG[id]?.prerequisites ?? [];
}

export function isUnlocked(id: SkillId, masteredIds: ReadonlySet<SkillId>): boolean {
  return prerequisitesOf(id).every((p) => masteredIds.has(p));
}

export function hasCycle(dag: Record<SkillId, SkillNode>): boolean {
  const visiting = new Set<SkillId>();
  const done = new Set<SkillId>();

  function visit(id: SkillId): boolean {
    if (done.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const pre of dag[id]?.prerequisites ?? []) {
      if (visit(pre)) return true;
    }
    visiting.delete(id);
    done.add(id);
    return false;
  }

  return Object.keys(dag).some((id) => visit(id));
}
