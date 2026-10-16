import { useCallback, useEffect, useReducer, useRef, useState } from "react";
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
import { narrationDurationMs, speakPrompt, speakText, stopSpeaking } from "../audio/narration";
import Companion from "../game/Companion";
import { INITIAL_COMPANION, REACTION_MS, isTransient, reduceCompanion } from "../game/mood";
import { praiseFor, storyFor } from "../game/story";
import type { SceneEvent } from "../interaction/scene";
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";

/** Silence left after a spoken praise line before the next activity swaps in. */
const PRAISE_BREATH_MS = 400;
/** The celebration never holds longer than this, however long the praise clip. */
const PRAISE_HOLD_CAP_MS = 8000;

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
  // Spoken praise is heard in full: the celebration beat stays up for the praise
  // clip's length (plus a breath) when the sprite knows it. Unknown length (the
  // on-device voice fallback) leaves the normal beat.
  const beatHoldMs = useCallback(
    (firstTry: boolean) => {
      if (!audioEnabled) return 0;
      const clipMs = narrationDurationMs(praiseFor(activity, firstTry));
      return clipMs === null ? 0 : Math.min(clipMs + PRAISE_BREATH_MS, PRAISE_HOLD_CAP_MS);
    },
    [activity, audioEnabled],
  );
  const machine = useActivityMachine({ activity, audioEnabled, reducedMotion, calmMode, beatHoldMs, onComplete });
  const Renderer = getRenderer(activity.type);

  // Pip the companion: base mood follows the lifecycle, transient reactions follow
  // the child's hands (pickup / land / back home), then settle after a beat.
  const [pip, pipDispatch] = useReducer(reduceCompanion, INITIAL_COMPANION);
  useEffect(() => {
    pipDispatch({ type: "phase", phase: machine.phase.name });
  }, [machine.phase.name]);
  useEffect(() => {
    if (!isTransient(pip.mood)) return;
    const id = setTimeout(() => pipDispatch({ type: "settle" }), REACTION_MS);
    return () => clearTimeout(id);
  }, [pip.mood, pip.pulse]);
  const onSceneEvent = useCallback((ev: SceneEvent) => pipDispatch({ type: "scene", ev }), []);

  // Misses on this item drive both the CPA fallback and the hint rung. The
  // celebrating/advancing phases carry no miss count, so the peak is held for the
  // item: a child who dropped from abstract to pictorial celebrates on the board
  // they solved it on, instead of the tier snapping back mid-beat. (App keys this
  // component on the activity id, so the peak resets per item.)
  const livePhase = machine.phase;
  const phaseMisses =
    livePhase.name === "awaitingAttempt" || livePhase.name === "hinting" || livePhase.name === "diagnosing"
      ? livePhase.missCount
      : 0;
  const [peakMisses, setPeakMisses] = useState(0);
  if (phaseMisses > peakMisses) setPeakMisses(phaseMisses);
  const missCount = Math.max(phaseMisses, peakMisses);

  // A miss gives the board a small "not yet" nudge (motion-gated by CSS), so the
  // child sees the response where their eyes already are.
  const missSeen = useRef(0);
  const [nudging, setNudging] = useState(false);
  const liveMisses = machine.phase.name === "hinting" ? machine.phase.missCount : 0;
  useEffect(() => {
    if (liveMisses <= missSeen.current) return;
    missSeen.current = liveMisses;
    setNudging(true);
    const id = setTimeout(() => setNudging(false), 450);
    return () => clearTimeout(id);
  }, [liveMisses]);

  // Say the process praise as the celebration beat opens (the text is on screen too).
  const praiseFirstTry = machine.phase.name === "celebrating" ? machine.phase.firstTry : null;
  useEffect(() => {
    if (audioEnabled && praiseFirstTry !== null) void speakText(praiseFor(activity, praiseFirstTry));
  }, [activity, audioEnabled, praiseFirstTry]);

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

  const { phase } = machine;
  // Through the celebration the board stays up and celebrates (same mounted
  // renderer, so what the child built stays on screen), but it is inert: the child
  // cannot re-answer mid-beat, and the reducer ignores a COMMIT there anyway.
  const celebrating = phase.name === "celebrating" || phase.name === "advancing";

  // Effective presentation level: authored start, nudged by mastery, dropped toward
  // concrete on repeated misses or on demand. Renderers branch their visual layer on it.
  const cpaLevel = effectiveLevel({ authored: activity.cpa, skillMastery, missCount, forcedConcrete });
  // The ask follows what is on screen: story pieces, plain marks, or the sentence.
  const story = storyFor(activity, cpaLevel);

  // Graduated hint + misconception correction for the current rung (hinting only).
  // On the abstract pad there is no board, so the rung is re-said about the sentence
  // and the board-specific correction ("recount your hops") is held back; the
  // grade and its misconception tag are unchanged, only the words on screen differ.
  const onPad = cpaLevel === "abstract" && isSpatialActivity(activity);
  const rung = phase.name === "hinting" ? selectHint(activity, phase.step) : null;
  const hint = rung !== null && onPad ? abstractHint(activity, rung) : rung;
  const correction = phase.name === "hinting" && !onPad ? correctionFor(phase.misconceptionTag) : undefined;
  const speak = audioEnabled ? speakText : undefined;

  return (
    <section aria-label="activity" data-cpa={activity.cpa} data-cpa-level={cpaLevel} className="flex flex-col gap-4">
      {/* Pip asks for the favour: the instruction, in big text, in a speech bubble. */}
      <Companion mood={pip.mood} pulse={pip.pulse}>
        <div className="flex items-center gap-3">
          {audioEnabled && (
            <button
              type="button"
              data-testid="audio-speak-btn"
              aria-label="Listen to the instructions"
              onClick={handleSpeakerClick}
              className={`flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full border-3 border-amber-600 bg-amber-400 font-black text-amber-950 transition-all duration-200 hover:scale-105 active:scale-95 ${
                speaking ? "animate-pulse" : ""
              }`}
            >
              <span aria-hidden="true" className="text-2xl">
                🔊
              </span>
            </button>
          )}
          <p data-testid="story-ask" className="m-0 text-2xl font-black leading-snug">
            <span aria-hidden="true" className="mr-2">
              {story.icon}
            </span>
            {story.ask}
          </p>
        </div>
      </Companion>

      {/* A miss: name the misconception, then the graduated hint, ABOVE the board
          where the child is already looking (it used to land below the fold). */}
      {phase.name === "hinting" && (
        <div className="flex flex-col items-stretch gap-3">
          {correction && (
            <CorrectionPanel
              correction={correction}
              audioEnabled={audioEnabled}
              onSpeak={speak}
              onReplay={audioEnabled ? () => void speakText(correction.speech) : undefined}
            />
          )}
          {hint && (
            <HintPanel
              hint={hint}
              audioEnabled={audioEnabled}
              onSpeak={correction ? undefined : speak}
              onReplay={audioEnabled ? () => void speakText(hint.speech) : undefined}
            />
          )}
          {cpaLevel !== "concrete" && (
            <button
              type="button"
              data-testid="drop-to-concrete"
              onClick={() => setForcedConcrete(true)}
              className="self-center cursor-pointer rounded-xl border-3 border-sky-400 bg-sky-100 px-4 py-2 font-bold text-sky-950 transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              <span aria-hidden="true">🧱 </span>Show me with blocks
            </button>
          )}
        </div>
      )}

      <div className="relative">
        <div
          data-testid="board"
          data-celebrating={celebrating ? "true" : undefined}
          inert={celebrating}
          className={`rounded-3xl border-3 border-amber-200 bg-white p-4 sm:p-6 ${nudging ? "board-nudge" : ""}`}
          style={{ boxShadow: "0 8px 16px rgba(0, 0, 0, 0.05)" }}
        >
          <Renderer
            activity={activity}
            reducedMotion={reducedMotion}
            calmMode={calmMode}
            celebrating={celebrating}
            onAnswer={machine.commit}
            onSceneEvent={onSceneEvent}
            cpaLevel={cpaLevel}
            hintHighlight={hint?.highlight}
          />
        </div>

        {phase.name === "celebrating" && (
          <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-4">
            <div className="pointer-events-auto">
              <FeedbackBeat
                grade={phase.grade}
                firstTry={phase.firstTry}
                praise={praiseFor(activity, phase.firstTry, cpaLevel)}
                reducedMotion={reducedMotion}
                calmMode={calmMode}
                onContinue={machine.skipBeat}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
