import { describe, it, expect, vi, afterEach } from "vitest";
import { HIDE_FADE_MS, setAudioSession, watchLifecycle } from "./context";
import { asContext, FakeAudioContext } from "./fakeAudio";

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

function watch() {
  const fake = new FakeAudioContext();
  fake.state = "running";
  const hooks = { fade: vi.fn(), stopSpeaking: vi.fn(), rearm: vi.fn(), onState: vi.fn() };
  const stop = watchLifecycle(asContext(fake), document, window, hooks);
  return { fake, hooks, stop };
}

afterEach(() => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  vi.useRealTimers();
});

describe("the context's life", () => {
  it("fades, stops narration and suspends when the page is hidden; resumes and fades back in when shown", async () => {
    vi.useFakeTimers();
    const { fake, hooks, stop } = watch();
    setVisibility("hidden");
    expect(hooks.fade).toHaveBeenLastCalledWith(0, expect.any(Number));
    expect(hooks.stopSpeaking).toHaveBeenCalledTimes(1);
    expect(fake.suspends).toBe(0); // the fade first
    vi.advanceTimersByTime(HIDE_FADE_MS + 25);
    expect(fake.suspends).toBe(1);
    expect(fake.state).toBe("suspended");
    setVisibility("visible");
    await vi.runAllTimersAsync();
    expect(fake.resumes).toBe(1);
    expect(hooks.fade).toHaveBeenLastCalledWith(1, 0.5);
    expect(hooks.rearm).not.toHaveBeenCalled();
    stop();
  });

  it("treats Capacitor's document pause and resume like hiding and showing", async () => {
    vi.useFakeTimers();
    const { fake, hooks, stop } = watch();
    document.dispatchEvent(new Event("pause"));
    // Suspended at once, with no timer: Android freezes the WebView's timers right after this event.
    expect(fake.suspends).toBe(1);
    expect(fake.state).toBe("suspended");
    expect(hooks.stopSpeaking).toHaveBeenCalled();
    document.dispatchEvent(new Event("resume"));
    await vi.runAllTimersAsync();
    expect(fake.state).toBe("running");
    stop();
  });

  it("suspends on Capacitor's pause even when visibilitychange already started the fade (no timer needed)", () => {
    vi.useFakeTimers();
    const { fake, stop } = watch();
    setVisibility("hidden");
    expect(fake.suspends).toBe(0); // waiting on its timer, which a paused WebView never fires
    document.dispatchEvent(new Event("pause"));
    expect(fake.suspends).toBe(1);
    stop();
  });

  it("also suspends by the audio clock when the hide timer is frozen", () => {
    vi.useFakeTimers();
    const { fake, stop } = watch();
    setVisibility("hidden");
    const silent = fake.nodes.find((n) => "onended" in n) as unknown as { onended: (() => void) | null; started: unknown };
    expect(silent.started).not.toBeNull();
    silent.onended?.(); // the audio thread says the silent frame played: no timer has run
    expect(fake.suspends).toBe(1);
    stop();
  });

  it("arms the unlock again when the context stays interrupted after coming back (iOS after a call)", async () => {
    const { fake, hooks, stop } = watch();
    fake.resume = () => Promise.resolve(); // iOS: resume() resolves but the state stays interrupted
    window.dispatchEvent(new Event("pagehide"));
    fake.state = "interrupted";
    window.dispatchEvent(new Event("pageshow"));
    await Promise.resolve();
    await Promise.resolve();
    expect(hooks.rearm).toHaveBeenCalled();
    stop();
  });

  it("re-arms when a call banner interrupts it while visible, and reports every state change", () => {
    const { fake, hooks, stop } = watch();
    fake.setState("interrupted");
    expect(hooks.onState).toHaveBeenCalledWith("interrupted");
    expect(hooks.rearm).toHaveBeenCalledTimes(1);
    stop();
    fake.setState("running");
    expect(hooks.onState).toHaveBeenCalledTimes(1); // no longer watching
  });

  it("sets iOS's audio session type where it exists, and does nothing where it does not", () => {
    const nav = navigator as unknown as { audioSession?: { type: string } };
    setAudioSession("playback"); // no API: nothing happens
    nav.audioSession = { type: "auto" };
    setAudioSession("playback");
    expect(nav.audioSession.type).toBe("playback");
    setAudioSession("auto");
    expect(nav.audioSession.type).toBe("auto");
    delete nav.audioSession;
  });
});
