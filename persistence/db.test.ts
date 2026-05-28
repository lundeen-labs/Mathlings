import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import {
  openMathlingsDB,
  putMastery,
  getMastery,
  putFact,
  getAllFacts,
  putSetting,
  getSetting,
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
    await putFact(db, { factId: "fact:7+6", repetitions: 1, intervalDays: 1, ease: 2.5, dueAt: 0 });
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
});
