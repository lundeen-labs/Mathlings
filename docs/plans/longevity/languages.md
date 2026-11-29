# Languages and reach

Research, 2026-11-29. Status: proposal for Tyler, nothing built. Scope: which languages first, an i18n
architecture for this codebase, voice packs per language, what does not translate, right-to-left later,
fonts per script, and what each language costs. Tyler: *"I would love for this game to blow up and stay
around for years."* This document is about the part of that which depends on language.

`docs/plans/specs/voicepacks.md` did not exist when this was written. Section 3.4 is a self-contained voice
pack design. If that spec appears, merge this section into it.

How facts were checked: every web fact below comes from a web search result in this session. Page fetches
were blocked by the session network (nces.ed.gov, census.gov and huggingface.co did not resolve), so most
facts rest on the search engine's quotes of the primary page, not on a full read of it. Section 10 lists what
could not be verified. Repo numbers were measured in this checkout (commit `0f9d9fb` and later).

## 0. The answer in short

1. **Spanish first, as Latin American Spanish (`es-419`) aimed at US families.** Spanish is the home language of
   76.4% of US English learners (4.0 million children, fall 2021). It has 520 million native speakers worldwide.
   Mexico is one of the five largest app download markets. Khan Academy Kids, the closest free rival, is still
   an English-only app.
2. **Build the language layer before translating anything.** Today every child-facing line is an English template
   literal. One spoken string serves as both caption and speech. Line ids carry no language. The device voice
   only looks for English voices. These are cheap to fix now. They get expensive once there are two languages
   and 60 places.
3. **Translate about 240 messages, render about 6,400 lines.** Translation cost grows with the number of copy
   templates. Recording cost grows with the number of activity items. Plan them separately.
4. **Every line has two forms: what is shown and what is said.** The shown form keeps digits and symbols. The
   said form spells out numbers with the correct gender ("veintiuna conchas", not "veintiún conchas") and says
   the operators in words. Text-to-speech never sees "−" or "=". 254 current lines contain U+2212.
5. **One voice pack per language and per land, downloaded when needed.** Today's English set is about 150 MB at
   the current bitrate. A full world in one language could reach 0.5 to 1.5 GB. One app-wide sprite per language
   cannot work.
6. **The reading lands do not translate.** Phonics is specific to each language. Spanish reading starts from
   vowels and syllables (Texas TEKS SLAR, Common Core en Español). Spanish ships math first. Spanish reading
   becomes its own curriculum later.
7. **Then Brazilian Portuguese, then French.** They reuse the Spanish grammar machinery (plural, gender). Arabic
   is the first right-to-left language, and only after the layer has proven itself on three left-to-right
   languages.

## 1. Which languages first

### 1.1 United States

| Fact | Number | Source |
|---|---|---|
| English learners (ELs) whose home language is Spanish, fall 2021 | 4.0 million, 76.4% of all ELs, 8.4% of all public school students | NCES, [English Learners in Public Schools](https://nces.ed.gov/programs/coe/indicator/cgf/english-learners-in-public-schools) and [Digest Table 204.27](https://nces.ed.gov/programs/digest/d23/tables/dt23_204.27.asp) |
| Next home languages of ELs, fall 2021 | Arabic 2.5% (130,917), Chinese 1.8% (95,584), Vietnamese 1.4% (75,070) | Same Digest table, read through a machine-translated copy the search returned |
| School-age children speaking a language other than English at home, 2021 | about 21%; 5% also had difficulty speaking English | [childstats.gov FAM5](https://www.childstats.gov/americaschildren23/family5.asp) |
| Of children 5 to 17 who speak another language at home, share speaking Spanish (ACS 2018-2022) | 70.0%, and 79.8% of them speak English "very well" | [Census Bureau release](https://census.gov/newsroom/press-releases/2023/language-at-home-acs-5-year.html) |
| Mexican-origin share of US Hispanics | 60% in 2021, 57% in 2024 | Pew Research, [facts on Mexican-origin Latinos](https://www.pewresearch.org/race-and-ethnicity/fact-sheet/us-hispanics-facts-on-mexican-origin-latinos/) and later Pew estimates, as quoted by search |
| Hispanic parents who want help finding good educational media (682 parents surveyed) | about 80%. Spanish-dominant, lowest-income homes had the least device and internet access | Lee and Barron, [Aprendiendo en casa](https://joanganzcooneycenter.org/?p=12487), Joan Ganz Cooney Center, 2015 |

What the numbers say for design:

- **One language covers three quarters of the need.** No other US home language is above 3% of ELs.
- **Most Spanish-speaking children are bilingual**, but many of their parents are Spanish-dominant. The
  child-facing layer needs Spanish so the child learns math in a language they understand. The grown-up area
  needs Spanish so the parent trusts the app and can co-play. A "hear it in English" tap serves children
  who will be tested in English at school (section 8, recommendation 4).
- **Mexican Spanish vocabulary and accent fit most US families.** A neutral Latin American catalog
  (`es-419`) avoids words particular to Spain (section 4.6).

### 1.2 The world

| Fact | Number | Source |
|---|---|---|
| Spanish speakers, 2025 | 635.7 million potential speakers, 520 million native | Instituto Cervantes, *El español en el mundo 2025*, as [reported by Euronews](https://es.euronews.com/2025/10/28/el-espanol-suma-30-millones-de-hablantes-y-alcanza-los-635-millones-en-el-mundo) |
| Top app download markets, Nov 2024 to Nov 2025, both stores | India (19.1 billion), US (12.6 billion), then Brazil, Indonesia, Mexico | [AppTweak](https://www.apptweak.com/en/reports/app-downloads-by-country?lang=en-US) |
| People without education in a language they understand | an estimated 40% (from Walter and Benson 2012) | UNESCO GEM Policy Paper 24, [If you don't understand, how can you learn?](https://reliefweb.int/report/world/if-you-don-t-understand-how-can-you-learn), 2016 |
| Students in low- and middle-income countries taught in a language they do not understand | nearly 37% | World Bank, [Loud and Clear](https://www.worldbank.org/en/topic/education/publication/loud-and-clear-effective-language-of-instruction-policies-for-learning), 2021 |
| World Bank principle | teach in the first language from early childhood through at least six years of primary, for academic subjects, not only reading | same |
| India, NEP 2020 | home language as the medium of instruction "until at least Grade 5" where possible (a recommendation, not a mandate) | [National Education Policy 2020](https://en.wikipedia.org/wiki/National_Education_Policy_2020) |
| Child-led tablet learning in the home language works at scale | Global Learning XPRIZE (2019): Kitkit School and onebillion, tested in Swahili with about 3,000 children in 170 Tanzanian villages; the Swahili reading rate rose from about 2% to 30% in 15 months, per the organizers | [XPRIZE](https://impactmaps.xprize.org/news/global-learning-xprize-two-grand-prize-winners), [EdSurge](https://edsurge.com/news/2019-05-15-the-5-year-15-million-global-learning-xprize-competition-is-over-here-s-who-won) |
| Game-based learning in conflict settings | War Child's Can't Wait to Learn: a cluster randomized trial in Uganda reports significantly larger literacy and numeracy gains than standard schooling (effect sizes not verified here) | [War Child](https://www.warchild.net/news/cwtl-becomes-evidence-based/), [trial registration ISRCTN11460734](https://www.isrctn.com/ISRCTN11460734) |

Competitors, for the gap: Khan Academy Kids' support answers and App Store listing say the app is English-only;
it has a shelf of Spanish books
([support page](https://khankids.zendesk.com/hc/en-us/articles/8666026875163-Spanish-books-Libros-en-español), undated).
ST Math is language-free. Todo Math ships 8 languages (`docs/research/competitors.md`) and is paid; its maker,
Enuma, also built Kitkit School, the XPRIZE co-winner, so the team that localizes best in this category is also the
one with the strongest evidence. A free, voice-first, mastery-based K-2 math game that is fully in Spanish,
grown-up area included, is an open position.

### 1.3 Candidates compared

Rank uses four tests: **need** (children not served in their language), **reach** (devices and markets), **cost**
(script, grammar and voices on top of Spanish), and **risk** (curriculum mismatch, trust).

| Rank | Language | Need and reach | Script and grammar load | Number words for place value | Local open voices (to verify per voice) | Notes |
|---|---|---|---|---|---|---|
| 1 | Spanish (`es-419`) | 76% of US ELs; Mexico top-5 market; 520M native | Latin, left to right; shipped Atkinson covers it. Noun gender, gendered adjectives, plural `one/many/other` | 11-15 opaque (once ... quince); 16-19 and 21-29 transparent (dieciséis, veintiuno) | Chatterbox Multilingual (MIT, 23 languages); Kokoro has ef_dora, em_alex, em_santa | US math is CCSS in either language |
| 2 | Portuguese (`pt-BR`) | Brazil top-3 market; about 215M people | Same machinery as Spanish; nasal vowels in reading | onze ... quinze opaque, dezesseis onward transparent | Chatterbox; Kokoro pf_dora, pm_alex, pm_santa | Brazil's BNCC finishes literacy by grade 2 |
| 3 | French (`fr`) | France, Canada, much of West and Central Africa | Same machinery; elision and liaison | 70, 80, 90 are vigesimal in France (soixante-dix, quatre-vingts); Belgium and Switzerland say septante, nonante | Chatterbox; Kokoro has one French voice (ff_siwis) | Needs a region split for number words |
| 4a | Indonesian (`id`) | Indonesia top-5 market | Latin, no grammatical gender, no plural inflection: the cheapest grammar | Transparent: sebelas (11), dua belas (12), dua puluh (20) | Not confirmed in Chatterbox's list (Malay may be); verify | Cheapest large market |
| 4b | Hindi (`hi`) | India, the largest download market | Devanagari (new fonts); verbs agree with the speaker's and listener's gender | 1-100 largely irregular words | Chatterbox `hi`; Kokoro has 4 Hindi voices | Many parents choose English-medium schools; NEP favours the home language |
| 6 | Arabic (`ar`) | Second US EL language; MENA; refugee education | Right to left; 6 plural forms; gendered "you"; number words take the opposite gender of the noun for 3-10 | Units are said before tens for 21-99 ("one and twenty"), the inversion pattern studied in German | Chatterbox `ar` | Diglossia: children speak a dialect but read Standard Arabic (section 5) |
| later | Mandarin, Vietnamese, Swahili | Large or high-impact | Han script / stacked diacritics (shipped Atkinson lacks them) / noun classes | All transparent for teens | Chatterbox has `zh` and `sw` | Mainland China distribution needs separate regulatory research |

Sources for this table are in sections 4 and 6. The Chatterbox language list is from its
[Hugging Face README](https://huggingface.co/ResembleAI/chatterbox/blob/main/README.md) as quoted by search
(it names Arabic, Chinese, Hindi and Swahili). Kokoro voices are from its
[VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

## 2. What this repo does today

Everything below works for English and blocks a second language. Measured in this checkout.

| Area | Where | Today | What a second language needs |
|---|---|---|---|
| Page language | `index.html:2` | `<html lang="en">` is fixed | `lang` follows the active language (WCAG 2.2 [3.1.1 Language of Page](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page) and [3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts)); screen readers choose pronunciation from it |
| Copy generators | `game/story.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `manipulatives/abstractSentence.ts`, `story/progress.ts`, `world/state.ts` | About 240 English template literals (about 2,000 words) interleaved with logic | Message ids with arguments, one catalog per language |
| Plurals | `game/story.ts` `plural(n, one, many)` | Two English forms | CLDR plural rules: Spanish, Portuguese and French have `one/many/other`, Arabic has six (`zero/one/two/few/many/other`); measured with `Intl.PluralRules` in Node |
| Operator words | `content/hintLibrary.ts` `opWord` | Returns `"plus"` / `"minus"` | Per-language words, and per-language phrasing of the whole sentence |
| Number words | `world/state.ts:89`, `rewards/rewardArt.tsx:18` | English tables 0-20 | Per-language spell-out with gender (section 3.3) |
| Shown vs said | hints have `speech` and `caption`; asks and praise use one string for both | Of 6,406 narration lines, 254 contain U+2212 ("10 − 1 = 9") and 1,560 contain "=" | A said form with words, so text-to-speech never guesses at symbols |
| Line ids | `audio/lineId.ts` | A hash of speaker and text only | Language in the hash for non-English lines. "6 + 4 = 10" is the same text in every language and must be different clips |
| Line list | `audio/lines.ts`, `scripts/narration/lines.json` | One list | One list per language |
| Sprite and manifest | `public/audio/narration.{json,webm,mp3}`, `narration-mouth.json`; precache globs in `scripts/narration/workbox.ts:33` | One file per kind, for the whole app | Per language and per land, fetched on demand (section 3.4) |
| Reference voices | `scripts/narration/voices.json`, `voice-credits.json`, `pick_voices.py` | LibriTTS-R readers, English only | Native readers per language, credited per language |
| Lip sync | Rhubarb 1.13 with its default PocketSphinx recognizer | English only | Rhubarb's `phonetic` recognizer (added in 1.9.0, less precise) for other languages ([README](https://github.com/wzpan/rhubarb-lip-sync)) |
| Device voice fallback | `audio/narration.ts:165` | `voice.lang.startsWith("en")` | The active language; and a rule that a language cannot be switched on before its voice pack is on the device (silence would break the app for a pre-reader) |
| Land copy | `story/lands.ts` | Child copy (`need`, `thanks`, `fact`, `catchphrase`, `sound`, `arrival`, `farewell`, `topic`, names: about 3,300 words) sits in the same objects as art direction (`stage`, `props`, `palette`, `ambient`: about 1,500 words) | Mark which fields are translated; art direction stays English |
| Writing rules | `story/story.test.ts:15` splits words with `/[^a-z]+/`; `:134` caps sentences at 14 words; `story/terms.ts` `BANNED_CHILD_WORDS` | ASCII-only, English-only | Unicode word split (`\p{L}`), a cap per language, a banned list per language (section 3.5) |
| Glossary | `story/terms.ts` `TERMS` | English child and grown-up words | This is already the seed of a translation glossary: add one column per language |
| Name line | `profile/nameLines.ts` | `"Welcome back, {name}!"` | The design (words before and after the name) works for Spanish. A literal translation does not: "Bienvenido" is masculine. Use neutral words ("¡Hola otra vez, {name}!") |
| Accessible labels | `scenes/*.ts`, `interaction/` (21 `a11yLabel`/announce sites) | English ("cell 3", "balance pan") | In the catalogs too; screen-reader users hear them |
| Fonts | `a11y/fonts/atkinson-{regular,bold}.woff2` | Regular covers Spanish, Portuguese, French, Polish and German; not Vietnamese, Arabic, Devanagari or Cyrillic. Bold is a 220-codepoint subset without ≠ ≤ ≥ or Polish and Turkish letters | Per-script fonts (section 6); bold subset widened before the Compare lands use ≤ ≥ |
| Tests and fit gate | `playwright.config.ts:23` `locale: "en-US"`; `npm run check:fit` | English only | A pseudo-locale run and one run per shipped language |
| Native shells | Android has no `locales_config.xml`; iOS `knownRegions = (en, Base)` | The OS per-app language setting cannot offer Spanish | Android 13 [per-app language](https://developer.android.com/guide/topics/resources/app-languages) config; iOS localizations declared |
| Godot | `npm run godot:data` exports `skills.json`, `story.json` | English | Export PO files; Godot reads PO natively, plurals included ([docs](https://docs.godotengine.org/en/4.5/tutorials/i18n/localization_using_gettext.html)) |

Things that already help:

- The story bible's writing rules (`docs/design/story-bible.md` §1, objective 3): short sentences, present tense,
  no idioms, one math word at a time. Copy written this way translates well.
- Process praise names the action, never the child ("You kept trying!"). In Spanish, Portuguese and French the
  action form is gender-neutral ("¡Seguiste intentando!"). An ability adjective would not be ("¡Qué listo!").
  The non-negotiable that protects learning also protects translation, in every language that marks gender on
  adjectives.
- Board numerals are SVG `<text>`, not baked into sprites (`game/art.tsx`, `manipulatives/BalanceScale.tsx`),
  so digits can change by region.
- The name feature already renders the words around the name as separate clips, so word order can differ.

## 3. An i18n architecture for this codebase

### 3.1 Three settings, not one

| Setting | What it decides | Examples | Stored |
|---|---|---|---|
| `language` | Every word shown and said | `en`, `es`, `pt-BR` | `settings` (Zod), on the device; not personal information |
| `region` | Notation and the real-world strands: thousands separator, decimal mark, digits, money, units, clock, first day of the week | `US`, `MX`, `ES`, `BR`, `EG`, `MA` | `settings`, defaulted from the language |
| `address` | The grammatical form used to speak to the child, only in languages whose "you" carries gender | Arabic, Hebrew, Hindi: girl / boy / neutral plural | `settings` on the device only, never in a backup sent anywhere; not needed for Spanish |

Why a separate region: `Intl.NumberFormat` gives "1,000" for `es-US`, `es-MX` and `es-419`, but "1000" for
`es-ES` and "1.000" for `pt-BR` (measured). `ar-EG` gives Eastern Arabic digits ("١٬٠٠٠"), `ar-MA` gives Western
digits ("1.000"). The Mountains land (base ten to 1000) and every money, measurement and time activity depend on
the region, not the language. A Spanish-speaking child in Texas learns US coins and inches. A child in Mexico City
learns pesos and centimetres.

When multi-child profiles ship (story bible feature 14), `language` moves to each child. Siblings in one family
often differ in their stronger language.

### 3.2 Messages and catalogs

- **A new flat domain `i18n/`**, inside the two-level rule: `i18n/locale.ts` (types, picking the language,
  fallbacks), `i18n/format.ts` (formats a message into its shown and said forms), `i18n/spell.ts` (number words
  per language), `i18n/<lang>/*.json` (catalogs by domain: `story`, `hints`, `corrections`, `world`, `ui`,
  `grownups`, `a11y`), and `i18n/<lang>/lexicon.json` (nouns for pieces, with forms and gender).
- **ICU MessageFormat 1 syntax** (`plural`, `select`, `selectordinal`) for the catalogs. It is what translation
  tools support today. [MessageFormat 2.0](https://blog.unicode.org/2025/03/unicode-cldr-47-release-messageformat-2.html)
  became stable in CLDR 47 (13 March 2025) and adds custom functions, which would suit spelled-out numbers. Its
  tool support is young. Revisit in 2027. The formatter stays behind `i18n/format.ts`, so changing it later
  touches one file.
- **The copy functions keep their logic.** `storyFor`, `hintsFor` and `praiseFor` still decide which message
  fits an item, its tier and its guide. They stop holding English. Instead of
  `` `Put ${n} ${plural(n, "dot", "dots")} in the ten-frame.` `` they return
  `msg("ask.ten_frame.pictorial", { n, piece: "dot" })`. Pure functions stay pure and unit-tested.
- **Each message carries context for the translator**: who says it (`speaker`), its kind (ask, praise, hint,
  correction, story, world), what is on screen at that moment, a length limit for buttons, and the
  [CPA](../../superpowers/specs/2026-05-28-mathlings-design.md) tier. A translator who knows that Rhythm the
  frog says this while the child hops on lily pads writes a better line.
- **The lexicon holds the pieces.** Spanish `banana` is `{ one: "plátano", other: "plátanos", gender: "masculine" }`
  and `shell` is `{ one: "concha", other: "conchas", gender: "feminine" }`. A message selects on the gender
  argument, so "un plátano" and "una concha" both come out right.
- **English goes first, and must not change.** Step one moves today's strings into `i18n/en/` and proves with the
  existing tests that every English output, and every narration id, is byte-identical. Only then does a second
  catalog arrive.
- **Library.** Default: FormatJS (`@formatjs/intl` with ASTs precompiled at build time by `@formatjs/cli`). It
  follows ECMA-402, runs in Node (needed by `scripts/narration/export-lines.mjs`) and is read by the common
  translation tools. Alternatives: Lingui (compile-time, ICU), Paraglide JS (compiles each message into a typed,
  tree-shakeable function; [repo](https://github.com/opral/paraglide-js)). Any choice must pass the CI bundle
  budget. Today `intl-messageformat` is in `node_modules` only through Lighthouse, not in the app.

### 3.3 Two forms of every line: shown and said

`i18n/format.ts` returns `{ display, speech }` for every message.

- **`display`** uses digits and symbols, formatted for the region: "6 + 4 = 10", "1,000".
- **`speech`** spells every number in words, with the gender of the counted noun, and says each operator as a
  word ("seis más cuatro es igual a diez"). It is the text that is hashed, rendered and lip-synced, and the
  text the device voice reads. Text-to-speech front ends guess at digits and symbols, and the guess is often
  wrong for agreement. The Real Academia's rule is "veintiuna páginas", not "veintiún páginas"
  ([DPD, cardinales](https://www.rae.es/dpd/cardinales)). An engine reading "21 páginas" cannot know.
- **`i18n/spell.ts`**, one small function per language for 0 to 1000 and ordinals 1st to 10th: the K-2 range.
  It is checked against CLDR's rule-based number format (RBNF) data, which has Spanish
  `spellout-cardinal-masculine` and `spellout-cardinal-feminine` rule sets
  ([cldr-users thread on es.xml](https://corp.unicode.org/pipermail/cldr-users/2016-November/000528.html)).
  Generate the expected words once with ICU, offline, and check them in as test fixtures. No runtime dependency.
- **The same split feeds captions.** A Spanish caption shows "6 + 4 = 10" while Pip says it in words. The child
  links the spoken words to the symbols, which is the abstract tier of CPA.

### 3.4 Voice packs per language

**Lines.** `allNarrationLines(language)` enumerates per language. `narrationLineId(text, speaker, language)`
adds the language to the hash for every language except English, so the 4,681 English clips already rendered
keep their ids and their cache.

**Files.** `scripts/narration/<lang>/lines.json`, `voices.<lang>.json`, `voice-credits.<lang>.json`, and output
packs `public/audio/<lang>/<pack>.{webm,mp3,json}` plus `<pack>-mouth.json`, where a pack is one land
(`jungle`, `reef`, ...) or `common` (World, name lines, grown-up prompts). A child downloads the packs of the lands
they can open, in the language they use.

**Rendering.**

- Engine: Chatterbox Multilingual, MIT per its model metadata
  ([Resemble AI](https://resemble.ai/introducing-chatterbox-multilingual-open-source-tts-for-23-languages)).
  One Resemble page says Chatterbox is "no longer offered as commercial paid products", which does not withdraw
  the MIT grant. Check the repository's LICENSE file before the first Spanish render. Kokoro (Apache-2.0) is the
  fallback engine, with three Spanish voices.
- Reference voices: native speakers, not English readers speaking Spanish. Chatterbox can clone a reference
  voice into another language, which would keep each animal's voice across languages. The child would also hear
  the English reader's accent. For trust with Spanish-speaking parents, the accent must be native. Match each
  animal's Spanish reader to its English reader's pitch (`voice-credits.json` already records it), so Beaker
  still sounds like Beaker. Sources, in order of preference: consented, paid voice actors recorded for Mathlings;
  then [Multilingual LibriSpeech](https://www.openslr.org/94) (CC BY 4.0, from public-domain LibriVox readings,
  with Spanish, Portuguese and French subsets), following the LibriTTS-R practice already in `pick_voices.py`.
- The cartoon pass (`toon.py`, Praat PSOLA) works on any language. It is pitch and formant math with no
  language model.
- Lip sync: Rhubarb `--recognizer phonetic` for non-English clips.
- **Automatic checking of every clip**: transcribe each rendered clip with Whisper (MIT, code and weights,
  [repo](https://github.com/openai/whisper)) on the GPU machine. Compute the word error against the `speech` text
  and record Whisper's detected language. Clips with any word error or the wrong detected language go to a native
  listener. The rest get a sampled listen. Output `qa.<lang>.json`, checked in with the manifest.

**Bitrate.** The sprite is Opus at 32 kbps from 24 kHz audio (`render.py:42-47`). The Opus RTP spec lists 16-20
kbps as the sweet spot for wideband speech and 28-40 kbps for fullband ([RFC 7587](https://datatracker.ietf.org/doc/rfc7587)).
Xiph says 24 kbps should give fullband ([recommended settings](https://wiki.xiph.org/Opus_Recommended_Settings)).
A blind listening test of the cartoon voices at 24 kbps and 20 kbps is worth one afternoon: 24 kbps cuts every pack
by a quarter.

**Delivery per platform.**

| Platform | How a pack arrives | Limits |
|---|---|---|
| Web and installed PWA | The service worker caches only the active language's packs for open lands (`workbox.ts` gains a language) | Browser storage quota |
| Android (Capacitor) | [Play Asset Delivery](https://developer.android.com/guide/playcore/asset-delivery) packs per language and land, `on-demand`, so an English install never carries Spanish | 512 MB per fast-follow or on-demand pack, 1 GB for all install-time packs, 2 GB for all packs, 50 packs (page undated) |
| iOS (Capacitor) | Apple's Background Assets with Apple-hosted packs. Apple called On-Demand Resources a legacy technology to migrate from ([WWDC25 session 325](https://developer.apple.com/videos/play/wwdc2025/325)) | 200 GB of Apple hosting included in the developer membership (same session) |
| Godot desktop | Bundled; the Godot build stays Jungle-only | none in practice |

The Android build today carries narration inside the APK (`scripts/mobile/prune-native-audio.mjs`). That works
for one language and one land. It stops working at two languages or about four lands.

**Switching language** happens in the grown-up area: choose a language, see the download size, download the packs
for the lands that are open, then switch. Until the packs are on the device the app stays in the current language.
A pre-reader must never land in a silent app.

**Device voice fallback.** `pickVoice(voices, language)` keeps the on-device-only rule, so text never leaves the
device. It also covers the gap while a new batch of lines is waiting for its render, as the reef batch does now.

### 3.5 Gates per language

- **Complete or not shipped.** Every child-facing message exists in every shipped language, or the build fails.
  A child never sees a mixed-language screen. Grown-up-only strings may fall back to English during a beta,
  behind a flag.
- **Writing rules per language.** `story.test.ts` splits words with `\p{L}`, takes the sentence cap from the
  language (Spanish needs a few more function words than English; start at 16 and let the reviewer set it), and
  reads a banned list per language: rank and failure words ("nivel", "puntos", "racha", "misión", "incorrecto",
  "fallaste"); ability praise ("inteligente", "listo", "lista", "genio"); gendered words addressing the child
  ("bienvenido", "bienvenida", "cansado", "cansada"); Spain-only forms ("vosotros", "vale", "coger").
- **A sample sheet per message.** A test prints every message with edge arguments (1, 2, 11, 16, 21, 100, each
  noun gender) into a file the reviewer reads. Agreement mistakes hide in "21 conchas", not in "7 conchas".
- **Text expansion.** Short strings grow by 200-300% in translation, long ones by about 30%
  ([W3C, Text size in translation](https://www.w3.org/International/articles/article-text-size)). Run the
  Playwright suite and `check:fit` (6 phone sizes) in a pseudo-locale like Android's `en-XA`: accented,
  lengthened, bracketed text ([Android pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales)).
  Buttons keep their 56 px targets with the longest string.
- **Accessibility per language.** The axe suite checks that `html[lang]` matches, and that any embedded phrase in
  another language carries its own `lang` (the bilingual tap, section 8).
- **Narration in sync per language.** `audio/lines.test.ts` gains the language. The pending-batch rule
  (`2090065`) applies per language.

### 3.6 Store, legal and grown-up text

- **Store listings.** Play Console offers free machine translation into 29 languages, which Google states is not
  reviewed by humans, and paid human translation ([Play Console help](https://support.google.com/googleplay/android-developer/answer/9844778?hl=en)).
  Use human translation and Spanish screenshots. Store listing experiments can test the Spanish listing. On the
  App Store, a Spanish (Mexico) localization is indexed in the US storefront according to an ASO guide
  ([AppTweak](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store?format=md));
  Apple's own table was not retrieved. Xcode calls Latin American Spanish `es-419` while App Store Connect calls
  it Spanish (Mexico) ([developer forum](https://developer.apple.com/forums/thread/727207)).
- **Privacy policy and grown-up disclosures in each shipped language.** Mathlings collects no personal information,
  so most COPPA duties do not arise. The amended rule took effect on 23 June 2025, with general compliance from
  22 April 2026 ([Federal Register](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule)).
  Parents still read what the app does and does not do. The FTC's policy on foreign-language advertising
  ([16 CFR 14.9](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-A/part-14/section-14.9)) is read by
  FTC commissioners as requiring disclosures in the language of the target audience. Mathlings has no ads, but
  the principle is the one parents expect: a Spanish app explains itself in Spanish.
- **Credits keep their license wording** (CC BY attributions for voices and datasets), with a translated line
  beside them.
- **The parental gate** (a × b) is digits plus one sentence. Translate the sentence, and keep the gate as hard for
  a child in every language.

### 3.7 Godot

`npm run godot:data` also writes `godot/data/i18n/<lang>.po` from the same catalogs, and the GDScript copy calls
`tr()` and `tr_n()`. Godot's web export has no screen reader, so the React app stays the accessible build in every
language. Low priority: do it when Spanish ships on the web.

## 4. What does not translate directly

### 4.1 The reading lands

Word Waterfall, Alphabet Orchard and Storybook Town are built on English phonics: Common Core RF.K and RF.1
(`story/lands.ts:821-1149`): rhymes, long and short vowels, digraphs like "sh", sight words. None of it carries
over.

- **Spanish reading is syllable-first.** The Texas Spanish Language Arts and Reading standards say the syllable is
  "a more critical unit of phonological awareness than in English because of the consistent phoneme-grapheme
  correspondence" ([19 TAC §128.2](https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-128-2)).
  Kindergarten expectations: identify syllables in spoken words, blend and segment them, identify first and last
  sounds, manipulate syllables. California's [Common Core en Español](https://commoncore-espanol.sdcoe.net/Books)
  (San Diego County Office of Education, 2012) adds a "linguistic augmentation" for Spanish-specific foundational
  skills.
- **Shallow orthographies are learned faster.** Across 13 European orthographies, most children read accurately
  by the end of their first school year; English progressed at less than half the rate of the shallow
  orthographies, and French, Portuguese and Danish were also slower (Seymour, Aro and Erskine 2003,
  [British Journal of Psychology](https://discovery.dundee.ac.uk/en/publications/foundation-literacy-acquisition-in-european-orthographies/)).
  A Spanish reading land should be shorter and paced differently.
- **What Spanish reading needs instead:** the five vowels; open syllables (ma, me, mi, mo, mu); inverse and
  closed syllables (al, en; bra, pla); the digraphs ch, ll, rr, qu, gu; the silent h; b and v, c, s and z, which
  sound the same in Latin America; the written accent. "Long and short vowels" do not exist in Spanish.
  "Sight words" matter much less.
- **Portuguese:** Brazil's BNCC puts phonological awareness and letter knowledge in grades 1 and 2 and finishes
  literacy by grade 2 ([Nova Escola](https://novaescola.org.br/bncc/conteudo/40/o-que-a-bncc-propoe-para-a-alfabetizacao)).
  Nasal vowels (ã, õ) and the digraphs lh, nh and ch come in.
- **Arabic:** letters change shape by position, beginners read with short-vowel marks, and children read
  Standard Arabic while speaking a dialect. The distance between the two affects early reading
  (Saiegh-Haddad, [Applied Psycholinguistics](https://cambridge.org/core/journals/applied-psycholinguistics/article/early-literacy-in-arabic-an-intervention-study-among-israeli-palestinian-kindergartners/92B5B4C0484D9F42D882423E87F4D279)).
- **Isolated sounds are hard for text-to-speech.** Reading lands in every language need single phonemes and
  syllables (/m/, "ma"). A neural voice tends to add a vowel to a stop consonant. Plan to record letter sounds and
  syllables with a person, and treat engine output as a draft. This is a hypothesis to test on the English reading
  lands first; it was not verified in a source.

Consequence: each reading land is a curriculum per language, with its own skills (`reading.es.*`) in the skill
graph, its own activities and its own recordings. Spanish math ships first. Until a Spanish reading land exists,
the reading lands show in English with the label "Reading in English". A bilingual child can still play them.

### 4.2 Number words and math talk

- **Teens are opaque in English.** Children whose number words show tens and ones build numbers with tens blocks
  more often: Korean and Japanese children did, American children more often used single units (Miura and
  colleagues 1988; the 1994 six-country follow-up in the *International Journal of Behavioral Development*;
  [review](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00740/full)). A 2015 study
  found no difference in kindergartners, so the effect is real but contested.
- **Inversion causes errors.** In German, 40-50% of first graders' errors writing two-digit numbers are digit-order
  inversions ("vierundzwanzig", four-and-twenty); in English it is under 10%, and English children make more
  errors with teens (Göbel and colleagues,
  [White Rose eprints](https://eprints.whiterose.ac.uk/181380/1/6929_Article_63081_2_10_20211130.pdf)).
  Arabic also says units before tens from 21 to 99.
- **Per language:** Spanish 11-15 are opaque (once, doce, trece, catorce, quince), 16-19 say "ten and six"
  (dieciséis), 21-29 are one word (veintiuno), and from 31 the "y" shows the parts (treinta y uno). French says
  70 as sixty-ten, 80 as four-twenties and 90 as four-twenties-ten, except in Belgium and Switzerland. Indonesian,
  Swahili teens, Mandarin and Vietnamese are transparent.
- **What changes in Mathlings:** Tower Cliffs' teen-number hints ("13 is 10 and 3") stay true in every language,
  but the words do not carry the help. In Spanish the hint must say "trece es diez y tres" and let the rods show
  it. For 16-19 it can lean on the word itself. A French place-value land needs extra care around 70-99. Hints
  are written per language by a math educator, not translated sentence by sentence.
- **Math talk differs.** "Count on" and "count back", "take away", "make ten", "equals", "the missing part": each
  language has its classroom words. US bilingual classrooms say "sumar", "restar", "es igual a", "decenas y
  unidades". Mexican textbooks may phrase things differently. These words go in the glossary
  (`story/terms.ts`), chosen once by the educator reviewer, and used everywhere.
- **Plain wording helps learners.** Simplifying non-math language in math word problems helped English learners
  and low-income students (Abedi and Lord 2001,
  [summary](https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/87817375)). The same holds in Spanish:
  translate plainly, not literally.

### 4.3 Notation and units, by region

| Topic | Variation | Mathlings land affected |
|---|---|---|
| Thousands separator | 1,000 (US, MX) / 1000 (ES) / 1.000 (BR, AR, CO) / 1 000 (FR) | Mountains (to 1000) |
| Decimal mark | point / comma | Later grades |
| Digits | Western / Eastern Arabic (Egypt and the Gulf) | Every board, in Arabic |
| Multiplication and division signs | × or ·, ÷ or : | Savanna, Polar Ice |
| Money | US coins are a CCSS grade 2 standard (2.MD.C.8); other regions have their own | Desert or measurement lands |
| Length and weight | US customary and metric in CCSS; metric only elsewhere | Sky Isles, Desert |
| Clock and calendar | 12 or 24 hours; week starts Sunday or Monday | Time activities |

A US Spanish-speaking child stays on the US region. The region becomes a real choice only when Mathlings ships
outside the US.

### 4.4 Grammar: plural, gender, address

- **Plural categories** come from CLDR, never from `n === 1`. Spanish `many` applies to large round numbers, not to
  K-2 counts. Arabic has six categories.
- **Noun gender** reaches numbers (un, una; veintiún, veintiuna), articles and adjectives. The lexicon (3.2) carries
  it.
- **Speaking to the child.** Spanish, Portuguese and French mark gender on adjectives ("bienvenido", "listo"). Copy
  avoids them: praise names the action, greetings use neutral words. Arabic, Hebrew and Hindi also mark gender on
  verbs addressed to "you", so neutral copy is not always possible. These languages need the `address` setting
  (3.1). Android 14 added a Grammatical Inflection API for exactly this
  ([Android](https://developer.android.com/about/versions/14/features/grammatical-inflection)), which shows the
  platforms treat it as a normal setting. Mathlings asks the grown-up, stores the answer on the device, and never
  asks for the child's sex as such.

### 4.5 Character voice: sounds, names, catchphrases

- **Animal sounds are words in each language.** Rhythm's "Ribbit" is "croac" in Spanish. Otto's "Click, clack!",
  Palette's "Kraa!" and the 78 `sound` strings in `story/lands.ts` are written again per
  language, not translated.
- **Catchphrases rhyme and alliterate** ("Hop, hop, hooray!"). A translator rewrites them as Spanish wordplay
  (transcreation) and the reviewer checks that the voice of each animal survives.
- **Names that mean something** (Rhythm, Echo, Palette, Journey, Sage) may not work. "Rhythm" is hard to say in
  Spanish; "Ritmo" means the same thing. Invented and proper names (Newton, Beaker, Atlas, Pixel, Shelly, Otto) can
  stay. Section 9 has the decision.
- **The brand stays "Mathlings"** in every language, like a character name. The store subtitle carries the
  language ("Mathlings: matemáticas para peques").

### 4.6 Vocabulary and culture

- **Words for everyday things differ across Spanish-speaking countries.** The Jungle's bananas are "plátanos" in
  Mexico and Spain, "bananas" in Argentina and "bananos" in parts of Colombia and Central America. Choose the
  Mexican word for `es-419`. The reviewer keeps a short list of words to avoid because they mean something else in
  another country (Spain's "coger" is the usual warning).
- **Animal facts** stay true in every language. Their sources are English zoo pages, which is fine for the grown-up
  area; a Spanish source can be added where one exists.
- **The lands are real biomes**, so there is little to localize culturally. Holidays, foods beyond the props,
  and school rituals are not in the story today. Keep it that way.

### 4.7 Show, then say (a design rule for every language)

ST Math teaches without words because each puzzle shows its goal (`docs/research/competitors.md`). Mathlings is
voice-first instead, which suits pre-readers but ties every activity to a voice pack. Make the first hint rung
(`nudge`) a wordless demonstration on the board as well as a sentence: a ghost hand drags the first counter. Then
an activity still makes sense in a language Mathlings has not recorded yet, while its pack downloads, or for a
child whose language is not offered. This also helps children with hearing loss.

## 5. Right-to-left, later

Arabic is the first right-to-left target: the second home language of US ELs (2.5%), and the language of a large
share of refugee education. It comes after three left-to-right languages, because it adds problems that none of
them has.

- **Mirror the chrome, not the world.** Use CSS logical properties (`margin-inline-start`, Tailwind's
  `ms-`/`me-`/`ps-`/`pe-` utilities and `rtl:` variant) and `dir="rtl"` on `<html>`, so buttons, paging and the
  "← Map" button flip. Do not mirror the World map or the land paintings: east stays on the right of a map.
  Signpost arrows point to real directions.
- **Numbers stay left to right.** Digits are written with the ones on the right in Arabic text too
  ([W3C note on Arabic mathematical notation](https://www.w3.org/TR/arabic-math/)). Ten-frames, rods and place
  value keep tens to the left of ones.
- **The number line is an open question.** Readers' direction shapes the mental number line: Canadians showed the
  usual small-left, large-right association, Palestinian Arabic readers showed it reversed, and Israelis (Hebrew
  read right to left, numbers left to right) showed the weakest effect (Shaki, Fischer and Petrusic 2009,
  [Psychonomic Bulletin and Review](https://discovery.dundee.ac.uk/en/publications/reading-habits-for-both-words-and-numbers-contribute-to-the-snarc/)).
  How grade 1 textbooks in Egypt, Saudi Arabia and Morocco draw the number line could not be verified. Mashriq and
  Maghreb notation also differ, and some Mashriq notation writes expressions right to left with mirrored symbols
  (W3C note). Before building, review those textbooks. The `scenes/numberLineScene` builder gets a direction
  parameter, set per region.
- **Diglossia.** Narration in Modern Standard Arabic is what Arabic reading expects, but a 4-year-old understands
  a dialect best. A likely answer is a simplified Standard Arabic for narration, chosen with Arabic early-childhood
  educators. This needs research, not a guess.
- **Grammar.** Six plural forms; "you" in the masculine or feminine (the `address` setting); numbers 3-10 take the
  opposite gender of the noun; units before tens.
- **Testing.** Android's `ar-XB` pseudo-locale flips text direction for layout testing without an Arabic speaker
  ([Android pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales)). Run it in
  Playwright once RTL work starts.
- Hebrew, Persian (Dari) and Urdu reuse the same RTL work; each still needs its own grammar and curriculum review.

## 6. Fonts per script, and what "dyslexia-friendly" means

**The evidence.** Special dyslexia fonts do not help. Dutch children with dyslexia (n = 170) read no faster or more
accurately in the Dyslexie font than in Arial, and children preferred Arial and Times New Roman (Kuster and
colleagues 2018, [Annals of Dyslexia](https://pmc.ncbi.nlm.nih.gov/articles/PMC5934461)). What does help is
spacing: extra-large letter spacing improved reading in Italian and French children with dyslexia, by reducing
crowding (Zorzi and colleagues 2012, [PNAS](https://pubmed.ncbi.nlm.nih.gov/22665803/)). In Japanese, the UD
Digital Kyokasho-tai textbook font was preferred by children but showed no objective reading gain in a 2023 study
of 48 children ([summary](https://gigazine.net/gsc_news/en/20250117-universal-design-font-read)). The
non-negotiable "dyslexia fonts" in `CLAUDE.md` is best read as: clear letterforms that match how children are
taught to write, generous size and spacing, and a spacing control. The font name matters less.

**Letterforms for reading.** The shipped Atkinson Hyperlegible draws a two-storey "a" and a one-storey "g"
(rasterized in this session). Children learn to write a one-storey "a". SIL's Andika was designed at literacy
specialists' request with one-storey "a" and "g" and with I, l and 1 kept distinct
([design notes](https://ctan.csail.mit.edu/fonts/andika/doc/design.pdf)). Use Andika, or a font with the same
primer forms, for letter tiles, word ladders and anything a child is learning to read or write. Keep Atkinson for
interface text.

| Script | Interface | Letters being learned | Notes |
|---|---|---|---|
| Latin (en, es, pt, fr, id, sw) | Atkinson Hyperlegible Next (Feb 2025, "over 150 languages", seven weights; [Braille Institute](https://www.prnewswire.com/news-releases/braille-institute-launches-enhanced-atkinson-hyperlegible-font-to-make-reading-easier-302371657.html)) | Andika (primer a and g) | The shipped regular file covers Spanish, Portuguese and French today. Re-subset bold to include ≠ ≤ ≥. Vietnamese coverage in Atkinson Next was not verified |
| Arabic | Noto Sans Arabic or Noto Naskh Arabic (OFL), larger size and line height | A school-style Naskh, fully vowelled | Choose with Arabic educators; check Eastern digits |
| Devanagari | Noto Sans Devanagari (OFL) | Same, larger | Conjunct shapes need a font with good shaping |
| Han (Mandarin) | Noto Sans SC | A Kai-style font close to handwriting (for example LXGW WenKai, OFL) | Chinese primary textbooks use Kai styles (not verified here) |
| Japanese | Noto Sans JP | Klee One (OFL) or similar textbook style | UD Digi Kyokasho ships with Windows only, not redistributable |

Add a "more space between letters" setting next to calm mode and reduce motion, in every language. Load each
script's font only when its language is active, so the English build stays small.

## 7. What each language costs

Measured today (2 of 14 lands open: 4 Jungle places and 2 Reef places), and projected for the full world (about
60 places). The projection assumes the current density of about 1,000 lines per live place, with a wide range
because Pixel's place has 97 lines and the Jungle's hint-heavy places have several hundred each.

| Item | Today, per language | Full world, per language | Grows with |
|---|---|---|---|
| Source messages to translate | about 240 generator messages (about 2,000 words) + child copy of the live places + interface and grown-up area (estimated 3,000-5,000 words) | 84 activity kinds planned (`docs/curriculum/architecture.md`): about 2,500-3,000 messages plus about 3,300 words of land copy plus interface, roughly 30,000 words | Activity kinds and lands |
| Spoken lines to render | 6,406 (4,681 rendered + 1,725 reef lines pending) | 20,000 to 65,000 | Items x tiers x hint rungs |
| Speakers with their own voice | 62 | about 70 | Cast size |
| Audio length (mean clip 5.84 s, measured) | 10.4 hours | 33 to 105 hours | Lines |
| Download at Opus 32 kbps | about 150 MB | 0.5 to 1.5 GB | Lines x bitrate |
| Download at Opus 24 kbps | about 112 MB | 0.4 to 1.1 GB | |
| Native listening, one full pass | 10.4 hours of audio, plus re-listens; Whisper triage reduces it to the flagged clips and a sample | 33 to 105 hours of audio | Lines |
| GPU render | Measure on the pending reef batch (clips per hour with `render_parallel.py`) | Lines / that rate | Lines |

Measurements: line counts from `scripts/narration/lines.json`; durations from `public/audio/narration.json`
(4,681 clips, 455.7 minutes); bitrate from `render.py`; message and word counts by a literal scan of the generator
files; land copy by field from `story/lands.ts`.

**People per language** (rules of thumb, not verified quotes): one professional children's localizer (about
2,000 to 2,500 words a day is a common industry figure, so a week for today's copy); one bilingual K-2 math educator
from the target region, who owns the glossary, the hints and the sample sheets; one native voice director or listener;
five to eight families for a play test; and a legal read of the privacy text. Ask vendors for prices; none were
checked here.

**What the first language costs that later ones do not:** the `i18n/` domain, the shown and said split, the
per-language line ids and packs, platform delivery, the gates. Spanish pays for all of it. Portuguese and French
then cost mostly translation, voices and review.

A follow-up worth doing: a marimo notebook in `notebooks/` reading this table from DuckDB, with sliders for
lines per place, bitrate and number of languages, so the download and listening budget recompute live. It was not
written here because this brief allows one file.

## 8. Recommendations, ranked by impact on "blow up and last for years"

1. **Make the code language-ready in English first, with no visible change.** `i18n/` domain, catalogs, shown and
   said forms, spell-out, language in line ids (English ids unchanged), `html[lang]`, the per-language gates and
   a pseudo-locale run. Why first: every later language depends on it, and doing it at 6 places costs far less
   than at 60. It also fixes real English issues on the way (symbols sent to text-to-speech, English-only
   accessible labels).
2. **Ship Spanish (`es-419`) for all math lands, the interface, the grown-up area, the store listings and the
   privacy policy.** Native reference voices, an educator reviewer, a family play test. Label the reading lands
   "Reading in English". Why: the largest need and audience per unit of work, a clear gap against free rivals, and
   a strong reason for teachers in bilingual and dual-language classrooms to recommend Mathlings.
3. **Voice packs per language and per land, downloaded when needed** (3.4). Why: without them, two languages and
   a few more lands push the mobile install past what parents will download. With them, lands and languages grow
   independently for years.
4. **A "hear it in the other language" tap**, off by default, switched on in the grown-up area. The guide says the
   same line again in English (or in Spanish for an English-first child). Why: in Portland's lottery study,
   students assigned to dual-language immersion read English about a school year ahead of their peers by the end
   of middle school, English learners among them were more likely to be classified English proficient by grade 6,
   and math and science scores were not hurt
   ([RAND, via EdWeek](https://edweek.org/teaching-learning/dual-language-programs-boost-student-achievement-in-english-study-finds/2017/11)).
   The World Bank's principles say to keep the first language while adding the second. It also lets a
   Spanish-dominant parent co-play with a child who answers in English. Cost: both packs on the device for
   children who use it.
5. **Automatic voice checking for every language** (Whisper word error and language detection). Why: 6,400 clips
   per language cannot be checked by ear alone, and one wrong number word heard by a child breaks a parent's trust.
6. **Spanish reading as its own curriculum** ("Lectura"), from TEKS SLAR and Common Core en Español, with recorded
   syllables. Why: dual-language classrooms need it, few free products serve it, and Spanish reading is faster to
   teach, so the lands can be shorter. It is new content, not translation, so it comes after Spanish math.
7. **Brazilian Portuguese, then French.** Why: large Android markets, Latin script, and grammar the Spanish work
   already handles. French needs the region split for 70-99.
8. **Fonts and spacing.** Atkinson Hyperlegible Next for the interface, Andika's primer letterforms for the reading
   lands, a letter-spacing setting, and per-script fonts loaded only when needed. Why: clear letterforms and spacing
   have evidence, and the reading lands need letter shapes that match handwriting.
9. **Show, then say** (4.7): a wordless demonstration on every first hint. Why: every activity keeps working while a
   pack downloads, in languages not yet recorded, and for children who cannot hear the voice.
10. **Arabic as the first right-to-left language**, after research on number-line direction, digits, diglossia and
    the form of address. Why: the highest humanitarian reach (refugee and crisis education has trial evidence for
    tablet games), and the highest cost and risk, so it goes last among the first six.
11. **An Asian language decided on data after Spanish ships:** Indonesian (cheapest grammar, transparent number words,
    top-5 market) or Hindi (largest market, new script, gendered verbs, irregular number words).

## 9. Decisions for Tyler

| # | Decision | Options | Recommended default | Why |
|---|---|---|---|---|
| 1 | First language | Spanish; Portuguese; several at once | **Spanish only, then the next** | Three quarters of US English learners; prove the pipeline on one |
| 2 | Which Spanish | One neutral Latin American catalog; Mexico; Spain too | **One `es-419` catalog with Mexican vocabulary and accent; no Spain variant yet** | 57% of US Hispanics are of Mexican origin; Mexico is a top-5 download market |
| 3 | What Spanish covers at launch | Math only; math and reading | **All math lands, interface, grown-up area, store, privacy; reading lands stay English and are labelled** | Reading is a separate curriculum per language |
| 4 | Voices | Native Spanish readers; the English readers cloned into Spanish | **Native readers (paid, consented actors first; Multilingual LibriSpeech readers otherwise), matched in pitch to each animal's English voice** | Parents hear an accent at once; the cartoon pass keeps the characters recognizable |
| 5 | Character names | Keep all; translate all; translate meaningful names only | **Keep names, let the Spanish reviewer veto any that is hard to say (Rhythm likely becomes Ritmo); always rewrite sounds and catchphrases** | Names carry the brand and the sticker book; sounds are words in each language |
| 6 | Bilingual tap | Ship with Spanish; later; never | **Ship with Spanish, off by default, switched on by a grown-up** | Serves English learners and Spanish-dominant parents; small cost once both packs exist |
| 7 | Where the language setting lives | Per device; per child | **Per device now; per child when multi-child profiles ship** | Siblings differ; there is one child per device today |
| 8 | Who translates | Professionals and an educator; machine translation reviewed; community | **Professional children's localizer plus a bilingual K-2 math educator plus a family play test. Machine translation only for drafts. Community reports of mistakes welcome, never community-written child copy** | Children's and parents' trust is the moat |
| 9 | Message format and library | ICU MessageFormat 1 with FormatJS; Lingui; Paraglide; MessageFormat 2 | **ICU MF1 catalogs, compiled at build time with FormatJS, behind `i18n/format.ts`; review MF2 in 2027** | Translator tools read MF1 today; one file to change later |
| 10 | Second and third languages | Portuguese, French, Indonesian, Hindi, Arabic | **Brazilian Portuguese, then French; decide the fourth with download data from the Spanish launch** | Same grammar machinery; large markets |
| 11 | How the app speaks to the child in gendered languages | Neutral copy; an address setting; ask the child | **Neutral copy in Spanish, Portuguese and French; an on-device address setting chosen by the grown-up for Arabic, Hebrew and Hindi; never ask the child** | Data minimization; the platforms already offer the same setting |
| 12 | Number-line direction in right-to-left regions | Always left to right; follow local textbooks | **Left to right until the textbook review is done, then follow the local grade 1 books** | Research shows reading direction shapes the mental number line; the local convention is unverified |
| 13 | Voice bitrate | 32 kbps; 24 kbps; 20 kbps | **Test 24 kbps blind; adopt it if listeners cannot tell** | A quarter less to download in every language |
| 14 | Mainland China | Plan it; leave it | **Leave it until someone researches the rules for children's education apps there** | Separate regulatory work, not researched here |

## 10. Not verified in this session

- Page fetches were blocked; facts come from search engine quotes of the pages cited.
- The share of English learners by grade (a secondary source said about 16% in K-2, from older data). NCES says the
  K-2 share fell by 0.2 to 0.3 points from 2019 to 2021, without the level in the quote.
- The Arabic, Chinese and Vietnamese EL counts came through a machine-translated copy of the NCES table.
- Chatterbox Multilingual's full list of 23 languages (whether Indonesian or Vietnamese are in it), its accent
  behaviour when cloning across languages, and the current LICENSE file.
- Atkinson Hyperlegible Next's exact language list (Vietnamese in particular).
- How Egyptian, Saudi and Moroccan grade 1 textbooks draw the number line and write equations.
- Apple's own table of storefront languages for the US.
- Effect sizes of War Child's trials; the full text of Miura 1988 and Abedi and Lord 2001.
- Translation rates and render throughput.
- Whether a WKWebView or Android WebView inside Capacitor reports the per-app language through
  `navigator.language`. Test on a device.
- That neural voices add a vowel to isolated consonants (4.1). Test on the English reading lands.

## 11. Sources

Language demand and outcomes

- NCES, [English Learners in Public Schools](https://nces.ed.gov/programs/coe/indicator/cgf/english-learners-in-public-schools); [Digest Table 204.27](https://nces.ed.gov/programs/digest/d23/tables/dt23_204.27.asp)
- Federal Interagency Forum on Child and Family Statistics, [Language Spoken at Home](https://www.childstats.gov/americaschildren23/family5.asp)
- US Census Bureau, [language at home, ACS 5-year](https://census.gov/newsroom/press-releases/2023/language-at-home-acs-5-year.html)
- Pew Research Center, [Hispanic origin groups](https://www.pewresearch.org/short-reads/2023/08/16/11-facts-about-hispanic-origin-groups-in-the-us/)
- Lee and Barron 2015, [Aprendiendo en casa](https://joanganzcooneycenter.org/?p=12487)
- Instituto Cervantes 2025, via [Euronews](https://es.euronews.com/2025/10/28/el-espanol-suma-30-millones-de-hablantes-y-alcanza-los-635-millones-en-el-mundo)
- AppTweak, [app downloads by country](https://www.apptweak.com/en/reports/app-downloads-by-country?lang=en-US)
- UNESCO GEM Policy Paper 24, [If you don't understand, how can you learn?](https://reliefweb.int/report/world/if-you-don-t-understand-how-can-you-learn)
- World Bank 2021, [Loud and Clear](https://www.worldbank.org/en/topic/education/publication/loud-and-clear-effective-language-of-instruction-policies-for-learning)
- India, [National Education Policy 2020](https://en.wikipedia.org/wiki/National_Education_Policy_2020)
- XPRIZE, [Global Learning XPRIZE winners](https://impactmaps.xprize.org/news/global-learning-xprize-two-grand-prize-winners); [EdSurge](https://edsurge.com/news/2019-05-15-the-5-year-15-million-global-learning-xprize-competition-is-over-here-s-who-won)
- War Child, [Can't Wait to Learn](https://www.warchild.net/news/cwtl-becomes-evidence-based/); [ISRCTN11460734](https://www.isrctn.com/ISRCTN11460734)
- Steele and colleagues (RAND), [Portland dual-language immersion, EdWeek 2017](https://edweek.org/teaching-learning/dual-language-programs-boost-student-achievement-in-english-study-finds/2017/11)
- Abedi and Lord 2001, [The language factor in mathematics tests](https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/87817375)
- Khan Academy Kids, [Spanish books](https://khankids.zendesk.com/hc/en-us/articles/8666026875163-Spanish-books-Libros-en-español)

Reading and numbers across languages

- Texas, [19 TAC §128.2, Spanish Language Arts and Reading, Kindergarten](https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-128-2)
- SDCOE, [Common Core en Español](https://commoncore-espanol.sdcoe.net/Books)
- Nova Escola, [what the BNCC proposes for literacy](https://novaescola.org.br/bncc/conteudo/40/o-que-a-bncc-propoe-para-a-alfabetizacao)
- Seymour, Aro and Erskine 2003, [Foundation literacy acquisition in European orthographies](https://discovery.dundee.ac.uk/en/publications/foundation-literacy-acquisition-in-european-orthographies/)
- Saiegh-Haddad, [early literacy in Arabic](https://cambridge.org/core/journals/applied-psycholinguistics/article/early-literacy-in-arabic-an-intervention-study-among-israeli-palestinian-kindergartners/92B5B4C0484D9F42D882423E87F4D279)
- Göbel and colleagues, [number word inversion](https://eprints.whiterose.ac.uk/181380/1/6929_Article_63081_2_10_20211130.pdf)
- Miura and colleagues, reviewed in [Frontiers in Psychology 2015](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00740/full)
- Shaki, Fischer and Petrusic 2009, [Reading habits for both words and numbers contribute to the SNARC effect](https://discovery.dundee.ac.uk/en/publications/reading-habits-for-both-words-and-numbers-contribute-to-the-snarc/)
- RAE, [Diccionario panhispánico de dudas: cardinales](https://www.rae.es/dpd/cardinales)
- CLDR RBNF, [cldr-users thread on Spanish feminine spellout](https://corp.unicode.org/pipermail/cldr-users/2016-November/000528.html)
- W3C, [Arabic mathematical notation](https://www.w3.org/TR/arabic-math/)

Fonts and accessibility

- Kuster and colleagues 2018, [Dyslexie font does not benefit reading](https://pmc.ncbi.nlm.nih.gov/articles/PMC5934461)
- Zorzi and colleagues 2012, [Extra-large letter spacing improves reading in dyslexia](https://pubmed.ncbi.nlm.nih.gov/22665803/)
- UD Digital Kyokasho-tai studies, [summary](https://gigazine.net/gsc_news/en/20250117-universal-design-font-read)
- SIL, [Andika design notes](https://ctan.csail.mit.edu/fonts/andika/doc/design.pdf)
- Braille Institute, [Atkinson Hyperlegible Next](https://www.prnewswire.com/news-releases/braille-institute-launches-enhanced-atkinson-hyperlegible-font-to-make-reading-easier-302371657.html)
- W3C WAI, [WCAG 2.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts)
- W3C, [Text size in translation](https://www.w3.org/International/articles/article-text-size)

Engineering and platforms

- Unicode, [CLDR 47: MessageFormat 2.0 stable](https://blog.unicode.org/2025/03/unicode-cldr-47-release-messageformat-2.html)
- [Paraglide JS](https://github.com/opral/paraglide-js)
- Resemble AI, [Chatterbox Multilingual](https://resemble.ai/introducing-chatterbox-multilingual-open-source-tts-for-23-languages); [README](https://huggingface.co/ResembleAI/chatterbox/blob/main/README.md)
- Kokoro-82M, [VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)
- [Multilingual LibriSpeech (OpenSLR 94)](https://www.openslr.org/94)
- OpenAI, [Whisper](https://github.com/openai/whisper)
- Rhubarb Lip Sync, [README (mirror)](https://github.com/wzpan/rhubarb-lip-sync)
- IETF, [RFC 7587](https://datatracker.ietf.org/doc/rfc7587); Xiph, [Opus recommended settings](https://wiki.xiph.org/Opus_Recommended_Settings)
- Android, [per-app language preferences](https://developer.android.com/guide/topics/resources/app-languages); [pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales); [grammatical inflection](https://developer.android.com/about/versions/14/features/grammatical-inflection); [Play Asset Delivery](https://developer.android.com/guide/playcore/asset-delivery)
- Apple, [WWDC25 session 325, Background Assets](https://developer.apple.com/videos/play/wwdc2025/325); [locale identifier mismatch thread](https://developer.apple.com/forums/thread/727207)
- Godot, [localization using gettext](https://docs.godotengine.org/en/4.5/tutorials/i18n/localization_using_gettext.html)
- Google Play Console, [translation service](https://support.google.com/googleplay/android-developer/answer/9844778?hl=en)
- AppTweak, [cross-localization on the App Store](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store?format=md)

Law

- FTC, [COPPA Rule amendments, Federal Register, 22 April 2025](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule)
- [16 CFR 14.9](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-A/part-14/section-14.9), disclosures in foreign-language advertising
