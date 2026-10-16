/**
 * Pip, the companion — the same emerald bean who walks the world map, now living
 * beside every activity. Pip asks for the favour (the story line in a speech
 * bubble), watches the piece the child lifts, munches happily when it lands,
 * thinks alongside the child during a hint, and jumps for joy in the celebration.
 *
 * Purely decorative motion on top of real text: the speech bubble is the visible
 * instruction, so nothing depends on the animation. Every movement is a CSS
 * animation, which the global reduced-motion / calm kill-switch already stops; the
 * mood still changes the face (eyes, mouth, arms), so a still Pip still reacts.
 */

import type { ReactNode } from "react";
import type { Mood } from "./mood";

export interface CompanionProps {
  mood: Mood;
  /** Keys the one-shot reaction animation (munch / shrug). */
  pulse: number;
  /** Speech bubble content (the instruction / hint). */
  children?: ReactNode;
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case "munch":
      return <ellipse cx="36" cy="45" rx="6" ry="5" fill="#7c2d12" stroke="#1f2937" strokeWidth="2" />;
    case "cheer":
      return <path d="M 28,42 Q 36,53 44,42 Z" fill="#7c2d12" stroke="#1f2937" strokeWidth="2.5" strokeLinejoin="round" />;
    case "watch":
      return <circle cx="36" cy="45" r="2.8" fill="#1f2937" />;
    case "think":
      return <path d="M 32,45 L 40,44" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" />;
    case "shrug":
      return <path d="M 31,46 Q 36,43 41,46" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" fill="none" />;
    default:
      return <path d="M 31,42 Q 36,47 41,42" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" fill="none" />;
  }
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === "cheer" || mood === "munch") {
    // happy closed arcs
    return (
      <g stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M 23,34 Q 28,29 33,34" />
        <path d="M 39,34 Q 44,29 49,34" />
      </g>
    );
  }
  // pupils: look down at the board while watching, up while thinking
  const dy = mood === "watch" ? 2 : mood === "think" ? -2 : 0;
  const dx = mood === "think" ? 1.5 : 0;
  return (
    <g>
      <circle cx="28" cy="33" r="6" fill="#ffffff" stroke="#1f2937" strokeWidth="2" />
      <circle cx="44" cy="33" r="6" fill="#ffffff" stroke="#1f2937" strokeWidth="2" />
      <g className="pip-pupils">
        <circle cx={28 + dx} cy={33 + dy} r="2.6" fill="#1f2937" />
        <circle cx={44 + dx} cy={33 + dy} r="2.6" fill="#1f2937" />
        <circle cx={29.2 + dx} cy={31.6 + dy} r="0.9" fill="#ffffff" />
        <circle cx={45.2 + dx} cy={31.6 + dy} r="0.9" fill="#ffffff" />
      </g>
      <rect className="pip-lids" x="20" y="25" width="32" height="16" fill="#10b981" />
    </g>
  );
}

export default function Companion({ mood, pulse, children }: CompanionProps) {
  const armsUp = mood === "cheer";
  return (
    <div className="flex items-end gap-3" data-testid="companion" data-mood={mood}>
      <div
        aria-hidden="true"
        key={`${mood}-${pulse}`}
        className={`pip pip-${mood} shrink-0`}
        style={{ width: 88, height: 88, filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.18))" }}
      >
        <svg aria-hidden="true" width="88" height="88" viewBox="0 0 72 72" fill="none">
          <ellipse cx="36" cy="66" rx="14" ry="4" fill="rgba(0,0,0,0.22)" />
          {/* arms */}
          <g stroke="#047857" strokeWidth="4" strokeLinecap="round">
            {armsUp ? (
              <>
                <path d="M 19,38 L 9,22" />
                <path d="M 53,38 L 63,22" />
              </>
            ) : (
              <>
                <path d="M 19,42 L 12,50" />
                <path d="M 53,42 L 60,50" />
              </>
            )}
          </g>
          <circle cx="26" cy="62" r="5.5" fill="#E69F00" stroke="#9a5b00" strokeWidth="2" />
          <circle cx="46" cy="62" r="5.5" fill="#E69F00" stroke="#9a5b00" strokeWidth="2" />
          <rect x="18" y="16" width="36" height="46" rx="18" fill="#10b981" stroke="#047857" strokeWidth="3.5" />
          <circle cx="24" cy="42" r="3.5" fill="#f9c0c0" />
          <circle cx="48" cy="42" r="3.5" fill="#f9c0c0" />
          <Eyes mood={mood} />
          <Mouth mood={mood} />
          <path d="M 32,15 L 36,5 L 40,15 Z" fill="#F0E442" stroke="#9a8a00" strokeWidth="1.5" />
          {mood === "think" && (
            <g fill="#56B4E9" stroke="#1f2937" strokeWidth="1">
              <circle cx="58" cy="14" r="2" />
              <circle cx="64" cy="8" r="3" />
            </g>
          )}
        </svg>
      </div>
      {children !== undefined && (
        <div
          className="relative flex-1 rounded-3xl border-3 border-amber-300 bg-amber-50 px-5 py-3 text-amber-950"
          style={{ boxShadow: "0 6px 12px rgba(230,159,0,0.12)" }}
        >
          {/* the bubble's tail, pointing at Pip */}
          <span
            aria-hidden="true"
            className="absolute -left-3 bottom-5 h-5 w-5 rotate-45 border-b-3 border-l-3 border-amber-300 bg-amber-50"
          />
          <div className="relative">{children}</div>
        </div>
      )}
    </div>
  );
}
