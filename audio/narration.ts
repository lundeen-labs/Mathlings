import type { Activity } from "../core/types";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/** Synthesize a happy arpeggio using the Web Audio API (C5 -> E5 -> G5 -> C6). */
export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const duration = 0.15;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Soft, sweet triangle wave
    osc.type = "triangle";
    osc.frequency.value = freq;

    // Soft envelope to avoid clicks
    gain.gain.setValueAtTime(0, now + index * 0.1);
    gain.gain.linearRampToValueAtTime(0.12, now + index * 0.1 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.1 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + index * 0.1);
    osc.stop(now + index * 0.1 + duration);
  });
}

/** Synthesize an encouraging double-tone chime (A4 -> F4). */
export function playRetryChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [440.0, 349.23]; // A4, F4
  const duration = 0.25;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, now + index * 0.15);
    gain.gain.linearRampToValueAtTime(0.1, now + index * 0.15 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.15 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + index * 0.15);
    osc.stop(now + index * 0.15 + duration);
  });
}

/** Translate an activity state into readable, spoken instructions. */
export function getActivityPromptText(activity: Activity): string {
  switch (activity.type) {
    case "ten_frame_build":
      return `Put ${activity.target} ${activity.target === 1 ? "dot" : "dots"} on the ten-frame.`;
    case "make_ten":
      return `${activity.addend} is on the frame. How many more dots make ten?`;
    case "compare_quantity":
      return `Which side has more? Or are they the same?`;
    case "base_ten_compose":
      return `Make the number ${activity.value} using tens and ones.`;
    case "number_line_jump":
      return `Help the mascot jump to ${activity.target} on the number line.`;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      const opWord = op === "+" ? "plus" : "minus";
      return `What is ${a} ${opWord} ${b}?`;
    }
    case "balance_equation":
      return `Make both sides of the scale equal.`;
    default:
      return "";
  }
}

/**
 * Speak arbitrary text aloud (hints, misconception corrections, any pre-reader
 * prompt) using the Web Speech API. Cancels any in-flight utterance first so the
 * latest message wins. A no-op where SpeechSynthesis is unavailable (SSR/tests).
 */
export function speakText(text: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  if (!text) return;

  // Stop any active speech so the newest line is the one heard.
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  // Try to find a warm, natural English voice.
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find(
      (v) =>
        v.lang.startsWith("en") &&
        (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Zira")),
    ) || voices.find((v) => v.lang.startsWith("en"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  // Kid-friendly speech properties.
  utterance.rate = 0.9; // Slightly slower, clear
  utterance.pitch = 1.15; // Slightly higher pitch, friendly

  window.speechSynthesis.speak(utterance);
}

/** Speaks the activity prompt out loud (the pre-reader instruction). */
export function speakPrompt(activity: Activity): void {
  speakText(getActivityPromptText(activity));
}

/** Stop any current speech. */
export function stopSpeaking(): void {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}
