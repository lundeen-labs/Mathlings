/**
 * The one-time grown-up screen that asks for the child's name (expansion-plan §3 and Wave A).
 *
 * A text field checked with `checkName` (a refusal shows its sentence from NAME_PROBLEM_TEXT), the
 * optional NameRecorder, Save and Skip, and the plain sentence "Your child's name stays on this device."
 * The view stores nothing itself: Save hands the cleaned name and the kept recording (or null) to
 * `onSave`, Skip calls `onSkip`, and the app decides where they go. The field has no form `name`,
 * no form action and autocomplete off, so the name never lands in a URL or the browser's saved entries.
 * It fits one phone screen in portrait and, with the `short:` variant, in landscape, with no scrolling.
 */
import { type FormEvent, useId, useState } from "react";
import { jungleButton } from "../game/environment/ui";
import type { NameAudioRow } from "../persistence/db";
import NameRecorder from "./NameRecorder";
import { checkName, NAME_PROBLEM_TEXT } from "./profile";

/** The privacy sentence the screen always shows (expansion-plan §3). */
export const NAME_PRIVACY_TEXT = "Your child's name stays on this device.";

export interface NameViewProps {
  /** Called with the cleaned name and the kept recording (null when none) when the grown-up saves. */
  onSave: (name: string, audio: NameAudioRow | null) => void;
  /** Called when the grown-up chooses not to enter a name now. */
  onSkip: () => void;
  /** A name already stored, to change it from the Grown-ups area (empty on first launch). */
  initialName?: string;
  /** A recording already stored, to replay, replace or delete it. */
  initialAudio?: NameAudioRow | null;
  /** The words on the skip button ("Skip for now" on first launch, "Back" when a grown-up is editing). */
  skipLabel?: string;
  /** Editing a saved name: show a Remove button that takes the name and its recording off the device. */
  onRemove?: () => void;
}

/**
 * The name screen described above. Props: the save and skip callbacks and the optional stored values.
 * Returns the screen; holds the typed text, the refusal sentence and the kept recording in local state.
 */
export default function NameView({ onSave, onSkip, initialName = "", initialAudio = null, skipLabel = "Skip for now", onRemove }: NameViewProps) {
  const [text, setText] = useState(initialName); // what the grown-up has typed
  const [problem, setProblem] = useState(""); // the refusal sentence, empty when there is none
  const [audio, setAudio] = useState<NameAudioRow | null>(initialAudio); // the kept recording
  const fieldId = useId(); // ties the label to the field
  const problemId = useId(); // ties the refusal sentence to the field

  /**
   * Check the typed name and save it, or show why it was refused.
   * Input: the form's submit event. Effects: calls onSave with the cleaned name, or sets the refusal.
   */
  function save(event: FormEvent): void {
    event.preventDefault(); // never submit the form anywhere (no URL, no reload)
    const check = checkName(text); // the name rules
    if (!check.ok) {
      setProblem(NAME_PROBLEM_TEXT[check.problem]); // say what to change
      return; // nothing saved
    }
    setProblem(""); // no refusal any more
    onSave(check.name, audio); // the app stores the cleaned name and the recording
  }

  return (
    <div data-testid="name-view" className="mx-auto flex h-full min-h-0 w-full max-w-xl flex-col justify-center gap-3 px-4 py-3 text-jg-ink compact:gap-1! compact:py-1! short:max-w-3xl short:gap-1 short:py-1"> {/* the whole screen, centred, never taller than its room */}
      <header className="self-center rounded-2xl bg-white/85 px-3 py-1 text-center"> {/* the screen's title and the privacy sentence, on a see-through card so they read over the painting */}
        <h1 className="m-0 text-2xl font-black compact:text-xl! short:text-xl">What is your child's name?</h1> {/* the question */}
        <p data-testid="name-privacy" className="m-0 text-base font-bold compact:text-sm! short:text-sm">{NAME_PRIVACY_TEXT}</p> {/* the privacy promise */}
      </header>
      <form noValidate onSubmit={save} className="jg-plaque flex flex-col gap-3 px-4 py-3 compact:gap-1! compact:py-2! short:grid short:grid-cols-2 short:gap-x-4 short:gap-y-1 short:py-2"> {/* one column upright, two side by side on a sideways phone */}
        <div className="flex min-w-0 flex-col gap-1"> {/* the name field with its label and refusal */}
          <label htmlFor={fieldId} className="text-base font-black short:text-sm">Child's name</label> {/* the field's label */}
          <input
            id={fieldId} // matched by the label
            data-testid="name-input" // found by tests
            type="text" // plain text
            autoComplete="off" // the browser does not keep the name in its saved entries
            autoCapitalize="words" // a capital at the start of each part on a phone keyboard
            spellCheck={false} // no red underline under unusual names
            aria-invalid={problem ? true : undefined} // marked wrong while a refusal shows
            aria-describedby={problem ? problemId : undefined} // the refusal is read with the field
            value={text} // what has been typed
            onChange={(e) => setText(e.target.value)} // keep it as it is typed
            className="min-h-14 w-full rounded-2xl border-[3px] border-jg-ink bg-white px-4 text-2xl font-black text-jg-ink" // a big, 56 px tall field
          />
          <output id={problemId} data-testid="name-problem" aria-live="polite" className="m-0 block min-h-6 text-base font-black text-jg-ink short:text-sm"> {/* the refusal sentence, read out when it appears */}
            {problem ? <span aria-hidden="true">↻ </span> : null} {/* a try-again sign beside the words, not colour alone */}
            {problem} {/* the sentence itself */}
          </output>
        </div>
        <NameRecorder value={audio} onChange={setAudio} /> {/* the optional recording of how the name is said */}
        <div className="flex flex-wrap justify-center gap-2 compact:flex-nowrap! short:col-span-2"> {/* Save and Skip (and Remove when editing), across both columns on a sideways phone; narrower padding keeps them on one row on a small upright phone */}
          <button type="submit" data-testid="name-save" data-wiggle="" className={`${jungleButton.primary} compact:px-3! compact:text-base!`}>Save</button> {/* check and save the name */}
          <button type="button" data-testid="name-skip" data-wiggle="" onClick={onSkip} className={`${jungleButton.secondary} compact:px-3! compact:text-base!`}>{skipLabel}</button> {/* go on without a name (or, when editing, leave it as it was) */}
          {onRemove && <button type="button" data-testid="name-remove" data-wiggle="" onClick={onRemove} className={`${jungleButton.secondary} compact:px-3! compact:text-base!`}>Remove</button>} {/* editing: take the name and its recording off the device */}
        </div>
      </form>
    </div>
  );
}
