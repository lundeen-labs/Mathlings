/**
 * The play screen's talking corner (Tyler, 2026-11-01): the screen shows the activity itself, and the words
 * live in the characters' speech bubbles instead of on the page.
 *
 * - The region's guide stands in the bottom-left corner. On a new task its bubble shows what to do, for as
 *   long as it takes to hear and read it (`bubbleHoldMs`), then tucks away.
 * - Tapping the guide shows the task again and says it again; tapping it while the bubble is open hides it.
 * - When the child has been quiet on the task for a while, the guide offers "Tap me if you want to hear it
 *   again!" in a small bubble (and says it), then again after more quiet time.
 * - After a miss, Newton steps in beside the guide with the hint in his bubble; tapping Newton shows and
 *   says it again, tapping again hides it.
 * - On a sideways phone (`short`) the ask and the nudge bubbles let presses through to the board under
 *   them (they hold no buttons), and the first press on the board tucks the ask away (`tuckAskKey`); the
 *   guide's button still toggles it (contract wave-1b.md E19 (a)). Tall screens keep the rules above.
 * - On a sideways phone Newton's hint area docks (`dock`, contract wave-1b.md E19 (b)), so after a miss no
 *   piece, key or choice of the board is under it: beside a board of pieces it fills a column at the left,
 *   between "← Map" and the guide's buttons, that the player keeps free of the board (`HINT_DOCK_WIDTH`), with the
 *   hint's button ("Show me", `hintAction`) in the guide's row beside Newton so the words have the column's height;
 *   above a number pad it sits in the band the pad keeps clear for the floating buttons, between "← Map" and
 *   the sound button; a board too wide to give up the column keeps the floating bubble. Its rules (when it
 *   opens, holds, tucks, and what Newton's button does) are the same, and the hint's button goes with it.
 *
 * Bubbles float over the scene (absolute), so opening one never moves the board or pushes Done off screen.
 * The task's words stay readable to a screen reader in ActivityPlayer's hidden copy of the ask; the hint
 * panels inside Newton's bubble are live regions of their own.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { NUDGE_FIRST_MS, NUDGE_REPEAT_MS, NUDGE_SHOW_MS } from "../core/constants";
import { type AnimalId, Character, type CharacterState } from "../game/characters";
import { PALETTE } from "../game/palette";
import { bubbleHoldMs, TAP_ME_LINE } from "./guideTalk";

/**
 * Where Newton's hint area docks on a sideways phone (contract wave-1b.md E19 (b)), or nowhere (tall screens):
 * - `"column"`: a column at the board's left, from below "← Map" down to the guide's buttons. The player lays
 *   an empty column of the same width ({@link HINT_DOCK_WIDTH}) beside the board, so the board fits the room to
 *   its right and the hint area covers none of it.
 * - `"top"`: over a number pad, which keeps the band above its sentence clear for the floating "← Map" and
 *   sound buttons (`manipulatives/AbstractPad.tsx` `SHORT_TOP_PX`, Quick Facts the same): the hint area sits
 *   in that band between the two buttons and may reach down over the sentence, but never to the keys. The pad
 *   needs the whole width for its keys and Done (a column would leave it a layout too tall for the phone).
 * A board that cannot give up the column (`player/ActivityPlayer.tsx` checks once it has re-fitted: the column
 * put a piece, key, choice or slot out of reach, cut the board off, or packed its pieces tighter) gets no dock:
 * the hint floats over the corner as on a tall screen.
 */
export type HintDock = "column" | "top";

/**
 * The docked column's width: at least "← Map" (7.5rem) and the guide's row (the guide 64 px, Newton 56 px and
 * "Show me" beside them), and 14rem (252 px at the app's 18 px root) where the phone is wide enough: on every
 * sideways phone measured (640 x 320 to 932 x 400) the column is 252 px. There a first miss's correction and hint
 * fit the column above the guide's row: on 640 x 320 the words have about 144 px from under "← Map" to the row, and
 * the tallest first miss of any Wave 1a item measured takes 133 (`npm run check:kinds` fails `fit:hint-scrolls`
 * when they do not). At a third of the phone's width (218 px) they took more lines and scrolled. The player's empty
 * column and the hint area share this one class.
 */
export const HINT_DOCK_WIDTH = "w-[clamp(8rem,40vw,14rem)]";

/**
 * How far the docked column's top sits below the section's top: under "← Map" (3.5rem tall) with a small gap.
 */
const DOCK_COLUMN_TOP = "top-[3.75rem]";

/**
 * Where the hint area docks above a number pad, between "← Map" (7.5rem wide) and the sound button (3.5rem),
 * and the tallest it and each of its parts may be: 126 CSS px, in px as the pad's own geometry is. The pad's
 * keys start 139 px below the section's top on a sideways phone (its 60 px top room, the sentence and the gap
 * under it; Quick Facts' 145 px), so the area ends 13 px above them. Taller words scroll inside their box.
 */
const DOCK_TOP_PLACE = "absolute top-0 right-[4rem] left-[8rem] z-[38] max-h-[126px] *:max-h-[126px]";

export interface GuideCornerProps {
  /** The region's guide, who asks for the task. */
  guide: AnimalId;
  /** The guide's animation state and replay pulse, from the character director. */
  state: CharacterState;
  pulse: number;
  /** The task in words, and how long it takes to say (null when there is no recording). */
  ask: string;
  askSpokenMs: number | null;
  /** Say the task again in the guide's voice; stop any speech. */
  onSayAsk: () => void;
  onHush: () => void;
  /** Say the "tap me" offer in the guide's voice (no-op with sound off). */
  onSayNudge: () => void;
  /** The hint giver (Newton), shown beside the guide only while a miss is being explained. */
  hintGuide: AnimalId;
  /** The hint and correction panels for the current miss, or null when there is no miss to explain. */
  hint: ReactNode | null;
  /**
   * A button that goes with the hint ("Show me with ...", the drop to concrete), or null. It shows while the hint's
   * bubble is up: under the words in the hint area, or, docked in the column, in the guide's row beside Newton, so
   * the words above it have the column's whole height. Default null.
   */
  hintAction?: ReactNode | null;
  /** Changes on every new miss (opens the hint bubble); the hint's words and spoken length for its timing. */
  hintKey: number;
  hintText: string;
  hintSpokenMs: number | null;
  /** Changes whenever the child touches the board or a key: quiet time restarts. */
  quietKey: number;
  /** True while the child can act on the task (no nudges during a celebration or a miss). */
  awaiting: boolean;
  /** True during the celebration beat: every bubble closes so the praise card owns the moment. */
  celebrating: boolean;
  /** The characters' size in CSS px. */
  size: number;
  /** Entrance animations allowed (not calm, not reduced motion). */
  motion: boolean;
  reducedMotion: boolean;
  calm: boolean;
  /**
   * A sideways phone (`game/viewport.ts` `useShortScreen`): the ask and the nudge bubbles let presses
   * through to what is under them (they hold no buttons), since there the bubble covers the board's
   * controls (contract wave-1b.md E19). Newton's hint area keeps its own rule. Default false.
   */
  short?: boolean;
  /** Changes whenever the child presses the board on a short screen: the ask bubble tucks away (if it is up). */
  tuckAskKey?: number;
  /**
   * Where Newton's hint area docks on a sideways phone ({@link HintDock}), or null (default) for the bubble over
   * the corner. The player sets it once a hint or demonstration has opened on a short screen, and keeps it for
   * the rest of the item, so the board never jumps back under the child's finger.
   */
  dock?: HintDock | null;
}

/** One speech bubble above the corner, with its tail pointing down at the speaker. */
function Bubble({ children, testId, motion, hidden, live, passThrough = false }: {
  children: ReactNode; testId: string; motion: boolean; hidden?: boolean; live?: boolean;
  /** Let presses through to whatever the bubble covers (on a short screen; the bubble holds no button). */
  passThrough?: boolean;
}) {
  return (
    <div
      data-testid={testId}
      aria-hidden={hidden ? "true" : undefined} // the task's words are read from the hidden copy instead
      role={live ? "status" : undefined} // the nudge is announced when it appears
      className={`${motion ? "bubble-pop " : ""}${passThrough ? "pointer-events-none" : "pointer-events-auto"} relative mb-2 w-[min(86vw,26rem)] rounded-[24px] border-[3px] border-jg-ink bg-white px-4 py-2 text-lg font-black leading-snug text-jg-ink sm:text-xl`}
      style={{ boxShadow: `0 5px 0 ${PALETTE.lavender}` }}
    >
      {/* the tail, pointing down at the speaker in the corner */}
      <span aria-hidden="true" className="absolute -bottom-[11px] left-8 h-5 w-5 -rotate-45 border-b-[3px] border-l-[3px] border-jg-ink bg-white" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** A character drawn as a big round tap target (at least 56 px, the app's touch floor). */
function TalkButton({ animal, state, pulse, size, label, expanded, onClick, testId, reducedMotion, calm, glow }: {
  animal: AnimalId; state: CharacterState; pulse: number; size: number; label: string; expanded: boolean;
  onClick: () => void; testId: string; reducedMotion: boolean; calm: boolean; glow: boolean;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      data-animal={animal}
      aria-label={label} // the character is a picture: the label says what tapping does
      aria-expanded={expanded} // whether its bubble is open
      onClick={onClick}
      className={`${glow ? "soft-pulse " : ""}pointer-events-auto relative shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 transition-transform duration-100 hover:scale-105 active:scale-95`}
      style={{ width: Math.max(56, size), height: Math.max(56, size) }} // never under the 56 px touch floor
    >
      <Character animal={animal} state={state} pulse={pulse} size={size} reducedMotion={reducedMotion} calm={calm} />
    </button>
  );
}

/** The guide (and Newton after a miss) in the bottom-left corner, with the bubble rules described above. */
export function GuideCorner(props: GuideCornerProps) {
  const { guide, state, pulse, ask, askSpokenMs, onSayAsk, onHush, onSayNudge, hintGuide, hint, hintAction = null, hintKey, hintText,
    hintSpokenMs, quietKey, awaiting, celebrating, size, motion, reducedMotion, calm, short = false, tuckAskKey = 0, dock = null } = props;
  const [open, setOpen] = useState<"task" | "hint" | "nudge" | null>("task"); // which bubble is up (a new task opens with its ask)
  const [opened, setOpened] = useState(0); // bumps on every (re)open, restarting that bubble's own timer
  const [nudges, setNudges] = useState(0); // nudges shown since the child last touched anything

  /** Open a bubble now (and restart its timer). */
  const show = (which: "task" | "hint" | "nudge") => {
    setOpen(which);
    setOpened((n) => n + 1);
  };

  // A bubble closes on its own once it has been heard and read.
  useEffect(() => {
    if (open === null) return; // nothing to close
    const holdMs = open === "task" ? bubbleHoldMs(ask, askSpokenMs) : open === "hint" ? bubbleHoldMs(hintText, hintSpokenMs) : NUDGE_SHOW_MS; // per bubble
    const id = setTimeout(() => setOpen(null), holdMs); // tuck it away
    return () => clearTimeout(id);
  }, [open, opened, ask, askSpokenMs, hintText, hintSpokenMs]);

  // A new miss: Newton's hint bubble opens over the guide's.
  const lastHint = useRef(hintKey); // the miss already shown
  useEffect(() => {
    if (hintKey === lastHint.current) return; // same miss
    lastHint.current = hintKey;
    if (hint !== null) show("hint"); // explain the new miss
  }, [hintKey, hint]);

  // The celebration owns the moment: close every bubble.
  useEffect(() => {
    if (celebrating) setOpen(null);
  }, [celebrating]);

  // A press on the board (a sideways phone): the ask tucks away, so nothing it covered stays covered. The
  // press itself still reaches the piece; the guide's button shows the ask again.
  const lastTuck = useRef(tuckAskKey); // the press already handled
  useEffect(() => {
    if (tuckAskKey === lastTuck.current) return;
    lastTuck.current = tuckAskKey;
    setOpen((now) => (now === "task" ? null : now)); // only the ask: Newton's hint and the nudge keep their own rules
  }, [tuckAskKey]);

  // Any touch means the child is working: the quiet clock restarts from the first nudge.
  useEffect(() => setNudges(0), [quietKey]);

  // Quiet for a while with nothing open: offer to explain again, then again after more quiet time.
  useEffect(() => {
    if (!awaiting || celebrating || open !== null) return; // only while the child can act and nothing is up
    const wait = nudges === 0 ? NUDGE_FIRST_MS : NUDGE_REPEAT_MS; // first offer sooner, repeats spaced out
    const id = setTimeout(() => {
      show("nudge"); // the small "tap me" bubble
      setNudges((n) => n + 1);
      onSayNudge(); // and the guide says it
    }, wait);
    return () => clearTimeout(id);
  }, [awaiting, celebrating, open, nudges, quietKey, onSayNudge]);

  /** Tapping the guide: hide the task if it is showing, otherwise show it and say it again. */
  const tapGuide = () => {
    if (open === "task") {
      setOpen(null);
      onHush();
      return;
    }
    show("task");
    onSayAsk();
  };

  /** Tapping Newton: hide the hint if it is showing, otherwise show it; the panels say it again as they open. */
  const tapHint = () => {
    if (open === "hint") {
      setOpen(null);
      onHush();
      return;
    }
    show("hint"); // remounting the hint panels speaks the hint again (they speak on mount)
  };

  const nudging = open === "nudge"; // the guide is offering help
  const hintUp = open === "hint" && hint !== null;
  // Where the hint area is drawn: over the corner (tall screens), filling the docked column above the guide's
  // buttons (its own height capped by the column, so long words scroll inside it and never cover the board), or
  // in the band above a number pad. The area itself takes no presses, only its panels and buttons do: the gaps
  // between them and the room beside a short button (the drop to concrete) let a tap through to what is under it.
  // Above a pad the words and the drop to concrete stand side by side, so the area stays in the pad's top band.
  const hintPlace =
    dock === "column"
      ? "mb-1 min-h-0 w-full flex-col gap-1.5"
      : dock === "top"
        ? `${DOCK_TOP_PLACE} flex-row items-start gap-1.5`
        : "mb-2 w-[min(92vw,30rem)] flex-col gap-2";
  const hintArea = hintUp && (
    <div
      data-testid="hint-area"
      data-animal={hintGuide}
      data-dock={dock ?? undefined}
      className={`${motion ? "bubble-pop " : ""}pointer-events-none flex ${hintPlace} *:pointer-events-auto`}
    >
      {hint}
      {dock !== "column" && hintAction}
    </div>
  );
  // Docked in the column, the corner fills it from below "← Map" to the bottom, its buttons at the foot and the
  // bubbles above them; the ask and the nudge stay as wide as ever (they let presses through on a short screen).
  const cornerPlace = dock === "column" ? `${DOCK_COLUMN_TOP} ${HINT_DOCK_WIDTH} justify-end` : "";
  return (
    // Three layers, not one (fix-verify, 2026-11-05): the bubbles and hint panels (z-38) over everything on the
    // board, a number pad's keys (z-35) over the guide's buttons (z-30), and Newton's note (z-40) over the bubbles.
    // On a sideways phone a pad fills the board's width, and a key whose corner the frog or Newton overlaps must
    // still take the tap; the buttons stay tappable wherever no key covers them. The corner itself sets no z, so
    // its layers stack among the board's.
    <>
    <div data-testid="guide-corner" data-dock={dock ?? undefined} className={`pointer-events-none absolute bottom-0 left-0 flex flex-col items-start ${cornerPlace}`}>
      <div data-testid="guide-bubbles" className={`relative z-[38] flex flex-col items-start ${dock === "column" ? "min-h-0 w-full" : ""}`}>
      {open === "task" && (
        <Bubble testId="guide-bubble" motion={motion} hidden passThrough={short}>
          {ask}
        </Bubble>
      )}
      {dock !== "top" && hintArea}
      {nudging && (
        <Bubble testId="guide-nudge" motion={motion} live passThrough={short}>
          {TAP_ME_LINE}
        </Bubble>
      )}
      </div>
      <div data-testid="guide-buttons" className={`relative z-30 flex items-end gap-1 ${dock === "column" ? "max-w-full" : ""}`}>
        <TalkButton
          animal={guide}
          state={nudging ? "attention" : state}
          pulse={pulse}
          size={size}
          label={open === "task" ? "Hide what to do" : "Hear what to do again"}
          expanded={open === "task"}
          onClick={tapGuide}
          testId="guide-button"
          reducedMotion={reducedMotion}
          calm={calm}
          glow={nudging && motion}
        />
        {hint !== null && (
          <TalkButton
            animal={hintGuide}
            state="idle"
            pulse={hintKey}
            size={Math.round(size * 0.8)}
            label={open === "hint" ? "Hide the hint" : "Hear the hint again"}
            expanded={open === "hint"}
            onClick={tapHint}
            testId="hint-guide-button"
            reducedMotion={reducedMotion}
            calm={calm}
            glow={false}
          />
        )}
        {/* Docked in the column, the hint's button stands beside Newton, so the words above have the column's height. */}
        {dock === "column" && hintUp && hintAction}
      </div>
    </div>
    {/* Above a number pad the hint area is placed against the play screen itself, not the corner. */}
    {dock === "top" && hintArea}
    </>
  );
}
