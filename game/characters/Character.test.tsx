import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Character } from "./Character";
import { ClockContext, createManualClock } from "./clock";
import { ANIMALS } from "./index";
import { loadRig } from "./registry";
import { ALL_STATES, type AnimalId, type CharacterState, STATE_DURATION_MS } from "./types";

const IDS = Object.keys(ANIMALS) as AnimalId[];

beforeAll(async () => {
  // Every animal's art is its own lazy chunk; load them all up front so renders are immediate.
  await Promise.all(IDS.map((id) => loadRig(id)));
});

function renderAt(node: ReactNode) {
  const clock = createManualClock(0);
  const utils = render(<ClockContext.Provider value={clock}>{node}</ClockContext.Provider>);
  return { clock, ...utils };
}

function transforms(container: HTMLElement): string {
  return [...container.querySelectorAll("[data-part]")].map((el) => `${el.getAttribute("data-part")}=${el.getAttribute("transform") ?? ""}`).join("|");
}

describe("Character", () => {
  it.each(IDS)("%s renders and finishes every state without throwing", (animal) => {
    for (const state of ALL_STATES) {
      const onStateEnd = vi.fn();
      const { clock, container, unmount } = renderAt(<Character animal={animal} state={state} size={64} onStateEnd={onStateEnd} />);
      const svg = container.querySelector("svg");
      expect(svg?.getAttribute("data-animal")).toBe(animal);
      expect(container.querySelectorAll("[data-part]").length).toBeGreaterThan(5);
      const length = state === "idle" ? 4000 : STATE_DURATION_MS[state];
      act(() => {
        for (let t = 0; t < length + 50; t += 50) clock.advance(50);
      });
      if (state === "idle") {
        expect(onStateEnd).not.toHaveBeenCalled();
      } else {
        expect(onStateEnd).toHaveBeenCalledTimes(1);
        expect(onStateEnd).toHaveBeenCalledWith(state);
        expect(svg?.getAttribute("data-state")).toBe("idle");
      }
      unmount();
    }
  });

  it("moves its parts over time in motion mode", () => {
    const { clock, container } = renderAt(<Character animal="beaker" state="celebrate2" size={120} />);
    const before = transforms(container);
    act(() => clock.advance(400));
    expect(transforms(container)).not.toBe(before);
  });

  it("only writes the parts that changed, so a still pose costs no work frame after frame", () => {
    const { clock, container } = renderAt(<Character animal="newton" state="idle" size={64} reducedMotion />);
    const parts = [...container.querySelectorAll("[data-part]")].filter((el) => el.getAttribute("data-part") !== "lid");
    const writes = parts.map((el) => vi.spyOn(el, "setAttribute"));
    act(() => {
      // Long enough for blinks: a blink re-poses the eyelids only.
      for (let t = 0; t < 8000; t += 50) clock.advance(50);
    });
    for (const spy of writes) expect(spy).not.toHaveBeenCalledWith("transform", expect.anything());
  });

  it("is decorative by default and a labelled image when given a label", () => {
    const { container, rerender } = renderAt(<Character animal="newton" state="idle" size={64} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("role")).toBeNull();
    rerender(
      <ClockContext.Provider value={createManualClock(0)}>
        <Character animal="newton" state="idle" size={64} label="Newton the Elephant" />
      </ClockContext.Provider>,
    );
    const img = screen.getByRole("img", { name: "Newton the Elephant" });
    expect(img.getAttribute("aria-hidden")).toBeNull();
  });

  it("replays the same state when pulse changes", () => {
    const onStateEnd = vi.fn();
    const clock = createManualClock(0);
    const ui = (pulse: number) => (
      <ClockContext.Provider value={clock}>
        <Character animal="echo" state="celebrate1" pulse={pulse} size={64} onStateEnd={onStateEnd} />
      </ClockContext.Provider>
    );
    const { rerender } = render(ui(0));
    act(() => clock.advance(1000));
    rerender(ui(1));
    act(() => clock.advance(1000));
    expect(onStateEnd).not.toHaveBeenCalled(); // restarted at 1000 ms, so 2000 ms is mid-way
    act(() => clock.advance(500));
    expect(onStateEnd).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["reducedMotion prop", { reducedMotion: true }, () => {}],
    ["calm prop", { calm: true }, () => {}],
    ["calm mode on <html>", {}, () => document.documentElement.setAttribute("data-calm", "true")],
    ["in-app reduce motion on <html>", {}, () => document.documentElement.setAttribute("data-reduce-motion", "true")],
  ])("stands still under %s, changing pose only", (_name, props, arrange) => {
    arrange();
    const onStateEnd = vi.fn();
    const { clock, container } = renderAt(<Character animal="rhythm" state="celebrate2" size={64} onStateEnd={onStateEnd} {...props} />);
    expect(container.querySelector("svg")?.getAttribute("data-still")).toBe("true");
    const strip = (s: string) => s.replace(/lid=[^|]*/g, "");
    const a = strip(transforms(container));
    act(() => clock.advance(300));
    const b = strip(transforms(container));
    act(() => clock.advance(900));
    expect(b).toBe(a);
    expect(strip(transforms(container))).toBe(a);
    act(() => clock.advance(1300));
    expect(onStateEnd).toHaveBeenCalledWith("celebrate2");
    document.documentElement.removeAttribute("data-calm");
    document.documentElement.removeAttribute("data-reduce-motion");
  });

  it("throws confetti for the level 3 celebration only", () => {
    const { clock, container, rerender } = renderAt(<Character animal="journey" state="celebrate3" size={64} />);
    act(() => clock.advance(100));
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
    rerender(
      <ClockContext.Provider value={clock}>
        <Character animal="journey" state="celebrate2" size={64} />
      </ClockContext.Provider>,
    );
    act(() => clock.advance(100));
    expect(container.querySelector("[data-confetti]")).toBeNull();
  });

  it("lets Pixel the Chameleon change colour at runtime", () => {
    const { container, rerender } = renderAt(<Character animal="pixel" state="idle" size={64} tint="#FFC93C" />);
    expect(container.innerHTML).toContain('fill="#FFC93C"');
    rerender(
      <ClockContext.Provider value={createManualClock(0)}>
        <Character animal="pixel" state="idle" size={64} tint="#B79CED" />
      </ClockContext.Provider>,
    );
    expect(container.innerHTML).toContain('fill="#B79CED"');
  });
});

describe("rigs", () => {
  it.each(IDS)("%s has a clip for every state at the spec's length, and animates only parts it draws", async (id) => {
    const rig = await loadRig(id);
    expect(rig.id).toBe(id);
    expect(rig.clips.idle.duration).toBe(2000);
    expect(rig.clips.idle.loop).toBe(true);
    for (const state of ALL_STATES) {
      if (state === "idle") continue;
      expect(rig.clips[state as Exclude<CharacterState, "idle">].duration).toBe(STATE_DURATION_MS[state]);
    }
    expect(rig.clips.celebrate3.confetti).toBe(true);
    const { container } = renderAt(<Character animal={id} state="idle" size={64} />);
    const drawn = new Set([...container.querySelectorAll("[data-part]")].map((el) => el.getAttribute("data-part")));
    const animated = new Set<string>();
    for (const c of [...Object.values(rig.clips), rig.gesture]) for (const part of Object.keys(c.parts)) animated.add(part);
    for (const part of Object.keys(rig.base ?? {})) animated.add(part);
    for (const part of animated) expect(drawn, `${id} animates "${part}"`).toContain(part);
  });

  it("copies the spec's names for all ten animals", () => {
    expect(IDS).toHaveLength(10);
    expect(Object.values(ANIMALS).map((a) => a.fullName)).toEqual([
      "Newton the Elephant",
      "Beaker the Monkey",
      "Rhythm the Frog",
      "Atlas the Gorilla",
      "Pixel the Chameleon",
      "Palette the Toucan",
      "Zen the Sloth",
      "Echo the Parrot",
      "Sage the Jaguar",
      "Journey the Butterfly",
    ]);
    for (const a of Object.values(ANIMALS)) {
      expect(a.fullName).toBe(`${a.name} the ${a.species}`);
      expect(a.voice.length).toBeGreaterThan(5);
      expect(a.signature.length).toBeGreaterThan(5);
    }
  });

  it("keeps Rhythm's happy and closed eyes visible on his eye bumps (a skin disc behind each arc)", () => {
    for (const state of ["celebrate1", "support"] as const) {
      const { clock, container, unmount } = renderAt(<Character animal="rhythm" state={state} size={120} />);
      act(() => clock.advance(1000));
      const head = container.querySelector('[data-part="head"]') as Element;
      const backs = [...head.children].filter((el) => el.tagName.toLowerCase() === "g" && el.querySelector(":scope > circle") && el.querySelector(":scope > path"));
      expect(backs).toHaveLength(2);
      unmount();
    }
  });

  it("hides Rhythm's throat sac behind an open grin, so it never shows as a ring", () => {
    const { clock, container } = renderAt(<Character animal="rhythm" state="celebrate1" size={120} />);
    act(() => clock.advance(600));
    expect(container.querySelector('[data-part="throat"]')).toBeNull();
  });

  it("Sage prowls: the attention state stalks side to side low to the ground", () => {
    const { clock, container } = renderAt(<Character animal="sage" state="attention" size={120} />);
    const root = () => container.querySelector('[data-part="root"]')?.getAttribute("transform") ?? "";
    act(() => clock.advance(400));
    const left = root();
    act(() => clock.advance(650));
    const right = root();
    expect(left).toMatch(/^translate\(8[0-9.]* /);
    expect(right).toMatch(/^translate\(1[01][0-9.]* /);
  });
});
