import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from "idb";
import type { SkillId, Attempt } from "../core/types";
import type { BktState } from "../mastery/bkt";
import type { FactState } from "../mastery/facts";

/** A persisted mastery row: the BKT state plus when the skill was last practised
 *  (drives time-decay of retention). `lastSeenAt` is optional for back-compat
 *  with rows written before the continuous-learning engine existed. */
export type MasteryRow = { skill: SkillId } & BktState & { lastSeenAt?: number };

export interface MathlingsDB extends DBSchema {
  mastery: { key: SkillId; value: MasteryRow };
  facts: { key: string; value: FactState; indexes: { byDue: number } };
  settings: { key: string; value: unknown };
  collection: { key: string; value: { id: string; unlockedAt: number } };
  /** Append-only response log (auto-increment key). The trace the engine learns
   *  from — see core/types.ts `Attempt`. */
  attempts: { key: number; value: Attempt; indexes: { byTs: number; bySkill: SkillId } };
}

type StoreName = "mastery" | "facts" | "settings" | "collection" | "attempts";

const DB_NAME = "mathlings";
const DB_VERSION = 2;

/**
 * Migration ladder. Each schema version gets its own `if (oldVersion < N)`
 * block so re-opening at a higher DB version never re-runs an earlier block's
 * `createObjectStore` (which would throw ConstraintError). New stores/indexes
 * are appended as new guarded blocks as the schema evolves.
 */
export function upgradeMathlingsDB(
  db: IDBPDatabase<MathlingsDB>,
  oldVersion: number,
  _newVersion: number | null,
  _tx: IDBPTransaction<MathlingsDB, ArrayLike<StoreName>, "versionchange">,
): void {
  if (oldVersion < 1) {
    db.createObjectStore("mastery", { keyPath: "skill" });
    const facts = db.createObjectStore("facts", { keyPath: "factId" });
    facts.createIndex("byDue", "dueAt");
    db.createObjectStore("settings");
    db.createObjectStore("collection", { keyPath: "id" });
  }
  if (oldVersion < 2) {
    // Response log for the continuous-learning engine. Auto-increment key so
    // every answer is an immutable append; byTs orders the trace, bySkill
    // (multiEntry over the skills array) powers per-skill recalibration.
    // The `mastery` row gains an optional `lastSeenAt` field — that needs no
    // store migration (IndexedDB values are schemaless; new field defaults on read).
    const attempts = db.createObjectStore("attempts", { autoIncrement: true });
    attempts.createIndex("byTs", "ts");
    attempts.createIndex("bySkill", "skills", { multiEntry: true });
  }
}

export function openMathlingsDB(): Promise<IDBPDatabase<MathlingsDB>> {
  return openDB<MathlingsDB>(DB_NAME, DB_VERSION, {
    upgrade: upgradeMathlingsDB,
  });
}

export async function putMastery(
  db: IDBPDatabase<MathlingsDB>,
  skill: SkillId,
  state: BktState,
  lastSeenAt?: number,
): Promise<void> {
  const row: MasteryRow = { skill, ...state };
  if (lastSeenAt !== undefined) row.lastSeenAt = lastSeenAt;
  try {
    await db.put("mastery", row);
  } catch (err) {
    console.warn("Failed to putMastery in IndexedDB (operating in-memory):", err);
  }
}

export function getMastery(db: IDBPDatabase<MathlingsDB>, skill: SkillId) {
  try {
    return db.get("mastery", skill);
  } catch (err) {
    console.warn("Failed to getMastery from IndexedDB:", err);
    return undefined;
  }
}

export async function putFact(db: IDBPDatabase<MathlingsDB>, fact: FactState): Promise<void> {
  try {
    await db.put("facts", fact);
  } catch (err) {
    console.warn("Failed to putFact in IndexedDB (operating in-memory):", err);
  }
}

export function getAllFacts(db: IDBPDatabase<MathlingsDB>): Promise<FactState[]> {
  try {
    return db.getAll("facts");
  } catch (err) {
    console.warn("Failed to getAllFacts from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export async function putSetting(db: IDBPDatabase<MathlingsDB>, key: string, value: unknown): Promise<void> {
  try {
    await db.put("settings", value, key);
  } catch (err) {
    console.warn("Failed to putSetting in IndexedDB (operating in-memory):", err);
  }
}

export function getSetting(db: IDBPDatabase<MathlingsDB>, key: string) {
  try {
    return db.get("settings", key);
  } catch (err) {
    console.warn("Failed to getSetting from IndexedDB:", err);
    return undefined;
  }
}

export async function putCollected(
  db: IDBPDatabase<MathlingsDB>,
  id: string,
  unlockedAt: number,
): Promise<void> {
  try {
    await db.put("collection", { id, unlockedAt });
  } catch (err) {
    console.warn("Failed to putCollected in IndexedDB (operating in-memory):", err);
  }
}

export function getCollection(db: IDBPDatabase<MathlingsDB>) {
  try {
    return db.getAll("collection");
  } catch (err) {
    console.warn("Failed to getCollection from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export async function putAttempt(db: IDBPDatabase<MathlingsDB>, attempt: Attempt): Promise<void> {
  try {
    await db.add("attempts", attempt); // append-only — auto-increment key
  } catch (err) {
    console.warn("Failed to putAttempt in IndexedDB (operating in-memory):", err);
  }
}

export function getAllAttempts(db: IDBPDatabase<MathlingsDB>): Promise<Attempt[]> {
  try {
    return db.getAll("attempts");
  } catch (err) {
    console.warn("Failed to getAllAttempts from IndexedDB:", err);
    return Promise.resolve([]);
  }
}

export function getAttemptsBySkill(db: IDBPDatabase<MathlingsDB>, skill: SkillId): Promise<Attempt[]> {
  try {
    return db.getAllFromIndex("attempts", "bySkill", skill);
  } catch (err) {
    console.warn("Failed to getAttemptsBySkill from IndexedDB:", err);
    return Promise.resolve([]);
  }
}
