import { useCallback, useEffect, useState } from "react";
import type { Activity } from "../core/types";
import type { Grade } from "./kernel";
import { getRenderer } from "./registry";
import { useActivityMachine } from "./useActivityMachine";
import { FeedbackBeat } from "./feedback/FeedbackBeat";
import { HintPanel } from "./feedback/HintPanel";
import { CorrectionPanel } from "./feedback/CorrectionPanel";
import { selectHint } from "./hints";
import { effectiveLevel } from "./cpa";
import { correctionFor } from "../content/misconceptions";
import { speakPrompt, speakText, stopSpeaking, getActivityPromptText } from "../audio/narration";

export interface ActivityPlayerProps {
  activity: Activity;
  reducedMotion: boolean;
  audioEnabled: boolean;
  /** Calm mode — shortens the celebration beat and suppresses motion in the beat. */
  calmMode: boolean;
  /**
   * P(known) for this activity's primary skill, from the live mastery model. Feeds
   * the CPA progression policy (a confident learner is shown a more abstract
   * presentation); `undefined` leaves the authored level untouched.
   */
  skillMastery?: number;
  /**
   * Called once the child answers correctly, with the winning grade and whether
   * it was a first-try success. `firstTry` is the real mastery signal: a correct
   * answer that followed one or more misses is a slip, so the mastery engine must
   * treat it as not-yet-known rather than a clean success.
   *
   * Critically, this fires only after the celebration **beat** (the machine holds
   * `celebrating` for `CELEBRATE_MS` before `advancing`), so the feedback is seen
   * before the next activity swaps in — the fix for the "flashcard feel" bug.
   */
  onComplete: (grade: Grade, firstTry: boolean) => void;
}

/**
 * Mounts the registered renderer for `activity` and drives it through the activity
 * lifecycle via `useActivityMachine` (which owns grading, chimes, the celebration
 * timer, and the single `onComplete` call). This component owns the chrome: prompt
 * narration, the speaker button, the renderer-missing fallback, and the phase-driven
 * UI (a held celebration beat + a minimal hint panel). Feedback is color **and**
 * icon, never a buzzer (spec §11); a miss never auto-solves (spec §8).
 */
export function ActivityPlayer({
  activity,
  reducedMotion,
  audioEnabled,
  calmMode,
  skillMastery,
  onComplete,
}: ActivityPlayerProps) {
  const [speaking, setSpeaking] = useState(false);
  // "Show me with blocks" — the child can drop the presentation to concrete on
  // demand (spec §4.3). Resets per activity because App keys this component on id.
  const [forcedConcrete, setForcedConcrete] = useState(false);
  const machine = useActivityMachine({ activity, audioEnabled, reducedMotion, calmMode, onComplete });
  const Renderer = getRenderer(activity.type);

  // Narrate prompt on mount/load.
  useEffect(() => {
    if (audioEnabled) {
      speakPrompt(activity);
      setSpeaking(true);
      // Turn off the speaking animation indicator after a generic duration.
      const timer = setTimeout(() => setSpeaking(false), 3000);
      return () => {
        clearTimeout(timer);
        stopSpeaking();
      };
    }
  }, [activity, audioEnabled]);

  const handleSpeakerClick = useCallback(() => {
    speakPrompt(activity);
    setSpeaking(true);
    setTimeout(() => setSpeaking(false), 3000);
  }, [activity]);

  if (!Renderer) {
    // Safe fallback for an unregistered activity type (spec §17).
    return (
      <div role="alert" data-testid="renderer-missing">
        This activity isn’t ready yet.
      </div>
    );
  }

  const promptText = getActivityPromptText(activity);
  const { phase } = machine;
  // While celebrating, hide the manipulative so the child can't re-answer mid-beat.
  const showRenderer = phase.name !== "celebrating";

  // Live miss count drives both the CPA fallback and the hint rung.
  const missCount =
    phase.name === "awaitingAttempt" || phase.name === "hinting" || phase.name === "diagnosing"
      ? phase.missCount
      : 0;
  // Effective presentation level: authored start, nudged by mastery, dropped toward
  // concrete on repeated misses or on demand. Renderers branch their visual layer on it.
  const cpaLevel = effectiveLevel({ authored: activity.cpa, skillMastery, missCount, forcedConcrete });

  // Graduated hint + misconception correction for the current rung (hinting only).
  const hint = phase.name === "hinting" ? selectHint(activity, phase.step) : null;
  const correction = phase.name === "hinting" ? correctionFor(phase.misconceptionTag) : undefined;
  const speak = audioEnabled ? speakText : undefined;

  return (
    <section aria-label="activity" data-cpa={activity.cpa} className="flex flex-col gap-6">
      {/* Dynamic Instruction Narration Bar */}
      <div
        className="flex items-center gap-4 p-4 rounded-2xl border-3 border-amber-200 bg-amber-50"
        style={{
          boxShadow: "0 6px 12px rgba(245, 158, 11, 0.08)",
        }}
      >
        {audioEnabled && (
          <button
            type="button"
            data-testid="audio-speak-btn"
            aria-label="Listen to the instructions"
            onClick={handleSpeakerClick}
            className={`flex items-center justify-center w-14 h-14 rounded-full border-3 border-amber-600 bg-amber-400 text-amber-950 font-black cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95 ${
              speaking ? "animate-pulse" : ""
            }`}
          >
            <span aria-hidden="true" className="text-2xl">
              🔊
            </span>
          </button>
        )}
        <p className="text-lg font-black text-amber-950 leading-snug m-0">{promptText}</p>
      </div>

      {/* Main Interactive Renderer Canvas — interactive in every phase except the beat. */}
      {showRenderer && (
        <div
          className="p-6 rounded-3xl border-3 border-gray-200 bg-white"
          style={{
            boxShadow: "0 8px 16px rgba(0, 0, 0, 0.04)",
          }}
        >
          <Renderer
            activity={activity}
            reducedMotion={reducedMotion}
            onAnswer={machine.commit}
            cpaLevel={cpaLevel}
            hintHighlight={hint?.highlight}
          />
        </div>
      )}

      {/* Phase-driven feedback. */}
      {phase.name === "celebrating" && (
        <FeedbackBeat
          grade={phase.grade}
          firstTry={phase.firstTry}
          reducedMotion={reducedMotion}
          calmMode={calmMode}
          onContinue={machine.skipBeat}
        />
      )}

      {phase.name === "hinting" && (
        <div className="flex flex-col items-stretch gap-3">
          {/* Name the misconception first (when one was diagnosed) — spec §8. The
              correction speaks; the hint below is captioned + replayable to avoid
              two voices talking over each other. */}
          {correction && (
            <CorrectionPanel
              correction={correction}
              audioEnabled={audioEnabled}
              onSpeak={speak}
              onReplay={audioEnabled ? () => speakText(correction.speech) : undefined}
            />
          )}
          {hint && (
            <HintPanel
              hint={hint}
              audioEnabled={audioEnabled}
              onSpeak={correction ? undefined : speak}
              onReplay={audioEnabled ? () => speakText(hint.speech) : undefined}
            />
          )}
          {/* Drop the presentation to concrete on demand (spec §4.3). */}
          {cpaLevel !== "concrete" && (
            <button
              type="button"
              data-testid="drop-to-concrete"
              onClick={() => setForcedConcrete(true)}
              className="self-center px-4 py-2 rounded-xl border-3 border-sky-400 bg-sky-100 text-sky-950 font-bold cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              <span aria-hidden="true">🧱 </span>Show me with blocks
            </button>
          )}
        </div>
      )}
    </section>
  );
}
