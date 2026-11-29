import type { SkillId } from "../core/types";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
}

export const SKILL_DAG: Record<SkillId, SkillNode> = {
  "number_sense.count": { id: "number_sense.count", label: "Counting & cardinality", prerequisites: [], gateway: true },
  "number_sense.cardinality": { id: "number_sense.cardinality", label: "Cardinality", prerequisites: ["number_sense.count"] },
  "number_sense.compare": { id: "number_sense.compare", label: "Compare quantities", prerequisites: ["number_sense.cardinality"] },
  "fluency.make_ten": { id: "fluency.make_ten", label: "Make ten", prerequisites: ["number_sense.cardinality"] },
  "fluency.add_within_20": { id: "fluency.add_within_20", label: "Add within 20", prerequisites: ["fluency.make_ten"], gateway: true },
  "place_value.teen": { id: "place_value.teen", label: "Teen numbers as ten + ones", prerequisites: ["number_sense.cardinality"] },
  "place_value.two_digit": { id: "place_value.two_digit", label: "Two-digit place value", prerequisites: ["place_value.teen"], gateway: true },
  "equality.relation": { id: "equality.relation", label: "Equal sign as a relation", prerequisites: ["fluency.add_within_20"], gateway: true },
  // Coral Reef (land 2): Shell Beach and Kelp Forest. Prerequisites follow `story/skills.ts`, with the
  // Jungle's charted add-to/take-from skill replaced by the live cardinality skill it builds on.
  "subtraction.take_away_10": { id: "subtraction.take_away_10", label: "Take away within 10", prerequisites: ["number_sense.cardinality"] },
  "subtraction.part_whole": { id: "subtraction.part_whole", label: "Parts and whole", prerequisites: ["subtraction.take_away_10", "fluency.make_ten"] },
  "subtraction.missing_addend": { id: "subtraction.missing_addend", label: "Subtract as a missing part", prerequisites: ["subtraction.part_whole"] },
  "subtraction.within_20": { id: "subtraction.within_20", label: "Subtract within 20", prerequisites: ["subtraction.missing_addend", "fluency.add_within_20"], gateway: true }, // the reef's gateway (the warm-up probes the Jungle's only)
  // Toucan Treetops (the Jungle's fifth place, Palette): patterns, sorting and one-to-one matching. Ids and
  // prerequisites from `story/skills.ts` (docs/curriculum/architecture.md, PreK and K strands); no gateway.
  "number_sense.match": { id: "number_sense.match", label: "Match and count", prerequisites: [] }, // K.CC.4a
  "patterns.repeat": { id: "patterns.repeat", label: "Copy a repeating pattern", prerequisites: [] },
  "patterns.extend_create": { id: "patterns.extend_create", label: "Extend and make patterns", prerequisites: ["patterns.repeat"] },
  "patterns.growing": { id: "patterns.growing", label: "Growing patterns", prerequisites: ["patterns.extend_create", "number_sense.count"] }, // readiness for 2.NBT.2
  "data.sort_classify": { id: "data.sort_classify", label: "Sort and describe", prerequisites: ["number_sense.count"] }, // K.MD.3
};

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
