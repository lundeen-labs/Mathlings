/**
 * The learner simulation (Wave 1b contract `docs/curriculum/delivery/wave-1b.md` §3.3, step F1): seeded
 * learners play real sessions (`shell/session.ts` `createSession`, against fake IndexedDB), and what the
 * engine served them becomes the numbers every kind is gated on. Ported from the Wave 1b engine scout's
 * scratch harness (its `sim.test.ts`, `guess.test.ts`, `follow.test.ts`, `saves.test.ts` and read-outs),
 * keeping its seeds, clock and answer order, so a run of `f95f5cd` reproduces the scout's baseline.
 *
 * - Learners answer `(item, tier, rnd) => { correct, strategy? }`. `tier` is the tier the player would draw
 *   the item at (the on-ramp's tier when the session sets one, else the CPA policy over the item's first
 *   skill, kept to the kind's tiers); `rnd` is the run's seeded source. A demonstration is answered right
 *   and logged guided (the session's rule when the player reports nothing).
 * - Starts: `cold` (nothing known), `prior` (every skill of the places before it in REGIONS order at 0.97)
 *   and `in-place` (every other skill of the place and of the places before it at 0.97, one skill left).
 * - Engine modules are imported from `SIM_ROOT` (default this checkout), so the same harness measures
 *   another commit: a detached worktree with `node_modules` linked in.
 * - Each mode (`*.sim.ts`) writes its section into one JSON file (`SIM_OUT`), merged under a lock file so
 *   two forks can write at once. `compare.ts` reads two such files.
 *
 * Environment: SIM_ROOT, SIM_REGION (comma list of region ids), SIM_SEEDS ("1..30" or "1,2,5"), SIM_ACCS,
 * SIM_N (items per places run, default 250), SIM_STARTS (places mode, default cold,prior,in-place),
 * SIM_ISOLATE (heuristic mode: the kinds to isolate), SIM_OUT (default scripts/sim/out/sim.json) and
 * SIM_BASE (the baseline whose place goals are the base goal; default scripts/sim/baseline.json, else
 * scripts/sim/baseline-f95f5cd.json, else this run's own goals).
 */

import { execFileSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deleteDB } from "idb";
import type { KindKey } from "../../core/kind";
import type { Activity, CpaLevel, SkillId } from "../../core/types";
import type { Presentation, ServedFrom, Session } from "../../shell/session";

/** This checkout (the harness's own repository). */
export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** The IndexedDB database every session opens (`persistence/db.ts`). */
const DB_NAME = "mathlings";
/** The clock every run starts at, and the step between answers (the scout's). */
const CLOCK_START = 1_000_000_000_000;
const CLOCK_STEP = 1000;
/** P(known) of a skill seeded as known (the attempts-to-mastery ratchet's value). */
export const KNOWN = 0.97;
/** Items per guess and heuristic run, and their seeds (contract §3.3: 100 items, 40 seeds). */
export const SHORT_N = 100;
const SHORT_SEEDS = 40;
/** The accuracy at which in-place places runs play (SIM-3 (a) reads 75%). */
export const IN_PLACE_ACC = 0.75;
/** Other skills in a heuristic run are answered at this accuracy (contract E22). */
export const OTHER_SKILLS_ACC = 0.75;
/** The positive control: a learner right this often on the isolated kind (contract E22). */
export const CONTROL_ACC = 0.9;

/**
 * The number of answers a choice kind offers, for the uniform guesser (contract §3.3: 4 on Jaguar Spots,
 * 3 on the compare and judge kinds). Every other kind is built or typed, where a guess is never right.
 * Independent of `mastery/kinds.ts` `KIND_GUESS` on purpose: this is the child, that is the model.
 */
export const CHOICE_ANSWERS: Readonly<Record<string, number>> = {
  "compare_quantity:default": 3,
  "compare_quantity:numerals": 3,
  "compare_quantity:spots": 4,
  "balance_equation:true_false": 3,
  "balance_equation:heavier": 3,
};

/** R (contract E22): a uniform guesser on Bigger Bunch at Banana Grove, in-place, 100 items, 40 seeds. */
export const R_SPEC = { region: "number_meadow", skill: "number_sense.compare", kind: "compare_quantity:default" } as const;

// ---- Learners ----------------------------------------------------------------------------------

/** What a learner does on one item. `strategy` is recorded and passed to the session's `submit`. */
export interface SimAnswer {
  correct: boolean;
  strategy?: string;
}

/** A learner's policy: the item, the tier it is drawn at and the run's seeded source. */
export type Policy = (item: Activity, tier: CpaLevel, rnd: () => number) => SimAnswer;

/**
 * A named heuristic learner (a kind's misconception played as a policy): the kinds it plays, its answer,
 * and `report: true` when it is reported against R instead of gated (contract SIM-4).
 */
export type Heuristic = { kinds: KindKey[]; answer: Policy; report?: true };

/** A learner right with probability `acc` on every item. */
export function accuracyLearner(acc: number): Policy {
  return (_item, _tier, rnd) => ({ correct: rnd() < acc });
}

/** A seeded random stream (mulberry32), the one the session tests and the scout use. */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small stable number for a string (seeds in-place and heuristic runs apart). */
function stringSeed(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 100_003;
  return h;
}

// ---- The engine, from SIM_ROOT ---------------------------------------------------------------

/** Facet functions per skill (contract E24, `content/kinds.ts` `RANGE_FACETS`, read only if present). */
type FacetFns = Partial<Record<SkillId, (a: Activity) => string | undefined>>;

/** The engine modules the harness drives, imported from one checkout. */
export interface Engine {
  root: string;
  createSession: typeof import("../../shell/session").createSession;
  REGIONS: typeof import("../../rewards/catalog").REGIONS;
  MATHLINGS: typeof import("../../rewards/catalog").MATHLINGS;
  CONTENT: Activity[];
  kindKey: typeof import("../../core/kind").kindKey;
  clampTier: typeof import("../../core/kind").clampTier;
  isMastered: typeof import("../../mastery/bkt").isMastered;
  placeSkills: typeof import("../../rewards/earn").placeSkills;
  openMathlingsDB: typeof import("../../persistence/db").openMathlingsDB;
  putMastery: typeof import("../../persistence/db").putMastery;
  getOwnedRewards: typeof import("../../persistence/db").getOwnedRewards;
  mastersSkill: typeof import("../../content/kinds").mastersSkill;
  bktParamsFor: typeof import("../../mastery/kinds").bktParamsFor;
  effectiveLevel: typeof import("../../player/cpa").effectiveLevel;
  newtonsPick: typeof import("../../world/pick").newtonsPick;
  /** The reward catalogue's size (the journey's ceiling). */
  catalogueSize: number;
  /** Skills whose evidence keeps one first-try solve per facet (empty before step F4). */
  facets: FacetFns;
  /** Kinds with a strategy evidence rule (`mastery/evidence.ts` `STRATEGY_EVIDENCE`, step F4). */
  strategyKinds: ReadonlySet<string>;
  /** Each such kind's first efficient strategy, the start a learner who names none traces (see {@link traced}). */
  efficientStart: ReadonlyMap<string, string>;
}

/** Import every engine module from `root` (another checkout, or this one). */
export async function loadEngine(root: string = REPO): Promise<Engine> {
  const load = async <T>(path: string): Promise<T> => (await import(/* @vite-ignore */ resolve(root, path))) as T;
  const session = await load<typeof import("../../shell/session")>("shell/session.ts");
  const catalog = await load<typeof import("../../rewards/catalog")>("rewards/catalog.ts");
  const content = await load<typeof import("../../content/index")>("content/index.ts");
  const kind = await load<typeof import("../../core/kind")>("core/kind.ts");
  const bkt = await load<typeof import("../../mastery/bkt")>("mastery/bkt.ts");
  const earn = await load<typeof import("../../rewards/earn")>("rewards/earn.ts");
  const db = await load<typeof import("../../persistence/db")>("persistence/db.ts");
  const contentKinds = await load<typeof import("../../content/kinds") & { RANGE_FACETS?: FacetFns }>("content/kinds.ts");
  const masteryKinds = await load<typeof import("../../mastery/kinds")>("mastery/kinds.ts");
  const evidence = await load<{ STRATEGY_EVIDENCE?: Record<string, { efficient?: readonly string[] }> }>("mastery/evidence.ts");
  const cpa = await load<typeof import("../../player/cpa")>("player/cpa.ts");
  const pick = await load<typeof import("../../world/pick")>("world/pick.ts");
  const rewardCatalog = await load<typeof import("../../rewards/rewardCatalog")>("rewards/rewardCatalog.ts");
  return {
    root,
    createSession: session.createSession,
    REGIONS: catalog.REGIONS,
    MATHLINGS: catalog.MATHLINGS,
    CONTENT: content.CONTENT,
    kindKey: kind.kindKey,
    clampTier: kind.clampTier,
    isMastered: bkt.isMastered,
    placeSkills: earn.placeSkills,
    openMathlingsDB: db.openMathlingsDB,
    putMastery: db.putMastery,
    getOwnedRewards: db.getOwnedRewards,
    mastersSkill: contentKinds.mastersSkill,
    bktParamsFor: masteryKinds.bktParamsFor,
    effectiveLevel: cpa.effectiveLevel,
    newtonsPick: pick.newtonsPick,
    catalogueSize: rewardCatalog.REWARD_CATALOGUE.length,
    facets: contentKinds.RANGE_FACETS ?? {},
    strategyKinds: new Set(Object.keys(evidence.STRATEGY_EVIDENCE ?? {})),
    efficientStart: new Map(
      Object.entries(evidence.STRATEGY_EVIDENCE ?? {}).flatMap(([k, rule]) => (rule.efficient?.[0] === undefined ? [] : [[k, rule.efficient[0]] as const])),
    ),
  };
}

/**
 * The answer as the session receives it: a learner who names no strategy on a kind with a strategy rule
 * (Count On From the Bigger) starts efficiently, as a child who knows the skill does. Without it every
 * base learner's count-on sum would be a slow start, never evidence for counting on, and the guide would
 * demonstrate again every second item (F7's scratch landing). A heuristic learner that starts slowly names
 * its strategy. Every other kind: the answer unchanged.
 */
export function traced(engine: Engine, item: Activity, answer: SimAnswer): SimAnswer {
  if (answer.strategy !== undefined) return answer;
  const start = engine.efficientStart.get(engine.kindKey(item));
  return start === undefined ? answer : { ...answer, strategy: start };
}

/**
 * The tier the player draws an item at on its first try (`player/ActivityPlayer.tsx`): the session's tier
 * when the on-ramp sets one (the mastery nudge leaves it alone), else the authored tier nudged by the first
 * skill's P(known), kept to the kind's tiers (`clampTier`).
 */
export function presentedTier(engine: Engine, item: Activity, p: Presentation, mastery: Readonly<Record<SkillId, { pKnown: number }>>): CpaLevel {
  const skillMastery = p.cpa === undefined && item.skills.length > 0 ? mastery[item.skills[0]]?.pKnown : undefined;
  return engine.clampTier(item, engine.effectiveLevel({ authored: p.cpa ?? item.cpa, skillMastery, missCount: 0, forcedConcrete: false }));
}

// ---- Configuration ----------------------------------------------------------------------------

export type Start = "cold" | "prior" | "in-place";
export type SimMode = "places" | "guess" | "heuristic" | "follow" | "saves" | "journey";

export interface SimConfig {
  root: string;
  out: string;
  regions: string[] | null;
  seeds: number[];
  accs: number[];
  n: number;
  starts: Start[];
  isolate: string[];
  /** The baseline file whose place goals are the base goal, or null (this run's own goals). */
  base: string | null;
}

/** "1..30", "1,2,5" or "1..3,9": the listed whole numbers. */
export function parseSeeds(text: string): number[] {
  const out: number[] = [];
  for (const part of text.split(",").map((p) => p.trim()).filter(Boolean)) {
    const range = /^(\d+)\.\.(\d+)$/.exec(part);
    if (range) for (let s = Number(range[1]); s <= Number(range[2]); s += 1) out.push(s);
    else if (/^\d+$/.test(part)) out.push(Number(part));
    else throw new Error(`SIM_SEEDS: cannot read "${part}" (use 1..30 or 1,2,5)`);
  }
  return out;
}

function list(text: string | undefined): string[] {
  return (text ?? "").split(",").map((p) => p.trim()).filter(Boolean);
}

/** A path from the environment, relative to the directory the command runs in. */
function envPath(value: string): string {
  return isAbsolute(value) ? value : resolve(process.cwd(), value);
}

/** The default base: the frozen package baseline, else the f95f5cd baseline, else none. */
function defaultBase(): string | null {
  for (const name of ["baseline.json", "baseline-f95f5cd.json"]) {
    const path = resolve(REPO, "scripts/sim", name);
    if (existsSync(path)) return path;
  }
  return null;
}

/** The configuration of one mode, from the environment (see the module comment). */
export function readConfig(mode: SimMode, env: NodeJS.ProcessEnv = process.env): SimConfig {
  const short = mode === "guess" || mode === "heuristic";
  const starts = list(env.SIM_STARTS ?? "cold,prior,in-place");
  for (const s of starts) if (s !== "cold" && s !== "prior" && s !== "in-place") throw new Error(`SIM_STARTS: unknown start "${s}"`);
  return {
    root: env.SIM_ROOT ? envPath(env.SIM_ROOT) : REPO,
    out: env.SIM_OUT ? envPath(env.SIM_OUT) : resolve(REPO, "scripts/sim/out/sim.json"),
    regions: env.SIM_REGION ? list(env.SIM_REGION) : null,
    seeds: env.SIM_SEEDS ? parseSeeds(env.SIM_SEEDS) : parseSeeds(`1..${short ? SHORT_SEEDS : 30}`),
    accs: list(env.SIM_ACCS ?? "0.6,0.75,0.9,1").map(Number),
    n: short ? SHORT_N : Number(env.SIM_N ?? 250),
    starts: starts as Start[],
    isolate: list(env.SIM_ISOLATE),
    base: env.SIM_BASE ? envPath(env.SIM_BASE) : defaultBase(),
  };
}

// ---- One session, traced ----------------------------------------------------------------------

/** One served item as the metrics read it. */
export interface TraceEntry {
  id: string;
  kind: string;
  skills: SkillId[];
  /** The skills this item's kind can master (`content/kinds.ts` `mastersSkill`). */
  mastersFor: SkillId[];
  from: ServedFrom;
  demo: boolean;
  warm: boolean;
  ramp: boolean;
  tier: CpaLevel;
  correct: boolean;
  strategy?: string;
  /** The item's skills already mastered when it was served. */
  knownBefore: SkillId[];
  /** Skills first mastered by this answer. */
  mastered: SkillId[];
}

/** A traced run: what was served, and when each skill was first mastered (-1: known before the first item). */
export interface Trace {
  entries: TraceEntry[];
  masteredAt: Record<SkillId, number>;
  /** The index of the first answer after which every skill of the run's goal was known at once (null: never, or no goal). */
  goalAt: number | null;
  /** The skills mastered after the last answer. */
  knownAtEnd: SkillId[];
  /** The session had nothing to serve before the run ended. */
  empty: boolean;
}

/** Clear the database and seed skills as known (P(known) `KNOWN`) at the clock's start. */
export async function freshSave(engine: Engine, known: readonly SkillId[], clock = CLOCK_START): Promise<void> {
  await deleteDB(DB_NAME);
  if (known.length === 0) return;
  const db = await engine.openMathlingsDB();
  for (const skill of known) await engine.putMastery(db, skill, { pKnown: KNOWN }, clock);
  db.close();
}

/** The skills a start seeds as known in a region (`target` is the one left out of `in-place`). */
export function startSkills(engine: Engine, regionId: string, start: Start, target?: SkillId): SkillId[] {
  const index = engine.REGIONS.findIndex((r) => r.id === regionId);
  if (index < 0) throw new Error(`unknown region ${regionId}`);
  if (start === "cold") return [];
  const before = engine.REGIONS.slice(0, index).flatMap((r) => r.skills);
  if (start === "prior") return before;
  if (target === undefined) throw new Error("an in-place start needs the skill it leaves out");
  return [...before, ...engine.REGIONS[index].skills].filter((s) => s !== target);
}

export interface PlayOptions {
  /** Items to serve at most. */
  n: number;
  policy: Policy;
  rnd: () => number;
  /** Advance the clock by `CLOCK_STEP` after each answer (the places runs); a fixed clock otherwise. */
  tick: boolean;
  /** The goal whose first all-known answer the trace records (`Trace.goalAt`). */
  goal?: readonly SkillId[];
  /** Stop after the answer that makes this hold. */
  until?: (known: (s: SkillId) => boolean) => boolean;
}

/** Play one session to `n` items (or `until`), tracing every item. Closes the session. */
export async function play(engine: Engine, regionId: string, options: PlayOptions): Promise<Trace> {
  let clock = CLOCK_START;
  const s: Session = await engine.createSession(undefined, regionId, () => clock);
  const known = (sk: SkillId) => engine.isMastered(s.mastery()[sk] ?? { pKnown: 0 });
  const masteredAt: Record<SkillId, number> = {};
  for (const sk of Object.keys(s.mastery())) if (known(sk)) masteredAt[sk] = -1;
  const entries: TraceEntry[] = [];
  const goal = options.goal ?? [];
  let goalAt: number | null = null;
  let knownAtEnd: SkillId[] = [];
  let empty = false;
  try {
    for (let i = 0; i < options.n; i += 1) {
      const item = s.current();
      const p = s.presentation();
      if (!item || !p) {
        empty = true;
        break;
      }
      const tier = presentedTier(engine, item, p, s.mastery());
      const knownBefore = item.skills.filter(known);
      const answer: SimAnswer = traced(engine, item, p.demonstrate ? { correct: true } : options.policy(item, tier, options.rnd));
      // The learner's strategy reaches the session as the player's first try would (an older SIM_ROOT ignores it).
      await s.submit(answer.strategy === undefined ? { correct: answer.correct } : { correct: answer.correct, strategy: answer.strategy });
      const mastered: SkillId[] = [];
      for (const sk of Object.keys(s.mastery())) {
        if (masteredAt[sk] === undefined && known(sk)) {
          masteredAt[sk] = i;
          mastered.push(sk);
        }
      }
      entries.push({
        id: item.id,
        kind: engine.kindKey(item),
        skills: [...item.skills],
        mastersFor: item.skills.filter((sk) => engine.mastersSkill(item, sk)),
        from: p.servedFrom,
        demo: p.demonstrate,
        warm: p.warmUp,
        ramp: p.onRamp,
        tier,
        correct: answer.correct,
        ...(answer.strategy === undefined ? {} : { strategy: answer.strategy }),
        knownBefore,
        mastered,
      });
      if (goalAt === null && goal.length > 0 && goal.every(known)) goalAt = i;
      if (options.tick) clock += CLOCK_STEP;
      if (options.until?.(known)) break;
    }
    knownAtEnd = Object.keys(s.mastery()).filter(known);
  } finally {
    s.close();
  }
  return { entries, masteredAt, goalAt, knownAtEnd, empty };
}

// ---- Metrics of one run (pure) ----------------------------------------------------------------

/** Per kind, in one run. */
export interface KindStats {
  /** Non-demonstration learn and warm-up attempts up to the place's goal. */
  learn: number;
  /** The index of the first non-demonstration learn or warm-up attempt, or null. */
  first: number | null;
  /** Demonstrations, and those followed by a try of the kind within 2 items. */
  demos: number;
  followed: number;
  /** The longest run of learn items in a row of this kind while it could master none of the skills it was served for (SIM-6). */
  capture: number;
}

export interface RunMetrics {
  /** Items served until the place's goal is mastered (null: never within the run). */
  goalItems: number | null;
  /** Items touching a base-goal skill until every base-goal skill is first mastered (null: never). */
  baseGoalItems: number | null;
  /** Items touching each skill until it is first mastered (null: never). */
  skillTries: Record<SkillId, number | null>;
  kinds: Record<string, KindStats>;
  /** The longest run of learn items in a row of one kind that cannot master the skill it was served for. */
  nonMasteringRun: { length: number; kind: string | null };
  /** Per facet skill: every facet among its own items solved first try on an own item before mastery (null: not mastered). */
  facets: Record<SkillId, boolean | null>;
  empty: boolean;
  served: number;
}

/** Items touching any of `skills`, up to and including the one that first masters the last of them. */
function itemsUntilAll(trace: Trace, skills: readonly SkillId[]): number | null {
  if (skills.length === 0) return null;
  const at = skills.map((s) => trace.masteredAt[s]);
  if (at.some((x) => x === undefined)) return null;
  const end = Math.max(...at);
  return trace.entries.slice(0, end + 1).filter((e) => e.skills.some((s) => skills.includes(s))).length;
}

/** The skills an item was served for: the area's own skills still to master, else any skill still to master. */
export function servedFor(entry: TraceEntry, regionSkills: readonly SkillId[]): SkillId[] {
  const open = entry.skills.filter((s) => !entry.knownBefore.includes(s));
  const own = open.filter((s) => regionSkills.includes(s));
  return own.length > 0 ? own : open;
}

/**
 * Runs of learn items in a row of one kind that cannot master any skill it was served for (contract SIM-6):
 * the longest per kind, and the longest of all. Any other item ends a run.
 */
export function nonMasteringRuns(entries: readonly TraceEntry[], regionSkills: readonly SkillId[]): { byKind: Record<string, number>; longest: { length: number; kind: string | null } } {
  const byKind: Record<string, number> = {};
  let longest = { length: 0, kind: null as string | null };
  let run = 0;
  let runKind: string | null = null;
  for (const e of entries) {
    const target = servedFor(e, regionSkills);
    const supportingOnly = e.from === "learn" && target.length > 0 && target.every((s) => !e.mastersFor.includes(s));
    if (supportingOnly) {
      run = runKind === e.kind ? run + 1 : 1;
      runKind = e.kind;
      byKind[e.kind] = Math.max(byKind[e.kind] ?? 0, run);
      if (run > longest.length) longest = { length: run, kind: e.kind };
    } else {
      run = 0;
      runKind = null;
    }
  }
  return { byKind, longest };
}

export interface MetricsContext {
  goal: readonly SkillId[];
  baseGoal: readonly SkillId[];
  regionSkills: readonly SkillId[];
  /** Per facet skill: the facets present among its own items (all the content), and each item's facet. */
  facets: Record<SkillId, { present: readonly string[]; facetOf: (id: string) => string | undefined }>;
}

/** The metrics of one traced run (contract §3.1 F1's list). Pure. */
export function runMetrics(trace: Trace, ctx: MetricsContext): RunMetrics {
  const entries = trace.entries;
  const goalItems = trace.goalAt === null ? null : trace.goalAt + 1;
  const upTo = trace.goalAt ?? entries.length - 1; // "before the goal" includes the answer that reached it
  const skillTries: Record<SkillId, number | null> = {};
  for (const s of new Set([...ctx.goal, ...ctx.baseGoal])) {
    const at = trace.masteredAt[s];
    // SIM-1 counts the skill's own items, those whose kind can master it (demonstrations included): an
    // item that only supports it (Count On From the Bigger once it supports adding within 20) is no try
    // of the skill, as `shell/session.test.ts`'s ratchet counts (F7's scratch landing).
    skillTries[s] = at === undefined ? null : entries.slice(0, at + 1).filter((e) => e.mastersFor.includes(s)).length;
  }
  const runs = nonMasteringRuns(entries, ctx.regionSkills);
  const kinds: Record<string, KindStats> = {};
  entries.forEach((e, i) => {
    const k = (kinds[e.kind] ??= { learn: 0, first: null, demos: 0, followed: 0, capture: runs.byKind[e.kind] ?? 0 });
    const tried = !e.demo && (e.from === "learn" || e.from === "warm-up");
    if (tried && i <= upTo) k.learn += 1;
    if (tried && k.first === null) k.first = i;
    if (e.demo) {
      k.demos += 1;
      if (entries.slice(i + 1, i + 3).some((x) => x.kind === e.kind)) k.followed += 1;
    }
  });
  const facets: Record<SkillId, boolean | null> = {};
  for (const [skill, { present, facetOf }] of Object.entries(ctx.facets)) {
    const at = trace.masteredAt[skill];
    if (at === undefined) {
      facets[skill] = null;
      continue;
    }
    const solved = new Set(
      entries
        .slice(0, at + 1)
        .filter((e) => e.correct && !e.demo && e.mastersFor.includes(skill))
        .map((e) => facetOf(e.id))
        .filter((f): f is string => f !== undefined),
    );
    facets[skill] = present.every((f) => solved.has(f));
  }
  return {
    goalItems,
    baseGoalItems: itemsUntilAll(trace, ctx.baseGoal),
    skillTries,
    kinds,
    nonMasteringRun: runs.longest,
    facets,
    empty: trace.empty,
    served: entries.length,
  };
}

// ---- Summaries --------------------------------------------------------------------------------

export interface Summary {
  median: number | null;
  mean: number | null;
  p90: number | null;
  never: number;
  n: number;
}

/** Median, mean and p90 (nearest rank) over the values that are not null; `never` counts the nulls (the scout's rules). */
export function summarize(values: readonly (number | null)[]): Summary {
  const done = values.filter((v): v is number => v !== null).sort((a, b) => a - b);
  const never = values.length - done.length;
  if (done.length === 0) return { median: null, mean: null, p90: null, never, n: values.length };
  const mid = Math.floor(done.length / 2);
  const median = done.length % 2 === 1 ? done[mid] : (done[mid - 1] + done[mid]) / 2;
  const mean = Math.round((done.reduce((a, b) => a + b, 0) / done.length) * 100) / 100;
  const p90 = done[Math.max(0, Math.ceil(0.9 * done.length) - 1)];
  return { median, mean, p90, never, n: values.length };
}

// ---- Places mode ------------------------------------------------------------------------------

/** The runs of one place, start and accuracy (in-place: and the skill left out), in seed order. */
export interface PlaceCell {
  region: string;
  start: Start;
  target?: SkillId;
  acc: number;
  goal: SkillId[];
  baseGoal: SkillId[];
  seeds: number[];
  goalItems: (number | null)[];
  baseGoalItems: (number | null)[];
  skillTries: Record<SkillId, (number | null)[]>;
  kinds: Record<string, { learn: number[]; first: (number | null)[]; demos: number[]; followed: number[]; capture: number[] }>;
  nonMasteringRun: number[];
  nonMasteringKind: (string | null)[];
  facets: Record<SkillId, (boolean | null)[]>;
  empty: number;
  summary: { goalItems: Summary; baseGoalItems: Summary };
}

/** The key of a places cell: `region|start|acc`, with `in-place:<skill>` as the start of an in-place cell. */
export function cellKey(region: string, start: Start, acc: number, target?: SkillId): string {
  return `${region}|${start === "in-place" ? `in-place:${target}` : start}|${acc}`;
}

/** Gather the runs of a cell, every array in seed order. Pure. */
export function makeCell(head: Omit<PlaceCell, "seeds" | "goalItems" | "baseGoalItems" | "skillTries" | "kinds" | "nonMasteringRun" | "nonMasteringKind" | "facets" | "empty" | "summary">, runs: readonly { seed: number; metrics: RunMetrics }[]): PlaceCell {
  const kindsSeen = [...new Set(runs.flatMap((r) => Object.keys(r.metrics.kinds)))].sort();
  const skills = [...new Set(runs.flatMap((r) => Object.keys(r.metrics.skillTries)))];
  const facetSkills = [...new Set(runs.flatMap((r) => Object.keys(r.metrics.facets)))];
  const goalItems = runs.map((r) => r.metrics.goalItems);
  const baseGoalItems = runs.map((r) => r.metrics.baseGoalItems);
  return {
    ...head,
    seeds: runs.map((r) => r.seed),
    goalItems,
    baseGoalItems,
    skillTries: Object.fromEntries(skills.map((s) => [s, runs.map((r) => r.metrics.skillTries[s] ?? null)])),
    kinds: Object.fromEntries(
      kindsSeen.map((k) => [
        k,
        {
          learn: runs.map((r) => r.metrics.kinds[k]?.learn ?? 0),
          first: runs.map((r) => r.metrics.kinds[k]?.first ?? null),
          demos: runs.map((r) => r.metrics.kinds[k]?.demos ?? 0),
          followed: runs.map((r) => r.metrics.kinds[k]?.followed ?? 0),
          capture: runs.map((r) => r.metrics.kinds[k]?.capture ?? 0),
        },
      ]),
    ),
    nonMasteringRun: runs.map((r) => r.metrics.nonMasteringRun.length),
    nonMasteringKind: runs.map((r) => r.metrics.nonMasteringRun.kind),
    facets: Object.fromEntries(facetSkills.map((s) => [s, runs.map((r) => r.metrics.facets[s] ?? null)])),
    empty: runs.filter((r) => r.metrics.empty).length,
    summary: { goalItems: summarize(goalItems), baseGoalItems: summarize(baseGoalItems) },
  };
}

/** The facet context of the skills that have facet functions (all the content's own items). */
export function facetContext(engine: Engine): MetricsContext["facets"] {
  const out: MetricsContext["facets"] = {};
  const byId = new Map(engine.CONTENT.map((a) => [a.id, a] as const));
  for (const [skill, fn] of Object.entries(engine.facets)) {
    if (!fn) continue;
    const own = engine.CONTENT.filter((a) => engine.mastersSkill(a, skill));
    const present = [...new Set(own.map(fn).filter((f): f is string => f !== undefined))].sort();
    if (present.length === 0) continue;
    out[skill] = { present, facetOf: (id) => { const a = byId.get(id); return a ? fn(a) : undefined; } };
  }
  return out;
}

/** The regions a run covers: SIM_REGION's, else every region with something to play. */
export function regionsFor(engine: Engine, config: SimConfig): string[] {
  const all = engine.REGIONS.filter((r) => engine.placeSkills(r.id).length > 0).map((r) => r.id);
  if (!config.regions) return all;
  for (const id of config.regions) if (!all.includes(id)) throw new Error(`SIM_REGION: no live place "${id}" (${all.join(", ")})`);
  return config.regions;
}

/** Each region's base goal: the baseline's place goals (`SIM_BASE`), else this run's own. */
export function baseGoals(engine: Engine, config: SimConfig): { goals: Record<string, SkillId[]>; from: string } {
  const own = Object.fromEntries(engine.REGIONS.map((r) => [r.id, engine.placeSkills(r.id)]));
  if (!config.base) return { goals: own, from: "this run" };
  const base = JSON.parse(readFileSync(config.base, "utf8")) as { goals?: Record<string, SkillId[]> };
  if (!base.goals) throw new Error(`SIM_BASE ${config.base} has no "goals"`);
  return { goals: { ...own, ...base.goals }, from: config.base };
}

export interface PlacesSection {
  settings: { seeds: number[]; accs: number[]; n: number; starts: Start[]; inPlaceAcc: number };
  cells: Record<string, PlaceCell>;
}

/** Places mode: accuracy learners in every place, cold and prior at every accuracy, in-place at 75% per skill. */
export async function runPlaces(engine: Engine, config: SimConfig): Promise<PlacesSection> {
  const { goals } = baseGoals(engine, config);
  const facets = facetContext(engine);
  const cells: Record<string, PlaceCell> = {};
  for (const region of regionsFor(engine, config)) {
    const goal = engine.placeSkills(region);
    const regionSkills = engine.REGIONS.find((r) => r.id === region)?.skills ?? [];
    const ctx: MetricsContext = { goal, baseGoal: goals[region] ?? goal, regionSkills, facets };
    const specs: { start: Start; acc: number; target?: SkillId }[] = [];
    for (const start of config.starts) {
      if (start === "in-place") {
        if (config.accs.includes(IN_PLACE_ACC)) for (const target of goal) specs.push({ start, acc: IN_PLACE_ACC, target });
      } else {
        for (const acc of config.accs) specs.push({ start, acc });
      }
    }
    for (const spec of specs) {
      const runs: { seed: number; metrics: RunMetrics }[] = [];
      const seeds = spec.acc === 1 ? config.seeds.slice(0, 1) : config.seeds; // a perfect learner draws nothing
      for (const seed of seeds) {
        await freshSave(engine, startSkills(engine, region, spec.start, spec.target));
        const offset = spec.start === "prior" ? 7 : spec.start === "in-place" ? 13 + stringSeed(spec.target ?? "") : 0;
        const trace = await play(engine, region, {
          n: config.n,
          policy: accuracyLearner(spec.acc),
          rnd: seeded(seed * 1000 + Math.round(spec.acc * 100) + offset), // the scout's seeds
          tick: true,
          goal,
          ...(spec.target === undefined ? {} : { until: (known: (s: SkillId) => boolean) => known(spec.target as SkillId) }),
        });
        runs.push({ seed, metrics: runMetrics(trace, ctx) });
      }
      cells[cellKey(region, spec.start, spec.acc, spec.target)] = makeCell(
        { region, start: spec.start, ...(spec.target === undefined ? {} : { target: spec.target }), acc: spec.acc, goal, baseGoal: [...ctx.baseGoal] },
        runs,
      );
    }
  }
  return { settings: { seeds: config.seeds, accs: config.accs, n: config.n, starts: config.starts, inPlaceAcc: IN_PLACE_ACC }, cells };
}

// ---- Guess mode -------------------------------------------------------------------------------

/** The uniform guesser: right with 1 / the answers an item offers on a choice kind, never on a built answer. */
export function uniformGuesser(engine: Engine): Policy {
  return (item, _tier, rnd) => {
    const answers = CHOICE_ANSWERS[engine.kindKey(item)];
    return { correct: rnd() < (answers ? 1 / answers : 0) };
  };
}

export interface GuessRow {
  region: string;
  start: "cold" | "in-place";
  target?: SkillId;
  seeds: number;
  items: number;
  /** Seeds in which each skill was mastered within the run (a Mathling is earned at the first mastery). */
  masteredBy: Record<SkillId, number>;
  /** Seeds in which each skill was still mastered after the last item (the scout's read-out). */
  masteredAtEnd: Record<SkillId, number>;
  empty: number;
}

export interface RRecord {
  region: string;
  skill: SkillId;
  kind: string;
  start: "in-place";
  items: number;
  seeds: number;
  /** Seeds (of `seeds`) in which the uniform guesser mastered `skill`. */
  value: number;
}

export interface GuessSection {
  settings: { seeds: number[]; items: number };
  rows: GuessRow[];
  R: RRecord | null;
}

/** Guess mode: the uniform guesser, cold in every place and in-place for each skill a choice kind carries there. */
export async function runGuess(engine: Engine, config: SimConfig): Promise<GuessSection> {
  const guesser = uniformGuesser(engine);
  const rows: GuessRow[] = [];
  for (const region of regionsFor(engine, config)) {
    const skills = engine.REGIONS.find((r) => r.id === region)?.skills ?? [];
    const pool = engine.CONTENT.filter((a) => a.skills.some((s) => skills.includes(s)));
    const guessable = engine.placeSkills(region).filter((s) => pool.some((a) => a.skills.includes(s) && CHOICE_ANSWERS[engine.kindKey(a)] !== undefined));
    const specs: { start: "cold" | "in-place"; target?: SkillId }[] = [{ start: "cold" }, ...guessable.map((target) => ({ start: "in-place" as const, target }))];
    for (const spec of specs) {
      const masteredBy: Record<SkillId, number> = {};
      const masteredAtEnd: Record<SkillId, number> = {};
      let empty = 0;
      for (const seed of config.seeds) {
        await freshSave(engine, startSkills(engine, region, spec.start, spec.target));
        const offset = spec.target === undefined ? 0 : 1000 * (1 + stringSeed(spec.target));
        const trace = await play(engine, region, { n: config.n, policy: guesser, rnd: seeded(seed * 31 + 7 + offset), tick: false }); // the scout's seeds and fixed clock
        if (trace.empty) empty += 1;
        for (const [skill, at] of Object.entries(trace.masteredAt)) if (at >= 0) masteredBy[skill] = (masteredBy[skill] ?? 0) + 1;
        for (const skill of trace.knownAtEnd) if (trace.masteredAt[skill] !== -1) masteredAtEnd[skill] = (masteredAtEnd[skill] ?? 0) + 1;
      }
      rows.push({ region, start: spec.start, ...(spec.target === undefined ? {} : { target: spec.target }), seeds: config.seeds.length, items: config.n, masteredBy, masteredAtEnd, empty });
    }
  }
  const r = rows.find((row) => row.region === R_SPEC.region && row.start === "in-place" && row.target === R_SPEC.skill);
  const R: RRecord | null = r ? { ...R_SPEC, start: "in-place", items: r.items, seeds: r.seeds, value: r.masteredBy[R_SPEC.skill] ?? 0 } : null;
  return { settings: { seeds: config.seeds, items: config.n }, rows, R };
}

// ---- Heuristic mode ---------------------------------------------------------------------------

/** A kind's home skill: the skill its items' kind masters most often (their first skill), or null. */
export function homeSkill(engine: Engine, kind: string): SkillId | null {
  const counts = new Map<SkillId, number>();
  for (const a of engine.CONTENT) {
    if (engine.kindKey(a) !== kind) continue;
    for (const s of a.skills) if (engine.mastersSkill(a, s)) counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  let best: SkillId | null = null;
  for (const [s, n] of counts) if (best === null || n > (counts.get(best) ?? 0)) best = s;
  return best;
}

/** The content with the home skill's other mastering kinds removed (contract E22's isolation). Pure. */
export function isolatedContent(engine: Engine, kind: string, home: SkillId): Activity[] {
  return engine.CONTENT.filter((a) => engine.kindKey(a) === kind || !engine.mastersSkill(a, home));
}

/**
 * Play with the engine's CONTENT swapped for `pool` for the duration of `fn` (the session reads CONTENT
 * when it is created), restoring it afterwards. Only the simulation does this, in its own process.
 */
export async function withContent<T>(engine: Engine, pool: readonly Activity[], fn: () => Promise<T>): Promise<T> {
  const saved = [...engine.CONTENT];
  engine.CONTENT.splice(0, engine.CONTENT.length, ...pool);
  try {
    return await fn();
  } finally {
    engine.CONTENT.splice(0, engine.CONTENT.length, ...saved);
  }
}

/**
 * The answers of an isolated run: the isolated kind by its learner, the home skill's supporting kinds at
 * their honest guess (`bktParamsFor`), every other item at {@link OTHER_SKILLS_ACC}.
 */
export function isolatedPolicy(engine: Engine, kind: string, home: SkillId, learner: Policy): Policy {
  return (item, tier, rnd) => {
    const k = engine.kindKey(item);
    if (k === kind) return learner(item, tier, rnd);
    if (item.skills.includes(home)) return { correct: rnd() < engine.bktParamsFor(k, home).pGuess };
    return { correct: rnd() < OTHER_SKILLS_ACC };
  };
}

export interface HeuristicRow {
  kind: string;
  home: SkillId;
  region: string;
  learner: string;
  /** Reported against R, not gated. */
  report: boolean;
  /** The positive control (a 90% learner on the same isolated pool). */
  control: boolean;
  start: "cold" | "in-place";
  seeds: number;
  items: number;
  /** Seeds in which the home skill was mastered within the run. */
  mastered: number;
  masteredAt: (number | null)[];
}

export interface HeuristicSection {
  settings: { seeds: number[]; items: number; isolate: string[] };
  rows: HeuristicRow[];
  /** Kinds asked for that master no skill (nothing to isolate). */
  skipped: string[];
}

/** Heuristic mode: every named learner (and the positive control) on its kind, isolated, cold and in-place. */
export async function runHeuristics(engine: Engine, config: SimConfig, learners: Readonly<Record<string, Heuristic>>): Promise<HeuristicSection> {
  const named = Object.entries(learners);
  const kinds = config.isolate.length > 0 ? config.isolate : [...new Set(named.flatMap(([, h]) => h.kinds))].sort();
  const rows: HeuristicRow[] = [];
  const skipped: string[] = [];
  for (const kind of kinds) {
    const home = homeSkill(engine, kind);
    const region = home === null ? undefined : engine.REGIONS.find((r) => r.skills.includes(home))?.id;
    if (home === null || region === undefined) {
      skipped.push(kind);
      continue;
    }
    const players: { name: string; policy: Policy; report: boolean; control: boolean }[] = [
      ...named.filter(([, h]) => (h.kinds as readonly string[]).includes(kind)).map(([name, h]) => ({ name, policy: h.answer, report: h.report === true, control: false })),
      { name: "control", policy: accuracyLearner(CONTROL_ACC), report: false, control: true },
    ];
    const pool = isolatedContent(engine, kind, home);
    await withContent(engine, pool, async () => {
      for (const player of players) {
        for (const start of ["cold", "in-place"] as const) {
          const masteredAt: (number | null)[] = [];
          for (const seed of config.seeds) {
            await freshSave(engine, startSkills(engine, region, start, home));
            const trace = await play(engine, region, {
              n: config.n,
              policy: isolatedPolicy(engine, kind, home, player.policy),
              rnd: seeded(seed * 31 + 7 + (start === "in-place" ? 500 : 0)),
              tick: true,
              until: (known) => known(home),
            });
            masteredAt.push(trace.masteredAt[home] ?? null);
          }
          rows.push({
            kind,
            home,
            region,
            learner: player.name,
            report: player.report,
            control: player.control,
            start,
            seeds: config.seeds.length,
            items: config.n,
            mastered: masteredAt.filter((x) => x !== null).length,
            masteredAt,
          });
        }
      }
    });
  }
  return { settings: { seeds: config.seeds, items: config.n, isolate: config.isolate }, rows, skipped };
}

// ---- Follow, saves and journey ----------------------------------------------------------------

export interface FollowVisit {
  visit: number;
  region: string;
  reason: string;
  score: { fringe: number; review: number; variety: number };
  first: string;
  firstOnRamp: boolean;
  /** Skills mastered of each place's skills after the visit ("2/4"). */
  progress: Record<string, string>;
}

export interface FollowSection {
  rows: { acc: number; visits: FollowVisit[] }[];
}

/** Follow mode: a learner who always goes where Newton points, 20 items a visit, 16 visits (the scout's). */
export async function runFollow(engine: Engine, accs: readonly number[] = [0.75, 0.9, 1]): Promise<FollowSection> {
  const rows: FollowSection["rows"] = [];
  for (const acc of accs) {
    await deleteDB(DB_NAME);
    let clock = CLOCK_START;
    const rnd = seeded(Math.round(acc * 100));
    const recent: string[] = [];
    let mastery: Record<SkillId, { pKnown: number }> = {};
    const lastSeen: Record<SkillId, number> = {};
    const visits: FollowVisit[] = [];
    for (let visit = 0; visit < 16; visit += 1) {
      const pick = engine.newtonsPick(mastery, { lastSeenAt: lastSeen, now: clock }, recent);
      if (!pick) break;
      const s = await engine.createSession(undefined, pick.regionId, () => clock);
      let first = "";
      let firstOnRamp = false;
      for (let i = 0; i < 20; i += 1) {
        const item = s.current();
        const p = s.presentation();
        if (!item || !p) break;
        if (i === 0) {
          first = item.id;
          firstOnRamp = p.onRamp;
        }
        await s.submit(traced(engine, item, { correct: p.demonstrate ? true : rnd() < acc }));
        for (const sk of item.skills) lastSeen[sk] = clock;
        clock += CLOCK_STEP;
      }
      mastery = structuredClone(s.mastery());
      s.close();
      recent.unshift(pick.regionId);
      recent.splice(2);
      const progress = Object.fromEntries(
        engine.REGIONS.map((r) => [r.id, `${r.skills.filter((sk) => engine.isMastered(mastery[sk] ?? { pKnown: 0 })).length}/${r.skills.length}`]),
      );
      visits.push({ visit, region: pick.regionId, reason: pick.reason, score: { fringe: pick.score.fringe, review: Math.round(pick.score.review * 100) / 100, variety: pick.score.variety }, first, firstOnRamp, progress });
      clock += 3_600_000;
    }
    rows.push({ acc, visits });
  }
  return { rows };
}

/** Five existing saves meeting the engine (the scout's): their place and P(known) per skill. */
export const SAVES: Readonly<Record<string, { region: string; mastery: Record<SkillId, number> }>> = {
  // a pre-1a child mid-way through Lily Pond: making ten known, facts to 20 under way
  lilyMid: { region: "fact_forest", mastery: { "number_sense.count": 0.97, "number_sense.cardinality": 0.97, "number_sense.compare": 0.97, "fluency.make_ten": 0.97, "fluency.add_within_20": 0.5 } },
  // a 1a child who finished Banana Grove, Hammock Hollow and Lily Pond's 1a goal
  lily1aDone: {
    region: "fact_forest",
    mastery: {
      "number_sense.count": 0.97,
      "number_sense.count_sequence": 0.97,
      "number_sense.cardinality": 0.97,
      "number_sense.compare": 0.97,
      "operations.join_separate_10": 0.97,
      "operations.number_bonds_10": 0.97,
      "fluency.within_5": 0.97,
      "fluency.make_ten": 0.97,
      "fluency.add_within_20": 0.97,
    },
  },
  // a 1a child who finished Hammock Hollow's 1a goal but never visited Jaguar Rocks
  hammock1aDone: {
    region: "hammock_hollow",
    mastery: { "number_sense.count": 0.97, "number_sense.cardinality": 0.97, "operations.join_separate_10": 0.97, "operations.number_bonds_10": 0.97, "fluency.within_5": 0.97 },
  },
  // a child mid-way through Hammock Hollow: bonds known, within_5 not yet, no Jaguar Rocks
  hammockMid: { region: "hammock_hollow", mastery: { "number_sense.count": 0.97, "number_sense.cardinality": 0.97, "operations.join_separate_10": 0.97, "operations.number_bonds_10": 0.97 } },
  // the eight original skills mastered (pre-1a save), at Seesaw River
  eight: {
    region: "balance_bay",
    mastery: {
      "number_sense.count": 0.97,
      "number_sense.cardinality": 0.97,
      "number_sense.compare": 0.97,
      "fluency.make_ten": 0.97,
      "fluency.add_within_20": 0.97,
      "place_value.teen": 0.97,
      "place_value.two_digit": 0.97,
      "equality.relation": 0.97,
    },
  },
};

export interface SavesSection {
  rows: { name: string; region: string; pick: string | null; reason: string | null; ramp: number; warm: number; offers: number; items: string[] }[];
}

/** Saves mode: each save's first 20 items, a perfect learner (flags: R on-ramp, W warm-up, D demonstration, O offer). */
export async function runSaves(engine: Engine): Promise<SavesSection> {
  const rows: SavesSection["rows"] = [];
  for (const [name, save] of Object.entries(SAVES)) {
    await deleteDB(DB_NAME);
    const db = await engine.openMathlingsDB();
    for (const [sk, p] of Object.entries(save.mastery)) await engine.putMastery(db, sk, { pKnown: p }, CLOCK_START);
    db.close();
    const masteryObj = Object.fromEntries(Object.entries(save.mastery).map(([k, v]) => [k, { pKnown: v }]));
    const pick = engine.newtonsPick(masteryObj, { lastSeenAt: {}, now: CLOCK_START }, [save.region]);
    const s = await engine.createSession(undefined, save.region, () => CLOCK_START);
    const items: string[] = [];
    let ramp = 0;
    let warm = 0;
    let offers = 0;
    for (let i = 0; i < 20; i += 1) {
      const item = s.current();
      const p = s.presentation();
      if (!item || !p) break;
      if (p.onRamp) ramp += 1;
      if (p.warmUp) warm += 1;
      if (p.offer) offers += 1;
      items.push(`${item.id}${p.onRamp ? "R" : ""}${p.warmUp ? "W" : ""}${p.demonstrate ? "D" : ""}${p.offer ? "O" : ""}/${p.servedFrom}`);
      await s.submit(traced(engine, item, { correct: true }));
    }
    s.close();
    rows.push({ name, region: save.region, pick: pick?.regionId ?? null, reason: pick?.reason ?? null, ramp, warm, offers, items });
  }
  return { rows };
}

export interface JourneySection {
  catalogueSize: number;
  mathlings: number;
  /** Each Mathling's skill (what a missing one waits for). */
  mathlingSkills: Record<string, SkillId>;
  rows: {
    order: string;
    acc: number;
    seed: number;
    perRegion: Record<string, { served: number; goalAt: number | null; ramp: number; warm: number; offers: number }>;
    mathlings: string[];
    missingMathlings: string[];
    rewards: number;
  }[];
}

/** Journey mode: one learner through the whole Jungle, in map order and in the doc's teaching order (the scout's). */
export async function runJourney(engine: Engine): Promise<JourneySection> {
  const orders: Record<string, string[]> = {
    map: engine.REGIONS.map((r) => r.id),
    // the doc's teaching order: counting, quick looks, adding & taking away, adding to 20, tens & ones, equal sides
    teach: ["number_meadow", "jaguar_rocks", "hammock_hollow", "fact_forest", "place_valley", "balance_bay"],
  };
  const rows: JourneySection["rows"] = [];
  for (const [order, ids] of Object.entries(orders)) {
    for (const acc of [0.75, 0.9, 1]) {
      for (const seed of acc === 1 ? [1] : [1, 2, 3]) {
        await deleteDB(DB_NAME);
        let clock = CLOCK_START;
        const rnd = seeded(seed * 7919 + Math.round(acc * 100));
        const perRegion: JourneySection["rows"][number]["perRegion"] = {};
        const collected = new Set<string>();
        for (const id of ids) {
          const goal = engine.placeSkills(id);
          const s = await engine.createSession(undefined, id, () => clock);
          const known = (sk: SkillId) => engine.isMastered(s.mastery()[sk] ?? { pKnown: 0 });
          let goalAt: number | null = null;
          let i = 0;
          let ramp = 0;
          let warm = 0;
          let offers = 0;
          for (; i < 400; i += 1) {
            if (goal.length > 0 && goal.every(known)) {
              goalAt = i;
              break;
            }
            const item = s.current();
            const p = s.presentation();
            if (!item || !p) break;
            if (p.onRamp) ramp += 1;
            if (p.warmUp) warm += 1;
            if (p.offer) offers += 1;
            const got = await s.submit(traced(engine, item, { correct: p.demonstrate ? true : rnd() < acc }));
            for (const m of got) collected.add(m.id);
            clock += CLOCK_STEP;
          }
          perRegion[id] = { served: i, goalAt, ramp, warm, offers };
          for (const m of s.owned()) collected.add(m);
          s.close();
        }
        const db = await engine.openMathlingsDB();
        const rewards = (await engine.getOwnedRewards(db)).length;
        db.close();
        rows.push({
          order,
          acc,
          seed,
          perRegion,
          mathlings: [...collected].sort(),
          missingMathlings: engine.MATHLINGS.map((m) => m.id).filter((id) => !collected.has(id)),
          rewards,
        });
      }
    }
  }
  return {
    catalogueSize: engine.catalogueSize,
    mathlings: engine.MATHLINGS.length,
    mathlingSkills: Object.fromEntries(engine.MATHLINGS.map((m) => [m.id, m.skill])),
    rows,
  };
}

// ---- The output file --------------------------------------------------------------------------

/** Per kind of the content: what it trains and masters, where its items play, and BKT's guess per skill. */
export interface KindMeta {
  skills: SkillId[];
  masters: SkillId[];
  home: SkillId | null;
  places: string[];
  guess: Record<SkillId, number>;
  strategy: boolean;
}

/** The engine's view of every kind and skill, written beside every section. Pure over the engine. */
export function describeEngine(engine: Engine): { kinds: Record<string, KindMeta>; masteringKinds: Record<SkillId, string[]>; skillHomes: Record<SkillId, string> } {
  const kinds: Record<string, KindMeta> = {};
  for (const a of engine.CONTENT) {
    const k = engine.kindKey(a);
    const meta = (kinds[k] ??= { skills: [], masters: [], home: null, places: [], guess: {}, strategy: engine.strategyKinds.has(k) });
    for (const s of a.skills) {
      if (!meta.skills.includes(s)) meta.skills.push(s);
      if (engine.mastersSkill(a, s) && !meta.masters.includes(s)) meta.masters.push(s);
    }
  }
  const masteringKinds: Record<SkillId, string[]> = {};
  for (const [k, meta] of Object.entries(kinds)) {
    meta.home = homeSkill(engine, k);
    meta.places = engine.REGIONS.filter((r) => meta.skills.some((s) => r.skills.includes(s))).map((r) => r.id);
    for (const s of meta.skills) meta.guess[s] = engine.bktParamsFor(k as KindKey, s).pGuess;
    for (const s of meta.masters) (masteringKinds[s] ??= []).push(k);
  }
  const skillHomes: Record<SkillId, string> = {};
  for (const r of engine.REGIONS) for (const s of r.skills) skillHomes[s] ??= r.id;
  return { kinds, masteringKinds, skillHomes };
}

/** The commit of a checkout (`+dirty` with uncommitted changes to tracked files), or "unknown". */
function commitOf(root: string): string {
  const quiet = { encoding: "utf8" as const, stdio: ["ignore", "pipe", "ignore"] as ("ignore" | "pipe")[] };
  try {
    const head = execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], quiet).trim();
    const dirty = execFileSync("git", ["-C", root, "status", "--porcelain", "--untracked-files=no"], quiet).trim();
    return dirty ? `${head}+dirty` : head;
  } catch {
    return "unknown";
  }
}

/** A JSON file written by the simulation: what every mode shares, and one section per mode run. */
export interface SimFile {
  meta: { root: string; commit: string; items: number; written: string };
  /** Each region's place goal in the measured checkout. */
  goals: Record<string, SkillId[]>;
  /** The goals base-goal items were counted against, and where they came from. */
  baseGoals: Record<string, SkillId[]>;
  baseGoalsFrom: string;
  kinds: Record<string, KindMeta>;
  masteringKinds: Record<SkillId, string[]>;
  skillHomes: Record<SkillId, string>;
  R?: RRecord | null;
  places?: PlacesSection;
  guess?: GuessSection;
  heuristic?: HeuristicSection;
  follow?: FollowSection;
  saves?: SavesSection;
  journey?: JourneySection;
}

/** Sleep `ms` without the event loop (the lock wait is short and synchronous). */
function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** Run `fn` holding `<out>.lock` (created exclusively; a lock older than a minute is stale). */
function withLock<T>(out: string, fn: () => T): T {
  const lock = `${out}.lock`;
  for (let tries = 0; ; tries += 1) {
    try {
      closeSync(openSync(lock, "wx"));
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > 60_000) unlinkSync(lock);
      if (tries > 1200) throw new Error(`could not take ${lock}`);
      sleepSync(50);
    }
  }
  try {
    return fn();
  } finally {
    unlinkSync(lock);
  }
}

/**
 * Merge one mode's section into the output file. A file written for another checkout or commit is
 * replaced, never mixed. Guess mode's R becomes the file's R.
 */
export function writeSection<M extends SimMode>(config: SimConfig, engine: Engine, mode: M, section: NonNullable<SimFile[M]>): SimFile {
  mkdirSync(dirname(config.out), { recursive: true });
  return withLock(config.out, () => {
    const meta = { root: engine.root, commit: commitOf(engine.root), items: engine.CONTENT.length, written: new Date().toISOString() };
    let previous: Partial<SimFile> = {};
    if (existsSync(config.out)) {
      const read = JSON.parse(readFileSync(config.out, "utf8")) as Partial<SimFile>;
      if (read.meta?.root === meta.root && read.meta?.commit === meta.commit) previous = read;
    }
    const base = baseGoals(engine, config);
    const next: SimFile = {
      ...previous,
      meta,
      goals: Object.fromEntries(engine.REGIONS.map((r) => [r.id, engine.placeSkills(r.id)])),
      baseGoals: base.goals,
      baseGoalsFrom: base.from,
      ...describeEngine(engine),
      [mode]: section,
    };
    if (mode === "guess") next.R = (section as GuessSection).R;
    const tmp = `${config.out}.${process.pid}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(next)}\n`);
    renameSync(tmp, config.out);
    return next;
  });
}
