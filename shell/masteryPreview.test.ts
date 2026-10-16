import { describe, expect, it } from "vitest";
import { MASTERY_THRESHOLD } from "../core/constants";
import type { Activity } from "../core/types";
import { updateBkt } from "../mastery/bkt";
import { wouldMaster } from "./masteryPreview";

const item: Activity = {
  id: "t",
  type: "ten_frame_build",
  target: 7,
  frames: 1,
  skills: ["number_sense.cardinality"],
  cpa: "concrete",
  promptAudio: "a",
};

/** The P(known) one correct answer short of the threshold, found by stepping the real BKT update. */
function justBelow(): number {
  let p = 0.2;
  while (updateBkt({ pKnown: p }, true).pKnown < MASTERY_THRESHOLD) p = updateBkt({ pKnown: p }, true).pKnown;
  return p;
}

describe("wouldMaster", () => {
  it("is true when this correct answer carries a skill over the mastery threshold", () => {
    expect(wouldMaster(item, { "number_sense.cardinality": { pKnown: justBelow() } }, true)).toBe(true);
  });

  it("is false for a skill still far from mastery, for one already mastered, and for any miss", () => {
    expect(wouldMaster(item, {}, true)).toBe(false);
    expect(wouldMaster(item, { "number_sense.cardinality": { pKnown: 0.99 } }, true)).toBe(false);
    expect(wouldMaster(item, { "number_sense.cardinality": { pKnown: justBelow() } }, false)).toBe(false);
  });

  it("only reads the model: the state passed in is not changed", () => {
    const mastery = { "number_sense.cardinality": { pKnown: justBelow() } };
    const before = JSON.stringify(mastery);
    wouldMaster(item, mastery, true);
    expect(JSON.stringify(mastery)).toBe(before);
  });
});
