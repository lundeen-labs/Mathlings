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
 * The ladders are sorted by range band (`core/kind.ts` `rangeBand`: 5, 10, 20, 100, 1000), and within a
 * band the kinds are interleaved, each keeping its authored order (see {@link skillLadders}), so a kind
 * appended to the content later lands at its real difficulty instead of in the hardest third just by
 * its position. The hardest third is then read by position on
 * that sorted ladder (its last third of items), so it always holds the skill's biggest numbers: four
 * right answers inside the easier part of one wide band (teen numbers 11 to 14) are not range.
 *
 * Each skill's ladder is also split into one ladder per kind, in that band order. The skill climbs (its
 * right answers of any kind set how high), and the rung the learner tries next is that height on the
 * ladder of the kind being played: a skill that rotates from one mechanic to another keeps climbing
 * instead of starting every new kind back at its easiest item. A kind the learner has never played
 * starts on its demonstration rung: its easiest item that makes a real worked example (the session asks
 * for a number answer of at least 2), the one the guide's demonstration shows.
 */
export const MASTERY_MIN_ITEMS = 4;

/**
 * Of the `MASTERY_MIN_ITEMS` right answers, how many must come from a kind that masters the skill
 * (`content/kinds.ts` `mastersSkill`), the hardest-third one among them, when the caller says which
 * kinds those are. One own answer beside three from a supporting kind (counting back for number order,
 * bare numerals for comparing groups, a spill for a bond) was enough before the fix-verify pass of
 * 2026-11-05; a supporting kind still counts towards the four, but never shows the range alone.
 */
export const MASTERY_OWN_ITEMS = 2;

/** Which items can master a skill: `(skill, item id) => boolean` (the session passes `mastersSkill`). */
export type Masters = (skill: SkillId, id: string) => boolean;

/**
 * A skill whose evidence is a strategy, not only a right answer: on a kind listed here, a right answer is
 * evidence for `skill` only when its strategy (`Attempt.strategy`, `player/strategy.ts`) is one of
 * `efficient`. Count On From the Bigger (contract wave-1b.md E14): a right sum counted from the smaller
 * addend, from 0 or from anywhere else is a miss for counting on (BKT, the solved sets, the kind's run),
 * and ordinary evidence for its other skill, adding within 20. Without the rule a child who picks a start
 * card at random masters counting on (the pedagogy critic's model: 40 of 40 seeds, median 8 items).
 * `direct`, the sum placed straight away, is credited too: the kind cannot tell counting on in the head
 * from counting all on fingers (an owner-visible limit, E25). The one place the rule lives, shared by the
 * live session (`submit`, `wouldMaster`) and every rebuild from the log (`solvedFromAttempts`,
 * `kindRunsFromAttempts`), so a reload judges each attempt as the live session did.
 */
export const STRATEGY_EVIDENCE: Readonly<Partial<Record<KindKey, { skill: SkillId; efficient: readonly string[] }>>> = {
  "number_line_jump:count_on": { skill: "fluency.count_on", efficient: ["count_on.from-bigger", "count_on.direct"] },
};

/**
 * Whether an answer on `item` is evidence that `skill` is known: right, and for a skill with a strategy
 * rule on the item's kind ({@link STRATEGY_EVIDENCE}), answered with an efficient strategy too. A missing
 * strategy counts as inefficient. Every other skill and kind: just `correct`. Inputs: the item, the skill,
 * whether the answer was right (on the first try) and its strategy.
 */
export function countsAs(item: Activity, skill: SkillId, correct: boolean, strategy?: string): boolean {
  if (!correct) return false;
  const rule = STRATEGY_EVIDENCE[kindKey(item)];
  if (rule === undefined || rule.skill !== skill) return true;
  return strategy !== undefined && rule.efficient.includes(strategy);
}

/** Whether a right answer with this strategy is an inefficient one on a kind with a strategy rule (the re-demonstration counts these). */
export function inefficientRight(item: Activity, correct: boolean, strategy?: string): boolean {
  const rule = STRATEGY_EVIDENCE[kindKey(item)];
  return rule !== undefined && correct && !countsAs(item, rule.skill, correct, strategy);
}

/**
 * The facet of an item for a skill (`content/kinds.ts` `RANGE_FACETS`: a story that adds or takes, a
 * double or a near double, ...), or undefined when the skill has no facets or the item has none.
 * `(skill, item id) => facet` (the session builds it from the content).
 */
export type FacetOf = (skill: SkillId, id: string) => string | undefined;

/** Ranking weight of the ladder position and of an already-solved item against the success band. */
const RUNG_WEIGHT = 0.3;
const SOLVED_PENALTY = 0.15;

/** Each skill's items, easiest band first (authored order within a band). */
export type Ladders = ReadonlyMap<SkillId, readonly string[]>;

/**
 * Every skill's ladder over a pool: the ids of its items, sorted by range band. Within a band, each
 * kind's items keep their authored order (easiest first) and the kinds are interleaved by how far along
 * their own run of the band each item is, so every kind's hardest items of the band sit at the band's
 * hard end: a kind of the same band appended to the content later (Under the Leaf's whole-10 items
 * beside Make Ten's) shares the hardest third instead of filling it. With one kind in a band this is the
 * authored order. Returns a new map; changes nothing.
 */
export function skillLadders(pool: readonly Activity[]): Map<SkillId, string[]> {
  const entries = new Map<SkillId, { id: string; band: number; kind: KindKey }[]>();
  for (const a of pool) {
    const band = rangeBand(a);
    const kind = kindKey(a);
    for (const s of a.skills) {
      const list = entries.get(s) ?? [];
      list.push({ id: a.id, band, kind });
      entries.set(s, list);
    }
  }
  const ladders = new Map<SkillId, string[]>();
  for (const [s, list] of entries) {
    // How far along its kind's run of its band each item is: (rank + 0.5) / run length, in (0, 1).
    const runs = new Map<string, number>();
    for (const e of list) runs.set(`${e.band} ${e.kind}`, (runs.get(`${e.band} ${e.kind}`) ?? 0) + 1);
    const ranks = new Map<string, number>();
    const placed = list.map((e) => {
      const run = `${e.band} ${e.kind}`;
      const rank = ranks.get(run) ?? 0;
      ranks.set(run, rank + 1);
      return { ...e, along: (rank + 0.5) / (runs.get(run) ?? 1) };
    });
    ladders.set(s, placed.sort((x, y) => x.band - y.band || x.along - y.along).map((e) => e.id)); // Array.prototype.sort is stable
  }
  return ladders;
}

/** One kind's rung order within one skill, with each id's position for quick lookup. */
export interface KindLadder {
  ids: readonly string[];
  at: ReadonlyMap<string, number>;
  /**
   * The rung a first visit to the kind demonstrates: its easiest item that makes a real example (see
   * {@link kindLadders}'s `demonstrable`), else rung 0.
   */
  demo: number;
}

/** Each skill's ladder split by kind: skill → kind → that kind's items in the skill's band order. */
export type KindLadders = ReadonlyMap<SkillId, ReadonlyMap<KindKey, KindLadder>>;

/**
 * Split each skill's band-sorted ladder into one ladder per kind, keeping the band order, so the band
 * sort comes first and every kind ladder is built from it. Inputs: the skill ladders, the pool they
 * were built from (for each id's kind) and, optionally, which items make a real worked example (the
 * session's rule: a number answer of at least 2, so the demonstration never counts "one, two, all the
 * way to 1"); each kind's `demo` is its first such rung. Returns a new map; changes nothing.
 */
export function kindLadders(
  ladders: Ladders,
  pool: readonly Activity[],
  demonstrable: (a: Activity) => boolean = () => true,
): Map<SkillId, Map<KindKey, KindLadder>> {
  const byId = new Map(pool.map((a) => [a.id, a] as const));
  const out = new Map<SkillId, Map<KindKey, KindLadder>>();
  for (const [skill, ids] of ladders) {
    const byKind = new Map<KindKey, string[]>();
    for (const id of ids) {
      const item = byId.get(id);
      if (item === undefined) continue;
      const kind = kindKey(item);
      const list = byKind.get(kind) ?? [];
      list.push(id);
      byKind.set(kind, list);
    }
    const perKind = new Map<KindKey, KindLadder>();
    for (const [kind, list] of byKind) {
      const demo = list.findIndex((id) => demonstrable(byId.get(id) as Activity));
      perKind.set(kind, { ids: list, at: new Map(list.map((id, i) => [id, i])), demo: Math.max(0, demo) });
    }
    out.set(skill, perKind);
  }
  return out;
}

/** The distinct items answered right on the first try, per skill. */
export type Solved = Map<SkillId, Set<string>>;

/**
 * The solved sets from the attempt log. A guided attempt (the guide demonstrated the answer first) is
 * not evidence, so it is skipped. With `itemById` each right answer is judged per skill by
 * {@link countsAs} with the attempt's strategy, as the live session judged it: an inefficient start on
 * Count On From the Bigger solves adding within 20, never counting on. An attempt whose item is not in
 * the map (no map, or an item since removed) counts for all its skills, as before strategies existed.
 */
export function solvedFromAttempts(
  attempts: readonly { activityId: string; skills: readonly SkillId[]; correct: boolean; guided?: true; strategy?: string }[],
  itemById?: ReadonlyMap<string, Activity>,
): Solved {
  const solved: Solved = new Map();
  for (const a of attempts) {
    if (!a.correct || a.guided) continue;
    const item = itemById?.get(a.activityId);
    recordSolved(solved, a.activityId, item ? a.skills.filter((s) => countsAs(item, s, true, a.strategy)) : a.skills);
  }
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
 * Whether `skill` has been answered right across its range (see the module comment): `MASTERY_MIN_ITEMS`
 * different items, one of them from the hardest third. When `masters` names the kinds that can master the
 * skill (it maps an item id to whether its kind masters the skill), at least `MASTERY_OWN_ITEMS` of those
 * answers are on such a kind, and the hardest-third one is too. A kind that only supports a skill (an item
 * homed on another skill that also trains this one, or a kind whose mechanic is not the skill itself)
 * counts towards the four but never shows the range alone: comparing two numerals never masters comparing
 * two groups, and counting back never masters counting forward and by tens (wave review, 2026-11-04;
 * fix-verify, 2026-11-05). With `facetOf` (contract wave-1b.md E24), a skill whose own items fall into
 * facets (a story that adds or takes, a double or a near double, a count on written bigger or smaller
 * first, a heavier, lighter or same ask, a scattered or structured target) also needs one own solved item
 * in each facet present among its own ladder items: without it a child who always adds, or always starts
 * on the second number, masters the skill on half of it. Inputs: the skill, the solved sets, the
 * band-sorted ladders and, optionally, `masters` and `facetOf`.
 */
export function rangeShown(skill: SkillId, solved: Solved, ladders: Ladders, masters?: Masters, facetOf?: FacetOf): boolean {
  const ladder = ladders.get(skill);
  if (!ladder || ladder.length === 0) return true;
  const done = solved.get(skill);
  if (!done) return false;
  const need = Math.min(MASTERY_MIN_ITEMS, ladder.length);
  if (done.size < need) return false;
  if (!masters) return hardSolved(ladder, done) && facetsSolved(skill, ladder, done, facetOf);
  const own = ownSolved(skill, done, masters);
  const ownLadder = ladder.filter((id) => masters(skill, id));
  const ownNeed = Math.min(MASTERY_OWN_ITEMS, ownLadder.length);
  return own.size > 0 && own.size >= ownNeed && hardSolved(ladder, own) && facetsSolved(skill, ownLadder, own, facetOf);
}

/**
 * Whether every facet present among a skill's own ladder items has a solved item (E24); true without
 * `facetOf`, and for a skill whose items have no facet. Inputs: the skill, its own ladder, its own solved
 * items and the facet lookup.
 */
function facetsSolved(skill: SkillId, ownLadder: readonly string[], ownDone: ReadonlySet<string>, facetOf?: FacetOf): boolean {
  if (!facetOf) return true;
  const solvedFacets = new Set<string>();
  for (const id of ownDone) {
    const facet = facetOf(skill, id);
    if (facet !== undefined) solvedFacets.add(facet);
  }
  return ownLadder.every((id) => {
    const facet = facetOf(skill, id);
    return facet === undefined || solvedFacets.has(facet);
  });
}

/** The solved items of `skill` whose kind masters it (all of them without `masters`). */
function ownSolved(skill: SkillId, done: ReadonlySet<string>, masters?: Masters): ReadonlySet<string> {
  return masters ? new Set([...done].filter((id) => masters(skill, id))) : done;
}

/**
 * The skills whose range a pool's own items can show (`rangeShown` with every item of the pool solved):
 * the skills a session scoped to that pool can master. A skill homed elsewhere that the pool only
 * supports (Coconut Countdown's number order at Jaguar Rocks, Under the Leaf's making ten at Hammock
 * Hollow) is not among them, so a finished place never loops on it (fix-verify, 2026-11-05); nor is a skill
 * one of whose facets (`facetOf`) the pool's own items lack. Inputs: the pool, the band-sorted ladders of
 * all the content, `masters` and `facetOf`. Returns a new set; changes nothing.
 */
export function skillsShownBy(pool: readonly Activity[], ladders: Ladders, masters?: Masters, facetOf?: FacetOf): Set<SkillId> {
  const all: Solved = new Map();
  for (const item of pool) recordSolved(all, item.id, item.skills);
  return new Set([...all.keys()].filter((skill) => rangeShown(skill, all, ladders, masters, facetOf)));
}

/** Where a ladder's hardest third starts: the index of its first hardest-third item. */
function hardFrom(ladder: readonly string[]): number {
  return Math.floor(((ladder.length - 1) * 2) / 3);
}

/** Whether one of the solved items sits in the ladder's hardest third (by its position on the band-sorted ladder). */
function hardSolved(ladder: readonly string[], done: ReadonlySet<string>): boolean {
  const from = hardFrom(ladder);
  return ladder.some((id, i) => i >= from && done.has(id));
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
 * The kinds of each skill with at least one item in the skill's hardest third, as {@link rangeShown}
 * counts it: with `masters`, only items whose kind masters the skill (a supporting kind never shows the
 * hardest third). Inputs: the band-sorted ladders, the pool they came from and, optionally, `masters`.
 * Returns a new map; changes nothing.
 */
export function kindsReachingRange(ladders: Ladders, pool: readonly Activity[], masters?: Masters): Map<SkillId, Set<KindKey>> {
  const kindOf = new Map(pool.map((a) => [a.id, kindKey(a)] as const));
  const out = new Map<SkillId, Set<KindKey>>();
  for (const [skill, ids] of ladders) {
    if (ids.length === 0) continue;
    const kinds = new Set<KindKey>();
    for (const id of ids.slice(hardFrom(ids))) {
      const kind = kindOf.get(id);
      if (kind !== undefined && (masters?.(skill, id) ?? true)) kinds.add(kind);
    }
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
 * sets, the ladders, {@link kindsReachingRange} (built with the same `masters`), the mastered skills and,
 * optionally, `masters` (then only a hardest-third answer on a mastering kind counts as solved). Changes
 * nothing.
 */
export function reachCost(
  item: Activity,
  solved: Solved,
  ladders: Ladders,
  reaching: ReadonlyMap<SkillId, ReadonlySet<KindKey>>,
  mastered: ReadonlySet<SkillId>,
  masters?: Masters,
): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let cost = 0;
  for (const s of item.skills) {
    const done = solved.get(s);
    const ladder = ladders.get(s);
    if (mastered.has(s) || !done || done.size === 0 || !ladder || ladder.length === 0) continue;
    if (reaching.get(s)?.has(kind) ?? true) continue; // this kind can show the hardest third
    if (!hardSolved(ladder, ownSolved(s, done, masters))) cost += REACH_COST;
  }
  return cost / item.skills.length;
}

/** How {@link rungCost} places the target rung. */
export interface RungOptions {
  /** The on-ramp of an area whose skills are not ready yet: the target stays on the lowest rung. */
  floor?: boolean;
  /**
   * The item's kind has never been played: the target is the kind's demonstration rung (`KindLadder.demo`),
   * its easiest item that makes a real worked example. It wins over `floor`.
   */
  fresh?: boolean;
  /**
   * The skills the climb is measured for: the area's own (the session passes its region's skills). An
   * item that also trains a skill homed elsewhere (Number Showdown's numerals beside Banana Grove's
   * comparing) climbs only the area's skill, so the other skill's lower height never pulls it back down
   * the ladder. An item with none of these skills is measured for all of its own. Omitted: all of them.
   */
  skills?: ReadonlySet<SkillId>;
}

/**
 * Extra selection distance for an item: how far it sits from the rung the learner should try next on
 * its kind's ladder, plus a penalty for an item already solved. The target is the skill's height (its
 * distinct right answers of any kind, over `MASTERY_MIN_ITEMS - 1`, at most the top) on that kind's
 * ladder, so the skill reaches its hardest third in `MASTERY_MIN_ITEMS` right answers whichever kinds
 * it rotates through. With `fresh` the target is the kind's demonstration rung, with `floor` the lowest
 * rung (see {@link RungOptions}). Added to the success-band distance, so within one kind the learner
 * climbs instead of replaying item 1, while across skills the band still decides. Averaged over the
 * item's skills, or over those among `skills` when it has any.
 */
export function rungCost(item: Activity, solved: Solved, ladders: KindLadders, { floor = false, fresh = false, skills }: RungOptions = {}): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  const own = skills ? item.skills.filter((s) => skills.has(s)) : [];
  const measured = own.length > 0 ? own : item.skills;
  let cost = 0;
  for (const s of measured) {
    const done = solved.get(s);
    if (done?.has(item.id)) cost += SOLVED_PENALTY;
    const ladder = ladders.get(s)?.get(kind);
    if (!ladder || ladder.ids.length < 2) continue;
    const top = ladder.ids.length - 1;
    const height = Math.min(1, (done?.size ?? 0) / (MASTERY_MIN_ITEMS - 1)); // how far the skill has climbed
    const target = fresh ? ladder.demo : floor ? 0 : Math.round(height * top);
    const at = ladder.at.get(item.id);
    if (at !== undefined) cost += (Math.abs(at - target) / top) * RUNG_WEIGHT;
  }
  return cost / measured.length;
}
