import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActivityPlayer } from "./ActivityPlayer";
import { registerRenderer, clearRenderers } from "./registry";
import type { RendererProps } from "./kernel";
import type { Activity } from "../core/types";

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

describe("ActivityPlayer", () => {
  beforeEach(() => {
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
  });

  it("grades a correct answer and reports completion", async () => {
    const onComplete = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion onComplete={onComplete} />);
    await userEvent.click(screen.getByText("right"));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }));
    expect(screen.getByText(/Yes!/)).toBeInTheDocument();
  });

  it("shows 'not yet' and does not complete on a wrong answer", async () => {
    const onComplete = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion onComplete={onComplete} />);
    await userEvent.click(screen.getByText("wrong"));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByText(/Not yet/)).toBeInTheDocument();
  });

  it("renders a safe fallback for an unregistered activity type", () => {
    clearRenderers();
    const onComplete = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion onComplete={onComplete} />);
    expect(screen.getByTestId("renderer-missing")).toBeInTheDocument();
  });
});
