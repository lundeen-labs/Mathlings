import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ActivityPlayer } from "./ActivityPlayer";
import { registerRenderer, clearRenderers } from "./registry";
import type { RendererProps } from "./kernel";
import type { Activity } from "../core/types";
import { CELEBRATE_MS } from "../core/constants";

// speakPrompt/stopSpeaking are spied so we can assert narration without a real
// Web Speech API; the chimes are no-ops in the test env (no AudioContext).
vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  return {
    ...actual,
    speakPrompt: vi.fn(),
    stopSpeaking: vi.fn(),
    playSuccessChime: vi.fn(),
    playRetryChime: vi.fn(),
  };
});
import { speakPrompt } from "../audio/narration";

const item: Activity = {
  id: "t1", type: "ten_frame_build", target: 7, frames: 1,
  skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a",
};

// A stub renderer with two buttons that commit a right / wrong answer.
function StubRenderer({ onAnswer }: RendererProps) {
  return (
    <>
      <button onClick={() => onAnswer({ kind: "count", value: 7 })}>right</button>
      <button onClick={() => onAnswer({ kind: "count", value: 4 })}>wrong</button>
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

  it("hides the renderer during the celebration beat so the child cannot re-answer", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    // The answer buttons are gone while celebrating.
    expect(screen.queryByText("right")).not.toBeInTheDocument();
    expect(screen.queryByText("wrong")).not.toBeInTheDocument();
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
    expect(screen.getByText("Put 7 dots on the ten-frame.")).toBeInTheDocument();
    // Narrated once on mount (audioEnabled).
    expect(speakPrompt).toHaveBeenCalled();

    const before = vi.mocked(speakPrompt).mock.calls.length;
    fireEvent.click(screen.getByTestId("audio-speak-btn"));
    expect(vi.mocked(speakPrompt).mock.calls.length).toBe(before + 1);
  });

  it("with audio off: no speaker button, no narration, prompt text still shown", () => {
    renderPlayer();
    expect(screen.queryByTestId("audio-speak-btn")).not.toBeInTheDocument();
    expect(screen.getByText("Put 7 dots on the ten-frame.")).toBeInTheDocument();
    expect(speakPrompt).not.toHaveBeenCalled();
  });
});
