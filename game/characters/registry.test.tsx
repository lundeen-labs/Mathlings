import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Character } from "./Character";
import { loadRig } from "./registry";

describe("lazy animal art", () => {
  it("holds the character's square empty while its chunk loads, then draws it", async () => {
    const { container } = render(<Character animal="zen" state="idle" size={80} label="Zen the Sloth" />);
    const placeholder = container.querySelector("svg");
    expect(placeholder?.getAttribute("data-loading")).toBe("true");
    expect(placeholder?.getAttribute("width")).toBe("80");
    expect(screen.getByRole("img", { name: "Zen the Sloth" })).toBeTruthy();
    await screen.findByRole("img", { name: "Zen the Sloth" });
    await expect
      .poll(() => container.querySelector("svg")?.getAttribute("data-loading") ?? null, { timeout: 10_000 })
      .toBeNull();
    expect(container.querySelectorAll("[data-part]").length).toBeGreaterThan(5);
  });

  it("loads each animal once and caches it", async () => {
    const [a, b] = await Promise.all([loadRig("sage"), loadRig("sage")]);
    expect(a).toBe(b);
    expect(await loadRig("sage")).toBe(a);
  });
});
