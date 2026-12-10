/**
 * Time bookkeeping for the music (docs/plans/specs/audio-music-sfx.md sections 1.1, 1.3 and 2.6), pure: where a
 * loop is in its cycle, when the next area-loop boundary of the bed comes, which cycles the motif "breathes"
 * (rests), and how long the child has been still. The engine reads these; nothing here touches audio.
 */

/**
 * The first loop boundary at or after `now`. Inputs: now, the time the loop started and its period (seconds,
 * on the AudioContext's clock). Returns start + k x period for the smallest whole k that is not in the past
 * (a boundary less than 5 ms ago counts as now).
 */
export function nextBoundary(now: number, start: number, period: number): number {
  if (period <= 0 || now <= start) return start; // not started yet: its first boundary is its start
  const k = Math.ceil((now - start - 0.005) / period); // whole periods, a hair of slack for "right now"
  return start + k * period;
}

/** Which cycle of a loop a moment falls in (0 = the first). Inputs: the moment, the loop's start and period. */
export function cycleAt(time: number, start: number, period: number): number {
  if (period <= 0 || time < start) return 0;
  return Math.floor((time - start + 1e-6) / period);
}

/** Whether the motif plays in a cycle. Inputs: the breathing pattern (1 = play, 0 = rest) and the cycle. */
export function motifOnInCycle(pattern: readonly (0 | 1)[], cycle: number): boolean {
  if (pattern.length === 0) return false;
  return pattern[((cycle % pattern.length) + pattern.length) % pattern.length] === 1;
}

/** No input for 3 minutes: bed and motif fade out (ambience stays). 8 minutes: everything, then the context sleeps. */
export const IDLE = { bedAfterMs: 180_000, allAfterMs: 480_000, bedFadeS: 4, allFadeS: 4, restoreS: 2 } as const;

/** How far into idleness the child is. Input: ms since the last tap or key. */
export function idleStage(msSinceInput: number): "active" | "bedOff" | "allOff" {
  if (msSinceInput >= IDLE.allAfterMs) return "allOff";
  if (msSinceInput >= IDLE.bedAfterMs) return "bedOff";
  return "active";
}

/** The ms until the idle stage next changes, for one timer instead of polling. Input: ms since the last input. */
export function msUntilNextIdleStage(msSinceInput: number): number | null {
  if (msSinceInput < IDLE.bedAfterMs) return IDLE.bedAfterMs - msSinceInput;
  if (msSinceInput < IDLE.allAfterMs) return IDLE.allAfterMs - msSinceInput;
  return null; // already asleep: only an input wakes it
}

/**
 * Round-robin variants for an effect (spec 1.7: variation without randomness). Holds a counter per event;
 * `next(event)` returns 0, 1, 2, 0, ... for each event on its own. No Math.random: deterministic and never
 * variable-ratio.
 */
export class VariantCounter {
  private readonly counts = new Map<string, number>();

  next(event: string): 0 | 1 | 2 {
    const n = this.counts.get(event) ?? 0;
    this.counts.set(event, n + 1);
    return (n % 3) as 0 | 1 | 2;
  }
}

/**
 * The spam guard and rate limits of spec 1.6 and 1.7. Inputs to `allow`: the event, the guide (for stings) and
 * now in ms. Returns whether the effect may play now, and records it when it may.
 *
 * The two big cues share one 4 s slot (critique H3): a mastered skill plays `celebrate`, and when that same
 * answer also earns a reward (known a few ms later, once the answer is saved) the reward cue takes the slot over
 * (the engine stops the celebration cue) if it comes within 1 s; a later reward in the same 4 s is skipped. So a
 * moment never stacks two cues or plays them back to back.
 */
export class RateLimiter {
  private readonly last = new Map<string, number>();
  private stings: number[] = []; // when recent stings played
  private stingRestUntil = 0;
  private lastBig: { event: string; at: number } | null = null; // the big cue holding the shared slot

  static readonly GAP_MS: Readonly<Record<string, number>> = { tap: 60, pickup: 80, snap: 50, page: 60, return: 50 };
  static readonly BIG_CUE_MS = 4000;
  static readonly TAKE_OVER_MS = 1000;

  allow(event: string, now: number, cast?: string): boolean {
    if (event === "celebrate" || event === "reward") {
      const big = this.lastBig;
      const free = big === null || now - big.at >= RateLimiter.BIG_CUE_MS;
      const takeOver = event === "reward" && big?.event === "celebrate" && now - big.at < RateLimiter.TAKE_OVER_MS;
      if (!free && !takeOver) return false;
      this.lastBig = { event, at: takeOver && big ? big.at : now }; // a take-over keeps the moment's 4 s window
      return true;
    }
    if (event === "guide") {
      if (now < this.stingRestUntil) return false; // resting after a burst
      const key = `guide:${cast ?? ""}`;
      if (now - (this.last.get(key) ?? -Infinity) < 600) return false; // the same guide at most every 600 ms
      this.stings = this.stings.filter((t) => now - t < 4000);
      if (this.stings.length >= 3) {
        this.stingRestUntil = now + 3000; // 3 stings in 4 s: rest 3 s (the guide still wiggles)
        return false;
      }
      this.stings.push(now);
      this.last.set(key, now);
      return true;
    }
    const gap = RateLimiter.GAP_MS[event] ?? 0;
    if (now - (this.last.get(event) ?? -Infinity) < gap) return false;
    this.last.set(event, now);
    return true;
  }
}
