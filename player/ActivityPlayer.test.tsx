import { NARRATION_RATE } from "../core/constants";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { ActivityPlayer, concreteNoun } from "./ActivityPlayer";
import { CONTENT } from "../content/index";
import { kindKey, tiersFor } from "../core/kind";
import { registerRenderer, clearRenderers } from "./registry";
import { type Answer, gradeAnswer, type RendererProps } from "./kernel";
import { correctionFor } from "../content/misconceptions";
import type { Activity } from "../core/types";
import { STATE_DURATION_MS } from "../game/characters";
import { CELEBRATE_MS_CALM } from "../core/constants";
import { CONTINUE_ARM_MS } from "./feedback/FeedbackBeat";
import { ClockContext, createManualClock } from "../game/characters/clock";
import TenFrame from "../manipulatives/TenFrame";
import NumberLine from "../manipulatives/NumberLine";

// speakPrompt/stopSpeaking are spied so we can assert narration without a real
// Web Speech API; the chimes are no-ops in the test env (no AudioContext).
vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  const narrationDurationMs = vi.fn((_text: string, _speaker?: string): number | null => null);
  return {
    ...actual,
    speakPrompt: vi.fn(),
    speakText: vi.fn(),
    narrationDurationMs,
    // the clip's length, else the on-device voice's estimate, as the real one does (through the mock above)
    spokenDurationMs: vi.fn((text: string, speaker?: string): number | null => narrationDurationMs(text, speaker) ?? actual.estimatedSpeechMs(text)),
    stopSpeaking: vi.fn(),
    playSuccessChime: vi.fn(),
    playRetryChime: vi.fn(),
  };
});
import { estimatedSpeechMs, narrationDurationMs, speakPrompt, speakText, spokenDurationMs } from "../audio/narration";
// Whether a board can give up a column beside it is read from layout, which happy-dom has none of: a spy that
// answers as the real check does on a page without layout (yes), so a test can make a board too wide for it.
vi.mock("../game/boardFit", async () => {
  const actual = await vi.importActual<typeof import("../game/boardFit")>("../game/boardFit");
  return { ...actual, boardKeepsClear: vi.fn(() => true) };
});
import { boardKeepsClear } from "../game/boardFit";
import { praiseFor } from "../game/story";
import { guideFor } from "../game/guides";
import { celebrationState } from "./ActivityPlayer";
import { bubbleHoldMs, TAP_ME_LINE } from "./guideTalk";
import { NUDGE_FIRST_MS, NUDGE_SHOW_MS } from "../core/constants";
import { selectHint } from "./hints";
import { abstractHint } from "../manipulatives/abstractSentence";
import { TRUE_FALSE } from "./wave1bSamples";
import { SHORT_SCREEN_QUERY } from "../game/viewport";

const item: Activity = {
  id: "t1", type: "ten_frame_build", target: 7, frames: 1,
  skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a",
};

/** The beat after a first-try win (the guide's level 2 celebration) and after a miss (level 1). */
const FIRST_TRY_BEAT = STATE_DURATION_MS.celebrate2;
const RETRY_BEAT = STATE_DURATION_MS.celebrate1;

// A stub renderer with two buttons that commit a right / wrong answer, and that shows what the
// player tells it about the guide's demonstration and the size of the celebration.
function StubRenderer({ onAnswer, demonstrating, bigCelebration }: RendererProps) {
  return (
    <>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 7 })}>right</button>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 4 })}>wrong</button>
      <span data-testid="stub-flags" data-demonstrating={String(Boolean(demonstrating))} data-big={String(Boolean(bigCelebration))} />
    </>
  );
}

function renderPlayer(onComplete = vi.fn(), reducedMotion = true) {
  render(
    <ActivityPlayer
      activity={item}
      reducedMotion={reducedMotion}
      audioEnabled={false}
      calmMode={false}
      onComplete={onComplete}
    />,
  );
  return onComplete;
}

describe("ActivityPlayer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    // Earlier keyboard tests leave the last input as the keyboard, which holds the beat open.
    fireEvent.pointerDown(document.body);
    vi.mocked(speakPrompt).mockClear();
    vi.mocked(speakText).mockClear();
    vi.mocked(narrationDurationMs).mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("holds the celebration beat — onComplete fires only AFTER the beat timer, exactly once (the flashcard-feel fix)", () => {
    const onComplete = renderPlayer(vi.fn(), false);
    fireEvent.click(screen.getByText("right"));

    // The beat is visible and onComplete has NOT fired yet (the whole bug fix).
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Only after the celebration timer elapses does the advance fire: the guide's level 2
    // celebration, 2.5 s, for a first try.
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("with motion off the beat is the short calm beat", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS_CALM - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("records the answer as the celebration opens, before the beat ends", () => {
    const onAnswered = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onAnswered={onAnswered} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByText("right"));
    expect(onAnswered).toHaveBeenCalledTimes(1);
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("a double tap on Done does not skip the celebration: Keep going arms after a moment", () => {
    const onComplete = renderPlayer(vi.fn(), false);
    fireEvent.click(screen.getByText("right"));
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
  });

  it("on the keyboard the beat waits for Keep going instead of timing out", () => {
    const onComplete = renderPlayer(vi.fn(), false);
    fireEvent.keyDown(document.body, { key: "Enter" });
    fireEvent.click(screen.getByText("right"));
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT * 4); });
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(document.body);
  });

  it("tap-to-continue advances immediately and onComplete fires exactly once", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));

    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(CONTINUE_ARM_MS); });
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);

    // The timer that was still pending must not fire a second time.
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("first-try success reports firstTry=true with process praise", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByText(/You did it/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("wrong answer shows the hint panel, does not complete, and the renderer stays interactive for a later correct answer (firstTry=false)", () => {
    const onComplete = renderPlayer();

    fireEvent.click(screen.getByText("wrong"));
    expect(onComplete).not.toHaveBeenCalled();
    const hint = screen.getByTestId("hint-panel");
    expect(hint).toBeInTheDocument();
    // First miss → the gentlest rung (never the worked example — spec §8).
    expect(hint).toHaveAttribute("data-hint-step", "nudge");

    // Renderer still interactive: a correct commit re-grades → beat → advance.
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // A win after a hint is the level 1 celebration: 1.5 s.
    act(() => { vi.advanceTimersByTime(RETRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    // A miss before success is a slip — BKT must NOT treat this as known.
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), false, false);
  });

  it("keeps the board on screen but inert through the celebration, so the child cannot re-answer", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    // What the child built stays visible and celebrates, but the board is inert.
    const board = screen.getByTestId("board");
    expect(board).toHaveAttribute("inert");
    expect(board).toHaveAttribute("data-celebrating", "true");
    // Even a stray commit mid-beat cannot answer again: still exactly one advance.
    fireEvent.click(screen.getByText("wrong"));
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("shows the specific process praise for what the child did", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-praise")).toHaveTextContent("Wow! You put in 7 bananas, one at a time!");
  });

  it("opens the hint in Newton's bubble over the scene, never inside the board's layout", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("wrong"));
    const hint = screen.getByTestId("hint-panel");
    expect(screen.getByTestId("guide-corner")).toContainElement(hint); // a floating bubble in the corner
    expect(screen.getByTestId("board")).not.toContainElement(hint); // so it cannot push the board or Done down
    expect(screen.getByTestId("hint-guide-button")).toHaveAttribute("data-animal", "newton"); // Newton steps in
    fireEvent.click(screen.getByTestId("hint-guide-button")); // tap Newton: the hint tucks away
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hint-guide-button")); // tap again: back
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
  });

  it("renders a safe fallback for an unregistered activity type", () => {
    clearRenderers();
    const onComplete = vi.fn();
    render(
      <ActivityPlayer
        activity={item}
        reducedMotion
        audioEnabled={false}
        calmMode={false}
        onComplete={onComplete}
      />,
    );
    expect(screen.getByTestId("renderer-missing")).toBeInTheDocument();
  });

  it("with audio on, the prompt is narrated on mount and tapping the guide says it again", () => {
    render(
      <ActivityPlayer
        activity={item}
        reducedMotion
        audioEnabled
        calmMode={false}
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Ooh, bananas! Put 7 bananas in my basket!"); // the hidden copy for screen readers
    expect(speakPrompt).toHaveBeenCalled(); // narrated once on mount

    const before = vi.mocked(speakPrompt).mock.calls.length;
    const guide = screen.getByTestId("guide-button");
    fireEvent.click(guide); // the task bubble is open on a new task: the first tap hides it
    expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument();
    expect(vi.mocked(speakPrompt).mock.calls.length).toBe(before); // hiding says nothing
    fireEvent.click(guide); // the second tap shows it and says it again, in the guide's voice
    expect(screen.getByTestId("guide-bubble")).toHaveTextContent("Put 7 bananas in my basket!");
    expect(vi.mocked(speakPrompt).mock.calls.length).toBe(before + 1);
    expect(vi.mocked(speakPrompt).mock.calls.at(-1)?.[2]).toBe("beaker");
  });

  it("the task shows in the guide's bubble long enough to read, tucks away, and tapping the guide toggles it", () => {
    renderPlayer(); // sound off
    const ask = "Ooh, bananas! Put 7 bananas in my basket!";
    expect(screen.getByTestId("guide-bubble")).toHaveTextContent(ask); // shown on a new task
    act(() => { vi.advanceTimersByTime(bubbleHoldMs(ask, null) - 1); });
    expect(screen.getByTestId("guide-bubble")).toBeInTheDocument(); // still up while it is being read
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument(); // then it tucks away

    const guide = screen.getByTestId("guide-button");
    expect(guide).toHaveAccessibleName("Hear what to do again");
    fireEvent.click(guide);
    expect(screen.getByTestId("guide-bubble")).toHaveTextContent(ask);
    expect(guide).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(guide);
    expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument();
    expect(speakPrompt).not.toHaveBeenCalled(); // sound off: words only
  });

  it("after quiet time the guide offers to explain again, then lets it go; a touch restarts the wait", () => {
    renderPlayer();
    act(() => { vi.advanceTimersByTime(bubbleHoldMs("Ooh, bananas! Put 7 bananas in my basket!", null)); }); // the task bubble closes
    act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS - 1); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    const nudge = screen.getByTestId("guide-nudge");
    expect(nudge).toHaveAttribute("role", "status"); // announced
    expect(nudge).toHaveTextContent(TAP_ME_LINE);
    act(() => { vi.advanceTimersByTime(NUDGE_SHOW_MS); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument(); // it does not nag

    fireEvent.pointerDown(screen.getByRole("region", { name: "activity" })); // the child gets back to work
    act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS - 1); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument(); // the quiet clock restarted
  });

  describe("spoken praise", () => {
    function renderAudioPlayer(onComplete = vi.fn()) {
      render(
        <ActivityPlayer
          activity={item}
          reducedMotion
          audioEnabled
          calmMode={false}
          onComplete={onComplete}
        />,
      );
      return onComplete;
    }

    it("says the process praise as the celebration opens, first-try wording on a clean win", () => {
      renderAudioPlayer();
      expect(speakText).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText("right"));

      expect(speakText).toHaveBeenCalledTimes(1);
      expect(speakText).toHaveBeenCalledWith(praiseFor(item, true), guideFor(item));
    });

    it("says the retry wording when the win followed a miss", () => {
      renderAudioPlayer();
      fireEvent.click(screen.getByText("wrong"));
      vi.mocked(speakText).mockClear();

      fireEvent.click(screen.getByText("right"));

      expect(speakText).toHaveBeenCalledWith(praiseFor(item, false), guideFor(item));
    });

    it("keeps the beat up until the praise clip has finished, plus a breath", () => {
      vi.mocked(narrationDurationMs).mockReturnValue(4000);
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(4399);
      });
      expect(onComplete).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("never holds the beat longer than eight seconds of speech, stretched by the speaking speed", () => {
      vi.mocked(narrationDurationMs).mockReturnValue(60_000); // an impossibly long praise clip
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(8000 / NARRATION_RATE - 1); // just before the cap (16 s at half speed)
      });
      expect(onComplete).not.toHaveBeenCalled(); // slow praise is not cut off at the old 8 s
      act(() => {
        vi.advanceTimersByTime(1); // reach the cap
      });
      expect(onComplete).toHaveBeenCalledTimes(1); // and the game moves on
    });

    it("holds the beat for the on-device voice's estimated length when the praise has no clip yet", () => {
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));
      // a pending line plays in the device voice: its length is estimated from its words, at the speaking speed
      const hold = Math.max(FIRST_TRY_BEAT, estimatedSpeechMs(praiseFor(item, true)) + 400);
      expect(hold).toBeGreaterThan(FIRST_TRY_BEAT); // longer than the guide's celebration, which used to cut it off
      act(() => {
        vi.advanceTimersByTime(hold - 1);
      });
      expect(onComplete).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("keeps the normal beat when no voice will say the praise (no clip, no on-device voice)", () => {
      // Fix-verify, 2026-11-05: an estimated hold with nothing heard kept every celebration up 5-11 s.
      const impl = vi.mocked(spokenDurationMs).getMockImplementation()!;
      vi.mocked(spokenDurationMs).mockImplementation(() => null);
      try {
        const onComplete = renderAudioPlayer();
        fireEvent.click(screen.getByText("right"));
        act(() => {
          vi.advanceTimersByTime(FIRST_TRY_BEAT);
        });
        expect(onComplete).toHaveBeenCalledTimes(1);
      } finally {
        vi.mocked(spokenDurationMs).mockImplementation(impl);
      }
    });

    it("says nothing with audio off", () => {
      const onComplete = renderPlayer();
      fireEvent.click(screen.getByText("right"));
      act(() => {
        vi.advanceTimersByTime(FIRST_TRY_BEAT);
      });

      expect(speakText).not.toHaveBeenCalled();
      expect(narrationDurationMs).not.toHaveBeenCalled();
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  });
});

describe("ActivityPlayer — CPA tiers on the real renderers", () => {
  const line: Activity = {
    id: "nl", type: "number_line_jump", start: 3, target: 7, step: 4,
    skills: ["number_sense.count"], cpa: "pictorial", promptAudio: "a",
  };

  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", TenFrame);
    registerRenderer("number_line_jump", NumberLine);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(activity: Activity, skillMastery?: number) {
    render(
      <ActivityPlayer
        activity={activity}
        reducedMotion
        audioEnabled={false}
        calmMode={false}
        skillMastery={skillMastery}
        onComplete={vi.fn()}
      />,
    );
  }

  it("with no mastery estimate the authored tier renders (concrete berries)", () => {
    play(item);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
  });

  it("mastery above the progression line moves concrete → pictorial; 'Show me with blocks' switches back to concrete", () => {
    play(item, 0.9);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "pictorial");
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");

    // A miss (empty frame) opens the hint and offers the blocks.
    fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
  });

  it("'Show me with ...' pressed by keyboard leaves focus on the question, never on the page", () => {
    play(item, 0.9);
    fireEvent.click(screen.getByTestId("tenframe-done")); // a miss: Newton's bubble offers the blocks
    const drop = screen.getByTestId("drop-to-concrete");
    drop.focus(); // the child has tabbed to the switch
    expect(document.activeElement).toBe(drop);
    fireEvent.keyDown(drop, { key: "Enter" }); // and presses Enter, which a browser turns into the button's click
    fireEvent.click(drop);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete"); // the board is concrete now
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument(); // the switch has gone
    expect(document.activeElement).not.toBe(document.body); // focus did not fall to the page
    expect(document.activeElement).toBe(screen.getByTestId("story-ask")); // it is on the question, which a screen reader reads
  });

  it("a tap on a bubble tucks it, so a piece under it is one tap away; a button inside Newton's bubble still works", () => {
    play(item, 0.9);
    fireEvent.pointerDown(screen.getByTestId("guide-bubble")); // the child taps where the ask covers the board
    expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument();
    expect(screen.getByTestId("guide-button")).toBeInTheDocument(); // the guide stays: tapping it shows the ask again
    fireEvent.click(screen.getByTestId("tenframe-done")); // a miss: Newton's bubble with the hint and the switch
    const drop = screen.getByTestId("drop-to-concrete");
    fireEvent.pointerDown(drop); // a press on the switch is not a tuck
    fireEvent.click(drop);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete");
    fireEvent.pointerDown(screen.getByTestId("hint-panel")); // a tap on the hint's words tucks it
    expect(screen.queryByTestId("hint-area")).not.toBeInTheDocument();
    expect(screen.getByTestId("hint-guide-button")).toBeInTheDocument();
  });

  it("mastery moves an authored-pictorial item to abstract (the pad); a miss + 'Show me with blocks' drops to concrete", () => {
    play(line, 0.9);
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "abstract");
    expect(screen.getByTestId("abstract-pad")).toBeInTheDocument();
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("3 plus 4 equals what number?");

    fireEvent.click(screen.getByTestId("abstract-key-8"));
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
  });

  it("a correct abstract answer is graded exactly like a placed marker: the celebration beat follows", () => {
    play(line, 0.9);
    fireEvent.click(screen.getByTestId("abstract-key-7"));
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
  });

  it("two misses step the tier back one level on their own (abstract → pictorial)", () => {
    play(line, 0.9);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByTestId(`abstract-key-${i + 1}`));
      fireEvent.click(screen.getByTestId("abstract-done"));
    }
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
  });

  it("after a fallback the child celebrates on the board they solved it on (the tier does not snap back mid-beat)", () => {
    play(line, 0.9);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByTestId(`abstract-key-${i + 1}`));
      fireEvent.click(screen.getByTestId("abstract-done"));
    }
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
    // Solve it on the pictorial line: the marker starts on 3; move it to 7.
    const marker = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(marker, { key: "Enter" });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(marker, { key: "ArrowRight" });
    fireEvent.keyDown(marker, { key: "Enter" });
    fireEvent.click(screen.getByTestId("numberline-done"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
    expect(screen.getByTestId("beat-praise")).toHaveTextContent("You kept trying! You hopped the marker to 7!");
  });

  it("a miss on the pad gets hint copy about the sentence, not about hops or a ten-frame that is not on screen", () => {
    play(line, 0.9);
    fireEvent.click(screen.getByTestId("abstract-key-8")); // one hop too far
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "abstract");
    const panel = screen.getByTestId("hint-panel");
    expect(panel).toHaveAttribute("data-hint-step", "nudge");
    expect(panel).toHaveTextContent("Read it again: 3 + 4 = ?");
    // The manipulative-specific correction ("recount your hops") is held back on the pad.
    expect(document.querySelector('[data-feedback="correction"]')).toBeNull();
    expect(screen.getByRole("region", { name: "activity" })).not.toHaveTextContent(/hop|ten-frame|dots/i);

    // Back on a drawn board (Show me with blocks), the board's own copy returns.
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(document.querySelector('[data-feedback="correction"]')).not.toBeNull();
    expect(screen.getByTestId("hint-panel")).toHaveTextContent("Start at 3. Hop to the target.");
  });

  it("the guide's ask follows the tier on screen", () => {
    play(line, 0.9);
    expect(screen.getByTestId("story-ask")).toHaveTextContent("What number goes in the box?");
  });

  it("while Newton demonstrates, the board points at what he means: the cells to fill glow until the first try", () => {
    const two: Activity = { ...item, id: "tf2", target: 2 };
    render(<ActivityPlayer activity={two} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} demonstrate />);
    expect(screen.queryAllByTestId("hint-ring")).toEqual([]); // the guide asks first: nothing glows yet
    act(() => { vi.advanceTimersByTime(bubbleHoldMs(screen.getByTestId("story-ask").textContent ?? "", null)); });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
    expect(screen.getAllByTestId("hint-ring").map((r) => r.getAttribute("data-ring-for"))).toEqual(["cell-0", "cell-1"]);
    fireEvent.click(screen.getByTestId("tenframe-done")); // the first try (an empty frame): the demonstration is over
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument();
  });

  it("the narrowed hint's highlight reaches the stage: the cells to fill get the hint ring", () => {
    play(item);
    // One berry placed (a real attempt), then three wrong Dones climb to the narrowed rung.
    const berry = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.keyDown(berry, { key: "Enter" });
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "narrowed");
    const rings = screen.getAllByTestId("hint-ring").map((r) => r.getAttribute("data-ring-for"));
    expect(rings).toEqual(["cell-0", "cell-1", "cell-2", "cell-3", "cell-4", "cell-5", "cell-6"]);
  });

  it("names a misconception once: the same mistake again moves on to the next hint without repeating it", () => {
    play({ ...item, target: 2 });
    const berry = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.click(screen.getByTestId("tenframe-done"));
    const correction = () => document.querySelector('[data-feedback="correction"]');
    expect(correction()).toHaveTextContent("So close");
    fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(correction()).toBeNull();
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "strategy");
  });

  it("Done on an untouched board opens a nudge instead of grading a miss", () => {
    play(item);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
    expect(screen.queryByText(/So close/)).not.toBeInTheDocument();
  });

  it("never puts a kind that stops at pictorial on the pad: mastery keeps a scatter count on the board", () => {
    const scatter: Activity = { ...item, id: "sc", variant: "scatter", scatterSeed: 1, cpa: "pictorial" };
    play(scatter, 0.9); // the policy asks for abstract; a scatter count has no sentence
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "pictorial");
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
  });
});

describe("ActivityPlayer — the tier stays within what the item's kind can draw", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("compare_quantity", StubRenderer);
    registerRenderer("balance_equation", StubRenderer);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(activity: Activity, skillMastery?: number) {
    render(
      <ActivityPlayer activity={activity} reducedMotion audioEnabled={false} calmMode={false} skillMastery={skillMastery} onComplete={vi.fn()} />,
    );
  }

  it("keeps a compare item on its bunches of bananas whatever the mastery, and offers no switch back", () => {
    const compare: Activity = { id: "cq", type: "compare_quantity", a: 3, b: 7, skills: ["number_sense.compare"], cpa: "concrete", promptAudio: "a" };
    play(compare, 0.95);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "concrete");
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
  });

  it("plays an unknown minuend only as the sentence, so a miss offers no stones to switch to", () => {
    const minuend: Activity = {
      id: "bm", type: "balance_equation", variant: "any_slot", left: { left: 8, op: "-", right: 3 }, right: 5, missing: "left", unknown: "left",
      skills: ["equality.relation"], cpa: "concrete", promptAudio: "a",
    };
    play(minuend);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "abstract");
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "abstract");
  });

  it("a judge card's sentence tier is not the pad: a miss there gets the board's hint and correction, never the pad's", () => {
    // Fair Seesaw? at its abstract tier is the written sentence and three verdict buttons (answeredOnPad).
    render(<ActivityPlayer activity={TRUE_FALSE} cpa="abstract" reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "abstract");
    fireEvent.click(screen.getByText("wrong")); // the stub's count answer: a miss
    expect(screen.getByTestId("hint-panel")).toHaveTextContent(selectHint(TRUE_FALSE, "nudge").caption);
    // and a pad item's sentence tier is still the pad: its rung is re-said about the sentence
    cleanup();
    const pad: Activity = { id: "bp", type: "balance_equation", left: 7, right: { left: 3, op: "+", right: 4 }, missing: "left", skills: ["equality.relation"], cpa: "abstract", promptAudio: "a" };
    render(<ActivityPlayer activity={pad} cpa="abstract" reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toHaveTextContent(abstractHint(pad, selectHint(pad, "nudge")).caption);
  });
});

describe("ActivityPlayer — 'Show me with ...' names the concrete tier's things", () => {
  it("names real things for every kind that has a concrete tier to switch to", () => {
    const seen = new Map<string, string>(); // kind -> the noun its first item gets
    for (const item of CONTENT.filter((c) => tiersFor(c).includes("concrete"))) {
      const noun = concreteNoun(item);
      expect(noun, item.id).not.toBe("real things");
      if (!seen.has(kindKey(item))) seen.set(kindKey(item), noun);
    }
    expect(seen.get("base_ten_compose:bundle")).toBe("bamboo sticks"); // Bamboo Bundler's loose sticks
    expect(seen.get("fact_recall:within_5")).toBe("fingers"); // Five-Finger Facts' hands
    expect(seen.get("number_line_jump:count_on_from")).toBe("Beaker"); // Beaker on the vines, as Rhythm on the pads
  });

  it("names every Wave 1a kind's things exactly as before the pieces fallback (Wave 1b F5)", () => {
    // Every noun each Wave 1a kind's concrete-tier items got at the F4 tip (c072a68). Wave 1b's kinds get
    // their rows at INT-2, once they have items.
    const WAVE_1A_NOUNS: Record<string, string[]> = {
      "balance_equation:any_slot": ["stones"],
      "balance_equation:default": ["stones"],
      "balance_equation:turnaround": ["stones"],
      "base_ten_compose:bundle": ["bamboo sticks"],
      "base_ten_compose:default": ["bamboo and nuts"],
      "compare_quantity:default": ["bananas"],
      "compare_quantity:numerals": ["bananas"],
      "fact_recall:default": ["coconuts"],
      "fact_recall:within_5": ["fingers"],
      "make_ten:default": ["coconuts"],
      "make_ten:hidden": ["bananas"],
      "make_ten:spill": ["coconuts"],
      "number_line_jump:count_back": ["Beaker"],
      "number_line_jump:count_on_from": ["Beaker"],
      "number_line_jump:decades": ["Beaker"],
      "number_line_jump:default": ["Beaker", "monkeys"],
      "number_line_jump:leap": ["Rhythm"],
      "ten_frame_build:chain": ["monkeys"],
      "ten_frame_build:default": ["bananas", "nuts"],
      "ten_frame_build:fill_to": ["bananas"],
      "ten_frame_build:join": ["frogs"],
      "ten_frame_build:scatter": ["fireflies"],
    };
    const seen: Record<string, string[]> = {};
    for (const item of CONTENT.filter((c) => tiersFor(c).includes("concrete") && Object.hasOwn(WAVE_1A_NOUNS, kindKey(c)))) {
      const nouns = (seen[kindKey(item)] ??= []);
      const noun = concreteNoun(item);
      if (!nouns.includes(noun)) nouns.push(noun);
    }
    for (const nouns of Object.values(seen)) nouns.sort();
    expect(seen).toEqual(WAVE_1A_NOUNS);
  });
});

describe("ActivityPlayer — the jungle cast follows the lifecycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    // Earlier keyboard tests leave the last input as the keyboard, which holds the beat open.
    fireEvent.pointerDown(document.body);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(opts: { firstOfSession?: boolean; masteredBy?: (firstTry: boolean) => boolean; onComplete?: () => void; reducedMotion?: boolean } = {}) {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <ActivityPlayer
          activity={item}
          reducedMotion={opts.reducedMotion ?? true}
          audioEnabled={false}
          calmMode={false}
          firstOfSession={opts.firstOfSession}
          masteredBy={opts.masteredBy}
          onComplete={opts.onComplete ?? vi.fn()}
        />
      </ClockContext.Provider>,
    );
    return clock;
  }

  const section = () => screen.getByRole("region", { name: "activity" });
  const guideState = () => section().getAttribute("data-guide-state");

  it("the region's guide hosts: Beaker the Monkey welcomes the child to Banana Grove", () => {
    play({ firstOfSession: true });
    expect(section()).toHaveAttribute("data-guide", "beaker");
    expect(section()).toHaveAttribute("data-region", "number_meadow");
    expect(screen.getByTestId("guide-button")).toHaveAttribute("data-animal", "beaker"); // the guide in the corner
    expect(guideState()).toBe("welcome");
  });

  it("the first item of a session: welcome for 2 s, then the 3 s demonstration on the board, then idle", () => {
    const clock = play({ firstOfSession: true });
    expect(guideState()).toBe("welcome");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "false");
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    expect(guideState()).toBe("demonstrate");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "true");
    act(() => clock.advance(STATE_DURATION_MS.demonstrate));
    expect(guideState()).toBe("idle");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "false");
  });

  it("a later item opens without the welcome wave (the guide waves once per session)", () => {
    play({ firstOfSession: false });
    expect(guideState()).toBe("idle");
  });

  it("the hint area lets a press through its empty parts: only its panels and buttons take presses", () => {
    // After a miss the area is a column as wide as the corner allows; the drop-to-concrete button is
    // shorter than it, and the room beside it lies over the board's lower left (Done, on a tablet).
    play();
    fireEvent.click(screen.getByText("wrong"));
    const area = screen.getByTestId("hint-area");
    expect(area.className).toMatch(/(^|\s)pointer-events-none(\s|$)/);
    expect(area.className).toMatch(/(^|\s)\*:pointer-events-auto(\s|$)/); // every panel and button inside still answers
    expect(area.className).not.toMatch(/(^|\s)pointer-events-auto(\s|$)/);
    expect(area.children.length).toBeGreaterThan(0);
  });

  it("misses climb the support states: encourage, then the hint gesture with Newton, then Zen's breath", () => {
    play();
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("encourage");
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-animal", "newton");
    expect(screen.queryByTestId("zen-support")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("hint");
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("support");
    expect(screen.getByTestId("zen-support")).toHaveTextContent("slow breath");
  });

  it("a first-try win is the medium celebration; a win after a hint is the small one", () => {
    play();
    fireEvent.click(screen.getByText("right"));
    expect(guideState()).toBe("celebrate2");
    expect(screen.queryByTestId("journey")).not.toBeInTheDocument();
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-big", "false");
  });

  it("after a miss the win is celebrate1 and lasts 1.5 s", () => {
    const onComplete = vi.fn();
    play({ onComplete, reducedMotion: false });
    fireEvent.click(screen.getByText("wrong"));
    fireEvent.click(screen.getByText("right"));
    expect(guideState()).toBe("celebrate1");
    act(() => { vi.advanceTimersByTime(STATE_DURATION_MS.celebrate1 - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("a win that masters the skill: the big celebration, confetti on the board, Journey flies in, 3.5 s beat", () => {
    const onComplete = vi.fn();
    const masteredBy = vi.fn(() => true);
    play({ masteredBy, onComplete, reducedMotion: false });
    fireEvent.click(screen.getByText("right"));
    expect(masteredBy).toHaveBeenCalledWith(true, false, undefined); // no demonstration opened before this try; a ten-frame names no strategy
    expect(guideState()).toBe("celebrate3");
    expect(screen.getByTestId("journey")).toHaveAttribute("data-animal", "journey");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-big", "true");
    act(() => { vi.advanceTimersByTime(STATE_DURATION_MS.celebrate3 - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("mastery only counts on a first try (the session records a slip as not-known)", () => {
    expect(celebrationState(true, true)).toBe("celebrate3");
    expect(celebrationState(false, true)).toBe("celebrate1");
    expect(celebrationState(true, false)).toBe("celebrate2");
  });

  it("30 s with no touch brings the attention state; the guide glows only when motion is allowed", () => {
    const clock = play();
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    act(() => clock.advance(30_000));
    expect(guideState()).toBe("attention");
    // reduced motion is on in this render, so the guide does not pulse
    expect(screen.getByTestId("guide-button").className).not.toMatch(/soft-pulse/);
  });

  it("a touch anywhere on the activity restarts the 30 s wait", () => {
    const clock = play();
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    act(() => clock.advance(20_000));
    fireEvent.pointerDown(screen.getByText("right"));
    act(() => clock.advance(20_000));
    expect(guideState()).toBe("idle");
    act(() => clock.advance(10_000));
    expect(guideState()).toBe("attention");
  });
});

describe("ActivityPlayer — how the session presents an item", () => {
  /** A cardinality ten-frame (Banana Grove's), seven bananas. */
  const seven: Activity = { ...item, id: "tf7", skills: ["number_sense.cardinality"] };
  const WORKED = "Watch: I put one in each space and count one, two, all the way to 7. Now you try.";
  const askWait = () => bubbleHoldMs(screen.getByTestId("story-ask").textContent ?? "", null); // the ask's bubble time, audio off

  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    fireEvent.pointerDown(document.body);
    vi.mocked(speakText).mockClear();
    vi.mocked(narrationDurationMs).mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(props: Partial<Parameters<typeof ActivityPlayer>[0]> = {}) {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} {...props} />
      </ClockContext.Provider>,
    );
    return clock;
  }
  const section = () => screen.getByRole("region", { name: "activity" });

  it("demonstrates a kind never played: after the guide's ask, Newton shows the worked example before any try", () => {
    const clock = play({ demonstrate: true });
    expect(section()).toHaveAttribute("data-demonstrate", "true");
    expect(section()).toHaveAttribute("data-guide-state", "demonstrate"); // the guide shows the move (no welcome: not the session's first item)
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "true");
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument(); // the ask comes first
    act(() => { vi.advanceTimersByTime(askWait() - 1); });
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    const demo = screen.getByTestId("demonstration");
    expect(demo).toHaveTextContent("Filled 7 spaces, counting each one. Now you try!");
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked");
    // One spoken line and its caption, no numbered steps: a small bubble a pre-reader does not have to read.
    expect(demo.querySelector("ol")).toBeNull();
    act(() => clock.advance(STATE_DURATION_MS.demonstrate));
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "false");
  });

  it("the demonstration counts no miss: a later miss opens the first hint rung, and the worked example never returns", () => {
    play({ demonstrate: true });
    act(() => { vi.advanceTimersByTime(askWait()); });
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked");
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument();
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge"); // miss 1: the lightest rung, as ever
  });

  it("a demonstration still waiting when the child answers never opens over the hint", () => {
    play({ demonstrate: true });
    fireEvent.click(screen.getByText("wrong")); // the child tries before the ask has been heard
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
    act(() => { vi.advanceTimersByTime(askWait() + 1000); });
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hint-guide-button")); // Newton's bubble again: still the miss's hint
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
  });

  it("reports whether the demonstration opened before the first try, so only a shown one is guided", () => {
    const onAnswered = vi.fn();
    const masteredBy = vi.fn(() => false);
    play({ demonstrate: true, onAnswered, masteredBy });
    act(() => { vi.advanceTimersByTime(askWait()); });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
    fireEvent.click(screen.getByText("right"));
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, true);
    expect(masteredBy).toHaveBeenCalledWith(true, true, undefined); // the session answers false for a guided try
  });

  it("an answer before the demonstration opened is reported as not demonstrated", () => {
    const onAnswered = vi.fn();
    play({ demonstrate: true, onAnswered });
    fireEvent.click(screen.getByText("right")); // before the ask's bubble time is up
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("a press on the board before the demonstration opens means the child is trying: it never opens, and the try is ordinary", () => {
    const onAnswered = vi.fn();
    const masteredBy = vi.fn(() => false);
    play({ demonstrate: true, onAnswered, masteredBy });
    fireEvent.pointerDown(screen.getByText("wrong")); // the child reaches into the board during the guide's ask
    act(() => { vi.advanceTimersByTime(askWait() + 1000); });
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument(); // it never lands over the attempt
    fireEvent.click(screen.getByText("right"));
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false); // not guided
    expect(masteredBy).toHaveBeenCalledWith(true, false, undefined);
  });

  it("a key that acts on the board before the demonstration opens skips it too; Tab does not", () => {
    play({ demonstrate: true });
    fireEvent.keyDown(screen.getByText("wrong"), { key: "Tab" }); // moving focus is not trying
    act(() => { vi.advanceTimersByTime(askWait()); });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
    cleanup();
    play({ demonstrate: true });
    fireEvent.keyDown(screen.getByText("wrong"), { key: "Enter" });
    act(() => { vi.advanceTimersByTime(askWait() + 1000); });
    expect(screen.queryByTestId("demonstration")).not.toBeInTheDocument();
  });

  it("a press outside the board before it opens (the guide, the page) leaves the demonstration to open", () => {
    play({ demonstrate: true });
    fireEvent.pointerDown(screen.getByTestId("guide-button")); // tapping the guide to hear the ask again
    act(() => { vi.advanceTimersByTime(askWait()); });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
  });

  it("the child's first press tucks the demonstration away, and tapping Newton shows it again", () => {
    play({ demonstrate: true });
    act(() => { vi.advanceTimersByTime(askWait()); });
    expect(screen.getByTestId("hint-area")).toContainElement(screen.getByTestId("demonstration"));
    fireEvent.pointerDown(screen.getByTestId("board")); // the child reaches for the board
    expect(screen.queryByTestId("hint-area")).not.toBeInTheDocument(); // nothing covers a piece now
    const newton = screen.getByTestId("hint-guide-button"); // Newton stays in the corner
    fireEvent.pointerDown(newton);
    fireEvent.click(newton);
    expect(screen.getByTestId("demonstration")).toBeInTheDocument(); // shown again, and pressing Newton tucked nothing
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked");
  });

  it("Tab moving focus does not tuck the demonstration; an acting key on the board does", () => {
    play({ demonstrate: true });
    act(() => { vi.advanceTimersByTime(askWait()); });
    fireEvent.keyDown(screen.getByText("right"), { key: "Tab" });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByText("right"), { key: "Enter" });
    expect(screen.queryByTestId("hint-area")).not.toBeInTheDocument();
  });

  it("an aside sits above the board, in the flow, never over it", () => {
    play({ aside: <p data-testid="note">Newton's note</p> });
    const aside = screen.getByTestId("board-aside");
    const board = screen.getByTestId("board");
    expect(aside).toContainElement(screen.getByTestId("note"));
    expect(board).not.toContainElement(aside);
    expect(aside.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // the board comes after it
    expect(aside.parentElement).toBe(board.parentElement); // siblings in the board's column, so the board fits under it
    expect(aside.className).not.toMatch(/\babsolute\b/);
  });

  it("beside a note docked on a sideways phone, the board starts right of the Map button; without one it is untouched", () => {
    // On a short screen the note docks in a column at the board's right (flex-row-reverse), so the narrower
    // board would be centred further left, under the floating "← Map" button: the board gets a left margin
    // as wide as the button (live check: a tap on the top-left space at 640x320 and 667x375 stays on the board).
    play({ aside: <p data-testid="note">Newton's note</p> });
    expect(screen.getByTestId("board").className).toMatch(/(^|\s)short:ml-32(\s|$)/);
    expect(screen.getByTestId("board-aside").parentElement!.className).toMatch(/(^|\s)short:flex-row-reverse(\s|$)/);
  });

  it("beside a docked note, a number pad keeps the board's width; the note's column takes taps only on its card", () => {
    // Fix-verify, 2026-11-05: shifted right of the Map button, Quick Facts' Back and Done went under the note
    // (and its column's empty lower part swallowed taps on Done). A pad starts below the button instead.
    registerRenderer("fact_recall", StubRenderer);
    registerRenderer("number_line_jump", StubRenderer);
    const fact = CONTENT.find((c) => c.type === "fact_recall")!;
    play({ activity: fact, aside: <p data-testid="note">Newton's note</p> });
    expect(screen.getByTestId("board").className).not.toMatch(/short:ml-/);
    const aside = screen.getByTestId("board-aside");
    expect(aside.className).toMatch(/(^|\s)short:pointer-events-none(\s|$)/);
    expect(aside.className).toMatch(/(^|\s)short:items-start(\s|$)/); // the note is as tall as its card, not the column
    cleanup();
    // a board's sentence tier is a pad too
    const line = CONTENT.find((c) => c.type === "number_line_jump" && tiersFor(c).includes("abstract"))!;
    play({ activity: line, cpa: "abstract", aside: <p data-testid="note">Newton's note</p> });
    expect(screen.getByTestId("board").className).not.toMatch(/short:ml-/);
  });

  describe("on a sideways phone the ask lets presses through and tucks on the first press on the board (E19 a)", () => {
    function withShortScreen(): () => void {
      const before = window.matchMedia;
      window.matchMedia = (query: string) =>
        ({ matches: query === SHORT_SCREEN_QUERY, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as unknown as MediaQueryList;
      return () => {
        window.matchMedia = before;
      };
    }
    /** A board whose button counts the presses that reach it. */
    const reached = vi.fn();
    function PressBoard({ onAnswer }: RendererProps) {
      return (
        <>
          <button type="button" data-testid="piece" onPointerDown={reached} onClick={() => onAnswer({ kind: "count", value: 4 })}>piece</button>
          <button type="button" onClick={() => onAnswer({ kind: "count", value: 7 })}>right</button>
        </>
      );
    }
    beforeEach(() => {
      reached.mockClear();
      clearRenderers();
      registerRenderer("ten_frame_build", PressBoard);
    });

    it("the ask and the nudge take no presses; one press on a piece reaches it and tucks the ask; the guide still toggles it", () => {
      const restore = withShortScreen();
      try {
        render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
        const ask = screen.getByTestId("guide-bubble");
        expect(ask.className).toMatch(/(^|\s)pointer-events-none(\s|$)/);
        expect(ask.className).not.toMatch(/pointer-events-auto/);
        fireEvent.pointerDown(screen.getByTestId("piece")); // the press lands on the piece under the bubble
        expect(reached).toHaveBeenCalledTimes(1); // the piece took it
        expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument(); // and the ask tucked away with it
        expect(screen.getByTestId("story-ask")).toHaveTextContent("Put 7 bananas in my basket!"); // the screen reader's copy stays
        fireEvent.click(screen.getByTestId("guide-button")); // the guide shows it again
        expect(screen.getByTestId("guide-bubble")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("guide-button")); // and hides it
        expect(screen.queryByTestId("guide-bubble")).not.toBeInTheDocument();
        // quiet for a while: the "tap me" nudge lets presses through too
        act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS); });
        expect(screen.getByTestId("guide-nudge").className).toMatch(/(^|\s)pointer-events-none(\s|$)/);
        fireEvent.pointerDown(screen.getByTestId("piece"));
        expect(reached).toHaveBeenCalledTimes(2);
      } finally {
        restore();
      }
    });

    it("a press beside the board (the guide's corner) does not tuck the ask; Newton's hint area keeps its own presses", () => {
      const restore = withShortScreen();
      try {
        render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
        fireEvent.pointerDown(screen.getByTestId("guide-corner"));
        expect(screen.getByTestId("guide-bubble")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("piece")); // a miss: Newton's hint opens
        expect(screen.getByTestId("hint-area").className).toMatch(/\*:pointer-events-auto/); // its panels still take presses
        fireEvent.pointerDown(screen.getByTestId("piece")); // a press on the board leaves Newton's hint up
        expect(screen.getByTestId("hint-area")).toBeInTheDocument();
      } finally {
        restore();
      }
    });

    it("on a tall screen the ask takes presses and a press on the board leaves it up, as before", () => {
      render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
      expect(screen.getByTestId("guide-bubble").className).toMatch(/(^|\s)pointer-events-auto(\s|$)/);
      fireEvent.pointerDown(screen.getByTestId("piece"));
      expect(reached).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("guide-bubble")).toBeInTheDocument();
    });
  });

  it("stacks the guide's corner in layers: bubbles over a pad's keys (z-35), the guide's buttons under them", () => {
    // Fix-verify, 2026-11-05: on a 640 x 320 phone the frog (and after a miss Newton) overlapped a pad's
    // bottom-left key, which then could not be pressed; lifting the whole pad hid the hint panel's words.
    play();
    expect(screen.getByTestId("guide-corner").className).not.toMatch(/(^|\s)z-/);
    expect(screen.getByTestId("guide-bubbles").className).toMatch(/(^|\s)z-\[38\](\s|$)/);
    expect(screen.getByTestId("guide-buttons").className).toMatch(/(^|\s)z-30(\s|$)/);
    expect(screen.getByTestId("guide-buttons")).toContainElement(screen.getByTestId("guide-button"));
  });

  it("with no note, the board keeps the whole width (no Map margin)", () => {
    play();
    expect(screen.getByTestId("board").className).not.toMatch(/short:ml-/);
    expect(screen.queryByTestId("board-aside")).not.toBeInTheDocument();
  });

  it("with sound on, Newton says the worked example only after the guide's ask, and once", () => {
    vi.mocked(narrationDurationMs).mockReturnValue(2500); // the ask's clip length
    render(<ActivityPlayer activity={seven} reducedMotion audioEnabled calmMode={false} onComplete={vi.fn()} demonstrate />);
    const wait = bubbleHoldMs(screen.getByTestId("story-ask").textContent ?? "", 2500);
    act(() => { vi.advanceTimersByTime(wait - 1); });
    expect(speakText).not.toHaveBeenCalledWith(WORKED, "newton");
    act(() => { vi.advanceTimersByTime(1); });
    expect(vi.mocked(speakText).mock.calls.filter(([text]) => text === WORKED)).toEqual([[WORKED, "newton"]]);
  });

  it("a hint is said once, not again each time the guide changes pose", () => {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <ActivityPlayer activity={seven} reducedMotion audioEnabled calmMode={false} onComplete={vi.fn()} />
      </ClockContext.Provider>,
    );
    fireEvent.click(screen.getByText("wrong"));
    const nudge = screen.getByTestId("hint-panel").textContent ?? "";
    expect(nudge).not.toBe("");
    const said = () => vi.mocked(speakText).mock.calls.filter(([, speaker]) => speaker === "newton").length;
    const once = said();
    expect(once).toBe(1);
    act(() => clock.advance(STATE_DURATION_MS.encourage)); // the guide's encouragement ends: a re-render
    expect(section()).toHaveAttribute("data-guide-state", "idle");
    expect(said()).toBe(once);
  });

  it("starts the hint ladder where the session says: on the on-ramp the first miss gives the strategy", () => {
    play({ hintStart: "strategy" });
    expect(section()).toHaveAttribute("data-hint-start", "strategy");
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "strategy");
    for (let i = 0; i < 2; i += 1) fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "narrowed"); // misses 2 and 3
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked"); // miss 4
  });

  it("a tier override (the on-ramp's concrete start) wins over the authored tier and the mastery nudge", () => {
    play({ activity: { ...seven, cpa: "pictorial" }, skillMastery: 0.99, cpa: "concrete" });
    expect(section()).toHaveAttribute("data-cpa-level", "concrete");
  });

  it("without an override the authored tier and the mastery nudge apply as before", () => {
    play({ activity: { ...seven, cpa: "pictorial" }, skillMastery: 0.99 });
    expect(section()).toHaveAttribute("data-cpa-level", "abstract");
  });
});

describe("ActivityPlayer — a warm-up on the host place's board", () => {
  const seven: Activity = { ...item, id: "tf7", skills: ["number_sense.cardinality"] };

  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", TenFrame);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  const board = () => document.querySelector("[data-theme]")?.getAttribute("data-theme");

  it("draws a Banana Grove ten-frame on Atlas's crates at Tower Cliffs, while Beaker still asks for it", () => {
    render(<ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} host="place_valley" />);
    expect(board()).toBe("crate");
    const section = screen.getByRole("region", { name: "activity" });
    expect(section).toHaveAttribute("data-host", "place_valley");
    expect(section).toHaveAttribute("data-guide", "beaker"); // the item's own guide and voice
    expect(section).toHaveAttribute("data-region", "number_meadow");
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Put 7 bananas in the crate!"); // the crate on screen, not "my basket"
  });

  it("asks for the raft at Lily Pond and for Beaker's own basket at home", () => {
    const { unmount } = render(<ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} host="fact_forest" />);
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Put 7 bananas on the raft!");
    unmount();
    render(<ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Put 7 bananas in my basket!");
  });

  it("grades a hosted warm-up exactly as the item: seven bananas placed is the celebration", () => {
    const onAnswered = vi.fn();
    render(<ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} onAnswered={onAnswered} host="fact_forest" />);
    expect(board()).toBe("raft");
    for (const berry of screen.getAllByTestId("entity-node").slice(0, 7)) {
      fireEvent.keyDown(berry, { key: "Enter" });
      fireEvent.keyDown(berry, { key: "Enter" });
    }
    fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true, false);
  });

  it("without a host the item keeps its own board", () => {
    render(<ActivityPlayer activity={seven} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    expect(board()).toBe("basket");
  });
});

describe("ActivityPlayer — opened as after one first-try miss (the kind probe's miss state, Wave 1b F6)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    fireEvent.pointerDown(document.body);
  });
  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  const six: Answer = { kind: "count", value: 6 }; // one short of the 7 asked for
  /** A board whose one button answers six, as a child pressing Done one short would. */
  function OneShort({ onAnswer }: RendererProps) {
    return (
      <button type="button" onClick={() => onAnswer(six)}>
        six
      </button>
    );
  }

  it("shows Newton's correction and the first hint rung exactly as a real miss with that answer does", () => {
    registerRenderer("ten_frame_build", OneShort);
    const correction = correctionFor(gradeAnswer(item, six).misconceptionTag);
    expect(correction, "the off-by-one has a correction to show").toBeDefined();
    // The child presses Done one short.
    const real = render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByText("six"));
    const afterPress = screen.getByTestId("hint-area").outerHTML;
    real.unmount();
    // The probe opens the same item missed with the same answer: the same bubble, the correction and the first rung.
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} missedWith={six} />);
    expect(screen.getByTestId("hint-area").outerHTML).toBe(afterPress);
    expect(screen.getByText(correction?.caption ?? "")).toBeInTheDocument();
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge"); // the first miss's rung, never the worked example
  });

  it("commits the miss once, so a right answer afterwards is not a first try", () => {
    const onComplete = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={onComplete} missedWith={six} />);
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
    fireEvent.click(screen.getByText("right"));
    act(() => { vi.advanceTimersByTime(RETRY_BEAT); }); // a win after a miss: the level 1 celebration
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), false, false);
  });

  it("without it the item opens fresh, with no hint", () => {
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument();
  });

  it("commits the miss when it is set after the board opened (the probe waits for the board to settle)", () => {
    const { rerender } = render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} />);
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument();
    rerender(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} missedWith={six} />);
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
  });
});

describe("ActivityPlayer — on a sideways phone Newton's hint docks where it covers none of the board (Wave 1b F7, E19 b)", () => {
  function withShortScreen(): () => void {
    const before = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({ matches: query === SHORT_SCREEN_QUERY, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as unknown as MediaQueryList;
    return () => {
      window.matchMedia = before;
    };
  }
  let restore: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    registerRenderer("fact_recall", StubRenderer);
    fireEvent.pointerDown(document.body);
    vi.mocked(speakText).mockClear();
    vi.mocked(narrationDurationMs).mockReset().mockReturnValue(null);
    vi.mocked(boardKeepsClear).mockReset().mockReturnValue(true);
    restore = withShortScreen();
  });
  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    restore();
  });

  const play = (props: Partial<Parameters<typeof ActivityPlayer>[0]> = {}) =>
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onComplete={vi.fn()} {...props} />);
  const panels = () => [...screen.getByTestId("hint-area").querySelectorAll('[role="status"]')];

  it("beside a board of pieces it docks in a column the board gives up at its left, drawn small", () => {
    play();
    expect(screen.queryByTestId("hint-dock")).not.toBeInTheDocument(); // nothing docks before a hint
    fireEvent.click(screen.getByText("wrong"));
    const dock = screen.getByTestId("hint-dock");
    expect(dock).toHaveAttribute("aria-hidden", "true"); // empty room, not content
    expect(screen.getByTestId("board").nextElementSibling).toBe(dock); // in the board's row, last: at its left on a short screen
    expect(screen.getByTestId("board").parentElement!.className).toMatch(/(^|\s)short:flex-row-reverse(\s|$)/);
    expect(screen.getByTestId("guide-corner")).toHaveAttribute("data-dock", "column");
    expect(screen.getByTestId("guide-corner")).toContainElement(screen.getByTestId("hint-area")); // the corner fills the column
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "column");
    expect(panels().length).toBeGreaterThan(0);
    for (const panel of panels()) expect(panel).toHaveAttribute("data-compact", "true");
    expect(screen.getByTestId("hint-notes").className).toMatch(/overflow-y-auto/); // long words scroll in their box
  });

  it("stays docked for the rest of the item: the board does not jump back when the bubble tucks or comes back", () => {
    play();
    fireEvent.click(screen.getByText("wrong"));
    fireEvent.click(screen.getByTestId("hint-guide-button")); // Newton's bubble tucked away
    expect(screen.queryByTestId("hint-area")).not.toBeInTheDocument();
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument(); // the room stays given
    act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS + NUDGE_SHOW_MS); });
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hint-guide-button")); // and back, docked
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "column");
  });

  it("beside a docked note the board needs no margin for the Map button: the column already clears it", () => {
    play({ aside: <p data-testid="note">Newton's note</p> });
    expect(screen.getByTestId("board").className).toMatch(/(^|\s)short:ml-32(\s|$)/); // before the hint, as before
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("board").className).not.toMatch(/short:ml-/);
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument();
  });

  it("over a number pad it docks in the band above the pad, beside the corner, and the pad keeps its width", () => {
    const fact = CONTENT.find((c) => c.type === "fact_recall")!;
    play({ activity: fact });
    fireEvent.click(screen.getByText("wrong"));
    const area = screen.getByTestId("hint-area");
    expect(area).toHaveAttribute("data-dock", "top");
    expect(screen.getByTestId("guide-corner")).not.toContainElement(area); // placed against the play screen itself
    expect(area.className).toMatch(/(^|\s)top-0(\s|$)/);
    expect(area.className).toMatch(/max-h-\[126px\]/); // never down to the keys
    expect(screen.queryByTestId("hint-dock")).not.toBeInTheDocument(); // no column: the pad needs the width
    for (const panel of panels()) expect(panel).toHaveAttribute("data-compact", "true");
  });

  it("a board's sentence tier docks above its pad too", () => {
    play({ activity: { ...item, cpa: "abstract" }, cpa: "abstract" });
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "top");
  });

  it("the demonstration docks as the hint does", () => {
    play({ demonstrate: true });
    act(() => { vi.advanceTimersByTime(bubbleHoldMs(screen.getByTestId("story-ask").textContent ?? "", null)); });
    expect(screen.getByTestId("demonstration")).toBeInTheDocument();
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "column");
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument();
  });

  it("'Show me with ...' stands in the guide's row beside Newton in the docked column, out of the words' height, reached by Tab, and drops the board to concrete", () => {
    play({ activity: { ...item, cpa: "pictorial" } });
    fireEvent.click(screen.getByText("wrong"));
    const drop = screen.getByRole("button", { name: "Show me with bananas" }); // its full name
    expect(drop).toHaveTextContent(/^Show me$/); // one short line beside Newton: the picture names the bananas
    expect(drop).toHaveAttribute("data-testid", "drop-to-concrete");
    expect(screen.getByTestId("guide-buttons")).toContainElement(drop); // beside Newton's button, below the words
    expect(screen.getByTestId("guide-buttons").lastElementChild).toBe(drop);
    expect(screen.getByTestId("hint-area")).not.toContainElement(drop); // the words have the column's whole height
    expect(drop).not.toHaveAttribute("tabindex", "-1");
    expect(drop.closest("[inert]")).toBeNull();
    expect(drop.className).toMatch(/min-h-\[56px\]/); // the touch floor
    expect(drop.className).toMatch(/(^|\s)pointer-events-auto(\s|$)/); // the corner itself takes no presses
    fireEvent.click(drop);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "concrete");
  });

  it("'Show me with ...' goes with Newton's bubble in the column: tucked with it, back with it", () => {
    play({ activity: { ...item, cpa: "pictorial" } });
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("drop-to-concrete")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hint-guide-button")); // Newton's bubble tucked
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hint-guide-button")); // and shown again
    expect(screen.getByTestId("guide-buttons")).toContainElement(screen.getByTestId("drop-to-concrete"));
  });

  it("over a number pad 'Show me with ...' stays in the band beside the words, on one short line", () => {
    const fact = CONTENT.find((c) => c.type === "fact_recall" && tiersFor(c).includes("concrete"))!;
    play({ activity: { ...fact, cpa: "pictorial" }, cpa: "pictorial" });
    fireEvent.click(screen.getByText("wrong"));
    const drop = screen.getByTestId("drop-to-concrete");
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "top");
    expect(screen.getByTestId("hint-area")).toContainElement(drop);
    expect(screen.getByTestId("guide-buttons")).not.toContainElement(drop);
    expect(drop).toHaveTextContent(/^Show me$/);
    expect(drop).toHaveAccessibleName(`Show me with ${concreteNoun(fact)}`);
  });

  it("docked, Newton's words are a group named for him, focusable only while they scroll, with a cue while more is below", () => {
    // happy-dom lays nothing out: the words' box is given a height and a taller content, then scrolled.
    const sizes = { client: 120, content: 120, top: 0 };
    const isWords = (el: Element) => el.getAttribute("data-testid") === "hint-notes";
    const proto = HTMLElement.prototype;
    const props = ["clientHeight", "scrollHeight", "scrollTop"] as const;
    const saved = props.map((p) => [p, Object.getOwnPropertyDescriptor(proto, p)] as const);
    Object.defineProperty(proto, "clientHeight", { configurable: true, get() { return isWords(this) ? sizes.client : 0; } });
    Object.defineProperty(proto, "scrollHeight", { configurable: true, get() { return isWords(this) ? sizes.content : 0; } });
    Object.defineProperty(proto, "scrollTop", { configurable: true, get() { return isWords(this) ? sizes.top : 0; }, set(v: number) { if (isWords(this)) sizes.top = v; } });
    try {
      play();
      fireEvent.click(screen.getByText("wrong"));
      const words = screen.getByRole("group", { name: "Newton's hint" });
      expect(words).toHaveAttribute("data-testid", "hint-notes");
      expect(words).not.toHaveAttribute("tabindex"); // the words fit: no stop for Tab
      expect(screen.queryByTestId("hint-more")).not.toBeInTheDocument();
      expect(words.className).not.toMatch(/mask-image/); // nothing below: no fade
      expect(words.parentElement!.className).toMatch(/(^|\s)jg-words(\s|$)/); // its frame is ringed when it has focus (src/index.css)

      sizes.content = 260; // a longer rung (Zen's breath, the worked example)
      fireEvent.click(screen.getByText("wrong"));
      expect(words).toHaveAttribute("tabindex", "0"); // keys can scroll it now
      const cue = screen.getByTestId("hint-more");
      expect(cue).toHaveAttribute("aria-hidden", "true");
      expect(cue.className).toMatch(/(^|\s)pointer-events-none(\s|$)/); // a press on it reaches the words
      expect(words.parentElement!.lastElementChild).toBe(cue); // on the frame, outside the box: it neither scrolls nor fades
      expect(words).not.toContainElement(cue);
      expect(words.className).toMatch(/mask-image/); // the words fade at the foot of the box

      act(() => {
        sizes.top = 140; // scrolled to the end
        fireEvent.scroll(words);
      });
      expect(screen.queryByTestId("hint-more")).not.toBeInTheDocument();
      expect(words.className).not.toMatch(/mask-image/);
      expect(words).toHaveAttribute("tabindex", "0"); // still a scroll box
    } finally {
      for (const [p, d] of saved) {
        if (d) Object.defineProperty(proto, p, d);
        else delete (proto as unknown as Record<string, unknown>)[p];
      }
    }
  });

  it("a new miss starts Newton's docked words at their top", () => {
    play();
    fireEvent.click(screen.getByText("wrong"));
    const words = screen.getByTestId("hint-notes");
    words.scrollTop = 50;
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-notes").scrollTop).toBe(0);
  });

  it("Newton says the hint once as it docks: docking moves no panel", () => {
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled calmMode={false} onComplete={vi.fn()} />);
    vi.mocked(speakText).mockClear();
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-dock", "column");
    expect(vi.mocked(speakText).mock.calls.filter(([, speaker]) => speaker === "newton")).toHaveLength(1);
  });

  it("a board that cannot give up the column gets its room back once it has re-fitted, and the bubble floats as before", () => {
    vi.mocked(boardKeepsClear).mockReturnValue(false);
    play();
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument(); // docked first
    expect(boardKeepsClear).not.toHaveBeenCalled(); // looked at only once the board has re-fitted
    act(() => { vi.advanceTimersByTime(200); });
    expect(boardKeepsClear).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("hint-dock")).not.toBeInTheDocument();
    expect(screen.getByTestId("guide-corner")).not.toHaveAttribute("data-dock");
    expect(screen.getByTestId("hint-area")).not.toHaveAttribute("data-dock");
    expect(screen.getByTestId("hint-area").className).toMatch(/w-\[min\(92vw,30rem\)\]/); // the bubble as it was
    for (const panel of panels()) expect(panel).not.toHaveAttribute("data-compact");
    fireEvent.click(screen.getByText("wrong")); // and it does not dock again on the item
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.queryByTestId("hint-dock")).not.toBeInTheDocument();
  });

  it("a board that keeps clear keeps the column", () => {
    play();
    fireEvent.click(screen.getByText("wrong"));
    act(() => { vi.advanceTimersByTime(200); });
    expect(boardKeepsClear).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("hint-dock")).toBeInTheDocument();
  });

  it("on a tall screen nothing docks: the bubble and its words are as before", () => {
    restore();
    restore = () => {};
    play();
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.queryByTestId("hint-dock")).not.toBeInTheDocument();
    expect(screen.getByTestId("guide-corner")).not.toHaveAttribute("data-dock");
    expect(screen.getByTestId("hint-area").className).toMatch(/w-\[min\(92vw,30rem\)\]/);
    expect(screen.getByTestId("hint-notes").className).toBe("contents"); // lays nothing out
    expect(screen.getByTestId("hint-notes").parentElement!.className).toBe("contents"); // and its frame neither
    expect(screen.getByTestId("hint-notes")).not.toHaveAttribute("role"); // the bubble itself holds the panels
    for (const panel of panels()) expect(panel).not.toHaveAttribute("data-compact");
  });

  it("on a tall screen 'Show me with ...' keeps its full words, under the hint in the bubble", () => {
    restore();
    restore = () => {};
    play({ activity: { ...item, cpa: "pictorial" } });
    fireEvent.click(screen.getByText("wrong"));
    const drop = screen.getByTestId("drop-to-concrete");
    expect(drop).toHaveTextContent("Show me with bananas");
    expect(drop).not.toHaveAttribute("aria-label"); // its words are its name
    expect(screen.getByTestId("hint-area")).toContainElement(drop);
    expect(screen.getByTestId("hint-area").lastElementChild).toBe(drop);
  });

  it("the docked demonstration is a group named for Newton too", () => {
    play({ demonstrate: true });
    act(() => { vi.advanceTimersByTime(bubbleHoldMs(screen.getByTestId("story-ask").textContent ?? "", null)); });
    expect(screen.getByRole("group", { name: "Newton's hint" })).toHaveAttribute("data-testid", "demonstration");
  });
});
