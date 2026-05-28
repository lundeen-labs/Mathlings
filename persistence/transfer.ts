import type { IDBPDatabase } from "idb";
import type { MathlingsDB } from "./db";

export interface Snapshot {
  version: 1;
  mastery: MathlingsDB["mastery"]["value"][];
  facts: MathlingsDB["facts"]["value"][];
  collection: MathlingsDB["collection"]["value"][];
}

export async function exportSnapshot(db: IDBPDatabase<MathlingsDB>): Promise<Snapshot> {
  return {
    version: 1,
    mastery: await db.getAll("mastery"),
    facts: await db.getAll("facts"),
    collection: await db.getAll("collection"),
  };
}

export async function importSnapshot(db: IDBPDatabase<MathlingsDB>, snap: Snapshot): Promise<void> {
  if (snap.version !== 1) throw new Error(`Unsupported snapshot version: ${(snap as { version: number }).version}`);
  const tx = db.transaction(["mastery", "facts", "collection"], "readwrite");
  await Promise.all([
    ...snap.mastery.map((m) => tx.objectStore("mastery").put(m)),
    ...snap.facts.map((f) => tx.objectStore("facts").put(f)),
    ...snap.collection.map((c) => tx.objectStore("collection").put(c)),
    tx.done,
  ]);
}
