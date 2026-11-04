import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BaseTenBlocks from "./BaseTenBlocks";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(value: number): Activity {
  return {
    id: "bt",
    type: "base_ten_compose",
    value,
    skills: ["place_value.compose"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** Draggable entity buttons in the DOM mirror filtered by aria-label prefix. */
function nodesLabelled(prefix: string): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => (n.getAttribute("aria-label") ?? "").startsWith(prefix));
}

/** Source pieces still in the tray (occupancy text "free", not yet placed in a zone). */
function freeNodes(prefix: string): HTMLElement[] {
  return nodesLabelled(prefix).filter((n) => /,\s*free/.test(n.textContent ?? ""));
}

/**
 * Drive the DomBackend keyboard-drag path. The tray sits BELOW the two drop zones,
 * so "up" reaches the zones; `accepts` on each zone (tens←rod, ones←unit) routes a
 * piece to the correct zone automatically, so a single ArrowUp aims correctly.
 *
 *   focus piece → Enter (pick up) → ArrowUp (aim at the accepting zone) → Enter (drop)
 */
async function drag(
  user: ReturnType<typeof userEvent.setup>,
  node: HTMLElement,
): Promise<void> {
  node.focus();
  await user.keyboard("{Enter}");
  await user.keyboard("{ArrowUp}");
  await user.keyboard("{Enter}");
}

async function placeRods(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  // Re-query each iteration and take the first STILL-FREE rod (a placed piece keeps
  // its "ten rod" label, so we must skip already-placed ones).
  for (let i = 0; i < n; i++) await drag(user, freeNodes("bamboo stick of ten")[0]);
}

async function placeUnits(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  // Re-query each iteration: a group-of-ten collapse deletes unit nodes mid-loop,
  // and a placed unit keeps its "one cube" label — so always grab the first FREE one.
  for (let i = 0; i < n; i++) await drag(user, freeNodes("nut")[0]);
}

describe("BaseTenBlocks (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror with a tens zone, a ones zone, and a tray", () => {
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    expect(screen.getByTestId("snap-tens-zone")).toBeInTheDocument();
    expect(screen.getByTestId("snap-ones-zone")).toBeInTheDocument();
    expect(nodesLabelled("bamboo stick of ten").length).toBe(9);
    expect(nodesLabelled("nut").length).toBe(10);
  });

  it("commits the composed value when Done is pressed (3 tens + 4 ones = 34)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeRods(user, 3);
    await placeUnits(user, 4);
    await user.click(screen.getByTestId("baseten-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 3, ones: 4 });
  });

  it("a wrong composition commits a value that does not equal the target", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeRods(user, 2);
    await placeUnits(user, 5); // 25, not 34
    await user.click(screen.getByTestId("baseten-done"));

    const arg = onAnswer.mock.calls[0][0];
    expect(arg).toEqual({ kind: "compose", tens: 2, ones: 5 });
    expect(arg.kind === "compose" ? arg.tens * 10 + arg.ones : -1).not.toBe(34);
  });

  it("an empty build commits {tens:0, ones:0}", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(20)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 0, ones: 0 });
  });

  it("dropping 10 units triggers a group-of-ten collapse: a rod appears and units vanish", async () => {
    const user = userEvent.setup();
    render(
      <BaseTenBlocks activity={makeActivity(10)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );

    // Before: 10 unit cubes in the tray.
    expect(nodesLabelled("nut").length).toBe(10);

    await placeUnits(user, 10);

    // After the collapse: the 10 unit cubes are consumed, and the carried rod now
    // occupies the tens zone (collapseGroupOfTen output, relocated to tens).
    expect(nodesLabelled("nut").length).toBe(0);
    const tensZone = screen.getByTestId("snap-tens-zone");
    expect(tensZone.getAttribute("aria-label")).toMatch(/filled/i);
  });

  it("a group-of-ten collapse keeps the committed value correct (10 ones → 1 ten = 10)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(10)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeUnits(user, 10);
    await user.click(screen.getByTestId("baseten-done"));

    // Value conserved across the carry: 1 ten, 0 ones === 10.
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 0 });
  });

  it("structural a11y: no Pixi canvas in the harness; mirror is present", () => {
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BaseTenBlocks activity={makeActivity(23)} reducedMotion onAnswer={onAnswer} testHarness />);
    await placeRods(user, 2);
    await placeUnits(user, 3);
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 2, ones: 3 });
  });
});

describe("Bamboo Bundler (loose bamboo sticks that tie into bundles)", () => {
  function bundle(value: number, units: number): Activity {
    return {
      id: `base_ten_compose:bundle-${value}`,
      type: "base_ten_compose",
      variant: "bundle",
      value,
      supply: { rods: 0, units },
      skills: ["place_value.teen"],
      cpa: "concrete",
      promptAudio: "a",
    };
  }

  it("offers only loose bamboo sticks, no bundles, and says how they tie", () => {
    render(<BaseTenBlocks activity={bundle(13, 18)} reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(nodesLabelled("bamboo stick of ten")).toHaveLength(0);
    expect(nodesLabelled("bamboo stick ")).toHaveLength(18); // "bamboo stick 1".."bamboo stick 18"
    expect(screen.getByTestId("dom-mirror")).toHaveAccessibleName(/loose bamboo sticks; ten sticks in the ones zone tie into a bundle of ten/);
  });

  it("ties the tenth stick's ten into a bundle in the Tens zone and commits 1 ten and 3 ones", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BaseTenBlocks activity={bundle(13, 18)} reducedMotion onAnswer={onAnswer} testHarness />);
    for (let i = 0; i < 10; i++) await drag(user, freeNodes("bamboo stick ")[0]);
    expect(nodesLabelled("bamboo stick of ten (ten bamboo sticks joined)")).toHaveLength(1);
    expect(screen.getByTestId("snap-tens-zone").getAttribute("aria-label")).toMatch(/filled|1/i);
    for (let i = 0; i < 3; i++) await drag(user, freeNodes("bamboo stick ")[0]);
    expect(freeNodes("bamboo stick ")).toHaveLength(5); // 18 sticks: 10 tied, 3 loose, 5 still in the tray
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 3 });
  });

  it("keeps keyboard focus on the board when the tenth stick ties into a bundle: on the new bundle, never the page", async () => {
    const user = userEvent.setup();
    render(<BaseTenBlocks activity={bundle(12, 15)} reducedMotion onAnswer={vi.fn()} testHarness />);
    for (let i = 0; i < 9; i++) await drag(user, freeNodes("bamboo stick ")[0]);
    expect(document.activeElement).not.toBe(document.body);
    await drag(user, freeNodes("bamboo stick ")[0]); // the tenth: the ten sticks leave, a bundle comes
    const bundleNode = nodesLabelled("bamboo stick of ten (ten bamboo sticks joined)")[0];
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(bundleNode);
  });

  it("ties squares into a stick of ten at the pictorial tier, the same answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BaseTenBlocks activity={bundle(10, 15)} cpaLevel="pictorial" reducedMotion onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("base-ten")).toHaveAttribute("data-tier", "pictorial");
    for (let i = 0; i < 10; i++) await drag(user, freeNodes("square")[0]);
    expect(nodesLabelled("stick of ten")).toHaveLength(1);
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 0 });
  });

  it("is answered on the pad at the abstract tier", () => {
    render(<BaseTenBlocks activity={bundle(23, 28)} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("base-ten")).toHaveAttribute("data-tier", "abstract");
    expect(screen.queryByTestId("dom-mirror")).not.toBeInTheDocument();
  });
});
