/** Follow mode (contract SIM-10): a learner who always goes where Newton points, 16 visits of 20 items. */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runFollow, writeSection } from "./harness";

it("follow: Newton's pick, visit by visit", async () => {
  const config = readConfig("follow");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "follow", await runFollow(engine));
});
