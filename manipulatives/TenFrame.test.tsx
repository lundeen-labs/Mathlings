import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "./TenFrame";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { CONTENT } from "../content";
import { kindKey } from "../core/kind";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { tapEntity } from "../interaction/scene";
import { speakNumeral } from "../audio/numerals";

// A numeral picked on Firefly Count's picker is said aloud; the tests hear the call, not the voice.
vi.mock("../audio/numerals", () => ({ speakNumeral: vi.fn() }));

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

const wave1a = (extra: Partial<Extract<Activity, { type: "ten_frame_build" }>>): Activity =>
  ({ ...makeActivity(5, 1), id: "w", skills: ["s"], ...extra }) as Activity;

describe("Firefly Count (scatter): an ungraded organiser, then the numeral", () => {
  const scatter = wave1a({ variant: "scatter", target: 6, scatterSeed: 61 });
  const fireflies = () => screen.getAllByTestId("entity-node").filter((n) => n.getAttribute("aria-label")?.startsWith("firefly"));

  it("shows the jar's ten spaces, the scattered fireflies by letter, and the numerals 1 to 10", () => {
    render(<TenFrame activity={scatter} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-variant", "scatter");
    expect(screen.getByRole("group", { name: "A jar with ten spaces, and fireflies in the meadow to count" })).toBeInTheDocument();
    expect(fireflies().map((n) => n.getAttribute("aria-label"))).toEqual(["firefly A", "firefly B", "firefly C", "firefly D", "firefly E", "firefly F"]);
    expect(screen.getAllByRole("radio")).toHaveLength(10);
    expect(screen.getByRole("group", { name: "How many fireflies?" })).toBeInTheDocument();
  });

  it("commits the numeral chosen, not how many fireflies are in the jar", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={scatter} reducedMotion onAnswer={onAnswer} onUntouchedDone={vi.fn()} />);
    fireflies()[0].focus(); // one firefly into the jar: pick it up, Enter again taps it into the next space
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(screen.getAllByText(/^a space in the jar: filled, 1 of 1$/)).toHaveLength(1);
    await user.click(screen.getByRole("radio", { name: "6" }));
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 6 });
  });

  it("asks for a hint, without grading, when Done is pressed before a numeral is chosen", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const onUntouchedDone = vi.fn();
    render(<TenFrame activity={scatter} reducedMotion onAnswer={onAnswer} onUntouchedDone={onUntouchedDone} />);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onUntouchedDone).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("keeps Done off until a numeral is chosen when there is no hint to ask for (the warm-up)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={scatter} reducedMotion onAnswer={onAnswer} />);
    expect(screen.getByTestId("tenframe-done")).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "5" }));
    expect(screen.getByTestId("tenframe-done")).toBeEnabled();
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
  });

  it("draws dots at the pictorial tier, and the pictorial tier again when the sentence is asked for (it has none)", () => {
    const { unmount } = render(<TenFrame activity={scatter} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getByRole("group", { name: "How many dots?" })).toBeInTheDocument();
    unmount();
    render(<TenFrame activity={scatter} reducedMotion onAnswer={vi.fn()} cpaLevel="abstract" />);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
  });

  it("does not let the numeral change during the celebration", () => {
    render(<TenFrame activity={scatter} reducedMotion onAnswer={vi.fn()} celebrating />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    expect(screen.getByTestId("tenframe-done")).toBeDisabled();
  });

  it("Beaker says a numeral picked by pointer; an arrow key never speaks (a screen reader reads the choice)", async () => {
    const user = userEvent.setup();
    vi.mocked(speakNumeral).mockClear();
    render(<TenFrame activity={scatter} reducedMotion onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("number-choice-6")); // a tap on the 6 tile
    expect(speakNumeral).toHaveBeenCalledTimes(1);
    expect(speakNumeral).toHaveBeenCalledWith(6, "beaker"); // Firefly Count's guide
    await user.keyboard("{ArrowRight}{ArrowRight}"); // the radio group's arrows move the choice to 8
    expect(screen.getByRole("radio", { name: "8" })).toBeChecked();
    expect(speakNumeral).toHaveBeenCalledTimes(1); // and say nothing
    await user.click(screen.getByTestId("number-choice-3"));
    expect(speakNumeral).toHaveBeenLastCalledWith(3, "beaker");
  });
});

describe("One More Banana (fill_to): bananas the child may take out again", () => {
  const more = wave1a({ variant: "fill_to", prefill: 4, target: 5 });
  const less = wave1a({ variant: "fill_to", prefill: 4, target: 3 });

  it("starts with the basket's bananas already in, each one a piece the child can move", () => {
    render(<TenFrame activity={more} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getAllByText(/^cell \d+: filled, 1 of 1$/)).toHaveLength(4);
    const placed = screen.getAllByTestId("entity-node").filter((n) => (n.textContent ?? "").includes(", placed"));
    expect(placed).toHaveLength(4);
    expect(screen.queryAllByTestId("fixed-piece")).toHaveLength(0); // nothing locked
  });

  it("commits the whole basket: one added makes one more", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={more} reducedMotion onAnswer={onAnswer} onUntouchedDone={vi.fn()} />);
    const free = screen.getAllByTestId("entity-node").filter((n) => (n.textContent ?? "").includes(", free"));
    expect(free).toHaveLength(6);
    free[0].focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowUp}");
    await user.keyboard("{Enter}");
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
  });

  it("commits one less when a banana is taken out (keyboard: pick it up, Enter again sends it home)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={less} reducedMotion onAnswer={onAnswer} onUntouchedDone={vi.fn()} />);
    const placed = screen.getAllByTestId("entity-node").filter((n) => (n.textContent ?? "").includes(", placed"));
    placed[3].focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(screen.getAllByText(/^cell \d+: filled, 1 of 1$/)).toHaveLength(3);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
  });

  // Every item at both board tiers, one case each: the 74 renders in one test ran past Vitest's 5 s
  // limit on a loaded machine once all the Wave 1a packages were merged.
  const fillTo = CONTENT.filter((c): c is Extract<Activity, { type: "ten_frame_build" }> => kindKey(c) === "ten_frame_build:fill_to");
  it("has One More Banana items to check", () => {
    expect(fillTo.length).toBeGreaterThan(0);
  });
  it.each(fillTo.flatMap((item) => (["concrete", "pictorial"] as const).map((tier) => [item.id, tier, item] as const)))(
    "fits the whole tray in the board, so every banana taken out of the basket lands on the board: %s at %s",
    (_id, tier, item) => {
      // The stage fits a board to where its pieces start; the basket's bananas start in the cells and go
      // home to the tray's end, so the board's own bounds must take the tray in.
      const { container, unmount } = render(<TenFrame activity={item} reducedMotion onAnswer={vi.fn()} cpaLevel={tier} />);
      const viewBox = container.querySelector("svg[viewBox]")?.getAttribute("viewBox") ?? "";
      const [bx, by, bw, bh] = viewBox.split(" ").map(Number);
      unmount();
      const scene = buildTenFrameScene(item, tier);
      for (const e of [...scene.entities.values()].filter((p) => p.occupies !== null)) tapEntity(scene, e.id);
      for (const e of scene.entities.values()) {
        const half = Math.max(e.shape.type === "circle" ? e.shape.r : 0, 22); // a piece's 44 px hit box
        const where = `${item.id} ${tier} ${e.id}`;
        expect(e.pos.x - half, where).toBeGreaterThanOrEqual(bx);
        expect(e.pos.x + half, where).toBeLessThanOrEqual(bx + bw);
        expect(e.pos.y - half, where).toBeGreaterThanOrEqual(by);
        expect(e.pos.y + half, where).toBeLessThanOrEqual(by + bh);
      }
    },
  );

  it("reads the board as untouched until the child moves something, so Done asks for a hint instead", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const onUntouchedDone = vi.fn();
    render(<TenFrame activity={more} reducedMotion onAnswer={onAnswer} onUntouchedDone={onUntouchedDone} />);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onUntouchedDone).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("writes the sentence at the abstract tier: start, and one more or one less", () => {
    const { unmount } = render(<TenFrame activity={more} reducedMotion onAnswer={vi.fn()} cpaLevel="abstract" />);
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("4 plus 1 equals what number?");
    unmount();
    render(<TenFrame activity={less} reducedMotion onAnswer={vi.fn()} cpaLevel="abstract" />);
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("4 minus 1 equals what number?");
  });
});

describe("Hop On the Log (join): frogs already on the log, locked, counted in the total", () => {
  const join = wave1a({ variant: "join", prefill: 4, target: 7 });

  it("draws the frogs already there as fixed pieces and the pond's frogs as movable ones", () => {
    render(<TenFrame activity={join} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByRole("group", { name: "A log with ten spaces, some frogs already on it, and frogs in the pond to add" })).toBeInTheDocument();
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(4);
    const frogs = screen.getAllByTestId("entity-node");
    expect(frogs).toHaveLength(6);
    for (const f of frogs) expect(f.getAttribute("aria-label")).toMatch(/^little frog \d+$/);
  });

  it("commits every frog on the log, the ones already there included", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={join} reducedMotion onAnswer={onAnswer} onUntouchedDone={vi.fn()} />);
    const frogs = screen.getAllByTestId("entity-node");
    for (let i = 0; i < 3; i++) {
      frogs[i].focus();
      await user.keyboard("{Enter}");
      await user.keyboard("{ArrowUp}");
      await user.keyboard("{Enter}");
    }
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("writes the sentence at the abstract tier: the frogs there plus the ones that hop on", () => {
    render(<TenFrame activity={join} reducedMotion onAnswer={vi.fn()} cpaLevel="abstract" />);
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("4 plus 3 equals what number?");
  });
});
