import { describe, it, expect } from "vitest";
import { ALL_KINDS } from "../core/kind";
import { CONTENT } from "../content/index";
import { PRODUCIBLE_TEN_FRAME } from "./diagnosers/tenFrame";
import { PRODUCIBLE_NUMBER_LINE } from "./diagnosers/numberLine";
import { PRODUCIBLE_MAKE_TEN } from "./diagnosers/makeTen";
import { PRODUCIBLE_BASE_TEN } from "./diagnosers/baseTen";
import { PRODUCIBLE_BALANCE } from "./diagnosers/balance";
import { PRODUCIBLE_COMPARE } from "./diagnosers/compare";
import { PRODUCIBLE_FACT } from "./diagnosers/fact";

// Each family's diagnosis table sits beside its diagnoser: diagnosers/<family>.test.ts. Those
// tests also run every row through `diagnose`, so the dispatcher is covered there.

describe("the per-kind producible tags", () => {
  const tables = {
    ten_frame_build: PRODUCIBLE_TEN_FRAME,
    number_line_jump: PRODUCIBLE_NUMBER_LINE,
    make_ten: PRODUCIBLE_MAKE_TEN,
    base_ten_compose: PRODUCIBLE_BASE_TEN,
    balance_equation: PRODUCIBLE_BALANCE,
    compare_quantity: PRODUCIBLE_COMPARE,
    fact_recall: PRODUCIBLE_FACT,
  };

  it("each family's table lists exactly its own type's kinds", () => {
    for (const [type, table] of Object.entries(tables)) {
      expect(Object.keys(table), type).toEqual(ALL_KINDS.filter((k) => k.startsWith(`${type}:`)));
    }
  });

  it("every type's default kind can name a misconception (the seven legacy diagnosers)", () => {
    for (const [type, table] of Object.entries(tables)) {
      expect((table as Record<string, readonly string[]>)[`${type}:default`].length, type).toBeGreaterThan(0);
    }
  });

  it("Barrel of Monkeys and Leap Frog are diagnosed like their type's default kind", () => {
    expect(PRODUCIBLE_TEN_FRAME["ten_frame_build:chain"]).toEqual(PRODUCIBLE_TEN_FRAME["ten_frame_build:default"]);
    // Leap Frog only leaps forward, so of the default line's tags it lacks just the one about taking away.
    expect(PRODUCIBLE_NUMBER_LINE["number_line_jump:leap"]).toEqual(
      PRODUCIBLE_NUMBER_LINE["number_line_jump:default"].filter((tag) => tag !== "numberline.added-not-subtracted"),
    );
    const leaps = CONTENT.filter((c) => c.type === "number_line_jump" && c.variant === "leap");
    expect(leaps.length).toBeGreaterThan(0);
    for (const leap of leaps) if (leap.type === "number_line_jump") expect(leap.target, leap.id).toBeGreaterThan(leap.start);
  });
});
