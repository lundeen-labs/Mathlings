/**
 * The seesaw board of Swap Sides (#42) and Mystery Stone (#44), rendered on the real Stage: the
 * locked stones are drawn on the missing pan but are not buttons, the side is labelled over that pan
 * with the box in the unknown's place, the beam tips by the total weight on each side (locked stones
 * included) and levels at the key, the keyboard path places stones and Done commits only the child's
 * count, and the board's accessible name says what already rests on the pan.
 */

import { describe, it, expect, vi } from "vitest"; // vitest test API
import { render, screen } from "@testing-library/react"; // render and query helpers
import userEvent from "@testing-library/user-event"; // simulated user input
import BalanceScale from "./BalanceScale"; // the seesaw board under test
import type { Activity } from "../core/types"; // the activity type
import type { Answer } from "../player/kernel"; // the answer shape
import { CONTENT } from "../content"; // all shipped items

/** A shipped item by id (the tests use the real catalogue, not a hand-made item). */
function item(id: string): Activity {
  const a = CONTENT.find((x) => x.id === id); // the shipped item
  if (a === undefined) throw new Error(`no item ${id}`); // the catalogue must carry it
  return a; // hand back the item
}

/** The button of a scene piece by its entity id. */
function node(id: string): HTMLElement {
  const el = screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id); // the piece's button
  if (el === undefined) throw new Error(`no piece ${id}`); // it must be on the board
  return el; // hand back the button
}

/** Place tray stones `from`..`to - 1` with the keyboard: focus, Enter to pick up, Enter to drop in the next open place. */
async function place(user: ReturnType<typeof userEvent.setup>, from: number, to: number): Promise<void> {
  for (let i = from; i < to; i++) { // each stone index in range
    node(`weight-${i}`).focus(); // Tab would reach it; focus it directly
    await user.keyboard("{Enter}{Enter}"); // pick up, then drop without aiming: tap-to-place onto the pan
  }
}

/** Returns the seesaw beam element; reads the rendered screen and changes nothing. */
const beam = () => screen.getByTestId("balance-beam"); // the seesaw's beam (its rest angle is data-angle)

describe("Swap Sides on the seesaw (1 + 2 = 2 + ?)", () => { // suite: Swap Sides
  const swap = item("balance_equation:turnaround-1+2"); // left 1 + 2, right 2 + ?, the child adds 1

  it("draws the 2 locked stones on the right pan as pictures, not buttons, under the label 2 + ?", () => { // test: locked stones are pictures with a label
    render(<BalanceScale activity={swap} cpaLevel="concrete" reducedMotion onAnswer={vi.fn()} />); // render at the concrete tier
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(2); // the two stones already there
    for (const el of screen.getAllByTestId("fixed-piece")) expect(el).toHaveAttribute("aria-hidden", "true"); // drawn only
    expect(screen.getAllByTestId("entity-node").some((n) => n.getAttribute("data-entity-id")?.startsWith("locked"))).toBe(false); // never focusable
    expect(screen.getByTestId("balance-missing-label")).toHaveTextContent("2 + ?"); // the hidden side, written out
    expect(screen.getByTestId("balance-known")).toHaveTextContent("1 + 2"); // the known side for a screen reader
    expect(screen.getByTestId("balance-known")).toHaveTextContent("= 2 + ?"); // and the hidden side
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute( // the board's accessible name
      "aria-label", // attribute name
      "Log seesaw: 1 + 2 on the left side, a pan on the right side with 2 river stones already on it, and river stones to put on it",
    ); // the board's name says what rests on the pan
    expect(screen.getByTestId("snap-missing-pan")).toHaveAttribute("aria-label", "balance pan: filled, 2 of 20"); // the pan reads its stones
  });

  it("the beam tips by total weight: 3 against 2 at the start, level with 1 more, tipped right past it", async () => { // test: beam tips by total weight
    const user = userEvent.setup(); // simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the answer
    render(<BalanceScale activity={swap} cpaLevel="concrete" reducedMotion onAnswer={onAnswer} />); // render with the spy
    expect(beam()).toHaveAttribute("data-angle", "-5"); // the left side is one stone heavier: left end down
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more"); // the read-out says so in words
    await place(user, 0, 1); // add one stone
    expect(beam()).toHaveAttribute("data-angle", "0"); // 3 against 3: level
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced"); // and the words agree
    await user.click(screen.getByTestId("balance-done")); // commit
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 1 }); // only the child's stone is the answer
  });

  it("one stone too many tips the beam right and reads too many", async () => { // test: too many stones tips the beam right
    const user = userEvent.setup(); // simulated user
    render(<BalanceScale activity={swap} cpaLevel="concrete" reducedMotion onAnswer={vi.fn()} />); // render at the concrete tier
    await place(user, 0, 2); // add two stones
    expect(beam()).toHaveAttribute("data-angle", "5"); // 3 against 4: right end down
    expect(screen.getByTestId("balance-state")).toHaveTextContent("too many"); // in words
  });

  it("the label hangs with the right pan, so it rides up with the stones it names", () => { // test: the label rides with the right pan
    render(<BalanceScale activity={swap} cpaLevel="concrete" reducedMotion onAnswer={vi.fn()} />); // render at the concrete tier
    const label = screen.getByTestId("balance-missing-label"); // "2 + ?"
    const pan = label.closest('[data-lever-part="pan-right"]'); // the group the physics moves with the right pan
    expect(pan).not.toBeNull(); // the label is inside it
    expect(pan?.getAttribute("transform")).toMatch(/^translate\(-?[\d.]+ -[\d.]+\)$/); // and the light pan is raised: the label goes up with it
  });

  it("the pictorial tier draws the locked stones as dots and names them dots", () => { // test: pictorial tier names stones dots
    render(<BalanceScale activity={swap} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />); // render at the pictorial tier
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(2); // the same two locked pieces
    expect(screen.getByTestId("balance-missing-label")).toHaveTextContent("2 + ?"); // the same label on the line drawing
    expect(screen.getByTestId("dom-mirror").getAttribute("aria-label")).toContain("a pan on the right side with 2 dots already on it"); // dots, at this tier
  });
});

describe("Mystery Stone on the seesaw (? + 3 = 4)", () => { // suite: Mystery Stone
  const mystery = item("balance_equation:any_slot-?+3=4"); // left ? + 3, right 4, the child adds 1

  it("opens with 3 locked stones on the LEFT pan under ? + 3, the right side heavier, and commits the child's count", async () => { // test: locked stones on the left, child's count committed
    const user = userEvent.setup(); // simulated user
    const onAnswer = vi.fn<(a: Answer) => void>(); // spy on the answer
    render(<BalanceScale activity={mystery} cpaLevel="concrete" reducedMotion onAnswer={onAnswer} />); // render with the spy
    expect(screen.getAllByTestId("fixed-piece")).toHaveLength(3); // the 3 already on the left pan
    expect(screen.getByTestId("balance-missing-label")).toHaveTextContent("? + 3"); // the box first
    expect(screen.getByTestId("balance-known").textContent?.replace(/\s+/g, " ").trim()).toBe("? + 3 = 4 (4)"); // read left side first, as the board shows it
    expect(beam()).toHaveAttribute("data-angle", "5"); // 3 against 4: the right end is down
    await place(user, 0, 1); // add one stone
    expect(beam()).toHaveAttribute("data-angle", "0"); // level
    await user.click(screen.getByTestId("balance-done")); // commit
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 1 }); // the mystery number
  });

  it("the abstract tier is the pad with the box in the term's place, not the seesaw", () => { // test: abstract tier is the pad, not the seesaw
    render(<BalanceScale activity={mystery} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />); // render at the abstract tier
    expect(screen.queryByTestId("balance-beam")).toBeNull(); // no seesaw
    expect(screen.getByTestId("balance")).toHaveAttribute("data-tier", "abstract"); // the pad tier
  });
});
