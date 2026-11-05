import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AbstractPad, { PAD_TALL_PX, PAD_WIDE_PX } from "./AbstractPad";
import TenFrame from "./TenFrame";
import MakeTen from "./MakeTen";
import NumberLine from "./NumberLine";
import BaseTenBlocks from "./BaseTenBlocks";
import BalanceScale from "./BalanceScale";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer, type RendererProps } from "../player/kernel";
import { SHORT_SCREEN_QUERY } from "../game/viewport";
import { BoardFitContext } from "../game/boardFit";

const base = { skills: ["s"], promptAudio: "a", cpa: "abstract" as const };

const makeTen: Activity = { ...base, id: "mt", type: "make_ten", addend: 6 };
const baseTen: Activity = { ...base, id: "bt", type: "base_ten_compose", value: 34 };

async function typeAndCommit(digits: string) {
  const user = userEvent.setup();
  for (const d of digits) await user.click(screen.getByTestId(`abstract-key-${d}`));
  await user.click(screen.getByTestId("abstract-done"));
}

describe("AbstractPad — the abstract tier", () => {
  it("shows the sentence big with a box for the unknown, and reads it in words for a screen reader", () => {
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("abstract-sentence")).toHaveTextContent("6+?=10");
    expect(screen.getByTestId("abstract-sentence")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("abstract-unknown")).toHaveTextContent("?");
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("6 plus what number equals 10?");
  });

  it("sets the sentence on an opaque paper plate, so a dark painting behind the play screen never shows through", () => {
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />);
    const plate = screen.getByTestId("abstract-sentence");
    expect(plate.style.background).toMatch(/#ffffff|rgb\(255, 255, 255\)/i);
    expect(plate.style.borderRadius).not.toBe("");
  });

  it("is a tap pad: ten digit keys of at least 56px, Clear and Back, no text input", () => {
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />);
    expect(document.querySelector("input")).toBeNull();
    for (let d = 0; d <= 9; d++) {
      const key = screen.getByTestId(`abstract-key-${d}`);
      expect(key.tagName).toBe("BUTTON");
      expect(parseInt(key.style.width, 10)).toBeGreaterThanOrEqual(56);
      expect(parseInt(key.style.height, 10)).toBeGreaterThanOrEqual(56);
    }
    expect(screen.getByTestId("abstract-clear")).toHaveAccessibleName("Clear the number");
    expect(screen.getByTestId("abstract-back")).toHaveAccessibleName("Delete the last digit");
  });

  it("Done is disabled until a digit is entered; a correct entry commits a count the grader accepts", async () => {
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={onAnswer} />);
    expect(screen.getByTestId("abstract-done")).toBeDisabled();
    await typeAndCommit("4");
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
    expect(gradeAnswer(makeTen, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("a wrong entry commits an Answer the grader marks wrong (and diagnoses)", async () => {
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={onAnswer} />);
    await typeAndCommit("10");
    const grade = gradeAnswer(makeTen, onAnswer.mock.calls[0][0]);
    expect(grade.correct).toBe(false);
    expect(grade.misconceptionTag).toBe("maketen.filled-to-ten-total");
  });

  it("multi-digit base ten: 3 then 4 commits {compose, 3 tens, 4 ones}; a third digit is ignored", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<AbstractPad activity={baseTen} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("abstract-key-3"));
    await user.click(screen.getByTestId("abstract-key-4"));
    await user.click(screen.getByTestId("abstract-key-9"));
    expect(screen.getByTestId("abstract-unknown")).toHaveTextContent("34");
    expect(screen.getByTestId("abstract-live")).toHaveTextContent("Your number: 34");
    await user.click(screen.getByTestId("abstract-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 3, ones: 4 });
    expect(gradeAnswer(baseTen, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("Back deletes one digit, Clear deletes all", async () => {
    const user = userEvent.setup();
    render(<AbstractPad activity={baseTen} reducedMotion onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("abstract-key-5"));
    await user.click(screen.getByTestId("abstract-key-7"));
    await user.click(screen.getByTestId("abstract-back"));
    expect(screen.getByTestId("abstract-unknown")).toHaveTextContent("5");
    await user.click(screen.getByTestId("abstract-clear"));
    expect(screen.getByTestId("abstract-unknown")).toHaveTextContent("?");
    expect(screen.getByTestId("abstract-done")).toBeDisabled();
  });

  it("keyboard: Tab to a key and Enter types it; hardware digits and Backspace work too", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<AbstractPad activity={baseTen} reducedMotion onAnswer={onAnswer} />);
    screen.getByTestId("abstract-key-1").focus();
    await user.keyboard("{Enter}");
    await user.keyboard("8{Backspace}2");
    expect(screen.getByTestId("abstract-unknown")).toHaveTextContent("12");
    screen.getByTestId("abstract-done").focus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 2 });
  });

  it("while celebrating the keys and Done are disabled", () => {
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} celebrating />);
    expect(screen.getByTestId("abstract-key-4")).toBeDisabled();
    expect(screen.getByTestId("abstract-done")).toBeDisabled();
  });

  it("a hint highlight rings the unknown box: aria-hidden, pulsing only when motion is allowed", () => {
    const hl = { kind: "pulse-cells" as const, cells: [6, 7, 8, 9] };
    const { rerender } = render(
      <AbstractPad activity={makeTen} reducedMotion={false} onAnswer={vi.fn()} hintHighlight={hl} />,
    );
    const ring = screen.getByTestId("hint-ring");
    expect(ring).toHaveAttribute("aria-hidden", "true");
    expect(ring).toHaveAttribute("data-pulse", "true");
    expect(ring).toHaveClass("hint-ring-pulse");
    expect(ring.style.border).toContain("solid");
    expect(ring.style.outline).toContain("dashed");
    expect(screen.getByTestId("abstract-unknown")).toHaveAttribute("data-highlight", "true");

    rerender(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} hintHighlight={hl} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-pulse", "false");
    expect(screen.getByTestId("hint-ring")).not.toHaveClass("hint-ring-pulse");

    rerender(<AbstractPad activity={makeTen} reducedMotion={false} calmMode onAnswer={vi.fn()} hintHighlight={hl} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-pulse", "false");

    rerender(<AbstractPad activity={makeTen} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("hint-ring")).not.toBeInTheDocument();
  });
});

describe("every spatial renderer routes the abstract tier to the AbstractPad", () => {
  const items: Array<[string, (p: RendererProps) => React.JSX.Element, Activity, string, Answer]> = [
    ["TenFrame", TenFrame, { ...base, id: "tf", type: "ten_frame_build", target: 7, frames: 1 }, "7", { kind: "count", value: 7 }],
    ["MakeTen", MakeTen, makeTen, "4", { kind: "count", value: 4 }],
    [
      "NumberLine",
      NumberLine,
      { ...base, id: "nl", type: "number_line_jump", start: 3, target: 7, step: 4 },
      "7",
      { kind: "position", value: 7 },
    ],
    ["BaseTenBlocks", BaseTenBlocks, baseTen, "34", { kind: "compose", tens: 3, ones: 4 }],
    [
      "BalanceScale",
      BalanceScale,
      { ...base, id: "b", type: "balance_equation", left: { left: 3, op: "+", right: 4 }, right: 7, missing: "right" },
      "7",
      { kind: "count", value: 7 },
    ],
  ];

  for (const [name, Renderer, activity, digits, answer] of items) {
    it(`${name}: abstract shows the pad (no stage) and the commit grades correct`, async () => {
      const onAnswer = vi.fn<(a: Answer) => void>();
      render(<Renderer activity={activity} reducedMotion onAnswer={onAnswer} cpaLevel="abstract" />);
      expect(screen.getByTestId("abstract-pad")).toBeInTheDocument();
      expect(screen.queryByTestId("dom-mirror")).not.toBeInTheDocument();
      await typeAndCommit(digits);
      expect(onAnswer).toHaveBeenCalledWith(answer);
      expect(gradeAnswer(activity, answer).correct).toBe(true);
    });
  }
});

/**
 * Fix-verify, 2026-11-05: on a sideways phone the tall pad (sentence, four rows of keys, Done) ran 173 px past
 * the screen's bottom, so 0, Clear, backspace and Done could not be reached. A short screen, or a fit box lower
 * than PAD_TALL_PX, gets the compact layout: two rows of five digits, with Clear, backspace and Done beside them.
 */
describe("AbstractPad — the compact layout", () => {
  function withShortScreen(short: boolean): () => void {
    const before = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({ matches: short && query === SHORT_SCREEN_QUERY, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as unknown as MediaQueryList;
    return () => {
      window.matchMedia = before;
    };
  }
  const digitsIn = (el: HTMLElement) => [...el.querySelectorAll("[data-testid^=abstract-key-]")].map((k) => k.textContent);

  it("on a short screen: two rows of five 56 px keys, Clear, backspace and Done beside them, below the Map button", () => {
    const restore = withShortScreen(true);
    try {
      render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />);
      const pad = screen.getByTestId("abstract-pad");
      expect(pad).toHaveAttribute("data-compact", "wide"); // no fit box measured: the sideways phone's layout
      expect(pad.style.paddingTop).toBe("60px");
      const grid = screen.getByRole("group", { name: "Number pad" });
      expect(grid.style.gridTemplateColumns).toBe("repeat(5, 56px)");
      expect(digitsIn(grid)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]);
      for (let d = 0; d <= 9; d++) expect(screen.getByTestId(`abstract-key-${d}`).style.width).toBe("56px");
      const actions = screen.getByTestId("abstract-actions");
      for (const id of ["abstract-clear", "abstract-back", "abstract-done"]) expect(actions).toContainElement(screen.getByTestId(id));
      // over the guide's buttons (z-30), under its bubbles (z-38)
      expect(screen.getByTestId("abstract-keys").className).toMatch(/(^|\s)z-\[35\](\s|$)/);
    } finally {
      restore();
    }
  });

  /** Render the pad inside a fit box of this size (the board's box on the play screen). */
  function inBox(width: number, height: number) {
    const box = document.createElement("div");
    Object.defineProperty(box, "clientHeight", { configurable: true, value: height });
    Object.defineProperty(box, "clientWidth", { configurable: true, value: width });
    document.body.appendChild(box);
    render(
      <BoardFitContext.Provider value={{ current: box }}>
        <AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />
      </BoardFitContext.Provider>,
    );
    return () => box.remove();
  }

  it("in a fit box lower than the tall pad needs (a 1024 x 600 tablet), compact too, with no room kept for the Map button", () => {
    const remove = inBox(1000, PAD_TALL_PX - 40);
    expect(screen.getByTestId("abstract-pad")).toHaveAttribute("data-compact", "wide");
    expect(screen.getByTestId("abstract-pad").style.paddingTop).toBe("0px");
    remove();
  });

  it("in a low, narrow fit box (a phone held upright): four keys to a row, Clear and backspace after 9 and 0, Done below", () => {
    const remove = inBox(PAD_WIDE_PX - 110, 400);
    expect(screen.getByTestId("abstract-pad")).toHaveAttribute("data-compact", "narrow");
    const grid = screen.getByRole("group", { name: "Number pad" });
    expect(grid.style.gridTemplateColumns).toBe("repeat(4, 56px)");
    expect([...grid.querySelectorAll("button")].map((k) => k.getAttribute("data-testid"))).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `abstract-key-${d}`),
      "abstract-clear",
      "abstract-back",
    ]);
    expect(screen.getByTestId("abstract-actions")).toContainElement(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("abstract-actions").style.width).toBe("248px"); // as wide as the four keys
    remove();
  });

  it("keeps the tall pad (three columns of 64 px keys, Done below) where there is room", () => {
    render(<AbstractPad activity={makeTen} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("abstract-pad")).not.toHaveAttribute("data-compact");
    expect(screen.getByRole("group", { name: "Number pad" }).style.gridTemplateColumns).toBe("repeat(3, 64px)");
    expect(screen.queryByTestId("abstract-actions")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Number pad" })).toContainElement(screen.getByTestId("abstract-clear"));
  });
});
