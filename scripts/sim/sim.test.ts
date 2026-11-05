import "fake-indexeddb/auto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect, beforeAll } from "vitest";
import { evaluate, formatVerdicts, parseArgs, ratchetBound } from "./compare";
import {
  type Engine,
  cellKey,
  isolatedContent,
  loadEngine,
  makeCell,
  nonMasteringRuns,
  parseSeeds,
  type PlaceCell,
  readConfig,
  runMetrics,
  runPlaces,
  type RunMetrics,
  type SimConfig,
  type SimFile,
  startSkills,
  summarize,
  type Trace,
  type TraceEntry,
  traced,
  writeSection,
} from "./harness";
import { COUNT_ON } from "../../player/wave1bSamples";

/**
 * The learner simulation's own checks (the long runs are `npm run sim`; this is the unit suite's share):
 * one seed of one place end to end, the metrics on a hand-made trace, and `compare.ts` on tiny fixtures.
 */

let engine: Engine;
beforeAll(async () => {
  engine = await loadEngine();
});

/** A configuration for one short run (Tower Cliffs, seed 1, 75%, 20 items, cold), written nowhere. */
function tinyConfig(over: Partial<SimConfig> = {}): SimConfig {
  return { ...readConfig("places", {}), regions: ["place_valley"], seeds: [1], accs: [0.75], n: 20, starts: ["cold"], base: null, ...over };
}

describe("one place, one seed, end to end", () => {
  it("plays 20 items of Tower Cliffs and reads them into a cell, the same on every run", async () => {
    const first = await runPlaces(engine, tinyConfig());
    const again = await runPlaces(engine, tinyConfig());
    expect(again, "seeded: a second run is identical").toEqual(first);
    const cell = first.cells[cellKey("place_valley", "cold", 0.75)];
    expect(cell.seeds).toEqual([1]);
    expect(cell.goal).toEqual(engine.placeSkills("place_valley"));
    expect(cell.baseGoal, "no base file: the base goal is the run's own").toEqual(cell.goal);
    expect(cell.empty).toBe(0);
    const demos = Object.values(cell.kinds).reduce((n, k) => n + k.demos[0], 0);
    expect(demos, "a cold start demonstrates each new kind once").toBeGreaterThan(0);
    expect(Object.keys(cell.skillTries).sort()).toEqual([...cell.goal].sort());
  }, 20_000);

  it("seeds the starts: cold nothing, prior the places before, in-place everything but the one skill", () => {
    expect(startSkills(engine, "place_valley", "cold")).toEqual([]);
    const before = [...engine.REGIONS[0].skills, ...engine.REGIONS[1].skills];
    expect(startSkills(engine, "place_valley", "prior")).toEqual(before);
    expect(startSkills(engine, "place_valley", "in-place", "place_value.teen")).toEqual([...before, "place_value.two_digit"]);
    expect(startSkills(engine, "number_meadow", "in-place", "number_sense.compare"), "R's start").toEqual([
      "number_sense.count",
      "number_sense.count_sequence",
      "number_sense.cardinality",
    ]);
  });

  it("isolates a kind: the home skill's other mastering kinds leave the pool, its own items and supporting kinds stay", () => {
    const kind = "ten_frame_build:scatter";
    const home = "number_sense.cardinality";
    const pool = isolatedContent(engine, kind, home);
    expect(pool.some((a) => engine.kindKey(a) !== kind && engine.mastersSkill(a, home)), "no other kind that masters it").toBe(false);
    expect(pool.filter((a) => engine.kindKey(a) === kind).length).toBe(engine.CONTENT.filter((a) => engine.kindKey(a) === kind).length);
    expect(pool.length).toBeLessThan(engine.CONTENT.length);
    const supporting = engine.CONTENT.filter((a) => a.skills.includes(home) && !engine.mastersSkill(a, home));
    for (const a of supporting) expect(pool).toContain(a);
  });

  it("traces an efficient start for a learner who names none on a count on, and leaves every other answer as it is", () => {
    expect(engine.efficientStart.get("number_line_jump:count_on")).toBe("count_on.from-bigger");
    expect(traced(engine, COUNT_ON, { correct: true })).toEqual({ correct: true, strategy: "count_on.from-bigger" });
    expect(traced(engine, COUNT_ON, { correct: false })).toEqual({ correct: false, strategy: "count_on.from-bigger" });
    // A heuristic learner that starts slowly keeps its own start.
    expect(traced(engine, COUNT_ON, { correct: true, strategy: "count_on.started-smaller" })).toEqual({ correct: true, strategy: "count_on.started-smaller" });
    for (const a of engine.CONTENT.slice(0, 40)) expect(traced(engine, a, { correct: true }), a.id).toEqual({ correct: true });
  });
});

describe("the metrics of one run", () => {
  const entry = (over: Partial<TraceEntry>): TraceEntry => ({
    id: "x",
    kind: "k:a",
    skills: ["s.one"],
    mastersFor: ["s.one"],
    from: "learn",
    demo: false,
    warm: false,
    ramp: false,
    tier: "concrete",
    correct: true,
    knownBefore: [],
    mastered: [],
    ...over,
  });

  it("counts goal and base-goal items, tries per skill, and per-kind tries, demonstrations and follows", () => {
    const entries = [
      entry({ id: "a1", demo: true }), // 0: demonstration of k:a, followed at 1
      entry({ id: "a2" }), // 1
      entry({ id: "b1", kind: "k:b", skills: ["s.two"], mastersFor: ["s.two"], demo: true }), // 2: demonstration of k:b, not followed within 2
      entry({ id: "a3", mastered: ["s.one"] }), // 3: s.one mastered
      entry({ id: "w1", kind: "k:w", skills: ["s.warm", "s.two"], mastersFor: ["s.warm"], from: "warm-up" }), // 4: supports s.two, no try of it
      entry({ id: "b2", kind: "k:b", skills: ["s.two"], mastersFor: ["s.two"], mastered: ["s.two"] }), // 5: goal reached
      entry({ id: "a4", from: "stretch" }), // 6: after the goal
    ];
    const trace: Trace = { entries, masteredAt: { "s.one": 3, "s.two": 5 }, goalAt: 5, knownAtEnd: ["s.one", "s.two"], empty: false };
    const m: RunMetrics = runMetrics(trace, { goal: ["s.one", "s.two"], baseGoal: ["s.one"], regionSkills: ["s.one", "s.two"], facets: {} });
    expect(m.goalItems).toBe(6);
    expect(m.baseGoalItems, "items touching s.one until it was mastered").toBe(3);
    expect(m.skillTries).toEqual({ "s.one": 3, "s.two": 2 });
    expect(m.kinds["k:a"]).toEqual({ learn: 2, first: 1, demos: 1, followed: 1, capture: 0 });
    expect(m.kinds["k:b"]).toEqual({ learn: 1, first: 5, demos: 1, followed: 0, capture: 0 });
    expect(m.kinds["k:w"], "a warm-up is a try").toEqual({ learn: 1, first: 4, demos: 0, followed: 0, capture: 0 });
    expect(m.served).toBe(7);
  });

  it("a skill never mastered leaves the goal and its tries null", () => {
    const trace: Trace = { entries: [entry({ id: "a1" })], masteredAt: {}, goalAt: null, knownAtEnd: [], empty: true };
    const m = runMetrics(trace, { goal: ["s.one"], baseGoal: ["s.one"], regionSkills: ["s.one"], facets: {} });
    expect([m.goalItems, m.baseGoalItems, m.skillTries["s.one"], m.empty]).toEqual([null, null, null, true]);
    expect(m.kinds["k:a"].learn, "before a goal never reached: every try").toBe(1);
  });

  it("the capture run counts learn items in a row of a kind that cannot master the skill it was served for", () => {
    const spill = (over: Partial<TraceEntry> = {}) => entry({ kind: "k:spill", skills: ["s.bond"], mastersFor: [], ...over });
    const other = (over: Partial<TraceEntry> = {}) => entry({ kind: "k:other", skills: ["s.bond"], mastersFor: [], ...over });
    const runs = nonMasteringRuns([spill(), spill(), spill({ from: "review" }), spill(), spill(), spill(), other(), other(), entry({}), spill()], ["s.bond", "s.one"]);
    expect(runs.longest).toEqual({ length: 3, kind: "k:spill" });
    expect(runs.byKind, "per kind, a run of another kind ends it").toEqual({ "k:spill": 3, "k:other": 2 });
    // An item that can master an open skill of the area is never part of it, nor one whose open skill it masters.
    const both = entry({ kind: "k:both", skills: ["s.one", "s.bond"], mastersFor: ["s.one"] });
    expect(nonMasteringRuns([both, both, both], ["s.one", "s.bond"]).longest.length).toBe(0);
    const homeKnown = entry({ kind: "k:both", skills: ["s.one", "s.bond"], mastersFor: ["s.one"], knownBefore: ["s.one"] });
    expect(nonMasteringRuns([homeKnown, homeKnown], ["s.one", "s.bond"]).longest.length, "served for the bond it only supports").toBe(2);
    // The metrics carry each kind's run.
    const trace: Trace = { entries: [spill(), spill()], masteredAt: {}, goalAt: null, knownAtEnd: [], empty: false };
    expect(runMetrics(trace, { goal: ["s.bond"], baseGoal: ["s.bond"], regionSkills: ["s.bond"], facets: {} }).kinds["k:spill"].capture).toBe(2);
  });

  it("a facet skill counts whether every facet was solved first try on its own items before mastery", () => {
    const facetOf = (id: string) => (id.startsWith("add") ? "add" : id.startsWith("take") ? "take" : undefined);
    const own = (id: string, over: Partial<TraceEntry> = {}) => entry({ id, skills: ["s.story"], mastersFor: ["s.story"], ...over });
    const ctx = { goal: ["s.story"], baseGoal: ["s.story"], regionSkills: ["s.story"], facets: { "s.story": { present: ["add", "take"], facetOf } } };
    const both: Trace = { entries: [own("add1"), own("take1"), own("add2")], masteredAt: { "s.story": 2 }, goalAt: 2, knownAtEnd: ["s.story"], empty: false };
    expect(runMetrics(both, ctx).facets["s.story"]).toBe(true);
    const oneSided: Trace = { ...both, entries: [own("add1"), own("take1", { correct: false }), own("add2")] };
    expect(runMetrics(oneSided, ctx).facets["s.story"]).toBe(false);
    expect(runMetrics({ ...both, masteredAt: {}, goalAt: null }, ctx).facets["s.story"], "not mastered").toBeNull();
  });
});

describe("summaries and settings", () => {
  it("median, mean and nearest-rank p90 over the mastered runs, with the rest counted as never (the scout's rules)", () => {
    const thirty = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(summarize(thirty)).toEqual({ median: 15.5, mean: 15.5, p90: 27, never: 0, n: 30 });
    expect(summarize([4, null, 2, 9, null])).toEqual({ median: 4, mean: 5, p90: 9, never: 2, n: 5 });
    expect(summarize([null])).toEqual({ median: null, mean: null, p90: null, never: 1, n: 1 });
  });

  it("reads seeds as ranges and lists, and the environment's settings", () => {
    expect(parseSeeds("1..3,9")).toEqual([1, 2, 3, 9]);
    expect(() => parseSeeds("1-3")).toThrow();
    const config = readConfig("places", { SIM_REGION: "fact_forest", SIM_ACCS: "0.75", SIM_N: "40", SIM_STARTS: "cold" });
    expect([config.regions, config.accs, config.n, config.starts, config.seeds.length]).toEqual([["fact_forest"], [0.75], 40, ["cold"], 30]);
    const guess = readConfig("guess", { SIM_N: "250" });
    expect([guess.n, guess.seeds.length], "guess runs 100 items over 40 seeds").toEqual([100, 40]);
    expect(() => readConfig("places", { SIM_STARTS: "warm" })).toThrow();
  });

  it("merges modes into one file and starts afresh for another checkout", () => {
    const dir = mkdtempSync(join(tmpdir(), "mathlings-sim-"));
    try {
      const config = tinyConfig({ out: join(dir, "run.json") });
      writeSection(config, engine, "saves", { rows: [] });
      writeSection(config, engine, "follow", { rows: [] });
      const merged = JSON.parse(readFileSync(config.out, "utf8")) as SimFile;
      expect(Object.keys(merged)).toEqual(expect.arrayContaining(["meta", "goals", "baseGoals", "kinds", "masteringKinds", "skillHomes", "saves", "follow"]));
      expect(merged.kinds["make_ten:spill"].masters, "a supporting kind masters nothing").toEqual([]);
      writeSection(config, { ...engine, root: dir }, "journey", { catalogueSize: 0, mathlings: 0, mathlingSkills: {}, rows: [] });
      const other = JSON.parse(readFileSync(config.out, "utf8")) as SimFile;
      expect(other.saves, "a file written for another checkout is replaced, never mixed").toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("compare.ts on tiny fixtures", () => {
  /** One cell of a fixture: a region's goal [s.a], every seed's base-goal items and tries as given. */
  function cell(region: string, start: "cold" | "prior" | "in-place", acc: number, items: (number | null)[], over: Partial<PlaceCell> = {}): PlaceCell {
    const metrics = items.map((v, i) => ({
      seed: i + 1,
      metrics: {
        goalItems: v,
        baseGoalItems: v,
        skillTries: { "s.a": v === null ? null : Math.min(v, 5) },
        kinds: { "k:a": { learn: 5, first: 1, demos: 1, followed: 1, capture: 2 }, "k:b": { learn: 0, first: null, demos: 0, followed: 0, capture: 3 } },
        nonMasteringRun: { length: 2, kind: "k:b" },
        facets: {},
        empty: false,
        served: v ?? 250,
      } satisfies RunMetrics,
    }));
    return { ...makeCell({ region, start, acc, goal: ["s.a"], baseGoal: ["s.a"] }, metrics), ...over };
  }

  /** A file with the given places cells (keyed by `cellKey`) and anything else. */
  function file(cells: PlaceCell[], over: Partial<SimFile> = {}): SimFile {
    return {
      meta: { root: "/fixture", commit: "abc", items: 1, written: "now" },
      goals: { p: ["s.a"] },
      baseGoals: { p: ["s.a"] },
      baseGoalsFrom: "this run",
      kinds: { "k:a": { skills: ["s.a"], masters: ["s.a"], home: "s.a", places: ["p"], guess: { "s.a": 0.1 }, strategy: false } },
      masteringKinds: { "s.a": ["k:a"] },
      skillHomes: { "s.a": "p" },
      places: { settings: { seeds: [1, 2, 3], accs: [0.6, 0.75, 0.9, 1], n: 250, starts: ["cold", "prior", "in-place"], inPlaceAcc: 0.75 }, cells: Object.fromEntries(cells.map((c) => [cellKey(c.region, c.start, c.acc, c.target), c])) },
      ...over,
    };
  }

  const baseCells = () => [
    ...[0.75, 0.9].flatMap((acc) => (["cold", "prior"] as const).map((start) => cell("p", start, acc, [10, 12, 14]))),
    ...(["cold", "prior"] as const).map((start) => cell("p", start, 1, [9])),
    cell("p", "cold", 0.6, [20, 25, 30]),
  ];
  const status = (verdicts: ReturnType<typeof evaluate>, id: string) => verdicts.find((v) => v.id === id)?.status;
  const none = { kinds: [], int: false };

  it("passes a run identical to its base", () => {
    const v = evaluate(file(baseCells()), file(baseCells()), none);
    expect([status(v, "SIM-1"), status(v, "SIM-2"), status(v, "SIM-6"), status(v, "SIM-7")]).toEqual(["PASS", "PASS", "PASS", "PASS"]);
    expect(formatVerdicts(v, false).split("\n")[0]).toMatch(/^SIM-1 +PASS/);
  });

  it("fails SIM-2 on a median two items up, and passes it one item up", () => {
    const up = (by: number) => baseCells().map((c) => (c.acc === 0.9 && c.start === "prior" ? cell("p", "prior", 0.9, [10 + by, 12 + by, 14 + by]) : c));
    expect(status(evaluate(file(baseCells()), file(up(2)), none), "SIM-2")).toBe("FAIL");
    expect(status(evaluate(file(baseCells()), file(up(1)), none), "SIM-2")).toBe("PASS");
  });

  it("fails SIM-2 when the run counted against another goal than the base's", () => {
    const run = baseCells().map((c) => ({ ...c, baseGoal: ["s.other"] }));
    expect(status(evaluate(file(baseCells()), file(run), none), "SIM-2")).toBe("FAIL");
  });

  it("fails SIM-1 when a perfect learner needs more than 6 items, and SIM-6 on a capture of 7", () => {
    const slow = baseCells().map((c) => (c.acc === 1 ? { ...c, skillTries: { "s.a": [7] } } : c));
    expect(status(evaluate(file(baseCells()), file(slow), none), "SIM-1")).toBe("FAIL");
    const captured = baseCells().map((c) => (c.acc === 0.6 ? { ...c, kinds: { ...c.kinds, "k:b": { ...c.kinds["k:b"], capture: [2, 7, 3] } } } : c));
    expect(status(evaluate(file(baseCells()), file(captured), none), "SIM-6")).toBe("FAIL");
    // A package is gated on its own kinds' runs: k:a's are short, so k:b's capture is not its failure.
    expect(status(evaluate(file(baseCells()), file(captured), { kinds: ["k:a"], int: false }), "SIM-6")).toBe("PASS");
    expect(status(evaluate(file(baseCells()), file(captured), { kinds: ["k:b"], int: false }), "SIM-6")).toBe("FAIL");
  });

  it("bounds SIM-1 by 6, or by what BKT allows on a skill's quickest mastering kind: 7 for a one-in-two start", () => {
    const tables = (guess: number) => ({ kinds: { "k:a": { skills: ["s.a"], masters: ["s.a"], home: "s.a", places: ["p"], guess: { "s.a": guess }, strategy: true } }, masteringKinds: { "s.a": ["k:a"] } });
    expect(ratchetBound(tables(0.1), "s.a")).toBe(6);
    expect(ratchetBound(tables(1 / 3), "s.a")).toBe(6);
    expect(ratchetBound(tables(0.5), "s.a")).toBe(7); // six right answers and the demonstration
    expect(ratchetBound({ kinds: {}, masteringKinds: {} }, "s.a")).toBe(6);
    const seven = baseCells().map((c) => (c.acc === 1 ? { ...c, skillTries: { "s.a": [7] } } : c));
    const halfGuess = { ...file(seven), ...tables(0.5) };
    expect(status(evaluate(file(baseCells()), halfGuess, none), "SIM-1")).toBe("PASS");
    const eight = { ...file(baseCells().map((c) => (c.acc === 1 ? { ...c, skillTries: { "s.a": [8] } } : c))), ...tables(0.5) };
    expect(status(evaluate(file(baseCells()), eight, none), "SIM-1")).toBe("FAIL");
  });

  it("gates a kind's heuristics and its control with --kinds, and reports the guesser against R", () => {
    const row = (learner: string, start: "cold" | "in-place", mastered: number, extra: { report?: boolean; control?: boolean } = {}) => ({
      kind: "k:a", home: "s.a", region: "p", learner, report: extra.report ?? false, control: extra.control ?? false, start, seeds: 40, items: 100, mastered, masteredAt: [],
    });
    const heuristic = (learner: number, control: number) => ({
      settings: { seeds: [], items: 100, isolate: ["k:a"] },
      rows: (["cold", "in-place"] as const).flatMap((start) => [row("always-left", start, learner), row("control", start, control, { control: true }), row("random", start, 9, { report: true })]),
      skipped: [],
    });
    const R = { region: "p", skill: "s.a", kind: "k:a", start: "in-place" as const, items: 100, seeds: 40, value: 5 };
    const kinds = { kinds: ["k:a"], int: false };
    const good = evaluate(file(baseCells(), { R }), file(baseCells(), { heuristic: heuristic(2, 38) }), kinds);
    expect(status(good, "SIM-4")).toBe("PASS");
    expect(good.find((v) => v.id === "SIM-4")?.details.join("\n")).toContain("above R");
    expect(status(evaluate(file(baseCells(), { R }), file(baseCells(), { heuristic: heuristic(3, 38) }), kinds), "SIM-4")).toBe("FAIL");
    expect(status(evaluate(file(baseCells(), { R }), file(baseCells(), { heuristic: heuristic(0, 37) }), kinds), "SIM-4")).toBe("FAIL");
    expect(status(evaluate(file(baseCells()), file(baseCells()), kinds), "SIM-4"), "no rows for the kind").toBe("FAIL");
    const controlOnly = { ...heuristic(0, 40), rows: heuristic(0, 40).rows.filter((r) => r.control) };
    expect(status(evaluate(file(baseCells(), { R }), file(baseCells(), { heuristic: controlOnly }), kinds), "SIM-4"), "the control alone proves nothing").toBe("FAIL");
  });

  it("reports missing Mathlings, and fails on them with --int", () => {
    const journey = { catalogueSize: 2, mathlings: 2, mathlingSkills: { peeka: "s.sub" }, rows: [{ order: "map", acc: 1, seed: 1, perRegion: {}, mathlings: ["tally"], missingMathlings: ["peeka"], rewards: 1 }] };
    const run = file(baseCells(), { journey });
    expect(status(evaluate(file(baseCells()), run, none), "SIM-9")).toBe("REPORT");
    expect(status(evaluate(file(baseCells()), run, { kinds: [], int: true }), "SIM-9")).toBe("FAIL");
  });

  it("reads the command line", () => {
    expect(parseArgs(["a.json", "b.json", "--kinds=k:a,k:b", "--int"])).toEqual({ base: "a.json", run: "b.json", options: { kinds: ["k:a", "k:b"], int: true }, verbose: false });
    expect(() => parseArgs(["a.json"])).toThrow();
  });
});
