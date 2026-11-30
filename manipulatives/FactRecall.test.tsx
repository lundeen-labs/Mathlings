import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react"; // within: query inside the picture
import userEvent from "@testing-library/user-event";
import FactRecall from "./FactRecall";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { CONTENT } from "../content"; // every shipped item
import { factAnswer, factBlank, factNumbers } from "../core/answerKey"; // a fact's numbers, its box and its answer

const factActivity: Activity = {
  id: "fact:3+5",
  type: "fact_recall",
  fact: [3, "+", 5],
  skills: ["fluency.add_within_20"],
  cpa: "abstract",
  promptAudio: "fact.3.add.5",
};

describe("FactRecall", () => {
  it("renders the equation display", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("fact-recall")).toBeInTheDocument();
    expect(screen.getByTestId("equation")).toBeInTheDocument();
    expect(screen.getByTestId("answer-display")).toHaveTextContent("?");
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

type Fact = Extract<Activity, { type: "fact_recall" }>; // a fact item
const withinFive = CONTENT.filter((a): a is Fact => a.type === "fact_recall" && a.variant === "within_5"); // every Five-Finger Facts item
const missing = CONTENT.filter((a): a is Fact => a.type === "fact_recall" && a.variant === "missing"); // every Missing Number item

/** The digits of a picture's hands in one state, counted over both hands. */
function digits(picture: HTMLElement, state: "up" | "taken" | "down"): number {
  return picture.querySelectorAll(`[data-digit="${state}"]`).length; // FingerHand marks each digit's state
}

describe("Five-Finger Facts: the fact held up on hands", () => { // hands picture for Five-Finger Facts
  for (const level of ["concrete", "pictorial"] as const) { // run each pictured tier
    // sum shows two hands, take-away folds one
    it(`@ ${level}: a sum shows two hands with a and b fingers up; a take-away one hand with b folding`, () => {
      for (const a of withinFive) { // each Five-Finger item
        const [x, op, y] = a.fact; // the two numbers and the sign
        // render the item at this tier
        const { unmount } = render(<FactRecall activity={a} reducedMotion cpaLevel={level} onAnswer={() => {}} />);
        const picture = screen.getByTestId("fact-picture"); // the hands
        expect(picture, a.id).toHaveAttribute("data-picture", "hands"); // picture is the hands
        expect(picture, a.id).toHaveAttribute("data-level", level); // picture reports its tier
        const hands = picture.querySelectorAll("[data-hand]").length; // how many hands are drawn
        if (op === "+") { // sum versus take-away
          expect(hands, a.id).toBe(2); // one hand per number
          expect(digits(picture, "up"), a.id).toBe(x + y); // every raised finger, to count together
          expect(digits(picture, "taken"), a.id).toBe(0); // nothing folds on a sum
        } else { // take-away branch
          expect(hands, a.id).toBe(1); // one hand
          expect(digits(picture, "up"), a.id).toBe(x - y); // the fingers still up
          expect(digits(picture, "taken"), a.id).toBe(y); // the ones folding down
        }
        unmount(); // remove the render before the next item
      }
    });
  }

  it("names the hands for a screen reader in the tier's words", () => { // screen-reader label per tier
    const sum = withinFive.find((a) => a.id === "fact_recall:within_5-2+3")!; // 2 + 3
    // render the sum concrete
    const { unmount } = render(<FactRecall activity={sum} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    // label counts the fingers together
    expect(screen.getByRole("img", { name: "One hand with 2 fingers up and one hand with 3 fingers up, to count together" })).toBeInTheDocument();
    unmount(); // unmount before the next render
    const take = withinFive.find((a) => a.id === "fact_recall:within_5-4-1")!; // 4 − 1
    // render the take-away pictorial
    render(<FactRecall activity={take} reducedMotion cpaLevel="pictorial" onAnswer={() => {}} />);
    // label counts dots with one crossed out
    expect(screen.getByRole("img", { name: "One hand with 4 dots up, and 1 of them crossed out" })).toBeInTheDocument();
  });

  // tip dots only at pictorial
  it("puts a tip dot on each counted finger at the pictorial tier and none at the concrete tier", () => {
    const take = withinFive.find((a) => a.id === "fact_recall:within_5-5-2")!; // 5 − 2: all five raised, two folding
    // render the 5 - 2 item pictorial
    const { unmount } = render(<FactRecall activity={take} reducedMotion cpaLevel="pictorial" onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture").querySelectorAll("circle").length).toBe(5); // a dot on each of the five
    unmount(); // unmount before re-render
    // render the same item concrete
    render(<FactRecall activity={take} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture").querySelectorAll("circle").length).toBe(0); // the story hand has nails, not dots
  });
});

describe("Missing Number: the box in the blank's place", () => { // boxed picture for Missing Number
  // sentence places the box and shows the others
  it("the sentence puts the box first or second and shows the other two numbers", () => {
    for (const a of missing) { // each Missing Number item
      // render the abstract tier
      const { unmount } = render(<FactRecall activity={a} reducedMotion cpaLevel="abstract" onAnswer={() => {}} />);
      const nums = factNumbers(a); // a, b and the result
      const blank = factBlank(a); // which one is the box
      const equation = screen.getByTestId("equation"); // the sentence
      expect(equation, a.id).toHaveAttribute("data-blank", String(blank)); // equation records the blank's place
      const shown = nums.map((n, i) => (i === blank ? "?" : String(n))); // what is printed in each place
      // printed sentence matches the shown numbers
      expect(equation.textContent!.replace(/\s+/g, " ").trim(), a.id).toBe(`${shown[0]} ${a.fact[1] === "+" ? "+" : "−"} ${shown[1]} = ${shown[2]}`);
      expect(screen.queryByTestId("fact-picture"), a.id).not.toBeInTheDocument(); // the abstract tier is the sentence alone
      unmount(); // unmount before the next item
    }
  });

  for (const level of ["concrete", "pictorial"] as const) { // run each pictured tier
    // groups drawn, blank boxed
    it(`@ ${level}: draws the shown numbers as groups and hides the blank in a box`, () => {
      for (const a of missing) { // each Missing Number item
        // render at this tier
        const { unmount } = render(<FactRecall activity={a} reducedMotion cpaLevel={level} onAnswer={() => {}} />);
        const picture = screen.getByTestId("fact-picture"); // the groups and the box
        expect(picture, a.id).toHaveAttribute("data-picture", "boxed"); // picture is the boxed kind
        expect(within(picture).getAllByTestId("fact-box"), a.id).toHaveLength(1); // one box
        const nums = factNumbers(a); // a, b and the result
        nums.forEach((n, i) => { // check each place
          const group = picture.querySelector(`[data-group="${i}"]`); // this place's group
          if (i === factBlank(a)) expect(group, a.id).toBeNull(); // the blank has no group, only the box
          else expect(group!.children.length, `${a.id} place ${i}`).toBe(n); // one piece per unit
        });
        unmount(); // unmount before the next item
      }
    });
  }

  // boxed picture label hides the answer
  it("names the boxed picture for a screen reader without the hidden number", () => {
    const a = missing.find((m) => m.id === "fact_recall:missing-?+3=5")!; // ? + 3 = 5
    // render the concrete tier
    render(<FactRecall activity={a} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    // label hides the blank's count
    expect(screen.getByRole("img", { name: "a box of hidden stones plus 3 stones equals 5 stones" })).toBeInTheDocument();
  });

  // typing the blank's number commits it
  it("only the blank's number is committed: typing it and pressing Done sends the count", async () => {
    const user = userEvent.setup(); // start a simulated user
    const a = missing.find((m) => m.id === "fact_recall:missing-8-?=6")!; // 8 − ? = 6
    const onAnswer = vi.fn<(answer: Answer) => void>(); // spy on the committed answer
    render(<FactRecall activity={a} reducedMotion onAnswer={onAnswer} />); // render with the spy
    await user.click(screen.getByTestId(`pad-${factAnswer(a)}`)); // the 2
    expect(screen.getByTestId("answer-display")).toHaveTextContent("2"); // fills the box in the second place
    await user.click(screen.getByTestId("fact-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 }); // answer is the blank's count
  });
});

describe("FactRecall keyboard path", () => { // keyboard path
  // tab to a digit, Enter, tab to Done, Space
  it("a keyboard-only child tabs to a digit, presses Enter, then tabs to Done and presses Space", async () => {
    const user = userEvent.setup(); // start a simulated user
    const a = withinFive.find((m) => m.id === "fact_recall:within_5-2+3")!; // 2 + 3
    const onAnswer = vi.fn<(answer: Answer) => void>(); // spy on the committed answer
    // render the concrete tier
    render(<FactRecall activity={a} reducedMotion cpaLevel="concrete" onAnswer={onAnswer} />);
    await user.tab(); // the first pad key, 1
    expect(screen.getByTestId("pad-1")).toHaveFocus(); // first tab lands on key 1
    for (let i = 0; i < 4; i++) await user.tab(); // along the row to 5
    expect(screen.getByTestId("pad-5")).toHaveFocus(); // four more tabs reach key 5
    await user.keyboard("{Enter}"); // type 5
    expect(screen.getByTestId("answer-display")).toHaveTextContent("5"); // display shows the typed 5
    screen.getByTestId("fact-done").focus(); // Done (after the pad and Back)
    await user.keyboard(" "); // press it
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 }); // Done sends the count 5
  });

  // sideways phone layout
  it("on a sideways phone the sentence sits beside the pad, and the keys stay at least 56 px", () => {
    const original = window.matchMedia; // the setup's stub
    window.matchMedia = ((query: string) => ({ matches: query.includes("max-height"), media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false })) as typeof window.matchMedia; // a short screen
    try { // guard so the stub is always restored
      // render on the short screen
      render(<FactRecall activity={withinFive[0]} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
      expect(screen.getByTestId("fact-recall")).toHaveAttribute("data-layout", "row"); // side by side
      expect(Number.parseInt(screen.getByTestId("pad-1").style.height, 10)).toBeGreaterThanOrEqual(56); // still a full-size target
    } finally { // always restore matchMedia
      window.matchMedia = original; // put the stub back
    }
  });

  it("every pad key, Back and Done is a real button at least 56 px", () => { // every button is a 56 px target
    const a = missing[0]; // any item
    render(<FactRecall activity={a} reducedMotion onAnswer={() => {}} />); // render with the spy-free handler
    const buttons = screen.getAllByRole("button"); // the pad, Back and Done
    expect(buttons).toHaveLength(12); // pad ten, Back and Done make twelve buttons
    for (const b of buttons) { // check each button
      const s = b.style; // their inline sizes
      const h = Number.parseInt(s.height || s.minHeight, 10); // the height or min-height in px
      expect(h, b.getAttribute("data-testid") ?? "").toBeGreaterThanOrEqual(56); // height meets the minimum
    }
  });

  it("scales two-digit concrete picture with viewBox and splits regrouped subtraction ten-rods cleanly", () => {
    const regroupFact: Activity = {
      id: "endless:fact_two_digit_sub:t7:45-17",
      type: "fact_recall",
      fact: [45, "-", 17],
      skills: ["fluency.sub_within_20"],
      cpa: "concrete",
      promptAudio: "fact.45.sub.17",
    };
    render(<FactRecall activity={regroupFact} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    const pic = screen.getByTestId("fact-picture");
    expect(pic).toHaveAttribute("viewBox");
    expect(pic.style.maxWidth).toBe("100%");
    // 45 - 17 leaves 28 -> rod 2 spans 20..30 and has a partial split divider line
    expect(pic.querySelectorAll("line").length).toBe(1);
  });
});
