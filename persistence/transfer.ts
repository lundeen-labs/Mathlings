import { z } from "zod";
import type { IDBPDatabase } from "idb";
import type { FactState } from "../mastery/facts";
import { DSR_DEFAULTS } from "../core/constants";
import type { MathlingsDB } from "./db";

/**
 * Versioned local backup. v2 adds the continuous-learning state: the `attempts`
 * response log, `lastSeenAt` on mastery rows, and the DSR fact-scheduler shape.
 * v1 snapshots (pre-continuous-learning, SM-2 facts, no attempts) still import —
 * their facts are migrated to the DSR model and the missing arrays default empty.
 */
export interface Snapshot {
  version: 2;
  mastery: MathlingsDB["mastery"]["value"][];
  facts: MathlingsDB["facts"]["value"][];
  collection: MathlingsDB["collection"]["value"][];
  attempts: MathlingsDB["attempts"]["value"][];
  /** Keyless `settings` store, captured as key/value pairs. Optional so
   * snapshots written before settings export still validate and import. */
  settings?: { key: string; value: unknown }[];
}

const masteryRowSchema = z.object({
  skill: z.string(),
  pKnown: z.number(),
  lastSeenAt: z.number().optional(),
});

// v2 facts: the DSR (Difficulty/Stability/Retrievability) scheduler shape.
const dsrFactSchema = z.object({
  factId: z.string(),
  stability: z.number(),
  difficulty: z.number(),
  lastReviewedAt: z.number(),
  dueAt: z.number(),
  reps: z.number(),
});

// v1 facts: the retired SM-2 scheduler shape (migrated on import).
const sm2FactSchema = z.object({
  factId: z.string(),
  repetitions: z.number(),
  intervalDays: z.number(),
  ease: z.number(),
  dueAt: z.number(),
});

const attemptSchema = z.object({
  activityId: z.string(),
  skills: z.array(z.string()),
  correct: z.boolean(),
  predicted: z.number(),
  ts: z.number(),
});

const collectionRowSchema = z.object({
  id: z.string(),
  unlockedAt: z.number(),
});

const settingRowSchema = z.object({
  key: z.string(),
  value: z.unknown(),
});

const v1SnapshotSchema = z.object({
  version: z.literal(1),
  mastery: z.array(masteryRowSchema),
  facts: z.array(sm2FactSchema),
  collection: z.array(collectionRowSchema),
  settings: z.array(settingRowSchema).optional(),
});

const v2SnapshotSchema = z.object({
  version: z.literal(2),
  mastery: z.array(masteryRowSchema),
  facts: z.array(dsrFactSchema),
  collection: z.array(collectionRowSchema),
  attempts: z.array(attemptSchema).optional(),
  settings: z.array(settingRowSchema).optional(),
});

const snapshotSchema = z.discriminatedUnion("version", [v1SnapshotSchema, v2SnapshotSchema]);

/** Migrate a retired SM-2 fact row to the DSR model. Interval becomes the initial
 *  stability (clamped to the floor); difficulty resets to the baseline. */
function sm2ToDsr(f: z.infer<typeof sm2FactSchema>): FactState {
  return {
    factId: f.factId,
    stability: Math.max(DSR_DEFAULTS.minStability, f.intervalDays || DSR_DEFAULTS.initStability),
    difficulty: DSR_DEFAULTS.defaultDifficulty,
    lastReviewedAt: 0,
    dueAt: f.dueAt,
    reps: f.repetitions,
  };
}

export async function exportSnapshot(db: IDBPDatabase<MathlingsDB>): Promise<Snapshot> {
  // `settings` is keyless: zip its keys and values back into pairs.
  const settingsKeys = await db.getAllKeys("settings");
  const settingsValues = await db.getAll("settings");
  const settings = settingsKeys.map((key, i) => ({ key: String(key), value: settingsValues[i] }));
  return {
    version: 2,
    mastery: await db.getAll("mastery"),
    facts: await db.getAll("facts"),
    collection: await db.getAll("collection"),
    attempts: await db.getAll("attempts"),
    settings,
  };
}

export async function importSnapshot(db: IDBPDatabase<MathlingsDB>, raw: unknown): Promise<void> {
  // Validate shape BEFORE opening any transaction — a malformed snapshot must
  // never produce a partial write. Throws ZodError on the first invalid field
  // (or an unsupported version, which fails the discriminated union).
  const snap = snapshotSchema.parse(raw);

  // Normalize both versions to the current store shapes.
  const facts: FactState[] =
    snap.version === 1 ? snap.facts.map(sm2ToDsr) : snap.facts;
  const attempts = snap.version === 2 ? (snap.attempts ?? []) : [];

  const tx = db.transaction(["mastery", "facts", "collection", "settings", "attempts"], "readwrite");
  const masteryStore = tx.objectStore("mastery");
  const factsStore = tx.objectStore("facts");
  const collectionStore = tx.objectStore("collection");
  const settingsStore = tx.objectStore("settings");
  const attemptsStore = tx.objectStore("attempts");

  // True REPLACE: clear each store, then write the snapshot rows.
  await Promise.all([
    masteryStore.clear(),
    factsStore.clear(),
    collectionStore.clear(),
    settingsStore.clear(),
    attemptsStore.clear(),
  ]);
  await Promise.all([
    ...snap.mastery.map((m) => masteryStore.put(m)),
    ...facts.map((f) => factsStore.put(f)),
    ...snap.collection.map((c) => collectionStore.put(c)),
    // settings is keyless: explicit out-of-line key. Omitted in older snapshots.
    ...(snap.settings ?? []).map((s) => settingsStore.put(s.value, s.key)),
    // attempts is keyless auto-increment: re-add to assign fresh keys.
    ...attempts.map((a) => attemptsStore.put(a)),
  ]);
  await tx.done;
}
