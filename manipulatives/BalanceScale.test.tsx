import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BalanceScale from "./BalanceScale";
import type { Activity, Expr } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(
  left: Expr,
  right: Expr,
  missing: "left" | "right",
): Activity {
  return {
    id: "bal",
    type: "balance_equation",
    left,
    right,
    missing,
    skills: ["equality.balance"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

// left = 3 + 4, right = 7, missing = "right" -> child must place 7 weights.
const ACTIVITY = makeActivity({ left: 3, op: "+", right: 4 }, 7, "right");

async function addWeights(user: ReturnType<typeof userEvent.setup>, n: number) {
  for (let i = 0; i < n; i += 1) {
    await user.click(screen.getByTestId("add-weight"));
  }
}

describe("BalanceScale (DOM fallback path)", () => {
  it("shows the known pan label including the shown expression", () => {
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("balance-known")).toHaveTextContent("3 + 4");
  });

  it("commits the built weight count once and reads balanced at the answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await addWeights(user, 7);
    expect(screen.getByTestId("weight-count")).toHaveTextContent("7");
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");

    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("reports needs more below the target and too many above it", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );

    await addWeights(user, 5);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");

    await addWeights(user, 4); // now 9
    expect(screen.getByTestId("weight-count")).toHaveTextContent("9");
    expect(screen.getByTestId("balance-state")).toHaveTextContent("too many");
  });

  it("remove-weight at zero is a no-op (clamped)", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );

    expect(screen.getByTestId("weight-count")).toHaveTextContent("0");
    await user.click(screen.getByTestId("remove-weight"));
    expect(screen.getByTestId("weight-count")).toHaveTextContent("0");
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion onAnswer={onAnswer} testHarness />,
    );

    await addWeights(user, 7);
    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("narrows only balance_equation activities (throws otherwise)", () => {
    const wrong = {
      id: "x",
      type: "ten_frame_build",
      target: 5,
      frames: 1,
      skills: [],
      cpa: "concrete",
      promptAudio: "a",
    } as unknown as Activity;
    // asBalance throws during render -> React surfaces it.
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<BalanceScale activity={wrong} reducedMotion={false} onAnswer={vi.fn()} testHarness />),
    ).toThrow(/ten_frame_build/);
    spy.mockRestore();
  });
});
