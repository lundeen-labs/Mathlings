import type { IDBPDatabase } from "idb";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { initBkt, updateBkt } from "../mastery/bkt";
import { selectNextItem, type MasteryState } from "../mastery/select";
import { openMathlingsDB, putMastery, putCollected, type MathlingsDB } from "../persistence/db";
import { REGIONS, newlyEarned, type Mathling } from "../rewards/index";

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /**
   * Record the outcome of the current activity: update BKT, persist, advance.
   * Returns any Mathlings newly earned by this answer (a skill crossing the
   * mastery threshold) so the shell can celebrate + they are persisted here.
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
 * The learning loop: hydrate mastery + collection from local storage, pick a
 * DAG-aware item, and on each answer update BKT + persist + award + advance. The
 * just-served item is excluded from the next pick so the learner never sees the
 * identical item twice in a row (selection itself stays pure — the anti-repeat
 * lives here). An optional `regionId` scopes the pool to one world-map cluster.
 */
export async function createSession(
  db?: IDBPDatabase<MathlingsDB>,
  regionId?: string,
): Promise<Session> {
  const database = db ?? (await openMathlingsDB());

  const rows = await database.getAll("mastery");
  const mastery: MasteryState = {};
  for (const row of rows) mastery[row.skill] = { pKnown: row.pKnown };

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

  function pick(): Activity | null {
    const pool = lastId ? basePool.filter((c) => c.id !== lastId) : basePool;
    return selectNextItem(pool, mastery);
  }

  let current = pick();

  return {
    current: () => current,
    mastery: () => mastery,
    owned: () => owned,
    close: () => database.close(),
    async submit(grade) {
      if (!current) return [];
      for (const skill of current.skills) {
        const next = updateBkt(mastery[skill] ?? initBkt(), grade.correct);
        mastery[skill] = next;
        await putMastery(database, skill, next);
      }
      lastId = current.id;

      // Award any Mathlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        const now = Date.now();
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, now);
        }
      }

      current = pick();
      return fresh;
    },
  };
}
