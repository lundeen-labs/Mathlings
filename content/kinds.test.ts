import { describe, it, expect } from "vitest";
import { ALL_KINDS, kindKey } from "../core/kind";
import type { Activity } from "../core/types";
import { KIND_META, PRODUCIBLE_TAGS, producibleTags } from "./kinds";
import { CONTENT, validateContent } from "./index";

/** The 13 Wave 1a kinds (contract wave-0-1a §2.4), declared in F0.4 and built by the family packages. */
const WAVE_1A = [
  "ten_frame_build:scatter",
  "ten_frame_build:fill_to",
  "ten_frame_build:join",
  "number_line_jump:count_on_from",
  "number_line_jump:decades",
  "number_line_jump:count_back",
  "make_ten:spill",
  "make_ten:hidden",
  "base_ten_compose:bundle",
  "balance_equation:turnaround",
  "balance_equation:any_slot",
  "compare_quantity:numerals",
  "fact_recall:within_5",
];

const itemsOf = (kind: string) => CONTENT.filter((item) => kindKey(item) === kind);

describe("KIND_META and PRODUCIBLE_TAGS", () => {
  it("have one entry per kind, in kind order", () => {
    expect(Object.keys(KIND_META)).toEqual([...ALL_KINDS]);
    expect(Object.keys(PRODUCIBLE_TAGS)).toEqual([...ALL_KINDS]);
  });

  it("name every kind once, each catalogue row at most once", () => {
    const rows = Object.values(KIND_META).flatMap((m) => (m.row === undefined ? [] : [m.row]));
    expect(new Set(rows).size).toBe(rows.length);
    for (const row of rows) expect(row).toBeGreaterThanOrEqual(1);
    for (const row of rows) expect(row).toBeLessThanOrEqual(84);
    for (const kind of ALL_KINDS) expect(KIND_META[kind].name.trim().length, kind).toBeGreaterThan(0);
  });
});

describe("pending kinds", () => {
  it("are exactly the 13 Wave 1a kinds until their family packages ship them", () => {
    expect(ALL_KINDS.filter((k) => KIND_META[k].pending)).toEqual(WAVE_1A);
  });

  it("have no items and list no tags; every shipped kind has items and tags", () => {
    for (const kind of ALL_KINDS) {
      if (KIND_META[kind].pending) {
        expect(itemsOf(kind), kind).toHaveLength(0);
        expect(PRODUCIBLE_TAGS[kind], kind).toEqual([]);
      } else {
        expect(itemsOf(kind).length, kind).toBeGreaterThan(0);
        expect(PRODUCIBLE_TAGS[kind].length, kind).toBeGreaterThan(0);
      }
    }
  });

  it("stop an item of a pending kind from loading", () => {
    const hidden: Activity = {
      id: "make_ten:hidden-8-5",
      type: "make_ten",
      variant: "hidden",
      whole: 8,
      addend: 5,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: "a",
      misconceptionTags: [],
    };
    expect(() => validateContent([hidden])).toThrow(/make_ten:hidden.*pending/);
  });
});

describe("producibleTags", () => {
  it("is the item's kind's list, and every CONTENT item declares exactly it", () => {
    for (const item of CONTENT) {
      expect(producibleTags(item)).toBe(PRODUCIBLE_TAGS[kindKey(item)]);
      expect(item.misconceptionTags, item.id).toEqual(producibleTags(item));
    }
  });
});
