import type { IDBPDatabase } from "idb";
import type { Activity, Attempt, SkillId } from "../core/types";
import { CONTENT } from "../content/index";
import { generateEndlessActivity } from "../content/endless";
import { BKT_DEFAULTS, RECENT_ITEM_WINDOW } from "../core/constants";
import { type BktParams, initBkt, isMastered, updateBkt } from "../mastery/bkt";
import { gatedPKnown, rangeShown, recordSolved, rungCost, skillLadders, solvedFromAttempts } from "../mastery/evidence";
import { computeLadderState, isEndlessId, type LadderState } from "../mastery/ladder";
import { evidenceFor } from "../mastery/strategy"; // strategy skills learn only from efficient routes
import { selectNextItem, predictSuccess, masteredSet, type MasteryState } from "../mastery/select";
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
  getOwnedRewards,
  putOwnedReward,
  type MathlingsDB,
} from "../persistence/db";
import { REGIONS, newlyEarned, type Mathling } from "../rewards/index";
import { earnedItems } from "../rewards/earn"; // the reward catalogue's deterministic earning rules

/** Serve a spaced review roughly every Nth new-learning item while reviews are
 *  due, so practice interleaves old and new (the spacing/interleaving that makes
 *  review effective) instead of front-loading or starving either. */
const REVIEW_CADENCE = 4;

/** Items not served again until this many others have come between. */
const RECENT_WINDOW = RECENT_ITEM_WINDOW;

/**
 * BKT's guess rate per kind of item: a three-way compare is a 1-in-3 guess, while a number pad or
 * a board the child builds has a large answer space, so a lucky right answer is rare.
 */
export function bktParamsFor(type: Activity["type"]): BktParams {
  if (type === "compare_quantity") return { ...BKT_DEFAULTS, pGuess: 1 / 3 };
  return { ...BKT_DEFAULTS, pGuess: 0.1 };
}

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /**
   * Record the outcome of the current activity: update BKT + the spaced-review
   * schedule, log the attempt, persist, award, advance. Returns any Mathlings
   * newly earned by this answer (a skill crossing the mastery threshold).
   */
  submit(grade: { correct: boolean; strategy?: string }): Promise<Mathling[]>; // `strategy`: the tag a board derived (mastery/strategy.ts)
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /** Current endless adaptive level state when playing endless procedural levels, else null. */
  ladder(): LadderState | null;
  /** Whether answering the current activity right on the first try would master one of its skills. */
  wouldMaster(correct: boolean): boolean;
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
 * When nothing is learnable or due, it serves stretch practice from the region's
 * mastered skills, so a learner who has "finished" a region keeps playing instead
 * of dead-ending; it returns `null` only for a region with no playable items. An optional `regionId` scopes the pool to
 * one world-map cluster; an injectable `now` clock makes the time-based review
 * logic deterministic in tests.
 */
export async function createSession(
  db?: IDBPDatabase<MathlingsDB>,
  regionId?: string,
  now: () => number = () => Date.now(),
  bypassLocks?: boolean,
  rand: () => number = Math.random,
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
  const attempts = await getAllAttempts(database);
  let elo: EloModel = fromAttempts(attempts);
  // Which items of each skill were answered right on the first try (the range behind mastery).
  const solved = solvedFromAttempts(attempts);

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));
  const ownedRewards = new Set<string>((await getOwnedRewards(database)).map((r) => r.id)); // every reward already owned (stickers, characters, backgrounds, themes)

  // Region scope: restrict the pool to activities touching the region's skills.
  // No region (or an unknown id) → the full content pool.
  const regionSkills = regionId
    ? new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? [])
    : null;
  const basePool =
    regionSkills && regionSkills.size > 0
      ? CONTENT.filter((c) => c.skills.some((s) => regionSkills.has(s)))
      : CONTENT;

  const ladders = skillLadders(CONTENT);
  const recent: string[] = [];
  let sinceReview = 0;

  /** BKT's update for one skill, held under the threshold until its range is shown. */
  function nextState(skill: SkillId, item: Activity, correct: boolean, solvedNow: typeof solved) {
    const before = mastery[skill] ?? initBkt();
    const after = updateBkt(before, correct, bktParamsFor(item.type));
    return { pKnown: gatedPKnown(before.pKnown, after.pKnown, rangeShown(skill, solvedNow, ladders)) };
  }

  /** The solved sets as they would be after `item` is answered (right or not). */
  function solvedAfter(item: Activity, correct: boolean): typeof solved {
    if (!correct) return solved;
    const copy: typeof solved = new Map([...solved].map(([k, v]) => [k, new Set(v)]));
    recordSolved(copy, item.id, item.skills);
    return copy;
  }

  /** Staleness of a candidate as a review item (lower = more urgent), or null if
   *  it is not review-eligible right now. Facts are due by their DSR schedule;
   *  non-fact items are due when a mastered skill they exercise has decayed. */
  function reviewScore(c: Activity, nowMs: number): number | null {
    if (recent.includes(c.id)) return null;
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

  /**
   * Practice past mastery, so a finished region never dead-ends: when scoped to a region whose
   * static curriculum is finished, generate endless adaptive levels across all regional kinds.
   */
  function pickStretch(): Activity | null {
    const mastered = masteredSet(mastery);
    const regionMastered =
      regionSkills && regionSkills.size > 0
        ? [...regionSkills].every((s) => mastered.has(s))
        : false;
    if (regionId && regionSkills && regionSkills.size > 0 && (regionMastered || bypassLocks)) {
      const state = computeLadderState(regionId, [...regionSkills], attempts, mastery);
      const endless = generateEndlessActivity(state, elo, rand);
      if (endless !== null) return endless;
    }
    const open = basePool.filter((c) => !recent.includes(c.id) && c.skills.every((s) => mastered.has(s)));
    return open.find((c) => !c.skills.every((s) => solved.get(s)?.has(c.id))) ?? open[0] ?? null;
  }

  function pick(): Activity | null {
    const nowMs = now();
    const pool = basePool.filter((c) => !recent.includes(c.id));
    const newItem = selectNextItem(
      pool,
      mastery,
      undefined,
      (a) => expectedSuccess(elo, a.id),
      bypassLocks,
      (a) => rungCost(a, solved, ladders),
      rand,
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
    // Nothing learnable or due: keep practising the region's mastered skills.
    return reviewItem ?? pickStretch();
  }

  let current = pick();

  return {
    current: () => current,
    mastery: () => mastery,
    ladder: () =>
      current && isEndlessId(current.id) && regionId && regionSkills && regionSkills.size > 0
        ? computeLadderState(regionId, [...regionSkills], attempts, mastery)
        : null,
    owned: () => owned,
    close: () => database.close(),
    wouldMaster(correct) {
      if (!current || !correct) return false;
      const item = current;
      const after = solvedAfter(item, true);
      return item.skills.some((s) => !isMastered(mastery[s] ?? initBkt()) && isMastered(nextState(s, item, true, after)));
    },
    async submit(grade) {
      if (!current) return [];
      const answered = current;
      const nowMs = now();

      // Predicted success at serve time (mean over the item's skills) — logged so
      // the calibration pass can compare prediction vs. outcome.
      const preds = answered.skills.map((s) => predictSuccess(mastery[s] ?? initBkt()));
      const predicted = preds.reduce((a, b) => a + b, 0) / preds.length;

      const solvedNow = solvedAfter(answered, grade.correct);
      // Each skill's evidence: correctness, except that a strategy skill gains a right answer only by its efficient route.
      for (const ev of evidenceFor(answered.skills, grade.correct, grade.strategy)) {
        lastSeen[ev.skill] = nowMs; // practised now, whatever the evidence
        if ("skip" in ev) continue; // right by an inefficient route: no evidence for this strategy skill
        const next = nextState(ev.skill, answered, ev.correct, solvedNow); // BKT's update, held under the bar until range is shown
        mastery[ev.skill] = next; // the live state
        await putMastery(database, ev.skill, next, nowMs); // and on the device
      }

      // Fact_recall items also advance their DSR spaced-repetition slot.
      if (answered.type === "fact_recall") {
        const prev = factStates.get(answered.id) ?? initFact(answered.id, nowMs);
        const updated = reviewFact(prev, grade.correct, nowMs);
        factStates.set(answered.id, updated);
        await putFact(database, updated);
      }

      // Append the raw attempt to the on-device trace (continuous-learning substrate).
      const entry: Attempt = {
        activityId: answered.id,
        skills: answered.skills,
        correct: grade.correct,
        predicted,
        ts: nowMs,
        ...(grade.strategy !== undefined ? { strategy: grade.strategy } : {}), // the strategy tag, only when the board derived one
      };
      attempts.push(entry);
      await putAttempt(database, entry);

      // Advance the online Elo model with this outcome (Birdbrain-style).
      elo = updateElo(elo, answered.id, grade.correct);

      if (grade.correct) recordSolved(solved, answered.id, answered.skills);
      recent.push(answered.id);
      if (recent.length > RECENT_WINDOW) recent.shift();

      // Award any Mathlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, nowMs);
        }
      }
      // Save every reward this answer earned (stickers, backgrounds, themes, and the Mathlings as characters).
      for (const item of earnedItems(mastery, ownedRewards)) { // only rewards not owned yet, in catalogue order
        ownedRewards.add(item.id); // owned from now on, so it is never earned twice
        await putOwnedReward(database, { id: item.id, kind: item.kind, earnedAt: nowMs }); // kept on this device
      }

      current = pick();
      return fresh;
    },
  };
}
