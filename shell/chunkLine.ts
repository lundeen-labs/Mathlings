/**
 * What the "did not load" card says aloud, and who says it (`shell/ChunkBoundary.tsx`). Its own small module,
 * so the entry chunk and the narration ledger (`audio/lines.ts`) can both import it without pulling in
 * anything else. Voice-first: a pre-reader hears what the card's words say (fix-verify, 2026-11-05).
 */
export const CHUNK_FAILED_LINE = "This part did not load. Tap Try again!";
export const CHUNK_FAILED_SPEAKER = "newton";
