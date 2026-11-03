/**
 * Assertions the per-family generator tests share. Imported by tests only, never by the app.
 */
import { expect } from "vitest";
import { activitySchema } from "../schema";
import { PRODUCIBLE_TAGS } from "../../player/diagnose";
import type { Activity } from "../../core/types";

export function assertAllValid(items: unknown[]) {
  for (const item of items) expect(() => activitySchema.parse(item)).not.toThrow();
}

/**
 * Every generated item must carry the static whitelist of misconception tags
 * that `diagnose` can emit for its type, so a diagnoser never produces a tag the
 * item didn't declare (content invariant, spec §18).
 */
export function assertMisconceptionTags(items: Activity[]) {
  for (const item of items) {
    expect(item.misconceptionTags).toBeDefined();
    expect(item.misconceptionTags!.length).toBeGreaterThan(0);
    expect(item.misconceptionTags).toEqual(PRODUCIBLE_TAGS[item.type]);
  }
}

export function assertUniqueIds(items: { id: string }[]) {
  const ids = items.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
}
