import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MakeTen from "./MakeTen";
import { LeafBoard, ShellsBoard } from "../game/decor/makeTen";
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

const bond = (variant: "hidden" | "spill", whole: number, addend: number, cpa: Activity["cpa"] = "concrete"): Activity => ({
  id: `make_ten:${variant}-${whole}-${addend}`,
  type: "make_ten",
  variant,
  whole,
  addend,
  skills: ["operations.number_bonds_10"],
  cpa,
  promptAudio: "a",
});

/** Pick a piece up, aim it with the arrow presses given, and drop it, the way a keyboard child does. */
async function keyMove(user: ReturnType<typeof userEvent.setup>, piece: HTMLElement, ...arrows: string[]): Promise<void> {
  piece.focus();
  await user.keyboard("{Enter}");
  for (const arrow of arrows) await user.keyboard(`{${arrow}}`);
  await user.keyboard("{Enter}");
}

describe("Under the Leaf", () => {
  it("draws the bananas in sight as pictures, says their count in words, and offers the whole to put on the leaf", () => {
    render(<MakeTen activity={bond("hidden", 8, 5)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("make-ten")).toHaveAttribute("data-variant", "hidden");
    expect(screen.getByTestId("hidden-seen")).toHaveTextContent("You can see 5 bananas. There are 8 in all.");
    expect(screen.getByTestId("snap-leaf")).toHaveAttribute("aria-label", "the leaf: empty");
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(5); // in sight, not buttons
    expect(screen.getAllByTestId("entity-node")).toHaveLength(8);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringContaining("5 bananas you can see"));
  });

  it("commits the count put on the leaf, by keyboard", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<MakeTen activity={bond("hidden", 8, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    for (let i = 0; i < 3; i++) await keyMove(user, screen.getAllByTestId("entity-node").filter((n) => n.textContent?.includes("free"))[0], "ArrowUp");
    expect(screen.getByTestId("snap-leaf")).toHaveAttribute("aria-label", "the leaf: filled, 3 of 8");
    await user.click(screen.getByTestId("maketen-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
  });

  it("says one banana in sight in the singular", () => {
    render(<MakeTen activity={bond("hidden", 2, 1)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("hidden-seen")).toHaveTextContent("You can see 1 banana. There are 2 in all.");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringMatching(/^1 banana you can see,/));
  });

  it("draws no drop glow while every banana is at rest", () => {
    render(<MakeTen activity={bond("hidden", 6, 2)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.queryByTestId("zone-glow")).not.toBeInTheDocument();
  });

  it("the boards' drop glow is a halo plus a dashed ink ring (a shape, never colour alone)", () => {
    const { container } = render(
      // aria-hidden, as the Stage's own board layer is (the boards are decoration)
      <svg aria-hidden="true">
        <LeafBoard seen={{ x: 0, y: 0, w: 100, h: 60 }} leaf={{ x: 300, y: 80 }} zone={{ w: 260, h: 120 }} pictorial={false} hot />
        <ShellsBoard shells={[{ x: 150, y: 70 }, { x: 460, y: 70 }]} zone={{ w: 260, h: 120 }} sand={{ x0: 60, x1: 540, y: 220 }} pictorial hot={[false, true]} />
      </svg>,
    );
    const glows = screen.getAllByTestId("zone-glow");
    expect(glows).toHaveLength(2); // the leaf, and the right shell only
    for (const g of glows) expect(g.querySelector("[stroke-dasharray]")).not.toBeNull();
    expect(container.querySelector('[data-board="leaf"]')).toHaveAttribute("data-tier", "concrete");
    expect(container.querySelector('[data-board="shells"]')).toHaveAttribute("data-tier", "pictorial");
  });

  it("draws an outline leaf and dots at the pictorial tier, and the sentence on the pad at the abstract one", () => {
    const { unmount } = render(<MakeTen activity={bond("hidden", 7, 4, "pictorial")} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("hidden-seen")).toHaveTextContent("You can see 4 dots.");
    expect(screen.getAllByTestId("entity-node")[0]).toHaveAccessibleName("dot 1");
    unmount();
    render(<MakeTen activity={bond("hidden", 7, 4)} cpaLevel="abstract" reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("make-ten")).toHaveAttribute("data-tier", "abstract");
    expect(screen.queryByTestId("dom-mirror")).not.toBeInTheDocument();
  });
});

describe("Coconut Spill", () => {
  it("starts with the shown split in the two shells", () => {
    render(<MakeTen activity={bond("spill", 7, 3)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("snap-shell-left")).toHaveAttribute("aria-label", "left shell: filled, 3 of 7");
    expect(screen.getByTestId("snap-shell-right")).toHaveAttribute("aria-label", "right shell: filled, 4 of 7");
    expect(screen.getByTestId("spill-total")).toHaveTextContent("7 coconuts in all.");
  });

  it("commits the two shells as a partition after a coconut moves across by keyboard", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<MakeTen activity={bond("spill", 7, 3)} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    // Coconut 1 rests left of its shell's middle: the first ArrowRight aims at its own (left) shell, the
    // second at the right shell, and the live region says each aim.
    const coconut = screen.getAllByTestId("entity-node")[0];
    coconut.focus();
    await user.keyboard("{Enter}{ArrowRight}");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("coconut 1 aimed at left shell");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("coconut 1 aimed at right shell");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("snap-shell-left")).toHaveAttribute("aria-label", "left shell: filled, 2 of 7");
    await user.click(screen.getByTestId("maketen-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "partition", parts: [2, 5] });
  });

  it("asks for a hint instead of grading when Done is pressed on the untouched split", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const onUntouchedDone = vi.fn();
    render(<MakeTen activity={bond("spill", 6, 2)} reducedMotion={false} onAnswer={onAnswer} onUntouchedDone={onUntouchedDone} testHarness />);
    await user.click(screen.getByTestId("maketen-done"));
    expect(onUntouchedDone).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("names the groups and dots at the pictorial tier", () => {
    render(<MakeTen activity={bond("spill", 5, 1, "pictorial")} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("snap-shell-left")).toHaveAttribute("aria-label", "left group: filled, 1 of 5");
    expect(screen.getByTestId("spill-total")).toHaveTextContent("5 dots in all.");
  });
});
