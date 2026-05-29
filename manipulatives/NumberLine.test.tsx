import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberLine from "./NumberLine";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(start: number, target: number, step?: number): Activity {
  return {
    id: "nl",
    type: "number_line_jump",
    start,
    target,
    ...(step !== undefined ? { step } : {}),
    skills: ["number_sense.count"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("NumberLine (DOM fallback path)", () => {
  it("commits the landed tick when Done is pressed (correct landing)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine
        activity={makeActivity(0, 6)}
        reducedMotion={false}
        onAnswer={onAnswer}
        testHarness
      />,
    );

    await user.click(screen.getByTestId("tick-6"));
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 6 });
  });

  it("commits a wrong landing tick verbatim (grading downstream marks retry)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine
        activity={makeActivity(0, 6)}
        reducedMotion={false}
        onAnswer={onAnswer}
        testHarness
      />,
    );

    await user.click(screen.getByTestId("tick-4"));
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 4 });
  });

  it("exposes MAX+1 tick buttons (MAX = max(10, target))", () => {
    render(
      <NumberLine activity={makeActivity(0, 6)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    // target 6 -> MAX = 10 -> ticks 0..10 = 11 buttons
    expect(screen.getAllByTestId(/^tick-\d+$/)).toHaveLength(11);
  });

  it("the marker starts on activity.start", () => {
    render(
      <NumberLine activity={makeActivity(3, 8)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("tick-3")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("tick-0")).toHaveAttribute("aria-pressed", "false");
  });

  it("reducedMotion does not change the committed value", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(2, 6)} reducedMotion onAnswer={onAnswer} testHarness />,
    );

    await user.click(screen.getByTestId("tick-6"));
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 6 });
  });
});
