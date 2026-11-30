import { describe, it, expect, vi, afterEach } from "vitest";
import { classifyClick, installTapSfx } from "./tapSfx";

/** Put a fragment in the page and return the element marked data-hit (or the first element). */
function hit(html: string): Element {
  document.body.innerHTML = html;
  return document.body.querySelector("[data-hit]") ?? document.body.firstElementChild!;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("classifyClick", () => {
  it("plays a soft tap for an ordinary button, a role=button and a switch", () => {
    expect(classifyClick(hit(`<button data-testid="open-journal"><span data-hit>Journal</span></button>`))).toEqual({ event: "tap" });
    expect(classifyClick(hit(`<div role="button" data-hit>Go</div>`))).toEqual({ event: "tap" });
    expect(classifyClick(hit(`<button role="switch" data-testid="toggle-calm" data-hit>On</button>`))).toEqual({ event: "tap" });
  });

  it("lets data-sfx decide first: none silences, an effect's name plays it", () => {
    expect(classifyClick(hit(`<div data-sfx="none"><button data-hit>x</button></div>`))).toBeNull();
    expect(classifyClick(hit(`<button data-sfx="page" data-hit>x</button>`))).toEqual({ event: "page" });
    expect(classifyClick(hit(`<button data-sfx="nonsense" data-hit>x</button>`))).toBeNull();
  });

  it("leaves board pieces to their scene events", () => {
    expect(classifyClick(hit(`<button data-testid="entity-node" data-entity-id="counter-1" data-hit>1</button>`))).toBeNull();
  });

  it("makes no tap sound off a control, or on a disabled one", () => {
    expect(classifyClick(hit(`<p data-hit>words</p>`))).toBeNull();
    expect(classifyClick(hit(`<button disabled data-hit>x</button>`))).toBeNull();
    expect(classifyClick(hit(`<button aria-disabled="true" data-hit>x</button>`))).toBeNull();
  });

  it("leaves signposts and World tiles to the travel sound, but not land-view, land-host or land-map (critique M4)", () => {
    expect(classifyClick(hit(`<button data-testid="signpost-reef" data-hit>Reef</button>`))).toBeNull();
    expect(classifyClick(hit(`<button data-testid="land-reef" data-hit>Coral Reef</button>`))).toBeNull();
    // Inside the land page: its wrappers are not World tiles, so a button inside one still taps.
    expect(classifyClick(hit(`<div data-testid="land-view"><button data-testid="area-shell_beach" data-hit>Shell Beach</button></div>`))).toEqual({ event: "tap" });
    expect(classifyClick(hit(`<div data-testid="land-host"><button data-hit>x</button></div>`))).toEqual({ event: "tap" });
  });

  it("turns pages for the paged grids, the journal's land arrows and the globe", () => {
    expect(classifyClick(hit(`<button data-testid="land-areas-next" data-hit>▶</button>`))).toEqual({ event: "page" });
    expect(classifyClick(hit(`<button data-testid="sandbox-grid-prev" data-hit>◀</button>`))).toEqual({ event: "page" });
    expect(classifyClick(hit(`<button data-testid="journal-next-land" data-hit>▶</button>`))).toEqual({ event: "page" });
    expect(classifyClick(hit(`<button data-testid="journal-prev-land" data-hit>◀</button>`))).toEqual({ event: "page" });
    expect(classifyClick(hit(`<button data-testid="globe-button" data-hit>🌍</button>`))).toEqual({ event: "page" });
  });

  it("plays a guide's sting for a tapped character and for a painted-only area card's hello", () => {
    expect(classifyClick(hit(`<button data-testid="guide-button" data-animal="beaker"><svg data-hit></svg></button>`))).toEqual({ event: "guide", cast: "beaker" });
    expect(classifyClick(hit(`<button data-testid="hint-guide-button" data-animal="newton" data-hit></button>`))).toEqual({ event: "guide", cast: "newton" });
    expect(classifyClick(hit(`<button data-testid="area-coral_garden" data-hello="" data-hit>Coral Garden</button>`))).toEqual({ event: "guide", cast: "clementine" });
    // A playable area card starts the area: a tap, even with its guide drawn inside.
    expect(classifyClick(hit(`<button data-testid="area-shell_beach" data-wiggle=""><span data-animal="shelly" data-hit></span></button>`))).toEqual({ event: "tap" });
  });
});

describe("installTapSfx", () => {
  it("hears clicks in the capture phase, before the app's own handlers, and stops when asked", () => {
    const order: string[] = [];
    const stop = installTapSfx(document, (sound) => order.push(`sfx:${sound.event}`));
    const button = hit(`<button data-testid="open-journal">Journal</button>`) as HTMLButtonElement;
    button.addEventListener("click", () => order.push("app"));
    button.click();
    expect(order).toEqual(["sfx:tap", "app"]);
    stop();
    button.click();
    expect(order).toEqual(["sfx:tap", "app", "app"]);
  });

  it("ignores clicks that make no sound", () => {
    const onTap = vi.fn();
    const stop = installTapSfx(document, onTap);
    (hit(`<p>words</p>`) as HTMLElement).click();
    expect(onTap).not.toHaveBeenCalled();
    stop();
  });
});
