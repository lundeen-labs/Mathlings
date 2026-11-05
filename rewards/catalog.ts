import type { SkillId } from "../core/types";
import type { AnimalId } from "../game/characters/types";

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
  guide: AnimalId;
}

/**
 * The live Jungle places, in map order (the Godot build and the journey map's stops key on it). Jaguar
 * Rocks and Hammock Hollow opened with Wave 1a at interim spots on the journey map, before their stages
 * are painted (`docs/curriculum/delivery/wave-0-1a.md` D1).
 */
export const REGIONS: Region[] = [
  {
    id: "number_meadow",
    name: "Banana Grove",
    guide: "beaker",
    skills: ["number_sense.count", "number_sense.count_sequence", "number_sense.cardinality", "number_sense.compare"],
  },
  // Lily Pond in teaching order (Wave 1b E4): make ten stays first, so Palette's heart is unchanged.
  { id: "fact_forest", name: "Lily Pond", guide: "rhythm", skills: ["fluency.make_ten", "fluency.count_on", "fluency.doubles_near", "fluency.add_within_20"] },
  { id: "place_valley", name: "Tower Cliffs", guide: "atlas", skills: ["place_value.teen", "place_value.two_digit"] },
  // Heavier and lighter is appended (Wave 1b E4): Palette's heart reads a place's first skill, and Equa's must stay.
  { id: "balance_bay", name: "Seesaw River", guide: "pixel", skills: ["equality.relation", "equality.unknown_position", "measurement.attributes"] },
  {
    id: "jaguar_rocks",
    name: "Jaguar Rocks",
    guide: "sage",
    skills: ["number_sense.subitize", "number_sense.one_more_less", "number_sense.compare_numerals"],
  },
  {
    id: "hammock_hollow",
    name: "Hammock Hollow",
    guide: "zen",
    skills: ["operations.join_separate_10", "operations.number_bonds_10", "operations.story_problems_10", "fluency.within_5"],
  },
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
  // Wave 1a (contract D6): the id is the lowercase name and is permanent (it is the saved key); the
  // display name may change later. Each concept is its skill's topic in `mastery/dag.ts`.
  { id: "nexty", name: "Nexty", skill: "number_sense.count_sequence", concept: "Counting from any number", region: "number_meadow", gateway: false },
  { id: "oneup", name: "Oneup", skill: "number_sense.one_more_less", concept: "One more, one less", region: "jaguar_rocks", gateway: false },
  { id: "biggie", name: "Biggie", skill: "number_sense.compare_numerals", concept: "Comparing numbers", region: "jaguar_rocks", gateway: false },
  { id: "peeka", name: "Peeka", skill: "number_sense.subitize", concept: "Quick looks", region: "jaguar_rocks", gateway: false },
  { id: "hopsy", name: "Hopsy", skill: "operations.join_separate_10", concept: "Adding & taking away", region: "hammock_hollow", gateway: false },
  { id: "fable", name: "Fable", skill: "operations.story_problems_10", concept: "Story problems", region: "hammock_hollow", gateway: false },
  { id: "bondi", name: "Bondi", skill: "operations.number_bonds_10", concept: "Two parts, one whole", region: "hammock_hollow", gateway: false },
  { id: "fivey", name: "Fivey", skill: "fluency.within_5", concept: "Facts to 5", region: "hammock_hollow", gateway: false },
  { id: "riddle", name: "Riddle", skill: "equality.unknown_position", concept: "Missing numbers", region: "balance_bay", gateway: false },
  // Wave 1b (contract E5): the same rule, appended; name-only cards until they are drawn.
  { id: "onny", name: "Onny", skill: "fluency.count_on", concept: "Counting on", region: "fact_forest", gateway: false },
  { id: "twinny", name: "Twinny", skill: "fluency.doubles_near", concept: "Doubles", region: "fact_forest", gateway: false },
  { id: "hefty", name: "Hefty", skill: "measurement.attributes", concept: "Heavier & lighter", region: "balance_bay", gateway: false },
];

/** Look up the Mathling bound to a skill, if any. */
export function mathlingForSkill(skill: SkillId): Mathling | undefined {
  return MATHLINGS.find((m) => m.skill === skill);
}
