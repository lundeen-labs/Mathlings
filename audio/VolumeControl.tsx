import { useState } from "react";
import { stepVolume, VOLUME_STEPS } from "./volume";

/**
 * The sound button for a screen corner: one 56 px speaker button that opens the full control below it
 * (mute, quieter, the level bars, louder) and closes again when tapped. One button keeps the corner
 * clear on a phone, where four controls would cover the board.
 *
 * Inputs: as VolumeControl, plus `align` (which side the panel opens toward). Returns the button and,
 * while open, the panel.
 */
export function SoundButton({
  on,
  volume,
  onChange,
  align = "right",
}: {
  on: boolean;
  volume: number;
  onChange: (next: { on: boolean; volume: number }) => void;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false); // whether the panel is showing
  return (
    <div className="relative" data-testid="sound-button-wrap">
      {/* The speaker: shows muted or on, and opens or closes the panel. */}
      <button
        type="button"
        data-testid="sound-button"
        aria-expanded={open} // tells a screen reader the panel's state
        aria-label={on ? "Sound settings, sound on" : "Sound settings, sound off"}
        onClick={() => setOpen((v) => !v)} // toggle the panel
        className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-2 border-jg-ink/60 bg-white/80 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm"
      >
        <SpeakerIcon muted={!on} />
      </button>
      {open && (
        // The full control, floating below the speaker so it covers nothing until asked for.
        // On a sideways phone the button sits near the left edge, so the panel always opens to the right there.
        <div className={`absolute top-full z-50 mt-2 ${align === "right" ? "right-0 short:right-auto short:left-0" : "left-0"} rounded-3xl bg-white/85 p-2 shadow-lg backdrop-blur-sm`}>
          <VolumeControl on={on} volume={volume} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

/**
 * The always-visible sound control: a mute button, a quieter button and a louder button, with five
 * bars showing the level (bars, not a number, so a pre-reader can see it). Every button is at least
 * 56 px, labelled for screen readers, and shows its state with an icon as well as colour.
 *
 * Inputs: `on` (sound on or muted), `volume` (0..1), and `onChange`, called with the new pair.
 * Returns the control; it changes nothing itself (the shell saves the settings and sets the volume).
 */
export function VolumeControl({
  on,
  volume,
  onChange,
}: {
  on: boolean;
  volume: number;
  onChange: (next: { on: boolean; volume: number }) => void;
}) {
  const bars = VOLUME_STEPS.filter((step) => step <= volume + 1e-9).length; // how many of the five bars are lit
  const button =
    "flex h-14 min-w-14 cursor-pointer items-center justify-center rounded-full border-2 border-jg-ink/60 bg-white/80 px-2 text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.25)] backdrop-blur-sm transition-transform duration-100 active:translate-y-0.5 disabled:cursor-default disabled:opacity-40"; // one shared look

  return (
    <fieldset data-testid="volume-control" className="m-0 flex items-center gap-1.5 border-0 p-0">
      <legend className="sr-only">Sound</legend> {/* names the group for screen readers */}
      {/* Mute or unmute; the icon shows the state (speaker with waves, or with a cross). */}
      <button
        type="button"
        data-testid="volume-mute"
        aria-pressed={!on} // pressed = muted
        aria-label={on ? "Turn sound off" : "Turn sound on"}
        onClick={() => onChange({ on: !on, volume })} // flip mute, keep the level
        className={button}
      >
        <SpeakerIcon muted={!on} />
      </button>
      {/* One step quieter; disabled at the quietest step or while muted. */}
      <button
        type="button"
        data-testid="volume-down"
        aria-label="Quieter"
        disabled={!on || volume <= VOLUME_STEPS[0] + 1e-9}
        onClick={() => onChange({ on, volume: stepVolume(volume, -1) })} // one step down
        className={button}
      >
        <span aria-hidden="true" className="text-2xl font-black leading-none">−</span>
      </button>
      {/* The level as five bars, growing taller from left to right. */}
      {/* the level for screen readers, as a native meter in percent (0 while muted) */}
      <meter className="sr-only" aria-label="Volume" min={0} max={100} value={on ? Math.round(volume * 100) : 0} />
      <span aria-hidden="true" className="flex h-14 items-end gap-0.5 rounded-full bg-white/60 px-2 pb-3 backdrop-blur-sm">
        {VOLUME_STEPS.map((step, i) => (
          <span
            key={step}
            className="block w-1.5 rounded-sm border border-jg-ink/70"
            style={{ height: 8 + i * 5, background: on && i < bars ? "var(--color-jg-ink)" : "transparent" }} // lit bars are filled, unlit are outlines
          />
        ))}
      </span>
      {/* One step louder; disabled at full volume or while muted. */}
      <button
        type="button"
        data-testid="volume-up"
        aria-label="Louder"
        disabled={!on || volume >= VOLUME_STEPS[VOLUME_STEPS.length - 1] - 1e-9}
        onClick={() => onChange({ on, volume: stepVolume(volume, 1) })} // one step up
        className={button}
      >
        <span aria-hidden="true" className="text-2xl font-black leading-none">+</span>
      </button>
    </fieldset>
  );
}

/** A speaker drawn in SVG: with sound waves when on, with a cross when muted (shape, not colour, says which). */
function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /> {/* the speaker body */}
      {muted ? (
        <path d="M17 9l5 6M22 9l-5 6" /> // a cross: muted
      ) : (
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" /> // two waves: sound on
      )}
    </svg>
  );
}
