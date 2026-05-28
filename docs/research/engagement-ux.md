# K-5 Math Learning App — Design Reference

**Scope:** Children ages ~5–11 (US K-5). Three areas: (1) Engagement & Gamification, (2) Age-Appropriate UX & Accessibility, (3) Child-Safety & Compliance.

**Status of compliance facts:** Compliance specifics in Section 3 were web-verified May 2026 against FTC, Apple Developer, Google Play, and EU/UK sources. Items needing legal sign-off before launch are flagged **[RE-VERIFY]**. Engagement/UX claims are grounded in the cited research literature; treat effect sizes as directional, not guaranteed for your specific population.

**One-line thesis:** For young children, design for *competence, autonomy, and process-praise* (intrinsic drivers) and treat extrinsic rewards as a thin, non-coercive garnish. The mechanics that maximize adult retention (streaks, loss-aversion, variable reward, IAP nudges) are exactly the ones that backfire — psychologically and legally — with kids.

---

## 1. Engagement & Gamification for Young Children

### 1.1 The core tension: intrinsic vs. extrinsic motivation (read this first)

The single most important design principle for this age group comes from **Self-Determination Theory (SDT; Deci & Ryan)** and the **overjustification effect (Lepper, Greene & Nisbett, 1973)**.

**Mechanism of the overjustification effect:** When you reward a child for an activity they already find interesting, the child re-attributes their behavior from "I do this because it's fun/I'm curious" (internal locus of causality) to "I do this to get the reward" (external locus). Once the reward is removed — or once the reward stops feeling novel — intrinsic motivation is now *lower than if you had never introduced the reward at all*. The classic study: preschoolers who liked drawing were given an "expected good-player award" for drawing; afterward they drew *less* freely than children given no award or a surprise award. **The undermining effect is documented to be more severe for children than for college students** — which is precisely your population.

**Why this matters for a math app:** Math for a 5–8-year-old is often still intrinsically interesting (pattern-finding, counting, "what comes next"). A heavy coin/gem economy risks converting "I solve puzzles because it's satisfying" into "I solve puzzles to buy hats," and the moment the hat economy gets boring, the math does too.

**SDT's three needs — design to satisfy these, not to dispense rewards:**

| Need | What it means | How to satisfy it in-app |
|---|---|---|
| **Competence** | "I'm getting better; this is appropriately hard." | Mastery-based progression, adaptive difficulty, visible skill growth, scaffolded hints (not answers) |
| **Autonomy** | "I'm choosing this; I have agency." | Let the child pick the next topic/level/character; offer multiple solution paths; avoid coercive nags |
| **Relatedness** | "I belong; someone cares how I'm doing." | Friendly guide/pet character, parent-visible progress, optional cooperative (not competitive-ranked) play |

**Practical rule:** Rewards that are *informational* ("you mastered addition!") support competence and are far safer than rewards that are *controlling* ("do 3 more or lose your coins"). The same star can be either, depending on framing. Tie rewards to **process and mastery**, present them as **feedback about competence**, and never make the reward the explicit reason to act.

### 1.2 Reward structures — what works and what backfires

| Mechanic | Verdict | Mechanism / why |
|---|---|---|
| **Stars / mastery badges tied to skill completion** | ✅ Works | Functions as competence feedback ("you can do this now"). Best when 3-star tiers reward *accuracy + effort*, not speed. Keep the link to a real skill, not arbitrary grinding. |
| **Coins/gems as a closed in-app economy** | ⚠️ Use sparingly | Risk of overjustification. Acceptable as a *light* unlock currency for cosmetic customization; dangerous as the primary motivator. Never purchasable with real money for this age (see §3). |
| **Collectibles (pets, cards, sticker books)** | ✅ Works if intrinsic-aligned | Collection taps a benign "completion" drive and supports autonomy (choose what to collect). Backfires when collection becomes a grind-gate or uses variable/loot mechanics (see below). |
| **Variable-ratio / "loot box" reward schedules** | ❌ Backfires (and risky) | Intermittent reinforcement is the most habit-forming schedule (Skinner) — that's the problem. It manufactures compulsion rather than learning, is a regulatory red flag for kids, and several jurisdictions treat loot mechanics as gambling-adjacent. Avoid entirely for under-13. |
| **Surprise/unexpected rewards** | ✅ Works | Unlike *expected* rewards, surprise rewards given *after* the activity do **not** trigger the overjustification effect (they can't have driven the behavior). A surprise "you found a hidden star!" is safe and delightful. |
| **Leaderboards / competitive ranking** | ❌ Backfires for most | Social comparison demotivates the bottom 80% and induces anxiety; harmful for struggling learners (exactly who needs to stay). If used at all, restrict to *self*-comparison ("beat your own best") or small private cooperative groups. |

### 1.3 Progression systems

- **Maps / journeys (linear-with-branches):** ✅ The dominant pattern for good reason. A visible path gives young children a concrete spatial model of "where I am / where I'm going" (leverages their strong visual-spatial processing). Keep nodes large, the next step obvious, and completed steps visibly "done."
- **Levels with clear mastery gates:** ✅ Pairs with adaptive difficulty. Gate on *demonstrated mastery* (e.g., 80% accuracy across varied items), not on time-spent or coins.
- **Skill trees:** ⚠️ Powerful for 9–11 (they can reason about prerequisites and plan), but **too abstract for 5–6**. For the youngest band, flatten the tree into a single guided path; reveal branching choice only as reading/planning ability grows.
- **Mastery-based vs. time-pressure:** **Mastery-based is strongly preferred.** Time-pressure mechanics (countdowns, "beat the clock") induce math anxiety, penalize slower processors and kids with dyscalculia/ADHD, and reward shallow speed over understanding. Math anxiety is real and forms early; a timer can train avoidance. If you want pace, make it *optional* and *cosmetic* (a relaxed "challenge mode" toggle), never the default path to progress.

### 1.4 Avatars, pets, customization, and narrative

- **Avatar / pet customization:** ✅ Strong autonomy and relatedness driver, and it's a *safe* sink for any soft currency. A pet that "grows" or "reacts" as the child learns creates relatedness without competition. Customization is one of the few extrinsic systems that doesn't easily corrupt intrinsic interest because the *self-expression* itself is intrinsically motivating.
- **Companion character / guide:** ✅ A friendly mascot that explains tasks via voice and reacts to effort ("Nice thinking — that was a tricky one!") delivers process-praise and carries instructions for pre-readers. Caution on the **"baby-schema" guilt mascot** anti-pattern (see streaks below) — keep the character *encouraging*, never *guilt-tripping*.
- **Narrative / story framing:** ✅ Wrapping math in a light quest ("help the dragon count its treasure") increases engagement and gives *meaning* to otherwise abstract drills. Keep story comprehension demands low for young bands (visual, voiced, short). Story should *carry* the math, not bury it under reading load.

### 1.5 Streaks and loss-aversion — the biggest hazard for kids

**What streaks do (mechanism):** Streaks exploit **loss aversion** (Kahneman & Tversky) — humans weigh a loss roughly twice as heavily as an equivalent gain. A streak converts "I gained a day" into "I must not *lose* my streak," which is a more powerful compulsion. Duolingo validated this at 300M-user scale: the fear of losing a streak drives daily return more than any positive reward.

**Why it backfires for children specifically:**
- The **all-or-nothing** framing means one missed day = "total failure," which for a child reads as a moral/identity failure and triggers anxiety (reported cortisol response, "digital guilt"). Children cannot contextualize a broken streak the way adults can.
- It corrupts the learning goal: kids do the **easiest possible lesson** just to preserve the streak (the streak becomes the goal; the math becomes the obstacle). This is the opposite of mastery.
- Guilt mascots / "Duo is sad you didn't practice" notifications weaponize the child's empathy (baby-schema effect) into compliance — a recognized manipulative pattern and, when aimed at kids, an ethical and regulatory liability.
- A child's daily schedule isn't theirs to control. Punishing a missed day punishes the parent's Tuesday, not the child's diligence.

**What to do instead:**
- Prefer **effort-celebrating, non-punitive consistency** signals: "You've practiced 4 days this week!" with **no loss** for missing a day. Frame consistency as accumulation, never as a fragile thing you can shatter.
- If you want a streak-like loop, make it **forgiving by design**: weekly goals rather than daily; automatic "streak freezes"; "you're back!" warmth instead of "you broke it" shame.
- **No guilt-based push notifications.** No loss-framed nags. (Also a §3 compliance concern.)

### 1.6 Celebrating effort/process over correctness — the mindset layer

This is where the engagement design and the *pedagogy* converge, and it's backed by Carol Dweck's process-praise research.

**The finding (Mueller & Dweck; replicated):** Children praised for **effort/process** ("you worked hard / you found a good strategy") vs. **ability** ("you're so smart") diverge sharply:
- ~90% of effort-praised children chose a *harder* follow-up task; ~⅔ of ability-praised children chose the *easier* one.
- After failure, effort-praised kids' performance *improved* and enjoyment stayed high; ability-praised kids' performance *dropped* and they disengaged.
- Process praise in early childhood predicts a stronger growth mindset years later, which predicts better school performance.

**Mechanism:** Ability praise tells the child their worth is fixed and on the line every time, so failure = "I'm not smart" → avoid challenge to protect the label. Process praise locates success in *controllable actions* → challenge becomes the path, and failure becomes information.

**Design implications:**
- The companion character and all reward copy praise **strategy, effort, and persistence**, never innate smartness. "Nice — you checked your work!" not "Genius!"
- **Error handling must be non-discouraging and informative.** A wrong answer is "not yet" + a scaffolded hint or a chance to retry, never a buzzer-and-red-X that signals failure. Frame mistakes as expected and useful ("Let's see what happened"). This protects the willingness to attempt hard problems — the entire ball game for math.
- Reward *attempts at hard things*, not just correct easy things. A child who tries a stretch problem and misses should feel *more* celebrated than one who breezed an easy one.

### 1.7 Summary: the safe engagement stack

1. **Foundation:** Competence (mastery gates, adaptive difficulty, scaffolded hints) + Autonomy (choice of path/character) + Relatedness (warm guide, parent visibility).
2. **Garnish (light, informational, process-linked):** Stars for mastery, collectible pets, avatar customization, surprise rewards, narrative quests.
3. **Avoid entirely:** Punitive daily streaks, guilt notifications, variable-ratio/loot rewards, real-money IAP for kids, competitive leaderboards for struggling learners, mandatory time-pressure, ability praise, harsh failure feedback.

---

## 2. Age-Appropriate UX & Accessibility

### 2.1 Attention span & session length by age (drives pacing)

Sustained-attention capacity grows roughly linearly with age. Rough guidance (CNLD/AAP-aligned; individual variance is large):

| Age | Sustained attention (single task) | Recommended in-app session | Pacing notes |
|---|---|---|---|
| **5–6** | ~12–18 min | **~10–15 min**, then a natural stop | Short activity bursts (2–4 min each); celebrate at frequent checkpoints; build in a clear "great stopping point" |
| **7–8** | ~16–24 min | **~15–20 min** | Can sustain a multi-step activity; still want frequent wins and variety |
| **9–11** | ~20–30+ min | **~20–30 min** | Can pursue a longer goal/quest; tolerate delayed gratification; can plan across a session |

Cross-cutting: WHO/AAP frame total daily screen time as ~1 hr (ages 2–5) to ~1.5 hr (6–10) and emphasize **what** the child does over raw minutes — active, slow-paced, interactive educational content is the "good" kind. **Design the app to *help end* sessions gracefully** (a "you did great today!" off-ramp, optional parental time limits) rather than to maximize time-on-device. This is both good for kids and aligns with app-store family expectations.

### 2.2 Reading level & reliance on voice/audio

Reading ability is the hard constraint that defines the youngest bands.

| Band | Reading reality | Instruction delivery |
|---|---|---|
| **5–6 (pre/emergent readers)** | Cannot reliably read instructions. May not know all letters. | **Voice-first, mandatory.** Every instruction, prompt, and feedback spoken aloud + reinforced by **animation/demonstration**. Icons over words. A "replay instruction" button (e.g., a speaker/ear icon) always present. Numbers are fine (they're learning them) but words are not load-bearing. |
| **7–8 (early readers)** | Reading short, simple words; slow and effortful. | **Voice + short text together.** Keep text to a few simple words; always pair with audio so reading is support, not a gate. Tappable words can read themselves aloud. |
| **9–11 (developing readers)** | Read paragraphs, but reading is still effortful for many. | **Text-primary OK, audio still available.** Keep instructions concise; offer a "read to me" option. Avoid dense blocks. |

**Universal rule:** *No essential information may be text-only for any band.* Always provide a voiced + visual path. This doubles as a literacy-accessibility and pre-reader-accessibility requirement.

### 2.3 Touch targets & fine-motor ability

Children's motor precision is far below adults'; targets must be much larger and well-spaced.

- **5–6:** Minimum **~20 mm × 20 mm** (≈ 75–100 px @ standard density), and bigger is better — roughly **4× the adult ~10 mm minimum**. Preoperational-stage motor control is coarse; small targets cause frustration and false failures (a missed tap feels like a wrong answer). Generous spacing between targets to prevent mis-taps. Avoid drag/precise-gesture-dependent interactions; prefer big simple taps.
- **7–8:** Children 7–10 still **miss 7 mm targets ~30% of the time** — so keep targets large (~**15–20 mm**) and well-spaced. Simple drags become feasible but keep tolerances forgiving.
- **9–11:** Approaching adult dexterity but still err more than adults (11–17 miss ~20% at small sizes). Targets ≥ **~10–12 mm**; WCAG 2.2 floor of 24×24 CSS px is a *minimum*, not a target — exceed it.

**Design rules:** Big buttons, big spacing, big hit-areas (hit-area can exceed the visual). Avoid tiny close-buttons, precise sliders, long-press, double-tap, and multi-finger gestures for the young bands. Forgive near-misses (snap-to-target). No interaction should *require* fine precision to make progress.

### 2.4 On-screen choices & cognitive load

Working memory and choice-tolerance scale with age.

| Band | Max simultaneous choices | Layout |
|---|---|---|
| **5–6** | **2–3** | One clear primary action per screen; minimal chrome; no nested menus. The "what do I do now" must be unambiguous and ideally animated/pointed-to. |
| **7–8** | **3–4** | Can handle a small set of options; still keep one obvious primary path. |
| **9–11** | **4–6** | Can navigate light menus and make multi-option choices; can handle a simple settings/options area. |

Reduce extraneous load: slow visuals, no flashing/fast cuts, no competing animations during a task, no decorative clutter near the answer area. (Also helps ADHD and dyscalculia learners — see §2.7.)

### 2.5 Color & contrast

- **Contrast:** Meet **WCAG 2.2** — **4.5:1** for normal text, **3:1** for large text (≥18pt regular / 14pt bold) and for meaningful UI components/icons. Children's screens are often used in bright/outdoor light; err high.
- **Bright, saturated, friendly palette** is developmentally appropriate and engaging — but **never encode meaning by color alone** (see colorblind, §2.7). Correct/incorrect, categories, and number-types must carry a shape/icon/label in addition to color.
- Avoid pure-white high-glare backgrounds for text-heavy areas (off-white reduces visual stress, esp. for dyslexia — §2.7).

### 2.6 Error / failure handling (cross-references §1.6)

- **Never punish.** No harsh buzzer, no flashing red, no "WRONG," no losing points/lives for a mistake.
- **"Not yet" + scaffold:** First wrong attempt → gentle voiced cue + a hint that nudges toward the *method* (a ten-frame lights up, a number line appears). Second attempt → stronger scaffold or a guided walkthrough that still lets the child make the final move (preserve agency/competence).
- **Normalize mistakes** via the companion ("Oops — that's how we learn! Let's try together"). The goal is to keep the child *willing to attempt*, which is the precondition for learning math.
- **No time pressure on answers** (gives processing time; protects anxious learners and dyscalculia/ADHD).

### 2.7 Accessibility (must-haves, not nice-to-haves)

**Pre-readers / non-readers:** Covered by §2.2 — voice-first, icon-based, animated demos, persistent "replay" affordance, no text-only essential info. This is the #1 accessibility need at K-5.

**Dyslexia-friendly typography (British Dyslexia Association-aligned):**
- Sans-serif with **distinctive letterforms** — e.g., **Atkinson Hyperlegible**, **Lexend**, **Open Sans**. (Avoid fonts where b/d/p/q and I/l/1 are mirror/ambiguous.) "OpenDyslexic" exists but evidence is mixed; the BDA-recommended general fonts above are safer, broadly legible choices.
- **Larger body text (≥18px)**, **line-height ≥1.5**, generous letter/word spacing, short line length (≤~60 chars).
- **No italics** for passages, **no ALL-CAPS**, left-aligned (not justified).
- **Off-white background**, avoid pure-black-on-pure-white glare.

**Colorblind-safe palettes (~8% of boys are color-deficient — material for a K-5 boy-heavy install base):**
- **Never convey state/category by color alone.** Pair color with **shape, icon, pattern, or text** (✓/✗ icon for correct/incorrect, not just green/red).
- Avoid red/green and blue/purple as the *sole* distinguishing pair. Use a colorblind-safe set (e.g., Okabe–Ito palette) and verify with a CVD simulator (deuteranopia/protanopia/tritanopia).

**Dyscalculia considerations (especially important — this is a *math* app):**
- **Concrete-Representational-Abstract (CRA) progression:** introduce every concept first with manipulatives (counters, base-ten blocks, number line), then representational (ten-frames, drawings, arrays, part-whole diagrams), then abstract (numerals, equations). Reduces working-memory load and builds durable number sense.
- **Multiple, consistent representations:** reuse the *same* visual models across topics/grades so the child isn't re-learning the representation each time (lowers load, aids transfer).
- **Keep references on-screen** (number line, ten-frame visible) to offload working memory.
- **Subitizing support:** practice instant quantity recognition with consistent dot patterns; some children can't subitize and need trained pattern exposure.
- **Adaptive pacing + diagnostics:** begin with low-stakes diagnostics (comparison, number-line placement, subitizing) and adapt difficulty/pacing; **no timers** (time pressure is especially damaging for dyscalculia).

**Screen-reader / switch access:**
- All interactive elements have accessible labels/roles (VoiceOver/TalkBack); logical focus order; nothing actionable that's invisible to AT.
- **Switch-access** support (single/dual-switch scanning) for motor-impaired children — large targets (already required) help; ensure all actions are reachable via scanning, not gesture-only.

**Reduced motion:**
- Respect the OS **"Reduce Motion"** setting; provide an in-app toggle too. Replace parallax/zoom/spin transitions with simple fades. Important for vestibular sensitivity, and calmer motion also benefits ADHD/autistic learners and general attention.

**Captions / audio alternatives:**
- Because the app is **voice-first**, every spoken instruction needs a **text caption / visual equivalent** for Deaf/hard-of-hearing children. (Symmetry with §2.2: text needs audio *and* audio needs text — dual-channel always.)
- Don't rely on sound effects alone to signal events (pair with visual).

**General:** Support OS **Dynamic Type / font scaling**; ensure layouts reflow. Test with real AT on both platforms before launch.

---

## 3. Child-Safety & Compliance

> **Verified May 2026.** Laws and store policies change; **[RE-VERIFY]** flags mark items to confirm with counsel and current developer docs before launch. This is a design reference, not legal advice.

### 3.1 COPPA (US — Children's Online Privacy Protection Act, under-13)

COPPA governs collection of personal information from children **under 13** by operators of online services directed to children. A child-directed K-5 math app is squarely in scope.

**2025/2026 amendments (FTC final rule, published Apr 22 2025; effective Jun 23 2025; compliance deadline Apr 22 2026):** The rule was significantly tightened. Key current requirements:

- **Verifiable Parental Consent (VPC) before collection.** You must obtain VPC before collecting, using, or disclosing personal info from a child. Accepted VPC methods now include: signed consent form, credit/debit card transaction, call to a toll-free number, video conference, government-ID check, **knowledge-based authentication** (dynamic multiple-choice), **photo-ID + facial-match** (with mandatory deletion after match), and **"text-plus"** (text message plus an extra step — *only if you don't disclose the child's data to third parties*).
- **Separate consent for third-party disclosure.** You now need **separate, explicit VPC** to disclose a child's personal info to third parties for things like targeted advertising. (Practical implication: don't share with third parties at all — see §3.5.)
- **Expanded "personal information"** now explicitly includes **biometric identifiers** and **government-issued identifiers** (on top of name, address, email, phone, persistent identifiers/device IDs, geolocation, photos/audio/video of the child, screen/usernames).
- **Data-retention limits.** No indefinite retention — keep children's data **only as long as reasonably necessary** for the specific purpose collected, then delete. You must have (and publish) a written retention policy.
- **Data-security program** required; clear, complete **privacy notice**; parents can review/delete their child's data and revoke consent.

**Design-level COPPA rules of thumb:**
- **Collect as close to nothing as possible** (data minimization is the cheapest compliance strategy). Ideally the app runs with **no account / no PII** for the child — local progress storage, anonymous play.
- **Persistent identifiers count as PII under COPPA.** Device IDs, ad IDs, and analytics cookies used to recognize a user over time require consent. Avoid them or strip them.
- If you need any cloud sync or parent account, collect the **parent's** email under VPC, not the child's identity.
- **No behavioral/targeted advertising to children. Ever.** (See §3.5.)

### 3.2 FERPA (US — if school-facing)

FERPA protects the privacy of **student education records** at schools receiving federal funds. Relevant if you sell into classrooms/districts.

- Under the **"school official" exception**, a district can share student data with a vendor *without individual parental consent* **if** the vendor (a) performs a function the school would otherwise do, (b) is under **direct control** of the school re: records, and (c) **uses the data only for the authorized educational purpose** and doesn't re-disclose. Your contract/DPA must encode this.
- The school/district is the data owner; **you are a processor**. No secondary use, no advertising, no selling data, deletion on request/contract end.
- Many states add stricter student-privacy laws (e.g., California SOPIPA, the **Student Privacy Pledge**). **[RE-VERIFY]** the specific state laws for your target districts.
- **When COPPA and FERPA both touch the same data**, the stricter control applies; in the school context schools can provide consent on parents' behalf for *educational* collection, but you still can't use kids' data for non-educational purposes.

### 3.3 GDPR-K (EU) & UK AADC (if serving EU/UK children)

- **GDPR Article 8 ("GDPR-K"):** For "information society services" offered to children, consent must come from a **parent/guardian** below the national age of digital consent. Default is **16**, but member states may lower it to as low as **13** (varies by country — e.g., UK & Ireland 13, others 14/15/16). **[RE-VERIFY]** per target country.
- **UK Age Appropriate Design Code (AADC / "Children's Code"):** applies privacy-by-default and **best-interests-of-the-child** to **all users under 18**, not just under-13. Mandates high-privacy defaults, data minimization, no nudge toward weakening privacy, transparency in child-friendly language, and switching off geolocation/profiling by default. **The EU is moving the same direction;** design to the AADC bar to be safe across regions.
- **Data minimization + privacy-by-default** here aren't just COPPA-smart — under AADC they're legally required for the whole under-18 range.

### 3.4 Verifiable parental consent & parental gates (the UX)

Two distinct things — don't conflate them:

- **Parental GATE** = a *speed bump* to keep a child from doing adult actions (purchases, external links, changing settings, accessing account info). **Not** legal VPC. Apple & Google **require** that anything sensitive (purchases, links out of the app, personal-info entry, social features) sit **behind a parental gate** in kids' apps. Implement as a task a young child can't easily do but isn't a real barrier to a parent (e.g., "enter the year you were born," a multi-digit hold-and-drag, a simple arithmetic/word challenge above young-child level) — **not** something trivially guessable, and **not** a real authentication.
- **Verifiable Parental Consent (VPC)** = the COPPA-grade legal mechanism (§3.1) required *before collecting PII*. Stronger than a gate. If you minimize data so the child's experience collects no PII, you may avoid needing full VPC for core play — **the cleanest path**.

**Design rules:** Put **all** of these behind a parental gate: in-app purchases, real-money anything, external links, ads (you shouldn't have any — §3.5), social/sharing, settings that affect privacy, parent dashboard entry, account/email entry. Gate copy should be clearly aimed at adults.

### 3.5 Advertising & third-party SDKs (hard prohibitions)

- **No third-party behavioral/targeted advertising to children. Full stop.** COPPA's 2025 rule makes ad-targeting disclosure require separate VPC; Apple & Google effectively ban it in kids' contexts.
- **Apple Kids Category:** apps **should not** include third-party analytics or third-party advertising. *Narrow* exceptions: third-party analytics only if it does **not** collect/transmit IDFA or any identifiable info about the child, their location, or device; **contextual** (non-behavioral) ads only if the provider has documented kids-policies **and human-reviews creatives** for age-appropriateness. Safer to ship **zero** third-party ads/analytics.
- **Google Play Families:** ads must comply with the **Families Ads Program**; you may **only** use **Google-certified Families-compliant ad SDKs**; **no** transmission of device identifiers or **precise location** from children; restricted SDK list. Cross-promotion/IAP must follow Families monetization rules.
- **You are responsible for every SDK.** Ad networks, analytics, crash-reporters, attribution SDKs — *all* must be COPPA/Families-compliant or removed. Audit the full dependency tree; a single non-compliant SDK sinks the app (and is the most common enforcement trigger).
- **Recommended posture:** ship with **no third-party ads, no third-party analytics, no third-party trackers.** Use first-party, on-device, anonymized analytics only (or none). This is the lowest-risk, highest-trust path for a kids' math app.

### 3.6 Kid-safe monetization

The FTC has aggressively pursued kids' IAP abuses (Apple 2014 consent decree; **Epic/Fortnite** settlement over IAP without consent and dark-pattern cancellation). Design to avoid all of it.

**Prohibited / dangerous:**
- **Real-money IAP reachable by a child** without a parental gate + platform auth. Never let a child spend without an adult.
- **Manipulative IAP / "dark patterns":** countdown timers to pressure a purchase, "your pet is sad/hungry — buy food," fake scarcity, confusing currency layers that obscure real cost, nag/interstitial upsells, hard-to-find cancel/refund. The FTC treats these as deceptive *especially* toward kids.
- **Pay-to-progress / pay-to-win** that gates *learning* behind money (ethically wrong for an educational tool, and a store-review risk).
- **Loot-box / gacha** purchases (gambling-adjacent for minors).

**Acceptable models:**
- **Parent-facing subscription or one-time unlock**, purchased by the adult behind a parental gate + platform authentication, with transparent pricing and an easy cancel path.
- **Free with full core learning**; monetize via parent value (extra reports, more content packs) — never by pressuring the child.
- **No pressure to spend, no nagging, no time-pressure-to-buy** — these are explicit anti-patterns under both store rules and FTC guidance.

### 3.7 Parental dashboard & controls (expected, increasingly required)

A parent area (behind the parental gate) should offer:
- **Progress visibility:** what skills the child is learning/mastering (this is also your best *parent-facing* value prop and a healthy alternative to engagement-maximizing dark patterns).
- **Time controls:** session/daily limits, "wind-down" reminders — supports the §2.1 graceful-exit philosophy.
- **Privacy controls:** view/delete the child's data, revoke consent (COPPA requirement), manage any account.
- **Content controls:** grade level, topics, difficulty.
- **Purchase controls:** all purchasing gated; clear record of any purchase.

### 3.8 App-store "Kids" program rules

**Apple — Kids Category (App Review Guidelines §1.3 / Kids):**
- Must comply with COPPA and applicable privacy laws.
- **No** third-party analytics/advertising except the narrow exceptions in §3.5.
- **No** transmission of PII or device info to third parties.
- Purchases, external links, and other "distractions"/sensitive actions **must be behind a parental gate**.
- **Sticky:** once your app is in the Kids Category and users expect those protections, **subsequent updates must keep meeting the rules even if you later deselect the category.** Choose deliberately.
- Provide a privacy policy; honor App Tracking Transparency (but you shouldn't be tracking kids at all). **[RE-VERIFY]** current guideline text at submission.

**Google Play — Designed for Families & Teacher Approved:**
- **Families Policy** (now the umbrella; "Designed for Families" requirements merged in): comply with COPPA, GDPR, and applicable laws; **no precise location**; **no transmitting device identifiers** from children; restricted **SDK** and **Families Ads** requirements; content/privacy restrictions; correct **target-age** declaration (age bands **5 & under / 6–8 / 9–12**).
- **Teacher Approved:** apps meeting Families policies can opt in; teachers evaluate content appropriateness, design quality, and that ads/IAP/cross-promo are appropriate. Approval isn't guaranteed; it's a strong trust signal worth pursuing.
- Complete the **Play Console "Target audience and content"** and **Data safety** sections accurately. **[RE-VERIFY]** current Families policy at submission.

**Age-rating note:** Declare age bands honestly on both stores; mismatched ratings cause rejection. Apple uses its age-rating questionnaire; Google uses IARC + the families target-age flow.

### 3.9 Compliance checklist (pre-launch)

- [ ] **Data minimization:** child experience collects **no PII** if at all possible; no account required for core play.
- [ ] **No persistent identifiers / device IDs / ad IDs** used to track the child (COPPA-PII).
- [ ] **Verifiable Parental Consent** flow implemented **if** any child PII is collected (COPPA 2025 methods).
- [ ] **Parental gate** in front of: IAP, real-money, external links, ads, social/sharing, settings, parent dashboard, any PII entry.
- [ ] **Zero third-party behavioral ads**; ideally **zero** third-party ads/analytics/trackers of any kind.
- [ ] **Every SDK audited** for COPPA / Apple-Kids / Google-Families compliance (full dependency tree).
- [ ] **No precise/background location**; no transmitting device identifiers (Google Families).
- [ ] **Data-retention policy** written, published, and enforced (delete when no longer needed — COPPA 2025).
- [ ] **Privacy policy** in child-friendly + parent-facing language; review/delete/revoke controls for parents.
- [ ] **Parental dashboard:** progress, time limits, privacy controls, purchase controls.
- [ ] **Monetization:** no real-money spend reachable by a child; no dark patterns / nags / countdowns / loot boxes; easy cancel/refund; core learning not paywalled in a manipulative way.
- [ ] **FERPA DPA** in place if school-facing (school-official exception, no secondary use); check **state** student-privacy laws **[RE-VERIFY]**.
- [ ] **GDPR-K / AADC** if serving EU/UK: parental consent below national age (varies, **[RE-VERIFY]**); privacy-by-default for all under-18; geolocation/profiling off by default.
- [ ] **Apple Kids Category** requirements met (and understood as sticky across future updates).
- [ ] **Google Families / Teacher Approved** opt-in; Console **target-age + Data safety** sections accurate.
- [ ] **Age ratings** declared honestly on both stores.
- [ ] **Legal review** of privacy policy, consent flows, DPAs, and store declarations **before** submission.

---

## Sources

**COPPA / FTC**
- [FTC — FTC Finalizes Changes to Children's Privacy Rule (Jan 2025)](https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-finalizes-changes-childrens-privacy-rule-limiting-companies-ability-monetize-kids-data)
- [eCFR — 16 CFR Part 312 (COPPA Rule, current)](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312)
- [White & Case — Unpacking the FTC's COPPA amendments](https://www.whitecase.com/insight-alert/unpacking-ftcs-coppa-amendments-what-you-need-know)
- [Loeb & Loeb — Children's Online Privacy in 2025: The Amended COPPA Rule](https://www.loeb.com/en/insights/publications/2025/05/childrens-online-privacy-in-2025-the-amended-coppa-rule)
- [Securiti — FTC's 2025 COPPA Final Rule Amendments](https://securiti.ai/ftc-coppa-final-rule-amendments/)
- [Fenwick — FTC's Aggressive Enforcement of Children's Privacy and Dark Patterns](https://www.fenwick.com/insights/publications/ftcs-aggressive-enforcement-of-childrens-privacy-and-dark-patterns-a-cautionary-tale-and-simple-steps-companies-can-take-to-reduce-risk)
- [FTC — Apple In-App Purchase Final Order (2014)](https://www.ftc.gov/news-events/news/press-releases/2014/03/ftc-approves-final-order-case-about-apple-inc-charging-kids-app-purchases-without-parental-consent)

**App-store kids policies**
- [Apple Developer — App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple Developer — Design safe and age-appropriate experiences (Kids)](https://developer.apple.com/kids/)
- [ConductAtlas — Apple Kids Category Data Restrictions](https://conductatlas.com/platform/apple/apple-app-store-review-guidelines/kids-category-data-restrictions/)
- [Google Play — Families Policies (Play Console Help)](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)
- [Google Play — Participate in Designed for Families](https://support.google.com/googleplay/android-developer/answer/9859555?hl=en)
- [Google Play Console — Teacher Approved program](https://play.google.com/console/about/programs/teacherapproved/)
- [Google Play Academy — Content appropriateness standards for teacher-approved apps](https://playacademy.exceedlms.com/student/activity/23136-understand-content-appropriateness-standards-for-teacher-approved-apps)

**GDPR-K / AADC / FERPA**
- [GDPR-info — Art. 8 GDPR (child's consent)](https://gdpr-info.eu/art-8-gdpr/)
- [SuperAwesome — The Age Appropriate Design Code explained](https://www.superawesome.com/blog/the-age-appropriate-design-code-everything-you-need-to-know-about-the-uks-new-guidelines-for-kids-digital-experiences/)
- [Pandectes — COPPA, GDPR-K, and Age Verification](https://pandectes.io/blog/childrens-online-privacy-rules-around-coppa-gdpr-k-and-age-verification/)
- [ComplyDog — EdTech SaaS Compliance: Student Privacy & GDPR](https://complydog.com/blog/edtech-saas-compliance-student-privacy-gdpr-implementation)

**Engagement, motivation & mindset**
- [Wikipedia — Overjustification effect](https://en.wikipedia.org/wiki/Overjustification_effect)
- [Heart of Character (PDF) — Undermining Children's Intrinsic Interest with Extrinsic Reward (Lepper, Greene & Nisbett)](https://www.heartofcharacter.org/wp-content/uploads/Undermining_Childrens_Intrinsic_Interest_with_Ext-1.pdf)
- [The Decision Lab — Overjustification Effect](https://thedecisionlab.com/biases/overjustification-effect)
- [Stanford Report — Perseverance key to children's intellectual growth (Dweck)](https://news.stanford.edu/stories/2015/04/dweck-kids-potential-042915)
- [Stanford Bing Nursery — Dweck: Praising Intelligence: Costs to Children's Self-Esteem and Motivation](https://bingschool.stanford.edu/news/carol-dweck-praising-intelligence-costs-childrens-self-esteem-and-motivation)

**Streaks / dark patterns**
- [ScreenWise — Duolingo Streaks and the 'Loss Aversion' Trap: A Parent's Guide](https://screenwiseapp.com/guides/duolingo-streaks-and-anxiety-in-kids)
- [Opinions & Conditions — The Duolingo Owl, Dark Patterns, and Digital Guilt](https://opinionsandconditions.substack.com/p/duolingo-owl-dark-patterns-digital-guilt)
- [925 Studios — Duolingo UX Design Breakdown](https://www.925studios.co/blog/duolingo-design-breakdown)

**Attention span / session length**
- [CNLD Neuropsychology — How Long Should a Child's Attention Span Be?](https://www.cnld.org/how-long-should-a-childs-attention-span-be/)
- [TinyPal — Screen Time Recommendations by Age Chart (WHO + Expert)](https://tinypal.com/blog/screen-time-recommendations-by-age-chart/)
- [ABCmouse — Screen Time and Education Apps: Finding a Balance](https://www.abcmouse.com/learn/advice/screen-time-and-education-apps-finding-a-balance/76022)

**Touch targets / fine motor / children's UX**
- [Nielsen Norman Group — Design for Kids Based on Their Stage of Physical Development](https://www.nngroup.com/articles/children-ux-physical-development/)
- [ScienceDirect — Touch interaction for children aged 3 to 6 years (motor skills)](https://www.sciencedirect.com/science/article/abs/pii/S1071581914001426)
- [W3C WAI — WCAG 2.2 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

**Accessibility: dyslexia / colorblind / dyscalculia / typography**
- [AudioEye — 10 Best Fonts for Dyslexia](https://www.audioeye.com/post/10-best-fonts-for-dyslexia/)
- [Smashing Magazine — Adding a Dyslexia-Friendly Mode](https://www.smashingmagazine.com/2021/11/dyslexia-friendly-mode-website/)
- [Monster Math — How to Build Number Sense in Kids with Dyscalculia](https://www.monstermath.app/blog/how-to-build-number-sense-in-kids-with-dyscalculia-cm9qrs5w600go14n5xmewiuid)
- [NIH/PMC — Principles underlying "The Number Race" (adaptive dyscalculia game)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC1550244/)
