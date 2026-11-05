import { describe, it, expect } from "vitest";
import {
  blendedSuccess,
  NOT_READY_COST,
  playableGraph,
  predictSuccess,
  readinessCost,
  readyFor,
  selectNextItem,
  type MasteryState,
} from "./select";
import { SKILL_DAG } from "./dag";
import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";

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

  it("costs an item 0.25 per unready skill, averaged over its skills, and never filters it out", () => {
    // number_sense.count is a root (always ready); cardinality waits on count (unseen: readiness 0.2).
    const ready = item("ready", "number_sense.count");
    const unready = item("unready", "number_sense.cardinality");
    const half = item("half", "", ["number_sense.count", "number_sense.cardinality"]);
    expect(NOT_READY_COST).toBe(0.25);
    expect(readinessCost(ready, {})).toBe(0);
    expect(readinessCost(unready, {})).toBe(NOT_READY_COST);
    expect(readinessCost(half, {})).toBe(NOT_READY_COST / 2);
    expect(readinessCost(unready, { "number_sense.count": { pKnown: 0.6 } })).toBe(0); // ready at the threshold
    expect(readinessCost(unready, { "number_sense.cardinality": { pKnown: 0.6 } })).toBe(0); // its own P(known) shows it
    expect(readinessCost(item("none", "", []), {})).toBe(0);
    // With the cost, the ready skill is taught first; the unready one is still served on its own.
    const cost = (a: Activity) => readinessCost(a, {});
    expect(selectNextItem([unready, ready], {}, undefined, undefined, cost)?.id).toBe("ready");
    expect(selectNextItem([unready], {}, undefined, undefined, cost)?.id).toBe("unready");
  });

  it("a prerequisite nothing trains never holds a skill back; the skill's own P(known) makes it ready", () => {
    // make_ten waits on cardinality and number_bonds_10; with no number-bond items only cardinality counts.
    const playable = new Set(["number_sense.count", "number_sense.cardinality", "fluency.make_ten"]);
    const dag = playableGraph(SKILL_DAG, playable);
    expect(dag["fluency.make_ten"].prerequisites).toEqual(["number_sense.cardinality"]);
    expect(SKILL_DAG["fluency.make_ten"].prerequisites).toContain("operations.number_bonds_10"); // the engine's graph is untouched
    const known: MasteryState = { "number_sense.cardinality": { pKnown: 0.9 } };
    expect(readyFor("fluency.make_ten", known)).toBe(false); // the full graph: number bonds at the prior
    expect(readyFor("fluency.make_ten", known, dag)).toBe(true);
    expect(readyFor("fluency.make_ten", { "fluency.make_ten": { pKnown: 0.75 } })).toBe(true); // shown on its own
    expect(readyFor("fluency.make_ten", { "fluency.make_ten": { pKnown: 0.5 } })).toBe(false);
    const mt = item("mt", "fluency.make_ten");
    expect(readinessCost(mt, known)).toBe(NOT_READY_COST);
    expect(readinessCost(mt, known, dag)).toBe(0);
  });

  it("the blended prediction is the mean BKT prediction, averaged with Elo when it is given", () => {
    const a = item("a", "number_sense.count");
    const bkt = predictSuccess({ pKnown: BKT_DEFAULTS.pInit });
    expect(blendedSuccess(a, {})).toBeCloseTo(bkt, 12);
    expect(blendedSuccess(a, {}, undefined, () => 0.5)).toBeCloseTo((bkt + 0.5) / 2, 12);
    const two = item("two", "", ["number_sense.count", "number_sense.cardinality"]);
    const mastery: MasteryState = { "number_sense.count": { pKnown: 0.9 } };
    expect(blendedSuccess(two, mastery)).toBeCloseTo((predictSuccess({ pKnown: 0.9 }) + bkt) / 2, 12);
  });

  it("predicts with parameters per item and skill when given a function, and as before with one set", () => {
    const two = item("two", "", ["number_sense.count", "number_sense.cardinality"]);
    const guessFor = (_a: Activity, skill: SkillId) => ({ ...BKT_DEFAULTS, pGuess: skill === "number_sense.count" ? 0.5 : 0.1 });
    const expected = (predictSuccess({ pKnown: BKT_DEFAULTS.pInit }, guessFor(two, "number_sense.count")) + predictSuccess({ pKnown: BKT_DEFAULTS.pInit }, guessFor(two, "number_sense.cardinality"))) / 2;
    expect(blendedSuccess(two, {}, guessFor)).toBeCloseTo(expected, 12);
    const same = { ...BKT_DEFAULTS, pGuess: 0.1 };
    expect(blendedSuccess(two, {}, () => same)).toBeCloseTo(blendedSuccess(two, {}, same), 12);
    // The selector reads the same prediction: a guessable item looks easier to a learner who knows nothing.
    const easy = item("easy", "number_sense.count");
    const hard = item("hard", "number_sense.cardinality");
    expect(selectNextItem([hard, easy], {}, guessFor)?.id).toBe("easy");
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
