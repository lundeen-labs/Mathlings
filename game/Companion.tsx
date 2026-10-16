/**
 * A jungle companion with a speech bubble: the animal (a vector rig from `game/characters`) stands
 * on a tuft of grass beside the words it says. It replaces Pip, the old single mascot: every screen
 * now names which of Tyler's ten animals is speaking (Beaker hosts Banana Grove, Newton gives hints,
 * Echo reads again, Zen offers a breath...).
 *
 * The animal plays a spec animation state. A screen that runs the character director passes
 * `state` (and `pulse`, so the same state twice replays); a screen without one can pass the simple
 * `mood` instead ("cheer" plays the medium celebration, "idle" breathes).
 *
 * The animal is decorative (aria-hidden): the bubble's words carry every instruction, so nothing
 * depends on the animation. Under reduced motion or calm mode the animal changes pose without moving.
 */

import type { ReactNode } from "react";
import { type AnimalId, Character, type CharacterState } from "./characters";
import { PALETTE } from "./palette";

export interface CompanionProps {
  /** Who is speaking (default Newton the Elephant, the game's host). */
  animal?: AnimalId;
  /** The animation state, from a character director. Wins over `mood`. */
  state?: CharacterState;
  /** The simple form for screens without a director: cheer plays the medium celebration. */
  mood?: "idle" | "cheer";
  /** Change it to replay the current state. */
  pulse?: number;
  /** The animal's width and height in CSS pixels. */
  size?: number;
  /** Body colour override (Pixel the Chameleon changes colour). */
  tint?: string;
  reducedMotion?: boolean;
  calm?: boolean;
  /** Speech bubble content (the instruction or the hint). */
  children?: ReactNode;
  /** Extra classes on the bubble (an entrance animation). */
  bubbleClassName?: string;
  testId?: string;
}

export default function Companion({
  animal = "newton",
  state,
  mood = "idle",
  pulse = 0,
  size = 120,
  tint,
  reducedMotion,
  calm,
  children,
  bubbleClassName,
  testId = "companion",
}: CompanionProps) {
  const playing: CharacterState = state ?? (mood === "cheer" ? "celebrate2" : "idle");
  return (
    <div className="flex items-end gap-2 sm:gap-4" data-testid={testId} data-animal={animal} data-state={playing}>
      <div aria-hidden="true" className="relative shrink-0" style={{ width: size, height: size }}>
        {/* a tuft of jungle grass to stand on */}
        <svg
          aria-hidden="true"
          width={size}
          height={size * 0.22}
          viewBox="0 0 100 22"
          style={{ position: "absolute", left: 0, bottom: -size * 0.04 }}
        >
          <ellipse cx={50} cy={14} rx={44} ry={7} fill={PALETTE.mint} />
          <path d="M 14 14 q 2 -10 6 -12 M 22 14 q 1 -8 -2 -11 M 78 14 q -1 -9 3 -12 M 86 14 q 0 -7 4 -9" stroke={PALETTE.canopy} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        </svg>
        <div style={{ position: "relative" }}>
          <Character
            animal={animal}
            state={playing}
            pulse={pulse}
            size={size}
            reducedMotion={reducedMotion}
            calm={calm}
            {...(tint ? { tint } : {})}
          />
        </div>
      </div>
      {children !== undefined && (
        <div
          className={`relative mb-3 flex-1 rounded-[28px] border-[3px] border-jg-ink bg-white px-5 py-3 text-jg-ink ${bubbleClassName ?? ""}`}
          style={{ boxShadow: `0 6px 0 ${PALETTE.lavender}` }}
        >
          {/* the bubble's tail, pointing at the speaker */}
          <span
            aria-hidden="true"
            className="absolute -left-[11px] bottom-6 h-5 w-5 rotate-45 border-b-[3px] border-l-[3px] border-jg-ink bg-white"
          />
          <div className="relative">{children}</div>
        </div>
      )}
    </div>
  );
}
