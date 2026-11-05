import { useEffect, useMemo, useState } from "react";
import { CONTENT } from "../../content/index";
import { kindKey } from "../../core/kind";
import { AUDIO_FEATURE_ENABLED } from "../../core/constants";
import { useReducedMotion } from "../../a11y/motion";
import { SoundButton } from "../../audio/VolumeControl";
import { setMasterVolume } from "../../audio/volume";
import { regionVariant } from "../../game/environment";
import { regionOf } from "../../game/guides";
import { DEFAULT_SETTINGS } from "../../settings/settings";
import ActivityFrame from "../ActivityFrame";
import { useDocumentFlags } from "../documentFlags";
import type { PlayOffer } from "../PlayScreen";
import { type AnswerKey, answerKey } from "../../player/kernel";
import { missAnswer, offerStub, type ProbeKind, type ProbeQuery, probeKinds, readProbeQuery } from "./probeKinds";

/**
 * The kind probe (contract `docs/curriculum/delivery/wave-1b.md` E23, F6): a route only the MATHLINGS_PROBE=1
 * build has (`src/main.tsx`), which opens any item at any tier in the play screen a child sees, in one of
 * three states:
 *   `?probe=<id>&tier=<cpa>&state=fresh`  the item just opened (the guide's ask up), as a session's first item
 *   `…&state=miss`                        as after one first-try miss (`ActivityPlayer` `missedWith`): Newton's
 *                                         correction and hint up
 *   `…&state=offer`                       with Newton's offer docked (a stub naming the longest place name)
 * `?probe` alone lists the kinds. Either way `window.__probeKinds` holds, for every shipped kind and tier,
 * the demonstration rung and two more items along its ladder (`probeKinds`), and `window.__probe` what is
 * open, for `npm run check:kinds` and `npm run e2e:kinds` to read. Nothing is saved: the probe opens no
 * database and no session.
 *
 * The frame and the player are the app's own (`shell/ActivityFrame.tsx`, `shell/PlayScreen.tsx`), with a
 * fresh profile's settings: no calm mode, the device's motion request, the sound on at the default volume
 * (silent while `AUDIO_FEATURE_ENABLED` is off). The tier is the session's override (`cpa`), clamped to what
 * the item can draw; the screen's `data-cpa-level` says which tier is on screen.
 */

/** What the probe has open, for the measurement scripts. */
interface ProbeOpen extends ProbeQuery {
  /** The item's kind, or null when the id names no item (or for the index). */
  kind: string | null;
  /** The item's answer key (`player/kernel.ts` `answerKey`), so an e2e spec can play it; null with no item. */
  key: AnswerKey | null;
}

declare global {
  interface Window {
    /** Every shipped kind at every tier it is drawn at, with the items that stand for it. */
    __probeKinds?: ProbeKind[];
    /** What the probe has open. */
    __probe?: ProbeOpen;
  }
}

export default function ProbeView() {
  const query = useMemo(() => readProbeQuery(window.location.search), []);
  const kinds = useMemo(() => probeKinds(), []);
  const activity = useMemo(() => (query.id === null ? undefined : CONTENT.find((a) => a.id === query.id)), [query.id]);
  useEffect(() => {
    window.__probeKinds = kinds;
    window.__probe = { ...query, kind: activity ? kindKey(activity) : null, key: activity ? answerKey(activity) : null };
  }, [activity, kinds, query]);

  // A fresh profile's settings, as `shell/App.tsx` reads them before anything is saved.
  const osReducedMotion = useReducedMotion();
  const reducedMotion = (osReducedMotion && !DEFAULT_SETTINGS.playMotion) || DEFAULT_SETTINGS.reducedMotion;
  const calm = DEFAULT_SETTINGS.calmMode;
  useDocumentFlags(calm, reducedMotion, DEFAULT_SETTINGS.playMotion);
  const [sound, setSound] = useState({ on: DEFAULT_SETTINGS.audio, volume: DEFAULT_SETTINGS.volume });
  useEffect(() => {
    setMasterVolume(sound.on ? sound.volume : 0);
  }, [sound]);

  // A finished item opens again, fresh, so the screen never empties; the offer goes when it is answered.
  const [serial, setSerial] = useState(0);
  const [offerOpen, setOfferOpen] = useState(query.state === "offer");
  const missedWith = useMemo(() => (activity && query.state === "miss" ? missAnswer(activity) : undefined), [activity, query.state]);

  if (!activity) return <ProbeIndex kinds={kinds} unknown={query.id} />;

  const offer: PlayOffer | null = offerOpen ? { offer: offerStub(activity), onGo: () => setOfferOpen(false), onStay: () => setOfferOpen(false) } : null;
  const soundButton = AUDIO_FEATURE_ENABLED ? <SoundButton on={sound.on} volume={sound.volume} onChange={setSound} /> : null;
  return (
    <ActivityFrame
      background={undefined} // a fresh profile has chosen no background: the place's own painting
      variant={regionVariant(regionOf(activity))}
      calm={calm}
      reducedMotion={reducedMotion}
      speak={AUDIO_FEATURE_ENABLED && sound.on}
      soundButton={soundButton}
      onBack={() => window.location.assign(`${window.location.pathname}?probe`)} // "← Map": the probe's index
      celebration={[]}
      owned={new Set()}
      playKey={`${serial}:${activity.id}`}
      play={{
        activity,
        reducedMotion,
        audioEnabled: AUDIO_FEATURE_ENABLED && sound.on,
        calmMode: calm,
        firstOfSession: serial === 0, // the first item of a session: the guide waves hello
        masteredBy: () => false,
        onComplete: () => setSerial((n) => n + 1),
        cpa: query.tier,
        offer,
        missedWith: serial === 0 ? missedWith : undefined,
      }}
    />
  );
}

/**
 * `?probe` alone, or an id that names no item: every kind and tier, each with links to its items' states.
 * Styled inline, not with utility classes: Tailwind reads every source file, so a class used only here would
 * still be added to the shipped stylesheet.
 */
function ProbeIndex({ kinds, unknown }: { kinds: readonly ProbeKind[]; unknown: string | null }) {
  const link = (id: string, tier: string, state: string) => `?probe=${encodeURIComponent(id)}&tier=${tier}&state=${state}`;
  return (
    <main data-testid="probe-index" style={{ maxWidth: "48rem", margin: "0 auto", padding: "1.5rem" }}>
      <h1>Kind probe</h1>
      {unknown !== null && (
        <p role="alert" data-testid="probe-unknown">
          No item has the id {unknown}.
        </p>
      )}
      <ul>
        {kinds.map((k) => (
          <li key={`${k.kind} ${k.tier}`} data-kind={k.kind} data-tier={k.tier} style={{ marginBottom: "0.5rem" }}>
            <strong>
              {k.kind} at {k.tier}:
            </strong>{" "}
            {[k.demo, ...k.more].map((id) => (
              <span key={id} style={{ marginRight: "0.75rem" }}>
                {id} (<a href={link(id, k.tier, "fresh")}>fresh</a>, <a href={link(id, k.tier, "miss")}>miss</a>,{" "}
                <a href={link(id, k.tier, "offer")}>offer</a>)
              </span>
            ))}
          </li>
        ))}
      </ul>
    </main>
  );
}
