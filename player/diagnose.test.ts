import { describe, it, expect } from "vitest";
import { PRODUCIBLE_TAGS } from "./diagnose";
import type { Activity } from "../core/types";

// Each family's diagnosis table sits beside its diagnoser: diagnosers/<family>.test.ts. Those
// tests also run every row through `diagnose`, so the dispatcher is covered there.

describe("diagnose", () => {
  it("PRODUCIBLE_TAGS covers all 7 activity types", () => {
    const types: Activity["type"][] = [
      "ten_frame_build",
      "number_line_jump",
      "make_ten",
      "base_ten_compose",
      "balance_equation",
      "compare_quantity",
      "fact_recall",
    ];
    for (const t of types) {
      expect(PRODUCIBLE_TAGS[t]).toBeDefined();
      expect(PRODUCIBLE_TAGS[t].length).toBeGreaterThan(0);
    }
    expect(Object.keys(PRODUCIBLE_TAGS).sort()).toEqual([...types].sort());
  });
});
