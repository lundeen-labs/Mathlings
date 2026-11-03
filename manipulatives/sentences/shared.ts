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
  /**
   * The family builder's own counting strategy, in counting words and without the answer, for a kind
   * the generic rule in `abstractSentence.ts` does not fit ("Count on by tens: 10, 20, 30."). The
   * strategy, narrowed and worked rungs of the pad's hint ladder say it in place of the generic one.
   * Leave it out to use the generic rule.
   */
  strategy?: string;
}

export const num = (value: number): SentenceToken => ({ kind: "number", value });
export const op = (symbol: "+" | "-" | "="): SentenceToken => ({ kind: "operator", symbol });
export const UNKNOWN: SentenceToken = { kind: "unknown" };
