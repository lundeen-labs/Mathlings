/** Saves mode (contract SIM-10): five existing saves and their first 20 items. */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runSaves, writeSection } from "./harness";

it("saves: five existing saves meet the engine", async () => {
  const config = readConfig("saves");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "saves", await runSaves(engine));
});
