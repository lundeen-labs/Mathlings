/**
 * Every line the Jungle map speaks of its own, for narration: Newton's pick and its reason, and each
 * station's spoken label ("Banana Grove. Math, counting."). `audio/lines.ts` lists them with every other
 * line, so a new map line enters the pending-render ledger and is rendered like the rest instead of
 * staying in the on-device voice. The map package owns this module and adds its lines here, so it never
 * edits `audio/lines.ts`. Empty until those lines ship; the World's own lines are `world/state.ts`
 * `worldLines()`.
 */
export function mapLines(): { text: string; speaker: string }[] {
  return [];
}
