import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CELEBRATE_MS_CALM, NARRATION_RATE } from "../core/constants";
import type { Activity, CpaLevel } from "../core/types";
import { clampTier, tiersFor } from "../core/kind";
import type { Answer, Grade } from "./kernel";
import { getRenderer } from "./registry";
import { useActivityMachine } from "./useActivityMachine";
import type { HintStart } from "./lifecycle";
import { bubbleHoldMs } from "./guideTalk"; // how long the ask stays up before the demonstration opens
import { FeedbackBeat } from "./feedback/FeedbackBeat";
import { HintPanel } from "./feedback/HintPanel";
import { CorrectionPanel } from "./feedback/CorrectionPanel";
import { selectHint } from "./hints";
import { effectiveLevel } from "./cpa";
import { correctionFor } from "../content/misconceptions";
import { speakPrompt, speakText, spokenDurationMs, stopSpeaking } from "../audio/narration";
import { PropIcon } from "../game/art";
import { Character, STATE_DURATION_MS, useCharacterDirector } from "../game/characters";
import { usePoseOnly } from "../game/characters/motionGate";
import { CALMER, guideFor, HINT_GUIDE, hostedBy, MILESTONE, regionOf } from "../game/guides";
import { PALETTE } from "../game/palette";
import { type PieceSkin, praiseFor, storyFor } from "../game/story";
import { useShortScreen } from "../game/viewport";
import { BoardFitContext, type BoardReach, boardKeepsClear, boardReach, slotWidth } from "../game/boardFit"; // the box the board must fit (no scrolling)
import { GuideCorner, HINT_DOCK_WIDTH, type HintDock } from "./GuideCorner"; // the tappable guide and its speech bubbles
import { TAP_ME_LINE } from "./guideTalk"; // the guide's "tap me" offer
import { type ScrollMore, useScrollMore } from "./useScrollMore"; // whether Newton's docked words scroll, and whether more is below
import { abstractHint, answeredOnPad } from "../manipulatives/abstractSentence";
import "../game/jungle.css";

/**
 * On a sideways phone with a note docked beside the board, the board starts this far in from the left
 * (8rem, 144 px at the app's 18 px root size), clear of the "← Map" button that floats over the play
 * screen's top-left corner (7.5rem, 135 px wide, `shell/App.tsx`); in rem, so it keeps clear when the
 * text is scaled. Without the note the full-width board is centred well clear of it. A number pad (the
 * facts, or a board's sentence tier) keeps the room instead: it starts below the button (its own top
 * padding on a short screen), and needs the width for its keys and Done beside the note (fix-verify,
 * 2026-11-05: shifted right, its Done went under the note).
 */
const BOARD_BESIDE_MAP = "short:ml-32";

/**
 * How long after Newton's column docks beside a board (a sideways phone) the board is looked at again, once it
 * has re-fitted to the room left (`boardKeepsClear`): its resize observer re-fits it a frame or two later. Short,
 * so a board that cannot give up the column gets its room back before a child reaches for it.
 */
const DOCK_SETTLE_MS = 120;

/** What a screen reader calls the box of Newton's docked words (a group; it takes focus when it scrolls). */
const DOCKED_WORDS_LABEL = "Newton's hint";

/** The words fade out at the foot of their box while more of them is below (a mask: nothing is drawn over them). */
const FADE_BELOW = "[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_1.5rem),transparent)]";

/**
 * The small "more below" cue at the bottom-right corner of Newton's docked words while some of them are below the
 * part shown: a chevron in a pill over the faded foot of the words (`FADE_BELOW`), outside their box so it neither
 * scrolls nor fades with them. It is a picture (hidden from screen readers, who read every panel) and takes no
 * presses: a press on it reaches the words under it.
 */
function MoreBelow() {
  return (
    <span aria-hidden="true" data-testid="hint-more" className="pointer-events-none absolute right-2 bottom-1 flex items-center rounded-full border-2 border-jg-ink bg-white px-1.5 py-0.5 text-jg-ink">
      <svg aria-hidden="true" width="18" height="10" viewBox="0 0 18 10">
        <path d="M2 2 L9 8 L16 2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

interface DockedWordsProps {
  /** The words' box's test id: `hint-notes` after a miss, `demonstration` for the worked example before a first try. */
  testId: string;
  /** Docked on a sideways phone: the words have a box of their own; floating, they lay out in the bubble as before. */
  docked: boolean;
  /** Docked in the band over a pad, where the words take the width beside "Show me". */
  inBand: boolean;
  /** The box's class in the floating bubble (`contents` lays nothing out: the panels are the bubble's own children). */
  floating: string;
  /** The room between the panels, docked. */
  gap: string;
  boxRef: (el: HTMLDivElement | null) => void;
  /** Whether the box scrolls and whether more is below (`useScrollMore`). */
  scroll: ScrollMore;
  children: ReactNode;
}

/**
 * Newton's words docked on a sideways phone (contract wave-1b.md E19 (b)): a box that scrolls when they are taller
 * than the room. It is a group named for him; while it scrolls it takes keyboard focus, so keys can scroll it
 * (WCAG 2.1.1; axe `scrollable-region-focusable`), ringed on its frame (`.jg-words`, `src/index.css`: the box's own
 * outline would be cut by its fade); and while more is below, its foot fades with the cue over it. The frame and the
 * box are there floating too, laying nothing out, so docking never remounts a panel.
 */
function DockedWords({ testId, docked, inBand, floating, gap, boxRef, scroll, children }: DockedWordsProps) {
  return (
    <div className={docked ? `jg-words relative flex min-h-0 flex-col rounded-[18px] ${inBand ? "min-w-0 flex-1" : ""}` : "contents"}>
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: the label is set only with role="group" (docked); floating, neither is. */}
      <div
        data-testid={testId}
        ref={boxRef}
        role={docked ? "group" : undefined}
        aria-label={docked ? DOCKED_WORDS_LABEL : undefined}
        tabIndex={docked && scroll.scrolls ? 0 : undefined}
        className={docked ? `flex min-h-0 flex-col ${gap} overflow-y-auto outline-none ${scroll.more ? FADE_BELOW : ""}` : floating}
      >
        {children}
      </div>
      {docked && scroll.more && <MoreBelow />}
    </div>
  );
}

/** The one-screen frame around a board (`shell/Screen.tsx`), or the board itself outside one (a test). */
function frameOf(board: HTMLElement): HTMLElement {
  return (board.closest('[data-testid="screen"]') as HTMLElement | null) ?? board;
}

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
  beaker: "Beaker",
  monkey: "monkeys",
  stone: "stones",
  firefly: "fireflies",
  froglet: "frogs",
  cane: "bamboo sticks",
  bird: "birds",
};

/**
 * What "Show me with ..." names: the things the concrete tier draws, read from the item's concrete
 * story. Its prop names them (bananas, Beaker, bamboo sticks, birds); a story whose prop has no noun here
 * names them by its pieces instead (Five-Finger Facts' hands: "fingers"; a Wave 1b story's own pieces,
 * such as Jaguar Spots' spots or Which Is Heavier?'s things). "real things" only when neither does. Input:
 * the activity. Changes nothing.
 */
export function concreteNoun(activity: Activity): string {
  const story = storyFor(activity, "concrete"); // the tier the button switches to
  return CONCRETE_NOUN[story.prop] ?? (story.pieces === "fingers" ? "fingers" : story.pieces || "real things");
}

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
   * Whether a correct answer now would master a skill (given whether it was a first try, whether
   * the worked demonstration was shown before it: a guided try masters nothing, and the first try's
   * strategy: a count on started on the smaller addend masters no counting on). A mastered skill
   * gets the big celebration: confetti and Journey the Butterfly. Read-only: the mastery model itself
   * is updated by the session after the beat, exactly as before.
   */
  masteredBy?: (firstTry: boolean, demonstrated: boolean, strategy?: string) => boolean;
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
  /**
   * Fired as the celebration opens, so the answer is recorded even if the child leaves mid-beat.
   * `demonstrated` says whether the worked demonstration (see `demonstrate`) opened before the first
   * try; false when the child answered first, so the session can count it as an ordinary attempt.
   */
  onAnswered?: (grade: Grade, firstTry: boolean, demonstrated: boolean) => void;
  onComplete: (grade: Grade, firstTry: boolean, demonstrated: boolean) => void;
  /**
   * The first item of a kind the learner has never played: once the guide has asked for it, Newton
   * shows the worked example (this item's `worked` hint: its spoken line and caption, without the
   * numbered steps, while the board glows where it points) before the first try, and the
   * guide plays the demonstration. No miss is counted; the session records the attempt as guided
   * when it opened (`onAnswered`'s `demonstrated`). A press on the board (or a key that acts on it)
   * before it has opened means the child is already trying: it never opens on that item, and the try
   * counts as an ordinary one. Once it is up, the child's first press on the screen (outside
   * the guide and Newton) tucks the bubble away so no piece stays covered; tapping Newton shows it again.
   * (At any time a tap on a bubble itself tucks it as well.)
   */
  demonstrate?: boolean;
  /** Where this item's hint ladder starts (default "nudge"; the on-ramp starts it at "strategy"). */
  hintStart?: HintStart;
  /**
   * The tier to start at instead of the authored one and the mastery nudge (the on-ramp's concrete
   * start). Misses and "Show me with ..." still drop toward concrete; the item's own tiers still bound it.
   */
  cpa?: CpaLevel;
  /**
   * The region the child is playing in, when this item is a warm-up from another place: the board is
   * drawn as that place's board (`game/guides.ts` `hostedBy`), while the guide, the voice and the
   * words stay the item's own.
   */
  host?: string;
  /**
   * A note laid out beside the board, in the flow (Newton's offer to play somewhere easier): above it,
   * or on a sideways phone in a narrow column at its right. The board fits the room left, so the note
   * can never cover a piece, a slot or the Done button.
   */
  aside?: ReactNode;
  /**
   * Open the item as after one first-try miss with this answer (a wrong one): it is committed once, when it
   * is first set (as the board opens, or later), through the same path a press on Done takes, so Newton's
   * correction and hint show exactly as after a real miss, and a right answer afterwards is not a first try.
   * The board itself opens fresh. Only the kind probe's `miss` state sets it (`shell/probe/ProbeView.tsx`, a
   * build-flag route, once the board has settled); a session never does.
   */
  missedWith?: Answer;
}

/** A hint rung without its worked example's numbered steps (the caption, speech and glow stay). */
function withoutSteps(hint: ReturnType<typeof selectHint>): ReturnType<typeof selectHint> {
  const { workedExample: _steps, ...rest } = hint;
  return rest;
}

/** The guide's celebration for a correct answer (the spec's levels 1 to 3). */
export function celebrationState(firstTry: boolean, mastered: boolean): Celebration {
  if (firstTry && mastered) return "celebrate3";
  return firstTry ? "celebrate2" : "celebrate1";
}

/**
 * Zen the Sloth's offer after a third miss: one slow breath together (the spec's 4 s extended support).
 * `compact` draws it small, for Newton's hint area docked on a sideways phone.
 */
function ZenBreath({ misses, motion, reducedMotion, calm, compact = false }: { misses: number; motion: boolean; reducedMotion: boolean; calm: boolean; compact?: boolean }) {
  const side = compact ? 44 : 76; // Zen's size beside the words
  return (
    <div
      data-testid="zen-support"
      data-animal={CALMER}
      className={`${motion ? "slide-in " : ""}flex items-center border-[3px] border-jg-ink bg-[#EEF9F4] text-jg-ink ${compact ? "shrink-0 gap-2 rounded-[18px] px-2.5 py-1" : "gap-4 rounded-[24px] px-4 py-2"}`}
    >
      <div aria-hidden="true" className="relative shrink-0" style={{ width: side, height: side }}>
        <svg aria-hidden="true" width={side} height={side} viewBox="0 0 92 92" style={{ position: "absolute", inset: 0 }}>
          <circle className={motion ? "zen-breath" : undefined} cx={46} cy={50} r={42} fill={PALETTE.mint} />
        </svg>
        <div style={{ position: "relative" }}>
          <Character animal={CALMER} state="support" pulse={misses} size={side} reducedMotion={reducedMotion} calm={calm} />
        </div>
      </div>
      <p className={`m-0 font-bold ${compact ? "text-sm leading-tight" : "text-lg"}`}>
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
  demonstrate = false,
  hintStart = "nudge",
  cpa,
  host,
  aside,
  missedWith,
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
  // A warm-up from another place is drawn on the board of the place the child is in; its grading, pieces
  // and guide's voice stay the item's own, and the ask names the board it is drawn on (a raft, a crate),
  // so every ask is read from this copy.
  const boardActivity = useMemo(() => (host ? hostedBy(activity, host) : activity), [activity, host]);

  // Whether the worked demonstration opened before the first try (set once it shows): the session counts
  // that try as guided, and a guided try never masters anything.
  const demoShownRef = useRef(false);
  // Mastery is predicted from the model as it stands before this answer.
  const masteredByRef = useRef(masteredBy);
  masteredByRef.current = masteredBy;
  // The celebrated grade's strategy reaches the mastery prediction only for a first try (the evidence is
  // the first try's; a win after a miss masters nothing).
  const celebrationFor = useCallback(
    (grade: Grade, firstTry: boolean) =>
      celebrationState(firstTry, firstTry && (masteredByRef.current?.(true, demoShownRef.current, grade.strategy) ?? false)),
    [],
  );

  // The CPA level on screen, for the words spoken (set below, once it is known this render).
  const levelRef = useRef<CpaLevel>(activity.cpa);
  // Spoken praise is heard in full: the celebration beat stays up for the praise
  // clip's length (plus a breath) when the sprite knows it, or for the on-device
  // voice's estimated length while the line waits for its render, capped. The praise may name the
  // celebrated grade's strategy (a count on started on the smaller addend hears the faster start).
  const beatHoldMs = useCallback(
    (grade: Grade, firstTry: boolean) => {
      if (!audioEnabled) return 0;
      const sayMs = spokenDurationMs(praiseFor(activity, firstTry, levelRef.current, grade.strategy), guide);
      return sayMs === null ? 0 : Math.min(sayMs + PRAISE_BREATH_MS, PRAISE_HOLD_CAP_MS); // nothing heard: the normal beat
    },
    [activity, audioEnabled, guide],
  );
  // The beat lasts the guide's celebration; with motion off there is no animation to wait for, so
  // it is the short calm beat.
  const beatMs = useCallback(
    (grade: Grade, firstTry: boolean) => (motion ? STATE_DURATION_MS[celebrationFor(grade, firstTry)] : CELEBRATE_MS_CALM),
    [celebrationFor, motion],
  );
  const machine = useActivityMachine({
    activity,
    audioEnabled,
    reducedMotion,
    calmMode,
    beatHoldMs,
    beatMs,
    onAnswered: onAnswered && ((grade, firstTry) => onAnswered(grade, firstTry, demoShownRef.current)),
    onComplete: (grade, firstTry) => onComplete(grade, firstTry, demoShownRef.current),
    hintStart,
  });
  const Renderer = getRenderer(activity.type);
  const { phase, commit } = machine;

  // The kind probe's `miss` state: the item opens as after one first-try miss. The machine's own mount
  // effect (its PROMPT_DONE) runs before this one, so the answer is committed to an awaiting item, as a
  // press on Done would; the ref keeps a re-run effect (StrictMode in development) from missing twice.
  const missedRef = useRef(false);
  useEffect(() => {
    if (missedWith === undefined || missedRef.current) return;
    missedRef.current = true;
    commit(missedWith);
  }, [commit, missedWith]);

  // ---- the character director: lifecycle -> the spec's animation states ----
  const director = useCharacterDirector();
  const { signal } = director;
  // The guide waves hello once per session, not again on every item; it demonstrates the first item of
  // a session and the first item of a kind the child has never played.
  const firstRef = useRef(firstOfSession);
  const demoRef = useRef(demonstrate);
  useEffect(() => {
    if (firstRef.current) signal({ type: "open" });
    if (firstRef.current || demoRef.current) signal({ type: "firstItem" });
  }, [signal]);

  // A new item (the first one too): keyboard focus moves to its question, so a screen reader reads
  // it and the next Tab starts on this item's board instead of the top of the page.
  const askRef = useRef<HTMLParagraphElement>(null);
  const boardRef = useRef<HTMLDivElement>(null); // the fit box the board scales into
  useEffect(() => {
    askRef.current?.focus({ preventScroll: true });
  }, []);
  // "Show me with ..." unmounts itself once the board is concrete: focus goes to the question, which now
  // names the pieces, instead of falling to the page (a keyboard or screen-reader child would be lost).
  useEffect(() => {
    if (forcedConcrete) askRef.current?.focus({ preventScroll: true });
  }, [forcedConcrete]);

  const missesSignalled = useRef(0);
  useEffect(() => {
    if (phase.name !== "hinting" || phase.missCount <= missesSignalled.current) return;
    missesSignalled.current = phase.missCount;
    signal({ type: "miss", n: phase.missCount });
  }, [phase, signal]);

  const [won, setWon] = useState<Celebration | null>(null);
  const celebratingFirstTry = phase.name === "celebrating" ? phase.firstTry : null;
  // The celebrated grade: fixed for the lifetime of a celebrating phase (the reducer keeps one object).
  const celebratingGrade = phase.name === "celebrating" ? phase.grade : null;
  useEffect(() => {
    if (celebratingFirstTry === null || celebratingGrade === null) return;
    const level = celebrationFor(celebratingGrade, celebratingFirstTry);
    setWon(level);
    if (level === "celebrate3") signal({ type: "mastered" });
    else signal({ type: "correct", firstTry: celebratingFirstTry, afterHint: !celebratingFirstTry });
  }, [celebratingFirstTry, celebratingGrade, celebrationFor, signal]);

  const [quietKey, setQuietKey] = useState(0); // bumps on every touch: the guide's quiet clock restarts
  const touch = useCallback(() => {
    signal({ type: "touch" }); // the director's own idle timer
    setQuietKey((n) => n + 1); // and the guide corner's
  }, [signal]);

  // Bubbles never trap a piece under them. While the demonstration is up before the first try, the child's
  // first press tucks the bubbles away, so the worked example never sits over a piece the child reaches
  // for; and at any time a tap on a bubble itself (the guide's ask, Newton's hint) tucks it, so whatever
  // it covers is one tap away. Newton and the guide stay in the corner: tapping them shows a bubble again.
  // The guide corner closes every bubble when its `celebrating` turns true, so the tuck raises it for one
  // render. A press on the guide or Newton is theirs to handle, a button inside a bubble ("Show me with
  // ...") does its own job, and keyboard focus moving with Tab is not a press: only keys that act on the
  // board are.
  const demoUpRef = useRef(false);
  // A press on the board (or a key that acts on it) before the demonstration has opened means the child
  // is already trying: it does not open over their attempt, and that try is an ordinary one.
  const [demoSkipped, setDemoSkipped] = useState(false);
  const skipDemo = useCallback((target: EventTarget | null) => {
    if (demoUpRef.current || !(target instanceof Element) || !target.closest('[data-testid="board"]')) return;
    setDemoSkipped(true);
  }, []);
  const [tucking, setTucking] = useState(false);
  useEffect(() => {
    if (tucking) setTucking(false); // the guide corner has seen it (child effects run first)
  }, [tucking]);
  const tuckDemo = useCallback((target: EventTarget | null) => {
    if (!(target instanceof Element)) return;
    if (target.closest('[data-testid="guide-button"], [data-testid="hint-guide-button"]')) return;
    const bubble = target.closest('[data-testid="guide-bubble"], [data-testid="hint-area"], [data-testid="guide-nudge"]');
    if (bubble && target.closest("button")) return;
    if (demoUpRef.current || bubble) setTucking(true);
  }, []);
  // On a sideways phone the ask bubble covers the board's controls and lets presses through to them
  // (GuideCorner `short`), so the first press on the board, which reaches the piece under it, also tucks
  // the ask away: one press, not two (contract wave-1b.md E19 (a)). Tall screens are unchanged.
  const [askTucks, setAskTucks] = useState(0);
  const onPress = useCallback(
    (ev: { target: EventTarget | null }) => {
      touch();
      if (demonstrate) skipDemo(ev.target);
      tuckDemo(ev.target);
      if (short && ev.target instanceof Element && ev.target.closest('[data-testid="board"]')) setAskTucks((n) => n + 1);
    },
    [demonstrate, short, skipDemo, touch, tuckDemo],
  );
  const onKey = useCallback(
    (ev: { target: EventTarget | null; key: string }) => {
      touch();
      const acts = ev.key === "Enter" || ev.key === " " || ev.key.startsWith("Arrow");
      if (!acts || !(ev.target instanceof Element) || !ev.target.closest('[data-testid="board"]')) return;
      if (demoUpRef.current) tuckDemo(ev.target);
      else if (demonstrate) skipDemo(ev.target);
    },
    [demonstrate, skipDemo, touch, tuckDemo],
  );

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
    if (audioEnabled && celebratingFirstTry !== null && celebratingGrade !== null) {
      void speakText(praiseFor(activity, celebratingFirstTry, levelRef.current, celebratingGrade.strategy), guide);
    }
  }, [activity, audioEnabled, celebratingFirstTry, celebratingGrade, guide]);

  // Narrate prompt on mount/load.
  useEffect(() => {
    if (audioEnabled) {
      speakPrompt(boardActivity, levelRef.current, guide);
      setSpeaking(true);
      const sayMs = spokenDurationMs(storyFor(boardActivity, levelRef.current).ask, guide) ?? 0; // the prompt's length at the current speed (estimated for the device voice; 0 when nothing will be heard)
      const timer = setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as the line
      return () => {
        clearTimeout(timer);
        stopSpeaking();
      };
    }
  }, [boardActivity, audioEnabled, guide]);

  // Tapping the guide says the task again, in the guide's own voice (its clip is already in the sprite).
  const sayAskAgain = useCallback(() => {
    if (!audioEnabled) return; // sound off: the bubble alone carries it
    speakPrompt(boardActivity, levelRef.current, guide);
    setSpeaking(true);
    const sayMs = spokenDurationMs(storyFor(boardActivity, levelRef.current).ask, guide) ?? 0; // its length (estimated for the device voice; 0 when nothing will be heard)
    setTimeout(() => setSpeaking(false), sayMs); // the highlight lasts as long as the guide talks
  }, [boardActivity, audioEnabled, guide]);
  // The guide's offer to explain again, said in its voice.
  const sayNudge = useCallback(() => {
    if (audioEnabled) void speakText(TAP_ME_LINE, guide);
  }, [audioEnabled, guide]);
  const hush = useCallback(() => stopSpeaking(), []); // tapping a bubble closed also stops its line
  // Newton's voice for the hint panels. Kept stable across renders, so a panel speaks when it opens or its
  // words change, not again each time the guide changes pose.
  const speakHint = useCallback((text: string) => void speakText(text, HINT_GUIDE), []);

  // The worked demonstration of a kind the child has never played opens once the guide has asked for the
  // item (the ask's bubble time, so Newton never talks over the guide), and only before the first try.
  const [demoOpen, setDemoOpen] = useState(false);
  // Whether Newton's hint area has docked on this item (a sideways phone; set below, once a hint or the
  // demonstration opens there), and whether this board turned out too wide to give up a column for it.
  const [docked, setDocked] = useState(false);
  const [wideBoard, setWideBoard] = useState(false);
  useEffect(() => {
    if (!demonstrate) return;
    const ask = storyFor(boardActivity, levelRef.current).ask;
    const wait = bubbleHoldMs(ask, audioEnabled ? spokenDurationMs(ask, guide) : null); // never over the end of a pending line
    const id = setTimeout(() => setDemoOpen(true), wait);
    return () => clearTimeout(id);
  }, [boardActivity, audioEnabled, demonstrate, guide]);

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

  // Effective presentation level: authored start (or the session's override, which the mastery
  // nudge leaves alone), dropped toward concrete on repeated misses or on demand, then kept to the
  // tiers this item's kind can be drawn at (`clampTier`). Renderers branch their visual layer on it.
  const cpaLevel = clampTier(
    activity,
    effectiveLevel({ authored: cpa ?? activity.cpa, skillMastery: cpa === undefined ? skillMastery : undefined, missCount, forcedConcrete }),
  );
  levelRef.current = cpaLevel;
  // The ask follows what is on screen: story pieces, plain marks, or the sentence, on the board drawn.
  const story = storyFor(boardActivity, cpaLevel);

  // Graduated hint + misconception correction for the current rung (hinting only).
  // On the abstract pad there is no board, so the rung is re-said about the sentence
  // and the board-specific correction ("recount your hops") is held back; the
  // grade and its misconception tag are unchanged, only the words on screen differ.
  const onPad = cpaLevel === "abstract" && answeredOnPad(activity); // a judge card's sentence tier is not the pad
  const padBoard = onPad || activity.type === "fact_recall"; // a number pad, not a board of pieces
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
  const speak = audioEnabled ? speakHint : undefined;
  const hintMisses = phase.name === "hinting" ? phase.missCount : 0;
  // Before the first try on a kind the child has never played: Newton's worked example is the demonstration
  // (re-said about the sentence on the pad). No miss is counted; the session records the try as guided.
  const demoShowing = demoOpen && !demoSkipped && phase.name === "awaitingAttempt" && phase.missCount === 0;
  if (demoShowing) demoShownRef.current = true; // it opened before the first try: that try is guided
  demoUpRef.current = demoShowing;
  const workedRung = demoShowing ? selectHint(activity, "worked") : null;
  const workedHint = workedRung !== null && onPad ? abstractHint(activity, workedRung) : workedRung;
  // The demonstration is Newton's spoken example, its one-line caption and the board's glow; the numbered
  // steps (text a pre-reader cannot read, and a bubble tall enough to cover the board or leave a sideways
  // phone) stay with the worked rung a child reaches after four misses.
  const demoHint = workedHint ? withoutSteps(workedHint) : null;
  // While Newton says "Watch", the board points at what he means: the narrowed rung's glow (the spaces to
  // fill, the ticks to hop, the pan or the mat), since the worked rung itself marks nothing.
  const demoPoint = demoShowing ? (demoHint?.highlight ?? selectHint(activity, "narrowed").highlight) : undefined;
  // Counts every hint that begins (a miss, or Done on an untouched board, which hints without a miss),
  // so Newton's bubble opens for each one, and the demonstration's opening.
  const [hintSerial, setHintSerial] = useState(0);
  useEffect(() => {
    if (phase.name === "hinting") setHintSerial((n) => n + 1); // a new hinting phase object = a new hint
  }, [phase]);
  useEffect(() => {
    if (demoShowing) setHintSerial((n) => n + 1); // the demonstration opens Newton's bubble once
  }, [demoShowing]);
  const concreteProp = storyFor(activity).prop;

  // On a sideways phone Newton's hint area docks where it covers none of the board (contract wave-1b.md
  // E19 (b), `GuideCorner` `HintDock`): in a column at the board's left, which the board gives up so it fits
  // the room to its right, or, over a number pad (which needs the whole width), in the band the pad keeps clear
  // above its sentence. It docks when a hint or the demonstration first opens on a short screen and stays docked
  // for the rest of the item (the player is keyed on the item), so the board shrinks once and never jumps back
  // under the child's finger as the bubble opens and tucks. A board that cannot give up the column (checked
  // below, once it has re-fitted) gets its room back, once, and the hint floats over the corner as before.
  const noteUp = phase.name === "hinting" || demoHint !== null;
  // A pad docks at once (it gives up no room). A board of pieces docks from the layout effect below, before the
  // screen is painted, once it has noted how large the board is drawn (`slotWidth`) at its full width.
  if (short && noteUp && !docked && padBoard) setDocked(true);
  const dock: HintDock | null = !short || !docked ? null : padBoard ? "top" : wideBoard ? null : "column";
  // Docked, Newton's words are drawn small. A board that gave the column back keeps the bubble exactly as it was:
  // small words would make it shorter, and the bubble stands on the guide's buttons, so its wide panels would sit
  // lower, over what only the narrow "Show me with ..." button covered before (measured: Done on three lines).
  const compact = dock !== null;
  // The box of Newton's docked words (the notes after a miss, or the demonstration), as it mounts and unmounts with
  // his bubble: whether it scrolls and whether more is below (`useScrollMore`), read again when its panels change.
  const [wordsEl, setWordsEl] = useState<HTMLDivElement | null>(null);
  const wordsKey = phase.name === "hinting" ? `miss ${phase.missCount} ${phase.step} ${phase.misconceptionTag ?? ""}` : demoHint ? "demonstration" : "";
  const words = useScrollMore(wordsEl, compact, wordsKey);
  // A new hint (a miss, or the bubble shown again) starts at the top of its words.
  useEffect(() => {
    if (wordsEl) wordsEl.scrollTop = 0;
  }, [wordsEl, hintSerial]);
  // The board before the column: how large it was drawn, and what of it was already out of reach.
  const slotBeforeRef = useRef<number | null>(null);
  const reachBeforeRef = useRef<BoardReach | undefined>(undefined);
  useLayoutEffect(() => {
    if (!short || !noteUp || docked) return;
    const box = boardRef.current;
    if (box) {
      slotBeforeRef.current = slotWidth(box);
      reachBeforeRef.current = boardReach(box, frameOf(box));
    }
    setDocked(true); // once, for the rest of the item
  }, [short, noteUp, docked]);
  // Once the column is up the board re-fits to the room left (its own resize observer, then its pieces settle),
  // so look once it has settled (`DOCK_SETTLE_MS`): if the column made it harder to play (a piece, key, choice
  // or slot now under the floating "← Map" or sound button that was not before, the board cut off where it was
  // not, or a piece now closer than a finger's width to its nearest neighbour that was not), it cannot give up
  // the column (`boardKeepsClear`): its room comes back, once, and the hint floats over the corner as before.
  // Looked at again when the tier changes (a different board).
  useEffect(() => {
    if (dock !== "column") return;
    const id = setTimeout(() => {
      const box = boardRef.current;
      if (!box) return;
      const before = slotBeforeRef.current;
      const now = slotWidth(box);
      const shrink = before !== null && now !== null ? now / before : 1; // how much smaller the column made it
      if (!boardKeepsClear(box, frameOf(box), shrink, reachBeforeRef.current)) setWideBoard(true);
    }, DOCK_SETTLE_MS);
    return () => clearTimeout(id);
  }, [dock, cpaLevel]);

  // "Show me with ...": the drop to concrete, on a tier above it that the item can draw concretely. Docked it reads
  // "Show me" beside the concrete prop's picture (its name stays "Show me with bananas", which starts with the words
  // on it), so it takes one short line: in the column it stands in the guide's row beside Newton (`GuideCorner`
  // `hintAction`), and the words above have the column's whole height (review of F7: below them, it cost a first
  // miss's words 62 px and hid the hint at 640 x 320).
  // In the band over a pad it stands as a small tile, the picture over the words, so the words beside it keep the
  // band's width (measured: as a one-line button it left a first miss's words 10 px too tall at 640 x 320).
  const noun = concreteNoun(activity);
  const showMeLook = !compact
    ? "min-h-14 items-center gap-2 px-4 py-2"
    : dock === "top"
      ? "min-h-[56px] shrink-0 flex-col items-center justify-center gap-0.5 px-2 py-1 text-center text-sm leading-tight"
      : "min-h-[56px] min-w-0 shrink items-center gap-1.5 px-2.5 py-1 text-left text-sm leading-tight";
  const showMe =
    cpaLevel !== "concrete" && tiersFor(activity).includes("concrete") ? (
      <button
        type="button"
        data-testid="drop-to-concrete"
        aria-label={compact ? `Show me with ${noun}` : undefined}
        onClick={() => setForcedConcrete(true)}
        className={`pointer-events-auto flex cursor-pointer self-start rounded-2xl border-[3px] border-jg-ink bg-jg-mint font-bold text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] transition-transform duration-150 hover:scale-105 active:translate-y-1 ${showMeLook}`}
      >
        <PropIcon skin={concreteProp} size={compact ? 20 : 26} />
        {compact ? "Show me" : `Show me with ${noun}`}
      </button>
    ) : null;
  // Newton's bubble after a miss: the correction and/or the hint, and Zen's breath after a third miss; the
  // "show me with ..." offer goes with it (`hintAction`). The panels speak as they open (so re-opening the bubble
  // says it again). Docked, the words have a box of their own (`DockedWords`) that scrolls when they are taller
  // than the room (a later rung, the worked example). The words' box is always there (it lays nothing out when the
  // bubble floats), so docking, or falling back, never remounts a panel: a remounted panel would speak again.
  const wordsAt = { docked: compact, inBand: dock === "top", boxRef: setWordsEl, scroll: words };
  const hintNode =
    phase.name === "hinting" ? (
      <DockedWords testId="hint-notes" floating="contents" gap="gap-1" {...wordsAt}>
        {correction && <CorrectionPanel correction={correction} audioEnabled={audioEnabled} onSpeak={speak} compact={compact} />}
        {hint && <HintPanel hint={hint} audioEnabled={audioEnabled} onSpeak={correction ? undefined : speak} compact={compact} />}
        {hintMisses >= 3 && <ZenBreath misses={hintMisses} motion={motion} reducedMotion={reducedMotion} calm={calmMode} compact={compact} />}
      </DockedWords>
    ) : demoHint ? (
      <DockedWords testId="demonstration" floating="flex flex-col gap-2" gap="gap-2" {...wordsAt}>
        <HintPanel hint={demoHint} audioEnabled={audioEnabled} onSpeak={speak} compact={compact} />
      </DockedWords>
    ) : null;
  // What Newton says first (the correction when there is one), for how long his bubble stays up.
  const hintSpoken = correction ? correction.speech : (hint?.speech ?? demoHint?.speech ?? "");
  const cornerSize = short ? 64 : narrow ? 76 : 112; // the guide's size in the corner

  return (
    <section
      aria-label="activity"
      data-cpa={activity.cpa}
      data-cpa-level={cpaLevel}
      data-region={region}
      data-guide={guide}
      data-guide-state={director.state}
      data-hint-start={hintStart}
      data-demonstrate={demonstrate ? "true" : undefined}
      data-host={host}
      // The whole activity is one screen tall and never scrolls: the board takes the height that is left.
      className="relative flex h-full min-h-0 flex-col"
      onPointerDownCapture={onPress}
      onKeyDownCapture={onKey}
    >
      {/* The task in words for screen readers and keyboard focus; on screen it lives in the guide's bubble. */}
      <p ref={askRef} tabIndex={-1} data-testid="story-ask" data-speaking={speaking ? "true" : undefined} className="sr-only">
        {story.ask}
      </p>

      {/* The board fills the room below the Map and sound buttons (beside them on a sideways phone). */}
      <div className="relative flex min-h-0 flex-1 flex-col pt-16 short:pt-1">
        {/* A note takes its own room and the board fits what is left: above the board, or on a sideways
            phone (where the board needs the whole height) in a narrow column at its right, under the sound button.
            It stays above the guide's corner (z-40 over z-30): a long ask bubble may pass under its edge for the
            few seconds it is up, but never over the note's buttons. A narrower board is centred further left, so
            beside a docked note the board also starts right of the "← Map" button, which floats over the
            top-left corner (`BOARD_BESIDE_MAP`): a tap on the top-left space never leaves the activity. */}
        <div className="flex min-h-0 flex-1 flex-col short:flex-row-reverse">
        {aside && (
          <div data-testid="board-aside" className="relative z-40 flex shrink-0 justify-center pb-2 short:pointer-events-none short:w-36 short:items-start short:justify-end short:pt-14 short:pb-0 short:pl-1">
            {aside}
          </div>
        )}
        <BoardFitContext.Provider value={boardRef}>
          <div
            ref={boardRef}
            data-testid="board"
            data-celebrating={celebrating ? "true" : undefined}
            inert={celebrating}
            // No frame and no glow: the pieces sit straight on the place's stage in the scene.
            className={`relative min-h-0 min-w-0 flex-1 ${aside && !padBoard && dock !== "column" ? BOARD_BESIDE_MAP : ""} ${nudging ? "board-nudge" : ""}`}
          >
            <Renderer
              activity={boardActivity}
              reducedMotion={reducedMotion}
              calmMode={calmMode}
              celebrating={celebrating}
              bigCelebration={bigCelebration}
              demonstrating={director.state === "demonstrate"}
              onAnswer={machine.commit}
              onUntouchedDone={machine.requestHint}
              onSceneEvent={touch}
              cpaLevel={cpaLevel}
              hintHighlight={hint ? hint.highlight : demoPoint}
            />
          </div>
        </BoardFitContext.Provider>
        {/* Newton's docked column on a sideways phone: empty room the board gives up at its left (last in the
            row, which a short screen reverses), under "← Map" and above the guide's buttons, where the guide's
            corner draws the hint area. With it, the board starts right of the Map button without a margin. */}
        {dock === "column" && <div data-testid="hint-dock" aria-hidden="true" className={`shrink-0 ${HINT_DOCK_WIDTH}`} />}
        </div>

        {/* The praise card rests over the lower board, so what the child built stays in view. */}
        {phase.name === "celebrating" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-40 flex justify-center px-4">
            <div className="pointer-events-auto">
              <FeedbackBeat
                grade={phase.grade}
                firstTry={phase.firstTry}
                praise={praiseFor(activity, phase.firstTry, cpaLevel, phase.grade.strategy)}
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
        askSpokenMs={audioEnabled ? spokenDurationMs(story.ask, guide) : null}
        onSayAsk={sayAskAgain}
        onHush={hush}
        onSayNudge={sayNudge}
        hintGuide={HINT_GUIDE}
        hint={hintNode}
        hintAction={phase.name === "hinting" ? showMe : null}
        hintKey={hintSerial}
        hintText={hintSpoken}
        hintSpokenMs={audioEnabled && hintSpoken ? spokenDurationMs(hintSpoken, HINT_GUIDE) : null}
        quietKey={quietKey}
        awaiting={phase.name === "awaitingAttempt" || phase.name === "hinting"}
        celebrating={celebrating || tucking} // a tuck closes the bubbles the way the celebration does
        size={cornerSize}
        motion={motion}
        reducedMotion={reducedMotion}
        calm={calmMode}
        short={short}
        tuckAskKey={askTucks}
        dock={dock}
      />
    </section>
  );
}
