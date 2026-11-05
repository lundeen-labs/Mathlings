# Audio & Narration Module

This folder provides child-friendly speech narration and dynamic audio synthesis for K-2 accessibility (pre-readers).

## Design & Architecture
- **No static file requirements**: Since raw audio files are not shipped in this version, it uses the browser's built-in **Web Speech API (`SpeechSynthesis`)** to read prompts out loud in a warm, friendly voice.
- **Web Audio API Synth**: Synthesizes success and retry chime sound effects dynamically using oscillator nodes. No external assets required.
- **Howler.js compatibility**: Ready to extend with Howler audio sprites.

## How long a line takes to hear
- `narration.ts` `spokenDurationMs(text, speaker)`: the clip's length when the sprite has one; else, when an
  on-device English voice will speak it (`deviceVoiceSpeaks`), the estimate `estimatedSpeechMs` (words x
  `DEVICE_VOICE_MS_PER_WORD` / `NARRATION_RATE`) plus `SPRITE_WAIT_MS` (1.2 s) while the sprite is still loading,
  since `speakText` waits that long before the fallback; else null, and the caller keeps its reading time or
  its normal beat (fix-verify, 2026-11-05: praise was cut by the next item during the first download, and a
  device with no voice held every pending line's celebration 5 to 11 s in silence). The praise beat, the
  prompt highlight, the ask before Newton speaks and the bubbles all read it.

## Rendered narration and the pending ledger
- `lines.ts` (`allNarrationLines`) lists every line the app can say; each line's id hashes its speaker and text
  (`lineId.ts`). Lines with a clip in `public/audio/narration.json` play from the Howler sprite (`sprite.ts`); the rest
  play in an on-device voice (`narration.ts` `speakText`). An item's ask and praise are listed at each tier its kind
  can be played at (`core/kind.ts` `tiersFor`), its pad hints only when one of them is abstract; the praise also once
  for each strategy its kind can name (`content/kinds.ts` `PRODUCIBLE_STRATEGIES`, Wave 1b F4: Count On From the
  Bigger's starts), since the praise may name how the answer was reached. Lines that belong to
  no item come from hook modules owned by their packages, so no package edits `lines.ts`:
  - `worldmap/mapLines.ts` `mapLines` (kind `map`): Newton's offer for each place he can suggest, and each
    station's tap line, in Newton's voice.
  - `shell/sessionLines.ts` `sessionLines` (kind `session`): Newton's offer of an easier place during a session,
    one line per place it can name; and `shell/chunkLine.ts` `CHUNK_FAILED_LINE` (kind `session`), what Newton
    says when a lazy screen did not load (`shell/ChunkBoundary.tsx`).
  - `shell/sessionLines.ts` `hostedAskLines(items)` (kind `hosted`): a warm-up's ask where it is drawn on another
    place's board and names that board ("Put 6 bananas in the crate!"), at each tier its kind is played at, in the
    item's own guide's voice. Its own ask stays listed with the item; the hosted copy is new copy, so it is kept
    out of the frozen legacy-copy check.
  - `audio/numerals.ts` `numeralLines` (kind `numeral`, Wave 1b F5): "One." to "Ten." in the voice of every guide
    who hosts a `NumberChoice` kind (Firefly Count's Beaker; Hop Off the Log's and Nest Story's Zen; Pond
    Reflection's Rhythm, read from `regionByType` until those kinds have items). `speakNumeral(n, speaker)` says
    one through `speakText` when a tile is picked by pointer, silent when sound is off (the feature switch or the
    mute, which sets the master volume to 0) and for any other number; nothing waits on it.
- New copy cannot be rendered outside Tyler's machine, so `npm run narration:lines` lists every unrendered line in
  `scripts/narration/pending.json`. `lines.test.ts` checks that the ledger is complete and not stale, that the sprite
  holds no orphan clips, and that the 597 legacy items' copy and speakers are unchanged. Procedure:
  `scripts/narration/PIPELINE.md`.

## Interface
- `speakPrompt(activity: Activity): void`
- `playSuccessChime(): void`
- `playRetryChime(): void`
- `stopSpeaking(): void`
