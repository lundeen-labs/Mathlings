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

import type { Activity, SkillId } from "../core/types";
import { tiersFor } from "../core/kind";
import { SKILLS_WITH_ITEMS } from "../content/index";
import { guideFor, hostedBy } from "../game/guides"; // a warm-up's own voice, and the item drawn on the host's board
import { storyFor } from "../game/story"; // a warm-up's ask, on its own board and on the host's
import { isMastered } from "../mastery/bkt";
import { SKILL_DAG } from "../mastery/dag";
import { type MasteryState, playableGraph, readyFor } from "../mastery/select";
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

/**
 * The region that homes a warm-up skill, when the skill itself has items (a skill with nothing to play
 * warms nobody up, so its home is no warm-up place: quick looks at Hammock Hollow until Jaguar Spots
 * ships, Wave 1b E7). Undefined otherwise.
 */
function playableHome(skill: SkillId, playable: ReadonlySet<SkillId>): string | undefined {
  if (!playable.has(skill)) return undefined; // nothing teaches it yet
  return REGIONS.find((r) => r.skills.includes(skill))?.id;
}

/**
 * The place Newton offers from an area: down the chain of warm-up places, the first one where the child
 * has a skill to learn that is ready now (`mastery/select.ts` `readyFor`, ignoring prerequisites nothing
 * trains). From Seesaw River a fresh learner is offered Banana Grove, not Lily Pond, whose own skills
 * are not ready either. The chain is walked nearest first: the homes of the area's warm-up skills (those
 * not mastered first), then the homes of their warm-up skills, and so on. When no place on it is ready,
 * the nearest warm-up place is offered. Only a place with something to play, and never the area itself.
 * Inputs: the area's region id, the learner's mastery and the skills that have items. Returns the place's
 * id and name, or null when the area has no warm-up place to offer (Banana Grove, the root area, has
 * none). Changes nothing.
 */
export function offerPlaceFor(
  regionId: string,
  mastery: Readonly<MasteryState>,
  playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS,
): { placeId: string; placeName: string } | null {
  const start = junglePlace(regionId);
  if (!start) return null;
  const dag = playableGraph(SKILL_DAG, playable);
  const known = (s: SkillId) => isMastered(mastery[s] ?? { pKnown: 0 });
  const visited = new Set<string>([regionId]);
  let nearest: string | undefined; // the first warm-up place found, offered when none is ready
  let frontier: Place[] = [start];
  while (frontier.length > 0) {
    const next: Place[] = [];
    for (const place of frontier) {
      const order = [...place.warmUp.filter((s) => !known(s)), ...place.warmUp.filter((s) => known(s))]; // skills still to learn first
      for (const skill of order) {
        const home = playableHome(skill, playable);
        if (home === undefined || visited.has(home)) continue;
        visited.add(home);
        nearest ??= home;
        const region = REGIONS.find((r) => r.id === home);
        if (region?.skills.some((s) => playable.has(s) && !known(s) && readyFor(s, mastery, dag))) return { placeId: region.id, placeName: region.name };
        const homePlace = junglePlace(home);
        if (homePlace) next.push(homePlace); // not ready there either: look at its own warm-up places
      }
    }
    frontier = next;
  }
  const region = REGIONS.find((r) => r.id === nearest);
  return region ? { placeId: region.id, placeName: region.name } : null;
}

/**
 * Every place an offer can name, from any live place that has something to play: the homes of every such
 * place's warm-up skills. A place further down a warm-up chain is the warm-up home of the place before
 * it, so the chain walk in {@link offerPlaceFor} never names a place missing from this list.
 */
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

/**
 * Whether an item can be served as a warm-up at a place: it has skills, and every one is among the place's
 * warm-up skills. `session.ts` builds an area's warm-up pool with it. Inputs: the item and the warm-up skills.
 */
export function isWarmUpItem(item: Activity, warmUp: readonly SkillId[]): boolean {
  return item.skills.length > 0 && item.skills.every((s) => warmUp.includes(s));
}

/**
 * A warm-up's ask as the child hears it at each place it can be a warm-up at, where it differs from the
 * item's own: a warm-up drawn on the host's cells names that board (`game/stories/tenFrame.ts` `onBoard`:
 * Beaker's bananas "on the raft" at Lily Pond, "in the crate" at Tower Cliffs). Said by the item's own
 * guide. `audio/lines.ts` lists them, so they enter the pending-render ledger. Input: the items (CONTENT
 * in the app). Returns text and speaker pairs, each once.
 */
export function hostedAskLines(items: readonly Activity[]): { text: string; speaker: string }[] {
  const lines = new Map<string, { text: string; speaker: string }>();
  for (const place of junglePlaces()) {
    for (const item of items.filter((c) => isWarmUpItem(c, place.warmUp))) {
      const drawn = hostedBy(item, place.id); // the item on this place's board
      for (const level of tiersFor(item)) {
        const ask = storyFor(drawn, level).ask;
        if (ask !== storyFor(item, level).ask) lines.set(`${guideFor(item)}|${ask}`, { text: ask, speaker: guideFor(item) });
      }
    }
  }
  return [...lines.values()];
}
