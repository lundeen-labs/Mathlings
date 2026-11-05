import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Counters from "./Counters";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { COMPARE_REVEAL_SNAP } from "../content/hintLibrary"; // the highlight that reveals the bananas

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

/** A Number Showdown or Count and Compare item with the two sides `a` and `b`. */
function makeKind(variant: "numerals" | "numeral_vs_group", a: number, b: number): Activity {
  return { // build the item
    id: `cq-${variant}`, // a test id
    type: "compare_quantity", // a compare item
    variant, // which kind
    a, // the numeral
    b, // the second numeral, or the bananas in the bunch
    skills: ["number_sense.compare_numerals"], // compare written numbers
    cpa: variant === "numerals" ? "abstract" : "pictorial", // as the generators author them
    promptAudio: "a", // unused here
  };
}

describe("Counters (Number Showdown: two numerals)", () => { // suite: two numeral signs
  it("draws two numeral signs as real buttons named by their numerals, plus Same", () => { // test: signs are named buttons
    render(<Counters activity={makeKind("numerals", 7, 4)} reducedMotion={false} onAnswer={vi.fn()} />); // render two numerals
    expect(screen.getByRole("button", { name: "7" })).toHaveAttribute("data-numeral", "7"); // the first numeral's button
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute("data-numeral", "4"); // the second numeral's button
    expect(screen.getByRole("button", { name: "they are the same" })).toHaveTextContent("Same"); // the third choice
    expect(screen.getByTestId("choose-a")).toHaveTextContent("7"); // the numeral is written on the sign
    expect(screen.queryAllByTestId("reveal-a-banana")).toHaveLength(0); // no bananas until the hint shows them
  });

  it("every choice is at least 56 px tall", () => { // test: touch targets are tall enough
    render(<Counters activity={makeKind("numerals", 7, 4)} reducedMotion={false} onAnswer={vi.fn()} />); // render two numerals
    expect(Number.parseInt(screen.getByTestId("choose-a").style.height, 10)).toBeGreaterThanOrEqual(56); // the sign
    expect(screen.getByTestId("choose-equal").className).toContain("min-h-14"); // Same: 56 px
  });

  it("the keyboard path: Tab reaches each choice and Enter commits it once", async () => { // test: keyboard reaches and commits each choice
    const user = userEvent.setup(); // set up the user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on answers
    render(<Counters activity={makeKind("numerals", 3, 9)} reducedMotion={false} onAnswer={onAnswer} />); // render two numerals
    await user.tab(); // the first sign
    expect(screen.getByTestId("choose-a")).toHaveFocus(); // first sign has focus
    await user.tab(); // the second sign
    expect(screen.getByTestId("choose-b")).toHaveFocus(); // second sign has focus
    await user.keyboard("{Enter}"); // press it
    expect(onAnswer).toHaveBeenCalledTimes(1); // one answer so far
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" }); // the second side
    await user.tab(); // Same
    expect(screen.getByTestId("choose-equal")).toHaveFocus(); // Same has focus
    await user.keyboard(" "); // Space presses it too
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "choice", value: "equal" }); // Space committed Same
  });

  it("the reveal highlight shows the bananas under each numeral, one image each", () => { // test: the reveal shows bananas
    render(<Counters activity={makeKind("numerals", 7, 4)} reducedMotion={true} onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: COMPARE_REVEAL_SNAP }} />); // render with the reveal highlight
    expect(screen.getAllByTestId("reveal-a-banana")).toHaveLength(7); // 7 bananas under 7
    expect(screen.getAllByTestId("reveal-b-banana")).toHaveLength(4); // 4 bananas under 4
    expect(screen.getByRole("img", { name: "7 bananas" })).toBeInTheDocument(); // read as one picture
    expect(screen.getByRole("img", { name: "4 bananas" })).toBeInTheDocument(); // the second numeral reads as a picture too
    expect(screen.getAllByTestId("reveal-a-banana")[0].className).not.toContain("jg-pop"); // reduced motion: no pop
  });

  it("another highlight does not reveal; the celebration does", () => { // test: only the reveal and the celebration show bananas
    const { rerender } = render(<Counters activity={makeKind("numerals", 2, 2)} reducedMotion={false} onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "compare-sides" }} />); // render with another highlight
    expect(screen.queryAllByTestId("reveal-a-banana")).toHaveLength(0); // not the reveal highlight
    rerender(<Counters activity={makeKind("numerals", 2, 2)} reducedMotion={false} onAnswer={vi.fn()} celebrating />); // re-render while celebrating
    expect(screen.getAllByTestId("reveal-a-banana")).toHaveLength(2); // the celebration shows the amounts
    expect(screen.getAllByTestId("reveal-a-banana")[0].className).toContain("jg-pop"); // with a pop when motion is allowed
  });

  it("calm mode keeps the board still", () => { // test: calm mode stays still
    render(<Counters activity={makeKind("numerals", 5, 6)} reducedMotion={false} calmMode onAnswer={vi.fn()} celebrating />); // render calm and celebrating
    expect(screen.getAllByTestId("reveal-a-banana")[0].className).not.toContain("jg-pop"); // no pop
    expect(screen.getByTestId("choose-a").className).not.toContain("hover:scale-105"); // no bounce
  });
});

describe("Counters (Count and Compare: a numeral beside a bunch)", () => { // suite: numeral beside a bunch
  it("draws the numeral sign and a bunch of b bananas with no count written", () => { // test: sign and bunch without a written count
    render(<Counters activity={makeKind("numeral_vs_group", 6, 4)} reducedMotion={false} onAnswer={vi.fn()} />); // render a numeral and a bunch
    expect(screen.getByRole("button", { name: "6" })).toBeInTheDocument(); // the numeral side
    const bunch = screen.getByRole("button", { name: "a bunch of 4 bananas" }); // the bunch side, named for a listener
    expect(screen.getAllByTestId("b-dot")).toHaveLength(4); // 4 bananas drawn
    expect(bunch).not.toHaveTextContent(/\d/); // its count is not written: counting it is the task
  });

  it("the reveal shows bananas under the numeral only", () => { // test: reveal only under the numeral
    render(<Counters activity={makeKind("numeral_vs_group", 6, 4)} reducedMotion={false} onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: COMPARE_REVEAL_SNAP }} />); // render with the reveal highlight
    expect(screen.getAllByTestId("reveal-a-banana")).toHaveLength(6); // 6 under the numeral
    expect(screen.queryAllByTestId("reveal-b-banana")).toHaveLength(0); // the bunch already shows its bananas
  });

  it("each choice commits its side", async () => { // test: each choice commits its side
    const user = userEvent.setup(); // set up the user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on answers
    render(<Counters activity={makeKind("numeral_vs_group", 3, 8)} reducedMotion={false} onAnswer={onAnswer} />); // render a numeral and a bunch
    await user.click(screen.getByTestId("choose-b")); // the bunch
    await user.click(screen.getByTestId("choose-a")); // the numeral
    await user.click(screen.getByTestId("choose-equal")); // Same
    expect(onAnswer.mock.calls.map((c) => c[0])).toEqual([ // the three answers in tap order
      { kind: "choice", value: "b" }, // bunch
      { kind: "choice", value: "a" }, // numeral
      { kind: "choice", value: "equal" }, // Same
    ]); // exactly what was tapped, in order
  });
});
