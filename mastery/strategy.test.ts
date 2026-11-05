import { describe, it, expect } from "vitest"; // test runner functions
import { EFFICIENT, evidenceFor } from "./strategy"; // the efficient-route table and the evidence builder under test

describe("strategy evidence (architecture §5.1 item 3)", () => { // strategy evidence tests
  it("counts a right answer for a strategy skill only by its efficient route", () => { // a right answer counts for a strategy skill only by its efficient route
    expect(evidenceFor(["fluency.count_on"], true, "started-bigger")).toEqual([{ skill: "fluency.count_on", correct: true }]); // efficient
    expect(evidenceFor(["fluency.count_on"], true, "started-smaller")).toEqual([{ skill: "fluency.count_on", skip: true }]); // right, but no evidence
  });

  it("always counts correctness for a content skill, whatever the route", () => { // a content skill counts correctness on any route
    // a tagged right answer on a content skill and a strategy skill
    expect(evidenceFor(["fluency.add_within_20", "fluency.count_on"], true, "counted-all")).toEqual([
      { skill: "fluency.add_within_20", correct: true }, // the content skill gains
      { skill: "fluency.count_on", skip: true }, // the strategy skill does not
    ]);
  });

  it("treats a miss as a miss, and an untagged answer exactly as before", () => { // a miss is a miss, and an untagged answer is unchanged
    // a miss on the efficient route is a miss
    expect(evidenceFor(["fluency.count_on"], false, "started-bigger")).toEqual([{ skill: "fluency.count_on", correct: false }]); // a miss still counts
    expect(evidenceFor(["fluency.make_ten", "number_sense.count"], true)).toEqual([ // untagged answers
      { skill: "fluency.make_ten", correct: true }, // no tag: unchanged behaviour
      { skill: "number_sense.count", correct: true }, // the second untagged skill
    ]);
  });

  it("lists at least one efficient strategy for every strategy skill", () => { // every strategy skill has an efficient route
    for (const [skill, tags] of Object.entries(EFFICIENT)) expect(tags.length, skill).toBeGreaterThan(0); // never an impossible skill
  });
});
