import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { SkillId } from "../core/types";
import type { BktState } from "../mastery/bkt";
import type { FactState } from "../mastery/facts";

export interface MathlingsDB extends DBSchema {
  mastery: { key: SkillId; value: { skill: SkillId } & BktState };
  facts: { key: string; value: FactState };
  settings: { key: string; value: unknown };
  collection: { key: string; value: { id: string; unlockedAt: number } };
}

const DB_NAME = "mathlings";
const DB_VERSION = 1;

export function openMathlingsDB(): Promise<IDBPDatabase<MathlingsDB>> {
  return openDB<MathlingsDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore("mastery", { keyPath: "skill" });
      db.createObjectStore("facts", { keyPath: "factId" });
      db.createObjectStore("settings");
      db.createObjectStore("collection", { keyPath: "id" });
    },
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
