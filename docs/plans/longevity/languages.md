# Languages and reach

Research, 2026-11-29. Status: proposal for Tyler, nothing built. Scope: which languages first, an i18n
architecture for this codebase, voice packs per language, what does not translate, right-to-left later,
fonts per script, and what each language costs. Tyler: *"I would love for this game to blow up and stay
around for years."* This document is about the part of that which depends on language.

**Revision 2 (2026-11-29, same day).** Every high and medium critique issue is resolved in place; section 12
lists each one and what changed. The biggest changes: Chatterbox is retired, so section 3.4 gains an engine
longevity plan; every count is re-measured at commit `b1e785d` (9,845 lines, not 6,406); and **delivery is
merged into `docs/plans/specs/voicepacks.md`**: this document no longer has its own pack layout or download
design. Language becomes one more dimension of that spec's packs (section 3.4). The cross-track plan is
`docs/plans/2026-11-29-longevity-plan.md`.

How facts were checked: every web fact below comes from a web search result in this session. Page fetches
were blocked by the session network (nces.ed.gov, census.gov and huggingface.co did not resolve), so most
facts rest on the search engine's quotes of the primary page, not on a full read of it. Section 10 lists what
could not be verified. Repo numbers in revision 2 were measured at commit `b1e785d` unless a line says otherwise;
the first draft's numbers were from `0f9d9fb`, before Octopus Cave opened.

## 0. The answer in short

1. **Spanish first, as Latin American Spanish (`es-419`) aimed at US families.** Spanish is the home language of
   76.4% of US English learners (4.0 million children, fall 2021). It has 520 million native speakers worldwide.
   Mexico is one of the five largest app download markets. Khan Academy Kids, the closest free rival, is still
   an English-only app; free Spanish K-2 math does exist elsewhere (Khan Academy's Spanish site, and possibly
   others), so the gap is narrower: a free, voice-first, mastery-based game with the grown-up area in Spanish
   (section 1.2, unverified competitor table).
2. **Build the language layer before translating anything.** Today every child-facing line is an English template
   literal. One spoken string serves as both caption and speech. Line ids carry no language. The device voice
   only looks for English voices. These are cheap to fix now. They get expensive once there are two languages
   and 60 places.
3. **Translate about 240 messages, render about 9,800 lines** (9,845 at `b1e785d`; the first draft's 6,406 predates
   Octopus Cave, which alone added about 3,400). Translation cost grows with the number of copy templates.
   Recording cost grows with the number of activity items and the size of their number range. Plan them
   separately, and consider number-word slots (section 7.2) before recording every line in every language.
4. **Every line has two forms: what is shown and what is said.** The shown form keeps digits and symbols. The
   said form spells out numbers with the correct gender (house style "veintiuna conchas", section 3.3) and says
   the operators in words. Text-to-speech never sees "−" or "=". 474 current lines contain U+2212, and today's
   English `spoken_form` in `render.py` does not rewrite it: an English bug to fix now (recommendation 1).
5. **Language is one dimension of the voicepacks spec's packs.** Today's English set is about 17.6 hours and about
   253 MB of WebM once every line is rendered. The full world in one language reaches about 1.8 to 2.3 GB as WebM on the voicepacks
   spec's own projection (section 7, one shared table). Packs follow `docs/plans/specs/voicepacks.md`: content-hashed,
   per land, bundled inside the native apps by default. A second language is the event that re-opens that
   spec's size question (its Q3).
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
  needs Spanish so the parent trusts the app and can co-play. How to bridge to English for children who
  will be tested in English at school is a decision with an evidence gap (section 8, recommendation 4; decision 6).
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
grown-up area included, **may** be an open position. Revision 2 narrows the claim: free Spanish early math does
exist, and the table below must be filled from primary pages before the claim drives decision 1 or the teacher
pitch. Nothing in it was verified this session (search budget and the hosts below were unavailable); the cells
are what to check, not findings.

| Product | Spanish K-2 math? | Price | Modality | Status |
|---|---|---|---|---|
| Khan Academy (es.khanacademy.org) | Early-grade math lessons in Spanish (U) | Free | Video and exercises, reading-dependent | To verify |
| Khan Academy Kids | English-only app; Spanish books shelf (support page, undated) | Free | Voice-first app | Partly verified |
| Zearn | Spanish math offering (U) | Free for families, paid for schools (U) | Lessons, video | To verify |
| DreamBox | Spanish support (U) | Paid | Adaptive game | To verify |
| PBS KIDS games | Some bilingual titles (U) | Free | Games | To verify |
| SplashLearn | Language list (U) | Freemium | Games | To verify |
| Matific | Many languages incl. Spanish (U) | Paid | Games | To verify |
| Todo Math | 8 languages (`docs/research/competitors.md`) | Paid | Game | Repo source |

Restated precisely: the gap Wonderlings can claim is the **combination** of free, no ads or purchases, voice-first
for pre-readers, manipulatives with CPA, mastery-gated, and a Spanish grown-up area. Do not imply that nothing
free exists in Spanish.

### 1.3 Candidates compared

Rank uses four tests: **need** (children not served in their language), **reach** (devices and markets), **cost**
(script, grammar and voices on top of Spanish), and **risk** (curriculum mismatch, trust).

| Rank | Language | Need and reach | Script and grammar load | Number words for place value | Local open voices (to verify per voice) | Notes |
|---|---|---|---|---|---|---|
| 1 | Spanish (`es-419`) | 76% of US ELs; Mexico top-5 market; 520M native | Latin, left to right; shipped Atkinson covers it. Noun gender, gendered adjectives, plural `one/many/other` | 11-15 opaque (once ... quince); 16-19 and 21-29 transparent (dieciséis, veintiuno) | Chatterbox Multilingual (MIT, 23 languages); Kokoro has ef_dora, em_alex, em_santa | US math is CCSS in either language |
| 2 | Portuguese (`pt-BR`) | Brazil top-3 market; about 215M people | Same machinery as Spanish; nasal vowels in reading | onze ... quinze opaque, dezesseis onward transparent | Chatterbox; Kokoro pf_dora, pm_alex, pm_santa | Brazil's BNCC finishes literacy by grade 2 |
| 3 | French (`fr`) | France, Canada, much of West and Central Africa | Same machinery; elision and liaison | 70, 80, 90 are vigesimal in France (soixante-dix, quatre-vingts); Belgium and Switzerland say septante, nonante | Chatterbox; Kokoro has one French voice (ff_siwis) | Needs a region split for number words |
| 4a | Indonesian (`id`) | Indonesia top-5 market | Latin, no grammatical gender, no plural inflection: the cheapest grammar | Transparent: sebelas (11), dua belas (12), dua puluh (20) | **No engine in this plan:** Chatterbox's verified list has Malay (`ms`) but not Indonesian; Kokoro has none. A different engine is needed, and its cost enters the ranking | Cheapest grammar, but not cheapest overall until an engine is found |
| 4b | Hindi (`hi`) | India, the largest download market | Devanagari (new fonts); verbs agree with the speaker's and listener's gender | 1-100 largely irregular words | Chatterbox `hi`; Kokoro has 4 Hindi voices | Many parents choose English-medium schools; NEP favours the home language |
| 6 | Arabic (`ar`) | Second US EL language; MENA; refugee education | Right to left; 6 plural forms; gendered "you"; number words take the opposite gender of the noun for 3-10 | Units are said before tens for 21-99 ("one and twenty"), the inversion pattern studied in German | Chatterbox `ar` | Diglossia: children speak a dialect but read Standard Arabic (section 5) |
| later | Mandarin, Vietnamese, Swahili | Large or high-impact | Han script / stacked diacritics (shipped Atkinson lacks them) / noun classes | All transparent for teens | Chatterbox has `zh` and `sw`; **no Vietnamese** in Chatterbox or Kokoro | Mainland China distribution needs separate regulatory research |

Sources for this table are in sections 4 and 6. **Verified in revision 2** (the critique fetched
[github.com/resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox), 2026-11-29): Chatterbox
Multilingual's 23 languages are ar, da, de, el, en, es, fi, fr, he, hi, it, ja, ko, ms, nl, no, pl, pt, ru, sv, sw,
tr, zh. The same README says the project has been **retired research, no longer maintained, since August 2026**
(section 3.4). Kokoro voices are from its [VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

## 2. What this repo does today

Everything below works for English and blocks a second language. Measured in this checkout.

| Area | Where | Today | What a second language needs |
|---|---|---|---|
| Page language | `index.html:2` | `<html lang="en">` is fixed | `lang` follows the active language (WCAG 2.2 [3.1.1 Language of Page](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page) and [3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts)); screen readers choose pronunciation from it |
| Copy generators | `game/story.ts`, `content/hintLibrary.ts`, `content/misconceptions.ts`, `manipulatives/abstractSentence.ts`, `story/progress.ts`, `world/state.ts` | About 240 English template literals (about 2,000 words) interleaved with logic | Message ids with arguments, one catalog per language |
| Plurals | `game/story.ts` `plural(n, one, many)` | Two English forms | CLDR plural rules: Spanish, Portuguese and French have `one/many/other`, Arabic has six (`zero/one/two/few/many/other`); measured with `Intl.PluralRules` in Node |
| Operator words | `content/hintLibrary.ts` `opWord` | Returns `"plus"` / `"minus"` | Per-language words, and per-language phrasing of the whole sentence |
| Number words | `world/state.ts:89`, `rewards/rewardArt.tsx:18` | English tables 0-20 | Per-language spell-out with gender (section 3.3) |
| Shown vs said | hints have `speech` and `caption`; asks and praise use one string for both; `scripts/narration/render.py` `spoken_form()` already prepares audio text from display text ("The display text stays the source of the id") and is part of the clip cache key | Of 9,845 narration lines at `b1e785d`, 474 contain U+2212 ("10 − 1 = 9") and 2,024 contain "=". `spoken_form` rewrites ASCII " - " between digits and " = ", **but not U+2212**, which `content/hintLibrary.ts` emits: 474 lines reach the synthesiser with a raw symbol today | A said form with words in every language, produced by one function in TypeScript (section 3.3), so text-to-speech never guesses at symbols |
| Third copy of prompts | `audio/narration.ts` (prompt text with its own op words) | English only, outside the generators above | Moves into the catalogs with the rest |
| Line ids | `audio/lineId.ts` | A hash of speaker and text only | Language in the hash for non-English lines. "6 + 4 = 10" is the same text in every language and must be different clips |
| Line list | `audio/lines.ts`, `scripts/narration/lines.json` | One list | One list per language |
| Sprite and manifest | `public/audio/narration.{json,webm,mp3}`, `narration-mouth.json`; precache globs in `scripts/narration/workbox.ts:33` | One file per kind, for the whole app | Per language and per land, in the voicepacks spec's hashed pack layout (section 3.4) |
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
| `region` | Notation and the real-world strands: thousands separator, decimal mark, digits, money, units, clock, first day of the week | `US`, `MX`, `ES`, `BR`, `EG`, `MA` | `settings`, defaulted from the **device or storefront country, never from the language** (`es-419` names no country: a Spanish-speaking child in Texas must get dollars and inches). The grown-up can change it. |
| `address` | The grammatical form used to speak to the child, only in languages whose "you" carries gender | Arabic, Hebrew, Hindi: girl / boy / neutral plural | **The `profile` store with the child's name**, not `settings`: `exportSnapshot` always writes `settings` into the backup (R: `persistence/transfer.ts`), while the profile is covered by the grown-up's include-the-name choice (*stores* G22, D15). A test asserts that an export without the profile carries no `address`. Not needed for Spanish. |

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
  [CPA](../../superpowers/specs/2026-05-28-wonderlings-design.md) tier. A translator who knows that Rhythm the
  frog says this while the child hops on lily pads writes a better line.
- **The lexicon holds the pieces.** Spanish `banana` is `{ one: "plátano", other: "plátanos", gender: "masculine" }`
  and `shell` is `{ one: "concha", other: "conchas", gender: "feminine" }`. A message selects on the gender
  argument, so "un plátano" and "una concha" both come out right.
- **English goes first, and must not change.** Step one moves today's strings into `i18n/en/` and proves with the
  existing tests that every English output, and every narration id, is byte-identical. Only then does a second
  catalog arrive. This holds because ids stay keyed on the **display** text (section 3.3); the speech form changes
  only the clip recipe.
- **Library.** Default: FormatJS (`@formatjs/intl` with ASTs precompiled at build time by `@formatjs/cli`). It
  follows ECMA-402, runs in Node (needed by `scripts/narration/export-lines.mjs`) and is read by the common
  translation tools. Alternatives: Lingui (compile-time, ICU), Paraglide JS (compiles each message into a typed,
  tree-shakeable function; [repo](https://github.com/opral/paraglide-js)). Any choice must pass the CI bundle
  budget. Today `intl-messageformat` is in `node_modules` only through Lighthouse, not in the app.

### 3.3 Two forms of every line: shown and said

`i18n/format.ts` returns `{ display, speech }` for every message.

- **`display`** uses digits and symbols, formatted for the region: "6 + 4 = 10", "1,000".
- **`speech`** spells every number in words, with the gender of the counted noun, and says each operator as a
  word ("seis más cuatro es igual a diez"). It is the text that is **rendered and lip-synced**, and the text the
  device voice reads. It is **not** the text that is hashed: the line id stays `hash(display, speaker)` for
  English and `hash(display, speaker, language)` for other languages, exactly as today, and the speech form goes
  into the clip recipe and cache key, which `render.py` already does with `spoken_form(text)`. (Revision 2: the
  first draft said the speech form is hashed, which would have changed 9,607 English ids that contain a digit and
  contradicted the byte-identical promise.) `spoken_form` **moves** from Python into `i18n/format.ts`; the
  exporter writes the speech text into `lines.json`, and `render.py` reads it instead of computing its own, so the
  two cannot diverge.
- **Agreement, as house style.** Text-to-speech front ends guess at digits and symbols, and the guess is often
  wrong for agreement: an engine reading "21 páginas" cannot know the noun's gender. The catalog therefore writes
  the full feminine form, "veintiuna conchas", as **house style**. The RAE's guidance, as recalled, prefers it before
  feminine nouns but also admits "veintiún", which is common in Mexican speech (U: [DPD, cardinales](https://www.rae.es/dpd/cardinales)
  did not resolve; quote the entry once it can be fetched). Reviewers must not flag "veintiún" in a child's own
  speech or in community reports as an error.
- **`i18n/spell.ts`**, one small function per language for 0 to 1000 and ordinals 1st to 10th: the K-2 range.
  It is checked against CLDR's rule-based number format (RBNF) data, which has Spanish
  `spellout-cardinal-masculine` and `spellout-cardinal-feminine` rule sets
  ([cldr-users thread on es.xml](https://corp.unicode.org/pipermail/cldr-users/2016-November/000528.html)).
  Generate the expected words once with ICU, offline, and check them in as test fixtures. No runtime dependency.
- **The same split feeds captions.** A Spanish caption shows "6 + 4 = 10" while the place's speaking guide says it in words. The child
  links the spoken words to the symbols, which is the abstract tier of CPA.

### 3.4 Voice packs per language

**Lines.** `allNarrationLines(language)` enumerates per language. `narrationLineId(text, speaker, language)`
adds the language to the hash for every language except English, so the English clips already rendered keep
their ids and their cache. `text` is the display form (section 3.3).

**Files and delivery: merged into the voicepacks spec (revision 2).** The first draft had its own layout
(`public/audio/<lang>/<pack>`) and an on-demand download design. Both conflicted with
`docs/plans/specs/voicepacks.md` and with the mobile ADR (`docs/architecture/adr-mobile-companion.md`: "Bundle
ships in the app; no network needed"), which landed in the same commit. This document now **adopts** that spec and
adds only the language dimension:

- **Layout.** `public/audio/packs/<lang>/<pack>/` for every language other than English, keeping the spec's pack
  kinds (`core`, one per land, `shared-*`, `sounds`), its `<key>.<hash>.<ext>` file names and its `index.json`
  (which gains a `language` field per pack). English stays at `public/audio/packs/<pack>/` so nothing already
  shipped moves. `sounds` is language-free and shared. Source lists live at
  `scripts/narration/<lang>/lines.json`, `voices.<lang>.json`, `voice-credits.<lang>.json`.
- **Mobile default (the spec's, staged):** every pack of the **active and shipped** languages is bundled inside
  the app, then install-time asset packs on Android, and on-demand delivery only as the spec's later Tyler
  decision (its Q3) past about 1 GB. A second language is the event that re-opens Q3, because two languages
  roughly double the bundle.
- **Platform facts the merge must keep:** Apple-hosted Background Assets need **iOS 26 or later**, while the iOS
  target is 15.0 (R: `project.pbxproj`), so older school iPads keep every pack inside the app. Play Asset Delivery
  packs are served only by Google Play: **sideloaded and Amazon Appstore installs get nothing**, so Fire tablets
  need a universal build with every pack (voicepacks Q13, *stores* D17). Capacitor needs a native plugin to read
  asset packs (voicepacks VP9 spike).
- **Web:** the service worker caches only the active language's packs for open lands, under the spec's hashed
  names, so a re-render never plays new offsets against old audio (*stores* G24).

**Rendering engine, and its longevity (revision 2).**

- **Chatterbox is retired.** Its README (fetched by the critique, 2026-11-29) says: "As of August 2026, Chatterbox
  is retired research and is no longer maintained. The code stays public as an archive under the MIT license, with
  no support, updates, or paid tier." The MIT grant stands, but a multi-year voice pipeline cannot depend on an
  unmaintained archive without a plan:
  1. **Pin and mirror** the exact code commit and model weights by SHA-256 into storage Lundeen Labs controls
     (licence permitting), next to a written record of the environment (today `E:\tools\chatterbox-venv`, torch
     2.7.1+cu128; CLAUDE.md), so a render can be reproduced on a new GPU in 2029.
  2. **Evaluate the regional finetunes first.** The same README lists a "Single Language Pack" with finetunes for
     Latam Spanish (`ResembleAI/Chatterbox-Multilingual-es-mx-latam`), Spain Spanish, Brazilian Portuguese,
     Portugal Portuguese, Chinese and Hindi. The general model's `pt` names no variant. For an `es-419` catalog with
     a Mexican accent, the es-mx-latam finetune is the first candidate. **Check each model card's licence before
     use** (huggingface.co did not resolve; section 10).
  3. **Name and test a maintained successor on Spanish before the first render**, so a switch is a known cost, not a
     crisis. Kokoro (Apache-2.0) has only 3 Spanish voices, not enough for a cast of about 62, so it is a fallback for
     the narrator or the device-voice gap, not a successor. Record each candidate's licence, language list, cloning
     support and accent behaviour in `scripts/narration/ENGINES.md`.
  4. Note that every Chatterbox output carries Resemble's Perth watermark (keep it; it supports *stores* §2.4's
     AI-transparency position).
- **The cartoon pass** (`toon.py`, Praat PSOLA) works on any language. It is pitch and formant math with no
  language model, and is engine-independent.
- **Lip sync:** Rhubarb `--recognizer phonetic` for non-English clips (verified by the critique: "basic support"
  since 1.9.0; latest 1.14.0).

**Reference voices (revision 2, aligned with *stores* D8).** The README warns that "language transfer outputs may
inherit the accent of the reference clip's language", which rules out cloning the English readers into Spanish.

- **Narrator and the core Jungle cast, in every language:** paid, consented native actors (Mexican or US-Latino for
  `es-419`) under signed licences that allow their voices to be used as cloning references for characters, new
  lines and merchandise. Cost per language from *sustainability* §6 (voice estimate).
- **Natives in other lands:** dataset clones only, from [Multilingual LibriSpeech](https://www.openslr.org/94)
  (CC BY 4.0, from public-domain LibriVox readings), with the *stores* G12 dataset-chain credit and the internal-only
  speaker mapping. MLS Spanish readers' accents are mixed and none is shown to be Mexican (U), so these too move to
  consented actors before any character licensing.
- **Accent gate:** a native listener from the target region confirms each speaker's accent before the speaker's
  first full render. Match each animal's Spanish reader to its English reader's pitch (`voice-credits.json` records
  it), so Beaker still sounds like Beaker.

**Automatic checking of every clip (revision 2: specified so it can catch what matters).**

1. **Recognize the human-pitch render**, before `toon.py`: the raised pitch and smaller throat degrade
   recognition.
2. **Prefer forced alignment against the known speech text** over free transcription; the voicepacks spec already
   brings in an aligner. Free transcription with Whisper (MIT) is the second check.
3. **Normalize both sides with a per-language normalizer** that maps number words to value **plus gender**.
   Whisper's `BasicTextNormalizer`, used for non-English text, has no number handling (verified by the critique in
   `whisper/normalizers/basic.py`), and Whisper often writes numbers as digits; naive digit normalization would turn
   "veintiún conchas" and "veintiuna conchas" into the same "21 conchas" and miss exactly the error this check exists
   for.
4. **Exempt sound and catchphrase lines** ("croac") from language detection; short clips detect unreliably.
5. **Always send to a native listener**, whatever the machine says: every line with a gendered count of 21 or more,
   every line with an operator, and every line the aligner flags. The rest get a sampled listen. Output
   `qa.<lang>.json`, checked in with the manifest.

**Bitrate.** The sprite is Opus at 32 kbps from 24 kHz audio (`render.py`). The Opus RTP spec lists 16-20
kbps as the sweet spot for wideband speech and 28-40 kbps for fullband ([RFC 7587](https://datatracker.ietf.org/doc/rfc7587)).
Xiph says 24 kbps should give fullband ([recommended settings](https://wiki.xiph.org/Opus_Recommended_Settings)).
A blind listening test of the cartoon voices at 24 kbps and 20 kbps is worth one afternoon: 24 kbps cuts every pack
by a quarter.

**Choosing the language at first run (revision 2).** The first draft let a grown-up switch language only inside
the grown-up area, behind an English gate, after an English name screen, which blocks exactly the
Spanish-dominant parents of section 1.1.

- **Default from the device**: if `navigator.languages`, or the Android 13+ per-app language setting, names a
  shipped language, start in it. Whether Capacitor's WebView reports the per-app language is a device spike
  (section 10).
- **Otherwise a one-tap picker before the name screen**, showing each language's name in that language
  ("Español", "English"), **never flags** (a flag names a country, not a language). The `core` pack of the chosen
  language is ready before the picker closes; on native it is bundled, on the web it is precached.
- **Later switching** stays in the grown-up area: choose a language, see the size, get the packs for the open lands
  (bundled on native; downloaded on the web), then switch. A pre-reader must never land in a silent app.

**Device voice fallback.** `pickVoice(voices, language)` keeps the on-device-only rule, so text never leaves the
device. Revision 2 narrows where it may fill a gap: for **English**, it may cover a batch waiting for its render, as
the reef batch does now. For **other languages**, it may do so only if the device has an on-device voice in that
language; many tablets have no offline Spanish voice, and `pickVoice` filters to on-device voices only (R:
`audio/narration.ts`). Without one, the land is held in that language (section 3.5).

### 3.5 Gates per language

- **Complete per land and per language, or not available (revision 2).** The first draft said every child-facing
  message must exist in every shipped language or the build fails. That would tie every English content change to
  the translation vendor, for a team that opens places weekly. Instead: a land is **available in a language** only
  when its catalog entries and its voice packs for that language are complete and pass the checks of section 3.4.
  Otherwise, in that language, the land shows a "coming in Spanish" card (or, if a grown-up opts in, plays in
  English with an English label). The English build never waits on Spanish. The build fails only if an
  *available* land is incomplete. A child never sees a mixed-language screen without a grown-up's choice.
  Grown-up-only strings may fall back to English during a beta, behind a flag.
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
  ([AppTweak](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store?format=md)).
  **Verified in revision 2** from Apple's own table
  ([App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-store-localizations),
  fetched by the critique): the USA storefront indexes Spanish (Mexico), and also Arabic, Chinese, French, Korean,
  Portuguese (Brazil), Russian and Vietnamese, so Vietnamese and Arabic listings are discoverable in the US too. Xcode calls Latin American Spanish `es-419` while App Store Connect calls
  it Spanish (Mexico) ([developer forum](https://developer.apple.com/forums/thread/727207)).
- **Privacy policy and grown-up disclosures in each shipped language**, translated from the vetted sentences of
  *stores* §5.0, never paraphrased. The native apps collect no personal information; the website's host receives
  IP addresses, so the website's COPPA notice and retention duties apply in every language (*stores* §2.3). The amended rule took effect on 23 June 2025, with general compliance from
  22 April 2026 ([Federal Register](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule)).
  Parents still read what the app does and does not do. The FTC's policy on foreign-language advertising
  ([16 CFR 14.9](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-A/part-14/section-14.9)) is read by
  FTC commissioners as requiring disclosures in the language of the target audience. Wonderlings has no ads, but
  the principle is the one parents expect: a Spanish app explains itself in Spanish.
- **Credits keep their license wording** (CC BY attributions for voices and datasets), with a translated line
  beside them.
- **The parental gate** (a × b) is digits plus one sentence. Translate the sentence and the accessible
  alternative's instructions (*stores* D14), and keep the gate as hard for a child in every language.

### 3.7 Godot

**Revision 2: no Godot localization.** *engineering* recommends freezing the Godot build at the Jungle (its D3),
and the synthesis plan adopts that default. Under the freeze, the Godot build stays English-only and no PO files
are written. If Tyler un-freezes Godot, the earlier design applies: `npm run godot:data` writes
`godot/data/i18n/<lang>.po` from the same catalogs and GDScript calls `tr()` and `tr_n()`. Godot's web export has
no screen reader, so the React app stays the accessible build in every language either way.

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
graph, its own activities and its own recordings. Spanish math ships first. **Revision 2:** until a Spanish
reading land exists, the English reading lands are **hidden in Spanish mode** unless a grown-up turns them on
("Show English reading lands"), and then they carry the label "Lectura en inglés / Reading in English". This is the
one stated exception to the no-mixed-screen rule, and only by a grown-up's choice. Children in transitional and
dual-language programmes usually learn to read in Spanish first, so English phonics shown by default would teach
the wrong thing.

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
- **What changes in Wonderlings:** Tower Cliffs' teen-number hints ("13 is 10 and 3") stay true in every language,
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

| Topic | Variation | Wonderlings land affected |
|---|---|---|
| Thousands separator | 1,000 (US, MX) / 1000 (ES) / 1.000 (BR, AR, CO) / 1 000 (FR) | Mountains (to 1000) |
| Decimal mark | point / comma | Later grades |
| Digits | Western / Eastern Arabic (Egypt and the Gulf) | Every board, in Arabic |
| Multiplication and division signs | × or ·, ÷ or : | Savanna, Polar Ice |
| Money | US coins are a CCSS grade 2 standard (2.MD.C.8); other regions have their own | Desert or measurement lands |
| Length and weight | US customary and metric in CCSS; metric only elsewhere | Sky Isles, Desert |
| Clock and calendar | 12 or 24 hours; week starts Sunday or Monday | Time activities |

A US Spanish-speaking child stays on the US region. The region becomes a real choice only when Wonderlings ships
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
  platforms treat it as a normal setting. Wonderlings asks the grown-up, stores the answer on the device, and never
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
- **The brand stays "Wonderlings"** in every language, like a character name. The store subtitle carries the
  language ("Wonderlings: matemáticas para peques").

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

ST Math teaches without words because each puzzle shows its goal (`docs/research/competitors.md`). Wonderlings is
voice-first instead, which suits pre-readers but ties every activity to a voice pack. Make the first hint rung
(`nudge`) a wordless demonstration as well as a sentence. **Revision 2: the demonstration never acts on the child's
board toward the answer**, because for "Put 1 dot" or a one-hop number-line item, dragging "the first counter" *is*
the answer, which breaks the hint ladder's rule never to auto-solve the first miss. The ghost hand shows the
gesture on a **neutral copy**: a demo counter that returns to its tray, or a small practice board beside the real
one. Items with targets of 2 or less get a gesture cue only (a pulse on the tray). A test in `player/hints` asserts
that no nudge changes the child's board state. Then an activity still makes sense in a language Wonderlings has not
recorded yet, or for a child whose language is not offered. This also helps children with hearing loss.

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
of 48 children ([summary](https://gigazine.net/gsc_news/en/20250117-universal-design-font-read)). The letter-spacing effect from Zorzi 2012 has
had mixed replications (not re-checked here). **Revision 2: this document no longer reinterprets the
non-negotiable on its own.** "Dyslexia fonts" in `CLAUDE.md` could mean (a) ship a named dyslexia font, (b) clear
letterforms that match handwriting plus generous size and a spacing control, or (c) both. The evidence leans to
(b), and decision 15 asks Tyler to choose.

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

### 7.1 One shared table (revision 2)

The first draft measured 6,406 lines at `0f9d9fb`, before Octopus Cave, and projected "about 1,000 lines per
live place". Both were stale when committed: Octopus Cave alone added about 3,430 lines, and its count-to-120 range
is why. **This document no longer keeps its own projection.** The recording numbers below are the voicepacks
spec's §1 snapshot (measured at `071e612`, re-run on `abfac03` with identical counts; this checkout at `b1e785d`
has the same 9,845 lines), which that spec regenerates from `scripts/narration/coverage.json` and its VP14
notebook. Both documents cite that file; neither types its own total.

| Item | Today, per language (snapshot) | Full world, per language (voicepacks §1 projection) | Grows with |
|---|---|---|---|
| Source messages to translate | about 240 generator messages (about 2,000 words) + `audio/narration.ts` prompts + child copy of the live places + interface and grown-up area (estimated 3,000-5,000 words) | 84 activity kinds planned (`docs/curriculum/architecture.md`): about 2,500-3,000 messages plus about 3,300 words of land copy plus interface, roughly 30,000 words | Activity kinds and lands |
| Spoken lines to render | 9,845 (62 speakers; 4,681 rendered) | grows with the number range of each area, not a flat count per place: an area to 120 needs far more item lines than an area to 10, and the Mountains go to 1000 (R: `story/lands.ts`) | Items × tiers × hint rungs × range |
| Audio length | 17.6 h | about 120 to 160 h | Lines |
| Download, WebM (Opus 32 kbps) | about 253 MB | about 1.8 to 2.3 GB | Lines × bitrate |
| Download, WebM at 24 kbps (if decision 13 passes) | about 190 MB | about 1.35 to 1.7 GB | |
| Native listening, one full pass | 17.6 h of audio plus re-listens; the section 3.4 checks route the risky lines and a sample | 120 to 160 h | Lines |
| GPU render | Measure on the pending reef batch | Lines / that rate | Lines |

Newton's hint lines are 4,481 of the 9,845 (46.8% of all audio, voicepacks §1), and Inky's praise alone is about
1,400 lines: these are where section 7.2 saves the most. Every number here carries the commit it was measured at.

### 7.2 Three ways to pay for the voice (revision 2: costed comparison)

The first draft treated every item × tier × hint rung as its own recorded clip in every language. Most growth is
numbers inside templates, and the repo already plays pieces in order (the name: `profile/nameLines.ts`,
`audio/speakWithName.ts`; reading tokens: voicepacks §2.7 and §2.9, which already plans "math's number words" as a
guide's token lines; `audio/packs/compose.ts`). For Spanish, gendered number tokens (veintiún, veintiuna, ...) are a
small closed set per speaker.

| Option | What is recorded per language | Lines, rough (U, my estimate from the snapshot) | Hours and WebM | Risk |
|---|---|---|---|---|
| (a) Every line (today) | Every full line | 9,845 today; full world per the voicepacks projection | 17.6 h, 253 MB today; 120-160 h, 1.8-2.3 GB full world | Highest cost; best prosody |
| (b) Templates plus number-word slots | One clip per template per speaker, plus number words 0-1000 per speaker and gender (about 1,100 short tokens per speaker, fewer for speakers who only say small numbers) | Today: perhaps a quarter to a half of (a), because hint and ask lines collapse to templates | Roughly 4-9 h today (U) | Prosody at the seams; **gate with a native listening test of the seams per speaker before adopting** |
| (c) Hybrid | (a) for frequent lines (launch, map, story, the first items of each area, praise), (b) for the long tail of numbered hints and asks; optionally an on-device open TTS model for rarely heard lines | Between (a) and (b) | Between | On-device synthesis adds model size and needs the cartoon pass at runtime; must stay on-device (COPPA-clean) |

Recommendation: decide after the seam listening test on Spanish (decision 17). Option (b) or (c) changes every
downstream number (listening hours, review cost, decision 13's value), so re-derive them from `coverage.json`
once chosen.

**Measurements:** line counts from `scripts/narration/lines.json` (9,845 at `b1e785d`); audio and sizes from
voicepacks §1; message and word counts by a literal scan of the generator files; land copy from `story/lands.ts`.

**People per language** (rules of thumb, not verified quotes): one professional children's localizer (about
2,000 to 2,500 words a day is a common industry figure, so a week for today's copy); one bilingual K-2 math educator
from the target region, who owns the glossary, the hints and the sample sheets; one native voice director or listener;
five to eight families for a play test; and a legal read of the privacy text. Ask vendors for prices; none were
checked here.

**What the first language costs that later ones do not:** the `i18n/` domain, the shown and said split, the
per-language line ids and packs, platform delivery, the gates. Spanish pays for all of it. Portuguese and French
then cost mostly translation, voices and review.

The interactive budget is the voicepacks spec's VP14 notebook (lines, bitrate and number of languages as
sliders, reading `coverage.json`); a language slider is the only addition this document asks of it. The
longevity roadmap board is `notebooks/longevity_plan.py`.

## 8. Recommendations, ranked by impact on "blow up and last for years"

1. **Make the code language-ready in English first, with no visible change.** `i18n/` domain, catalogs, shown and
   said forms, spell-out, language in line ids (English ids unchanged), `html[lang]`, the per-language gates and
   a pseudo-locale run. Why first: every later language depends on it, and doing it at 6 places costs far less
   than at 60. It also fixes real English issues on the way (English-only accessible labels, and symbols sent to
   text-to-speech). **Immediate English fix, before any of the rest:** make `spoken_form` rewrite U+2212 ("−") as
   well as ASCII "-", because 474 English lines reach the synthesiser with the raw symbol today; then move
   `spoken_form` into `i18n/format.ts` so Python and TypeScript cannot diverge.
2. **Ship Spanish (`es-419`) for all math lands, the interface, the grown-up area, the store listings and the
   privacy policy.** Native reference voices, an educator reviewer, a family play test. Label the reading lands
   "Reading in English". Why: the largest need and audience per unit of work, a clear gap against free rivals, and
   a strong reason for teachers in bilingual and dual-language classrooms to recommend Wonderlings.
3. **Language as a dimension of the voicepacks spec's packs** (3.4), bundled in the native apps by its staged
   default, plus an engine longevity plan (pin and mirror Chatterbox, evaluate the es-mx-latam finetune, test a
   maintained successor). Why: without packs, two languages and a few more lands push the mobile install past what
   parents will download; without an engine plan, a retired model is a single point of failure for every language.
4. **A bridge between languages, chosen deliberately (revision 2: now a decision, decision 6).** The first draft
   recommended a per-line "hear it in the other language" tap and justified it with Portland's lottery study of
   dual-language immersion ([RAND, via EdWeek](https://edweek.org/teaching-learning/dual-language-programs-boost-student-achievement-in-english-study-finds/2017/11)).
   That study evaluates a whole programme that **keeps the two languages apart** by subject or time; it is not
   evidence for repeating each line in the other language, and bilingual-education guidance generally discourages
   concurrent line-by-line translation because children learn to wait for their stronger language (for example
   Legarreta 1979 and the CAL *Guiding Principles for Dual Language Education*; not re-checked this session). The
   options to compare: (a) language chosen **per session or per land** (separation, as in dual-language models);
   (b) a **grown-up-only** "hear it in English" in co-play; (c) a **"math words in both languages" card** (diez = ten,
   más = plus) as a deliberate bridge; (d) a per-line tap, rate-limited or limited to key terms. Cost: (b) and (d)
   need both packs on the device, which the voicepacks size budget does not include yet.
5. **Automatic voice checking for every language**, as specified in 3.4: forced alignment and recognition on the
   human-pitch render, a per-language normalizer that keeps gender, sound lines exempt, and every gendered count of 21
   or more and every operator line sent to a native listener regardless. Why: about 10,000 clips per language today
   cannot be checked by ear alone, and one wrong number word heard by a child breaks a parent's trust; a naive
   Whisper check would miss exactly that error.
6. **Spanish reading as its own curriculum** ("Lectura"), from TEKS SLAR and Common Core en Español, with recorded
   syllables. Why: dual-language classrooms need it, few free products serve it, and Spanish reading is faster to
   teach, so the lands can be shorter. It is new content, not translation, so it comes after Spanish math.
7. **Brazilian Portuguese, then French.** Why: large Android markets, Latin script, and grammar the Spanish work
   already handles. French needs the region split for 70-99.
8. **Fonts and spacing.** Atkinson Hyperlegible Next for the interface, Andika's primer letterforms for the reading
   lands, a letter-spacing setting, and per-script fonts loaded only when needed. Why: clear letterforms and spacing
   have evidence, and the reading lands need letter shapes that match handwriting.
9. **Show, then say** (4.7): a wordless demonstration on a neutral copy for every first hint, never on the child's
   board. Why: every activity keeps working in languages not yet recorded and for children who cannot hear the
   voice, without breaking the hint ladder.
10. **Arabic as the first right-to-left language**, after research on number-line direction, digits, diglossia and
    the form of address. Why: the highest humanitarian reach (refugee and crisis education has trial evidence for
    tablet games), and the highest cost and risk, so it goes last among the first six.
11. **An Asian language decided on data after Spanish ships:** Hindi (largest market, new script, gendered verbs,
    irregular number words; Chatterbox has `hi` and a Hindi finetune) or Indonesian (cheapest grammar and transparent
    number words, but **no voice engine in this plan**; its engine cost decides whether it is really cheapest).
12. **A first-run language step** (3.4): default from the device, otherwise a one-tap picker with language names in
    their own language, before the name screen. Why: without it the Spanish-dominant parents of section 1.1 meet an
    English gate first.

## 9. Decisions for Tyler

| # | Decision | Options | Recommended default | Why |
|---|---|---|---|---|
| 1 | First language | Spanish; Portuguese; several at once | **Spanish only, then the next** | Three quarters of US English learners; prove the pipeline on one |
| 2 | Which Spanish | One neutral Latin American catalog; Mexico; Spain too | **One `es-419` catalog with Mexican vocabulary and accent; no Spain variant yet** | 57% of US Hispanics are of Mexican origin; Mexico is a top-5 download market |
| 3 | What Spanish covers at launch | Math only; math and reading | **All math lands, interface, grown-up area, store, privacy; reading lands stay English and are labelled** | Reading is a separate curriculum per language |
| 4 | Voices and engine | Native readers; the English readers cloned into Spanish; engine: Chatterbox general model, its es-mx-latam finetune, or a maintained successor | **Paid, consented native actors (Mexican or US-Latino) under cloning-reference licences for the narrator and the core cast in every language, as *stores* D8; dataset clones (Multilingual LibriSpeech) only for natives, credited as *stores* G12; a native accent check per speaker. Engine: pin and mirror Chatterbox, evaluate the es-mx-latam finetune first (licence permitting), and test a maintained successor before the first Spanish render** | Parents hear an accent at once; the README warns cross-language clones inherit the reference's accent; Chatterbox is retired |
| 5 | Character names | Keep all; translate all; translate meaningful names only | **Keep names, let the Spanish reviewer veto any that is hard to say (Rhythm likely becomes Ritmo); always rewrite sounds and catchphrases** | Names carry the brand and the sticker book; sounds are words in each language |
| 6 | Bridge between languages | (a) language per session or land; (b) grown-up-only "hear it in English" in co-play; (c) a "math words in both languages" card; (d) a per-line tap, rate-limited | **(a) plus (c) with Spanish; (b) as an opt-in for co-play; no per-line tap for children until a bilingual educator and a family test support it** | The cited evidence supports separation, not concurrent translation; (c) is a deliberate bridge at no pack cost |
| 7 | Where the language setting lives | Per device; per child | **Per device now; per child when multi-child profiles ship** | Siblings differ; there is one child per device today |
| 8 | Who translates | Professionals and an educator; machine translation reviewed; community | **Professional children's localizer plus a bilingual K-2 math educator plus a family play test. Machine translation only for drafts. Community reports of mistakes welcome, never community-written child copy** | Children's and parents' trust is the moat |
| 9 | Message format and library | ICU MessageFormat 1 with FormatJS; Lingui; Paraglide; MessageFormat 2 | **ICU MF1 catalogs, compiled at build time with FormatJS, behind `i18n/format.ts`; review MF2 in 2027** | Translator tools read MF1 today; one file to change later |
| 10 | Second and third languages | Portuguese, French, Indonesian, Hindi, Arabic | **Brazilian Portuguese, then French; decide the fourth with download data from the Spanish launch** | Same grammar machinery; large markets |
| 11 | How the app speaks to the child in gendered languages | Neutral copy; an address setting; ask the child | **Neutral copy in Spanish, Portuguese and French; an on-device address setting chosen by the grown-up for Arabic, Hebrew and Hindi; never ask the child** | Data minimization; the platforms already offer the same setting |
| 12 | Number-line direction in right-to-left regions | Always left to right; follow local textbooks | **Left to right until the textbook review is done, then follow the local grade 1 books** | Research shows reading direction shapes the mental number line; the local convention is unverified |
| 13 | Voice bitrate | 32 kbps; 24 kbps; 20 kbps | **Test 24 kbps blind; adopt it if listeners cannot tell** | A quarter less to download in every language |
| 14 | Mainland China | Plan it; leave it | **Leave it until someone researches the rules for children's education apps there** | Separate regulatory work, not researched here |
| 15 | What the "dyslexia fonts" non-negotiable means | (a) ship a named dyslexia font; (b) clear letterforms matching handwriting, generous size, a letter-spacing control; (c) both | **(b): Atkinson for interface text, Andika's primer a and g for letters being learned, and a spacing setting** | Kuster 2018 found no benefit from dyslexia fonts; spacing has some evidence (Zorzi 2012) with mixed replications; Tyler decides, the document does not |
| 16 | Where Spanish is distributed at launch | US only; US and Mexico (region MX) | **US-only Spanish at launch (store availability limited to the US); Mexico later, after research into the SEP curriculum, Mexican children's data law and local store ratings** | The curriculum (CCSS) and the law researched here are US-only; a Spanish listing would otherwise be installed in Mexico |
| 17 | How the voice is paid for | (a) every line; (b) templates plus number-word slots; (c) hybrid | **Run the seam listening test on Spanish, then choose; default (c) if seams pass** | (b) or (c) could cut per-language recording by half or more (section 7.2) |
| 18 | First-run language | English only until the grown-up area; device language; picker | **Device language if shipped, else a one-tap picker in each language's own name, before the name screen; never flags** | The audience in 1.1 is Spanish-dominant parents |

## 10. Not verified in this session

- Page fetches were blocked; facts come from search engine quotes of the pages cited.
- The share of English learners by grade (a secondary source said about 16% in K-2, from older data). NCES says the
  K-2 share fell by 0.2 to 0.3 points from 2019 to 2021, without the level in the quote.
- The Arabic, Chinese and Vietnamese EL counts came through a machine-translated copy of the NCES table.
- **Verified in revision 2** (critique fetch of the GitHub README): Chatterbox's 23-language list (no Indonesian,
  no Vietnamese), its MIT licence, its retirement since August 2026, its accent warning for cross-language cloning,
  and the Latam Spanish and Brazilian Portuguese finetunes. **Still unverified:** the finetunes' model-card licences
  (huggingface.co did not resolve).
- Atkinson Hyperlegible Next's exact language list (Vietnamese in particular).
- How Egyptian, Saudi and Moroccan grade 1 textbooks draw the number line and write equations.
- ~~Apple's own table of storefront languages for the US~~: verified in revision 2 (section 3.6).
- The competitor table in section 1.2 (every row).
- The RAE's exact wording on "veintiún" before feminine nouns.
- Bilingual-education guidance on concurrent translation (Legarreta 1979; CAL Guiding Principles).
- Play's current asset-pack size limits (the critique of *living-world* found 1.5 GB per pack and 4 GB in total on a
  page citing a September 2025 change; the voicepacks spec owns this).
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


## 12. Revision 2: response to the critique

| Sev. | Critique issue | What changed (section) | Agree? |
|---|---|---|---|
| High | Voice plan rests on a retired engine; regional finetunes missed | 3.4 "Rendering engine, and its longevity": pin and mirror by hash, record the environment, evaluate es-mx-latam and pt-BR finetunes first, name and test a successor, `ENGINES.md`; decision 4; 1.3 note; section 10 | Agree |
| High | Cost model stale at commit; per-place assumption wrong; conflicts with voicepacks | 0 items 3 and 5; 2 table re-measured at `b1e785d` (9,845 / 474 / 2,024); 7.1 now cites one shared table (voicepacks §1, regenerated from `coverage.json`); lines modelled by number range, not a flat 1,000 | Agree. The voicepacks rev. 3 projection (1.8-2.3 GB WebM) replaces both earlier ranges |
| High | Delivery contradicts voicepacks and the mobile ADR; merge not done | 3.4 "Files and delivery: merged": `packs/<lang>/<pack>/`, the spec's hashed names, its staged bundled-first mobile default, iOS 26 floor, Amazon and sideload case, Capacitor plugin spike; header | Agree |
| Medium | Line-id contradiction; existing `spoken_form`; U+2212 bug; third copy in `audio/narration.ts` | 3.2 and 3.3: ids stay on display text (+ language); speech in the clip recipe; `spoken_form` moves to TS; U+2212 fix in recommendation 1; inventory row added | Agree |
| Medium | Whisper check cannot catch gender errors | 3.4 checks: human-pitch render, forced alignment first, gender-keeping normalizer, sound lines exempt, mandatory native listen for counts ≥ 21 and operators; recommendation 5 | Agree |
| Medium | `address` stored in an exported store | 3.1: moved to the `profile` store under the include-the-name choice, with a test | Agree |
| Medium | Bilingual tap justified by the wrong evidence | Recommendation 4 and decision 6 reframed with options (a)-(d) and the evidence gap stated; default (a)+(c), (b) opt-in | Agree |
| Medium | No first-run path for Spanish-dominant families | 3.4 "Choosing the language at first run"; recommendation 12; decision 18 | Agree |
| Medium | "Complete or not shipped" ties English to translation; contradicts the device-voice filler | 3.5 gate is per land and per language with a "coming in Spanish" card; 3.4 device voice allowed for other languages only with an on-device voice in that language | Agree |
| Medium | Number-word slots and on-device synthesis missing | 7.2 costed comparison (a)/(b)/(c); decision 17 | Agree; the estimates for (b) are marked U until the seam test |
| Medium | Competitor gap asserted, not verified | 1.2 table of competitors to verify; claim restated as a combination; section 0 item 1 | Agree; the table could not be filled this session (no search budget for it), so every row says "to verify" |
| Medium | Fallback voice source repeats the likeness risk; accent unproven | 3.4 reference voices aligned with *stores* D8; accent gate; decision 4 | Agree |
| Low | Dyslexia-font non-negotiable reinterpreted silently | Section 6 text; decision 15 | Agree |
| Low | Region defaulted from language; Mexico unresearched | 3.1 region default from device or storefront; decision 16 (US-only Spanish first) | Agree |
| Low | Indonesian and Vietnamese have no engine | 1.3 rows; recommendation 11 | Agree |
| Low | "veintiún" rule overstated | 3.3 "Agreement, as house style"; section 10 | Agree |
| Low | Ghost-hand nudge can auto-solve | 4.7: neutral copy only, gesture cue for targets ≤ 2, a test | Agree |
| Low | Stale details (Pip, reading lands, Godot, Apple table) | 3.3 Pip replaced; 4.1 English reading lands hidden in Spanish mode unless a grown-up enables them; 3.7 follows the Godot freeze; 3.6 Apple table verified | Agree |
