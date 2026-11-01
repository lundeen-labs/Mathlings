import { useCallback, useEffect, useRef, useState } from "react";
import { CELEBRATE_MS_CALM, NARRATION_RATE } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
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
import { PropIcon } from "../game/art";
import { Character, STATE_DURATION_MS, useCharacterDirector } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { CALMER, guideFor, HINT_GUIDE, JUNGLE_REGIONS, MILESTONE, READER, regionOf } from "../game/guides";
import { PALETTE } from "../game/palette";
import { type PieceSkin, praiseFor, storyFor } from "../game/story";
import { useShortScreen } from "../game/viewport";
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";
import "../game/jungle.css";

/** Silence left after a spoken praise line before the next activity swaps in. */
const PRAISE_BREATH_MS = 400;
/**
 * The celebration never holds longer than this, however long the praise clip: the old 8 s ceiling
 * stretched by the playback rate (about 11.4 s at 0.7x), so even a long praise line is heard to
 * the end; the excited human-reference praise clips run a few seconds when recorded.
 */
const PRAISE_HOLD_CAP_MS = 8000 / NARRATION_RATE;
/** How long Echo's speech bubble stays up after "Say it again" (with audio on; off, it stays). */
export const ECHO_BUBBLE_MS = 5000;
/**
 * The guide's size above the board on a tablet or desktop (CSS px). Sized so the whole board,
 * Done button included, fits a 1280 x 800 laptop and a 1180 x 820 iPad without scrolling.
 */
const GUIDE_SIZE = 104;
/** The guide standing on its stage beside the board, on a wide screen. */
const STAGE_GUIDE_SIZE = 168;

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
}

/** The guide's celebration for a correct answer (the spec's levels 1 to 3). */
export function celebrationState(firstTry: boolean, mastered: boolean): Celebration {
  if (firstTry && mastered) return "celebrate3";
  return firstTry ? "celebrate2" : "celebrate1";
}

/**
 * Echo the Parrot on the read-again control. Pressing it makes Echo talk and shows the prompt again
 * in Echo's own speech bubble (a live region, so a screen reader reads it too). With audio on the
 * button says "Say it again", speaks the prompt and the bubble closes after it; with audio off it
 * says "Show it again" (it promises no sound) and the bubble stays until pressed again, so nobody
 * is timed out of reading it. While the host is trying to catch the child's eye, the button glows.
 */
function ReadAgain({
  ask,
  onRead,
  speaks,
  attention,
  motion,
  reducedMotion,
  calm,
}: {
  ask: string;
  onRead: () => void;
  speaks: boolean;
  attention: boolean;
  motion: boolean;
  reducedMotion: boolean;
  calm: boolean;
}) {
  const [said, setSaid] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open || !speaks) return;
    const holdMs = narrationDurationMs(ask, READER) ?? ECHO_BUBBLE_MS; // the re-read's real length at the current speed, or the old 5 s for the device voice
    const id = setTimeout(() => setOpen(false), Math.max(holdMs, ECHO_BUBBLE_MS)); // stay up while Echo talks, never shorter than before
    return () => clearTimeout(id);
  }, [open, said, speaks, ask]);
  return (
    <div className="relative flex shrink-0 flex-col items-end self-end sm:self-stretch" data-testid="reader" data-animal={READER}>
      <button
        type="button"
        data-testid="read-again"
        aria-expanded={speaks ? undefined : open}
        onClick={() => {
          setOpen((was) => (speaks ? true : !was));
          setSaid((n) => n + 1);
          onRead();
        }}
        className={`${attention && motion ? "soft-pulse " : ""}flex min-h-14 cursor-pointer items-center gap-2 rounded-[22px] border-[3px] border-jg-ink bg-jg-sky py-1 pl-1 pr-4 text-lg font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_var(--color-jg-ink)]`}
      >
        <span aria-hidden="true" className="block h-[52px] w-[52px]">
          <Character
            animal={READER}
            state={open ? "welcome" : attention ? "attention" : "idle"}
            pulse={said}
            size={52}
            reducedMotion={reducedMotion}
            calm={calm}
          />
        </span>
        {speaks ? "Say it again" : "Show it again"}
      </button>
      {open && (
        // biome-ignore lint/a11y/useSemanticElements: <output> only allows phrasing content; this live region is Echo's speech bubble.
        <div
          role="status"
          data-testid="echo-bubble"
          className={`${motion ? "bubble-pop " : ""}absolute right-0 top-full z-30 mt-3 w-72 rounded-[22px] border-[3px] border-jg-ink bg-white px-4 py-3 text-lg font-bold text-jg-ink`}
          style={{ boxShadow: `0 5px 0 ${PALETTE.lavender}` }}
        >
          <span
            aria-hidden="true"
            className="absolute -top-[11px] right-10 h-5 w-5 rotate-45 border-l-[3px] border-t-[3px] border-jg-ink bg-white"
          />
          <span className="relative">
            <span className="sr-only">Echo says: </span>
            {ask}
          </span>
        </div>
      )}
    </div>
  );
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

  const touch = useCallback(() => signal({ type: "touch" }), [signal]);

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

  // Echo the Parrot reads the question again, in his own voice.
  const readAgain = useCallback(() => {
    if (!audioEnabled) return;
    speakPrompt(activity, levelRef.current, READER);
    setSpeaking(true);
    const sayMs = narrationDurationMs(storyFor(activity, levelRef.current).ask, READER) ?? 3000; // Echo's re-read length at the current speed, or 3 s for the device voice
    setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as Echo talks
  }, [activity, audioEnabled]);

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
  const concreteProp = storyFor(activity).prop;

  return (
    <section
      aria-label="activity"
      data-cpa={activity.cpa}
      data-cpa-level={cpaLevel}
      data-region={region}
      data-guide={guide}
      data-guide-state={director.state}
      // On a sideways phone (short:) the prompt and hints take the left column and the board the right
      // one at full height; stacked, the board and Done would fall below the screen.
      className="flex flex-col gap-3 short:grid short:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] short:items-start short:gap-x-3 short:gap-y-2"
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      {/* The region's guide asks for the favour: the instruction, in big text, in a speech bubble. */}
      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:gap-3 short:col-start-1 short:flex-col! short:items-stretch! short:gap-2! short:pt-16">
        <div className="min-w-0 flex-1 sm:max-w-3xl">
          <Companion
            animal={guide}
            state={director.state}
            pulse={director.pulse}
            size={narrow ? 92 : GUIDE_SIZE}
            // On a wide screen the guide stands on its stage beside the board instead (below).
            showCharacter={narrow}
            reducedMotion={reducedMotion}
            calm={calmMode}
            testId="guide"
            bubbleClassName={motion ? "bubble-pop" : undefined}
          >
            {/* The region's name rides on the bubble's top edge, like a sign, so it costs no line. */}
            <h1
              data-testid="region-name"
              className="absolute -top-[25px] left-0 m-0 rounded-full border-[3px] border-jg-ink bg-white px-3 text-xs font-black uppercase leading-5 tracking-wider text-jg-canopy"
            >
              {JUNGLE_REGIONS[region].name}
            </h1>
            <div className="flex items-center gap-3">
              <span className="hidden sm:block short:hidden!">
                <PropIcon skin={concreteProp} size={44} />
              </span>
              <p
                ref={askRef}
                tabIndex={-1}
                data-testid="story-ask"
                data-speaking={speaking ? "true" : undefined}
                className="m-0 text-xl font-black leading-snug sm:text-2xl short:text-lg!"
              >
                {story.ask}
              </p>
            </div>
          </Companion>
        </div>
        <ReadAgain
          ask={story.ask}
          onRead={readAgain}
          speaks={audioEnabled}
          attention={director.state === "attention"}
          motion={motion}
          reducedMotion={reducedMotion}
          calm={calmMode}
        />
      </div>

      {/* A miss: Newton names the misconception and gives the graduated hint, ABOVE the board
          where the child is already looking. */}
      {phase.name === "hinting" && (
        <div
          data-testid="hint-area"
          data-animal={HINT_GUIDE}
          // Opens by growing (not in one frame), so the board eases down instead of jumping under a finger.
          className={`${motion ? "hint-grow " : ""}flex items-start gap-3 short:col-start-1`}
        >
          <div aria-hidden="true" className="shrink-0" style={{ width: narrow ? 72 : 104, height: narrow ? 72 : 104 }}>
            <Character
              animal={HINT_GUIDE}
              // The host acts out the encouragement; Newton presents the hint card and stays calm, so
              // two companions never play the same reaction side by side.
              state="idle"
              size={narrow ? 72 : 104}
              reducedMotion={reducedMotion}
              calm={calmMode}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-stretch gap-3">
            {/* On a wide screen the correction and the hint sit side by side, so the board stays
                in view under them. */}
            <div className={`grid items-start gap-3 ${correction && hint ? "lg:grid-cols-2" : ""}`}>
              {correction && (
                <CorrectionPanel
                  correction={correction}
                  audioEnabled={audioEnabled}
                  onSpeak={speak}
                  onReplay={audioEnabled ? () => void speakText(correction.speech, HINT_GUIDE) : undefined}
                />
              )}
              {hint && (
                <HintPanel
                  hint={hint}
                  audioEnabled={audioEnabled}
                  onSpeak={correction ? undefined : speak}
                  onReplay={audioEnabled ? () => void speakText(hint.speech, HINT_GUIDE) : undefined}
                />
              )}
            </div>
            {hintMisses >= 3 && (
              <ZenBreath misses={hintMisses} motion={motion} reducedMotion={reducedMotion} calm={calmMode} />
            )}
            {cpaLevel !== "concrete" && (isSpatialActivity(activity) || activity.type === "fact_recall") && (
              <button
                type="button"
                data-testid="drop-to-concrete"
                onClick={() => setForcedConcrete(true)}
                className="flex cursor-pointer items-center gap-2 self-start rounded-2xl border-[3px] border-jg-ink bg-jg-mint px-4 py-2 font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-150 hover:scale-105 active:translate-y-1"
              >
                <PropIcon skin={concreteProp} size={26} />
                Show me with {CONCRETE_NOUN[concreteProp] ?? "real things"}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="relative short:col-start-2 short:row-span-3 short:row-start-1">
        {/* The guide stands on its place's stage (the scene's platform, lily pad, ledge or seesaw sits
            under the board), just left of the pieces, like a host in its own world. A sideways phone
            has no room beside the board, so the guide shows in the bubble's column only. */}
        {!narrow && !short && (
          <div
            aria-hidden="true"
            data-testid="stage-guide"
            className="pointer-events-none absolute z-10"
            style={{ width: STAGE_GUIDE_SIZE, height: STAGE_GUIDE_SIZE, bottom: 8, left: `max(0px, calc(50% - 24vw - ${STAGE_GUIDE_SIZE / 2}px))` }}
          >
            <div
              style={{
                position: "absolute",
                left: "14%",
                right: "14%",
                bottom: -4,
                height: 18,
                borderRadius: "50%",
                background: "radial-gradient(closest-side, rgba(20, 40, 20, 0.45), rgba(20, 40, 20, 0))",
              }}
            />
            <Character animal={guide} state={director.state} pulse={director.pulse} size={STAGE_GUIDE_SIZE} reducedMotion={reducedMotion} calm={calmMode} />
          </div>
        )}
        <div
          data-testid="board"
          data-celebrating={celebrating ? "true" : undefined}
          inert={celebrating}
          // No frame and no glow: the pieces sit straight on the place's stage in the scene, read by
          // their own dark outlines (a white glow behind them washed the stage out into a pale box).
          className={`relative ${nudging ? "board-nudge" : ""}`}
        >
          <div className="relative p-4 sm:px-6 sm:py-3 short:p-1!">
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
        </div>

        {/* The praise card rests over the lower board (the tray and the inert Done button), so what
            the child built stays in view while the placed pieces jump. */}
        {phase.name === "celebrating" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center px-4">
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
          <div
            aria-hidden="true"
            data-testid="journey"
            data-animal={MILESTONE}
            className="pointer-events-none absolute right-[4%] top-0 z-30"
          >
            <div className={motion ? "journey-flight" : undefined}>
              <Character animal={MILESTONE} state="celebrate3" size={120} reducedMotion={reducedMotion} calm={calmMode} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
