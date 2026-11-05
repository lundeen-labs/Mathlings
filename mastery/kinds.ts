/**
 * How the engine treats an item's kind (`core/kind.ts`: one mechanic of one activity type).
 *
 * - **Kind rotation within a skill.** Variety helps transfer, but a new mechanic costs a five-year-old
 *   learning time (`docs/curriculum/architecture.md` §6, "Variety hurts practice"). So the selector keeps
 *   a skill on its current kind until the learner has answered {@link KIND_HOLD_SUCCESSES} items of that
 *   kind right on the first try, and only then leans toward another kind of the same skill. The per-skill
 *   "run" (which kind is current, and its first-try successes) is rebuilt from the attempt log at every
 *   session start and updated live, so it survives a reload.
 * - **Kinds seen.** The first item of a kind the learner has never played opens with the guide's worked
 *   demonstration, as a guided attempt that the evidence skips (`Attempt.guided`).
 * - **BKT guess and slip per kind.** A choice between three answers is a one-in-three guess; a board the
 *   child builds or a number pad has a large answer space, so a lucky right answer is rare.
 * - **One review schedule per fact.** A fact's spaced-review slot is keyed by the fact itself, not by the
 *   item, so "2 + 3" in Five-Finger Facts and in the facts to 20 share one schedule (contract D4).
 *
 * Pure: no React, no storage. The session (`shell/session.ts`) owns the live state.
 */

import { BKT_DEFAULTS } from "../core/constants";
import { kindKey, type KindKey } from "../core/kind";
import type { Activity, ActivityOf, Attempt, SkillId } from "../core/types";
import type { BktParams } from "./bkt";
import { countsAs } from "./evidence"; // the one evidence rule (a strategy kind's inefficient start is no success)

/** First-try successes on a skill's current kind before the selector rotates to another kind of it. */
export const KIND_HOLD_SUCCESSES = 2;
/**
 * Extra selection distance on another kind of a skill while its current kind has fewer than
 * {@link KIND_HOLD_SUCCESSES} successes. Two items of one skill differ in band distance only through
 * Elo (blended at half weight, so at most 0.5), in the ladder and solved costs (at most 0.45 together),
 * in the reach cost (at most `REACH_COST`, 0.1), in readiness (at most half of `NOT_READY_COST`,
 * 0.125, for a second skill on one of them) and in the rotation order ({@link rotationCost}, at most
 * 0.07): 1.245 at most, and this is larger, so while the held kind
 * has an item to serve, an item of another kind of that skill never wins. An item with several skills
 * pays it in full when any one of them is held on another kind (it is not averaged), so the hold is
 * exact for those items too. Items of other skills are unaffected.
 */
export const KIND_HOLD_COST = 1.25;
/**
 * Extra distance on the current kind once it has its successes, when the skill has another kind in the
 * pool: the next item of that skill leans toward a different mechanic.
 */
export const KIND_STAY_COST = 0.2;

/** A skill's current kind and the first-try successes on it since it became current. */
export interface KindRun {
  kind: KindKey;
  successes: number;
}

/** The current kind run of every skill the learner has played. */
export type KindRuns = Map<SkillId, KindRun>;

/**
 * Whether a right answer on `item` can master `skill` (the session passes `content/kinds.ts`
 * `mastersSkill`). Item first, unlike `mastery/evidence.ts` `Masters`, which takes a skill and an id.
 */
export type MastersItem = (item: Activity, skill: SkillId) => boolean;

/**
 * Record one answered item in the runs: each skill the item's kind can master (`masters`) moves to the
 * item's kind (starting at 0 successes, or 1 when it was a first-try success), or, on the same kind, adds
 * a first-try success. A skill the item only supports keeps its run where it is: a supporting kind never
 * becomes a skill's current kind, so the kind that can master the skill is never held off by one that
 * cannot (Wave 1b contract E16 (a): at f95f5cd a 60% learner at Hammock Hollow was served Coconut Spill 30
 * times in a row as new learning, and number bonds were mastered on a spill). A miss keeps the kind (the
 * CPA fallback and the hints handle struggle). A guided attempt (the guide demonstrated first) is passed
 * as `firstTry: false`: the kind becomes current, with no success. A first-try success counts for a skill
 * only when it is evidence for it (`mastery/evidence.ts` `countsAs`, with the answer's `strategy`): a
 * right sum counted on from the smaller addend is no success for counting on. Inputs: the runs (changed
 * in place), the item, whether it was a first-try success, which skills the item's kind can master, and
 * the answer's strategy.
 */
export function recordKind(runs: KindRuns, item: Activity, firstTry: boolean, masters: MastersItem, strategy?: string): void {
  const kind = kindKey(item);
  for (const skill of item.skills) {
    if (!masters(item, skill)) continue; // a supporting kind never takes over a skill's run
    const success = countsAs(item, skill, firstTry, strategy);
    const run = runs.get(skill);
    if (run && run.kind === kind) {
      if (success) run.successes += 1;
    } else {
      runs.set(skill, { kind, successes: success ? 1 : 0 });
    }
  }
}

/** An attempt row as the log keeps it (the fields this module reads). */
type LoggedAttempt = Pick<Attempt, "activityId" | "correct" | "ts" | "guided" | "strategy">;

/**
 * Rebuild the runs by replaying the attempt log in time order, with the same rule as {@link recordKind}
 * (only a kind that can master a skill moves its run, and a success counts only as evidence, with each
 * attempt's strategy), so a reload rebuilds the runs the live session had. Attempts on items that no
 * longer exist are skipped. Inputs: the log, a lookup from item id to item, and which skills an item's
 * kind can master. Returns new runs; changes nothing.
 */
export function kindRunsFromAttempts(attempts: readonly LoggedAttempt[], itemById: ReadonlyMap<string, Activity>, masters: MastersItem): KindRuns {
  const runs: KindRuns = new Map();
  for (const a of [...attempts].sort((x, y) => x.ts - y.ts)) {
    const item = itemById.get(a.activityId);
    if (item) recordKind(runs, item, a.correct && !a.guided, masters, a.strategy);
  }
  return runs;
}

/**
 * Every kind the learner has played at least once, guided attempts included (a demonstrated kind has
 * been shown). Inputs: the log and the item lookup. Returns a new set; changes nothing.
 */
export function kindsSeenFromAttempts(attempts: readonly Pick<Attempt, "activityId">[], itemById: ReadonlyMap<string, Activity>): Set<KindKey> {
  const seen = new Set<KindKey>();
  for (const a of attempts) {
    const item = itemById.get(a.activityId);
    if (item) seen.add(kindKey(item));
  }
  return seen;
}

/**
 * The kinds each skill can be practised with in a pool of items; with `counts`, only the items it accepts
 * for a skill (the session passes `mastersSkill`, so a skill rotates only among the kinds that can master
 * it). Returns a new map; changes nothing.
 */
export function kindsBySkill(pool: readonly Activity[], counts?: (item: Activity, skill: SkillId) => boolean): Map<SkillId, Set<KindKey>> {
  const bySkill = new Map<SkillId, Set<KindKey>>();
  for (const item of pool) {
    for (const skill of item.skills) {
      if (counts && !counts(item, skill)) continue;
      const kinds = bySkill.get(skill) ?? new Set<KindKey>();
      kinds.add(kindKey(item));
      bySkill.set(skill, kinds);
    }
  }
  return bySkill;
}

/**
 * The kind-rotation distance of an item: {@link KIND_HOLD_COST}, in full, when any of its skills is held
 * on another kind (that kind is still short of its successes); otherwise {@link KIND_STAY_COST} for each
 * skill whose current kind this is and has its successes (only when the skill has another kind in the
 * pool to move to), averaged over the item's skills. A skill with no run yet, or one already mastered
 * (its kind no longer steers anything), adds nothing. Inputs: the item, the runs, the kinds per skill in
 * the pool and the mastered skills. Changes nothing.
 */
export function kindCost(
  item: Activity,
  runs: ReadonlyMap<SkillId, KindRun>,
  kindsInPool: ReadonlyMap<SkillId, ReadonlySet<KindKey>>,
  mastered: ReadonlySet<SkillId> = new Set(),
): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let stay = 0;
  for (const skill of item.skills) {
    const run = runs.get(skill);
    if (!run || mastered.has(skill)) continue;
    const held = run.successes < KIND_HOLD_SUCCESSES;
    if (run.kind !== kind) {
      if (held) return KIND_HOLD_COST; // one held skill is enough: the hold is never averaged away
    } else if (!held && (kindsInPool.get(skill)?.size ?? 0) >= 2) {
      stay += KIND_STAY_COST;
    }
  }
  return stay / item.skills.length;
}

/** While a skill rotates, extra distance on a kind the learner has already played: a new mechanic comes first. */
export const ROTATE_SEEN_COST = 0.05;
/**
 * While a skill rotates, extra distance on a kind in proportion to how little of the skill's items it
 * holds (at most this much, for a kind with almost none of them): between two kinds never played, the
 * one that carries most of the skill comes first. Firefly Count holds 27 of counting how many's 37 items
 * and Barrel of Monkeys 5, so a child rotating off Fill the Basket meets the fireflies first, instead of
 * finishing the skill on its two older kinds by the content's order alone (wave review, 2026-11-04).
 */
export const ROTATE_SHARE_COST = 0.02;

/**
 * Each skill's kinds in a pool, with the share of the skill's items each one holds (0 to 1). Returns a
 * new map; changes nothing.
 */
export function kindSharesBySkill(pool: readonly Activity[]): Map<SkillId, Map<KindKey, number>> {
  const counts = new Map<SkillId, Map<KindKey, number>>();
  for (const item of pool) {
    for (const skill of item.skills) {
      const kinds = counts.get(skill) ?? new Map<KindKey, number>();
      kinds.set(kindKey(item), (kinds.get(kindKey(item)) ?? 0) + 1);
      counts.set(skill, kinds);
    }
  }
  for (const kinds of counts.values()) {
    const total = [...kinds.values()].reduce((a, b) => a + b, 0);
    for (const [kind, n] of kinds) kinds.set(kind, n / total);
  }
  return counts;
}

/**
 * The order in which a rotating skill tries its other kinds: for each of the item's skills that has left
 * its current kind's hold (the current kind has its {@link KIND_HOLD_SUCCESSES}) and is not mastered, an
 * item of another kind pays {@link ROTATE_SEEN_COST} when that kind has been played before, plus
 * {@link ROTATE_SHARE_COST} times the share of the skill's items it does not hold; averaged over the
 * item's skills. Small: it orders kinds that are otherwise equal, never against the success band. Inputs:
 * the item, the runs, each skill's kind shares, the kinds played and the mastered skills. Changes nothing.
 */
export function rotationCost(
  item: Activity,
  runs: ReadonlyMap<SkillId, KindRun>,
  shares: ReadonlyMap<SkillId, ReadonlyMap<KindKey, number>>,
  seen: ReadonlySet<KindKey>,
  mastered: ReadonlySet<SkillId> = new Set(),
): number {
  if (item.skills.length === 0) return 0;
  const kind = kindKey(item);
  let cost = 0;
  for (const skill of item.skills) {
    const run = runs.get(skill);
    if (!run || mastered.has(skill) || run.kind === kind || run.successes < KIND_HOLD_SUCCESSES) continue;
    cost += (seen.has(kind) ? ROTATE_SEEN_COST : 0) + ROTATE_SHARE_COST * (1 - (shares.get(skill)?.get(kind) ?? 0));
  }
  return cost / item.skills.length;
}

/** BKT's guess for Coconut Spill: a child who moves one coconut at random is right about half the time. */
export const SPILL_GUESS = 0.5;

/** BKT's guess on a board the child builds or a number pad: a lucky right answer is rare. */
const BUILT_GUESS = 0.1;
/** BKT's guess on a three-way choice (the first, the second, the same): one in three. */
const THREE_WAY_GUESS = 1 / 3;

/**
 * Jaguar Spots' guess: four cards, but a child who has not got the quick look narrows them to the cards
 * near the target's spots, so the honest guess is one in three, not one in four (contract `wave-1b.md` E10).
 */
const NARROWED_FOUR_GUESS = 1 / 3;

/**
 * Count On From the Bigger's guess for counting on (contract `wave-1b.md` E14): the start is a choice of
 * two lily pads, so a child who picks one at random starts on the bigger one half the time. Its sum is a
 * position on the line, the kind's {@link BUILT_GUESS}, for adding within 20.
 */
const START_CHOICE_GUESS = 0.5;

/**
 * BKT's guess for each kind: the chance that a child who does not know the skill still answers right.
 * Comparing two quantities or two numerals is a choice among three answers, so one in three. Coconut
 * Spill takes any new split: nearly any one coconut moved to the other shell is right, so a right answer
 * says little ({@link SPILL_GUESS}; wave review, 2026-11-04). Every other kind is built on a board or
 * typed on a number pad. A row per kind, so a new kind cannot ship without naming its honest guess.
 *
 * Wave 1b (contract `wave-1b.md` §3.1 F3): Fair Seesaw? and Which Is Heavier? are three-way choices too
 * (it balances, or the left or the right side; the left thing, the right thing, or the same: E8, E9), and
 * Jaguar Spots is four cards narrowed to three ({@link NARROWED_FOUR_GUESS}, E10). Hop Off the Log, Pond
 * Reflection and Nest Story are a numeral picked from ten or a number typed, Another Way to Build a board
 * built, and Count On From the Bigger a landing on the line ({@link SKILL_GUESS} gives its start).
 */
export const KIND_GUESS: Record<KindKey, number> = {
  "ten_frame_build:default": BUILT_GUESS,
  "ten_frame_build:chain": BUILT_GUESS,
  "ten_frame_build:scatter": BUILT_GUESS,
  "ten_frame_build:fill_to": BUILT_GUESS,
  "ten_frame_build:join": BUILT_GUESS,
  "ten_frame_build:separate": BUILT_GUESS,
  "ten_frame_build:double": BUILT_GUESS,
  "ten_frame_build:story": BUILT_GUESS,
  "number_line_jump:default": BUILT_GUESS,
  "number_line_jump:leap": BUILT_GUESS,
  "number_line_jump:count_on_from": BUILT_GUESS,
  "number_line_jump:decades": BUILT_GUESS,
  "number_line_jump:count_back": BUILT_GUESS,
  "number_line_jump:count_on": BUILT_GUESS,
  "make_ten:default": BUILT_GUESS,
  "make_ten:spill": SPILL_GUESS,
  "make_ten:hidden": BUILT_GUESS,
  "base_ten_compose:default": BUILT_GUESS,
  "base_ten_compose:bundle": BUILT_GUESS,
  "base_ten_compose:another_way": BUILT_GUESS,
  "balance_equation:default": BUILT_GUESS,
  "balance_equation:turnaround": BUILT_GUESS,
  "balance_equation:any_slot": BUILT_GUESS,
  "balance_equation:true_false": THREE_WAY_GUESS,
  "balance_equation:heavier": THREE_WAY_GUESS,
  "compare_quantity:default": THREE_WAY_GUESS,
  "compare_quantity:numerals": THREE_WAY_GUESS,
  "compare_quantity:spots": NARROWED_FOUR_GUESS,
  "fact_recall:default": BUILT_GUESS,
  "fact_recall:within_5": BUILT_GUESS,
};

/**
 * Per-skill overrides of {@link KIND_GUESS}, for a kind whose guess differs by the skill it is evidence
 * for: Count On From the Bigger is a two-way start choice for counting on ({@link START_CHOICE_GUESS}) and
 * a position on the line for adding within 20 (the kind's own guess). A guess of one in two would make a
 * kind only support its skill (contract `wave-1b.md` E22), but counting on's evidence is the start itself,
 * with its own rule (`mastery/evidence.ts` `STRATEGY_EVIDENCE`, from Wave 1b's F4).
 */
export const SKILL_GUESS: Partial<Record<KindKey, Partial<Record<SkillId, number>>>> = {
  "number_line_jump:count_on": { "fluency.count_on": START_CHOICE_GUESS },
};

/**
 * BKT's guess and slip for an item's kind, and for one of its skills when the kind's guess differs by
 * skill ({@link SKILL_GUESS}; otherwise {@link KIND_GUESS}). The slip is the default for every kind.
 */
export function bktParamsFor(kind: KindKey, skill?: SkillId): BktParams {
  const bySkill = skill === undefined ? undefined : SKILL_GUESS[kind]?.[skill];
  return { ...BKT_DEFAULTS, pGuess: bySkill ?? KIND_GUESS[kind] };
}

/**
 * The key of a fact's spaced-review slot: `fact:a+b` or `fact:a-b`, the same for every kind that asks
 * the fact. It equals the ids of the facts-to-20 items, so slots saved before this key existed carry on.
 */
export function factKey(item: ActivityOf<"fact_recall">): string {
  const [a, op, b] = item.fact;
  return `fact:${a}${op}${b}`;
}
