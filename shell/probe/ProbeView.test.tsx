import { describe, it, expect, afterEach, beforeAll } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import ProbeView from "./ProbeView";
import { missAnswer, offerStub, probeKinds } from "./probeKinds";
import { CONTENT } from "../../content/index";
import { correctionFor } from "../../content/misconceptions";
import { answerKey, gradeAnswer } from "../../player/kernel";
import type { Activity } from "../../core/types";

/** Open the probe at this query, as a browser would at `/?<query>`. */
function openAt(query: string) {
  window.history.replaceState({}, "", `/?${query}`);
  return render(<ProbeView />);
}

const byId = new Map(CONTENT.map((a) => [a.id, a] as const));
const KINDS = probeKinds();
/** A ten-frame demonstration rung at the pictorial tier, whose miss brings a correction. */
const tenFrame = KINDS.find((k) => k.kind === "ten_frame_build:default" && k.tier === "pictorial")!;
const tenFrameItem = byId.get(tenFrame.demo) as Activity;

// The play screen is a lazy chunk (`shell/boardScreens.ts`): load it once up front, so a busy machine's first
// import of the boards never runs past a query's wait.
beforeAll(async () => {
  await import("../boardScreens");
}, 60_000);

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
  delete window.__probe;
  delete window.__probeKinds;
});

describe("ProbeView: the kind probe's route", () => {
  it("lists every kind and tier at ?probe alone, and hands the list to the measurement scripts", async () => {
    openAt("probe");
    expect(await screen.findByTestId("probe-index")).toBeInTheDocument();
    expect(window.__probeKinds).toEqual(KINDS);
    expect(window.__probe).toMatchObject({ id: null, kind: null, key: null, state: "fresh" });
    for (const k of KINDS) expect(document.querySelector(`li[data-kind="${k.kind}"][data-tier="${k.tier}"]`), `${k.kind} ${k.tier}`).not.toBeNull();
  });

  it("opens an item fresh at the tier asked, in the play screen's own frame", async () => {
    openAt(`probe=${encodeURIComponent(tenFrame.demo)}&tier=pictorial&state=fresh`);
    const section = await screen.findByRole("region", { name: "activity" }, { timeout: 5000 });
    expect(section).toHaveAttribute("data-cpa-level", "pictorial"); // the tier on screen
    expect(screen.getByTestId("screen")).toHaveAttribute("data-view", "activity"); // the app's frame
    expect(screen.getByTestId("activity-back")).toHaveTextContent("Map");
    expect(screen.getByTestId("board")).toBeInTheDocument();
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument(); // fresh: no miss yet
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument();
    expect(window.__probe).toMatchObject({ id: tenFrame.demo, tier: "pictorial", state: "fresh", kind: "ten_frame_build:default", key: answerKey(tenFrameItem) });
  });

  it("opens an item as after one first-try miss: Newton's correction and the first hint rung", async () => {
    openAt(`probe=${encodeURIComponent(tenFrame.demo)}&tier=pictorial&state=miss`);
    expect(await screen.findByTestId("hint-panel", {}, { timeout: 5000 })).toHaveAttribute("data-hint-step", "nudge");
    const correction = correctionFor(gradeAnswer(tenFrameItem, missAnswer(tenFrameItem)).misconceptionTag);
    expect(correction, "the ten-frame's miss has a correction").toBeDefined();
    expect(screen.getByText(correction?.caption ?? "")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "pictorial"); // one miss keeps the tier
  });

  it("docks Newton's offer with the state offer, and Keep playing closes it", async () => {
    openAt(`probe=${encodeURIComponent(tenFrame.demo)}&tier=concrete&state=offer`);
    const offer = await screen.findByTestId("session-offer", {}, { timeout: 5000 });
    expect(offer).toHaveAttribute("data-place", offerStub(tenFrameItem).placeId);
    expect(offer).toHaveTextContent(offerStub(tenFrameItem).line);
    fireEvent.click(screen.getByTestId("offer-stay"));
    expect(screen.queryByTestId("session-offer")).not.toBeInTheDocument();
  });

  it("the miss comes once the board has drawn and settled, not as it opens (Wave 1b F7)", async () => {
    openAt(`probe=${encodeURIComponent(tenFrame.demo)}&tier=pictorial&state=miss`);
    await screen.findByRole("region", { name: "activity" }, { timeout: 5000 });
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument(); // the board first, as a child sees it
    expect(await screen.findByTestId("hint-panel", {}, { timeout: 5000 })).toHaveAttribute("data-hint-step", "nudge");
  });

  it("draws the item only once the app's font is in (Wave 1b F7)", async () => {
    let fontsIn: () => void = () => {};
    const loads: string[] = [];
    const arrived = new Promise<void>((resolve) => {
      fontsIn = resolve;
    });
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: (font: string) => (loads.push(font), arrived.then(() => [])) },
    });
    try {
      openAt(`probe=${encodeURIComponent(tenFrame.demo)}&tier=pictorial&state=fresh`);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByRole("region", { name: "activity" })).not.toBeInTheDocument(); // waiting for the font
      expect(loads.sort()).toEqual(['400 1em "Atkinson Hyperlegible"', '700 1em "Atkinson Hyperlegible"']);
      fontsIn();
      expect(await screen.findByRole("region", { name: "activity" }, { timeout: 5000 })).toHaveAttribute("data-cpa-level", "pictorial");
    } finally {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("names an id that is no item, over the index", async () => {
    openAt("probe=no-such-item");
    expect(await screen.findByTestId("probe-unknown")).toHaveTextContent("no-such-item");
    expect(screen.getByTestId("probe-index")).toBeInTheDocument();
  });
});
