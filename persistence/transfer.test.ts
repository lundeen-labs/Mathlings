import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openMathlingsDB, putMastery, putFact, getMastery, getAllFacts, putSetting, getSetting } from "./db";
import { exportSnapshot, importSnapshot } from "./transfer";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/transfer", () => {
  it("exports then restores state into a fresh database", async () => {
    const db1 = await openMathlingsDB();
    await putMastery(db1, "fluency.make_ten", { pKnown: 0.6 });
    await putFact(db1, { factId: "fact:7+6", repetitions: 2, intervalDays: 6, ease: 2.6, dueAt: 123 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);

    expect(await getMastery(db2, "fluency.make_ten")).toEqual({ skill: "fluency.make_ten", pKnown: 0.6 });
    db2.close();
  });

  it("rejects an unsupported snapshot version", async () => {
    const db = await openMathlingsDB();
    await expect(importSnapshot(db, { version: 2 } as never)).rejects.toThrow(/version/);
    db.close();
  });

  it("rejects a malformed version:1 snapshot and leaves stores unchanged", async () => {
    const db = await openMathlingsDB();
    // seed pre-existing state that must survive a rejected import
    await putMastery(db, "number.count", { pKnown: 0.3 });
    await putFact(db, { factId: "fact:2+2", repetitions: 1, intervalDays: 1, ease: 2.5, dueAt: 10 });

    const malformed = {
      version: 1,
      mastery: [{ skill: "fluency.make_ten", pKnown: "not-a-number" }],
      facts: [],
      collection: [],
    };

    await expect(importSnapshot(db, malformed as never)).rejects.toThrow();

    // no partial write: original state intact, malformed row absent
    expect(await getMastery(db, "number.count")).toEqual({ skill: "number.count", pKnown: 0.3 });
    expect(await getMastery(db, "fluency.make_ten")).toBeUndefined();
    const facts = await getAllFacts(db);
    expect(facts).toHaveLength(1);
    expect(facts[0].factId).toBe("fact:2+2");
    db.close();
  });

  it("round-trips settings through export and restore", async () => {
    const db1 = await openMathlingsDB();
    await putSetting(db1, "calmMode", true);
    await putSetting(db1, "narrationSpeed", 0.75);
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);

    expect(await getSetting(db2, "calmMode")).toBe(true);
    expect(await getSetting(db2, "narrationSpeed")).toBe(0.75);
    db2.close();
  });

  it("imports an older snapshot that omits settings", async () => {
    const db = await openMathlingsDB();
    const legacy = { version: 1, mastery: [], facts: [], collection: [] };
    await importSnapshot(db, legacy as never);
    expect(await getSetting(db, "calmMode")).toBeUndefined();
    db.close();
  });

  it("rejects a snapshot with a missing required field", async () => {
    const db = await openMathlingsDB();
    const missingField = {
      version: 1,
      mastery: [{ skill: "number.count" }], // pKnown missing
      facts: [],
      collection: [],
    };
    await expect(importSnapshot(db, missingField as never)).rejects.toThrow();
    db.close();
  });
});
