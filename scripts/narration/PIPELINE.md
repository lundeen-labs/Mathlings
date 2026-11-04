# Offline narration pipeline

Narration is behind `AUDIO_FEATURE_ENABLED` in `core/constants.ts` (off 2026-10-14, on again
2026-10-18). Every animal speaks in its own voice, and its mouth moves with the words (lip sync).

## Voices and lip sync

**Current engine (2026-11-01): Chatterbox with human reference voices.** Tyler reported the Kokoro voices
"still sound kind of robotish". Measured with UTMOS (predicted naturalness, 1 to 5; scripts in
`E:/tools/chatterbox-audition/`), on the same Beaker and Newton lines:

| Voice | As recorded | Played at 0.5x |
|---|---|---|
| Kokoro, pitch-shifted (what shipped) | 2.60 | 1.92 |
| Chatterbox cloned from the Kokoro clip | 3.39 | 2.63 |
| Chatterbox built-in voice | 3.44 | 2.66 |
| **Chatterbox cloned from a real human reader** | **4.40** | 3.52 |

The slow-down rate matters as much as the voice. The human-reference clips measured 4.40 as recorded, 4.36 at
0.8x, 4.26 at 0.7x, 4.04 at 0.6x and 3.51 at 0.5x. The app plays at `NARRATION_RATE = 0.7`
(`core/constants.ts`), and the clips are recorded at natural speed, so the speed can change without a re-render.

Each speaker is cloned from about 12 s of one LibriTTS-R reader (CC BY 4.0, Koizumi et al. 2023). The reader
is the one whose median pitch is nearest the animal's profile, so no pitch shifting is needed: Newton
reads at 95 Hz and Beaker at 220 Hz. Readers and utterance ids are listed in `voice-credits.json`. The credit
line is shown in the Grown-up area. Emotion follows the line's kind (`EMOTION` in `render.py`):

- Praise and story lines use exaggeration 1.3 (over the top, as Tyler asked).
- Asks and re-reads use 0.6 (warm).
- Hints and corrections use 0.5 (calm).

Every clip is then normalised to -18 LUFS, with peaks kept under -1.5 dBFS.

**Rendering in parallel under a GPU cap.** One Chatterbox worker leaves the GPU about 20% busy, because its
token loop is single-threaded Python. So `npm run narration:build` runs `render_parallel.py`, which works like this:

- It starts a worker, then measures GPU use every 20 seconds.
- It adds a worker while GPU use is under 65% and there is VRAM to spare.
- It retires the newest worker when GPU use stays above 80% (Tyler's cap). The worker reads a `STOP-<pid>` file
  between clips, so no clip is cut off.
- Workers claim clips with atomic `.claim` files, so they never render the same line twice. A dead worker's claim
  expires after 10 minutes.
- Workers run at below-normal CPU priority.
- When every worker is done, one final `render.py` pass renders any leftovers, computes lip sync and packs the sprite.

The Kokoro table below is the previous engine. It is still available with `npm run narration:build -- --engine kokoro`.

| Animal | Kokoro voice | Speed | Pitch | Spec voice profile |
|---|---|---|---|---|
| Newton (elephant) | bm_george | 86% | -2 | deep, calm, methodical |
| Beaker (monkey) | af_bella | 108% | +3.5 | high-pitched, excited, rapid |
| Palette (toucan) | af_aoede | 100% | +2 | musical, varied pitch |
| Sage (jaguar) | af_nicole | 90% | -0.5 | whispered, dramatic storyteller |
| Rhythm (frog) | am_puck | 100% | +3 | cheerful, rhythmic, musical |
| Zen (sloth) | bf_emma | 82% | -1 | soft, soothing |
| Echo (parrot) | af_sky | 106% | +4.5 | talkative, social |
| Atlas (gorilla) | am_onyx | 88% | -3 | deep, supportive, protective |
| Pixel (chameleon) | af_kore | 100% | +1 | clever, adaptable, helpful |
| Journey (butterfly) | af_heart | 95% | +2 | light, inspiring |

The table lives in `scripts/narration/voices.json` (pitch in semitones, applied by ffmpeg's
`rubberband` filter after Kokoro). Who says a line is part of its id (`narrationLineId(text, speaker)`):
the place's guide asks and praises, Newton gives hints and corrections, Echo re-reads the question in
his own voice, and story moments are said by their speaker.

**Lip sync.** Every clip is analysed by [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync)
1.13 (MIT; `E:/tools/rhubarb`, override `RHUBARB`) with its script, which writes the mouth shape for
every moment of the clip (Preston Blair's A to F plus X at rest). They ship as
`public/audio/narration-mouth.json` (`id -> "B0,D130,..."`). Each animal has six mouth frames
(`sprites/<animal>/mouth_A..F.webp`), drawn from its base picture by Qwen-Image-Edit (the "mouth"
sequence in `scripts/sprites/cast.py`) and packed by `python scripts/sprites/pack.py mouths <animal>`,
which composites only the changed mouth onto the resting frame so nothing else on the face moves.
While a clip plays, `audio/mouth.ts` reads the audio element's own position in the clip on every
frame and the speaking animal shows the matching mouth, so the mouth stays on the sound even when
playback starts late. A device voice (no cues) talks on a steady open-close rhythm.

## How a line is spoken

```
text --narrationLineId--> id --> sprite clip (Howler)             offline, the speaker's own voice
                                    | line pending render, or sprite failed to load
                                    v
                          Web Speech, on-device voices only       voice.localService === true
                                    | no on-device English voice
                                    v
                                 silence
```

- **Sprite**: `public/audio/narration.{webm,mp3}` plus `narration.json` (`id -> [startMs, durationMs]`),
  rendered by Chatterbox (Kokoro-82M before 2026-11-01) and played by `audio/sprite.ts` through Howler's HTML5 mode. It is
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
the speaker and the whitespace-normalised text, `audio/lineId.ts`): the guide's story asks, process praise
(first-try and after-a-miss), all four hint rungs and every misconception correction, for every item in
`CONTENT` (the finite pool sessions serve), plus the story beats, the World's lines and the pieces around the
child's name. Because the speaker is part of the id, moving an item to another guide re-keys all its clips.

## Where rendering happens: Tyler's machine only

The renderer needs a CUDA GPU, the Chatterbox venv, the reference voices, Rhubarb and the clip cache in
`E:/tools/`, and `render.py pack()` re-packs the **whole** sprite, so one new line shifts the offset of every
later clip. A `narration.json` from any other machine would not match the binary Tyler deploys and would put
the wrong words on every clip after the first new one. So, anywhere but Tyler's machine:

- **Never run `npm run narration:build`.**
- **Never edit `public/audio/narration.json` or `public/audio/narration-mouth.json`**: no new entries, no
  offset changes. The only edit ever made to them outside a render is the orphan prune below, by Tyler.
- After any change to content, story, hint, correction, world or name copy, run `npm run narration:lines`
  (Node and Vite's SSR loader only, no GPU) and commit both `lines.json` and `pending.json`.

## The pending ledger

`npm run narration:lines` writes two files:

- `scripts/narration/lines.json`: every line the app can say (`allNarrationLines()`). It is generated and
  grew past Biome's 1 MiB `files.maxSize` with Wave 1a, so `biome.json` leaves it out by name; the tests
  below check it instead.
- `scripts/narration/pending.json`: `{ "ids": [...] }`, the sorted ids of the lines the sprite manifest has no
  clip for yet (`lines − keys(public/audio/narration.json)`).

A pending line plays in the device's own voice (`audio/narration.ts` `speakText` falls back to Web Speech with
on-device voices only, and stays silent when there is none), so nothing breaks; it just sounds robotic until it
is rendered. `audio/lines.test.ts` (inside `npm test`, so inside `npm run verify`) checks:

| Test | Fails when |
|---|---|
| `lines.json is the current line list` | copy changed and `npm run narration:lines` was not re-run |
| `every line the sprite has no clip for is in the pending-render ledger` | a new line is neither rendered nor pending |
| `every pending id is a line the app says that really has no clip` | the ledger is stale (a line was removed or rendered) |
| `the manifest holds no clip for text the app no longer says` | existing copy was changed or removed (an orphan) |
| `legacy item copy is frozen` | a line one of the 597 items of 617a3f8 (`content/__fixtures__/ids-617a3f8.json`) says changed text or speaker |

The last one exists because a changed word on a line that several items share does not orphan the old clip (the
other items still say it), so the orphan test cannot see it. New kinds bring copy of their own; legacy copy and
legacy speakers never change. Generated files are never hand-merged: on a conflict, re-run
`npm run narration:lines`.

**Rendering the pending lines (Tyler):** `npm run narration:build` exports the lines, renders only the uncached
ones, re-packs the sprite, writes the new `narration.json` and `narration-mouth.json`, then exports again, which
empties `pending.json`. Commit all four files together.

```bash
npm run narration:build      # export lines -> render on the GPU -> re-pack the sprite -> export again (ledger empty)
```

When handing work to Tyler, give the pending count by speaker; `npm run narration:lines` prints it
(`pending by speaker: {...}`).

## Pruning orphans

An orphan is a manifest clip for text the app no longer says. The way to avoid them is to never change existing
copy. When a line is deliberately retired, the orphan test fails until it is pruned:

1. Prefer to leave it to Tyler's next `npm run narration:build`: the re-pack writes a manifest without it.
2. If the prune cannot wait for a render, Tyler deletes exactly the ids the orphan test lists from **both**
   `public/audio/narration.json` and `public/audio/narration-mouth.json`, and nothing else. Every remaining
   offset is untouched, so it still matches his binary. Then `npm run narration:lines` and `npm test`, and commit
   the two manifests with the copy change that orphaned them.
3. Never prune from another machine. If the copy change was not meant, undo it instead.

## The build steps

| Step | File | What it does |
|---|---|---|
| Extract | `scripts/narration/export-lines.mjs` | Loads `audio/lines.ts` through Vite's SSR loader (extensionless imports), writes `lines.json` and the pending ledger `pending.json` |
| Render | `scripts/narration/render_parallel.py` → `render.py` | Chatterbox workers under the GPU cap, one cached WAV per line (Kokoro with `--engine kokoro`) |
| Pack | `scripts/narration/render.py` | Lip sync, then ffmpeg concat with 150 ms gaps, encoded to Opus 32 kbps and MP3 48 kbps, plus the manifests |
| Orchestrate | `scripts/narration/build.mjs` | Extract, render and pack, then extract again so the ledger is empty |

The renderer needs the Chatterbox venv outside the repo (`E:/tools/chatterbox-venv`, override with
`NARRATION_PYTHON`; chatterbox-tts, pyloudnorm, soundfile and a CUDA torch), the reference voices in
`E:/tools/chatterbox-voices`, Rhubarb (`RHUBARB`) and `ffmpeg` on PATH. Rendered clips are cached in
`E:/tools/chatterbox-cache`, keyed by text and voice settings, so a re-run only renders lines that changed.
