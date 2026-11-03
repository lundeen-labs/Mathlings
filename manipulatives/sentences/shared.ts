/**
 * The token model every family's abstract sentence is built from. `manipulatives/abstractSentence.ts`
 * re-exports the two types, so callers keep importing them from there.
 */

export type SentenceToken =
  | { kind: "number"; value: number }
  | { kind: "operator"; symbol: "+" | "-" | "=" }
  | { kind: "unknown" };

export interface AbstractSentence {
  tokens: SentenceToken[];
  /** The most digits the answer can have (the pad stops accepting digits after this). */
  maxDigits: number;
}

export const num = (value: number): SentenceToken => ({ kind: "number", value });
export const op = (symbol: "+" | "-" | "="): SentenceToken => ({ kind: "operator", symbol });
export const UNKNOWN: SentenceToken = { kind: "unknown" };
