import { describe, it, expect } from "vitest"; // vitest test API
import { newtonsPick, onRampLine, onRampPlace, readiness, scorePlaces, READY_AT, type PickPlace } from "./pick"; // the pick functions under test
import { REGIONS } from "../rewards/catalog"; // the live regions

// The live places as the pick sees them: id, name and skills (the same table the map uses).
const PLACES: PickPlace[] = REGIONS.map((r) => ({ id: r.id, name: r.name, skills: r.skills }));
const ALL_KNOWN = 0.99; // a P(known) above the 95% mastery threshold

describe("Newton's pick (architecture §3.3)", () => { // suite: Newton's pick
  it("suggests Banana Grove on a fresh profile: only counting is ready to learn", () => { // test: fresh profile gets Banana Grove
    const pick = newtonsPick({ places: PLACES, pKnown: {}, due: new Set(), recent: [] }); // nothing practised yet
    expect(pick?.placeId).toBe("number_meadow"); // counting has no prerequisites
    expect(pick?.reason).toMatch(/^Newton suggests Banana Grove, because .+ is ready to learn next\. Score 70%/); // 0.5 + 0.2
  });

  it("moves on to Hammock Hollow once Banana Grove is mastered", () => { // test: mastering the grove moves on
    const grove = REGIONS[0].skills; // Banana Grove's skills
    const pKnown = Object.fromEntries(grove.map((s) => [s, ALL_KNOWN])); // all mastered
    const pick = newtonsPick({ places: PLACES, pKnown, due: new Set(), recent: ["number_meadow"] }); // just played the grove
    expect(pick?.placeId).toBe("hammock_hollow"); // adding to within 10 builds only on cardinality
  });

  it("prefers a place with a review due over one with nothing to do", () => { // test: a due review wins
    const everything = REGIONS.flatMap((r) => r.skills); // every live skill
    const pKnown = Object.fromEntries(everything.map((s) => [s, ALL_KNOWN])); // all mastered: no fringe anywhere
    const pick = newtonsPick({ places: PLACES, pKnown, due: new Set(["place_value.teen"]), recent: [] }); // one review due
    expect(pick?.placeId).toBe("place_valley"); // Tower Cliffs holds the review
    expect(pick?.reason).toContain("is due for a review"); // and says so
  });

  it("never suggests the same place twice in a row when another is as good", () => { // test: no repeat in a row
    const everything = REGIONS.flatMap((r) => r.skills); // every live skill
    const pKnown = Object.fromEntries(everything.map((s) => [s, ALL_KNOWN])); // nothing new, nothing due
    const pick = newtonsPick({ places: PLACES, pKnown, due: new Set(), recent: ["number_meadow", "hammock_hollow"] }); // two recent places, so a third wins
    expect(pick?.placeId).toBe("fact_forest"); // the first place not in the last two sessions
  });

  it("scores are the documented weighted sum, each part in range", () => { // test: scores are the weighted sum
    for (const s of scorePlaces({ places: PLACES, pKnown: {}, due: new Set(["fluency.make_ten"]), recent: ["fact_forest"] })) { // score every place
      expect([0, 1]).toContain(s.fringe); // fringe is 0 or 1
      expect(s.review).toBeGreaterThanOrEqual(0); // review is a share
      expect(s.review).toBeLessThanOrEqual(1); // review is at most 1
      expect(s.total).toBeCloseTo(0.5 * s.fringe + 0.3 * s.review + 0.2 * s.variety, 10); // the documented formula
    }
  });

  it("readiness is the product of the prerequisites' P(known), with the 20% prior for unpractised ones", () => { // test: readiness is a product with a prior
    expect(readiness("number_sense.count", {})).toBe(1); // no prerequisites
    expect(readiness("number_sense.cardinality", {})).toBeCloseTo(0.2, 10); // count unpractised: the prior
    expect(readiness("number_sense.cardinality", { "number_sense.count": 0.9 })).toBeCloseTo(0.9, 10); // count known 90%
    expect(READY_AT).toBe(0.6); // the ready line of architecture §3.3
  });

  it("offers the earliest place that teaches a missing prerequisite, and nothing when every skill is ready", () => { // test: the on-ramp place and line
    expect(onRampPlace(PLACES, "place_valley", {})?.id).toBe("number_meadow"); // teens need cardinality, taught in Banana Grove
    expect(onRampPlace(PLACES, "fact_forest", { "number_sense.count": ALL_KNOWN, "number_sense.cardinality": ALL_KNOWN })?.id).toBe("hammock_hollow"); // making ten needs number bonds
    expect(onRampPlace(PLACES, "number_meadow", {})).toBeNull(); // counting needs nothing: no easier place
    expect(onRampLine("Banana Grove")).toBe("Want to try Banana Grove for a bit?"); // an offer, never a verdict
  });
});
