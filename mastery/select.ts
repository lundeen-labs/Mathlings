import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SUCCESS_BAND } from "../core/constants";
import type { BktParams, BktState } from "./bkt";
import { isMastered } from "./bkt";
import { SKILL_DAG, type SkillNode } from "./dag";
import { isReady, READY_THRESHOLD } from "./readiness";

export type MasteryState = Record<SkillId, BktState>;

export function predictSuccess(state: BktState, params: BktParams = BKT_DEFAULTS): number {
  return state.pKnown * (1 - params.pSlip) + (1 - state.pKnown) * params.pGuess;
}

/** Skills the learner has mastered, derived from BKT state by P(known) >= threshold. */
export function masteredSet(mastery: MasteryState): Set<SkillId> {
  const set = new Set<SkillId>();
  for (const skill of Object.keys(mastery) as SkillId[]) {
    if (isMastered(mastery[skill])) set.add(skill);
  }
  return set;
}

/**
 * Selection distance for an item one of whose skills is not ready yet (its prerequisites are not
 * known well enough, `mastery/readiness.ts`). Averaged over the item's skills, so an item with one
 * ready and one unready skill pays half. Ready skills are taught first inside an area, and an unready
 * one is never excluded: every area is open, always.
 */
export const NOT_READY_COST = 0.25;

/**
 * The skill graph with every prerequisite nothing trains dropped. A skill with no items can never be
 * shown, so it must neither hold a skill back from being ready nor keep an area on its on-ramp (today
 * `operations.number_bonds_10`, a prerequisite of make ten, waits for its kinds). Inputs: the graph and
 * the skills that have items. Returns a new graph; changes nothing.
 */
export function playableGraph(dag: Readonly<Record<SkillId, SkillNode>>, playable: ReadonlySet<SkillId>): Record<SkillId, SkillNode> {
  const out: Record<SkillId, SkillNode> = {};
  for (const [id, node] of Object.entries(dag)) out[id] = { ...node, prerequisites: node.prerequisites.filter((p) => playable.has(p)) };
  return out;
}

/**
 * Whether a skill counts as ready for this learner: its own P(known) already reaches the readiness bar
 * (the learner has shown it, whatever the graph says), or its prerequisites are known well enough
 * (`mastery/readiness.ts` `isReady`). Inputs: the skill, the mastery and the graph (pass
 * {@link playableGraph} to ignore prerequisites nothing trains). Changes nothing.
 */
export function readyFor(skill: SkillId, mastery: MasteryState, dag: Readonly<Record<SkillId, SkillNode>> = SKILL_DAG): boolean {
  return (mastery[skill]?.pKnown ?? 0) >= READY_THRESHOLD || isReady(skill, mastery, dag);
}

/**
 * The readiness distance of an item: {@link NOT_READY_COST} times the share of its skills that are not
 * ready ({@link readyFor}). Inputs: the item, the learner's mastery and the graph. Returns a number in
 * [0, NOT_READY_COST]; 0 for an item with no skills. Changes nothing.
 */
export function readinessCost(item: Activity, mastery: MasteryState, dag: Readonly<Record<SkillId, SkillNode>> = SKILL_DAG): number {
  if (item.skills.length === 0) return 0;
  const unready = item.skills.filter((s) => !readyFor(s, mastery, dag)).length;
  return (NOT_READY_COST * unready) / item.skills.length;
}

/**
 * BKT's parameters for a prediction: one set for every item, or a set per item and skill (the session
 * passes the kind's guess for the skill, `mastery/kinds.ts` `bktParamsFor`, so the selector predicts with
 * the parameters the update uses; Wave 1b contract E16 (c)).
 */
export type PredictParams = BktParams | ((a: Activity, skill: SkillId) => BktParams);

/**
 * The predicted success the selector aims into the band: the mean BKT prediction over the item's
 * skills, averaged with the item's own Elo prediction when one is given. The on-ramp reads the same
 * number to decide whether an unready area's own item is still too hard (below 0.5) to open with.
 */
export function blendedSuccess(
  candidate: Activity,
  mastery: MasteryState,
  params: PredictParams = BKT_DEFAULTS,
  eloSuccess?: (a: Activity) => number,
): number {
  const paramsFor = (s: SkillId): BktParams => (typeof params === "function" ? params(candidate, s) : params);
  const preds = candidate.skills.map((s) => predictSuccess(mastery[s] ?? { pKnown: paramsFor(s).pInit }, paramsFor(s)));
  const fallback = typeof params === "function" ? BKT_DEFAULTS : params; // an item with no skills (none in the content)
  const skillMean = preds.length === 0 ? predictSuccess({ pKnown: fallback.pInit }, fallback) : preds.reduce((a, b) => a + b, 0) / preds.length;
  // Blend the skill-level BKT estimate with the item-level Elo estimate when
  // available (equal weight) — observed difficulty refines the prediction.
  const elo = eloSuccess?.(candidate);
  return elo === undefined ? skillMean : (skillMean + elo) / 2;
}

export function selectNextItem(
  candidates: Activity[],
  mastery: MasteryState,
  /** The prediction's BKT parameters: one set, or per item and skill ({@link PredictParams}). */
  params: PredictParams = BKT_DEFAULTS,
  /**
   * Optional observed-difficulty predictor (Elo): P(success) for a specific item
   * for this learner. When supplied, it is averaged with the BKT skill estimate
   * so selection targets the band using *measured* item difficulty, not just the
   * skill-level model. Omitting it preserves the pure BKT behaviour.
   */
  eloSuccess?: (a: Activity) => number,
  /**
   * Optional extra distance per item: the ladder rung (`mastery/evidence.ts`), the kind rotation
   * (`mastery/kinds.ts`) and the readiness of its skills ({@link readinessCost}), as the session adds them.
   */
  cost?: (a: Activity) => number,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  // Nothing is locked (Tyler, 2026-10-31: every area open, always): any candidate is playable
  // unless every skill it exercises is already mastered. Prerequisites never hide a skill; the
  // preference for skills whose prerequisites are known is a cost (readinessCost), not this filter.
  const mastered = masteredSet(mastery);
  const playable = candidates.filter((c) => !c.skills.every((s) => mastered.has(s)));
  if (playable.length === 0) return null;

  let best: Activity | null = null;
  let bestDist = Infinity;
  for (const candidate of playable) {
    const mean = blendedSuccess(candidate, mastery, params, eloSuccess);
    const dist = Math.abs(mean - target) + (cost?.(candidate) ?? 0);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}
