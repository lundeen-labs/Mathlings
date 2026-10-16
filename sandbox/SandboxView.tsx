/**
 * Free play — the picker and the open board. Reached from the world map's "Free
 * play" button; nothing on either screen is graded, timed or saved.
 *   picker  → choose one of the five manipulatives → board
 *   board   → Clear (a fresh, empty board) · Back (to the picker)
 *   picker  → Back to the map
 */

import { type CSSProperties, useId, useState } from "react";
import { HostSpeech, jungleButton } from "../game/environment/ui";
import SandboxBoard from "./SandboxBoard";
import { SANDBOX_BOARDS, type SandboxKind } from "./boards";

export interface SandboxViewProps {
  reducedMotion: boolean;
  calmMode: boolean;
  /** Leave free play for the world map. */
  onExit: () => void;
}

const primaryButton = jungleButton.primary;
const secondaryButton = jungleButton.secondary;

export default function SandboxView({ reducedMotion, calmMode, onExit }: SandboxViewProps) {
  const [kind, setKind] = useState<SandboxKind | null>(null);
  // Bumped by Clear: the board is keyed on it, so it remounts with a fresh scene.
  const [fresh, setFresh] = useState(0);
  const uid = useId();

  if (kind === null) {
    return (
      <section data-testid="sandbox-picker" aria-labelledby={`${uid}-picker`} className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id={`${uid}-picker`} className="jg-plaque m-0 px-6 py-1 text-3xl font-black">
            Free play
          </h1>
          <button type="button" data-testid="sandbox-exit" data-wiggle="" onClick={onExit} className={secondaryButton}>
            <span aria-hidden="true">←</span>
            Back to the map
          </button>
        </div>
        <HostSpeech animal="palette" state="welcome" size={120} reducedMotion={reducedMotion} calm={calmMode} testid="sandbox-host">
          <p className="m-0 text-xl font-bold">
            Hello, I&apos;m Palette! Pick something to play with and build anything you like. Nothing here is marked.
          </p>
        </HostSpeech>
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
          {SANDBOX_BOARDS.map((b, i) => (
            <li key={b.kind} className="jg-card-in" style={{ "--i": i } as CSSProperties}>
              <button
                type="button"
                data-testid={`sandbox-pick-${b.kind}`}
                data-wiggle=""
                onClick={() => {
                  setFresh(0);
                  setKind(b.kind);
                }}
                className="jg-btn flex min-h-24 w-full cursor-pointer items-center gap-4 rounded-[26px] border-[3px] border-jg-ink bg-white p-4 text-left text-jg-ink"
              >
                <span aria-hidden="true" className="text-5xl">
                  {b.icon}
                </span>
                <span className="flex flex-col">
                  <span className="text-2xl font-black">{b.title}</span>
                  <span className="text-lg font-bold">{b.blurb}</span>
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
        <button type="button" data-testid="sandbox-back" data-wiggle="" onClick={() => setKind(null)} className={secondaryButton}>
          <span aria-hidden="true">←</span>
          Back
        </button>
        <h1 id={`${uid}-board`} className="jg-plaque m-0 px-6 py-1 text-3xl font-black">
          <span aria-hidden="true">{info.icon} </span>
          {info.title}
        </h1>
        <button type="button" data-testid="sandbox-clear" data-wiggle="" onClick={() => setFresh((n) => n + 1)} className={primaryButton}>
          <span aria-hidden="true">🧹</span>
          Clear
        </button>
      </div>
      <SandboxBoard key={`${kind}-${fresh}`} kind={kind} reducedMotion={reducedMotion} calmMode={calmMode} />
    </section>
  );
}
