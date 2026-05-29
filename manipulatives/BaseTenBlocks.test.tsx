import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BaseTenBlocks from "./BaseTenBlocks";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(value: number): Activity {
  return {
    id: "btc",
    type: "base_ten_compose",
    value,
    skills: ["place_value.compose"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("BaseTenBlocks (DOM fallback path)", () => {
  it("commits the composed tens/ones when Done is pressed", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(23)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await user.click(screen.getByTestId("add-ten"));
    await user.click(screen.getByTestId("add-ten"));
    await user.click(screen.getByTestId("add-one"));
    await user.click(screen.getByTestId("add-one"));
    await user.click(screen.getByTestId("add-one"));

    expect(screen.getByTestId("tens-count")).toHaveTextContent("2");
    expect(screen.getByTestId("ones-count")).toHaveTextContent("3");

    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 2, ones: 3 });
  });

  it("clamps removing a one below zero (no-op)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(23)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    // ones starts at 0; removing should not go negative
    await user.click(screen.getByTestId("remove-one"));
    await user.click(screen.getByTestId("remove-one"));
    expect(screen.getByTestId("ones-count")).toHaveTextContent("0");

    await user.click(screen.getByTestId("remove-ten"));
    expect(screen.getByTestId("tens-count")).toHaveTextContent("0");

    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 0, ones: 0 });
  });

  it("a wrong build commits the (wrong) value for downstream grading", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(23)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    // build tens:1, ones:0 — wrong for value 23
    await user.click(screen.getByTestId("add-ten"));
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 0 });
  });

  it("clamps each place at 9 (canonical two-digit decomposition)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(99)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    for (let i = 0; i < 12; i += 1) {
      await user.click(screen.getByTestId("add-ten"));
      await user.click(screen.getByTestId("add-one"));
    }
    expect(screen.getByTestId("tens-count")).toHaveTextContent("9");
    expect(screen.getByTestId("ones-count")).toHaveTextContent("9");

    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 9, ones: 9 });
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(23)} reducedMotion onAnswer={onAnswer} testHarness />,
    );

    await user.click(screen.getByTestId("add-ten"));
    await user.click(screen.getByTestId("add-ten"));
    await user.click(screen.getByTestId("add-one"));
    await user.click(screen.getByTestId("add-one"));
    await user.click(screen.getByTestId("add-one"));
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 2, ones: 3 });
  });
});
