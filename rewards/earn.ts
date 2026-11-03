/**
 * The earning engine (expansion plan §4 "Earning rules"): which catalogue items a child's mastery
 * has earned. Pure functions of mastery and the owned ids: no randomness, no clock, no counters
 * that reset, so the same progress always gives the same rewards, and nothing is ever taken back
 * (an owned id stays owned whatever mastery later says).
 */

import { SKILLS_WITH_ITEMS } from "../content/index"; // the skills with at least one item to play
import type { SkillId } from "../core/types"; // skill ids are the keys of the mastery DAG
import { masteredSet, type MasteryState } from "../mastery/select"; // BKT state per skill, and the mastered subset of it
import { LANDS, livePlaces } from "../story/lands"; // places and lands with their skills
import { placeGoal } from "../story/progress"; // what a place asks for today, as the story counts it
import { REWARD_CATALOGUE } from "./rewardCatalog"; // every item a child can own
import type { EarnRule, RewardItem } from "./rewardTypes"; // the rule and item shapes

/**
 * What helping one place means today: its skills that have at least one item to play, the same goal
 * the story stamps (`story/progress.ts` `placeGoal`). Inputs: a place id and the playable skills
 * (`SKILLS_WITH_ITEMS` by default). Returns the skills, or an empty list for an unknown place, a
 * charted (not yet playable) area or a place with nothing to play yet. Changes nothing.
 */
export function placeSkills(placeId: string, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): SkillId[] {
  for (const land of LANDS) { // search every land in story order
    const place = livePlaces(land).find((p) => p.id === placeId); // only places that count today
    if (place) return placeGoal(place, playable); // a fresh list, so callers cannot edit the story data
  }
  return []; // unknown or charted place: no skills, so its rule is never met
}

/**
 * What helping one land means today: the goal of every live place in it. Inputs: a land id and the
 * playable skills. Returns the skills in story order, or an empty list for an unknown land. Changes nothing.
 */
export function landSkills(landId: string, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): SkillId[] {
  const land = LANDS.find((l) => l.id === landId); // the land with this id
  if (!land) return []; // unknown land: no skills, so its rule is never met
  return livePlaces(land).flatMap((p) => placeGoal(p, playable)); // charted areas and skills with nothing to play are left out, as the story does
}

/**
 * Whether a rule is met by a set of mastered skills. Inputs: the rule, the mastered skill ids and
 * the playable skills. Returns true when met. A place or land with no skills to play is never met
 * (nothing to help). Changes nothing.
 */
export function isRuleMet(rule: EarnRule, mastered: ReadonlySet<SkillId>, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): boolean {
  switch (rule.type) { // one branch per rule type
    case "alwaysOwned":
      return true; // owned from the start
    case "skillMastered":
      return mastered.has(rule.skill); // that one skill is mastered
    case "placeHelped": {
      const skills = placeSkills(rule.place, playable); // what the place asks for today
      return skills.length > 0 && skills.every((s) => mastered.has(s)); // all of them mastered
    }
    case "landHelped": {
      const skills = landSkills(rule.land, playable); // what the land's live places ask for today
      return skills.length > 0 && skills.every((s) => mastered.has(s)); // all of them mastered
    }
    case "skillsMasteredCount":
      return mastered.size >= rule.count; // the running total has reached the milestone
  }
}

/**
 * Whether an item is available to choose: always-owned items are, and so is anything already in
 * the owned ids. Mastery is not consulted, so a dip in mastery never locks an owned item again.
 * Inputs: the item and the owned ids (the `rewardsOwned` keys). Returns true when available. Changes nothing.
 */
export function isAvailable(item: RewardItem, owned: ReadonlySet<string>): boolean {
  return item.rule.type === "alwaysOwned" || owned.has(item.id); // free from the start, or already earned
}

/**
 * The items a child has newly earned: every catalogue item whose rule the mastery meets and that is
 * not owned yet. Always-owned items are never returned (they need no award), so empty mastery gives
 * nothing. Inputs: the BKT mastery state, the owned ids (the `rewardsOwned` keys), optionally a
 * catalogue (the full one by default) and the playable skills. Returns the new items in catalogue
 * order; it only ever adds, never removes. Changes nothing: the caller persists the result.
 */
export function earnedItems(
  mastery: MasteryState, // BKT P(known) per skill
  owned: ReadonlySet<string>, // ids already in `rewardsOwned`
  catalogue: readonly RewardItem[] = REWARD_CATALOGUE, // the items to check
  playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS, // skills with something to play
): RewardItem[] {
  const mastered = masteredSet(mastery); // skills at or above the mastery threshold
  return catalogue.filter(
    (r) => r.rule.type !== "alwaysOwned" && !owned.has(r.id) && isRuleMet(r.rule, mastered, playable), // earnable, not owned, rule met
  );
}

/** The places and lands already helped, read from the rewards a child owns. */
export interface StampsKept {
  /** Places whose thank-you sticker or background is owned. */
  places: Set<string>;
  /** Lands whose land sticker or map is owned. */
  lands: Set<string>;
}

/**
 * The places and lands a child has already helped, read from the rewards they own: every owned item
 * earned by helping a place or a land says that place or land was helped once. The story keeps those
 * stamps (`story/progress.ts` `placesKept`, `landsKept`) when a place later asks for more, because a
 * skill that had nothing to play gained items. Inputs: the owned ids (the `rewardsOwned` keys) and
 * optionally a catalogue. Returns the place and land ids. Changes nothing.
 */
export function stampsKept(owned: ReadonlySet<string>, catalogue: readonly RewardItem[] = REWARD_CATALOGUE): StampsKept {
  const kept: StampsKept = { places: new Set(), lands: new Set() }; // nothing kept yet
  for (const r of catalogue) {
    if (!owned.has(r.id)) continue; // only what the child owns says anything
    if (r.rule.type === "placeHelped") kept.places.add(r.rule.place); // a thank-you sticker or a place's background
    if (r.rule.type === "landHelped") kept.lands.add(r.rule.land); // the land sticker or the land's map
  }
  return kept; // the stamps that stay
}
