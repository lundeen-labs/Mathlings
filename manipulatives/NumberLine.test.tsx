import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberLine from "./NumberLine";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { CONTENT } from "../content"; // the shipped items of the counting kinds

function makeActivity(start: number, target: number, step?: number): Activity {
  return {
    id: "nl",
    type: "number_line_jump",
    start,
    target,
    ...(step !== undefined ? { step } : {}),
    skills: ["number_sense.count_on"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** The single draggable marker button in the DOM mirror. */
function markerNode(): HTMLElement {
  const marker = screen
    .getAllByTestId("entity-node")
    .find((n) => /^(Beaker the monkey|Rhythm the frog)$/.test(n.getAttribute("aria-label") ?? ""));
  if (marker === undefined) throw new Error("marker entity node not found");
  return marker;
}

/**
 * Drive the DomBackend keyboard-drag path to hop the marker `n` ticks toward `dir`.
 *
 * The DomBackend keyboard API (read from `interaction/backends/DomBackend.tsx`):
 *   - focus the marker `<button data-testid="entity-node">`
 *   - Enter         → pick up (aria-pressed=true)
 *   - ArrowRight    → aim at the NEAREST accepting+empty snap to the right (the next tick)
 *   - Enter         → drop into the aimed snap → onMoveToSnap → marker moves one tick right
 *
 * Each drop fills the next tick and vacates the previous, so repeating the hop
 * `n` times walks the marker `n` integer ticks in `dir` along the axis.
 */
async function hop(
  user: ReturnType<typeof userEvent.setup>,
  n: number,
  dir: "{ArrowRight}" | "{ArrowLeft}" = "{ArrowRight}",
): Promise<void> {
  for (let i = 0; i < n; i++) {
    const marker = markerNode();
    marker.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard(dir); // aim at the adjacent tick
    await user.keyboard("{Enter}"); // drop
  }
}

describe("NumberLine (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror with a tick snap per integer and one marker", () => {
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // max = max(10, 7) = 10 → ticks 0..10
    for (let n = 0; n <= 10; n++) {
      expect(screen.getByTestId(`snap-tick-${n}`)).toBeInTheDocument();
    }
    // Counting on in Banana Grove: Beaker swings along the vine.
    expect(markerNode().getAttribute("aria-label")).toBe("Beaker the monkey");
  });

  it("is Leap Frog at Lily Pond: Rhythm on the lily pads", () => {
    const leap: Activity = { ...makeActivity(7, 13, 6), skills: ["fluency.add_within_20"] };
    render(<NumberLine activity={leap} reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(markerNode().getAttribute("aria-label")).toBe("Rhythm the frog");
    expect(document.querySelector('[data-board="pond"]')).not.toBeNull();
  });

  it("is Five Little Monkeys counting back: the bed holds the start, and the ones that fell sit beside it", async () => {
    const user = userEvent.setup();
    render(<NumberLine activity={makeActivity(5, 3, -2)} reducedMotion onAnswer={vi.fn()} testHarness />);
    const bed = () => document.querySelector('[data-board="bed"]');
    expect(bed()?.getAttribute("data-on-bed")).toBe("5");
    expect(bed()?.getAttribute("data-fell")).toBe("0");
    markerNode().focus();
    await user.keyboard("{Enter}{ArrowLeft}{Enter}");
    expect(bed()?.getAttribute("data-on-bed")).toBe("4");
    expect(bed()?.getAttribute("data-fell")).toBe("1");
  });

  it("an untouched line commits the start tick", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(3, 7)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 3 });
  });

  it("hopping the marker to the target commits { position, target }", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 7); // 0 → 7
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 7 });
  });

  it("counting on from a non-zero start lands on the target", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(2, 6)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 4); // 2 → 6
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 6 });
  });

  it("stopping one tick short commits the wrong value", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(0, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 4); // 0 → 4, target is 5
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 4 });
  });

  it("hopping left then back resolves to the marker's current tick", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <NumberLine activity={makeActivity(5, 5)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await hop(user, 2, "{ArrowLeft}"); // 5 → 3
    await hop(user, 1); // 3 → 4
    await user.click(screen.getByTestId("numberline-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 4 });
  });

  it("structural a11y: no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <NumberLine activity={makeActivity(0, 7)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberLine activity={makeActivity(0, 3)} reducedMotion onAnswer={onAnswer} testHarness />);
    await hop(user, 3);
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 3 });
  });
});

/** A shipped item of one of Banana Grove's counting kinds, by id. */
function shipped(id: string): Activity {
  const a = CONTENT.find((x) => x.id === id); // the real item
  if (a === undefined) throw new Error(`no item ${id}`); // an unknown item id fails the test loudly
  return { ...a, cpa: "concrete" }; // drawn at the story tier
}

describe("NumberLine: Banana Grove's counting kinds (keyboard and screen-reader path)", () => { // counting-kind tests through the keyboard path
  // Start Here counts on to the target
  it("Start Here: stepping stones 0 to 20; counting on from the start lands on the target", async () => {
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: Answer) => void>(); // captures the committed answer
    // draw the Start Here item
    render(<NumberLine activity={shipped("number_line_jump:count_on_from-7-10")} reducedMotion onAnswer={onAnswer} testHarness />);
    expect(document.querySelector('[data-board="stones"]')).not.toBeNull(); // the stream
    expect(document.querySelectorAll('[data-slot-art="stepstone"]')).toHaveLength(21); // a stone per number, 0 to 20
    expect(screen.getByTestId("snap-tick-20")).toBeInTheDocument(); // the line reaches 20
    // the mirror's screen-reader description
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", "Stepping stones numbered 0 to 20 across a stream, and Beaker the monkey to move");
    expect(screen.getByTestId("snap-tick-7")).toHaveAttribute("aria-label", "tick 7: filled, 1 of 1"); // Beaker starts on 7
    await hop(user, 3); // 7 → 10
    await user.click(screen.getByTestId("numberline-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 10 }); // the answer is the landing tick
  });

  // Vine Climb by Tens: knots only, one arrow is one ten
  it("Vine Climb by Tens: eleven knots, no ticks between them, and one arrow is one ten", async () => {
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: Answer) => void>(); // captures the committed answer
    // draw the Vine Climb item
    render(<NumberLine activity={shipped("number_line_jump:decades-30-50")} reducedMotion onAnswer={onAnswer} testHarness />);
    for (let n = 0; n <= 100; n += 10) expect(screen.getByTestId(`snap-tick-${n}`)).toBeInTheDocument(); // a knot every ten
    expect(screen.queryByTestId("snap-tick-35")).toBeNull(); // nothing between the knots
    expect(screen.queryByTestId("snap-tick-1")).toBeNull(); // no unit tick at 1 either
    // the mirror's screen-reader description
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", "A vine with knots numbered 0 to 100 by 10s, and Beaker the monkey to move");
    await hop(user, 1); // 30 → 40
    expect(screen.getByTestId("snap-tick-40")).toHaveAttribute("aria-label", "tick 40: filled, 1 of 1"); // one hop is one ten
    await hop(user, 1); // 40 → 50
    await user.click(screen.getByTestId("numberline-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 50 }); // the answer is the landing tick
  });

  it("Vine Climb by Tens pictorial: one hop arc per ten", async () => { // pictorial Vine Climb shows one arc per ten
    const user = userEvent.setup(); // keyboard input
    // draw the Vine Climb item at the ink tier
    render(<NumberLine activity={{ ...shipped("number_line_jump:decades-30-50"), cpa: "pictorial" }} reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(screen.queryAllByTestId("hop-arc")).toHaveLength(0); // no hops yet
    const pin = screen.getAllByTestId("entity-node").find((n) => n.getAttribute("aria-label") === "marker")!; // the plain marker
    for (let i = 0; i < 2; i++) { // two keyboard hops
      pin.focus(); // the marker has focus
      await user.keyboard("{Enter}{ArrowRight}{Enter}"); // pick up, aim one knot on, drop
    }
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(2); // two tens, two arcs
    expect(screen.getByTestId("snap-tick-50")).toHaveAttribute("aria-label", "tick 50: filled, 1 of 1"); // landed on 50
  });

  // Coconut Countdown: one coconut drops per stone back
  it("Coconut Countdown: the palm holds the start, and one coconut drops for each stone back", async () => {
    const user = userEvent.setup(); // keyboard input
    const onAnswer = vi.fn<(a: Answer) => void>(); // captures the committed answer
    // draw the Countdown item with calm mode
    render(<NumberLine activity={shipped("number_line_jump:count_back-15-12")} reducedMotion calmMode onAnswer={onAnswer} testHarness />);
    /** Returns the palm board element, or null when it is not drawn.\nInputs: none. Changes nothing. */
    const palm = () => document.querySelector('[data-board="palm"]'); // the palm board
    expect(palm()?.getAttribute("data-up")).toBe("15"); // fifteen coconuts up
    expect(palm()?.getAttribute("data-fell")).toBe("0"); // none dropped yet
    expect(palm()?.querySelector(".palm-sway")).toBeNull(); // calm mode and reduced motion hold the fronds still
    await hop(user, 3, "{ArrowLeft}"); // 15 → 12
    expect(palm()?.getAttribute("data-up")).toBe("12"); // twelve still up
    expect(palm()?.getAttribute("data-fell")).toBe("3"); // three dropped
    expect(screen.getByTestId("dom-mirror").getAttribute("aria-label")).toMatch(/^A palm with 12 coconuts still up, 3 dropped\./); // said in words too
    await user.click(screen.getByTestId("numberline-done")); // press Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 12 }); // the answer is the landing tick
  });

  it("the palm's fronds sway only when motion is allowed", () => { // the fronds sway only when motion is allowed
    // draw the item with motion allowed
    render(<NumberLine activity={shipped("number_line_jump:count_back-12-10")} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(document.querySelector('[data-board="palm"] .palm-sway')).not.toBeNull(); // swaying
  });
});
