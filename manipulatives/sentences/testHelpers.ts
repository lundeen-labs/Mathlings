/**
 * What the per-family sentence tests share. Imported by tests only, never by the app.
 */
import type { SentenceToken } from "./shared";

/** Render tokens as plain text ("5 + 2 = ?") for compact assertions. */
export function text(tokens: SentenceToken[]): string {
  return tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? t.symbol : "?"))
    .join(" ");
}

export const base = { skills: ["s"], promptAudio: "a", cpa: "abstract" as const };
