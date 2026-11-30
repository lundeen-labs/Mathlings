import type { IDBPDatabase } from "idb";
import type { Activity, ActivityType, SkillId } from "../core/types";
import { ENDLESS_DEFAULTS, RECENT_ITEM_WINDOW } from "../core/constants";
import { CONTENT } from "../content/index";
import {
  ENDLESS_KINDS,
  START_TIER,
  generateEndless,
  parseEndlessId,
  tierCap,
  type Rand,
} from "../content/endless";
import { initBkt, updateBkt } from "../mastery/bkt";
import { isUnlocked } from "../mastery/dag";
import { selectNextItem, predictSuccess, masteredSet, type MasteryState } from "../mastery/select";
import { retrievability, isDueForReview } from "../mastery/retention";
import { initFact, reviewFact, factRetrievability, type FactState } from "../mastery/facts";
import { fromAttempts, updateElo, expectedSuccess, type EloModel } from "../mastery/calibration";
import {
  initLadder,
  levelProgress,
  pacingOffset,
  replayLadders,
  tierOf,
  updateLadder,
  type LadderState,
  type LevelProgress,
} from "../mastery/ladder";
import {
  openMathlingsDB,
  putMastery,
  putCollected,
  putAttempt,
  putFact,
  getAllFacts,
  getAllAttempts,
  type MathlingsDB,
} from "../persistence/db";
import { REGIONS, newlyEarned, type Mathling } from "../rewards/index";

/** Serve a spaced review roughly every Nth new-learning item while reviews are
 *  due, so practice interleaves old and new (the spacing/interleaving that makes
 *  review effective) instead of front-loading or starving either. */
const REVIEW_CADENCE = 4;

/** Draws per tier when hunting for an in-region, unlocked endless item. */
const ENDLESS_DRAWS_PER_TIER = 8;
/** How far ABOVE the ladder tier the search may climb when lower tiers fall
 *  outside the region (e.g. Place Valley's ten-frames only exist as teens). */
const ENDLESS_TIER_CLIMB = 6;

/** Curriculum fact ids — endless facts that coincide feed the same DSR slot. */
const CURRICULUM_IDS: ReadonlySet<string> = new Set(CONTENT.map((c) => c.id));

/** What the shell shows above the board: the level and where the item sits. */
export interface SessionProgress extends LevelProgress {
  /** True when the current item came from the endless generator. */
  endless: boolean;
  /** Difficulty tier of the current endless item (null for curriculum items). */
  tier: number | null;
}

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /**
   * Record the outcome of the current activity: update BKT + the spaced-review
   * schedule, log the attempt, persist, award, advance. Returns any Mathlings
   * newly earned by this answer (a skill crossing the mastery threshold).
   */
  submit(grade: { correct: boolean }): Promise<Mathling[]>;
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /** Live read of collected Mathling ids. */
  owned(): ReadonlySet<string>;
  /** Level counter + endless status for the current item. */
  progress(): SessionProgress;
  /** Live read of the per-kind endless ladders (diagnostics / tests). */
  ladders(): ReadonlyMap<ActivityType, LadderState>;
  /** Close the IndexedDB connection (call on unmount / before deleteDB in tests). */
  close(): void;
}

/** The ladder key of an endless attempt id (null for curriculum ids). */
function endlessKindOf(activityId: string): ActivityType | null {
  return parseEndlessId(activityId)?.kind ?? null;
}

/** Canonical curriculum fact id for a fact tuple, when the curriculum has it. */
function canonicalFactId(a: Activity): string | null {
  if (a.type !== "fact_recall") return null;
  const [x, op, y] = a.fact;
  const id = `fact:${x}${op}${y}`;
  return CURRICULUM_IDS.has(id) ? id : null;
}

/**
 * The continuous-learning loop. Hydrate mastery + spaced-review state from local
 * storage, then on each `pick` serve from up to three streams:
 *   - NEW learning: a DAG-fringe curriculum item at the [0.75,0.85] success band.
 *   - REVIEW: a once-mastered skill whose retention has decayed below the review
 *     bar, or a fact whose spaced-repetition slot is due.
 *   - ENDLESS: once a region's curriculum is mastered, a procedurally generated
 *     item for one of the region's activity kinds at the learner's ladder tier
 *     (Kaernbach staircase → ~80% success), with challenge/warm-up pacing.
 * The loop returns `null` only when nothing in scope is unlocked — a region the
 * learner has "finished" now keeps going forever instead of dead-ending. An
 * optional `regionId` scopes the pool to one world-map cluster; injectable `now`
 * and `rand` make the time- and draw-based logic deterministic in tests.
 */
export async function createSession(
  db?: IDBPDatabase<MathlingsDB>,
  regionId?: string,
  now: () => number = () => Date.now(),
  bypassLocks?: boolean,
  rand: Rand = Math.random,
): Promise<Session> {
  const database = db ?? (await openMathlingsDB());

  const rows = await database.getAll("mastery");
  const mastery: MasteryState = {};
  const lastSeen: Record<SkillId, number> = {};
  for (const row of rows) {
    mastery[row.skill] = { pKnown: row.pKnown };
    if (row.lastSeenAt !== undefined) lastSeen[row.skill] = row.lastSeenAt;
  }

  const factStates = new Map<string, FactState>();
  for (const f of await getAllFacts(database)) factStates.set(f.factId, f);

  // Online difficulty/ability model AND the endless ladders, both reconstructed
  // from the attempts trace (the trace is the single source of truth; no separate
  // persistence). Updated live on each submit.
  const attempts = await getAllAttempts(database);
  let elo: EloModel = fromAttempts(attempts);
  const ladders = replayLadders<ActivityType>(
    attempts,
    endlessKindOf,
    (k) => START_TIER[k],
    (k) => tierCap(k, masteredSet(mastery)),
  );

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));

  // Region scope: restrict the pool to activities touching the region's skills.
  // No region (or an unknown id) → the full content pool.
  const regionSkills = regionId
    ? new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? [])
    : null;
  const scoped = regionSkills !== null && regionSkills.size > 0;
  const basePool = scoped ? CONTENT.filter((c) => c.skills.some((s) => regionSkills.has(s))) : CONTENT;
  // An endless item belongs to the scope when it exercises one of the region's
  // skills — the same rule as the curriculum filter above (so two-digit facts,
  // tagged add_within_20 + two_digit, still play in Fact Forest).
  const inScope = (skills: readonly SkillId[]): boolean =>
    !scoped || skills.some((s) => regionSkills.has(s));

  // The activity kinds this scope plays endlessly, in canonical order.
  const poolKinds = new Set(basePool.map((c) => c.type));
  const regionKinds: ActivityType[] = ENDLESS_KINDS.filter((k) => poolKinds.has(k));

  // Level counter: items finished in this scope, replayed from the trace. An item
  // counts toward the region of its PRIMARY skill, so a two-digit fact played in
  // Fact Forest (add_within_20 + two_digit) never bumps Place Valley's level.
  let finished = attempts.filter((a) => !scoped || regionSkills.has(a.skills[0])).length;

  let lastId: string | null = null;
  const recentIds: string[] = [];
  /** Per-kind recent endless signatures (the generator's no-repeat window). */
  const recentSigs = new Map<ActivityType, string[]>();
  /** Pick counter at which each kind was last served (LRU kind rotation). */
  const kindLastServed = new Map<ActivityType, number>();
  let served = 0;
  let sinceReview = 0;

  /** Staleness of a candidate as a review item (lower = more urgent), or null if
   *  it is not review-eligible right now. Facts are due by their DSR schedule;
   *  non-fact items are due when a mastered skill they exercise has decayed. */
  function reviewScore(c: Activity, nowMs: number): number | null {
    if (c.id === lastId) return null;
    if (c.type === "fact_recall") {
      const fs = factStates.get(c.id);
      if (fs && fs.reps > 0 && fs.dueAt <= nowMs) return factRetrievability(fs, nowMs);
      return null;
    }
    let best: number | null = null;
    for (const s of c.skills) {
      const st = mastery[s];
      if (!st) continue;
      const elapsed = nowMs - (lastSeen[s] ?? nowMs);
      if (isDueForReview(st, elapsed)) {
        const r = retrievability(st, elapsed);
        best = best === null ? r : Math.min(best, r);
      }
    }
    return best;
  }

  function pickReview(nowMs: number): Activity | null {
    let best: Activity | null = null;
    let bestScore = Infinity;
    for (const c of basePool) {
      const score = reviewScore(c, nowMs);
      if (score === null) continue;
      // Most-forgotten first; ties broken by id so selection is deterministic.
      if (score < bestScore || (score === bestScore && best !== null && c.id < best.id)) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  /** Curriculum pick with a no-repeat window (falls back to "not the last one"). */
  function pickNew(): Activity | null {
    const elo1 = (a: Activity) => expectedSuccess(elo, a.id);
    const recent = new Set(recentIds);
    const fresh = basePool.filter((c) => !recent.has(c.id));
    const item = selectNextItem(fresh, mastery, undefined, elo1, bypassLocks, rand);
    if (item) return item;
    const pool = lastId ? basePool.filter((c) => c.id !== lastId) : basePool;
    return selectNextItem(pool, mastery, undefined, elo1, bypassLocks, rand);
  }

  /** Kinds ordered least-recently-served first (random among never/equal). */
  function kindsByRotation(): ActivityType[] {
    const keyed = regionKinds.map((k) => ({ k, last: kindLastServed.get(k) ?? -1, jitter: rand() }));
    keyed.sort((a, b) => a.last - b.last || a.jitter - b.jitter);
    return keyed.map((x) => x.k);
  }

  /** Candidate tiers: the target, then easier, then (bounded) harder. */
  function tierSearchOrder(target: number, cap: number): number[] {
    const top = Math.max(0, Math.min(target, cap));
    const order: number[] = [];
    for (let t = top; t >= 0; t -= 1) order.push(t);
    for (let t = top + 1; t <= Math.min(cap, top + ENDLESS_TIER_CLIMB); t += 1) order.push(t);
    return order;
  }

  /** One endless item for the next kind in rotation, or null if none is playable. */
  function pickEndless(): Activity | null {
    const mastered = masteredSet(mastery);
    const offset = pacingOffset(levelProgress(finished));
    for (const kind of kindsByRotation()) {
      const ladder = ladders.get(kind) ?? initLadder(START_TIER[kind]);
      const cap = tierCap(kind, mastered);
      const avoid = new Set(recentSigs.get(kind) ?? []);
      for (const id of recentIds) avoid.add(id);
      for (const tier of tierSearchOrder(tierOf(ladder) + offset, cap)) {
        for (let d = 0; d < ENDLESS_DRAWS_PER_TIER; d += 1) {
          const item = generateEndless(kind, tier, { rand, avoid });
          if (item.id === lastId) continue;
          if (!inScope(item.skills)) continue;
          if (!bypassLocks && !item.skills.every((s) => isUnlocked(s, mastered))) continue;
          return item;
        }
      }
    }
    return null;
  }

  function pick(): Activity | null {
    const nowMs = now();
    const newItem = pickNew();
    const reviewItem = pickReview(nowMs);

    // Curriculum phase: inject a review when one is due and the interleave
    // cadence has come round; otherwise keep teaching new material.
    if (newItem) {
      if (reviewItem && sinceReview >= REVIEW_CADENCE) {
        sinceReview = 0;
        return reviewItem;
      }
      sinceReview += 1;
      return newItem;
    }

    // Endless phase (curriculum mastered): due reviews still interleave — and
    // open a returning learner's session — between generated levels.
    if (reviewItem && (sinceReview >= REVIEW_CADENCE || served === 0)) {
      sinceReview = 0;
      return reviewItem;
    }
    const endless = pickEndless();
    if (endless) {
      sinceReview += 1;
      return endless;
    }
    return reviewItem; // null only when nothing in scope is unlocked
  }

  function serve(): Activity | null {
    const item = pick();
    if (item) {
      const parsed = parseEndlessId(item.id);
      if (parsed) {
        kindLastServed.set(parsed.kind, served);
        const sigs = recentSigs.get(parsed.kind) ?? [];
        sigs.push(parsed.signature);
        while (sigs.length > ENDLESS_DEFAULTS.recentWindow) sigs.shift();
        recentSigs.set(parsed.kind, sigs);
      }
      served += 1;
    }
    return item;
  }

  let current = serve();

  return {
    current: () => current,
    mastery: () => mastery,
    owned: () => owned,
    ladders: () => ladders,
    close: () => database.close(),
    progress() {
      const parsed = current ? parseEndlessId(current.id) : null;
      return { ...levelProgress(finished), endless: parsed !== null, tier: parsed?.tier ?? null };
    },
    async submit(grade) {
      if (!current) return [];
      const answered = current;
      const nowMs = now();

      // Predicted success at serve time (mean over the item's skills) — logged so
      // the calibration pass can compare prediction vs. outcome.
      const preds = answered.skills.map((s) => predictSuccess(mastery[s] ?? initBkt()));
      const predicted = preds.reduce((a, b) => a + b, 0) / preds.length;

      for (const skill of answered.skills) {
        const next = updateBkt(mastery[skill] ?? initBkt(), grade.correct);
        mastery[skill] = next;
        lastSeen[skill] = nowMs;
        await putMastery(database, skill, next, nowMs);
      }

      // Fact items advance their DSR spaced-repetition slot. An endless fact that
      // coincides with a curriculum fact (e.g. 7+5) feeds that same slot.
      let factId: string | null = null;
      if (answered.type === "fact_recall") {
        factId = parseEndlessId(answered.id) ? canonicalFactId(answered) : answered.id;
      }
      if (factId !== null) {
        const prev = factStates.get(factId) ?? initFact(factId, nowMs);
        const updated = reviewFact(prev, grade.correct, nowMs);
        factStates.set(factId, updated);
        await putFact(database, updated);
      }

      // Append the raw attempt to the on-device trace (continuous-learning substrate).
      await putAttempt(database, {
        activityId: answered.id,
        skills: answered.skills,
        correct: grade.correct,
        predicted,
        ts: nowMs,
      });

      // Advance the online Elo model with this outcome (Birdbrain-style).
      elo = updateElo(elo, answered.id, grade.correct);

      // Advance the endless ladder for this kind (same rule the replay applies).
      const kind = endlessKindOf(answered.id);
      if (kind !== null) {
        const prev = ladders.get(kind) ?? initLadder(START_TIER[kind]);
        ladders.set(kind, updateLadder(prev, grade.correct, tierCap(kind, masteredSet(mastery))));
      }

      finished += 1;
      lastId = answered.id;
      recentIds.push(answered.id);
      while (recentIds.length > RECENT_ITEM_WINDOW) recentIds.shift();

      // Award any Mathlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, nowMs);
        }
      }

      current = serve();
      return fresh;
    },
  };
}
