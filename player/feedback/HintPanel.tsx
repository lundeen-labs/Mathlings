import { useEffect } from "react";
import type { ResolvedHint } from "../../content/hintLibrary";

export interface HintPanelProps {
  hint: ResolvedHint;
  /** When true, the hint's `speech` is spoken on mount / whenever the step changes. */
  audioEnabled: boolean;
  /** Replay the spoken hint (rendered as a 🔊 button). */
  onReplay?: () => void;
  /**
   * The speaker. Injected (not imported) so the panel stays decoupled from the
   * Web Speech / Howler layer — tests pass a `vi.fn()`, production passes a bound
   * narration call. When omitted, auto-speak is a no-op (the panel still renders).
   */
  onSpeak?: (text: string) => void;
}

/**
 * Presentational hint surface for the graduated-hint ladder (spec §8). It renders
 * the *already-resolved* hint for the current rung — it does NOT pick the rung
 * (that's the lifecycle's `ladderStep`) and is NOT yet wired into `ActivityPlayer`
 * (integration is a later step); this is built and unit-tested standalone.
 *
 * A11y: `role="status"` (the panel is a live region for the spoken/captioned
 * hint), `data-hint-step` exposes the current rung for tests + styling. Feedback
 * is icon **and** text (color+icon, never color alone — spec §11). Pre-readers get
 * the `speech` auto-spoken on mount/step-change (via the injected `onSpeak`) plus a
 * 🔊 replay control labelled "Hear the hint".
 *
 * For the `worked` rung the `workedExample.steps` render as an ordered list with a
 * trailing "Now you try" cue — the only rung allowed to reveal the answer, and one
 * the lifecycle gates behind `WORKED_EXAMPLE_THRESHOLD`.
 */
export function HintPanel({ hint, audioEnabled, onReplay, onSpeak }: HintPanelProps) {
  // Auto-speak on mount and whenever the rung's spoken text changes. Decoupled
  // from any concrete speech engine via the injected `onSpeak`.
  useEffect(() => {
    if (audioEnabled && onSpeak) onSpeak(hint.speech);
    // Re-speak when the spoken content changes (i.e. the child climbed a rung).
  }, [audioEnabled, onSpeak, hint.speech]);

  const isWorked = hint.step === "worked" && hint.workedExample !== undefined;

  return (
    // biome-ignore lint/a11y/useSemanticElements: <output> only allows phrasing content, and this live region holds block children.
    <div
      role="status"
      data-testid="hint-panel"
      data-hint-step={hint.step}
      className="flex flex-col items-center gap-3 py-4 px-5 rounded-2xl bg-sky-50 border-3 border-sky-300 max-w-md mx-auto"
    >
      <p className="text-lg font-bold flex items-center gap-2 m-0 text-sky-950">
        <span aria-hidden="true" className="text-2xl">
          {hint.icon}
        </span>
        <span>{hint.caption}</span>
      </p>

      {isWorked && (
        <ol className="list-decimal list-inside text-left text-base text-sky-900 m-0 self-stretch flex flex-col gap-1">
          {hint.workedExample!.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}

      {onReplay && (
        <button
          type="button"
          data-testid="hint-replay"
          aria-label="Hear the hint"
          onClick={onReplay}
          className="flex items-center justify-center min-w-12 min-h-12 rounded-full border-3 border-sky-400 bg-sky-200 text-sky-900 text-xl cursor-pointer transition-all duration-150 hover:scale-105 active:scale-95"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      )}
    </div>
  );
}
