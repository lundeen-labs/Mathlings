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
