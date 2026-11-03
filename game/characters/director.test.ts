import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createManualClock } from "./clock";
import {
  ATTENTION_AFTER_MS,
  createDirectorState,
  type DirectorEvent,
  type DirectorState,
  directorReducer,
  stateForEvent,
  useCharacterDirector,
} from "./director";
import { type CharacterState, STATE_DURATION_MS } from "./types";

const tick: DirectorEvent = { type: "idleTick" };

function run(events: [number, DirectorEvent][], start = 0): DirectorState {
  return events.reduce((s, [now, e]) => directorReducer(s, e, now), createDirectorState(start));
}

describe("stateForEvent maps every event onto the spec's trigger system", () => {
  const cases: [DirectorEvent, CharacterState | null][] = [
    [{ type: "open" }, "welcome"],
    [{ type: "firstItem" }, "demonstrate"],
    [{ type: "correct", firstTry: true, afterHint: false }, "celebrate2"],
    [{ type: "correct", firstTry: false, afterHint: true }, "celebrate1"],
    [{ type: "correct", firstTry: false, afterHint: false }, "celebrate1"],
    [{ type: "mastered" }, "celebrate3"],
    [{ type: "miss", n: 1 }, "encourage"],
    [{ type: "miss", n: 2 }, "hint"],
    [{ type: "miss", n: 3 }, "support"],
    [{ type: "miss", n: 7 }, "support"],
    [{ type: "touch" }, null],
    [{ type: "idleTick" }, null],
  ];
  it.each(cases)("%o -> %s", (event, state) => {
    expect(stateForEvent(event)).toBe(state);
  });
});

describe("directorReducer", () => {
  it("holds each state for exactly its spec duration, then rests", () => {
    for (const [state, ms] of Object.entries(STATE_DURATION_MS)) {
      const event: DirectorEvent =
        state === "welcome"
          ? { type: "open" }
          : state === "demonstrate"
            ? { type: "firstItem" }
            : state === "celebrate1"
              ? { type: "correct", firstTry: false, afterHint: true }
              : state === "celebrate2"
                ? { type: "correct", firstTry: true, afterHint: false }
                : state === "celebrate3"
                  ? { type: "mastered" }
                  : state === "encourage"
                    ? { type: "miss", n: 1 }
                    : state === "hint"
                      ? { type: "miss", n: 2 }
                      : { type: "miss", n: 3 };
      if (state === "attention") continue;
      const s = run([[1000, event]]);
      expect(s.state).toBe(state);
      expect(s.until).toBe(1000 + ms);
      expect(directorReducer(s, tick, 1000 + ms - 1).state).toBe(state);
      const after = directorReducer(s, tick, 1000 + ms);
      expect(after.state).toBe("idle");
      expect(after.since).toBe(1000 + ms);
    }
  });

  it("matches the spec's durations in ms", () => {
    expect(STATE_DURATION_MS).toEqual({
      welcome: 2000,
      demonstrate: 3000,
      celebrate1: 1500,
      celebrate2: 2500,
      celebrate3: 3500,
      encourage: 2000,
      hint: 3000,
      support: 4000,
      attention: 2000,
    });
  });

  it("plays the demonstration after the welcome when the first item arrives during it", () => {
    let s = run([
      [0, { type: "open" }],
      [500, { type: "firstItem" }],
    ]);
    expect(s.state).toBe("welcome");
    expect(s.next).toBe("demonstrate");
    s = directorReducer(s, tick, 2100);
    expect(s.state).toBe("demonstrate");
    expect(s.since).toBe(2000);
    expect(s.until).toBe(5000);
    expect(directorReducer(s, tick, 5000).state).toBe("idle");
  });

  it("brings attention after 30 s with no touch while idle, never sooner", () => {
    const s = createDirectorState(0);
    expect(directorReducer(s, tick, ATTENTION_AFTER_MS - 1).state).toBe("idle");
    const a = directorReducer(s, tick, ATTENTION_AFTER_MS);
    expect(a.state).toBe("attention");
    expect(a.until).toBe(ATTENTION_AFTER_MS + STATE_DURATION_MS.attention);
    // Back to idle after 2 s, and the next attention waits another full 30 s from its start.
    const rested = directorReducer(a, tick, a.until);
    expect(rested.state).toBe("idle");
    expect(directorReducer(rested, tick, ATTENTION_AFTER_MS * 2 - 1).state).toBe("idle");
    expect(directorReducer(rested, tick, a.until + ATTENTION_AFTER_MS).state).toBe("attention");
  });

  it("resets the attention wait on every touch and every answer", () => {
    let s = run([[20_000, { type: "touch" }]]);
    expect(directorReducer(s, tick, 30_000).state).toBe("idle");
    expect(directorReducer(s, tick, 50_000).state).toBe("attention");
    s = run([[10_000, { type: "miss", n: 1 }]]);
    s = directorReducer(s, tick, 12_000);
    expect(directorReducer(s, tick, 39_000).state).toBe("idle");
  });

  it("never interrupts a playing state with attention", () => {
    const s = run([[29_000, { type: "miss", n: 3 }]]);
    expect(directorReducer(s, tick, 31_000).state).toBe("support");
  });

  it("bumps the pulse on every entry so a repeat replays", () => {
    let s = run([[0, { type: "correct", firstTry: true, afterHint: false }]]);
    const first = s.pulse;
    s = directorReducer(s, { type: "correct", firstTry: true, afterHint: false }, 500);
    expect(s.state).toBe("celebrate2");
    expect(s.pulse).toBe(first + 1);
    expect(s.until).toBe(3000);
  });

  it("does not let a smaller celebration cut the mastery celebration short", () => {
    let s = run([[0, { type: "mastered" }]]);
    s = directorReducer(s, { type: "correct", firstTry: true, afterHint: false }, 100);
    expect(s.state).toBe("celebrate3");
    expect(s.until).toBe(3500);
    // A new miss after the celebration is a new moment and is shown.
    s = directorReducer(s, { type: "miss", n: 1 }, 400);
    expect(s.state).toBe("encourage");
  });

  it("is pure: the same events give the same state", () => {
    const events: [number, DirectorEvent][] = [
      [0, { type: "open" }],
      [100, { type: "firstItem" }],
      [5_200, { type: "miss", n: 1 }],
      [8_000, tick],
      [9_000, { type: "correct", firstTry: false, afterHint: true }],
    ];
    expect(run(events)).toEqual(run(events));
  });
});

describe("useCharacterDirector", () => {
  it("drives the state from signals and the clock, returning to idle on time", () => {
    const clock = createManualClock(0);
    const { result } = renderHook(() => useCharacterDirector({ clock }));
    expect(result.current.state).toBe("idle");
    act(() => result.current.signal({ type: "open" }));
    expect(result.current.state).toBe("welcome");
    act(() => result.current.signal({ type: "firstItem" }));
    act(() => clock.advance(2000));
    expect(result.current.state).toBe("demonstrate");
    act(() => clock.advance(3000));
    expect(result.current.state).toBe("idle");
  });

  it("raises attention after 30 s of no touch on the injected clock", () => {
    const clock = createManualClock(0);
    const { result } = renderHook(() => useCharacterDirector({ clock }));
    act(() => {
      for (let t = 0; t < 29_750; t += 250) clock.advance(250);
    });
    expect(result.current.state).toBe("idle");
    act(() => clock.advance(250));
    expect(result.current.state).toBe("attention");
    act(() => clock.advance(2000));
    expect(result.current.state).toBe("idle");
  });

  it("keeps the same mapping and durations whatever the motion setting (states are posed, not dropped)", () => {
    // The director has no motion input at all: reduced motion and calm mode change how a state is
    // drawn (a still pose), never which state plays or for how long.
    const clock = createManualClock(0);
    document.documentElement.setAttribute("data-calm", "true");
    const { result } = renderHook(() => useCharacterDirector({ clock }));
    act(() => result.current.signal({ type: "correct", firstTry: true, afterHint: false }));
    expect(result.current.state).toBe("celebrate2");
    act(() => clock.advance(2250));
    expect(result.current.state).toBe("celebrate2");
    act(() => clock.advance(250));
    expect(result.current.state).toBe("idle");
    document.documentElement.removeAttribute("data-calm");
  });

  it("starts the queued demonstration on the first frame after the welcome, with no idle beat", () => {
    const clock = createManualClock(0);
    const frame = 1000 / 60;
    const { result } = renderHook(() => useCharacterDirector({ clock }));
    act(() => clock.advance(frame * 7)); // the welcome starts part-way through the clock's life
    const openedAt = clock.now();
    act(() => result.current.signal({ type: "open" }));
    act(() => result.current.signal({ type: "firstItem" }));
    let switchedAt = Number.NaN;
    while (Number.isNaN(switchedAt) && clock.now() < openedAt + 3000) {
      act(() => clock.advance(frame));
      expect(result.current.state).not.toBe("idle");
      if (result.current.state === "demonstrate") switchedAt = clock.now();
    }
    // A <Character> plays its own welcome for exactly 2000 ms; the demonstration must arrive
    // within one frame of that, or the character would stand idle in between.
    expect(switchedAt - (openedAt + 2000)).toBeGreaterThanOrEqual(0);
    expect(switchedAt - (openedAt + 2000)).toBeLessThan(frame + 0.001);
  });

  it("collapses a burst of touches into one render but still resets the attention wait", () => {
    const clock = createManualClock(0);
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useCharacterDirector({ clock });
    });
    act(() => clock.advance(20_000));
    const before = renders;
    act(() => {
      for (let i = 0; i < 60; i++) result.current.signal({ type: "touch" });
    });
    expect(renders - before).toBeLessThanOrEqual(1);
    // The touch at 20 s moved the attention moment to 50 s.
    act(() => clock.advance(29_000));
    expect(result.current.state).toBe("idle");
    act(() => clock.advance(1_100));
    expect(result.current.state).toBe("attention");
  });
});
