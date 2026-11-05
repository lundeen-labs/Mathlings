/**
 * Places mode (contract §3.3: SIM-1, SIM-2, SIM-3, SIM-5, SIM-6): accuracy learners in every live place,
 * cold and prior at every accuracy, in-place at 75% once per skill of the place's goal.
 */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runPlaces, writeSection } from "./harness";

it("places: learners by accuracy in every place, cold, prior and in-place", async () => {
  const config = readConfig("places");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "places", await runPlaces(engine, config));
});
