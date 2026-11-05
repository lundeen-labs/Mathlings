import { describe, it, expect } from "vitest";
import { type CountOnStep, countOnFrom, diagnoseNumberLine, PRODUCIBLE_NUMBER_LINE, PRODUCIBLE_STRATEGIES_NUMBER_LINE, strategyNumberLine } from "./numberLine";
import { diagnose } from "../diagnose";
import { kindKey } from "../../core/kind";
import type { ActivityOf } from "../../core/types";
import type { Answer } from "../kernel";

const base = { skills: ["s"], cpa: "concrete" as const, promptAudio: "a" };

interface Row {
  name: string;
  activity: ActivityOf<"number_line_jump">;
  answer: Answer;
  expected: string | undefined;
}

const rows: Row[] = [
  // ---- number_line_jump ----
  {
    name: "numberline didnt-move (landed on start)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 2 },
    expected: "numberline.didnt-move",
  },
  {
    name: "numberline off-by-one (target 9, landed 10)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 10 },
    expected: "numberline.off-by-one",
  },
  {
    name: "numberline added-not-subtracted (start 8, step -3, landed 11)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 8, target: 5, step: -3 },
    answer: { kind: "position", value: 11 },
    expected: "numberline.added-not-subtracted",
  },
  {
    name: "numberline wrong-direction (forward target, moved backward)",
    activity: { ...base, id: "nl", type: "number_line_jump", start: 2, target: 9, step: 7 },
    answer: { kind: "position", value: 0 },
    expected: "numberline.wrong-direction",
  },
];

describe("diagnose", () => {
  for (const row of rows) {
    it(row.name, () => {
      expect(diagnoseNumberLine(row.activity, row.answer)).toBe(row.expected);
      // The dispatcher sends this type to the family diagnoser, so both agree.
      expect(diagnose(row.activity, row.answer)).toBe(row.expected);
    });
  }

  it("every expected tag in the table is declared for its row's kind in PRODUCIBLE_NUMBER_LINE", () => {
    for (const row of rows) {
      if (row.expected) expect(PRODUCIBLE_NUMBER_LINE[kindKey(row.activity)], row.name).toContain(row.expected);
    }
  });
});

/** Count On From the Bigger's strategy (contract wave-1b.md E14): where counting started, from the board's moves. */
describe("count on: where the counting started", () => {
  // "2 + 7": the bigger addend is written second.
  const item: ActivityOf<"number_line_jump"> = { ...base, id: "number_line_jump:count_on-2-7", type: "number_line_jump", variant: "count_on", start: 2, step: 7, target: 9 };
  const strategy = (steps: CountOnStep[], value = 9) => strategyNumberLine(item, { kind: "position", value, from: countOnFrom(steps) });
  const hops = (from: number, to: number): CountOnStep[] => Array.from({ length: to - from + 1 }, (_, i) => ({ kind: "rest", tick: from + i }));

  it("from the bigger addend by a start card, by a drag, and hop by hop (7, 8, 9 from 7)", () => {
    expect(strategy([{ kind: "card", tick: 7 }, { kind: "rest", tick: 7 }, ...hops(8, 9)])).toBe("count_on.from-bigger");
    expect(strategy([{ kind: "rest", tick: 7 }, { kind: "rest", tick: 9 }])).toBe("count_on.from-bigger"); // dragged to 7, then to 9
    expect(strategy(hops(7, 9))).toBe("count_on.from-bigger");
    expect(countOnFrom(hops(7, 9))).toBe(7); // later moves along the line never change the start
  });

  it("started on the smaller addend hop by hop, and from the smaller start card", () => {
    expect(strategy(hops(2, 9))).toBe("count_on.started-smaller");
    expect(strategy([{ kind: "card", tick: 2 }, ...hops(3, 9)])).toBe("count_on.started-smaller");
  });

  it("a restart resets where it started: a new start card, or the marker sent home", () => {
    expect(strategy([...hops(2, 4), { kind: "card", tick: 7 }, ...hops(8, 9)])).toBe("count_on.from-bigger");
    expect(strategy([{ kind: "card", tick: 2 }, { kind: "home" }, ...hops(7, 9)])).toBe("count_on.from-bigger");
    expect(strategy([...hops(7, 8), { kind: "home" }, ...hops(2, 9)])).toBe("count_on.started-smaller");
    expect(countOnFrom([{ kind: "rest", tick: 5 }, { kind: "home" }])).toBeUndefined();
  });

  it("is a total mapping: counted all from 0, straight onto the sum, anywhere else, or no start traced", () => {
    expect(strategy(hops(0, 9))).toBe("count_on.counted-all");
    expect(strategy([{ kind: "rest", tick: 9 }])).toBe("count_on.direct");
    expect(strategy(hops(4, 9))).toBe("count_on.other-start");
    expect(strategy([])).toBe("count_on.other-start");
    expect(strategyNumberLine(item, { kind: "position", value: 9 })).toBe("count_on.other-start");
  });

  it("names the start on a wrong landing too, and the bigger addend whichever order it is written in", () => {
    expect(strategy(hops(7, 10), 10)).toBe("count_on.from-bigger");
    const biggerFirst = { ...item, id: "number_line_jump:count_on-7-2", start: 7, step: 2 };
    expect(strategyNumberLine(biggerFirst, { kind: "position", value: 9, from: 7 })).toBe("count_on.from-bigger");
    expect(strategyNumberLine(biggerFirst, { kind: "position", value: 9, from: 2 })).toBe("count_on.started-smaller");
  });

  it("names nothing on another kind, or for an answer that is not a landing", () => {
    expect(strategyNumberLine({ ...item, variant: "count_on_from" }, { kind: "position", value: 9, from: 7 })).toBeUndefined();
    expect(strategyNumberLine(item, { kind: "count", value: 9 })).toBeUndefined();
  });

  it("declares exactly the five starts for count_on, and no row for any other number-line kind", () => {
    expect(Object.keys(PRODUCIBLE_STRATEGIES_NUMBER_LINE)).toEqual(["number_line_jump:count_on"]);
  });
});
