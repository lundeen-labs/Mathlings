import { z } from "zod";
import type { IDBPDatabase } from "idb";
import type { MathlingsDB } from "./db";

export interface Snapshot {
  version: 1;
  mastery: MathlingsDB["mastery"]["value"][];
  facts: MathlingsDB["facts"]["value"][];
  collection: MathlingsDB["collection"]["value"][];
  /** Keyless `settings` store, captured as key/value pairs. Optional so
   * snapshots written before settings export still validate and import. */
  settings?: { key: string; value: unknown }[];
}

const masteryRowSchema = z.object({
  skill: z.string(),
  pKnown: z.number(),
});

const factRowSchema = z.object({
  factId: z.string(),
  repetitions: z.number(),
  intervalDays: z.number(),
  ease: z.number(),
  dueAt: z.number(),
});

const collectionRowSchema = z.object({
  id: z.string(),
  unlockedAt: z.number(),
});

const settingRowSchema = z.object({
  key: z.string(),
  value: z.unknown(),
});

const snapshotSchema = z.object({
  version: z.literal(1),
  mastery: z.array(masteryRowSchema),
  facts: z.array(factRowSchema),
  collection: z.array(collectionRowSchema),
  settings: z.array(settingRowSchema).optional(),
});

export async function exportSnapshot(db: IDBPDatabase<MathlingsDB>): Promise<Snapshot> {
  // `settings` is keyless: zip its keys and values back into pairs.
  const settingsKeys = await db.getAllKeys("settings");
  const settingsValues = await db.getAll("settings");
  const settings = settingsKeys.map((key, i) => ({ key: String(key), value: settingsValues[i] }));
  return {
    version: 1,
    mastery: await db.getAll("mastery"),
    facts: await db.getAll("facts"),
    collection: await db.getAll("collection"),
    settings,
  };
}

export async function importSnapshot(db: IDBPDatabase<MathlingsDB>, raw: unknown): Promise<void> {
  // Validate shape BEFORE opening any transaction — a malformed snapshot must
  // never produce a partial write. Throws ZodError on the first invalid field.
  const snap = snapshotSchema.parse(raw);

  const tx = db.transaction(["mastery", "facts", "collection", "settings"], "readwrite");
  const masteryStore = tx.objectStore("mastery");
  const factsStore = tx.objectStore("facts");
  const collectionStore = tx.objectStore("collection");
  const settingsStore = tx.objectStore("settings");

  // True REPLACE: clear each store, then write the snapshot rows.
  await Promise.all([
    masteryStore.clear(),
    factsStore.clear(),
    collectionStore.clear(),
    settingsStore.clear(),
  ]);
  await Promise.all([
    ...snap.mastery.map((m) => masteryStore.put(m)),
    ...snap.facts.map((f) => factsStore.put(f)),
    ...snap.collection.map((c) => collectionStore.put(c)),
    // settings is keyless: explicit out-of-line key. Omitted in older snapshots.
    ...(snap.settings ?? []).map((s) => settingsStore.put(s.value, s.key)),
  ]);
  await tx.done;
}
