/**
 * Newton's pick (`docs/curriculum/architecture.md` §3.3, move 2): the one Jungle place Newton suggests
 * next. Every place stays open; the pick only says where Newton walks, what he offers ("Want to visit
 * Lily Pond?") and the one-sentence reason a grown-up reads in the grown-ups' area.
 *
 * Each place gets a weighted sum of three parts, each between 0 and 1:
 *   0.5 x fringe   1 when one of its skills is ready (mastery/readiness.ts `isReady`) and not mastered yet.
 *                  Only a skill with at least one item to play counts (content/index.ts `SKILLS_WITH_ITEMS`,
 *                  the same rule as story/progress.ts `placeGoal`), so a skill with nothing to play (Quick
 *                  looks before its kinds ship) never pulls Newton to a place where nothing teaches it.
 *                  Readiness reads the same graph as the session (mastery/select.ts `playableGraph`): a
 *                  prerequisite with nothing to play (counting on before its kind ships) never holds
 *                  a skill (adding within 20) off the fringe.
 *   0.3 x review   how far its most forgotten mastered skill has slipped, once that skill is due for review
 *                  (mastery/retention.ts): 1 minus the share of its learned P(known) still retrievable.
 *   0.2 x variety  1 when the place is not one of the last two the child played.
 * The highest sum wins; a tie goes to the place that comes first in the scope and sequence (`REGIONS`
 * order). A place with nothing to play at all is never suggested.
 *
 * Pure: reads mastery, the review clock and the recent places, and changes nothing.
 */

import { SKILLS_WITH_ITEMS } from "../content/index"; // the skills with at least one item to play
import { BKT_DEFAULTS } from "../core/constants"; // the prior P(known) that forgetting decays toward
import type { SkillId } from "../core/types";
import { isMastered } from "../mastery/bkt";
import { SKILL_DAG } from "../mastery/dag"; // each skill's topic, for the reason sentence
import { isReady } from "../mastery/readiness";
import { isDueForReview, retrievability } from "../mastery/retention";
import { type MasteryState, playableGraph } from "../mastery/select"; // playableGraph: the graph without prerequisites nothing trains
import { REGIONS, type Region } from "../rewards/catalog";

/** How much each part counts toward a place's sum (architecture §3.3). They add up to 1. */
export const PICK_WEIGHTS = { fringe: 0.5, review: 0.3, variety: 0.2 } as const;

/** How many of the most recent places lose the variety part. */
export const VARIETY_WINDOW = 2;

/** Two sums closer than this are a tie (the sums are made of a few products, so float noise is tiny). */
const TIE = 1e-9;

/** When each skill was last practised, and the time now, both in milliseconds since 1970. */
export interface PickClock {
  /** The `lastSeenAt` of each mastery row; a skill missing here is treated as never due for review. */
  lastSeenAt: Readonly<Partial<Record<SkillId, number>>>;
  /** The time now (`Date.now()` in the app; fixed in tests). */
  now: number;
}

/** One place's parts and weighted sum. */
export interface PlaceScore {
  /** The region id (`rewards/catalog.ts`). */
  regionId: string;
  /** 1 when a skill with items is ready and not mastered, else 0. */
  fringe: 0 | 1;
  /** 0 when nothing here is due for review, else how far the most due skill has slipped (0 to 1). */
  review: number;
  /** 1 when the place is not one of the last two played, else 0. */
  variety: 0 | 1;
  /** 0.5 x fringe + 0.3 x review + 0.2 x variety. */
  sum: number;
  /** The first skill, in the place's teaching order, that is ready and not mastered. */
  fringeSkill?: SkillId;
  /** The skill with the most slipped retrievability among those due for review. */
  reviewSkill?: SkillId;
}

/** Newton's pick: where he walks, and why, in one sentence for a grown-up. */
export interface NewtonsPick {
  /** The suggested region id. */
  regionId: string;
  /** The place's name, as the map says it ("Lily Pond"). */
  name: string;
  /** The winning place's parts and sum. */
  score: PlaceScore;
  /** One sentence for the grown-ups' area, e.g. "Newton suggests Banana Grove because your child is ready for counting." */
  reason: string;
}

/** Inputs a test or a later wave can change: the places, and the skills that have items. */
export interface PickOptions {
  /** The places to choose from, in scope-and-sequence order (`REGIONS` by default). */
  regions?: readonly Region[];
  /** The skills with at least one item to play (`SKILLS_WITH_ITEMS` by default). */
  playable?: ReadonlySet<SkillId>;
}

/**
 * Whether a place has anything to play: at least one of its skills has an item. Inputs: the region and
 * the playable skills. Changes nothing.
 */
export function hasSomethingToPlay(region: Region, playable: ReadonlySet<SkillId> = SKILLS_WITH_ITEMS): boolean {
  return region.skills.some((s) => playable.has(s)); // the same rule as story/progress.ts placeGoal
}

/**
 * How far a mastered skill has slipped, once it is due for review: 1 minus the share of its learned
 * P(known) above the prior that is still retrievable. 0 when it is not due (or was never practised),
 * one half after one retention half-life, and toward 1 the longer it rests. Changes nothing.
 */
function slipped(mastery: MasteryState, skill: SkillId, clock: PickClock): number {
  const state = mastery[skill]; // the skill's BKT state
  const seen = clock.lastSeenAt[skill]; // when it was last practised
  if (!state || seen === undefined) return 0; // never practised: nothing to review
  const elapsed = Math.max(0, clock.now - seen); // how long it has rested
  if (!isDueForReview(state, elapsed)) return 0; // not mastered, or still fresh
  const floor = BKT_DEFAULTS.pInit; // what forgetting decays toward
  const learned = state.pKnown - floor; // what was learned above the prior
  return learned > 0 ? (state.pKnown - retrievability(state, elapsed)) / learned : 0; // the share that slipped
}

/**
 * Every place's parts and sum, in scope-and-sequence order, leaving out places with nothing to play.
 * Inputs: the learner's mastery, the review clock, the recent places (newest first) and the options.
 * Changes nothing.
 */
export function placeScores(mastery: MasteryState, clock: PickClock, recentAreas: readonly string[], options: PickOptions = {}): PlaceScore[] {
  const regions = options.regions ?? REGIONS; // the places, in order
  const playable = options.playable ?? SKILLS_WITH_ITEMS; // the skills with items
  const dag = playableGraph(SKILL_DAG, playable); // a prerequisite nothing trains yet never holds a skill back, as in the session
  const recent = new Set(recentAreas.slice(0, VARIETY_WINDOW)); // the last two places played
  return regions
    .filter((r) => hasSomethingToPlay(r, playable)) // a place with nothing to play is never suggested
    .map((r) => {
      const fringeSkill = r.skills.find((s) => playable.has(s) && isReady(s, mastery, dag) && !(mastery[s] && isMastered(mastery[s]))); // ready, not mastered, has items
      let review = 0; // the most slipped skill's share
      let reviewSkill: SkillId | undefined;
      for (const s of r.skills) {
        const share = slipped(mastery, s, clock); // 0 unless due
        if (share > review) [review, reviewSkill] = [share, s];
      }
      const fringe: 0 | 1 = fringeSkill ? 1 : 0;
      const variety: 0 | 1 = recent.has(r.id) ? 0 : 1;
      const sum = PICK_WEIGHTS.fringe * fringe + PICK_WEIGHTS.review * review + PICK_WEIGHTS.variety * variety;
      return { regionId: r.id, fringe, review, variety, sum, fringeSkill, reviewSkill };
    });
}

/**
 * A skill's topic as it reads inside a sentence: lower case, with "&" written "and" ("tens and ones").
 * Input: a skill id. Changes nothing.
 */
function topicWords(skill: SkillId): string {
  const topic = (SKILL_DAG[skill]?.topic ?? skill).replace(/\s*&\s*/g, " and "); // the child-facing words, "&" spelled out
  return topic.charAt(0).toLowerCase() + topic.slice(1); // lower case inside a sentence
}

/**
 * The reason a grown-up reads, as one sentence of at most 14 words, naming the part that decided the
 * pick: a skill ready to learn ("ready for counting"), else a skill due for review ("it is time to review
 * make ten", which reads right for any topic, one word or many), else a change from the last place or
 * two played, else (a place that only won the tie) its place first on the path. Inputs: the place's name,
 * its parts and how many places the child has played lately (newest first; only the last two count).
 * Changes nothing.
 */
export function pickReason(name: string, score: PlaceScore, recentCount: number): string {
  if (score.fringeSkill) return `Newton suggests ${name} because your child is ready for ${topicWords(score.fringeSkill)}.`;
  if (score.reviewSkill) return `Newton suggests ${name} because it is time to review ${topicWords(score.reviewSkill)}.`;
  if (score.variety === 1 && recentCount === 1) return `Newton suggests ${name}, a change from the last place played.`;
  if (score.variety === 1 && recentCount > 1) return `Newton suggests ${name}, a change from the last two places played.`;
  return `Newton suggests ${name}, the first place on the path.`;
}

/**
 * Newton's pick. Inputs: the learner's mastery, the review clock (each skill's last practice and the time
 * now), the places of the most recent sessions (newest first; only the first two count) and the options.
 * Returns the place with the highest sum, a tie going to the earlier place in `REGIONS`, with the reason;
 * null only when no place has anything to play. Changes nothing.
 */
export function newtonsPick(mastery: MasteryState, clock: PickClock, recentAreas: readonly string[], options: PickOptions = {}): NewtonsPick | null {
  const regions = options.regions ?? REGIONS; // the places, in order
  let best: PlaceScore | undefined; // the highest sum so far, the earliest place on a tie
  for (const score of placeScores(mastery, clock, recentAreas, options)) if (!best || score.sum > best.sum + TIE) best = score;
  if (!best) return null; // nothing anywhere to play
  const name = regions.find((r) => r.id === best.regionId)?.name ?? best.regionId; // the place's name
  return { regionId: best.regionId, name, score: best, reason: pickReason(name, best, Math.min(recentAreas.length, VARIETY_WINDOW)) };
}
