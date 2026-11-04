import { z } from "zod";
import type { IDBPDatabase } from "idb";
import { getSetting, putSetting, type MathlingsDB } from "../persistence/db";

/**
 * The places the child played most recently, newest first, for Newton's pick (`world/pick.ts`): a place
 * among the last two played loses the pick's variety part, so Newton suggests a change. Only region ids
 * are kept (never a name, an answer or a time), at most `RECENT_AREAS_MAX` of them, under their own key
 * in the settings store, next to `appSettings`. A record that is missing, from before this key existed,
 * or damaged reads as no recent places, so an old save simply starts without a variety history.
 */

/** The settings-store key holding the recent places. */
export const RECENT_AREAS_KEY = "recentAreas";

/** How many recent places are kept: the pick's variety window (`world/pick.ts` `VARIETY_WINDOW`). */
export const RECENT_AREAS_MAX = 2;

/** A saved list: region ids, as strings. Anything else (a missing key, a number, a broken record) reads as []. */
export const recentAreasSchema = z.array(z.string().min(1)).catch([]);

/**
 * Tidy a saved value into the list the pick reads: valid ids only, each once (the first, newest, copy
 * kept), at most `RECENT_AREAS_MAX`. Input: whatever the settings store holds under the key. Changes nothing.
 */
export function tidyRecentAreas(raw: unknown): string[] {
  const ids = recentAreasSchema.parse(raw); // [] for anything that is not a list of ids
  return [...new Set(ids)].slice(0, RECENT_AREAS_MAX); // each place once, newest first, capped
}

/**
 * The list after a session starts at `regionId`: that place first, the others after it in the order they
 * were, each place once, capped at `RECENT_AREAS_MAX`. Inputs: the current list (newest first) and the
 * place just started. Returns a new list; the input is not changed.
 */
export function withRecentArea(recent: readonly string[], regionId: string): string[] {
  return [regionId, ...recent.filter((id) => id !== regionId)].slice(0, RECENT_AREAS_MAX); // newest first, no repeats
}

/** Read the recent places from the settings store (tidied; [] when none are saved). Input: the open database. */
export async function loadRecentAreas(db: IDBPDatabase<MathlingsDB>): Promise<string[]> {
  return tidyRecentAreas(await getSetting(db, RECENT_AREAS_KEY));
}

/** Save the recent places (tidied first, so nothing longer than the cap is ever written). Inputs: the database and the list. */
export async function saveRecentAreas(db: IDBPDatabase<MathlingsDB>, recent: readonly string[]): Promise<void> {
  await putSetting(db, RECENT_AREAS_KEY, tidyRecentAreas([...recent]));
}
