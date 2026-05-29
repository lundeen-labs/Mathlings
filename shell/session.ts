import type { IDBPDatabase } from "idb";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { initBkt, updateBkt } from "../mastery/bkt";
import { selectNextItem, type MasteryState } from "../mastery/select";
import { openMathlingsDB, putMastery, type MathlingsDB } from "../persistence/db";

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /** Record the outcome of the current activity: update BKT, persist, advance. */
  submit(grade: { correct: boolean }): Promise<void>;
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /** Close the IndexedDB connection (call on unmount / before deleteDB in tests). */
  close(): void;
}

/**
 * The learning loop: hydrate mastery from local storage, pick a DAG-aware item,
 * and on each answer update BKT + persist + advance. The just-served item is
 * excluded from the next pick so the learner never sees the identical item twice
 * in a row (selection itself stays pure — the anti-repeat lives here).
 */
export async function createSession(db?: IDBPDatabase<MathlingsDB>): Promise<Session> {
  const database = db ?? (await openMathlingsDB());
  const rows = await database.getAll("mastery");
  const mastery: MasteryState = {};
  for (const row of rows) mastery[row.skill] = { pKnown: row.pKnown };

  let lastId: string | null = null;

  function pick(): Activity | null {
    const pool = lastId ? CONTENT.filter((c) => c.id !== lastId) : CONTENT;
    return selectNextItem(pool, mastery);
  }

  let current = pick();

  return {
    current: () => current,
    mastery: () => mastery,
    close: () => database.close(),
    async submit(grade) {
      if (!current) return;
      for (const skill of current.skills) {
        const next = updateBkt(mastery[skill] ?? initBkt(), grade.correct);
        mastery[skill] = next;
        await putMastery(database, skill, next);
      }
      lastId = current.id;
      current = pick();
    },
  };
}
