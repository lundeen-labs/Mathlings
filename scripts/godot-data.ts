/**
 * The TypeScript source of truth, flattened to the plain JSON the Godot build checks
 * itself against (godot/test/test_parity.gd). `npm run godot:data` writes it to
 * godot/data/; scripts/godot-data.test.ts fails the build when the committed files go stale.
 *
 * Pure: no filesystem access, so the export script and the drift guard share one builder.
 */

import type { Activity } from "../core/types";
import { CONTENT } from "../content";
import { praiseFor, storyFor } from "../game/story";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";

interface SkillRecord {
  skill_id: string;
  label: string;
  prerequisite_skill_ids: string[];
  is_gateway: boolean;
  region_id: string;
}

interface RegionRecord {
  region_id: string;
  region_name: string;
  skill_ids: string[];
}

interface SkillsExport {
  skills: SkillRecord[];
  regions: RegionRecord[];
}

interface StoryRecord {
  activity_id: string;
  activity_type: Activity["type"];
  skill_ids: string[];
  /** The type-specific fields exactly as the TypeScript Activity carries them. */
  parameters: Record<string, unknown>;
  story_ask: string;
  first_try_praise: string;
  retry_praise: string;
}

interface StoryExport {
  activities: StoryRecord[];
}

interface GodotData {
  "skills.json": SkillsExport;
  "story.json": StoryExport;
}

/** Fields every Activity shares; everything else is a type-specific parameter. */
const SHARED_FIELDS = new Set(["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags"]);

/**
 * The items the Godot build plays: the seven original kinds, the ones without a `variant`. The curriculum
 * waves add kinds to the React app only (docs/curriculum/architecture.md §5.3: "The Godot build stays at
 * its current 7 activities"), so the export carries exactly what Godot can draw and grade.
 */
const GODOT_TYPES: ReadonlySet<string> = new Set(["ten_frame_build", "number_line_jump", "make_ten", "base_ten_compose", "balance_equation", "compare_quantity", "fact_recall"]); // the seven types Godot draws
export const GODOT_CONTENT: readonly Activity[] = CONTENT.filter((a) => GODOT_TYPES.has(a.type) && a.variant === undefined); // the original kinds only: one of the seven types, and no variant

/** The skills the Godot build's items practise: the skill graph cut down to what Godot can teach. */
const GODOT_SKILLS: ReadonlySet<string> = new Set(GODOT_CONTENT.flatMap((a) => a.skills)); // every skill an exported item practises

export function buildSkillsExport(): SkillsExport {
  const regionOf = new Map<string, string>();
  for (const region of REGIONS) {
    for (const skill of region.skills) {
      if (regionOf.has(skill)) throw new Error(`Skill ${skill} is listed in two regions`);
      regionOf.set(skill, region.id);
    }
  }

  const skills = Object.values(SKILL_DAG) // build the skill records from the skill graph
    .filter((node) => GODOT_SKILLS.has(node.id)) // only the skills Godot's items practise
    .map((node): SkillRecord => { // turn each node into a record
      const regionId = regionOf.get(node.id); // region that lists this skill
      if (regionId === undefined) throw new Error(`Skill ${node.id} belongs to no region`); // a skill must belong to a region
      return { // the exported record
        skill_id: node.id, // skill id
        label: node.label, // display label
        prerequisite_skill_ids: node.prerequisites.filter((p) => GODOT_SKILLS.has(p)), // edges to skills Godot does not teach are dropped
        is_gateway: node.gateway === true, // true for gateway skills
        region_id: regionId, // region id
      };
    });

  for (const skill of regionOf.keys()) {
    if (!(skill in SKILL_DAG)) throw new Error(`Region lists unknown skill ${skill}`);
  }

  return {
    skills,
    regions: REGIONS.map((region) => ({
      region_id: region.id,
      region_name: region.name,
      skill_ids: region.skills.filter((s) => GODOT_SKILLS.has(s)), // the region's skills Godot teaches
    })).filter((region) => region.skill_ids.length > 0), // a place with none of them (Hammock Hollow) is not in the Godot build
  };
}

export function buildStoryExport(): StoryExport {
  return {
    activities: GODOT_CONTENT.map((activity): StoryRecord => { // one story record per exported item
      const parameters: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(activity)) {
        if (!SHARED_FIELDS.has(key)) parameters[key] = value;
      }
      return {
        activity_id: activity.id,
        activity_type: activity.type,
        skill_ids: [...activity.skills],
        parameters,
        story_ask: storyFor(activity).ask,
        first_try_praise: praiseFor(activity, true),
        retry_praise: praiseFor(activity, false),
      };
    }),
  };
}

export function buildGodotData(): GodotData {
  return { "skills.json": buildSkillsExport(), "story.json": buildStoryExport() };
}

/** The exact bytes committed to godot/data/: two-space JSON, LF line endings, trailing newline. */
export function serializeGodotData(data: unknown): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}
