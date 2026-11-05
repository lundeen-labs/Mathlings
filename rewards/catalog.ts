import type { SkillId } from "../core/types";
import type { JungleId } from "../game/characters/types"; // a jungle companion (the region guides and friends are all from the Jungle)

/**
 * A collectible creature. Each Mathling is bound 1:1 to a skill in the DAG and
 * is earned when that skill is mastered — the reward is *contingent on genuine
 * progress*, never random. Gateway skills yield the rarer "guardian" Mathlings
 * that anchor each world-map region (spec §12). The collection is a currency
 * sink: deliberately the only persistent reward, with no variable-ratio
 * mechanics, to avoid the overjustification effect in children.
 */
export interface Mathling {
  /** Stable id (persisted in the `collection` store). */
  id: string;
  /** Display name. */
  name: string;
  /** The skill whose mastery unlocks this Mathling. */
  skill: SkillId;
  /** Short concept label for the card. */
  concept: string;
  /** World-map region (≈ skill cluster) this creature belongs to. */
  region: string;
  /** True for gateway-skill guardians (the region anchors). */
  gateway: boolean;
}

/**
 * A world-map region — a cluster of related skills (spec §12 "regions ≈ skill clusters"), shown
 * on the jungle journey map as a station with its guide from Tyler's jungle cast
 * (`docs/plans/2026-10-16-jungle-revamp.md`). The ids are stable (saved progress and the Godot
 * build key on them); the names are what the child reads.
 */
export interface Region {
  id: string;
  name: string;
  skills: SkillId[];
  /** The jungle animal who guides this station. */
  guide: JungleId;
}

export const REGIONS: Region[] = [
  // Banana Grove: counting, then counting on and back, one more and one less, comparing groups and numerals (world-design §3).
  { id: "number_meadow", name: "Banana Grove", guide: "beaker", skills: ["number_sense.count", "number_sense.count_sequence", "number_sense.cardinality", "number_sense.one_more_less", "number_sense.compare", "number_sense.compare_numerals"] },
  // Hammock Hollow (curriculum wave 1a): Zen's coconuts and the frogs on the log, adding to and taking from within 10.
  // Second on the path: number bonds come before making ten (K.OA.3 before K.OA.4).
  { id: "hammock_hollow", name: "Hammock Hollow", guide: "zen", skills: ["operations.join_separate_10", "operations.story_problems_10", "operations.number_bonds_10", "fluency.within_5"] },
  { id: "fact_forest", name: "Lily Pond", guide: "rhythm", skills: ["fluency.make_ten", "fluency.add_within_20"] }, // make ten, then facts to 20
  { id: "place_valley", name: "Tower Cliffs", guide: "atlas", skills: ["place_value.teen", "place_value.two_digit"] }, // teens, then tens and ones
  { id: "balance_bay", name: "Seesaw River", guide: "pixel", skills: ["equality.relation", "equality.unknown_position"] }, // = means the same, then the unknown anywhere
];

/**
 * One Mathling per skill node. Names are warm and concept-themed; `gateway`
 * mirrors the DAG's gateway flags so the catalog and the skill graph can't drift
 * (the catalog test asserts this).
 */
export const MATHLINGS: Mathling[] = [
  { id: "tally", name: "Tally", skill: "number_sense.count", concept: "Counting", region: "number_meadow", gateway: true },
  { id: "howmany", name: "Howmany", skill: "number_sense.cardinality", concept: "How many in all", region: "number_meadow", gateway: false },
  { id: "moreless", name: "Moreless", skill: "number_sense.compare", concept: "More & less", region: "number_meadow", gateway: false },
  { id: "tenny", name: "Tenny", skill: "fluency.make_ten", concept: "Make ten", region: "fact_forest", gateway: false },
  { id: "sumo", name: "Sumo", skill: "fluency.add_within_20", concept: "Adding within 20", region: "fact_forest", gateway: true },
  { id: "teenie", name: "Teenie", skill: "place_value.teen", concept: "Teen numbers", region: "place_valley", gateway: false },
  { id: "rodney", name: "Rodney", skill: "place_value.two_digit", concept: "Tens & ones", region: "place_valley", gateway: true },
  { id: "equa", name: "Equa", skill: "equality.relation", concept: "The equals sign", region: "balance_bay", gateway: true },
  // Curriculum wave 1a: one Mathling per new skill. Until a creature is drawn its card shows its name only (architecture §2.3).
  { id: "hopalong", name: "Hopalong", skill: "number_sense.count_sequence", concept: "Counting on and back", region: "number_meadow", gateway: false }, // counts on from any number
  { id: "plusone", name: "Plusone", skill: "number_sense.one_more_less", concept: "One more, one less", region: "number_meadow", gateway: false }, // one more, one less
  { id: "biggo", name: "Biggo", skill: "number_sense.compare_numerals", concept: "Bigger numbers", region: "number_meadow", gateway: false }, // compares written numbers
  { id: "mystery", name: "Mystery", skill: "equality.unknown_position", concept: "The mystery number", region: "balance_bay", gateway: false }, // the unknown in any place
  { id: "dropsy", name: "Dropsy", skill: "operations.join_separate_10", concept: "Adding to and taking from", region: "hammock_hollow", gateway: false }, // coconuts in and out
  { id: "storyo", name: "Storyo", skill: "operations.story_problems_10", concept: "Story problems", region: "hammock_hollow", gateway: false }, // tells number stories
  { id: "bondy", name: "Bondy", skill: "operations.number_bonds_10", concept: "Two parts make a whole", region: "hammock_hollow", gateway: false }, // splits and joins
  { id: "fivey", name: "Fivey", skill: "fluency.within_5", concept: "Facts to 5", region: "hammock_hollow", gateway: false }, // quick facts within five
];

/** Look up the Mathling bound to a skill, if any. */
export function mathlingForSkill(skill: SkillId): Mathling | undefined {
  return MATHLINGS.find((m) => m.skill === skill);
}
