import { useEffect } from "react";

/**
 * Writes the motion and calm settings in effect onto `<html>`, where the a11y CSS and the characters read
 * them: `data-calm` (calm mode), `data-reduce-motion` (the device's request or the in-app toggle: every
 * animation stops, the world-map island float included) and `data-motion` (a grown-up chose to play
 * animations although the device asks for less, so the CSS and `game/characters/motionGate.ts` stop reading
 * the system request). `shell/App.tsx` and the kind probe (`shell/probe/ProbeView.tsx`) both call it, so the
 * probe draws a board under the same flags a child's screen has. Inputs: calm mode, reduced motion in
 * effect, the grown-up's "play motion" choice.
 */
export function useDocumentFlags(calm: boolean, reducedMotion: boolean, playMotion: boolean): void {
  useEffect(() => {
    document.documentElement.setAttribute("data-calm", calm ? "true" : "false");
  }, [calm]);
  useEffect(() => {
    document.documentElement.setAttribute("data-reduce-motion", reducedMotion ? "true" : "false");
    document.documentElement.setAttribute("data-motion", reducedMotion ? "reduce" : playMotion ? "full" : "auto");
  }, [reducedMotion, playMotion]);
}
