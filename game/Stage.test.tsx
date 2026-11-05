import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "../manipulatives/TenFrame";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import MakeTen from "../manipulatives/MakeTen";
import NumberLine, { hopArcs, markerTick } from "../manipulatives/NumberLine";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { AXIS_Y, canvasSize as numberLineCanvas, tickX } from "../manipulatives/numberLineLayout";
import BalanceScale from "../manipulatives/BalanceScale";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import type React from "react";
import { beginDrag, createScene, dragTo, moveEntityToSnap, type Entity, type Scene, type SceneEvent } from "../interaction/scene";
import { useInteraction } from "../interaction/useInteraction";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import Stage, { demoMove, highlightedSnapIds, sceneBounds } from "./Stage";
import { PieceArt } from "./art";
import { PALETTE } from "./palette";
import { createLever, panOffset } from "./physics/lever";
import { BEAM_HALF, PIVOT_X, PIVOT_Y } from "../manipulatives/balanceLayout";

const tf: Activity = {
  id: "tf",
  type: "ten_frame_build",
  target: 3,
  frames: 1,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
};

/** happy-dom lays nothing out, so the stage scale stays 1 and its origin is (0,0):
 *  client coords = scene coords − the fitted bounds' origin. */
function clientOf(pos: { x: number; y: number }) {
  const s = buildTenFrameScene(tf, "concrete");
  const b = sceneBounds(s.entities.values(), s.snaps, { x: 0, y: 0, w: 1, h: 1 });
  return { clientX: pos.x - b.x, clientY: pos.y - b.y };
}

function counter(i: number) {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === `counter-${i}`)!;
}

describe("Stage — the unified play surface", () => {
  it("one layer: every piece is a real focusable button drawn as a berry; no canvas swallows input", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes).toHaveLength(10);
    for (const n of nodes) expect(n.tagName).toBe("BUTTON");
    expect(nodes[0].querySelector("svg")).not.toBeNull();
  });

  it("a pointer TAP on a free berry hops it into the first empty cell, in reading order", () => {
    const events: SceneEvent[] = [];
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} onSceneEvent={(e) => events.push(e)} />);
    const stage = screen.getByTestId("dom-mirror");
    const s = buildTenFrameScene(tf, "concrete");
    const at = clientOf(s.entities.get("counter-4")!.pos);
    fireEvent.pointerDown(stage, { pointerId: 1, ...at, button: 0, timeStamp: 0 });
    fireEvent.pointerUp(stage, { pointerId: 1, ...at, button: 0, timeStamp: 60 });
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: filled, 1 of 1");
    expect(events.at(-1)).toMatchObject({ type: "drop", entityId: "counter-4", snapId: "cell-0", via: "tap" });
  });

  it("a pointer DRAG carries a berry and drops it into the cell under it", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const stage = screen.getByTestId("dom-mirror");
    const s = buildTenFrameScene(tf, "concrete");
    const from = clientOf(s.entities.get("counter-0")!.pos);
    const cell7 = s.snaps.find((sn) => sn.id === "cell-7")!;
    const to = clientOf(cell7.pos);
    fireEvent.pointerDown(stage, { pointerId: 2, ...from, button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: from.clientX + 30, clientY: from.clientY - 30, timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 2, ...to, timeStamp: 32 });
    fireEvent.pointerUp(stage, { pointerId: 2, ...to, button: 0, timeStamp: 48 });
    expect(screen.getByTestId("snap-cell-7")).toHaveAttribute("aria-label", "cell 8: filled, 1 of 1");
  });

  it("keyboard: Enter picks up, Enter again (no aim) places it in the next open cell; a second tap sends it home", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={tf} reducedMotion onAnswer={onAnswer} />);
    for (let i = 0; i < 3; i++) {
      counter(i).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    expect(screen.getByTestId("snap-cell-2")).toHaveAttribute("aria-label", "cell 3: filled, 1 of 1");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent(/placed in cell 3/);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 });

    counter(2).focus();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByTestId("snap-cell-2")).toHaveAttribute("aria-label", "cell 3: empty");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent(/back in the tray/);
  });

  it("Escape puts a held piece down without moving it", async () => {
    const user = userEvent.setup();
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    counter(0).focus();
    await user.keyboard("{Enter}");
    expect(counter(0)).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");
    expect(counter(0)).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: empty");
  });

  it("while celebrating, pieces are no longer interactive and the Done button is disabled", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} celebrating />);
    expect(screen.queryAllByTestId("entity-node")).toHaveLength(0);
    expect(screen.getByTestId("tenframe-done")).toBeDisabled();
  });

  it("base-ten: blocks in the Ones zone rest side by side (not piled on one point)", async () => {
    const user = userEvent.setup();
    const bt: Activity = { ...tf, id: "bt", type: "base_ten_compose", value: 3 } as Activity;
    render(<BaseTenBlocks activity={bt} reducedMotion onAnswer={vi.fn()} />);
    const units = screen
      .getAllByTestId("entity-node")
      .filter((n) => n.getAttribute("data-entity-id")?.startsWith("unit-src"))
      .slice(0, 3);
    for (const u of units) {
      u.focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await act(async () => {});
    const transforms = new Set(units.map((u) => u.style.transform));
    expect(transforms.size).toBe(3);
    expect(screen.getByTestId("snap-ones-zone")).toHaveAttribute("aria-label", "ones zone: filled, 3 of 10");
  });

  it("names the ones and a ten joined from them in the activity's own pieces: nuts, or Bamboo Bundler's sticks", async () => {
    const user = userEvent.setup();
    const joinedName = async (activity: Activity, ones: string) => {
      const { unmount } = render(<BaseTenBlocks activity={activity} reducedMotion onAnswer={vi.fn()} />);
      // a one's name starts with its noun; the bamboo tens ("bamboo stick of ten") are not ones
      const isOne = (label: string) => label.startsWith(`${ones} `) && !label.startsWith("bamboo stick of ten");
      const free = () =>
        screen
          .getAllByTestId("entity-node")
          .filter((n) => isOne(n.getAttribute("aria-label") ?? "") && /,\s*free/.test(n.textContent ?? ""));
      expect(free().length).toBeGreaterThanOrEqual(10);
      for (let i = 0; i < 10; i++) {
        free()[0].focus();
        await user.keyboard("{Enter}{Enter}");
      }
      await act(async () => {});
      const joined = screen
        .getAllByTestId("entity-node")
        .map((n) => n.getAttribute("aria-label") ?? "")
        .filter((label) => label.includes("joined"));
      unmount();
      return joined;
    };
    const plain: Activity = { ...tf, id: "bt10", type: "base_ten_compose", value: 10 } as Activity;
    const bundle: Activity = { ...tf, id: "bundle10", type: "base_ten_compose", variant: "bundle", value: 10 } as Activity;
    expect(await joinedName(plain, "nut")).toEqual(["bamboo stick of ten (ten nuts joined)"]);
    expect(await joinedName(bundle, "bamboo stick")).toEqual(["bamboo stick of ten (ten bamboo sticks joined)"]);
  });
});

const nl: Activity = {
  id: "nl",
  type: "number_line_jump",
  start: 3,
  target: 7,
  step: 4,
  skills: ["number_sense.count"],
  cpa: "pictorial",
  promptAudio: "a",
};
const mt: Activity = { ...tf, id: "mt", type: "make_ten", addend: 6 } as Activity;
const bt: Activity = { ...tf, id: "bt", type: "base_ten_compose", value: 34 } as Activity;
const bal: Activity = {
  ...tf,
  id: "bal",
  type: "balance_equation",
  left: { left: 3, op: "+", right: 4 },
  right: 7,
  missing: "right",
} as Activity;

function ringIds(): string[] {
  return screen.queryAllByTestId("hint-ring").map((r) => r.getAttribute("data-ring-for") ?? "");
}

describe("Stage — re-centred when its box changes width at the same scale (Wave 1b F7)", () => {
  it("a narrower stage whose scene keeps its scale is centred in the new width, not the old one", () => {
    // happy-dom lays nothing out: the stage's width is stubbed, and its resize observer called by hand.
    const observers: Array<() => void> = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: ResizeObserverCallback) {
          observers.push(() => cb([], this as unknown as ResizeObserver));
        }
        observe() {}
        disconnect() {}
      },
    );
    let width = 1200;
    const clientWidth = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("data-testid") === "dom-mirror" ? width : 0;
    });
    try {
      render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
      const inner = screen.getByTestId("dom-mirror").firstElementChild as HTMLElement;
      const scaleOf = () => Number(inner.style.getPropertyValue("--board-scale"));
      const before = { scale: scaleOf(), left: Number.parseFloat(inner.style.left) };
      const drawn = Number.parseFloat(inner.style.width) * before.scale; // the scene's width on screen
      expect(before.left).toBeCloseTo((1200 - drawn) / 2, 3);
      width = 1100; // Newton's column docks beside the board: narrower, still wide enough for the same scale
      act(() => observers.forEach((call) => call()));
      expect(scaleOf()).toBe(before.scale); // the height still decides the scale
      expect(Number.parseFloat(inner.style.left)).toBeCloseTo((1100 - drawn) / 2, 3); // centred in the room left
    } finally {
      clientWidth.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe("Stage — a hint ring is never taken for a slot", () => {
  it("marks the ring with data-ring-for, so [data-snap-id] reads only the slots while a ring glows", () => {
    render(<TenFrame activity={tf} reducedMotion calmMode={false} onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [0, 1] }} />);
    const rings = screen.getAllByTestId("hint-ring");
    expect(rings.map((r) => r.getAttribute("data-ring-for"))).toEqual(["cell-0", "cell-1"]);
    for (const ring of rings) expect(ring).not.toHaveAttribute("data-snap-id");
    expect(document.querySelector("[data-snap-id]")?.getAttribute("data-testid")).not.toBe("hint-ring"); // the first one is a slot
  });
});

describe("Stage — hint highlight overlay", () => {
  it("highlightedSnapIds maps each directive to this scene's snaps and drops ids it does not have", () => {
    const s = buildTenFrameScene(tf, "concrete");
    expect(highlightedSnapIds({ kind: "pulse-cells", cells: [0, 2, 42] }, s.snaps)).toEqual(["cell-0", "cell-2"]);
    expect(highlightedSnapIds({ kind: "pulse-snap", snapId: "cell-4" }, s.snaps)).toEqual(["cell-4"]);
    expect(highlightedSnapIds({ kind: "pulse-snap", snapId: "mat" }, s.snaps, { mat: ["cell-1", "cell-3"] })).toEqual([
      "cell-1",
      "cell-3",
    ]);
    expect(highlightedSnapIds({ kind: "pulse-ticks", from: 0, to: 3 }, s.snaps)).toEqual([]);
    expect(highlightedSnapIds(undefined, s.snaps)).toEqual([]);
  });

  it("pulse-cells rings exactly those ten-frame cells, inside the aria-hidden drawing layer", () => {
    render(
      <TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [0, 1, 2] }} />,
    );
    expect(ringIds()).toEqual(["cell-0", "cell-1", "cell-2"]);
    for (const ring of screen.getAllByTestId("hint-ring")) {
      expect(ring.closest("svg")).toHaveAttribute("aria-hidden", "true");
      // thick orange ring + dashed ink ring: the pattern carries it, not the colour alone
      const [outer, inner] = ring.querySelectorAll("rect");
      expect(outer).toHaveAttribute("stroke", PALETTE.orange);
      expect(outer).toHaveAttribute("stroke-width", "6");
      expect(inner).toHaveAttribute("stroke-dasharray", "7 5");
    }
  });

  it("pulse-cells on make-ten rings the empty cells the hint names", () => {
    render(
      <MakeTen activity={mt} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [6, 7, 8, 9] }} />,
    );
    expect(ringIds()).toEqual(["cell-6", "cell-7", "cell-8", "cell-9"]);
  });

  it("pulse-ticks rings every number-line tick from..to, at both scene tiers", () => {
    for (const tier of ["concrete", "pictorial"] as const) {
      const { unmount } = render(
        <NumberLine
          activity={nl}
          reducedMotion
          onAnswer={vi.fn()}
          cpaLevel={tier}
          hintHighlight={{ kind: "pulse-ticks", from: 3, to: 7 }}
        />,
      );
      expect(ringIds()).toEqual(["tick-3", "tick-4", "tick-5", "tick-6", "tick-7"]);
      unmount();
    }
  });

  it("pulse-snap place-value-mat rings both base-ten zones", () => {
    render(
      <BaseTenBlocks
        activity={bt}
        reducedMotion
        onAnswer={vi.fn()}
        hintHighlight={{ kind: "pulse-snap", snapId: "place-value-mat" }}
      />,
    );
    expect(ringIds()).toEqual(["tens-zone", "ones-zone"]);
  });

  it("pulse-snap balance-<missing> rings the missing pan; the other side's name rings nothing", () => {
    const { unmount } = render(
      <BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "balance-right" }} />,
    );
    expect(ringIds()).toEqual(["missing-pan"]);
    unmount();
    render(
      <BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "balance-left" }} />,
    );
    expect(ringIds()).toEqual([]);
  });

  it("pulses only when motion is allowed: static under reduced motion and under calm mode", () => {
    const hl = { kind: "pulse-cells" as const, cells: [0] };
    const { rerender } = render(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} hintHighlight={hl} />);
    let ring = screen.getByTestId("hint-ring");
    expect(ring).toHaveAttribute("data-pulse", "true");
    expect(ring).toHaveClass("hint-ring-pulse");

    rerender(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} hintHighlight={hl} />);
    ring = screen.getByTestId("hint-ring");
    expect(ring).toHaveAttribute("data-pulse", "false");
    expect(ring).not.toHaveClass("hint-ring-pulse");

    rerender(<TenFrame activity={tf} reducedMotion={false} calmMode onAnswer={vi.fn()} hintHighlight={hl} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-pulse", "false");

    rerender(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("hint-ring")).not.toBeInTheDocument();
  });
});

describe("Stage — pictorial tier", () => {
  it("the same pieces stay real buttons, named for what is drawn; only the drawing changes to plain marks", () => {
    const { unmount } = render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} cpaLevel="concrete" />);
    const concreteIds = screen.getAllByTestId("entity-node").map((n) => n.getAttribute("data-entity-id"));
    const concreteLabels = screen.getAllByTestId("entity-node").map((n) => n.getAttribute("aria-label"));
    expect(concreteLabels.every((l) => /^banana \d+$/.test(l ?? ""))).toBe(true);
    expect(screen.getAllByTestId("entity-node")[0].querySelectorAll("path").length).toBeGreaterThan(0);
    unmount();

    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes.map((n) => n.getAttribute("data-entity-id"))).toEqual(concreteIds);
    // the same piece, named for the mark drawn: "banana 3" is "dot 3"
    expect(nodes.map((n) => n.getAttribute("aria-label"))).toEqual(concreteLabels.map((l) => l?.replace("banana", "dot")));
    for (const n of nodes) expect(n.tagName).toBe("BUTTON");
    // a dot is one plain circle: no leaf or crown path, no highlight ellipse
    expect(nodes[0].querySelectorAll("path")).toHaveLength(0);
    expect(nodes[0].querySelectorAll("ellipse")).toHaveLength(0);
    expect(nodes[0].querySelectorAll("circle")).toHaveLength(1);
  });

  it("pictorial ten-frame plays exactly like concrete: keyboard place three dots, Done commits count 3", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={tf} reducedMotion onAnswer={onAnswer} cpaLevel="pictorial" />);
    for (let i = 0; i < 3; i++) {
      counter(i).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 });
  });

  it("pictorial number line draws one hop arc per number from the start to the marker", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberLine activity={nl} reducedMotion onAnswer={onAnswer} cpaLevel="pictorial" />);
    expect(screen.queryAllByTestId("hop-arc")).toHaveLength(0);
    const marker = screen.getAllByTestId("entity-node")[0];
    marker.focus();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(4);
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "position", value: 7 });
  });

  it("the hop arcs follow the marker while it is carried, not only once it is set down", async () => {
    render(<NumberLine activity={nl} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    const scene = buildNumberLineScene(nl, "pictorial");
    const { width, height } = numberLineCanvas(10);
    const b = sceneBounds(scene.entities.values(), scene.snaps, {
      x: 0,
      y: AXIS_Y - 54,
      w: width,
      h: height - AXIS_Y + 54,
    });
    const at = (n: number) => ({ clientX: tickX(n) - b.x, clientY: AXIS_Y - b.y });
    const stage = screen.getByTestId("dom-mirror");
    fireEvent.pointerDown(stage, { pointerId: 3, ...at(3), button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(4), timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(5), timeStamp: 32 });
    // Mid-drag, lifted off its lily pad: the two hops so far are already drawn.
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(2);
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(6), timeStamp: 48 });
    fireEvent.pointerUp(stage, { pointerId: 3, ...at(6), button: 0, timeStamp: 64 });
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(3);
  });

  it("markerTick reads the snap when set down and the nearest tick mid-drag", () => {
    const scene = buildNumberLineScene(nl, "pictorial");
    expect(markerTick(scene, 3)).toBe(3);
    beginDrag(scene, "marker");
    dragTo(scene, "marker", { x: tickX(5) + 8, y: 0 });
    expect(markerTick(scene, 3)).toBe(5);
  });

  it("hopArcs runs unit hops forwards and backwards", () => {
    expect(hopArcs(3, 6)).toEqual([[3, 4], [4, 5], [5, 6]]);
    expect(hopArcs(8, 6)).toEqual([[8, 7], [7, 6]]);
    expect(hopArcs(4, 4)).toEqual([]);
  });

  it("pictorial base ten draws sticks and squares; pictorial balance draws the known side as dots", () => {
    const { unmount } = render(<BaseTenBlocks activity={bt} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    const rod = screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === "rod-src-0")!;
    expect(rod.querySelectorAll("line")).toHaveLength(9); // a stick with nine notches = ten ones
    unmount();
    render(<BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getAllByTestId("known-dot")).toHaveLength(7);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
  });
});

describe("Stage — the guide's demonstration", () => {
  it("demoMove carries the first free piece to its first open slot, and Rhythm one lily pad along", () => {
    const s = buildTenFrameScene(tf, "concrete");
    const move = demoMove(s);
    expect(move?.entity.id).toBe("counter-0");
    expect(move?.to).toEqual(s.snaps[0].pos);

    const line = buildNumberLineScene(
      { id: "nl", type: "number_line_jump", start: 2, target: 6, skills: [], cpa: "concrete", promptAudio: "a" },
      "concrete",
    );
    const hop = demoMove(line);
    expect(hop?.entity.id).toBe("marker");
    expect(hop?.to).toEqual({ x: tickX(3), y: AXIS_Y });
  });

  it("demoMove shows the move the item asks for: a one-less basket takes its last banana home, a one-more basket adds one", () => {
    const basket = (prefill: number, target: number): Activity => ({
      id: `ten_frame_build:fill_to-${prefill}-${target}`,
      type: "ten_frame_build",
      variant: "fill_to",
      prefill,
      target,
      frames: 1,
      skills: ["number_sense.one_more_less"],
      cpa: "concrete",
      promptAudio: "a",
    });
    const less = buildTenFrameScene(basket(5, 4), "concrete");
    const out = demoMove(less);
    expect(out?.entity.occupies).toBe("cell-4"); // the last banana in the basket
    expect(out?.to).toEqual({ x: out?.entity.data?._originX, y: out?.entity.data?._originY }); // carried back to its tray spot
    expect(out?.from).toEqual(out?.entity.pos); // nothing carries it, so it is drawn where it sits

    const more = buildTenFrameScene(basket(4, 5), "concrete");
    const add = demoMove(more);
    expect(add?.entity.occupies).toBeNull(); // a banana from the tray
    expect(add?.to).toEqual(more.snaps[4].pos); // into the first empty space
  });

  it("demoMove takes a stone off a take-away pan, starting where the tilted pan draws it", () => {
    const take: Activity = {
      id: "balance_equation:any_slot-6-5=1-lr",
      type: "balance_equation",
      variant: "any_slot",
      left: { left: 6, op: "-", right: 5 },
      right: 1,
      missing: "left",
      unknown: "right",
      skills: ["equality.unknown_position"],
      cpa: "pictorial",
      promptAudio: "a",
    };
    const scene = buildBalanceScene(take, "pictorial");
    const plain = demoMove(scene);
    expect(plain?.entity.occupies).toBe(PAN_SNAP_ID); // a stone on the pan
    expect(plain?.to).toEqual({ x: plain?.entity.data?._originX, y: plain?.entity.data?._originY }); // off to the basket
    scene.hitOffset = () => ({ x: 4, y: 30 }); // the pan tilted down by its load
    const tilted = demoMove(scene);
    expect(tilted?.from).toEqual({ x: (tilted?.entity.pos.x ?? 0) + 4, y: (tilted?.entity.pos.y ?? 0) + 30 });
  });

  it("demoMove carries the piece to the slot the scene names (Scene.demoTo) instead of one lily pad along", () => {
    const line = buildNumberLineScene(
      { id: "nl", type: "number_line_jump", start: 2, target: 9, skills: [], cpa: "concrete", promptAudio: "a" },
      "concrete",
    );
    line.demoTo = "tick-7"; // Count On From the Bigger: Rhythm to the bigger addend
    expect(demoMove(line)).toMatchObject({ entity: { id: "marker" }, to: { x: tickX(7), y: AXIS_Y } });
    line.demoTo = "tick-99"; // a slot the scene does not have: the usual move
    expect(demoMove(line)?.to).toEqual({ x: tickX(3), y: AXIS_Y });
    const frame = buildTenFrameScene(tf, "concrete");
    frame.demoTo = "cell-7";
    const move = demoMove(frame);
    expect(move?.entity.id).toBe("counter-0"); // the first free piece the slot takes
    expect(move?.to).toEqual(frame.snaps.find((s) => s.id === "cell-7")!.pos);
  });

  it("while demonstrating, a see-through piece is drawn (aria-hidden, never a button) and the board is unchanged", () => {
    render(<TenFrame activity={tf} reducedMotion={false} calmMode={false} demonstrating onAnswer={vi.fn()} />);
    const ghost = screen.getByTestId("demo-ghost");
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(ghost).toHaveAttribute("data-motion", "on");
    expect(ghost.querySelector(".demo-carry")).not.toBeNull();
    expect(ghost.querySelector("button")).toBeNull();
    expect(document.querySelectorAll('[data-snap-id][aria-label*="filled"]')).toHaveLength(0);
  });

  it("with reduced motion the demonstration is a still picture: the piece waiting at its slot and a dashed path", () => {
    render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    const ghost = screen.getByTestId("demo-ghost");
    expect(ghost).toHaveAttribute("data-motion", "off");
    expect(ghost.querySelector(".demo-carry")).toBeNull();
    expect(ghost.querySelector("path[stroke-dasharray]")).not.toBeNull();
  });

  it("the demonstration goes away the moment the child touches the board", () => {
    render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    fireEvent.pointerDown(screen.getByTestId("dom-mirror"), { pointerId: 1, clientX: 0, clientY: 0 });
    expect(screen.queryByTestId("demo-ghost")).not.toBeInTheDocument();
  });

  it("no demonstration once the guide has finished it", () => {
    const { rerender } = render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    rerender(<TenFrame activity={tf} reducedMotion demonstrating={false} onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("demo-ghost")).not.toBeInTheDocument();
  });
});

describe("Stage — the region's board", () => {
  it("the board says which place it is and starts with its physics and particle loops at rest", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const stage = screen.getByTestId("dom-mirror");
    expect(stage).toHaveAttribute("data-theme", "basket");
    expect(stage).toHaveAttribute("data-physics", "asleep");
    expect(stage).toHaveAttribute("data-particles", "idle");
  });

  it("every piece is named for its story object, with where it is", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const first = screen.getAllByTestId("entity-node")[0];
    expect(first).toHaveAccessibleName("banana 1");
    expect(first).toHaveAccessibleDescription("banana 1, free");
  });
});

/** A ten-frame board that hands its scene out, so a test can move pieces the way a renderer does. */
function SceneOut({ onEvent, out }: { onEvent: (ev: SceneEvent) => void; out: (s: Scene) => void }) {
  const interaction = useInteraction(() => buildTenFrameScene(tf, "concrete"), vi.fn(), { reducedMotion: true, onEvent });
  out(interaction.scene);
  return <Stage interaction={interaction} activity={tf} reducedMotion label="basket" />;
}

describe("Stage — a renderer's own silent move", () => {
  it("draws the piece in its new slot, but no live message and no listener hears it; a key move is heard", () => {
    const heard: SceneEvent[] = [];
    let scene: Scene | null = null;
    const onEvent = (ev: SceneEvent) => heard.push(ev);
    const out = (s: Scene) => {
      scene = s;
    };
    const { rerender } = render(<SceneOut onEvent={onEvent} out={out} />);
    act(() => moveEntityToSnap(scene!, "counter-0", "cell-3", { silent: true }));
    rerender(<SceneOut onEvent={onEvent} out={out} />);
    expect(screen.getByTestId("snap-cell-3")).toHaveAttribute("aria-label", "cell 4: filled, 1 of 1");
    expect(counter(0)).toHaveAccessibleDescription("banana 1, placed in cell 4");
    const cell = scene!.snaps.find((s) => s.id === "cell-3")!.pos;
    const b = sceneBounds(buildTenFrameScene(tf, "concrete").entities.values(), scene!.snaps, { x: 0, y: 0, w: 1, h: 1 });
    expect(counter(0).style.transform).toBe(`translate(${cell.x - b.x - 28}px, ${cell.y - b.y - 28}px) scale(1)`); // drawn there
    expect(heard).toEqual([]);
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("");
    act(() => moveEntityToSnap(scene!, "counter-1", "cell-4")); // the keyboard path, for contrast
    rerender(<SceneOut onEvent={onEvent} out={out} />);
    expect(heard).toEqual([{ type: "drop", entityId: "counter-1", snapId: "cell-4", via: "key" }]);
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent("banana 2 placed in cell 5");
  });
});

describe("Stage — a drop is caught where a tilted pan is drawn (W5)", () => {
  it("a stone lifted a little way up off a pan hanging low goes home, where the level pan would have caught it", () => {
    // 6 − ? = 1: after a wrong Done the six weigh against one and the pan hangs on the end stop, drawn
    // below where the scene holds it (architecture §6: a short upward drag used to land a stone back).
    const take: Activity = {
      id: "balance_equation:any_slot-6-5=1-lr",
      type: "balance_equation",
      variant: "any_slot",
      left: { left: 6, op: "-", right: 5 },
      right: 1,
      missing: "left",
      unknown: "right",
      skills: ["equality.unknown_position"],
      cpa: "pictorial",
      promptAudio: "a",
    };
    const scene = buildBalanceScene(take, "pictorial");
    const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID)!;
    const lever = createLever(
      { id: "seesaw", pivot: { x: PIVOT_X, y: PIVOT_Y }, arm: BEAM_HALF, left: { snapId: PAN_SNAP_ID, fixed: 0 }, right: { snapId: null, fixed: 1 } },
      6,
      0,
    );
    const drop = panOffset(lever, "left"); // where the tipped pan hangs, from the level pan
    expect(drop.y).toBeGreaterThan(28);
    // A stone and a lift that the level pan would still catch but the drawn pan does not.
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    let found: { stone: Entity; lift: number } | null = null;
    for (const stone of [...scene.entities.values()].filter((e) => e.draggable && e.occupies === PAN_SNAP_ID)) {
      for (let lift = 10; lift <= 300 && found === null; lift += 2) {
        const release = { x: stone.pos.x + drop.x, y: stone.pos.y + drop.y - lift };
        if (dist(release, pan.pos) <= pan.radius && dist(release, { x: pan.pos.x + drop.x, y: pan.pos.y + drop.y }) > pan.radius) found = { stone, lift };
      }
      if (found !== null) break;
    }
    expect(found).not.toBeNull();
    const { stone, lift } = found!;

    const events: SceneEvent[] = [];
    const view = render(<BalanceScale activity={take} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} onSceneEvent={(e) => events.push(e)} testHarness />);
    const [bx, by] = view.container.querySelector("svg[viewBox]")!.getAttribute("viewBox")!.split(" ").map(Number);
    fireEvent.click(screen.getByTestId("balance-done")); // weigh the six: the pan tips down to the stop
    const stage = screen.getByTestId("dom-mirror");
    const from = { clientX: stone.pos.x + drop.x - bx, clientY: stone.pos.y + drop.y - by }; // the stone where it is drawn
    fireEvent.pointerDown(stage, { pointerId: 3, ...from, button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 3, clientX: from.clientX, clientY: from.clientY - lift / 2, timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 3, clientX: from.clientX, clientY: from.clientY - lift, timeStamp: 32 });
    fireEvent.pointerUp(stage, { pointerId: 3, clientX: from.clientX, clientY: from.clientY - lift, button: 0, timeStamp: 48 });
    expect(events.filter((e) => e.type === "drop")).toEqual([{ type: "drop", entityId: stone.id, snapId: null, via: "drag" }]);
    expect(screen.getByTestId("snap-missing-pan")).toHaveAttribute("aria-label", "balance pan: filled, 5 of 20");
  });
});

/** A board whose scene skins its own pieces (`Entity.data.skin`) and asks for the reflected and plain looks. */
function OwnSkins({ demonstrating = false }: { demonstrating?: boolean }) {
  const bal: Activity = { id: "bal", type: "balance_equation", left: 3, right: 3, missing: "right", skills: [], cpa: "concrete", promptAudio: "a" };
  const interaction = useInteraction(
    () =>
      createScene({
        entities: new Map<string, Entity>([
          ["w1", { id: "w1", kind: "weight", pos: { x: 60, y: 60 }, shape: { type: "circle", r: 20 }, draggable: true, occupies: null, a11yLabel: "weight 1", tabIndexOrder: 0, data: { skin: "mango" } }],
          ["w2", { id: "w2", kind: "weight", pos: { x: 140, y: 60 }, shape: { type: "rect", w: 50, h: 36 }, draggable: true, occupies: null, a11yLabel: "weight 2", tabIndexOrder: 1, data: { skin: "basket", plain: 1 } }],
          ["f1", { id: "f1", kind: "counter", pos: { x: 220, y: 60 }, shape: { type: "circle", r: 20 }, draggable: false, occupies: null, a11yLabel: "counter 1", tabIndexOrder: 2, data: { reflected: 1 } }],
          ["w3", { id: "w3", kind: "weight", pos: { x: 300, y: 60 }, shape: { type: "circle", r: 20 }, draggable: true, occupies: null, a11yLabel: "weight 3", tabIndexOrder: 3 }],
        ]),
        snaps: [{ id: "pan", pos: { x: 160, y: 180 }, radius: 40, capacity: 4, occupants: [], accepts: ["weight"], a11yLabel: "the pan" }],
        allowPan: false,
        deriveAnswer: () => ({ kind: "count", value: 0 }),
      }),
    vi.fn(),
    { reducedMotion: true },
  );
  return <Stage interaction={interaction} activity={bal} reducedMotion label="own skins" demonstrating={demonstrating} />;
}

describe("Stage — a piece its scene skins itself, and the reflected and plain looks", () => {
  const art = (el: React.ReactElement) => render(el).container.innerHTML;

  it("draws and names each piece with its own skin; a piece without one keeps its kind's skin", () => {
    render(<OwnSkins />);
    const node = (id: string) => screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id)!;
    expect(node("w1")).toHaveAccessibleName("mango 1");
    expect(node("w2")).toHaveAccessibleName("basket 2");
    expect(node("w3")).toHaveAccessibleName("stone 3"); // the balance kind's own skin
    const mango = node("w1").querySelector("[data-piece-art]")!.innerHTML;
    const stone = node("w3").querySelector("[data-piece-art]")!.innerHTML;
    expect(mango).toBe(art(<PieceArt skin="mango" w={40} h={40} />));
    expect(stone).toBe(art(<PieceArt skin="stone" w={40} h={40} />));
    expect(node("w2").querySelector('[data-look="plain"]')).not.toBeNull(); // a plain box, the basket's own size
    expect(node("w1").querySelector("[data-look]")).toBeNull();
    const fixed = screen.getAllByTestId("fixed-piece");
    expect(fixed).toHaveLength(1);
    expect(fixed[0].querySelector('[data-look="reflected"]')).not.toBeNull(); // the frog in the water
  });

  it("the guide's demonstration carries the piece in its own skin", () => {
    render(<OwnSkins demonstrating />);
    const ghost = screen.getByTestId("demo-ghost");
    expect(ghost.innerHTML).toContain(art(<PieceArt skin="mango" w={40} h={40} />));
  });
});
