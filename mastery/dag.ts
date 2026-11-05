import type { SkillId } from "../core/types";
import type { Grade } from "../story/types";

/** The Common Core domain a skill belongs to (CC counting, OA operations, NBT base ten, MD measurement, G geometry). */
export type SkillDomain = "CC" | "OA" | "NBT" | "MD" | "G";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
  /** Its Common Core domain. */
  domain: SkillDomain;
  /** The grade band it is taught in (`docs/curriculum/architecture.md` §2.2). */
  grade: Grade;
  /** The standards it teaches: CCSS codes ("K.CC.4b") and, for PreK, the P-MATH codes. */
  standards: string[];
  /** The child-facing word for the skill: the concept on its Mathling's card and sticker. */
  topic: string;
}

/**
 * The skills the engine teaches, each homed in one live Jungle place (`rewards/catalog.ts` REGIONS).
 * The first eight shipped before the curriculum roadmap; the nine after them opened with Wave 1a
 * (`docs/curriculum/delivery/wave-0-1a.md` §3 F0.5); the last three join with Wave 1b
 * (`docs/curriculum/delivery/wave-1b.md` E3).
 *
 * Edges that differ from the doc's graph (the doc's edge in brackets):
 *   compare_numerals <- compare           [+ numerals_20, not charted yet: interim until it is]
 *   unknown_position <- relation          [+ subtraction.missing_addend, a Coral Reef skill: it can never be a
 *                                          Jungle prerequisite while unknown_position is homed in the Jungle]
 * A prerequisite with no items yet (count_on, subitize, doubles_near and attributes until their Wave 1b kinds
 * land) changes no session: `mastery/select.ts` `playableGraph` drops it.
 */
export const SKILL_DAG: Record<SkillId, SkillNode> = {
  "number_sense.count": {
    id: "number_sense.count",
    label: "Counting & cardinality",
    prerequisites: [],
    gateway: true,
    domain: "CC",
    grade: "PK",
    standards: ["P-MATH 1", "P-MATH 4", "K.CC.4", "K.CC.5"],
    topic: "Counting",
  },
  "number_sense.cardinality": {
    id: "number_sense.cardinality",
    label: "Cardinality",
    prerequisites: ["number_sense.count"],
    domain: "CC",
    grade: "K",
    standards: ["K.CC.4b", "K.CC.5"],
    topic: "How many in all",
  },
  "number_sense.compare": {
    id: "number_sense.compare",
    label: "Compare quantities",
    prerequisites: ["number_sense.cardinality"],
    domain: "CC",
    grade: "K",
    standards: ["K.CC.6"],
    topic: "More & less",
  },
  "fluency.make_ten": {
    id: "fluency.make_ten",
    label: "Make ten",
    prerequisites: ["number_sense.cardinality", "operations.number_bonds_10"],
    domain: "OA",
    grade: "K",
    standards: ["K.OA.4"],
    topic: "Make ten",
  },
  "fluency.add_within_20": {
    id: "fluency.add_within_20",
    label: "Add within 20",
    prerequisites: ["fluency.make_ten", "fluency.count_on"],
    gateway: true,
    domain: "OA",
    grade: "1",
    standards: ["1.OA.6"],
    topic: "Adding within 20",
  },
  "place_value.teen": {
    id: "place_value.teen",
    label: "Teen numbers as ten + ones",
    prerequisites: ["number_sense.cardinality"],
    domain: "NBT",
    grade: "K",
    standards: ["K.NBT.1"],
    topic: "Teen numbers",
  },
  "place_value.two_digit": {
    id: "place_value.two_digit",
    label: "Two-digit place value",
    prerequisites: ["place_value.teen"],
    gateway: true,
    domain: "NBT",
    grade: "1",
    standards: ["1.NBT.2"],
    topic: "Tens & ones",
  },
  "equality.relation": {
    id: "equality.relation",
    label: "Equal sign as a relation",
    prerequisites: ["fluency.add_within_20"],
    gateway: true,
    domain: "OA",
    grade: "1",
    standards: ["1.OA.7"],
    topic: "The equals sign",
  },

  // Wave 1a (contract F0.5): Banana Grove, Jaguar Rocks, Hammock Hollow and Seesaw River.
  "number_sense.count_sequence": {
    id: "number_sense.count_sequence",
    label: "Count forward from any number",
    prerequisites: ["number_sense.count"],
    domain: "CC",
    grade: "K",
    standards: ["K.CC.1", "K.CC.2"],
    topic: "Counting from any number",
  },
  "number_sense.one_more_less": {
    id: "number_sense.one_more_less",
    label: "One more and one less",
    prerequisites: ["number_sense.cardinality"],
    domain: "CC",
    grade: "K",
    standards: ["K.CC.4c"],
    topic: "One more, one less",
  },
  "number_sense.compare_numerals": {
    id: "number_sense.compare_numerals",
    label: "Compare two numbers",
    prerequisites: ["number_sense.compare"],
    domain: "CC",
    grade: "K",
    standards: ["K.CC.7"],
    topic: "Comparing numbers",
  },
  "number_sense.subitize": {
    id: "number_sense.subitize",
    label: "Quick looks: see how many at once",
    prerequisites: [],
    domain: "CC",
    grade: "PK",
    standards: ["P-MATH 2"],
    topic: "Quick looks",
  },
  "operations.join_separate_10": {
    id: "operations.join_separate_10",
    label: "Add to and take from within 10",
    prerequisites: ["number_sense.cardinality"],
    domain: "OA",
    grade: "K",
    standards: ["K.OA.1"],
    topic: "Adding & taking away",
  },
  "operations.story_problems_10": {
    id: "operations.story_problems_10",
    label: "Story problems within 10",
    prerequisites: ["operations.join_separate_10"],
    domain: "OA",
    grade: "K",
    standards: ["K.OA.2"],
    topic: "Story problems",
  },
  "operations.number_bonds_10": {
    id: "operations.number_bonds_10",
    label: "Number bonds: two parts make a whole",
    prerequisites: ["operations.join_separate_10"],
    domain: "OA",
    grade: "K",
    standards: ["K.OA.3"],
    topic: "Two parts, one whole",
  },
  "fluency.within_5": {
    id: "fluency.within_5",
    label: "Add and subtract within 5",
    prerequisites: ["operations.number_bonds_10", "number_sense.subitize"],
    domain: "OA",
    grade: "K",
    standards: ["K.OA.5"],
    topic: "Facts to 5",
  },
  "equality.unknown_position": {
    id: "equality.unknown_position",
    label: "Find the missing number anywhere",
    prerequisites: ["equality.relation"],
    domain: "OA",
    grade: "1",
    standards: ["1.OA.8"],
    topic: "Missing numbers",
  },

  // Wave 1b (contract E3): Lily Pond and Seesaw River.
  "fluency.count_on": {
    id: "fluency.count_on",
    label: "Count on from the bigger number",
    prerequisites: ["number_sense.count_sequence", "operations.join_separate_10"],
    domain: "OA",
    grade: "1",
    standards: ["1.OA.5"],
    topic: "Counting on",
  },
  "fluency.doubles_near": {
    id: "fluency.doubles_near",
    label: "Doubles and near doubles",
    prerequisites: ["fluency.count_on"],
    domain: "OA",
    grade: "1",
    standards: ["1.OA.6"],
    topic: "Doubles",
  },
  "measurement.attributes": {
    id: "measurement.attributes",
    label: "Heavier and lighter",
    prerequisites: [],
    domain: "MD",
    grade: "PK",
    standards: ["P-MATH 9", "K.MD.1", "K.MD.2"],
    topic: "Heavier & lighter",
  },
};

export function prerequisitesOf(id: SkillId): SkillId[] {
  return SKILL_DAG[id]?.prerequisites ?? [];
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
