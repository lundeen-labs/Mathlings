/**
 * Tap sounds for every button, from one listener on the document (docs/plans/specs/audio-music-sfx.md section
 * 2.5, with the critique's M4 corrections to match the real markup). A `click` fires for a tap, a mouse click
 * and Enter or Space on a focused button alike, so the keyboard is covered too.
 *
 * The rules, first match wins:
 *   1. an element's `data-sfx` ("none" or an effect's name) on the target or an ancestor;
 *   2. a piece of a board (`[data-entity-id]`): nothing, its scene events speak for it (audio/sceneSfx.ts);
 *   3. not inside a control (button, [role=button], [role=switch], a link): nothing;
 *   4. a signpost (`signpost-<land>`) or a World tile (`land-<land>`, exactly a land id: never land-view,
 *      land-host, land-map or land-backdrop): nothing, the shell plays `travel`;
 *   5. a page turner: a paged grid's `-prev`/`-next`, the journal's `journal-prev-land`/`journal-next-land`, the
 *      globe: `page`;
 *   6. a guide: a control that is itself a character (`data-animal`, the guide in an activity's corner, Newton's
 *      hint button) or a painted-only area card that says its guide's hello (`data-hello`): `guide`;
 *   7. any other control: `tap`.
 */
import type { CastId } from "../game/characters/types";
import { LANDS } from "../story/lands";
import { WORLD_LANDS } from "../world/graph";
import { SFX_EVENTS, type SfxEvent } from "./soundIds";

export interface TapSound {
  event: SfxEvent;
  cast?: CastId;
}

const LAND_IDS = new Set(WORLD_LANDS.map((l) => l.id));
const PAGE_IDS = new Set(["journal-prev-land", "journal-next-land", "globe-button"]);

/** The guide of a place, by place id (every land's places, charted ones included). */
function guideOfPlace(placeId: string): CastId | undefined {
  for (const land of LANDS) for (const place of land.places) if (place.id === placeId) return place.guide.cast;
  return undefined;
}

/**
 * The sound a click should make. Input: the clicked element (the event's target). Returns the effect and, for a
 * guide, whose sting; null when the click makes no tap sound.
 */
export function classifyClick(target: Element | null): TapSound | null {
  if (!target) return null;
  const tagged = target.closest("[data-sfx]");
  if (tagged) {
    const value = tagged.getAttribute("data-sfx");
    return value && (SFX_EVENTS as readonly string[]).includes(value) ? { event: value as SfxEvent } : null;
  }
  if (target.closest("[data-entity-id]")) return null;
  const control = target.closest("button,[role=button],[role=switch],a[href]");
  if (!control || control.hasAttribute("disabled") || control.getAttribute("aria-disabled") === "true") return null;
  const id = control.getAttribute("data-testid") ?? "";
  if (id.startsWith("signpost-")) return null;
  if (id.startsWith("land-") && LAND_IDS.has(id.slice("land-".length))) return null;
  if (PAGE_IDS.has(id) || id.endsWith("-prev") || id.endsWith("-next")) return { event: "page" };
  const animal = control.getAttribute("data-animal");
  if (animal) return { event: "guide", cast: animal as CastId };
  if (control.hasAttribute("data-hello") && id.startsWith("area-")) {
    const cast = guideOfPlace(id.slice("area-".length));
    if (cast) return { event: "guide", cast };
  }
  return { event: "tap" };
}

/**
 * Listen for clicks on a document, in the capture phase (before the app's own handlers, so a guide's sting can
 * be decided before its line is asked for). Inputs: the document and what to do with each classified click.
 * Returns the function that stops listening.
 */
export function installTapSfx(doc: Document, onTap: (sound: TapSound, event: MouseEvent) => void): () => void {
  const listener = (event: Event) => {
    const sound = classifyClick(event.target instanceof Element ? event.target : null);
    if (sound) onTap(sound, event as MouseEvent);
  };
  doc.addEventListener("click", listener, true);
  return () => doc.removeEventListener("click", listener, true);
}
