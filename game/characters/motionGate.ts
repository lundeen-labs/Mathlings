/**
 * Whether characters may move. They stand still (pose changes only; blinks continue) when any of
 * these is on: the `reducedMotion` or `calm` prop, the operating system's reduced-motion setting,
 * the in-app reduce-motion switch (`html[data-reduce-motion="true"]`) or calm mode
 * (`html[data-calm="true"]`). A prop can add stillness but never removes a child's setting.
 */

import { useEffect, useState } from "react";
import { useReducedMotion } from "../../a11y/motion";

function readHtmlFlags(): boolean {
  if (typeof document === "undefined") return false;
  const html = document.documentElement;
  return html.getAttribute("data-reduce-motion") === "true" || html.getAttribute("data-calm") === "true";
}

function useHtmlStillness(): boolean {
  const [still, setStill] = useState(readHtmlFlags);
  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    setStill(readHtmlFlags());
    const observer = new MutationObserver(() => setStill(readHtmlFlags()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduce-motion", "data-calm"] });
    return () => observer.disconnect();
  }, []);
  return still;
}

export function usePoseOnly(reducedMotion?: boolean, calm?: boolean): boolean {
  const os = useReducedMotion();
  const html = useHtmlStillness();
  return reducedMotion === true || calm === true || os || html;
}
