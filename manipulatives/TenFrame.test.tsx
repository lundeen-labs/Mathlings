import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "./TenFrame";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(target: number, frames: 1 | 2): Activity {
  return {
    id: "tf",
    type: "ten_frame_build",
    target,
    frames,
    skills: ["number_sense.count"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** All draggable banana buttons in the DOM mirror, in tab order. */
function counterNodes(): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => n.getAttribute("aria-label")?.startsWith("banana"));
}

/**
 * Drive the DomBackend keyboard-drag path to place `n` counters into cells.
 *
 * The DomBackend keyboard API (read from `interaction/backends/DomBackend.tsx`):
 *   - focus a counter `<button data-testid="entity-node">`
 *   - Enter/Space  → pick up (aria-pressed=true)
 *   - ArrowUp      → aim at the nearest accepting+empty snap ABOVE (tray sits below
 *                    the frame, so "up" reaches the cells); sets the target snap
 *   - Enter/Space  → drop into the aimed snap → calls onMoveToSnap → cell occupied
 *
 * Each drop fills a capacity-1 cell, so the next ArrowUp skips full cells and aims
 * at the next-nearest empty one — placing `n` distinct counters fills `n` cells.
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

describe("TenFrame (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror with 10 cell snaps and a tray of counters", () => {
    render(
      <TenFrame activity={makeActivity(7, 1)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    // mirror present
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // 10 cells, each a labelled snap region
    for (let i = 0; i < 10; i++) {
      expect(screen.getByTestId(`snap-cell-${i}`)).toBeInTheDocument();
    }
    // a tray of draggable counters, each with an aria-label
    const counters = counterNodes();
    expect(counters.length).toBeGreaterThanOrEqual(7);
    for (const c of counters) {
      expect(c.getAttribute("aria-label")).toMatch(/^banana \d+$/);
    }
  });

  it("commits the placed count when Done is pressed (target)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(7, 1)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 7);
    await user.click(screen.getByTestId("tenframe-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("a short count (target-1) commits the wrong value", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(5, 1)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 4);
    await user.click(screen.getByTestId("tenframe-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });

  it("an empty frame commits zero", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <TenFrame activity={makeActivity(3, 1)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 0 });
  });

  it("frames:2 exposes 20 cells (teen numbers)", () => {
    render(
      <TenFrame activity={makeActivity(13, 2)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    for (let i = 0; i < 20; i++) {
      expect(screen.getByTestId(`snap-cell-${i}`)).toBeInTheDocument();
    }
  });

  it("structural a11y: no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <TenFrame activity={makeActivity(5, 1)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // every cell carries text occupancy (never color-only)
    const cell0 = screen.getByTestId("snap-cell-0");
    expect(within(cell0).getByText(/empty/i)).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={makeActivity(4, 1)} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 4);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 });
  });
});
