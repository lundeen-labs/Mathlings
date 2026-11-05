/**
 * Guess mode (contract SIM-4 and R): the uniform guesser, right only by luck on a choice kind, cold in every
 * place and in-place for each skill a choice kind carries there; R is its Bigger Bunch row at Banana Grove.
 */
import "fake-indexeddb/auto";
import { it } from "vitest";
import { loadEngine, readConfig, runGuess, writeSection } from "./harness";

it("guess: the uniform guesser in every place, and R", async () => {
  const config = readConfig("guess");
  const engine = await loadEngine(config.root);
  writeSection(config, engine, "guess", await runGuess(engine, config));
});
