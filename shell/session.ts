import type { IDBPDatabase } from "idb";
import type { Activity, SkillId } from "../core/types";
import { CONTENT } from "../content/index";
import { initBkt, updateBkt } from "../mastery/bkt";
import { selectNextItem, predictSuccess, type MasteryState } from "../mastery/select";
import { retrievability, isDueForReview } from "../mastery/retention";
import { initFact, reviewFact, factRetrievability, type FactState } from "../mastery/facts";
import { fromAttempts, updateElo, expectedSuccess, type EloModel } from "../mastery/calibration";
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
  /** Close the IndexedDB connection (call on unmount / before deleteDB in tests). */
  close(): void;
}

/**
 * The continuous-learning loop. Hydrate mastery + spaced-review state from local
 * storage, then on each `pick` interleave two streams:
 *   - NEW learning: a DAG-fringe item at the [0.75,0.85] success band (selectNextItem).
 *   - REVIEW: a once-mastered skill whose retention has decayed below the review
 *     bar, or a fact whose spaced-repetition slot is due.
 * The loop only returns `null` when there is genuinely nothing left to learn AND
 * nothing due to review — so a learner who has "finished" a region keeps getting
 * spaced review instead of dead-ending. An optional `regionId` scopes the pool to
 * one world-map cluster; an injectable `now` clock makes the time-based review
 * logic deterministic in tests.
 */
export async function createSession(
  db?: IDBPDatabase<MathlingsDB>,
  regionId?: string,
  now: () => number = () => Date.now(),
  bypassLocks?: boolean,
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

  // Online difficulty/ability model, reconstructed from the attempts trace (the
  // trace is the single source of truth; no separate persistence). Updated live
  // on each submit so selection uses observed item difficulty within a session.
  let elo: EloModel = fromAttempts(await getAllAttempts(database));

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));

  // Region scope: restrict the pool to activities touching the region's skills.
  // No region (or an unknown id) → the full content pool.
  const regionSkills = regionId
    ? new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? [])
    : null;
  const basePool =
    regionSkills && regionSkills.size > 0
      ? CONTENT.filter((c) => c.skills.some((s) => regionSkills.has(s)))
      : CONTENT;

  let lastId: string | null = null;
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

  function pick(): Activity | null {
    const nowMs = now();
    const pool = lastId ? basePool.filter((c) => c.id !== lastId) : basePool;
    const newItem = selectNextItem(
      pool,
      mastery,
      undefined,
      (a) => expectedSuccess(elo, a.id),
      bypassLocks,
    );
    const reviewItem = pickReview(nowMs);

    // Inject a review when one is due and either new learning is exhausted or the
    // interleave cadence has come round; otherwise keep teaching new material.
    if (reviewItem && (newItem === null || sinceReview >= REVIEW_CADENCE)) {
      sinceReview = 0;
      return reviewItem;
    }
    if (newItem) {
      sinceReview += 1;
      return newItem;
    }
    return reviewItem; // null only when nothing is learnable AND nothing is due
  }

  let current = pick();

  return {
    current: () => current,
    mastery: () => mastery,
    owned: () => owned,
    close: () => database.close(),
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

      // Fact_recall items also advance their DSR spaced-repetition slot.
      if (answered.type === "fact_recall") {
        const prev = factStates.get(answered.id) ?? initFact(answered.id, nowMs);
        const updated = reviewFact(prev, grade.correct, nowMs);
        factStates.set(answered.id, updated);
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

      lastId = answered.id;

      // Award any Mathlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, nowMs);
        }
      }

      current = pick();
      return fresh;
    },
  };
}
