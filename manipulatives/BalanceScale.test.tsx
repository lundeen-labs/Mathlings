import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BalanceScale from "./BalanceScale";
import type { Activity, Expr } from "../core/types";
import type { Answer } from "../player/kernel";
import type { SceneEvent } from "../interaction/scene";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import { createLever, MAX_TILT, panOffset } from "../game/physics/lever";
import { BEAM_HALF, PIVOT_X, PIVOT_Y } from "./balanceLayout";

function makeActivity(left: Expr, right: Expr, missing: "left" | "right"): Activity {
  return {
    id: "bal",
    type: "balance_equation",
    left,
    right,
    missing,
    skills: ["equality.balance"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

// left = 3 + 4 (= 7), right = 7, missing = "right" -> child builds 7 weights.
const ACTIVITY = makeActivity({ left: 3, op: "+", right: 4 }, 7, "right");

/** Draggable stone buttons in the DOM mirror, in tab order. */
function weightNodes(): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => n.getAttribute("aria-label")?.startsWith("stone"));
}

/**
 * Drive the DomBackend keyboard-drag path to place `n` weights on the pan.
 *
 * The DomBackend keyboard API:
 *   - focus a weight `<button data-testid="entity-node">`
 *   - Enter         → pick up (aria-pressed=true)
 *   - ArrowUp       → aim at the pan (the tray sits below the scene, the pan above)
 *   - Enter         → drop onto the pan → onMoveToSnap → pan occupied
 *
 * The pan is a high-capacity snap (not 1), so every dropped weight stacks on it;
 * placing `n` distinct weights yields a pan count of `n`.
 */
async function place(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  const weights = weightNodes();
  for (let i = 0; i < n; i++) {
    const w = weights[i];
    w.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard("{ArrowUp}"); // aim at the pan above
    await user.keyboard("{Enter}"); // drop
  }
}

describe("BalanceScale (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror, the known side label, and a tray of weights", () => {
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    // known (shown) side carries the expression label
    expect(screen.getByTestId("balance-known")).toHaveTextContent("3 + 4");
    // one pan snap region
    expect(screen.getByTestId(`snap-missing-pan`)).toBeInTheDocument();
    // a tray of draggable weights
    const weights = weightNodes();
    expect(weights.length).toBeGreaterThanOrEqual(7);
    for (const w of weights) {
      expect(w.getAttribute("aria-label")).toMatch(/^stone \d+$/);
    }
  });

  it("commits the placed weight count when Done is pressed (the key)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 7);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");

    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
  });

  it("a short count commits the wrong value and reads 'needs more'", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await place(user, 5);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");

    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
  });

  it("an overshoot reads 'too many'", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    await place(user, 9);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("too many");
  });

  it("an empty pan commits zero and reads 'needs more'", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 0 });
  });

  it("balance STATE is conveyed by text, not color alone (aria-live region)", async () => {
    const user = userEvent.setup();
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    const state = screen.getByTestId("balance-state");
    // text content present and announced politely (not color-only)
    expect(state).toHaveAttribute("aria-live", "polite");
    expect(state.textContent?.trim().length ?? 0).toBeGreaterThan(0);
    await place(user, 7);
    expect(state).toHaveTextContent("balanced");
  });

  it("structural a11y: no interactive Pixi canvas in the test harness; mirror is present", () => {
    render(
      <BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion is honored (no unguarded motion) and does not change the answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    // reducedMotion path must produce the identical committed answer; the beam
    // tilt animation is gated by tween.tilt() under reducedMotion (set-and-done),
    // so no rAF-driven motion runs — the legacy bug (tilt ignored reducedMotion).
    render(<BalanceScale activity={ACTIVITY} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 7);
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");
  });

  it("narrows only balance_equation activities (throws otherwise)", () => {
    const wrong = {
      id: "x",
      type: "ten_frame_build",
      target: 5,
      frames: 1,
      skills: [],
      cpa: "concrete",
      promptAudio: "a",
    } as unknown as Activity;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<BalanceScale activity={wrong} reducedMotion={false} onAnswer={vi.fn()} testHarness />),
    ).toThrow(/ten_frame_build/);
    spy.mockRestore();
  });

  it("keeps the legacy board's words: no caption over the missing pan", () => {
    render(<BalanceScale activity={ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.queryByTestId("balance-missing")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute(
      "aria-label",
      "Log seesaw: 3 + 4 on the left side, an empty pan on the right side, and river stones to put on it",
    );
  });
});

const operandItem = (left: Expr, right: Expr, missing: "left" | "right", unknown: "left" | "right", variant: "turnaround" | "any_slot", cpa: Activity["cpa"] = "concrete"): Activity => ({
  id: "probe",
  type: "balance_equation",
  variant,
  left,
  right,
  missing,
  unknown,
  skills: ["equality.relation"],
  cpa,
  promptAudio: "a",
});

describe("BalanceScale with the box on an operand", () => {
  // 3 + 5 = 5 + ? : five stones are already on the right pan; three more balance it.
  const SWAP = operandItem({ left: 3, op: "+", right: 5 }, { left: 5, op: "+", right: 3 }, "right", "right", "turnaround");

  it("writes the missing side over its pan, and says what is on each side", () => {
    render(<BalanceScale activity={SWAP} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("balance-missing")).toHaveTextContent("5 + ?");
    expect(screen.getByTestId("balance-missing-label")).toHaveTextContent("5 + ?");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute(
      "aria-label",
      "Log seesaw: 3 + 5 on the left side, 5 + ? on the right side, whose pan holds 5 river stones, and more river stones to put on it. The seesaw rests on blocks until you press Done",
    );
    expect(screen.getByTestId("snap-missing-pan")).toHaveAttribute("aria-label", "balance pan: filled, 5 of 20");
    expect(screen.queryByTestId("take-basket")).not.toBeInTheDocument(); // only a take-away pan has one
    // the given stones are pictures on the pan, not stones to move
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(5);
    // the child decides: no read-out until Done, and the beam propped on blocks at the tilt of its
    // starting stones (8 against 5), never level while the sides differ (fix-verify, 2026-11-05)
    expect(screen.getByTestId("balance-state")).toHaveTextContent("");
    expect(screen.getByTestId("balance-state")).toHaveAttribute("data-shown", "false");
    expect(screen.getByTestId("balance-beam")).toHaveAttribute("data-angle", "-15");
    expect(screen.getByTestId("balance-block-left")).toBeInTheDocument();
    expect(screen.getByTestId("balance-block-right")).toBeInTheDocument();
  });

  it("keeps the beam on its blocks as stones go on, and lets it go on Done", async () => {
    const user = userEvent.setup();
    render(<BalanceScale activity={SWAP} reducedMotion onAnswer={vi.fn()} testHarness />);
    await place(user, 3); // 8 against 8 now, but nothing weighs yet
    expect(screen.getByTestId("balance-beam")).toHaveAttribute("data-angle", "-15");
    expect(screen.getByTestId("balance-blocks")).toBeInTheDocument();
    await user.click(screen.getByTestId("balance-done"));
    expect(screen.queryByTestId("balance-blocks")).not.toBeInTheDocument();
    expect(screen.getByTestId("balance-beam")).toHaveAttribute("data-angle", "0"); // weighed: the sides are equal
  });

  it("balances at the box's number and commits only the stones added", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BalanceScale activity={SWAP} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    await place(user, 3);
    expect(screen.getByTestId("balance-state")).toHaveTextContent(""); // balanced, and nothing says so before Done
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced"); // weighed on Done
  });

  it("weighs on Done: a wrong Done shows the tilt and the words, and a stone moved after it holds the beam again", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BalanceScale activity={SWAP} reducedMotion onAnswer={onAnswer} testHarness />);
    await place(user, 1);
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 1 });
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
    expect(screen.getByTestId("balance-beam")).not.toHaveAttribute("data-angle", "0"); // 3 + 5 against 5 + 1: it tips
    const free = weightNodes()[1]; // stone 1 is on the pan; stone 2 is still in the tray
    free.focus();
    await user.keyboard("{Enter}{ArrowUp}{Enter}"); // a second stone on the pan
    expect(screen.getByTestId("snap-missing-pan")).toHaveAttribute("aria-label", "balance pan: filled, 7 of 20"); // the five given and two added
    expect(screen.getByTestId("balance-state")).toHaveTextContent("");
    expect(screen.getByTestId("balance-beam")).toHaveAttribute("data-angle", "-10"); // propped where the last Done left it
    expect(screen.getByTestId("balance-blocks")).toBeInTheDocument();
    // Taking that stone off again brings the pan back to the count Done weighed: still held, nothing said
    // (fix-verify, 2026-11-05: it used to show and announce the old verdict without a Done).
    const back = weightNodes().find((n) => n.textContent?.includes("placed"))!;
    back.focus();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByTestId("snap-missing-pan")).toHaveAttribute("aria-label", "balance pan: filled, 6 of 20");
    expect(screen.getByTestId("balance-state")).toHaveTextContent("");
    expect(screen.getByTestId("balance-state")).toHaveAttribute("data-shown", "false");
  });

  it("keeps the beam on its blocks while the guide demonstrates: its ghost moves no stone", async () => {
    const user = userEvent.setup();
    render(<BalanceScale activity={SWAP} reducedMotion onAnswer={vi.fn()} demonstrating testHarness />);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("");
    await place(user, 3); // a child who plays during the demonstration sees no live verdict
    expect(screen.getByTestId("balance-state")).toHaveTextContent("");
    expect(screen.getByTestId("balance-beam")).toHaveAttribute("data-angle", "-15");
  });

  it("keeps the read-out as wide as its widest words, so Done stays put", () => {
    render(<BalanceScale activity={SWAP} reducedMotion onAnswer={vi.fn()} testHarness />);
    const sizer = screen.getByTestId("balance-state-sizer");
    expect(sizer).toHaveTextContent("needs more");
    expect(sizer).toHaveAttribute("aria-hidden", "true");
    expect(sizer.className).toContain("invisible");
    // the read-out shares the sizer's grid cell and is not shrunk to its own words
    expect(screen.getByTestId("balance-state").className).not.toContain("w-fit");
    expect(screen.getByTestId("balance-state").parentElement).toBe(sizer.parentElement);
  });

  it("takes stones off a take-away pan, reading too many until it balances", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    // 6 − ? = 4: six stones on the left pan; take two off.
    const take = operandItem({ left: 6, op: "-", right: 2 }, 4, "left", "right", "any_slot", "pictorial");
    render(<BalanceScale activity={take} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("balance-missing")).toHaveTextContent("6 − ?");
    expect(screen.getByTestId("balance-state")).toHaveTextContent(""); // not "too many": the child decides
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringContaining("whose pan holds 6 dots to take off into the basket"));
    expect(screen.getByTestId("take-basket")).toBeInTheDocument(); // drawn where the stones taken off go
    for (let i = 0; i < 2; i++) {
      const stone = screen.getAllByTestId("entity-node").filter((n) => n.textContent?.includes("placed"))[0];
      stone.focus();
      await user.keyboard("{Enter}{Enter}"); // pick it up, then put it back in the tray (no aim: a tap)
    }
    await user.click(screen.getByTestId("balance-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 2 });
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");
  });

  it("counts one starting stone in the singular", () => {
    // 2 = ? + 1 : one stone (or dot) already on the right pan.
    const one = (cpa: "concrete" | "pictorial") => operandItem(2, { left: 1, op: "+", right: 1 }, "right", "left", "any_slot", cpa);
    const drawn = render(<BalanceScale activity={one("pictorial")} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute(
      "aria-label",
      "Balance drawing: 2 on the left side, ? + 1 on the right side, whose pan holds 1 dot, and more dots to put on it. The seesaw rests on blocks until you press Done",
    );
    drawn.unmount();
    const stones = render(<BalanceScale activity={one("concrete")} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringContaining("whose pan holds 1 river stone, and more river stones"));
    stones.unmount();
    // 3 − ? = 2 on the stones: still plural for more than one.
    const take = operandItem({ left: 3, op: "-", right: 1 }, 2, "left", "right", "any_slot", "concrete");
    render(<BalanceScale activity={take} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("aria-label", expect.stringContaining("whose pan holds 3 river stones to take off"));
  });

  it("hangs the missing side's label with its pan, above the pan's zone, and fits it on the board at the end stop", () => {
    for (const tier of ["concrete", "pictorial"] as const) {
      // 3 + ? = 8: the left pan holds 3 against 8, so it starts risen to the end stop
      const item = operandItem({ left: 3, op: "+", right: 5 }, 8, "left", "right", "any_slot", tier);
      const { container, unmount } = render(<BalanceScale activity={item} reducedMotion onAnswer={vi.fn()} testHarness />);
      const label = screen.getByTestId("balance-missing-label");
      expect(label.closest("[data-lever-part]"), tier).toHaveAttribute("data-lever-part", "pan-left");
      const zone = buildBalanceScene(item, tier).snaps.find((s) => s.id === PAN_SNAP_ID)!;
      expect(Number(label.getAttribute("y")), tier).toBeLessThan(zone.pos.y - zone.size!.h / 2); // above the zone, so the zone never covers it
      // the fitted board reaches the label's top when the pan is fully up (the beam's end stop)
      const viewBox = container.querySelector('[data-testid="board"] svg[viewBox]')?.getAttribute("viewBox") ?? container.querySelector("svg[viewBox]")!.getAttribute("viewBox")!;
      const top = Number(viewBox.split(" ")[1]);
      const rise = BEAM_HALF * Math.sin(MAX_TILT);
      expect(top, tier).toBeLessThanOrEqual(Number(label.getAttribute("y")) - 22 - rise);
      unmount();
    }
  });

  it("takes off exactly the stone a pointer taps where it is drawn, on a pan tilted down by its load", () => {
    // 6 − ? = 1: six dots on the left pan against one. After a first Done with all six on, the beam weighs
    // them and the pan rests on the end stop, drawn below where its stones sit in the scene.
    const take = operandItem({ left: 6, op: "-", right: 5 }, 1, "left", "right", "any_slot", "pictorial");
    const scene = buildBalanceScene(take, "pictorial");
    const lever = createLever(
      { id: "seesaw", pivot: { x: PIVOT_X, y: PIVOT_Y }, arm: BEAM_HALF, left: { snapId: PAN_SNAP_ID, fixed: 0 }, right: { snapId: null, fixed: 1 } },
      6,
      0,
    );
    const drop = panOffset(lever, "left");
    expect(drop.y).toBeGreaterThan(28); // further than a stone's 28 px hit radius from where the scene holds it
    for (const stone of [...scene.entities.values()].filter((e) => e.draggable)) {
      const events: SceneEvent[] = [];
      const view = render(<BalanceScale activity={take} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} onSceneEvent={(e) => events.push(e)} testHarness />);
      // happy-dom lays nothing out: the stage is drawn at scale 1 with its fitted bounds' origin at (0, 0)
      const [bx, by] = view.container.querySelector("svg[viewBox]")!.getAttribute("viewBox")!.split(" ").map(Number);
      fireEvent.click(screen.getByTestId("balance-done")); // weigh the six: the pan tips down
      const stage = screen.getByTestId("dom-mirror");
      const at = { clientX: stone.pos.x + drop.x - bx, clientY: stone.pos.y + drop.y - by };
      fireEvent.pointerDown(stage, { pointerId: 1, ...at, button: 0, timeStamp: 0 });
      fireEvent.pointerUp(stage, { pointerId: 1, ...at, button: 0, timeStamp: 60 });
      expect(events.filter((e) => e.type === "drop"), stone.id).toEqual([{ type: "drop", entityId: stone.id, snapId: null, via: "tap" }]);
      expect(screen.getByTestId("snap-missing-pan"), stone.id).toHaveAttribute("aria-label", "balance pan: filled, 5 of 20");
      expect(screen.getByTestId("dom-mirror-live"), stone.id).toHaveTextContent(/ back in the basket$/);
      view.unmount();
    }
  });

  it("plays an unknown first number on the pad only", () => {
    const minuend = operandItem({ left: 8, op: "-", right: 3 }, 5, "left", "left", "any_slot", "abstract");
    render(<BalanceScale activity={minuend} cpaLevel="abstract" reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(screen.getByTestId("balance")).toHaveAttribute("data-tier", "abstract");
    expect(screen.queryByTestId("dom-mirror")).not.toBeInTheDocument();
  });
});
