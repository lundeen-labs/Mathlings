/**
 * The trip between two lands (design: `docs/product/world-design.md` §4, "How the child moves"): the
 * destination's page is already on screen underneath, and a wash of its sky colour fades away over 300 ms,
 * so the child sees the new land appear. A tap anywhere skips the rest of it. With reduced motion or calm
 * mode there is no fade: the new land is simply there.
 */

import { useEffect, useState } from "react";
import { skyOf } from "./pieces";

/** How long the fade lasts, in milliseconds (world-design §4: a 300 ms crossfade). */
export const TRIP_MS = 300;

export interface TripFadeProps {
  /** The land being arrived at (its sky colour is the wash). */
  landId: string;
  /** Reduced motion or calm mode: no fade at all. */
  still: boolean;
  /** Called once when the fade has finished or was skipped. */
  onDone: () => void;
}

/**
 * The fade described above. Inputs: see `TripFadeProps`. Returns a full-screen wash while the fade runs,
 * or nothing when still. Schedules `onDone` after TRIP_MS (or at once when still, or on a tap).
 */
export function TripFade({ landId, still, onDone }: TripFadeProps) {
  const [clear, setClear] = useState(false); // false: the wash is opaque; true: it is fading to see-through
  useEffect(() => {
    if (still) {
      onDone(); // no motion: the trip is over before it starts
      return;
    }
    const frame = requestAnimationFrame(() => setClear(true)); // next frame: start the fade
    const timer = window.setTimeout(onDone, TRIP_MS); // the trip ends when the fade does
    return () => {
      cancelAnimationFrame(frame); // stop a fade that never started
      window.clearTimeout(timer); // and the end timer, when the trip is skipped or replaced
    };
  }, [still, onDone]);
  if (still) return null; // nothing to draw without motion
  return (
    // The wash covers the screen and catches one tap, which skips the rest of the trip.
    <button
      type="button"
      data-testid="trip"
      data-land={landId}
      aria-label="Skip the trip" // a screen reader can skip it too
      onClick={onDone} // a tap skips
      className="fixed inset-0 z-[60] cursor-pointer border-0 p-0"
      style={{ background: skyOf(landId), opacity: clear ? 0 : 1, transition: `opacity ${TRIP_MS}ms ease-out` }} // the destination's sky, fading away
    />
  );
}
