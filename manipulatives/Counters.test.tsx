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

describe("Counters: Number Showdown (compare_quantity:numerals)", () => {
  const showdown = (a: number, b: number): Activity => ({
    id: `compare_quantity:numerals-${a}v${b}`,
    type: "compare_quantity",
    variant: "numerals",
    a,
    b,
    skills: ["number_sense.compare_numerals", "number_sense.compare"],
    cpa: "concrete",
    promptAudio: "a",
  });
  const reveal = { kind: "pulse-snap" as const, snapId: "numeral-quantities" };

  it("gives both numeral cards and Same the house's two-tone focus ring (jg-key), not the browser's thin one", () => {
    render(<Counters activity={showdown(5, 1)} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />);
    for (const id of ["choose-a", "choose-equal", "choose-b"]) expect(screen.getByTestId(id), id).toHaveClass("jg-key");
  });

  it("shows the two numerals on cards that are the choices, with Same between them", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={showdown(7, 4)} cpaLevel="abstract" reducedMotion onAnswer={onAnswer} />);
    expect(screen.getByTestId("numeral-a")).toHaveTextContent("7");
    expect(screen.getByTestId("numeral-b")).toHaveTextContent("4");
    expect(screen.getByRole("button", { name: "7 on the left is bigger" })).toBe(screen.getByTestId("choose-a"));
    expect(screen.getByRole("button", { name: "4 on the right is bigger" })).toBe(screen.getByTestId("choose-b"));
    await user.click(screen.getByRole("button", { name: "they are the same" }));
    await user.click(screen.getByTestId("choose-a"));
    expect(onAnswer.mock.calls).toEqual([[{ kind: "choice", value: "equal" }], [{ kind: "choice", value: "a" }]]);
  });

  it("draws bananas under each numeral when concrete, dots when pictorial, nothing when abstract", () => {
    const { unmount } = render(<Counters activity={showdown(7, 4)} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("counters")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("a-quantity")).toHaveAttribute("data-skin", "banana");
    expect(screen.getAllByTestId("a-dot")).toHaveLength(7);
    expect(screen.getAllByTestId("b-dot")).toHaveLength(4);
    expect(screen.getByTestId("choose-a")).toHaveAccessibleDescription("7 bananas");
    unmount();
    const second = render(<Counters activity={showdown(7, 4)} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("b-quantity")).toHaveAttribute("data-skin", "dot");
    expect(screen.getByTestId("choose-b")).toHaveAccessibleDescription("4 dots");
    second.unmount();
    render(<Counters activity={showdown(7, 4)} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("a-quantity")).not.toBeInTheDocument();
    expect(screen.queryAllByTestId("a-dot")).toHaveLength(0);
    expect(screen.getByTestId("counters")).not.toHaveAttribute("data-reveal");
  });

  it("reveals the quantities beneath the bare numerals when the hint asks (as dots)", () => {
    const { rerender } = render(<Counters activity={showdown(2, 6)} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("a-quantity")).not.toBeInTheDocument();
    rerender(<Counters activity={showdown(2, 6)} cpaLevel="abstract" hintHighlight={reveal} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("counters")).toHaveAttribute("data-reveal", "true");
    expect(screen.getAllByTestId("a-dot")).toHaveLength(2);
    expect(screen.getAllByTestId("b-dot")).toHaveLength(6);
    expect(screen.getByTestId("choose-b")).toHaveAccessibleDescription("6 dots");
    // another rung's highlight (Bigger Bunch's) does not reveal them
    rerender(<Counters activity={showdown(2, 6)} cpaLevel="abstract" hintHighlight={{ kind: "pulse-snap", snapId: "compare-sides" }} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("a-quantity")).not.toBeInTheDocument();
  });

  it("keeps every choice a big tap target that a keyboard reaches", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={showdown(3, 9)} cpaLevel="pictorial" reducedMotion onAnswer={onAnswer} />);
    await user.tab();
    expect(screen.getByTestId("choose-a")).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId("choose-equal")).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId("choose-b")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" });
    for (const id of ["choose-a", "choose-b"]) expect(screen.getByTestId(id).className).toMatch(/min-h-40/);
  });

  it("names the two cards of a same-number pair apart, by their side", () => {
    render(<Counters activity={showdown(3, 3)} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    const names = ["choose-a", "choose-equal", "choose-b"].map((id) => screen.getByTestId(id).getAttribute("aria-label"));
    expect(names).toEqual(["3 on the left is bigger", "they are the same", "3 on the right is bigger"]);
    expect(new Set(names).size).toBe(3);
  });

  it("starts the cards below the floating Map and sound buttons on a short screen", () => {
    render(<Counters activity={showdown(5, 1)} cpaLevel="concrete" reducedMotion onAnswer={vi.fn()} />);
    // the floating buttons end 58 px into the board on a sideways phone; 64 px clears them
    expect(screen.getByTestId("counters").className).toMatch(/\bshort:pt-16\b/);
  });

  it("leaves Bigger Bunch as it was: bunches with letters, whatever the tier", () => {
    render(<Counters activity={makeActivity(5, 2)} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("group-a")).toBeInTheDocument();
    expect(screen.getAllByTestId("a-dot")).toHaveLength(5);
  });
});
