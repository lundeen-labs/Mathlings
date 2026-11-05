/**
 * A numeral said aloud as the child picks it on `manipulatives/NumberChoice.tsx` (contract wave-1b.md
 * E18): a pre-reader who counted right hears the number they chose, in the voice of the guide who asked.
 *
 * Only a choice made by pointer speaks. The picker is a radio group whose arrow keys move the choice, and
 * a screen reader already reads each one ("7, radio, 7 of 10"), so a keyboard change never speaks over
 * it (the renderer passes `via`). Nothing waits on the numeral: no beat, bubble or timer reads its length.
 *
 * Every numeral line is registered in `audio/lines.ts` through {@link numeralLines}, so it enters the
 * render ledger like any other line: the numerals 1-10 in the voice of every guide that hosts a
 * `NumberChoice` kind. The lines dedupe by text and speaker, so the list does not depend on how many
 * tiles a package's picker shows. Nothing here reads a build flag (`__PROBE__`): the line exporter
 * loads this module without one.
 */

import type { ActivityOf } from "../core/types";
import { kindKey, type KindKey, type VariantOf } from "../core/kind";
import { AUDIO_FEATURE_ENABLED } from "../core/constants";
import { CONTENT } from "../content/index";
import { guideFor, JUNGLE_REGIONS, regionByType } from "../game/guides";
import { speakText } from "./narration";
import { masterVolume } from "./volume";

/** The kinds whose answer is a numeral picked on `NumberChoice`: Firefly Count, Hop Off the Log, Nest Story, Pond Reflection. */
const NUMBER_CHOICE_KINDS = ["ten_frame_build:scatter", "ten_frame_build:separate", "ten_frame_build:story", "ten_frame_build:double"] as const satisfies readonly KindKey[];

/** The numerals as they are said, 1 to 10 (a picker of more tiles does not fit beside a board on a phone). */
const NUMERAL_WORDS = ["One.", "Two.", "Three.", "Four.", "Five.", "Six.", "Seven.", "Eight.", "Nine.", "Ten."] as const;

/** The words said for a numeral: "Seven." for 7. Undefined outside 1-10 (no line is registered for it). */
export function numeralText(n: number): string | undefined {
  return Number.isInteger(n) && n >= 1 && n <= NUMERAL_WORDS.length ? NUMERAL_WORDS[n - 1] : undefined;
}

/**
 * Say a numeral the child just picked, in `speaker`'s voice. The same path as every spoken line
 * (`speakText`: the rendered clip, else the on-device voice, at `NARRATION_RATE` and the master volume),
 * and the same gating: silent when sound is off (the feature switch, or the grown-up's mute, which sets
 * the master volume to 0) and for a numeral with no registered line. Returns at once; nothing waits on it.
 */
export function speakNumeral(n: number, speaker: string): void {
  if (!AUDIO_FEATURE_ENABLED || masterVolume() <= 0) return; // sound off: no line is said
  const text = numeralText(n);
  if (text === undefined) return;
  void speakText(text, speaker);
}

/** A stand-in ten-frame item of one variant, for the region its kind lives in (`regionByType` reads only the kind). */
function sampleOf(variant: VariantOf<"ten_frame_build">): ActivityOf<"ten_frame_build"> {
  return { id: `numeral-${variant}`, type: "ten_frame_build", variant, target: 1, frames: 1, skills: [], cpa: "concrete", promptAudio: "" };
}

/**
 * Every numeral line: 1-10 in the voice of each guide who hosts a `NumberChoice` kind, read from the
 * shipped items of those kinds and, for a kind with none yet, from the region its kind lives in.
 */
export function numeralLines(): Array<{ text: string; speaker: string }> {
  const guides = new Set<string>();
  for (const kind of NUMBER_CHOICE_KINDS) {
    for (const item of CONTENT) if (kindKey(item) === kind) guides.add(guideFor(item));
    const variant = kind.slice("ten_frame_build:".length) as VariantOf<"ten_frame_build">;
    guides.add(JUNGLE_REGIONS[regionByType(sampleOf(variant))].guide);
  }
  return [...guides].sort().flatMap((speaker) => NUMERAL_WORDS.map((text) => ({ text, speaker })));
}
