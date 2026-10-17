/**
 * Which kind of input the child used last: the keyboard (or a switch or screen reader driving it)
 * or a pointer. The celebration beat ends by itself for pointer play, but waits for "Keep going"
 * when the child is on the keyboard, so nobody using assistive technology is timed out of reading
 * the praise.
 */

let last: "keyboard" | "pointer" = "pointer";

if (typeof document !== "undefined") {
  document.addEventListener(
    "keydown",
    (e) => {
      if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) last = "keyboard";
    },
    true,
  );
  document.addEventListener("pointerdown", () => (last = "pointer"), true);
}

export function lastInputWasKeyboard(): boolean {
  return last === "keyboard";
}
