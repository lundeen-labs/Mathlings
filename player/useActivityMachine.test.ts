import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { Activity } from "../core/types";
import type { Answer, Grade } from "./kernel";
import { CELEBRATE_MS, CELEBRATE_MS_CALM } from "../core/constants";

// Spy on the audio module — the hook should only chime when audio is enabled,
// and only the matching chime for the grade outcome.
vi.mock("../audio/narration", () => ({
  playSuccessChime: vi.fn(),
  playRetryChime: vi.fn(),
}));

import { playSuccessChime, playRetryChime } from "../audio/narration";
import { useActivityMachine } from "./useActivityMachine";
import { COUNT_ON } from "./wave1bSamples";

const successMock = vi.mocked(playSuccessChime);
const retryMock = vi.mocked(playRetryChime);

/** Minimal real activity: a one-dot ten-frame. gradeAnswer is real. */
const activity: Activity = {
  id: "tf-1",
  type: "ten_frame_build",
  skills: ["count-to-5"],
  cpa: "concrete",
  promptAudio: "x",
  target: 1,
  frames: 1,
};

const correct: Answer = { kind: "count", value: 1 };
const wrong: Answer = { kind: "count", value: 3 };

function setup(opts?: {
  audioEnabled?: boolean;
  reducedMotion?: boolean;
  calmMode?: boolean;
  beatHoldMs?: (grade: Grade, firstTry: boolean) => number;
  beatMs?: (grade: Grade, firstTry: boolean) => number;
  onComplete?: (grade: Grade, firstTry: boolean) => void;
  hintStart?: "nudge" | "strategy";
  activity?: Activity;
}) {
  const onComplete = opts?.onComplete ?? vi.fn();
  const hook = renderHook(() =>
    useActivityMachine({
      activity: opts?.activity ?? activity,
      audioEnabled: opts?.audioEnabled ?? true,
      reducedMotion: opts?.reducedMotion ?? false,
      calmMode: opts?.calmMode ?? false,
      beatHoldMs: opts?.beatHoldMs,
      beatMs: opts?.beatMs,
      onComplete,
      hintStart: opts?.hintStart,
    }),
  );
  return { ...hook, onComplete };
}

describe("useActivityMachine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    successMock.mockClear();
    retryMock.mockClear();
  });

  it("auto-advances the prompt so the renderer is immediately attemptable", () => {
    const { result } = setup();
    expect(result.current.phase.name).toBe("awaitingAttempt");
  });

  it("correct commit -> celebrating, holds the beat, then advancing fires onComplete once (firstTry)", () => {
    const { result, onComplete } = setup();

    act(() => result.current.commit(correct));

    // The crux: onComplete must NOT have fired yet — the beat is being shown.
    expect(result.current.phase.name).toBe("celebrating");
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS);
    });

    expect(result.current.phase.name).toBe("advancing");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("skipBeat -> onComplete fires immediately, still exactly once", () => {
    const { result, onComplete } = setup();

    act(() => result.current.commit(correct));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => result.current.skipBeat());

    expect(result.current.phase.name).toBe("advancing");
    expect(onComplete).toHaveBeenCalledTimes(1);

    // The trailing timer must not fire a second onComplete.
    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("wrong commit -> hinting at nudge, missCount incremented, onComplete not called; later correct is firstTry FALSE", () => {
    const { result, onComplete } = setup();

    act(() => result.current.commit(wrong));

    expect(result.current.phase.name).toBe("hinting");
    if (result.current.phase.name === "hinting") {
      expect(result.current.phase.step).toBe("nudge");
      expect(result.current.phase.missCount).toBe(1);
    }
    expect(onComplete).not.toHaveBeenCalled();

    act(() => result.current.commit(correct));
    expect(result.current.phase.name).toBe("celebrating");

    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), false);
  });

  it("retry from hinting returns to the manipulative (awaitingAttempt) preserving missCount", () => {
    const { result } = setup();

    act(() => result.current.commit(wrong));
    expect(result.current.phase.name).toBe("hinting");

    act(() => result.current.retry());
    expect(result.current.phase.name).toBe("awaitingAttempt");
    if (result.current.phase.name === "awaitingAttempt") {
      expect(result.current.phase.missCount).toBe(1);
    }
  });

  it("with hintStart strategy (the on-ramp) the first miss opens the ladder at strategy, and it climbs from there", () => {
    const { result } = setup({ hintStart: "strategy" });
    const steps: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      act(() => result.current.commit(wrong));
      if (result.current.phase.name === "hinting") steps.push(result.current.phase.step);
      act(() => result.current.retry());
    }
    expect(steps).toEqual(["strategy", "narrowed", "narrowed", "worked"]); // worked still waits for the fourth miss
  });

  it("requestHint from awaitingAttempt moves to hinting without onComplete", () => {
    const { result, onComplete } = setup();
    act(() => result.current.requestHint());
    expect(result.current.phase.name).toBe("hinting");
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("plays success chime on correct only when audio enabled", () => {
    const { result } = setup({ audioEnabled: true });
    act(() => result.current.commit(correct));
    expect(successMock).toHaveBeenCalledTimes(1);
    expect(retryMock).not.toHaveBeenCalled();
  });

  it("plays retry chime on wrong only when audio enabled", () => {
    const { result } = setup({ audioEnabled: true });
    act(() => result.current.commit(wrong));
    expect(retryMock).toHaveBeenCalledTimes(1);
    expect(successMock).not.toHaveBeenCalled();
  });

  it("does not play any chime when audio disabled", () => {
    const { result } = setup({ audioEnabled: false });
    act(() => result.current.commit(wrong));
    act(() => result.current.commit(correct));
    expect(successMock).not.toHaveBeenCalled();
    expect(retryMock).not.toHaveBeenCalled();
  });

  it("calm/reduced motion uses the shorter beat: CELEBRATE_MS_CALM fires it, CELEBRATE_MS_CALM-1 does not", () => {
    const { result, onComplete } = setup({ calmMode: true, reducedMotion: true });

    act(() => result.current.commit(correct));
    expect(result.current.phase.name).toBe("celebrating");

    // Just before the calm beat completes -> still celebrating.
    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS_CALM - 1);
    });
    expect(result.current.phase.name).toBe("celebrating");
    expect(onComplete).not.toHaveBeenCalled();

    // Crossing the calm threshold -> advancing.
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.phase.name).toBe("advancing");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("full (non-calm) beat does not fire at the calm threshold", () => {
    const { result, onComplete } = setup({ calmMode: false, reducedMotion: false });

    act(() => result.current.commit(correct));
    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS_CALM);
    });
    // CELEBRATE_MS (1400) > CELEBRATE_MS_CALM (900): not yet advanced.
    expect(result.current.phase.name).toBe("celebrating");
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("no leak: unmount during celebrating never fires onComplete", () => {
    const { result, onComplete, unmount } = setup();

    act(() => result.current.commit(correct));
    expect(result.current.phase.name).toBe("celebrating");

    unmount();
    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS * 2);
    });
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("a longer spoken-praise hold extends the beat past CELEBRATE_MS, then advances once", () => {
    const beatHoldMs = vi.fn((_grade: Grade, firstTry: boolean) => (firstTry ? 3000 : 0));
    const { result, onComplete } = setup({ beatHoldMs });

    act(() => result.current.commit(correct));
    expect(beatHoldMs).toHaveBeenCalledWith({ correct: true }, true);

    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(result.current.phase.name).toBe("celebrating");
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.phase.name).toBe("advancing");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("a hold shorter than the normal beat never shortens it", () => {
    const { result } = setup({ beatHoldMs: () => 200 });

    act(() => result.current.commit(correct));
    act(() => {
      vi.advanceTimersByTime(CELEBRATE_MS - 1);
    });
    expect(result.current.phase.name).toBe("celebrating");
  });

  it("the hold is asked about the real first-try outcome (a win after a miss is not first-try)", () => {
    const beatHoldMs = vi.fn(() => 0);
    const { result } = setup({ beatHoldMs });

    act(() => result.current.commit(wrong));
    act(() => result.current.commit(correct));

    expect(beatHoldMs).toHaveBeenCalledWith({ correct: true }, false);
  });

  it("the beat's length and hold are asked with the celebrated grade, its strategy included", () => {
    const beatMs = vi.fn(() => 1000);
    const beatHoldMs = vi.fn(() => 0);
    const { result } = setup({ activity: COUNT_ON, beatMs, beatHoldMs });

    act(() => result.current.commit({ kind: "position", value: 9, from: 2 })); // right, from the smaller addend
    const celebrated = { correct: true, strategy: "count_on.started-smaller" };
    expect(beatMs).toHaveBeenCalledWith(celebrated, true);
    expect(beatHoldMs).toHaveBeenCalledWith(celebrated, true);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.phase.name).toBe("advancing");
  });

  it("tap-to-continue still cuts a held beat short", () => {
    const { result, onComplete } = setup({ beatHoldMs: () => 6000 });

    act(() => result.current.commit(correct));
    act(() => result.current.skipBeat());

    expect(result.current.phase.name).toBe("advancing");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
