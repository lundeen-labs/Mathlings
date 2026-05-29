import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "./TenFrame";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(target: number, frames: 1 | 2): Activity {
  return {
    id: "tf",
    type: "ten_frame_build",
    target,
    frames,
    skills: ["number_sense.count"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("TenFrame (DOM fallback path)", () => {
  it("commits the filled count when Done is pressed", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(7, 1)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    for (let i = 0; i < 7; i += 1) {
      await user.click(screen.getByTestId(`cell-${i}`));
    }
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("toggles a cell back off when tapped twice (unfill)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(3, 1)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    const cell = screen.getByTestId("cell-0");
    await user.click(cell); // fill
    expect(cell).toHaveAttribute("aria-pressed", "true");
    await user.click(cell); // unfill
    expect(cell).toHaveAttribute("aria-pressed", "false");

    // Fill exactly two others, commit -> value should be 2, not 3.
    await user.click(screen.getByTestId("cell-1"));
    await user.click(screen.getByTestId("cell-2"));
    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 });
  });

  it("a single frame exposes 10 cells", () => {
    render(
      <TenFrame activity={makeActivity(5, 1)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getAllByTestId(/^cell-\d+$/)).toHaveLength(10);
  });

  it("frames:2 exposes 20 cells (teen numbers)", () => {
    render(
      <TenFrame activity={makeActivity(13, 2)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getAllByTestId(/^cell-\d+$/)).toHaveLength(20);
  });

  it("reducedMotion does not change the committed answer (instant fills)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(4, 1)} reducedMotion onAnswer={onAnswer} testHarness />,
    );
    for (let i = 0; i < 4; i += 1) {
      await user.click(screen.getByTestId(`cell-${i}`));
    }
    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });
});
