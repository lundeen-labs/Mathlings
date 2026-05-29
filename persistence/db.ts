import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from "idb";
import type { SkillId } from "../core/types";
import type { BktState } from "../mastery/bkt";
import type { FactState } from "../mastery/facts";

export interface MathlingsDB extends DBSchema {
  mastery: { key: SkillId; value: { skill: SkillId } & BktState };
  facts: { key: string; value: FactState; indexes: { byDue: number } };
  settings: { key: string; value: unknown };
  collection: { key: string; value: { id: string; unlockedAt: number } };
}

const DB_NAME = "mathlings";
const DB_VERSION = 1;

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
  _tx: IDBPTransaction<MathlingsDB, ArrayLike<"mastery" | "facts" | "settings" | "collection">, "versionchange">,
): void {
  if (oldVersion < 1) {
    db.createObjectStore("mastery", { keyPath: "skill" });
    const facts = db.createObjectStore("facts", { keyPath: "factId" });
    facts.createIndex("byDue", "dueAt");
    db.createObjectStore("settings");
    db.createObjectStore("collection", { keyPath: "id" });
  }
}

export function openMathlingsDB(): Promise<IDBPDatabase<MathlingsDB>> {
  return openDB<MathlingsDB>(DB_NAME, DB_VERSION, {
    upgrade: upgradeMathlingsDB,
  });
}

export async function putMastery(db: IDBPDatabase<MathlingsDB>, skill: SkillId, state: BktState): Promise<void> {
  await db.put("mastery", { skill, ...state });
}

export function getMastery(db: IDBPDatabase<MathlingsDB>, skill: SkillId) {
  return db.get("mastery", skill);
}

export async function putFact(db: IDBPDatabase<MathlingsDB>, fact: FactState): Promise<void> {
  await db.put("facts", fact);
}

export function getAllFacts(db: IDBPDatabase<MathlingsDB>): Promise<FactState[]> {
  return db.getAll("facts");
}

export async function putSetting(db: IDBPDatabase<MathlingsDB>, key: string, value: unknown): Promise<void> {
  await db.put("settings", value, key);
}

export function getSetting(db: IDBPDatabase<MathlingsDB>, key: string) {
  return db.get("settings", key);
}

export async function putCollected(
  db: IDBPDatabase<MathlingsDB>,
  id: string,
  unlockedAt: number,
): Promise<void> {
  await db.put("collection", { id, unlockedAt });
}

export function getCollection(db: IDBPDatabase<MathlingsDB>) {
  return db.getAll("collection");
}
