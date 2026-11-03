/**
 * Readiness: how far a learner is along a skill's prerequisites. It orders what is taught next (the
 * selector prefers ready skills, Newton suggests a place with a ready skill); it never locks anything,
 * since every area is always open.
 *
 * A skill's readiness is the product of its prerequisites' P(known). A prerequisite the learner has
 * never met counts at the BKT prior, so a fresh learner reads 0.2 on every skill one step above a
 * root, and a root skill is always ready (readiness 1). The product is deliberately strict: a skill
 * with two prerequisites is ready only when both are well on the way (0.775 each clears the bar).
 */

import { BKT_DEFAULTS } from "../core/constants";
import type { SkillId } from "../core/types";
import { SKILL_DAG, type SkillNode } from "./dag";
import type { MasteryState } from "./select";

/** The readiness at or above which a skill counts as ready (on the learner's fringe). */
export const READY_THRESHOLD = 0.6;

/**
 * The product of a skill's prerequisites' P(known), each unseen one at the BKT prior (0.2).
 * Inputs: the skill, the learner's mastery and the skill graph (the engine's by default).
 * Returns a number in [0, 1]; 1 for a root skill or one the graph does not know. Changes nothing.
 */
export function readiness(skill: SkillId, mastery: MasteryState, dag: Readonly<Record<SkillId, SkillNode>> = SKILL_DAG): number {
  return (dag[skill]?.prerequisites ?? []).reduce((product, pre) => product * (mastery[pre]?.pKnown ?? BKT_DEFAULTS.pInit), 1);
}

/** Whether a skill's readiness reaches {@link READY_THRESHOLD}. Changes nothing. */
export function isReady(skill: SkillId, mastery: MasteryState, dag: Readonly<Record<SkillId, SkillNode>> = SKILL_DAG): boolean {
  return readiness(skill, mastery, dag) >= READY_THRESHOLD;
}
