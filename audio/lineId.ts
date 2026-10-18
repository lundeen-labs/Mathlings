/**
 * Narration line ids. Kept apart from `lines.ts` (which pulls in all of `CONTENT`)
 * so the player can map text to its sprite clip without importing the content pool.
 */

/** Collapse whitespace so cosmetic differences never change an id. */
export function normalizeNarrationText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * cyrb53: a 53-bit string hash, synchronous (so the browser and Node agree without
 * `crypto.subtle`) and wide enough that a collision among a few thousand lines is
 * vanishingly unlikely. `allNarrationLines` still throws if two different texts
 * ever share an id, so a collision can never ship silently.
 */
function cyrb53(text: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/**
 * The id a line has in `narration.json`: `n` + 14 hex digits of its hash. Every animal speaks in its
 * own voice, so the same words said by two animals are two clips: the speaker is part of the id.
 */
export function narrationLineId(text: string, speaker = "narrator"): string {
  return `n${cyrb53(`${speaker}|${normalizeNarrationText(text)}`).toString(16).padStart(14, "0")}`;
}
