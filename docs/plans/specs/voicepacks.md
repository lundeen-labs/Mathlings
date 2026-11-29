# Voicepacks: design spec

- **Status:** design, 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, *"And don't forget voicepacks."*
- **Scope:** how the recorded voices are split into packs, stored, versioned, loaded, cached, bundled
  per platform, rendered a pack at a time on the GPU machine, and tested.
- **Reads with:** `scripts/narration/PIPELINE.md` (how a clip is made), `docs/product/expansion-plan.md`
  §7 (reading audio: about 44 phonemes, about 900 words, the listening gate), and the audio mixer spec
  `docs/plans/specs/audio-music-sfx.md` (not written yet on 2026-11-29; §8 below is the seam both sides keep).

## 0. In one paragraph

Today every recorded line lives in one sprite: 4,681 clips, 7.7 hours, about 111 MB as WebM and about
165 MB as MP3, fetched whole on the first spoken line. A voicepack is the set of clips for one part of the
World. **Core** holds what can be heard before a land's voices have arrived: the World map, every land's
front page and signposts, the story moments on the maps, the name pieces, menus and Newton's corrections.
Each **land pack** holds what its animals and Newton say while the child plays there. A line said in play
in two or more lands goes to one **shared pack** for exactly those lands, so no clip is stored twice.
Reading gets a **sounds pack**: phonemes, letter sounds and words in one clear human voice. A pack is cut into
**parts** of about 6 MB, so the app never holds a whole land in memory and the first question plays after one
small download. Each file is named by a hash of its contents, so re-rendering one pack changes no other
pack's files. Web and desktop keep a land's voices after the first visit; the phone and tablet apps
ship every pack inside the app and never touch the network.

## 1. Where we are (measured 2026-11-29)

Measured from `public/audio/narration.json` and `scripts/narration/lines.json`:

| | Value |
|---|---|
| Lines the app can say | 6,406 (68 speakers) |
| Lines with a clip | 4,681 (all of them Jungle or World lines) |
| Lines with no clip yet | 1,725, all of them Coral Reef lines: they play in the device voice |
| Audio per character of text | 115.5 ms (cartoon voice, 70% speed baked in) |
| Sprite today | 7.7 h: about 111 MB WebM (Opus 32 kbps), about 165 MB MP3 (48 kbps) |
| Newton's hint lines | 2,920 of 6,406 lines (46%) |
| Newton's hint lines said in both the Jungle and the Reef | 692 (the same fact, "What is 2 minus 1?", in both lands) |

`audio/lines.test.ts` copes with lines that have no clip through two hand-written "pending batch" rules
(World lines; any newly opened place, matched by guide voice, place name and the regular expression
`/under the sea|The reef is bright/`). Each new land needs new rules. This spec replaces them with one rule
for every pack (§7).

**Growth.** The Jungle's 4 live areas say about 1,140 lines each; the Reef's 2 say about 1,200 each. The World
has 64 areas. If every area is built to that density, the voices reach about 50,000 to 70,000 lines,
about 80 to 115 hours, 1.2 to 1.7 GB as WebM and 1.8 to 2.5 GB as MP3. Packs do not make the total
smaller. They mean no device has to load all of it, and only a native app has to store all of it.

## 2. Pack boundaries

### 2.1 Four kinds of pack

| Pack | Id | Holds | Loaded |
|---|---|---|---|
| Core | `core` | Everything heard outside play, or in play in every land: the World map hello; each land page's host line; all 38 signpost lines; every guide's hello on its area card; the prologue, arrival and "come back and play" story moments; the name pieces said at launch; menus, rewards and grown-up screens; Newton's misconception corrections; Zen's breath and Journey's milestone lines when they are voiced | At start, always kept |
| Land | the land id: `jungle`, `reef`, `savanna`, ... | Everything said only while playing in that land: each guide's asks, "tap me" offers and praise at every CPA tier; Newton's hints for that land's items; the land's after-play story moments (an area helped, the land helped); name pieces a guide says in play; decodable book pages for a reading land | When the child enters the land |
| Shared | `shared-` + the lands it serves, joined by `-`, sorted: `shared-jungle-reef` | Play lines said in two or more lands, and nowhere outside play (today: Newton's hints for the 692 facts both lands serve) | With any land it serves |
| Sounds | `sounds` | Reading sound tokens in the Sound Voice: each phoneme, each letter sound and letter name, each whole word a reading activity says on its own | When a reading land is entered |

Design note (a departure from the brief that suggested putting land-page and signpost lines in each land's
pack): **every line heard on a map screen goes in core.** A land's host line, its guides' hellos and its arrival
moment are the first things a child hears there, before the land's pack has had time to arrive. Putting them
in the land pack would make the first hello the line most likely to be in the device voice, which Tyler has
called "loud, robotic". Map and launch lines together are about 12 minutes of audio, 2.9 MB. Newton's hints
are not in core either: they are said in play, and they are 46% of all audio, so core would grow with every land.

### 2.2 Where a line is heard

`allNarrationLines` already visits every place a line is spoken (each `add` call). Each call now also
records **where** the line is heard, and the line keeps the set of all of them in a new field `heard`:

| `heard` entry | Meaning | Today's sources |
|---|---|---|
| `launch` | heard at first launch or at every launch, before any land | `prologue` beat, `WELCOME_BACK` name pieces |
| `map` | heard on the World map, a land page or the Jungle's journey map | `worldLines()`, `arrive_land` and `visit_back` beats |
| `shell` | heard in menus, rewards, the collection, the grown-up area | reward and menu lines when voiced |
| `anywhere` | heard during play in any land | `CORRECTIONS[tag].speech` |
| `land:<land>@<skill>` | heard during play in one land, for items whose first skill is `<skill>` | asks, nudges, praise, hints of every item (land from `item.place` through `openPlaceById`, else `jungle`) |
| `land:<land>@story` | a land's after-play story moment | `place_helped`, `land_helped` beats (`beat.landId`) |
| `sounds:<class>` | a reading sound token, class `phoneme`, `letter` or `word` | the reading word bank (expansion plan R01 to R16) |

The `heard` strings are sorted and deduplicated, so `lines.json` stays deterministic.

### 2.3 The assignment rule

```ts
// audio/packs/assign.ts: pure, no I/O; used by the exporter and the tests, never shipped to the browser
export function packOf(heard: readonly string[]): PackId {
  if (heard.some((h) => h.startsWith("sounds:"))) {
    if (!heard.every((h) => h.startsWith("sounds:"))) throw new Error("a sound token is never also a plain line");
    return "sounds";
  }
  if (heard.some((h) => h === "launch" || h === "map" || h === "shell" || h === "anywhere")) return "core";
  const lands = [...new Set(heard.map((h) => h.slice("land:".length).split("@")[0]))].sort();
  return lands.length === 1 ? lands[0] : `shared-${lands.join("-")}`;
}
```

Every line gets exactly one pack. The same words said by two animals are already two lines, because the
speaker is part of the line id (`narrationLineId`), so a pack never holds another animal's voice by accident.

### 2.4 Lines that could belong to two packs

The rule follows **where the child hears the line**, never what the line names.

| Line | Heard | Pack | Why |
|---|---|---|---|
| Newton at the Jungle's east arrow: "This way to Word Waterfall, for reading!" | the Jungle map | `core` | A signpost is a map line. It names Word Waterfall but is never heard there. |
| Shelly on the Reef's page: "Click, clack! I am Shelly the Hermit Crab. Let's look in the pools!" | the Reef's land page | `core` | Map line: it can be heard before the Reef's pack is in. |
| Beaker after Banana Grove is helped: "... Shelly needs you next, at Shell Beach." | the Jungle, after play | `jungle` | Heard in the Jungle. Naming a Reef place does not move it. |
| Newton: "What is 2 minus 1? Think it through — you've got this." | play in the Jungle and the Reef | `shared-jungle-reef` | Said in play in exactly those two lands. |
| A guide's hello that is also said in play | map and play | `core` | Core wins over every land: it is always loaded. |
| Newton's correction for counting the start | play in every land | `core` | `anywhere`. |
| "/m/" in the Sound Voice | reading activities | `sounds` | Sound token. |
| Echo's carrier "Which picture starts with" before "/m/" | play in Word Waterfall | `waterfall` | The guide's words are a normal line. Only the token is in `sounds` (§2.7). |

When content changes the set of lands that say a line (a third land starts serving the fact 2 − 1), the line
moves to a new shared pack (`shared-jungle-reef-savanna`). That re-packs two shared packs from cached clips. It never
needs the GPU and never re-renders a voice.

### 2.5 Parts inside a pack

A part is one sprite file (in each encoding) plus its lip-sync file. It is the unit that is downloaded, cached
and held in memory. The pack is the unit that is owned, versioned, rendered and checked.

- **Tier.** `help` for hints and corrections (needed only after a miss), `say` for everything else.
- **Group.** In a land pack: the skill in the line's `heard` entries when there is only one, `story` for the land's
  after-play moments, `mixed` when a line serves items of two skills. In core: `launch`, `map`, `shell` or
  `anywhere`. In a shared pack: `all`. In the sounds pack: `phoneme`, `letter` or `word`.
- **Buckets.** A group too big for one part is split by the line's own hash:

  k = max(1, ⌈C / 13,000⌉) and bucket = (the line id read as a hexadecimal number) mod k

  | Symbol | Name | Holds | Units | Now |
  |---|---|---|---|---|
  | k | bucket count | how many parts the group is split into | parts | 1 to 4 |
  | C | group characters | the total length of the text of every line in the group | characters | a few hundred to about 50,000 |
  | 13,000 | part target | the text that makes about 25 minutes of speech at 115.5 ms per character: about 6 MB WebM, 9 MB MP3 | characters | fixed |
  | bucket | bucket number | which of the k parts this line goes in | 0 to k − 1 | |

- **Part key:** `<tier>-<group>-<bucket>`, for example `help-fluency.add_within_20-2`.

The rule is computed from text alone, in TypeScript, before anything is rendered. A new line changes only
its own group's parts. Today's lines make 47 parts: the largest is about 7.7 MB WebM and the middle one is 2.4 MB.
Core's `say-launch-0` part is about 0.5 MB, so the first words a child hears need only half a megabyte.

### 2.6 Today's lines under the rule

| Pack | Lines | With a clip | Without | Audio | WebM | MP3 |
|---|---|---|---|---|---|---|
| `jungle` | 3,858 | 3,849 | 9 | 6.56 h | 94.5 MB | 141.8 MB |
| `reef` | 1,710 | 0 | 1,710 | 2.98 h | 43.0 MB | 64.5 MB |
| `shared-jungle-reef` | 692 | 692 | 0 | 1.05 h | 15.1 MB | 22.7 MB |
| `core` | 146 | 140 | 6 | 0.24 h | 3.4 MB | 5.1 MB |
| **Total** | 6,406 | 4,681 | 1,725 | 10.8 h | 156 MB | 234 MB |

Audio for lines without a clip is estimated from their text at 115.5 ms per character. The 150 ms gap between clips is included.
The rule makes the reef's side effects visible: 9 Jungle story lines changed when their "needs you next" hand-off began
naming Shell Beach, and 6 core lines (the reef's arrival and "come back" moments) are new. Today's test hides
both inside the reef batch. Under §7, `core`, `jungle` and `reef` are explicitly pending until the next render.

### 2.7 Reading: the sounds pack and the Sound Voice

- **A separate voice.** Sound tokens are said by one human speaker, `soundvoice` ("the Sound Voice"), never
  by a cartoon animal. Every animal clip goes through the Praat PSOLA cartoon pass (`toon.py`). That pass
  reshapes voiced sound one pitch period at a time, and it handles hisses and pops (s, f, t, k) poorly, and those
  are exactly the sounds a phonics clip must get right. The Sound Voice joins the narrator in the human set:
  `toon.HUMAN` settings, no pitch, formant or bounce change.
- **Speed.** Phonemes are kept at natural speed (no stretch): a stretched /t/ is not a /t/. Words and
  book pages are slowed to `NARRATION_RATE` like every other line.
- **Loudness.** Words and pages use −18 LUFS. A phoneme is too short for the loudness meter (under 0.4 s), so
  phonemes are peak-normalised to −3 dBFS.
- **Encoding.** The sounds pack uses Opus 48 kbps with `-application audio` and MP3 64 kbps, because the
  hiss of /s/, /f/ and /th/ sits high. The whole pack is small: about 44 phonemes, 26 letter names and about
  900 words, under 5 MB.
- **How content refers to a token.** A reading line holds a slot: `"Which picture starts with {sound:m}?"`.
  `lines.ts` splits it into the guide's pieces ("Which picture starts with", "?"), which go in the land pack in the
  guide's voice, and the token `/m/`, which goes in the sounds pack. The token table `scripts/narration/sounds.json` maps each token to its class
  and to the respelling Chatterbox is given (`m` → `"mmm"`). `audio/packs/compose.ts` plays pieces and tokens in
  order, the way `speakTextWithName` plays the name today.
- **Never the device voice.** A device voice says "/b/" as "bee" or "buh", which teaches the wrong thing. A
  sound token never falls back. The session serves no item that needs a token until the sounds pack is in
  memory (`packReady("sounds")`). Whole words may fall back, because device voices say words correctly.
- **Listening gate.** The sounds pack counts as rendered only when every clip is approved in
  `scripts/narration/sounds-review.json` (`id → { recipe, approved, by, date }`) through
  `python -I scripts/narration/review_sounds.py`, which plays each clip and records yes or no. Approval is tied to
  the clip's recipe (§6.3), so a re-render needs a new approval. Expansion plan acceptance 4 still holds: 0 trailing
  vowels on the 6 stops /b p d t g k/. A clip that fails three Chatterbox takes is recorded by a grown-up
  (Tyler) and goes through the same −18 LUFS chain. The adult's recording is an asset like any other; it is never the child's voice.
- **Books.** Book pages are said only in their own land, so they go in that land's pack, in the Sound Voice.
  Read-along highlighting needs word timings. These are written per part as `<part>.<hash>.words.json`
  (`id → "the:0-180,cat:200-560"`) by forced alignment against the known text (torchaudio `forced_align` with the
  MIT-licensed `WAV2VEC2_ASR_BASE_960H` model), on the GPU machine.

### 2.8 The test that proves it

`audio/packs/assign.test.ts`:

1. Every line in `allNarrationLines()` has a non-empty `heard` and `packOf` returns a known pack for it: `core`, `sounds`, a land
   id from `LANDS`, or `shared-` followed by two or more land ids in sorted order.
2. Every line is in exactly one pack: grouping the assigned lines by pack is a partition of the line set (the union is the
   whole set, the packs do not overlap, none is empty).
3. The fixtures in §2.4 land where the table says, using the real copy (`signpostLine`, `guideHello`, `praiseFor`,
   `hintsFor`, `beatSpeech`).
4. No line with a `map`, `launch`, `shell` or `anywhere` entry is outside core. No `sounds:` line is outside `sounds`, and every
   `sounds` line is spoken by `soundvoice`.
5. Parts are deterministic: assigning twice gives the same parts, and adding one synthetic line changes only its own group's parts.
6. Fragmentation guard: at most 24 shared packs, and no land uses more than 8. Past that, it is time for a `facts` pack
   (risk R3).
7. Privacy guard: no line's text contains `{` or `}`. A slot is never rendered, and the child's name is never a line.

## 3. Files and manifests

### 3.1 Layout

```
public/audio/packs/
  index.json                                   tracked: every pack, its version, hash and parts
  core/
    clips.5d1c0a9e.json                        tracked: id -> [part, startMs, durationMs, recipe]
    say-launch-0.1f2e3d4c.webm                 ignored by git (binary)
    say-launch-0.7a6b5c4d.mp3                  ignored by git
    say-launch-0.0c1d2e3f.mouths.json          tracked: id -> "X0,B30,D110,..." lip-sync cues
    ...
  jungle/ ...
  shared-jungle-reef/ ...
  sounds/ ...                                  (plus <part>.<hash>.words.json for books and words)
```

- Every file except `index.json` is named `<name>.<hash>.<ext>`, where `<hash>` is the first 8 hex digits of the
  SHA-256 of its bytes. A file's name changes exactly when its contents change, so caches never serve a stale file
  and nothing needs a `?v=` query string.
- `.gitignore` swaps the two sprite lines for `public/audio/packs/**/*.webm` and `public/audio/packs/**/*.mp3`. The JSON
  stays tracked, as `narration.json` is today, so the tests run in CI and in the cloud without any audio.
- The build deletes JSON and audio files in a pack folder that the new index no longer names.

### 3.2 `index.json`

```json
{
  "format": 1,
  "packs": {
    "core": {
      "version": 4,
      "hash": "b71e09c4",
      "clips": "core/clips.5d1c0a9e.json",
      "lead": ["say-launch-0"],
      "parts": [
        {
          "key": "say-launch-0",
          "lines": 9,
          "seconds": 126.4,
          "recipe": "9b8a7c6d",
          "webm": { "file": "core/say-launch-0.1f2e3d4c.webm", "bytes": 503112 },
          "mp3": { "file": "core/say-launch-0.7a6b5c4d.mp3", "bytes": 756480 },
          "mouths": "core/say-launch-0.0c1d2e3f.mouths.json"
        }
      ]
    },
    "shared-jungle-reef": { "serves": ["jungle", "reef"], "...": "..." }
  }
}
```

- `version` goes up by 1 each time `hash` changes, so a log can say "reef v3". `hash` is the SHA-256 of the pack's clips
  file name and every part's file names, joined in key order.
- `recipe` on a part is the SHA-256 of the encode settings and every `id:recipe` pair in the part, in id order. When it is
  unchanged and the files exist, the build does not encode that part again.
- `lead` lists the parts a pack wants first: core's `say-launch-0`; for a land, the `say` parts of the first
  skill of each live area. Neighbouring lands are prefetched through their lead parts (§4.2).
- Validated by a Zod schema in `audio/packs/schema.ts`, shared by the runtime, the tests and the coverage script.

### 3.3 The clips manifest of one pack

```json
{
  "pack": "jungle",
  "format": 1,
  "parts": ["say-number_sense.count-0", "help-number_sense.count-0", "..."],
  "clips": { "n0a1b2c3d4e5f60": [0, 150, 4210, "9f3e2a1b"] },
  "skills": { "number_sense.count": ["jungle/say-number_sense.count-0", "jungle/help-number_sense.count-0", "shared-jungle-reef/help-all-1"] }
}
```

- `clips[id]` = [index into `parts`, start in ms, length in ms including the 60 ms tail pad, clip recipe].
- `skills` lists, for each skill the land teaches, every part (in this pack or a shared one) that holds a line its items say.
  The loader prefetches with it when a session starts (§4.2).
- Lip sync is per part (`*.mouths.json`), so memory follows the parts that are loaded, not the whole pack.

### 3.4 One pack never invalidates another

- Rendering or re-packing pack P writes only P's folder and P's entry in `index.json`. Every other entry is copied from
  the previous index byte for byte.
- A clip is rendered once, whatever pack it lands in: the clip cache (`E:/tools/chatterbox-cache`) stays keyed by
  line id and voice settings, so moving a line to another pack re-packs from the cache without the GPU.
- Content-hashed names mean a browser that cached `jungle` keeps using it, unchanged, after `reef` is re-rendered.

### 3.5 Migration from the single sprite

| Step | What changes | Who | Behaviour while it is in place |
|---|---|---|---|
| M1 | `lines.json` gains `heard`, `pack`, `part`. `pending.json` lists `core`, `jungle`, `reef`. Coverage is counted against the legacy `narration.json`, treated as holding clips for every pack | cloud | Nothing changes for players. The test now names the pending packs instead of guessing batches. |
| M2 | The pack player ships. It reads `audio/packs/index.json` and falls back to the legacy sprite when there is no index (a 404, or a file that fails the schema) | cloud | Players still hear the legacy sprite. |
| M3 | Tyler runs `npm run narration:build -- --repack` (CPU only, minutes): packs from the cached clips, no GPU. Then `-- --pending` renders the reef. The build also writes the legacy sprite while `--legacy` is on (the default during migration) | Tyler | Players get packs. Older installed copies still find the legacy files. |
| M4 | One release later: `--legacy` is removed, the legacy files and `audio/sprite.ts` are deleted, and the app deletes the old `narration-sprite` cache | cloud + Tyler | Packs only. |

## 4. Loading at runtime

### 4.1 What loads when

| Moment | Into memory | To disk only (web) | Priority |
|---|---|---|---|
| A line is asked for and its part is not loaded | that part | | P0 (now) |
| App start (sound on) | `index.json`, core's clips manifest, `core/say-launch`, then the rest of core; the home land's lead parts (the warm-up plays Jungle gateway items) | | P1 |
| The child enters a land (its page opens) | the land's clips manifest and those of the shared packs that serve it; the land's lead parts | the rest of the land's parts, one at a time | P2 / P3 |
| An area's session starts | the `skills` parts of the session's skills: `say` first, then `help` | | P1 |
| An item is shown | the parts holding its ask, nudge, praise and hint lines (`itemLineIds(item, level)`, the same story and hint functions the player already imports) | | P0 |
| The land is fully on disk | | the lead parts of each built neighbour along the paths (`signpostsOf`) | P4 |
| A reading land is entered | the whole sounds pack | | P1 |

- At most 2 foreground downloads (P0 to P2) and 1 background download (P3 and P4) run at once. A background
  download pauses while a foreground one runs.
- P3 and P4 run only when `navigator.connection?.saveData` is not true and the connection is not reported as
  `cellular` (where the browser reports it). On a phone that reports nothing they still run, but only for the
  current land (P3), never for neighbours (P4).
- Nothing loads while sound is off (`audio: false`), except a download the grown-up asked for (§5.1).
- A failed part is tried again after 30 s (`RETRY_AFTER_MS`, as today), so one dropped connection does not silence a land.

```mermaid
flowchart LR
  A[speakText] --> B{clip id in a loaded clips manifest?}
  B -- no --> D[device voice, on-device only]
  B -- yes --> C{its part in memory?}
  C -- yes --> E[play the clip from its part]
  C -- no --> F[load the part now, P0]
  F --> G{ready before the wait for this kind ends?}
  G -- yes --> E
  G -- no --> H{a sound token?}
  H -- no --> D
  H -- yes --> I[keep waiting; the item is not served without its sounds]
```

### 4.2 What plays while a pack is loading

The device voice (on-device voices only), as today. How long a line waits for its part depends on what it is for:

| Kind | Wait before the device voice | Why |
|---|---|---|
| ask, nudge | 3,000 ms | The child is looking at the board; a short wait beats a robot voice. |
| praise | 800 ms | The celebration beat is timed; praise must not arrive late. |
| hint, correction | 1,500 ms | |
| story, World, name pieces | 1,500 ms | |
| sound token | no fallback | §2.7 |

A line whose part arrives after the device voice has started is not replayed. `stopSpeaking()` cancels every line
still waiting for a part (the existing generation counter).

### 4.3 Memory

- Each loaded part is one `Blob` (fetched whole, as today, with no Range requests) and one `HTMLAudioElement`
  playing it from an object URL.
- **Budget** for loaded parts: `navigator.deviceMemory` ≤ 2 GB: 24 MB; ≤ 4 GB: 48 MB; more: 96 MB; not reported
  (iOS, Safari, Firefox): 48 MB. At most 16 parts are loaded at once, whatever their size.
- **Pinned** (never unloaded): core's `launch` and `map` parts, and the parts of the session's current skills.
- **Unloading** is least-recently-used beyond the budget: revoke the object URL, empty `src`, drop the element. When
  the child leaves a land on a device with 2 GB or less, that land's parts are unloaded at once. Leaving a land never
  deletes its parts from disk.

### 4.4 The player

`audio/packs/player.ts` replaces Howler for narration. One `<audio>` element per loaded part: seek to the clip's
start, play, and stop on a timer at its length. This is Howler's sprite method, about 150 lines. Reasons:

1. The voice must go through the mixer's voice bus (§8), which needs one stable media element per part to connect
   once (`createMediaElementSource`). Howler's HTML5 mode hands out pooled elements internally.
2. Apple's Safari documentation says that on iOS the `volume` of a media element cannot be set from script. Today's
   narration probably ignores the volume buttons on iPhone and iPad (to confirm in the VP7 spike). A Web Audio gain
   on the voice bus fixes it.

`spriteHasLine`, `spriteLineDurationMs`, `spritePositionMs`, `spriteMouthCues` and `stopSprite` keep their meaning
under pack names (`clipDurationMs` and so on). A clip's length is known once its pack's clips manifest is loaded, even
before its part is. The lip-sync code (`audio/mouth.ts`) is unchanged.

## 5. Per platform

### 5.1 Web browser and installed PWA

| What | How | Why |
|---|---|---|
| `audio/packs/index.json`, `audio/packs/core/*.json` | **precache** (`globPatterns`) | Tiny; updated with every deploy; the app knows its packs offline. |
| Every other file under `audio/packs/` | **runtime cache**, `CacheFirst`, one cache `voicepacks`, status 200 only, no expiry plugin | Workbox does not activate a service worker until its whole precache has downloaded; precaching audio would tax every install. File names are content hashes, so cache-first is always correct. |
| Old part files | the app deletes `voicepacks` entries the current index does not name, at start, after the index loads | Hashed names never expire on their own. |
| Offline | after the first visit to a land, once its P3 downloads finish; core after the first launch | |
| Installed desktop PWA (`display-mode: standalone` and `pointer: fine`) | "Keep every land's voices on this device" is **on**: every pack's playable encoding downloads to disk in idle time; `navigator.storage.persist()` is asked once | Laptops have room and are often taken where there is no Wi-Fi. |
| Phone and tablet browsers | the same setting is **off**; a grown-up can turn it on (§10, VP10) | Data plans. |
| Storage full (`QuotaExceededError`) | delete the land packs used least recently (never core, never the current land) and try again; if it still fails, play from memory only | |

Only one encoding is downloaded on a device: WebM where `canPlayType('audio/webm; codecs="opus"')` answers, otherwise MP3. If a
WebM file is missing, the player moves on to MP3, as `fetchAudio` does today.

The existing `expansion-plan.md` line "precache the land the child is in" means kept on disk after the first visit. It
does not mean the Workbox precache, for the reason in the table.

### 5.2 Android (Capacitor)

**Default: every pack ships inside the app, WebM only. The app never downloads voices.**

- A tablet with no internet must still talk, and the ADR's "no network needed" and `connect-src 'self'` stay true.
- `scripts/mobile/prune-native-audio.mjs` keeps working per part: it deletes `public/audio/packs/**/*.mp3` from
  the Android copy and rewrites that copy's `index.json` without `mp3` entries, so the player never asks for a missing file.
- **Store size.** Google Play's limits are measured on compressed download size; Opus does not compress
  further. The base module is believed to be limited to 200 MB (Play's help page lists 200 MB per feature module,
  1.5 GB per asset pack and 4 GB in total). Core, Jungle, shared and Reef come to about 156 MB WebM plus about 18 MB of app
  and art, so the Android app reaches the base-module limit with about the Jungle's 3 new areas.
- **Then:** every pack except core moves into one install-time asset pack `voices` (Play Asset Delivery). Install-time
  packs install with the app and their files sit in the app's assets like any other, so `public/audio/packs/...` keeps its path.
  **Spike first (VP9):** confirm that Capacitor's local web server reads files from an install-time asset pack. If it
  does not, the fallback is a small native plugin that serves those files.
- **Later, past about 1 GB installed:** on-demand asset packs, downloaded from Google Play (not from a server of
  ours) through the Play Core API, kept in the app's files and served with `Capacitor.convertFileSrc`. This needs Tyler's decision (Q3).
- Low-end tablets (Fire HD 8, 2 to 3 GB of memory): the 24 MB memory budget applies.

### 5.3 iOS (Capacitor)

**Default: every pack ships inside the app, MP3 only. The app never downloads voices.**

- iOS 15 and 16 WKWebView cannot play Opus in WebM, so iOS keeps MP3. The pruning script deletes the WebM copies and
  rewrites the native index, as on Android.
- The App Store takes apps up to 4 GB. Above 200 MB, iOS asks before downloading on mobile data (by default; the user
  can change this). Today's packs come to about 234 MB of MP3.
- Past about 1 GB of IPA: Q4 (AAC at 32 kbps instead of MP3 at 48 kbps, about a third smaller) and, for iOS 26 and later
  only, Apple-hosted background assets. Neither is the default.
- There are no service workers inside the iOS app, and none are needed: the files are local and a 6 MB part reads in well under a second.

### 5.4 Privacy (COPPA)

- Pack requests are plain same-origin GETs of static files: no query strings, no cookies, no headers added by the app,
  and nothing about the child. The only thing a host's logs can learn is which land's voices were fetched, which
  is "support for internal operations". The deployment checklist must say that the host keeps no analytics on those
  logs.
- The native apps make no requests at all.
- The child's name is never rendered: `nameLinePieces` exports only the words around the slot, the privacy guard
  (§2.8, item 7) fails on any `{` or `}` in a line, and nothing in `audio/packs/` reads the `profile` or `nameAudio`
  stores (a test scans the imports of `audio/packs/`).
- No audio from the child, ever: the Sound Voice and any human fallback recordings are made by grown-ups on the GPU
  machine.

### 5.5 Sizes per platform

| | Stored | First download before the first words | Held in memory |
|---|---|---|---|
| Web, today | 111 MB WebM or 165 MB MP3, fetched whole | 111 MB | the whole file as a Blob |
| Web, packs | core plus the lands visited (Jungle about 110 MB with its shared pack) | 0.5 MB (`say-launch-0`) | 24 to 96 MB |
| Android, packs | about 156 MB now (WebM); 1.2 to 1.7 GB at full build-out | none | 24 to 96 MB |
| iOS, packs | about 234 MB now (MP3); 1.8 to 2.5 GB at full build-out | none | 48 MB |

## 6. Incremental rendering on Tyler's Windows machine

### 6.1 Commands

Run from the repository root (`E:\source\repos\Apps\Mathlings`):

| Command | What it does | Needs |
|---|---|---|
| `npm run narration:lines` | writes `lines.json` with `heard`, `pack` and `part` | Node |
| `npm run narration:coverage` | prints the coverage table below; `-- --json` writes it for the notebook (VP14) | Node (runs anywhere, the cloud included) |
| `npm run narration:build -- --pack reef` | exports the lines, renders the Reef's **missing and stale** clips, re-packs only `reef` and the shared packs that serve the Reef | GPU |
| `npm run narration:build -- --pack reef --pending` | the same, but **missing only**: clips whose id is not in the pack's clips manifest. Stale clips stay as they are | GPU |
| `npm run narration:build -- --pending` | every pack's missing clips | GPU |
| `npm run narration:build -- --repack` | no rendering: rebuild every pack's files from cached clips (migration, a part-size change, a line moving between packs) | CPU |
| `npm run narration:build -- --pack sounds` | the Sound Voice's tokens; no cartoon pass; phonemes at natural speed | GPU |
| `npm run narration:build` | every pack, missing and stale clips; only changed parts are encoded | GPU |
| `E:\tools\chatterbox-venv\Scripts\python.exe -I scripts\narration\pick_voices.py` | gives every new speaker in `voices.json` its own LibriTTS-R reader | Hugging Face access |
| `E:\tools\chatterbox-venv\Scripts\python.exe -I scripts\narration\pick_voices.py --clear soundvoice` | writes 5 candidate Sound Voices to `E:\tools\chatterbox-voices\candidates\soundvoice\` to listen to | Hugging Face access |
| `E:\tools\chatterbox-venv\Scripts\python.exe -I scripts\narration\pick_voices.py --choose soundvoice <reader id>` | keeps one: writes the reference clip and the credits | |
| `E:\tools\chatterbox-venv\Scripts\python.exe -I scripts\narration\review_sounds.py` | plays each new sound clip and records yes or no in `sounds-review.json` | speakers |
| `npm test -- audio/` | confirms the packs against the line list | Node |

- `--pack` takes one id or a comma list (`--pack reef,core`). `render_parallel.py` passes it, with `--pending`, to every
  worker and to the final pass, so workers render only the selected lines.
- A speaker without a reference clip stops only the packs it speaks in. A new space animal without a voice does not
  block rendering the Reef.
- When a selected pack ends with 0 missing and 0 stale, the build removes it from `scripts/narration/pending.json` and
  says so. Tyler commits the changed JSON. The audio files are ignored by git, as today.
- After each render the build prints a listening list: one clip per speaker per pack it touched, played with `ffplay` when
  `--audition` is given.

Coverage report (illustrative, today's numbers):

```
pack                 state     lines  rendered  missing  stale  orphan   audio    webm     mp3
core                 pending     146       140        6      0       0   14 min   3.4 MB   5.1 MB
jungle               pending   3,858     3,849        9      0       0  6.56 h   94.5 MB 141.8 MB
shared-jungle-reef   rendered    692       692        0      0       0  1.05 h   15.1 MB  22.7 MB
reef                 pending   1,710         0    1,710      0       0  2.98 h   43.0 MB  64.5 MB
```

- **rendered:** in the pack's clips manifest with the current recipe.
- **missing:** not in the manifest.
- **stale:** in the manifest with an older recipe (a voice, tone, speed or engine change since it was made).
- **orphan:** in the manifest, but no longer said by anything in the pack.

### 6.2 Which clips are reusable

A line id is a hash of its speaker and its text, so an unchanged line keeps its id whatever pack it moves to, and the
clip cache already holds it. `--pending` and `--repack` rely on this. Moving the 692 shared hints from `jungle` to
`shared-jungle-reef` needs no GPU at all.

### 6.3 The recipe: how CI knows a clip is stale

The clip cache key in `render.py` includes the reference clip's bytes, which live only on the GPU machine. CI needs a
fingerprint it can rebuild from tracked files. Each clip's **recipe** is the first 8 hex digits of the SHA-256 of
this exact string:

```
v{version}|{engine}|{speaker}|reader={libritts_r_speaker}|f0={median_f0_hz:.1f}|energy={energy:.3f}|pace={pace:.3f}|class={emotion class}|ex={exaggeration:.3f}|cfg={cfg_weight:.3f}|rate={NARRATION_RATE:.3f}|toon={toon version}|human={0 or 1}|lufs={target:.1f}|{line id}
```

| Field | Name | From | Example |
|---|---|---|---|
| `version`, `engine`, `toon`, `lufs` | recipe constants | `scripts/narration/recipe.json` (new; `render.py` checks that `toon` equals `toon.VERSION`) | `1`, `chatterbox`, `3`, `-18.0` |
| `reader`, `f0` | the speaker's reader and its pitch | `voice-credits.json` | `1089`, `95.0` |
| `energy`, `pace` | the speaker's tone | `voices.json` (1.000 when unset) | `1.200`, `0.900` |
| `class`, `ex`, `cfg` | the line's emotion class (the most excited of its kinds) and its two Chatterbox settings | `scripts/narration/emotion.json` (the `EMOTION` table moved out of `render.py`) | `praise`, `1.300`, `0.300` |
| `rate` | speaking speed baked into the clip | `NARRATION_RATE` in `core/constants.ts` | `0.700` |
| `human` | 1 for the narrator and the Sound Voice (no cartoon pass) | `recipe.json` `human` list | `0` |

Numbers are formatted to a fixed count of decimals after rounding to 3 places, never with the language's default
float printing. TypeScript (`audio/packs/recipe.ts`) and Python (`scripts/narration/recipe.py`) are checked against
the same golden cases in `scripts/narration/recipe-fixtures.json`. A speaker with no row in `voice-credits.json` has no
recipe, and its lines can only be in a pending pack. The test message says to run `pick_voices.py`.

### 6.4 Voices for new speakers

- **New natives and new space animals:** add the speaker's row to `voices.json` (`target_hz` from its size, `energy`
  and `pace` from its character, `profile` in words), then run `pick_voices.py`. It already gives every speaker without credits its own reader,
  by one optimal matching within 12 Hz, never reusing a reader. Commit `voice-credits.json`. Until then the
  speaker's packs stay pending, and `game/characters/roster.test.ts` names the missing reader.
- **The Sound Voice:** chosen for clarity, not pitch. `pick_voices.py --clear soundvoice` scores unused readers from
  LibriTTS-R `test.clean` and `dev.clean`. It keeps those with a predicted naturalness (UTMOS) of at least 4.3 on their own clips,
  ranks them by phoneme error rate (a wav2vec2 phoneme recogniser against the transcript's phonemes), then by how
  steady their speaking rate is, and writes the top 5 as WAV files to listen to. Default: the best one in the 165-255 Hz range,
  unless Tyler picks another (Q7).

### 6.5 `pending.json`

```json
{
  "_doc": "Packs allowed to miss or hold stale clips until the GPU machine renders them. The build removes a pack when it is complete.",
  "core": { "since": "2026-11-29", "why": "the Reef's arrival and come-back-and-play moments" },
  "jungle": { "since": "2026-11-29", "why": "9 area-helped moments now hand over to Shell Beach" },
  "reef": { "since": "2026-11-29", "why": "the Coral Reef opened: Shell Beach and Kelp Forest" }
}
```

A copy edit made in the cloud to a rendered pack makes the test fail with: *"jungle: 3 lines have no clip. Render
on the GPU machine with `npm run narration:build -- --pack jungle --pending`, or add jungle to
scripts/narration/pending.json."* Until the render, the existing clips still play and the edited lines use the device voice.

## 7. Changes to `audio/lines.test.ts`

The `describe("narration pipeline outputs")` block is rewritten. `worldOnly`, `worldRendered`, `jungleIds`, `opened`,
`BATCH_VOICES`, `BATCH_NAMES`, `BATCH_WORDS`, `reefBatch` and `reefRendered` are deleted. The `narrationLineId` and
`allNarrationLines` blocks stay as they are.

| # | Test | Fails when |
|---|---|---|
| 1 | `lines.json` is the current list | it differs from `assignPacks(allNarrationLines())` (now with `heard`, `pack`, `part`) |
| 2 | every pack is rendered or pending | a pack with lines is neither in `index.json` nor in `pending.json`; or `pending.json` names a pack that has no lines |
| 3 | a rendered pack has every line | any of its lines has no clip |
| 4 | a rendered pack has no stale clip | a clip's recipe differs from `recipeOf(line)` |
| 5 | a rendered pack has no orphan | its manifest holds a clip for a line the pack no longer says |
| 6 | pending means work remains | a pending pack has 0 missing and 0 stale clips ("reef is complete; remove it from pending.json"), or has no `since` and `why` |
| 7 | every clip is a real clip | part index out of range, start below 0, length 0, overlap with the next clip in the same part, or end past the part's `seconds` |
| 8 | every clip has lip sync | a clip has no entry in its part's mouths file (pending packs: only the clips they hold) |
| 9 | the index matches the files | a referenced JSON file is missing, a pack folder holds JSON the index does not name, a part's recorded `bytes` is over 12 MB (WebM) or 18 MB (MP3), or a shared pack's `serves` does not match its id |
| 10 | the sounds pack is approved | `sounds` is rendered and a clip has no approval for its current recipe |
| 11 | legacy mode (M1 to M3) | with no `index.json`, tests 2 to 6 run against `narration.json`, treated as every pack's clips (no recipe check) |

The messages name the pack and the exact command (§6.1). The binary files are never read, so the tests run in CI
and in this container.

## 8. Coexistence with the audio mixer

The mixer (music, sound effects, chimes, one volume per bus) is being built at the same time. Its spec did not exist
when this was written. If its names differ, the voicepack side adopts the mixer's names; the shape below stays.

- **Routing.** Narration owns its media elements. When the mixer is present and its audio context is `running`,
  `audio/packs/output.ts` connects each part's element once: `createMediaElementSource(element).connect(voiceBusInput())`.
  When the mixer is absent, audio is off, or the context is still suspended (no tap yet), the element plays unrouted at
  `element.volume = voice level`. An element is never connected while the context is suspended, because a connected element
  plays nothing until the context resumes.
- **Ducking by events, not by signal.** The device voice (Web Speech) and the child's name recording cannot be routed
  through Web Audio, so the mixer cannot hear them. Narration publishes `audio/speechEvents.ts`:
  `onSpeech((e: { phase: "start" | "end"; source: "clip" | "device" | "name"; speaker: string; lineId: string | null }) => void)`.
  The mixer lowers music on `start` and restores it after `end`. The amount, attack and release belong to the mixer.
- **Levels.** The voice bus gain is the voice level. The device voice uses `utterance.volume = effectiveVoiceLevel()`, read
  from the mixer (from `audio/volume.ts` until the mixer replaces it).
- **Guide stings.** A sting that is a spoken line ("Click, clack!") is a narration line and follows §2. A sting that is not
  speech is the mixer's asset and is not in any voicepack.

| File | Owner | Notes |
|---|---|---|
| `audio/packs/**`, `audio/speechEvents.ts`, `audio/lines.ts`, `audio/lineId.ts`, `audio/lines.test.ts`, `audio/sprite.ts` (until removed), `audio/mouth.ts` | voicepacks | |
| `audio/narration.ts`: `speakText`, `stopSpeaking`, `speakWithDeviceVoice`, `narrationDurationMs`, `speakPrompt` | voicepacks | The chimes (`playSuccessChime`, `playRetryChime`, `getAudioContext`) move to the mixer's files, done by the mixer. Whichever change lands second rebases. |
| `audio/nameClip.ts`, `audio/speakWithName.ts` | voicepacks (emit calls only) | |
| the mixer module, the buses, `audio/volume.ts`, `audio/VolumeControl.tsx`, music, sound effects, `settings/` | mixer | |
| `scripts/narration/**`, `public/audio/packs/**`, `scripts/mobile/prune-native-audio.mjs` | voicepacks | |
| `scripts/music/**`, `public/audio/music/**`, `public/audio/sfx/**` | mixer | |
| `vite.config.ts` | mixer | `narrationWorkbox(audioEnabled)` keeps its signature, so voicepacks never edit `vite.config.ts`. Music's runtime caching is added beside it by the mixer. |

## 9. Tests and acceptance gates

**New unit tests** (Vitest, happy-dom, co-located):

- `audio/packs/assign.test.ts`: §2.8.
- `audio/packs/recipe.test.ts`: golden fixtures, field formatting, a speaker without credits.
- `audio/packs/coverage.test.ts`: rendered, missing, stale and orphan on synthetic manifests; legacy mode.
- `audio/packs/index.test.ts`: the schema rejects a bad index; the encoding choice; a missing WebM falls back to MP3; no index falls back to legacy.
- `audio/packs/loader.test.ts` (fake fetch, fake clock): start order (index, core clips, `say-launch`); entering a land
  loads its lead parts; P0 jumps the queue; at most 2 foreground downloads and 1 background; a 30 s retry; neighbours only
  when allowed; nothing loads with sound off.
- `audio/packs/budget.test.ts`: the budget by `deviceMemory`; LRU never unloads pinned parts; loaded bytes stay at or under
  24 MB over a scripted 200-item session at `deviceMemory = 2`.
- `audio/packs/player.test.ts`: seek, stop on time, position for lip sync, duration from the manifest before the part
  loads, the waits per kind (§4.2), `stopSpeaking` cancelling a waiting line, a sound token never reaching the device voice.
- `audio/packs/store.test.ts`: the sweep keeps exactly the files the index names; the quota path evicts the right packs.
- `audio/speechEvents.test.ts`: start and end for clip, device voice and name; end fires on stop.
- `scripts/narration/workbox.test.ts`: the precache globs and the `voicepacks` route; audio off caches nothing.
- `audio/packs/compose.test.ts`: pieces and tokens in order; giving way when speech is stopped.

**New end-to-end test** `e2e/voicepacks.spec.ts`, with tiny silent fixture packs in `e2e/fixtures/voicepacks/` served by
route interception, so CI needs no real audio:

- The first audio request is `core/say-launch-0`, and no audio request before the first spoken line is over 600 KB.
- Entering the Reef requests Reef parts and no Jungle-only part.
- Offline after one visit: visit the Reef online, go offline, reload, enter the Reef. The ask's speech event reports `source: "clip"`.
- Every pack request is same-origin, with no query string and no cookie. The existing zero-third-party test still passes.
- Runs in every project, `phone-landscape` included.

**Gates** (all must hold to call voicepacks done):

| # | Gate |
|---|---|
| G1 | `npm run verify` green. The pack player adds at most 6 KB gzip to the app's JavaScript (checked by the existing bundle budget). |
| G2 | All the tests above green. The e2e count rises by the new spec. |
| G3 | On Tyler's machine, `npm run narration:coverage` shows 0 missing and 0 stale for every pack not in `pending.json`. |
| G4 | `npm run narration:build -- --pack reef` changes only `public/audio/packs/reef/`, the folders of shared packs that serve the Reef, and those packs' entries in `index.json` (checked with `git diff --stat`). |
| G5 | First launch on a throttled connection: the launch part arrives first and the prologue's first line plays from a clip. |
| G6 | Offline replay of a land visited once (the e2e above, and once by hand on the installed PWA). |
| G7 | Memory: the budget test, and a 30-minute session by hand on the Fire HD 8 with no reload or crash. |
| G8 | Android base module at or under 200 MB (`scripts/mobile/size-check.mjs`); the iOS IPA size printed; neither native copy holds a URL that is not local. |
| G9 | Privacy: the guards in §5.4 are tests. |
| G10 | Tyler listens to the listening list for each newly rendered pack. |
| G11 | Sounds: 0 trailing vowels on the 6 stops, and every clip approved. |

## 10. Work packages

Sizes: **S** up to 1 day, **M** 2 to 4 days, **L** 1 to 2 weeks. "Cloud" means it can be built and tested in this
container; "GPU machine" means it needs Tyler's machine to run for real. Each file has one owner. Where a package
touches a file outside `audio/` or `scripts/narration/`, the line names it.

| WP | What | Owns (creates or changes) | Depends on | Size | Where |
|---|---|---|---|---|---|
| VP1 | Where lines are heard, and pack and part assignment | `audio/lines.ts`, `audio/packs/assign.ts` + test, `audio/packs/schema.ts` (Zod: index, clips, pending; land it first, on day 1), `audio/packs/types.ts`, `scripts/narration/export-lines.mjs`, `scripts/narration/lines.json` | none | M | cloud |
| VP2 | Recipe fingerprint | `scripts/narration/recipe.json`, `scripts/narration/emotion.json`, `scripts/narration/recipe.py`, `scripts/narration/test_recipe.py`, `scripts/narration/recipe-fixtures.json`, `audio/packs/recipe.ts` + test | none | S | cloud (TS); GPU machine (Python test) |
| VP3 | Pack builder | `scripts/narration/render.py`, `render_parallel.py`, `build.mjs`, `scripts/narration/packing.py` (new), `scripts/narration/PIPELINE.md`, `.gitignore` (the audio lines), `public/audio/packs/**` (generated) | VP1, VP2 | L | GPU machine; packing tested on the CPU with synthetic WAV files |
| VP4 | Coverage and the per-pack test rule | `audio/packs/coverage.ts` + test, `scripts/narration/coverage.mjs`, `scripts/narration/pending.json`, `audio/lines.test.ts`, `package.json` (the `narration:coverage` script only) | VP1, VP2 (runs against the legacy sprite before VP3) | M | cloud |
| VP5 | Pack player and loader | `audio/packs/index.ts`, `loader.ts`, `player.ts`, `budget.ts`, `itemLines.ts` + tests, `audio/narration.ts` (speech functions only), `audio/sprite.ts` (becomes the legacy adapter), `audio/sprite.test.ts`, `audio/narration.test.ts` | VP1 (schema) | L | cloud |
| VP6 | Telling the loader where the child is | `audio/packs/context.ts` + test, and one call each in `shell/App.tsx` (start), `world/LandView.tsx` and `worldmap/WorldMapView.tsx` (enter a land), `shell/session.ts` (session skills), `player/ActivityPlayer.tsx` (`prepareItemVoice`). These are other domains' files: one line each, landed as a small rebase after the whole-game design work | VP5 | S | cloud |
| VP7 | Speech events and voice-bus output | `audio/speechEvents.ts` + test, `audio/packs/output.ts` + test, the emit calls in `audio/nameClip.ts`; spike: `createMediaElementSource` on an iOS 15 WKWebView with a blob URL, and whether `element.volume` is ignored there | VP5; the mixer's voice-bus API | S to M | cloud, plus one iOS device or simulator |
| VP8 | Web caching and offline | `scripts/narration/workbox.ts` + test, `audio/packs/store.ts` + test | VP5 | M | cloud |
| VP9 | Native packaging | `scripts/mobile/prune-native-audio.mjs`, `scripts/mobile/size-check.mjs` (new; called at the end of the prune script, so `package.json` is untouched), `android/voices/**` (new asset pack module), `android/settings.gradle`, `android/app/build.gradle` (`assetPacks`); spike first: does Capacitor's local server read install-time asset pack files? | VP3 (layout) | S spike + M | GPU machine or any machine with the Android SDK |
| VP10 | Grown-up panel "Voices on this device" | `parent/VoicesPanel.tsx` + test (each land: on the device or not, its size, Download, Remove; the keep-everything switch), one mount line in `parent/ParentArea.tsx` | VP8 | S to M | cloud |
| VP11 | Sounds pack and the Sound Voice | `scripts/narration/sounds.json`, `sounds-review.json`, `review_sounds.py`, `pick_voices.py` (`--clear`, `--choose`), the `soundvoice` rows in `voices.json` and `voice-credits.json`, `audio/packs/compose.ts` + test; one-line `recipe.json` `human` entry; a phoneme path in `render.py` after VP3 merges | VP3, VP5; the reading word bank (`content/wordBank.ts`, the reading workflow) | M | GPU machine |
| VP12 | End-to-end | `e2e/voicepacks.spec.ts`, `e2e/fixtures/voicepacks/**` | VP5, VP6, VP8 | M | cloud |
| VP13 | Remove the legacy sprite | delete the legacy path in `audio/sprite.ts`, `public/audio/narration.json`, `narration-mouth.json`, `--legacy`, coverage's legacy mode; delete the old `narration-sprite` cache | VP3 to VP8 merged; Tyler's first pack render committed; one release out | S | cloud |
| VP14 | Size notebook (the standing "visualise every explanation" rule) | `notebooks/voicepacks.py` (marimo), reading `coverage.mjs --json` into a DuckDB table `voicepacks`; sliders for the Opus and MP3 bitrates, the part target and how many areas are built; one panel per column | VP4 | S | cloud |

**Order.** Wave 1, in parallel: VP1, VP2, VP5 (against VP1's schema from day 1), VP7 once the mixer names its voice bus.
Wave 2: VP3, VP4, VP6, VP8. Wave 3: VP9, VP10, VP12, VP14. Wave 4: VP11 with the reading strand; VP13 last.

## 11. Risks and open questions

### Risks (handled by the plan, or flagged to their owners)

| # | Risk | Handling |
|---|---|---|
| R1 | Story moments bake the "needs you next" hand-off into one clip, so with n live areas the variants grow like n², and `allStoryBeats` walks 2ⁿ combinations. Opening the Reef already changed 9 Jungle clips. | For the story workflow: split `place_helped` into its thanks, its stamp and its hand-off as separate clips. Until then each new area makes the previous land's pack pending, which §6.5 states plainly. |
| R2 | Newton's per-item hints are 46% of all audio, so full build-out reaches 1.2 to 1.7 GB of WebM. | Packs make the total optional on the web. Native size is tracked by G8 and Q3/Q4. |
| R3 | As more math lands share facts, shared packs fragment. | The guard in §2.8 (item 6). Past it, a `facts` pack holds Newton's fact hints by activity kind, not by land; this is a decision for then. |
| R4 | Capacitor reading Play install-time asset packs is not verified. | VP9 spike before the Android app crosses 200 MB, likely with the Jungle's 3 new areas. |
| R5 | iOS: a media element routed through Web Audio plays silently while the context is suspended; element volume is probably ignored. | Connect only when the context is `running` (§8); VP7 spike. |
| R6 | Audio files are ignored by git, so a deploy from a checkout without them serves an index whose files are missing (as today). | `npm run build` prints which packs have missing files; the player falls back to the device voice. |
| R7 | Cloud copy edits keep making rendered packs pending. | A one-line `pending.json` entry; the test message says exactly what to do. |
| R8 | Safari deletes the stored files of a site not added to the home screen after 7 days without use. | Re-downloaded on the next visit; installed PWAs are exempt and call `persist()`. |
| R9 | Chatterbox may not make clean stop consonants. | §2.7 listening gate; a grown-up's recording as the fallback (expansion plan risk 2). |
| R10 | Python and TypeScript could format a number differently and flag every clip stale. | Fixed formatting and shared golden fixtures (§6.3). |
| R11 | Other workflows edit `audio/narration.ts`, `package.json` and the shell at the same time. | §8 ownership table; VP6 lands last as a small rebase; `size-check.mjs` avoids `package.json`. |
| R12 | Fire tablets use the Amazon Appstore, which has no Play Asset Delivery. | Q13. |

### Open questions for Tyler (each has a default; the default ships if nobody decides)

| # | Question | Default |
|---|---|---|
| Q1 | Map lines (land pages, signposts, guide hellos, arrivals) in core, or in each land's pack? | Core, so the first hello in a land is never the device voice (§2.1). |
| Q2 | A line said in two lands: one shared pack, or a copy in each land's pack? | One shared pack. Copies would have added 15 MB, a quarter of the Reef's audio. |
| Q3 | Phone and tablet apps: every pack inside the app, or core in the app and lands downloaded later? | Inside the app: it plays on a tablet with no internet, and no request ever leaves the device. Android moves land packs into a Play install-time asset pack when the base module nears 200 MB. Downloads come only from Google Play or Apple, never from a server of ours, and only if you decide so later. |
| Q4 | iOS audio: MP3 at 48 kbps, or AAC at 32 kbps (about a third smaller)? | MP3, until you have compared the two on the same lines. |
| Q5 | Opus at 32 kbps, or 24 kbps (a quarter smaller)? | 32 kbps, until a listening test. |
| Q6 | Who says the reading sounds: a clear human Sound Voice, or Echo in his cartoon voice? | The Sound Voice says the sounds; Echo asks the questions around them. |
| Q7 | The Sound Voice: which reader? | The clearest of 5 candidates you listen to; female range (165-255 Hz) unless you pick otherwise. |
| Q8 | Desktop installed app: download every land's voices in the background? | Yes on an installed desktop app; no on phone and tablet browsers (a grown-up can switch it on). |
| Q9 | Prefetch the next lands' voices on mobile data? | No. Only on connections not reported as mobile data, and only each neighbour's first parts. |
| Q10 | How long a line waits for its voice before the device voice speaks? | Questions 3 s, praise 0.8 s, hints and the rest 1.5 s; reading sounds never use the device voice. |
| Q11 | Replace Howler for narration with a small player of our own? | Yes (§4.4); Howler stays available to the music side. |
| Q12 | Keep the single sprite for one release after packs ship? | Yes, then delete it (VP13). |
| Q13 | Fire tablets: Amazon Appstore, or sideloading for the family only? | Google Play for the stores; for the family, a sideloaded universal APK that holds every pack. |

## 12. Sources

- Google Play size limits (compressed download size; 200 MB per feature module, 1.5 GB per asset pack, 4 GB in total): https://support.google.com/googleplay/android-developer/answer/9859372
- Play Asset Delivery, install-time packs: https://android-developers.googleblog.com/2020/06/introducing-google-play-asset-delivery.html
- iOS mobile-data download prompt above 200 MB (a user setting since iOS 13): https://www.macrumors.com/how-to/download-large-apps-over-cellular-iphone-ipad/
- App Store maximum app size of 4 GB: https://www.macrumors.com/2015/02/12/apple-increases-maximum-app-size
- Measurements in §1 and §2.6: `public/audio/narration.json`, `scripts/narration/lines.json` and the app's own line functions, run on 2026-11-29.
