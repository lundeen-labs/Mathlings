/**
 * Every named heuristic learner the simulation's heuristic mode plays (contract SIM-4): a kind's
 * misconceptions, each as a policy over the item, the tier it is drawn at and a seeded source. Each
 * family package fills its own file, so no two packages edit the same one.
 */

import type { Heuristic } from "../harness";
import { HEURISTICS as BALANCE } from "./balance";
import { HEURISTICS as BASE_TEN } from "./baseTen";
import { HEURISTICS as COMPARE } from "./compare";
import { HEURISTICS as NUMBER_LINE } from "./numberLine";
import { HEURISTICS as TEN_FRAME } from "./tenFrame";

/** Every family's learners by name (names are unique across families: prefix them with the kind's word). */
export const HEURISTICS: Readonly<Record<string, Heuristic>> = { ...TEN_FRAME, ...BALANCE, ...NUMBER_LINE, ...BASE_TEN, ...COMPARE };
