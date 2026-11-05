/**
 * Bamboo Bundler (#52) on the real renderer, through the keyboard and screen-reader path the Stage
 * draws (real buttons): the tray holds loose bamboo sticks only, ten tapped into the tie ring tie
 * into a named bundle on the rack, Done commits bundles as tens, sticks aimed at the loose pile stay
 * untied (the answer carries ten or more ones), the zones carry their captions, and the pictorial
 * tier draws marks with the same moves.
 */

import { describe, it, expect, vi } from "vitest"; // vitest: suite, test and assertion functions, and mock functions
import { render, screen } from "@testing-library/react"; // render the component and query the screen
import userEvent from "@testing-library/user-event"; // simulated keyboard and pointer input
import BaseTenBlocks from "./BaseTenBlocks"; // the component under test
import type { Activity } from "../core/types"; // the activity type
import type { Answer } from "../player/kernel"; // the answer type
import { gradeAnswer } from "../player/kernel"; // the grader
import { looseSupply } from "../scenes/baseTenScene"; // the tray's stick count

/** A Bamboo Bundler item for `value` (the shipped shape: loose, the bundle variant). */
function bundler(value: number): Activity {
  // builds a Bamboo Bundler item for the given value
  return { id: `base_ten_compose:bundle-${value}`, type: "base_ten_compose", variant: "bundle", value, loose: true, skills: ["place_value.two_digit"], cpa: "concrete", promptAudio: "a" };
}

/** Piece buttons whose accessible name starts with `prefix`. */
function nodesLabelled(prefix: string): HTMLElement[] {
  return screen.getAllByTestId("entity-node").filter((n) => (n.getAttribute("aria-label") ?? "").startsWith(prefix)); // by name
}

/** Pieces still in the tray (their "where" text says free). */
function freeNodes(prefix: string): HTMLElement[] {
  return nodesLabelled(prefix).filter((n) => /,\s*free/.test(n.textContent ?? "")); // not placed yet
}

/** Tap-to-place by keyboard, `n` times: focus the next free stick, Enter to pick up, Enter again to place it. */
async function tapSticks(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  for (let i = 0; i < n; i++) { // once per stick
    freeNodes("bamboo stick")[0].focus(); // the next stick in the tray
    await user.keyboard("{Enter}"); // pick it up
    await user.keyboard("{Enter}"); // no aim: tap-to-place, into the tie ring
  }
}

/**
 * Aimed by keyboard, `n` times: pick up the first free stick, aim at the loose pile with the arrows
 * a child would press from where the stick waits (Up from under the pile; Up reaches the tie ring
 * first from further left, and Down steps from the ring to the pile; Right from the tray's far
 * left, under the Bundles rack), and drop it there. Fails if the pile is not reached.
 */
async function pileSticks(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  /** Reads the screen-reader live text. */
  const live = () => screen.getByTestId("dom-mirror-live").textContent ?? ""; // what the screen reader hears
  for (let i = 0; i < n; i++) { // once per stick
    freeNodes("bamboo stick")[0].focus(); // the first stick still in the tray
    await user.keyboard("{Enter}"); // pick it up
    await user.keyboard("{ArrowUp}"); // aim up
    if (/aimed at tie ring/.test(live())) await user.keyboard("{ArrowDown}"); // the ring was above: the pile is just below it
    else if (!live().endsWith("aimed at loose sticks")) await user.keyboard("{ArrowRight}"); // nothing above: the pile is to the right
    expect(live()).toMatch(/aimed at loose sticks$/); // the pile is aimed at, and the reader says so
    await user.keyboard("{Enter}"); // drop it there
  }
}

describe("Bamboo Bundler on the renderer", () => { // suite: the board on the real renderer
  it("opens with loose bamboo sticks only, and captions its three zones", () => { // test: starts with loose sticks only and three captioned zones
    // render the board for 23 with a no-op answer callback
    render(<BaseTenBlocks activity={bundler(23)} reducedMotion={false} onAnswer={vi.fn()} testHarness />);
    expect(nodesLabelled("bamboo stick").length).toBe(looseSupply(23)); // 30 loose sticks
    expect(nodesLabelled("bamboo bundle").length).toBe(0); // no ready-made ten
    expect(screen.getByTestId("dom-mirror").getAttribute("data-theme")).toBe("bundler"); // the bundler board
    expect(screen.getByTestId("snap-tens-zone").getAttribute("aria-label")).toBe("bundles of ten: empty"); // the rack
    expect(screen.getByTestId("snap-ones-zone").getAttribute("aria-label")).toBe("tie ring, ten sticks tie into one bundle: empty"); // the ring
    expect(screen.getByTestId("snap-loose-zone").getAttribute("aria-label")).toBe("loose sticks: empty"); // the pile
    const captions = [...document.querySelectorAll("svg text")].map((t) => t.textContent); // the drawn captions
    expect(captions).toEqual(expect.arrayContaining(["Bundles", "Tie ring", "Loose sticks"])); // as the copy names them
  });

  it("ten sticks tapped into the tie ring tie into one named bundle; Done commits it as a ten", async () => { // test: ten tapped sticks tie into one bundle and commit as a ten
    const user = userEvent.setup(); // a keyboard user
    const onAnswer = vi.fn<(a: Answer) => void>(); // records the answer the board reports
    // render the board for 13 with the recording callback
    render(<BaseTenBlocks activity={bundler(13)} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    await tapSticks(user, 10); // ten into the ring
    expect(nodesLabelled("bamboo bundle of ten 1 (ten sticks tied)").length).toBe(1); // the bundle, by name
    expect(screen.getByTestId("snap-tens-zone").getAttribute("aria-label")).toBe("bundles of ten: filled, 1 of 5"); // on the rack
    expect(screen.getByTestId("snap-ones-zone").getAttribute("aria-label")).toMatch(/empty$/); // the ring is empty again
    await tapSticks(user, 3); // three more
    await user.click(screen.getByTestId("baseten-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 3 }); // one ten and three ones
    expect(gradeAnswer(bundler(13), onAnswer.mock.calls[0][0]).correct).toBe(true); // 13, every ten tied
  });

  it("sticks aimed at the loose pile stay untied: the right amount is still wrong", async () => { // test: sticks on the loose pile stay untied
    const user = userEvent.setup(); // a keyboard user
    const onAnswer = vi.fn<(a: Answer) => void>(); // records the answer the board reports
    // render the board for 12 with the recording callback
    render(<BaseTenBlocks activity={bundler(12)} reducedMotion={false} onAnswer={onAnswer} testHarness />);
    await pileSticks(user, 12); // twelve loose on the pile
    expect(screen.getByTestId("snap-loose-zone").getAttribute("aria-label")).toBe("loose sticks: filled, 12 of 20"); // all twelve there
    expect(nodesLabelled("bamboo bundle").length).toBe(0); // nothing tied
    await user.click(screen.getByTestId("baseten-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 0, ones: 12 }); // twelve ones
    expect(gradeAnswer(bundler(12), onAnswer.mock.calls[0][0]).correct).toBe(false); // ten of them must be tied
  });

  it("reduced motion and calm mode change nothing in the answer", async () => { // test: reduced motion and calm mode leave the answer unchanged
    const user = userEvent.setup(); // a keyboard user
    const onAnswer = vi.fn<(a: Answer) => void>(); // records the answer the board reports
    // render the board for 20 in reduced motion and calm mode
    render(<BaseTenBlocks activity={bundler(20)} reducedMotion calmMode onAnswer={onAnswer} testHarness />);
    await tapSticks(user, 20); // two bundles
    await user.click(screen.getByTestId("baseten-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 2, ones: 0 }); // two tens
  });

  it("the pictorial tier draws marks with the same moves", async () => { // test: the pictorial tier draws marks and takes the same moves
    const user = userEvent.setup(); // a keyboard user
    const onAnswer = vi.fn<(a: Answer) => void>(); // records the answer the board reports
    // render the board for 11 at the pictorial tier
    render(<BaseTenBlocks activity={bundler(11)} cpaLevel="pictorial" reducedMotion={false} onAnswer={onAnswer} testHarness />);
    expect(screen.getByTestId("base-ten").getAttribute("data-tier")).toBe("pictorial"); // the ink drawing
    /** Lists the marks still free in the tray. */
    const marks = () => screen.getAllByTestId("entity-node").filter((n) => /^mark \d+/.test(n.getAttribute("aria-label") ?? "") && /,\s*free/.test(n.textContent ?? "")); // free marks
    expect(marks().length).toBe(looseSupply(11)); // 20 loose marks
    for (let i = 0; i < 11; i++) { // once per mark
      marks()[0].focus(); // the next mark
      await user.keyboard("{Enter}"); // pick it up
      await user.keyboard("{Enter}"); // tap-to-place: the tie ring
    }
    expect(nodesLabelled("ten of marks 1 (ten marks tied)").length).toBe(1); // the tied ten, by name
    await user.click(screen.getByTestId("baseten-done")); // Done
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 1 }); // 11
  });
});
