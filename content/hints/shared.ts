import type { HintStep, HintHighlight } from "../../core/types";

/**
 * What every family's hint module builds from: the resolved rung record and the helpers more
 * than one family's copy uses. `content/hintLibrary.ts` re-exports `ResolvedHint`, so callers keep
 * importing it from there.
 */

export interface ResolvedHint {
  step: HintStep;
  /** Spoken aloud for pre-readers. */
  speech: string;
  /** On-screen text. */
  caption: string;
  /** Glyph paired with the caption (icon + color, never color alone). */
  icon: string;
  highlight?: HintHighlight;
  /** Present ONLY when step === "worked". */
  workedExample?: { steps: string[] };
}

/** Glyphs per rung — escalating from a gentle point to a fully worked example. */
const ICON: Record<HintStep, string> = {
  nudge: "👀",
  strategy: "💡",
  narrowed: "🎯",
  worked: "📝",
};

/** "1 space", "3 spaces": a count with its noun in the right number. */
export function counted(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "is" for one, "are" for more. */
export function isAre(n: number): string {
  return n === 1 ? "is" : "are";
}

export function rung(
  step: HintStep,
  speech: string,
  caption: string,
  extra?: { highlight?: HintHighlight; workedExample?: { steps: string[] } }
): ResolvedHint {
  const hint: ResolvedHint = { step, speech, caption, icon: ICON[step] };
  if (extra?.highlight) hint.highlight = extra.highlight;
  if (extra?.workedExample) hint.workedExample = extra.workedExample;
  return hint;
}

export function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
}
