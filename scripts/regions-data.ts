/**
 * The live Jungle regions (`rewards/catalog.ts` REGIONS), in map order, as plain JSON for the plain
 * JavaScript and e2e code that walks every station: the phone-fit probe (`e2e/fit-probe.mjs`) and the
 * play-together cards spec (`e2e/features.spec.ts`). `npm run godot:data` writes it to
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
}

export interface RegionsExport {
  regions: RegionEntry[];
}

export function buildRegionsExport(): RegionsExport {
  return { regions: REGIONS.map((region) => ({ id: region.id, name: region.name, guide: region.guide })) };
}
