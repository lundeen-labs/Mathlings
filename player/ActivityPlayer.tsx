import { useCallback, useEffect, useMemo, useRef, useState } from "react"; // React hooks; useMemo keeps the auto-commit check stable
import { CELEBRATE_MS_CALM, NARRATION_RATE } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
import { gradeAnswer, type Answer, type Grade } from "./kernel"; // the one grader, used for the auto-commit check
import { AutoCommitContext } from "./autoCommit"; // lets a correct, settled board answer by itself
import { getRenderer } from "./registry";
import { useActivityMachine } from "./useActivityMachine";
import { FeedbackBeat } from "./feedback/FeedbackBeat";
import { HintPanel } from "./feedback/HintPanel";
import { CorrectionPanel } from "./feedback/CorrectionPanel";
import { selectHint } from "./hints";
import { effectiveLevel } from "./cpa";
import { correctionFor } from "../content/misconceptions";
import { narrationDurationMs, speakPrompt, speakText, stopSpeaking } from "../audio/narration";
import { PropIcon } from "../game/art";
import { Character, STATE_DURATION_MS, useCharacterDirector } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { CALMER, guideFor, HINT_GUIDE, MILESTONE, regionOf } from "../game/guides";
import { PALETTE } from "../game/palette";
import { type PieceSkin, praiseFor, storyFor } from "../game/story";
import { useShortScreen } from "../game/viewport";
import { BoardFitContext } from "../game/boardFit"; // the box the board must fit (no scrolling)
import { GuideCorner } from "./GuideCorner"; // the tappable guide and its speech bubbles
import { TAP_ME_LINE } from "./guideTalk"; // the guide's "tap me" offer
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";
import type { LadderState } from "../mastery/ladder";
import { LevelBanner } from "../shell/LevelBanner";
import "../game/jungle.css";

/** Silence left after a spoken praise line before the next activity swaps in. */
const PRAISE_BREATH_MS = 400;
/**
 * The celebration never holds longer than this, however long the praise clip: the old 8 s ceiling
 * stretched by the playback rate (about 11.4 s at 0.7x), so even a long praise line is heard to
 * the end; the excited human-reference praise clips run a few seconds when recorded.
 */
const PRAISE_HOLD_CAP_MS = 8000 / NARRATION_RATE;
/**
 * True on a narrow screen (a phone held upright), where the guide and Newton are drawn smaller so the
 * speech bubbles keep room for their words.
 */
function useNarrow(): boolean {
  const query = "(max-width: 639px)";
  const read = () => {
    try {
      return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;
    } catch {
      return false;
    }
  };
  const [narrow, setNarrow] = useState(read);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return narrow;
}

/** What "Show me with ..." offers, by the concrete story prop. */
const CONCRETE_NOUN: Partial<Record<PieceSkin, string>> = {
  banana: "bananas",
  coconut: "coconuts",
  nut: "nuts",
  bamboo: "bamboo and nuts",
  frog: "Rhythm",
  stone: "stones",
  firefly: "fireflies", // Firefly Count
  pondfrog: "frogs", // Hop On and Hop Off the Log
  hand: "fingers", // Five-Finger Facts: "Show me with fingers"
};

type Celebration = "celebrate1" | "celebrate2" | "celebrate3";

export interface ActivityPlayerProps {
  activity: Activity;
  reducedMotion: boolean;
  audioEnabled: boolean;
  /** Calm mode: every character changes pose without moving, and the board throws no confetti. */
  calmMode: boolean;
  /**
   * P(known) for this activity's primary skill, from the live mastery model. Feeds
   * the CPA progression policy (a confident learner is shown a more abstract
   * presentation); `undefined` leaves the authored level untouched.
   */
  skillMastery?: number;
  /**
   * The first item of a session: after the welcome the guide demonstrates how to play (the spec's
   * "Activity Start: demonstration animation, 3 seconds").
   */
  firstOfSession?: boolean;
  /**
   * Whether a correct answer now would master a skill (given whether it was a first try). A
   * mastered skill gets the big celebration: confetti and Journey the Butterfly. Read-only: the
   * mastery model itself is updated by the session after the beat, exactly as before.
   */
  masteredBy?: (firstTry: boolean) => boolean;
  /**
   * Called once the child answers correctly, with the winning grade and whether
   * it was a first-try success. `firstTry` is the real mastery signal: a correct
   * answer that followed one or more misses is a slip, so the mastery engine must
   * treat it as not-yet-known rather than a clean success.
   *
   * It fires only after the celebration **beat** (the machine holds `celebrating`
   * for the guide's celebration length before `advancing`), so the feedback is seen
   * before the next activity swaps in: the fix for the "flashcard feel" bug.
   */
  /** Fired as the celebration opens, so the answer is recorded even if the child leaves mid-beat. */
  onAnswered?: (grade: Grade, firstTry: boolean) => void;
  onComplete: (grade: Grade, firstTry: boolean) => void;
  /** Present when the current session has entered procedural endless adaptive levels. */
  endlessLevel?: LadderState | null;
}

/** The guide's celebration for a correct answer (the spec's levels 1 to 3). */
export function celebrationState(firstTry: boolean, mastered: boolean): Celebration {
  if (firstTry && mastered) return "celebrate3";
  return firstTry ? "celebrate2" : "celebrate1";
}

/** Zen the Sloth's offer after a third miss: one slow breath together (the spec's 4 s extended support). */
function ZenBreath({ misses, motion, reducedMotion, calm }: { misses: number; motion: boolean; reducedMotion: boolean; calm: boolean }) {
  return (
    <div
      data-testid="zen-support"
      data-animal={CALMER}
      className={`${motion ? "slide-in " : ""}flex items-center gap-4 rounded-[24px] border-[3px] border-jg-ink bg-[#EEF9F4] px-4 py-2 text-jg-ink`}
    >
      <div aria-hidden="true" className="relative shrink-0" style={{ width: 76, height: 76 }}>
        <svg aria-hidden="true" width={76} height={76} viewBox="0 0 92 92" style={{ position: "absolute", inset: 0 }}>
          <circle className={motion ? "zen-breath" : undefined} cx={46} cy={50} r={42} fill={PALETTE.mint} />
        </svg>
        <div style={{ position: "relative" }}>
          <Character animal={CALMER} state="support" pulse={misses} size={76} reducedMotion={reducedMotion} calm={calm} />
        </div>
      </div>
      <p className="m-0 text-lg font-bold">
        Zen says: let&apos;s take a slow breath together. Breathe in… and out. Then we&apos;ll try again.
      </p>
    </div>
  );
}

/**
 * Mounts the registered renderer for `activity` and drives it through the activity lifecycle via
 * `useActivityMachine` (grading, chimes, the celebration timer and the single `onComplete` call).
 *
 * This component owns the jungle around the board: the region's guide asking for the favour in a
 * speech bubble, Echo's read-again control, Newton's hints, Zen's breath, Journey's milestone
 * flight, the region's scenery, and the character director that turns the lifecycle into the
 * spec's animation states:
 *
 *   open -> welcome (2 s); first item of a session -> demonstrate (3 s) after the welcome;
 *   correct after a hint -> celebrate1 (1.5 s); first try -> celebrate2 (2.5 s);
 *   a mastered skill -> celebrate3 (3.5 s, confetti, Journey); miss 1 -> encourage (2 s);
 *   miss 2 -> hint (3 s); miss 3 and on -> support (4 s, Zen); 30 s with no touch -> attention (2 s).
 *
 * The celebration beat holds for exactly the celebration state's length before advancing.
 * Feedback is colour **and** icon and words, never a buzzer (spec §11); a miss never auto-solves
 * (spec §8).
 */
export function ActivityPlayer({
  activity,
  reducedMotion,
  audioEnabled,
  calmMode,
  skillMastery,
  firstOfSession = false,
  masteredBy,
  onAnswered,
  onComplete,
  endlessLevel = null,
}: ActivityPlayerProps) {
  const [speaking, setSpeaking] = useState(false);
  // "Show me with bananas": the child can drop the presentation to concrete on demand (spec §4.3).
  // Resets per activity because App keys this component on id.
  const [forcedConcrete, setForcedConcrete] = useState(false);
  const motion = !usePoseOnly(reducedMotion, calmMode);
  const narrow = useNarrow();
  const short = useShortScreen();

  const region = regionOf(activity);
  const guide = guideFor(activity);

  // Mastery is predicted from the model as it stands before this answer.
  const masteredByRef = useRef(masteredBy);
  masteredByRef.current = masteredBy;
  const celebrationFor = useCallback(
    (firstTry: boolean) => celebrationState(firstTry, firstTry && (masteredByRef.current?.(true) ?? false)),
    [],
  );

  // The CPA level on screen, for the words spoken (set below, once it is known this render).
  const levelRef = useRef<CpaLevel>(activity.cpa);
  // Spoken praise is heard in full: the celebration beat stays up for the praise
  // clip's length (plus a breath) when the sprite knows it. Unknown length (the
  // on-device voice fallback) leaves the normal beat.
  const beatHoldMs = useCallback(
    (firstTry: boolean) => {
      if (!audioEnabled) return 0;
      const clipMs = narrationDurationMs(praiseFor(activity, firstTry, levelRef.current), guide);
      return clipMs === null ? 0 : Math.min(clipMs + PRAISE_BREATH_MS, PRAISE_HOLD_CAP_MS);
    },
    [activity, audioEnabled, guide],
  );
  // The beat lasts the guide's celebration; with motion off there is no animation to wait for, so
  // it is the short calm beat.
  const beatMs = useCallback(
    (firstTry: boolean) => (motion ? STATE_DURATION_MS[celebrationFor(firstTry)] : CELEBRATE_MS_CALM),
    [celebrationFor, motion],
  );
  const machine = useActivityMachine({ activity, audioEnabled, reducedMotion, calmMode, beatHoldMs, beatMs, onAnswered, onComplete });
  const Renderer = getRenderer(activity.type);
  const { phase } = machine;
  // While the player takes an attempt (waiting, or showing a hint), a board whose answer is correct answers by
  // itself once it holds still (player/autoCommit.ts); in the celebration and after, nothing auto-commits.
  const taking = phase.name === "awaitingAttempt" || phase.name === "hinting"; // the phases that accept a commit
  const autoCheck = useMemo(() => (taking ? (a: Answer) => gradeAnswer(activity, a).correct : null), [taking, activity]); // the grader's verdict, or none

  // ---- the character director: lifecycle -> the spec's animation states ----
  const director = useCharacterDirector();
  const { signal } = director;
  // The guide waves hello once per session, not again on every item.
  const firstRef = useRef(firstOfSession);
  useEffect(() => {
    if (firstRef.current) {
      signal({ type: "open" });
      signal({ type: "firstItem" });
    }
  }, [signal]);

  // A new item (the first one too): keyboard focus moves to its question, so a screen reader reads
  // it and the next Tab starts on this item's board instead of the top of the page.
  const askRef = useRef<HTMLParagraphElement>(null);
  const boardRef = useRef<HTMLDivElement>(null); // the fit box the board scales into
  useEffect(() => {
    askRef.current?.focus({ preventScroll: true });
  }, []);

  const missesSignalled = useRef(0);
  useEffect(() => {
    if (phase.name !== "hinting" || phase.missCount <= missesSignalled.current) return;
    missesSignalled.current = phase.missCount;
    signal({ type: "miss", n: phase.missCount });
  }, [phase, signal]);

  const [won, setWon] = useState<Celebration | null>(null);
  const celebratingFirstTry = phase.name === "celebrating" ? phase.firstTry : null;
  useEffect(() => {
    if (celebratingFirstTry === null) return;
    const level = celebrationFor(celebratingFirstTry);
    setWon(level);
    if (level === "celebrate3") signal({ type: "mastered" });
    else signal({ type: "correct", firstTry: celebratingFirstTry, afterHint: !celebratingFirstTry });
  }, [celebratingFirstTry, celebrationFor, signal]);

  const [quietKey, setQuietKey] = useState(0); // bumps on every touch: the guide's quiet clock restarts
  const touch = useCallback(() => {
    signal({ type: "touch" }); // the director's own idle timer
    setQuietKey((n) => n + 1); // and the guide corner's
  }, [signal]);

  // Misses on this item drive both the CPA fallback and the hint rung. The
  // celebrating/advancing phases carry no miss count, so the peak is held for the
  // item: a child who dropped from abstract to pictorial celebrates on the board
  // they solved it on, instead of the tier snapping back mid-beat. (App keys this
  // component on the activity id, so the peak resets per item.)
  const phaseMisses =
    phase.name === "awaitingAttempt" || phase.name === "hinting" || phase.name === "diagnosing" ? phase.missCount : 0;
  const [peakMisses, setPeakMisses] = useState(0);
  if (phaseMisses > peakMisses) setPeakMisses(phaseMisses);
  const missCount = Math.max(phaseMisses, peakMisses);

  // A miss gives the board a small "not yet" nudge (motion-gated by CSS), so the
  // child sees the response where their eyes already are.
  const missSeen = useRef(0);
  const [nudging, setNudging] = useState(false);
  const liveMisses = phase.name === "hinting" ? phase.missCount : 0;
  useEffect(() => {
    if (liveMisses <= missSeen.current) return;
    missSeen.current = liveMisses;
    setNudging(true);
    const id = setTimeout(() => setNudging(false), 450);
    return () => clearTimeout(id);
  }, [liveMisses]);

  // Say the process praise as the celebration beat opens (the text is on screen too).
  useEffect(() => {
    if (audioEnabled && celebratingFirstTry !== null) void speakText(praiseFor(activity, celebratingFirstTry, levelRef.current), guide);
  }, [activity, audioEnabled, celebratingFirstTry, guide]);

  // Narrate prompt on mount/load.
  useEffect(() => {
    if (audioEnabled) {
      speakPrompt(activity, levelRef.current, guide);
      setSpeaking(true);
      const sayMs = narrationDurationMs(storyFor(activity, levelRef.current).ask, guide) ?? 3000; // the prompt's real length at the current speed, or 3 s for the device voice
      const timer = setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as the line
      return () => {
        clearTimeout(timer);
        stopSpeaking();
      };
    }
  }, [activity, audioEnabled, guide]);

  // Tapping the guide says the task again, in the guide's own voice (its clip is already in the sprite).
  const sayAskAgain = useCallback(() => {
    if (!audioEnabled) return; // sound off: the bubble alone carries it
    speakPrompt(activity, levelRef.current, guide);
    setSpeaking(true);
    const sayMs = narrationDurationMs(storyFor(activity, levelRef.current).ask, guide) ?? 3000; // its real length, or 3 s for the device voice
    setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as the guide talks
  }, [activity, audioEnabled, guide]);
  // The guide's offer to explain again, said in its voice.
  const sayNudge = useCallback(() => {
    if (audioEnabled) void speakText(TAP_ME_LINE, guide);
  }, [audioEnabled, guide]);
  const hush = useCallback(() => stopSpeaking(), []); // tapping a bubble closed also stops its line

  if (!Renderer) {
    // Safe fallback for an unregistered activity type (spec §17).
    return (
      <div role="alert" data-testid="renderer-missing">
        This activity isn’t ready yet.
      </div>
    );
  }

  // Through the celebration the board stays up and celebrates (same mounted
  // renderer, so what the child built stays on screen), but it is inert: the child
  // cannot re-answer mid-beat, and the reducer ignores a COMMIT there anyway.
  const celebrating = phase.name === "celebrating" || phase.name === "advancing";
  const bigCelebration = celebrating && won === "celebrate3";

  // Effective presentation level: authored start, nudged by mastery, dropped toward
  // concrete on repeated misses or on demand. Renderers branch their visual layer on it.
  const cpaLevel = effectiveLevel({ authored: activity.cpa, skillMastery, missCount, forcedConcrete });
  levelRef.current = cpaLevel;
  // The ask follows what is on screen: story pieces, plain marks, or the sentence.
  const story = storyFor(activity, cpaLevel);

  // Graduated hint + misconception correction for the current rung (hinting only).
  // On the abstract pad there is no board, so the rung is re-said about the sentence
  // and the board-specific correction ("recount your hops") is held back; the
  // grade and its misconception tag are unchanged, only the words on screen differ.
  const onPad = cpaLevel === "abstract" && isSpatialActivity(activity);
  const rung = phase.name === "hinting" ? selectHint(activity, phase.step) : null;
  const hint = rung !== null && onPad ? abstractHint(activity, rung) : rung;
  // Newton names a misconception once: the same mistake again gets the next hint rung on its own
  // instead of the identical "So close" line a second time.
  const tagNow = phase.name === "hinting" ? phase.misconceptionTag : undefined;
  const missNow = phase.name === "hinting" ? phase.missCount : 0;
  const tagSeen = useRef<{ miss: number; tag: string | undefined; before: string | undefined }>({ miss: 0, tag: undefined, before: undefined });
  if (missNow > tagSeen.current.miss) tagSeen.current = { miss: missNow, tag: tagNow, before: tagSeen.current.tag };
  const repeated = tagNow !== undefined && tagSeen.current.before === tagNow;
  const correction = phase.name === "hinting" && !onPad && !repeated ? correctionFor(phase.misconceptionTag) : undefined;
  // Newton gives every hint and correction, in his voice.
  const speak = audioEnabled ? (text: string) => speakText(text, HINT_GUIDE) : undefined;
  const hintMisses = phase.name === "hinting" ? phase.missCount : 0;
  // Counts every hint that begins (a miss, or Done on an untouched board, which hints without a miss),
  // so Newton's bubble opens for each one.
  const [hintSerial, setHintSerial] = useState(0);
  useEffect(() => {
    if (phase.name === "hinting") setHintSerial((n) => n + 1); // a new hinting phase object = a new hint
  }, [phase]);
  const concreteProp = storyFor(activity).prop;

  // Newton's bubble after a miss: the correction and/or the hint, Zen's breath after a third miss, and the
  // "show me with ..." offer. The panels speak as they open (so re-opening the bubble says it again).
  const hintNode =
    phase.name === "hinting" ? (
      <>
        {correction && <CorrectionPanel correction={correction} audioEnabled={audioEnabled} onSpeak={speak} />}
        {hint && <HintPanel hint={hint} audioEnabled={audioEnabled} onSpeak={correction ? undefined : speak} />}
        {hintMisses >= 3 && <ZenBreath misses={hintMisses} motion={motion} reducedMotion={reducedMotion} calm={calmMode} />}
        {cpaLevel !== "concrete" && (isSpatialActivity(activity) || activity.type === "fact_recall") && (
          <button
            type="button"
            data-testid="drop-to-concrete"
            onClick={() => setForcedConcrete(true)}
            className="flex min-h-14 cursor-pointer items-center gap-2 self-start rounded-2xl border-[3px] border-jg-ink bg-jg-mint px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-150 hover:scale-105 active:translate-y-1"
          >
            <PropIcon skin={concreteProp} size={26} />
            Show me with {CONCRETE_NOUN[concreteProp] ?? "real things"}
          </button>
        )}
      </>
    ) : null;
  // What Newton says first (the correction when there is one), for how long his bubble stays up.
  const hintSpoken = correction ? correction.speech : (hint?.speech ?? "");
  const cornerSize = short ? 64 : narrow ? 76 : 112; // the guide's size in the corner

  return (
    <section
      aria-label="activity"
      data-cpa={activity.cpa}
      data-cpa-level={cpaLevel}
      data-region={region}
      data-guide={guide}
      data-guide-state={director.state}
      // The whole activity is one screen tall and never scrolls: the board takes the height that is left.
      className="relative flex h-full min-h-0 flex-col"
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      {/* The task in words for screen readers and keyboard focus; on screen it lives in the guide's bubble. */}
      <p ref={askRef} tabIndex={-1} data-testid="story-ask" data-speaking={speaking ? "true" : undefined} className="sr-only">
        {story.ask}
      </p>

      {endlessLevel && <LevelBanner ladder={endlessLevel} />}

      {/* The board fills the room below the Map and sound buttons (beside them on a sideways phone). */}
      <div className="relative flex min-h-0 flex-1 flex-col pt-16 short:pt-1">
        <BoardFitContext.Provider value={boardRef}>
        <AutoCommitContext.Provider value={autoCheck}>
          <div
            ref={boardRef}
            data-testid="board"
            data-celebrating={celebrating ? "true" : undefined}
            inert={celebrating}
            // No frame and no glow: the pieces sit straight on the place's stage in the scene.
            className={`relative min-h-0 flex-1 ${nudging ? "board-nudge" : ""}`}
          >
            <Renderer
              activity={activity}
              reducedMotion={reducedMotion}
              calmMode={calmMode}
              celebrating={celebrating}
              bigCelebration={bigCelebration}
              demonstrating={director.state === "demonstrate"}
              onAnswer={machine.commit}
              onUntouchedDone={machine.requestHint}
              onSceneEvent={touch}
              cpaLevel={cpaLevel}
              hintHighlight={hint?.highlight}
            />
          </div>
        </AutoCommitContext.Provider>
        </BoardFitContext.Provider>

        {/* The praise card rests over the lower board, so what the child built stays in view. */}
        {phase.name === "celebrating" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-40 flex justify-center px-4">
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

        {/* A mastered skill: Journey the Butterfly flies in to celebrate the growth. */}
        {phase.name === "celebrating" && won === "celebrate3" && (
          <div aria-hidden="true" data-testid="journey" data-animal={MILESTONE} className="pointer-events-none absolute right-[4%] top-0 z-30">
            <div className={motion ? "journey-flight" : undefined}>
              <Character animal={MILESTONE} state="celebrate3" size={120} reducedMotion={reducedMotion} calm={calmMode} />
            </div>
          </div>
        )}
      </div>

      {/* The guide in the corner: its bubble shows the task, tap it to hear it again; Newton joins after a miss. */}
      <GuideCorner
        guide={guide}
        state={director.state}
        pulse={director.pulse}
        ask={story.ask}
        askSpokenMs={audioEnabled ? narrationDurationMs(story.ask, guide) : null}
        onSayAsk={sayAskAgain}
        onHush={hush}
        onSayNudge={sayNudge}
        hintGuide={HINT_GUIDE}
        hint={hintNode}
        hintKey={hintSerial}
        hintText={hintSpoken}
        hintSpokenMs={audioEnabled && hintSpoken ? narrationDurationMs(hintSpoken, HINT_GUIDE) : null}
        quietKey={quietKey}
        awaiting={phase.name === "awaitingAttempt" || phase.name === "hinting"}
        celebrating={celebrating}
        size={cornerSize}
        motion={motion}
        reducedMotion={reducedMotion}
        calm={calmMode}
      />
    </section>
  );
}
