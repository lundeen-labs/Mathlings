import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import { openMathlingsDB, putSetting } from "../persistence/db";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "../settings/settings";

// The board screens' chunk fails to load (a dropped request on the web build): the play path must show a
// calm card with "Try again", and "← Map" must still stand, never a blank page (wave review, 2026-11-04).
vi.mock("./boardScreens", () => {
  throw new Error("Failed to fetch dynamically imported module: /assets/boardScreens.js");
});
vi.mock("../audio/speakWithName", () => ({ speakTextWithName: () => Promise.resolve() }));
vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  return { ...actual, speakText: vi.fn(() => Promise.resolve()) };
});

import App from "./App";
import ChunkBoundary from "./ChunkBoundary";
import { speakText } from "../audio/narration";
import { CHUNK_FAILED_LINE, CHUNK_FAILED_SPEAKER } from "./chunkLine";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("a lazy screen that fails to load", () => {
  it("leaves the play screen with a Try again card and the Map button, not a blank page", async () => {
    const user = userEvent.setup();
    const db = await openMathlingsDB();
    await putSetting(db, SETTINGS_KEY, { ...DEFAULT_SETTINGS, placementDone: true, reducedMotion: true });
    await putSetting(db, "nameAsked", true);
    db.close();
    render(<App />);
    await user.click(await screen.findByTestId("region-number_meadow"));
    expect(await screen.findByTestId("chunk-failed")).toBeInTheDocument();
    expect(screen.getByTestId("chunk-retry")).toHaveAccessibleName("Try again");
    // Fix-verify, 2026-11-05: focus was left on the page (the station tapped had gone)
    expect(document.activeElement).toBe(screen.getByTestId("chunk-retry"));
    expect(screen.getByTestId("activity-back")).toBeInTheDocument(); // the way back to the map stays
    await user.click(screen.getByTestId("activity-back"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("says its words aloud with sound on, and stays silent with sound off (voice-first, fix-verify 2026-11-05)", () => {
    const Broken = () => {
      throw new Error("chunk failed");
    };
    vi.spyOn(console, "error").mockImplementation(() => {}); // React reports the caught error
    vi.mocked(speakText).mockClear();
    const quiet = render(
      <ChunkBoundary onRetry={vi.fn()}>
        <Broken />
      </ChunkBoundary>,
    );
    expect(speakText).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByTestId("chunk-retry")); // focus moves there either way
    quiet.unmount();
    render(
      <ChunkBoundary onRetry={vi.fn()} speak>
        <Broken />
      </ChunkBoundary>,
    );
    expect(speakText).toHaveBeenCalledWith(CHUNK_FAILED_LINE, CHUNK_FAILED_SPEAKER);
  });

  it("Try again runs the retry it is given (the app reloads by default)", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    const Broken = () => {
      throw new Error("chunk failed");
    };
    vi.spyOn(console, "error").mockImplementation(() => {}); // React reports the caught error
    render(
      <ChunkBoundary onRetry={retry}>
        <Broken />
      </ChunkBoundary>,
    );
    await user.click(screen.getByTestId("chunk-retry"));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
