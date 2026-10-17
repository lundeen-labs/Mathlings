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
  /**
   * False when the speaker is drawn elsewhere on screen (on an activity, the guide stands on its stage
   * beside the board): only the speech bubble is shown here, its tail pointing down toward the guide.
   */
  showCharacter?: boolean;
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
  showCharacter = true,
}: CompanionProps) {
  const playing: CharacterState = state ?? (mood === "cheer" ? "celebrate2" : "idle");
  return (
    <div className="flex items-end gap-2 sm:gap-4" data-testid={testId} data-animal={animal} data-state={playing}>
      {showCharacter && (
      <div aria-hidden="true" className="relative shrink-0" style={{ width: size, height: size }}>
        {/* A soft contact shadow to stand on. Some animals bring their own base in the art (Rhythm's
            lily pad), so the ground is a neutral blur rather than a drawn pad of its own. */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "12%",
            right: "12%",
            bottom: -size * 0.02,
            height: size * 0.1,
            borderRadius: "50%",
            background: "radial-gradient(closest-side, rgba(43, 35, 64, 0.28), rgba(43, 35, 64, 0))",
          }}
        />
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
      )}
      {children !== undefined && (
        <div
          className={`relative mb-3 flex-1 rounded-[28px] border-[3px] border-jg-ink bg-white px-5 py-3 text-jg-ink ${bubbleClassName ?? ""}`}
          style={{ boxShadow: `0 6px 0 ${PALETTE.lavender}` }}
        >
          {/* the bubble's tail, pointing at the speaker */}
          <span
            aria-hidden="true"
            className={
              showCharacter
                ? "absolute -left-[11px] bottom-6 h-5 w-5 rotate-45 border-b-[3px] border-l-[3px] border-jg-ink bg-white"
                : "absolute -bottom-[11px] left-10 h-5 w-5 -rotate-45 border-b-[3px] border-l-[3px] border-jg-ink bg-white"
            }
          />
          <div className="relative">{children}</div>
        </div>
      )}
    </div>
  );
}
