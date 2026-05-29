/**
 * Parental gate logic — a short multiplication problem an adult solves to access
 * settings, export/restore, and external links (spec §203). Pure and injectable so
 * the UI stays presentational and the logic is deterministically testable.
 *
 * The gate is a friction barrier, not a security control: it only needs to be hard
 * enough that a pre-reader cannot solve it by tapping. A single-digit product
 * (a, b in 3..9) clears that bar while staying solvable by any grown-up.
 */

export interface GateChallenge {
  /** Human-readable prompt, e.g. "What is 4 × 7?". */
  question: string;
  /** The expected numeric answer (a * b). */
  answer: number;
}

const MIN = 3;
const MAX = 9;

/** Inclusive integer in [min, max] from a [0, 1) random source. */
function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Build one gate challenge. `rng` defaults to `Math.random` and is injectable so
 * tests can pin the operands. Operands are single digits in 3..9 (no trivial 0/1/2
 * factors), producing a question like "What is 4 × 7?".
 */
export function makeGateChallenge(rng: () => number = Math.random): GateChallenge {
  const a = randInt(rng, MIN, MAX);
  const b = randInt(rng, MIN, MAX);
  return { question: `What is ${a} × ${b}?`, answer: a * b };
}

/**
 * Check a typed answer against the challenge. Trims surrounding whitespace and
 * parses base-10; any non-numeric or mismatched input is rejected. Exact match only.
 */
export function checkGate(challenge: GateChallenge, input: string): boolean {
  const parsed = parseInt(input.trim(), 10);
  return Number.isFinite(parsed) && parsed === challenge.answer;
}
