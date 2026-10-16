import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ActivityPlayer } from "./ActivityPlayer";
import { registerRenderer, clearRenderers } from "./registry";
import type { RendererProps } from "./kernel";
import type { Activity } from "../core/types";
import { CELEBRATE_MS } from "../core/constants";
import TenFrame from "../manipulatives/TenFrame";
import NumberLine from "../manipulatives/NumberLine";

// speakPrompt/stopSpeaking are spied so we can assert narration without a real
// Web Speech API; the chimes are no-ops in the test env (no AudioContext).
vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  return {
    ...actual,
    speakPrompt: vi.fn(),
    speakText: vi.fn(),
    narrationDurationMs: vi.fn(() => null),
    stopSpeaking: vi.fn(),
    playSuccessChime: vi.fn(),
    playRetryChime: vi.fn(),
  };
});
import { narrationDurationMs, speakPrompt, speakText } from "../audio/narration";
import { praiseFor } from "../game/story";

const item: Activity = {
  id: "t1", type: "ten_frame_build", target: 7, frames: 1,
  skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a",
};

// A stub renderer with two buttons that commit a right / wrong answer.
function StubRenderer({ onAnswer }: RendererProps) {
  return (
    <>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 7 })}>right</button>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 4 })}>wrong</button>
    </>
  );
}

function renderPlayer(onComplete = vi.fn()) {
  render(
    <ActivityPlayer
      activity={item}
      reducedMotion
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
    vi.mocked(speakPrompt).mockClear();
    vi.mocked(speakText).mockClear();
    vi.mocked(narrationDurationMs).mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("holds the celebration beat — onComplete fires only AFTER the beat timer, exactly once (the flashcard-feel fix)", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));

    // The beat is visible and onComplete has NOT fired yet (the whole bug fix).
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Only after the celebration timer elapses does the advance fire.
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("tap-to-continue advances immediately and onComplete fires exactly once", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));

    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);

    // The timer that was still pending must not fire a second time.
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("first-try success reports firstTry=true with process praise", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByText(/You did it/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS); });
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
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

    act(() => { vi.advanceTimersByTime(CELEBRATE_MS); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    // A miss before success is a slip — BKT must NOT treat this as known.
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), false);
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
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("shows the specific process praise for what the child did", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-praise")).toHaveTextContent("You put in 7 berries, one at a time!");
  });

  it("Pip asks for the favour and reacts: cheers through the celebration, thinks during a hint", () => {
    renderPlayer();
    expect(screen.getByTestId("companion")).toHaveAttribute("data-mood", "idle");
    fireEvent.click(screen.getByText("wrong"));
    expect(screen.getByTestId("companion")).toHaveAttribute("data-mood", "think");
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("companion")).toHaveAttribute("data-mood", "cheer");
  });

  it("puts the hint ABOVE the board (in view), not below it", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("wrong"));
    const hint = screen.getByTestId("hint-panel");
    const board = screen.getByTestId("board");
    expect(hint.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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

  it("renders instruction bar and speaker button, and narrates on demand", () => {
    render(
      <ActivityPlayer
        activity={item}
        reducedMotion
        audioEnabled
        calmMode={false}
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByTestId("audio-speak-btn")).toBeInTheDocument();
    expect(screen.getByTestId("story-ask")).toHaveTextContent("I'm hungry! Put 7 berries in my basket.");
    // Narrated once on mount (audioEnabled).
    expect(speakPrompt).toHaveBeenCalled();

    const before = vi.mocked(speakPrompt).mock.calls.length;
    fireEvent.click(screen.getByTestId("audio-speak-btn"));
    expect(vi.mocked(speakPrompt).mock.calls.length).toBe(before + 1);
  });

  it("with audio off: no speaker button, no narration, prompt text still shown", () => {
    renderPlayer();
    expect(screen.queryByTestId("audio-speak-btn")).not.toBeInTheDocument();
    expect(screen.getByTestId("story-ask")).toHaveTextContent("I'm hungry! Put 7 berries in my basket.");
    expect(speakPrompt).not.toHaveBeenCalled();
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
      expect(speakText).toHaveBeenCalledWith(praiseFor(item, true));
    });

    it("says the retry wording when the win followed a miss", () => {
      renderAudioPlayer();
      fireEvent.click(screen.getByText("wrong"));
      vi.mocked(speakText).mockClear();

      fireEvent.click(screen.getByText("right"));

      expect(speakText).toHaveBeenCalledWith(praiseFor(item, false));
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

    it("never holds the beat longer than eight seconds", () => {
      vi.mocked(narrationDurationMs).mockReturnValue(60_000);
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("uses the normal beat when the praise length is unknown (on-device voice)", () => {
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(CELEBRATE_MS);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("says nothing with audio off", () => {
      const onComplete = renderPlayer();
      fireEvent.click(screen.getByText("right"));
      act(() => {
        vi.advanceTimersByTime(CELEBRATE_MS);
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

  it("the companion's ask follows the tier on screen", () => {
    play(line, 0.9);
    expect(screen.getByTestId("story-ask")).toHaveTextContent("What number goes in the box?");
  });

  it("the narrowed hint's highlight reaches the stage: the cells to fill get the hint ring", () => {
    play(item);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "narrowed");
    const rings = screen.getAllByTestId("hint-ring").map((r) => r.getAttribute("data-snap-id"));
    expect(rings).toEqual(["cell-0", "cell-1", "cell-2", "cell-3", "cell-4", "cell-5", "cell-6"]);
  });
});
