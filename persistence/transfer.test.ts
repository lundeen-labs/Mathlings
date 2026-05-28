import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openMathlingsDB, putMastery, putFact, getMastery } from "./db";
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
});
