# A world that keeps growing, ethically: lands, seasons and stories for years

- **Date:** 2026-11-29 · **Status:** research and design for Tyler. Nothing in it changes code. Each decision in §8 has a recommended default, and Tyler decides.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* This document covers one part of that: how the world keeps growing for years (new lands, areas, seasonal moments and stories) so that children and families come back, **without** fear of missing out (FOMO), timers, limited-time pressure or manipulative live operations ("live-ops": running a game as a service with timed events). It also covers the reward and practice engine as the long-term reason to return, grade bands beyond K-2, an authoring pipeline that makes a new area mostly data, and a release cadence the team can keep up.
- **Companion documents:** *sust* = `docs/plans/longevity/sustainability.md` (money, people, costs), *stores* = `docs/plans/longevity/stores-and-compliance.md` (store rules, release train, saved progress), *lang* = `docs/plans/longevity/languages.md` (voice packs per land and language), *evidence* = `docs/plans/longevity/evidence-without-tracking.md` (learning evidence with no data collected), and *zones* = `docs/plans/specs/zones-and-paths.md` (how lands stay whole and lead to each other; written the same day). Design sources in this repo: `docs/design/story-bible.md`, `docs/product/world-design.md`, `docs/product/expansion-plan.md`, `docs/curriculum/architecture.md`. This document builds on them and does not repeat them. Where it disagrees with *zones*, it says so (WG2, WG4).
- **IDs:** growth rules **W1–W10**, findings **F1–F28**, gaps **WG1–WG17**, recommendations **WR1–WR14**, decisions **WD1–WD14**.
- **Evidence labels:** **(S)** from a web-search summary of the named source, which usually quotes it; read the source itself before relying on an exact figure. **(R)** seen in this repository, with a file and line or a commit. **(U)** unverified: my estimate, my arithmetic or my design judgement.
- **Method limits:** this session could not open pages directly. `downloads.regulations.gov` (the Federal Register text of the COPPA rule) and `pmc.ncbi.nlm.nih.gov` (the full text of Radesky et al. 2022) failed to resolve. Both hosts must be allowed in the session's network settings before anyone checks exact quotes, so every external fact here is (S). The brief names `docs/plans/specs/reward-engine.md`: **that file does not exist.** The reward engine as built is `rewards/` (rule types in `rewards/rewardTypes.ts`), and its design is `docs/product/expansion-plan.md` §4; WR9 asks for the missing spec. The brief allows one file, so the interactive capacity model that `CLAUDE.md` asks for is specified in §9 and not built.

---

## 1. Summary

1. **Mathlings already has the hard part right.** Rewards are deterministic and read only mastery, and a test bans chance and the clock from the reward engine (R: `rewards/noVariableRatio.test.ts:29,39`). No place is ever locked (R: `core/constants.ts`, `ALL_AREAS_OPEN`). Unbuilt lands show a paintbrush, never a padlock (R: `world/pieces.tsx:150`). Collections are finite and nothing is ever taken back (story bible §8). The job is to keep all of that true while the world grows for ten years.
2. **One rule makes growth ethical: arrive and stay.** Everything that ships stays forever, for every child. Nothing in the child's world reads the calendar. Return is *pulled* by learning and story, never *pushed* by notifications, guilt or deadlines. §2 turns this into ten rules a test can hold (W1–W10).
3. **Manipulative live-ops are the norm in children's apps, so refusing them is a real difference.** In the apps played by 160 children aged 3 to 5, 80% had at least one manipulative design: parasocial relationship pressure (pressure from a character the child loves), fabricated time pressure, navigation constraints, and lures to keep playing. Children from lower-income homes met more of them (Radesky et al. 2022, S). Even gentle games tie seasonal items to the clock (Animal Crossing; Toca Boca World's Friday gifts), and Toca re-releases old gifts every year so that new players "haven't missed out" (S). That re-release admits the harm.
4. **Law and the stores are moving toward this line.** The EU's July 2025 guidelines for minors say streaks, autoplay and push notifications should be off by default. The Digital Fairness Act proposal (2026-11-11) would ban paid loot boxes for under-18s. The FTC's 2025 order against Genshin Impact's publisher cost $20M. The FTC dropped its proposal to require parental consent for push notifications from the 2025 COPPA amendments, but said it is still concerned (all S). Building to the stricter line now costs Mathlings nothing.
5. **Young children cannot plan around "ends Sunday".** Children know the current month and season only at about 7 to 8 (Friedman's work, S). A calendar-limited event is unfair to most of the K-2 band by construction. They also do not need weekly novelty: 3-year-olds learned more words from the same story read three times than from three different stories (Horst et al. 2011, S).
6. **Healthy return comes from competence, autonomy and relatedness** (Ryan, Rigby and Przybylski 2006, S) and, for learning, from spaced review (Cepeda et al. 2008, S). The repo has the review engine: a 14-day half-life, interleaved reviews, and a review visit at most once a day (R). One line needs fixing: the review visit says **"I miss you!"** (R: `story/progress.ts:185`). That is the character-sadness pattern Radesky's team classes as parasocial pressure. *Zones* keeps the line and adds a "misses you" heart badge. The guide should invite the child to the *place* instead.
7. **Three structural gaps stop the world from growing.**
   - **Opening a land is code, not data.** Opening the Coral Reef touched 37 files across 17 top-level folders, and Octopus Cave 39 files across 16 (R: commits `449b839`, `3776bc7`).
   - **Narration grows with every item.** There are 9,845 lines today, and the Reef's three guides alone have 3,006 (R: `scripts/narration/lines.json`). At the measured 25.5 KB per clip (R: expansion plan §7), that is about **245 MB per audio encoding once rendered** (U), and it is still one sprite (one audio file holding every line).
   - **The saga cannot end for its own audience.** The finale land, Starlit Space, teaches Grade 3 skills (R: `story/lands.ts:758-812`), so a K-2 child never flies the Star Rocket. *Zones* Q1 would make Starlit Space a K-2 science land, which helps; the finale moment still needs to be tied to the K-2 lands (WR5).
8. **The design (§6) has five kinds of growth: lands, areas, short stories, seasons, and the child's own collection growing.** Each has its own cadence.
   - When something opens, every child hears about it once, from its host. The child can skip it, and replay it from the journal.
   - Seasons are world looks the child chooses, never the calendar.
   - The K-2 saga ends with the Star Rocket. Grade 3 becomes the second story, "Beyond the stars".
9. **A cadence the team can sustain (U):** two lands a year (late July and late January), one smaller drop in each quarter between them, and a monthly maintenance release. At about 10 areas a year, the **46 unbuilt K-2 areas** take about 4½ years. The world already designed is a multi-year roadmap with nothing new to invent. Precedent: Minecraft moved from one big summer update to several smaller free "game drops" a year, which a Mojang lead later called "more sustainable" (S).
10. **Grade bands:** keep this app at K-3, inside the Apple Kids 6–8 band that *stores* D3 recommends. Apple allows one band per app, and the Made for Kids flag cannot be changed after approval (S). Decide grades 4–5 in 2028, probably as a sibling app.
11. **First three actions:**
    - **WR1:** the growth rules as tests (days).
    - **WR2:** land packs, so that an area is data (weeks).
    - **WR3:** per-land audio and art packs with a line budget per area (weeks, and urgent because of the 245 MB).

---

## 2. The growth rules

These sit beside the Non-negotiables in `CLAUDE.md` and the refusals in story bible §9. Each one can be enforced by a test or a release gate.

| # | Rule | What it means in the game | How it is held |
|---|---|---|---|
| **W1** | **Arrive and stay** | Every land, area, story, season, sticker and look stays forever, for every child, once it ships. There are no end dates, no rotation and no "vault". | A schema test: no content type has an `until`, `endsAt` or date-window field. |
| **W2** | **No calendar in the child's world** | Nothing a child can play, earn or see depends on the date or the time. Two exceptions: the existing once-a-day cap on review visits (R: `story/progress.ts:104`), and a grown-up's own daily limit. | Extend the reward engine's clock ban (R: `rewards/noVariableRatio.test.ts:39`) to `story/`, `world/` and `content/`, with `localDay` allow-listed for the review cap. |
| **W3** | **Pulled, never pushed** | No push notifications, no app-icon badges, no email to anyone about the child, no daily login reward, no streak. A character never says it is sad, lonely or missing the child. | The permission-diff gate (*stores* §7.3) and a banned-phrase list in `story/story.test.ts` (WR1). |
| **W4** | **Announced once, kept forever** | Anything new is announced once, by its host, can be closed with "Later", and can be replayed from the journal. | One `storySeen` key per release (6.2). A test that every release moment has "Later" and a journal entry. |
| **W5** | **Never punish the absent** | A child who returns after six months finds new things, not missed things. There is no "you missed" and no flood of old moments (R: `shell/App.tsx:149-168` already counts earned moments as seen for learners who had progress before the story existed). | Banned phrases. A test that one launch shows at most one release moment. |
| **W6** | **Rewards read learning and effort only** | As today: deterministic, from mastery or the attempts trace. Never chance, currency, a shop, time or visits. | The existing `rewards/noVariableRatio.test.ts`. |
| **W7** | **Only add** | No place, skill or reward id is renamed or removed. Saves and backups stay readable (*stores* §7.4). A teacher's map does not change during a school year, except for fixes. | A snapshot test of every id ever shipped: each still resolves. |
| **W8** | **Content never changes the data story** | A content release adds no permission, network call, SDK or data field. It is then never a "significant change" that needs parents to consent again (*stores* §2.1, R11), and the store privacy labels stay true. | The permission diff, the CSP `connect-src 'self'`, and the existing zero-third-party-requests e2e. |
| **W9** | **A land opens complete** | Every activity, painting and guide is done, and every line is voiced in every shipped language. An educator has reviewed it, and it has passed the accessibility checks. "Being painted" never carries a date. | A store build fails while any line is still waiting for its render (today `audio/lines.test.ts` only tolerates pending batches). *Lang* §3.5. |
| **W10** | **Finite and calm** | Every land's collection ends in "you explored it all". The world can be finished, finishing is celebrated, and no lure follows it. | A catalogue test: every land's set is finite, and every item has a rule in plain words. |

---

## 3. Findings

### 3.1 Manipulative live-ops, and how common they are in children's apps

- **F1. Radesky et al. 2022** (*JAMA Network Open*, doi 10.1001/jamanetworkopen.2022.17641) coded the apps played by 160 children aged 3 to 5. 80% of the apps had at least one manipulative design feature, and almost every child played at least one such app. The types were:
  - parasocial relationship pressure;
  - fabricated time pressure, such as a countdown shown at a pause to make play last longer;
  - navigation constraints;
  - lures to keep playing or to buy.

  Manipulative design was more common in apps played by children from lower socioeconomic homes, and in "general audience" apps (S). Radesky's 2024 testimony to Vermont lawmakers explains why characters work so well as levers: children love their favourite characters, so they are especially open to pressure from them (S). *Relevance:* Mathlings' whole return loop speaks through beloved characters, so its copy needs a test (WG2, WR1).
- **F2. Zagal, Björk and Lewis 2013** ("Dark Patterns in the Design of Games") name *temporal* dark patterns, which manipulate the time a player must invest. Two of them are *grinding* and *playing by appointment*: returning on a schedule the game sets (S). Deterding, Stenros and Montola (DiGRA 2020) argue that a pattern list is a weak basis for ethics (S). The useful test is therefore the *effect on the player*, which is how W1–W10 are written.
- **F3. Petrovskaya and Zendle** (*Journal of Business Ethics* 181(4), 2022) asked 1,104 players about monetisation they found unfair, misleading or aggressive. They found 35 techniques in 8 domains (S). This search could not confirm how the paper classes limited-time offers.
- **F4. Even gentle games tie content to the clock.**
  - Animal Crossing: New Horizons runs on the console's real-time clock. Its seasonal events and items appear for a window, and players and critics describe FOMO and thin "seasonal item" updates (S: press and opinion pieces, not measured data).
  - Toca Boca World gives gifts at its Post Office every Friday. Some gifts are tied to an event window, and an annual "Gift Bonanza" re-releases earlier years' gifts so that new players "haven't missed out" (S: store listings).
  - These are the patterns W1 and W2 exclude.
- **F5. FTC and HoYoverse (January 2025).** The publisher of Genshin Impact agreed to pay $20M, to stop selling loot boxes to under-16s without parental consent, and to disclose loot-box odds and virtual-currency exchange rates. The order was proposed and needed a court's approval (S). Randomised rewards are now an enforcement target, not only a design taste.

### 3.2 Where regulators and the stores are heading

- **F6. COPPA as amended in 2025.**
  - The final rule was published on 2025-04-22 (90 Fed. Reg. 16918), took effect on 2025-06-23, and has a general compliance date of 2026-04-22 (S; story bible §9).
  - The FTC **declined** to adopt two 2024 proposals: parental consent before sending children push notifications, and a bar on using persistent identifiers to "encourage or prompt use" of a service.
  - It said it remains concerned about engagement techniques that keep children online (S: law-firm summaries; the Federal Register text could not be opened here).
  - *Relevance:* push notifications to drive return are still legal, and the regulator has signalled it may come back to them. W3 refuses them anyway.
- **F7. UK Children's Code.**
  - Standard 13 forbids nudges that lead children to give up privacy, and encourages positive nudges such as break prompts and pause-and-save. The consultation draft named "reward loops or positive reinforcement techniques (such as likes and streaks)"; the final text should be checked for that wording (S).
  - The ICO's 2023 tips for game designers ask for checkpoints and break prompts, and for randomised rewards to be risk-assessed. The ICO notes that the tips are under review after the Data (Use and Access) Act 2025 (S).
- **F8. EU guidelines on minors under the Digital Services Act (DSA), Article 28**, published 2025-07-14.
  - They recommend that features driving excessive use be off by default: streaks, autoplay, push notifications and read receipts.
  - They say minors should not be exposed to virtual currencies or loot boxes that lead to unwanted spending.
  - They are voluntary, but the Commission uses them as its compliance benchmark. Micro and small enterprises are outside them unless designated a very large platform (S).
  - Mathlings hosts no user content, so it is probably not an "online platform" under the DSA at all (U). The guidelines still show where European expectations sit.
- **F9. EU Digital Fairness Act proposal**, reported as adopted by the Commission on 2026-11-11 (S, secondary coverage).
  - It would ban paid loot boxes for under-18s and ban pay-to-progress for minors.
  - It would keep in-game currencies off by default for minors unless a parent approves.
  - It includes an express ban on manipulative interfaces.
  - It is a proposal: Parliament and the Council can change it.
- **F10. Texas SB 2420 (App Store Accountability Act) is in force.** The Fifth Circuit stayed the district court's injunction in May and June 2026, and the Supreme Court declined to vacate the stay. The appeal on the merits is pending (S). Apple's implementation makes parents consent again to "significant changes" and leaves it to the developer to decide what is significant (*stores* §2.1). *Relevance:* every content release must stay clearly non-significant (W8).
- **F11. Apple guideline 2.5.2.** Apps must be self-contained and may not download, install or execute code that introduces or changes features. Apple enforced it against several apps in 2026 (S). New lands therefore arrive **in a reviewed app update**, never as downloaded code (*stores* §7.2 "Must never"). Data and media (pictures, audio, JSON) are a different matter (F28).

### 3.3 What brings children back in a healthy way

- **F12. Self-determination theory and games.** Ryan, Rigby and Przybylski (2006, *Motivation and Emotion* 30) found that felt autonomy, competence and relatedness each independently predicted enjoyment and the intention to play again (S). Their 2010 follow-up ties both a game's appeal and its effect on well-being to the same three needs (S). *Relevance:* the ethical return engine makes the child feel able (mastery), free (every place open, the child chooses) and connected (guides, co-play). It does not use clocks.
- **F13. Learning built into the mechanic keeps children playing.** Habgood and Ainsworth 2011: children chose to play the version with intrinsically integrated math about 7 times longer (R: story bible §2, citing the study). New content must keep the math as the plot, not add "seductive details" (story bible §7, rule 10).
- **F14. Spaced review.** Cepeda et al. 2008 (*Psychological Science* 19(11), more than 1,350 people) found that the best gap between study sessions grows as the time a fact must be remembered grows (S). In a classroom, Barzagar Nazari and Ebersbach (2019, 213 third and seventh graders) found that spaced math practice helped the third graders only on the test one week later. Their 2020 study found no robust effect on remembering procedures (S). *Relevance:* spacing is the principled reason to return, but the evidence for young children's math is thinner than the lab evidence. The review loop must never be oversold to parents (*stores* §6.3).
- **F15. Repetition helps young children.** Horst, Parsons and Bryan (2011): 3-year-olds who heard the same story three times learned and kept new words; children who heard three different stories did not (S). *Relevance:* a K-2 child does not need weekly novelty. Replaying a known land is learning, so a slow cadence is fine.
- **F16. Novelty fades in weeks.** In a 14-week study of 756 university students, a gamification effect began to fall after about four weeks (Rodrigues et al. 2022, S). A 2026 meta-analysis of K-12 e-homework warns that studies shorter than four weeks mostly capture novelty (S). *Relevance:* a content drop is a short boost. Lasting return has to come from F12 and F14.
- **F17. Calendar time develops late.** Friedman (2000, *Child Development*, four studies, 261 children aged 4 to 10): young children confuse the near future with the recent past. Knowledge of the present day arrives at about 6, and of the present month and season at about 7 or 8 (S, the latter via a later paper citing Friedman 1990). *Relevance:* "only until Sunday" cannot be understood by most of the K-2 band, so it pressures them without informing them.
- **F18. Stopping matters as much as starting.** In Hiniker et al. (CHI 2018), 24 families used a video app in three versions. The version that played the next video automatically reduced children's autonomy and self-regulation, made viewing last longer, and led parents to step in more often (S). A University of Washington release on Hiniker's 2016 work is titled "Two-minute warnings make kids' screen time tantrums worse" (S, title only). *Relevance:* a new land must never become an autoplay lure or a countdown. The goodnight ritual (story bible §8, #9) is the right companion to growth.
- **F19. Summer is a real learning moment.** In one NWEA study by Kuhfeld, students lost on average up to a third of their school-year math gains over the summer, and only about half dropped at all. In 2023 data, summer loss was significant in math and flat in reading (S). Camp Khan Kids (free, ages 2 to 8, four weekly themes in summer 2026) is self-paced, and missing a week is fine because the camp stays open all summer (S). *Relevance:* a spring drop with a summer pack for grown-ups helps learning, as long as it never expires (W1).

### 3.4 How long-lived products ship content

- **F20. Minecraft.** In September 2024 Mojang replaced its single free summer update with several free "game drops" a year, each smaller and themed, and moved its showcase to twice a year. In March 2026 a Mojang product lead said the rhythm "does feel more sustainable" (S). Every drop is permanent and free, which is the "arrive and stay" model at scale.
- **F21. Khan Academy Kids.** The app adds seasonal shelves (a winter shelf with kindness activities; summer songs and books) and says it is "always adding new content" (S). Camp Khan Kids runs on top of the same app (F19). Its weekly emails to registered grown-ups have no equivalent in Mathlings, which has no accounts. Mathlings' version is a website page and printables (6.8).
- **F22. The pattern.** Products that families trust make new content **free and permanent** and announce it to grown-ups. Products that monetise attention attach **clocks, currencies or appointments** to it. The content itself is the same; the clock is the harm. (U: synthesis of F4, F20, F21.)

### 3.5 Telling families without notifications

- **F23. Apple In-App Events.**
  - They are event cards on the App Store, with badges that include *Major Update* and *Special/Live Event*.
  - An event can last up to 31 days, can be published up to 14 days before it starts, and at most 10 can be live at once (S: Apple help pages and WWDC21).
  - This search could not confirm whether they are allowed or restricted for Kids Category apps.
- **F24. Google Play promotional content.** A *Major update* card has a fixed 28-day duration, events last at most four weeks, and a request to be featured must be sent 14 days ahead (S: Google help). Whether Families apps can use it was not confirmed.
- *Relevance of both:* these cards reach **parents in the store**, not children in the app, and they carry no tracking. They are the ethical replacement for push notifications. The card ends after its window, but the land stays, so the card's wording must not say "limited time" (WR13).

### 3.6 Older grade bands

- **F25. Apple Kids Category.** An app picks one band: 5 and under, 6–8 or 9–11. Apple's help says the Made for Kids selection cannot be changed once App Review approves it, and later updates must keep following the Kids guidelines (S). *Stores* D3 recommends the 6–8 band.
- **F26. Children's design groups.** Nielsen Norman Group's children's research is commonly summarised as needing at least three design groups: 3–5, 6–8 and 9–12 (S, secondary). I could not verify the common claim that older children reject designs that look young; it is a design risk (U), not a finding.
- **F27. Grade 3 math has four critical areas:** multiplication and division within 100, fractions (especially unit fractions), rectangular arrays and area, and two-dimensional shapes (S: state reproductions of the Common Core introduction). The world design already places 11 Grade 3 areas in Sunny Savanna, Polar Ice and Starlit Space (R: `docs/product/world-design.md` §1).

### 3.7 Shipping large content without a server

- **F28. Store-hosted asset packs keep the "no server, no data" posture.**
  - **iOS:** Apple's Background Assets can use Apple-hosted asset packs, with 200 GB of hosting included in the developer membership. Apple calls On-Demand Resources a legacy technology to migrate from (S: WWDC25 session 325).
  - **Android:** Play Asset Delivery allows on-demand packs of up to 512 MB each, 1 GB for all install-time packs, 2 GB for all packs and 50 packs (S, page undated).
  - **Web:** the PWA can cache per-land packs from its own origin, which `connect-src 'self'` already allows.
  - *Lang* §3.4 already plans voice packs per land on these routes. A land's art and data can ride the same packs (WR3).

---

## 4. What this repository already gets right

| Practice | Where (R) |
|---|---|
| Reward rules are a closed, deterministic union: always owned, skill mastered, place helped, land helped, count of skills mastered. A test bans rule names containing time, daily, streak, expire or season, and bans the clock and randomness in the engine's code | `rewards/rewardTypes.ts`; `rewards/noVariableRatio.test.ts:29,39` |
| Accessibility themes are never rewards | `rewards/noVariableRatio.test.ts`; expansion plan §4 |
| Every area is open; the skill graph suggests the next one and locks nothing | `core/constants.ts` (`ALL_AREAS_OPEN`) |
| Unbuilt lands say "Newton is still painting this land!", with a paintbrush and never a padlock; a painted-only area plays its guide's hello | `world/LandView.tsx:11`; `world/pieces.tsx:150`; `world/LandView.tsx:233` |
| Story moments react to mastery, never to time; each is shown once and can be closed with "Later" | `story/progress.ts`; story bible §6 |
| Review visits come at most once a day, from the guide of the place | `story/progress.ts:171-189` |
| No flood of old moments for learners who had progress before the story existed | `shell/App.tsx:149-168` |
| Writing rules are tested, and child copy bans "level", "mission", "points", "streak", "wrong" | `story/terms.ts:33`; `story/story.test.ts:132-135` |
| A charted land opens by data plus its activities and paintings, with a written checklist | story bible §11 |
| The reward catalogue builds itself from the open lands, so a new place gets its stickers with no catalogue edit | `rewards/rewardCatalog.ts` header; commit `ba8f16f` |
| Saves only add, and every backup version stays importable | `persistence/db.ts` migration ladder; *stores* §7.4 |

---

## 5. Gaps

| # | Gap | Evidence | Why it matters for "years" |
|---|---|---|---|
| **WG1** | No written reward-engine spec. The brief's `docs/plans/specs/reward-engine.md` does not exist (*zones* also points to "the rewards spec"), and long-run rule types (remembering, stories, ladders that scale) are not designed. | (R) `docs/plans/specs/` has specs for audio, reading, science, voicepacks, the math engine and zones, but none for rewards | Rewards are the thread across ten years of releases. Without a spec, each land invents its own. |
| **WG2** | The review visit says "{sound} I miss you! Come and play at {place} again?" *Zones* keeps that wording and adds a heart badge meaning "a friend misses you" on map arrows | (R) `story/progress.ts:185`; *zones* L1, §3.5 (`badge: "heart"`), §3.7 (`visit_back` "Unchanged wording") | This is the character-sadness pattern (F1). It is also the line a child hears most often over the years. The heart symbol can stay; its words should be an invitation (WD6). |
| **WG3** | A newly opened land says nothing to most children: `arrive_land` fires only when the previous land is helped | (R) `story/progress.ts:133` | "A land that opens with a story" reaches only children who finished the land before it. Everyone else finds it silently. |
| **WG4** | The K-2 saga cannot end. The Star Rocket finale is Starlit Space, whose areas teach rounding, elapsed time, line plots and number patterns (Grade 3 and review). *Zones* §4.3 proposes turning Starlit Space into a K-2 science land (sky, space, building), as owner question Q1 | (R) `story/lands.ts:731-812`; world design §1; *zones* §4.3 | The v1 audience never gets the story's ending, and the ending is the strongest "you did it" a long saga has. *Zones* Q1 would fix the land; the finale moment still needs a home (WR5). |
| **WG5** | Opening a land touches a large part of the codebase | (R) `449b839` (Coral Reef): 37 files across 17 top-level folders; `3776bc7` (Octopus Cave): 39 files across 16 | At this cost per area, 57 more areas are years of engineer time, not content time. |
| **WG6** | Item families are hand-written functions per land, and the story data of all 14 lands is one file | (R) `content/generators.ts:258` (`reefItems`), `:329` (`octopusCaveItems`); `story/lands.ts` is 1,463 lines | Authors who are not engineers cannot add an area, and merge conflicts grow with every land. |
| **WG7** | Narration grows with every item, and it is still one sprite | (R) `scripts/narration/lines.json`: 9,845 lines, 62 speakers. Inky (one area) has 1,867; the Jungle's four guides have 2,218 together. `audio/sprite.ts` loads one sprite | 9,845 × 25.5 KB is about 245 MB per encoding once rendered (U). 46 more K-2 areas at the live areas' average (746 guide lines each) add about 34,000 lines (U). One install cannot carry that. |
| **WG8** | Voices depend on one GPU machine, and new lines play the on-device voice until it renders them | (R) `CLAUDE.md` (the Reef batch is pending; the device voice was heard as "loud, robotic"); *sust* §1.11 | A land that "opens" with a robotic voice breaks W9 and the trust of parents who notice. |
| **WG9** | Grown-ups have no "what's new" and teachers have no curriculum version | (R) no CHANGELOG yet; planned in *stores* §7.1 | Teachers need to know what changed and when; parents need the news that brings a family back. |
| **WG10** | Decorative themes and milestone stickers are all earned inside the Jungle: themes at 2, 4, 6 and 8 mastered skills, stickers at 1, 3, 5 and 7 | (R) `rewards/rewardCatalog.ts:44,47`; `story/skills.ts` charts 103 skills | By the second land, every milestone is already owned, and the ladder says nothing for the next 90 skills. |
| **WG11** | Mathlings are Jungle-only (8), though the lore promises "one for every idea in math" | (R) `rewards/rewardCatalog.ts` header; story bible §2 | The collection that carries the story stops growing after land 1. |
| **WG12** | Seasons exist only as four colour themes. There is no design for seasonal world looks, the southern hemisphere or holidays | (R) `rewards/rewardCatalog.ts:315-317` | Seasons done by the calendar would break W2 and be wrong for half the planet. Done as a choice, they are cheap and lasting (6.3). |
| **WG13** | Grade 3 is designed (11 areas), and grades 4–5 are not. The store posture assumes the 6–8 band, which cannot be widened | (R) world design §1, §8 (W5 "after v1"); *stores* D3; F25 | The age band and the art style limit how far "up" the world can grow. |
| **WG14** | The Godot build carries only the Jungle | (R) `CLAUDE.md` ("Godot exports the Jungle only") | Keeping parity would double the cost of every land. |
| **WG15** | Twelve lands show as "being painted", and grown-ups have no roadmap | (R) `core/constants.ts` (`SHOW_UNBUILT_LANDS = true`) | An open-ended visual promise. Gentle today; a broken promise if lands stall for years. |
| **WG16** | Nothing outside `rewards/` stops urgency or time. The banned words have no "hurry", "last chance", "only today" or "miss you". The expansion plan names a "Today's adventure" mix | (R) `story/terms.ts:33`; expansion plan §8 D3 | One future copy edit or content file could add a deadline and no test would fail. |
| **WG17** | There is no way to learn whether returning families find the world alive, by design (no analytics), and no substitute plan | (R) Non-negotiables; *sust* §7 lists the evidence gap | Without signal, the cadence is guesswork. |

---

## 6. The design: a living world

### 6.1 Five kinds of growth

| Kind | What the child sees | Typical size | Engine work? | Cadence (WD1) | How it rewards |
|---|---|---|---|---|---|
| **Land** | A new land opens on the World map: its host, its trip (story bible §8, #10), 4 to 7 areas | 8 to 12 skills, 4 to 6 guides, a painted map and scenes, about 3,000 guide lines (the Reef, R) | Math lands mostly reuse kinds; reading and science need the engines in `docs/plans/specs/` | 2 a year | Skill and place stickers, the souvenir, later a Mathling (WR7) |
| **Area** | A new area in an open land (next: Coral Garden) | 1 to 3 skills, 1 guide, 100 to 1,900 lines (R: Pixel 98, Inky 1,867) | Sometimes a new kind (Octopus Cave added `number_path`, R) | In the quarters between lands | Skill and place stickers |
| **Story** (code word only; "chapter" is a banned child word, R: `story/terms.ts:33`) | A short new story in a place the child knows: a need, 3 to 5 favours on existing skills, a non-math moment, a thank-you | 0 new skills, about 100 to 200 lines (U) | None, once land packs exist (6.7) | Quarterly | One story sticker for doing its favours once (new rule `storyHelped`, effort-based and cumulative, WR9) |
| **Season** | A new look for every open land (rain, autumn leaves, snow, starry night, lanterns), chosen in My Jungle | One painting variant per open land, an ambient effect, a few lines | None | 1 a year | The look is earned like themes today, then stays (6.3) |
| **The child's own growth** | Mathlings grow when a skill is remembered; the treehouse fills with souvenirs (story bible §8, #11 and #12) | Art per growth stage | Small | Continuous | A new stage when a skill is remembered after a gap; it never shrinks (6.4) |

### 6.2 How something new arrives: once, from its host, and kept

```mermaid
flowchart LR
  U["App update installs<br/>at next launch, never mid-activity"] --> M["Map opens"]
  M --> W{"Due story moments"}
  W -->|mastery moments first| H["thanks, souvenir"]
  W -->|then at most one release moment| R["Host: 'Look! Clementine's garden is ready.'<br/>'Do you want to see it?'<br/>Let's go! or Later"]
  W -->|then a review visit, at most once a day| V["Guide invites to the place"]
  R --> J["Journal: News page<br/>replay any time"]
  R --> S["World map: a small sparkle on the new land<br/>until the first visit, with no number, no red, no pulse"]
  U --> G["Grown-up area: What's new in 1.7<br/>what it teaches, standards, size"]
```

- **One release moment per opened land, area, story or season,** keyed `release:<id>` in the saved `storySeen` list (R: `shell/App.tsx:147`). Every child hears it, whatever their progress (fixes WG3). It is separate from *arriving*: the first visit to a land, which *zones* §3.8 moves from saga order to the map. A release moment announces what a new app version opened; an arrival greets the child who walks in.
- **At most one release moment per launch.** Others wait for later launches, so a child back after a year meets the news one piece at a time (W5).
- **The words invite and never rush.** "Is ready" and "want to see?" are fine. "Now", "only", "hurry", "before", "ends", "last" and "don't miss" are banned (WR1).
- **The skill graph still suggests the next place.** The news never overrides the learning suggestion; the child chooses (F12, autonomy).
- **Grown-ups get the same news in words:** the store "What's new", a line in the grown-up area, and the curriculum version (*stores* §7.1, WR11).

### 6.3 Seasons that arrive and stay

1. **A season is a look and a few stories, never a date.** "Rainy Season" gives each open land's painting a rain variant: the living painting's rain, puddles on the stages, frogs that sing at Lily Pond. It also brings one or two short stories that use existing skills ("Count the raindrops in Rhythm's row").
2. **The child chooses it**, in My Jungle's Choose tab, beside the themes that already live there (R: `rewards/ChooserView.tsx`). The default is the paintings as drawn.
3. **It is earned like today's themes and then kept.** The look unlocks by a mastery rule on a ladder that scales with the world (WG10, WR7). Once shipped it is in the catalogue for every child forever (W1). Today's four decorative themes are already named Rainy Season, Starry Night, Festival and Autumn (R: `rewards/rewardCatalog.ts:47`). They become the first four season looks, with the same ids (W7).
4. **An optional grown-up setting, "Follow the sky",** picks the look from the device date and a hemisphere choice: north, south, or tropics with wet and dry seasons. It is off by default. It changes only the picture and never what can be played or earned (W2).
5. **Nature, not holidays.** Rain, leaves, snow, blossom, night sky and lanterns are shared by every family. Religious and national holidays stay out of the child's world: they are not shared, and they fall on different dates in different years and places (U). Grown-up printables may mark holidays if Tyler wants (WD4).
6. **Cost:** one painting variant per open land per season, made on the local pipeline (`docs/product/land-art-pipeline.md`; `generate.py scene`). That is 14 lands × 4 seasons = 56 paintings over the years (U).

### 6.4 The return engine: mastery, review and growth

Three pulls bring a child back. None of them reads a clock in the reward engine.

1. **Review.** The forgetting model (a 14-day half-life) marks mastered skills due. The session interleaves about one review in every four new items (R: `shell/session.ts:30`, `REVIEW_CADENCE = 4`). The guide of the place asks the child back at most once a day.
   - **Change the words (WR7, WD6).** "I miss you!" becomes an invitation about the place: "Plip, plop! New lily pads floated in. Want to count them?" It never says the guide is sad, waiting or lonely, and never says "you forgot". The same goes for the *zones* heart badge: keep the heart, and voice it as "Dash has rhymes for you", not "Dash misses you".
2. **New things.** Release moments (6.2), on the cadence in 6.8.
3. **The child's own growth.** A Mathling grows (egg, baby, big; story bible §8, #12) when its skill is answered right on the first try **after a gap of at least N days** (for example 7). The engine computes this from the timestamps already stored in the `attempts` trace, so it still never reads the clock. It never shrinks.
   - **It cannot be ground out:** playing more often does not make it faster, because the gap is required.
   - **It rewards remembering, not visiting.** It is told as process praise: "Your making-ten Mathling grew, because you remembered how to make ten!"
   - **It shows nothing for the days the child was away:** no meter and no "days since".

**Ladders that scale with the world (WG10, U).**
- Replace the Jungle-sized milestones (1/3/5/7 stickers, 2/4/6/8 themes) with a world ladder: milestone stickers at 10, 20, 40, 60, 80 and 100 skills mastered, and one keepsake per land helped.
- Keep the existing early milestones, so old saves keep their items (W7).
- **Mathlings per land:** one per land's gateway skill once the art pipeline can make them (WG11, WD14).

**What the engine refuses (additions to story bible §9):**
- Content that changes by date. The expansion plan's "Today's adventure" mix (§8 D3) should be **"Newton's mix"**, computed from mastery and never refreshed by the day.
- Event currencies, tokens or "event points" of any kind.
- "Come back tomorrow" or "see you tomorrow" copy, and countdowns to a release.
- Release dates shown to children.
- An unprompted call from a guide at launch. The D3 "Call a friend" moment should start only when the child taps it.
- A "one more" prompt after a land opens or a story ends. The goodnight ritual (story bible §8, #9) and the grown-up's daily limit are the natural stopping points (F18).

### 6.5 A saga that can go on: Book 1 ends, Book 2 begins

"Book" is a code and grown-up word only; children hear "a new story".

- **Book 1 (K-2): the lands with K-2 areas** (world design §1: 53 areas, 7 of them live today, R). The finale must be reachable here (fixes WG4):
  - The **Star Rocket launch** becomes a finale moment, not a land. It plays once the gateways of the K-2 lands are mastered.
  - The Star Bridge's interleaved review of every land (story bible §2) uses K-2 skills.
  - The souvenirs decorate the rocket and never gate it (world design §7.5).
  - If Tyler accepts *zones* Q1, Starlit Space becomes a K-2 science land and the rocket's natural launch pad. The finale moment then sits there, and works the same way.
- **Book 2 (Grade 3): "Beyond the stars."** It holds Sunny Savanna's three Grade 3 areas and Polar Ice. It also holds Starlit Space's four Grade 3 math areas (rounding, elapsed time, line plots, number patterns), unless *zones* Q1 turns that land into K-2 science; those areas then need a new Grade 3 land (11 designed areas in all, R).
  - The Mathlings take the child up to the stars.
  - New lands can appear at the edges of the Star Map for years without redrawing the continent.
- **Each book is complete.** No cliffhanger holds a child, and no "to be continued" sits on the last screen (W10). Stories and seasons keep arriving in Book 1's lands, so a child who has finished still has reasons to visit, and none of them is a pressure.

### 6.6 Grade bands beyond K-2

| Option | The world | Store band (F25) | New work | Risks |
|---|---|---|---|---|
| A. K-2 only, deeper | Book 1; more stories, seasons, reading and science | Kids 6–8 | Lowest | Children age out at about 8 |
| **B. K-3 in this app (recommended, WD9)** | Book 2 "Beyond the stars", already designed (11 areas) | Kids 6–8. Grade 3 is ages 8–9, at the edge of the band | New kinds for equal groups and arrays, unit fractions, area and perimeter, elapsed time (engine work; `docs/curriculum/architecture.md` §5) | A 9-year-old may find the look young (U, F26) |
| C. K-5 in this app | A third book | Still one band; 9–11-year-olds see "6–8" on the store | About double the math curriculum, with new boards for multi-digit operations, fraction operations, decimals, volume and the coordinate plane (U) | One art and voice tone stretched across ages 5 to 11; the band label is wrong for half the users |
| D. Grades 3–5 as a sibling app, later | A separate world with older art, the same engine, the same pack pipeline | Kids 9–11 | A second listing, a second art style | "Graduation" carries progress by the existing backup file, on the device, with no account (`persistence/transfer.ts`) |

What a 3–5 band does to the rest of the world (U):
- **Reading** at grades 3–5 is comprehension and vocabulary, not phonics. The three reading lands stop at Grade 2 by design (world design §3), and grades 3–5 reading would be a different product needing a lot of text.
- **Science** follows the NGSS grade 3–5 standards: new tables, the same engine (`docs/plans/specs/science-engine.md`).
- **The lore holds** across both bands: Mathlings of fractions and multiplication can live beyond the stars.

### 6.7 The authoring pipeline: a land is a pack

**Today (R)**, one land's content is spread over:
- `story/lands.ts` (story) and `story/skills.ts` then `mastery/dag.ts` (skills);
- `content/generators.ts` (items);
- `game/` (boards), `game/padArt.tsx` (`numberLookFor`), and `game/guides.ts` with `game/story.ts` (guide copy);
- `world/land-maps.json`, `scripts/sprites/cast.py` (`NATIVES`) and `scripts/blender/models/<family>.py` (art);
- `scripts/narration/voices.json` (voices).

The rewards already derive from the land data, which is the model to copy.

**Target: one folder per land.**

```
lands/<land>/
  land.ts      the Land and its Places (today in story/lands.ts)
  skills.ts    the skill nodes this land adds (merged into the one DAG at build)
  items.ts     item families as specs, not loops (example below)
  look.ts      the board look and the number look (today in game/padArt.tsx)
  cast.json    guides, voice readers and tone (today in voices.json and cast.py NATIVES)
  art.json     painting, stages, piece family (today in world/land-maps.json)
  stories/     short stories (6.1) as data
  seasons/     this land's season variants (6.3)
```

- **A registry finds every pack** with `import.meta.glob`, the same pattern `game/pieceSprites.tsx` uses for piece sprites.
- **One generic test walks every pack:**
  - fit on the 6 phone sizes;
  - art files present;
  - at least 3 kinds or variants per area (world design §7.3);
  - hint and misconception closure;
  - narration batch present;
  - writing rules and banned phrases;
  - a standard cited for every skill.
- **An item family is a spec the engine expands.** For example: `{ place: "kelp_forest", skill: "subtraction.within_20", kind: "number_line_jump", start: [11, 18], take: [2, 8], concreteUpTo: { take: 4 }, prompt: "hop_back" }`.
- **Each family is sampled,** with enough items for the 75–85% success band and every CPA tier, rather than voicing every combination (WG7). Octopus Cave's 1,867 lines show how fast "every combination" grows (R).
- **Each area has a line budget,** for example at most about 800 (U), reported per pack.
- **The target metric (U):**
  - a new area of an existing kind touches **one folder**, plus generated narration and art outputs;
  - a new land of existing kinds touches one folder;
  - a new activity kind stays engine work, in its own pull request.
  - Each release note records files per area, so the number is watched (WG5).
- **Godot stays at the Jungle** (WD11). Parity would double every land (WG14).

```mermaid
flowchart LR
  C["Curriculum<br/>skills, standards, CPA tools"] --> S["Story<br/>bible writing rules"]
  S --> I["Item specs<br/>sampled families, line budget"]
  I --> A["Art<br/>land map, scenes, Blender pieces, guide sprites"]
  I --> V["Voices<br/>render, cartoon pass, Whisper check, per language"]
  A --> Q["Review<br/>K-2 educator, native listener, child play test, axe, fit, e2e"]
  V --> Q
  Q --> P["Packs per land and language<br/>web cache, Play Asset Delivery, Apple-hosted assets"]
  P --> B["Beta channel, at least 3 days"]
  B --> T["Release train<br/>web, then Play staged, then App Store phased"]
```

The human reviews that cannot be automated are the cost per land: a K-2 math educator (*sust* §6.2), a native listener per language (*lang* §3.4), and a play test with real children.

### 6.8 A release cadence the team can sustain

**The yearly rhythm (U):**

| When | Release | Why then |
|---|---|---|
| Late July | **Land** (the year's big one) | US teachers plan in August, so a new land is back-to-school news for families and teachers |
| Late October | **Drop:** an area or a story | Keeps the world visibly alive mid-semester |
| Late January | **Land** | Mid-year in the US. School years in much of the southern hemisphere start in late January or February (U: check per market) |
| Late April | **Drop:** a season look, summer stories, and a grown-up summer pack (printables, "try this at home") | Summer math loss (F19). Like Camp Khan Kids, it is free, self-paced, and nothing is lost if a week is missed (W1) |
| Every month | Maintenance: fixes and platform floors | *Stores* §7.6 |

**Rules for the train:**
- Content freezes six weeks before a release, with a beta channel for at least three days (*stores* §7.2).
- A release **slips rather than ships incomplete** (W9).
- No release date is ever shown to children. The grown-up roadmap names seasons ("this winter"), not dates (WD12).
- There is never more than one database version bump per release (*stores* §7.4).

**What the cadence buys (U arithmetic: 46 unbuilt K-2 areas and 57 unbuilt K-3 areas, from world design §1 and R: 7 live):**

| Pace | Areas a year | Years to finish K-2 | Years to finish K-3 |
|---|---|---|---|
| 1 land a year (about 4 areas) | 4 | 11.5 | 14.3 |
| **2 lands a year (8 areas) + 2 area drops (recommended)** | **10** | **4.6** | **5.7** |
| 4 lands a year | 16 | 2.9 | 3.6 |

- **The already-designed world is a five-year roadmap** at the recommended pace. Nothing new has to be invented to "stay around for years", and stories and seasons fill the quarters between.
- **Reading and science lands need their engines first** (the specs in `docs/plans/specs/`), so the first years are math-heavy unless engine work runs alongside.
- **People:** the recommended pace is roughly the "growing" tier in *sust* §6.3, not the "keeping alive" tier.

**Each release is also the news, for grown-ups only.** It goes out through:
- the store "What's new";
- a Major Update card where the store allows it for Kids apps (F23, F24, WR13);
- a post on the website and a printable for teachers.

This is the ethical way to "blow up": families and teachers pass the news on, and children are never the marketing channel.

### 6.9 Knowing whether it works, without tracking

*Evidence* owns how to measure learning with nothing collected. This section covers only whether *return* works.

- **Store-side numbers:** App Store Connect and Play Console collect aggregate installs and retention themselves, outside the app. Whether they report these for Kids Category apps, and how many users opt in to share, is unverified (U).
- **A consented family panel:** for example 30 families recruited outside the app, with one short grown-up survey per release ("Did your child go back to an old place? Did the new land reach them?"). Any study with children runs in a separate consented build (*sust* §5.5).
- **Teachers:** questions each release through the schools pack (*stores* §8).
- **Never** in-app analytics, beacons or "anonymous" usage pings (Non-negotiables).

---

## 7. Recommendations, ranked by impact on "blow up and last for years"

| # | Recommendation | Why (evidence) | Effort (U) | When |
|---|---|---|---|---|
| **WR1** | **Write W1–W10 into tests.** Extend the clock and randomness ban from `rewards/` to `story/`, `world/` and `content/` (allow-list `localDay`). Add a banned-phrase list to the writing-rules test: "miss you", "hurry", "last chance", "only today", "ends", "don't miss", "gone", "tomorrow" for return prompts. Share one list with the time-pressure list that *zones* plans for `world/copy.test.ts`. Add a schema rule against date-window fields, an id-registry snapshot, and "one release moment per launch". | Trust is the moat. The guard exists only for rewards today (WG16); F1–F9 | 1–2 days | Now |
| **WR2** | **Land packs** (6.7): one folder per land, declarative item specs, a registry, and one generic pack test. Measure files touched per area in each release note. | Opening a land touched 37–39 files in 16–17 folders (WG5, WG6). Without packs, the cadence in 6.8 is not affordable | 2–3 weeks of refactor, no visible change | Before the next land (WD14) |
| **WR3** | **Per-land asset packs and a line budget per area**, with *lang* §3.4: voice, art and data per land and language, a size test per pack, sampled item families, and Whisper checks. | About 245 MB per encoding once today's lines render (WG7); F28 | 2–4 weeks | Now, before the Reef batch is rendered into one sprite |
| **WR4** | **The release moment (6.2)** for every child, plus a journal News page and a grown-up "What's new" with the curriculum version. | "A land opens with a story" reaches few children today (WG3); W4, W5 | 2–3 days | With the next area |
| **WR5** | **Make the K-2 finale reachable:** the Star Rocket launch as a moment after the K-2 lands' gateways; Grade 3 as Book 2, "Beyond the stars". | The v1 audience cannot finish the saga (WG4) | About 1 week of design and data | Before Book 1's last land is built |
| **WR6** | **Adopt the cadence (6.8):** two lands a year, a drop in each quarter between, monthly maintenance; freeze, beta and slip rules; a seasons-not-dates roadmap page for grown-ups. | F20 (sustainable drops), F15 and F16 (children do not need weekly novelty), WG15, WG17 | A calendar and a page | From 2027 |
| **WR7** | **Fix the return engine's words and ladders:** the review visit invites to the place; Mathlings grow when a skill is remembered after a gap, never shrink; milestone ladders scale with the world; one Mathling per land's gateway skill as art allows. | WG2 (parasocial pressure), WG10, WG11; F12, F14 | 1 day for the words; 1–2 weeks for growth stages and ladders, plus art | Words now; growth with Book 1's third land |
| **WR8** | **Seasons as world looks (6.3)**, chosen in My Jungle, kept forever, nature-based. The optional "Follow the sky" setting has a hemisphere choice and is off by default. Start with Rainy Season on the open lands. | W1, W2, F17; WG12 | About 1 week of code; one painting per open land | The April drop |
| **WR9** | **Write `docs/plans/specs/reward-engine.md`:** every rule type, including the new `storyHelped` (effort, cumulative) and the remembering-growth rule (from the attempts trace), the world ladders, finite collections per land, and the tests that hold them. | WG1; keeps ten years of rewards coherent | 1–2 days | Before WR7 |
| **WR10** | **Grade 3 inside the app (K-3), in the 6–8 band;** decide grades 4–5 in 2028 with evidence (option D). | F25, F27; WG13 | Engine work for the Grade 3 kinds (curriculum §5) | After Book 1's math lands |
| **WR11** | **Stability for teachers:** additive-only changes; a curriculum version and standards map per release; no item changes in live places during a school year except fixes. | W7; teachers adopt only what stays put (U); *stores* §8 | Process | From the store launch |
| **WR12** | **Freeze Godot at the Jungle** as a desktop showcase; the React app is the living world. | WG14 | None | Now |
| **WR13** | **Tell families through grown-up channels only:** store "What's new", Major Update cards where allowed for Kids apps (never "limited time" wording), website posts, teacher printables. Never push, email or badges. | F23, F24; W3; F6 | Per release, about 2 hours | Each release |
| **WR14** | **Measure return without tracking (6.9):** store aggregates, a consented family panel, teacher questions. Learning evidence follows *evidence*. | WG17 | A few hours per release | From the store launch |

---

## 8. Decisions for Tyler (each with a recommended default)

| # | Decision | Options | Recommended default | Why |
|---|---|---|---|---|
| **WD1** | Release cadence | 1 land a year; **2 lands a year plus a drop in each quarter between**; 4 lands a year | **2 lands (late July, late January) plus 2 drops (October, April) plus monthly maintenance** | Finishes K-2 in about 4½ years at a pace a small team can keep (6.8); matches Mojang's "more sustainable" smaller drops (F20) |
| **WD2** | Unbuilt lands on the map | Show all with the paintbrush (today); show open lands plus the next one; hide them | **Show all, never with a date; add the grown-ups' roadmap page; revisit after a family test if children keep asking "when"** | The world feels big and honest, and the painter metaphor is gentle. A date would be a countdown |
| **WD3** | Seasons | The child chooses; follow the device calendar; no seasons | **The child chooses; "Follow the sky" is a grown-up setting, off by default, with a hemisphere choice** | Young children cannot track calendar windows (F17); calendar-only seasons are wrong in the south |
| **WD4** | Holidays in the child's world | None; nature seasons only; cultural festivals | **Nature seasons only (rain, leaves, snow, blossom, night sky, lanterns). Holidays only in optional grown-up printables** | Shared by every family; no dates; no one left out |
| **WD5** | How a new land is announced to a child | Its host speaks once to every child; a silent sparkle only; nothing | **The host speaks once, can be closed with "Later", and the moment is kept in the journal; a quiet sparkle until the first visit** | "A land that opens with a story" without pressure (W4) |
| **WD6** | Review-visit words | Keep "I miss you!"; invite to the place | **Invite to the place, never the character's feelings** | Parasocial pressure is the most common manipulative pattern aimed at young children (F1) |
| **WD7** | Mathlings that grow when a skill is remembered | Yes, never shrinking; no growth stages | **Yes: they grow on a first-try answer after a gap of 7 days or more, from the attempts trace, and never shrink** | Rewards remembering, cannot be ground out, and needs no clock in the engine (6.4) |
| **WD8** | The finale | The K-2 Star Rocket moment; keep the Grade 3 Starlit Space finale; make Starlit Space K-2 science (*zones* Q1) | **The Star Rocket moment after the K-2 lands' gateways, whichever way *zones* Q1 goes. If Q1 is accepted, it launches from the K-2 Starlit Space, and the Grade 3 math areas move to a Book 2 land** | The v1 audience gets an ending (WG4) without wasting the Grade 3 design |
| **WD9** | Grade band | K-2 only; **K-3 in this app**; K-5 in this app; grades 3–5 as a sibling app later | **K-3 in this app, Kids 6–8 band; decide grades 4–5 in 2028** | One band per app and the flag is locked (F25); Grade 3 is already designed |
| **WD10** | Narration growth | Voice every combination (today); a line budget with sampled families; spliced number words | **A line budget per area (about 800) with sampled families; try spliced numbers on one large family and keep them only if listeners cannot tell** | About 245 MB per encoding already (WG7); naturalness matters to parents |
| **WD11** | Godot | Keep parity; freeze at the Jungle; retire | **Freeze at the Jungle** | Parity doubles every land (WG14) |
| **WD12** | Public roadmap | Dated; seasons not dates; none | **Seasons, not dates, on a grown-ups' page** | Families see the world is alive; slips break no promise |
| **WD13** | Store event cards for new lands | Use Major Update cards; do not use them | **Use them where the store allows them for Kids apps, worded as "now open", never "limited time"** | Reaches parents with no tracking (F23, F24) |
| **WD14** | When to build land packs | Before the next land; after K-2 math is complete | **Before the next land (Coral Garden or the next math land)** | Every land built the old way adds about 37 files of cost (WG5) |

---

## 9. The interactive model this brief did not allow

`CLAUDE.md` asks for an interactive marimo notebook reading DuckDB for every explanation. The brief allows one file, so here is the specification for `notebooks/living_world.py`:

- **Data:** DuckDB `notebooks/living_world.duckdb`. The table `areas` (land, area, band, status, kinds needed, guide lines) is exported from `story/lands.ts` and `scripts/narration/lines.json`. The table `scenarios` holds the slider values.
- **Controls:**
  - `mo.ui.slider` for lands a year (0–4), area drops a year (0–4), areas per land (3–7), lines per area (100–2,000), KB per clip (8–30), shipped languages (1–6) and audio encodings per platform (1–2);
  - a `dropdown` for the grade band (K-2, K-3, K-5).
- **Outputs (recomputed live):**
  - years to finish each band (a line chart);
  - narration lines and megabytes per platform per year, as small multiples, one panel per platform, each labelled with its full name;
  - GPU render hours per year;
  - the *sust* §6.3 people tier the pace implies.
  - The Okabe-Ito palette, never red and green for meaning.
- **Every symbol defined:** for example, years to finish = unbuilt areas ÷ (lands a year × areas per land + area drops a year), with each term's name, unit and current value beside it.

---

## 10. Not verified in this session

- The Federal Register wording of the COPPA 2025 rule on push notifications and "encourage or prompt use" (F6). The host `downloads.regulations.gov` must be allowed.
- Radesky et al. 2022: per-feature percentages and the exact definition of parasocial relationship pressure (F1). The host `pmc.ncbi.nlm.nih.gov` must be allowed.
- Whether the final Children's Code text still names streaks and reward loops (F7).
- The exact list of default-off features in the EU DSA minors guidelines, and the Digital Fairness Act text itself (F8, F9: secondary coverage only).
- Whether Apple In-App Events and Google Play promotional content are open to Kids Category and Families apps (F23, F24).
- Whether Apple lets a Kids-app age band change after approval, as opposed to the Made for Kids flag (F25).
- Store retention reporting for Kids apps (6.9).
- Southern-hemisphere school start dates per market (6.8).
- The claim that older children reject young-looking designs (F26): treated as a risk, not a finding.
- Every arithmetic estimate marked (U): 245 MB per encoding, about 34,000 more lines, years to finish, the line budget, and painting counts.

---

## 11. Sources

**Children's apps and manipulative design**
- Radesky J. et al. 2022, *Prevalence and Characteristics of Manipulative Design in Mobile Applications Used by Children*, JAMA Network Open: https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/ · summary: https://www.michiganmedicine.org/health-lab/design-tricks-commonly-used-monetize-young-childrens-app-use
- Radesky, testimony to the Vermont Senate on S.289, 2024-03-01: https://legislature.vermont.gov/Documents/2024/WorkGroups/Senate%20Economic%20Development/Bills/S.289/Witness%20Documents/S.289~Jenny%20Radesky~Kids%20Code%20Testimony~3-1-2024.pdf
- Zagal J., Björk S., Lewis C. 2013, *Dark Patterns in the Design of Games*: https://gup.ub.gu.se/file/101018 · https://research.chalmers.se/en/publication/177148
- Deterding S., Stenros J., Montola M. 2020, *Against "Dark Game Design Patterns"*, DiGRA: https://eprints.whiterose.ac.uk/156460/1/DiGRA_2020_paper_189.pdf
- Petrovskaya E., Zendle D. 2022, *Predatory Monetisation?*, Journal of Business Ethics 181(4): https://link.springer.com/content/pdf/10.1007/s10551-021-04970-6.pdf
- FTC and HoYoverse (Genshin Impact), January 2025: https://www.pcgamer.com/games/rpg/ftc-says-genshin-impact-deceived-children-and-orders-its-publisher-to-pay-a-usd20-million-fine-and-stop-selling-loot-boxes-to-kids · https://www.esrb.org/privacy-certified-blog/a-kids-privacy-adventure-exploring-the-ftcs-privacy-and-lootbox-case-against-genshin-impact/
- Animal Crossing seasonal content: https://www.nintendolife.com/news/2020/07/talking_point_does_animal_crossing_new_horizons_rollout_of_event_updates_make_it_feel_incomplete · https://gamesbeat.com/bunny-day-is-animal-crossing-new-horizons-first-timed-special-event/
- Toca Boca World store listing (Friday gifts, Gift Bonanza): https://apps.apple.com/za/app/id1208138685

**Law and store policy**
- COPPA 2025 amendments: https://www.wiley.law/alert-FTC-Adopts-Amended-Childrens-Online-Protection-Act-Rule · https://www.lw.com/en/insights/2025/05/ftc-publishes-updates-to-coppa-rule · https://www.loeb.com/en/insights/publications/2025/05/childrens-online-privacy-in-2025-the-amended-coppa-rule · Federal Register text (not opened): https://downloads.regulations.gov/FTC-2024-0003-0281/content.htm
- ICO Children's Code, standard 13: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/ · consultation coverage: https://iapp.org/news/a/ico-bans-use-of-nudge-techniques-in-new-draft-guidelines/ · tips for game designers: https://ico.org.uk/for-organisations/childrens-code-hub/top-tips-for-games-designers-how-to-comply-with-the-children-s-code
- EU DSA Article 28 guidelines on minors: https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors · https://www.hunton.com/privacy-and-information-security-law/european-commission-issues-guidelines-on-the-protection-of-minors · https://www.lewissilkin.com/insights/2025/07/15/european-commission-issues-dsa-guidance-on-protecting-children-online-and-release-102kt7n
- EU Digital Fairness Act proposal: https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns · https://www.pocketgamer.biz/leaked-eu-proposal-targets-loot-boxes-and-addictive-game-design · https://godisageek.com/2026/11/eu-loot-box-pay-to-win-ban-minors/
- Texas SB 2420: https://www.mofo.com/resources/insights/251111-texas-targets-app-stores-with-new-accountability-law · https://www.pearlcohen.com/fifth-circuit-stays-injunctions-against-texas-app-store-accountability-act/ · https://www.scotusblog.com/2026/06/texas-asks-court-to-leave-in-place-age-verification-and-parental-consent-law-on-apps/
- Apple guideline 2.5.2: https://developer.apple.com/app-store/review/guidelines/ · https://conductatlas.com/platform/apple/apple-app-store-review-guidelines/provision/CA-P-018859/apps-must-be-self-contained-and-not-download-executable-code/
- Apple Kids Category and age bands: https://developer.apple.com/kids/ · https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating · https://developer.apple.com/help/app-store-connect/reference/app-information/ · https://www.macrumors.com/2013/08/16/apple-asks-developers-to-choose-new-age-categories-for-kids-apps-ahead-of-ios-7-launch/
- Apple In-App Events: https://developer.apple.com/app-store/in-app-events · https://developer.apple.com/help/app-store-connect/offer-in-app-events/offer-in-app-events · https://developer.apple.com/videos/play/wwdc2021/10171/
- Google Play promotional content: https://play.google.com/console/about/programs/liveopsbeta/ · https://support.google.com/googleplay/android-developer/answer/12932541
- Apple Background Assets (WWDC25 session 325): https://developer.apple.com/videos/play/wwdc2025/325 · Play Asset Delivery: https://developer.android.com/guide/playcore/asset-delivery

**Learning, motivation and development**
- Ryan R., Rigby C. S., Przybylski A. 2006, *The Motivational Pull of Video Games*, Motivation and Emotion 30: https://www.doi.org/10.1007/S11031-006-9051-8
- Cepeda N. et al. 2008, *Spacing Effects in Learning: A Temporal Ridgeline of Optimal Retention*, Psychological Science 19(11): https://pubmed.ncbi.nlm.nih.gov/19076480/
- Barzagar Nazari K., Ebersbach M. 2019, *Distributing mathematical practice of third and seventh graders*, Applied Cognitive Psychology 33(2): https://forschung.uni-kassel.de/converis/portal/detail/Publication/59665746?lang=en_GB · 2020 follow-up: https://www.frontiersin.org/articles/10.3389/fpsyg.2020.00811/full
- Horst J., Parsons K., Bryan N. 2011, *Get the story straight*, Frontiers in Psychology 2:17: https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2011.00017/full
- Rodrigues L. et al. 2022, gamification and the novelty effect: https://doaj.org/article/9c8f0881f5014cc0984fa08ecc7c451f
- Friedman W. 2000, *The Development of Children's Knowledge of the Times of Future Events*, Child Development: https://digitalcommons.oberlin.edu/faculty_schol/2377 · calendar knowledge by age: https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.02451/pdf
- Hiniker A. et al. 2018, *Coco's Videos*, CHI: https://faculty.washington.edu/alexisr/CocosVideos.pdf · https://washington.edu/news/2018/05/01/apps-for-children-should-emphasize-parent-and-child-choice-researchers-say · 2016: https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/
- NWEA on summer learning loss: https://www.nwea.org/research/publication/summer-learning-loss-what-we-know-and-what-were-learning/ · https://www.k12dive.com/news/math-summer-slide-is-significant-but-reading-loss-much-smaller-data-sho/820052/
- Common Core Grade 3 critical areas: https://www.cde.ca.gov/CI/ma/cf/documents/mathgrade3fwlmg2.pdf · https://ospi.k12.wa.us/sites/default/files/2022-12/mathstandards_grade3.pdf
- Nielsen Norman Group on children's UX: https://www.nngroup.com/articles/kids-cognition/ · https://www.nngroup.com/articles/children-ux-physical-development/

**How long-lived products ship content**
- Minecraft game drops: https://www.pcgamer.com/games/survival-crafting/minecraft-is-ditching-yearly-summer-updates-in-favor-of-smaller-more-frequent-ones-we-know-that-you-want-new-minecraft-content-more-often · https://www.gamesradar.com/games/survival/smaller-minecraft-updates-like-tiny-takeover-and-chaos-cubed-feel-more-sustainable-for-mojang-says-lead-theres-always-another-one-right-around-the-corner/ · https://www.minecraft.net/en-us/updates
- Khan Academy Kids: https://apps.apple.com/US/app/id1378467217 · Camp Khan Kids 2026: https://blog.khanacademy.org/?p=12473 · https://www.khanacademy.org/kids/camp

**This repository (R)**
- `story/progress.ts`, `story/lands.ts`, `story/types.ts`, `story/terms.ts`, `story/story.test.ts`, `shell/App.tsx`, `shell/session.ts`, `rewards/rewardTypes.ts`, `rewards/rewardCatalog.ts`, `rewards/noVariableRatio.test.ts`, `content/generators.ts`, `core/constants.ts`, `world/LandView.tsx`, `world/pieces.tsx`, `scripts/narration/lines.json`, `docs/design/story-bible.md`, `docs/product/world-design.md`, `docs/product/expansion-plan.md`, `docs/product/land-art-pipeline.md`, `docs/product/piece-art-pipeline.md`, `docs/curriculum/architecture.md`; commits `449b839`, `3776bc7`, `ba8f16f`.
