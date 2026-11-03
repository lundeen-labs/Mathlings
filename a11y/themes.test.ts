/**
 * Guards for a11y/themes.css: each theme block overrides exactly the --color-jg-* tokens that the
 * @theme in src/index.css defines, the default block restates those values, and every theme keeps
 * text readable (WCAG 2.2 AA, 4.5:1): ink on white and on every light fill, canopy and bark on white.
 */

import { describe, it, expect } from "vitest"; // the test API, imported explicitly as the repo does
import { readFileSync } from "node:fs"; // reads the stylesheets
import { join } from "node:path"; // builds their paths

/** The theme stylesheet's text. */
const THEMES_CSS = readFileSync(join(__dirname, "themes.css"), "utf8"); // a11y/themes.css

/** The app's main stylesheet's text, which holds the @theme tokens. */
const INDEX_CSS = readFileSync(join(__dirname, "..", "src", "index.css"), "utf8"); // src/index.css

/** The theme names the stylesheet must define: one per THEMES item that changes colours. */
const THEME_NAMES = ["default", "calm", "high_contrast", "rainy_season", "starry_night", "festival", "autumn"]; // zero-mock-ok: the catalogue's theme ids without the prefix

/** The fills ink text sits on (cards, buttons, banners). */
const LIGHT_FILLS = ["purple", "orange", "sky", "lemon", "mint", "coral", "lavender", "peach", "aqua", "lightRed", "teal", "turquoise", "golden"]; // zero-mock-ok: token names, not data

/** The WCAG AA minimum contrast for normal text. */
const AA_TEXT = 4.5; // 4.5:1

/**
 * Reads every `--color-jg-<name>: #hex;` declaration in a block of CSS. Input: the CSS text.
 * Returns a map of token name to lower-case hex. Changes nothing.
 */
function jgTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>(); // name -> hex
  for (const m of css.matchAll(/--color-jg-([A-Za-z]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) tokens.set(m[1], m[2].toLowerCase()); // each declaration
  return tokens; // all tokens found
}

/**
 * The body of one `html[data-theme="<name>"] { ... }` block. Input: the theme name. Returns the
 * text between the braces, or an empty string when the block is missing. Changes nothing.
 */
function themeBlock(name: string): string {
  const match = THEMES_CSS.match(new RegExp(`html\\[data-theme="${name}"\\]\\s*\\{([^}]*)\\}`)); // the block for this theme
  return match ? match[1] : ""; // its declarations
}

/**
 * The relative luminance of a colour (WCAG 2.2 definition). Input: "#rrggbb". Returns 0 (black) to 1 (white).
 */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); // red, green, blue from 0 to 1
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); // undo the sRGB curve
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]; // weight by how bright each channel looks
}

/**
 * The WCAG contrast ratio of two colours. Inputs: two "#rrggbb" colours. Returns 1 to 21.
 */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); // lighter first
  return (hi + 0.05) / (lo + 0.05); // the WCAG formula
}

describe("a11y/themes.css", () => {
  const base = jgTokens(INDEX_CSS.slice(INDEX_CSS.indexOf("@theme"), INDEX_CSS.indexOf("}", INDEX_CSS.indexOf("@theme")))); // the @theme tokens

  it("the @theme in src/index.css defines the jungle tokens the themes override", () => {
    expect(base.size).toBe(16); // the sixteen --color-jg-* tokens
  });

  it.each(THEME_NAMES)("%s overrides every --color-jg-* token and nothing the app does not define", (name) => {
    const block = themeBlock(name); // this theme's declarations
    expect(block, `${name} block missing`).not.toBe(""); // the block exists
    const tokens = jgTokens(block); // its colours
    expect([...tokens.keys()].sort()).toEqual([...base.keys()].sort()); // the same set of names as @theme
    const otherProps = [...block.matchAll(/(--[A-Za-z-]+)\s*:/g)].map((m) => m[1]).filter((p) => !p.startsWith("--color-jg-")); // any non-jungle property
    expect(otherProps).toEqual([]); // only jungle tokens are overridden
  });

  it("the default block restates the @theme values exactly", () => {
    expect(jgTokens(themeBlock("default"))).toEqual(base); // the same colours as src/index.css
  });

  it.each(THEME_NAMES)("%s keeps text readable at WCAG AA", (name) => {
    const t = jgTokens(themeBlock(name)); // this theme's colours
    const failures: string[] = []; // every pair under 4.5:1
    const check = (fg: string, bg: string, label: string) => {
      const ratio = contrast(fg, bg); // the pair's contrast
      if (ratio < AA_TEXT) failures.push(`${label} ${ratio.toFixed(2)}:1`); // record a failure
    };
    check(t.get("ink")!, "#ffffff", "ink on white"); // text on white cards
    for (const fill of LIGHT_FILLS) check(t.get("ink")!, t.get(fill)!, `ink on ${fill}`); // text on every fill
    check(t.get("canopy")!, "#ffffff", "canopy on white"); // canopy text on white
    check(t.get("bark")!, "#ffffff", "bark on white"); // bark text on white
    expect(failures, failures.join(", ")).toEqual([]); // no pair below AA
  });
});
