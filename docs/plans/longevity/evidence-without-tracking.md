# Knowing it works without tracking children

- **Date:** 2026-11-29 · **Status:** research and design proposal. This is not legal advice, and nothing in it changes code.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* Schools, foundations, reviewers and the press will all ask one question before they recommend Mathlings: *does it work?* This document answers how to improve the game and prove learning, up the ESSA evidence tiers that districts buy on, while the public app collects nothing by default. It covers on-device learning reports for parents and teachers, an opt-in file a grown-up can choose to share, consented classroom studies, playtesting with families, the attempts log already on the device, what DreamBox, ST Math, Khan Academy Kids and PBS KIDS publish, and a crash and error approach that sends nothing automatically.
- **Companion documents:** `docs/plans/longevity/stores-and-compliance.md` (*stores*: store rules, COPPA, the privacy policy, schools paperwork) and `docs/plans/longevity/sustainability.md` (*sustain*: funding, the study-build rule SD12, the evidence programme SR4). This document builds on both and does not repeat their gap lists; where they already own a fix, it points to their ID.
- **Owners used below:** **Tyler** (product owner), **Eng** (engineering), **Partner** (a university early-math researcher with an IRB), **Counsel** (the children's-privacy attorney from *stores*), **Content** (copy, parent tips, teacher material).
- **Evidence labels:** **(F)** primary page fetched and read this session. **(S)** taken from a web-search summary of the named page; check the page before relying on it. **(R)** seen in this repository, with a file and line. **(U)** unverified, my inference, my estimate or my arithmetic.
- **Method limits:** `www.govinfo.gov` and `www.federalregister.gov` did not resolve from this session, so the COPPA rule text below comes from law-firm summaries (S). Apple's App Privacy Details page was read directly (F). Every other external fact is (S). The brief allowed one file, so the interactive study-size notebook that `CLAUDE.md` asks for is specified in §9, not built.

---

## 1. Summary

1. **Nothing has to leave the device for Mathlings to get better or to be proven.** Every leader's strongest evidence came from studies run *beside* the product, with consent and outside measures: SRI's randomized trial of DreamBox in K-1, the IES-funded trial of ST Math, the UMass trial of Khan Academy Kids, and the EDC/SRI home trial of PBS KIDS' *Peg + Cat* (all S). None of them needed the public app to phone home. The rule this document proposes: **data moves only as a file that a grown-up makes, reads and carries** (§2).
2. **ESSA has four tiers, and Tier IV is reachable in weeks.** Tier IV ("demonstrates a rationale") needs a research-based logic model and a study that is planned or under way (S: ED 2016 guidance, CDE). Digital Promise certifies Tier IV against a logic model with at least five empirical citations, and Tier III separately; both certificates last two years (S). Tiers III, II and I need a correlational study with controls, a quasi-experiment, and a randomized trial, each with a significant positive effect on a student outcome (S).
3. **The leaders' record teaches humility.** ST Math's peer-reviewed RCT (52 schools, more than 13,000 students) found no significant effect after two years. Its later matched-comparison study found 0.17 SD overall and 0.35 SD where schools used it as intended (S). DreamBox's K-1 RCT reported +0.11 SD over four months. Harvard CEPR called its usage study "promising but not conclusive", and most students used it less than recommended (S). **Lesson:** dosage and fidelity decide the result, and an honest null result published early protects trust better than a glossy claim.
4. **The attempts log on the device is a real asset, but it records too little.** Each row holds the item, its skills, first-try right or wrong, the predicted success and a timestamp (R: `core/types.ts:46-53`, `shell/session.ts:250-256`). It does not record which of the 26 misconceptions was diagnosed, how many misses came before the answer, which hint rung was reached, the CPA level, whether the item was a review or new learning, or which content version served it (R: `content/misconceptions.ts`, `player/kernel.ts:109`). Without these, a parent report cannot say *what to do*, and no study can interpret an item id two releases later (EG1, EG2).
5. **Build the parent report the research already asked for.** The repo's own competitor research names "parent insight that tells parents what to do" as an unoccupied position (R: `docs/research/competitors.md:202-204`), and the spec deferred it to v1.1 (R: spec `:32, :267`). The pieces exist: misconception tags with plain words, play-together cards from the Bedtime Math model, mastery, review and range evidence. §5.2 specifies the report on the device, in process language, with no streaks, no rankings and no time targets.
6. **Teachers can get a class view without accounts, rosters or a server.** Each classroom device shows a small QR card (no name, a seat label the teacher chooses). The teacher's device scans the cards and keeps the class table locally. Lundeen Labs never receives student data, so it is not a FERPA "school official" holding education records (S: ED FAQ on direct control). This removes the spec's "needs accounts, rosters, FERPA review" blocker for classrooms (R: spec `:34`). Shared classroom tablets also need one profile per child on one device (EG5).
7. **A sharing file, opt-in and anonymised, unblocks the engine's deferred work.** BKT uses one parameter set for every skill (R: `core/constants.ts:32-37`), and the per-skill re-fit was deferred because one learner's data cannot identify it (R: `CLAUDE.md` continuous-learning note). A few hundred consented files pooled by a research partner can fit per-skill parameters and item difficulty. The results ship back as constants in the next release, so every child benefits while almost nobody's data moves (§5.4). Apple treats data processed only on the device as not collected, and it has an optional-disclosure path for opt-in "Product Improvement Programs" (F). How a file that a parent emails to Lundeen Labs is labelled is still a question for Counsel and App Review (U, D3).
8. **The backup export is not anonymous, though the code says it is.** `exportSnapshot` includes the child's name by default and offers no choice in the UI (R: `persistence/transfer.ts:161-163`, `shell/App.tsx:540`). The parent area's comment and README both call the file "anonymous progress data, no PII" (R: `parent/ParentArea.tsx:123`, `parent/README.md:27`). Fix the words and add a tick box, and never use the backup as a sharing file (EG3).
9. **Crashes must be caught on the device and handed to a grown-up, never sent.** Today errors only go to `console.error`, and there is no error boundary or boot-failure screen (R: `shell/App.tsx:258-261, 419, 424, 461`). The proposal: an on-device error log with a fixed list of fields, the child's name scrubbed out, and a **Copy diagnostic / Save file** button behind the gate (§5.5). The OS can add more without any SDK: TestFlight shares crash logs automatically, App Store builds share crash reports from users who opted in to share diagnostics, and Android vitals report crashes and ANRs from opted-in devices (S). Most bugs will still be found by the existing CI gates, simulated learners, a device lab, family beta rounds and staged rollouts.
10. **Studies cost real money, so size them honestly.** With a pretest, a classroom-randomized trial needs about 80 classrooms (about 1,440 children) to detect 0.2 SD. A trial randomizing 50 children, as Khan Kids did, detects only about 0.56 SD (U: §5.8). Early pilots are therefore for feasibility and for estimating the effect, not for proof. Tier I fits the IES SBIR Phase II budget in *sustain* SR5.

---

## 2. The rule: nothing leaves the device unless a grown-up carries it

The rule extends the Non-negotiables in `CLAUDE.md` and *sustain* M4 ("child data is never the price"). Every recommendation in §6 is tested against it.

| ID | Rule | Why |
|---|---|---|
| E1 | **The public app never transmits.** No telemetry, no crash SDK, no CSP `report-uri`/`report-to`, no "ping on launch". `connect-src 'self'` and `e2e/privacy.spec.ts` stay as release gates (R: `vite.config.ts:11-23`). | It keeps "Data Not Collected" true on both stores (*stores* §1.1). It also means a breach can never leak children's data. |
| E2 | **Data moves only as a file** that a grown-up creates behind the parental gate, reads in plain words, and carries themselves (Files, AirDrop, email from their own account). The app never pre-fills our address, never uploads, and never makes a file automatically. | Under Apple's definition, "collect" means the app transmitting data off the device (F). A file a grown-up makes and carries keeps the app out of that act (Counsel to confirm, D3). |
| E3 | **Every file says what is in it before it is saved.** The child's name and voice recording are never in a sharing file or a diagnostic file. The backup is a separate file, used only for restoring. | Trust you can check. It also stops the name leaking through the backup (EG3). |
| E4 | **No persistent identifier in any sharing file.** No install id or device id. In a consented study the grown-up types the participant code from the consent form, and the code exists only in the study build or the study's paperwork. | COPPA counts persistent identifiers as personal information (S: 16 CFR 312.2 summary). Without one, two files cannot be linked to one child. |
| E5 | **Research with children runs under a Partner's IRB,** with parental permission and child assent, through paper measures, the sharing file, or a separate study build. It never runs in the public app. | *sustain* SD12, and the PBS KIDS and ScratchJr pattern (*sustain* §4.4) |
| E6 | **Reports for grown-ups use process language.** No streaks, no "days in a row", no ranking against other children, no grade-level percentile (Mathlings has no norming data), no time goals. The child is told that grown-ups can see their progress, as the parent area already notes (R: `parent/ParentArea.tsx:85-87`). | Non-negotiables. The UK Children's Code also says to tell the child when a parent can see their progress (*stores* §2.4). |
| E7 | **Claims follow the evidence tier** (§5.9). Nothing says "proven" until a Tier I or II study says so, and every claim links to the full report, null results included. | *stores* §6.3 already bans "proven to raise scores" for now. |

---

## 3. Findings, with sources

### 3.1 The ESSA evidence tiers and who rates them

| Tier | What it needs | Source |
|---|---|---|
| **I, strong** | At least one well-designed, well-implemented **experimental** study (randomized) with a statistically significant positive effect on a student outcome, and no strong contrary evidence | ESSA §8101(21), as summarised by ED's 2016 non-regulatory guidance *Using Evidence to Strengthen Education Investments* and state pages (S) |
| **II, moderate** | The same, from a **quasi-experimental** study (matched comparison) | same (S) |
| **III, promising** | The same, from a **correlational** study **with statistical controls for selection bias** | same (S) |
| **IV, demonstrates a rationale** | A **well-specified logic model** informed by research or evaluation, plus **an effort to study the effects that is planned or under way** | CDE evidence page; ED 2016 guidance (S) |

- **Sample size for the top tiers.** ED's EDGAR definitions call a sample "large" at 350 or more students, or 50 or more groups (such as classrooms) of 10 or more students. A "multi-site" sample spans more than one site (district, locality or state). Several studies may be combined to reach the size (S: Kentucky evidence glossary; ED EDGAR fact sheet 2017). The statute does not spell this out for each ESSA tier, so whether a given programme demands it is (U). Plan Tier I and II studies to meet it anyway.
- **What Works Clearinghouse.** WWC Procedures and Standards Handbook **version 5.0** is the current review standard (S: IES). SRI reviewed ST Math's WestEd study as "Meets WWC v4.0 Group Design Standards with Reservations" (S), which shows the kind of independent review districts read.
- **Evidence for ESSA** (Johns Hopkins CRRE) rates programmes as strong, moderate or promising, and treats a randomized study with at least 50 clusters or 350 students as large (S: its 2023 standards). The vendor reports that it rates DreamBox "Strong" (S). Its rating of ST Math was not found this session (U).
- **Digital Promise product certifications:**
  - *Research-Based Design: ESSA Tier 4* rests on "a well-defined logic model based on empirical research".
  - An older version of its page asks for at least five empirical citations and a problem statement, inputs, activities, outputs, and short- and long-term outcomes. That detail may be dated (S).
  - *Evidence-Based Edtech: ESSA Tier 3* is a separate certificate.
  - Certificates expire after **two years** (S).
  - *sustain* SR4 gives the price at launch as $399 (S).
- **Districts can evaluate products themselves.** Mathematica's *Evidence to Insights Coach* (formerly the ED Rapid Cycle Evaluation Coach, launched January 2017) walks a district through an evaluation with its own data. ED's pilot lessons say a district can run one without the developer, provided it knows who used the product and who did not (S). The teacher's class table (§5.3) gives a district exactly that, and Lundeen Labs never sees a record.

### 3.2 What the leaders published, and what it teaches

| Product | Study | Design and sample | Result | Source |
|---|---|---|---|---|
| **DreamBox** (K-8 adaptive math) | SRI International, Rocketship charter schools | **Randomized**, more than 500 K-1 students in 3 schools, about 4 months | Higher NWEA MAP scores than control; vendor reports **+0.11 SD** (another summary: 2.3 points) | Discovery Education research pages (S, vendor-hosted) |
| | Harvard CEPR (2016) | **Correlational**, about 3,000 students in grades 3-5 (Rocketship and Howard County) | More use went with larger gains, but "promising but not conclusive". **Most students did not reach the recommended usage.** Heavier users may simply be more motivated. | cepr.harvard.edu (S) |
| **ST Math** (spatial-temporal, PreK-8) | Rutherford et al. (2014), *J. Research on Educational Effectiveness* 7:358-383, IES-funded | **Randomized**, 52 low-performing schools, more than 13,000 students | **Negligible, non-significant** effect after two years | UNC FPG (S) |
| | WestEd (2019) | **Quasi-experimental**: a matched comparison grade for each treatment grade | **0.17 SD** across all ST Math schools; **0.35 SD** where implemented with fidelity (on percentage proficient) | WestEd; SRI's WWC review (S) |
| | MIND Research Institute (2021) | Reanalysis of the IES trial | Title claims significant efficacy. Vendor-produced; peer review not confirmed. | MIND PDF (S) |
| **Khan Academy Kids** (ages 2-8) | Arnold et al. (UMass Amherst), *Journal of Children and Media* | **Randomized**, **49** children aged 4-5 before kindergarten, 10 weeks, comparison group used non-literacy apps | Significant gains in **pre-literacy**; the comparison group barely changed. No K-2 math study found. | UMass news; Khan Academy blog (S) |
| **PBS KIDS *Peg + Cat*** (Ready To Learn) | EDC and SRI (Pasnik et al., 2015) | **Randomized at the child level, at home**, 197 children aged 4-5, mostly low-income, in New York City and the Bay Area; 12 weeks of about 30-minute sessions; families were given a tablet and a Chromebook | Stronger gains in ordinal numbers, spatial relations and 3-D shapes. **Parents grew more confident** helping with math. | Research Connections; PR Newswire (S) |
| **Bedtime Math** (the model for `parent/coplay.ts`) | Berkowitz et al., *Science* 2015 | Randomized, 587 first graders | Largest gains for children of math-anxious parents; held three years later | R: `parent/coplay.ts:3-6`, from the repo's research file |

**Lessons for Mathlings:**

- **L1 Dosage decides.** Two of the four products found that use below the recommended amount weakened or hid the effect. Mathlings must measure dosage without tracking: the teacher's QR table (§5.3), a weekly count in the parent report (§5.2), and per-file totals in the sharing file (§5.4).
- **L2 Independent evaluators and pre-registration protect credibility.** Vendor-hosted summaries were the main source for most claims above. Register every causal study in the Registry of Efficacy and Effectiveness Studies (REES), which SREE runs and ICPSR now hosts. It accepts RCTs, quasi-experiments, regression discontinuity and single-case designs, and every entry is time-stamped (S).
- **L3 Null results happen,** as in ST Math 2014. Decide before any study that the full report is published whatever it finds (D9). The trust moat is the honest scientist, not the glossy badge.
- **L4 A small, well-run trial with a university partner is the realistic first step.** Khan Kids' 49-child trial is the right scale for a first peer-reviewed paper. §5.8 shows it cannot detect a typical edtech effect, so frame it as feasibility plus an effect estimate.
- **L5 Home trials work, and they help parents too.** *Peg + Cat* randomized individual children at home and measured parent confidence. Mathlings' play-together cards make the same parent outcome measurable.
- **L6 Correlational usage studies are the cheapest step and the weakest.** Motivated children use more. A Tier III claim needs controls for prior achievement at the least.

### 3.3 The research base for a Tier IV logic model

These are the citations the logic model (ER2) would lean on. Each maps to something the engine already does.

| Mathlings feature (R) | Research | Status |
|---|---|---|
| Concrete manipulatives you drag (`interaction/`, `scenes/`) | Carbonneau, Marley & Selig (2013), *J. Educational Psychology* 105(2):380-400: a meta-analysis (K to college, N = 7,237) finding small-to-moderate effects in favour of manipulatives over abstract symbols only, moderated by how they are taught | S (one secondary summary gives d = 0.37, unverified) |
| Number-line jumps (`number_line_jump`, `number_path`) | Siegler & Ramani (2008), *Developmental Science* 11(5):655-661: low-income preschoolers playing a linear numbered board game gained more numerical knowledge than with a colour board game (randomized, 36 children, listed by WWC) | S |
| CPA tiers (`player/cpa.ts`, `AbstractPad`) | Fyfe, McNeil, Son & Goldstone (2014), concreteness fading review | U (not found this session) |
| Learning trajectories and the skill DAG (`mastery/dag.ts`) | Clements & Sarama: Building Blocks; the REMA assessment | REMA and REMA-SF validated for ages 3-8 (S); Building Blocks RCT effect sizes U |
| BKT mastery with range evidence (`mastery/bkt.ts`, `mastery/evidence.ts`) | Corbett & Anderson (1995) knowledge tracing | U (not re-checked) |
| Spaced review (`mastery/retention.ts`, `mastery/facts.ts`) | Cepeda et al. (2006) spacing meta-analysis | U |
| Process praise (`game/story.ts`) | Gunderson et al. (2013) parent praise and later mindset | U |
| Play-together cards (`parent/coplay.ts`) | Berkowitz et al. (2015) Bedtime Math | R (repo research) |

The (U) rows are ones I know from the literature but did not verify this session. Check each before the logic model is submitted.

### 3.4 The privacy rules that shape the design

- **Apple App Privacy Details (F):**
  - "Collect" is "transmitting data off the device in a way that allows you and/or your third-party partners to access it for a period longer than what is necessary to service the transmitted request in real time."
  - "Data that is processed only on device is not 'collected' and does not need to be disclosed." Data derived from it and sent off the device "should be considered separately".
  - **Optional disclosure** needs all four criteria: not tracking; not for advertising or other purposes; "only in infrequent cases that are not part of your app's primary functionality, and which are optional"; and provided by the user in the app's interface, where "the user's name or account name is prominently displayed in the submission form" and "the user affirmatively chooses to provide the data for collection each time". Mathlings has no accounts, so the name criterion fits badly (U).
  - **Product Improvement Programs** are also optional to disclose. The conditions: the data is used only to improve the app; collection happens only after an explicit opt-in with "two clear options"; the choice changes no feature or cost; the choice can be changed in an easily accessible setting; and the data is not linked to identity and not used for tracking, advertising or personalisation.
  - **Health Research** is exempt only under an IRB-approved informed consent form. Apple lists no equivalent for education research.
  - **De-identification** means stripping direct identifiers before collection and never re-linking the data afterwards.
- **Apple Kids Category, guidelines 1.3 and 5.1.4:** no third-party analytics or advertising, and no personal or device information sent to third parties. A 2019 change allows third-party analytics in limited cases if nothing identifiable is collected (S: Apple news 2019, rule archives). First-party analytics are not banned, but they would change the privacy label and the story (U).
- **COPPA, as amended in 2025:**
  - Published 2025-04-22; effective 2025-06-23; compliance date **2026-04-22**, now passed (S).
  - Operators that collect children's personal information must keep a **written data retention policy**, stated in their notice, and a **written information security program** (S: DLA Piper, Wiley).
  - The FTC **did not codify** a school-authorization exception, to avoid conflict with possible FERPA changes. Schools still rely on FTC FAQ guidance (S: Loeb & Loeb; the FR notice as summarised).
  - "Persistent identifier" covers identifiers that recognise a user over time and across services, such as a cookie, IP address or device serial (S: 312.2 summaries).
  - Mathlings collects none of this today. These duties start the day anything identifiable reaches Lundeen Labs, which is why E2 and E4 exist.
- **FERPA:**
  - A vendor may receive education records as a "school official" only under the school's **direct control** over use, upkeep and redisclosure (S: ED FAQ; FPF).
  - The **studies exception** (34 CFR 99.31(a)(6)) lets a district give records to an organisation studying "how to improve instruction" for it. It needs a **written agreement** stating the purpose, use and destruction of the data, with a **time limit** (S: ED Student Privacy FAQ).
  - The Student Data Privacy Consortium publishes a **National Research Data Privacy Agreement** as model language for this (S).
  - Because the class table stays on the teacher's device, Lundeen Labs is outside both routes. The research Partner, not Lundeen Labs, signs the research agreement.
- **The Common Rule:** exemption 1, 45 CFR 46.104(d)(1), covers research in established educational settings on normal educational practices. Unlike some other exemptions it **may apply to research with children** under subpart D (S: eCFR; HHS "ABCs of 104"). "Radically new" practices may not qualify (S). The rules for child assent and parental permission (46.408) were not checked this session (U). The Partner's IRB decides either way.

### 3.5 Crash reports that need no SDK

- **Apple:** the Xcode Organizer shows crash reports from App Store customers who chose to share diagnostic and usage information. TestFlight testers share crash reports automatically, whatever their device settings. Metrics reports need App Store distribution and significant usage (S: Apple Xcode help, "Acquiring crash reports").
- **Google Play:** Android vitals collect crash and ANR data from users who opted in to share usage and diagnostics. It comes from the Android system itself, so it includes crashes before any SDK would start (S: Android developers, Play Console help).
- **Whether these change the privacy labels:** not established this session (U). They are collected by Apple and Google under the user's OS-level choice, not by the app, so my reading is that they do not, but Counsel should confirm (D3).
- **The web build has no equivalent.** The Godot desktop build writes a log file under `user://logs/` by default (U: Godot default, not checked in `godot/project.godot`).

### 3.6 Measuring with young children

- **Fun Toolkit** (Read and MacFarlane): the Smileyometer (a smiley-face scale shown before and after play) and the Again-Again table (yes / maybe / no: "would you do it again?"). A 2008 validation found it usable "with some confidence" with children (S). Think-aloud works poorly with under-7s. Use observation, then a short picture-card follow-up (U: field convention).
- **REMA-SF**, the short form of the Research-based Early Mathematics Assessment: valid for ages 3-8. Part A covers number and operations; Part B covers geometry, patterns, measurement and more. It was equated with the long form in 2021 (S). It suits a Partner-run pre/post test in a pilot. District benchmarks (MAP Growth K-2, i-Ready, Star) are the outcome a Tier III study would use (U: which one depends on the district).
- **Hanna, Risden & Alexander (1997)**, guidelines for usability testing with children (*Interactions*): widely cited, not verified this session (U).

### 3.7 Privacy-preserving aggregate telemetry, and why not yet

The IETF Distributed Aggregation Protocol (DAP, with Prio-style VDAFs) lets many clients report counts that two non-colluding servers combine, so neither server sees any one report. In July 2026 it was still an Internet-Draft (`draft-ietf-ppm-dap-19`), not an RFC. ISRG's Divvi Up runs one aggregator as a service (S). It is the best design if Mathlings ever needs live aggregate counts. It still means network calls from a children's app, two outside parties, a changed privacy label and a harder story to tell. **Not now** (D10). Revisit only if the file route in §5.4 fails to gather enough data.

---

## 4. What the repository has, and the gaps

### 4.1 Already built (keep it)

- **An append-only attempts log** on the device: IndexedDB `attempts`, auto-increment key, `byTs` and multi-entry `bySkill` indexes (R: `persistence/db.ts:79-88`). Each answer appends `{activityId, skills, correct (first try), predicted, ts}` (R: `shell/session.ts:250-256`).
- **The engine reads it back:** Elo item difficulty and learner ability are replayed from it, and range evidence (`solvedFromAttempts`) holds mastery until four different items, one from the hardest third, are right on the first try (R: `shell/session.ts:97-100`, `mastery/evidence.ts:13`).
- **The `predicted` field** stores the probability of success the selector expected for each item. That allows a calibration check (expected against actual) entirely on the device, the same check an efficacy team would run.
- **26 misconception tags,** each with a spoken line, a caption and an icon (R: `content/misconceptions.ts`), set by `gradeAnswer` (R: `player/kernel.ts:109`).
- **Play-together cards** per region, modelled on Bedtime Math, with process praise (R: `parent/coplay.ts`).
- **A grown-ups' hub** with the World key (percent of skills mastered, every number computed) and the learning path (R: `parent/ParentArea.tsx:34-115`).
- **The privacy gate in CI:** CSP `connect-src 'self'` and a Playwright test that fails on any request off the origin (R: `vite.config.ts:11-23`, `e2e/privacy.spec.ts`).
- **A family test channel** (web preview plus APK), with no feedback route yet (R: `docs/deployment/family-test.md`).

### 4.2 Gaps

Severity: **High** (blocks evidence, the report, or a trustworthy claim) · **Medium** · **Low**. Gaps that *stores* or *sustain* already own are listed by their ID only.

| ID | Gap and evidence | Why it matters | Fix | Owner | Severity |
|---|---|---|---|---|---|
| EG1 | **The attempt row is thin.** It has no misconception tag, misses before the right answer, hint rung reached, CPA level, mode (new learning, review, warm-up) or session index (R: `core/types.ts:46-53`). Warm-up answers are not logged at all (R: no `putAttempt` in `placement/`). | The parent report cannot name a tricky spot. A study cannot separate review from learning. Hint use, a key fidelity measure, is lost. | Attempt v2 (§5.1): optional fields, so the store needs no migration | Eng | **High** |
| EG2 | **No content or app version** is stamped on any attempt, backup or file; `package.json` says 0.1.0 (R; *stores* G17) | Item ids and the DAG change between releases. Two years on, nobody can say what `activityId` meant, or which build a diagnostic came from. | Inject the build commit, app version and a content hash at build time; stamp them on every attempt and file | Eng | **High** |
| EG3 | **The backup holds the child's name, but the code calls it anonymous.** `includeName` defaults to true and the UI offers no choice (R: `persistence/transfer.ts:161-163`, `shell/App.tsx:540-546`). "No PII is ever involved" (R: `parent/ParentArea.tsx:123`, `parent/README.md:27`). | A grown-up who shares the backup with a researcher or a support address shares the name. A false privacy sentence in code spreads into docs and copy. | Correct the comments and README. Add "Include my child's name" (default on, for backup only). The sharing file is separate (§5.4). | Eng + Content | **High** |
| EG4 | **No parent learning report** beyond percent mastered (R: `ParentArea.tsx`). The spec deferred the "parent insight dashboard" to v1.1 (R: spec `:32, :267`). | The repo's research names it as the clearest consumer advantage (R: `competitors.md:202-204`). Parents who see real growth tell other parents. | §5.2 | Eng + Content | **High** |
| EG5 | **One child per device:** the profile is a single row under `PROFILE_KEY = "child"`, and every store is keyed per device (R: `persistence/db.ts:56`). The spec says classrooms need "accounts, rosters, FERPA review" (R: spec `:34`). | K-2 classrooms share tablets. Without profiles, classroom pilots mix children's data and the class view cannot work. | Device-local profiles (§5.3): one IndexedDB database per profile, picked by an animal face | Eng | **High** for schools |
| EG6 | **Errors vanish.** No React error boundary, no boot-failure screen; `console.error` only (R: `shell/App.tsx:258-261, 419, 424, 461`). The boot catch is *stores* G15. | A child sees a frozen screen. A parent has nothing to send. Bugs on real devices are never reported. | §5.5 | Eng | **High** |
| EG7 | **Storage is never marked persistent:** no `navigator.storage.persist()` call (R: grep) | The browser may evict a child's progress and the log under storage pressure. In a study, an evicted device is lost data. | Ask for persistent storage after the first mastery; show the result in the diagnostic | Eng | Medium |
| EG8 | **File export fails in the Android app** (*stores* G5: `<a download>`) | Every grown-up-carried file in this plan (report, sharing file, diagnostic) depends on a working save or share | Use Capacitor Filesystem plus Share for all files; one code path | Eng | Medium (High once §5.4 or §5.5 ships) |
| EG9 | **One BKT parameter set for every skill** (R: `core/constants.ts:32-37`); the re-fit was deferred because one learner cannot identify it (R: `CLAUDE.md`) | Mastery may come too fast on hard skills and too slow on easy ones, and no data exists to tell which | Pooled consented files fit per-skill parameters offline; ship them as constants (§5.4) | Partner + Eng | Medium |
| EG10 | **No evidence artefacts:** no logic model, study plan, Partner or pre-registration (*sustain* SG7) | Tier IV needs a logic model now; districts and funders ask "does it work?" | ER2, ER6 | Tyler + Partner | **High** |
| EG11 | **No playtest protocol, consent templates or feedback channel** (R: `family-test.md` covers installing only) | Family rounds are the cheapest way to find problems. Without a protocol, what is learned depends on who watched. | §5.6 | Tyler + Content | Medium |
| EG12 | **No simulated-learner soak test** (R: no simulation test outside `player/hints.test.ts`) | The selector band, range gate, review cadence and "never dead-ends" are tested by unit cases only, not over thousands of synthetic sessions | ER5 | Eng | Medium |
| EG13 | **The on-device log has no retention rule:** `attempts` grows forever (R: `db.ts`) | Storage on small tablets; the privacy policy needs an answer about how long the device keeps it (*stores* G14 covers deletion) | Keep raw rows 24 months, then fold them into Elo and summary state (D7) | Eng | Low |

---

## 5. Design proposals

### 5.1 Attempt v2: record what a teacher would want to know

IndexedDB values are schemaless, so these are **optional fields**: no store migration, old rows stay readable, and the snapshot schema gains optional keys (R: the v2 note at `persistence/db.ts:80-84`; *stores* §7.4 expand-then-contract rule).

| Field | Holds | Used by |
|---|---|---|
| `misses` | wrong tries before the right answer (0 = first try) | report ("kept going"), fidelity, item difficulty |
| `hintRung` | the highest hint reached: none, nudge, strategy, narrowed or worked (`core/types.ts:61`) | report, misconception follow-up, hint-ladder tuning |
| `tag` | the first misconception tag diagnosed, if any (`content/misconceptions.ts`) | report "tricky spots", content fixes |
| `cpa` | the CPA level served (concrete, pictorial, abstract) | CPA progression evidence |
| `mode` | `learn`, `review`, `fact` or `warmup` | separating learning from review in any analysis |
| `session` | session number on this profile (counts up from 1) | dosage: sessions a week, items a session |
| `build` | app version, commit and content hash (EG2) | interpreting `activityId` years later; diagnostics |

- **Not recorded: response time.** Mathlings has no timers, and a stored latency invites a "speed" metric that would drift into the child's experience (D6).
- **Not recorded: absolute time in sharing files.** `ts` stays on the device. A sharing file converts it to a day number and a session number (§5.4).
- **Warm-up answers** are logged with `mode: "warmup"`. They are the closest thing to an in-app baseline, though never an ESSA outcome.

### 5.2 The grown-up learning report (on the device, behind the gate)

**Purpose:** answer the three questions parents ask, *what is my child learning, are they getting better, and how can I help tonight*, in process language and with a screen-free action. Every number is computed on the device from mastery, retention, range evidence and Attempt v2.

| Section | What it shows | Computed from | Rules |
|---|---|---|---|
| **Learning now** | 1-3 skills in play this week, in plain words ("making 10 with two groups") | skills with attempts in the last 7 days and pKnown < 0.95 | concept names, never skill ids |
| **Got it** | skills mastered, with the date | pKnown ≥ 0.95 (`MASTERY_THRESHOLD`, `core/constants.ts:10`) and `rangeShown` | "mastered" means range shown, not just 3 easy wins (R: `mastery/evidence.ts`) |
| **Coming back to visit** | mastered skills due for review | retrievability < 0.8 (`REVIEW_THRESHOLD`, `mastery/retention.ts:31`) | framed as normal ("so it sticks"), never as forgetting |
| **Getting better** | per skill: right on the first try more often than in the first week? | first-try share in the skill's first 7 days against the last 7 | in words, with numbers on tap. Under 5 tries: "too few tries to say yet". |
| **Kept going** | items finished after a miss this week | `misses ≥ 1` | process praise for the grown-up to repeat ("you kept trying on the number line") |
| **Tricky spot** | at most 1-2 misconceptions seen in the last 2 weeks, in plain words, with a **play-together card** linked | most frequent `tag`, mapped to `content/misconceptions.ts` and `parent/coplay.ts` | needs at least 3 sightings; never a label on the child ("is bad at") |
| **Next up** | the next place on the path | DAG fringe (`mastery/dag.ts`) | no pressure words |
| **This week** | sessions played (a plain count) | `session` | no streak, no "days in a row", no goal (D5 on minutes) |

- **Never shown:** comparison with other children, grade-level percentiles (no norming data exists), "behind" or "ahead", time targets, anything about speed.
- **Format:**
  - A screen in the grown-ups' hub.
  - A **printable page** for the fridge or a parent-teacher meeting, through the browser's print and save-as-PDF. Native print in the Capacitor WebView is unverified, so the app needs the Share fallback (U, EG8).
  - An optional weekly reminder *inside* the app's grown-up hub only: no notifications, no email.
- **Child side:** the journal already tells the child that grown-ups can see their progress (E6). Keep that sentence and say it aloud (voice-first).
- **Accessibility:** the report meets the same WCAG bar as the game; tables carry captions, as the World key does (R: `ParentArea.tsx:48-51`).

### 5.3 Classrooms: profiles on one device and a class view without a server

**Profiles on a shared tablet (EG5):**

- One IndexedDB database per profile, `mathlings-<profileId>`, so every store, index and migration stays exactly as today. A small `mathlings-profiles` database lists the profiles. The shell opens the chosen one. (U: the smallest change I can see; it needs an Eng spike.)
- A child picks their profile by an **animal face**: pre-readers can do it, and no name is needed.
- The teacher may add a first name or initial behind the gate, kept on that device only, as the name is today.
- "Erase this profile" and "Erase everything" (*stores* G14).

**A class view without accounts:**

```
child device (profile "Otter", seat 7)         teacher device (Mathlings, teacher view, gated)
 grown-up gate -> "Class card"                  grown-up gate -> "Collect class cards"
 shows QR:  v1 | build hash | seat 7 |   --->    camera scans each QR (offline, on device)
            per-skill status nibbles |           class table stored locally
            sessions | items | kept-going        print / CSV for the teacher's own records
 no name, no timestamps, no device id           nothing leaves the teacher's device
```

- **Payload:** under about 200 bytes (U, my arithmetic): format version, an 8-byte content hash, the teacher's seat label (up to 4 characters), a 4-bit status for each of about 60 skills, and counts for sessions, items and items finished after a miss. A low QR version scans from a tablet screen easily.
- **The teacher's device** needs a camera permission (iOS `NSCameraUsageDescription`, like *stores* G2 for the microphone) and a bundled QR decoder. The web `BarcodeDetector` API is not available in every browser (U).
- **The class table** is the teacher's record, held by the school (FERPA's concern, not Lundeen Labs'). Lundeen Labs receives nothing, is no "school official", and can sign the district's data privacy agreement with a "no student data collected" exhibit (*stores* §8).
- **For a district evaluation** (§3.1 Evidence to Insights Coach), the teacher links seat numbers to student ids **inside the district**. A researcher receives the de-identified merge under the studies-exception agreement (§3.4).
- **Phase 1 (cheap):** the per-device report from §5.2 plus a printable class sheet the teacher fills in by hand. **Phase 2:** QR collection.

### 5.4 The sharing file: opt-in, anonymised, carried by a grown-up

**What it is:** a separate file, *not* the backup, made behind the gate under "Help improve Mathlings". It follows Apple's Product Improvement Program conditions (F) as if the app were transmitting, even though it does not, so the choice holds up if a future version ever uploads.

- **Two clear buttons:** "Make a sharing file" and "No thanks". Saying no changes nothing in the game. The choice can be revisited any time in settings.
- **Preview first:** a plain-language summary ("412 answers from 23 sessions over 9 weeks, about 6 skills; no name, no voice, no dates") and a "show the exact file" view of the JSON.
- **The grown-up saves it and sends it themselves,** using their own email, Files or AirDrop, to the destination the study's consent form names. The app never pre-fills an address (E2).

| In the file | Not in the file |
|---|---|
| format version; app version, commit and content hash | the child's name or the name recording |
| Attempt v2 rows: item, skills, first try, `predicted`, `misses`, `hintRung`, `tag`, `cpa`, `mode` | absolute timestamps: only **day number** since first play and **session number** |
| mastery rows (pKnown, range shown), review due/not due | settings, unless the grown-up ticks a box for the accessibility settings (calm, reduced motion) |
| per-file totals: sessions, items, days active | rewards, choices, theme, device or browser details, IP, any install id |
| a participant code **only if the grown-up types one** from a consent form (study builds and consented studies only, E4) | anything that links two files from the same child |

**At the receiving end** (the Partner by default; Lundeen Labs only if D2 says so):

1. Separate the attachment from the email on arrival. Store the file under a random id. Delete the email within 30 days.
2. Write a retention period into the consent form (for example, the study's end plus 24 months), and the deletion method (U: Counsel and the IRB set the numbers).
3. Report only aggregates over at least 20 files (a minimum cell size). Never publish one child's trace.
4. Publish what the files taught: item fixes, new parameters, the analysis code.

**What pooled files make possible (EG9):**

- **Per-skill BKT parameters**, `pInit`, `pTransit`, `pSlip` and `pGuess`, by expectation-maximisation across learners. One child's log cannot identify these four numbers; a few hundred can (U: the sample needed depends on the skill).
- **Item difficulty priors** for the Elo model, so a new child starts with calibrated items.
- **Broken items:** first-try rates far from the ladder's expectation, or one misconception dominating an item.
- **A selector check:** whether real success stays in the 75-85% band the selector targets.
- **Hint-ladder effectiveness:** whether a strategy hint leads to a right second try more often than a nudge.

**How it flows back:** the fitted numbers become constants in the next release. Every child gets better-tuned practice, and no child's data moved unless a grown-up chose to send it.

### 5.5 Crashes and bugs: caught on the device, carried by a grown-up

**On the device (EG6):**

1. A **React error boundary** around each view, plus `window.onerror` and `unhandledrejection` handlers. A child sees a friendly "Oops, let's go back to the map" screen with one big button, never a stack trace.
2. **A boot-failure screen** for grown-ups when the database will not open (*stores* G15). It never wipes data, and it offers "Copy diagnostic".
3. **An error log on the device,** separate from learning data: a ring buffer of the last 50 errors, deleted after 30 days, in its own store or in `localStorage` (U: Eng choice). Each entry holds only these fields:

| Field | Example | Why |
|---|---|---|
| build | `0.4.2+3776bc7, content a1b2c3d4` | which code |
| platform | `android-app 16`, `web Safari 18`, `ios-app 26`, `godot-windows` | where (coarse: no model numbers, no device ids) |
| screen size bucket | `short landscape` (`SHORT_SCREEN_QUERY`) | layout bugs |
| view and board | `activity / number_path / tide` | where in the app |
| last 20 breadcrumbs | `view:land(reef)`, `item:served(id)`, `phase:hinting` | steps to reproduce: ids only, no free text |
| error | message and stack, **with the child's name replaced by `[name]`** | the bug itself |
| storage health | DB version, store counts, `storage.persisted()`, usage estimate | eviction and migration bugs |
| settings that change behaviour | audio on or off, calm, reduced motion | only with a visible line in the preview |
| seconds since launch | `412 s` | ordering, not wall-clock time |

4. **"Report a problem"** in the grown-ups' hub (gated, because it links out):
   - It shows the diagnostic as readable text.
   - **Copy** puts it on the clipboard; **Save file** uses the same Share path as EG8.
   - A written support address, and a link to a support page that explains what to send, and that we never get it unless they send it.
   - It never opens a pre-filled email with the diagnostic attached (E2).
5. **Godot:** a "Copy log" button reading the engine log (U: default log path).

**How bugs get found anyway** (most of them without a single user report):

| Source | What it catches | Status |
|---|---|---|
| CI: typecheck, 1,100+ vitest tests, Biome a11y lint, build budget, Playwright e2e with axe, Lighthouse, privacy e2e (R: `CLAUDE.md` gates; *stores* G16 widens the privacy e2e) | regressions, a11y, perf, privacy | exists |
| Content invariants (Zod, misconception and hint coverage, scene-derive round trips) | broken items at build time | exists |
| **Simulated learners** (ER5): thousands of synthetic children with known BKT parameters played through `shell/session.ts` on `fake-indexeddb` in CI. Assert: no exceptions, never dead-ends, success band holds, mastery needs range, review comes back, the database stays bounded. | engine and selector bugs no child should ever meet | new |
| **Device lab:** the oldest supported iPad, a cheap Android tablet, a Chromebook, a sideways phone; a 20-minute script before each release | real-device layout, audio, storage | new (cheap) |
| **Family beta rounds** (§5.6), through TestFlight and a Play closed track, where crash reports flow to Apple and Google from consenting testers (S) | real-world crashes and confusion | partly (APK and web only today) |
| **Staged rollouts:** Play staged percentage and App Store phased release; watch Android vitals and the Xcode Organizer for a few days before going to 100% (S; *stores* §7) | crash spikes in a new build | new |
| **Diagnostic files** from grown-ups | the long tail | new |
| A public **known issues and changelog page** | duplicate reports, and trust | new |

### 5.6 Playtesting with families: a protocol

**When:** one round for every new land, board or major flow, and one before each store release.

**Who:** 6-8 children per round (U: field convention; children vary more than adults, so more than the classic five), aged 4-8, across the band.

- Include at least one pre-reader.
- Include children with disabilities (screen reader, motor, dyslexia, ADHD, an autistic child for calm mode) and an English learner.
- Recruit beyond family through a library, a school or a parent group.

**Consent and safety:**

- Written parental consent that says what is observed, how notes are kept, how long, and that the child can stop at any time.
- **Child assent** in words read aloud: *"We're testing the game, not you. There are no wrong answers. You can stop whenever you want."*
- A grown-up from the family is always in the room. No facilitator is ever alone with a child.
- **No video by default.** Video only with a separate tick box, kept for at most 30 days to code it, then deleted.
- Thank the *parent* (a gift card), never tied to how the child did.
- Product QA like this is usually not "research" under the Common Rule (not designed for generalisable knowledge; 45 CFR 46.102, U). The moment results are meant for publication, the Partner's IRB takes over.

**A session (20-30 minutes):**

1. Before: the Smileyometer ("how much fun do you think this will be?").
2. **Free play first** (5 min, no instructions): does the voice-first prompt make sense without reading?
3. **Tasks** (10-15 min): "help Shelly at Shell Beach", and so on. Code each item on a sheet: hesitation over 5 s, wrong target tapped, asked for help, used a hint, smile or laugh, frustration, gave up.
4. After: the Smileyometer again, the Again-Again table for each board, and one picture-card question ("which was more fun?").
5. Parent debrief (5 min): what the child said afterwards, and what the parent would want to know (it feeds §5.2).

**In the build:** an optional **playtest overlay** turned on behind the gate. It shows the item id, the lifecycle phase and the hint rung in a corner, so notes can name exactly what happened. It records nothing.

**Notes:** keyed by a session code, never a name. Consent forms stored apart from notes. Notes deleted after 12 months.

**Output:** a one-page round report (top 5 problems, each with a screenshot from the facilitator's own run, not of the child) and an issue for each.

### 5.7 Classroom studies with consent: the route up the tiers

| Stage | Design | Size (U) | Measures | Data path | Gets |
|---|---|---|---|---|---|
| **0. Logic model** | none | none | none | none | ESSA **Tier IV** with "study planned"; Digital Promise Tier 4 application |
| **1. Feasibility pilot** (8 weeks) | one group, pre/post | 2-4 classrooms | REMA-SF given by the Partner; teacher log; Fun Toolkit; dosage from class cards | paper scores held by the Partner; class cards on the teacher's device | usability in class, dosage achieved, an effect estimate for the power analysis (not ESSA-qualifying) |
| **2. Correlational study** (one school year) | dosage against gains, **controlling for prior achievement** | 10-20 classrooms, one district | the district benchmark (MAP Growth K-2, i-Ready or Star) | the district merges seat-level dosage with its records; the Partner gets a de-identified file under the studies-exception agreement | ESSA **Tier III**; Digital Promise Tier 3 |
| **3. Quasi-experiment** | matched comparison classrooms, baseline equivalence (WWC v5.0) | 350+ students, more than one district | the district benchmark | the same agreements | ESSA **Tier II** |
| **4. Randomized trial** | classrooms randomized, **wait-list** control (every class gets Mathlings the next term) | about 40-80 classrooms (§5.8) | the district benchmark plus REMA | the same; pre-registered on REES | ESSA **Tier I**; WWC review |

- **Consent:** parental permission and child assent as the IRB requires. An exemption-1 determination is possible for classroom use (§3.4), but the IRB decides, and the district's research office approves separately.
- **The study build** (*sustain* SD12): only if a study needs data the sharing file cannot give, for example a participant code that links files over time. It is a separate app id, given only to enrolled classrooms, and its data goes to the Partner.
- **Fidelity is the main risk** (L1). Agree a dosage target with teachers before the study (for example, 3 × 15 minutes a week; U), and show teachers their class's dosage on their own device during the study.
- **Before the first result:** register the plan, name the outcome, and agree in writing that the full report is published whatever it shows (D9).

### 5.8 How big a study has to be

The **minimum detectable effect size** is the smallest true effect a study has an 80% chance of finding.

$$\text{MDES}_{\text{classrooms}} = M\sqrt{\frac{\rho\,(1-R^2_{2})}{P(1-P)\,J} + \frac{(1-\rho)(1-R^2_{1})}{P(1-P)\,J\,n}} \qquad \text{MDES}_{\text{children}} = M\sqrt{\frac{1-R^2}{P(1-P)\,N}}$$

| Symbol | Name | What it holds | Units | Value used |
|---|---|---|---|---|
| MDES | minimum detectable effect size | the smallest true effect the study reliably finds | standard deviations of the outcome | result |
| M | multiplier | 80% power at a two-sided 5% significance level, large samples | none | 2.8 |
| ρ (rho) | intraclass correlation | the share of score variation that lies between classrooms | proportion | 0.15 (U: typical for early-grade achievement) |
| R²₁, R²₂ | variance explained | how much a pretest explains at the child and classroom level | proportion | 0.5 with a pretest, 0 without |
| P | treated share | the fraction of classrooms (or children) given Mathlings | proportion | 0.5 |
| J | classrooms | number of classrooms randomized | count | varies |
| n | children per classroom | analysed children in each classroom | count | 18 |
| N | children | children randomized one by one | count | varies |

| Design | Size | MDES with pretest | without |
|---|---|---|---|
| classrooms randomized | 10 classrooms (180 children) | 0.56 | 0.79 |
| | 20 (360) | 0.39 | 0.56 |
| | 40 (720) | 0.28 | 0.39 |
| | 80 (1,440) | **0.20** | 0.28 |
| children randomized (the Khan Kids design) | 50 | 0.56 | 0.79 |
| | 200 | 0.28 | 0.40 |
| | 400 | **0.20** | 0.28 |

(U: my arithmetic, standard formulas, assumed parameters.) For scale: DreamBox's K-1 RCT reported 0.11, and ST Math's quasi-experiment 0.17-0.35 (S). **A Tier I trial able to see 0.2 needs about 80 classrooms or 400 individually randomized children.** That is IES SBIR Phase II scale ($1M, *sustain* SR5), not a self-funded pilot.

### 5.9 The claims ladder

| Evidence in hand | Mathlings may say | Never |
|---|---|---|
| Logic model + study planned (Tier IV) | "Designed on research about how young children learn number: hands-on objects, number lines, spaced review. ESSA Tier IV." | "proven", "evidence-based" without "Tier IV" |
| Feasibility pilot | "In a pilot in 3 classrooms, teachers used it 3 times a week and children's scores rose from fall to winter" (with "no comparison group") | any causal word ("raises", "improves") |
| Tier III | "Children who used it more gained more, after accounting for earlier scores (ESSA Tier III, promising; [link])" | "causes" |
| Tier II or I | "In a [randomized] study of N classrooms, children gained X more than similar classrooms (ESSA Tier [I/II]; [link])" | dropping the study size, the null subgroups, or the link |

Every claim names the study and links to the full report. This extends *stores* §6.3.

---

## 6. Recommendations ranked by impact on "blow up and last for years"

| Rank | Recommendation | Why it matters for longevity | Owner | Effort (U) | When |
|---|---|---|---|---|---|
| **ER1** | **Adopt §2's rule (E1-E7) in writing,** put it in the privacy policy and on the store pages, and keep the privacy e2e as a release gate | Every later step depends on it. It is the sentence teachers and journalists will quote. | Tyler + Content | 1 day | Now |
| **ER2** | **Write the Tier IV logic model** (problem, inputs, activities, outputs, short- and long-term outcomes; at least 5 citations from §3.3, checked first) and apply for Digital Promise *Research-Based Design: ESSA Tier 4* | It qualifies Mathlings for Tier IV purchasing now. Its two-year validity matches the time to reach Tier III. | Tyler + Partner | 2-3 weeks | Q1 2027 |
| **ER3** | **Attempt v2 and build stamps** (EG1, EG2) | Every report, study and diagnostic later depends on data recorded *now*. Data not recorded today cannot be recovered. | Eng | 2-3 days | Now |
| **ER4** | **The parent learning report** (§5.2) with misconception → play-together links | The consumer advantage the research identified. Parents who see growth recommend the app. It is also the parent-outcome measure (L5). | Eng + Content | 1-2 weeks | Next |
| **ER5** | **Catch-and-carry diagnostics plus simulated learners in CI** (§5.5, EG6, EG12) | It finds most bugs without users, and lets a parent help with the rest. A frozen screen is how kids' apps lose families. | Eng | 1 week | Next |
| **ER6** | **Find the research Partner** (an early-math researcher with an IRB; the same person is the route to Heising-Simons and Overdeck, *sustain* §4.5). Run the **feasibility pilot** (§5.7 stage 1) in spring 2027. | Evidence is what schools, foundations and the press ask for, and only a Partner can produce it credibly | Tyler | months | Q1-Q2 2027 |
| **ER7** | **Family playtest protocol and rounds** (§5.6) plus TestFlight and Play closed tracks | Cheapest source of truth about fun and clarity. The OS adds crash reports from consenting testers. | Tyler + Content | 2 days to write; 1 day per round | Before store launch |
| **ER8** | **Profiles on a shared device** (§5.3, EG5) | Without it there is no classroom pilot. Classrooms are where adoption spreads. | Eng | 1-2 weeks (spike first) | Before stage 1 |
| **ER9** | **Class cards by QR** (§5.3 phase 2) | A teacher view with no accounts, rosters or server, and the dosage measure for Tier III | Eng | 1-2 weeks | Before stage 2 |
| **ER10** | **The sharing file** (§5.4), used first in the Partner's consented studies | Unlocks per-skill BKT and item priors (EG9), so the engine improves for every child | Eng + Partner | 1 week | With stage 1 |
| **ER11** | **Tier III study** (§5.7 stage 2) with one district under a studies-exception agreement; Digital Promise Tier 3 | The first real efficacy claim; districts buy on Tier III | Partner + Tyler | one school year | 2027-28 |
| **ER12** | **Tier I trial** funded by IES SBIR Phase II (*sustain* SR5), pre-registered on REES, full report published whatever it finds | The strongest claim in K-12 purchasing; years of credibility | Partner | 2 years | 2028-30 |
| **ER13** | Small fixes: correct the "anonymous backup" wording and add a name tick box (EG3); `storage.persist()` (EG7); one Share code path (EG8); on-device retention (EG13) | Honest words and no lost progress. Each one is cheap and protects trust. | Eng + Content | 1-2 days total | Now |

The order follows the brief: the rule and the cheap evidence first (ER1-ER3), then what makes families and teachers spread the app (ER4-ER9), then the studies that make it last in schools (ER10-ER12).

---

## 7. Decisions for Tyler (each with a recommended default)

| ID | Decision | Options | **Recommended default** | Why |
|---|---|---|---|---|
| D1 | Does the public app ever send anything? | Never / opt-in first-party diagnostics / privacy-preserving aggregates (DAP) | **Never. Diagnostics and sharing files move only when a grown-up carries them (E1, E2).** | Keeps "Data Not Collected" permanent (*stores* D11), the Kids Category simple and the story one sentence long |
| D2 | Who receives sharing files? | Nobody yet / only a Partner's consented study / a Lundeen Labs "learning lab" inbox open to any family | **Only a Partner's consented study at first.** Revisit an open inbox after Counsel and App Review answer D3. | Consent, retention and security are then the Partner's IRB duties. Lundeen Labs never holds children's data. |
| D3 | Ask Counsel and App Review before launch? | No / yes | **Yes: one written question.** "Does a file a grown-up saves and sends themselves, and the OS-level crash reports, change our 'Data Not Collected' labels?" | Apple's optional-disclosure rule expects a named user, and Mathlings has no accounts (F, U) |
| D4 | How far up the ESSA tiers, and when? | Tier IV only / Tier III by 2028 / Tier I by 2030 | **Tier IV in Q1 2027, Tier III in the 2027-28 school year, Tier I only with IES Phase II money** | Matches cost to evidence (§5.8); each tier opens more districts |
| D5 | Show play minutes in the parent report? | No / a neutral weekly total / with a goal | **A plain count of sessions only. No minutes and no goals in v1;** reconsider minutes after a playtest round asks parents | Avoids any timer-like pressure; parents mainly want to know what to do |
| D6 | Record response time? | No / a coarse bucket / milliseconds | **No** | "No timers" stays unambiguous, and nothing can drift into speed drills |
| D7 | On-device retention of raw attempts | Forever / 24 months, then summaries / 12 months | **24 months of raw rows, then folded into Elo and summary state** | Enough for review and reports; bounded storage; a simple answer for the privacy policy |
| D8 | Classroom profiles | None / profiles by animal face / teacher-entered names | **Animal faces by default, with an optional first name or initial entered by the teacher behind the gate, on that device only** | Pre-readers pick it themselves; nothing identifies a child unless the teacher chooses |
| D9 | Publish results whatever they show? | Only good ones / everything | **Everything, pre-registered, with the analysis code** | ST Math 2014 shows nulls happen (S). Publishing them is the trust moat. |
| D10 | Ever use DAP or Prio telemetry? | Never / reconsider in 2028 / now | **Reconsider in 2028, only if sharing files fall short; it would need a new privacy review and a label change** | Not standardised yet (S); adds outside parties and network calls |
| D11 | Who owns playtest rounds? | Tyler / a contractor / the Partner's lab | **Tyler for family rounds now; the Partner's students for classroom observation** | Cheap now; trained observers later |

---

## 8. What these steps touch in the codebase (for a later plan, not done here)

- `core/types.ts` `Attempt` (optional fields); `shell/session.ts:250` (write them); `placement/` (log warm-up answers); `persistence/transfer.ts` (optional keys, a name tick box, a separate `sharingFile()` export with its own Zod schema and a test that it never contains `profile`, `nameAudio`, absolute `ts` or settings).
- `parent/` a `LearningReport` view, a `ReportProblem` view, plain-language tip text keyed by misconception tag; `content/misconceptions.ts` gains a grown-up sentence per tag.
- `shell/App.tsx`: error boundary, boot catch (*stores* G15), `storage.persist()`, the profile picker.
- `vite.config.ts`: inject the build commit, version and content hash. `e2e/privacy.spec.ts`: add the report, the diagnostic and sharing-file flows to the no-request assertion.
- A new CI job: simulated learners.

---

## 9. Follow-ups this brief did not allow

- **Study-size notebook** (per `CLAUDE.md` "Visualize every explanation"): `notebooks/evidence_power.py` (marimo), reading DuckDB tables `designs` and `leader_effects`.
  - Sliders: classrooms J, children per class n, intraclass correlation ρ, pretest R² at each level, treated share P, power and significance (which set M).
  - Panels: MDES for classroom and child randomization recomputed live, each term of the formula lit up with its running total, the leaders' published effects drawn as reference lines, and a cost axis per design.
  - Okabe-Ito palette; every symbol defined beside the formula as in §5.8.
- **Read the primary pages** marked (S) before acting: the COPPA final rule (FR 2025-05904; needs `www.federalregister.gov` or `www.govinfo.gov` allowed in the session's network settings), ED's 2016 evidence guidance, 34 CFR 77.1, WWC Handbook 5.0, Digital Promise's current certification criteria and price, SRI's DreamBox report, Rutherford et al. (2014), Arnold et al. (Khan Kids), Pasnik et al. (2015).
- **Verify the (U) citations in §3.3** before the logic model is submitted.
- **Spikes:** per-profile IndexedDB databases (§5.3); QR payload and decoder size against the bundle budget; Capacitor print and share for the report.

---

## 10. Not verified in this session

- The exact amended COPPA text (312.2 definitions, 312.4 notice, 312.8 security, 312.10 retention): from summaries only.
- Whether a grown-up-carried file, or OS-level crash reports, affect Apple's and Google's privacy labels (D3).
- Evidence for ESSA's current ratings of DreamBox and ST Math; the WWC study ID for Siegler & Ramani (2008).
- Carbonneau et al.'s pooled effect size; Fyfe et al. (2014); Building Blocks effect sizes; Corbett & Anderson; Cepeda et al.; Gunderson et al.; Hanna, Risden & Alexander.
- 45 CFR 46.408 (assent and permission) and the 46.102 definition of research.
- Godot's default log path in this project; `BarcodeDetector` availability on iPadOS Safari and in Capacitor WebViews.
- Every size, cost and date marked (U).

---

## 11. Sources

**Store and privacy rules**
- Apple, App privacy details on the App Store (F): https://developer.apple.com/app-store/app-privacy-details/
- Apple, App Review Guidelines (S): https://developer.apple.com/app-store/review/guidelines/ ; Kids Category change, 2019 (S): https://developer.apple.com/news/?id=06032019j
- Apple, Crashes organizer (S): https://help.apple.com/xcode/mac/current/en.lproj/dev861f46ea8.html ; Acquiring crash reports (S): https://developer.apple.com/tutorials/data/documentation/xcode/acquiring-crash-reports-and-diagnostic-logs.md
- Android vitals (S): https://developer.android.com/games/optimize/vitals ; Play Console help (S): https://support.google.com/googleplay/android-developer/answer/7385505
- FTC COPPA Rule, final amendments, FR 2025-05904 (not reachable this session): https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
- DLA Piper (S): https://www.dlapiper.com/insights/publications/2025/01/ftc-finalizes-changes-to-coppa ; Loeb & Loeb (S): https://www.loeb.com/en/insights/publications/2025/05/childrens-online-privacy-in-2025-the-amended-coppa-rule ; Wiley (S): https://www.wiley.law/alert-FTC-Adopts-Amended-Childrens-Online-Protection-Act-Rule ; Davis Polk (S): https://www.davispolk.com/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect
- 16 CFR 312.2 (S): https://www.law.cornell.edu/cfr/text/16/312.2
- ED, Who is a school official under FERPA (S): https://studentprivacy.ed.gov/faq/who-school-official-under-ferpa ; FPF (S): https://fpf.org/blog/who-exactly-is-a-school-official-anyway/
- ED, written agreements for the studies exception (S): https://studentprivacy.ed.gov/faq/must-educational-agency-or-institution-have-written-agreement-disclose-personally-identifiable ; FPF, "A study in studies" (S): https://fpf.org/blog/ferpa-exceptions-a-study-in-studies/
- 45 CFR 46.104 (S): https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-A/part-46/subpart-A/section-46.104 ; HHS, ABCs of 104 (S): https://www.hhs.gov/sites/default/files/abcs-of-104-exemptions.pdf
- IETF DAP draft (S): https://datatracker.ietf.org/doc/draft-ietf-ppm-dap/ ; VDAF (S): https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-vdaf

**Evidence standards**
- ED, Using Evidence to Strengthen Education Investments (2016), state mirror (S): https://essa.chrr.ohio-state.edu/sites/default/themes/custom/essa/files/level-4/guidanceuseseinvestment.pdf ; CDE evidence page (S): https://www.cde.ca.gov/re/es/evidence.asp
- Kentucky evidence glossary (S): https://education.ky.gov/school/evidence/Documents/Elevating%20Evidence%20Glossary%20of%20Terms.pdf ; ED EDGAR fact sheet (S): https://www.ed.gov/media/document/edgarrevisionsfactsheet101617pdf-90656.pdf
- WWC handbooks (S): https://ies.ed.gov/ncee/wwc/handbooks/
- Evidence for ESSA standards (S): https://www.evidenceforessa.org/wp-content/uploads/2023/11/FINAL-Standards-and-Proc-11-28-23.pdf
- Digital Promise, Research-Based Design: ESSA Tier 4 (S): https://digitalpromise.org/product-certifications/research-based-design-essa-tier-4/ ; Evidence-Based Edtech: ESSA Tier 3 (S): https://digitalpromise.org/product-certifications/evidence-based-edtech-essa-tier-3/
- Mathematica, Evidence to Insights Coach (S): https://www.mathematica.org/projects/evidence-to-insights-coach ; ED Office of EdTech, pilot lessons (S): https://medium.com/@OfficeofEdTech/eight-lessons-learned-from-piloting-the-rapid-cycle-evaluation-coach-1f7f681af96f
- REES (S): https://www.icpsr.umich.edu/sites/rees ; IES announcement (S): https://ies.ed.gov/learn/blog/celebrating-launch-registry-efficacy-and-effectiveness-studies-rees
- SDPC research agreement, via FPF and ED guidance above (S)

**Leaders' studies**
- Harvard CEPR, DreamBox (S): https://cepr.harvard.edu/dreambox-learning-achievement-growth ; Discovery Education DreamBox research (S): https://www.discoveryeducation.com/ca/dreambox-math/research ; "rated Strong" (S): https://www.discoveryeducation.com/platform/research-impact/dreambox-math-rated-strong-by-evidence-for-essa/
- Rutherford et al. (2014), ST Math RCT (S): https://fpg.unc.edu/publications/randomized-trial-elementary-school-mathematics-software-intervention-spatial-temporal
- WestEd ST Math evaluation (S): https://www.wested.org/resource/st-math-evaluation/ ; SRI ESSA/WWC review (S): https://www.sri.com/publication/education-learning-pubs/stem-and-computer-science-pubs/st-math-nonregulatory-essa-standards-evidence-review-what-works-clearinghouse-standards-review/ ; MIND 2021 (S): https://info.mindresearch.org/hubfs/pdfs/research-results/ST-Math_RCT_2021_MR4.pdf
- UMass, Khan Academy Kids study (S): https://www.umass.edu/news/article/new-educational-app-shows-promise ; Khan Academy blog (S): https://blog.khanacademy.org/khan-academy-kids-improves-pre-literacy-skills-in-preschoolers-research-confirms/
- EDC/SRI, *Peg + Cat* (S): https://www.researchconnections.org/childcare/resources/31317 ; https://prnewswire.com/news-releases/research-shows-early-math-improvement-with-home-use-of-pbs-kids-series-peg--cat-300181826.html

**Research base and measures**
- Carbonneau, Marley & Selig (2013) (S): https://asu.elsevierpure.com/en/publications/a-meta-analysis-of-the-efficacy-of-teaching-mathematics-with-conc/
- Siegler, board games research summary (S): https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/SieglerBoardGamesCDPerp2009.pdf
- REMA short and long forms (S): https://dreme.stanford.edu/publication/measuring-early-childhood-mathematical-cognition-validating-and-equating-two-forms-of-the-research-based-early-mathematics-assessment/ ; early math measures list (S): https://morgridge.du.edu/marsico/early-math-resources/measures
- Fun Toolkit (S): https://experience.aalto.fi/fun-toolkit/ ; Read (2008) validation (S): https://dx.doi.org/10.1007/s10111-007-0069-9

**This repository (R)**
- `core/types.ts:46-53`, `shell/session.ts:97-100, 250-256`, `persistence/db.ts:53-90`, `persistence/transfer.ts:161-170`, `shell/App.tsx:258-300, 419-461, 537-547`, `parent/ParentArea.tsx:34-174`, `parent/README.md:27`, `parent/coplay.ts:1-30`, `content/misconceptions.ts`, `player/kernel.ts:109`, `mastery/evidence.ts`, `mastery/retention.ts:31`, `core/constants.ts:10, 32-37`, `vite.config.ts:11-23`, `e2e/privacy.spec.ts`, `docs/research/competitors.md:202-204`, `docs/superpowers/specs/2026-05-28-mathlings-design.md:32, 34, 267`, `docs/deployment/family-test.md`, `docs/plans/longevity/stores-and-compliance.md`, `docs/plans/longevity/sustainability.md`.
