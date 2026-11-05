/**
 * The celebrated grade's strategy reaches the player's mastery check, its beat and every praise it says
 * or shows (contract wave-1b.md §2.3 item 11), on a synthetic Count On From the Bigger item whose stub
 * board commits a right sum counted on from the smaller addend.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  return {
    ...actual,
    speakPrompt: vi.fn(),
    speakText: vi.fn(),
    narrationDurationMs: vi.fn((): number | null => null),
    spokenDurationMs: vi.fn((text: string) => actual.estimatedSpeechMs(text)),
    stopSpeaking: vi.fn(),
    playSuccessChime: vi.fn(),
    playRetryChime: vi.fn(),
  };
});
vi.mock("../game/story", async () => {
  const actual = await vi.importActual<typeof import("../game/story")>("../game/story");
  return { ...actual, praiseFor: vi.fn(actual.praiseFor) };
});

import { ActivityPlayer } from "./ActivityPlayer";
import { clearRenderers, registerRenderer } from "./registry";
import type { RendererProps } from "./kernel";
import { praiseFor } from "../game/story";
import { speakText } from "../audio/narration";
import { COUNT_ON } from "./wave1bSamples";

/** A board that commits "9, counted on from 2" (right, the slow way) or a wrong landing from 7. */
function StartsSmaller({ onAnswer }: RendererProps) {
  return (
    <>
      <button type="button" onClick={() => onAnswer({ kind: "position", value: 9, from: 2 })}>right-from-2</button>
      <button type="button" onClick={() => onAnswer({ kind: "position", value: 8, from: 7 })}>wrong-from-7</button>
    </>
  );
}

const SLOW = "count_on.started-smaller";

describe("the first try's strategy in the player", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("number_line_jump", StartsSmaller);
    fireEvent.pointerDown(document.body); // the last input is a pointer, so the beat runs on its timer
    vi.mocked(praiseFor).mockClear();
    vi.mocked(speakText).mockClear();
  });
  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("is asked of masteredBy, named in the praise it shows and says, and reaches onAnswered on the grade", () => {
    const masteredBy = vi.fn(() => false);
    const onAnswered = vi.fn();
    render(<ActivityPlayer activity={COUNT_ON} reducedMotion audioEnabled calmMode={false} masteredBy={masteredBy} onAnswered={onAnswered} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByText("right-from-2"));
    expect(masteredBy).toHaveBeenCalledWith(true, false, SLOW);
    expect(onAnswered).toHaveBeenCalledWith({ correct: true, strategy: SLOW }, true, false);
    // The beat's hold, the spoken praise and the card on screen all read the celebrated strategy.
    const calls = vi.mocked(praiseFor).mock.calls.filter(([a]) => a === COUNT_ON);
    expect(calls.length).toBeGreaterThanOrEqual(3);
    for (const call of calls) expect(call[3], JSON.stringify(call.slice(1))).toBe(SLOW);
    const said = praiseFor(COUNT_ON, true, "concrete", SLOW);
    expect(vi.mocked(speakText)).toHaveBeenCalledWith(said, expect.anything());
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
  });

  it("after a miss, the win's own strategy is the praise's, and nothing asks whether it masters a skill", () => {
    const masteredBy = vi.fn((_firstTry: boolean, _demonstrated: boolean, _strategy?: string) => false);
    const onComplete = vi.fn();
    render(<ActivityPlayer activity={COUNT_ON} reducedMotion audioEnabled={false} calmMode={false} masteredBy={masteredBy} onComplete={onComplete} />);
    fireEvent.click(screen.getByText("wrong-from-7"));
    vi.mocked(praiseFor).mockClear();
    fireEvent.click(screen.getByText("right-from-2"));
    expect(vi.mocked(praiseFor).mock.calls.some(([a, firstTry, , s]) => a === COUNT_ON && firstTry === false && s === SLOW)).toBe(true);
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(onComplete).toHaveBeenCalledWith({ correct: true, strategy: SLOW }, false, false);
    // Mastery is a first try's alone: after a miss the celebration is the small one, and masteredBy is never asked.
    expect(masteredBy).not.toHaveBeenCalled();
  });
});
