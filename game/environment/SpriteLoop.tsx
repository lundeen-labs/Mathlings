/**
 * Frame sequences of the jungle's paintings (the scenes' 4 sunbeam phases), played on the shared
 * character clock. A looping sequence cycles for ever; a one-shot sequence plays once and holds its
 * last frame. When motion is off it holds one frame.
 *
 * Frames live at `public/sprites/jungle/<name>_NN.webp` and are made by `scripts/sprites/pack.py`.
 */

import { useContext, useEffect, useState } from "react";
import { ClockContext } from "../characters/clock";
import { prefetch, useShownUrl } from "../characters/registry";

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
    if (!still) return prefetch(`jungle:${name}`, jungleFrames(name, frames));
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
