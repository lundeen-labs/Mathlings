import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, HINT_GUIDE, hostedBy } from "../game/guides";
import { isWarmUpItem } from "../shell/sessionLines";
import { landById, livePlaces } from "../story/lands";
import { TAP_ME_LINE } from "../player/guideTalk";
import { praiseFor, storyFor } from "../game/story";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { worldLines } from "../world/state"; // the World's hello, land-page and signpost lines
import frozen from "../content/__fixtures__/ids-617a3f8.json"; // the 597 items whose copy is rendered
import { allNarrationLines } from "./lines";
import { numeralLines } from "./numerals";
import { kindKey, tiersFor } from "../core/kind";
import { PRODUCIBLE_STRATEGIES } from "../content/kinds";
import { COUNT_ON } from "../player/wave1bSamples";
import { answeredOnPad } from "../manipulatives/abstractSentence";
import type { Activity } from "../core/types";

/** A spatial item played only as its number sentence on the pad: it never shows a board. */
const sentenceOnly = (item: Activity) => answeredOnPad(item) && tiersFor(item).every((t) => t === "abstract");
import { narrationLineId, normalizeNarrationText } from "./lineId";

// Vitest runs from the repo root (the single shared config lives there).
const root = process.cwd();

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8")) as T;
}

describe("narrationLineId", () => {
  it("is stable: the same text always has the same id", () => {
    expect(narrationLineId("Put 7 berries in my basket.")).toBe(narrationLineId("Put 7 berries in my basket."));
  });

  it("ignores cosmetic whitespace", () => {
    expect(normalizeNarrationText("  Look   again.\n")).toBe("Look again.");
    expect(narrationLineId("  Look   again.\n")).toBe(narrationLineId("Look again."));
  });

  it("separates different text, including a one-character change", () => {
    expect(narrationLineId("Make 7.")).not.toBe(narrationLineId("Make 8."));
  });

  it("separates the same words said by two animals (each has its own voice)", () => {
    expect(narrationLineId("Hello!", "beaker")).not.toBe(narrationLineId("Hello!", "rhythm"));
    expect(narrationLineId("Hello!", "beaker")).toBe(narrationLineId(" Hello! ", "beaker"));
  });

  it("is a short, file-safe token", () => {
    expect(narrationLineId("anything")).toMatch(/^n[0-9a-f]{14}$/);
  });
});

describe("allNarrationLines", () => {
  const lines = allNarrationLines();
  const jungle = landById("jungle");
  const junglePlaces = jungle ? livePlaces(jungle) : []; // the places that host warm-ups

  it("lists each distinct line once, with an id that matches its text", () => {
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length);
    for (const line of lines) {
      expect(line.text).toBe(normalizeNarrationText(line.text));
      expect(line.id).toBe(narrationLineId(line.text, line.speaker));
      expect(line.kinds.length).toBeGreaterThan(0);
    }
  });

  it("covers everything a child can hear for every item the session serves", () => {
    const ids = new Set(lines.map((line) => line.id));
    const heard = (text: string, speaker: string) => ids.has(narrationLineId(text, speaker));
    for (const item of CONTENT) {
      const guide = guideFor(item);
      // At every tier the item is drawn at (`clampTier` keeps the drawn tier inside `tiersFor`): a double
      // played only as its sentence never says its concrete ask (F7's scratch landing).
      for (const level of tiersFor(item)) {
        expect(heard(storyFor(item, level).ask, guide), `${level} ask for ${item.id}`).toBe(true);
        expect(heard(praiseFor(item, true, level), guide), `${level} first-try praise for ${item.id}`).toBe(true);
        expect(heard(praiseFor(item, false, level), guide), `${level} retry praise for ${item.id}`).toBe(true);
      }
      expect(heard(TAP_ME_LINE, guide), `the guide's "tap me" offer for ${item.id}`).toBe(true); // spoken after quiet time
      if (!sentenceOnly(item)) {
        for (const [rung, hint] of Object.entries(hintsFor(item))) {
          expect(heard(hint.speech, HINT_GUIDE), `${rung} hint for ${item.id}`).toBe(true);
        }
      }
    }
    for (const correction of Object.values(CORRECTIONS)) {
      expect(heard(correction.speech, HINT_GUIDE), `correction ${correction.tag}`).toBe(true);
    }
    for (const beat of allStoryBeats()) expect(heard(beatSpeech(beat), beat.speaker), `story ${beat.key}`).toBe(true);
    for (const line of worldLines()) expect(heard(line.text, line.speaker), `world line "${line.text}" by ${line.speaker}`).toBe(true); // every World line, in its host's voice
  });

  it("leaves out the board rungs of an item played only as its sentence: nobody would hear them", () => {
    const sentenceOnlyItems = CONTENT.filter(sentenceOnly);
    expect(sentenceOnlyItems.length).toBeGreaterThan(0); // Mystery Stone's "? − 1 = 5"
    const boardSaid = new Set(CONTENT.filter((item) => !sentenceOnly(item)).flatMap((item) => Object.values(hintsFor(item)).map((h) => h.speech)));
    const ids = new Set(lines.map((line) => line.id));
    for (const item of sentenceOnlyItems) {
      for (const hint of Object.values(hintsFor(item))) {
        if (!boardSaid.has(hint.speech)) expect(ids.has(narrationLineId(hint.speech, HINT_GUIDE)), `${item.id}: "${hint.speech}"`).toBe(false);
      }
    }
  });

  it("lists the World's lines in their hosts' voices, tagged world", () => {
    const byId = new Map(lines.map((line) => [line.id, line])); // every line by id
    expect(byId.get(narrationLineId("This way to Word Waterfall, for reading!", "newton"))?.kinds).toContain("world"); // Newton at the Jungle's east arrow
    expect(byId.get(narrationLineId("Newton is still painting this land!", "echo"))?.kinds).toContain("world"); // Echo on Word Waterfall's page
    expect(byId.get(narrationLineId("This way to Coral Reef, for math!", "newton"))?.speaker).toBe("newton"); // Shelly is not drawn yet, so Newton speaks for her land
    expect(lines.filter((line) => line.kinds.includes("world"))).toHaveLength(47); // 52 World lines, 47 different (a host says the same words at two arrows of one land)
  });

  it("lists the numerals a picked NumberChoice tile says, 1 to 10 in each numeral-choice guide's voice, tagged numeral", () => {
    const byId = new Map(lines.map((line) => [line.id, line]));
    for (const { text, speaker } of numeralLines()) {
      expect(byId.get(narrationLineId(text, speaker))?.kinds, `${speaker}: ${text}`).toContain("numeral");
    }
    const numerals = lines.filter((line) => line.kinds.includes("numeral"));
    expect(numerals.map((l) => `${l.speaker}:${l.text}`).sort()).toEqual(numeralLines().map((l) => `${l.speaker}:${l.text}`).sort());
    expect(numerals).toHaveLength(30); // Beaker, Rhythm and Zen; no line of these words is said otherwise
    expect(new Set(numerals.map((l) => l.speaker))).toEqual(new Set(["beaker", "rhythm", "zen"]));
  });

  it("is deterministic, so a re-run writes an identical file", () => {
    expect(allNarrationLines()).toEqual(lines);
  });

  it("lists every warm-up's ask on each board it can be hosted on, in the item's own guide's voice", () => {
    const ids = new Set(lines.map((line) => line.id));
    let named = 0; // asks that change with the board
    for (const place of junglePlaces) {
      for (const item of CONTENT.filter((c) => isWarmUpItem(c, place.warmUp))) {
        const ask = storyFor(hostedBy(item, place.id)).ask; // as the child hears it there
        expect(ids.has(narrationLineId(ask, guideFor(item))), `${item.id} at ${place.id}: ${ask}`).toBe(true);
        if (ask !== storyFor(item).ask) named++;
      }
    }
    expect(named).toBeGreaterThan(0);
    const hosted = lines.filter((line) => line.kinds.includes("hosted"));
    expect(hosted.length).toBe(named); // each a line of its own, none an item's own ask
    for (const line of hosted) expect(line.text, line.text).not.toMatch(/\bmy (basket|raft|crate)\b/); // never "my" board in another guide's voice
  });

  it("tags each line with the source that speaks it", () => {
    const first = CONTENT[0];
    const byId = new Map(lines.map((line) => [line.id, line]));
    const guide = guideFor(first);
    expect(byId.get(narrationLineId(storyFor(first).ask, guide))?.kinds).toContain("ask");
    expect(byId.get(narrationLineId(TAP_ME_LINE, guide))?.kinds).toContain("nudge"); // the guide's offer to explain again
    expect(byId.get(narrationLineId(praiseFor(first, false), guide))?.kinds).toContain("praise");
    expect(byId.get(narrationLineId(hintsFor(first).nudge.speech, HINT_GUIDE))?.kinds).toContain("hint");
    const [correction] = Object.values(CORRECTIONS);
    expect(byId.get(narrationLineId(correction.speech, HINT_GUIDE))?.kinds).toContain("correction");
  });

  it("lists the praise for every strategy a kind can name, at every tier, first try and after a miss", () => {
    const check = (items: readonly Activity[], set: readonly { id: string }[]) => {
      const ids = new Set(set.map((line) => line.id));
      let named = 0;
      for (const item of items) {
        for (const strategy of PRODUCIBLE_STRATEGIES[kindKey(item)] ?? []) {
          for (const level of tiersFor(item)) {
            for (const firstTry of [true, false]) {
              named += 1;
              const praise = praiseFor(item, firstTry, level, strategy);
              expect(ids.has(narrationLineId(praise, guideFor(item))), `${item.id} ${level} ${strategy}: "${praise}"`).toBe(true);
            }
          }
        }
      }
      return named;
    };
    check(CONTENT, lines); // binding once a kind with strategies has items
    // Count On From the Bigger has none yet: its synthetic item's five starts, two tiers, two outcomes.
    expect(check([COUNT_ON], allNarrationLines([COUNT_ON]))).toBe(5 * 2 * 2);
  });

  it("accepts an explicit item list", () => {
    const sample = allNarrationLines([CONTENT[0]]);
    expect(sample.length).toBeGreaterThan(0);
    expect(sample.length).toBeLessThan(lines.length);
  });
});

// The pipeline guards. The sprite is rendered only on Tyler's machine (npm run narration:build), so
// a new line cannot be given a clip anywhere else. It goes in the pending-render ledger instead
// (scripts/narration/pending.json, written by npm run narration:lines) and plays in the on-device
// voice until the next render (audio/narration.ts speakText falls back). These tests keep that
// ledger honest: every line without a clip is listed, every listed line really has none, and the
// sprite never holds a clip for text the app no longer says. See scripts/narration/PIPELINE.md.
describe("narration pipeline outputs", () => {
  const lines = allNarrationLines();
  const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json"); // the lines the sprite holds
  const pending = readJson<{ ids: string[] }>("scripts/narration/pending.json").ids; // the lines waiting to be rendered
  const pendingIds = new Set(pending);
  const sprited = lines.filter((line) => !pendingIds.has(line.id)); // the lines the sprite must hold now

  it("scripts/narration/lines.json is the current line list", () => {
    const written = readJson<{ lines: unknown }>("scripts/narration/lines.json");
    expect(written.lines).toEqual(lines);
  });

  it("scripts/narration/pending.json is sorted and lists each id once", () => {
    expect(pending).toEqual([...new Set(pending)].sort());
  });

  it("every line the sprite has no clip for is in the pending-render ledger", () => {
    const missing = lines.filter((line) => !Object.hasOwn(manifest, line.id) && !pendingIds.has(line.id));
    expect(
      missing.map((line) => `${line.speaker}: ${line.text}`),
      `${missing.length} lines have no clip and are not pending; run npm run narration:lines`,
    ).toEqual([]);
  });

  it("every pending id is a line the app says that really has no clip (no stale ledger entries)", () => {
    const known = new Set(lines.map((line) => line.id));
    expect(pending.filter((id) => !known.has(id)), "pending ids the app no longer says; run npm run narration:lines").toEqual([]);
    expect(pending.filter((id) => Object.hasOwn(manifest, id)), "pending ids that are already rendered; run npm run narration:lines").toEqual([]);
  });

  it("every manifest entry is a real clip: starts inside the file, has a length, and does not overlap the next", () => {
    const clips = Object.values(manifest).sort((a, b) => a[0] - b[0]);
    expect(clips.length).toBeGreaterThanOrEqual(sprited.length); // at least one clip per line it must hold
    for (let i = 0; i < clips.length; i++) {
      const [start, duration] = clips[i];
      expect(start).toBeGreaterThanOrEqual(0);
      expect(duration).toBeGreaterThan(0);
      if (i + 1 < clips.length) expect(start + duration).toBeLessThanOrEqual(clips[i + 1][0]);
    }
  });

  it("the manifest holds no clip for text the app no longer says", () => {
    const known = new Set(lines.map((line) => line.id));
    expect(Object.keys(manifest).filter((id) => !known.has(id))).toEqual([]);
  });
});

// The copy-stability guard. The 597 items of 617a3f8 (content/__fixtures__/ids-617a3f8.json) all have
// rendered clips. Their ask, praise, nudge and hint lines, and who says them, must stay exactly as
// rendered: a changed word or speaker on a shared line would not orphan the old clip (other items
// still say it), so only this test notices. New kinds add copy of their own; legacy copy never moves.
describe("legacy item copy is frozen", () => {
  const ITEM_KINDS = new Set(["ask", "nudge", "praise", "hint"]); // the lines an item itself speaks
  const frozenIds = new Set(frozen.ids);
  const legacyItems = CONTENT.filter((item) => frozenIds.has(item.id));
  const legacyLines = allNarrationLines(legacyItems).filter((line) => line.kinds.some((kind) => ITEM_KINDS.has(kind)));
  const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");

  it("covers every frozen item", () => {
    expect(legacyItems).toHaveLength(frozen.ids.length);
    expect(legacyLines.length).toBeGreaterThan(4000);
  });

  it("every line a frozen item says, in its speaker's voice, is a rendered clip", () => {
    const moved = legacyLines.filter((line) => !Object.hasOwn(manifest, line.id));
    expect(
      moved.map((line) => `${line.speaker}: ${line.text}`),
      `${moved.length} legacy item lines changed text or speaker; keep legacy copy byte-identical`,
    ).toEqual([]);
  });
});
