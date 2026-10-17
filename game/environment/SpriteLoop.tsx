/**
 * `<SpriteLoop>`: one of the jungle's illustrated frame sequences from Tyler's spec (leaf sway 6
 * frames, butterfly flap 8, sunbeams 4, vine lab 4, bubbling beakers 4, carved bark numbers 5),
 * played frame by frame on the shared character clock. A looping sequence cycles for ever; a
 * one-shot sequence plays once and holds its last frame. When motion is off it holds one frame.
 *
 * Frames live at `public/sprites/jungle/<name>_NN.webp` and are rendered by `scripts/sprites/`.
 */

import { type CSSProperties, useContext, useEffect, useState } from "react";
import { ClockContext } from "../characters/clock";
import { prefetch, useShownUrl } from "../characters/registry";

export const JUNGLE_SEQUENCES = {
  leaves: { frames: 6, ms: 6000, loop: true },
  butterfly: { frames: 8, ms: 720, loop: true },
  vinelab: { frames: 4, ms: 2400, loop: false },
  bubbling: { frames: 4, ms: 2400, loop: true },
  barknumbers: { frames: 5, ms: 3000, loop: false },
} as const;

export type JungleSequence = keyof typeof JUNGLE_SEQUENCES;

export function jungleFrameUrl(name: string, n: number): string {
  return `${import.meta.env.BASE_URL}sprites/jungle/${name}_${String(n).padStart(2, "0")}.webp`;
}

/** Every frame of a jungle sequence. */
export function jungleFrames(name: string, frames: number): string[] {
  return Array.from({ length: frames }, (_, i) => jungleFrameUrl(name, i + 1));
}

/**
 * The frame to draw for a moving sequence: the first frame shows as soon as it is decoded, the
 * others are decoded in the background, and a frame still on its way leaves the previous one up.
 */
export function useLoopSrc(name: string, frames: number, n: number, still: boolean): string | null {
  useEffect(() => {
    if (!still) prefetch(`jungle:${name}`, jungleFrames(name, frames));
  }, [name, frames, still]);
  return useShownUrl(jungleFrameUrl(name, n));
}

/** Which frame (from 1) a sequence shows `t` ms after it started. */
export function sequenceFrame(frames: number, ms: number, loop: boolean, t: number, still: boolean, stillFrame: number): number {
  if (still) return stillFrame;
  if (!loop && t >= ms) return frames;
  const within = loop ? ((t % ms) + ms) % ms : t;
  return Math.min(frames, 1 + Math.floor((within / ms) * frames));
}

/** The frame index for a sequence on the shared clock, re-rendering only when it changes. */
export function useSequenceFrame(frames: number, ms: number, loop: boolean, still: boolean, stillFrame: number, offset = 0): number {
  const clock = useContext(ClockContext);
  const [start] = useState(() => clock.now() + offset);
  const [n, setN] = useState(() => sequenceFrame(frames, ms, loop, clock.now() - start, still, stillFrame));
  useEffect(() => {
    const update = (now: number) => setN(sequenceFrame(frames, ms, loop, now - start, still, stillFrame));
    update(clock.now());
    if (still || (!loop && clock.now() - start >= ms)) return;
    return clock.subscribe(update);
  }, [clock, frames, ms, loop, still, stillFrame, start]);
  return n;
}

export interface SpriteLoopProps {
  name: JungleSequence;
  still: boolean;
  /** Start this many ms into the cycle, so several copies do not move in step. */
  offset?: number;
  style?: CSSProperties;
  className?: string;
  testid?: string;
}

export function SpriteLoop({ name, still, offset = 0, style, className, testid }: SpriteLoopProps) {
  const seq = JUNGLE_SEQUENCES[name];
  // A one-shot set piece rests on its finished look; a loop rests on its first frame.
  const rest = seq.loop ? 1 : seq.frames;
  const n = useSequenceFrame(seq.frames, seq.ms, seq.loop, still, rest, -offset);
  const src = useLoopSrc(name, seq.frames, n, still);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-testid={testid}
      data-frame={n}
      className={className}
      style={{ display: "block", pointerEvents: "none", userSelect: "none", ...style }}
    />
  );
}
