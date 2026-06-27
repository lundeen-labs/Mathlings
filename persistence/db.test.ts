import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { openDB, deleteDB, type IDBPDatabase } from "idb";
import {
  openMathlingsDB,
  upgradeMathlingsDB,
  putMastery,
  getMastery,
  putFact,
  getAllFacts,
  putSetting,
  getSetting,
  putCollected,
  getCollection,
  putAttempt,
  getAllAttempts,
  getAttemptsBySkill,
  type MathlingsDB,
} from "./db";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/db", () => {
  it("round-trips a mastery record", async () => {
    const db = await openMathlingsDB();
    await putMastery(db, "fluency.make_ten", { pKnown: 0.42 });
    const got = await getMastery(db, "fluency.make_ten");
    expect(got).toEqual({ skill: "fluency.make_ten", pKnown: 0.42 });
    db.close();
  });

  it("stores and lists facts", async () => {
    const db = await openMathlingsDB();
    await putFact(db, { factId: "fact:7+6", stability: 1, difficulty: 5, lastReviewedAt: 0, dueAt: 0, reps: 1 });
    const all = await getAllFacts(db);
    expect(all).toHaveLength(1);
    expect(all[0].factId).toBe("fact:7+6");
    db.close();
  });

  it("stores settings under an explicit key", async () => {
    const db = await openMathlingsDB();
    await putSetting(db, "calmMode", true);
    expect(await getSetting(db, "calmMode")).toBe(true);
    db.close();
  });

  it("collects Mathlings and lists them", async () => {
    const db = await openMathlingsDB();
    await putCollected(db, "tally", 1000);
    await putCollected(db, "sumo", 2000);
    // Re-collecting the same id is idempotent (keyPath id), not a duplicate.
    await putCollected(db, "tally", 3000);
    const all = await getCollection(db);
    expect(all).toHaveLength(2);
    expect(all.map((c) => c.id).sort()).toEqual(["sumo", "tally"]);
    expect(all.find((c) => c.id === "tally")?.unlockedAt).toBe(3000);
    db.close();
  });

  it("appends attempts and queries them by skill (multiEntry index)", async () => {
    const db = await openMathlingsDB();
    await putAttempt(db, {
      activityId: "ten_frame_build:7",
      skills: ["number_sense.cardinality"],
      correct: true,
      predicted: 0.8,
      ts: 1000,
    });
    await putAttempt(db, {
      activityId: "fact:7+6",
      skills: ["fluency.add_within_20"],
      correct: false,
      predicted: 0.5,
      ts: 2000,
    });
    // Append-only: same activity again is a distinct row (auto-increment key).
    await putAttempt(db, {
      activityId: "fact:7+6",
      skills: ["fluency.add_within_20"],
      correct: true,
      predicted: 0.6,
      ts: 3000,
    });

    expect(await getAllAttempts(db)).toHaveLength(3);
    const addAttempts = await getAttemptsBySkill(db, "fluency.add_within_20");
    expect(addAttempts).toHaveLength(2);
    expect(addAttempts.map((a) => a.correct)).toEqual([false, true]);
    expect(await getAttemptsBySkill(db, "number_sense.cardinality")).toHaveLength(1);
    db.close();
  });

  it("opens at a higher version without ConstraintError and preserves data", async () => {
    const db1 = await openMathlingsDB();
    await putMastery(db1, "number.count", { pKnown: 0.5 });
    await putFact(db1, { factId: "fact:1+1", stability: 15, difficulty: 4, lastReviewedAt: 0, dueAt: 99, reps: 3 });
    db1.close();

    // Re-open at a higher version via the same upgrade ladder. The
    // createObjectStore calls must be guarded so they do not re-run and throw
    // a ConstraintError ("object store already exists").
    const db2: IDBPDatabase<MathlingsDB> = await openDB<MathlingsDB>("mathlings", 2, {
      upgrade: upgradeMathlingsDB,
    });

    expect(await getMastery(db2, "number.count")).toEqual({ skill: "number.count", pKnown: 0.5 });
    const facts = await getAllFacts(db2);
    expect(facts).toHaveLength(1);
    expect(facts[0].factId).toBe("fact:1+1");
    db2.close();
  });
});
