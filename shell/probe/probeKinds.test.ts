import { describe, it, expect } from "vitest";
import { CONTENT } from "../../content/index";
import { KIND_META } from "../../content/kinds";
import { correctionFor } from "../../content/misconceptions";
import { ALL_KINDS, KIND_TIERS, kindKey, tiersFor } from "../../core/kind";
import type { Activity } from "../../core/types";
import { kindLadders, skillLadders } from "../../mastery/evidence";
import { answerSpace } from "../../player/answerSpace";
import { gradeAnswer, keyAnswer } from "../../player/kernel";
import { REGIONS } from "../../rewards/catalog";
import { regionOf } from "../../game/guides";
import { demonstrable } from "../session";
import { offerLine, sessionLines } from "../sessionLines";
import { missAnswer, offerStub, probeKinds, readProbeQuery } from "./probeKinds";

const byId = new Map(CONTENT.map((a) => [a.id, a] as const));
const item = (id: string) => byId.get(id) as Activity;
const KINDS = probeKinds();

describe("probeKinds: what the kind probe opens for each kind and tier", () => {
  it("has every shipped kind at every tier its kind is drawn at, and no pending kind", () => {
    const shipped = ALL_KINDS.filter((k) => !KIND_META[k].pending);
    const expected = shipped.flatMap((kind) =>
      KIND_TIERS[kind].filter((tier) => CONTENT.some((a) => kindKey(a) === kind && tiersFor(a).includes(tier))).map((tier) => `${kind} ${tier}`),
    );
    expect(KINDS.map((k) => `${k.kind} ${k.tier}`)).toEqual(expected);
    expect(new Set(KINDS.map((k) => k.kind)).size).toBe(shipped.length); // every shipped kind has a tier with items
    expect(KINDS.some((k) => KIND_META[k.kind].pending)).toBe(false);
  });

  it("lists only items of the kind that are drawn at the tier, each once", () => {
    for (const k of KINDS) {
      const ids = [k.demo, ...k.more];
      expect(new Set(ids).size, `${k.kind} ${k.tier}`).toBe(ids.length);
      for (const id of ids) {
        expect(kindKey(item(id)), id).toBe(k.kind);
        expect(tiersFor(item(id)), `${id} at ${k.tier}`).toContain(k.tier);
      }
    }
  });

  it("opens each kind on the session's own demonstration rung wherever that rung is drawn", () => {
    const ladders = kindLadders(skillLadders(CONTENT), CONTENT, demonstrable);
    let checked = 0;
    for (const k of KINDS) {
      const home = item(k.demo).skills[0];
      const ladder = ladders.get(home)?.get(k.kind);
      const rung = ladder?.ids[ladder.demo];
      if (rung !== undefined && tiersFor(item(rung)).includes(k.tier)) {
        expect(k.demo, `${k.kind} ${k.tier}`).toBe(rung);
        checked += 1;
      } else {
        expect(demonstrable(item(k.demo)), `${k.kind} ${k.tier}: the nearest real example`).toBe(true);
      }
    }
    expect(checked).toBeGreaterThan(KINDS.length / 2);
  });

  it("spreads the two more items along the ladder: its middle and its hardest rung", () => {
    const ladders = kindLadders(skillLadders(CONTENT), CONTENT, demonstrable);
    for (const k of KINDS) {
      const ladder = ladders.get(item(k.demo).skills[0])?.get(k.kind);
      const drawn = (ladder?.ids ?? []).filter((id) => tiersFor(item(id)).includes(k.tier) && id !== k.demo);
      expect(k.more.length, `${k.kind} ${k.tier}`).toBe(Math.min(2, drawn.length));
      if (drawn.length >= 2) expect(k.more[1], `${k.kind} ${k.tier}`).toBe(drawn[drawn.length - 1]);
    }
  });
});

describe("missAnswer: the wrong answer the miss state opens with", () => {
  const probed = [...new Set(KINDS.flatMap((k) => [k.demo, ...k.more]))].map(item);

  it("is wrong, of the kind the item's board commits, and drawn from the answer space", () => {
    for (const a of probed) {
      const miss = missAnswer(a);
      expect(gradeAnswer(a, miss).correct, a.id).toBe(false);
      expect(miss.kind, a.id).toBe(keyAnswer(a).kind);
      expect(answerSpace(a), a.id).toContainEqual(miss);
    }
  });

  it("brings Newton's correction whenever some wrong answer of the item has one", () => {
    for (const a of probed) {
      const kind = keyAnswer(a).kind;
      const anyCorrected = answerSpace(a).some((x) => x.kind === kind && !gradeAnswer(a, x).correct && correctionFor(gradeAnswer(a, x).misconceptionTag) !== undefined);
      expect(correctionFor(gradeAnswer(a, missAnswer(a)).misconceptionTag) !== undefined, a.id).toBe(anyCorrected);
    }
  });
});

describe("offerStub: Newton's offer docked by the offer state", () => {
  it("is an offer the session can make, naming the longest such place other than the item's own", () => {
    const said = sessionLines().map((l) => l.text);
    const offered = REGIONS.filter((r) => said.includes(offerLine(r.name)));
    expect(offered.length).toBeGreaterThan(1); // so every item has one to stub
    for (const a of CONTENT.filter((_, i) => i % 50 === 0)) {
      const offer = offerStub(a);
      expect(offer.placeId, a.id).not.toBe(regionOf(a));
      expect(said, a.id).toContain(offer.line); // a line the session says, in the narration ledger
      expect(offer.line).toBe(offerLine(offer.placeName));
      expect(offer.speaker).toBe("newton");
      const others = offered.filter((r) => r.id !== regionOf(a)).map((r) => r.name.length);
      expect(offer.placeName.length, a.id).toBe(Math.max(...others));
    }
  });
});

describe("readProbeQuery", () => {
  it("reads the item, the tier and the state", () => {
    expect(readProbeQuery("?probe=fact%3A1%2B1&tier=pictorial&state=miss")).toEqual({ id: "fact:1+1", tier: "pictorial", state: "miss" });
  });

  it("opens the index for ?probe alone, at the authored tier and fresh when the rest is missing or unknown", () => {
    expect(readProbeQuery("?probe")).toEqual({ id: null, tier: undefined, state: "fresh" });
    expect(readProbeQuery("?probe=x&tier=cubist&state=asleep")).toEqual({ id: "x", tier: undefined, state: "fresh" });
  });
});
