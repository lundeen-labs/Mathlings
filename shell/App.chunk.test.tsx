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

import App from "./App";
import ChunkBoundary from "./ChunkBoundary";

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
    expect(screen.getByTestId("activity-back")).toBeInTheDocument(); // the way back to the map stays
    await user.click(screen.getByTestId("activity-back"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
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
