/**
 * Read a simulation run against a baseline and print the contract's criteria SIM-1 to SIM-10
 * (`docs/curriculum/delivery/wave-1b.md` §3.3), each PASS, FAIL, REPORT (numbers for a reader, no gate) or
 * SKIP (the run has no section for it), with the numbers.
 *
 *   npm run sim:compare -- <base.json> <run.json> [--kinds=<kind,kind>] [--int] [--verbose]
 *
 * Without `--kinds` it gates what holds for every place (SIM-1, SIM-2 over every place both files have,
 * SIM-6 over every kind, SIM-7) and reports the per-kind criteria for every kind. With `--kinds` (a
 * package's kinds) SIM-2 covers each kind's home place and every place its items enter, SIM-6 reads those
 * kinds' runs, and SIM-3, SIM-4 and SIM-5 gate them. `--int` makes SIM-9 a gate (every Mathling earnable).
 * Exits 1 when anything fails.
 *
 * Pure apart from the command line: `evaluate` takes two parsed files, so the unit suite tests it on tiny
 * fixtures (`sim.test.ts`). Run with `tsx`: `tsconfig.json` has no `allowJs`, so this stays TypeScript.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { SkillId } from "../../core/types";
import { BKT_DEFAULTS } from "../../core/constants";
import { rightAnswersToMaster } from "../../mastery/bkt";
import { cellKey, type HeuristicRow, type PlaceCell, type RRecord, type SimFile, summarize } from "./harness";

export type Status = "PASS" | "FAIL" | "REPORT" | "SKIP";

export interface Verdict {
  id: string;
  status: Status;
  summary: string;
  details: string[];
}

export interface CompareOptions {
  /** The kinds a package ships (SIM-2's places, and the per-kind gates); empty for every place. */
  kinds: string[];
  /** INT: every Mathling must be earnable (SIM-9 gates). */
  int: boolean;
}

/** SIM-1: a perfect learner masters every skill within this many of its own items (`shell/session.test.ts` ratchet). */
export const RATCHET_MAX = 6;
/** SIM-2: the most base-goal items may grow against the baseline, at the median and at p90. */
export const SIM2_MEDIAN = 1;
export const SIM2_P90 = 3;
/** SIM-2's accuracies and starts. */
const SIM2_ACCS = [0.75, 0.9, 1];
const SIM2_STARTS = ["cold", "prior"] as const;
/** SIM-3 (a): the first try within this many items, in this share of seeds (24 of 30). */
const FIRST_WITHIN = 10;
const FIRST_SHARE = 0.8;
/** SIM-3 (b): the median tries before the goal for a skill's only and second mastering kind, and the facet share (27 of 30). */
const ONLY_KIND_TRIES = 4;
const SECOND_KIND_TRIES = 2;
const FACET_SHARE = 0.9;
/** SIM-4: a heuristic may master in at most 1 seed in 20 (2 of 40); the control in at least 19 in 20 (38 of 40). */
const HEURISTIC_SHARE = 1 / 20;
const CONTROL_SHARE = 0.95;
/** SIM-4: a guess this large forces `supportOnly`, unless the kind's evidence has a strategy rule. */
const HONEST_GUESS_LIMIT = 0.5;
/** SIM-5: demonstrations followed by a try of the kind within 2 items. */
const FOLLOW_SHARE = 0.8;
/** SIM-6: the longest learn run of a kind that cannot master the skill it is served for, for a 60% learner. */
const CAPTURE_MAX = 6;
const CAPTURE_ACC = 0.6;
/** Details shown for a FAIL or REPORT without `--verbose`. */
const SHOWN_DETAILS = 12;

const cellsOf = (file: SimFile): Record<string, PlaceCell> => file.places?.cells ?? {};
const num = (v: number | null | undefined): string => (v === null || v === undefined ? "-" : String(v));
const signed = (v: number): string => (v > 0 ? `+${v}` : String(v));
const median = (values: readonly number[]): number | null => summarize(values).median;

function verdict(id: string, status: Status, summary: string, details: string[] = []): Verdict {
  return { id, status, summary, details };
}

/** FAIL when any line failed, else PASS (or REPORT when the criterion only reports). */
function worstOf(failed: boolean, reported: boolean): Status {
  if (failed) return "FAIL";
  return reported ? "REPORT" : "PASS";
}

// ---- SIM-1 -------------------------------------------------------------------------------------

/**
 * A skill's SIM-1 bound: {@link RATCHET_MAX}, or more where no learner can do it in that many: the right
 * answers BKT needs on the skill's quickest mastering kind (its guess, from the run's kind table), plus
 * that kind's first item, the guide's demonstration, which is no evidence. Counting on's one-in-two start
 * (contract E14) needs 6 and 7 items (F7's scratch landing); every Wave 1a skill keeps 6. The same rule
 * as `shell/session.test.ts`'s ratchet.
 */
export function ratchetBound(run: Pick<SimFile, "kinds" | "masteringKinds">, skill: SkillId): number {
  const guesses = (run.masteringKinds[skill] ?? []).flatMap((k) => {
    const guess = run.kinds[k]?.guess[skill];
    return guess === undefined ? [] : [guess];
  });
  if (guesses.length === 0) return RATCHET_MAX;
  const fewest = Math.min(...guesses.map((pGuess) => rightAnswersToMaster({ ...BKT_DEFAULTS, pGuess })));
  return Math.max(RATCHET_MAX, fewest + 1);
}

function sim1(run: SimFile): Verdict {
  const cells = Object.entries(cellsOf(run)).filter(([, c]) => c.acc === 1 && (c.start === "cold" || c.start === "prior"));
  if (cells.length === 0) return verdict("SIM-1", "SKIP", "no perfect-learner rows (places mode with 1 in SIM_ACCS)");
  const bad: string[] = [];
  let most = 0;
  let where = "";
  for (const [key, c] of cells) {
    for (const skill of c.goal) {
      for (const tries of c.skillTries[skill] ?? [null]) {
        if (tries === null) bad.push(`${key}: ${skill} never mastered`);
        else {
          if (tries > ratchetBound(run, skill)) bad.push(`${key}: ${skill} took ${tries} items (bound ${ratchetBound(run, skill)})`);
          if (tries > most) [most, where] = [tries, `${skill} at ${key}`];
        }
      }
    }
  }
  const summary = `${cells.length} perfect-learner rows, cold and prior: every goal skill within ${RATCHET_MAX} of its own items (most ${most}: ${where})`;
  return verdict("SIM-1", bad.length > 0 ? "FAIL" : "PASS", bad.length > 0 ? `${bad.length} skills over the ratchet` : summary, bad);
}

// ---- SIM-2 -------------------------------------------------------------------------------------

/** The places SIM-2 covers: every kind's places with `--kinds`, else every place either file has. */
function sim2Places(base: SimFile, run: SimFile, kinds: readonly string[]): string[] {
  if (kinds.length > 0) return [...new Set(kinds.flatMap((k) => run.kinds[k]?.places ?? []))].sort();
  return [...new Set([...Object.values(cellsOf(run)), ...Object.values(cellsOf(base))].map((c) => c.region))].sort();
}

function sim2(base: SimFile, run: SimFile, options: CompareOptions): Verdict {
  if (!run.places || !base.places) return verdict("SIM-2", "SKIP", "needs a places section in both files");
  const details: string[] = [];
  let failed = false;
  let compared = 0;
  let worstMedian = { d: Number.NEGATIVE_INFINITY, where: "" };
  let worstP90 = { d: Number.NEGATIVE_INFINITY, where: "" };
  for (const region of sim2Places(base, run, options.kinds)) {
    for (const start of SIM2_STARTS) {
      for (const acc of SIM2_ACCS) {
        const key = cellKey(region, start, acc);
        const b = base.places.cells[key];
        const r = run.places.cells[key];
        if (!b || !r) {
          const missingFromRun = !r && options.kinds.length > 0;
          if (missingFromRun) failed = true;
          details.push(`${key}: ${!r ? "not in the run" : "not in the base"}${missingFromRun ? " (the package must run its places)" : ""}`);
          continue;
        }
        if (JSON.stringify(r.baseGoal) !== JSON.stringify(b.goal)) {
          failed = true;
          details.push(`${key}: the run counted base-goal items for [${r.baseGoal.join(", ")}], the base's goal is [${b.goal.join(", ")}] (rerun with SIM_BASE=<base.json>)`);
          continue;
        }
        compared += 1;
        const sb = summarize(b.baseGoalItems);
        const sr = summarize(r.baseGoalItems);
        const dMedian = sr.median === null || sb.median === null ? (sr.median === sb.median ? 0 : Number.POSITIVE_INFINITY) : sr.median - sb.median;
        const dP90 = sr.p90 === null || sb.p90 === null ? (sr.p90 === sb.p90 ? 0 : Number.POSITIVE_INFINITY) : sr.p90 - sb.p90;
        const bad = dMedian > SIM2_MEDIAN || dP90 > SIM2_P90 || sr.never > sb.never;
        if (bad) failed = true;
        if (dMedian > worstMedian.d) worstMedian = { d: dMedian, where: key };
        if (dP90 > worstP90.d) worstP90 = { d: dP90, where: key };
        const goal = `full goal median ${num(summarize(b.goalItems).median)} -> ${num(summarize(r.goalItems).median)}`;
        details.push(
          `${bad ? "FAIL " : ""}${key}: median ${num(sb.median)} -> ${num(sr.median)} (${signed(dMedian)}), p90 ${num(sb.p90)} -> ${num(sr.p90)} (${signed(dP90)}), never ${sb.never} -> ${sr.never}; ${goal}`,
        );
      }
    }
  }
  if (compared === 0) return verdict("SIM-2", failed ? "FAIL" : "SKIP", "no cell to compare", details);
  const summary = `${compared} cells (75/90/100%, cold and prior): worst median ${signed(worstMedian.d)} (${worstMedian.where}), worst p90 ${signed(worstP90.d)} (${worstP90.where}); limits +${SIM2_MEDIAN} / +${SIM2_P90}`;
  return verdict("SIM-2", failed ? "FAIL" : "PASS", summary, details);
}

// ---- SIM-3 -------------------------------------------------------------------------------------

function sim3(run: SimFile, options: CompareOptions): Verdict {
  if (options.kinds.length === 0) return verdict("SIM-3", "SKIP", "per kind: pass --kinds");
  const cells = cellsOf(run);
  const details: string[] = [];
  let failed = false;
  let reported = false;
  for (const kind of options.kinds) {
    const meta = run.kinds[kind];
    const home = meta?.home ?? null;
    if (!meta || home === null) {
      reported = true;
      details.push(`${kind}: ${meta ? "masters no skill (a supporting kind is never served as learning)" : "not in the run's content"}`);
      if (!meta) failed = true;
      continue;
    }
    const region = run.skillHomes[home];
    const inPlace = cells[cellKey(region, "in-place", 0.75, home)];
    if (!inPlace) {
      failed = true;
      details.push(`${kind}: (a) no in-place run for ${home} at ${region}`);
    } else {
      const firsts = inPlace.kinds[kind]?.first ?? [];
      const early = firsts.filter((f) => f !== null && f < FIRST_WITHIN).length;
      const need = Math.ceil(FIRST_SHARE * inPlace.seeds.length);
      if (early < need) failed = true;
      details.push(`${early < need ? "FAIL " : ""}${kind}: (a) first try within ${FIRST_WITHIN} items in ${early} of ${inPlace.seeds.length} seeds (need ${need})`);
    }
    const cold = cells[cellKey(region, "cold", 0.75)];
    const mastering = run.masteringKinds[home]?.length ?? 0;
    if (!cold) {
      failed = true;
      details.push(`${kind}: (b) no cold 75% run at ${region}`);
      continue;
    }
    const tries = median(cold.kinds[kind]?.learn ?? cold.seeds.map(() => 0)) ?? 0;
    if (mastering >= 3) {
      reported = true;
      details.push(`${kind}: (b) reported (${home}'s kind ${mastering} of ${mastering}): median ${tries} tries before the goal`);
      continue;
    }
    const need = mastering === 1 ? ONLY_KIND_TRIES : SECOND_KIND_TRIES;
    let ok = tries >= need;
    let facetText = "";
    const facets = cold.facets[home];
    if (mastering === 1 && facets) {
      const all = facets.filter((f) => f === true).length;
      const facetNeed = Math.ceil(FACET_SHARE * facets.length);
      ok = ok && all >= facetNeed;
      facetText = `; every facet solved before mastery in ${all} of ${facets.length} seeds (need ${facetNeed})`;
    }
    if (!ok) failed = true;
    details.push(`${ok ? "" : "FAIL "}${kind}: (b) ${mastering === 1 ? "only" : "second"} mastering kind of ${home}: median ${tries} tries before the goal (need ${need})${facetText}`);
  }
  return verdict("SIM-3", worstOf(failed, reported), `served as learning, ${options.kinds.length} kinds`, details);
}

// ---- SIM-4 -------------------------------------------------------------------------------------

function guesserLines(run: SimFile, kind: string, home: SkillId, R: RRecord | null): string[] {
  const region = run.skillHomes[home];
  const rows = (run.guess?.rows ?? []).filter((r) => r.region === region && (r.start === "cold" || r.target === home));
  return rows.map((r) => {
    const n = r.masteredBy[home] ?? 0;
    const against = R ? ` (R ${R.value} of ${R.seeds}${n > R.value ? ": above R, an INT item" : ""})` : "";
    return `${kind}: uniform guesser, ${r.start === "cold" ? "cold" : "in-place"}: masters ${home} in ${n} of ${r.seeds} seeds within ${r.items} items${against}`;
  });
}

function sim4(base: SimFile, run: SimFile, options: CompareOptions): Verdict {
  const R = base.R ?? run.R ?? null;
  const rText = R ? `R = ${R.value} of ${R.seeds} (${R.kind} at ${R.region}, in-place, ${R.items} items)` : "R not recorded";
  const rows: HeuristicRow[] = run.heuristic?.rows ?? [];
  if (options.kinds.length === 0) {
    const details = rows.map((r) => `${r.kind} ${r.learner} ${r.start}: ${r.mastered} of ${r.seeds}`);
    return verdict("SIM-4", rows.length > 0 || R ? "REPORT" : "SKIP", `${rows.length} heuristic rows; ${rText}; pass --kinds to gate`, details);
  }
  const details: string[] = [];
  let failed = false;
  for (const kind of options.kinds) {
    const meta = run.kinds[kind];
    if (!meta) {
      failed = true;
      details.push(`${kind}: not in the run's content`);
      continue;
    }
    for (const skill of meta.masters) {
      const guess = meta.guess[skill] ?? 0;
      if (guess >= HONEST_GUESS_LIMIT && !meta.strategy) {
        failed = true;
        details.push(`FAIL ${kind}: masters ${skill} with a guess of ${guess} (1/2 or worse forces supportOnly without a strategy rule)`);
      }
    }
    const home = meta.home;
    const mine = rows.filter((r) => r.kind === kind);
    if (home === null || mine.length === 0) {
      failed = true;
      details.push(`FAIL ${kind}: no heuristic rows (run the heuristic mode with SIM_ISOLATE=${kind})`);
      continue;
    }
    const learners = [...new Set(mine.map((r) => r.learner))];
    for (const learner of learners) {
      for (const start of ["cold", "in-place"] as const) {
        const row = mine.find((r) => r.learner === learner && r.start === start);
        if (!row) {
          failed = true;
          details.push(`FAIL ${kind} ${learner}: no ${start} row`);
          continue;
        }
        if (row.control) {
          const need = Math.ceil(CONTROL_SHARE * row.seeds);
          const ok = row.mastered >= need;
          if (!ok) failed = true;
          details.push(`${ok ? "" : "FAIL "}${kind} positive control (90%), ${start}: masters ${home} in ${row.mastered} of ${row.seeds} (need ${need})`);
        } else if (row.report) {
          details.push(`${kind} ${learner} (reported), ${start}: ${row.mastered} of ${row.seeds}${R && row.mastered > R.value ? ": above R, an INT item" : ""}`);
        } else {
          const allowed = Math.floor(HEURISTIC_SHARE * row.seeds);
          const ok = row.mastered <= allowed;
          if (!ok) failed = true;
          details.push(`${ok ? "" : "FAIL "}${kind} ${learner}, ${start}: masters ${home} in ${row.mastered} of ${row.seeds} (at most ${allowed})`);
        }
      }
    }
    if (!mine.some((r) => r.control)) {
      failed = true;
      details.push(`FAIL ${kind}: no positive control`);
    }
    if (!mine.some((r) => !r.control && !r.report)) {
      failed = true;
      details.push(`FAIL ${kind}: no named learner is gated (name the kind's misconceptions in scripts/sim/learners/)`);
    }
    details.push(...guesserLines(run, kind, home, R));
  }
  return verdict("SIM-4", failed ? "FAIL" : "PASS", `real evidence, ${options.kinds.length} kinds; ${rText}`, details);
}

// ---- SIM-5, SIM-6, SIM-7 -----------------------------------------------------------------------

/** Per kind, over every places cell: demonstrations and those followed within 2 items. */
function demoTotals(run: SimFile): Map<string, { demos: number; followed: number; again: number }> {
  const totals = new Map<string, { demos: number; followed: number; again: number }>();
  for (const c of Object.values(cellsOf(run))) {
    for (const [kind, k] of Object.entries(c.kinds)) {
      const t = totals.get(kind) ?? { demos: 0, followed: 0, again: 0 };
      t.demos += k.demos.reduce((a, b) => a + b, 0);
      t.followed += k.followed.reduce((a, b) => a + b, 0);
      t.again += k.demos.reduce((a, b) => a + Math.max(0, b - 1), 0);
      totals.set(kind, t);
    }
  }
  return totals;
}

function sim5(run: SimFile, options: CompareOptions): Verdict {
  if (!run.places) return verdict("SIM-5", "SKIP", "needs a places section");
  const totals = demoTotals(run);
  const gate = options.kinds.length > 0;
  const kinds = gate ? options.kinds : [...totals.keys()].sort();
  const details: string[] = [];
  let failed = false;
  for (const kind of kinds) {
    const t = totals.get(kind) ?? { demos: 0, followed: 0, again: 0 };
    const share = t.demos === 0 ? 0 : t.followed / t.demos;
    const ok = t.demos > 0 && share >= FOLLOW_SHARE;
    if (!ok && gate) failed = true;
    if (!ok || gate) details.push(`${ok ? "" : gate ? "FAIL " : "below "}${kind}: ${t.followed} of ${t.demos} demonstrations followed within 2 items (${Math.round(share * 100)}%)`);
  }
  if (!gate) return verdict("SIM-5", "REPORT", `${details.length} of ${kinds.length} kinds below ${FOLLOW_SHARE * 100}% (pass --kinds to gate)`, details);
  return verdict("SIM-5", failed ? "FAIL" : "PASS", `demonstrations followed, ${kinds.length} kinds`, details);
}

/** SIM-6 over every kind, or over `--kinds` only (a package is gated on its own kinds' runs). */
function sim6(run: SimFile, options: CompareOptions): Verdict {
  const cells = Object.entries(cellsOf(run)).filter(([, c]) => c.acc === CAPTURE_ACC);
  if (cells.length === 0) return verdict("SIM-6", "SKIP", `no ${CAPTURE_ACC * 100}% rows`);
  const scoped = (kind: string) => options.kinds.length === 0 || options.kinds.includes(kind);
  const runs = cells.flatMap(([key, c]) =>
    Object.entries(c.kinds)
      .filter(([kind]) => scoped(kind))
      .flatMap(([kind, k]) => k.capture.map((length, i) => ({ key, kind, length, seed: c.seeds[i] }))),
  );
  runs.sort((a, b) => b.length - a.length);
  const worst = runs[0] ?? { key: "-", kind: "-", length: 0, seed: 0 };
  const bad = runs.filter((r) => r.length > CAPTURE_MAX);
  const perKind = new Map<string, number>();
  for (const r of bad) perKind.set(r.kind, (perKind.get(r.kind) ?? 0) + 1);
  const details = [
    ...[...perKind].map(([kind, n]) => `${kind}: ${n} runs over ${CAPTURE_MAX}`),
    ...runs.slice(0, 5).filter((r) => r.length > 0).map((r) => `${r.key} seed ${r.seed}: ${r.length} in a row of ${r.kind}`),
  ];
  const scope = options.kinds.length > 0 ? `${options.kinds.length} kinds` : "every kind";
  return verdict(
    "SIM-6",
    bad.length > 0 ? "FAIL" : "PASS",
    `${cells.length} rows, ${scope}: longest learn run of a kind that cannot master the skill it was served for ${worst.length} (${worst.kind}, ${worst.key}); limit ${CAPTURE_MAX}${bad.length > 0 ? `; ${bad.length} runs over` : ""}`,
    details,
  );
}

function sim7(run: SimFile): Verdict {
  const empty = [
    ...Object.entries(cellsOf(run)).filter(([, c]) => c.empty > 0).map(([key, c]) => `${key}: ${c.empty} runs came up empty`),
    ...(run.guess?.rows ?? []).filter((r) => r.empty > 0).map((r) => `guess ${r.region} ${r.start}: ${r.empty} runs came up empty`),
  ];
  const note = "the session tests 'simulated learners in every region', 'finishes within 40 items' and 'a finished place keeps the whole place in play' are the gate (npm test)";
  if (!run.places && !run.guess) return verdict("SIM-7", "SKIP", note);
  return verdict("SIM-7", empty.length > 0 ? "FAIL" : "PASS", `no run came up empty; ${note}`, empty);
}

// ---- SIM-8, SIM-9, SIM-10 ----------------------------------------------------------------------

function sim9(run: SimFile, options: CompareOptions): Verdict {
  const journey = run.journey;
  if (!journey) return verdict("SIM-9", "SKIP", "needs a journey section");
  const missing = [...new Set(journey.rows.flatMap((r) => r.missingMathlings))].sort();
  const rewards = journey.rows.map((r) => r.rewards);
  const summary = `${journey.mathlings - missing.length} of ${journey.mathlings} Mathlings earned in every journey; rewards ${Math.min(...rewards)}-${Math.max(...rewards)} of ${journey.catalogueSize}`;
  if (missing.length === 0) return verdict("SIM-9", "PASS", summary);
  const details = missing.map((id) => `${id} waits for ${journey.mathlingSkills[id] ?? "?"}`);
  return verdict("SIM-9", options.int ? "FAIL" : "REPORT", summary, details);
}

function sim10(run: SimFile, options: CompareOptions): Verdict {
  const details: string[] = [];
  for (const save of run.saves?.rows ?? []) {
    details.push(`save ${save.name} at ${save.region}: Newton picks ${save.pick ?? "-"}; on-ramp ${save.ramp}, warm-ups ${save.warm}, offers ${save.offers}; ${save.items.slice(0, 6).join(" ")} ...`);
  }
  for (const row of run.follow?.rows ?? []) details.push(`Newton-follower ${row.acc * 100}%: ${row.visits.map((v) => v.region).join(" > ")}`);
  const totals = demoTotals(run);
  const kinds = options.kinds.length > 0 ? options.kinds : [...totals.keys()].filter((k) => (totals.get(k)?.again ?? 0) > 0);
  for (const kind of kinds) details.push(`re-demonstrations of ${kind}: ${totals.get(kind)?.again ?? 0}`);
  if (details.length === 0) return verdict("SIM-10", "SKIP", "needs saves, follow or places sections");
  return verdict("SIM-10", "REPORT", "saves, the Newton-follower sequence and re-demonstrations (no assertion)", details);
}

/** Every criterion, in order. */
export function evaluate(base: SimFile, run: SimFile, options: CompareOptions): Verdict[] {
  return [
    sim1(run),
    sim2(base, run, options),
    sim3(run, options),
    sim4(base, run, options),
    sim5(run, options),
    sim6(run, options),
    sim7(run),
    verdict("SIM-8", "SKIP", "a test, not a run: Q3 replays a recorded session's attempt log; INT-2 adds the session-level test"),
    sim9(run, options),
    sim10(run, options),
  ];
}

/** The verdicts as text: one line each, then the details of a FAIL or REPORT (all of them with `verbose`). */
export function formatVerdicts(verdicts: readonly Verdict[], verbose: boolean): string {
  const lines: string[] = [];
  for (const v of verdicts) {
    lines.push(`${v.id.padEnd(6)} ${v.status.padEnd(6)} ${v.summary}`);
    const show = verbose ? v.details : v.status === "FAIL" || v.status === "REPORT" ? v.details.slice(0, SHOWN_DETAILS) : [];
    for (const d of show) lines.push(`         - ${d}`);
    if (!verbose && show.length < v.details.length && show.length > 0) lines.push(`         (${v.details.length - show.length} more with --verbose)`);
  }
  return lines.join("\n");
}

/** Read the command line: two files, then flags. */
export function parseArgs(argv: readonly string[]): { base: string; run: string; options: CompareOptions; verbose: boolean } {
  const files = argv.filter((a) => !a.startsWith("--"));
  if (files.length !== 2) throw new Error("usage: npm run sim:compare -- <base.json> <run.json> [--kinds=a,b] [--int] [--verbose]");
  const kindsArg = argv.find((a) => a.startsWith("--kinds="));
  const kinds = kindsArg ? kindsArg.slice("--kinds=".length).split(",").map((k) => k.trim()).filter(Boolean) : [];
  return { base: files[0], run: files[1], options: { kinds, int: argv.includes("--int") }, verbose: argv.includes("--verbose") };
}

function main(argv: readonly string[]): number {
  const { base, run, options, verbose } = parseArgs(argv);
  const read = (path: string) => JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as SimFile;
  const verdicts = evaluate(read(base), read(run), options);
  console.log(formatVerdicts(verdicts, verbose));
  return verdicts.some((v) => v.status === "FAIL") ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
