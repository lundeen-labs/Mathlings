# Music pipeline (`scripts/music/`)

Tyler: *"Also add music and sound effects to every land."* This folder turns one music sheet per soundscape
(the World map and the 14 lands of `world/graph.ts`) into seamless loops and two cues per land, measures
everything, and writes the manifest the sound engine reads (`audio/musicManifest.ts`). Design:
`docs/plans/specs/audio-music-sfx.md` (sections 1.2, 1.3, 3) with the critique's required changes.

**Nobody who built this can hear it.** Every check below is a measurement. Whether a loop is pleasant, sounds
like its land's sound line, or gets tiresome in the second minute can only be judged by listening: Tyler must
listen (spec 4.4) before music ships. The engine keeps music behind its own feature switch until then.

```bash
python3 scripts/music/build.py                # every land, 4 at a time (about 10 minutes here)
python3 scripts/music/build.py --land reef    # one land; the rest keep their files
python3 scripts/music/check.py [--decode]     # no FluidSynth needed: files, hashes, freshness, thresholds
python3 -m unittest discover -s scripts/music # composer rules, cyclic render, ambience wrap, seam, tick detector
python3 scripts/music/measure_narration.py public/audio/narration.webm   # writes audio/narrationLevels.json
```

`npm run music:build` and `npm run music:check` call the first two.

**On Windows** run the same commands inside WSL (Ubuntu 24.04: `sudo apt install fluidsynth fluid-soundfont-gm
ffmpeg python3-numpy python3-mido`), e.g. `wsl python3 scripts/music/build.py` from the repository folder:
render.py reads the soundfont from `/usr/share/sounds/sf2/FluidR3_GM.sf2` and refuses any FluidSynth but 2.3.4,
so a native Windows FluidSynth would render different bytes.

## Tools (offline; nothing is downloaded)

- FluidSynth **2.3.4** and the Debian `fluid-soundfont-gm` **FluidR3_GM.sf2** (MIT, Frank Wen; SHA-256 in
  `render.py` and `report.json`). build.py refuses another version or soundfont: FluidSynth's output is
  version-specific (critique H1, M13).
- ffmpeg 6.1 (libopus, native AAC), numpy, mido, Pillow.

## Steps

1. **Compose** (`compose.py`, `theory.py`). Each sheet (`sheets/<land>.json`) gives key, mode, metre, tempo,
   chord progression, bed instruments, the motif's lead and head, one area motif per place of the land
   (`story/lands.ts`, charted places included), the ambience layers and the cue lengths. Every "random"
   choice is a `random.Random` seeded by land and stem, so the same sheet gives the same notes. The rules of
   spec 3.2 are asserted on the notes before rendering: every note in the scale; bed chords never hold a minor
   second, major seventh or tritone inside an octave; strong-beat motif notes are chord tones; leaps at most
   5 semitones; phrases end on degree 1, 3 or 5; velocities 30-80 with no neighbour jump over 20; percussion at
   most 4 hits a bar, never the same pitch on every beat for over 2 bars, never in Sundial Peak, and no wood
   block, claves or hi-hat anywhere (critique M14).
2. **Render** (`render.py`). Every part (one instrument of one stem) is rendered on its own with chorus off
   (`-C 0`, its LFO does not repeat) and reverb on, as **4 cycles; cycle 3 is kept** and must equal cycle 4
   within 1e-4. Every loop is a **whole number of seconds** (critique H1, measured: FluidSynth's reverb does
   not repeat for 25.6, 19.2 or 12.8 s loops, and 8-9 s loops need two cycles of pre-roll). A whole number of
   seconds is also a whole number of frames at 24 and 32 kHz and a multiple of 192 frames at 48 kHz.
   `test_render.py` renders every loop length the sheets use.
3. **Mix** (`build.py`). Parts are summed at their sheet levels by measured loudness. Bed, land motif and area
   motifs are **mono** (critique H2: half the decoded memory, about half the bits); ambience and cues are
   stereo. Every stem is low-passed (zero-phase, steep) at the highest of 9, 8, 7, 6 or 5 kHz whose simulated
   playback (decoded at 24 kHz, upsampled linearly) keeps the images in 12-17 kHz 42 dB under the stem's
   energy (critique M6); soft stems keep 9 kHz, bright ones (glockenspiel, celesta, banjo) step down; the
   cut-off of each stem is in `report.json` `sourceLowpassHz`. Ambience is cut at 6.5 kHz or lower. Every bed is high-passed at 140 Hz (less masking
   of Newton's low voice, critique M12); no bed uses a voice-like pad (choir aahs, voice oohs, choir or halo
   pad). Echoes (canyon, waterfall, town's library flute) are circular, so their tails wrap. The reef's bed
   is low-passed at 3 kHz ("muffled").
4. **Ambience** (`ambience.py`). Synthesized with numpy, cyclic by construction: noise made in the frequency
   domain over exactly the loop, LFOs with a whole number of cycles per loop, events placed modulo the loop
   (their tails wrap), seeded per land. Every ambience is high-passed at 70 Hz (4th order) before it is
   normalised, and its bodies (waves, rooms, drones, wind) sit in 150-700 Hz: an ambience carried by sub-bass
   measured 4-7 dB quieter through a phone speaker than the others and rumbled on headphones (review
   2026-11-29). Cues are DC-blocked at 25 Hz (their reverb left an infrasonic swell that only AAC kept). Its length differs from the music's, so the two drift. Shaped so at
   most 27% of the energy is in 1-4 kHz. Savanna's cicadas are a continuous shimmer with no pulse rate
   (critique M14). **Reading lands** (Word Waterfall, Alphabet Orchard, Storybook Town) have a stationary
   ambience with no discrete events, low-passed at 2.5 kHz (critique H5): no tram bell, page rustle, bee
   buzz or spray hiss on the band where /s/, /f/ and /th/ live. Town's tram bell is a soft glockenspiel at a
   phrase end of the land page's motif, which never plays under a reading activity.
5. **Loudness.** One gain per land puts bed + land motif at **-24.0 LUFS** (the motif 3 dB over the bed);
   each area motif is gained so bed + area is **-24.5**; ambience **-30.0**; each cue's loudest 400 ms at
   **-22 LUFS** (the critique asks for the momentary maximum in the voice-first invariant, H3). No compression
   or limiting. Evenness (no jump scares: a loop's loudest 400 ms at most 6 LU over its integrated loudness,
   measured on the bed alone, bed + motif and bed + each area motif) is fixed in the composition: the notes
   under the loudest moment lose 5 velocity and the stem is rendered again, at most 5 times and 15 velocity
   per note, keeping the no-jump-over-20 rule (`report.json` `softened` lists every pass).
6. **Encode** (`encode.py`). Opus in WebM and AAC-LC in M4A, `-fflags +bitexact -flags:a +bitexact
   -map_metadata -1`, so the same samples always give the same bytes; build.py encodes twice and compares.
   Each decoded file's loudness is compared with the source and the codec's loss made up (Opus drops about
   1.5 dB on noisy ambience). Opus runs CELT-only (`-application lowdelay`): in its default "audio" mode at
   24 kbps it switched modes half-way through the savanna and polar ambiences, changing their bandwidth and
   level for part of the loop (seen on the spectrograms, 3-4 dB per band). Ambience is also constant bitrate,
   with an 8 kHz top band. `codecDriftDb` (the decoded-minus-source level of ten stretches of the loop, per
   band) must stay within 3 dB for every ambience (events such as birds or drops move it 1-3 dB; the mode
   switching moved it 3.5-12 dB).
   Files are named `<stem>.<sha256 first 8>.<webm|m4a>`.

   | Stem | Opus (kbps) | AAC (kbps) |
   |---|---|---|
   | bed, land motif (mono) | 24 | 48 |
   | area motif (mono) | 20 | 40 |
   | ambience (stereo) | 24 | 48 |
   | cue (stereo) | 40 | 64 |

7. **Verify** every encoded file by decoding it: length, loudness within 1 LU of the source, true peak
   (loops at most -3 dBTP, cues -1), no clipping, the seam after the runtime weld (`audio/weld.ts`, a 10 ms
   **equal-gain** crossfade, critique M8) at codec offsets 0, 1056 and 2112 frames: the step across the wrap
   against the loop's in-body steps, the error around the wrap against the source played continuously (over
   the codec's own error elsewhere), and the 50 ms texture (RMS within 1 dB, centroid within 10%) against the
   same file playing straight through that moment, over how much the codec's two encodings of the same audio
   (the loop's ends and their copies in the margins) already differ. Then silence gaps, speech-band share, the tick detector, and the
   **heard signal**: decoded at 24 kHz and upsampled linearly as Chromium and WebKit do, with the image energy
   above 12 kHz measured (critique M6). Reading lands also get a fricative check: speech's 4-8 kHz band at
   least 20 dB over the ambience's loudest 400 ms in it at the activity trim (critique H5).
8. **Write** `public/audio/music/manifest.json` and `scripts/music/report.json` (kept out of `public/` so the 290 KB report never ships in the app) (every measurement, the toolchain versions,
   `sheetsHash` = SHA-256 of the sheets and pipeline sources with line endings made LF), and
   `scripts/music/out/` (gitignored): WAVs, 3-loop auditions, and `contact-sheet.png`, one spectrogram per
   stem as heard. **Look at the contact sheet after every build.**

## The contract table (as built; changed from spec 1.2 where the critique required)

SFX's palettes must read the key, mode and motif head from `manifest.json`, not from the spec's table.

| Land | Key (tonicMidi, mode) | Metre, bpm | Loop / area (s) | Bed core | Lead | Head |
|---|---|---|---|---|---|---|
| world | C 60 major | 4/4 64 | 30 / 15 (no areas) | strings 49 + harp 46 | flute 73 | 0,4,7,9,7 |
| jungle | F 65 major pentatonic | 4/4 80 | 24 / 12 | warm pad 89, nylon 24 | marimba 12 | 7,9,12,9,7 |
| reef | D 62 Lydian | 6/8 80 (dotted q.) | 24 / 12 | bowed glass 92, harp 46 (3 kHz low-pass) | vibraphone 11 | 12,9,7,9 |
| sky | G 67 major | 3/4 80 | 27 / 9 | harp 46, strings 49 | strings 48 | 7,12,14,16 |
| desert | A 69 Dorian | 4/4 64 | 30 / 15 | nylon 24, warm pad 89 | pan flute 75 | 0,3,5,7 |
| mountains | E-flat 63 major | 4/4 60 | 32 / 16 | strings 49, cello 42 (no choir) | horn 60 | 0,2,4,7,9 |
| savanna | B-flat 70 major pentatonic | 4/4 96 | 20 / 10 | marimba 12 ostinato | kalimba 108 | 4,2,0,2,4 |
| polar | B 71 Lydian | 4/4 60 | 32 / 16 | new-age pad 88, sweep pad 95 | celesta 8 | 7,4,7,12 |
| space | F-sharp 66 major pentatonic | 3/4 60 | 24 / 12 | warm pad 89, bowed glass 92 | music box 10 | 4,7,9,7,4 |
| waterfall | E 64 major | 6/8 60 (dotted q.) | 32 / 16 | harp 46, strings 49 | recorder 74 + echo | 9,7,4,7 |
| orchard | A-flat 68 major | 4/4 96 | 20 / 10 | nylon 24 "ukulele" strum, low conga | xylophone 13 | 0,4,2,7 |
| town | D-flat 61 major | 3/4 90 | 32 / 8 | piano 0 waltz, strings 49 | piano 0, glockenspiel bell | -5,0,2,4 |
| grove | A 69 major | 3/4 72 | 30 / 10 | strings 49, pizzicato 45 | harp 46 | 7,4,0,4,7 |
| canyon | G 67 Mixolydian | 4/4 96 | 20 / 10 | banjo 105, cabasa | steel guitar 25 + echo | 7,10,12,7 |
| wetlands | E 64 Dorian | 3/4 60 | 24 / 12 | electric piano 4, cello 42 | pizzicato 45 "raindrops" | 7,5,3,0 |

Neighbours on a World path differ in at least two of tonic, mode, tempo band, lead and bed core, every land
has its own motif opening (first three notes), and no head leaps more than 5 semitones
(`audio/musicManifest.test.ts`). Activity profile: `quiet` for the three reading lands, `music` elsewhere.

## Budgets

- Bytes per second of listed audio per stem kind (bitrate x 1.3 for VBR overshoot, + 4 KB container; critique
  M7), and in total 10.5 MB Opus, 16.5 MB AAC (`audio/musicManifest.test.ts`).
- Decoded memory: every land fits the engine's steady budget (`audio/musicLoader.ts landResidentBytes`).
- The celebrate and reward cues of a land last at most 4 s together (critique H3).

## Narration level

`audio/narrationLevels.json` holds the narration's level the mix is planned against. Until the sprite (gitignored,
87-124 MB) is measured it says `"status": "assumed"` and -21 LUFS (3 LU under the -18 target, critique M1).
`measure_narration.py` measures it per speaker on the machine that rendered it.

## Licence

`public/audio/music/LICENSE-FluidR3.txt` (MIT, Frank Wen) and `CREDITS.md`; `credits.json` here.
