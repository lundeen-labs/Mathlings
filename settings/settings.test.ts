import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openMathlingsDB, putSetting } from "../persistence/db";
import {
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  type Settings,
} from "./settings";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("settings persistence", () => {
  it("returns DEFAULT_SETTINGS when nothing is persisted", async () => {
    const db = await openMathlingsDB();
    expect(await loadSettings(db)).toEqual(DEFAULT_SETTINGS);
    db.close();
  });

  it("round-trips a full settings object", async () => {
    const db = await openMathlingsDB();
    const s: Settings = { calmMode: true, reducedMotion: true, audio: false, placementDone: true, playMotion: true, volume: 0.4 };
    await saveSettings(db, s);
    expect(await loadSettings(db)).toEqual(s);
    db.close();
  });

  it("falls back to defaults when persisted value is invalid", async () => {
    const db = await openMathlingsDB();
    await putSetting(db, SETTINGS_KEY, "not-an-object");
    expect(await loadSettings(db)).toEqual(DEFAULT_SETTINGS);
    db.close();
  });

  it("merges a partial/legacy record over defaults", async () => {
    const db = await openMathlingsDB();
    // Legacy record missing `audio` and `reducedMotion`.
    await putSetting(db, SETTINGS_KEY, { calmMode: true });
    expect(await loadSettings(db)).toEqual({
      ...DEFAULT_SETTINGS,
      calmMode: true,
    });
    db.close();
  });

  it("ignores fields of the wrong type while keeping valid ones", async () => {
    const db = await openMathlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: "yes", audio: false });
    expect(await loadSettings(db)).toEqual({
      ...DEFAULT_SETTINGS,
      audio: false,
    });
    db.close();
  });

  it("a record written before the warm-up existed loads with placementDone false", async () => {
    const db = await openMathlingsDB();
    await putSetting(db, SETTINGS_KEY, { calmMode: false, reducedMotion: true, audio: true });
    expect(await loadSettings(db)).toEqual({ ...DEFAULT_SETTINGS, reducedMotion: true, placementDone: false });
    db.close();
  });

  it("a record saved while the unlock setting existed loads cleanly, without the old key", async () => {
    const db = await openMathlingsDB();
    // Exactly what the app wrote before 2026-11-03: every field, including bypassLocks (on or off).
    for (const bypassLocks of [true, false]) {
      const legacy = { calmMode: true, reducedMotion: false, audio: true, bypassLocks, placementDone: true, playMotion: false, volume: 0.3 };
      await putSetting(db, SETTINGS_KEY, legacy);
      const loaded = await loadSettings(db);
      expect(loaded).toEqual({ calmMode: true, reducedMotion: false, audio: true, placementDone: true, playMotion: false, volume: 0.3 });
      expect(loaded).not.toHaveProperty("bypassLocks");
    }
    // A dirty legacy record (one bad field) goes through the salvage path, which drops it too.
    await putSetting(db, SETTINGS_KEY, { calmMode: "yes", audio: false, bypassLocks: true });
    const salvaged = await loadSettings(db);
    expect(salvaged).toEqual({ ...DEFAULT_SETTINGS, audio: false });
    expect(salvaged).not.toHaveProperty("bypassLocks");
    db.close();
  });
});
