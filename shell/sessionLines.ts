/**
 * Every line the learning session speaks of its own, for narration: the guide's offer to try an easier
 * way after misses, and the other lines the session's presentation adds. `audio/lines.ts` lists them with
 * every other line, so a new session line enters the pending-render ledger and is rendered like the rest
 * instead of staying in the on-device voice. The engine package owns this module and adds its lines
 * here, so it never edits `audio/lines.ts`. Empty until those lines ship.
 */
export function sessionLines(): { text: string; speaker: string }[] {
  return [];
}
