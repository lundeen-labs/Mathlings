import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FactRecall from "./FactRecall";
import { BoardFitContext } from "../game/boardFit";
import { SHORT_SCREEN_QUERY } from "../game/viewport";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

const factActivity: Activity = {
  id: "fact:3+5",
  type: "fact_recall",
  fact: [3, "+", 5],
  skills: ["fluency.add_within_20"],
  cpa: "abstract",
  promptAudio: "fact.3.add.5",
};

describe("FactRecall: the keys' focus ring", () => {
  it("gives every key, Back and Done the house focus ring, its lip a class so the ring's shadow can show", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    const keys = [...screen.getAllByRole("button")];
    expect(keys.length).toBeGreaterThanOrEqual(12); // ten digits, Back and Done
    for (const key of keys) {
      expect(key, key.getAttribute("data-testid") ?? "").toHaveClass("jg-key");
      expect(key.style.boxShadow, key.getAttribute("data-testid") ?? "").toBe(""); // an inline shadow would hide the ring's
    }
  });
});

describe("FactRecall", () => {
  it("renders the equation display", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("fact-recall")).toBeInTheDocument();
    expect(screen.getByTestId("equation")).toBeInTheDocument();
    expect(screen.getByTestId("answer-display")).toHaveTextContent("?");
  });

  it("sets the equation and the dots on opaque paper plates, so a dark painting never shows through the words", () => {
    render(<FactRecall activity={factActivity} cpaLevel="pictorial" reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("equation").style.background).toMatch(/#ffffff|rgb\(255, 255, 255\)/i);
    expect(screen.getByTestId("fact-picture-plate")).toHaveAttribute("fill", "#FFFFFF");
  });

  it("renders all 10 number pad keys", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    for (let d = 0; d <= 9; d++) {
      expect(screen.getByTestId(`pad-${d}`)).toBeInTheDocument();
    }
  });

  it("tapping digits builds the answer in the display", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-8"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("8");
  });

  it("commits the entered number when Done is pressed", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("pad-8"));
    await user.click(screen.getByTestId("fact-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 8 });
  });

  it("backspace removes the last digit", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-1"));
    await user.click(screen.getByTestId("pad-2"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("12");
    await user.click(screen.getByTestId("fact-backspace"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("1");
  });

  it("caps input at 2 digits", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-1"));
    await user.click(screen.getByTestId("pad-2"));
    await user.click(screen.getByTestId("pad-3")); // should be ignored
    expect(screen.getByTestId("answer-display")).toHaveTextContent("12");
  });
});

describe("FactRecall tiers", () => {
  const fact: Activity = { id: "fact:3+2", type: "fact_recall", fact: [3, "+", 2], skills: ["fluency.add_within_20"], cpa: "pictorial", promptAudio: "a" };

  it("draws the fact as dots to count at the pictorial tier, and coconuts at concrete", () => {
    const { unmount } = render(<FactRecall activity={fact} reducedMotion onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "pictorial");
    expect(screen.getByRole("img", { name: "3 and 2 more, to count together" })).toBeInTheDocument();
    unmount();
    render(<FactRecall activity={fact} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "concrete");
  });

  it("shows only the equation at the abstract tier", () => {
    render(<FactRecall activity={fact} reducedMotion cpaLevel="abstract" onAnswer={() => {}} />);
    expect(screen.queryByTestId("fact-picture")).not.toBeInTheDocument();
  });
});

describe("FactRecall: Five-Finger Facts (fact_recall:within_5)", () => {
  const five = (a: number, op: "+" | "-", b: number): Activity => ({
    id: `fact_recall:within_5-${a}${op}${b}`,
    type: "fact_recall",
    variant: "within_5",
    fact: [a, op, b],
    skills: ["fluency.within_5"],
    cpa: "concrete",
    promptAudio: "a",
  });
  const fingers = (testId: string, state: string) => screen.getByTestId(testId).querySelectorAll(`[data-finger="${state}"]`).length;

  it("draws a sum on two hands, one for each number, before the bare fact", () => {
    render(<FactRecall activity={five(2, "+", 3)} reducedMotion onAnswer={() => {}} />);
    expect(screen.getByRole("img", { name: "A hand with 2 fingers up, and a hand with 3 fingers up, to count together" })).toBeInTheDocument();
    expect(fingers("hand-a", "up")).toBe(2);
    expect(fingers("hand-a", "down")).toBe(3);
    expect(fingers("hand-b", "up")).toBe(3);
    expect(screen.queryByTestId("fact-picture")).not.toBeInTheDocument();
    expect(screen.getByTestId("equation")).toHaveTextContent("2 + 3 =");
  });

  it("draws a take-away on one hand: the first number up, the taken fingers crossed out", () => {
    render(<FactRecall activity={five(4, "-", 1)} reducedMotion onAnswer={() => {}} />);
    expect(screen.getByRole("img", { name: "A hand with 4 fingers up, and 1 of them crossed out" })).toBeInTheDocument();
    expect(fingers("hand-a", "up")).toBe(3);
    expect(fingers("hand-a", "taken")).toBe(1);
    expect(screen.getByTestId("hand-a").querySelector('[data-finger="taken"] path')).not.toBeNull(); // the cross
    expect(fingers("hand-a", "down")).toBe(1);
    expect(screen.getByTestId("hand-a")).toHaveAttribute("data-up", "3");
    expect(screen.queryByTestId("hand-b")).not.toBeInTheDocument();
  });

  it("uses all five fingers, thumb last, for 5", () => {
    render(<FactRecall activity={five(5, "-", 0)} reducedMotion onAnswer={() => {}} />);
    expect(fingers("hand-a", "up")).toBe(5);
  });

  it("draws dots at the pictorial tier and the bare fact at the abstract tier, the same pad", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const { unmount } = render(<FactRecall activity={five(1, "+", 3)} cpaLevel="pictorial" reducedMotion onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "pictorial");
    expect(screen.queryByTestId("fact-hands")).not.toBeInTheDocument();
    unmount();
    render(<FactRecall activity={five(1, "+", 3)} cpaLevel="abstract" reducedMotion onAnswer={onAnswer} />);
    expect(screen.queryByTestId("fact-hands")).not.toBeInTheDocument();
    expect(screen.queryByTestId("fact-picture")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("pad-4"));
    await user.click(screen.getByTestId("fact-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });

  it("leaves Quick Facts on coconuts at the concrete tier", () => {
    const quick: Activity = { id: "fact:2+3", type: "fact_recall", fact: [2, "+", 3], skills: ["fluency.add_within_20"], cpa: "concrete", promptAudio: "a" };
    render(<FactRecall activity={quick} reducedMotion onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "concrete");
    expect(screen.queryByTestId("fact-hands")).not.toBeInTheDocument();
  });
});

describe("FactRecall on a short screen (a phone held sideways)", () => {
  const five: Activity = { id: "fact_recall:within_5-2+3", type: "fact_recall", variant: "within_5", fact: [2, "+", 3], skills: ["fluency.within_5"], cpa: "concrete", promptAudio: "a" };
  /** Answer `matches` for the short-screen query only, as a sideways phone does. */
  function withShortScreen(short: boolean): () => void {
    const before = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({ matches: short && query === SHORT_SCREEN_QUERY, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as unknown as MediaQueryList;
    return () => {
      window.matchMedia = before;
    };
  }
  const box = (testId: string) => screen.getByTestId(testId).getAttribute("height");

  it("draws the hands half size beside the equation, with every gap tightened", () => {
    const restore = withShortScreen(true);
    try {
      render(<FactRecall activity={five} reducedMotion onAnswer={() => {}} />);
      expect(screen.getByTestId("fact-recall")).toHaveAttribute("data-short", "true");
      expect(box("hand-a")).toBe("72");
      expect(box("hand-b")).toBe("72");
      expect(screen.getByTestId("fact-top").style.flexDirection).toBe("row");
      expect(screen.getByTestId("fact-recall").style.gap).toBe("8px");
      // below the floating Map and sound buttons, and Back and Done beside the keys
      expect(screen.getByTestId("fact-recall").style.paddingTop).toBe("60px");
      expect(screen.getByTestId("fact-keys").style.flexDirection).toBe("row");
      expect(screen.getByTestId("fact-actions").style.flexDirection).toBe("column");
      // the keys keep the 56 px press target
      expect(screen.getByTestId("pad-0").style.width).toBe("56px");
      expect(screen.getByTestId("pad-0").style.height).toBe("56px");
      // Fix-verify, 2026-11-05: Back is the backspace glyph (its name says what it does), so Back and Done fit
      // beside the keys next to a docked note, two key rows tall, clear of the guide's corner
      expect(screen.getByTestId("fact-backspace")).toHaveTextContent("⌫");
      expect(screen.getByTestId("fact-backspace")).toHaveAccessibleName("Delete last digit");
      // over the guide's buttons (z-30), under its bubbles (z-38), so a key the frog overlaps still takes the tap
      expect(screen.getByTestId("fact-keys").className).toMatch(/(^|\s)z-\[35\](\s|$)/);
    } finally {
      restore();
    }
  });

  it("in a fit box lower than the tall layout needs (an upright phone with Newton's note above), small sizes in the same column order", () => {
    // Fix-verify, 2026-11-05: at 360 x 560 with the note in a row above the board, Back and Done sat below the screen.
    const box = document.createElement("div");
    Object.defineProperty(box, "clientHeight", { configurable: true, value: 300 });
    Object.defineProperty(box, "clientWidth", { configurable: true, value: 330 });
    document.body.appendChild(box);
    try {
      render(
        <BoardFitContext.Provider value={{ current: box }}>
          <FactRecall activity={five} reducedMotion onAnswer={() => {}} />
        </BoardFitContext.Provider>,
      );
      const fact = screen.getByTestId("fact-recall");
      expect(fact).toHaveAttribute("data-small", "true");
      expect(fact).not.toHaveAttribute("data-short"); // not a sideways phone: the column order stays
      expect(screen.getByTestId("fact-top").style.flexDirection).toBe("column");
      expect(screen.getByTestId("hand-a").getAttribute("height")).toBe("72"); // the hands at their small size
      expect(screen.getByTestId("pad-0").style.width).toBe("56px");
      expect(fact.style.gap).toBe("8px");
      expect(fact.style.paddingTop).toBe("0px"); // the board already starts below the Map button
    } finally {
      box.remove();
    }
  });

  it("keeps the full-size hands above the equation on a tablet", () => {
    const restore = withShortScreen(false);
    try {
      render(<FactRecall activity={five} reducedMotion onAnswer={() => {}} />);
      expect(screen.getByTestId("fact-recall")).not.toHaveAttribute("data-short");
      expect(box("hand-a")).toBe("143");
      expect(screen.getByTestId("fact-top").style.flexDirection).toBe("column");
      expect(screen.getByTestId("fact-keys").style.flexDirection).toBe("column");
      expect(screen.getByTestId("fact-actions").style.flexDirection).toBe("row");
      expect(screen.getByTestId("pad-0").style.width).toBe("60px");
      // the key gap narrows with the screen, so five keys fit a phone held upright (360 px)
      expect(screen.getByRole("group", { name: "Number pad" }).style.gap).toBe("clamp(4px, 2vw, 12px)");
    } finally {
      restore();
    }
  });

  it("draws Quick Facts' picture smaller beside the equation too", () => {
    const quick: Activity = { id: "fact:6+4", type: "fact_recall", fact: [6, "+", 4], skills: ["fluency.add_within_20"], cpa: "concrete", promptAudio: "a" };
    const restore = withShortScreen(true);
    try {
      const { unmount } = render(<FactRecall activity={quick} reducedMotion onAnswer={() => {}} />);
      const short = Number(box("fact-picture"));
      unmount();
      restore();
      render(<FactRecall activity={quick} reducedMotion onAnswer={() => {}} />);
      expect(short).toBeLessThan(Number(box("fact-picture")));
    } finally {
      restore();
    }
  });
});
