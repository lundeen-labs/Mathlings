import { describe, it, expect } from "vitest";
import { CONTENT } from "../content/index";
import { PRODUCIBLE_STRATEGIES, PRODUCIBLE_TAGS } from "../content/kinds";
import { CORRECTIONS } from "../content/misconceptions";
import { kindKey, type KindKey } from "../core/kind";
import { STRATEGY_EVIDENCE } from "../mastery/evidence";
import { answerSpace } from "./answerSpace";
import { gradeAnswer } from "./kernel";
import { strategyOf } from "./strategy";
import { COUNT_ON, WAVE_1B_SAMPLES } from "./wave1bSamples";

/** CONTENT and the synthetic Wave 1b items, so a kind with no items yet is swept too. */
const ITEMS = [...CONTENT, ...WAVE_1B_SAMPLES];

describe("strategyOf", () => {
  it("names where a count on started, on right and wrong answers alike, through the grade", () => {
    expect(strategyOf(COUNT_ON, { kind: "position", value: 9, from: 7 })).toBe("count_on.from-bigger");
    expect(gradeAnswer(COUNT_ON, { kind: "position", value: 9, from: 2 })).toEqual({ correct: true, strategy: "count_on.started-smaller" });
    const miss = gradeAnswer(COUNT_ON, { kind: "position", value: 8, from: 7 });
    expect(miss.correct).toBe(false);
    expect(miss.strategy).toBe("count_on.from-bigger");
  });

  // Over every shipped kind that names no strategy: Count On From the Bigger's items arrive with Q3 (F7's
  // scratch landing), and its strategies are checked by the closure below.
  it("names nothing for a kind without strategies, so their grades are unchanged", () => {
    for (const item of CONTENT.filter((c) => PRODUCIBLE_STRATEGIES[kindKey(c)] === undefined)) {
      for (const answer of answerSpace(item)) expect(gradeAnswer(item, answer).strategy, item.id).toBeUndefined();
    }
  });
});

/**
 * Strategy closure (contract wave-1b.md §3.1 F4 (4)): what is emitted is declared, what is declared is
 * emitted by some answer, and a strategy tag is never a misconception tag.
 */
describe("strategy closure", () => {
  const emitted = new Map<KindKey, Set<string>>();
  for (const item of ITEMS) {
    const set = emitted.get(kindKey(item)) ?? new Set<string>();
    for (const answer of answerSpace(item)) {
      const s = strategyOf(item, answer);
      if (s !== undefined) set.add(s);
    }
    emitted.set(kindKey(item), set);
  }

  it("emits only strategies its kind declares", () => {
    for (const [kind, set] of emitted) expect([...set].filter((s) => !(PRODUCIBLE_STRATEGIES[kind] ?? []).includes(s)), kind).toEqual([]);
  });

  it("emits every declared strategy from some answer of the kind's items", () => {
    for (const [kind, declared] of Object.entries(PRODUCIBLE_STRATEGIES) as [KindKey, readonly string[]][]) {
      expect([...(emitted.get(kind) ?? [])].sort(), kind).toEqual([...declared].sort());
    }
  });

  it("keeps strategy tags apart from misconception tags: none is producible as one, none has a correction", () => {
    const misconceptions = new Set(Object.values(PRODUCIBLE_TAGS).flat());
    for (const [kind, declared] of Object.entries(PRODUCIBLE_STRATEGIES)) {
      for (const s of declared ?? []) {
        expect(misconceptions.has(s), `${kind} ${s}`).toBe(false);
        expect(CORRECTIONS[s], `${kind} ${s}`).toBeUndefined();
      }
    }
  });

  it("every efficient strategy of the evidence rule is one its kind declares", () => {
    for (const [kind, rule] of Object.entries(STRATEGY_EVIDENCE) as [KindKey, { efficient: readonly string[] }][]) {
      for (const s of rule.efficient) expect(PRODUCIBLE_STRATEGIES[kind] ?? [], `${kind} ${s}`).toContain(s);
    }
  });

  it("declares Count On From the Bigger's five starts", () => {
    expect(PRODUCIBLE_STRATEGIES["number_line_jump:count_on"]).toEqual([
      "count_on.from-bigger",
      "count_on.started-smaller",
      "count_on.counted-all",
      "count_on.direct",
      "count_on.other-start",
    ]);
  });
});
