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

/** A shipped-shape item of one of the curriculum's ten-frame kinds (the fields the generators set). */
function kindItem(variant: "scatter" | "fill_to" | "join" | "separate", start: number | undefined, target: number): Activity {
  return { // the item with the fields the generators set
    id: `tf-${variant}`, // a test id
    type: "ten_frame_build", // the ten-frame
    variant, // which kind
    ...(variant === "scatter" ? { layout: "scatter" as const } : {}), // fireflies start scattered
    ...(start !== undefined ? { start } : {}), // pieces already on the frame
    ...(variant === "join" ? { startLocked: true } : {}), // Hop On's frogs stay put
    target, // the count at the end
    frames: 1, // one frame
    skills: ["number_sense.cardinality"], // any skill
    cpa: "concrete", // story pieces
    promptAudio: "a", // unused here
  };
}

/** The piece buttons whose names start with `noun` ("frog 3"), in Tab order. */
function piecesNamed(noun: string): HTMLElement[] {
  return screen.getAllByTestId("entity-node").filter((n) => n.getAttribute("aria-label")?.startsWith(`${noun} `)); // that skin's buttons
}

// keyboard and screen-reader behaviour of each ten-frame kind
describe("TenFrame: the curriculum's ten-frame kinds, keyboard and screen-reader path", () => {
  // a frog sent off the log leaves the log one less
  it("Hop Off the Log: Enter, Enter on a frog sends it into the pond and the log counts one less", async () => {
    const user = userEvent.setup(); // a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    render(<TenFrame activity={kindItem("separate", 7, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />); // show the board
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "log"); // Zen's log board
    const frogs = piecesNamed("frog"); // the seven frogs, all buttons
    expect(frogs).toHaveLength(7); // seven frogs
    for (const f of [frogs[6], frogs[5]]) { // move the last two frogs
      f.focus(); // Tab to the frog
      await user.keyboard("{Enter}"); // pick it up
      await user.keyboard("{Enter}"); // put it down with no aim: it hops off
    }
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("frog 6 in the pond"); // said where it went
    expect(within(screen.getByTestId("snap-cell-6")).getByText(/empty/i)).toBeInTheDocument(); // its spot is empty
    expect(within(screen.getByTestId("snap-cell-4")).getByText(/filled/i)).toBeInTheDocument(); // the others stay
    await user.click(screen.getByTestId("tenframe-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 }); // 7 take away 2
  });

  // frogs already on the log are not buttons and the new ones add on
  it("Hop On the Log: the frogs already there are not buttons; three more hop on and the log counts all", async () => {
    const user = userEvent.setup(); // a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    render(<TenFrame activity={kindItem("join", 4, 7)} reducedMotion={false} onAnswer={onAnswer} testHarness />); // show the board
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(4); // the four that stay are drawn, not focusable
    expect(piecesNamed("frog")).toHaveLength(6); // six wait on the bank
    for (const f of piecesNamed("frog").slice(0, 3)) { // move the first three waiting frogs
      f.focus(); // Tab to a waiting frog
      await user.keyboard("{Enter}"); // pick it up
      await user.keyboard("{Enter}"); // drop: the first open spot on the log
    }
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("frog 3 placed in cell 7"); // the seventh spot
    await user.click(screen.getByTestId("tenframe-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 }); // 4 and 3 more
  });

  // each firefly is a big enough button and all go into the jar
  it("Firefly Count: exactly the fireflies to count, each a button of at least 56 px, into the jar", async () => {
    const user = userEvent.setup(); // a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    render(<TenFrame activity={kindItem("scatter", undefined, 5)} reducedMotion onAnswer={onAnswer} testHarness />); // show the board
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "jar"); // the jar board
    const flies = piecesNamed("firefly"); // the fireflies
    expect(flies).toHaveLength(5); // the set, no tray
    for (const f of flies) expect(Number.parseFloat(f.style.width)).toBeGreaterThanOrEqual(56); // a press each
    for (const f of flies) { // move every firefly
      f.focus(); // Tab to the firefly
      await user.keyboard("{Enter}"); // pick it up
      await user.keyboard("{Enter}"); // into the next space of the jar
    }
    await user.click(screen.getByTestId("tenframe-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 }); // all five counted
  });

  // a banana taken out returns to the tray and the basket counts one less
  it("One More Banana: a banana taken out goes back to the tray and the basket counts one less", async () => {
    const user = userEvent.setup(); // a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    render(<TenFrame activity={kindItem("fill_to", 4, 3)} reducedMotion={false} onAnswer={onAnswer} testHarness />); // show the board
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "basket"); // Beaker's basket
    const inBasket = piecesNamed("banana").filter((b) => b.textContent?.includes("placed")); // the four in the basket
    expect(inBasket).toHaveLength(4); // four bananas in the basket
    inBasket[3].focus(); // the last one in
    await user.keyboard("{Enter}"); // pick it up
    await user.keyboard("{Enter}"); // put it down with no aim: back to the tray
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("banana 4 back in the tray"); // said where it went
    await user.click(screen.getByTestId("tenframe-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 }); // one less than 4
  });

  // the pictorial tier plays the same moves with dots
  it("the pictorial tier draws the same moves as dots", async () => {
    const user = userEvent.setup(); // a simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the committed answer
    render(<TenFrame activity={kindItem("separate", 5, 4)} cpaLevel="pictorial" reducedMotion={false} onAnswer={onAnswer} testHarness />); // show the board
    const dots = piecesNamed("dot"); // the frogs drawn as dots
    expect(dots).toHaveLength(5); // five dots
    dots[4].focus(); // the last dot in
    await user.keyboard("{Enter}{Enter}"); // take it out
    await user.click(screen.getByTestId("tenframe-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 4 }); // 5 take away 1
  });
});
