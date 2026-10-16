/**
 * Free play — the picker and the open board. Reached from the world map's "Free
 * play" button; nothing on either screen is graded, timed or saved.
 *   picker  → choose one of the five manipulatives → board
 *   board   → Clear (a fresh, empty board) · Back (to the picker)
 *   picker  → Back to the map
 */

import { useId, useState } from "react";
import SandboxBoard from "./SandboxBoard";
import { SANDBOX_BOARDS, type SandboxKind } from "./boards";

export interface SandboxViewProps {
  reducedMotion: boolean;
  calmMode: boolean;
  /** Leave free play for the world map. */
  onExit: () => void;
}

const bigButton =
  "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-3 px-6 text-xl font-black transition-transform duration-100 hover:scale-105 active:translate-y-0.5";
const primaryButton = `${bigButton} border-[#00456b] bg-[#0072B2] text-white`;
const secondaryButton = `${bigButton} border-[#1f2937] bg-white text-[#1f2937]`;

export default function SandboxView({ reducedMotion, calmMode, onExit }: SandboxViewProps) {
  const [kind, setKind] = useState<SandboxKind | null>(null);
  // Bumped by Clear: the board is keyed on it, so it remounts with a fresh scene.
  const [fresh, setFresh] = useState(0);
  const uid = useId();

  if (kind === null) {
    return (
      <section data-testid="sandbox-picker" aria-labelledby={`${uid}-picker`} className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id={`${uid}-picker`} className="m-0 text-3xl font-black">
            Free play
          </h1>
          <button type="button" data-testid="sandbox-exit" onClick={onExit} className={secondaryButton}>
            <span aria-hidden="true">←</span>
            Back to the map
          </button>
        </div>
        <p className="m-0 text-xl font-bold">Pick something to play with. Build anything you like!</p>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
          {SANDBOX_BOARDS.map((b) => (
            <li key={b.kind}>
              <button
                type="button"
                data-testid={`sandbox-pick-${b.kind}`}
                onClick={() => {
                  setFresh(0);
                  setKind(b.kind);
                }}
                className="flex min-h-24 w-full cursor-pointer items-center gap-4 rounded-3xl border-3 border-[#0072B2] bg-white p-4 text-left transition-transform duration-100 hover:scale-[1.02] active:translate-y-0.5"
              >
                <span aria-hidden="true" className="text-5xl">
                  {b.icon}
                </span>
                <span className="flex flex-col">
                  <span className="text-2xl font-black text-[#1f2937]">{b.title}</span>
                  <span className="text-lg font-bold text-[#1f2937]">{b.blurb}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const info = SANDBOX_BOARDS.find((b) => b.kind === kind) ?? SANDBOX_BOARDS[0];
  return (
    <section data-testid="sandbox" aria-labelledby={`${uid}-board`} className="mx-auto flex max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" data-testid="sandbox-back" onClick={() => setKind(null)} className={secondaryButton}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        <h1 id={`${uid}-board`} className="m-0 text-3xl font-black">
          <span aria-hidden="true">{info.icon} </span>
          {info.title}
        </h1>
        <button type="button" data-testid="sandbox-clear" onClick={() => setFresh((n) => n + 1)} className={primaryButton}>
          <span aria-hidden="true">🧹</span>
          Clear
        </button>
      </div>
      <SandboxBoard key={`${kind}-${fresh}`} kind={kind} reducedMotion={reducedMotion} calmMode={calmMode} />
    </section>
  );
}
