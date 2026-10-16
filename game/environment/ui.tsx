/**
 * The jungle screens' shared pieces: a host animal with a speech bubble, the sparkle-filling
 * progress bar, the padlock, heart and star icons, the button styles and the tap wiggle. The look
 * and motion follow Tyler's age-band animation preferences (soft pop-ups, softly pulsing buttons,
 * wiggle on tap, sparkles, progress bars filling with sparkles); every animation lives in
 * `src/index.css` under "Jungle world", where reduced motion and calm mode stop it.
 */

import { type ReactNode, useEffect } from "react";
import { Character, type CharacterState } from "../characters";
import type { AnimalId } from "../characters/types";
import { PALETTE } from "../palette";
import { sparklePath } from "./shapes";

const base =
  "jg-btn inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full border-[3px] border-jg-ink px-6 text-xl font-black text-jg-ink no-underline";

/** Button looks: a golden primary that softly pulses, a white secondary, and a mint quiet one. */
export const jungleButton = {
  primary: `${base} jg-pulse bg-jg-golden`,
  secondary: `${base} bg-white`,
  quiet: `${base} bg-jg-mint`,
} as const;

/**
 * Wiggle on tap: any element marked `data-wiggle` gives a little shake when pressed. One listener
 * on the document serves the whole app; the CSS animation is stopped by reduced motion and calm mode.
 */
export function useTapWiggle(): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onDown = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-wiggle]") : null;
      if (!target) return;
      target.classList.remove("jg-wiggling");
      // Reading the width restarts the animation when the same button is pressed again.
      void target.offsetWidth;
      target.classList.add("jg-wiggling");
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName === "jg-wiggle" && event.target instanceof Element) event.target.classList.remove("jg-wiggling");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("animationend", onEnd);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("animationend", onEnd);
    };
  }, []);
}

export interface HostSpeechProps {
  animal: AnimalId;
  state: CharacterState;
  /** Replays the state (and pops the bubble again) when it changes. */
  pulse?: number;
  size?: number;
  reducedMotion?: boolean;
  calm?: boolean;
  children: ReactNode;
  testid?: string;
  /** Pops the bubble again when it changes (defaults to `pulse`). */
  bubbleKey?: number | string;
}

/** A host animal beside a speech bubble that pops in. The words carry the meaning; the animal is decorative. */
export function HostSpeech({ animal, state, pulse = 0, size = 112, reducedMotion, calm, children, testid = "host", bubbleKey }: HostSpeechProps) {
  return (
    <div className="flex items-end gap-3" data-testid={testid} data-animal={animal} data-state={state}>
      <div className="shrink-0" style={{ width: size, height: size }}>
        <Character animal={animal} state={state} pulse={pulse} size={size} reducedMotion={reducedMotion} calm={calm} />
      </div>
      <div
        key={bubbleKey ?? pulse}
        className="jg-pop jg-speech relative mb-3 min-w-0 flex-1 rounded-[28px] border-[3px] border-jg-ink bg-white px-5 py-4 text-jg-ink"
      >
        {children}
      </div>
    </div>
  );
}

/** A padlock: the shape says "locked", so it never relies on colour. */
export function LockIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
      <path d="M 7,11 V 8 a 5,5 0 0 1 10,0 v 3" fill="none" stroke={PALETTE.ink} strokeWidth={2.6} strokeLinecap="round" />
      <rect x={4.5} y={10.5} width={15} height={11} rx={3} fill={PALETTE.golden} stroke={PALETTE.ink} strokeWidth={2.2} />
      <circle cx={12} cy={15.2} r={1.7} fill={PALETTE.ink} />
      <path d="M 12,16 V 18.4" stroke={PALETTE.ink} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

/** A heart, filled or only outlined: the fill and the dashed outline (not the colour) say whether it is earned. */
export function HeartIcon({ filled, size = 24 }: { filled: boolean; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" data-filled={filled ? "true" : "false"}>
      <path
        d="M 12,20.5 C 6,16.2 2.8,12.8 2.8,9 A 4.6,4.6 0 0 1 12,6.6 A 4.6,4.6 0 0 1 21.2,9 C 21.2,12.8 18,16.2 12,20.5 Z"
        fill={filled ? PALETTE.coral : "#FFFFFF"}
        stroke={PALETTE.ink}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeDasharray={filled ? undefined : "3 2.4"}
      />
      {filled && <path d="M 7,8.6 Q 7.8,7 9.6,7.2" fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />}
    </svg>
  );
}

/** A star badge for "all done". */
export function StarIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
      <path
        d="M 12,2.6 L 14.8,8.6 L 21.3,9.3 L 16.4,13.7 L 17.8,20.2 L 12,16.9 L 6.2,20.2 L 7.6,13.7 L 2.7,9.3 L 9.2,8.6 Z"
        fill={PALETTE.golden}
        stroke={PALETTE.ink}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The progress bar that fills with sparkles (ages 6-9 preference): a track, a fill as long as the
 * share mastered, and twinkling sparkles riding in the fill. It is a real `progressbar` with the
 * whole-number count as its value; `label` is its accessible name.
 */
export function SparkleBar({ value, total, colour, label }: { value: number; total: number; colour: string; label: string }) {
  const share = total === 0 ? 0 : Math.min(1, value / total);
  const pct = Math.round(share * 100);
  const sparkles = Array.from({ length: Math.round(share * 6) }, (_, i) => i);
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={label}
      className="relative h-4 w-full overflow-hidden rounded-full border-[2.5px] border-jg-ink bg-white"
    >
      <div aria-hidden="true" className="jg-fill absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: colour }}>
        {sparkles.map((i) => (
          <svg
            key={i}
            aria-hidden="true"
            focusable="false"
            width={10}
            height={10}
            viewBox="0 0 10 10"
            className="absolute top-1/2"
            style={{ left: `calc(${((i + 0.5) / sparkles.length) * 100}% - 5px)`, marginTop: -5 }}
          >
            <path className="jg-twinkle" style={{ animationDelay: `${i * -300}ms` }} d={sparklePath(5, 5, 4.6)} fill="#FFFFFF" />
          </svg>
        ))}
      </div>
    </div>
  );
}
