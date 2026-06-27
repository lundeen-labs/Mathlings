# Audio & Narration Module

This folder provides child-friendly speech narration and dynamic audio synthesis for K-2 accessibility (pre-readers).

## Design & Architecture
- **No static file requirements**: Since raw audio files are not shipped in this version, it uses the browser's built-in **Web Speech API (`SpeechSynthesis`)** to read prompts out loud in a warm, friendly voice.
- **Web Audio API Synth**: Synthesizes success and retry chime sound effects dynamically using oscillator nodes. No external assets required.
- **Howler.js compatibility**: Ready to extend with Howler audio sprites.

## Interface
- `speakPrompt(activity: Activity): void`
- `playSuccessChime(): void`
- `playRetryChime(): void`
- `stopSpeaking(): void`
