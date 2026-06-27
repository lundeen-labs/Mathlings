import type { Grade } from "../kernel";

export interface FeedbackBeatProps {
  grade: Grade;
  /** First-try success vs. worked-out-after-misses — drives the process-praise copy. */
  firstTry: boolean;
  reducedMotion: boolean;
  calmMode: boolean;
  /** Tap-to-continue — cuts the celebration beat short (→ machine.skipBeat). */
  onContinue: () => void;
}

/**
 * The celebration beat — the moment that was previously never visible. Today the
 * old `ActivityPlayer` called `onComplete` synchronously on a correct answer, so
 * the next activity swapped in the same React tick and this acknowledgement never
 * rendered ("flashcard feel"). The machine now holds a `celebrating` phase long
 * enough for this to be seen; tap-to-continue can cut it short (never a forced wait).
 *
 * Copy is **process praise** only (Dweck — praise effort/strategy, never ability):
 * a first-try success says "You did it.", a worked-out-after-misses success says
 * "You worked it out!". Feedback is color **and** icon (a green ✓), never color
 * alone (spec §11). Under reduced-motion or calm mode there is no animation — just
 * the static message; the real juice (particles/burst) is a later task and is
 * gated behind the `data-burst` flag here.
 */
export function FeedbackBeat({
  firstTry,
  reducedMotion,
  calmMode,
  onContinue,
}: FeedbackBeatProps) {
  const quiet = reducedMotion || calmMode;
  const message = firstTry ? "Yes! You did it." : "You worked it out!";

  return (
    <div
      role="status"
      data-feedback="celebrating"
      data-burst={quiet ? "off" : "on"}
      className="flex flex-col items-center justify-center gap-4 py-6"
    >
      <p
        style={{ color: "var(--color-correct)" }}
        className="text-2xl font-extrabold flex items-center gap-2 m-0"
      >
        <span aria-hidden="true" className="text-3xl">
          ✓
        </span>
        {message}
      </p>
      <button
        type="button"
        data-testid="beat-continue"
        aria-label="Keep going"
        onClick={onContinue}
        className="flex items-center justify-center min-w-40 min-h-14 px-8 rounded-2xl border-3 border-emerald-600 bg-emerald-400 text-emerald-950 text-xl font-black cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
      >
        Keep going
        <span aria-hidden="true" className="ml-2 text-2xl">
          →
        </span>
      </button>
    </div>
  );
}

export default FeedbackBeat;
