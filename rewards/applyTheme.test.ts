/**
 * Tests for applyTheme: a known theme sets data-theme to its id without the "theme." prefix, the
 * default theme and unknown ids remove the attribute, and every catalogue theme has a token set
 * in a11y/themes.css.
 */

import { describe, it, expect } from "vitest"; // the test API, imported explicitly as the repo does
import { readFileSync } from "node:fs"; // reads the theme stylesheet
import { join } from "node:path"; // builds its path
import { applyTheme, DEFAULT_THEME_ID, themeAttribute } from "./applyTheme"; // the helpers under test
import { THEMES } from "./rewardCatalog"; // every theme item

describe("themeAttribute", () => {
  it("strips the theme. prefix for known themes", () => {
    expect(themeAttribute("theme.autumn")).toBe("autumn"); // a decorative theme
    expect(themeAttribute("theme.high_contrast")).toBe("high_contrast"); // an always-owned theme
  });

  it("gives null for the default theme and for unknown ids", () => {
    expect(themeAttribute(DEFAULT_THEME_ID)).toBeNull(); // default: no attribute
    expect(themeAttribute("theme.made_up")).toBeNull(); // not in the catalogue
    expect(themeAttribute("background.journey")).toBeNull(); // another kind's id
  });
});

describe("applyTheme", () => {
  it("sets data-theme on <html> by default", () => {
    expect(applyTheme("theme.starry_night")).toBe("starry_night"); // reports what it wrote
    expect(document.documentElement.dataset.theme).toBe("starry_night"); // the page is marked
    applyTheme(DEFAULT_THEME_ID); // back to default
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false); // the attribute is gone
  });

  it("writes to a given element and removes the attribute for unknown ids", () => {
    const root = document.createElement("div"); // a stand-in for <html>
    applyTheme("theme.calm", root); // switch on calm
    expect(root.getAttribute("data-theme")).toBe("calm"); // marked calm
    expect(applyTheme("theme.not_real", root)).toBeNull(); // an unknown id applies nothing
    expect(root.hasAttribute("data-theme")).toBe(false); // and clears the old theme
  });

  it("every catalogue theme that applyTheme can write has a token set in a11y/themes.css", () => {
    const css = readFileSync(join(__dirname, "..", "a11y", "themes.css"), "utf8"); // the theme stylesheet
    for (const t of THEMES) {
      const value = themeAttribute(t.id) ?? "default"; // the default theme's block is keyed "default"
      expect(css, t.id).toContain(`html[data-theme="${value}"]`); // its selector is present
    }
  });
});
