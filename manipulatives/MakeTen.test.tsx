import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MakeTen from "./MakeTen";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(addend: number): Activity {
  return {
    id: `make_ten:${addend}`,
    type: "make_ten",
    addend,
    skills: ["fluency.make_ten"],
    cpa: "concrete",
    promptAudio: `make_ten.${addend}`,
  };
}

/** Draggable tray counters in the DOM mirror, in tab order. Pre-fills are locked
 *  (`draggable:false`), so they never appear here — only the child's counters do. */
function counterNodes(): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => n.getAttribute("aria-label")?.startsWith("coconut"));
}

/**
 * Drive the DomBackend keyboard-drag to place `n` tray counters into empty cells.
 * (Same path the TenFrame port's test uses.)
 *   focus a counter → Enter (pick up) → ArrowUp (aim nearest empty cell above the
 *   tray) → Enter (drop). Each drop fills a capacity-1 cell, so the next ArrowUp
 *   skips full cells (including the locked pre-fills) and aims at the next empty one.
 */
async function place(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  const counters = counterNodes();
  for (let i = 0; i < n; i++) {
    const counter = counters[i];
    counter.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard("{ArrowUp}"); // aim at nearest empty cell above
    await user.keyboard("{Enter}"); // drop
  }
}

describe("MakeTen (direct-manipulation, DOM mirror path)", () => {
  it("renders the mirror with 10 cell snaps and a tray of the complement of counters", () => {
    render(
      <MakeTen activity={makeActivity(3)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // 10 cells, each a labelled snap region
    for (let i = 0; i < 10; i++) {
      expect(screen.getByTestId(`snap-cell-${i}`)).toBeInTheDocument();
    }
    // tray holds exactly the complement (10 - addend = 7) of draggable counters
    expect(counterNodes()).toHaveLength(7);
  });

  it("the pre-filled addend cells are present and pre-occupied but NOT draggable", () => {
    const addend = 3;
    render(
      <MakeTen activity={makeActivity(addend)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    // The first `addend` cell snaps render as filled (pre-occupied).
    for (let i = 0; i < addend; i++) {
      const snap = screen.getByTestId(`snap-cell-${i}`);
      expect(snap).toHaveAttribute("aria-label", expect.stringMatching(/filled/i));
    }
    // No locked pre-fill appears as a draggable entity node (only tray counters do).
    const draggableLabels = screen.getAllByTestId("entity-node").map((n) => n.getAttribute("aria-label"));
    for (const label of draggableLabels) {
      expect(label).toMatch(/^coconut \d+$/);
    }
  });

  it("placing the complement commits 10 - addend (the child-added count, pre-fills excluded)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const addend = 3;
    render(
      <MakeTen activity={makeActivity(addend)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 10 - addend); // place all 7 tray counters
    await user.click(screen.getByTestId("maketen-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    // 3 pre-fills are NOT counted; only the 7 the child added.
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 10 - addend });
  });

  it("placing too few commits the wrong (short) value", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const addend = 4; // complement 6
    render(
      <MakeTen activity={makeActivity(addend)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 2); // only 2 of the 6
    await user.click(screen.getByTestId("maketen-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 });
  });

  it("an untouched frame commits zero (pre-fills alone never count)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <MakeTen activity={makeActivity(5)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("maketen-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 0 });
  });

  it("no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <MakeTen activity={makeActivity(3)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const addend = 6; // complement 4
    render(<MakeTen activity={makeActivity(addend)} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 4);
    await user.click(screen.getByTestId("maketen-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });
});
/** A Coconut Spill item: `whole` coconuts, `addend` of them in the first shell. */
function spillActivity(whole: number, addend: number): Activity {
  return { id: `make_ten:spill-${whole}-${addend}`, type: "make_ten", variant: "spill", addend, whole, skills: ["operations.number_bonds_10"], cpa: "concrete", promptAudio: "a" }; // the generator's shape
}

/** An Under the Leaf item: `whole` bananas, `addend` of them in the basket, the rest under the leaf. */
function hiddenActivity(whole: number, addend: number): Activity {
  return { id: `make_ten:hidden-${whole}-${addend}`, type: "make_ten", variant: "hidden", addend, whole, cover: true, skills: ["operations.number_bonds_10"], cpa: "concrete", promptAudio: "a" }; // the generator's shape
}

/** The tray pieces the child moves, by their story name ("coconut 2", "banana 4"), in tab order. */
function pieces(noun: string): HTMLElement[] {
  return screen.getAllByTestId("entity-node").filter((n) => n.getAttribute("aria-label")?.startsWith(noun)); // the draggable pieces only
}

/** Move `n` pieces with the keyboard: focus, Enter (pick up), ArrowUp (aim at the space above), Enter (drop). */
async function keyPlace(user: ReturnType<typeof userEvent.setup>, noun: string, n: number): Promise<void> {
  for (let i = 0; i < n; i++) { // one piece per loop
    pieces(noun)[i].focus(); // the next piece in the tray
    await user.keyboard("{Enter}"); // pick it up
    await user.keyboard("{ArrowUp}"); // aim at the open space above it
    await user.keyboard("{Enter}"); // drop it there
  }
}

describe("Coconut Spill on the make-ten board (two shells)", () => { // Coconut Spill board
  // whole drawn as spaces in two shells, tray holds the rest
  it("draws exactly the whole as spaces in two shells, and a tray of exactly the rest", () => {
    // render a 6-space spill with 2 known
    render(<MakeTen activity={spillActivity(6, 2)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringMatching(/Two coconut shells with 6 spaces in all: 2 in the first shell/)); // says what is on the board
    expect(screen.getAllByRole("group", { name: /^first shell, space \d+: filled/ })).toHaveLength(2); // the known part, already in
    expect(screen.getAllByRole("group", { name: /^second shell, space \d+: empty/ })).toHaveLength(4); // the rest, empty
    expect(screen.queryByTestId("snap-cell-6")).not.toBeInTheDocument(); // never a seventh space, never ten
    expect(pieces("coconut")).toHaveLength(4); // the spilled coconuts
  });

  // filling the second shell commits the rest
  it("filling the second shell from the keyboard commits the rest", async () => {
    const user = userEvent.setup(); // start a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    // render the spill with the spy
    render(<MakeTen activity={spillActivity(6, 2)} reducedMotion onAnswer={onAnswer} testHarness />);
    await keyPlace(user, "coconut", 4); // all four spilled coconuts
    expect(screen.getAllByRole("group", { name: /^second shell, space \d+: filled/ })).toHaveLength(4); // the second shell is full
    await user.click(screen.getByTestId("maketen-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 }); // 6 = 2 + 4
  });

  // pictorial tier draws dots with the same moves
  it("draws plain dots in ink shells at the pictorial tier, with the same moves", async () => {
    const user = userEvent.setup(); // start a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    // render the pictorial spill
    render(<MakeTen activity={spillActivity(5, 3)} cpaLevel="pictorial" reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial"); // the marks tier
    await keyPlace(user, "dot", 2); // the two dots
    await user.click(screen.getByTestId("maketen-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 }); // 5 = 3 + 2
  });
});

describe("Under the Leaf on the make-ten board (a basket and a leaf)", () => { // Under the Leaf board
  // basket shown, leaf named, tray holds the whole
  it("draws the basket of what you can see, the leaf by name only, and a tray of the whole", () => {
    // render an 8-banana item with 5 in the basket
    render(<MakeTen activity={hiddenActivity(8, 5)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringMatching(/^8 bananas in all: 5 in the basket/)); // says what is on the board
    expect(screen.getAllByRole("group", { name: /^basket, space \d+: filled/ })).toHaveLength(5); // the bananas you can see
    expect(screen.getByTestId("snap-leaf")).toHaveAttribute("aria-label", "the leaf, where the hiding bananas go"); // named, with no count that could give the answer away
    expect(screen.getAllByRole("group", { name: /^under the leaf, space \d+: empty/ })).toHaveLength(8); // room for any guess up to the whole
    expect(pieces("banana")).toHaveLength(8); // the tray holds the whole
  });

  // hidden number committed, right or wrong
  it("the hidden number placed from the keyboard is committed; so is a wrong guess", async () => {
    const user = userEvent.setup(); // start a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    // render the item and keep unmount
    const { unmount } = render(<MakeTen activity={hiddenActivity(8, 5)} reducedMotion onAnswer={onAnswer} testHarness />);
    await keyPlace(user, "banana", 3); // three bananas on the leaf
    await user.click(screen.getByTestId("maketen-done")); // Done
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 }); // 8 = 5 + 3
    unmount(); // a fresh board
    // render a fresh board
    render(<MakeTen activity={hiddenActivity(8, 5)} reducedMotion onAnswer={onAnswer} testHarness />);
    await keyPlace(user, "banana", 8); // the whole on the leaf: the part-as-whole mix-up
    await user.click(screen.getByTestId("maketen-done")); // Done
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 8 }); // committed as placed, for the diagnoser
  });

  it("the narrowed hint rings the whole leaf", () => { // narrowed hint rings the leaf
    // render with a leaf pulse highlight
    render(<MakeTen activity={hiddenActivity(7, 4)} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "leaf" }} testHarness />);
    const rings = screen.getAllByTestId("hint-ring"); // the drawn rings
    expect(rings).toHaveLength(1); // one ring
    expect(rings[0]).toHaveAttribute("data-snap-id", "leaf"); // round the leaf
    expect(rings[0]).toHaveAttribute("data-pulse", "false"); // still under reduced motion
  });
});
