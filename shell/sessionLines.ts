/**
 * Every line the learning session speaks of its own, for narration, and where those lines lead. Today
 * that is Newton's offer in an area whose skills are not ready yet: after three first-try misses in a
 * row he offers, never forces, a place that teaches the area's warm-up skills ("Want to try Banana
 * Grove for a bit?"; `docs/curriculum/architecture.md` §3.3 step 4).
 *
 * `audio/lines.ts` lists `sessionLines()` with every other line, so each offer enters the pending-render
 * ledger and is rendered like the rest instead of staying in the on-device voice. The engine package
 * owns this module and adds its lines here, so it never edits `audio/lines.ts`. The session reads the
 * same `offerPlaceFor` and `offerLine`, so the lines listed are exactly the lines it can say.
 */

import type { SkillId } from "../core/types";
import { SKILLS_WITH_ITEMS } from "../content/index";
import { isMastered } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";
import { REGIONS } from "../rewards/catalog";
import { HOME_LAND } from "../world/graph";
import { landById, livePlaces } from "../story/lands";
import type { Place } from "../story/types";

/** Who makes the offer: Newton, who travels with the child to every place. */
export const OFFER_SPEAKER = "newton";

/** Newton's offer, naming the place. Input: the place's name. */
export function offerLine(placeName: string): string {
  return `Want to try ${placeName} for a bit?`;
}

/** The Jungle's live places (the session's regions), in story order. */
function junglePlaces(): Place[] {
  const land = landById(HOME_LAND);
  return land ? livePlaces(land) : [];
}

/** The live Jungle place a session region is (its warm-up skills live there), or undefined. */
export function junglePlace(regionId: string): Place | undefined {
  return junglePlaces().find((p) => p.id === regionId);
}

/** The region that homes a skill, when that region has something to play. */
function playableHome(skill: SkillId, playable: ReadonlySet<SkillId>): string | undefined {
  const home = REGIONS.find((r) => r.skills.includes(skill));
  if (!home || !home.skills.some((s) => playable.has(s))) return undefined;
  return home.id;
}

/**
 * The place Newton offers from an area: the home of the area's first warm-up skill the learner has not
 * mastered, else of its first warm-up skill at all; only a place with something to play, and never the
 * area itself. Inputs: the area's region id, the learner's mastery and the skills that have items.
 * Returns the place's id and name, or null when the area has no warm-up place to offer (Banana Grove,
 * the root area, has none). Changes nothing.
 */
export function offerPlaceFor(
  regionId: string,
  mastery: Readonly<MasteryState>,
  playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS,
): { placeId: string; placeName: string } | null {
  const place = junglePlace(regionId);
  if (!place) return null;
  const homes = (skills: readonly SkillId[]) =>
    skills.map((s) => playableHome(s, playable)).filter((id): id is string => id !== undefined && id !== regionId);
  const unmastered = place.warmUp.filter((s) => !isMastered(mastery[s] ?? { pKnown: 0 }));
  const placeId = homes(unmastered)[0] ?? homes(place.warmUp)[0];
  const region = REGIONS.find((r) => r.id === placeId);
  return region ? { placeId: region.id, placeName: region.name } : null;
}

/** Every place an offer can name, from any live place that has something to play. */
function offerTargets(playable: ReadonlySet<SkillId>): string[] {
  const targets = new Set<string>();
  for (const place of junglePlaces()) {
    if (!place.skills.some((s) => playable.has(s))) continue; // no session is ever served here
    for (const skill of place.warmUp) {
      const home = playableHome(skill, playable);
      if (home !== undefined && home !== place.id) targets.add(home);
    }
  }
  return REGIONS.filter((r) => targets.has(r.id)).map((r) => r.name);
}

/** Every line the session can say of its own, with its speaker: one offer per place an offer can name. */
export function sessionLines(playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): { text: string; speaker: string }[] {
  return offerTargets(playable).map((name) => ({ text: offerLine(name), speaker: OFFER_SPEAKER }));
}
