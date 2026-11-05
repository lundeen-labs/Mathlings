import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openMathlingsDB, putMastery, putFact, getMastery, getAllFacts, putSetting, getSetting, putAttempt, getAllAttempts, putProfile, getProfile, putNameAudio, getNameAudio } from "./db";
import { exportSnapshot, importSnapshot } from "./transfer";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/transfer", () => {
  it("exports then restores state into a fresh database", async () => {
    const db1 = await openMathlingsDB();
    await putMastery(db1, "fluency.make_ten", { pKnown: 0.6 }, 5000);
    await putFact(db1, { factId: "fact:7+6", stability: 6, difficulty: 4, lastReviewedAt: 100, dueAt: 123, reps: 2 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);

    expect(await getMastery(db2, "fluency.make_ten")).toEqual({ skill: "fluency.make_ten", pKnown: 0.6, lastSeenAt: 5000 });
    const facts = await getAllFacts(db2);
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({ factId: "fact:7+6", stability: 6, difficulty: 4, reps: 2 });
    db2.close();
  });

  it("round-trips the attempts response log", async () => {
    const db1 = await openMathlingsDB();
    await putAttempt(db1, { activityId: "fact:7+6", skills: ["fluency.add_within_20"], correct: false, predicted: 0.5, ts: 111 });
    await putAttempt(db1, { activityId: "ten_frame_build:7", skills: ["number_sense.cardinality"], correct: true, predicted: 0.8, ts: 222 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);
    const restored = await getAllAttempts(db2);
    expect(restored).toHaveLength(2);
    expect(restored.map((a) => a.activityId).sort()).toEqual(["fact:7+6", "ten_frame_build:7"]);
    db2.close();
  });

  it("keeps the guided mark on a demonstrated attempt through a backup, and adds it to no other row", async () => {
    const db1 = await openMathlingsDB();
    await putAttempt(db1, { activityId: "make_ten:3", skills: ["fluency.make_ten"], correct: true, predicted: 0.5, ts: 111, guided: true });
    await putAttempt(db1, { activityId: "make_ten:4", skills: ["fluency.make_ten"], correct: true, predicted: 0.6, ts: 222 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);
    const restored = await getAllAttempts(db2);
    const byId = new Map(restored.map((a) => [a.activityId, a]));
    expect(byId.get("make_ten:3")?.guided).toBe(true);
    expect(byId.get("make_ten:4")).not.toHaveProperty("guided");
    db2.close();
  });

  it("keeps an attempt's strategy through a backup (zod would strip an unknown key), and adds it to no other row", async () => {
    const db1 = await openMathlingsDB();
    await putAttempt(db1, { activityId: "number_line_jump:count_on-2-7", skills: ["fluency.count_on", "fluency.add_within_20"], correct: true, predicted: 0.5, ts: 111, strategy: "count_on.started-smaller" });
    await putAttempt(db1, { activityId: "make_ten:4", skills: ["fluency.make_ten"], correct: true, predicted: 0.6, ts: 222 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openMathlingsDB();
    await importSnapshot(db2, snap);
    const byId = new Map((await getAllAttempts(db2)).map((a) => [a.activityId, a]));
    expect(byId.get("number_line_jump:count_on-2-7")?.strategy).toBe("count_on.started-smaller");
    expect(byId.get("make_ten:4")).not.toHaveProperty("strategy");
    db2.close();
  });

  it("rejects a backup whose attempt carries a strategy that is not a tag, before writing anything", async () => {
    const db = await openMathlingsDB();
    await putMastery(db, "fluency.make_ten", { pKnown: 0.6 }, 5000);
    const bad = {
      version: 2,
      mastery: [],
      facts: [],
      collection: [],
      attempts: [{ activityId: "make_ten:3", skills: ["fluency.make_ten"], correct: true, predicted: 0.5, ts: 1, strategy: 7 }],
    };
    await expect(importSnapshot(db, bad)).rejects.toThrow();
    expect(await getMastery(db, "fluency.make_ten")).toMatchObject({ pKnown: 0.6 }); // nothing was replaced
    db.close();
  });

  it("rejects a backup whose attempt carries a guided mark other than true, before writing anything", async () => {
    const db = await openMathlingsDB();
    await putMastery(db, "fluency.make_ten", { pKnown: 0.6 }, 5000);
    const bad = {
      version: 2,
      mastery: [],
      facts: [],
      collection: [],
      attempts: [{ activityId: "make_ten:3", skills: ["fluency.make_ten"], correct: true, predicted: 0.5, ts: 1, guided: false }],
    };
    await expect(importSnapshot(db, bad)).rejects.toThrow();
    expect(await getMastery(db, "fluency.make_ten")).toMatchObject({ pKnown: 0.6 }); // nothing was replaced
    db.close();
  });

  it("migrates a v1 (SM-2) snapshot into the DSR fact model", async () => {
    const db = await openMathlingsDB();
    const v1 = {
      version: 1,
      mastery: [{ skill: "fluency.make_ten", pKnown: 0.6 }],
      facts: [{ factId: "fact:3+4", repetitions: 3, intervalDays: 15, ease: 2.6, dueAt: 999 }],
      collection: [],
    };
    await importSnapshot(db, v1 as never);
    const facts = await getAllFacts(db);
    expect(facts).toHaveLength(1);
    // SM-2 interval becomes initial DSR stability; difficulty resets to baseline.
    expect(facts[0]).toMatchObject({ factId: "fact:3+4", stability: 15, reps: 3, dueAt: 999 });
    expect(typeof facts[0].difficulty).toBe("number");
    db.close();
  });

  it("rejects an unsupported snapshot version", async () => {
    const db = await openMathlingsDB();
    await expect(importSnapshot(db, { version: 99 } as never)).rejects.toThrow();
    db.close();
  });

  it("rejects a malformed version:1 snapshot and leaves stores unchanged", async () => {
    const db = await openMathlingsDB();
    // seed pre-existing state that must survive a rejected import
    await putMastery(db, "number.count", { pKnown: 0.3 });
    await putFact(db, { factId: "fact:2+2", stability: 1, difficulty: 5, lastReviewedAt: 0, dueAt: 10, reps: 1 });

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

  it("puts the name in the backup by default and the recording only when asked", async () => {
    const db1 = await openMathlingsDB(); // a device with a name and a recording
    await putProfile(db1, { name: "Mia", updatedAt: 1 }); // the name
    await putNameAudio(db1, { bytes: new Uint8Array([7, 8, 9]).buffer, mime: "audio/webm", durationMs: 800, recordedAt: 2 }); // the clip
    const plain = await exportSnapshot(db1); // default options
    expect(plain.version).toBe(3); // today's format
    expect(plain.profile?.name).toBe("Mia"); // name included by default
    expect(plain.nameAudio).toBeUndefined(); // recording left out by default
    expect((await exportSnapshot(db1, { includeName: false })).profile).toBeUndefined(); // the grown-up can leave the name out
    const full = await exportSnapshot(db1, { includeRecording: true }); // the box ticked
    db1.close(); // done reading
    await deleteDB("mathlings"); // a new device
    const db2 = await openMathlingsDB(); // empty
    await importSnapshot(db2, JSON.parse(JSON.stringify(full))); // through JSON, as a file would be
    expect(await getProfile(db2)).toEqual({ name: "Mia", updatedAt: 1 }); // name restored
    const clip = await getNameAudio(db2); // recording restored
    expect([...new Uint8Array(clip?.bytes ?? new ArrayBuffer(0))]).toEqual([7, 8, 9]); // same bytes
    db2.close(); // tidy up
  });

  it("keeps the name on the device when the backup was made without it", async () => {
    const db = await openMathlingsDB(); // a device with a name
    await putProfile(db, { name: "Leo", updatedAt: 5 }); // the name
    const snap = await exportSnapshot(db, { includeName: false }); // a backup without it
    await importSnapshot(db, snap); // restore it here
    expect((await getProfile(db))?.name).toBe("Leo"); // the name survives
    db.close(); // tidy up
  });

  it("turns a v2 backup's Mathlings into owned characters", async () => {
    const db = await openMathlingsDB(); // fresh
    await importSnapshot(db, { version: 2, mastery: [], facts: [], collection: [{ id: "tally", unlockedAt: 9 }], attempts: [] }); // an old file
    expect(await db.getAll("rewardsOwned")).toEqual([{ id: "tally", kind: "character", earnedAt: 9 }]); // rebuilt from the collection
    db.close(); // tidy up
  });
});
