# Voicepacks: design spec

- **Status:** design, revision 3, 2026-11-29. Nothing here is built yet.
- **Asked for by:** Tyler, *"And don't forget voicepacks."*
- **Scope:** how the recorded voices are split into packs, stored, versioned, loaded, cached, bundled
  per platform, rendered a pack at a time on the GPU machine, kept safe off the GPU machine, and tested.
- **Reads with:** `scripts/narration/PIPELINE.md` (how a clip is made), `docs/plans/specs/audio-music-sfx.md`
  (the mixer: §8 below is the seam, written against that spec), `docs/plans/specs/reading-engine.md` (sound tokens,
  §2.7 below), `docs/product/expansion-plan.md` §7 (reading audio, the listening gate).
- **Revision 2** answers the critique of revision 1. The biggest changes: parts are cut by item in the order the
  session serves items, not by hash (§2.5); every story moment is a core line (§2.2); the player keeps a fixed pool of
  unlocked audio elements and never routes narration into Web Audio in its first release (§4.4); every number is a
  computed snapshot, and the gates read computed values (§1); the audio files live in a content-addressed store, not
  only on Tyler's PC (§3.5). Appendix A maps every critique item to its answer, including the places where this
  spec disagrees and why.
- **Revision 3** checks revision 2 against the code and the sibling specs written since (`zones-and-paths.md`,
  `reward-engine.md`, `math-engine-upgrade.md`, `science-engine.md`) and against the mixer as it is being built
  (`audio/sound.ts`). It re-ran every measurement (same results), and changed: files that a sibling spec owns
  (`shell/session.ts`, `story/progress.ts`, `story/StoryMoment.tsx`, `.gitignore`, `playwright.config.ts`) are now
  requests or named interim handovers instead of voicepack files (§8.2); the duck seam uses the mixer's real
  signatures (§8); token lines cover math's number words and the rewards' creature names, not only reading (§2.9);
  core has a size floor (§2.1, G18); the Firebase limits are the current ones, which are monthly and switch the
  whole site off when passed (§5.1); the story hand-off is said by the next place's own guide, not Newton (Q14);
  every package names its exact acceptance gates (§10). Appendix B lists every sibling spec's request and where it
  lands.

## 0. In one paragraph

Today every recorded line lives in one sprite file that is fetched whole on the first spoken line. A voicepack is the
set of clips for one part of the World. **Core** holds what can be heard outside play: the launch lines, every map
line, every story moment, menus and Newton's corrections; its small "floor" (about 4 MB) is on every device from the
first launch. Each **land pack** holds what its animals and Newton say while the child plays there, and its den. A line said in play in two or more lands goes to one **shared pack** for exactly those
lands. Reading adds a **sounds pack**: phonemes, letter names, words and word parts in one clear human voice. A pack
is cut into **parts** of about 0.9 MB, and each part holds the lines of a short run of neighbouring items, in the order
the session serves them, so an item needs about two parts and the first question of a land plays from a part of about
1 MB. Parts only grow at the end, and every file is named by a hash of its bytes, so re-rendering one pack changes no
other pack's files and a growing pack changes only its last parts. Web and desktop keep what was played on disk; the
phone and tablet apps ship every pack inside the app and never touch the network.

## 1. Where we are (snapshot)

**Every number in this spec is a snapshot**, measured on 2026-11-29 on HEAD `071e612` (Octopus Cave included), and
re-run on `abfac03` with identical counts, with a scratch version of the assignment in §2, run against
`scripts/narration/lines.json`, `public/audio/narration.json` and the app's own line functions. Package VP4 replaces
the scratch script with `npm run narration:coverage -- --json`, which writes `scripts/narration/coverage.json`
(tracked, regenerated like `lines.json`, and checked by a test that it is current). From then on the numbers live in
that file and in the VP14 notebook, and **every size gate in §9 reads `coverage.json` or measures the built output;
none compares against a number typed into this document.** Audio for lines with no clip is estimated at 115.5 ms per
character (the measured mean of the 4,681 clips that exist), plus the 150 ms gap between clips. WebM is Opus at 32
kbps (4,000 bytes per second), MP3 is 48 kbps (6,000 bytes per second).

| | Snapshot |
|---|---|
| Lines the app can say | 9,845 (62 speakers) |
| Lines with a clip | 4,681 (7.6 h: Jungle, World and launch lines) |
| Lines with no clip | 5,164: they play in the device voice. Under §2: 48 in core, 5,116 in the Reef pack |
| All lines, once rendered | 17.6 h: about 253 MB WebM, about 380 MB MP3 |
| Newton's hint lines | 4,481 lines, 46.8% of all audio |
| Newton's hints said in both the Jungle and the Reef | 723 lines (the same fact, "What is 2 minus 1?", in both lands) |
| Audio per live area | 0.46 h (Balance Bay) to 6.72 h (Octopus Cave, 3,475 lines); mean 2.45 h over the 7 live areas |

**Growth (a projection, recomputed by the VP14 notebook from `coverage.json`).** The World has 64 areas. The reading
engine estimates about 70 minutes for its three lands' guide frames, book pages and tokens together
(`reading-engine.md` §3.5.6), so its 16 or so areas add little. If the other areas are built at today's mean of
2.45 h, the voices reach about 120 to 160 hours: about 1.8 to 2.3 GB as WebM and 2.7 to 3.4 GB as MP3. Packs do not
make the total smaller. They mean no device loads all of it into memory, a web device stores only what it played, and
only a native app has to store all of it.

## 2. Pack boundaries

### 2.1 Four kinds of pack

| Pack | Id | Holds | On a device |
|---|---|---|---|
| Core | `core` | Every line heard outside play, and corrections heard in play everywhere: the launch lines (the prologue, the name pieces); every map line (the World map hello, each land's host line, all signpost lines, every guide's hello on its area card); **every story moment** (arrival, place helped, land helped, come back and play, and the sibling specs' new moments); menus, rewards, journal and grown-up screens when they are voiced; Newton's misconception corrections | The **core floor** (launch, map, story and corrections: 4.3 MB of WebM today, at most 8 MB by gate G18) on disk at first launch on any connection; the `say-shell-*` parts (menus, rewards, journal) when their screen first opens; in memory per view (§4.3) |
| Land | the land id: `jungle`, `reef`, `savanna`, ... | Everything said only while playing in that land: each guide's asks, "tap me" offers and praise at every CPA tier; Newton's (or, in reading lands, the guide's) hints for that land's items; each guide's token lines (math's number words, §2.9); book pages in a reading land; the land's den lines (`reward-engine.md` §6.1) | The parts the child plays, as they are needed; the whole land in the background on an unmetered connection |
| Shared | `shared-` + the lands it serves, sorted, joined by `-`: `shared-jungle-reef` | Play lines said in two or more lands, and nowhere outside play (today: Newton's hints for the 723 facts both lands serve) | With any land it serves |
| Sounds | `sounds` | Reading sound tokens in the Sound Voice (§2.7) | The base part with core; the rest when a reading land is entered |

Design note, kept from revision 1: **every line heard on a map screen goes in core.** A land's host line, its guides'
hellos and its arrival moment are the first things a child hears there, before the land's parts have had time to
arrive. In a land pack they would be the lines most likely to come out in the device voice, which Tyler has called
"loud, robotic". Newton's hints stay out of core: they are said in play, and they are nearly half of all audio.

### 2.2 Where a line is heard

`allNarrationLines` already visits every place a line is spoken (each `add` call). Each call now also records
**where** the line is heard, and the line keeps the sorted, deduplicated set of all of them in a new field `heard`.
The rule is **where the line is displayed**, read from the code that speaks it, never what the line names.

| `heard` entry | Meaning | Sources today |
|---|---|---|
| `launch` | heard at first launch or at every launch, before any land | the `prologue` beat; the `WELCOME_BACK` name pieces |
| `map:<land>` | heard on that land's page or map, or `map:world` on the World map | `worldLines()`: the World hello, host lines, signpost lines, guide hellos |
| `story` | a story moment, wherever it is shown | every beat but the prologue: `arrive_land`, `place_helped`, `land_helped`, `visit_back`; later the zones spec's `first_visit`, `note_offer`, `note_delivered`, `welcome_home` |
| `shell` | menus, rewards, the collection, the journal, the grown-up area | when voiced; later the rewards spec's item names and den hall, the zones spec's journal and rest lines |
| `anywhere` | heard during play in any land | `CORRECTIONS[tag].speech` |
| `land:<land>@<skill>` | heard while playing an item of `<skill>` in `<land>` | asks, nudges, praise and hints of every item; a guide's token lines (§2.9) |
| `den:<land>` | heard in that land's den, a reward screen inside the land (`reward-engine.md` §6.1) | creature names and phrases, card and moment templates, second facts (none today) |
| `sounds:<class>` | a reading sound token, class `phoneme`, `letter`, `word` or `part` | the reading engine's `allReadingTokens` (§2.7) |

A new kind of entry is a one-line change to `packOf` (§2.3) by its owner, VP1, and must say which view displays the
line. Sibling specs ask for entries through Appendix B; none adds one by itself.

**Story moments are displayed on the Jungle's journey map.** `shell/App.tsx` computes the beat only when
`view === "home"` and renders `StoryMoment` there; `goHome` returns a Reef session to `view "land"`, where no beat
shows. So Shelly's, Otto's and Inky's "place helped" moments and the Reef's "land helped" moment play the next time the
child opens the Jungle map, possibly days later, after a small device has dropped the Reef's parts from memory.
Revision 1 put them in the land pack; that was wrong. Every beat is now `story`, which is core. Core is on disk from
the first launch, so a beat never waits on a land's download, wherever and whenever it is shown.

The zones spec (ZP4, ZP7) moves moments onto every land's page and adds new kinds. The rule does not change: a moment
is `story`, and in core, whether the Jungle map or a land page shows it. Its §6.3 tags `first_visit` and
`note_delivered` as `land:<land>@story`; under this spec they are `story` instead, for the same reason as every beat (a
first visit is the moment a land's parts are least likely to be in), and because `@story` is not a skill, `packOf`
would reject it. At about two short lines per place they add about 2 MB to the core floor at full build-out (G18).

**Dens are the one screen outside play whose lines go in the land pack.** The rewards spec's lines come to about 2
hours at full build-out, most of them heard in a den and in play (`reward-engine.md` §6.1, line inventory); in core
they would be up to about 29 MB of WebM, several times today's core floor. A den is opened from its land's page, and
opening the page already fetches the land's lead part; the den's `say-den` part comes with it (§4.1). Item names and
the den hall, which the rewards spec tags `shell`, stay in core's `say-shell-*` parts, outside the floor.

**An item's land comes from the session pools**, not from `item.place`. The pool rule moves out of `createSession`
into a pure function exported from `shell/session.ts`, `scopePool(scopeId, items)`, which `createSession` calls, so
the narration export and the session cannot drift apart. `shell/session.ts` belongs to the zones spec's ZP2 ("pools by
place"), so this is a request to ZP2 (§8.2). If VP1 starts before ZP2, VP1 makes only the session changes this spec
needs (that extraction with no change in behaviour, plus `servable` and `skip()`, §4.6) as the file's interim owner,
and ZP2 rebases on it and keeps them. An item is heard in every land whose session (a Jungle region in `REGIONS`, or a
live place of another open land) serves it. Today every pool holds one land's items only (checked: 1,130 items, 7
sessions); a cross-land quest that serves one item in two lands makes its lines shared, by the same rule. An item in
no pool (an area still being built) is placed by looking its `place` up across **every** land, charted ones included;
a `place` found nowhere, or an item with no place and no pool, throws. Revision 1's "else jungle" fallback is gone.

**Core grows linearly only if story moments are cut into pieces.** A `place_helped` moment bakes "Shelly needs you
next, at Shell Beach" into the same clip as the thanks, so the variants grow with (places)², and `allStoryBeats` walks
2ⁿ combinations of helped places. The zones spec's ZP4 would add "every (place, next-friend candidate) pair". The
**piece contract** (VP17) is: every beat is a list of pieces; each piece is one line with one speaker; no piece names
two places; and `allStoryPieces()` enumerates the pieces directly (one per place or land, no 2ⁿ walk, no pairs).
`audio/packs/compose.ts` plays them in order. The pieces of `place_helped` are the helped guide's thanks, the stamp
line, and the **next place's own guide calling the child** ("Click, clack! Come help me at Shell Beach!", one clip per
place, in that guide's voice: Q14). The last piece of `land_helped` (the next land) reuses the host's signpost line
for that arrow, which core already holds, so it needs no new clip (this needs the next land to be a neighbour, which
the zones spec's rewritten farewells make true; until then it is one clip per land, still linear). Snapshot (measured
with one hand-off clip per place, which this rule keeps): 67 whole-beat lines, 0.25 h, become 43 piece lines, 0.10 h
(about 0.9 MB of WebM in core's `story` group). `story/progress.ts` and `story/StoryMoment.tsx` belong to the zones
spec (ZP4, ZP7), so the contract is a request to them, checked by voicepacks' own test
(`audio/packs/storyPieces.test.ts`, §2.8); see §8.2 for who writes the code.

### 2.3 The assignment rule

```ts
// audio/packs/assign.ts: pure, no I/O; used by the exporter, the tests and the coverage script, never shipped to the browser
const CORE_PLACES = /^(launch|story|shell|anywhere|map:.+)$/;
const LAND_PLACE = /^(?:land:([a-z_]+)@[a-z0-9_.]+|den:([a-z_]+))$/; // play in a land, or its den

export function packOf(heard: readonly string[]): PackId {
  if (heard.length === 0) throw new Error("a line that nothing says");
  const sounds = heard.filter((h) => h.startsWith("sounds:"));
  if (sounds.length > 0) {
    if (sounds.length !== heard.length) throw new Error("a sound token is never also a plain line");
    return "sounds";
  }
  if (heard.some((h) => CORE_PLACES.test(h))) return "core";
  const lands = [...new Set(heard.map((h) => {
    const m = LAND_PLACE.exec(h);
    const land = m?.[1] ?? m?.[2];
    if (land === undefined || !LAND_IDS.has(land)) throw new Error(`unknown heard entry "${h}"`);
    return land;
  }))].sort();
  return lands.length === 1 ? lands[0] : `shared-${lands.join("-")}`;
}
```

Every line gets exactly one pack. The same words said by two animals are already two lines, because the speaker is
part of the line id (`narrationLineId`).

### 2.4 Lines that could belong to two packs

| Line | Displayed in | Pack | Why |
|---|---|---|---|
| Newton at the Jungle's east arrow: "This way to Word Waterfall, for reading!" | the Jungle map | `core` | A signpost is a map line. It names Word Waterfall but is never heard there. |
| Shelly on the Reef's page: "Click, clack! I am Shelly the Hermit Crab. Let's look in the pools!" | the Reef's land page | `core` | Map line: it can be heard before any Reef part is in. |
| Shelly's thanks after Shell Beach is helped | the Jungle's journey map (`StoryMoment`, `view === "home"`) | `core` | A story moment. Revision 1 said `reef`; the shell shows it on the Jungle map. |
| Shelly: "Click, clack! Come help me at Shell Beach!" (the call piece of the moment before it) | the Jungle's journey map; a land page once the zones spec lands | `core` | A story piece (after VP17). Today the helped guide says "Shelly needs you next, at Shell Beach." in one clip with its thanks: one clip per pair of places. |
| The zones spec's `first_visit` hello and need, before a place's first session | the land's page | `core` | `story`, not `land:<land>@story` (§2.2). |
| A creature's name said by its home guide in the den ("Gappy") | the den, and in play | the land's pack | `den:<land>` plus `land:<land>@<skill>`: one land. |
| Otto's number word "forty-five" at the end of a sentence (`num:45:final`) | play in the Kelp Forest | `reef`, group `say-tok-otto` | A guide's token line (§2.9). |
| Newton: "What is 2 minus 1? Think it through — you've got this." | play in the Jungle and the Reef | `shared-jungle-reef` | Said in play in exactly those two lands. |
| A guide's hello that is also said in play | map and play | `core` | Core wins: it is always on disk. |
| Newton's correction for counting the start | play in every land | `core` | `anywhere`. |
| "/m/" (`phoneme:m:clipped`) in the Sound Voice | reading activities | `sounds` | Sound token. |
| Echo's carrier "Which picture starts with" before a token | play in Word Waterfall | the reading land's pack | The guide's words are a normal line; only the token is in `sounds` (§2.7). |

When content changes the set of lands that say a line, the line moves to another pack. That moves its clip from the
clip cache into the new pack's last part. It never needs the GPU and never re-renders a voice.

### 2.5 Parts inside a pack

A part is one audio file per encoding plus its lip-sync file. It is the unit that is downloaded, cached and held in
memory. The pack is the unit that is owned, versioned, rendered and checked.

**Serve order.** Within a land, items are ordered the way the session walks them: the land's live places in story
order, each place's skills in order, each skill's ladder (`skillLadders(CONTENT)`, the order `rungCost` steers the
session along). A shared pack orders items by land in story order, then the same way. Each line is placed with the
**earliest item that says it**, except where the rules below say otherwise.

**Groups.** Each line belongs to one group in its pack:

| Pack | Group | Holds |
|---|---|---|
| core | `say-launch` | the prologue, the name pieces and the World map's hello (one line, 0.02 MB) |
| core | `say-map-<land>` | the map lines of one land's page or map: its host line, its signposts, its guides' hellos (0.06 to 0.23 MB per land today) |
| core | `say-story` | every story piece |
| core | `say-shell-<screen>` | one screen's lines: the sticker book, the den hall, the journal, the grown-ups' area. Not in the core floor: each loads when its screen first opens |
| core | `help-anywhere` | Newton's corrections |
| land | `say-lead` | the first questions of the land (below) |
| land, shared | `say-common`, `help-common` | lines said by 4 or more items (generic praise, "tap me", hints that repeat) |
| land, shared | `say-<skill>`, `help-<skill>` | everything else: asks, nudges and praise (`say`); hints (`help`), each with the first item that says it |
| land | `say-tok-<speaker>` | one guide's token lines (math's `num` and `op`, §2.9), which nearly every item of that guide uses; never in `say-common`, so a land with five guides does not pin five guides' numbers |
| land | `say-den` | the den's lines (§2.2) |
| land (reading) | `say-book-<book>` | a book's pages |
| sounds | `say-base` | every phoneme form, every letter name, and the words and parts of letter set 1 |
| sounds | `say-set<k>` | the tokens first needed by letter set `k` |

**The lead part.** `say-lead` holds, for each skill of the land in turn, the ask and both praises at the item's own
tier (`item.cpa`) of its first ladder item, then of its second, and so on, until the next item would take the part
past 1 MB of WebM. It is what a land fetches as soon as its page opens, so the first question of any area plays from a
part of about 1 MB. Snapshot: Jungle 0.94 MB (44 lines), Reef about 1 MB (36 lines).

**Filling.** Lines are laid out in serve order. A group's last part takes the next line until its text reaches the
part target; then a new part starts.

| Symbol | Name | Holds | Units | Value |
|---|---|---|---|---|
| T | part target | the text length at which a part closes, about 3.9 minutes of speech at 115.5 ms per character | characters | 2,000 (about 0.92 MB WebM, 1.4 MB MP3) |
| C | common threshold | how many items must say a line before it goes in the land's common group | items | 4 |
| L | lead cap | the largest lead part | MB of WebM | 1 |

**Parts are append-only.** The exporter reads the pack's current clips manifest (tracked JSON) and keeps every line
that is still said in the part it is in. A new line goes into its group's last part while that part is under T, else
into a new last part. A removed line leaves its part at that pack's next build. So content growth changes only the
last part of the groups it touches (each at most about 1 MB to download again) and adds new parts after them, and a
line never moves because some other line was added. There is no `mod k` bucketing anywhere: revision 1's hash
buckets re-shuffled a whole group (up to 32 MB) whenever the group crossed a multiple of T. `npm run narration:build
-- --pack <id> --compact` re-lays a pack in fresh serve order when holes or a re-ordered ladder have made it untidy;
it renames that pack's parts on purpose, and it is run only when the coverage report says a pack's parts have drifted
(more than 20% of an item's lines outside its own part).

**Part key:** `<group>-<n>`, numbered from 0 within the group, for example `help-fluency.add_within_20-7`.

**Snapshot under these rules (T = 2,000, C = 4):** 279 parts with core's map lines counted as one 2.19 MB part, or 292
parts with them split by land as above (14 map parts of 0.06 to 0.23 MB); median 0.92 MB WebM. Outside the parts a
land keeps in memory while the child plays (its common parts and core's corrections), an item needs on average 2.2
parts (Jungle) or 2.6 parts (Reef), 2.2 or 2.3 MB of WebM; the worst item needs 5 (Jungle) or 6 (Reef) parts, 4.7 or
5.4 MB. Walking a ladder item by item downloads 0.18 MB (Jungle) or 0.29 MB (Reef) of new audio per item on average,
because neighbouring items share parts. Revision 1's layout needed 5.4 parts and 23.8 MB per Jungle item and 6.8 parts
and 31.2 MB per Reef item (the critique's measurement).

### 2.6 Today's lines under the rule (snapshot)

| Pack | Lines | With a clip | Without | Audio | WebM | MP3 | Parts |
|---|---|---|---|---|---|---|---|
| `core` | 204 | 156 | 48 | 0.45 h | 6.5 MB | 9.8 MB | 4 |
| `jungle` | 3,802 | 3,802 | 0 | 6.43 h | 92.5 MB | 138.8 MB | 102 |
| `shared-jungle-reef` | 723 | 723 | 0 | 1.10 h | 15.8 MB | 23.7 MB | 20 |
| `reef` | 5,116 | 0 | 5,116 | 9.62 h | 138.5 MB | 207.7 MB | 153 |
| **Total** | 9,845 | 4,681 | 5,164 | 17.6 h | 253 MB | 380 MB | 279 |

Core's 48 missing lines are the Reef's map lines and every story moment whose text changed when the Reef opened (the
Jungle's "needs you next" hand-offs now name Shell Beach). After VP17's split, core is 180 lines, 0.30 h, 4.3 MB WebM,
and its `say-map` group splits by land (about 0.2 MB per land today). The Jungle and shared packs are complete under
the new rule; core and the Reef are pending until the next render (§6.5).

### 2.7 Reading: the sounds pack and the Sound Voice

The reading engine (`reading-engine.md` §3.4.5, §3.5) defines the tokens; this spec adopts its names exactly.

- **Tokens.** `SoundToken` has four classes, and `tokenKey(t)` names each one: `phoneme:<id>:clipped` and
  `phoneme:<id>:held`, `letter:<grapheme>`, `word:<id>:plain` and `word:<id>:stretched`, and
  `part:<word>:onset|rime|syllable<n>`. A token's line has `text` = its tokenKey, `speaker` = `soundvoice`, id =
  `narrationLineId(tokenKey, "soundvoice")`, and `heard` = `sounds:<class>`. What Chatterbox is given (the respelling,
  `m` → `"mmm"`) comes from the reading engine's respelling table in `scripts/reading/`, and is part of the clip's
  recipe (§6.3). Revision 1's `{sound:m}` slots and three classes are dropped.
- **Playlists; slots only in copy.** A reading prompt is a playlist (`reading/copy.ts` `promptFor`: guide lines,
  tokens and pauses). Copy may write a token as the reading engine's slot, `{class:key}` ("Listen to my word:
  {word:cat}."); `audio/packs/splitSlots.ts` (VP11) cuts such copy into guide pieces and tokens, so a brace never
  reaches a line (privacy guard, §2.8 item 7). `audio/packs/compose.ts` plays a playlist in order and gives way when
  speech is stopped. Guide lines go in the land pack in the guide's voice; tokens go in `sounds`. A piece with no
  letter or digit in it ("?", "!") is not a line and is never rendered (the `sayable` rule `audio/speakWithName.ts`
  already uses). The reading engine's copy rule (a slot ends a sentence or stands alone) is §2.9's slot rule.
- **`packReady`.** The reading engine gates its items on `packReady("sounds")`. This spec gives it the finer
  `itemVoiceReady(item)` (§4.6), which needs only the parts that item's tokens are in; `packReady(id)` is also
  exported (true once every part of the pack is on this device) for the grown-ups' panel and for any caller that
  really needs a whole pack.
- **Which tokens may use the device voice.**

  | Class and form | Device voice allowed | Why |
  |---|---|---|
  | `phoneme` (clipped or held) | never | A device voice says /b/ as "bee" or "buh". |
  | `part` (onset, rime, syllable) | never | Device voices cannot say a word part on its own. |
  | `word` stretched | never | Device voices cannot stretch a word ("sssuuunnn"). |
  | `letter` (the letter's name) | yes, after 1.5 s | Device voices say letter names correctly. |
  | `word` plain | yes, after 1.5 s | Device voices say whole words correctly. |

  Revision 1's flowchart ("a sound token: keep waiting") and its text ("whole words may fall back") disagreed; the
  table is the rule.
- **No dead air.** The session serves no item whose no-fallback tokens are not on the device (§4.6). If a token's part
  still cannot be played 3 s after it is asked for (a storage error), `compose.ts` skips the token and reports it,
  and the shell moves to the next item with `session.skip()`, without a grade.
- **A separate, human voice.** Tokens and book pages are said by one human speaker, the Sound Voice, never by a cartoon
  animal. The cartoon pass (`toon.py`, Praat PSOLA) reshapes voiced sound one pitch period at a time and handles hisses
  and pops (s, f, t, k) poorly, which are exactly the sounds a phonics clip must get right. The Sound Voice joins the
  narrator in the human set (`toon.HUMAN`: no pitch, formant or bounce change).
- **Speed.** Phonemes keep natural speed (a stretched /t/ is not a /t/). Words, parts and book pages are slowed to
  `NARRATION_RATE` like every other line.
- **Loudness.** Words, parts and pages are normalised to −18 LUFS like every line. A phoneme is too short for an
  integrated loudness reading, and revision 1's peak normalisation to −3 dBFS would make it jump far louder than the
  −18 LUFS carrier line around it. Instead each phoneme's maximum momentary loudness (EBU R128, 400 ms window, the clip
  padded with silence to 400 ms) is set to the median maximum momentary loudness of the Sound Voice's own plain-word
  clips in the same render, with peaks under −1.5 dBFS as for every clip. `review_sounds.py` plays each phoneme right
  after a carrier line, so a jump in level is heard during the listening gate.
- **Encoding.** The sounds pack uses Opus 48 kbps with `-application audio` and MP3 64 kbps (the hiss of /s/, /f/ and
  /th/ sits high).
- **Size.** At the reading engine's counts (about 65 phoneme forms, 26 letter names, 800 plain words, 150 stretched
  words and 450 word parts: about 25 minutes, 28 with the gaps), the pack is about 10 MB of WebM or 14 MB of MP3. If
  every segmented word also needs a stretched form (Box Bridge stretches each word it segments), add about 40
  minutes: about 24 MB of WebM or 32 MB of MP3. Revision 1's "under 5 MB" was wrong, and the reading engine's
  "about 5 MB in all" (its §3.12 platform table) repeats it. The base part (every phoneme
  form, every letter name, set 1's words and parts) is about 0.7 MB. `coverage.json` gives the real size once the word
  bank exists.
- **Where it is on a device.** The base part downloads **with core on every web platform** (it is small, and without
  it no reading land can say a sound offline); the native apps hold everything. The `say-set<k>` parts download when a
  reading land is entered, for the letter sets the child has met plus the next one (P1), and the rest in the
  background on an unmetered connection (P3). While the child plays in a reading land, the sounds parts of the current
  and next item are pinned (§4.3). This departs from the critique's "fetch the whole sounds pack with core": see
  Appendix A, item 9.
- **Listening gate.** The sounds pack counts as rendered only when every clip is approved in
  `scripts/narration/sounds-review.json` (`id → { recipe, approved, by, date }`) through
  `python -I scripts/narration/review_sounds.py`. Approval is tied to the clip's recipe (§6.3), so a re-render needs a
  new approval. Expansion plan acceptance 4 holds: 0 trailing vowels on the 6 stops /b p d t g k/. A clip that fails
  three Chatterbox takes is recorded by a grown-up (Tyler) and goes through the same chain. That recording is an
  asset made by an adult; it is never the child's voice.
- **Books.** Book pages are said only in their own land, so they go in that land's pack, group `say-book-<book>`, in
  the Sound Voice. Read-along highlighting needs word timings, written per part as `<part>.<hash>.words.json`
  (`id → "the:0-180,cat:200-560"`) **in the land pack** beside the book's part, by forced alignment against the known
  text (torchaudio `forced_align` with the MIT-licensed `WAV2VEC2_ASR_BASE_960H` model) on the GPU machine. Tokens need
  no timings: each is one word or sound. (Revision 1 listed `words.json` under `sounds/`, which was wrong.)

### 2.8 The tests that prove it

`audio/packs/assign.test.ts` (VP1):

1. Every line in `allNarrationLines()` has a non-empty `heard`, and `packOf` returns a known pack for it: `core`,
   `sounds`, a land id from `LANDS`, or `shared-` followed by two or more land ids in sorted order. `packOf([])` throws.
2. Grouping the assigned lines by pack is a partition of the line set.
3. The fixtures of §2.4 land where the table says, using the real copy (`signpostLine`, `guideHello`, `praiseFor`,
   `hintsFor`, the story pieces).
4. No line with a `launch`, `map:*`, `story`, `shell` or `anywhere` entry is outside core. No `sounds:` line is outside
   `sounds`, and every `sounds` line is spoken by `soundvoice`.
5. Parts are append-only: re-laying a pack from its own manifest changes nothing; adding one synthetic line changes
   only its group's last part, or adds one new part; removing one line changes only the part that held it.
6. Fragmentation guard: at most 24 shared packs, and no land uses more than 8. Past that, it is time for a `facts`
   pack (risk R3).
7. Privacy guard: no line's text contains `{` or `}`. A slot is never rendered, and the child's name is never a line.
8. An item's lands match the session: for every scope, every item of `scopePool(scope)` has a `land:<that land>@`
   entry, and no item has an entry for a land whose pools do not hold it.
9. Token lines (§2.9): every `num` and `op` line has a `say`; every slot class in copy is known to `splitSlots`, which
   throws on any other (a `{name}` slot included); no piece left by `splitSlots` lacks a letter or digit.

`audio/packs/storyPieces.test.ts` (VP17, the piece contract of §2.2, reading `story/progress.ts` without owning it):
every piece of every beat that `dueBeats` returns, over a seeded sample of story states, is in `allStoryPieces()`;
each piece has one speaker and names at most one place or land (matched against `LANDS`); and the number of pieces is
at most 4 × places + 3 × lands + 10 (linear, no pairs).

`audio/packs/heardWhere.test.tsx` (VP1): it renders each view with `speakText` and `speakPrompt` mocked to record
`(text, speaker)`, and asserts that every recorded line is in `allNarrationLines()` and that its pack is one the loader
guarantees a manifest for in that view (`audio/packs/guarantees.ts`, shared with the loader):

| View rendered | Guaranteed packs |
|---|---|
| the World map, every open land's page, the Jungle's journey map | `core` |
| `StoryMoment` for every story piece, on the journey map | `core` |
| the grown-up area, the collection, the journal | `core` (their `say-shell-*` part loads on first open) |
| a land's den (once the rewards spec builds it) | `core`, that land |
| `ActivityPlayer` for the first and last ladder item of every skill at every tier, with each hint rung shown, in each land that serves it | `core`, that land, every shared pack that serves that land, and `sounds` in a reading land |

### 2.9 Composed lines and token lines (math, rewards, reading)

Three sibling specs build a spoken sentence from pieces instead of rendering every whole sentence: math (frames and
number words, `math-engine-upgrade.md` §6.1), rewards (templates and creature names, `reward-engine.md` §6.2) and
reading (guide lines and sound tokens, §2.7). They share one model, so no spec needs a transport of its own.

- **A piece is a line.** Every piece has its own speaker, id (`narrationLineId`), `heard`, pack and recipe, like any
  line. A sentence is a playlist of pieces that `compose.ts` plays in order, with the 150 ms gap or the playlist's own
  pauses. A rewards piece such as "Gappy" or "came home!" is an ordinary line whose text is its words.
- **Token lines** are pieces that need more than one tune for the same words, so their text cannot be their words:

  | Class | Line `text` (its key) | Speaker | `say` (what Chatterbox is given) | Pack, group | Device voice |
  |---|---|---|---|---|---|
  | `num` | `num:<n>:cont` or `num:<n>:final` | each guide | "forty-five," or "forty-five." | the land's pack, `say-tok-<speaker>` | yes, by the one-voice rule below |
  | `op` | `op:<word>:<form>` | each guide | "plus" | the same | yes, the same |
  | `phoneme`, `letter`, `word`, `part` | the reading engine's `tokenKey` | `soundvoice` | the respelling ("mmm") | `sounds` | per the §2.7 table |

  The `say` text is part of the clip's recipe (§6.3), and the device voice uses it too.
- **The slot rule.** Copy writes a token as a slot, `{num:45}`, `{op:plus}` or `{word:cat}`. A slot ends a sentence or
  stands alone; it never sits inside a sentence, so the recorded frame before it keeps its natural tune (this is the
  rule `math-engine-upgrade.md` §6.1 and `reading-engine.md` §3.4.5 cite; revision 1 had it in §6.1). The child's name
  is never a slot class: `{name}` belongs to `audio/speakWithName.ts` alone.
- **One voice per run.** A run of neighbouring pieces said by one speaker plays all from clips or all in the device
  voice. When a piece of the run cannot play from its clip within its wait (§4.2), the rest of the run is spoken by the
  device voice as one utterance made of the pieces' `say` texts, so a sentence never changes voice in the middle.
  Sound tokens never join a device-voice run: they keep the §2.7 rule.
- **Size and memory.** A guide's `num` and `op` lines are about 250 clips (0 to 120 in two tunes, a few operator words),
  about 3 minutes, about 0.75 MB of WebM (an estimate; `coverage.json` gives the real size once `math/lines.ts`
  exists). They are pinned only while that guide's place is played (§4.3), never for the whole land.

## 3. Files and manifests

### 3.1 Layout

```
public/audio/packs/
  index.json                                        tracked: every pack, its version, hash, sizes and manifest
  core/
    clips.5d1c0a9e.json                             tracked: the pack's parts, clips and items (3.3)
    say-launch-0.1f2e3d4c.webm                      binary: in the store (3.5), ignored by git
    say-launch-0.7a6b5c4d.mp3                       binary: in the store, ignored by git
    say-launch-0.0c1d2e3f.mouths.json               tracked: id -> "X0,B30,D110,..." lip-sync cues
    ...
  jungle/ ...
  shared-jungle-reef/ ...
  sounds/ ...
  waterfall/ ... say-book-cat_nap-0.9e8d7c6b.words.json   tracked: word timings for a book's pages
```

- Every file except `index.json` is named `<key>.<hash>.<ext>`, where `<hash>` is the first 8 hex digits of the
  SHA-256 of its bytes. The manifest also records each audio file's full SHA-256 and byte count. A file's name changes
  exactly when its bytes change, so a cached file is never stale and nothing needs a `?v=` query string.
- `.gitignore` gains `public/audio/packs/**/*.webm` and `public/audio/packs/**/*.mp3` (and the AAC extension if Q4
  adopts it). The JSON stays tracked, so the tests run in CI and in the cloud with no audio at all.
- The tracked JSON is a complete hash manifest of the binaries: `git diff` on it shows exactly which audio files a
  render changed.

### 3.2 `index.json`

`index.json` lists packs, not parts, so it stays small (one entry per pack, about 70 entries at full build-out).

```json
{
  "format": 1,
  "packs": {
    "core": {
      "version": 4,
      "hash": "b71e09c4",
      "clips": "core/clips.5d1c0a9e.json",
      "bytes": { "webm": 4312000, "mp3": 6468000 },
      "lead": ["say-launch-0"]
    },
    "jungle": {
      "version": 9,
      "hash": "0c4f7e21",
      "clips": "jungle/clips.a1b2c3d4.json",
      "bytes": { "webm": 92500000, "mp3": 138800000 },
      "lead": ["say-lead-0"]
    },
    "shared-jungle-reef": { "serves": ["jungle", "reef"], "...": "..." }
  }
}
```

- `version` goes up by 1 each time `hash` changes, so a log can say "reef v3". `hash` is the SHA-256 of the pack's
  clips file name.
- `bytes` lets the grown-ups' panel show a land's size without loading its manifest.
- Validated by a Zod schema in `audio/packs/schema.ts`, shared by the runtime, the tests and the coverage script.

### 3.3 The clips manifest of one pack

```json
{
  "pack": "jungle",
  "format": 1,
  "parts": [
    {
      "key": "say-lead-0",
      "seconds": 230.1,
      "chars": 2140,
      "signature": "6f1e0a7b",
      "webm": { "file": "jungle/say-lead-0.1f2e3d4c.webm", "bytes": 940112, "sha256": "1f2e3d4c..." },
      "mp3": { "file": "jungle/say-lead-0.7a6b5c4d.mp3", "bytes": 1410168, "sha256": "7a6b5c4d..." },
      "mouths": "jungle/say-lead-0.0c1d2e3f.mouths.json"
    }
  ],
  "clips": { "n0a1b2c3d4e5f60": [0, 150, 4210, "9f3e2a1b", "ask"] },
  "items": { "ten_frame_build:1": { "say": ["jungle/say-lead-0"], "help": ["jungle/help-number_sense.count-0"] } },
  "pin": ["say-common-0", "help-common-0"]
}
```

- `clips[id]` = [index into `parts`, start in ms, length in ms including the 60 ms tail pad, clip recipe, wait class].
  The wait class is `ask`, `praise`, `help`, `other`, `token` (never the device voice) or `token-fallback` (§4.2).
- `items[itemId]` lists every part, in this pack or another one (`sounds/say-set2-0`), that holds a line the item
  says, split by `say`, `help` and `tokens`. The loader prepares an item from this map alone, so the browser never
  imports the content pool to find an item's lines.
- `pin` lists the parts kept in memory while the child plays in a land this pack serves (its common parts), and
  `pinBySpeaker` (absent today) the `say-tok-<speaker>` parts kept while an item of that guide is played (§2.9).
- `signature` is the local skip check of §6.3 (the encoded content), not the CI-visible recipe.
- Lip sync is per part (`*.mouths.json`), so lip-sync memory follows the parts that are loaded.
- Snapshot size: the Reef's manifest is about 250 KB of JSON (5,116 clips, 533 items), about 70 KB compressed.

### 3.4 One pack never invalidates another

- Rendering or re-packing pack P writes only P's folder, P's entry in `index.json` and the shared packs P's line
  moves touched. Every other entry is copied from the previous index byte for byte.
- A clip is rendered once, whatever pack it lands in: the clip cache (`E:/tools/chatterbox-cache`) stays keyed by line
  id and voice settings, so moving a line to another pack re-packs from the cache without the GPU.
- Content-hashed names mean a browser that cached `jungle` keeps using it, unchanged, after `reef` is re-rendered.

### 3.5 The audio store: binaries that do not live only on Tyler's PC

The binaries are ignored by git while the tracked JSON names their hashes. Today they exist only on Tyler's machine,
and a deploy or an app build from any other checkout ships an index whose files are missing.

- **A content-addressed store.** Every audio file the build writes is also put in a store as `<sha256>.<ext>`. The
  default store is Tyler's Google Drive through rclone, which the family-test release already uses
  (`gdrive:Wonderlings/voicepacks/`), mirrored on the GPU machine at `E:/tools/voicepacks-store/`. `VOICEPACK_STORE`
  overrides it with a local folder or another rclone remote (Q15). The store holds only the voices of fictional
  characters and the Sound Voice: no child data, ever.
- **`npm run narration:publish`** (the build runs it at the end) uploads every referenced file the store lacks, after
  checking its SHA-256. It never deletes anything.
- **`npm run narration:fetch`** reads `index.json` and every clips manifest and copies each missing or mismatched
  binary from the store into `public/audio/packs/`, checking SHA-256. It runs on any machine with rclone: a Mac
  building the iOS app, a machine with the Android SDK, a CI runner given a store credential, or Tyler's laptop.
  In this cloud container there is no store credential and nothing to fetch; the tests never need the binaries.
- **Nothing is deleted.** The build moves binaries the new index no longer names out of `public/audio/packs/` into the
  local store mirror instead of deleting them. A rollback is `git checkout <old commit> -- public/audio/packs` plus
  `npm run narration:fetch`.
- **Shipping refuses a hole.** `scripts/narration/check-audio.mjs --require` fails when `AUDIO_FEATURE_ENABLED` is on
  and any file named by the tracked JSON is missing or has the wrong SHA-256. It runs inside `mobile:sync`, inside
  `deploy:family`, and as a Firebase `predeploy` hook (so a hand-run `firebase deploy` is guarded too). `npm run build`
  runs it without `--require`: a present file with a wrong hash fails the build; a missing file prints a warning
  naming the packs and the command to run. See Appendix A, item 8, for why `npm run build` itself does not fail on a
  missing file.

### 3.6 Migration from the single sprite

| Step | What changes | Who and where | Behaviour while it is in place |
|---|---|---|---|
| **M0** (first, before the next render of any kind) | `audio/sprite.ts` fetches the sprite at `audio/narration.<ext>?v=<cyrb53 of narration.json's text>`, so every new manifest gets a new cache entry (the `narration-sprite` cache keeps one entry, so the old one is evicted). Before using the sprite it checks that the audio's duration matches the manifest's end (the last clip's start plus length, minus the 60 ms pad, plus the 150 ms gap) within 1 s; on a mismatch it deletes that cache entry, plays the device voice, and tries again after 30 s | VP0, cloud. No change to `workbox.ts`: the route matches `url.pathname`, which the query does not change | Fixes a bug that exists today: the manifest is precached by revision while the audio sits under a fixed URL, so any re-render (the pending Reef render, or M3) would leave devices playing new offsets against old audio. |
| M1 | `lines.json` gains `heard`, `pack`, `part` and `wait`. `pending.json` and its id lists name what is allowed to be missing (§6.5). Coverage counts the legacy `narration.json` as holding clips for every pack | VP1, VP4, cloud | Nothing changes for players. |
| M2 | The pack player ships. Its generations (§5.1) are: the current index; the previous index while its replacement files download; the legacy sprite, if the device already has it cached and its manifest and audio match. With no `index.json` (a 404, or a file that fails the schema) it plays the legacy sprite as today | VP5, VP6, VP8, cloud | Players still hear the legacy sprite until packs are deployed. |
| M3 | Tyler runs `npm run narration:build -- --repack` (CPU only, from the clip cache), then `-- --pending` for the Reef (GPU). `--legacy` (on by default during migration) also writes the legacy sprite, for web devices that still have it. `scripts/mobile/prune-native-audio.mjs` deletes the legacy sprite and its manifests from both native copies: an installed app is replaced whole, so it never needs the old files | Tyler's GPU machine | The web serves packs and the legacy sprite for one release: about 1.3 GB per release once the Reef is rendered (packs about 0.63 GB and the sprite about 0.63 GB, each in both encodings). Firebase counts every retained release against the 10 GB of Hosting storage, so VP8 sets release retention to 2 before M3 (§5.1). The native apps carry packs only. |
| M4 | One release later: `--legacy` is removed, the legacy files and `audio/sprite.ts` are deleted, the app deletes the `narration-sprite` cache, and the `howler` dependency goes | VP13, cloud, then Tyler's next render | Packs only. |

## 4. Loading at runtime

### 4.1 What loads when

| Moment | Into memory | To disk only (web) | Priority |
|---|---|---|---|
| A line is asked for and its part is not in memory | that part | | P0 |
| App start with sound on, or sound turned on | `index.json`, core's manifest, `core/say-launch-0` | the rest of the core floor (map, story and corrections parts) and `sounds/say-base-0` | P1, then P2 |
| A map view is shown (the World map, a land's page, the Jungle's map) | that view's `say-map-*` part | | P1 |
| A story moment is due (the shell has computed the beat) | the part holding its pieces (`core/say-story-*`) | | P1 |
| A shell screen opens (sticker book, journal, den hall, grown-ups' area) | that screen's `core/say-shell-<screen>-*` parts | | P1 |
| First launch: the prologue names its first place | | that land's lead part | P2 |
| The child enters a land (its page or the Jungle map opens) | the land's manifest and those of the shared packs that serve it; its lead part | its `pin` parts and its `say-den` part; then every other part of the land, in serve order | P2, then P3 |
| An area's session starts | the land's `pin` parts, `core/help-anywhere-0` and the area guide's `say-tok-*` parts; the first item's parts | | P1 |
| An item is shown | its `say` parts (P0) and `help` parts (P1) | | P0, P1 |
| `submit` resolves (the celebration beat has begun) | the next item's (`session.current()`) `say` and `help` parts | | P1 |
| A reading area starts | the sounds parts of the current and next item; `say-base` | the `say-set<k>` parts for the letter sets met plus one | P1, then P2 |
| The land is fully on disk | | the lead part of each built neighbour along the paths (`signpostsOf`) | P4 |
| The zones spec's recommender names a next-door land (its §3.14), through `prefetchLand(landId)` | | that land's manifest and lead part only | P4 |

- The warm-up (placement) is silent, so first launch fetches only the launch part, the rest of core and the first
  place's lead, nothing for the warm-up itself.
- At most 2 foreground downloads (P0 to P2) and 1 background download (P3 and P4) run at once. A background download
  pauses while a foreground one runs.
- **P3 and P4 run only on a connection known not to be metered:** `navigator.connection?.saveData` is not true, and
  either the browser reports a connection `type` other than `cellular`, or the device has no touch screen
  (`navigator.maxTouchPoints === 0`). A touch device that reports no connection type (iOS Safari, which would
  otherwise pull about 210 MB of MP3 for the Reef over mobile data) skips P3 and P4. A grown-up's explicit "Download"
  in the Voices panel (§5.1) overrides this rule: that is consent for that download.
- The core floor (4.3 MB of WebM today, at most 8 MB by G18) and the sounds base part download on any connection:
  they are the "always works offline" floor. Core's `say-shell-*` parts are not part of it.
- Nothing loads while sound is off (`audio: false`), except a download the grown-up asked for. Turning sound on
  starts the floor download at once, so a device that started muted catches up the next time it is online.
- A failed part is tried again after 30 s (`RETRY_AFTER_MS`, as today).

```mermaid
flowchart LR
  A[speakText] --> B{clip id in a loaded manifest?}
  B -- no --> D[device voice, on-device voices only]
  B -- yes --> C{its part in memory?}
  C -- yes --> E[play the clip from its part]
  C -- no --> F[load the part, P0: from disk, else the network]
  F --> G{ready within the wait for its class?}
  G -- yes --> E
  G -- no --> H{class token?}
  H -- no --> D
  H -- yes --> I[skip the token and report it: the shell moves on, 2.7]
```

### 4.2 What plays while a part is loading

| Wait class | Lines | Wait before the device voice | Why |
|---|---|---|---|
| `ask` | ask, nudge, "tap me" | 3,000 ms | The child is looking at the board; a short wait beats a robot voice. |
| `praise` | praise | **0 ms** | Praise is in the item's own `say` part, which was loaded to say the ask, so a miss means the part failed. The celebration beat is timed (900 ms in calm mode), so waiting only cuts the device voice shorter. |
| `help` | hints, corrections | 1,500 ms | The help part loads at P1 as the item is shown, long before the first miss. |
| `other` | story pieces, map lines, name pieces, menus | 1,500 ms | |
| `token-fallback` | letter names, plain words | 1,500 ms | §2.7 |
| `token` | phonemes, word parts, stretched words | 3,000 ms, then skipped (never the device voice) | §2.7 |

A line whose part arrives after the device voice has started is not replayed. `stopSpeaking()` cancels every line
still waiting for a part (the existing generation counter).

### 4.3 Memory

Each part in memory is one `Blob` (the file fetched whole, as today, no Range requests) and one object URL.

**One combined audio budget** with the mixer (`audio-music-sfx.md` §3.3: decoded music at most 24 MB steady, 48 MB for
at most 2.5 s during a land change):

| `navigator.deviceMemory` | Voices (parts in memory) | Music (mixer) | Combined, steady |
|---|---|---|---|
| ≤ 2 GB (Fire HD 8) | 16 MB | 24 MB | 40 MB |
| ≤ 4 GB | 32 MB | 24 MB | 56 MB |
| more | 64 MB | 24 MB | 88 MB |
| not reported (iOS, Safari, Firefox) | 24 MB (room for MP3, 1.5 times the size of WebM) | 24 MB | 48 MB |

During a land change the voice side unloads the old land's parts before it loads the new land's lead (on devices at or
under 2 GB, and on devices that report nothing), so the peak is the mixer's 48 MB plus core's pinned parts and one lead
part: under 56 MB. The narration side no longer holds a 111 MB Blob, which the mixer spec assumed it did.

**Pinned (never unloaded while it applies):**

| While | Pinned |
|---|---|
| launch | `core/say-launch-0` |
| a map view | that view's `say-map-*` part; the due story part |
| a shell screen or a den | that screen's `say-shell-*` or `say-den` parts |
| play in land L | `core/help-anywhere-0`; the `pin` parts of L and of the shared packs serving L; the current guide's `say-tok-*` parts; the current and next item's parts (including sounds parts in a reading land) |

**Why the common parts are pinned too** (a deliberate departure from the critique's "only the current and next item
plus core"): a line goes to `say-common` because four or more items say it, so nearly every item needs one of those
parts. Pinning them (5.1 MB of WebM in the Jungle with corrections, 3.3 MB in the Reef) is what keeps an item's own
parts at about two; without the pin, LRU would drop and refetch them all the time on a small device.

Everything else is least recently used: past the budget, the oldest unpinned part is dropped (its object URL revoked,
its element emptied). Leaving a land never deletes its files from disk.

**Snapshot of the worst case while playing:** Jungle 10.8 MB of WebM (16.2 MB of MP3), Reef 10.6 MB (15.9 MB): the
land's pinned parts plus the largest current-and-next pair along its ladders. That is about two thirds of the smallest
budget for each encoding. Math's token parts (§2.9) would add about 0.75 MB of WebM (1.1 MB of MP3) once they
exist: 72% of the smallest budget, still under the test's 75% line, and the first thing to watch. `budget.test.ts`
computes this on the real line list for every consecutive pair of items in
every ladder of every land, and fails when the worst case passes 75% of the smallest budget for its encoding.
Revision 1's budget test could not pass: its pinned set for Octopus Cave was about 115 MB.

### 4.4 The player

`audio/packs/player.ts` replaces Howler for narration (Howler stays only for the legacy sprite until M4). It plays a
clip by seeking a media element to the clip's start, playing, and stopping on a timer at its length, which is Howler's
sprite method.

- **A fixed pool of four elements.** WebKit unlocks each media element separately, through a user gesture (Howler's
  source says so: "HTML5 Audio objects must be individually unlocked", `node_modules/howler/src/howler.core.js` around
  line 327, which is why Howler keeps a pool of 10). Asks play when an item mounts and after the beat timer, not inside
  a tap, so an element created after a download would have its `play()` rejected on iOS Safari and in the home-screen
  PWA. `audio/packs/elementPool.ts` therefore creates four `Audio` elements at start and unlocks them inside the first
  gesture: capture-phase listeners on the mixer's own list, `pointerup`, `touchend`, `keydown` and `click` (`GESTURES`
  in `audio/sound.ts`; Howler uses `touchstart`, `touchend`, `click` and `keydown`), kept until all four elements have
  played. Each plays a 50 ms silent clip from a `data:` URI (allowed by `media-src 'self' blob: data:` in
  `vite.config.ts`), unmuted, then pauses. The pool makes no `AudioContext`, so the mixer's rule of no context on the
  name screens is untouched. Where `play()` works without a gesture (the Capacitor apps: Capacitor iOS sets
  `mediaTypesRequiringUserActionForPlayback = []`, `CAPBridgeViewController.swift` line 125; Capacitor Android calls
  `setMediaPlaybackRequiresUserGesture(false)`, `Bridge.java` line 592), the first attempt at start already succeeds.
- **Loading a part is setting `src`** on the pooled element used least recently that is not playing, to the part's
  object URL, then waiting for `loadedmetadata` (local, well under 200 ms). No element is ever created after start.
  An element stays unlocked when its `src` changes: Howler relies on the same thing (`_obtainHtml5Audio`, line 422,
  hands out an unlocked pooled element and the sound then sets its `src`, line 2257). The VP7 spike confirms it on
  iOS 15, 16 and 17.
- **Before unlock.** On the web a line asked for before the first tap is blocked by the browser. `playClip` reports
  `blocked` (a `play()` rejected with `NotAllowedError`), and the mixer's held-line rule in `audio/narration.ts`
  (`audio-music-sfx.md` §2.6) speaks it right after the first tap.
- **Not routed into Web Audio, in this release.** Each element plays straight to the output, at `element.volume =
  masterVolume()`. Routing it into the mixer's voice bus (`createMediaElementSource`) would put the voice under
  WebKit's rules for Web Audio, which treats it as "ambient" sound that the iPhone's silent switch mutes (WebKit bug
  237322); only `navigator.audioSession.type = "playback"` changes that, and it exists on iOS Safari from 16.4 only
  (caniuse; the mixer's spec says 17, its code in `audio/sound.ts` says 16.4, and the VP7 spike records which), while
  the app supports iOS 15 and 16. A voice-first app on a muted iPad must still talk, and plain media elements ignore
  the switch. (The mixer already sets the session type to `"playback"` on the first gesture where it exists; that does
  not change how an unrouted element plays.) On iOS the element's volume cannot be set from script, so the voice
  follows the device's own volume there, exactly as today. Routing is follow-up FU1 (§11), allowed only where
  `navigator.audioSession` exists and is set to `"playback"`, and only after the VP7 device spike, through the mixer's
  `soundVoiceOut()`.
- **Ducking.** The player first waits `beforeSpeech(text, speaker)` ms (the mixer's answer to "is an effect still
  ringing?", 0 when nothing plays). Then, just before `play()` on an element whose part is loaded (sound starts 50 to
  150 ms later, while the mixer's 40 ms duck ramp completes), it calls `holdVoice(clipLengthMs, { deviceVoice: false })`
  and calls the returned release on `ended`, the stop timer, `stopClip()` or an error. The mixer's own guard releases a
  hold 1 s after its expected length if nothing else does (§8).
- **A WebM that will not play.** Safari 15 and 16 can answer `canPlayType('audio/webm; codecs="opus"')` yet fail to play
  WebM Opus from a blob URL (WebKit bug 245428; reliable from Safari 17.4). A `MediaError` or a `play()` rejection
  other than `NotAllowedError` on a WebM part switches the device to the second encoding for every part, refetches this
  part, and remembers the choice (`localStorage`, read and written inside try/catch, so the rule re-learns itself when
  storage is cleared).
- `clipDurationMs`, `clipPositionMs`, `clipMouthCues` and `stopClip` keep the meaning of today's `spriteLineDurationMs`,
  `spritePositionMs`, `spriteMouthCues` and `stopSprite`. The lip-sync code (`audio/mouth.ts`) is unchanged.

### 4.5 The timing contract with the activity player

`player/ActivityPlayer.tsx` reads `narrationDurationMs` to hold the celebration beat for the praise clip, to time the
prompt highlight and for the praise cap. **The contract is unchanged: `clipDurationMs` is non-null only when the clip
can play now (its part is in memory).** Revision 1 made it known as soon as the manifest loaded, which would have held
the beat for a clip that starts late or never. Because the next item's parts load during the celebration beat (§4.1),
the say part is in memory when the item mounts in all but cold starts, so the existing timings keep working, and
neither `ActivityPlayer.tsx` nor `useActivityMachine.ts` changes for voicepacks. A device-voice praise that the next
item cuts short is today's behaviour, unchanged (R13).

### 4.6 The session gate

- `createSession` gains an option `servable?: (item: Activity) => boolean` (default: every item) and a method
  `skip(): Activity | null`, which puts the current item in the recent window and picks the next one without
  recording an attempt. Both are in `shell/session.ts`, which the zones spec's ZP2 owns and which already plans a
  `servable` filter for reading (`zones-and-paths.md` §3.13). So they are requests to ZP2 (§8.2), with the tests named
  in §9; if ZP2 has not merged when VP1 needs them, VP1 adds them as the file's interim owner and ZP2 rebases.
- The shell passes `servable = (item) => subjectServable(item) && itemVoiceReady(item)`: the reading engine's own
  `servable` and this spec's `itemVoiceReady` (VP5, `audio/packs/ready.ts`), true when every part listed under
  `tokens` for the item is in memory or on this device's disk (always, in the native apps). `tokens` lists only parts
  of lines that may never use the device voice (§2.7). With sound off it is true: nothing will be spoken by any path,
  so nothing waits. Whether reading items are served with sound off is the reading engine's decision, not this spec's.
- Math's `num` and `op` tokens may use the device voice (§2.9), so they are not under `tokens` and the gate never
  removes a math or science item.
- When `compose.ts` skips a token after its 3 s wait (§2.7), it reports `tokenSkipped(itemId)`; the shell's one-line
  handler calls `session.skip()` and shows the new current item, without a grade.

## 5. Per platform

### 5.1 Web browser and installed PWA

| What | How | Why |
|---|---|---|
| `audio/packs/index.json` and core's manifest | **precache** (`globPatterns`) | Tiny; updated with every deploy; the app knows its packs offline. |
| Every other file under `audio/packs/` | **the page** fetches it, checks it, and writes it to Cache Storage (`voicepacks-v1`) itself; the service worker has no caching route for these files, so its default (the network) applies, and the page reads `voicepacks-v1` before it fetches | A service-worker route misses everything fetched before the worker takes control (the first visit), and Workbox's CacheFirst saves inside `waitUntil`, where the page never sees a full disk. |
| The check before a write | status 200; `Content-Type` `audio/webm`, `audio/mpeg` or `application/json`; byte count equal to the manifest's; SHA-256 equal to the manifest's | `firebase.json` rewrites `**` to `/index.html`, so a missing file answers 200 with HTML. Unchecked, that HTML would be cached under a hashed name forever. |
| Room on disk | `navigator.storage.estimate()` before each write; if the free quota is less than the file plus 20 MB, delete the land packs used least recently (never core, never the sounds base, never the current land) and try again; if there is still no room, play from memory only | The quota differs by browser: up to 60% of the disk for a Safari 17 browser origin (webkit.org, Safari 17 storage), about 1 GB on Safari 16 and earlier. |
| A new deploy | the **two-step sweep**: an old file of pack P is deleted only once the file with the same part key in the new manifest is cached, or the key no longer exists in P. Until then the player keeps the previous index as a generation and plays a line from its old part when the line's clip recipe is unchanged and its new part is not on disk yet | Revision 1 deleted old parts before their replacements arrived: an update picked up briefly at home left the tablet with no voices in the car. |
| Offline | core and the sounds base after the first launch; a land's parts as they are played, and the whole land once its P3 downloads finish | |
| Installed desktop PWA (`display-mode: standalone`, `navigator.maxTouchPoints === 0`) | "Keep every land's voices on this device" is **on**: every pack's playable encoding downloads in idle time, in the order core, sounds, the current land, then the lands in story order | Laptops have room and go where there is no Wi-Fi. `maxTouchPoints` keeps an iPad with a trackpad (which matches `pointer: fine`) out of this rule. |
| Phone and tablet browsers | the same setting is **off**; a grown-up can turn it on | Data plans. |
| `navigator.storage.persist()` | asked once at the first launch with sound on, everywhere except Firefox; in Firefox it is asked only from the grown-ups' Voices panel | Chromium and WebKit decide silently; Firefox shows a permission prompt, which must never appear in front of the child. |
| iOS Safari, not added to the Home Screen | the Voices panel shows how to add Wonderlings to the Home Screen (the Share button, then "Add to Home Screen", with the icon and the words) | Safari deletes **all** of a site's storage (IndexedDB, the service-worker registration and Cache Storage) after 7 days of Safari use without a visit to the site (web.dev, "Storage for the web"). That loses progress and offline play, not only voices. Home Screen web apps keep their own counter and are exempt. Chrome under storage pressure evicts whole non-persistent origins, IndexedDB included, which `persist()` prevents. |

Only one encoding is downloaded on a device: WebM where `canPlayType` answers and playback has not failed before
(§4.4), else the second encoding (MP3, or AAC if Q4 adopts it).

**The host (`firebase.json`, VP8):**

- Missing files must answer 404. The single-page rewrite applies only to paths without a file extension (the app has
  one page and no deep links), so `/audio/...` and every other file request is never rewritten: `"rewrites": [{
  "regex": "^[^.]*$", "destination": "/index.html" }]` in place of today's `"source": "**"`. This also protects the
  mixer's music, which is cached `CacheFirst` under hashed names the same way (`audio-music-sfx.md` §3.4).
- `/audio/packs/*/**` answers `Cache-Control: public, max-age=31536000, immutable`; `/audio/packs/index.json` answers
  `no-cache`. The two globs do not overlap.
- A `predeploy` hook runs `node scripts/narration/check-audio.mjs --require`. `deploy:family` runs the same check
  itself before `firebase hosting:channel:deploy` (VP18), so a preview-channel deploy is guarded whether or not the
  CLI runs hosting hooks for channels.
- `scripts/narration/check-host.mjs <url>` checks a deployed site: a made-up hashed name under `/audio/packs/` answers
  404, `index.json` answers `no-cache`, a real part answers `immutable`. Run after every deploy (G16). The page's own
  checks above protect devices even if the host is misconfigured; this is the second line.
- **Firebase's free plan, as its Hosting docs describe it now** (read through search results; firebase.google.com is
  not reachable from the cloud container): 10 GB of storage, counting the files of **every retained release**; 10 GB a
  month of data transfer (older pages give it as 360 MB a day). Past the transfer limit, after a short grace period,
  **every site of the project is switched off until the next month** (the family channel and any live site with it);
  past the storage limit, nothing new can be deployed. So:
  - VP8 sets Hosting's release retention to 2 (in the console; it is not a `firebase.json` key) before M3, whose
    releases are about 1.3 GB each.
  - Transfer today: a device that keeps both open lands downloads about 250 MB of WebM (375 MB of MP3) once, and an
    installed desktop app that keeps every land takes the same until a third land is rendered; walking ladders adds
    about 0.2 to 0.3 MB an item. A family test of a handful of devices stays near 2 GB a month.
  - Storage at full build-out: both encodings of every pack are about 4 to 6 GB per release, so two retained
    releases no longer fit. That, and the switch-off rule, is why a public launch needs the Blaze plan or another
    static host first (Q16, gate G19).

### 5.2 Android (Capacitor)

**Default: every pack ships inside the app, WebM only. The app never downloads voices.** A tablet with no internet must
still talk, and the ADR's "no network needed" and `connect-src 'self'` stay true.

- `scripts/mobile/prune-native-audio.mjs` deletes every MP3 (and AAC) part from the Android copy, rewrites that copy's
  clips manifests without those entries, and (from M3) deletes the legacy sprite.
- **Limits** (Google's App Bundle FAQ): a base module may be up to 500 MB of compressed download; Play also checks
  that the cumulative compressed download any one device receives is at most 4 GB (the FAQ's wording counts asset
  packs in it; the App Bundle overview says asset packs do not count; either way it is far above 2.3 GB). Opus does not
  compress further. One asset pack may be up to 1.5 GB (the Play help table, read through search results;
  support.google.com is not reachable from the cloud container). An install-time asset pack needs free space of twice
  its size to install or update (Play Asset Delivery guide).
- **Today:** a fully rendered HEAD is about 253 MB of WebM plus the app and its art, well inside 500 MB.
- **Gate G10:** the base module's compressed size, measured by `scripts/mobile/size-check.mjs` with `bundletool
  get-size total` on the built bundle, stays at or under 400 MB (80% of the limit). When the gate would trip, every
  land pack moves into **one install-time asset pack per land** (`voices_<land>`, holding that land's pack and the
  shared packs whose first land in story order it is), so no asset pack nears 1.5 GB. Core and the sounds pack stay in
  the base. Install-time packs install with the app and their files reach the app's `AssetManager`, which Capacitor
  serves from (`AndroidProtocolHandler.java` line 26 reads through `context.getAssets()`); the VP9 spike confirms this
  on a device before the move is needed.
- **Never on-demand packs.** A sideloaded app gets `REQUIRES_USER_CONFIRMATION` for on-demand packs, Fire tablets have
  no Play store at all, and on-demand delivery would make the voices depend on a network.
- **Builds.** The Play Asset Delivery guide says an app must run as an app bundle, not a standalone APK, to see its
  asset packs. So every Android build that is installed by hand (debug builds, the family-test APK, Fire tablets) is
  built as a bundle (`./gradlew bundleDebug` or `bundleRelease`) and turned into one universal APK that holds every
  pack (`bundletool build-apks --mode=universal`, wrapped by `scripts/mobile/build-apk.mjs` and `npm run
  android:apk`). This starts with VP9's first release, before any asset pack exists, so the later move into asset
  packs changes no family step. VP9 updates `docs/deployment/family-test.md` (today `./gradlew assembleRelease`) to
  these commands. The `./gradlew assembleDebug` line in `CLAUDE.md` becomes wrong at the same time; VP9's report tells
  Tyler, who owns that file.
- Low-end tablets (Fire HD 8, 2 to 3 GB of memory): the 16 MB voice budget applies.

### 5.3 iOS (Capacitor)

**Default: every pack ships inside the app, in the second encoding (MP3 today). The app never downloads voices.**

- iOS 15 and 16 WKWebView cannot play Opus in WebM, so the pruning script deletes the WebM copies and rewrites the
  native manifests, as on Android.
- **Size today:** a fully rendered HEAD is about 380 MB of MP3: already above the 200 MB that, by default, makes iOS
  ask before downloading an app over mobile data. Full build-out (about 2.7 to 3.4 GB of MP3, plus art) would come close
  to Apple's limit of 4 GB uncompressed for an app (App Store Connect, "Maximum build file sizes").
- **AAC now, not "past 1 GB" (VP16, Q4).** A listening spike compares MP3 48 kbps, AAC-LC 40 kbps and HE-AAC 32 kbps on
  the same 60 lines across speakers. HE-AAC needs an encoder that has it (ffmpeg's `aac_at` on macOS, or Apple's
  `afconvert`); AAC-LC works with any ffmpeg. HE-AAC at 32 kbps would make iOS the size of WebM (about 253 MB today).
  If Tyler accepts one, AAC replaces MP3 as the second encoding everywhere: iOS, and Safari on the web (which plays AAC
  on every version the app supports; the mixer already ships its Safari fallback as AAC).
- **A floor that always ships inside the app:** core, the sounds pack and the Jungle.
- **Gate G11:** the uncompressed size of `ios/App/App/public` stays at or under 3.2 GB (80% of the limit); above 200 MB
  the size check prints the mobile-data warning.
- **Past the gate:** Apple-hosted Background Assets, for iOS 26 and later only; devices on older iOS keep every pack
  inside the app. **Not On-Demand Resources:** Apple calls them legacy and is replacing them with Background Assets
  (WWDC25 session 325; an Apple DTS forum answer). Either way the download would come from Apple, never from a server
  of ours.
- There are no service workers inside the iOS app, and none are needed: the files are local.

### 5.4 Privacy (COPPA)

- Pack requests are plain same-origin GETs of static files: no query strings (the M0 sprite query is a content hash,
  the same for every device), no cookies, no headers added by the app.
- **What a host's request log could show.** Part names carry skill ids, so a request log would show which land and
  roughly which skills a device is practising. That is the operator's own data for running the service, used for
  nothing else: the deployment checklist must require that hosting request logs are not exported or kept (Firebase:
  never turn on Cloud Logging for Hosting) and that no analytics run on the host. Background whole-land downloads also
  blur the signal. Revision 1's "nothing about the child" overstated it.
- The native apps make no requests at all.
- The child's name is never rendered: `nameLinePieces` exports only the words around the slot, the privacy guard
  (§2.8, item 7) fails on any `{` or `}` in a line, and nothing in `audio/packs/` imports `persistence/`, the `profile`
  store or the `nameAudio` store (a test scans the imports of `audio/packs/`).
- No audio from the child, ever: the Sound Voice and any human recordings are made by grown-ups on the GPU machine.
- The audio store (§3.5) holds only character voices.

### 5.5 Sizes per platform (snapshot)

| | Stored | Before the first words | In memory |
|---|---|---|---|
| Web, today | 111 MB WebM or 165 MB MP3, fetched whole | the whole sprite | the whole sprite as one Blob |
| Web, packs | the core floor (4.3 MB WebM, 6.4 MB MP3) plus what was played; a land in full after its background download (Jungle with its shared pack: about 108 MB WebM, 162 MB MP3) | 0.57 MB WebM, 0.86 MB MP3 (`core/say-launch-0`) | at most 16 to 64 MB by the budget; about 11 MB of WebM in the worst case today |
| Android, packs | all of it: about 253 MB WebM fully rendered today; about 1.8 to 2.3 GB at full build-out | none | same budget |
| iOS, packs | all of it: about 380 MB MP3 fully rendered today (about 253 MB with HE-AAC 32 kbps); about 2.7 to 3.4 GB of MP3 at full build-out | none | 24 MB budget |

## 6. Incremental rendering on Tyler's Windows machine

### 6.1 Commands

Run from the repository root (`E:\source\repos\Apps\Mathlings`). "Where" says what each command needs.

| Command | What it does | Where |
|---|---|---|
| `npm run narration:lines` | writes `lines.json` with `heard`, `pack`, `part` and `wait` | anywhere (Node) |
| `npm run narration:coverage` | prints the coverage table; `-- --json` rewrites `coverage.json`; `-- --write-pending` rewrites the pending id lists | anywhere, the cloud included |
| `npm run narration:fetch` | copies every referenced audio file from the store, checking hashes | any machine with rclone and the store |
| `npm run narration:build -- --pack reef --pending` | renders the Reef's **missing** clips only, then re-packs `reef` and the shared packs that serve it | GPU |
| `npm run narration:build -- --pack reef` | the same, for missing **and stale** clips | GPU |
| `npm run narration:build -- --pending` | every pack's missing clips | GPU |
| `npm run narration:build -- --repack` | no rendering: rebuilds every pack's files from cached clips (migration, a part-size change, a line moving between packs). `build.mjs` sends `--repack` straight to `render.py`, never to `render_parallel.py`, the GPU worker supervisor | Tyler's machine, CPU only (it needs the clip cache) |
| `npm run narration:build -- --pack sounds` | the Sound Voice's tokens: no cartoon pass, phonemes at natural speed | GPU |
| `npm run narration:build -- --pack jungle --compact` | re-lays one pack in fresh serve order (renames its parts) | Tyler's machine, CPU |
| `npm run narration:build` | every pack, missing and stale clips; only parts whose signature changed are encoded | GPU |
| `npm run narration:publish` | uploads new audio files to the store (the build runs it at the end) | Tyler's machine |
| `E:\tools\chatterbox-venv\Scripts\python.exe -I scripts\narration\pick_voices.py` | gives every new speaker in `voices.json` its own LibriTTS-R reader | Tyler's machine, Hugging Face access |
| `... pick_voices.py --clear soundvoice` | writes 5 candidate Sound Voices to `E:\tools\chatterbox-voices\candidates\soundvoice\` to listen to | Tyler's machine, Hugging Face access, and the extra tools below |
| `... pick_voices.py --choose soundvoice <reader id>` | keeps one: writes the reference clip and the credits | Tyler's machine |
| `... review_sounds.py` | plays each new sound clip (after its carrier line) with `ffplay -nodisp -autoexit` and records yes or no in `sounds-review.json` | Tyler's machine, speakers, `ffplay` on PATH (it ships with ffmpeg) |
| `npm test -- audio/` | checks the packs against the line list | anywhere |
| `npm run android:apk` | builds the Android bundle and the universal APK that holds every pack (§5.2) | a machine with the Android SDK and JDK 21 |

- Until VP18 adds the `npm run` names (it waits for the mixer's ENGINE to finish with `package.json`), each new command
  runs as `node scripts/narration/<name>.mjs` with the same arguments: `coverage.mjs`, `store.mjs fetch`,
  `store.mjs publish`, `check-audio.mjs`.
- `--pack` takes one id or a comma list (`--pack reef,core`). `render_parallel.py` passes it, with `--pending`, to every
  worker and to the final pass, so workers render only the selected lines.
- A speaker without a reference clip stops only the packs it speaks in.
- At the end of a build, `build.mjs` runs `node scripts/narration/coverage.mjs --write-pending` (the coverage tool, not
  the builder, writes `pending.json`), then `narration:publish`. Tyler commits the changed JSON; the audio is in the
  store.
- After each render the build prints a listening list: one clip per speaker per pack it touched, played with `ffplay`
  when `--audition` is given.
- **Extra tools for `--clear`** (not in the Chatterbox venv today; VP2 lists them in `PIPELINE.md`): UTMOS through
  `torch.hub` (`tarepan/SpeechMOS`, already used by `render.py --score`); the phoneme recogniser
  `facebook/wav2vec2-lv-60-espeak-cv-ft` with `transformers`; `phonemizer` with espeak-ng installed from its Windows
  MSI and `PHONEMIZER_ESPEAK_LIBRARY` set to `C:\Program Files\eSpeak NG\libespeak-ng.dll`. Forced alignment for books
  needs torchaudio **2.7.1**, matching the venv's torch 2.7.1+cu128 (`forced_align` was marked for removal in the 2.8
  documentation and later kept).
- **Voice credits:** `scripts/narration/voice-credits.json` in the repository is the source of truth. `pick_voices.py`
  reads it and writes it, and copies it to `E:/tools/chatterbox-voices/credits.json` as a mirror (today it is the other
  way round, so the recipe that CI computes could disagree with the voices actually cloned).

Coverage report (snapshot numbers):

```
pack                 state     lines  rendered  missing  stale  orphan   audio    webm      mp3   parts
core                 pending     204       156       48      0       0  0.45 h    6.5 MB   9.8 MB      4
jungle               rendered  3,802     3,802        0      0       0  6.43 h   92.5 MB 138.8 MB    102
shared-jungle-reef   rendered    723       723        0      0       0  1.10 h   15.8 MB  23.7 MB     20
reef                 pending   5,116         0    5,116      0       0  9.62 h  138.5 MB 207.7 MB    153
```

- **rendered:** in the pack's manifest with the current recipe.
- **missing:** not in the manifest.
- **stale:** in the manifest with an older recipe.
- **orphan:** in the manifest, but no longer said by anything in the pack. Orphans cost bytes, not correctness; the
  pack's next build drops them.

### 6.2 Which clips are reusable

A line id is a hash of its speaker and its text, so an unchanged line keeps its id whatever pack it moves to, and the
clip cache already holds it. `--pending`, `--repack` and `--compact` rely on this.

### 6.3 Recipe, signature and determinism

**The recipe (what CI sees).** The clip cache key in `render.py` includes the reference clip's bytes, which live only
on the GPU machine, so CI needs a fingerprint it can rebuild from tracked files. Each clip's recipe is the first 8 hex
digits of the SHA-256 of this exact string:

```
v{version}|{engine}|{speaker}|reader={libritts_r_speaker}|utt={utterance ids joined by +}|f0={median_f0_hz:.1f}|energy={energy:.3f}|pace={pace:.3f}|class={emotion class}|ex={exaggeration:.3f}|cfg={cfg_weight:.3f}|tempo={tempo:.3f}|stretch={stretch}|rate={NARRATION_RATE:.3f}|toon={toon version}|human={0 or 1}|lufs={target:.1f}|norm={normalise version}|spoken={spoken_form version}|say={respelling or -}|take={take}|{line id}
```

| Field | Name | From | Example |
|---|---|---|---|
| `version`, `engine`, `toon`, `lufs`, `norm`, `spoken` | recipe constants: the recipe format, the engine, the cartoon pass version, the loudness target, the loudness chain version (bumped by any change to normalisation, which is what `--renormalise` applies), the `spoken_form` rules version | `scripts/narration/recipe.json` (`render.py` checks `toon` against `toon.VERSION` and `spoken` against its own `SPOKEN_FORM_VERSION`) | `1`, `chatterbox`, `3`, `-18.0`, `2`, `1` |
| `reader`, `utt`, `f0` | the speaker's LibriTTS-R reader, the utterances its reference clip was cut from, and the reader's pitch | `voice-credits.json` (`libritts_r_speaker`, `utterances`, `median_f0_hz`) | `1188`, `1188_133604_000004_000005+1188_133604_000012_000003`, `95.2` |
| `energy`, `pace` | the speaker's tone | `voices.json` (1.000 when unset) | `1.200`, `0.900` |
| `class`, `ex`, `cfg` | the line's emotion class and its two Chatterbox settings | `scripts/narration/emotion.json` (the `EMOTION` table moved out of `render.py`) | `praise`, `1.300`, `0.300` |
| `tempo`, `stretch` | the offline tempo and stretch method the clip was recorded with | `recipe.json` (`build.mjs` defaults: `1.000`, `none`) | `1.000`, `none` |
| `rate` | speaking speed baked into the clip | `NARRATION_RATE` in `core/constants.ts` | `0.700` |
| `human` | 1 for the narrator and the Sound Voice (no cartoon pass) | `recipe.json` `human` list | `0` |
| `say` | what the engine is given when it differs from the text: a token's respelling | the reading engine's respelling table | `mmm` |
| `take` | which repair take the shipped clip is (0 for the first render) | `scripts/narration/takes.json` (tracked; written by `--repair-below`) | `2` |

Numbers are formatted to a fixed count of decimals after rounding to 3 places, never with the language's default float
printing. TypeScript (`audio/packs/recipe.ts`) and Python (`scripts/narration/recipe.py`) are checked against the same
golden cases in `scripts/narration/recipe-fixtures.json`. A speaker with no row in `voice-credits.json` has no recipe,
and its lines can only be in a pending pack; the test message says to run `pick_voices.py`.

**The signature (what decides re-encoding on Tyler's machine).** A part is encoded again exactly when its signature
changes: the SHA-256 of the encode settings (`scripts/narration/encodings.json`), the ffmpeg version, and, in order,
each clip's id and the SHA-256 of the bytes of the WAV that ships. WAV hashes are cached in
`<cache>/wav-sha256.json`, keyed by path, size and modification time, so only changed files are read again. So
`--repair-below` and `--renormalise`, which rewrite cached WAVs without changing the recipe, always reach the shipped
parts. (Revision 1 skipped a part when its recipe was unchanged, so repaired audio would never have shipped.)

**Determinism.** Every encode adds `-fflags +bitexact -flags:a +bitexact -map_metadata -1`. Checked in the cloud
container with ffmpeg 6.1.1: two encodes of the same input gave different WebM bytes without these flags (the Matroska
muxer writes a random segment id and metadata) and identical bytes with them; MP3 was identical with them. Without
this, a `--repack` on any machine would rename every file and every device would download everything again.
`encodings.json` pins the ffmpeg major version; a build with another major version refuses to re-encode unchanged
parts unless `--new-encoder` is given, which renames those files on purpose. `test_packing.py` (cloud, ffmpeg is
installed there) encodes a synthetic part twice and asserts identical bytes.

### 6.4 Voices for new speakers

- **New natives and new space animals:** add the speaker's row to `voices.json` (`target_hz` from its size, `energy`
  and `pace` from its character, `profile` in words), then run `pick_voices.py`. It gives every speaker without credits
  its own reader, by one optimal matching within 12 Hz, never reusing a reader. Commit `voice-credits.json`. Until then
  the speaker's packs stay pending, and `game/characters/roster.test.ts` names the missing reader.
- **The Sound Voice:** chosen for clarity, not pitch. `pick_voices.py --clear soundvoice` scores unused readers from
  LibriTTS-R `test.clean` and `dev.clean`: it keeps those with a predicted naturalness (UTMOS) of at least 4.3 on
  their own clips, ranks them by phoneme error rate (the wav2vec2 phoneme recogniser against the transcript's phonemes
  from phonemizer), then by how steady their speaking rate is, and writes the top 5 as WAV files to listen to. Default:
  the best one in the 165-255 Hz range, unless Tyler picks another (Q7).

### 6.5 `pending.json` and the allowed missing lines

```json
{
  "_doc": "Packs allowed to miss or hold stale clips until the GPU machine renders them. Each pack's allowed ids are listed in pending/<pack>.txt.",
  "core": { "since": "2026-11-29", "why": "the Reef's map lines; story moments that now name Shell Beach" },
  "reef": { "since": "2026-11-29", "why": "the Coral Reef opened: Shell Beach, Kelp Forest and Octopus Cave" }
}
```

- `scripts/narration/pending/<pack>.txt` lists, one per line and sorted, every line id the pack may miss or hold stale.
  A pack's missing or stale line that is not on its list fails the test. A list may name ids that have been rendered
  since (renders only shrink the work); `--write-pending` drops them.
- So a regression inside a pending pack is still caught: a copy edit in the cloud adds ids to the list, which shows up
  in the diff and in review. Revision 1's pending flag let any number of later losses through unseen.
- A copy edit to a rendered pack makes the test fail with, for example: *"jungle: 3 lines have no clip
  (n0a1..., n0b2..., n0c3...). Render on the GPU machine with `npm run narration:build -- --pack jungle --pending`,
  or run `npm run narration:coverage -- --write-pending` and commit the list with a `why` in pending.json."* Until the
  render, the existing clips still play and the edited lines use the device voice.

## 7. Changes to `audio/lines.test.ts`

The `describe("narration pipeline outputs")` block is rewritten. `worldOnly`, `worldRendered`, `jungleIds`, `opened`,
`BATCH_VOICES`, `BATCH_NAMES`, `BATCH_WORDS`, `reefBatch` and `reefRendered` are deleted. The `narrationLineId` and
`allNarrationLines` blocks stay as they are.

| # | Test | Fails when |
|---|---|---|
| 1 | `lines.json` is the current list | it differs from the exporter's output for `allNarrationLines()` and the tracked manifests |
| 2 | `coverage.json` is current | it differs from the coverage script's output |
| 3 | every pack is rendered or pending | a pack with lines is neither in `index.json` nor in `pending.json`; or `pending.json` names a pack that has no lines |
| 4 | a rendered pack has every line | any of its lines has no clip |
| 5 | a rendered pack has no stale clip | a clip's recipe differs from `recipeOf(line)` |
| 6 | a pending pack holds only listed holes | a missing or stale id is not in `pending/<pack>.txt`; or the pack has 0 missing and 0 stale ("reef is complete; remove it from pending.json"); or it has no `since` and `why` |
| 7 | every clip is a real clip | part index out of range, start below 0, length 0, overlap with the next clip in the same part, or end past the part's `seconds` |
| 8 | every clip has lip sync | a clip has no entry in its part's mouths file |
| 9 | the index matches the files | a referenced JSON file is missing; a pack folder holds JSON the index does not name; a part over 2 MB (WebM) or 3 MB (MP3); a shared pack's `serves` does not match its id; an `items` entry names a part that does not exist |
| 10 | the sounds pack is approved | `sounds` is rendered and a clip has no approval for its current recipe |
| 11 | legacy mode (M1 to M3) | with no `index.json`, tests 3 to 6 run against `narration.json`, treated as every pack's clips (no recipe check) |

The messages name the pack, the ids and the exact command (§6.1). The binary files are never read, so the tests run
in CI and in this container.

## 8. Coexistence with the audio mixer and the sibling specs

Written against `docs/plans/specs/audio-music-sfx.md` (commit `071e612`) and checked against the mixer's facade as
its ENGINE builder is writing it (`audio/sound.ts`, uncommitted on 2026-11-29). Where names differ, the mixer's win;
where the code and the mixer's spec differ, the code wins.

- **One graph, and narration outside it.** The mixer owns the one `AudioContext` and its buses. Its §2.1 keeps
  narration outside the graph, with a "logical" voice bus that only moves the duck. This spec keeps that: the
  voicepack player owns its four pooled media elements and plays them unrouted (§4.4). Routing later is FU1.
- **One seam for ducking: `holdVoice(expectedMs?, { deviceVoice? })`** from `audio/sound.ts`, which returns an
  idempotent release; holds nest, and the mixer releases a forgotten hold 1 s after `expectedMs` (15 s when it is
  not given). `releaseAllVoice()` releases them all and `beforeSpeech(text, speaker)` says how many ms a line should
  wait so it does not land on an effect. The hold is taken by whichever path is about to make sound, at that moment:

  | Path | Wait first | Hold | Release | Code |
  |---|---|---|---|---|
  | a recorded clip | `beforeSpeech` | just before `play()` on an element whose part is loaded: `holdVoice(clipLengthMs, { deviceVoice: false })` | `ended`, the stop timer, `stopClip()`, an error | `audio/packs/player.ts` (voicepacks) |
  | the device voice | `beforeSpeech` | at `speechSynthesis.speak()`: `holdVoice(estimateMs, { deviceVoice: true })` | `onend`, `onerror`, `cancel` | `audio/narration.ts` (the mixer's ENGINE, then VP6) |
  | the child's name clip | | at source start | `ended` | `audio/nameClip.ts` (mixer) |
  | `stopSpeaking()` | | | `releaseAllVoice()` | `audio/narration.ts` |

  `audio/narration.ts` no longer takes a hold when a line is *requested*: with part waits of up to 3 s, a hold on
  request would duck silence. The mixer's timing goal (the duck complete before the first syllable) still holds,
  because a loaded element starts 50 to 150 ms after `play()` and the duck's 40 ms time constant reaches 95% in about
  120 ms. Revision 1's `audio/speechEvents.ts` is dropped; nothing else needs speech events (the e2e reads `<html>`
  attributes from `audio/packs/diagnostics.ts`: `data-voice-source`, `data-voice-elements`, `data-voice-loaded-bytes`).
- **Unlock, held lines and the background.** The pool unlocks in its own capture-phase listener on the same gestures
  the mixer uses (`pointerup`, `touchend`, `keydown`, `click`). A line blocked before unlock is reported `blocked`,
  and the mixer's held-line rule in `audio/narration.ts` replays it after the first tap. When the app is hidden, the
  mixer calls `stopSpeaking()`, which stops the pack player.
- **Levels.** `element.volume = masterVolume()` and `utterance.volume = masterVolume()` (from `audio/volume.ts`, the
  mixer's file), as today. On iOS the element ignores it and follows the device volume, as today.
- **Memory.** One combined budget (§4.3). `audio/packs/budget.ts` holds the table, with the mixer's 24 MB steady figure
  named `MIXER_STEADY_MB`; when the mixer exports its own constant, VP5 imports it instead.
- **Guide stings.** A sting that is a spoken line ("Click, clack!") is a narration line and follows §2. A sting that is
  not speech is the mixer's asset and is in no voicepack.

### 8.1 Files the mixer owns

Every file has one owner at a time. The mixer's ENGINE builder is editing several of these files
now; voicepacks touches them only after ENGINE has merged, and the package that takes each one over is named here.

| File | Owner now | Voicepacks owner, after ENGINE merges |
|---|---|---|
| `audio/narration.ts`, `audio/narration.test.ts`, `audio/speech.test.ts` | mixer ENGINE | VP6: `speakText` asks the pack facade, the hold moves from request to playback, both tests updated |
| `shell/App.tsx`, `shell/App.test.tsx` | mixer ENGINE; then the zones spec's ZP7 moves navigation into `shell/useWorldNav.ts` | VP6, in a quiet window agreed with ENGINE and ZP7: four one-line calls, `setVoiceView(view)` beside the mixer's `setAudioView(view)` (same `AudioView` object), `prepareItemVoice(session.current())` after `submit` resolves, the `servable` option to `createSession`, and the `tokenSkipped` handler (§4.6). ZP7 later moves them into `useWorldNav.go`, unchanged |
| `scripts/check-bundle-budget.mjs` | mixer ENGINE | VP6: one named budget for the voicepack chunk |
| `scripts/narration/workbox.ts` and its test | mixer ENGINE | VP8: precache `index.json` and core's manifest |
| `scripts/mobile/prune-native-audio.mjs` and its test | mixer ENGINE | VP9: per-part pruning, the legacy sprite, asset-pack moves |
| `parent/ParentArea.tsx` | mixer ENGINE (its credit line) | VP10: one line that mounts the Voices panel |
| `package.json` | mixer ENGINE (its three scripts) | VP18: every voicepack script, in one edit |
| `.gitignore` | mixer MUSIC (its `scripts/music/out/` and `scripts/sfx/out/` lines) | VP3: the `public/audio/packs/**` audio lines, after MUSIC merges |
| `audio/sound.ts`, the mixer modules, `audio/volume.ts`, `audio/VolumeControl.tsx`, `audio/nameClip.ts` (+ test), `settings/**`, `player/ActivityPlayer.tsx`, `player/useActivityMachine.ts`, `interaction/scene.ts`, `scripts/music/**`, `public/audio/music/**`, `audio/sfx/**` | mixer | none: voicepacks imports from them and never edits them |
| `audio/sprite.ts`, `audio/lines.ts`, `audio/lineId.ts`, `audio/lines.test.ts`, `audio/mouth.ts`, `audio/speakWithName.ts` (+ test, unchanged: `narration.ts` keeps its exported functions), `audio/packs/**`, `scripts/narration/**` (but `workbox.ts`), `public/audio/packs/**`, `public/audio/narration*.json`, `firebase.json` | voicepacks (the package in §10) | |

The voicepack preference "keep every land's voices on this device" is a fact about the device, not about the child,
so it is kept in `localStorage` by `audio/packs/prefs.ts` (inside try/catch, default from §5.1), not in `settings/`. It
must not travel in a backup to another device, and it keeps voicepacks out of the mixer's settings files.

### 8.2 Files that sibling specs own

Four specs written after revision 1 plan changes to files voicepacks also needs (`zones-and-paths.md` §3.13 and its
work packages, `reward-engine.md` §8, `math-engine-upgrade.md`, `science-engine.md`). The rule is the same as with the
mixer: one owner at a time, and every handover named. Voicepacks gives up its claim on every file a sibling spec owns
and asks for what it needs instead; where voicepacks would otherwise be blocked, it takes the file as **interim
owner** for one small, behaviour-free change, and the sibling rebases on it.

| File | Owner | What voicepacks needs from it | If voicepacks is first |
|---|---|---|---|
| `shell/session.ts` (+ test) | zones ZP2 ("pools by place"; it lands before math ME-17 and science SC-10) | `scopePool(scopeId, items)` exported and used by `createSession`; the `servable` option; `skip()` (§4.6) | VP1 extracts today's filter into `scopePool` and adds `servable` and `skip()` with tests, no other change; ZP2 rebases |
| `story/progress.ts` (+ `story/story.test.ts`) | zones ZP4 (moments in every land) | the piece contract of §2.2: `beatPieces(beat)`, `allStoryPieces()`, no piece naming two places | VP17 cuts today's beats into pieces with `allStoryPieces()`, no change to which beat is due; ZP4 rebases, and `storyPieces.test.ts` (voicepacks) must stay green |
| `story/StoryMoment.tsx` (+ a new `story/StoryMoment.test.tsx`; `story/StoryViews.test.tsx` is zones ZP11's) | zones ZP7 (note slot, third button); the rewards spec's gift slot goes through ZP7 | play `beatPieces(beat)` through `compose.ts`, showing each piece's speaker | VP17 makes that one change; ZP7 rebases |
| `shell/App.tsx` | mixer ENGINE, then zones ZP7 | the four one-line calls of §8 | VP6 in the agreed quiet window |
| `playwright.config.ts` | shared: zones ZP15 (`desktop-1440`), reading and math add projects too | one `webkit-ipad` project | VP12 adds it in its own commit; whoever is next rebases (one line) |
| `.gitignore` | mixer MUSIC now | the audio lines | VP3 after MUSIC merges |
| `.github/workflows/ci.yml` | shared: the engineering-health plan (`docs/plans/longevity/engineering-health.md`) changes its Playwright job | one step running `python3 -m unittest discover -s scripts/narration -p "test_*.py"` | VP3 adds the step in its own commit; whoever is next rebases |
| `firebase.json` | voicepacks VP8 | the stores plan (`docs/plans/longevity/stores-and-compliance.md` G7) asks for security headers and `immutable` on `/assets/**` | VP8 lands its rewrite and headers; the stores plan's headers are a request VP8 may land in the same edit |
| `story/types.ts` | zones ZP0 | nothing | none |

Files voicepacks keeps, with the requests sibling specs have made of them (each landed by the voicepack owner, one
line or one row at a time; Appendix B):

| File | Voicepacks owner | Requests |
|---|---|---|
| `audio/lines.ts` | VP1 (VP11 for reading, after VP1) | one source call each: zones `worldNarration()` (ZP14), rewards `rewardNarration()` (RW-14), math `mathNarrationLines()` (ME-20), science `scienceNarrationLines()` (SC-13), reading `allReadingTokens()` and its copy (VP11) |
| `audio/packs/assign.ts` | VP1 | the `den:<land>` entry (rewards RW-14), done in §2.3 |
| `audio/packs/compose.ts`, `audio/packs/splitSlots.ts` | VP17, then VP11 | math's `num` and `op` classes (ME-20) and reading's four classes, done in §2.9; reading's `Beat` playlists |
| `scripts/narration/emotion.json` | VP2 | math's `consequence` and `demo` kinds (ME-20); science's `outcome` kinds (SC-13) |
| `scripts/narration/voices.json`, `scripts/narration/voice-credits.json` | VP2 (rows for new speakers through §6.4) | zones' new natives (ZP16), the Sound Voice (reading), science's guides |

## 9. Tests and acceptance gates

**New unit tests** (Vitest, happy-dom, co-located, explicit `import { describe, it, expect, vi } from "vitest"`):

- `audio/packs/assign.test.ts`, `audio/packs/heardWhere.test.tsx`, `audio/packs/storyPieces.test.ts`: §2.8.
- `audio/packs/parts.test.ts`: serve order, the lead cap, the common threshold, append-only growth, `--compact`.
- Additions to `shell/session.test.ts` (in ZP2, or in VP1 as interim owner, §8.2): `scopePool` equals the pool
  `createSession` serves from, for every scope; `servable` filters; `skip()` records no attempt.
- Additions to `story/story.test.ts` and a new `story/StoryMoment.test.tsx` (in ZP4 and ZP7, or in VP17 as interim
  owner): pieces play in order with each piece's speaker shown, and give way when speech stops.
- `audio/packs/splitSlots.test.ts`: known classes split, unknown classes and `{name}` throw, letterless pieces dropped.
- `audio/packs/recipe.test.ts`: golden fixtures, field formatting, a speaker without credits, a token's respelling.
- `audio/packs/coverage.test.ts`: rendered, missing, stale and orphan on synthetic manifests; the id lists; legacy mode.
- `audio/packs/index.test.ts`: the schema rejects a bad index; no index falls back to legacy.
- `audio/packs/loader.test.ts` (fake fetch, fake clock): the order of §4.1; P0 jumps the queue; 2 foreground and 1
  background download at most; the metered rule, including a touch device that reports no connection type; a 30 s
  retry; nothing with sound off; the next item's parts after `submit`.
- `audio/packs/budget.test.ts`: the table; LRU never drops pinned parts; the real-data worst case of §4.3.
- `audio/packs/player.test.ts`: seek, stop on time, position for lip sync, the old duration contract, the waits per
  class, `stopSpeaking` cancelling a waiting line, a `token` line never reaching the device voice, `beforeSpeech`
  waited for, `holdVoice` taken at playback with `deviceVoice: false` and released on every end, the one-voice rule
  for a run of pieces (§2.9).
- `audio/packs/elementPool.test.ts`: four elements, created once; unlock inside a gesture; `src` swaps, never a new
  element; `blocked` on `NotAllowedError`; the WebM failure switch.
- `audio/packs/generations.test.ts`: current, previous and legacy, each used only when its manifest and audio match.
- `audio/packs/store.test.ts`: the write check rejects HTML, a wrong size and a wrong hash; the quota path; the
  two-step sweep.
- `audio/packs/ready.test.ts`, `audio/packs/compose.test.ts`, `audio/packs/prefs.test.ts`, `parent/VoicesPanel.test.tsx`.
- `audio/sprite.test.ts` additions (M0): the `?v=` URL; a duration mismatch deletes the entry and falls back.
- `scripts/narration/workbox.test.ts`: the precache globs; no runtime route for packs; audio off caches nothing.
- `scripts/narration/check-audio.test.ts`, `scripts/narration/store.test.ts`, `scripts/mobile/size-check.test.ts`,
  `scripts/mobile/prune-native-audio.test.ts`.
- Python: `scripts/narration/test_recipe.py`, `scripts/narration/test_packing.py` (cloud, synthetic WAVs, ffmpeg), run
  with `python3 -m unittest discover -s scripts/narration -p "test_*.py"`; CI gains that one step (VP3, in `ci.yml`).

**New end-to-end test** `e2e/voicepacks.spec.ts`, with tiny silent fixture packs committed in
`e2e/fixtures/voicepacks/` (a few KB each) and served by route interception, so CI needs no real audio:

- The first audio request after launch is `core/say-launch-0`, and no audio request before the first spoken line is
  over 1 MB.
- Entering the Reef requests Reef parts and no Jungle-only part.
- Offline after one visit: visit the Reef online, go offline, reload, enter the Reef: the ask reports
  `data-voice-source="clip"`.
- A pack file answered with `index.html` and status 200 is never cached, and the line uses the device voice; once the
  route serves the real file, it is cached.
- After an update that changes one part, going offline before the new part arrives still plays the line from the old
  part.
- Every pack request is same-origin, with no query string and no cookie; the existing zero-third-party test passes.
- `data-voice-elements` stays 4 for a whole session.
- A WebM part that fails to decode switches the device to MP3, remembered after a reload.
- The Voices panel passes axe with no violations.
- Runs in every project, `phone-landscape` included, and in a new `webkit-ipad` project (Playwright's WebKit).

**Gates** (all must hold to call voicepacks done). "Computed" means the value comes from `coverage.json` or from
measuring the built output, never from a number in this document.

| # | Gate | Where |
|---|---|---|
| G1 | `npm run verify` green (typecheck, tests, lint, build, bundle budget). The voicepack code in the entry bundle is at most 3 KB gzip; the lazy voicepack chunk at most 12 KB gzip (named budget in `scripts/check-bundle-budget.mjs`) | cloud |
| G2 | `npx knip` clean | cloud |
| G3 | All unit tests above green, including the real-data budget test | cloud |
| G4 | `npm run e2e` green in every project, the new `webkit-ipad` included, with axe | cloud (the Playwright container) |
| G5 | `npm run narration:coverage` exits 0: every pack rendered, or pending with every hole listed; the per-pack table printed | cloud for the check; Tyler's machine after each render |
| G6 | Render isolation: after `npm run narration:build -- --pack reef`, `git diff --stat` over the tracked JSON in `public/audio/packs/` shows changes only under `reef/`, the shared packs that serve the Reef, and those packs' entries in `index.json`; the store upload log names only files in those packs | Tyler's machine |
| G7 | First launch on a throttled connection: the launch part arrives first (computed size under 1 MB) and the prologue's first line plays from a clip | cloud e2e, and once by hand |
| G8 | Offline replay of a land visited once: the e2e, and once by hand on the installed PWA | cloud, Tyler |
| G9 | Memory: the budget test, and a 30-minute session by hand on the Fire HD 8 with no reload or crash | cloud, Tyler's tablet |
| G10 | Android: base module compressed size ≤ 400 MB (computed by `size-check.mjs` on the built bundle); each asset pack ≤ 1.2 GB; no URL in the native copy that is not local | a machine with the Android SDK |
| G11 | iOS: `ios/App/App/public` ≤ 3.2 GB uncompressed (computed); the size printed with the 200 MB warning | macOS |
| G12 | WebKit by hand, with the iPhone's silent switch on: in Safari, in the Home Screen web app and in the Capacitor app, the voices are heard, and an ask after a celebration beat plays from a clip without a tap | Tyler's iPhone or iPad (the VP7 spike) |
| G13 | Privacy: the guards of §5.4 are tests | cloud |
| G14 | Tyler listens to the listening list for each newly rendered pack | Tyler |
| G15 | Sounds: 0 trailing vowels on the 6 stops, and every clip approved | Tyler |
| G16 | Host: `check-host.mjs` passes against the deployed site | after each deploy |
| G17 | Shipping guard: `mobile:sync`, `deploy:family` and `firebase deploy` refuse a missing or mis-hashed audio file | cloud (tests), every release |
| G18 | Core floor: the computed size of core's launch, map, story and corrections parts is at most 8 MB of WebM, and `core/say-launch-0` at most 1 MB (`coverage.test.ts` reads `coverage.json`). Past it, the first lever is moving `first_visit` pieces into each land's lead part | cloud |
| G19 | Host plan: before any link is shared beyond the family, the host is on a plan whose transfer limit cannot switch the site off (Q16); release retention is 2 or less while on the free plan | Tyler, once |
| G20 | Cross-spec seams: `storyPieces.test.ts` and the `scopePool` test in `shell/session.test.ts` are green on the branch that holds the zones spec's ZP2 and ZP4, whichever of the two specs lands second | cloud |

## 10. Work packages

Sizes: **S** up to 1 day, **M** 2 to 4 days, **L** 1 to 2 weeks. **Where:** "cloud" means it can be written, built and
tested in this container (code, tests, manifests, loaders); "GPU machine" means it only runs for real on Tyler's
Windows machine (rendering); "devices" means Tyler's phones and tablets; Android and iOS builds need the Android SDK
and macOS. **Ownership:** within a wave no two packages own the same file. A later package takes a file over only after
its earlier owner has merged, and the "Takes over" column names every such handover. No package edits a file the
mixer owns until the mixer's ENGINE package has merged (§8.1), or a file a sibling spec owns except as the interim
owner §8.2 names.

Every package's acceptance includes **G1** (`npm run verify`) and **G2** (`npx knip`; `knip.json` needs no change,
because `scripts/**/*.{ts,mjs}` and every test file are already entries), with failures in files another workflow
is editing reported, not fixed. The **Accept** column lists what each package must show on top of that.

| WP | What | Owns | Takes over | Depends on | Size | Where | Wave | Accept |
|---|---|---|---|---|---|---|---|---|
| VP0 | M0: the legacy sprite can never play mismatched audio | `audio/sprite.ts`, `audio/sprite.test.ts` | | none | S | cloud | 0 (now, before Tyler's next render) | `npm test -- audio/sprite` with the `?v=` URL and the duration-mismatch cases |
| VP17 | Story moments in pieces: the contract and its player | `audio/packs/compose.ts` (+ test: line pieces only), `audio/packs/storyPieces.test.ts` | interim, only if the zones spec's ZP4 and ZP7 have not merged: `story/progress.ts` and `story/story.test.ts` (the piece split, §2.2), `story/StoryMoment.tsx` and a new `story/StoryMoment.test.tsx` (play pieces, show each speaker) | none | M | cloud | 1 | `storyPieces.test.ts` and `compose.test.ts` green; the printed piece count is linear (§2.8); G20 once ZP4 is in |
| VP1 | Where lines are heard; packs and parts | `audio/lines.ts`, `audio/packs/{assign,parts,schema,types,guarantees,itemLines}.ts` (+ tests), `audio/packs/heardWhere.test.tsx`, `scripts/narration/export-lines.mjs`, `scripts/narration/lines.json` | interim, only if ZP2 has not merged: `shell/session.ts` and `shell/session.test.ts` (`scopePool`, `servable`, `skip`, nothing else) | VP17 (the pieces) | L | cloud | 1 | `assign.test.ts` items 1 to 9, `parts.test.ts`, `heardWhere.test.tsx`, the session additions; `npm run narration:lines` rerun and committed |
| VP2 | Recipe, voices and credits, the Sound Voice picker | `scripts/narration/{recipe.json,emotion.json,takes.json,recipe.py,test_recipe.py,recipe-fixtures.json,pick_voices.py,voices.json,voice-credits.json}`, `audio/packs/recipe.ts` (+ test) | | none | M | cloud (code, both tests); GPU machine (running `pick_voices.py`) | 1 | `recipe.test.ts` and `python3 -m unittest discover -s scripts/narration -p "test_recipe.py"` agree on every golden case |
| VP5 | Pack facade, loader, player, budget, generations, readiness | `audio/packs/{index,loader,player,budget,generations,ready,legacy}.ts` (+ tests) | | VP1 (schema, day 1), VP0, VP7 | L | cloud | 1 to 2 | the §9 tests of these modules; `budget.test.ts` on the real line list under 75% (G3, G9's cloud half) |
| VP7 | Element pool and unlock; diagnostics; the device spike | `audio/packs/{elementPool,diagnostics}.ts` (+ tests), `docs/product/voice-playback-devices.md` (the spike's results) | | none | M | cloud; devices (iOS 15, 16, 17 Safari, Home Screen app, Capacitor app; silent switch on) | 1 | `elementPool.test.ts`; the spike page answers G12's three cases and the `audioSession` version |
| VP4 | Coverage, `coverage.json`, the per-pack test rule | `audio/packs/coverage.ts` (+ test), `scripts/narration/coverage.mjs`, `scripts/narration/coverage.json`, `scripts/narration/pending.json`, `scripts/narration/pending/*.txt`, `audio/lines.test.ts` | | VP1, VP2 (runs against the legacy sprite before VP3) | M | cloud | 2 | §7 tests 1 to 11; `node scripts/narration/coverage.mjs` exits 0 and prints the per-pack table (G5); G18 |
| VP3 | Pack builder | `scripts/narration/{render.py,render_parallel.py,build.mjs,packing.py,test_packing.py,encodings.json,PIPELINE.md}`, `public/audio/packs/**` (written by the build) | `.gitignore` (the audio lines; after the mixer's MUSIC merges); `.github/workflows/ci.yml` (one step that runs the Python tests; in sequence with the engineering-health plan's CI changes) | VP1, VP2, VP4 (`--write-pending`), VP15 (publish) | L | cloud (code; packing tested with synthetic WAVs and ffmpeg); GPU machine (rendering) | 2 | `python3 -m unittest discover -s scripts/narration -p "test_packing.py"` (bit-exact encodes, append-only parts, signatures); on Tyler's machine `--repack` gives packs that pass §7 (G5) and G6 |
| VP15 | Audio store and shipping guard | `scripts/narration/{store.mjs,store.test.ts,check-audio.mjs,check-audio.test.ts}` | | VP1 (schema) | M | cloud (code, tests); Tyler's machine (rclone) | 2 | both tests; a fetch on a second machine gives byte-identical files; G17's tests |
| VP14 | Size notebook (the standing "visualise every explanation" rule) | `notebooks/voicepacks.py` (marimo, reading `coverage.json` into a DuckDB table `voicepacks`; sliders for the bitrates, the part target and how many areas are built; one panel per column; Okabe-Ito colours) | | VP4 | S | cloud | 2 | `marimo export html notebooks/voicepacks.py` runs clean; every column of `voicepacks` has its own panel |
| VP6 | Wiring the app to the packs | (none new) | `audio/narration.ts` (+ `narration.test.ts`, `speech.test.ts`); the four one-liners in `shell/App.tsx` (+ `App.test.tsx`) in the quiet window agreed with ENGINE and ZP7; `scripts/check-bundle-budget.mjs` (its voicepack line) | VP5, VP7, the mixer's ENGINE merged | M | cloud | 3 | those tests; `audio/speakWithName.test.ts` green unchanged; G1's two named budgets (entry 3 KB, chunk 12 KB gzip) |
| VP8 | Web storage and the host | `audio/packs/store.ts` (+ test), `firebase.json`, `scripts/narration/check-host.mjs` | `scripts/narration/workbox.ts` (+ test) | VP5, VP15, ENGINE merged | M | cloud; a deploy for G16 | 3 | `store.test.ts`, `workbox.test.ts`; G16 after a deploy; release retention set (G19's second half) |
| VP9 | Android packaging and the size gates | `scripts/mobile/{size-check.mjs,size-check.test.ts,build-apk.mjs,tools.json}`, `android/settings.gradle`, `android/app/build.gradle`, `android/voices_*/**`, `docs/deployment/family-test.md` | `scripts/mobile/prune-native-audio.mjs` (+ new test) | VP3 (layout), ENGINE merged | S spike + M | cloud (scripts, tests on fixtures); a machine with the Android SDK (the spike, bundles); macOS (the iOS size) | 3 | both tests; G10 on a real bundle; G11 printed on macOS; the spike shows a universal APK playing a voice from an install-time asset pack |
| VP10 | The grown-ups' "Voices on this device" panel | `parent/VoicesPanel.tsx` (+ test), `audio/packs/prefs.ts` (+ test) | `parent/ParentArea.tsx` (one mount line) | VP8, ENGINE merged | S to M | cloud | 3 | both tests; the panel passes axe in VP12's e2e |
| VP16 | iOS codec spike | `scripts/narration/codec_spike.py`, `scripts/narration/codec-spike.md` (the listening sheet and result) | | VP3 | S | Tyler's machine (clips); macOS or the macOS CI runner (HE-AAC) | 3 | Tyler's answer to Q4 written in the sheet |
| VP12 | End-to-end | `e2e/voicepacks.spec.ts`, `e2e/fixtures/voicepacks/**` | `playwright.config.ts` (one `webkit-ipad` project, in its own commit; §8.2) | VP5, VP6, VP8, VP10 | M | cloud | 3 | G4 (every project, axe), and the e2e halves of G7 and G8 |
| VP18 | Scripts | | `package.json`: `narration:coverage`, `narration:fetch`, `narration:publish`, `narration:check`, `android:apk`; `mobile:sync` = build, `check-audio --require`, `cap sync`, prune, size check; `deploy:family` behind `check-audio --require` | VP4, VP9, VP15, ENGINE merged | S | cloud | 3 (last) | each script runs; `mobile:sync` and `deploy:family` refuse a missing file in a fixture checkout (G17) |
| VP11 | Sounds pack, the Sound Voice, slots | `scripts/narration/{sounds-review.json,review_sounds.py}`, `audio/packs/splitSlots.ts` (+ test) | `audio/lines.ts` and `audio/packs/itemLines.ts` (reading playlists and tokens; from VP1), `audio/packs/compose.ts` (tokens, pauses, the 3 s skip, the one-voice rule; from VP17), `scripts/narration/render.py` (the phoneme path; from VP3) | VP1, VP3, VP5, VP17; the reading engine's `reading/tokens.ts`, `reading/copy.ts` and respellings | M | cloud (code); GPU machine (render); Tyler (listening) | 4 | `splitSlots.test.ts`; §7 test 10; G15 |
| VP13 | Remove the legacy sprite | deletes `audio/sprite.ts` (+ test), `audio/packs/legacy.ts`, `public/audio/narration.json`, `public/audio/narration-mouth.json`, `--legacy`, coverage's legacy mode; deletes the `narration-sprite` cache | `package.json` (removes `howler`; from VP18) | VP3 to VP18 merged; Tyler's first pack render deployed; one release out | S | cloud, then Tyler's next render | 5 | G1 and G2 with `howler` gone; the e2e still green |

**Order.** Wave 0: VP0, now. Wave 1, in parallel: VP17, VP1 (after VP17's pieces), VP2, VP5 (against VP1's schema from
day 1), VP7. Wave 2: VP4, VP3, VP15, VP14. Wave 3, once the mixer's ENGINE has merged: VP6, VP8, VP9, VP10, VP16, then
VP12, then VP18. Wave 4: VP11 with the reading strand. Wave 5: VP13. Where a wave-1 package is the interim owner of a
sibling spec's file (§8.2), that sibling's package starts after it and rebases; if the sibling is already in flight,
voicepacks waits for it instead and only files a request.

**Done when** every package's Accept column and G1 and G2 hold, and the gates of §9 hold.

## 11. Risks, follow-ups and open questions

### Risks

| # | Risk | Handling |
|---|---|---|
| R1 | Story moments baked into one clip grow with (places)², and `allStoryBeats` walks 2ⁿ combinations | VP17 splits them into pieces and enumerates pieces directly; core grows by about 3 short clips per place. |
| R2 | Newton's per-item hints are 46.8% of all audio, so full build-out reaches about 2 GB of WebM | Packs make the total optional on the web; native size is gated (G10, G11); Q3, Q4. |
| R3 | As more math lands share facts, shared packs fragment | The guard in §2.8 (item 6). Past it, a `facts` pack holds Newton's fact hints by activity kind, not by land. |
| R4 | Capacitor reading Play install-time asset packs is not verified on a device | VP9 spike before G10 would trip. |
| R5 | WebKit per-element unlock silences late `play()` calls | The four-element pool (§4.4), G12, the `webkit-ipad` e2e project. |
| R6 | Audio files live outside git | The content-addressed store, `narration:fetch`, and shipping steps that refuse a hole (§3.5). |
| R7 | Cloud copy edits keep making rendered packs pending | One `--write-pending` run and a reviewed list; the test message says what to do. |
| R8 | Safari deletes a site's whole storage after 7 days of Safari use without a visit; Chrome evicts non-persistent origins under pressure | `persist()`; the Home Screen hint in the Voices panel; the native apps for families who want certainty. |
| R9 | Chatterbox may not make clean stop consonants | The listening gate; a grown-up's recording as the fallback (expansion plan risk 2). |
| R10 | Python and TypeScript could format a number differently and flag every clip stale | Fixed formatting and shared golden fixtures (§6.3). |
| R11 | Other workflows edit the same files | §8's ownership table; wave 3 waits for the mixer's ENGINE merge. |
| R12 | Fire tablets have no Play store | A universal APK built from the bundle holds every pack (Q13). |
| R13 | A praise line said by the device voice is cut short when the next item appears (900 ms beat in calm mode) | Pre-existing and unchanged; rarer with packs, because the praise sits in the part that already said the ask. If Tyler wants it fixed, the beat hold could fall back to an estimate (characters × 75 ms ÷ `NARRATION_RATE`, the rule `speakWithName.ts` uses); that is a change to `ActivityPlayer.tsx`, the mixer's file, so it is a request to that owner, not part of this spec. |
| R14 | Firebase's free plan allows 10 GB of transfer a month and switches every site of the project off until the next month when it is passed; storage counts every retained release | Enough for the family test (about 2 GB a month); release retention 2; Q16 and gate G19 before any public link. |
| R15 | Per-part sizes drift as content grows | `budget.test.ts` and test 9 fail on computed values; `--compact` and the part target are the levers. |
| R16 | Sibling specs (zones, rewards, math, science, reading) edit the same files and were written against revision 1 | §8.2 and Appendix B: one owner per file, interim ownership only for behaviour-free changes, the contract tests (`storyPieces.test.ts`, the `scopePool` test) kept green by whoever lands second (G20). |
| R17 | Core grows with every sibling spec's map, moment and journal lines | The core floor gate (G18); shell screens load on first open; dens go in land packs (§2.2). |

### Follow-ups

- **FU1: route narration into the mixer's voice bus**, so the in-app volume works on iOS too. On WebKit only where
  `navigator.audioSession` exists and is set to `"playback"` (iOS Safari 16.4 and later); on Chromium and Firefox,
  which have no silent-switch rule, whenever the mixer's context runs. The mixer's facade already exports
  `soundVoiceOut()` (the context and the voice bus the child's name clip plays through), which is the input this
  needs; it also needs a spare unrouted element for the moments the context is not running, and the VP7 spike's
  results. The mixer spec lists the same idea in its §7.

### Open questions for Tyler (each has a default; the default ships if nobody decides)

| # | Question | Default |
|---|---|---|
| Q1 | Map lines (land pages, signposts, guide hellos, arrivals) in core, or in each land's pack? | Core, so the first hello in a land is never the device voice. |
| Q2 | A line said in two lands: one shared pack, or a copy in each land's pack? | One shared pack. Copies would add about 16 MB today. |
| Q3 | Phone and tablet apps: every pack inside the app? | Yes. Android moves land packs into install-time asset packs when the base module nears 400 MB; iOS keeps everything inside until 3.2 GB, then uses Apple-hosted Background Assets on iOS 26 and later. Downloads would only ever come from Google Play or Apple, never from a server of ours. |
| Q4 | Second encoding (iOS and Safari): MP3 48 kbps, AAC-LC 40 kbps or HE-AAC 32 kbps? | Decide after the VP16 listening spike; HE-AAC 32 kbps if you hear no difference that matters, then AAC-LC 40 kbps, else MP3. |
| Q5 | Opus at 32 kbps, or 24 kbps (a quarter smaller)? | 32 kbps, until a listening test. |
| Q6 | Who says the reading sounds: a clear human Sound Voice, or Echo in his cartoon voice? | The Sound Voice says the sounds; the guides ask the questions around them. |
| Q7 | The Sound Voice: which reader? | The clearest of 5 candidates you listen to; female range (165-255 Hz) unless you pick otherwise. |
| Q8 | Desktop installed app: download every land's voices in the background? | Yes on an installed desktop app with no touch screen; no on phone and tablet browsers (a grown-up can switch it on). |
| Q9 | Download the next lands' voices on mobile data, or when the connection type is unknown on a touch device? | No. Only each neighbour's lead part, and only on a connection known not to be metered. |
| Q10 | How long a line waits for its voice before the device voice speaks? | Questions 3 s, praise 0 s, hints and the rest 1.5 s; reading sounds never use the device voice (skipped after 3 s). |
| Q11 | Replace Howler for narration with a small player of our own? | Yes (§4.4); Howler goes with the legacy sprite (VP13). |
| Q12 | Keep the single sprite for one release after packs ship? | Yes on the web, for devices that still have it cached; never in the native apps. |
| Q13 | Fire tablets: Amazon Appstore, or sideloading for the family only? | A sideloaded universal APK that holds every pack; Google Play for the store release. |
| Q14 | Who says a story moment's "needs you next" hand-off? | The next place's own guide, calling the child in its own voice ("Click, clack! Come help me at Shell Beach!"): one clip per place, not one per pair, and Newton stays in his own land (Tyler, 2026-11-03). Revision 2's default was Newton; either is linear. |
| Q15 | Where does the audio store live? | Your Google Drive through rclone (`gdrive:Wonderlings/voicepacks/`), mirrored at `E:/tools/voicepacks-store/`. |
| Q16 | Firebase plan for a public launch? | Spark for the family test; Blaze (or another static host) before any link is shared beyond the family, because passing the free plan's monthly transfer switches the whole site off. |
| Q17 | Where to suggest "Add to Home Screen" on iOS? | In the grown-ups' Voices panel only, never in the child's screens. |
| Q18 | Part size? | 2,000 characters of text, about 0.9 MB of WebM. |
| Q19 | A den's lines: in the land's pack, or in core? | The land's pack (`say-den`, fetched when the land's page opens): at full build-out they would make core several times bigger. |
| Q20 | The zones spec's `first_visit` moment: core, or the land's lead part? | Core, like every moment, while the core floor stays under 8 MB (G18); the land's lead part if it would not. |
| Q21 | If voice actors are commissioned for the Jungle cast and the narrator (`stores-and-compliance.md` D8)? | Their recordings enter the same chain as a grown-up's recorded fallback: engine `recorded` in the recipe, the take as its file hash, same loudness and listening gates; the packs do not change. |

## 12. Sources

- Google, Android App Bundle FAQ (a 500 MB compressed base module; a 4 GB cumulative download per device): https://developer.android.com/guide/app-bundle/faq
- Google, Android App Bundle overview (asset packs and the 4 GB limit): https://developer.android.com/guide/app-bundle
- Google, Play Asset Delivery (install-time packs are split APKs; twice their size in free space): https://developer.android.com/guide/playcore/asset-delivery
- Google, integrate asset delivery (run as an app bundle, not a standalone APK; `AssetManager`; `REQUIRES_USER_CONFIRMATION` when sideloaded): https://developer.android.com/guide/app-bundle/asset-delivery/build-native-java
- Google Play help, size limits (1.5 GB per asset pack; read through search results only): https://support.google.com/googleplay/android-developer/answer/9859372
- Apple, maximum build file sizes (4 GB uncompressed): https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes
- Apple, WWDC25 session 325 and an Apple DTS forum answer (On-Demand Resources are legacy; Background Assets replace them): https://developer.apple.com/videos/play/wwdc2025/325 and https://developer.apple.com/forums/thread/807744
- iOS mobile-data download prompt above 200 MB (a user setting since iOS 13): https://www.macrumors.com/how-to/download-large-apps-over-cellular-iphone-ipad/
- WebKit, Safari 17 storage (quotas, eviction, persistent origins): https://webkit.org/?p=14403
- web.dev, Storage for the web (the 7-day rule covers IndexedDB, the service-worker registration and Cache Storage; Home Screen apps are exempt): https://web.dev/articles/storage-for-the-web
- web.dev, persistent storage: https://web.dev/articles/persistent-storage
- WebKit bug 237322 (Web Audio muted by the ringer switch): https://bugs.webkit.org/show_bug.cgi?id=237322
- WebKit bug 245428 (WebM Opus from a blob URL fails on Safari 16): https://bugs.webkit.org/show_bug.cgi?id=245428
- Firebase pricing: https://firebase.google.com/pricing, and Firebase Hosting usage, quotas and pricing (10 GB stored, counting retained releases; 10 GB a month of transfer; sites switched off until the next month when the free transfer is passed; read through search results only): https://firebase.google.com/docs/hosting/usage-quotas-pricing
- caniuse, `navigator.audioSession` (iOS Safari 16.4 and later): https://caniuse.com/mdn-api_navigator_audiosession
- Local: `node_modules/howler/src/howler.core.js` (the unlock pool, line 327; `_obtainHtml5Audio`, line 422; a sound setting `src` on a pooled element, line 2257); `node_modules/@capacitor/ios/Capacitor/Capacitor/CAPBridgeViewController.swift` line 125; `node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/Bridge.java` line 592 (`setMediaPlaybackRequiresUserGesture(false)`); `node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/AndroidProtocolHandler.java` line 26; `audio/sound.ts` (the mixer's facade as it is being written: `holdVoice`, `releaseAllVoice`, `beforeSpeech`, `GESTURES`).
- Sibling specs: `docs/plans/specs/zones-and-paths.md` (§3.7, §3.13, §6.3, work packages ZP2, ZP4, ZP7, ZP14, ZP15), `docs/plans/specs/reward-engine.md` (§6, RW-12, RW-14), `docs/plans/specs/math-engine-upgrade.md` (§6, ME-20), `docs/plans/specs/science-engine.md` (SC-13), `docs/plans/specs/reading-engine.md` (§3.4.5, §3.12), `docs/plans/longevity/stores-and-compliance.md` (G7, D8), `docs/plans/longevity/engineering-health.md`.
- Measurements in §1, §2.5, §2.6, §4.3 and §5.5: a scratch run of the §2 rules against `scripts/narration/lines.json`, `public/audio/narration.json` and the app's line functions on 2026-11-29 (re-run for revision 3 with the same results, plus the per-land map groups of §2.5 from `worldLines()`); the ffmpeg determinism check in §6.3, run in the cloud container with ffmpeg 6.1.1.

## Appendix A. The critique of revision 1, item by item

| # | Critique | Answer in revision 2 |
|---|---|---|
| 1 | Hash buckets scatter an item over 5 to 12 parts; the memory budget, the 16-part cap and "one small download" fail; a growing group re-shuffles | §2.5: parts by item in serve order, a common group for lines said by 4 or more items, a lead part of about 1 MB, append-only parts, no `mod k`. §4.1: pin only the current and next item plus a land's common parts and core's corrections; prefetch the next item when `submit` resolves. Re-measured: 2.2 to 2.6 parts and about 2.3 MB per item; 10.8 MB worst case in memory. The 16-part cap is dropped: the byte budget binds first. |
| 2 | The numbers were stale | §1, §2.6, §5.5: re-measured on HEAD `071e612`, labelled as snapshots; `coverage.json` (VP4) becomes their source, and every gate reads computed values. G10 moves to Play's real 500 MB limit. |
| 3 | Story moments are shown on the Jungle map, not in their land | §2.2: every beat is `story` (core), on disk from first launch, also once the zones spec shows moments on land pages. The view test (`heardWhere.test.tsx`) records what each view says. Lands come from the session pools (`scopePool`, exported from `shell/session.ts` by ZP2 or by VP1 as interim owner). **Partial disagreement:** beats go in core's own `story` group, not its `map` group, so they sit on disk with core but use memory only when a beat is due; the `map` group is pinned on every map view and should stay small. VP17's split keeps core linear. |
| 4 | WebKit unlocks each media element separately | §4.4: a fixed pool of four elements, unlocked in the first gesture, loaded by setting `src`. VP7 spike, G12, the `webkit-ipad` e2e project. |
| 5 | Routing into Web Audio obeys the silent switch on iOS 15 and 16 | §4.4: no routing in this release, anywhere. **Partial disagreement** with "route where `navigator.audioSession` is set": that needs a device spike first (and, revision 3 found, can use the mixer's existing `soundVoiceOut()`), so it is follow-up FU1 with exactly that condition. No regression: narration is unrouted today. (Revision 3: the API exists from iOS Safari 16.4, not 17; the decision does not change, since iOS 15 and 16.0 to 16.3 lack it.) |
| 6 | The mixer spec exists and conflicts | §8 rewritten against it, and in revision 3 against its facade as built (`holdVoice(expectedMs, { deviceVoice })`, `releaseAllVoice`, `beforeSpeech`, its gesture list): narration stays outside the graph, one `holdVoice` seam taken at playback, `speechEvents.ts` dropped, one combined memory budget, every shared file with one owner and a named handover after ENGINE merges (§8.1). |
| 7a | The legacy sprite is cached at a fixed URL against a precached manifest | §3.6 M0 (VP0, wave 0): a `?v=` content hash of the manifest in the audio URL plus a duration check, in `audio/sprite.ts` only, before any render. |
| 7b | A missing file answers 200 with HTML and is cached forever | §5.1: the page checks type, size and SHA-256 before every write; `firebase.json` rewrites only extension-less paths, marks hashed files immutable and `index.json` `no-cache`; `check-host.mjs`. VP8 owns `firebase.json`. |
| 7c | Offline regression at M3 | §3.6 M2, §5.1: the legacy sprite is a generation used per line, only when already cached and only when its manifest and audio match. |
| 7d | M3 doubles deploys and native copies | §3.6 M3: the prune script deletes the legacy sprite from both native copies; the web carries both for one release (about 1.3 GB a release, with release retention set to 2 so retained releases fit the 10 GB); the free plan's transfer limit is monthly and switches the site off when passed (§5.1, R14, Q16, G19). Revision 2 used the older 360 MB a day figure. |
| 8 | The audio files exist only on Tyler's PC | §3.5: a content-addressed store, `narration:fetch` and `narration:publish`, nothing deleted, shipping refuses a hole. **Partial disagreement:** `npm run build` warns on a missing file instead of failing, because it is also CI's and the cloud's `npm run verify`, where the binaries are absent by design; `mobile:sync`, `deploy:family` and Firebase's `predeploy` fail instead, and the build fails on a present file with a wrong hash. |
| 9 | Reading lands and offline | §2.7, §4.6: the sounds base part with core on every platform; sounds parts pinned in reading play; a 3 s skip with `session.skip()`; the reading engine's `tokenKey` and four classes; the size re-estimated at 10 to 24 MB of WebM; one fallback rule per class; the gate (`servable`, `skip`) requested from the zones spec's ZP2, which owns `shell/session.ts`, with VP1 as interim owner if it comes first, and `itemVoiceReady` owned by VP5. **Partial disagreement:** not the whole sounds pack with core: 10 to 24 MB on the first launch of a child who may never open a reading land would break the small-first-download promise. The 0.7 MB base part (every phoneme, every letter name, letter set 1) gives every reading land something to say offline from day one; the letter-set parts follow on entry and in the background. |
| 10 | Android facts | §5.2: 500 MB base, 4 GB per device, 1.5 GB per asset pack, twice the free space; G10 at 400 MB; bundles and `bundletool --mode=universal` for every hand-installed build; `family-test.md` updated by VP9; one install-time asset pack per land; never on-demand. |
| 11 | iOS size | §5.3: the AAC spike now (VP16); core, sounds and the Jungle always inside; Background Assets for iOS 26 and later past the gate; G11; no On-Demand Resources. |
| 12 | Timing while a part is loading | §4.5: the old contract (a duration only when the clip can play now); praise waits 0 ms; the next item's parts load during the beat; `ActivityPlayer.tsx` and `useActivityMachine.ts` are not changed by voicepacks (R13 records the pre-existing cut-off). |
| 13a | The sweep deletes before replacements are cached | §5.1: the two-step sweep and the previous index as a generation. |
| 13b | Service-worker interception misses the first visit and hides a full disk | §5.1: the page checks and writes Cache Storage itself after `storage.estimate()`; the service worker has no route for these files. |
| 13c | iOS Safari reports no connection type | §4.1: a touch device with no reported type skips P3 and P4. |
| 13d | R8 was incomplete | §5.1 and R8: what the 7-day rule deletes, the Home Screen exemption, Chrome's eviction, the roughly 1 GB quota of Safari 16 and earlier. **Partial disagreement:** `persist()` is asked automatically everywhere except Firefox, which prompts; there only the grown-ups' panel asks. |
| 13e | Safari 15 and 16 claim WebM Opus and fail | §4.4: switch encodings on a decode or media error, remembered per device; an e2e test. |
| 14 | Recipe and skip-encode | §6.3: the local signature from WAV content hashes; the recipe gains the utterances, the `spoken_form` version, tempo, stretch, the loudness chain version, the respelling and the take (`takes.json`); bitexact encodes, checked here; ffmpeg pinned. |
| 15 | `pending.json` allowed unlimited holes | §6.5: an id list per pending pack; anything off the list fails. |
| 16 | Packages not disjoint; jobs without owners | §10: disjoint within each wave, every handover named, every orphan job given an owner (`firebase.json` VP8, `family-test.md` VP9, the session gate ZP2 or VP1 as interim owner, `speech.test.ts` VP6, `package.json` VP18); revision 3 adds §8.2, which gives up every file a sibling spec owns (`shell/session.ts`, `story/progress.ts`, `story/StoryMoment.tsx`) and sequences the shared ones (`.gitignore`, `playwright.config.ts`, `ci.yml`), and an Accept column per package; `speakWithName.test.ts` needs no change because `narration.ts` keeps its exported functions; VP3 no longer writes VP4's file; the device-voice timing change is not made (§4.5). |
| 17 | Windows render steps | §6.1: `--repack` goes straight to `render.py`; the tools `--clear` needs, by name, with `PHONEMIZER_ESPEAK_LIBRARY`; the repository's `voice-credits.json` is canonical; `review_sounds.py` plays through `ffplay`; torchaudio 2.7.1. G6 compares the tracked JSON, which names every binary by hash. |
| Low | `packOf([])`; charted places; the silent warm-up; punctuation pieces; pin corrections; `words.json`; phoneme loudness; privacy wording; `pointer: fine` | §2.3 throws; §2.2 looks places up in every land and throws on an unknown one; §4.1 prefetches the prologue's first place instead of warm-up voices; §2.7 drops pieces with no letter; §4.3 pins `core/help-anywhere-0` in play; §2.7 puts word timings in the land packs; §2.7 matches momentary loudness; §5.4 says what a log can show and requires logs off; §5.1 uses `maxTouchPoints`. |

## Appendix B. Requests from the sibling specs

Each row is a request a sibling spec makes of voicepacks (or voicepacks of it), and where it lands. Specs are cited by
section title as well as number, because several are still being edited.

| From | Request | Answer |
|---|---|---|
| zones `zones-and-paths.md` §3.13, ZP14 | one source call to `worldNarration()` in `audio/lines.ts` | VP1 lands it (§8.2). |
| zones §6.3 | map, launch and journal lines go to core | Agreed (`map:*`, `launch`, `shell`). Journal lines are `shell`, so they load when the journal opens, outside the core floor. |
| zones §6.3 | `first_visit` and `note_delivered` tagged `land:<land>@story`, in the land pack | Changed: they are `story`, in core (§2.2, Q20). |
| zones §6.3 | errand intros tagged `land:<receiver land>@<skill>` | Agreed: a normal play line of the receiving land. |
| zones §3.7, ZP4 | `allStoryBeats` enumerates (place, next-friend candidate) pairs | Changed: pieces, never pairs (§2.2 piece contract, `storyPieces.test.ts`, Q14). |
| zones ZP2 | owns `shell/session.ts` | Agreed; voicepacks asks for `scopePool`, `servable` and `skip()` (§4.6, §8.2). |
| zones ZP7 | VP6's shell one-liners move into `useWorldNav.go` | Agreed: four calls, unchanged when moved (§8.1). |
| zones §3.14 | the recommender prefetches the top next-door land's pack when idle | Narrowed: the loader prefetches that land's lead part only (P4 in §4.1); a whole land is P3, on unmetered connections only. |
| rewards `reward-engine.md` §6.1 (line inventory), RW-14 | a `den:<land>` heard tag mapped to the land pack | Done in §2.3 (Q19). |
| rewards §6.2 | composed lines with an enumerated id per piece | Done: §2.9 (pieces are lines). |
| rewards §6.4 | a new land's reward lines are pending with that land | Done: `pending/<pack>.txt` (§6.5). |
| math `math-engine-upgrade.md` §6.1, §6.2, ME-20 | `num` and `op` token classes in each guide's voice; the "slot rule" it cites as voicepacks §6.1 | Done: §2.9 (token lines, the slot rule, the one-voice rule, `say-tok-<speaker>` groups). |
| math §6.2, ME-20 | new `emotion.json` kinds `consequence` and `demo` | VP2 lands them. |
| math §6.3 | numbers may fall back to the device voice | Agreed, as whole runs only (§2.9). |
| science `science-engine.md` SC-13 | one source call; new `emotion.json` kinds; lines in the `grove`, `canyon` and `wetlands` packs | VP1 and VP2 land them; the packs follow from `heard`. |
| reading `reading-engine.md` §3.4.5 | `{class:key}` slots in copy; `packReady("sounds")` | Slots kept in copy and split by `splitSlots.ts` (§2.7); the gate is the finer `itemVoiceReady`, with `packReady` exported too. |
| reading §3.5.1 | story beats said by the guide go in the land pack | Changed: beats are core wherever shown (§2.2). |
| reading §3.12 | "the reading sounds are about 5 MB in all" | Superseded: about 10 to 24 MB of WebM (§2.7). |
| mixer `audio-music-sfx.md` §2.1, §2.3 | narration stays in Howler outside the graph and ducks on request | Changed: the voicepack player replaces Howler, still outside the graph, and holds the duck at playback (§8). |
| stores `docs/plans/longevity/stores-and-compliance.md` G7 | security headers and `immutable` hashed assets in `firebase.json`; Cloud Logging for Hosting off | VP8 may land them with its own edit; logging off is already required (§5.4). |
| stores D8 | paid actors for the Jungle cast and the narrator | No change to packs (Q21). |

