import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";

beforeEach(async () => {
  await deleteDB("mathlings");
});

/**
 * Shell smoke/integration: navigation between the ungated views (home / collection)
 * and the parental-gate-guarded grown-up area. Deliberately does not enter an
 * activity (that mounts the lazy PixiJS path, covered by the renderer unit tests).
 */
describe("App shell", () => {
  it("boots to the world map with zero initial progress", async () => {
    render(<App />);
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    const meadow = screen.getByTestId("region-number_meadow");
    expect(meadow.textContent).toMatch(/0 \/ 3/);
  });

  it("opens the collection (ungated) and returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("world-map");

    await user.click(screen.getByTestId("open-collection"));
    expect(await screen.findByTestId("collection")).toBeInTheDocument();
    expect(screen.getByTestId("collection-count").textContent).toMatch(/0 of 8/);

    await user.click(screen.getByTestId("collection-back"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("guards the grown-up area behind the parental gate; cancel returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("world-map");

    await user.click(screen.getByTestId("open-settings"));
    expect(await screen.findByTestId("parental-gate")).toBeInTheDocument();

    await user.click(screen.getByTestId("gate-cancel"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("passing the gate reaches the parent hub and then settings", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("world-map");

    await user.click(screen.getByTestId("open-settings"));
    const gate = await screen.findByTestId("parental-gate");

    // Solve the challenge by reading the rendered "a × b" question.
    const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
    expect(match).not.toBeNull();
    const product = Number(match![1]) * Number(match![2]);
    await user.type(screen.getByTestId("gate-input"), String(product));
    await user.click(screen.getByTestId("gate-submit"));

    expect(await screen.findByTestId("parent-hub")).toBeInTheDocument();

    await user.click(screen.getByTestId("parent-open-settings"));
    expect(await screen.findByTestId("settings")).toBeInTheDocument();
  });
});
