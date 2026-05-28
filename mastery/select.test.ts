import { describe, it, expect } from "vitest";
import { predictSuccess, selectNextItem, type MasteryState } from "./select";
import type { Activity } from "../core/types";

const item = (id: string, skill: string): Activity => ({
  id,
  type: "make_ten",
  addend: 5,
  skills: [skill],
  cpa: "concrete",
  promptAudio: "a",
});

describe("item selection", () => {
  it("predictSuccess increases with pKnown", () => {
    const low = predictSuccess({ pKnown: 0.1 });
    const high = predictSuccess({ pKnown: 0.9 });
    expect(high).toBeGreaterThan(low);
  });

  it("returns null when there are no candidates", () => {
    expect(selectNextItem([], {})).toBeNull();
  });

  it("picks the item whose predicted success is closest to the band midpoint (0.8)", () => {
    const candidates = [item("easy", "s_easy"), item("target", "s_target"), item("hard", "s_hard")];
    // pKnown chosen so predicted success is ~0.99 / ~0.80 / ~0.30
    const mastery: MasteryState = {
      s_easy: { pKnown: 0.99 },
      s_target: { pKnown: 0.857 },
      s_hard: { pKnown: 0.15 },
    };
    const chosen = selectNextItem(candidates, mastery);
    expect(chosen?.id).toBe("target");
  });

  it("uses the BKT prior for skills with no recorded state", () => {
    const chosen = selectNextItem([item("x", "unseen")], {});
    expect(chosen?.id).toBe("x");
  });
});
