import { describe, it, expect } from "vitest";
import { predictSuccess, selectNextItem, type MasteryState } from "./select";
import type { Activity, SkillId } from "../core/types";
import { MASTERY_THRESHOLD } from "../core/constants";

const item = (id: string, skill: string, skills?: SkillId[]): Activity => ({
  id,
  type: "make_ten",
  addend: 5,
  skills: skills ?? [skill],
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

  it("blends in observed item difficulty (Elo) when a predictor is supplied", () => {
    // Two candidates on the same skill, whose BKT prediction sits at the band midpoint (~0.80).
    // The Elo predictor says "near" is right at the midpoint and "far" is too easy, so the
    // difficulty-aware selector must prefer "near". (This used to give one candidate a locked
    // skill, so the lock, not Elo, made the choice; now the two differ only in Elo.)
    const candidates = [item("far", "number_sense.count"), item("near", "number_sense.count")];
    const mastery: MasteryState = { "number_sense.count": { pKnown: 0.857 } };
    expect(selectNextItem(candidates, mastery)?.id).toBe("far"); // without Elo it is a tie: the first one
    const elo = (a: Activity) => (a.id === "near" ? 0.8 : 0.99);
    expect(selectNextItem(candidates, mastery, undefined, elo)?.id).toBe("near");
  });

  it("uses the BKT prior for skills with no recorded state", () => {
    const chosen = selectNextItem([item("x", "unseen")], {});
    expect(chosen?.id).toBe("x");
  });

  it("never hides a skill behind its prerequisites: nothing mastered, a deep skill is still served", () => {
    // place_value.two_digit sits three prerequisites deep; with nothing mastered it used to be locked
    // and the selector returned null. Every area is open now, so it is playable like any other skill.
    expect(selectNextItem([item("deep", "place_value.two_digit")], {})?.id).toBe("deep");
    expect(selectNextItem([item("gate", "equality.relation")], {})?.id).toBe("gate");
  });

  it("never selects an item all of whose skills are already mastered", () => {
    // Two candidates; one's skill is mastered, the other's is not.
    const candidates = [
      item("mastered", "number_sense.count"),
      item("fresh", "number_sense.count"),
    ];
    // Distinct skills so only one is in the mastered set.
    candidates[0].skills = ["number_sense.count"];
    candidates[1].skills = ["number_sense.cardinality"];
    const mastery: MasteryState = {
      "number_sense.count": { pKnown: MASTERY_THRESHOLD },
    };
    const chosen = selectNextItem(candidates, mastery);
    expect(chosen?.id).toBe("fresh");
  });

  it("returns null when every candidate's skills are already mastered", () => {
    const candidates = [
      item("a", "number_sense.count"),
      item("b", "number_sense.cardinality"),
    ];
    const mastery: MasteryState = {
      "number_sense.count": { pKnown: 1 },
      "number_sense.cardinality": { pKnown: 1 },
    };
    expect(selectNextItem(candidates, mastery)).toBeNull();
  });
});
