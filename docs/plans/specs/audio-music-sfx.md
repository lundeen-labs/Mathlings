# Music and sound effects for every land: design spec

Status: design, 2026-11-29. Not built yet. Three builders (ENGINE, MUSIC, SFX) build it at the same time
from this document; section 5 gives each one its files and section 6 the exact interfaces between them.

Tyler's request: *"Also add music and sound effects to every land."*

**Nobody who wrote or will build this can hear audio.** Every choice here is checked by measurement
(loudness, true peak, clipping, loop-seam continuity, spectrograms, silence gaps, consonance by
construction). Measurement cannot tell whether a loop is pleasant, whether a sting is cute or whether a
try-again sound feels kind. **Tyler must listen** before this ships; section 4.4 is his listening list.

---

## 0. Decisions in one page

| Question | Decision | Why |
|---|---|---|
| What plays on the World map | The World theme: a slow music-box tune over strings, plus a faint continent breeze. | The World needs its own home sound; every land keeps its own. |
| What plays on a land page | The land's theme: bed (harmony) + motif (its tune) + ambience (its nature sounds). The motif "breathes": 2 loops on, 1 off. | Breathing makes a 20-32 s loop feel less repetitive at zero byte cost. |
| What plays in an activity | Math and science lands: the land's bed + the area's own motif + ambience, 6 dB quieter than the land page. Reading lands: ambience only. | Slow instrumental music helps or does not hurt young children's simple tasks; phoneme work needs clean speech (section 1.5). |
| Calm mode | Sparser and quieter: no motif anywhere, bed and ambience 6 dB down; in activities ambience only; fewer, softer effects. | Calm is for children who get overloaded. |
| Areas inside a land | One shared bed per land; each area has its own short motif loop (same key, tempo and harmony; its own instrument and register). The bed never stops when moving between the land page and its areas. | Zones stay inside their zone; the switch is seamless because the bed is the same buffer. |
| Land to land | A "dip" crossfade (old fades fast, new enters 0.5 s later) under a travel whoosh. | Two keys never sound loud together. |
| Ducking under narration | Music -12 dB (plus a -3 dB pocket at 2 kHz), ambience -10 dB (-14 dB in reading activities), effects -4 dB; attack 40 ms time constant, hold 300 ms, release 250 ms time constant. Starts when the line is *requested*. | Keeps speech at least 15 LU above everything else at every setting (children need 3-10 dB better signal-to-noise than adults). |
| Guides' sound words | A short sting (at most 4 notes, at most 0.7 s) built from the word's syllables and punctuation, pitched by the animal's size, in its land's instrument. | One rule makes 67 stings that are consistent with the cartoon voices. |
| Effects | 11 events, one themed version per land. All synthesized at runtime with Web Audio except the two long musical cues (celebration, reward), which MUSIC pre-renders per land. Never a buzzer. | Synthesis is 0 bytes, instant (no decode wait on pickup and snap) and can follow the count. Cues need real instruments. |
| Music files | Composed from a per-land music sheet, rendered by FluidSynth with FluidR3_GM (MIT), cut from the middle of a 3-loop render so the seam is mathematically continuous, ambience synthesized cyclic with numpy. Opus/WebM for web and Android, AAC/M4A for iOS. | Measured in this container: chorus off + loop length a multiple of 64 samples gives a bit-exact cycle (section 3.2). |
| Loudness | Land mix (bed + motif) -24 LUFS integrated, ambience -30 LUFS, true peak -3 dBTP; cues -22 LUFS short-term max; narration is -18 LUFS. | Leaves narration 6 LU above full-level music before ducking and 15+ LU above it during speech. |
| Bytes | Opus about 9 MB total (budget 10.5 MB), AAC about 14 MB (budget 16.5 MB). | About a tenth of the narration sprite. |
| Memory | Decode at 24 kHz (32 kHz on devices reporting 4 GB or more): at most 24 MB of decoded audio resident, 48 MB for 2 s during a land change. | Low-end tablets also hold the 87-124 MB narration blob. |
| Caching | Web: precache only the manifest; each music file is cached on first use (CacheFirst, content-hashed names). Native: everything bundled, one encoding per platform. | Precaching would make every install download music for lands the child has not visited. |
| Settings | New: Music and nature sounds (on/off + level), Sound effects (on/off + level), behind the grown-ups' gate. The existing Sound switch stays the master and still mutes everything, narration included. | A grown-up can turn music and effects off separately from narration. |
| iOS | Unlock on the first tap; set `navigator.audioSession.type = "playback"` where it exists; pause everything when the app is hidden. | Without the session type, Web Audio obeys the silent switch while narration does not, so music would flicker in and out with every spoken line. |

---

## 1. The listening experience

### 1.1 What plays where

"Bed", "motif" and "ambience" are the three looping layers of a land (section 1.2). Levels are relative
to the land page at the grown-up's music level; the master volume applies on top of everything.

| Screen (`shell/App.tsx` view) | Normal | Calm mode |
|---|---|---|
| World map (`world`) | World bed + World motif (1 loop on, 1 off) + World ambience | World bed and ambience, -6 dB, no motif |
| Jungle journey map (`home`) and every land page (`land`) | Land bed + land motif (2 on, 1 off) + land ambience | Land bed and ambience, -6 dB, no motif |
| Activity in a math or science land (`activity`) | Land bed + the area's motif (1 on, 1 off) + ambience, all -6 dB ("activity trim") | Ambience only, -8 dB |
| Activity in a reading land (Word Waterfall, Alphabet Orchard, Storybook Town) | Ambience only, -6 dB. The area motif plays once, on arrival, then stops. | Ambience only, -10 dB |
| Placement warm-up (`placement`), Free play (`sandbox`) | As a Jungle activity | As a Jungle activity |
| Story moment, Journal (`journal`), My Jungle (`collection`) | The current scene continues, -3 dB | Same |
| Grown-ups: gate, hub, settings (`parent`, `settings`) | "Quiet": music and ambience fade out over 2 s; tap sounds stay. Changing a level in Settings plays a 3 s preview (the current land's bed, or the correct-answer sound) at the new level. | Same |
| Name screen (`name`, `name-edit`) | "Silent": no music, ambience or effects. The microphone may be recording the child's name. | Same |
| App hidden, phone locked, app in background | Everything paused: the AudioContext is suspended and narration stopped. | Same |
| No input for 3 minutes | Bed and motif fade out over 4 s; ambience stays. At 8 minutes ambience fades too and the AudioContext is suspended (battery). Any tap brings it all back over 2 s. | Same |
| Before the first tap of a session | Nothing. Music starts on the first tap anywhere, fading in over 2 s. | Same |

### 1.2 Each land's musical identity (the shared contract table)

Every land's sheet turns its written `sound` line (`story/lands.ts`) into instruments. The columns
**tonic MIDI, scale, meter, bpm, loop bars, area bars, motif head, activity profile** are a contract: MUSIC's
sheets must match them and SFX's palettes read the same numbers (an agreement test checks both, section 4.1).
`tonicMidi` is the tonic in octave 4 (C4 = 60). Scales are semitones above the tonic. GM program numbers are
0-based (FluidSynth numbering). Motif heads are semitones above the tonic.

Scales used: major pentatonic `[0,2,4,7,9]`; major `[0,2,4,5,7,9,11]`; Lydian `[0,2,4,6,7,9,11]`;
Dorian `[0,2,3,5,7,9,10]`; Mixolydian `[0,2,4,5,7,9,10]`.

| Land | Its sound line | Key, tonicMidi, scale | Meter, bpm | Loop bars (s) | Area bars (s) | Bed (GM) | Motif lead (GM) | Motif head | Ambience | Profile |
|---|---|---|---|---|---|---|---|---|---|---|
| world | (the whole continent) | C major, 60, major | 4/4, 75 | 8 (25.6) | none | Slow strings 49, warm pad 89, acoustic bass 32 | Music box 10, celesta 8 an octave up | 0,4,7,9,7 | Faint breeze, far sea, rare far bird | music |
| jungle | Birdsong, a soft marimba, frogs at the pond. | F major pentatonic, 65, major pentatonic | 4/4, 80 | 8 (24) | 4 (12) | Warm pad 89, acoustic bass 32, soft shaker (drum 70, varied) | Marimba 12 | 7,9,12,9,7 | Birdsong chirps, frogs at the pond, leaf rustle | music |
| reef | Soft bubbles, muffled waves, a glass harp. | D Lydian, 62, Lydian (the #4 only in pad voicings) | 6/8, 75 per dotted quarter | 16 (25.6) | 8 (12.8) | Bowed glass 92, harp 46 rolling, fretless bass 35; bed low-passed at 3 kHz ("muffled") | Vibraphone 11 | 0,2,4,7 | Rising bubbles, muffled waves under 400 Hz | music |
| sky | Wind chimes, gentle strings, a far-away bird call. | G major, 67, major | 3/4, 80 | 12 (27) | 4 (9) | Slow strings 49, harp 46 | Flute 73, answered by glockenspiel 9 | 7,12,14,16 | Soft high wind, wind chimes in G pentatonic, far bird call | music |
| desert | A soft wind, a gentle flute, the hush of sand. | A Dorian, 69, Dorian | 4/4, 64 | 8 (30) | 4 (15) | Warm pad 89, nylon guitar 24 slow arpeggio, low conga (drum 64) on some bar starts | Pan flute 75 | 0,3,5,7 | Soft wind 150-600 Hz, sand hush above 5 kHz | music |
| mountains | Wind, far-off bells, a soft choir. | E-flat major, 63, major | 4/4, 60 | 8 (32) | 4 (16) | Choir aahs 52, slow strings 49, cello 42 | French horn 60 (soft), tubular bells 14 far away | 0,2,4,7,9 | Mountain wind gusts, high soft whistle | music |
| savanna | Cicadas, a soft drum, a far-away rumble of hooves. | B-flat major pentatonic, 70, major pentatonic | 4/4, 96 | 8 (20) | 4 (10) | Warm pad 89, low marimba 12 ostinato, soft congas (drums 62-64) syncopated | Kalimba 108 | 0,2,4,7,4 | Cicadas (pulsed 4-7 kHz, sparse), far hoof rumble under 150 Hz, grass wind | music |
| polar | Creaking ice, soft synth pads, a far-away whale song. | B major, 71, Lydian (pads), melody major | 4/4, 60 | 8 (32) | 4 (16) | Halo pad 94, new-age pad 88, soft bass 32 | Celesta 8, crystal 98 sparkle | 7,4,7,12 | Sparse ice creaks 80-200 Hz, rare far whale glides, snow hush | music |
| space | Calm pads and a music box. | F-sharp major pentatonic, 66, major pentatonic | 3/4, 60 | 8 (24) | 4 (12) | Halo pad 94, choir pad 91, soft bass 32 | Music box 10 | 4,7,9,7,4 | Soft low drone, rare high twinkles above 4 kHz | music |
| waterfall | Rushing water, echoing calls, a soft wooden flute. | E major, 64, major | 6/8, 60 per dotted quarter | 16 (32) | 8 (16) | Nylon guitar 24 rolling, slow strings 49, soft bass 32 | Pan flute 75 with a 3/8-note echo (2 repeats, -6 dB each) | 0,4,7,4 | Rushing water shaped below 700 Hz plus spray above 6 kHz, drips, far echoing bird | quiet |
| orchard | Buzzing bees, wooden cart wheels, a bright ukulele. | A-flat major, 68, major | 4/4, 100 | 8 (19.2) | 4 (9.6) | Nylon guitar 24 in a high "ukulele" voicing, acoustic bass 32, low wood block (drum 77) in an uneven cart-wheel pattern | Xylophone 13 | 0,2,4,7 | Bee fly-bys (soft, panned, sparse), cart creak, birds | quiet |
| town | A tram bell, a soft piano, the hush of a library. | D-flat major, 61, major | 3/4, 90 | 16 (32) | 4 (8) | Soft piano 0 waltz accompaniment, slow strings 49, soft bass 32 | Piano 0 right hand, glockenspiel 9 "tram bell" on some phrase ends | 7,0,2,4 | Library room tone, rare page rustle, a far tram bell about every 40 s | quiet |
| grove | Bird calls, buzzing bees, a soft harp. | A major, 69, major | 3/4, 72 | 12 (30) | 4 (10) | Harp 46 arpeggio, slow strings 49, soft bass 32 | Flute 73 | 0,4,7,9,7 | Bird calls, a rare bee, leaves | music |
| canyon | Clinks and clanks, a canyon echo, a bouncy banjo. | G Mixolydian, 67, Mixolydian | 4/4, 96 | 8 (20) | 4 (10) | Banjo 105 (soft rolls), acoustic bass 32, soft cabasa (drum 69) | Steel guitar 25 with a quarter-note echo (2 repeats) | 7,0,2,4 | Sparse metal clinks, canyon wind, pebble trickle | music |
| wetlands | Raindrops, frogs at dusk, a soft rain stick. | D Dorian, 62, Dorian | 4/4, 64 | 8 (30) | 4 (15) | Warm pad 89, fretless bass 35, nylon guitar 24 | Vibraphone 11 | 7,5,3,0 | Soft rain above 6 kHz, single raindrop plinks, frogs at dusk, a rain-stick sweep about every 20 s | music |

Every tempo is 60-100 bpm: slow-tempo music preserved young children's attention in Quan et al. 2022, and
the slow end suits Tyler's slow narration. Keys repeat only between lands that do not share a path, and the
dip crossfade (1.4) keeps two keys from sounding loud at the same moment anyway.

**Why these loop lengths.** FluidSynth renders in 64-sample blocks, and the decoder plays at 24 or 32 kHz.
A loop whose length at 48 kHz is a multiple of 192 frames (64 x 3) repeats bit-exactly in the render and is
a whole number of frames at 24 and 32 kHz. Allowed combinations for an 8-bar loop: 4/4 at 60, 64, 75, 80,
96 or 100 bpm; 3/4 at 60, 64, 72, 75, 80, 90, 96 or 100 bpm. 4/4 at 72 or 90 needs 12 bars. The pipeline
asserts `loopFrames % 192 == 0` for every loop; the table above already obeys it.

### 1.3 Areas are variations of their land

- The **bed** is the land's, shared by the land page and all its areas, and its chord progression repeats
  every `areaBars` bars (so `loopBars` is 2 or 3 or 4 times `areaBars`).
- Each **area motif** is the land's motif head re-voiced: the area's own instrument (table below), in the
  register of its guide's size (a big animal plays low, a small one high, the same size rule as the cartoon
  voices), with its own rhythm and density. Same key, tempo and progression, so it always fits the bed.
- Moving from the land page into an area: the land motif fades out over one bar; the area motif starts on
  the next area-loop boundary of the bed's phase; the activity trim (-6 dB) slides in over 1.5 s. The bed
  itself never stops, so the child hears one continuous piece.
- Charted areas (being painted) also get their area loop, because their cards play their guide's hello.

| Land | Area (guide, sound word) -> area motif instrument (GM), character |
|---|---|
| jungle | number_meadow (Beaker, "Ooh!") xylophone 13, bouncy eighths, octave up; fact_forest (Rhythm, "Plip, plop!") kalimba 108, syncopated; place_valley (Atlas, "Hmm-hmm.") low marimba 12 + pizzicato 45, half density; balance_bay (Pixel, "Blink, blink!") vibraphone 11, sustained; jaguar_rocks (Sage, "Mrrr.") pizzicato 45, soft; toucan_treetops (Palette, "Kraa!") ocarina 79, call and answer (patterns); hammock_hollow (Zen, "Mmm, slowly.") nylon guitar 24, half-time arpeggio |
| reef | shell_beach (Shelly, "Click, clack!") marimba 12 staccato; kelp_forest (Otto, "Splish!") harp 46, slow swaying; coral_garden (Clementine, "Bloop!") celesta 8; octopus_cave (Inky, "Wiggle, wiggle!") clarinet 71, low legato curves |
| sky | cloud_meadow (Bluebell, "Tweet, tweet!") recorder 74 high; kite_ridge (Albert, "Whoosh!") strings 49 long swells; balloon_port (Hummy, "Hmmmmm!") glockenspiel 9 light trills; sundial_peak (Gus, "Honk!") clarinet 71 warm, **no percussion at all** (a time-telling area must not tick) |
| desert | oasis (Cammie, "Hrrumph!") dulcimer 15; cactus_garden (Rosie, "Beep, beep!") pizzicato 45; dune_ridge (Finn, "Yip!") kalimba 108 high; sunset_tent (Tilly, "Slow and steady.") shakuhachi 77, long notes, half density |
| mountains | switchback_trail (Gracie, "Maa!") recorder 74 climbing; pine_hollow (Marty, "Wheep!") ocarina 79; snow_lodge (Luna, "Prrr.") celesta 8 + soft piano 0; summit_market (Yuki, "Mmmrr.") horn 60 + low strings |
| savanna | acacia_shade (Mo, "Peep!") kalimba 108 high; waterhole (Gigi, "Hmm-mmm.") harp 46 low and slow; termite_towers (Ziggy, "Neigh!") xylophone 13 + soft bongos; baobab_bridge (Leo, "Rrroar!") soft horn 60 + strings |
| polar | igloo_village (Frost, "Yip, yip!") celesta 8; puffin_cliffs (Poppy, "Purr-uh!") clarinet 71; aurora_pond (Bo, "Hruff!") vibraphone 11 low; whale_bay (Bella, "Wheee-oo!") bowed glass 92 + flute 73 |
| space | moon_garden (Lumi, "Flit, flit!") celesta 8; planet_parade (Orbit, "Hoo-hoo!") ocarina 79 low; comet_slide (Nova, "Eep, eep!") glockenspiel 9; star_bridge (Twinkle, "Glow, glow!") music box 10 high |
| waterfall | rhyme_rocks (Dash, "Bob, bob!") marimba 12; drum_ledge (Kip, "Rattle-tat!") kalimba 108 + soft congas (word beats); sound_pools (Paddle, "Paddle, paddle!") harp 46; box_bridge (Sal, "Swish!") strings 49; slide_rapids (Ripple, "Wheee!") flute 73 glides; swap_spring (Nell, "Blip!") celesta 8 |
| orchard | letter_garden (Bea, "Buzz, buzz!") xylophone 13; tile_workshop (Nutmeg, "Chitter-chatter!") marimba 12; word_ladder (Inchy, "Inch, inch!") pizzicato 45 step by step; vowel_switch (Hazel, "Snuffle, snuffle!") clarinet 71; digraph_docks (Dabble, "Quack, quack!") oboe 68 soft |
| town | sight_word_stones (Penny, "Coo, coo!") ocarina 79 low; picture_match_market (Roxie, "Chirr, chirr!") pizzicato 45; syllable_mill (Millie, "Squeak!") music box 10; act_it_out_stage (Ollie, "Ta-da!") clarinet 71; echo_library (Mimi, "Tweedle-dee!") flute 73 with echo |
| grove | needs_garden (Dottie, "Tip, tap!") pizzicato 45; habitat_hills (Clover, "Thump, thump!") low marimba 12 + soft low tom 117; seed_trail (Chip, "Chip, chip!") xylophone 13; family_nest (Rory, "Cheer-up!") flute 73 |
| canyon | push_park (Bruno, "Baa-bump!") low marimba 12 + soft tom 117; warm_ledge (Sunny, "Ahh, sunshine!") steel guitar 25 slow; glow_cave (Ringo, "Peep, peep!") celesta 8 with cave echo; drum_hollow (Tucker, "Rat-a-tat!") soft congas, syncopated, never an even pulse; materials_market (Patch, "Ooh, shiny!") glockenspiel 9 |
| wetlands | weather_tower (Hattie, "Frahnk!") clarinet 71 low; sun_moon_hill (Moss, "Plunk!") harp 46 low and slow; water_map_bay (Zip, "Zzzip!") glockenspiel 9 quick; washaway_banks (Benny, "Slap, slap!") marimba 12 + soft hand drum |

64 areas in all (jungle 7, waterfall 6, orchard 5, town 5, canyon 5, the other nine lands 4 each).

### 1.4 Transitions

| Move | What happens |
|---|---|
| Land to land (signpost, World tile) | `travel` effect starts at t0 (whoosh plus the destination's motif head). Old scene: gain target 0 with time constant 0.3 s. New scene: starts at t0 + 0.5 s from 0 with time constant 0.5 s. At no moment are both scenes above -12 dB. If the new land's files are not decoded yet, its ambience (smallest) starts first and the music joins when ready. |
| Land page to its area, and back | Bed continues; motif swap on the next area-loop boundary; activity trim over 1.5 s. |
| Area to another area of the same land | Area motif swap on the next boundary. |
| Opening the World map (globe) | `page` effect; dip crossfade to the World theme. |
| Into the grown-ups' area | Music and ambience fade out over 2 s. |
| Name screen | Everything stops within 200 ms. |

### 1.5 Narration always wins: ducking

Facts this rests on:

- Narration clips are normalised to -18 LUFS (`scripts/narration/PIPELINE.md`).
- Children need a better signal-to-noise ratio than adults to understand speech: about 2-3 dB more in steady
  noise and 5-10 dB more against competing speech, with 5-year-olds most affected (two reviews of masked
  speech recognition in children, section 8). Music is a competing, structured sound, so the design treats it like competing speech.
- Listeners of every age rate understanding higher with a larger dialogue-to-background ratio (the BBC's
  Mathers study and its successors).

**Rule: while a line is spoken, the voice is at least 15 LU above music plus ambience at every setting, and
at least 20 LU above at the default settings.** An invariant test computes it over the whole level grid
(section 4.1).

| Bus | Duck depth | Extra |
|---|---|---|
| Music | -12 dB | A peaking filter at 2 kHz (Q 0.9) moves from 0 to -3 dB with the duck: a pocket where consonants live. |
| Ambience | -10 dB (-14 dB in reading activities) | Ambience files are also shaped at render time to keep at most 30% of their energy in 1-4 kHz. |
| Effects | -4 dB | Effects stay audible so a tap during speech still answers the child. |

Timing: the duck starts when a line is **requested** (`speakText`, the device voice, the child's name clip),
not when sound starts, so it is complete (time constant 40 ms, about 120 ms to 95%) before the first syllable
(the sprite's HTML audio element takes 50-150 ms to start). It holds 300 ms after the line ends (so
"Welcome back," + the name + the rest of the line stays one duck) and releases with a 250 ms time constant
(about 750 ms). A duck never lasts longer than the line's known length + 1 s, or 15 s for a device voice
that never reports its end.

Worked numbers (land page, worst case = music level 100%): music -24 - 12 = -36 LUFS, ambience -30 - 10 =
-40 LUFS, together -34.5 LUFS, voice -18: **16.5 LU**. At the default music level 60% (-4.4 dB): **20.9 LU**.
In activities add the 6 dB trim. Reading activities: ambience only, -50 LUFS at most: 32 LU.

Celebration and reward cues duck music by 6 dB while they play. The praise line after a correct answer
starts 300 ms after the commit when effects are on, so the correct-answer sound (most of its energy in its
first 350 ms) does not cover the praise's first word.

### 1.6 Guides' sound words become stings

Every guide and host (the 10 jungle companions in `JUNGLE_IDS` and the 57 natives in `NATIVE_IDS`) has one
sting, played when the child taps the guide and when a painted-only area card says its hello. Rules (SFX
generates the table from `story/lands.ts` with `scripts/sfx/make-stings.ts`):

1. **Syllables become notes.** "Plip, plop!" -> 2 notes; "Slow and steady." -> 4 notes; at most 4 notes.
2. **Vowel length becomes duration.** A long vowel or hum (oo, ee, mmm, three or more repeated letters) is a
   quarter note; others are eighths. Total at most 0.7 s.
3. **Punctuation becomes contour.** "!" lifts the last note two scale steps; "." settles it on the tonic;
   a repeated word repeats the pitch ("Blink, blink!" = same, then up).
4. **Size becomes register.** The guide's voice target pitch (`scripts/narration/voice-credits.json`
   `target_hz`) picks the octave: under 120 Hz octave 3, 120-200 octave 4, 200-280 octave 5, above 280
   octave 6. Newton and Atlas are low; Hummy and Twinkle are high, as in their cartoon voices.
5. **The word's meaning picks the timbre** when it names a sound: water words (plip, plop, splish, bloop,
   plunk) use "drop" (a sine with a quick upward glide); click and tap words use soft pitched wood; whoosh,
   swish and zzzip add a short filtered-noise sweep; bird words (tweet, peep, chip, cheer-up, coo,
   tweedle) use the flute model. Otherwise the land's timbre.
6. Notes come only from the land's pentatonic count scale, so every sting is consonant with the land's music.

Examples: Beaker "Ooh!" = one rising quarter note (5 -> 6 glide) on marimba, octave 5. Shelly "Click,
clack!" = two soft wood notes, the second higher. Leo "Rrroar!" = one low, warm, soft note (never a real
growl: nothing frightening). Rosie "Beep, beep!" = two soft flute notes, never an electronic beep.

Spam guard: the same guide's sting is at most once per 600 ms; after 3 stings in 4 s, stings rest for 3 s
(the guide still wiggles).

### 1.7 Sound-effect palette

Eleven events. Every land plays its own version: its timbre for tonal events, its material for
touch-like events. Every effect has a visual twin, so sound is never the only cue.

| Event | When | Shape (every land) | Length | Loudness (LUFS-M max) | Visual twin |
|---|---|---|---|---|---|
| `tap` | A button or switch is pressed | Material click, very soft | <= 80 ms | -38 | Button wiggle |
| `page` | Paged-grid arrow, opening the World map | Material swish + one tiny land-timbre note (up for next, down for previous) | <= 250 ms | -36 | The page moves |
| `travel` | Going to another land | Whoosh band-limited to 150-600 Hz and air above 4 kHz (out of the speech band; a host is usually talking) + the destination's motif head in the destination's timbre | <= 1.2 s | -30 | The trip fade |
| `pickup` | A piece is lifted | Material lift (leaf, bubble, sand...) | <= 150 ms | -34 | The piece rises |
| `snap` | A piece lands in a slot | Material touch + one land-timbre note pitched by the count (below) | <= 300 ms | -30 | The piece seats, the slot fills |
| `return` | A piece goes back to the tray, or misses | Material + a soft short downward slide | <= 300 ms | -34 | The piece slides home |
| `correct` | A correct answer is committed | 3 notes of the count scale (1-3-5 shape), 90 ms apart, land timbre | <= 600 ms | -26 | Confetti, the guide cheers |
| `tryAgain` | A wrong answer is committed | 2 soft notes **rising** (a curious "hmm?"), sine-like timbre, centroid under 1.2 kHz, at least 6 dB quieter than `correct` | <= 450 ms | -32 | The hint ladder opens |
| `celebrate` | A skill is mastered (`bigCelebration`) | The land's celebration cue (pre-rendered, section 3.1) | <= 2.5 s | -24 (short-term) | Big confetti |
| `reward` | A Wonderling or a reward is earned | The land's reward cue | <= 3.5 s | -23 (short-term) | The friendship moment |
| `guide` | A guide is tapped | That guide's sting (1.6) | <= 700 ms | -28 | The guide wiggles and speaks |

**Snap follows the count, like a ten-frame you can hear.** The snap note is degree `(count - 1) mod 10` of
the land's 5-note count scale over two octaves: pieces 1-5 climb the lower octave, 6-10 the upper, the same
five-and-five as the ten-frame's two rows. It resets every item, never gets louder or longer, and is not a
reward: it maps quantity to pitch. A number-line marker always sounds the same note (no tick while dragging:
**nothing sounds while a piece is being dragged**).

**Variation without randomness.** The engine passes a round-robin `variant` 0-2 per event: one scale step of
pitch change for `tap`/`pickup`/`return`, +-5 cents of detune, +-1 dB. Never a different length or size. No
`Math.random`, so tests are deterministic and nothing is variable-ratio.

**Rate limits.** `tap` 60 ms apart, `pickup` 80 ms, `snap` 50 ms, `celebrate`/`reward` 4 s; at most 6
effects at once (the oldest is released with a 20 ms fade).

**Calm mode** (the recipe is told `calm: true`): `tap`, `page` and `pickup` are silent; everything else is
6 dB softer and low-passed at 2.5 kHz; `correct` is 2 notes; `celebrate` plays the calm `correct` instead of
its cue; `reward` plays its cue 6 dB down and low-passed.

Per-land palette (SFX's `LandSfxPalette`):

| Land | Timbre | Material | Travel colour (Hz) |
|---|---|---|---|
| world | musicBox | paper | 200-600 |
| jungle | marimba | leaf | 150-500 |
| reef | glass | bubble | 120-400 (muffled) |
| sky | chime | breeze | 250-700 |
| desert | woodFlute | sand | 150-500 |
| mountains | bell | snow | 120-450 |
| savanna | kalimba | grass | 150-500 |
| polar | celesta | ice | 200-600 |
| space | musicBox | sparkle | 150-500 |
| waterfall | woodFlute | drip | 150-600 |
| orchard | pluck | wood | 200-600 |
| town | softPiano | paper | 200-600 |
| grove | harp | petal | 200-600 |
| canyon | steelPluck | pebble | 150-500 |
| wetlands | vibes | splash | 120-450 |

Each palette's 5-note `countScale` is the land's major pentatonic on its tonic, except desert and
wetlands (Dorian: `[0,3,5,7,10]`, minor pentatonic) and canyon (Mixolydian: `[0,2,4,7,10]`).

### 1.8 Guardrails (from the non-negotiables)

- **No timers.** No ticking, no countdowns, no clock sounds. No stem may hold a fixed-pitch percussion hit on
  every beat for more than 2 bars; no wood block, claves or hi-hat steady pulses; Sundial Peak has no
  percussion at all. `check.py` runs a tick detector (section 4.3).
- **No slot-machine design.** No near-miss sounds (try-again never sounds like part of a win), no escalation
  with streaks (the same event always makes the same-sized sound), no random rewards, celebrations
  proportionate (correct 0.6 s, mastery 2.5 s, reward 3.5 s) and calm-able.
- **Never a buzzer.** Try-again is soft, rising, consonant, quieter than correct, with no square or sawtooth
  wave left unfiltered.
- **Process praise stays in the words.** Sounds acknowledge an action; they never grade the child.
- **Sound is never the only cue** (1.7 visual twins), and a grown-up can turn music and effects off
  separately from narration.
- **Voice-first.** Ducking (1.5); reading activities have no music under the task.
- **No lyrics.** Choir and pad "aah" voices only; lyrics hurt preschoolers' task performance where
  instrumental music did not (Koolidge and Holmes 2018).
- **COPPA.** No microphone use by the sound system; all files same-origin; nothing about listening is logged
  or sent anywhere.

---

## 2. Architecture

### 2.1 The audio graph

One `AudioContext` for every Web Audio sound in the app (today there are two: the chimes in
`audio/narration.ts` and the name clip in `audio/nameClip.ts`; both move onto it).

```
 music stems (bed, motif or area motif; two crossfade groups A/B)
   -> group gain -> musicBus [gain: level x on x trims x duck] -> speech pocket (peaking 2 kHz) --+
 ambience stem (group A/B) -> group gain -> ambienceBus [gain: level x on x trims x duck] --------+
 effects voices (synth recipes, cue buffers) -> sfxBus [gain: level x on x duck] -----------------+
 the child's name clip (decoded recording) -> voiceBus [gain 1] ----------------------------------+
                                                                                                    |
   master [gain: audio/volume.ts masterVolume(), 0 when muted] -> limiter (DynamicsCompressor:
   threshold -3 dBFS, knee 0, ratio 20, attack 3 ms, release 250 ms) -> destination

 narration sprite (Howler, HTML5 audio element) and the device voice (speechSynthesis):
   outside the graph; their volume is the master volume (as today); they drive the duck.
```

The narration sprite stays in Howler's HTML5 mode: decoding 5.75 hours of speech into Web Audio would take
gigabytes. So the "voice bus" for narration is logical: speech start and end events move the duck.

### 2.2 Modules (ENGINE)

| Module | Job |
|---|---|
| `audio/soundIds.ts` | Shared ids: `SOUND_LANDS`, `SoundLandId`, `SFX_EVENTS`, `SfxEvent` (verbatim in 6.1). Written first. |
| `audio/sound.ts` | The facade in the entry bundle (under 1.5 KB gzip): `setAudioScene`, `playSfx`, `setSoundPrefs`, `holdVoice`, `previewSound`. Holds the latest scene and prefs, installs the unlock listener, and on the first unlock lazy-imports `soundEngine.ts`. Before the engine loads, `playSfx` is dropped (nothing can sound before unlock anyway). No-ops entirely when `AUDIO_FEATURE_ENABLED` is false. |
| `audio/soundEngine.ts` | The lazy chunk: wires context, mixer, loader, scheduler and the SFX module together. |
| `audio/context.ts` | The shared AudioContext: create on gesture, unlock, iOS session type, `statechange`, visibility and Capacitor pause/resume. |
| `audio/mixer.ts` | Buses, trims, duck automation, crossfade groups, the limiter. |
| `audio/mixMath.ts` | Pure math: dB <-> gain, bus gain composition, duck targets, dip-crossfade curves, voice-to-bed ratio. |
| `audio/musicLoader.ts` | Reads `public/audio/music/manifest.json` with MUSIC's schema, picks an encoding, fetches, decodes at 24 or 32 kHz, welds the loop seam, keeps at most the current land plus the World resident, releases the rest. |
| `audio/weld.ts` | Pure `weldLoop`: crossfades the post-roll margin into the loop head inside the decoded PCM (2.6). |
| `audio/scheduler.ts` | Loop phase bookkeeping, motif breathing, area-boundary alignment, idle fades. |
| `audio/scenes.ts` | Pure `sceneForView` (2.5). |
| `audio/tapSfx.ts` | Pure click classifier + the one document listener (`useTapSfx`). |
| `audio/sceneSfx.ts` | `SceneEvent` -> `playSfx` bridge (pickup, snap with count and pan, return). |
| `audio/diagnostics.ts` | `data-sound-*` attributes on `<html>` and the `?soundprobe=1` analysers (2.7). |
| `audio/narration.ts` (changed) | Calls `holdVoice()` when a line is requested and releases on sprite end, stop, device-voice end or error; chimes removed; uses the shared context; holds a line requested before unlock (2.6). |
| `audio/nameClip.ts` (changed) | Plays through the shared context's voice bus; holds the duck while the name plays. |

The engine imports two modules it does not own: `audio/sfx/index.ts` (SFX: `sfxFor`, `playRecipe`) and
`audio/musicManifest.ts` (MUSIC: the schema).

### 2.3 Living with Howler, the device voice and the name clip

- Howler 2.2.4 makes its own AudioContext when it loads, even for HTML5 playback, and auto-suspends it when
  idle. The engine does not share it (its auto-suspend would fight the engine's lifecycle). Two contexts in
  total, which every current browser allows.
- On iOS, `HTMLMediaElement.volume` cannot be set from script, so the narration already ignores the in-app
  volume there (a pre-existing limit, not fixed here). Music and effects obey it. The voice-to-music ratio on
  iOS is therefore never worse than on other platforms.
- Every speech path ducks: the sprite (`playSpriteLine` true -> hold; Howler `end` or `stopSprite` ->
  release), the device voice (`speechSynthesis.speak` -> hold; `onend`/`onerror`/`cancel` -> release), the
  name clip (source start -> hold; `ended` -> release). `stopSpeaking()` releases every hold.

### 2.4 Settings

New fields in `settings/settings.ts`, read by a Zod schema whose `.catch` defaults migrate every old record
(no IndexedDB version change; old backups restore with the defaults):

```ts
music: boolean;        // music and nature sounds on; default true
musicVolume: number;   // 0..1, default 0.6 (-4.4 dB)
effects: boolean;      // sound effects on; default true
effectsVolume: number; // 0..1, default 0.8 (-1.9 dB)
// schema:
music: z.boolean().catch(true),
musicVolume: z.number().min(0).max(1).catch(0.6),
effects: z.boolean().catch(true),
effectsVolume: z.number().min(0).max(1).catch(0.8),
```

`loadSettings`'s salvage path keeps each new field when it is individually valid. The shell computes the
effective levels: master from `audio/volume.ts` (unchanged: `audio ? volume : 0`); music bus =
`music ? musicVolume : 0`; ambience follows the music switch and level (its balance is in the files);
effects bus = `effects ? effectsVolume : 0`.

`SettingsView` adds two rows under Sound, each a switch and a 5-step level with icon and text (no colour-only
state): `toggle-music` ("Music and nature sounds"), `music-quieter`, `music-louder`; `toggle-effects`
("Sound effects"), `effects-quieter`, `effects-louder`. While the master Sound is off, the rows show "Turn
Sound on first" and are disabled. The child's `SoundButton` stays the master control only.

### 2.5 The events API and where the calls go

```ts
setSoundPrefs({ music, effects, calm })            // shell: on settings change
setAudioScene(sceneForView({ view, currentLandId, regionId, gateOpen }))  // shell: on navigation
playSfx(event, opts)                               // the call sites below
holdVoice()                                         // audio/narration.ts, audio/nameClip.ts
previewSound("music" | "effects")                  // SettingsView level changes
```

`sceneForView` (pure, `audio/scenes.ts`): `name`/`name-edit` -> silent; `parent`/`settings` or the gate open
-> quiet; `world` -> world; `home` -> land jungle; `land` -> land(currentLandId); `activity` ->
area(currentLandId, regionId); `placement`/`sandbox` -> area(jungle, "number_meadow") profile;
`journal`/`collection` -> the previous scene with a -3 dB "aside" trim.

| Event | Call site | Owner |
|---|---|---|
| `correct`, `tryAgain` | `player/useActivityMachine.ts` `commit` (replaces `playSuccessChime`/`playRetryChime`, which are deleted) | ENGINE |
| `celebrate` | `player/ActivityPlayer.tsx`, rising edge of `bigCelebration` | ENGINE |
| `reward` | `shell/App.tsx` `handleComplete` when `earned` is not empty (one per moment) | ENGINE |
| `travel` | `shell/App.tsx` `openLand` (`{ to: landId }`) | ENGINE |
| `pickup`, `snap`, `return` | `audio/sceneSfx.ts` via a global tap in `interaction/scene.ts` `emit` (`setSceneTap`, 6.5), installed once by the shell. Covers every manipulative, free play and the warm-up without touching `game/` or `manipulatives/`. `drop` with a snap -> `snap` (count = occupied slots, pan from x); `drop` with `snapId === null` -> `return`. | ENGINE |
| `tap`, `page`, `guide` | `audio/tapSfx.ts`: one `click` listener on `document` (also fires for Enter and Space). Order: an element's `data-sfx` attribute wins (`none` or an event name); `[data-entity-id]` (pieces) -> none (scene events speak for them); `[data-testid^="signpost-"]` and `[data-testid^="land-"]` World tiles -> none (`travel` covers them); `[data-testid$="-prev"]`/`[data-testid$="-next"]` -> page; a click whose target is inside `[data-animal]` inside a button -> guide (cast = `data-animal`); any other `button`, `[role=button]`, `[role=switch]` -> tap. | ENGINE |

### 2.6 Lifecycle

- **Unlock.** Capture-phase listeners on `pointerdown`, `touchend`, `keydown` and `click`. Inside the
  gesture: create the context (`latencyHint: "interactive"`), set `navigator.audioSession.type = "playback"`
  when the API exists, call `resume()` synchronously, start a 1-frame silent buffer (the classic iOS unlock),
  then load the engine and start the scene with a 2 s fade-in.
- **Narration before unlock.** On the web the browser blocks audible playback before a gesture. A line
  requested before unlock (the "Welcome back" greeting) is held (the newest one only, for up to 30 s) and
  spoken right after the first tap, unless something else was said or stopped first. Detect the block by the
  rejected `play()`, not by guessing the platform, so a native WebView that allows autoplay still speaks at once.
- **Background.** `visibilitychange` to hidden, `pagehide`, and the document `pause` event Capacitor fires
  (iOS: `CapacitorBridge.swift` sends `pause`/`resume` on scene background/foreground; Android: verify on a
  device): fade master 80 ms, `suspend()`, `stopSpeaking()`. Back to visible or `resume`: `resume()`; if the
  context is not `running` afterwards (iOS "interrupted"), re-arm the unlock for the next tap; fade in 1.5 s.
  Never re-speak the cut line (the child can tap the guide).
- **Memory.** Resident: the current land's bed, motif, ambience, current area motif and cues, plus the World
  theme. Leaving a land releases its buffers once the crossfade finishes (sources stopped and disconnected,
  references dropped). On a land page, the land's area loops are fetched (bytes only, into the cache) after
  2 s; an area loop is decoded when the area opens and joins at the next boundary.
- **Decode rate.** `new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes)` resamples at decode time:
  rate = 32000 when `navigator.deviceMemory >= 4`, else 24000. Where an OfflineAudioContext at that rate
  cannot be made, decode on the realtime context (twice the memory; still inside the transient budget).
- **Loop seam at runtime.** Files carry 0.5 s margins (3.2). After decoding, `weldLoop` copies the 10 ms after
  the loop end into the loop head with an equal-power crossfade, inside the decoded PCM; then
  `loopStart`/`loopEnd` bracket exactly `loopFrames`. The seam is continuous whatever the codec's priming
  offset (Opus pre-skip, AAC 2112 frames, MP3 1105 frames), because the margins hold the continuing waveform.
- **Synchronised stems.** Bed and motif start with the same `when`; area loops are exactly
  `loopFrames x areaBars / loopBars`, so they never drift. Ambience loops have their own length, different
  from the music's, so the combination repeats only after a long time.
- **Battery.** When nothing is audible for 10 s (muted, music off and no effects, or the 8-minute idle), the
  context is suspended; the next sound or tap resumes it.

### 2.7 Diagnostics (the e2e contract)

`audio/diagnostics.ts` writes, on `<html>`: `data-sound-unlocked` (true/false), `data-sound-context`
(none/running/suspended/interrupted), `data-sound-scene` (`silent`, `quiet`, `world`, `land:reef`,
`area:reef/shell_beach`), `data-sound-music` (off/loading/playing), `data-sound-motif` (on/off),
`data-sound-ducked` (true/false), `data-sound-sfx` (count of effects actually started) and
`data-sound-last-sfx` (event name). With `?soundprobe=1` in the URL, analysers on the master, music and
effects buses write `data-sound-rms-master|music|sfx` in dBFS every 250 ms. No child data, nothing sent.

---

## 3. Assets

### 3.1 Synthesized or pre-rendered, per event

| Event | Source | Reason |
|---|---|---|
| tap, page, pickup, return | Runtime synthesis (noise + filter + envelope, plus one tone) | 0 bytes; must start within a few ms of the touch; three variants by parameter. |
| snap | Runtime synthesis | Its pitch follows the count; pre-rendering would need 10 files per land. |
| correct, tryAgain | Runtime synthesis | Short tonal figures a simple additive model plays well; land-themed by timbre. |
| guide stings (67) | Runtime synthesis from a generated table | 67 small figures; data is smaller and testable (every guide covered, notes in scale). |
| travel | Runtime synthesis | Noise sweep + 3 destination notes; the destination varies. |
| celebrate, reward | **Pre-rendered per land by MUSIC** (FluidSynth, the land's own instruments, 2.5 s and 3.5 s) | The emotional peaks deserve real instrument timbres the synth cannot match; 30 files about 45 KB each in Opus. |
| Ambience accents (birds, bubbles, drips, creaks) | Inside the pre-rendered ambience loops (numpy, MUSIC) | Measurable offline (loudness, spectrum share), no runtime CPU. |

SFX ships **no audio files**; MUSIC owns every rendered file.

The synth's timbre models (SFX, `audio/sfx/timbres.ts`): additive partials with per-partial decay
(marimba: 1, 4, 10 at falling levels and fast decay; glass: 1, 2, 3 with a 30 ms attack and slow vibrato;
chime and bell: inharmonic 1, 2.76, 5.4; music box and celesta: 1, 3, 4.2 short; flute and wood flute: sine
with band-passed breath noise; pluck, steelPluck, harp: triangle with a fast low-pass sweep; softPiano: 1-4
harmonics with a hammer-noise transient; vibes: 1, 4 with tremolo; drop: sine with a quick upward glide).
Each recipe has at most 6 layers and 4 oscillators; every envelope starts and ends at 0 (attack at least
3 ms, release at least 10 ms) so nothing clicks.

### 3.2 The music pipeline (`scripts/music/`, MUSIC)

`python3 scripts/music/build.py [--land jungle]` (later `npm run music:build`), offline, no network:

1. **Compose.** Each sheet (`scripts/music/sheets/<land>.json`, format 6.7) becomes MIDI with `pretty_midi`:
   one file per stem (bed, motif, each area motif, each cue). Loop stems are written as **three consecutive
   cycles**.
2. **Render.** `fluidsynth -ni -C 0 -R 1 -g 0.5 -r 48000 -o synth.reverb.room-size=<sheet> -o
   synth.reverb.level=<sheet> -F out.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 stem.mid`. **Chorus must be
   off:** its LFO does not repeat with the loop. Reverb is linear and time-invariant, so it repeats.
   Effects that belong to the stem (reef's 3 kHz low-pass, canyon's and waterfall's echo) are applied to the
   whole 3-cycle render before cutting, so their tails wrap too.
3. **Cut the middle cycle with margins.** Keep `[L - M, 2L + M)` with `M` = 24000 frames (0.5 s). Assert that
   cycle 2 and cycle 3 are identical in their first second (max abs diff at most 1e-4): this proves the render
   is cyclic. The middle cycle already contains the previous cycle's reverb and note tails, so the seam is
   continuous with no crossfade.
4. **Ambience.** Synthesized with numpy, cyclic by construction: noise beds made in the frequency domain over
   exactly L frames (so they wrap), LFOs with a whole number of cycles per loop, events (chirps, bubbles,
   drips, creaks, clinks, rain-stick sweeps) placed modulo L (their tails wrap to the start), independent
   noise per channel for width. A 20 ms equal-power seam crossfade as a safety. Shaped so at most 30% of
   the energy lies in 1-4 kHz.
5. **Loudness.** Measure with `ffmpeg -af ebur128=peak=true`. Apply one linear gain per land to bed and motif
   together so the mix (bed + motif) lands at -24.0 LUFS (tolerance 0.5 LU); area motifs are gained so bed +
   area motif is -24.5; ambience -30.0; cues -22 LUFS short-term max. True peak at most -3 dBTP for loops and
   -1 dBTP for cues after encoding. No compression, no limiting (gentle dynamics come from the composition:
   velocities 30-80).
6. **Encode.** Opus in WebM (`libopus`, VBR, `-application audio`, 48 kHz) and AAC-LC in M4A (`aac`,
   `-movflags +faststart`). File names carry the first 8 hex digits of the content's SHA-256:
   `public/audio/music/<land>/<stem>.<hash8>.<webm|m4a>`.
7. **Verify** every encoded file by decoding it (section 4.3 thresholds): length, loudness within 1 LU of the
   source, true peak, clipping, the seam after a simulated runtime weld at codec offsets 0, 1056 and 2112
   frames, silence gaps, speech-band share, the tick detector. Write a spectrogram PNG per stem
   (`sox <wav> -n spectrogram -x 1200 -y 513 -z 90`) and a "loop audition" WAV (the loop played 3 times with
   the weld) to `scripts/music/out/` (gitignored). **The builder must open and look at every spectrogram.**
8. **Write** `public/audio/music/manifest.json` (6.3), `public/audio/music/report.json` (every measurement,
   plus `sheetsHash`, the SHA-256 of the sheets and the pipeline sources), and print a summary table.

**Composition rules (consonance by construction, asserted on the MIDI before rendering):**

- Every note is in the sheet's scale. Chords are diatonic triads, sixth or add9 chords, sus2.
- No simultaneous minor second, major seventh or tritone within one octave in the bed (the reef and polar
  Lydian #4 only appears more than an octave above the root).
- Motif notes on strong beats are chord tones; the motif spans at most a ninth, moves mostly by steps and
  small leaps (at most 5 semitones), and ends on degree 1, 3 or 5.
- Velocities 30-80; no velocity jump over 20 between neighbouring notes of a stem; no crescendo over 6 dB
  across a loop.
- Form: the motif loop follows A A' B A'' (or A B A' for 3-repeat lands) so an 8-16 bar loop does not
  sound like a 2-bar one.
- Percussion: at most 4 hits per bar, never the same pitch on every beat for more than 2 bars, never in
  Sundial Peak.
- Tempo 60-100 bpm; `loopFrames % 192 == 0`; `loopBars` a multiple of `areaBars`; the progression's period
  equals `areaBars`.
- Celebration cue: the land's motif head, harmonised, bed and motif instruments together with a harp or
  celesta sparkle, ending on the tonic, at most 2.5 s, no cymbal crash. Reward cue: the World motif head
  (0, 4, 7, 9, 7) played by the land's motif instrument over the land's tonic chord, ending on the tonic, at
  most 3.5 s. A Wonderling joining the child sounds like the World greeting the land.

**Measured in this container on 2026-11-29 (probe scripts in the session scratchpad, not committed):**

| Probe | Result |
|---|---|
| 8-bar loop at 84 bpm (loop not a multiple of 64 frames), chorus on | Cycle 2 vs cycle 3 max diff 0.10; seam step 0.039 against an in-body max step of 0.011: an audible click risk |
| Same at 80 bpm (24 s = 1,152,000 frames, a multiple of 64), chorus on | Cycle diff 0.058; seam step 0.017 |
| 80 bpm, chorus off | **Cycle diff 0.0 (bit-exact); seam step 0.0004 = the natural step** |
| Encoded with 0.5 s margins, loop points shifted by 0, 1056 and 2112 frames (untrimmed codec delay) | Opus seam steps 0.0015-0.018, AAC 0.0014-0.0076: the same order as natural sample steps, no click; the runtime weld removes the remainder |
| Bitrate per second, soft 3-instrument loop | Opus 32k: 4.3 KB/s; Opus 40k: 5.3 KB/s; AAC 48k: 6.1 KB/s; AAC 64k: 8.1 KB/s; MP3 96k: 11.7 KB/s |
| Bitrate per second, synthesized waves + bubbles ambience | Opus 24k: 3.9 KB/s; AAC 48k: 6.0 KB/s |
| FluidSynth at gain 0.6, soft velocities | -31.8 LUFS raw; normalised to -24 LUFS with true peak -9 dBTP (plenty of headroom) |
| Decoded lengths | Opus and M4A decode to exactly 1,152,000 frames (ffmpeg honours pre-skip and the M4A edit list); MP3 adds 1105 frames of delay |
| Ambience probe speech-band share (300-3400 Hz) | 36% before shaping: the 30% (1-4 kHz) rule needs deliberate shaping |

### 3.3 Formats, bitrates, budgets

| Stem | Opus (web, Android) | AAC M4A (iOS, Safari 15-16) |
|---|---|---|
| bed, land motif | 32 kbps | 56 kbps |
| area motif | 24 kbps | 48 kbps |
| ambience | 24 kbps | 48 kbps |
| cues | 48 kbps | 64 kbps |

Why AAC and not MP3 for the fallback: smaller at equal quality, and Safari's `decodeAudioData` decodes M4A
reliably on every iOS version the app supports, while WebM/Opus in Safari's `decodeAudioData` was unreliable
before 17.4. Why not ship Opus to iOS: narration keeps MP3 on iOS for iOS 15-16 WKWebView; music follows
the same support floor.

**Budgets (bytes, checked by `audio/musicManifest.test.ts`):**

| Scope | Opus | AAC |
|---|---|---|
| One land | 420 KB + 60 KB per area (Jungle 840 KB, a 4-area land 660 KB, World 420 KB) | 660 KB + 100 KB per area |
| Total, 15 sheets and 64 areas | **10.5 MB** (estimate about 9 MB) | **16.5 MB** (estimate about 14 MB) |

For scale: the Android APK carries 87 MB of narration (WebM), iOS 124 MB (MP3). Music adds about 10%.

**Decoded memory (ENGINE test, from manifest durations):** at 24 kHz stereo float32 (192 KB/s) the largest
land page (32 + 32 + 25 s) holds 17 MB; at 32 kHz 23 MB. Budget: **steady at most 24 MB, transient during a
land change at most 48 MB** for at most 2.5 s.

### 3.4 Caching and packaging

- **Web and installed PWA** (`scripts/narration/workbox.ts`, audio on): precache `audio/music/manifest.json`
  only. Runtime rule for `/audio/music/**/*.(webm|m4a)`: `CacheFirst`, cache name `music`,
  `cacheableResponse` 200, `expiration { maxEntries: 160, purgeOnQuotaError: true }` (one encoding is
  139 files; old hashes are evicted). Content-hashed names make CacheFirst safe after a re-render. The
  engine fetches whole files (no Range requests). Result: offline after the first visit to each land. No
  speculative download beyond the current land's area loops (families on metered data).
- **Audio off** (`AUDIO_FEATURE_ENABLED = false`): no music rules, and `dropSilentAudio` in `vite.config.ts`
  already removes `public/audio` (music included) from the build.
- **Capacitor:** everything is bundled. `scripts/mobile/prune-native-audio.mjs` also removes
  `public/audio/music/**/*.m4a` from the Android assets and `**/*.webm` from the iOS app, printing the MB
  removed. The loader tries encodings in order and remembers the first that worked, so a pruned file costs
  one local 404 once per session. The service worker is not used inside the apps (`src/native.ts`).

### 3.5 Credits and licence

FluidR3_GM: Copyright 2000-2002, 2008 Frank Wen, released under the MIT licence (Debian
`/usr/share/doc/fluid-soundfont-gm/copyright` quotes the README: "I hereby release Fluid under the MIT
license"). MUSIC writes `public/audio/music/LICENSE-FluidR3.txt` (the MIT text with that copyright line) and
`public/audio/music/CREDITS.md` (soundfont, FluidSynth 2.3.4 as the renderer, everything else composed and
synthesized for Wonderlings). ENGINE adds one line to the grown-ups' credits in `parent/ParentArea.tsx`:
"Music played on the Fluid R3 GM SoundFont by Frank Wen (MIT licence)."

---

## 4. Tests and acceptance

### 4.1 Unit tests (Vitest, co-located, explicit `import { describe, it, expect, vi } from "vitest"`)

**ENGINE**

- `mixMath.test.ts`: dB/gain round trips; bus gain = level x on x trims x duck; **voice-to-bed invariant**:
  for music level in {0.2, 0.4, 0.6, 0.8, 1}, calm on/off, every scene profile, the voice (-18 LUFS) is at
  least 15 LU above ducked music + ambience (power sum, using the manifest's measured LUFS), and at least 20 LU
  at the defaults; dip crossfade never has both scenes above -12 dB at once.
- `mixer.test.ts` (a fake AudioContext that records nodes and automation): routing as in 2.1; duck attack,
  hold and release scheduled with the constants; nested holds (a line plus the name clip) release once;
  `stopSpeaking` releases all; the safety timeout releases a hold that never ends.
- `weld.test.ts`: a sine with a deliberate offset is continuous across `loopEnd -> loopStart` after the weld
  (step no larger than the largest in-body step).
- `musicLoader.test.ts` (mocked fetch and decode): WebM first when `canPlayType` allows, M4A after a 404 or a
  decode error, remembered for the session; decode-rate choice; residency (current land + World), release on
  leave; memory accounting within budget for every land and every land-to-land pair.
- `scheduler.test.ts`: motif breathing patterns; area motif starts on a boundary of the bed's phase; idle
  fades at 3 and 8 minutes; any input restores.
- `scenes.test.ts`: the `sceneForView` table of 2.5, including name -> silent and the gate -> quiet.
- `tapSfx.test.ts` (happy-dom fragments): each classifier row of 2.5.
- `sceneSfx.test.ts`: pickup, snap with count and pan, return, keyboard and tap drops.
- `sound.test.ts`: the facade is a no-op with the feature off; nothing loads before unlock; prefs and scene
  set before unlock apply on load.
- `context.test.ts`: unlock sequence, session type set when the API exists, hidden -> suspend +
  `stopSpeaking`, visible -> resume, re-arm when the context stays interrupted, Capacitor `pause`/`resume`.
- `narration.test.ts`/`nameClip.test.ts` updated: every speech path holds and releases the duck; the
  pre-unlock line is spoken once after unlock and dropped if superseded.
- `agreement.test.ts`: `SOUND_LANDS` equals `WORLD_LANDS` ids + "world"; every land has a manifest entry and
  an SFX palette; palette `tonicMidi`, `countScale` root and `arrival` match the manifest's `tonicMidi`,
  `scale` and the 1.2 table; every place in `LANDS` (charted included) has an area loop; every guide and
  host has a sting.
- `settings.test.ts`: an old record without the new fields loads with the defaults; dirty values are
  salvaged field by field; round trip. `SettingsView.test.tsx`: the new switches and levels, disabled while
  Sound is off.
- `useActivityMachine.test.ts`: correct -> `playSfx("correct")`, wrong -> `playSfx("tryAgain")`, nothing when
  audio is off. `ActivityPlayer.test.tsx`: `celebrate` once per mastery beat; praise starts 300 ms after
  commit when effects are on. `App.test.tsx`: scene follows navigation; `travel` on `openLand`; `reward` once
  per earned moment.
- `workbox.test.ts`: the music rule and the manifest precache with audio on, none with audio off.
- `scripts/mobile/prune-native-audio.test.ts` (the script exports its prune function): removes the right
  encodings on a temp tree.

**MUSIC**

- `audio/musicManifest.test.ts`: the committed manifest parses; every `SOUND_LANDS` entry present; every place
  of every land has an area loop; every file exists with the listed bytes and SHA-256; `loopFrames % 192 == 0`;
  area loops divide the land loop exactly; per-land and total byte budgets for both encodings;
  `report.json` fresh (`sheetsHash` matches the sheets) and within every 4.3 threshold; credits present and
  naming FluidR3, Frank Wen and MIT.
- `scripts/music/test_*.py` (`python3 -m unittest discover scripts/music`): composer consonance rules;
  tempo/bars rule; the 3-cycle render is cyclic; ambience wraps (wrap step at most 3x the median step);
  the weld simulation.

**SFX**

- `palettes.test.ts`: 15 palettes, all 11 events each, values per 1.2 and 1.7.
- `recipes.test.ts`, for every land x event x calm x representative context (count 1-12, variants 0-2, every
  cast): valid recipe; layer and oscillator caps; length and loudness within the 1.7 table (loudness from
  `render.ts` + `loudness.ts`, K-weighted momentary); envelopes start and end at 0; tonal pitches in the
  land's scale unless `free`; no simultaneous minor second, major seventh or tritone within an octave;
  `tryAgain` rising, centroid under 1.2 kHz, at least 6 dB under `correct`; calm at least 4 dB softer and
  low-passed at 3 kHz or below, `tap`/`page`/`pickup` null in calm; deterministic.
- `stings.test.ts`: every id in `JUNGLE_IDS` and `NATIVE_IDS` has a sting; at most 4 notes and 0.7 s; the
  register follows `target_hz`; notes in the land's count scale.
- `synth.test.ts` (fake AudioContext): `playRecipe` makes the expected nodes, schedules every `stop`,
  disconnects on `ended`, honours early `stop` with a 20 ms fade.

### 4.2 End-to-end (`e2e/sound.spec.ts`, ENGINE; run with `--trace off`)

The spec launches Chromium with `--autoplay-policy=user-gesture-required` and instruments
`AudioContext`, `AudioBufferSourceNode.prototype.start` and `HTMLMediaElement.prototype.play` with
`page.addInitScript`.

1. **Nothing sounds before the first gesture:** after load and 3 s idle, no AudioContext is running, no buffer
   source started, no media `play()` resolved. After one tap: `data-sound-unlocked=true`, the scene is
   `land:jungle`, music `playing` within 5 s, and the held greeting is played.
2. **Sound off silences everything:** with `?soundprobe=1`, master RMS is above -70 dBFS after unlock; after
   muting with the speaker button it is silent (no signal) within 300 ms; tapping pieces does not raise
   `data-sound-sfx`.
3. **Music off keeps effects, effects off keeps music** (through the grown-ups' gate with the existing
   helper): music RMS silent while `data-sound-sfx` still rises on taps; then the reverse.
4. **Calm mode:** `data-sound-motif=off`; music RMS at least 4 dB lower on a land page; in an activity the
   music bus is silent and ambience plays.
5. **Ducking:** tapping a guide sets `data-sound-ducked=true` within 200 ms and false within 2 s after the
   line.
6. **Background:** with `document.visibilityState` overridden to hidden and `visibilitychange` dispatched,
   `data-sound-context=suspended` and narration stops; visible again resumes.
7. **Name screen is silent:** `data-sound-scene=silent`, music and effects silent.
8. **Offline after first visit** (desktop-chromium): visit the Reef, wait for `playing`, go offline, reload,
   return to the Reef: music plays from the cache.
9. `e2e/privacy.spec.ts` stays green: music requests are same-origin.

Report real counts. On the base commit 6 Playwright tests already fail in this container (4 `visual.spec`
baselines, 2 phone physics); never update visual baselines here (sound changes no visual baseline: they
cover the World map and an activity, which look the same).

### 4.3 Objective audio checks (thresholds)

| Check | Applies to | Threshold |
|---|---|---|
| Integrated loudness | Land mix (bed + motif) / area mix / ambience | -24.0 / -24.5 / -30.0 LUFS, +-0.5 LU before encode, +-1 LU after |
| Short-term max | Cues | -22 LUFS +-1 |
| Momentary max minus integrated | Loops | at most +6 LU (no jump scares) |
| Loudness range | Loops | LRA at most 7 LU |
| True peak (after decode) | Loops / cues | at most -3 / -1 dBTP |
| Clipping | Everything | 0 samples at or above 0.999 |
| Cyclic render | Music loops | cycle 2 vs cycle 3: max abs diff at most 1e-4 |
| Seam step | Decoded loops after the weld, offsets 0/1056/2112 | at most 2x the 99.9th percentile of in-body steps |
| Seam texture | Decoded loops | last 50 ms vs first 50 ms after the wrap: RMS within 1 dB, spectral centroid within 10% |
| Silence gaps | Beds and ambience | no stretch over 1.5 s below -50 dBFS |
| Speech band | Ambience / beds | at most 30% / 35% of energy in 1-4 kHz |
| Tick detector | Every stem | fail if 8 or more consecutive high-band (over 2 kHz) onsets have intervals within 3% of each other and near-identical spectra |
| Consonance | MIDI and SFX recipes | the rules of 3.2 and 4.1 |
| SFX loudness | Every recipe | the 1.7 table, from `render.ts`; cross-checked once against `ffmpeg ebur128` on the WAVs `scripts/sfx/preview.ts` writes (within 1 LU) |
| Spectrograms | Every stem and every land's SFX set | PNGs in `scripts/music/out/` and `scripts/sfx/out/`, opened and looked at by the builder; anything unexpected (a stray high whine, a band of noise in 1-4 kHz, a hard cut) is fixed |

MUSIC also writes `notebooks/audio_mix.py`: a marimo notebook that loads `report.json` into DuckDB, with
sliders for music level, calm mode and duck depth that recompute the voice-to-bed ratio live, and one
panel per measured column (Okabe-Ito colours), so the numbers stay queryable.

### 4.4 Tyler's listening checklist

None of this can be judged by measurement. Please listen on a phone speaker at the default volume and on
headphones:

1. Each land page for 2 minutes: does it sound like its sound line? Does the repetition get annoying?
2. The loop point (watch for it in the second minute): any click, jump or hiccup?
3. Narration over music on a land page and in an activity: is every word clear, Newton's low voice included?
4. Land page -> area -> back: does it feel like one piece? Land -> land: any moment where two tunes clash?
5. Correct, try-again, celebration, reward: is try-again kind (not sad, not a buzzer)? Is the celebration
   joyful but not over the top?
6. Tap several guides: are the stings cute and do they match the animals?
7. Calm mode: calmer enough?
8. iPhone with the silent switch on; lock the phone mid-song; take a call: does everything pause and come back?
9. Free play with many fast taps: overwhelming?

---

## 5. Work packages

Three builders work at the same time in the same checkout, with **disjoint files**. Nobody commits, pushes,
stashes, resets or checks out. Other agents are editing `game/art.tsx`, `game/boards.tsx`,
`game/padArt.tsx`, `game/pieceSprites.ts`, `manipulatives/`, `scripts/blender/`, `public/sprites/pieces/` and
`docs/plans/`: never touch them. A failing test in a file you do not own is probably someone's work in
progress: check `git diff --stat` and report it.

**Start-up order (first 10 minutes), so nobody waits:** ENGINE writes `audio/soundIds.ts` verbatim from 6.1;
SFX writes `audio/sfx/types.ts` (6.2) and an `audio/sfx/index.ts` whose `sfxFor` returns null and whose
`playRecipe` does nothing; MUSIC writes `audio/musicManifest.ts` (6.3). Until those exist, build against this
document and do not create another builder's file.

### ENGINE

Owns: `audio/soundIds.ts`, `audio/sound.ts`, `audio/soundEngine.ts`, `audio/context.ts`, `audio/mixer.ts`,
`audio/mixMath.ts`, `audio/musicLoader.ts`, `audio/weld.ts`, `audio/scheduler.ts`, `audio/scenes.ts`,
`audio/tapSfx.ts`, `audio/sceneSfx.ts`, `audio/diagnostics.ts`, `audio/agreement.test.ts`, each new module's
test, `audio/narration.ts` (+ test), `audio/nameClip.ts` (+ test), `audio/volume.ts` (+ test, if needed),
`audio/README.md`; `interaction/scene.ts` (+ `scene.test.ts`, the scene tap only); `settings/` (all four
files and README); `player/useActivityMachine.ts`, `player/ActivityPlayer.tsx` (+ tests); `shell/App.tsx`
(+ `App.test.tsx`); `parent/ParentArea.tsx` (the credit line only); `scripts/narration/workbox.ts`
(+ test); `scripts/mobile/prune-native-audio.mjs` (+ new test); `scripts/check-bundle-budget.mjs` (a named
budget for the lazy sound chunk, at most 25 KB gzip, and the entry kept inside its 191,350 B budget);
`package.json` (scripts `music:build` = `python3 scripts/music/build.py`, `music:check` =
`python3 scripts/music/check.py`, `sfx:preview` = `tsx scripts/sfx/preview.ts`); `knip.json` if needed;
`e2e/sound.spec.ts`.

Done when: everything in 2 works, the 4.1 ENGINE tests and the 4.2 e2e pass, `npm run verify` and
`npx knip` are clean (except failures in files other builders are still editing, reported).

### MUSIC

Owns: `scripts/music/**` (build, compose, render, ambience, loops, encode, measure and check scripts, the
15 sheets, Python tests, `PIPELINE.md`, `credits.json`); `public/audio/music/**` (encoded files,
`manifest.json`, `report.json`, `LICENSE-FluidR3.txt`, `CREDITS.md`); `audio/musicManifest.ts`
(+ `musicManifest.test.ts`); `notebooks/audio_mix.py`; `.gitignore` (add `scripts/music/out/` and
`scripts/sfx/out/`).

Done when: all 15 sheets render; every 4.3 threshold passes; budgets pass; the manifest test passes; every
spectrogram has been looked at; the summary table (per land: LUFS, true peak, LRA, seam, bytes per
encoding) is in the report back.

### SFX

Owns: `audio/sfx/**` (`types.ts`, `index.ts`, `palettes.ts`, `recipes.ts`, `timbres.ts`, `materials.ts`,
`stings.ts` (generated), `synth.ts`, `render.ts`, `loudness.ts`, `README.md`, tests,
`loudness-report.json` if useful); `scripts/sfx/**` (`make-stings.ts`, `preview.ts`; output in
`scripts/sfx/out/`, gitignored). No audio files.

Done when: 15 palettes x 11 events and 67 stings pass the 4.1 SFX tests; preview WAVs for every land are
rendered, measured with `ffmpeg ebur128` and their spectrograms looked at; the table of measured loudness
per event is in the report back.

---

## 6. Interfaces (exact)

### 6.1 `audio/soundIds.ts` (ENGINE writes this verbatim, first)

```ts
/** The soundscapes: the World map's own theme and the 14 lands of world/graph.ts (agreement.test.ts checks the ids). */
export const SOUND_LANDS = [
  "world", "jungle", "reef", "sky", "desert", "mountains", "savanna", "polar", "space",
  "waterfall", "orchard", "town", "grove", "canyon", "wetlands",
] as const;
export type SoundLandId = (typeof SOUND_LANDS)[number];

/** Every sound effect the game asks for (docs/plans/specs/audio-music-sfx.md section 1.7). */
export const SFX_EVENTS = [
  "tap", "page", "travel", "pickup", "snap", "return", "correct", "tryAgain", "celebrate", "reward", "guide",
] as const;
export type SfxEvent = (typeof SFX_EVENTS)[number];

/** The two pre-rendered musical cues each land has (MUSIC renders them, effects play them). */
export const CUES = ["celebrate", "reward"] as const;
export type CueId = (typeof CUES)[number];
```

### 6.2 `audio/sfx/types.ts` (SFX owns; ENGINE imports)

```ts
import type { CastId } from "../../game/characters/types";
import type { CueId, SfxEvent, SoundLandId } from "../soundIds";

/** What the engine knows when it asks for an effect. */
export interface SfxContext {
  land: SoundLandId;       // the palette: the scene's land; for travel, the destination
  calm: boolean;
  variant: 0 | 1 | 2;      // round-robin per event, from the engine
  count?: number;          // snap: slots occupied after the drop (1-based)
  pan?: number;            // -0.4..0.4, from the piece's x position
  cast?: CastId;           // guide: whose sting
}

export type TimbreId =
  | "marimba" | "xylophone" | "kalimba" | "glass" | "chime" | "bell" | "musicBox" | "celesta"
  | "flute" | "woodFlute" | "pluck" | "harp" | "softPiano" | "steelPluck" | "vibes" | "drop" | "wood";

export type MaterialId =
  | "paper" | "leaf" | "bubble" | "breeze" | "sand" | "snow" | "grass" | "ice" | "sparkle"
  | "drip" | "wood" | "petal" | "pebble" | "splash";

/** Seconds; sustain is a level 0..1. */
export interface Envelope { attack: number; hold: number; decay: number; sustain: number; release: number }

export interface ToneLayer {
  kind: "tone";
  at: number;              // seconds after the event starts
  timbre: TimbreId;
  midi: number;            // pitch; must be in the land's scale unless free
  free?: boolean;          // a sound-like pitch (drops, bubbles), never a tonal answer
  glide?: { toMidi: number; time: number };
  duration: number;        // seconds before the release starts
  gainDb: number;          // the layer's peak in dBFS, before the bus
}
export interface NoiseLayer {
  kind: "noise";
  at: number;
  color: "white" | "pink" | "brown";
  filter: { type: "lowpass" | "bandpass" | "highpass"; hz: number; q: number; toHz?: number; time?: number };
  env: Envelope;
  gainDb: number;
}
export interface CueLayer { kind: "cue"; at: number; cue: CueId; gainDb: number }
export type SfxLayer = ToneLayer | NoiseLayer | CueLayer;

export interface Recipe {
  event: SfxEvent;
  layers: readonly SfxLayer[];
  lengthSec: number;       // when the last layer has fully released
  lowpassHz?: number;      // whole-recipe tone control (calm mode)
  pan: number;
}

export interface LandSfxPalette {
  land: SoundLandId;
  tonicMidi: number;                 // = section 1.2 tonicMidi
  countScale: readonly number[];     // five rising semitone offsets from the tonic (section 1.7)
  timbre: TimbreId;
  material: MaterialId;
  travelColour: { lowHz: number; highHz: number };
  arrival: readonly number[];        // = section 1.2 motif head
}

export interface VoiceHandle { endsAt: number; stop(at?: number): void }

// audio/sfx/index.ts exports exactly these (signatures):
export type SfxFor = (event: SfxEvent, ctx: SfxContext) => Recipe | null;     // pure, deterministic; null = silent here
export type PlayRecipe = (
  ac: BaseAudioContext, out: AudioNode, recipe: Recipe, when: number,
  cues: Partial<Record<CueId, AudioBuffer>>,
) => VoiceHandle;                                                              // Web Audio realtime renderer
export type RenderRecipe = (recipe: Recipe, sampleRate: number) => Float32Array[]; // pure reference renderer (tests, previews; cue layers render silent)
// export const sfxFor: SfxFor; export const playRecipe: PlayRecipe; export const renderRecipe: RenderRecipe;
// export const SFX_PALETTES: Readonly<Record<SoundLandId, LandSfxPalette>>;
```

### 6.3 `audio/musicManifest.ts` (MUSIC owns; ENGINE imports) and `public/audio/music/manifest.json`

```ts
import { z } from "zod";
import { SOUND_LANDS } from "./soundIds";

const encodedFile = z.object({
  path: z.string().regex(/^audio\/music\/[a-z]+\/[a-z0-9_]+\.[0-9a-f]{8}\.(webm|m4a)$/), // relative to public/ and BASE_URL
  bytes: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
const files = z.object({ webm: encodedFile, m4a: encodedFile });

/** A seamless loop: [loopStartFrame, loopStartFrame + loopFrames) at 48 kHz, with marginFrames either side in the file. */
export const loopSchema = z.object({
  files,
  channels: z.literal(2),
  fileFrames: z.number().int().positive(),            // = loopFrames + 2 x marginFrames
  loopStartFrame: z.number().int().positive(),        // = marginFrames
  loopFrames: z.number().int().positive().refine((n) => n % 192 === 0, "loopFrames must be a multiple of 192"),
  lufs: z.number(),
  truePeakDb: z.number(),
  lra: z.number(),
});
export const cueSchema = z.object({
  files,
  channels: z.literal(2),
  frames: z.number().int().positive(),
  shortTermMaxLufs: z.number(),
  truePeakDb: z.number(),
});
export const landMusicSchema = z.object({
  id: z.enum(SOUND_LANDS),
  tonicMidi: z.number().int().min(60).max(71),
  scale: z.array(z.number().int().min(0).max(11)).min(5),
  meter: z.enum(["4/4", "3/4", "6/8"]),
  bpm: z.number().min(60).max(100),                    // per beat; 6/8 counts dotted quarters
  loopBars: z.number().int().positive(),
  areaBars: z.number().int().positive(),
  activityProfile: z.enum(["music", "quiet"]),
  bed: loopSchema,
  motif: loopSchema,
  ambience: loopSchema,
  areas: z.record(z.string(), loopSchema),             // place id -> area motif loop; {} for "world"
  cues: z.object({ celebrate: cueSchema, reward: cueSchema }),
});
export const musicManifestSchema = z.object({
  version: z.literal(1),
  sourceRate: z.literal(48000),
  marginFrames: z.literal(24000),
  sheetsHash: z.string().regex(/^[0-9a-f]{64}$/),
  lands: z.record(z.enum(SOUND_LANDS), landMusicSchema),
  totals: z.object({ webm: z.number().int(), m4a: z.number().int() }),
  credits: z.array(z.string()).min(1),
});
export type MusicManifest = z.infer<typeof musicManifestSchema>;
export type LandMusic = z.infer<typeof landMusicSchema>;
export type LoopFile = z.infer<typeof loopSchema>;
// The keys of `cues` are CUES from ./soundIds.
```

`public/audio/music/report.json` (MUSIC; read by its own test and the notebook): per land and stem
`{ lufs, shortTermMax, momentaryMax, truePeakDb, lra, clippedSamples, cycleDiff, seamStep: [offset0, offset1056, offset2112], seamRmsDeltaDb, seamCentroidDelta, longestSilenceSec, speechBandShare, tickRuns, bytes: { webm, m4a } }`
plus `sheetsHash` and `generatedAt`.

### 6.4 The engine facade (`audio/sound.ts`, ENGINE)

```ts
import type { CastId } from "../game/characters/types";
import type { SfxEvent, SoundLandId } from "./soundIds";

export type AudioScene =
  | { kind: "silent" }                                     // name screen: narration only
  | { kind: "quiet" }                                      // grown-ups: effects only
  | { kind: "world" }
  | { kind: "land"; land: SoundLandId; aside?: boolean }   // aside: journal, My Jungle, story moment (-3 dB)
  | { kind: "area"; land: SoundLandId; place: string };

export interface SoundPrefs { music: number; effects: number; calm: boolean } // effective bus levels 0..1 (0 = off)

export function setSoundPrefs(prefs: SoundPrefs): void;
export function setAudioScene(scene: AudioScene): void;
export function playSfx(event: SfxEvent, opts?: { count?: number; pan?: number; cast?: CastId; to?: SoundLandId }): void;
export function holdVoice(expectedMs?: number): () => void;   // duck now; the returned function releases (idempotent)
export function previewSound(kind: "music" | "effects"): void;
```

The master level keeps coming from `audio/volume.ts` (`setMasterVolume`, `onMasterVolume`), unchanged.

### 6.5 The scene tap (`interaction/scene.ts`, ENGINE)

```ts
export type SceneTap = (ev: SceneEvent, scene: Scene) => void;
/** One app-wide listener for every scene's events (the sound effects). Null removes it. */
export function setSceneTap(tap: SceneTap | null): void;
// emit() calls the tap after the scene's own listeners, also when the scene has none.
```

### 6.6 Settings (`settings/settings.ts`, ENGINE)

The four fields and schema lines of 2.4; `DEFAULT_SETTINGS` gains `music: true, musicVolume: 0.6,
effects: true, effectsVolume: 0.8`.

### 6.7 Music sheet format (`scripts/music/sheets/<land>.json`, MUSIC-internal)

```json
{
  "land": "jungle",
  "sound": "Birdsong, a soft marimba, frogs at the pond.",
  "tonicMidi": 65, "scale": [0, 2, 4, 7, 9], "meter": "4/4", "bpm": 80,
  "loopBars": 8, "areaBars": 4, "activityProfile": "music",
  "progression": ["I", "vi", "IV", "V"],
  "reverb": { "roomSize": 0.45, "level": 0.35 },
  "bed": [
    { "program": 89, "role": "pad", "octave": 3, "velocity": 40 },
    { "program": 32, "role": "bass", "octave": 2, "velocity": 50, "pattern": "1-3" },
    { "drum": 70, "role": "shaker", "velocity": 35, "pattern": "varied" }
  ],
  "motif": { "program": 12, "octave": 5, "head": [7, 9, 12, 9, 7], "form": "A A' B A''", "breath": [1, 1, 0] },
  "areas": {
    "number_meadow": { "program": 13, "octave": 6, "density": 0.75, "articulation": "staccato" }
  },
  "ambience": {
    "loopSeconds": 27.2,
    "layers": [
      { "kind": "birds", "perMinute": 30, "bandHz": [2000, 5000], "levelDb": -38 },
      { "kind": "frogs", "perMinute": 8, "bandHz": [300, 600], "levelDb": -40 },
      { "kind": "leaves", "bandHz": [4000, 9000], "levelDb": -46 }
    ]
  },
  "cues": { "celebrate": { "seconds": 2.4 }, "reward": { "seconds": 3.4 } }
}
```

`tonicMidi`, `scale`, `meter`, `bpm`, `loopBars`, `areaBars`, `activityProfile` and `motif.head` must equal
the 1.2 table; every place of the land (`story/lands.ts`, charted included) needs an `areas` entry.

### 6.8 Diagnostics attributes

As listed in 2.7; e2e depends on exactly those names.

---

## 7. Risks and follow-ups

- **Taste.** Loops may still feel repetitive or a timbre may grate on a cheap speaker. Tyler's listening (4.4)
  is the only real gate; the sheets make any change a re-render of one land.
- **iOS specifics, unverified here:** the session type behaviour (`navigator.audioSession`, Safari 17+), the
  "interrupted" state after a call, and whether Android WebView sends `pause`. Device tests by Tyler.
- **Narration volume on iOS** is fixed by the OS (pre-existing). Possible later fix: route the narration
  element through a `MediaElementAudioSourceNode` into the voice bus, after a device test.
- **Memory on the oldest tablets:** the 24 kHz default keeps a land under 17 MB; if a device still struggles,
  drop the land motif while in an activity (bed + area motif only).
- **Godot build:** not in scope. The rendered loops could be exported as OGG for `godot/` later.
- **Reading activities:** none play yet; their "quiet" profile is decided now so they open correctly.

---

## 8. References

- Koolidge, L. and Holmes, R. M. (2018). Piecing it together: the effect of background music on children's
  puzzle assembly. *Perceptual and Motor Skills*. https://pubmed.ncbi.nlm.nih.gov/29316872/ (instrumental
  music helped preschoolers; music with lyrics did not)
- Quan et al. (2022). Slow tempo music preserves attentional efficiency in young children. *Attention,
  Perception, and Psychophysics*. https://link.springer.com/content/pdf/10.3758/s13414-022-02602-3.pdf
- Masked speech recognition in school-age children (review).
  https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6733920/ ; and a review in *Frontiers in Psychology* (2019),
  https://www.frontiersin.org/articles/10.3389/fpsyg.2019.01981/full (children need about 3 dB more SNR in
  speech-shaped noise and about 7 dB more against two-talker speech than adults)
- Classroom acoustics and children's listening (ANSI/ASA S12.60 context):
  https://pubs.asha.org/doi/10.1044/2019_AJA-19-0010
- Dialogue-to-background ratio and intelligibility (BBC/Mathers and successors):
  https://pubs.asha.org/doi/10.1044/2026_JSLHR-25-00127 ;
  https://salford-repository.worktribe.com/OutputFile/1486952
- Game loudness practice (Sony ASWG-R001 via Audiokinetic: -24 LUFS console, -18 LUFS mobile):
  https://audiokinetic.com/en/mastering-a-game-with-wwise-part1
- Audio Session API: https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API ; Web Audio muted by
  the ringer switch: https://bugs.webkit.org/show_bug.cgi?id=237322
- AudioContext "interrupted" on iOS: https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/state ;
  https://bugs.webkit.org/show_bug.cgi?id=263627
- WebM/Opus in Safari: https://bugs.webkit.org/show_bug.cgi?id=238546 ;
  https://bugs.webkit.org/show_bug.cgi?id=245428
- OfflineAudioContext (decode-time resampling):
  https://developer.mozilla.org/docs/Web/API/OfflineAudioContext/OfflineAudioContext
- Designing apps for kids (essential sounds only, positive feedback after mistakes, sound plus visual):
  https://developers.google.com/building-for-kids/designing-engaging-apps
- Persuasive design and young children (Radesky): https://www.michiganmedicine.org/health-lab/design-tricks-commonly-used-monetize-young-childrens-app-use
- FluidR3_GM licence: `/usr/share/doc/fluid-soundfont-gm/copyright` in this container (MIT, Frank Wen).
