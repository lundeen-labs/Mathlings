/**
 * Applying a chosen colour theme (expansion plan §4, "Colours"): turns a THEMES item id from
 * `rewardCatalog.ts` into the `data-theme` attribute on `<html>` that `a11y/themes.css` keys on.
 * The default theme removes the attribute, so the app falls back to the `@theme` tokens in
 * `src/index.css`. Unknown ids also remove it, so a stale saved choice can never leave the app
 * in a colour set that does not exist.
 */

import { THEMES } from "./rewardCatalog"; // every theme item a child can choose

/** The prefix every theme id carries in the catalogue ("theme.autumn"). */
const THEME_ID_PREFIX = "theme."; // stripped to get the data-theme value

/** The catalogue id of the default theme, which shows the app's own colours. */
export const DEFAULT_THEME_ID = "theme.default"; // the theme used when nothing is chosen

/**
 * The `data-theme` value for a theme id. Input: a catalogue theme id. Returns the id without its
 * `theme.` prefix ("theme.autumn" gives "autumn"), or null for the default theme or an id that is
 * not a THEMES item (both mean "no attribute"). Changes nothing.
 */
export function themeAttribute(themeId: string): string | null {
  if (themeId === DEFAULT_THEME_ID) return null; // the default colours need no attribute
  if (!THEMES.some((t) => t.id === themeId)) return null; // an unknown id falls back to the default colours
  return themeId.slice(THEME_ID_PREFIX.length); // "theme.starry_night" -> "starry_night"
}

/**
 * Applies a theme to the page. Inputs: a catalogue theme id and the element to mark (the document's
 * `<html>` by default; tests may pass their own element). Sets `data-theme` on that element, or
 * removes it for the default theme and for unknown ids. Returns the value written, or null when the
 * attribute was removed. Side effect: changes the element's `data-theme` attribute, which restyles
 * every `--color-jg-*` utility through `a11y/themes.css`.
 */
export function applyTheme(themeId: string, root: HTMLElement = document.documentElement): string | null {
  const value = themeAttribute(themeId); // what the attribute should say, or null for none
  if (value === null) delete root.dataset.theme; // default or unknown: back to the @theme colours
  else root.dataset.theme = value; // a known theme: switch its token set on
  return value; // tell the caller what was applied
}
