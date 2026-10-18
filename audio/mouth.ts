/**
 * Lip sync: which animal is speaking, and which mouth shape it shows at this moment.
 *
 * Every narration clip is analysed offline by Rhubarb Lip Sync (`scripts/narration/render.py`),
 * which reads the audio and its script and writes timed mouth shapes, the Preston Blair set used in
 * 2D animation: A closed (M, B, P), B slightly open with teeth (EE, K, S, T), C open (EH), D wide
 * open (AH), E rounded (OH), F puckered (OO, W), X at rest. They ship as
 * `public/audio/narration-mouth.json` (`id -> "B0,D130,B200,..."`, start times in milliseconds).
 *
 * The shape is read from the audio player's own position in the clip on every animation frame, not
 * from a timer started beside it, so the mouth stays on the sound even when playback starts late
 * or stutters. When the offline voice is unavailable and the device voice speaks instead (no cues),
 * the mouth opens and closes on a steady talking rhythm until the utterance ends.
 */

import { useEffect, useState } from "react";

export type MouthShape = "A" | "B" | "C" | "D" | "E" | "F" | "X";

export const MOUTH_SHAPES: readonly MouthShape[] = ["A", "B", "C", "D", "E", "F"];

/** One cue: from `at` milliseconds into the clip, the mouth is `shape`. */
export interface MouthCue {
  at: number;
  shape: MouthShape;
}

/** Parse the compact manifest form ("B0,D130,X410") into cues in time order. */
export function parseCues(compact: string): MouthCue[] {
  const cues: MouthCue[] = [];
  for (const part of compact.split(",")) {
    const m = /^([A-FX])(\d+)$/.exec(part.trim());
    if (m) cues.push({ shape: m[1] as MouthShape, at: Number(m[2]) });
  }
  return cues.sort((a, b) => a.at - b.at);
}

/** The shape at `ms` into the clip: the last cue that has started (rest before the first). */
export function mouthAt(cues: readonly MouthCue[], ms: number): MouthShape {
  let lo = 0;
  let hi = cues.length - 1;
  let found: MouthShape = "X";
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].at <= ms) {
      found = cues[mid].shape;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** The talking rhythm used when there are no cues (device voice): open, wider, open, closed. */
const FALLBACK_CYCLE: readonly MouthShape[] = ["C", "D", "B", "A"];
const FALLBACK_STEP_MS = 110;

export function fallbackMouth(elapsedMs: number): MouthShape {
  return FALLBACK_CYCLE[Math.floor(elapsedMs / FALLBACK_STEP_MS) % FALLBACK_CYCLE.length];
}

interface Speaking {
  speaker: string;
  /** Cues of the clip, or null when the device voice speaks. */
  cues: readonly MouthCue[] | null;
  /** Milliseconds into the clip now, or null once it has ended. */
  position: () => number | null;
}

let current: Speaking | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const l of listeners) l();
}

/** A line has started: `speaker`'s mouth follows `position` through `cues`. */
export function startMouth(speaker: string, cues: readonly MouthCue[] | null, position: () => number | null): void {
  current = { speaker, cues, position };
  notify();
}

/** Speech stopped or ended: every mouth goes back to its normal frames. */
export function stopMouth(): void {
  if (current === null) return;
  current = null;
  notify();
}

/** Who is speaking right now (tests and the activity screen's "speaking" state). */
export function speakingNow(): string | null {
  return current?.speaker ?? null;
}

/**
 * The mouth shape `animal` shows now, or null when it is not the one speaking (its normal frames
 * play). Re-reads the clip position on every animation frame while the animal speaks.
 */
export function useMouth(animal: string): MouthShape | null {
  const [shape, setShape] = useState<MouthShape | null>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const s = current;
      if (s === null || s.speaker !== animal) {
        setShape(null);
        return;
      }
      const ms = s.position();
      if (ms === null) {
        stopMouth();
        setShape(null);
        return;
      }
      setShape(s.cues ? mouthAt(s.cues, ms) : fallbackMouth(ms));
      raf = requestAnimationFrame(tick);
    };
    const onChange = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tick();
    };
    listeners.add(onChange);
    onChange();
    return () => {
      listeners.delete(onChange);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [animal]);
  return shape;
}
