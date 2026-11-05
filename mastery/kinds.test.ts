import { describe, it, expect } from "vitest";
import type { Activity, ActivityOf } from "../core/types";
import { BKT_DEFAULTS } from "../core/constants";
import { ALL_KINDS, type KindKey } from "../core/kind";
import { CONTENT } from "../content/index";
import { REACH_COST } from "./evidence";
import { NOT_READY_COST } from "./select";
import { SKILL_DAG } from "./dag";
import { COUNT_ON_LADDER } from "../player/wave1bSamples";
import {
  bktParamsFor,
  factKey,
  KIND_GUESS,
  SKILL_GUESS,
  SPILL_GUESS,
  KIND_HOLD_COST,
  KIND_HOLD_SUCCESSES,
  KIND_STAY_COST,
  kindCost,
  type KindRuns,
  kindRunsFromAttempts,
  kindsBySkill,
  kindSharesBySkill,
  kindsSeenFromAttempts,
  type MastersItem,
  recordKind,
  ROTATE_SEEN_COST,
  ROTATE_SHARE_COST,
  rotationCost,
} from "./kinds";

const base = { cpa: "concrete" as const, promptAudio: "a", skills: ["number_sense.count"] };
const frame = (n: number): Activity => ({ ...base, id: `tf:${n}`, type: "ten_frame_build", target: n, frames: 1 });
const hop = (n: number): Activity => ({ ...base, id: `nl:${n}`, type: "number_line_jump", start: 0, target: n, step: n });
const pool = [frame(1), frame(2), frame(3), hop(1), hop(2)];
const inPool = kindsBySkill(pool);
const byId = new Map(pool.map((a) => [a.id, a] as const));
/** Every kind can master every skill of its items (the rule for the single-skill items above). */
const every: MastersItem = () => true;
/** The home rule (`content/kinds.ts` `mastersSkill` without `supportOnly`): only an item's first skill. */
const homeOnly: MastersItem = (item, skill) => item.skills[0] === skill;

describe("kind rotation within a skill", () => {
  it("holds a skill on its current kind until two first-try successes, then leans toward another kind", () => {
    const runs: KindRuns = new Map();
    recordKind(runs, frame(1), false, every); // a guided demonstration: the kind is current, no success
    expect(runs.get("number_sense.count")).toEqual({ kind: "ten_frame_build:default", successes: 0 });
    expect(kindCost(hop(1), runs, inPool)).toBe(KIND_HOLD_COST); // another kind is held off
    expect(kindCost(frame(2), runs, inPool)).toBe(0);
    recordKind(runs, frame(2), true, every);
    expect(kindCost(hop(1), runs, inPool)).toBe(KIND_HOLD_COST); // one success is not enough
    recordKind(runs, frame(3), true, every);
    expect(runs.get("number_sense.count")?.successes).toBe(KIND_HOLD_SUCCESSES);
    expect(kindCost(hop(1), runs, inPool)).toBe(0); // now another kind is free
    expect(kindCost(frame(1), runs, inPool)).toBe(KIND_STAY_COST); // and staying costs a little
  });

  it("a miss keeps the kind and adds no success", () => {
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 1 }]]);
    recordKind(runs, frame(2), false, every);
    expect(runs.get("number_sense.count")).toEqual({ kind: "ten_frame_build:default", successes: 1 });
  });

  it("moving to another kind starts its run (one success when that first try was right)", () => {
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 2 }]]);
    recordKind(runs, hop(1), true, every);
    expect(runs.get("number_sense.count")).toEqual({ kind: "number_line_jump:default", successes: 1 });
  });

  it("never pushes a skill off its only kind, and a skill with no run costs nothing", () => {
    const onlyFrames = kindsBySkill([frame(1), frame(2)]);
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 5 }]]);
    expect(kindCost(frame(1), runs, onlyFrames)).toBe(0);
    expect(kindCost(frame(1), new Map(), inPool)).toBe(0);
  });

  it("charges the hold in full when any one of an item's skills is held on another kind", () => {
    const two: Activity = { ...hop(3), skills: ["number_sense.count", "number_sense.cardinality"] };
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 0 }]]);
    expect(kindCost(two, runs, kindsBySkill([...pool, two]))).toBe(KIND_HOLD_COST); // never halved: the hold stays exact
    // Kept larger than anything else that can tell two items of one skill apart: Elo at half weight, rung +
    // solved, the reach cost, and readiness through a second skill on one of them.
    expect(KIND_HOLD_COST).toBeGreaterThan(0.5 + 0.45 + REACH_COST + NOT_READY_COST / 2 + ROTATE_SEEN_COST + ROTATE_SHARE_COST);
  });

  it("averages the stay cost over an item's skills, and ignores a mastered skill's kind", () => {
    const two: Activity = { ...frame(4), skills: ["number_sense.count", "number_sense.cardinality"] };
    const both = kindsBySkill([...pool, two, { ...hop(4), skills: ["number_sense.cardinality"] }]);
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 2 }]]);
    expect(kindCost(two, runs, both)).toBe(KIND_STAY_COST / 2); // only count has had its successes on ten-frames
    const held: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 0 }]]);
    expect(kindCost(hop(1), held, inPool, new Set(["number_sense.count"]))).toBe(0); // a mastered skill holds nothing
  });

  it("while a skill rotates, tries a kind never played first, then the kind that holds most of the skill", () => {
    const chain = (n: number): Activity => ({ ...base, id: `ch:${n}`, type: "ten_frame_build", variant: "chain", target: n, frames: 1 });
    const three = [...pool, hop(3), hop(4), chain(1)]; // count: 3 frames, 4 hops, 1 chain
    const shares = kindSharesBySkill(three);
    expect(shares.get("number_sense.count")?.get("number_line_jump:default")).toBeCloseTo(4 / 8);
    const rotating: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 2 }]]);
    const none = new Set<KindKey>();
    // two kinds never played: the hops hold more of the skill, so they cost less
    expect(rotationCost(hop(1), rotating, shares, none)).toBeCloseTo(ROTATE_SHARE_COST * (1 - 4 / 8));
    expect(rotationCost(chain(1), rotating, shares, none)).toBeCloseTo(ROTATE_SHARE_COST * (1 - 1 / 8));
    expect(rotationCost(hop(1), rotating, shares, none)).toBeLessThan(rotationCost(chain(1), rotating, shares, none));
    // a kind already played waits behind one never played
    const played = new Set<KindKey>(["number_line_jump:default"]);
    expect(rotationCost(hop(1), rotating, shares, played)).toBeGreaterThan(rotationCost(chain(1), rotating, shares, played));
    // nothing while the skill is held, on its current kind, or mastered
    const held: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 1 }]]);
    expect(rotationCost(hop(1), held, shares, none)).toBe(0);
    expect(rotationCost(frame(1), rotating, shares, none)).toBe(0);
    expect(rotationCost(hop(1), rotating, shares, none, new Set(["number_sense.count"]))).toBe(0);
  });

  it("rebuilds the runs and the kinds seen from the attempt log, in time order, guided tries included as seen", () => {
    const log = [
      { activityId: "nl:1", correct: true, ts: 30 },
      { activityId: "tf:1", correct: true, ts: 10, guided: true as const },
      { activityId: "tf:2", correct: true, ts: 20 },
      { activityId: "gone:1", correct: true, ts: 40 }, // an item no longer in the content
    ];
    expect(kindRunsFromAttempts(log, byId, every).get("number_sense.count")).toEqual({ kind: "number_line_jump:default", successes: 1 });
    expect([...kindsSeenFromAttempts(log, byId)].sort()).toEqual(["number_line_jump:default", "ten_frame_build:default"]);
    // Replaying only the first two shows the guided try counted no success.
    expect(kindRunsFromAttempts(log.slice(1, 3), byId, every).get("number_sense.count")).toEqual({ kind: "ten_frame_build:default", successes: 1 });
  });
});

describe("a supporting kind never takes over a skill's run (Wave 1b contract E16 (a))", () => {
  // A spill-like item: its home is another skill, and it also trains counting, which it cannot master.
  const spill = (n: number): Activity => ({ ...base, id: `sp:${n}`, type: "make_ten", variant: "spill", addend: n, skills: ["number_sense.cardinality", "number_sense.count"] });
  const supportsCount: MastersItem = (item, skill) => homeOnly(item, skill);

  it("moves only the skills the item's kind can master, and counts a success only for them", () => {
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 1 }]]);
    recordKind(runs, spill(3), true, supportsCount);
    expect(runs.get("number_sense.count"), "counting stays on its own kind, its success count unchanged").toEqual({ kind: "ten_frame_build:default", successes: 1 });
    expect(runs.get("number_sense.cardinality"), "the home skill moves to the spill").toEqual({ kind: "make_ten:spill", successes: 1 });
    recordKind(runs, spill(4), true, supportsCount);
    expect(runs.get("number_sense.count")?.successes).toBe(1);
    expect(runs.get("number_sense.cardinality")?.successes).toBe(2);
  });

  it("a skill only ever played on a supporting kind has no run, so it holds nothing", () => {
    const runs: KindRuns = new Map();
    recordKind(runs, spill(3), false, supportsCount);
    expect(runs.has("number_sense.count")).toBe(false);
    // So the kind that can master counting pays no hold for it.
    expect(kindCost(frame(2), runs, kindsBySkill([...pool, spill(3)], supportsCount))).toBe(0);
  });

  it("while a skill is held on its own kind, the supporting kind still pays the hold, and keeps paying it", () => {
    const runs: KindRuns = new Map([["number_sense.count", { kind: "ten_frame_build:default" as KindKey, successes: 0 }]]);
    const kinds = kindsBySkill([...pool, spill(3)], supportsCount);
    expect(kindCost(spill(3), runs, kinds)).toBe(KIND_HOLD_COST);
    recordKind(runs, spill(3), true, supportsCount); // a spill served anyway (nothing else to play) leaves the hold in place
    expect(kindCost(spill(4), runs, kinds), "the next spill is still held off").toBe(KIND_HOLD_COST);
    expect(kindCost(frame(2), runs, kinds), "and the ten-frame never is").toBe(0);
  });

  it("the log replay applies the same rule as the live record", () => {
    const items = [...pool, spill(3), spill(4)];
    const ids = new Map(items.map((a) => [a.id, a] as const));
    const log = [
      { activityId: "tf:1", correct: true, ts: 10 },
      { activityId: "sp:3", correct: true, ts: 20 },
      { activityId: "sp:4", correct: true, ts: 30 },
    ];
    const live: KindRuns = new Map();
    for (const a of log) recordKind(live, ids.get(a.activityId)!, a.correct, supportsCount);
    expect(kindRunsFromAttempts(log, ids, supportsCount)).toEqual(live);
    expect(live.get("number_sense.count")).toEqual({ kind: "ten_frame_build:default", successes: 1 });
  });
});

/** Contract wave-1b.md E14, F4: a run's success is evidence (`countsAs`), live and from the log alike. */
describe("a strategy kind's run counts only efficient starts as successes", () => {
  const ids = new Map(COUNT_ON_LADDER.map((a) => [a.id, a] as const));
  const [a, b, c, d] = COUNT_ON_LADDER;
  const log = [
    { activityId: a.id, correct: true, ts: 10, strategy: "count_on.from-bigger" },
    { activityId: b.id, correct: true, ts: 20, strategy: "count_on.started-smaller" },
    { activityId: c.id, correct: true, ts: 30 }, // no start traced: inefficient
    { activityId: d.id, correct: true, ts: 40, strategy: "count_on.direct" },
  ];

  it("an inefficient right start is no success for counting on (its only mastering skill here)", () => {
    const runs: KindRuns = new Map();
    recordKind(runs, a, true, every, "count_on.started-smaller");
    expect(runs.get("fluency.count_on")).toEqual({ kind: "number_line_jump:count_on", successes: 0 });
    expect(runs.get("fluency.add_within_20")).toEqual({ kind: "number_line_jump:count_on", successes: 1 }); // an ordinary success for adding
    recordKind(runs, b, true, every, "count_on.from-bigger");
    expect(runs.get("fluency.count_on")?.successes).toBe(1);
  });

  it("the log replay applies the same rule as the live record, with each attempt's strategy", () => {
    const live: KindRuns = new Map();
    for (const x of log) recordKind(live, ids.get(x.activityId)!, x.correct, homeOnly, x.strategy);
    expect(kindRunsFromAttempts(log, ids, homeOnly)).toEqual(live);
    expect(live.get("fluency.count_on")).toEqual({ kind: "number_line_jump:count_on", successes: 2 }); // from-bigger and direct
  });
});

describe("BKT guess and slip per kind", () => {
  /** Wave 1b's eight kinds (contract wave-1b.md E2): their rows are new in F3, not the old rule's. */
  const WAVE_1B: readonly KindKey[] = [
    "ten_frame_build:separate",
    "ten_frame_build:double",
    "ten_frame_build:story",
    "number_line_jump:count_on",
    "base_ten_compose:another_way",
    "balance_equation:true_false",
    "balance_equation:heavier",
    "compare_quantity:spots",
  ];

  /** The if-chain `bktParamsFor` was before the table (f95f5cd): the table must give the same for every kind it knew. */
  const before = (kind: KindKey): number =>
    kind === "compare_quantity:default" || kind === "compare_quantity:numerals" ? 1 / 3 : kind === "make_ten:spill" ? SPILL_GUESS : 0.1;

  it("the table gives every kind before Wave 1b the guess the old rule gave it, for the kind and for every skill", () => {
    expect(Object.keys(KIND_GUESS).sort(), "one row per kind, and only kinds").toEqual([...ALL_KINDS].sort());
    const earlier = ALL_KINDS.filter((kind) => !WAVE_1B.includes(kind));
    expect(earlier).toHaveLength(22);
    for (const kind of earlier) {
      expect(bktParamsFor(kind), kind).toEqual({ ...BKT_DEFAULTS, pGuess: before(kind) });
      for (const skill of Object.keys(SKILL_DAG)) expect(bktParamsFor(kind, skill), `${kind} for ${skill}`).toEqual({ ...BKT_DEFAULTS, pGuess: before(kind) });
    }
  });

  it("names each Wave 1b kind's honest guess: three-way judgements and narrowed spot cards one in three, every other one in ten", () => {
    // Fair Seesaw? (balances, left down, right down) and Which Is Heavier? (left, right, same) are three-way
    // choices; Jaguar Spots' four cards narrow to the three near the target (contract wave-1b.md E8, E9, E10).
    for (const kind of ["balance_equation:true_false", "balance_equation:heavier", "compare_quantity:spots"] as const) {
      expect(bktParamsFor(kind).pGuess, kind).toBeCloseTo(1 / 3);
    }
    // A numeral from ten, a number typed, a board built or a landing on the line.
    for (const kind of ["ten_frame_build:separate", "ten_frame_build:double", "ten_frame_build:story", "number_line_jump:count_on", "base_ten_compose:another_way"] as const) {
      expect(bktParamsFor(kind).pGuess, kind).toBe(0.1);
    }
    for (const kind of WAVE_1B) expect(bktParamsFor(kind).pSlip, kind).toBe(BKT_DEFAULTS.pSlip);
  });

  it("gives Count On From the Bigger a two-way start for counting on and a landing on the line for adding within 20 (E14)", () => {
    expect(SKILL_GUESS).toEqual({ "number_line_jump:count_on": { "fluency.count_on": 0.5 } }); // the only per-skill guess
    expect(bktParamsFor("number_line_jump:count_on", "fluency.count_on").pGuess).toBe(0.5);
    expect(bktParamsFor("number_line_jump:count_on", "fluency.add_within_20").pGuess).toBe(0.1);
    expect(bktParamsFor("number_line_jump:count_on").pGuess, "no skill: the kind's guess").toBe(0.1);
    // The override is the count_on kind's alone: another kind asked for counting on keeps its own guess.
    expect(bktParamsFor("number_line_jump:count_on_from", "fluency.count_on").pGuess).toBe(KIND_GUESS["number_line_jump:count_on_from"]);
  });

  it("a per-skill guess wins over the kind's for that skill only", () => {
    SKILL_GUESS["number_line_jump:count_on_from"] = { "number_sense.count": 0.5 };
    try {
      expect(bktParamsFor("number_line_jump:count_on_from", "number_sense.count").pGuess).toBe(0.5);
      expect(bktParamsFor("number_line_jump:count_on_from", "number_sense.count_sequence").pGuess).toBe(KIND_GUESS["number_line_jump:count_on_from"]);
      expect(bktParamsFor("number_line_jump:count_on_from").pGuess, "no skill: the kind's guess").toBe(KIND_GUESS["number_line_jump:count_on_from"]);
    } finally {
      delete SKILL_GUESS["number_line_jump:count_on_from"];
    }
  });

  it("a three-way choice is a one-in-three guess, a spill one in two; a board or a number pad is a rare lucky answer", () => {
    expect(bktParamsFor("compare_quantity:default").pGuess).toBeCloseTo(1 / 3);
    expect(bktParamsFor("compare_quantity:numerals").pGuess).toBeCloseTo(1 / 3);
    expect(bktParamsFor("make_ten:spill").pGuess).toBe(0.5);
    expect(bktParamsFor("make_ten:spill").pSlip).toBe(BKT_DEFAULTS.pSlip);
    const choices = new Set<KindKey>(["compare_quantity:default", "compare_quantity:numerals", "compare_quantity:spots", "balance_equation:true_false", "balance_equation:heavier", "make_ten:spill"]);
    for (const kind of ALL_KINDS.filter((k) => !choices.has(k))) {
      expect(bktParamsFor(kind).pGuess, kind).toBe(0.1);
      expect(bktParamsFor(kind).pSlip, kind).toBe(BKT_DEFAULTS.pSlip);
    }
  });
});

describe("one spaced-review slot per fact", () => {
  const fact = (id: string, f: [number, "+" | "-", number], variant?: "within_5"): ActivityOf<"fact_recall"> => ({
    id,
    type: "fact_recall",
    fact: f,
    skills: ["fluency.within_5"],
    cpa: "abstract",
    promptAudio: "a",
    ...(variant ? { variant } : {}),
  });

  it("a Five-Finger Facts item shares the slot of the same fact to 20", () => {
    expect(factKey(fact("fact_recall:within_5-2+3", [2, "+", 3], "within_5"))).toBe(factKey(fact("fact:2+3", [2, "+", 3])));
    expect(factKey(fact("fact_recall:within_5-5-2", [5, "-", 2], "within_5"))).toBe("fact:5-2");
    expect(factKey(fact("a", [2, "+", 3]))).not.toBe(factKey(fact("b", [3, "+", 2]))); // the turnaround is another fact
  });

  it("equals every existing fact's id, so slots saved before the key carry on", () => {
    const facts = CONTENT.filter((c): c is ActivityOf<"fact_recall"> => c.type === "fact_recall" && c.variant === undefined);
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) expect(factKey(f)).toBe(f.id);
  });
});
