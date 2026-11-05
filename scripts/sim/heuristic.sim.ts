/**
 * Heuristic mode (contract SIM-4, E22): every named learner in `learners/` on its kind, isolated (the home
 * skill's other mastering kinds removed from the pool), cold and in-place, with the positive control.
 * `SIM_ISOLATE=<kind,...>` limits it to those kinds (and runs the control even with no learner named).
 */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runHeuristics, writeSection } from "./harness";
import { HEURISTICS } from "./learners/index";

it("heuristic: named learners on their kinds, isolated, with the positive control", async () => {
  const config = readConfig("heuristic");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "heuristic", await runHeuristics(engine, config, HEURISTICS));
});
