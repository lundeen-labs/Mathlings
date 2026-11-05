/** Journey mode (contract SIM-9): one learner through the whole Jungle, in map and teaching order. */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runJourney, writeSection } from "./harness";

it("journey: the whole Jungle, Mathlings and rewards", async () => {
  const config = readConfig("journey");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "journey", await runJourney(engine));
});
