import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { kindKey } from "../core/kind";
import type { Activity } from "../core/types";
import { REGIONS } from "../rewards/catalog";
import { boardHostOf, boardThemeFor, guideFor, hostedBy, JUNGLE_REGIONS, numberLineTheme, regionByType, regionOf } from "./guides";
import { gradeAnswer } from "../player/kernel";
import { storyFor } from "./story";

const base = { id: "x", cpa: "concrete" as const, promptAudio: "a" };

describe("the jungle guides", () => {
  it("every region has its guide from the plan's cast table", () => {
    expect(JUNGLE_REGIONS.number_meadow).toMatchObject({ name: "Banana Grove", guide: "beaker" });
    expect(JUNGLE_REGIONS.fact_forest).toMatchObject({ name: "Lily Pond", guide: "rhythm" });
    expect(JUNGLE_REGIONS.place_valley).toMatchObject({ name: "Tower Cliffs", guide: "atlas" });
    expect(JUNGLE_REGIONS.balance_bay).toMatchObject({ name: "Seesaw River", guide: "pixel" });
    expect(JUNGLE_REGIONS.jaguar_rocks).toMatchObject({ name: "Jaguar Rocks", guide: "sage" });
    expect(JUNGLE_REGIONS.hammock_hollow).toMatchObject({ name: "Hammock Hollow", guide: "zen" });
    expect(Object.keys(JUNGLE_REGIONS).sort()).toEqual(REGIONS.map((r) => r.id).sort());
    for (const region of REGIONS) expect(JUNGLE_REGIONS[region.id as keyof typeof JUNGLE_REGIONS], region.id).toMatchObject({ name: region.name, guide: region.guide }); // the same name and host as the catalog
  });

  // One item of each Wave 1a kind, tagged with its home skill first as the contract has the families do
  // (`docs/curriculum/delivery/wave-0-1a.md` §3): the type rule must already agree with the skill tags, so
  // the story copy and the guide's voice are right the moment a family ships its items.
  const WAVE_1A: [Activity, string][] = [
    [{ ...base, type: "ten_frame_build", variant: "scatter", target: 7, frames: 1, scatterSeed: 1, skills: ["number_sense.cardinality"] }, "number_meadow"],
    [{ ...base, type: "ten_frame_build", variant: "fill_to", prefill: 14, target: 15, frames: 2, skills: ["number_sense.one_more_less"] }, "jaguar_rocks"],
    [{ ...base, type: "ten_frame_build", variant: "join", prefill: 4, target: 7, frames: 1, skills: ["operations.join_separate_10", "operations.story_problems_10"] }, "hammock_hollow"],
    [{ ...base, type: "number_line_jump", variant: "count_on_from", start: 12, target: 15, step: 3, skills: ["number_sense.count_sequence"] }, "number_meadow"],
    [{ ...base, type: "number_line_jump", variant: "decades", start: 10, target: 40, step: 30, interval: 10, skills: ["number_sense.count_sequence"] }, "number_meadow"],
    [{ ...base, type: "number_line_jump", variant: "count_back", start: 20, target: 16, step: -4, skills: ["number_sense.count_sequence", "number_sense.one_more_less"] }, "number_meadow"],
    [{ ...base, type: "make_ten", variant: "spill", whole: 7, addend: 3, skills: ["operations.number_bonds_10"] }, "hammock_hollow"],
    [{ ...base, type: "make_ten", variant: "hidden", whole: 8, addend: 5, skills: ["operations.number_bonds_10"] }, "hammock_hollow"],
    [{ ...base, type: "base_ten_compose", variant: "bundle", value: 13, supply: { rods: 0, units: 13 }, skills: ["place_value.teen"] }, "place_valley"],
    [{ ...base, type: "balance_equation", variant: "turnaround", left: { left: 3, op: "+", right: 5 }, right: { left: 5, op: "+", right: 3 }, missing: "right", unknown: "right", skills: ["equality.relation"] }, "balance_bay"],
    [{ ...base, type: "balance_equation", variant: "any_slot", left: { left: 3, op: "+", right: 5 }, right: 8, missing: "left", unknown: "right", skills: ["equality.unknown_position"] }, "balance_bay"],
    [{ ...base, type: "compare_quantity", variant: "numerals", a: 8, b: 5, skills: ["number_sense.compare_numerals", "number_sense.compare"] }, "jaguar_rocks"],
    [{ ...base, type: "fact_recall", variant: "within_5", fact: [2, "+", 3], skills: ["fluency.within_5"] }, "hammock_hollow"],
  ];

  it.each(WAVE_1A)("places a Wave 1a item by its kind where its home skill lives (%#)", (activity, region) => {
    expect(regionByType(activity)).toBe(region);
    expect(regionOf(activity)).toBe(region);
  });

  it("every Wave 1a kind is placed, so a family's first item already reads in its host's voice", () => {
    expect(new Set(WAVE_1A.map(([a]) => `${a.type}:${a.variant}`)).size).toBe(13); // the 13 new kinds of contract §2.4
    expect(guideFor(WAVE_1A[1][0])).toBe("sage"); // One More Banana at Jaguar Rocks
    expect(guideFor(WAVE_1A[2][0])).toBe("zen"); // Hop On the Log at Hammock Hollow
  });

  // One item of each Wave 1b kind, its home skill first (contract wave-1b.md E2, E6, E11-E14): the type
  // rule must agree with the skill tags before a family ships its first item, at every size the kind has.
  const WAVE_1B: [Activity, string][] = [
    [{ ...base, type: "ten_frame_build", variant: "separate", prefill: 7, target: 5, frames: 1, skills: ["operations.join_separate_10"] }, "hammock_hollow"],
    [{ ...base, type: "ten_frame_build", variant: "story", prefill: 3, target: 5, frames: 1, skills: ["operations.story_problems_10"] }, "hammock_hollow"],
    [{ ...base, type: "ten_frame_build", variant: "double", addends: [3, 4], target: 7, frames: 1, skills: ["fluency.doubles_near"] }, "fact_forest"],
    [{ ...base, type: "ten_frame_build", variant: "double", addends: [7, 8], target: 15, frames: 2, skills: ["fluency.doubles_near"] }, "fact_forest"], // past ten: not Atlas's crates
    [{ ...base, type: "number_line_jump", variant: "count_on", start: 2, target: 9, step: 7, skills: ["fluency.count_on", "fluency.add_within_20"] }, "fact_forest"], // a sum within ten: not Beaker's vines
    [{ ...base, type: "number_line_jump", variant: "count_on", start: 13, target: 15, step: 2, skills: ["fluency.count_on", "fluency.add_within_20"] }, "fact_forest"],
    [{ ...base, type: "base_ten_compose", variant: "another_way", value: 34, tens: 2, supply: { rods: 3, units: 14 }, skills: ["place_value.two_digit"] }, "place_valley"],
    [{ ...base, type: "balance_equation", variant: "true_false", left: { left: 3, op: "+", right: 4 }, right: { left: 7, op: "+", right: 2 }, missing: "right", skills: ["equality.relation"] }, "balance_bay"],
    [{ ...base, type: "balance_equation", variant: "heavier", left: 3, right: 1, objects: ["coconut", "leaf"], ask: "heavier", missing: "right", skills: ["measurement.attributes"] }, "balance_bay"],
    [{ ...base, type: "compare_quantity", variant: "spots", a: 5, b: 7, targetForm: "dice", scatterSeed: 1, options: [{ count: 4, form: "dice", seed: 2 }, { count: 5, form: "frame", seed: 3 }, { count: 6, form: "fingers", seed: 4 }, { count: 7, form: "row", seed: 5 }], skills: ["number_sense.subitize"] }, "jaguar_rocks"],
  ];

  it.each(WAVE_1B)("places a Wave 1b item by its kind where its home skill lives (%#)", (activity, region) => {
    expect(regionByType(activity)).toBe(region);
    expect(regionOf(activity)).toBe(region);
  });

  it("places all eight Wave 1b kinds, so a family's first item already reads in its host's voice", () => {
    expect(new Set(WAVE_1B.map(([a]) => `${a.type}:${a.variant}`)).size).toBe(8);
    expect(guideFor(WAVE_1B[0][0])).toBe("zen"); // Hop Off the Log at Hammock Hollow
    expect(guideFor(WAVE_1B[4][0])).toBe("rhythm"); // Count On From the Bigger at Lily Pond
    expect(guideFor(WAVE_1B[9][0])).toBe("sage"); // Jaguar Spots at Jaguar Rocks
    expect(guideFor(WAVE_1B[8][0])).toBe("pixel"); // Which Is Heavier? on the river
  });

  it("hops Count On From the Bigger along Rhythm's pond, within ten and past it", () => {
    expect(numberLineTheme(WAVE_1B[4][0])).toBe("pond");
    expect(numberLineTheme(WAVE_1B[5][0])).toBe("pond");
    // With no skill tag the type rule alone must say the pond too (the theme is never Beaker's vines).
    expect(numberLineTheme({ ...WAVE_1B[4][0], skills: [] })).toBe("pond");
  });

  it("swings the counting lines along Beaker's vines, and counts back on the bed only up to ten", () => {
    const line = (a: Record<string, unknown>) => numberLineTheme({ ...base, type: "number_line_jump", skills: ["number_sense.count_sequence"], ...a } as unknown as Activity);
    expect(line({ variant: "count_on_from", start: 12, target: 15, step: 3 })).toBe("vines"); // past ten, still the vines (not the pond)
    expect(line({ variant: "decades", start: 0, target: 40, step: 40, interval: 10 })).toBe("vines");
    expect(line({ variant: "count_back", start: 20, target: 16, step: -4 })).toBe("vines"); // the bed holds ten
    expect(line({ variant: "count_back", start: 10, target: 7, step: -3 })).toBe("bed"); // Five Little Monkeys, as before
  });

  it("an activity is hosted by the guide of the region its skill belongs to", () => {
    const ten: Activity = { ...base, type: "ten_frame_build", target: 7, frames: 1, skills: ["number_sense.cardinality"] };
    const teen: Activity = { ...base, type: "ten_frame_build", target: 14, frames: 2, skills: ["place_value.teen"] };
    const fact: Activity = { ...base, type: "fact_recall", fact: [3, "+", 4], skills: ["fluency.add_within_20"] };
    const bal: Activity = {
      ...base,
      type: "balance_equation",
      left: 3,
      right: 3,
      missing: "right",
      skills: ["equality.relation"],
    };
    expect(guideFor(ten)).toBe("beaker");
    expect(guideFor(teen)).toBe("atlas");
    expect(guideFor(fact)).toBe("rhythm");
    expect(guideFor(bal)).toBe("pixel");
  });

  it("the type rule the story copy uses agrees with the skill tags for every item the session serves", () => {
    for (const activity of CONTENT) expect(regionByType(activity), activity.id).toBe(regionOf(activity));
  });

  it("an activity with no skill tag falls back to the type rule", () => {
    const make: Activity = { ...base, type: "make_ten", addend: 3, skills: [] };
    expect(regionOf(make)).toBe("fact_forest");
  });

  describe("a warm-up drawn on the host place's board", () => {
    const counting: Activity = { ...base, type: "ten_frame_build", target: 7, frames: 1, skills: ["number_sense.cardinality"] };

    it("takes the host's cells: Beaker's basket, Rhythm's raft, Atlas's crates", () => {
      expect(boardThemeFor(counting)).toBe("basket");
      expect(boardThemeFor(hostedBy(counting, "place_valley"))).toBe("crate");
      expect(boardThemeFor(hostedBy(counting, "fact_forest"))).toBe("raft");
      const bond: Activity = { ...base, type: "make_ten", addend: 4, skills: ["fluency.make_ten"] };
      expect(boardThemeFor(hostedBy(bond, "number_meadow"))).toBe("basket");
      expect(boardThemeFor(hostedBy(bond, "place_valley"))).toBe("crate");
    });

    it("the voice and the grading stay the item's own; the ask names the board it is drawn on", () => {
      const hosted = hostedBy(counting, "place_valley");
      expect(hosted).toEqual(counting); // the same fields
      expect(guideFor(hosted)).toBe("beaker");
      expect(regionOf(hosted)).toBe("number_meadow");
      expect(gradeAnswer(hosted, { kind: "count", value: 7 })).toEqual(gradeAnswer(counting, { kind: "count", value: 7 }));
      expect(boardHostOf(hosted)).toBe("place_valley");
      expect(boardHostOf(counting)).toBe("number_meadow");
      // Beaker still asks, but for the crate he is drawing on, not his basket (P1's hosted warm-up review issue)
      expect(storyFor(counting, "concrete").ask).toBe("Ooh, bananas! Put 7 bananas in my basket!");
      expect(storyFor(hosted, "concrete").ask).toBe("Ooh, bananas! Put 7 bananas in the crate!");
      expect(storyFor(hostedBy(counting, "fact_forest"), "concrete").ask).toBe("Ooh, bananas! Put 7 bananas on the raft!");
      expect(storyFor(hosted, "pictorial")).toEqual(storyFor(counting, "pictorial")); // "in the ten-frame" fits every board
      const bond: Activity = { ...base, type: "make_ten", addend: 4, skills: ["fluency.make_ten"] };
      expect(storyFor(hostedBy(bond, "number_meadow"), "concrete").ask).toBe("Plip, plop! 4 coconuts are in the basket. Add more to fill it up to 10!");
      expect(storyFor(hostedBy(bond, "place_valley"), "concrete").ask).toBe("Plip, plop! 4 coconuts are in the crate. Add more to fill it up to 10!");
    });

    it("a warm-up on a board the host does not redraw keeps its own words", () => {
      for (const host of ["balance_bay", "jaguar_rocks", "hammock_hollow"]) {
        expect(storyFor(hostedBy(counting, host), "concrete")).toEqual(storyFor(counting, "concrete"));
      }
    });

    it("keeps boards no other place draws: the chain, the number lines, the mats, the seesaw", () => {
      const chain: Activity = { ...counting, variant: "chain", layout: "chain" };
      expect(boardThemeFor(hostedBy(chain, "place_valley"))).toBe("chain");
      const fact: Activity = { ...base, type: "fact_recall", fact: [3, "+", 4], skills: ["fluency.add_within_20"] };
      expect(boardThemeFor(hostedBy(fact, "balance_bay"))).toBe(boardThemeFor(fact));
      const leap: Activity = { ...base, type: "number_line_jump", start: 7, target: 13, step: 6, skills: ["fluency.add_within_20"] };
      expect(boardThemeFor(hostedBy(leap, "balance_bay"))).toBe("pond");
      const vine: Activity = { ...base, type: "number_line_jump", start: 2, target: 5, step: 3, skills: ["number_sense.count"] };
      expect(boardThemeFor(hostedBy(vine, "fact_forest"))).toBe("vines"); // its ask names Beaker's vines, so the decor stays
      expect(boardThemeFor(hostedBy(counting, "balance_bay"))).toBe("basket"); // the river has no cells
      expect(boardThemeFor(hostedBy(counting, "jaguar_rocks"))).toBe("basket"); // not painted yet
    });

    it("keeps the board of every kind but the default cells, which draws its own round its cells", () => {
      // Firefly Count trains counting how many, a warm-up at Lily Pond and Tower Cliffs; Under the Leaf
      // and Coconut Spill below ten train number bonds, a warm-up at Lily Pond. Wave 1b's ten-frame
      // kinds join the list as their package ships them (F7's scratch landing), so it is a floor.
      const variants = CONTENT.filter((c) => (c.type === "ten_frame_build" || c.type === "make_ten") && c.variant !== undefined);
      const shown = new Set(variants.map((c) => c.variant));
      for (const variant of ["chain", "scatter", "fill_to", "join", "hidden", "spill"]) expect(shown, variant).toContain(variant);
      for (const item of variants) {
        for (const host of ["number_meadow", "fact_forest", "place_valley"]) {
          expect(boardThemeFor(hostedBy(item, host)), `${item.id} at ${host}`).toBe(boardThemeFor(item));
        }
      }
      // A teen ten-frame keeps its crates wherever it is played.
      const teen: Activity = { ...counting, target: 14, frames: 2, skills: ["place_value.teen"] };
      expect(boardThemeFor(hostedBy(teen, "fact_forest"))).toBe("crate");
    });

    it("draws One More Banana on the basket at every size, its teen baskets too, never on Atlas's crates", () => {
      const fillTo = CONTENT.filter((c) => kindKey(c) === "ten_frame_build:fill_to");
      expect(fillTo.some((c) => c.type === "ten_frame_build" && c.target > 10)).toBe(true); // the teen baskets this is about
      for (const item of fillTo) expect(boardThemeFor(item), item.id).toBe("basket");
    });

    it("hosting by the item's own place, or by a place that is not a Jungle region, changes nothing", () => {
      expect(hostedBy(counting, "number_meadow")).toBe(counting);
      expect(hostedBy(counting, "coral_reef")).toBe(counting);
    });
  });

  it("each activity is played on its region's board", () => {
    const at = (a: Record<string, unknown>) => boardThemeFor({ ...base, skills: [], ...a } as unknown as Activity);
    expect(at({ type: "ten_frame_build", target: 6, frames: 1 })).toBe("basket");
    expect(at({ type: "ten_frame_build", target: 16, frames: 2 })).toBe("crate");
    expect(at({ type: "make_ten", addend: 4 })).toBe("raft");
    expect(at({ type: "ten_frame_build", target: 6, frames: 1, layout: "chain" })).toBe("chain");
    expect(at({ type: "number_line_jump", start: 0, target: 5 })).toBe("vines");
    expect(at({ type: "number_line_jump", start: 6, target: 4, step: -2 })).toBe("bed");
    expect(at({ type: "number_line_jump", start: 7, target: 13, step: 6 })).toBe("pond");
    expect(at({ type: "base_ten_compose", value: 34 })).toBe("cliff");
    expect(at({ type: "balance_equation", left: 2, right: 2, missing: "left" })).toBe("river");
  });
});
