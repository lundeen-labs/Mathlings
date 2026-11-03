/**
 * The TypeScript source of truth, flattened to the plain JSON the Godot build checks
 * itself against (godot/test/test_parity.gd), projected onto the kinds Godot plays
 * (`godotItems`). `npm run godot:data` writes it to godot/data/; scripts/godot-data.test.ts
 * fails the build when the committed files go stale.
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

/**
 * Fields every Activity shares; everything else is a type-specific parameter. `variant` names the
 * item's kind (core/kind.ts), not a parameter Godot plays.
 */
const SHARED_FIELDS = new Set(["id", "type", "variant", "skills", "cpa", "promptAudio", "misconceptionTags"]);

/**
 * The projection onto what the Godot build plays (contract `docs/curriculum/delivery/wave-0-1a.md` §2.1):
 * Godot stays at its seven original kinds, the default kind of each type. So the export holds only
 * default-kind items (no `variant`: Barrel of Monkeys, Leap Frog and every Wave 1a kind stay out), the
 * skills those items use, the prerequisite edges between those skills, and the regions that home one
 * of them, each listing only those skills. Godot's own skill graph and four regions then match by
 * construction, with no GDScript edit, however far the TypeScript curriculum grows.
 */
export function godotItems(): Activity[] {
  return CONTENT.filter((activity) => activity.variant === undefined);
}

/** The skills the exported items use, in SKILL_DAG order. */
function godotSkills(): Set<string> {
  const used = new Set(godotItems().flatMap((activity) => activity.skills));
  return new Set(Object.keys(SKILL_DAG).filter((id) => used.has(id)));
}

export function buildSkillsExport(): SkillsExport {
  const exported = godotSkills();
  const regionOf = new Map<string, string>();
  for (const region of REGIONS) {
    for (const skill of region.skills) {
      if (regionOf.has(skill)) throw new Error(`Skill ${skill} is listed in two regions`);
      regionOf.set(skill, region.id);
    }
  }
  for (const skill of regionOf.keys()) {
    if (!(skill in SKILL_DAG)) throw new Error(`Region lists unknown skill ${skill}`);
  }

  const skills = Object.values(SKILL_DAG)
    .filter((node) => exported.has(node.id))
    .map((node): SkillRecord => {
      const regionId = regionOf.get(node.id);
      if (regionId === undefined) throw new Error(`Skill ${node.id} belongs to no region`);
      return {
        skill_id: node.id,
        label: node.label,
        prerequisite_skill_ids: node.prerequisites.filter((pre) => exported.has(pre)),
        is_gateway: node.gateway === true,
        region_id: regionId,
      };
    });

  return {
    skills,
    regions: REGIONS.map((region) => ({
      region_id: region.id,
      region_name: region.name,
      skill_ids: region.skills.filter((skill) => exported.has(skill)),
    })).filter((region) => region.skill_ids.length > 0),
  };
}

export function buildStoryExport(): StoryExport {
  return {
    activities: godotItems().map((activity): StoryRecord => {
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
