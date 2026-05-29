import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Counters from "./Counters";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(a: number, b: number): Activity {
  return {
    id: "cq",
    type: "compare_quantity",
    a,
    b,
    skills: ["number_sense.compare"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("Counters (compare_quantity)", () => {
  it("commits value 'a' once when A-has-more is chosen", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(5, 2)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-a"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "a" });
  });

  it("commits value 'equal' when Same is chosen for equal groups", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(3, 3)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-equal"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "equal" });
  });

  it("renders exactly `a` dots in group A and `b` dots in group B", () => {
    render(<Counters activity={makeActivity(5, 2)} reducedMotion={false} onAnswer={vi.fn()} />);

    expect(screen.getAllByTestId("a-dot")).toHaveLength(5);
    expect(screen.getAllByTestId("b-dot")).toHaveLength(2);
  });

  it("commits value 'b' when B-has-more is chosen (renderer does not grade)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    // a > b here, but the renderer must commit exactly what the child taps.
    render(<Counters activity={makeActivity(7, 1)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-b"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" });
  });
});
