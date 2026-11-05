/**
 * The live Jungle regions (`rewards/catalog.ts` REGIONS), in map order, as plain JSON for the plain
 * JavaScript and e2e code that walks every station: the phone-fit probe (`e2e/fit-probe.mjs`, which also
 * seeds a returning child from each region's skills) and the play-together cards and map specs
 * (`e2e/features.spec.ts`, `e2e/map.spec.ts`). `npm run godot:data` writes it to
 * `scripts/regions.json`; `scripts/regions-data.test.ts` fails when the committed file goes stale. It is
 * not the Godot export (`godot/data/skills.json` is projected onto Godot's four regions; this is all six).
 *
 * Pure: no filesystem access.
 */

import { REGIONS } from "../rewards/catalog";

interface RegionEntry {
  /** The stable region id ("number_meadow"): the station's `region-<id>` test id. */
  id: string;
  /** What the child hears ("Banana Grove"). */
  name: string;
  /** Its host's sprite. */
  guide: string;
  /**
   * The skills it teaches, in teaching order, with items or not yet (Wave 1b F2): the fit probe seeds a
   * returning child from them instead of a hard-coded list, so a skill a later wave adds is seeded too.
   */
  skills: string[];
}

export interface RegionsExport {
  regions: RegionEntry[];
}

export function buildRegionsExport(): RegionsExport {
  return { regions: REGIONS.map((region) => ({ id: region.id, name: region.name, guide: region.guide, skills: [...region.skills] })) };
}
