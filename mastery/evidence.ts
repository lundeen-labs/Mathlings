import type { Activity, SkillId } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";
import { kindKey, type KindKey, rangeBand } from "../core/kind";

/**
 * Evidence of range behind a mastery claim. BKT keeps one probability per skill, so three right
 * answers on the easiest item (count 1 banana, then 2, then 1) carry it past the 95% threshold and
 * cannot be told apart from three right answers across the whole skill. A skill therefore counts as
 * mastered only when the learner has also answered `MASTERY_MIN_ITEMS` different items of it right
 * on the first try, one of them from the hardest third of its ladder (easiest first, see below).
 * Until then its P(known) is held just under the threshold.
 *
 * The ladders are sorted by range band (`core/kind.ts` `rangeBand`: 5, 10, 20, 100, 1000), keeping the
 * authored order within a band, so a kind appended to the content later lands at its real difficulty
 * instead of in the hardest third just by its position. The rung the learner tries next is climbed per
 * kind: each skill's ladder is split into one ladder per kind, in that band order.
 */
export const MASTERY_MIN_ITEMS = 4;

/** Ranking weight of the ladder position and of an already-solved item against the success band. */
const RUNG_WEIGHT = 0.3;
const SOLVED_PENALTY = 0.15;

/** Each skill's items, easiest band first (authored order within a band). */
export type Ladders = ReadonlyMap<SkillId, readonly string[]>;

/**
 * Every skill's ladder over a pool: the ids of its items, sorted by range band, the pool's order kept
 * within a band (a stable sort). Returns a new map; changes nothing.
 */
export function skillLadders(pool: readonly Activity[]): Map<SkillId, string[]> {
  const entries = new Map<SkillId, { id: string; band: number }[]>();
  for (const a of pool) {
    const band = rangeBand(a);
    for (const s of a.skills) {
      const list = entries.get(s) ?? [];
      list.push({ id: a.id, band });
      entries.set(s, list);
    }
  }
  const ladders = new Map<SkillId, string[]>();
  for (const [s, list] of entries) ladders.set(s, list.sort((x, y) => x.band - y.band).map((e) => e.id)); // Array.prototype.sort is stable
  return ladders;
}

/** One kind's rung order within one skill, with each id's position for quick lookup. */
export interface KindLadder {
  ids: readonly string[];
  at: ReadonlyMap<string, number>;
}

/** Each skill's ladder split by kind: skill → kind → that kind's items in the skill's band order. */
export type KindLadders = ReadonlyMap<SkillId, ReadonlyMap<KindKey, KindLadder>>;

/**
 * Split each skill's band-sorted ladder into one ladder per kind, keeping the band order, so the band
 * sort comes first and every kind ladder is built from it. Inputs: the skill ladders and the pool they
 * were built from (for each id's kind). Returns a new map; changes nothing.
 */
export function kindLadders(ladders: Ladders, pool: readonly Activity[]): Map<SkillId, Map<KindKey, KindLadder>> {
  const kindOf = new Map(pool.map((a) => [a.id, kindKey(a)] as const));
  const out = new Map<SkillId, Map<KindKey, KindLadder>>();
  for (const [skill, ids] of ladders) {
    const byKind = new Map<KindKey, string[]>();
    for (const id of ids) {
      const kind = kindOf.get(id);
      if (kind === undefined) continue;
      const list = byKind.get(kind) ?? [];
      list.push(id);
      byKind.set(kind, list);
    }
    const perKind = new Map<KindKey, KindLadder>();
    for (const [kind, list] of byKind) perKind.set(kind, { ids: list, at: new Map(list.map((id, i) => [id, i])) });
    out.set(skill, perKind);
  }
  return out;
}

/** The distinct items answered right on the first try, per skill. */
export type Solved = Map<SkillId, Set<string>>;

/**
 * The solved sets from the attempt log. A guided attempt (the guide demonstrated the answer first) is
 * not evidence, so it is skipped.
 */
export function solvedFromAttempts(
  attempts: readonly { activityId: string; skills: readonly SkillId[]; correct: boolean; guided?: true }[],
): Solved {
  const solved: Solved = new Map();
  for (const a of attempts) if (a.correct && !a.guided) recordSolved(solved, a.activityId, a.skills);
  return solved;
}

export function recordSolved(solved: Solved, activityId: string, skills: readonly SkillId[]): void {
  for (const s of skills) {
    const set = solved.get(s) ?? new Set<string>();
    set.add(activityId);
    solved.set(s, set);
  }
}

/** Whether `skill` has been answered right across its range (see the module comment). */
export function rangeShown(skill: SkillId, solved: Solved, ladders: Ladders): boolean {
  const ladder = ladders.get(skill);
  if (!ladder || ladder.length === 0) return true;
  const done = solved.get(skill);
  if (!done) return false;
  const need = Math.min(MASTERY_MIN_ITEMS, ladder.length);
  if (done.size < need) return false;
  const hardFrom = Math.floor(((ladder.length - 1) * 2) / 3);
  return ladder.some((id, i) => i >= hardFrom && done.has(id));
}

/**
 * The P(known) to store after an update: BKT's own value, except that a skill crossing the
 * threshold without the range behind it is held just under it. A skill already mastered stays so.
 */
export function gatedPKnown(before: number, after: number, shown: boolean): number {
  if (before >= MASTERY_THRESHOLD || shown) return after;
  return Math.min(after, MASTERY_THRESHOLD - 0.01);
}

/**
 * Extra selection distance for an item: how far it sits from the rung the learner should try next on
 * its kind's ladder, plus a penalty for an item already solved. The ladder of each kind climbs from its
 * easiest item to its hardest over `MASTERY_MIN_ITEMS` right answers on that kind; with `floor` (the
 * on-ramp of an area whose skills are not ready yet) the target stays on the lowest rung. Added to the
 * success-band distance, so within one kind the learner climbs instead of replaying item 1, while
 * across skills the band still decides. Averaged over the item's skills.
 */
export function rungCost(item: Activity, solved: Solved, ladders: KindLadders, floor = false): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let cost = 0;
  for (const s of item.skills) {
    const done = solved.get(s);
    if (done?.has(item.id)) cost += SOLVED_PENALTY;
    const ladder = ladders.get(s)?.get(kind);
    if (!ladder || ladder.ids.length < 2) continue;
    let doneHere = 0;
    if (done) for (const id of done) if (ladder.at.has(id)) doneHere += 1;
    const top = ladder.ids.length - 1;
    const target = floor ? 0 : Math.round(Math.min(1, doneHere / (MASTERY_MIN_ITEMS - 1)) * top);
    const at = ladder.at.get(item.id);
    if (at !== undefined) cost += (Math.abs(at - target) / top) * RUNG_WEIGHT;
  }
  return cost / item.skills.length;
}
