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
 * instead of in the hardest third just by its position. Items of one band are equally hard, so with the
 * bands given, every item in the band where the hardest third starts counts as a hardest-third item, not
 * only the ones that happen to be authored last.
 *
 * Each skill's ladder is also split into one ladder per kind, in that band order. The skill climbs (its
 * right answers of any kind set how high), and the rung the learner tries next is that height on the
 * ladder of the kind being played: a skill that rotates from one mechanic to another keeps climbing
 * instead of starting every new kind back at its easiest item. A kind the learner has never played
 * starts on its easiest item, the one its worked demonstration shows.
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

/**
 * Whether `skill` has been answered right across its range (see the module comment). Inputs: the skill,
 * the solved sets, the band-sorted ladders and, optionally, each item's range band: with the bands, an
 * item of the band where the hardest third starts counts as hard wherever it sits in that band.
 */
export function rangeShown(skill: SkillId, solved: Solved, ladders: Ladders, bands?: ReadonlyMap<string, number>): boolean {
  const ladder = ladders.get(skill);
  if (!ladder || ladder.length === 0) return true;
  const done = solved.get(skill);
  if (!done) return false;
  const need = Math.min(MASTERY_MIN_ITEMS, ladder.length);
  if (done.size < need) return false;
  return hardSolved(ladder, done, bands);
}

/** Whether one of the solved items sits in the ladder's hardest third (by position, or by band when given). */
function hardSolved(ladder: readonly string[], done: ReadonlySet<string>, bands?: ReadonlyMap<string, number>): boolean {
  const hardFrom = Math.floor(((ladder.length - 1) * 2) / 3);
  const hardBand = bands?.get(ladder[hardFrom]);
  return ladder.some((id, i) => done.has(id) && (i >= hardFrom || (hardBand !== undefined && (bands?.get(id) ?? -1) >= hardBand)));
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
 * Extra selection distance on an item of a kind that cannot finish its skill's range evidence (see
 * {@link reachCost}). Small: it only decides between otherwise equal kinds, never against the band.
 */
export const REACH_COST = 0.1;

/**
 * The kinds of each skill with at least one item in the skill's hardest third, counted as
 * {@link rangeShown} counts it with the bands (an item of the band where the hardest third starts, or
 * later). Inputs: the band-sorted ladders, the pool they came from and each item's band. Returns a new
 * map; changes nothing.
 */
export function kindsReachingRange(ladders: Ladders, pool: readonly Activity[], bands: ReadonlyMap<string, number>): Map<SkillId, Set<KindKey>> {
  const kindOf = new Map(pool.map((a) => [a.id, kindKey(a)] as const));
  const out = new Map<SkillId, Set<KindKey>>();
  for (const [skill, ids] of ladders) {
    if (ids.length === 0) continue;
    const hardFrom = Math.floor(((ids.length - 1) * 2) / 3);
    const hardBand = bands.get(ids[hardFrom]) ?? Infinity;
    const kinds = new Set<KindKey>();
    ids.forEach((id, i) => {
      const kind = kindOf.get(id);
      if (kind !== undefined && (i >= hardFrom || (bands.get(id) ?? -1) >= hardBand)) kinds.add(kind);
    });
    out.set(skill, kinds);
  }
  return out;
}

/**
 * Extra distance on an item whose kind cannot finish its skill's range: {@link REACH_COST} for each of
 * its skills that is under way (at least one right answer), not mastered, has no hardest-third item
 * solved yet and has no hardest-third item of this kind; averaged over the item's skills. So
 * when a skill rotates to another mechanic, a kind that can show the rest of the range comes first (a
 * kind of only small numbers cannot). A skill's first item is unaffected. Inputs: the item, the solved
 * sets, the ladders, the bands, {@link kindsReachingRange} and the mastered skills. Changes nothing.
 */
export function reachCost(
  item: Activity,
  solved: Solved,
  ladders: Ladders,
  bands: ReadonlyMap<string, number>,
  reaching: ReadonlyMap<SkillId, ReadonlySet<KindKey>>,
  mastered: ReadonlySet<SkillId>,
): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let cost = 0;
  for (const s of item.skills) {
    const done = solved.get(s);
    const ladder = ladders.get(s);
    if (mastered.has(s) || !done || done.size === 0 || !ladder || ladder.length === 0) continue;
    if (reaching.get(s)?.has(kind) ?? true) continue; // this kind can show the hardest third
    if (!hardSolved(ladder, done, bands)) cost += REACH_COST;
  }
  return cost / item.skills.length;
}

/** How {@link rungCost} places the target rung. */
export interface RungOptions {
  /** The on-ramp of an area whose skills are not ready yet: the target stays on the lowest rung. */
  floor?: boolean;
  /** The item's kind has never been played: its first item is the easiest, the one the demonstration shows. */
  fresh?: boolean;
}

/**
 * Extra selection distance for an item: how far it sits from the rung the learner should try next on
 * its kind's ladder, plus a penalty for an item already solved. The target is the skill's height (its
 * distinct right answers of any kind, over `MASTERY_MIN_ITEMS - 1`, at most the top) on that kind's
 * ladder, so the skill reaches its hardest third in `MASTERY_MIN_ITEMS` right answers whichever kinds
 * it rotates through. With `floor` or `fresh` (see {@link RungOptions}) the target is the lowest rung.
 * Added to the success-band distance, so within one kind the learner climbs instead of replaying item 1,
 * while across skills the band still decides. Averaged over the item's skills.
 */
export function rungCost(item: Activity, solved: Solved, ladders: KindLadders, { floor = false, fresh = false }: RungOptions = {}): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let cost = 0;
  for (const s of item.skills) {
    const done = solved.get(s);
    if (done?.has(item.id)) cost += SOLVED_PENALTY;
    const ladder = ladders.get(s)?.get(kind);
    if (!ladder || ladder.ids.length < 2) continue;
    const top = ladder.ids.length - 1;
    const height = Math.min(1, (done?.size ?? 0) / (MASTERY_MIN_ITEMS - 1)); // how far the skill has climbed
    const target = floor || fresh ? 0 : Math.round(height * top);
    const at = ladder.at.get(item.id);
    if (at !== undefined) cost += (Math.abs(at - target) / top) * RUNG_WEIGHT;
  }
  return cost / item.skills.length;
}
