/**
 * The earning engine (expansion plan §4 "Earning rules"): which catalogue items a child's mastery
 * has earned. Pure functions of mastery and the owned ids: no randomness, no clock, no counters
 * that reset, so the same progress always gives the same rewards, and nothing is ever taken back
 * (an owned id stays owned whatever mastery later says).
 */

import type { SkillId } from "../core/types"; // skill ids are the keys of the mastery DAG
import { masteredSet, type MasteryState } from "../mastery/select"; // BKT state per skill, and the mastered subset of it
import { LANDS, livePlaces } from "../story/lands"; // places and lands with their skills
import { REWARD_CATALOGUE } from "./rewardCatalog"; // every item a child can own
import type { EarnRule, RewardItem } from "./rewardTypes"; // the rule and item shapes

/**
 * The skills of one place, from `story/lands.ts`. Input: a place id. Returns its skills, or an
 * empty list for an unknown place or a charted (not yet playable) area. Changes nothing.
 */
export function placeSkills(placeId: string): SkillId[] {
  for (const land of LANDS) { // search every land in story order
    const place = livePlaces(land).find((p) => p.id === placeId); // only places that count today
    if (place) return [...place.skills]; // a copy, so callers cannot edit the story data
  }
  return []; // unknown or charted place: no skills, so its rule is never met
}

/**
 * Every skill of every live place in one land. Input: a land id. Returns the skills in story order,
 * or an empty list for an unknown land. Changes nothing.
 */
export function landSkills(landId: string): SkillId[] {
  const land = LANDS.find((l) => l.id === landId); // the land with this id
  if (!land) return []; // unknown land: no skills, so its rule is never met
  return livePlaces(land).flatMap((p) => p.skills); // charted areas are left out, as the story does
}

/**
 * Whether a rule is met by a set of mastered skills. Inputs: the rule and the mastered skill ids.
 * Returns true when met. A place or land with no skills is never met (nothing to help). Changes nothing.
 */
export function isRuleMet(rule: EarnRule, mastered: ReadonlySet<SkillId>): boolean {
  switch (rule.type) { // one branch per rule type
    case "alwaysOwned":
      return true; // owned from the start
    case "skillMastered":
      return mastered.has(rule.skill); // that one skill is mastered
    case "placeHelped": {
      const skills = placeSkills(rule.place); // the place's skills
      return skills.length > 0 && skills.every((s) => mastered.has(s)); // all of them mastered
    }
    case "landHelped": {
      const skills = landSkills(rule.land); // every skill of the land's live places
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
 * nothing. Inputs: the BKT mastery state, the owned ids (the `rewardsOwned` keys) and optionally a
 * catalogue (the full one by default). Returns the new items in catalogue order; it only ever adds,
 * never removes. Changes nothing: the caller persists the result.
 */
export function earnedItems(
  mastery: MasteryState, // BKT P(known) per skill
  owned: ReadonlySet<string>, // ids already in `rewardsOwned`
  catalogue: readonly RewardItem[] = REWARD_CATALOGUE, // the items to check
): RewardItem[] {
  const mastered = masteredSet(mastery); // skills at or above the mastery threshold
  return catalogue.filter(
    (r) => r.rule.type !== "alwaysOwned" && !owned.has(r.id) && isRuleMet(r.rule, mastered), // earnable, not owned, rule met
  );
}
