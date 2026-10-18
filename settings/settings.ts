import { z } from "zod";
import type { IDBPDatabase } from "idb";
import { getSetting, putSetting, type MathlingsDB } from "../persistence/db";

/**
 * App-level settings. `calmMode` and `reducedMotion` are overrides that sit on
 * top of the OS `prefers-reduced-motion` signal — when either is on, the app
 * suppresses non-essential animation regardless of the OS setting. `audio`
 * gates narration / sound effects. `placementDone` records that the first-launch
 * warm-up (placement/) has run or been skipped, so it is offered exactly once.
 * `playMotion` lets a grown-up play the animations on a device whose system asks
 * for less motion (Windows with animation effects off, for one); the device's
 * request stays the default, and the in-app Reduce motion switch still wins.
 */
export interface Settings {
  calmMode: boolean;
  reducedMotion: boolean;
  audio: boolean;
  bypassLocks: boolean;
  placementDone: boolean;
  playMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  calmMode: false,
  reducedMotion: false,
  audio: true,
  bypassLocks: false,
  placementDone: false,
  playMotion: false,
};

/** The single settings key under the `settings` object store. */
export const SETTINGS_KEY = "appSettings";

export const settingsSchema = z.object({
  calmMode: z.boolean(),
  reducedMotion: z.boolean(),
  audio: z.boolean(),
  bypassLocks: z.boolean().catch(false),
  // Backward-compatible: a record written before the warm-up existed reads as
  // "not done". The shell's first-launch rule (placement/placement.ts
  // `needsPlacement`) still treats any learner with mastery rows as placed.
  placementDone: z.boolean().catch(false),
  playMotion: z.boolean().catch(false),
});

/**
 * Read persisted settings. Missing or invalid persisted data falls back to
 * `DEFAULT_SETTINGS`, with any valid persisted fields merged over the defaults
 * (so a partial/legacy record still yields a complete, valid `Settings`).
 */
export async function loadSettings(db: IDBPDatabase<MathlingsDB>): Promise<Settings> {
  const raw = await getSetting(db, SETTINGS_KEY);
  const parsed = settingsSchema.safeParse(raw);
  if (parsed.success) {
    return { ...DEFAULT_SETTINGS, ...parsed.data };
  }
  // Salvage individually-valid boolean fields from a partial/legacy/dirty
  // object (e.g. a record written by an older schema, or with one bad field).
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const result: Settings = { ...DEFAULT_SETTINGS };
    for (const key of ["calmMode", "reducedMotion", "audio", "bypassLocks", "placementDone", "playMotion"] as const) {
      if (typeof r[key] === "boolean") result[key] = r[key] as boolean;
    }
    return result;
  }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(db: IDBPDatabase<MathlingsDB>, s: Settings): Promise<void> {
  await putSetting(db, SETTINGS_KEY, s);
}
