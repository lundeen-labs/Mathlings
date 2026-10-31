import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "../manipulatives/TenFrame";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import type { SceneEvent } from "../interaction/scene";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { sceneBounds } from "./Stage";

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
});
