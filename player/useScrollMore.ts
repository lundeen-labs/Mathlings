import { useLayoutEffect, useState } from "react";

/** Whether a box's content runs past its bottom, and whether some of it is still below what is shown. */
export interface ScrollMore {
  /** The content is taller than the box: the box scrolls (and must take keyboard focus to be scrolled by keys). */
  scrolls: boolean;
  /** Some of the content is still below the part shown (it scrolls and is not scrolled to its end). */
  more: boolean;
}

const NONE: ScrollMore = { scrolls: false, more: false };

/** How far (CSS px) the content may pass the box's bottom before it counts: layout rounds to whole pixels. */
const SLACK_PX = 1;

/**
 * Whether the box `el` scrolls, and whether some of its content is still below the part shown (`ScrollMore`), kept
 * up to date as the box or any of its children resizes and as it is scrolled. Newton's words docked on a sideways
 * phone use it (`player/ActivityPlayer.tsx`): a box that scrolls takes keyboard focus, so a keyboard child can
 * scroll it (WCAG 2.1.1), and shows a small "more below" cue while there is more below. `active` false (the words are
 * not docked) reads nothing and reports neither. `contentKey` changes whenever the box's children change (a new
 * rung, Zen's breath), so the new children are observed. Reads layout only; changes nothing in the page.
 */
export function useScrollMore(el: HTMLElement | null, active: boolean, contentKey: string): ScrollMore {
  const [state, setState] = useState<ScrollMore>(NONE);
  useLayoutEffect(() => {
    if (!active || el === null) {
      setState((prev) => (prev.scrolls || prev.more ? NONE : prev));
      return;
    }
    const read = () => {
      const over = el.scrollHeight - el.clientHeight; // how far the content passes the box's bottom
      const scrolls = over > SLACK_PX;
      const more = scrolls && el.scrollTop + el.clientHeight < el.scrollHeight - SLACK_PX;
      setState((prev) => (prev.scrolls === scrolls && prev.more === more ? prev : { scrolls, more }));
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
    if (ro) {
      ro.observe(el);
      for (const child of el.children) ro.observe(child);
    }
    return () => {
      el.removeEventListener("scroll", read);
      ro?.disconnect();
    };
  }, [el, active, contentKey]);
  return state;
}
