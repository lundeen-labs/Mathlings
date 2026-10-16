# Offline narration pipeline

Narration stays behind `AUDIO_FEATURE_ENABLED` in `core/constants.ts` (off since 2026-10-14); turning it
back on is that one line.

## How a line is spoken

```
text --narrationLineId--> id --> Kokoro sprite clip (Howler)      offline, one warm voice
                                    | line missing, or sprite failed to load
                                    v
                          Web Speech, on-device voices only       voice.localService === true
                                    | no on-device English voice
                                    v
                                 silence
```

- **Sprite**: `public/audio/narration.{webm,mp3}` plus `narration.json` (`id -> [startMs, durationMs]`),
  rendered by Kokoro-82M (Apache-2.0) and played by `audio/sprite.ts` through Howler's HTML5 mode. It is
  loaded lazily on the first spoken line from same-origin static files. Offline caching follows the kill
  switch (`scripts/narration/workbox.ts`): with audio off nothing narration-related is precached, so
  installs do not download ~93 MiB for a silent feature; with audio on the manifest and the WebM (38 MiB)
  are precached and the MP3 (55 MiB, only older Safari picks it) is cached on first use. A failed sprite
  load is retried after 30 seconds. `durationMs` is the clip plus 60 ms of trailing silence, so a timer-based
  stop never clips the last word. The audio is fetched into a Blob and played from an object URL (a CSP
  needs `media-src 'self' blob:`).
- **Fallback**: the browser's Web Speech API restricted to voices that run on the device. A remote voice
  would send the text off the device, so with no local voice the app stays silent.
- **Stopping**: `stopSpeaking()` stops both paths; a line still waiting for the sprite when it is called
  is never spoken afterwards.

## What gets rendered

`audio/lines.ts` (`allNarrationLines`) lists every string the app can say, each with a stable id (a hash of
the whitespace-normalised text): Pip's story asks, process praise (first-try and after-a-miss), all four
hint rungs and every misconception correction, for every item in `CONTENT` (the finite pool sessions
serve). `audio/lines.test.ts` fails the build when `scripts/narration/lines.json` or
`public/audio/narration.json` is behind the content, so changing any spoken copy means re-running:

```bash
npm run narration:build      # export lines -> Kokoro on the GPU -> ffmpeg sprite (webm + mp3)
```

| Step | File | What it does |
|---|---|---|
| Extract | `scripts/narration/export-lines.mjs` | Loads `audio/lines.ts` through Vite's SSR loader (extensionless imports) and writes `lines.json` |
| Render | `scripts/narration/render.py` | Kokoro `af_heart`, speed 0.9, 24 kHz, one cached WAV per line |
| Pack | same | ffmpeg concat with 150 ms gaps, encoded to Opus 32 kbps and MP3 48 kbps, plus the manifest |
| Orchestrate | `scripts/narration/build.mjs` | Runs the two steps above with the Kokoro venv |

The renderer needs the Kokoro venv outside the repo (`E:/tools/kokoro-venv`, override with
`KOKORO_PYTHON`; Python 3.12, `kokoro`, `soundfile`, CUDA torch, the `en_core_web_sm` spaCy model) and
`ffmpeg` on PATH. Rendered clips are cached in `E:/tools/kokoro-cache` (override with `NARRATION_CACHE`),
keyed by text and voice settings, so a re-run only renders lines that changed and re-encodes nothing when
the set is unchanged.
