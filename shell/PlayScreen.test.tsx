import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import PlayScreen from "./PlayScreen";
import { CONTENT } from "../content/index";
import { SHORT_SCREEN_QUERY } from "../game/viewport";
import type { SessionOffer } from "./session";

/** Answer `matches` for the short-screen query only, as a sideways phone does. */
function withShortScreen(short: boolean): () => void {
  const before = window.matchMedia;
  window.matchMedia = (query: string) =>
    ({ matches: short && query === SHORT_SCREEN_QUERY, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as unknown as MediaQueryList;
  return () => {
    window.matchMedia = before;
  };
}

const OFFER: SessionOffer = { placeId: "number_meadow", placeName: "Banana Grove", line: "Want to try Banana Grove for a bit?", speaker: "newton" };
const fact = CONTENT.find((c) => c.type === "fact_recall")!;

function playWithOffer() {
  render(
    <PlayScreen
      activity={fact}
      reducedMotion
      audioEnabled={false}
      calmMode={false}
      onComplete={vi.fn()}
      offer={{ offer: OFFER, onGo: vi.fn(), onStay: vi.fn() }}
    />,
  );
}

describe("Newton's offer docked beside the board on a sideways phone (fix-verify, 2026-11-05)", () => {
  let restore: () => void = () => {};
  afterEach(() => {
    restore();
    cleanup();
  });

  it("puts each button's picture above its words, so the words stay inside the narrow button", () => {
    restore = withShortScreen(true);
    playWithOffer();
    for (const id of ["offer-go", "offer-stay"]) {
      const button = screen.getByTestId(id);
      expect(button.className, id).toMatch(/(^|\s)flex-col(\s|$)/);
      expect(button.className, id).toMatch(/(^|\s)whitespace-nowrap(\s|$)/);
    }
    expect(screen.getByRole("button", { name: "Keep playing" })).toBe(screen.getByTestId("offer-stay")); // the picture is still not read out
  });

  it("takes taps only on its card: the note is as tall as the card, and only the card listens", () => {
    restore = withShortScreen(true);
    playWithOffer();
    const offer = screen.getByTestId("session-offer");
    expect(offer.className).toMatch(/(^|\s)self-start(\s|$)/);
    expect(screen.getByTestId("session-offer-card").className).toMatch(/(^|\s)pointer-events-auto(\s|$)/);
    expect(screen.getByTestId("board-aside").className).toMatch(/(^|\s)short:pointer-events-none(\s|$)/);
  });

  it("keeps the picture beside the words in the row above the board on a tablet", () => {
    restore = withShortScreen(false);
    playWithOffer();
    expect(screen.getByTestId("offer-stay").className).not.toMatch(/(^|\s)flex-col(\s|$)/);
  });

  it("on a phone held upright keeps the row one card tall: the buttons side by side, pictures above words, Newton out", () => {
    // At 360 x 560 the two buttons stacked, and Quick Facts' Back and Done went below the screen.
    restore = withShortScreen(false);
    playWithOffer();
    for (const id of ["offer-go", "offer-stay"]) {
      const cls = screen.getByTestId(id).className;
      expect(cls, id).toMatch(/(^|\s)max-sm:flex-1(\s|$)/);
      expect(cls, id).toMatch(/(^|\s)max-sm:flex-col(\s|$)/);
    }
    expect(screen.getByTestId("offer-go").parentElement!.className).toMatch(/(^|\s)max-sm:flex-nowrap(\s|$)/);
    expect(screen.getByTestId("session-offer").firstElementChild!.className).toMatch(/(^|\s)max-sm:hidden(\s|$)/); // Newton's picture
  });
});
