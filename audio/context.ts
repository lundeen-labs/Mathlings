/**
 * The shared AudioContext's life (docs/plans/specs/audio-music-sfx.md section 2.6, with the critique's L1 and
 * L2): pausing when the app is hidden, coming back, and noticing when iOS interrupted it.
 *
 *  - Hidden (visibilitychange to hidden, pagehide, or Capacitor's document `pause`: Android fires it from
 *    Bridge.onPause; iOS only on a scene going to the background, and not before the first load): the master
 *    fades out over about 80 ms, the context suspends and narration stops. The cut line is never re-spoken
 *    (the child can tap the guide).
 *  - Shown again (visible, pageshow, Capacitor `resume`): resume; when the context is still not running (iOS
 *    "interrupted" after a call, or a resume refused without a gesture) the unlock is armed for the next tap.
 *    Then the master fades back in over 1.5 s.
 *  - A call banner or Control Center sends no page event on iOS: the context's own `statechange` catches it.
 *  - Capacitor's `pause` suspends at once, after a few-ms fade, with no timer: Android's Bridge pauses every
 *    WebView timer (`webView.pauseTimers()`) right after dispatching it, so a suspend waiting on setTimeout
 *    would wait until the app came back, keeping a silent context (and its CPU and battery) running in the
 *    background (review 2026-11-29; not yet checked on a device). Every other hide also has an audio-clock
 *    fallback (a silent source's `ended`) beside its timer.
 */

export interface LifecycleHooks {
  /** Fade the master toward a share of the volume with a time constant (s). */
  fade(share: number, timeConstant: number): void;
  /** Stop every spoken line (narration's stopSpeaking). */
  stopSpeaking(): void;
  /** Listen for the next tap to unlock the context again (audio/sound.ts armUnlock). */
  rearm(): void;
  /** The context's state changed (for the diagnostics). */
  onState(state: string): void;
}

/** How long the hide fade lasts before the context suspends, in ms. */
export const HIDE_FADE_MS = 80;
/** The fade's time constant when Capacitor pauses the app (s): about 15 ms to silence before the suspend lands. */
const NATIVE_FADE_S = 0.005;

/**
 * Call `fn` once `seconds` of audio have played, by the audio clock: a silent source's `ended` event, which
 * does not depend on JS timers. Does nothing where the context cannot make one.
 */
function afterAudio(ctx: AudioContext, seconds: number, fn: () => void): void {
  try {
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, Math.max(1, Math.round(seconds * ctx.sampleRate)), ctx.sampleRate);
    source.connect(ctx.destination); // silent: a buffer of zeros
    source.onended = () => {
      source.disconnect();
      fn();
    };
    source.start();
  } catch {
    // the timer alone, then
  }
}

/**
 * Watch a context through the page's life. Inputs: the context, the page's document and window, and the hooks.
 * Returns the function that stops watching.
 */
export function watchLifecycle(ctx: AudioContext, doc: Document, win: Window, hooks: LifecycleHooks): () => void {
  let hidden = false;
  let suspendTimer: ReturnType<typeof setTimeout> | null = null;

  const suspend = () => {
    if (suspendTimer !== null) clearTimeout(suspendTimer);
    suspendTimer = null;
    if (hidden && ctx.state === "running") void ctx.suspend().catch(() => {});
  };

  const hide = (event?: Event) => {
    const native = event?.type === "pause"; // Capacitor: the WebView's timers stop right after this event
    if (!hidden) {
      hidden = true;
      hooks.fade(0, native ? NATIVE_FADE_S : HIDE_FADE_MS / 3000); // about 80 ms to silence (15 ms natively)
      hooks.stopSpeaking();
    }
    if (native) {
      suspend(); // no timer can be trusted now (also when visibilitychange already started the fade)
      return;
    }
    if (suspendTimer !== null) return;
    suspendTimer = setTimeout(suspend, HIDE_FADE_MS + 20);
    afterAudio(ctx, (HIDE_FADE_MS + 20) / 1000, suspend); // the audio clock, in case the timer is frozen
  };

  const show = () => {
    if (!hidden) return;
    hidden = false;
    if (suspendTimer !== null) clearTimeout(suspendTimer);
    suspendTimer = null;
    const back = () => {
      if (ctx.state !== "running") hooks.rearm(); // iOS "interrupted", or a resume that needs a tap
      hooks.fade(1, 0.5); // about 1.5 s back
    };
    void ctx.resume().then(back, back);
  };

  const onVisibility = () => (doc.visibilityState === "hidden" ? hide() : show());
  const onState = () => {
    hooks.onState(ctx.state);
    if (!hidden && ctx.state !== "running" && ctx.state !== "closed" && doc.visibilityState !== "hidden") hooks.rearm();
  };

  doc.addEventListener("visibilitychange", onVisibility);
  doc.addEventListener("pause", hide); // Capacitor
  doc.addEventListener("resume", show); // Capacitor
  win.addEventListener("pagehide", hide);
  win.addEventListener("pageshow", show);
  ctx.addEventListener("statechange", onState);

  return () => {
    if (suspendTimer !== null) clearTimeout(suspendTimer);
    doc.removeEventListener("visibilitychange", onVisibility);
    doc.removeEventListener("pause", hide);
    doc.removeEventListener("resume", show);
    win.removeEventListener("pagehide", hide);
    win.removeEventListener("pageshow", show);
    ctx.removeEventListener("statechange", onState);
  };
}

/** Whether the page is hidden now. */
export function pageHidden(doc: Document): boolean {
  return doc.visibilityState === "hidden";
}

/** Set iOS's audio session type where the API exists (Safari 16.4+): "playback" to play, "auto" while recording. */
export function setAudioSession(type: "playback" | "auto"): void {
  try {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = type;
  } catch {
    // not settable here
  }
}
