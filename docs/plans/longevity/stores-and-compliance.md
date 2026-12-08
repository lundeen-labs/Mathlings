# Stores, hosting and compliance: trust as the moat

- **Date:** 2026-11-29 · **Revision 2** (same day): every high and medium critique issue is resolved in place; §12 lists each issue and what changed, and says where I disagree. **Status:** research and design proposal. This is not legal advice, and nothing in it changes code.
- **Citing code:** file and line references drift because other workflows keep editing these files. From revision 2 the audit cites **symbols** (for example `handleExport` in `shell/App.tsx`) and, where a line helps, the line at commit `b1e785d`.
- **Synthesis:** the cross-track plan, decisions and roadmap are in `docs/plans/2026-11-29-longevity-plan.md`.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* This document covers the rules Wonderlings must keep to on the App Store, Google Play, the web and in schools, and checks this repository against them. It lists every gap with a fix and an owner, the privacy policy and store listing content still needed, and a release process for web, Play and the App Store. It ends with the decisions Tyler needs to make, each with a recommended default.
- **Owners used below:** **Tyler** (product owner and legal entity), **Eng** (engineering), **Counsel** (an outside children's-privacy and trademark attorney, engaged once), **Content** (copy and store art).
- **Evidence labels:** **(F)** primary page fetched and read this session. **(S)** taken from a web-search summary of the page; check it before relying on it. **(R)** seen in this repository, with a file and line. **(U)** unverified or inferred.
- **Method limits:** this session's network could not reach `support.google.com` or `ecfr.gov`, so the Google Play policy text and the CFR wording below come from search summaries and law-firm alerts, marked (S). Apple's developer pages were read directly (F). The brief limited this run to one file, so the interactive marimo board for the watch-list dates and the hosting-cost curve (§10, R7) is left for a follow-up run.

---

## 1. Summary

1. **The strongest asset is already built.** The app has no SDKs, no accounts, no analytics and no ads. A build-time CSP sets `connect-src 'self'`, and an e2e test fails the build if any request leaves the origin (R: `vite.config.ts:16-29`, `e2e/privacy.spec.ts`). The device-voice fallback uses only on-device voices (R: `audio/narration.ts:160`). Under Apple's and Google's definitions, data handled only on the device is not "collected" (F: Apple app-privacy-details; S: Google Data safety). Both store labels can therefore truthfully read **"Data Not Collected"** and **"No data collected / No data shared"**.
2. **The biggest risk is the name, not privacy.** A third-party trademark site lists a pending USPTO application for **MATHLINGS** (serial 99754700, filed 2026-04-09, Class 41, including non-downloadable video game entertainment). The listed owner is **Spritebox LLC**, the developer of Lightbot. An X post from Lightbot's account mentions "@playmathlings" (S: markinton.com, re-checked by search in revision 2; still not checked against the USPTO's TSDR, which was unreachable). If a 2026-04-09 intent-to-use filing exists, it has constructive priority over anything Lundeen Labs files later, so filing first is not a fix. The app is already public under the name (`lundeen-labs-mathlings.web.app`). **Pause new public promotion of the name until an attorney answers, clear it, and only then file, in the LLC's name and internationally** (D1, G1).
3. **Three gaps block a native release:**
   - The iOS build has no `NSMicrophoneUsageDescription`, yet the name recorder calls `getUserMedia`. Capacitor grants the WebView's media request unconditionally (R: `WebViewDelegationHandler.swift`), so iOS's usage-string check is the only gate. The most likely result is that **Record fails on every tap**, and the recorder's existing `NotAllowedError` path then shows the misleading "Microphone not allowed" message (R: `profile/NameRecorder.tsx`). A crash is possible but not shown: WebKit's maintainers chose not to terminate misconfigured apps in a related macOS case (S: WebKit bug 223806 discussion). Either way it is an App Review 2.1 risk. **Verify on a device before calling it a crash.**
   - The first-launch name screen and the microphone prompt are not behind the parental gate (R: the boot effect's `setView("name")` in `shell/App.tsx`, line 295 at `b1e785d`).
   - Export of progress (`handleExport` in `shell/App.tsx`) uses `<a download>` on a `blob:` URL and revokes the URL right after `click()`. The Capacitor Android WebView has no `DownloadListener`, and Capacitor iOS hands any top-level navigation outside its own origin to `UIApplication.shared.open` and cancels it (R: `@capacitor/ios` `WebViewDelegationHandler.swift` `decidePolicyFor`). So export most likely does nothing on **both** native platforms, and parents have no backup path in the app.
4. **The policy pages do not exist yet:** privacy policy, children's notice, support page, accessibility statement. Apple requires a privacy policy link both in App Store Connect and inside the app (F: 5.1.1(i)). The 2025 COPPA amendments also require a notice for the web host's handling of IP addresses (S). Firebase Hosting keeps request IPs for "a few months" (S).
5. **Two privacy statements are not literally true, and the draft copy in this document repeated one of them.** The app says "Your child's name stays on this device." (R: `NAME_PRIVACY_TEXT` in `profile/NameView.tsx`). Android Auto Backup is on (R: `AndroidManifest.xml` `allowBackup="true"`), so app data goes to the family's Google backup; iOS device backups include app data too; and **every export carries the child's name by default** (R: `exportSnapshot` in `persistence/transfer.ts`, `includeName ?? true`, called with no options by `handleExport`). Revision 2 adds **one vetted set of privacy sentences** (§5.0), reused word for word in the app, the policy, the store listings and the child summary, with a release gate that greps the copy against it. Change the wording and add a visible "include my child's name" choice (G4, G22, D15); keep backup on (D6).
6. **Hosting cannot handle growth today, and budget alerts are not a ceiling.** The free Spark plan allows 360 MB of downloads a day, about 3 first-time installs with narration (R: `docs/deployment/family-test.md`). On Blaze, data transfer costs $0.15/GB after 10 GB a month (S). That is about $1,950 a month at 100k first installs (§2.9), **before** counting the re-downloads that every narration re-render forces on returning web users (G24). Firebase's own docs say budget alerts "do not cap your usage or charges"; Hosting is not among the services that take a spend cap, so the only hard stop is disabling billing, which takes the site down (S: firebase.google.com budget-alerts and spend-caps pages, re-checked by search in revision 2). Store installs cost Wonderlings nothing in bandwidth. The fix is to move large audio to a flat-cost host **on the same origin** before any press push (D7).
7. **Rolling back a web release could stop the app opening, and every web deploy interrupts children who are playing.** The database opens at a fixed version and nothing catches the error (R: `DB_VERSION` in `persistence/db.ts`; `openWonderlingsDB()` in the boot effect of `shell/App.tsx`). A rollback across a version bump would leave every upgraded child with an app that will not start. Separately, `registerType: "autoUpdate"` plus `registerSW({ immediate: true })` reloads the page as soon as a new service worker activates, mid-activity (R: `vite.config.ts`, `src/main.tsx`; S: vite-plugin-pwa auto-update guide warns users "can lose data"). §7.4 sets the migration rule and the update rule (G15, G23).
8. **Schools need paperwork, not just a good app.** The ADA Title II rule (WCAG 2.1 AA, web and mobile apps) now applies to districts from **2027-04-26** after DOJ's one-year extension (S). Procurement will ask for an Accessibility Conformance Report (VPAT 2.5Rev) and a signed data privacy agreement (SDPC NDPA v2). Wonderlings can pass both easily because it collects nothing (§8).
9. **Age-assurance laws are a moving target, and the cost for Wonderlings is small.** Texas SB 2420 applies to new Apple Accounts from 2026-06-04 (F: Apple, 2026-06-03). Utah's date is 2026-05-06 and Louisiana's is 2026-07-01 (F: Apple). California AB 1043 takes effect 2027-01-01 (S). A no-account, no-data app mainly needs a written "significant change" policy and a stable age rating. Counsel should confirm whether the age-range APIs must be called (R11).
10. **Recommended store posture:** Apple **Kids Category, age band 6–8** and Google Play **Families, ages 5 & under plus 6–8**. Enroll both developer accounts as an organization. Teacher Approved review starts automatically once the app is eligible (S). Fill in Apple's Accessibility Nutrition Labels from day one: they are voluntary now and will become mandatory (F).

---

## 2. Findings: what each rule requires (with sources)

### 2.1 Apple App Store

| Rule | What it says | Wonderlings today |
|---|---|---|
| **1.3 Kids Category** (F) | Kids apps "must not include links out of the app, purchasing opportunities, or other distractions to kids unless reserved for a designated area behind a parental gate." They "may not send personally identifiable information or device information to third parties" and "should not include third-party analytics or third-party advertising." Once in the category, the app "will need to continue to meet these guidelines in subsequent updates, even if you decide to deselect the category." | Meets all of it. No links out, no purchases, no SDKs (R). The "once in, always in" clause fixes the non-negotiables for every future version. That suits Wonderlings. |
| **5.1.4 Kids** (F) | Apps in the Kids Category, or apps that collect, transmit or can share personal information (name, ...) from a minor, "must include a privacy policy." "The parental gate requirement for the Kid's Category is generally not the same as securing parental consent." | Needs a privacy policy (G6). The gate is friction, not consent. The repo already says this (R: `parent/README.md`). |
| **2.3.8 metadata** (F) | Icons, screenshots and previews must suit a 4+ rating. Terms like "For Kids" and "For Children" are reserved for the Kids Category. | Another reason to join the Kids Category: it allows the listing to say who the app is for. |
| **5.1.1(i) privacy policy** (F) | All apps need a privacy policy link in App Store Connect **and inside the app**. The policy must say what is collected, name every third party that receives data, and explain retention, deletion and how to revoke consent. | Missing (G6). A copy of the policy bundled behind the gate avoids an external link entirely. |
| **Parental gates** (F: kids-apps page) | "Adult-level tasks." Apple's example images include "a parental gate task that requires math." "If your app is intended for pre-literate children, consider using a voiceover prompt to help kids know that they need to involve their parent." Age bands: 5 and under, 6–8, 9–11. | The gate is a math task (R: `parent/gate.ts`). It has no spoken "ask a grown-up" prompt (G9). |
| **4.2 minimum functionality** (F) | The app must be more than "a repackaged website." | Not a concern: the whole game ships inside the bundle and runs offline (R: `capacitor.config.ts`). |
| **App Privacy ("nutrition") label** (F) | "Collect" means "transmitting data off the device in a way that allows you and/or your third-party partners to access it" beyond servicing the request in real time. "Data that is processed only on device is not 'collected' and does not need to be disclosed." | **Data Not Collected** is accurate for the native app. |
| **Age ratings 2025** (S) | New tiers 4+, 9+, 13+, 16+, 18+ and a new questionnaire. Updates are not accepted until it is answered (deadline 2026-01-31). | Answer every question "none", which gives 4+. A change in age rating counts as a "significant change" under Texas law (F: Apple 2025-11-04), so keep it stable. |
| **Age assurance (TX/UT/LA)** (F) | Texas: new Apple Accounts are covered from **2026-06-04**. Parents consent to downloads and to "significant changes," and can revoke consent. "It's the developer's responsibility to determine when a change to their app is significant." Utah from 2026-05-06 and Louisiana from 2026-07-01 share age categories through the **Declared Age Range API**. Tools: Significant Change API (PermissionKit), StoreKit `ageRatingCode`, and a server notification when a parent revokes consent. Apple's Q&A: "In regions where legally required, you need to check the age of the people using your app" and "consult your legal counsel." | A small native plugin can call these APIs on iOS 26+. The data stays on the device and never leaves it. Counsel should decide whether a no-account, no-data app is required to call them (R11). |
| **Accessibility Nutrition Labels** (F) | Nine features: VoiceOver, Voice Control, Larger Text, Dark Interface, Differentiate Without Color Alone, Sufficient Contrast, Reduced Motion, Captions, Audio Descriptions. A feature may be claimed only if "users must be able to complete all of the common tasks" with it. "Voluntary to start"; "over time, you'll be required." | Strong candidates: VoiceOver (the DOM is axe-tested), Differentiate Without Color (Okabe-Ito plus an icon and a word), Reduced Motion, Sufficient Contrast. Captions need a check that every spoken line also shows as text. Audit before claiming any of them. |
| **Privacy manifest** (S) | Apps and SDKs may include `PrivacyInfo.xcprivacy`. Using a required-reason API without declaring the reason can get a build rejected at upload. | Capacitor ships its own (empty) manifest (R: `node_modules/@capacitor/ios/.../PrivacyInfo.xcprivacy`). The app target has none (G11). |
| **EU DSA trader status** (S) | Every developer must declare trader status. For a verified trader, Apple **publishes an address or PO box, a phone number and an email** on the product page in the EU. Forum reports describe weeks-long verification queues. | Decide the entity and its public address before submitting (D2). |
| **Phased release** (S) | Updates roll out to 1%, 2%, 5%, 10%, 20%, 50% and 100% of automatic-update users over 7 days. The rollout can be paused for up to 30 days in total. Manual downloads ignore the phase. | §7.3. |

### 2.2 Google Play

| Rule | What it says | Wonderlings today |
|---|---|---|
| **Families policy: target audience** (S) | The developer declares target age groups. Apps aimed only at children must never transmit the Android advertising ID, SIM serial, build serial, BSSID, MAC, SSID, IMEI or IMSI. They must not request `AD_ID` when targeting API 33+, must not request location, and must not ask TelephonyManager for the phone number. APIs and SDKs must be approved for child-directed use. An app must not "merely provide a webview of a website" without the site owner's permission. A change effective **2026-08-26** bars anonymous chat apps from targeting children. | Passes. No `AD_ID` and no location (R: manifest). The webview clause does not apply: this is Lundeen Labs' own bundled app (S, and an earlier verifier note in `docs/research/2026-10-15-landscape.json`). |
| **Data safety** (S) | Data counts as "collected" when the developer's app takes it off the device. "Data that is only processed locally on the user's device and not sent off device does not need to be disclosed." Data sent to a third party through an SDK is not exempt. | **No data collected, No data shared.** Android Auto Backup is a system feature, and the developer never reads that data. The search found no Google text that addresses it either way (U). Counsel should confirm. |
| **Teacher Approved** (S) | Teachers and specialists rate apps that already comply with Families on design, appeal, enrichment, age-appropriateness, ads, purchases and cross-promotion. They also check whether the UI, vocabulary and audio suit the target ages. Eligible apps enter the queue **automatically** and are re-reviewed after each update. An app can be marked "Can't be reviewed" with "insufficient downloads." Approved apps get a badge and can appear on the **Kids tab**. | This is the main free discovery channel on Android. Getting the first downloads to clear the "insufficient downloads" bar is a launch task (R5). |
| **Developer account** (S) | New **personal** accounts (created after 2023-11-13) must run a closed test with **≥12 testers for 14 continuous days** before production. Several sources say organization accounts are exempt; Google's page shown in search did not say so (U). Organizations need a **D-U-N-S** number (S). | D2. |
| **Target API** (S) | New apps and updates from **2026-08-31** must target **API 36**. | Already met: `targetSdkVersion = 36` (R: `android/variables.gradle`). Plan the move to API 37 for about August 2027 (U). |
| **Developer verification** (S) | Sideloaded apps on certified devices must come from verified developers. Brazil, Indonesia, Singapore and Thailand from 2026-09-30; **globally in 2027**. | The family-test APK is shared from Google Drive (R: `docs/deployment/family-test.md`). It will need a registered package (G18). |
| **Staged rollout** (S) | A release can go out to a percentage of users. **Halt** stops new installs of it, and users who already have it keep it. | §7.2. Play will not accept a lower `versionCode`, so a rollback means shipping the old code under a higher number (U, standard Play behaviour). |
| **Age signals** (S) | Play Age Signals API. Sources disagree on live dates for Texas, Utah and Louisiana, and one says Google "doesn't mandate the use" of these features. | Same as Apple: counsel decides; any implementation stays on the device. |

### 2.3 FTC COPPA Rule, with the 2025 amendments

- **Dates:** published in the Federal Register 2025-04-22; effective 2025-06-23; general compliance date **2026-04-22**, which has passed (S: govinfo FR 2025-05904). The FTC said it would enforce "robustly" (S: Davis Polk).
- **Local-only data is not "collection."** The FTC's COPPA FAQ: "You are not collecting personal information simply because your app interacts with personal information that is stored on the device and is never transmitted." The 2025 preamble repeats that "local processing of a child's personal information does not trigger COPPA because the statute requires that personal information must be collected, used, or stored over the internet" (S). This is the legal basis for the name feature and the attempts log. It holds only while nothing leaves the device, which is why the CSP and the privacy e2e are compliance controls, not just good engineering.
- **IP addresses count as personal information.** COPPA lists an IP address as a persistent identifier (S: CFR text via LII). The web host receives one with every request. Collecting a persistent identifier **only for support of internal operations** (serving, security, abuse prevention) needs no parental consent. The 2025 amendment adds a **notice** duty: describe "the specific internal operations" and "how the operator ensures that such identifiers are not used or disclosed to contact a specific individual ... amass a profile ... or for any other purpose" (S: Latham, Hunton). Wonderlings' web privacy notice must say this (G8).
- **Biometric identifiers** are now personal information, including **voiceprints** (S: Latham, Mayer Brown). A two-second recording that stays on the device and is never analysed for recognition is neither collected nor a voiceprint. Never send it anywhere and never extract features from it.
- **New written duties for operators that collect:** a written data-retention policy published in the notice (purposes, business need, deletion timeline, no indefinite retention) and a written information-security program (S: Hunton, White & Case). The native apps collect nothing. **The website is different:** by the reasoning in the IP bullet above, the web host collects a persistent identifier from children under the internal-operations exception, which makes Lundeen Labs an operator of a child-directed website. Revision 2 therefore treats both duties as **mandatory for the website** unless Counsel advises otherwise: publish the retention policy in the online notice (policy §9) and keep a written security program now (policy §8 is its public summary). Both also cover the support inbox, where parents may write about their child.
- **Vendors' mistakes count against the developer.** The FTC's 2025 Apitor case turned on a third-party SDK that collected children's location (S: Foley Hoag). Precedent for small kids-app developers: HyperBeard settled for $150k after a $4M penalty was suspended for inability to pay (S). Every new dependency, including Capacitor plugins, needs a network and permission review (R6).
- **FTC Act §5 also covers what Wonderlings claims.** Privacy promises must be literally true (G4). Learning claims need "competent and reliable scientific evidence": Lumosity paid $2M in 2016 and *Your Baby Can Read* settled in 2012–2014 (S: FTC). Until a study exists, describe how Wonderlings is designed ("built on concrete-pictorial-abstract research"), not outcomes ("raises math scores") (R12).
- **COPPA safe harbor:** only the kidSAFE+ COPPA tier is an FTC-approved safe harbor. It needs a paid membership and an audit (S). For an app that collects nothing, it is optional (D9).

### 2.4 EU and UK (GDPR-K, ePrivacy, the Children's Code)

- **GDPR Art. 8** (the age of digital consent, 13–16 by member state) applies only where processing relies on consent. **Whether Lundeen Labs is a controller of on-device processing is an open question for Counsel, not a "probably no".** The EDPB's controller-processor guidelines (07/2020) say a controller need not have access to the data (U: from memory, not fetched); Lundeen Labs decides the purposes and means of what the app does on the device. That processing includes the BKT, Elo and `attempts` learner model (`mastery/`, the `attempts` store in `persistence/db.ts`), which evaluates a child's performance and so is profiling under the ICO code's profiling standard. If Counsel finds controllership, the lawful basis for the learner model is likely legitimate interest or contract, with the "compelling reason" justification the ICO code asks for profiling that is on by default (it is the core service). The **web host's IP processing does fall under GDPR** (an IP address is personal data). Lawful basis: legitimate interest. Google acts as processor under the Firebase data processing terms. Firebase Hosting is a **US-only** service, and Google relies on the **EU-US Data Privacy Framework** (S: Firebase privacy page).
- **ePrivacy Art. 5(3)** covers storing data on a device (IndexedDB included). The exemption for storage "strictly necessary" for a service the user asked for covers saving game progress. The EDPB's Guidelines 2/2023 (v2.0, 2024-10-07) explain the technical scope (S). Do not add any storage that is not needed to play.
- **UK Age Appropriate Design Code** (ICO, 15 standards) applies to online services likely to be accessed by children in the UK and processing personal data (S). Wonderlings' server-side exposure is only the host's IP logs. If the app's on-device processing makes Lundeen Labs a controller (above), the code applies to the app too, not only as a benchmark. The repo follows several standards already (no nudges, high-privacy defaults), but the parental-monitoring one only partly: the "grown-ups can see your journal" note is **screen-reader-only** today (R: `story/JournalView.tsx`, `sr-only`), so sighted pre-readers are never told (see *evidence* EG14). **Recommended:** a DPIA scoped to **both** the website (host IP logs) **and** the app's on-device processing: the learner model as profiling with its justification, the child's name, the optional recording, the export file, and device backups. Add a child-friendly privacy summary (transparency standard) and a spoken, visible monitoring notice.
- **EU AI Act Art. 50** (transparency for synthetic audio, from 2026-08-02; U for this session) puts marking duties mainly on AI-system providers. Chatterbox adds a PerTh watermark to every clip (S). Cartoon animal voices are not "deep fakes" of real people. Low risk. Saying "voices are computer-generated" in the listing is honest and cheap.
- **EU Accessibility Act** (in force 2025-06-28) covers e-commerce, banking, e-books, transport and similar services. A free educational game is not on that list (U; Counsel). **EN 301 549** still matters because EU schools buy against it.

### 2.5 US state laws

| Law | Status | Applies to Wonderlings? |
|---|---|---|
| **California Age-Appropriate Design Code (AB 2273)** | On 2026-03-12 the Ninth Circuit lifted the injunction on the coverage definition and the age-estimation rule. The DPIA rule, some data-use restrictions and the dark-patterns rule stay enjoined; sources differ on the count (S: Cooley, Holland & Knight, NetChoice). | It applies only to CCPA "businesses," which meet revenue or data-volume thresholds. A free app that collects nothing is very unlikely to qualify (U; Counsel). Follow its design intent anyway. |
| **Texas SB 2420 (App Store Accountability Act)** | Enjoined 2025-12-23. The Fifth Circuit stayed the injunction, and Apple applied the law to new Texas accounts from **2026-06-04** (F). One tracker reports later Supreme Court activity (S, U). | Developer duties include respecting store age categories and parental consent for **significant changes**. Penalties reach $10k per violation (S). R11. |
| **Utah, Louisiana** | Apple: 2026-05-06 and 2026-07-01 (F). One article says both moved to 2027 (S, U). | As for Texas. |
| **California AB 1043 (Digital Age Assurance Act)** | Signed 2025-10-13; operative **2027-01-01**. Operating systems provide an age-bracket signal on request. AB 1856 (2026), which would amend it, is unconfirmed (S). | It reaches nearly all app developers in California, desktop included. Plan to read the signal on the device and use it for nothing beyond what the law requires (R11). |
| **Tennessee ELVIS Act (2024)** and other voice-likeness laws | Protects any voice "readily identifiable and attributable to a particular individual, whether or not it is the actual voice or a simulation" (S: Wilson Sonsini, Proskauer). | The character voices are cloned from LibriTTS-R speakers (R: `scripts/narration/voice-credits.json` maps each character to a `libritts_r_speaker`). **Correction (revision 2):** the readers did not "agree to CC BY". LibriTTS-R descends from LibriVox, where volunteers dedicate their recordings to the **public domain**; CC BY 4.0 is the licence the dataset's compilers put on LibriTTS-R (U: from knowledge, not re-fetched). Neither is consent to having a voice cloned for a character, and neither licenses publicity or personality rights. The cartoon pass (`toon.py`) lowers identifiability but the narrator keeps a human voice (R: `PIPELINE.md`). Risk is low today and grows with fame and character licensing; D8 settles it. |
| **NY Education Law 2-d, California SOPIPA and similar student-privacy laws** | Not researched this session (U). | They apply when a school uses the app. With no data leaving the device, the duties are mostly contract terms (§8). |

### 2.6 Elsewhere

- **Australia, Children's Online Privacy Code (OAIC):** exposure draft released 2026-03-31; must be **registered by 2026-12-10**; commencement date not yet set (S). Watch list.

### 2.7 Accessibility law and the VPAT/ACR

- **ADA Title II** (DOJ, 2024): state and local governments, public schools included, must make web content and mobile apps meet **WCAG 2.1 AA**. That includes apps they provide "through contractual, licensing, or other arrangements" (U; from the 2024 rule). The interim final rule of 2026-04-20 moved the compliance dates by one year: **2027-04-26** for entities serving 50,000 people or more, and 2028 for smaller ones per one source (S: Federal Register 2026-07663). The NFB sued over the extension on 2026-05-21 (S).
- **VPAT 2.5Rev** (ITI, editions 508, EU, WCAG, INT) is the current template. The WCAG edition covers WCAG 2.2 AA (S). One source reports **EN 301 549 v4.1.1** (WCAG 2.2) was published 2026-09-02 (S, U). Use the **INT edition**: WCAG 2.2 AA plus Section 508 plus EN 301 549, one report for all buyers.
- **Section 508** binds federal agencies. States and districts often copy it into procurement.

### 2.8 Schools

- **FERPA:** progress that never leaves a school iPad is not disclosed to Lundeen Labs, so the school-official exception is not needed. Write that down plainly (U; Counsel).
- **SDPC National Data Privacy Agreement v2** (usage guidance v2.4, April 2025) is the standard contract districts send to vendors (S). Wonderlings can sign it with an exhibit stating that no student data is processed.
- **Common Sense Privacy Evaluations** were developed with more than 150 districts, and districts read them through "Privacy Direct" (S). A published "pass" is a stronger sales tool than any seal.

### 2.9 Hosting (Firebase today)

- **Data:** Firebase Hosting "uses IP addresses of incoming requests to detect abuse and provide customers with detailed analysis of usage data" and "retains IP data for a few months." Hosting is listed as a US-only service, and Firebase participates in the EU-US and Swiss-US DPF (S: firebase.google.com/support/privacy).
- **Plans:** Spark (the current plan, R: `docs/deployment/family-test.md`) gives 10 GB storage and 360 MB/day transfer. Blaze gives 10 GB/month free, then **$0.15/GB** (S). A September 2026 pricing note on the Firebase page appears to concern Cloud Storage, not Hosting (S, U).
- **Rollback:** Console, Release history, Roll back. This creates a new release that serves the earlier version (S: Firebase docs).
- **Alternative:** Cloudflare Pages serves static requests "free and unlimited." Each file is capped at 25 MiB and the free plan at 20,000 files (S). The 87–124 MB narration sprite does not fit, but per-line files would. Per-line files are already the plan for the next render (R: CLAUDE.md 2026-11-01).
- **Cost model (U, my arithmetic):** a first install fetches about 23 MB of app (R: `du -sh dist` without audio) plus 87 MB of WebM narration (Chrome) or 124 MB of MP3 (Safari). Call it about 0.13 GB. Blaze cost is about (installs × 0.13 GB − 10 GB) × $0.15:

  | First-time web installs per month | Transfer | Approx. Blaze cost per month |
  |---|---|---|
  | 1,000 | 130 GB | $18 |
  | 10,000 | 1.3 TB | $194 |
  | 100,000 | 13 TB | $1,950 |
  | 1,000,000 | 130 TB | $19,500 |

  Installs from the App Store and Play cost Lundeen Labs nothing in bandwidth. Narration loaded per land, rather than as one sprite, shrinks the first install roughly in proportion to the share of lines in the first land.

- **Revision 2: re-renders and the precache cost too.** The table counts first installs only. Two more terms belong in it (U, my arithmetic):
  - **Re-renders.** The sprite must get a new, content-hashed URL when it is re-rendered (G24). Every monthly active web user then re-downloads it once per re-render. Monthly transfer ≈ (first installs + monthly active web users × re-renders that month) × sprite size. With 50k monthly active web users and one 0.1 GB re-render, that is 5 TB, about **$750 for that month** on Blaze. Per-land packs shrink each re-render to the lands that changed.
  - **Per visitor, not per install.** The service worker precaches about 19 MB of sprites on the **first visit**, before anyone installs anything (R: `vite.config.ts` globs include `sprites/**/*.webp`), so a visit from a search result costs the same as an install and silently uses a family's mobile data (see *engineering* §3.6).
- **Denial of wallet.** `/audio/narration.mp3` is one public, unthrottled ~124 MB file. Anyone can loop-download it. Budget alerts only notify (S: Firebase budget-alerts page: alerts "do not cap your usage or charges"); Hosting cannot take a spend cap (S: spend-caps page lists AI Logic, App Hosting, Functions and Extensions only). The real choices are an automatic billing disable at a threshold (Pub/Sub plus a function; the site goes dark) or uncapped spend. This is why D7 now moves large audio to a flat-cost or free-egress host before any press push, not "at 1 TB a month".
- **Same origin is a privacy requirement, not a preference.** The CSP sets `connect-src 'self'` and `media-src 'self' blob: data:`, `audio/sprite.ts` fetches the sprite with `fetch()`, and `e2e/privacy.spec.ts` fails on any other origin (R). Audio on a separate R2 hostname would break all three and add a second party receiving children's IPs. Any new host must front **one hostname** that serves both the app and the audio (for example Cloudflare in front of the whole site, or an R2 bucket served through a Worker route on the app's own hostname). Otherwise the move must also change the CSP, the e2e, policy §5 and the COPPA internal-operations notice, with Tyler's sign-off.

### 2.10 The name

- USPTO serial **99754700, MATHLINGS**, filed 2026-04-09, Class 41, "pending," owner **Spritebox LLC**, Louisville CO, per a third-party listing (markinton.com) last updated 2026-04-11 (S, U).
- Spritebox LLC makes Lightbot, the kids' coding game. An X post from Lightbot's account mentions "@playmathlings Mathlings" (S, U).
- No store listing named "Mathlings" was found (S). An earlier filing in the same class is a serious obstacle for a children's education game. Only an attorney search of TSDR and common-law use can settle it.

---

## 3. Repository audit

### 3.1 Already right (keep it this way)

- No third-party scripts, SDKs, fonts or CDNs. The built bundle's only absolute URLs are SVG and XML namespaces, React's error-doc string and fact-source strings. None are fetched (R: grep of `dist/assets`).
- The CSP is injected at build and applies in the browser **and inside the native WebView**, because the same `index.html` ships in the bundle (R: `vite.config.ts:16-50`, `capacitor.config.ts`).
- The privacy e2e counts service-worker requests too and asserts zero CSP violations (R: `e2e/privacy.spec.ts`).
- No push, no ads, no purchases, no accounts. No `AD_ID`, no location (R: `AndroidManifest.xml`).
- The device voice is limited to `localService` voices, so speech never streams to a cloud engine (R: `audio/narration.ts:147-160`).
- The name is checked, has autocomplete off, and is never in settings, logs or a URL. The recording is exported only when opted in. **Correction (revision 2): the name is not opt-in.** `exportSnapshot` defaults `includeName` to true and `handleExport` passes no options, so every export carries the child's name and the full `attempts` log, and no UI offers a choice (R: `persistence/transfer.ts`, `shell/App.tsx`). This is now gap G22.
- The gate asks a new question after each miss and rests 30 s after 3 misses (R: `parent/ParentalGate.tsx`).
- Voice credits exist behind the gate (R: `parent/ParentArea.tsx:163`).
- No outbound links are rendered anywhere (R: no `href`/`window.open` outside `index.html`). Fact sources are data only (R: `story/lands.ts` `factSource`).

### 3.2 Gaps

Severity: **Blocker** (store rejection, crash or legal exposure at launch) · **High** · **Medium** · **Low**.

| ID | Surface and evidence | Gap | Fix | Owner | Severity |
|---|---|---|---|---|---|
| G1 | Name (§2.10) | A pending third-party MATHLINGS application in Class 41 (S, U). An earlier intent-to-use filing has constructive priority, so a later Lundeen filing in a conflicted name only wastes fees. | **In this order:** (1) pause new public promotion of the name (press, Ad Grants, merch, new domains) now; (2) attorney knockout search, then a full search covering USPTO TSDR, common-law use, **EUIPO, UKIPO and the WIPO Global Brand Database**, because both stores are global; (3) only if it clears, file in **the LLC's name** in Class 9 and 41, internationally (a Madrid filing designating the key markets, or direct filings); (4) if it does not clear, rename before any store listing and keep the current web URL as a redirect. | Tyler + Counsel | **Blocker** |
| G2 | `ios/App/App/Info.plist` has no `NSMicrophoneUsageDescription`; `profile/NameRecorder.tsx` calls `getUserMedia` | **Record fails on every tap** and shows the misleading "Microphone not allowed" message; possibly a crash (verify on a device). Capacitor's `WebViewDelegationHandler` grants WebKit's media request unconditionally, so iOS's own usage-string check is the only gate (R); WebKit denying rather than crashing is from bug reports (S). App Review taps every button (guideline 2.1). | Either add the key ("A grown-up can record how to say your child's name. The recording stays in Wonderlings on this device.") or hide the recorder in native builds for v1 (D5, unchanged default). Run the device test before describing it to anyone as a crash. | Eng | **Blocker** |
| G3 | The boot effect's `setView("name")` in `shell/App.tsx` sends first launch straight to the name view; the gate guards only the grown-ups' hub | A child can type their own name and record their own voice before any gate. This is not COPPA collection (local only), but it breaks story-bible §9 refusal 5 ("voice or photo entry from the child"). A Kids reviewer also sees a name prompt and a microphone prompt at first launch. | First launch shows a "Grown-up set-up (optional)" card. It opens the gate, then the name screen. "Play now" skips it. No microphone prompt can appear before the gate. | Eng | High |
| G4 | `NAME_PRIVACY_TEXT` in `profile/NameView.tsx` ("Your child's name stays on this device."); `AndroidManifest.xml` `allowBackup="true"`; this document's own draft copy (§5 item 2, §6.1 promotional text) | Not literally true: Auto Backup copies most app directories to the family's Google Drive (S: Android docs), iOS backups include app data, and the export includes the name by default (G22). FTC Act §5 treats an untrue privacy promise as deception. | Use only the **vetted sentences of §5.0**, word for word, in NameView, the policy, the child summary and both store listings. Add a release gate (§7.3 gate 7) that greps all shipped copy and listing text for the banned absolutes ("never leaves", "only on this device", "stays on this device") and fails on a match outside §5.0. Keep backup on (D6). | Eng + Content | High |
| G5 | `handleExport` in `shell/App.tsx`: `<a download>` on a blob URL, revoked right after `click()`; no `DownloadListener` in `@capacitor/android`; Capacitor iOS `decidePolicyFor` opens non-app URLs externally and cancels them, with no `WKDownload` delegate (R) | Export most likely does nothing in **both** native apps. Export is the parent's only backup and device-move path (mobile spec story 6) and the honest answer to "can I take my child's data with me?" Family testers asked to reinstall (for example after a signing change, D10) would lose everything. | Native: write the file with `@capacitor/filesystem` and hand it to the share sheet with `@capacitor/share` (both first-party, no network). The shared file carries whatever G22 lets the grown-up include, so the share step names what is inside. **Release gate:** a device test of export and re-import on Android and iOS. Ship the fix before any step that could force testers to reinstall (D10). | Eng | High |
| G6 | No privacy policy, children's notice, support page, accessibility statement or terms anywhere (R) | Required by Apple 5.1.1(i) (in metadata and in app), Apple 5.1.4 and Google Families. Also the COPPA notice of G8. | Pages on a custom domain (§5). A bundled copy behind the gate (no link out). Counsel reviews once. | Tyler + Counsel + Eng | **Blocker** |
| G7 | `firebase.json`: only cache headers; Spark plan; live site at `lundeen-labs-mathlings.web.app` and preview channels shared as public links (R) | No `frame-ancestors` (a meta CSP cannot set it), so the app can be framed by another site. No HSTS, nosniff, Referrer-Policy or Permissions-Policy headers. Hashed assets are not `immutable`. A launch spike would exhaust Spark within hours. | Header rule for `**`: `Content-Security-Policy` (the same policy plus `frame-ancestors 'none'`), `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin`. `/assets/**`: `Cache-Control: public, max-age=31536000, immutable`. Custom domain. Blaze with budget alerts **and** an automatic billing-disable hook at a stated threshold, because alerts do not cap spend (D7). Leave Cloud Logging for Hosting **off**. | Eng + Tyler | High |
| G8 | Web build: the host receives IPs (S) | The 2025 COPPA notice duty for persistent identifiers collected for internal operations; GDPR transparency | Policy §5.4 wording. Never connect hosting logs to anything else. | Counsel | High |
| G9 | `parent/gate.ts` single-digit products 3..9; no spoken prompt | Within Apple's "math task" convention (F). Multiplication facts are grade 3 in the Common Core, so K-2 children rarely pass it, but older siblings can. Pre-readers get no spoken cue. **A harder arithmetic gate trades away accessibility-first:** a grown-up with dyscalculia, or one who reads another language, is shut out of their own child's settings. | Keep a×b (3..9) as the **default** and add an **accessible alternative** the grown-up can choose on the gate itself: a non-arithmetic task described in words, such as "press and hold the two circles for three seconds" (a two-hand hold a pre-reader cannot follow from a spoken cue that never describes the task). Localize the gate with the app (*languages*). Speak "This part is for grown-ups. Please ask a grown-up." and never read the question aloud. Keep the 3-miss rest. Payment or donation entries, if ever added, need a stronger gate (*sustainability* SG10). | Eng | Medium |
| G10 | `AndroidManifest.xml:43` INTERNET; no RECORD_AUDIO; `res/xml/file_paths.xml:3` `external-path "."` | Capacitor requests RECORD_AUDIO at runtime (R: `BridgeWebChromeClient.java:108-109`) and fails without the manifest entry, so the recorder can never work on Android. INTERNET is declared but never used. A broad FileProvider path (template default, unused). | Recorder: D5. **Test a build without INTERNET** (U). If the bundled WebView still loads, "this app cannot use the internet" becomes a claim anyone can check. Remove or narrow the FileProvider. Add a CI step that reads the merged manifest and fails on `AD_ID`, location or any new permission. | Eng | Medium |
| G11 | iOS target: no app `PrivacyInfo.xcprivacy`; no `ITSAppUsesNonExemptEncryption`; `UIRequiredDeviceCapabilities` = armv7 (`Info.plist:50`) | Upload warnings or rejection for undeclared required-reason APIs (S). An export-compliance prompt on every build. A template capability left over. | Add an app privacy manifest: `NSPrivacyTracking` false, no collected data types, and the reason codes Xcode reports. Set `ITSAppUsesNonExemptEncryption` to NO. Change the capability to arm64. | Eng | Medium |
| G12 | Voices: `voice-credits.json` (LibriTTS-R speakers, one per character); the voice-credit text in `parent/ParentArea.tsx` | CC BY 4.0 attribution normally needs the source, the licence name and link, and a note of changes. The credit has no licence URI, no dataset location and no "changed" note. Voice-likeness risk (§2.5). | Credit the **dataset chain** as plain text, not links: "Voices were generated from recordings in LibriTTS-R (openslr.org/141, CC BY 4.0, creativecommons.org/licenses/by/4.0), derived from LibriTTS and LibriSpeech, from public-domain LibriVox recordings, and changed." **Do not publish the character-to-speaker table**: it would tie each mascot to one identifiable volunteer and raise the likeness risk it is meant to lower. Keep the mapping internal for provenance. Settle D8. | Counsel + Eng | Medium |
| G13 | Built bundle has no licence notices (R: no `@license`/`Copyright (c)` in `dist/assets`); `a11y/fonts/OFL.txt` not shipped beside the fonts | MIT, ISC and OFL notices must travel with copies of React, PixiJS, Howler, idb, zod, Workbox, Capacitor and Atkinson | Generate `THIRD-PARTY-NOTICES.txt` at build (for example `rollup-plugin-license`) into `dist` and the native apps. Add an "Open-source licences" screen in the grown-ups' area. Copy `OFL.txt` next to the fonts. | Eng | Low–Medium |
| G14 | Only the name can be removed (`removeName` in `shell/App.tsx`) | No "erase everything." The privacy policy needs a deletion answer, and classroom iPads are shared between children. | Grown-ups' area: "Erase everything on this device" (gated, two steps, offers an export first). | Eng | Medium |
| G15 | Fixed `DB_VERSION` in `persistence/db.ts`; `await openWonderlingsDB()` in the boot effect of `shell/App.tsx` with no catch; no `blocked`/`blocking` handlers | IndexedDB refuses to open at a lower version (VersionError). A web rollback across a schema bump means the app never opens for upgraded children. An old open tab also blocks a new version's upgrade. | Catch VersionError and show a calm grown-up message ("Wonderlings needs its latest update"); keep the data. Add a `blocking` handler that closes the connection at once and defers the reload to the next natural break (back on the map), never mid-activity (*engineering* P2). Adopt the migration rule in §7.4. Add a test that build N−1 meets DB N. | Eng | High |
| G16 | `e2e/privacy.spec.ts`; `playwright.config.ts` | The spec already runs on all three Playwright projects (desktop-chromium, ipad-landscape, phone-landscape), but **every project is Chromium** and CI installs only Chromium, so Safari's MP3 narration path (`/audio/narration.mp3`) and WebKit's storage and media behaviour are never exercised. The spec skips the name screen, recorder, export, reef, free play and world lands, does not assert that the page never navigates off-origin (CSP cannot stop navigation), and does not test the native shells. | **Add a WebKit project** and a path that actually plays narration. Add `framenavigated` and `popup` assertions and a DOM scan that fails on any `a[href^="http"]` outside grown-up views. Native evidence per release: iOS App Privacy Report showing 0 domains, and an Android capture with nothing outbound **after** G26. | Eng | Medium |
| G17 | `package.json` 0.1.0; `android/app/build.gradle:10-11` versionCode 1 / "1.0"; iOS 1.0 (build 1); no CHANGELOG; no release workflow | Three version numbers drift apart. Support cannot tell which build a parent has. | §7.1 single version source. Show the version in the grown-ups' area. | Eng | Medium |
| G18 | Family APK on Google Drive, signed with the upload key (R: `family-test.md`) | Global developer verification in 2027 (S). If Play App Signing generates a new app key, family installs cannot update from Play: a different signature means uninstalling, which erases progress. | D10: enroll Play App Signing with the **existing key as the app signing key**, and create a fresh upload key (U: verify in Play Console before the first upload). Move testers to Play internal testing and TestFlight. | Eng + Tyler | Medium |
| G19 | Copyright "Tyler Lundeen" (`LICENSE`); app id `com.lundeenlabs`; signer CN=Lundeen Labs | The legal seller, DSA trader and COPPA operator must be one entity, and the store and policy pages name it publicly. The code, art, curriculum and voices are owned by Tyler personally today, while D2 makes the LLC the seller. | D2, plus a **written assignment** of the code, art, curriculum, voices and marks from Tyler to the entity that sells the app (and a second assignment if a nonprofit later takes over, *sustainability* SD1). Counsel also notes which parts carry human authorship (*sustainability* SG16). | Tyler + Counsel | High |
| G20 | Godot builds (`godot/builds/`) | The web export has no screen reader (R: CLAUDE.md); the Windows exe is unsigned | Keep them internal. If ever shipped, sign the exe and never offer it to schools. | Tyler | Low |
| G21 | PWA manifest (`vite.config.ts`) | No `id` (install identity), no `categories` | Add `id: "/"` and `categories: ["education","kids"]`. | Eng | Low |
| G22 | `exportSnapshot` in `persistence/transfer.ts` (`includeName ?? true`); `handleExport` passes no options | Every backup file carries the child's name and the full `attempts` log, with no choice shown. A file shared through G5's share sheet carries that PII wherever the parent sends it. Comments elsewhere call the backup "anonymous" (*evidence* EG3). | A clearly labelled **"Include my child's name"** choice on the export screen, a forced choice with nothing preselected (D15). The share step says what is inside. Policy §3 and §7 describe it. | Eng + Content | High |
| G23 | `registerType: "autoUpdate"` in `vite.config.ts`; `registerSW({ immediate: true })` in `src/main.tsx`; `docs/deployment/family-test.md` says "the next open runs it" | **Every web deploy reloads the page in the middle of a child's activity.** In autoUpdate mode vite-plugin-pwa forces `skipWaiting` and `clientsClaim` and reloads on activation (R: built `sw.js`; S: plugin guide warns users "can lose data"). Because §7.1 ships web first, every release interrupts whoever is playing. The family-test doc describes the opposite. | Switch to `registerType: "prompt"` and handle `onNeedRefresh` (the documented callback name; an earlier draft said `onNeedReload`): apply `updateSW(true)` only on the map, between activities, or at the next cold start, never during an activity, and never with a child-facing prompt. Add an e2e that serves build N+1 during an activity and asserts no reload. Correct `family-test.md`. Pairs with G15's `blocking` handler. | Eng | High |
| G24 | `SPRITE_BASENAME = "audio/narration"` in `audio/sprite.ts`; `scripts/narration/workbox.ts` caches the sprite `CacheFirst` (`narration-sprite`, `maxEntries: 1`) while `audio/narration.json` is precached and changes each deploy | The offset manifest and the audio are not tied together. After any re-render (the reef batch and the cartoon-voice re-render are both pending), returning web users keep the **old** audio and play it at the **new** offsets, so children hear the wrong lines. | Give each sprite or pack a **content-hashed filename** named in the manifest (or a hash in the manifest that `sprite.ts` checks before playing, falling back to the device voice on a mismatch). Add a release gate: manifest hash equals the shipped audio's hash. Count the re-download cost in §2.9. This pulls per-land packs (*voicepacks* spec) forward to **before launch**. | Eng | High |
| G25 | No `navigator.storage.persist()` call anywhere; `parent/ParentArea.tsx` notes iOS Safari eviction after about 7 days idle; policy §5 item 3 says data lasts "until you erase it" | The web build's saved progress can be evicted by the browser. On Safari, script-written storage is deleted after 7 days of Safari use without a visit; Home Screen web apps keep their own day counter (S: WebKit blog, via *engineering*). Request persistent storage by the voicepacks spec's rule: asked once at the first launch with sound on in Chromium and WebKit, which decide silently; in Firefox, which shows a permission prompt, only from the grown-ups' area, so no prompt ever appears in front of a child (`docs/plans/specs/voicepacks.md` §5.1). In a Safari tab on iOS, prompt grown-ups to Add to Home Screen. Remind grown-ups to export. Correct policy §5 item 3 to name browser eviction. One trigger across all docs (*engineering* D7, *evidence* EG7, *voicepacks* §5.1). | Eng | Medium |
| G26 | `AndroidManifest.xml` has no `android.webkit.WebView.MetricsOptOut` and no `android.webkit.WebView.EnableSafeBrowsing` meta-data; INTERNET is declared | Android System WebView sends its own usage metrics and Safe Browsing lookups to Google by default (U: developer.android.com not fetched). The release gate "Android capture with nothing outbound" and the policy sentence "the apps make no internet connections" may then fail or be untrue. The device voice (`speakWithName`) also relies on the TTS engine's own `localService` claim. | Add `MetricsOptOut = true`. Decide on Safe Browsing for a bundle-only origin (off is defensible; Counsel and Eng together). Capture the egress result before writing "no internet connections". On a test device with network voices installed, verify the system TTS engine never goes to the network for the child's name. | Eng | Medium |
| G27 | `android:allowBackup="true"` with no `fullBackupContent` or `dataExtractionRules`; `attempts` is append-only with no retention (R: `persistence/db.ts`) | Auto Backup has a per-app quota (about 25 MB, U) and stops silently above it, so D6's "progress survives a new phone" fails for long-time players, and the whole `app_webview` directory is in scope. | Backup rules that include only the WebView IndexedDB and Local Storage directories. An on-device retention or compaction rule for raw attempts, decided once across docs (*engineering* P5, *evidence* D7). | Eng | Low |

---

## 4. Recommendations ranked by impact on "blow up and last for years"

| Rank | Recommendation | Why it matters for longevity | Owner | Effort | When |
|---|---|---|---|---|---|
| R1 | **Clear the name** (G1, D1) | A forced rename after ratings and press is the one mistake that cannot be undone cheaply | Tyler + Counsel | ~$1–3k attorney search (U) | Now, before anything public |
| R2 | **Entity and accounts:** LLC, D-U-N-S, Apple and Google **organization** accounts, a support mailbox on the custom domain, and a business address for the DSA trader listing (D2) | Parents see "Lundeen Labs" as the seller, the account outlives one person's login, and no home address is published | Tyler | 2–5 weeks (D-U-N-S, verification queues) | Now |
| R3 | **Trust pack:** privacy policy with children's section, IP notice and retention; a bundled copy behind the gate; support page; accessibility statement; child-friendly summary (G6, G8, §5) | Required to list; also the text journalists, teachers and Common Sense will quote | Tyler + Counsel + Content | 1 week plus one counsel review | Before submission |
| R4 | **Fix the native blockers:** G2, G3, G5, G10, G11, G22, G26 | Store rejection or a broken button on the reviewer's first tap is the most likely launch failure | Eng | 3–5 days | Before submission |
| R4b | **Fix the web release hazards:** G23 (no mid-activity reload), G24 (hashed narration), G15 (VersionError + `blocking`), G25 (persistent storage) | Web ships first on every release (§7.1), so these hit real children first | Eng | 3–4 days | Before any public web push |
| R5 | **Launch in Kids Category (6–8) and Families (5 & under, 6–8)** with honest labels and Accessibility Nutrition Labels; seed first downloads (family, schools) so Teacher Approved can review | The Kids tab and the Teacher Approved badge are the largest free discovery channels for this audience | Tyler + Content | 1 week | Launch |
| R6 | **Make privacy provable** (G7, G16): hosting headers, wider privacy e2e, native egress evidence every release, a public "How we know" page that names the test | The moat is trust that anyone can check. Rivals can claim privacy; few can show the test. | Eng | 3–5 days | Launch, then every release |
| R7 | **Hosting that scales, on one origin:** custom domain; Blaze with budget alerts **plus** a billing-disable hook now (alerts are not caps); content-hashed per-land narration packs (G24); then move the whole site, or at least its large audio, behind **one hostname** on a flat-cost or free-egress host **before any press push** (§2.9, D7). The privacy e2e is the acceptance test of the move. | A viral week on Spark takes the site down, and a viral week on Blaze has no ceiling. Bandwidth cost grows with installs, visits and re-renders. | Eng + Tyler | 1 day now; 1–2 weeks for packs and the move | Now / before press |
| R8 | **Release engineering for years:** one version, staged rollouts, forward-compatible DB, rollback runbook, a yearly platform calendar (§7) | Years of updates without breaking a child's saved progress | Eng | 3–4 days | Before 1.0 |
| R9 | **Schools pack:** ACR (VPAT 2.5Rev INT), NDPA v2 ready to sign, a K-12 privacy one-pager, erase-all for shared devices (G14, §8) | Districts must meet ADA Title II by 2027-04-26; a ready ACR turns that deadline into demand | Eng + Tyler | 1–2 weeks (audit plus write-up) | Q1 2027 |
| R10 | **Own the voices and the notices:** commission the core cast with signed consent and work-for-hire terms; complete the CC BY credits; ship OSS notices (G12, G13, D8) | Long-lived characters need rights Lundeen Labs owns outright | Tyler + Counsel | $–$$ (actors) | Before a big marketing push |
| R11 | **Age-assurance posture:** a written "significant change" policy (a change in data practices, age rating, or any network feature); a stable age rating; a counsel opinion on TX/UT/LA/CA; if required, call the Declared Age Range and Play Age Signals APIs on the device only | Penalties of up to $10k per violation in Texas (S); laws keep spreading | Counsel + Eng | 1 day policy; 2–3 days plugin if needed | Q1 2027 (before CA 2027-01-01) |
| R12 | **Claims discipline:** no outcome claims until a study exists; describe the design, not the results | FTC §5 (Lumosity, *Your Baby Can Read*) | Content | none | Always |

---

## 5. Privacy policy: what it must contain

Publish at `/<domain>/privacy`, bundle the same text into the app behind the gate (Apple 5.1.1(i) requires it in-app; bundling avoids a link out), and date every version. Each section below names the rule that drives it.

### 5.0 The vetted privacy sentences (revision 2)

These are the **only** privacy sentences Wonderlings uses. The app (NameView, export screen, grown-ups' hub), this policy, the child summary, both store listings and the schools pack reuse them **word for word**. A release gate (§7.3 gate 7) greps shipped copy and the listing text files for the banned absolutes and fails on a match outside this list. Counsel reviews the list once; any new sentence is added here first.

| Id | Sentence | Where |
|---|---|---|
| P1 | "Wonderlings never receives anything about your child." | Everywhere; true for the apps and the website (the host's IP logs are about the device's connection and are described in P4) |
| P2 | "Your child's progress is kept in the app on this device, in your own device backups, and in any backup file you choose to export." | NameView, policy §2–3, listings, schools pack |
| P3 | "No accounts, no ads, no in-app purchases, no analytics." | Listings, policy §2 |
| P4 | "On the website, our host receives your device's internet address so it can deliver the app and keep it safe. It keeps these logs for a few months. We never use them to identify, contact or profile anyone." | Policy §4, schools pack (web statement) |
| P5 | "A backup file includes your child's name only if you choose to include it." | Export screen, policy §7 (after G22) |
| P6 | "Grown-ups can see how you're doing in the grown-up part." | Child summary, journal notice (spoken and shown) |
| P7 | "The App Store and Google Play apps do not connect to the internet." | Only after the G10 and G26 egress evidence exists |

**Banned absolutes** (fail the gate): "never leaves the device", "nothing ... ever leaves", "only on this device", "stays on this device", "saved on this device only", "anonymous" (for anything that can contain a name), "no network" (for the web build).

1. **Who we are** — legal entity name, postal address, email, (phone optional). *COPPA notice contact details; DSA; Apple 5.1.1(i).*
2. **The short version** — P3, P1 and P2: "No accounts, no ads, no in-app purchases, no analytics. Wonderlings never receives anything about your child. Your child's progress is kept in the app on this device, in your own device backups, and in any backup file you choose to export."
3. **What stays on the device** — progress and mastery estimates, the answer log the engine learns from, settings (calm, motion, sound), rewards, and optionally the child's first name and a two-second recording a grown-up makes. Where: inside the app's own storage (IndexedDB). How long: until you erase it, delete the app or clear the site's data, **or until the browser itself clears it: Safari deletes a website's saved data after 7 days of use without a visit unless Wonderlings is added to the Home Screen, and other browsers may clear it when the device is low on space.** Device backups (iCloud, Google) may contain a copy; we cannot read them. A backup file you export includes the name only if you choose (P5). *FTC FAQ on local-only data; G4; G25.*
4. **What we receive** — *App Store and Google Play apps:* nothing (P7, stated only once the G10 and G26 evidence exists, and with the Android WebView's own metrics turned off). *Website:* "Our host, Google Firebase Hosting, receives your device's IP address and basic request details so it can deliver the app and protect it from abuse. Google keeps these logs for a few months. We use them only to keep the site working and secure; we never use them to identify, contact or build a profile of anyone, and we do not combine them with any other data." *COPPA 2025 internal-operations notice (S); GDPR Art. 13 transparency.*
5. **Third parties** — Google (website hosting, service provider, US, EU-US DPF); **the email provider that hosts the support mailbox** (D12; it receives parents' messages); **the domain registrar and DNS host, and any CDN in front of the site** (R2, G7, D7; a CDN sees every web request); Apple and Google as app stores, which process download and device data under their own policies; aggregate store statistics (downloads, crash rates) are reported to us by the stores without any code in Wonderlings. No SDKs. Name each provider once chosen, and update this list before any new provider goes live. *Apple 5.1.1(i) third-party clause.*
6. **Children's privacy** — COPPA, GDPR (Art. 8), UK Children's Code: what the law asks, and why Wonderlings needs no parental consent (nothing collected), plus the parental gate's purpose ("the gate keeps children out of grown-up settings; it is not consent").
7. **Your choices and deletion** — Remove the name (grown-ups' area), Erase everything (G14), export a backup, delete the app/clear site data. Because we hold nothing, there is nothing for us to delete on request; we will confirm that in writing if asked. *Apple 5.1.1(i) deletion/revocation; GDPR Arts. 15-17.*
8. **Security** — signed builds, two-factor on every developer and hosting account, a Content-Security-Policy that blocks connections to anyone else, an automated test that fails the release if anything leaves the device.
9. **Retention policy** — website request logs: kept by Google, a few months; CDN logs, if any: the shortest setting the provider offers; support emails: deleted 90 days after the conversation closes (D12); no child data retained by us. *COPPA 2025 retention-policy duty for the website operator (S): mandatory for the website unless Counsel advises otherwise (§2.3).*
10. **International** — host located in the US; Data Privacy Framework.
11. **Changes** — dated versions; a material change (any new data flow) is announced in the grown-ups' area before it takes effect and never applies retroactively; a new data flow would also be a "significant change" for age-assurance laws (R11).
12. **Contact** — the support address.

**Child-friendly summary** (shown on the name screen's info button and in the policy; UK Children's Code transparency): *"Wonderlings keeps your games on this tablet. We don't know who you are. Grown-ups can see how you're doing in the grown-up part."*

**Support page** — what Wonderlings is, device requirements, how to back up/restore/erase, "why the grown-up gate asks a math question", accessibility features, version number lookup, contact.

**Accessibility statement** — target WCAG 2.2 AA, known gaps (e.g. Free play seesaw stones on phones, CLAUDE.md), how to report a barrier, link to the ACR.

---

## 6. Store listing content and declarations

### 6.1 Apple App Store Connect

| Field | Proposed content |
|---|---|
| Name (≤30) | Wonderlings (subject to D1) |
| Subtitle (≤30) | Hands-on math for ages 5–8 (26 chars; "for kids" phrasing is fine only inside the Kids Category, 2.3.8) |
| Category | Education; **Kids Category, age band 6–8** (D3) |
| Promotional text (≤170) | "Build ten, jump the number line and balance the scale. No accounts, no ads, no timers. Wonderlings never receives anything about your child." (uses P1; the earlier "nothing your child does ever leaves the device" was untrue because of backups and exports, G4) |
| Description (draft) | What it teaches (K–2: counting to 120, add/subtract within 20, place value, equality), how (drag real manipulatives: ten-frames, number lines, base-ten blocks, balance; concrete → pictures → numbers), the cast and lands, what it never does (ads, purchases, accounts, timers, streaks, leaderboards, data collection), accessibility (VoiceOver, reduce motion, calm mode, dyslexia-friendly Atkinson font, colour plus icon), works offline, voices are computer-generated. No outcome claims (R12). |
| Keywords (≤100) | math,counting,addition,subtraction,kindergarten,first grade,second grade,number line,ten frame,place value (verify length at entry) |
| Support / Marketing / Privacy URLs | `/<domain>/support`, `/<domain>`, `/<domain>/privacy` |
| App Privacy | **Data Not Collected** (F definition) |
| Age rating | Answer every content and capability question "none" → 4+ (S) |
| Accessibility Nutrition Labels | Declare only after an audit against Apple's criteria (F): likely VoiceOver, Differentiate Without Color Alone, Sufficient Contrast, Reduced Motion; Captions only if every spoken line has synchronized text |
| Copyright | "2026 Lundeen Labs LLC" (D2) |
| Trader (EU DSA) | Entity, business address or PO box, phone, email (D2) |
| App Review notes | "No login. Works offline. The grown-up area is behind a parental gate: solve the multiplication shown. [If kept] The microphone is used only in the grown-ups' set-up to record how the child's name is said; the recording never leaves the device." |
| Screenshots | Landscape iPad and iPhone sets at the sizes App Store Connect currently requires (U: confirm at upload); show play, not menus; no text that implies outcomes |
| Build | `ITSAppUsesNonExemptEncryption = NO`; privacy manifest; usage strings (G2, G11) |

### 6.2 Google Play Console

| Field | Proposed content |
|---|---|
| App name (≤30) | Wonderlings (D1) |
| Short description (≤80) | Hands-on math for ages 5-8. No ads, no accounts, nothing collected. (67 chars) |
| Full description (≤4000) | Same substance as Apple's. |
| Category | **Games › Educational**, which matches the manifest's `android:appCategory="game"` (R). Tags: Education, Math. |
| Graphics | 512 px icon, 1024×500 feature graphic, phone **and 7-inch and 10-inch tablet** screenshots (tablet sets drive tablet visibility) |
| Contact | Public support email, website, privacy policy URL |
| Target audience | **5 & under and 6–8 only** (child-directed; Families) (D4) |
| Data safety | Collects: none. Shares: none. Optional statements to leave blank because they do not apply: encryption in transit, deletion request (no data held). |
| Ads | "No, my app does not contain ads" |
| Content rating | IARC questionnaire, all "no" (expected Everyone / PEGI 3 / USK 0) |
| Teacher Approved | Automatic once published and Families-compliant (S); seed real installs |
| App signing | D10 |

### 6.3 Claims we can and cannot make

- **Allowed (and true):** no ads, no in-app purchases, no accounts, no data collected, works offline, made for ages 5–8, voices are computer-generated, designed around concrete-pictorial-abstract practice.
- **Not allowed until true:** "COPPA certified" (needs a safe-harbor certification), "Teacher Approved" (until Google awards it), "proven to raise scores", "used by N schools" (until counted honestly), "no internet permission" (until G10 ships).

---

## 7. Release process

### 7.1 Versioning (one source)

- `package.json` `version` is the single source, `MAJOR.MINOR.PATCH`.
- Android `versionName` = semver, and `versionCode` = `MAJOR*10000 + MINOR*100 + PATCH`. This assumes MINOR and PATCH stay below 100; a build re-cut adds 1 to PATCH. iOS `CFBundleShortVersionString` = semver, and `CFBundleVersion` = the same integer as `versionCode`. A small script writes all three at release.
- The web build injects `__APP_VERSION__` and the short git SHA. The grown-ups' area and the support form show "1.4.2 (abc1234)".
- `CHANGELOG.md` gets one section per release in plain words, which also become the store "What's new" text. Each release gets a git tag `vX.Y.Z`.
- **Release train order:** web first (instant rollback), then Play staged rollout, then the App Store phased release, all with the same version number.

```mermaid
flowchart LR
  PR[Pull request] -->|CI: verify + e2e + privacy + a11y| PV[Firebase preview channel 7 d]
  PV --> MAIN[main]
  MAIN --> BETA[beta channel / beta site: families + teachers, >= 3 days]
  BETA -->|clone exact bytes| LIVE[web live]
  MAIN --> AAB[Android AAB] --> INT[Play internal] --> CLOSED[Play closed] --> PROD[Play production staged 5-20-50-100%]
  MAIN --> IPA[iOS archive] --> TFI[TestFlight internal] --> TFE[TestFlight external] --> REVIEW[App Review] --> PHASED[Phased release 7 days]
```

### 7.2 Per platform

| | Web (Firebase Hosting) | Google Play | App Store |
|---|---|---|---|
| Pre-release | One Firebase preview channel per PR. A long-lived `beta` channel or beta site for opted-in families and teachers, at least 3 days. | Internal testing (fast, up to 100 testers), then closed testing (with a personal account this is the 12 testers / 14 days gate, S) | TestFlight internal (team), then external (needs beta review) |
| Go-live | Promote **the same bytes** that were tested, not a rebuild. Firebase can clone a version between channels (S: docs on cloning; check the CLI syntax before scripting). | Production **staged rollout**: 5%, then 20%, then 50%, then 100% over about 7 days. Watch Android vitals (crash and ANR rates are collected by the OS and Play, not by the app). Use managed publishing to control the go-live moment. | Submit, then **manual release** with **phased release** on (1, 2, 5, 10, 20, 50, 100% over 7 days, S) |
| Pause | No percentage rollout on Hosting. The beta channel is the stage. | **Halt rollout** (S) | Pause the phase for up to 30 days in total (S). Manual downloads still get the new build. |
| Rollback | Console, Release history, **Roll back** (S). `index.html`, JS and `sw.js` are `no-cache` (R: `firebase.json`), so devices get the older build on next launch. **Never roll back across a DB version** (§7.4). | **No downgrade.** Rebuild the last good tag with a higher `versionCode` and roll it out at 100% (U: standard behaviour). | **No downgrade.** Submit the fix and request **expedited review**. As a last resort, remove from sale. |
| Must never | Ship a service worker that cannot be replaced: keep a ready no-op "kill-switch" `sw.js` | Lower `targetSdk` below the yearly floor (API 36 now) | Download executable code after review (no over-the-air web-bundle pushes in a Kids app) |

### 7.3 Release gates (every platform)

1. `npm run verify` and `npm run e2e` pass, including the privacy spec on every project.
2. Native egress evidence for both shells: an iOS App Privacy Report showing 0 domains and an Android capture with nothing outbound. Attach both to the release.
3. Merged-manifest permission diff is empty, or every change has been reviewed (G10).
4. Store labels still true: Data Not Collected / No data. Age rating unchanged; if it changed, the release counts as a "significant change" (R11).
5. Accessibility smoke test with VoiceOver and TalkBack on one activity, then the gate, then export.
6. CHANGELOG and store "What's new" written. Version number visible in the app.
7. **Copy gate:** every privacy sentence in shipped copy and in the listing text files is one of §5.0; the banned absolutes appear nowhere (G4).
8. **Narration gate:** the hash named in the narration manifest equals the shipped audio's hash for every pack (G24).
9. **Update gate (web):** the "deploy N+1 during an activity" e2e passes: no reload until the map or a cold start (G23).
10. **Native export gate:** export and re-import work on a real Android and a real iOS device (G5).
11. **WebKit gate:** the privacy spec and one narration-playing path pass on the WebKit project (G16).
12. **Significant-change check:** any new data flow, permission, network feature or age-rating change goes through the R11 "significant change" policy before release.

### 7.4 Saved progress must survive every update and rollback

- **Only add, never remove:** a new DB version may add stores and indexes but never rename or drop what the previous release reads. Removal ships at least two releases later ("expand, migrate, contract").
- **One bump per release:** a DB version bump ships alone, after a release whose code already tolerates the next version.
- **Tolerate a newer DB:** catch `VersionError` at boot. Show "Wonderlings needs its latest update" to grown-ups and never wipe data (G15).
- **Backups stay readable for years:** every snapshot version stays importable forever. Today v1–v3 all import (R: `persistence/transfer.ts`); keep that property tested.
- **Updates never interrupt a child:** confirmed in revision 2, not U. With `registerType: "autoUpdate"` the plugin forces `skipWaiting` and `clientsClaim` and reloads the page when the new worker activates (R: `src/main.tsx`, built `sw.js`; S: vite-plugin-pwa auto-update guide). Switch to `prompt` mode and apply the update only at a natural stop (G23).
- **Narration and its offsets travel together:** a re-render ships under a new hashed name; a returning device never plays new offsets against old audio (G24).
- **The browser may evict web data:** request persistent storage by the voicepacks rule (silently at first launch in Chromium and WebKit; Firefox only from the grown-ups' area) and steer iOS families to the Home Screen (G25).

### 7.5 Incident runbook (summary)

- **Privacy incident** (anything that could send data off a device): stop-ship. Halt the Play rollout, pause the iOS phase, roll back the web build. Write a plain-language notice in the grown-ups' area and on the website within 72 hours. Tell Counsel the same day.
- **Crash or broken release:** web rollback (minutes), Play halt plus a forward-fix, iOS pause plus an expedited fix.
- **Lost progress reports:** walk the parent through the export they made earlier. This is why G5 matters.

### 7.6 Yearly calendar

| When | Task |
|---|---|
| Each Aug 31 | Google Play target-API floor (API 36 since 2026-08-31; expect API 37 in 2027, U) |
| Each spring | Apple's minimum Xcode/SDK for uploads (U: check App Store Connect news) |
| Yearly | Apple Developer Program renewal; Capacitor major upgrade; privacy policy review; ACR refresh; check the trader details are still current; renew the domain |
| On any content or feature change | Age-rating questionnaire, Accessibility Nutrition Labels, Data safety and App Privacy re-checked |
| Watch list (§10) | Regulatory dates |

---

## 8. Schools pack

1. **Accessibility Conformance Report**, VPAT 2.5Rev INT edition (WCAG 2.2 AA, Section 508, EN 301 549). Base it on the axe suite plus a manual VoiceOver and TalkBack audit. Publish it with a date and refresh it yearly. Be honest about known gaps (Free play on phones).
2. **K-12 privacy one-pager, one statement per platform** (revision 2: "no network" was false for the web build):
   - **iPad and Android apps:** "Wonderlings receives no student data: no accounts, no rostering, and the apps do not connect to the internet (P7, once G26 evidence exists). Progress is kept in the app on the school's device."
   - **Web build:** "Wonderlings receives no student data. Our web host receives each device's internet address to deliver the app and keep it safe, and keeps those logs for a few months (P4)."
   - Both: "FERPA's school-official exception is not needed because nothing is disclosed to us."
3. **SDPC NDPA v2**, pre-signed, with an exhibit stating no student data is processed and naming the web host as the only party that sees a request. Add a short note for New York (Ed Law 2-d Parents' Bill of Rights) once Counsel confirms the wording (U).
4. **Shared-device mode:** erase-all (G14) and a teacher note on wiping between students. **Several child profiles on one device is now an explicit decision before school outreach (D16)**, not "later": without it, a class of 25 sharing 6 iPads shares 6 learner models.
4a. **Managed Chromebooks**, a main K-2 platform: managed and shared Chromebooks often wipe local data at sign-out (U: depends on the district's ephemeral-mode policy), so web progress lives nowhere, and the PWA may not survive a session. Write a Chromebook section: compare the Play app on ChromeOS with the PWA, state the wipe-on-sign-out behaviour plainly, and ask the district how devices are managed before promising saved progress. Shared iPad (Apple School Manager) gives each student a separate storage area, which may make in-app profiles unnecessary there (*evidence* §5.3).
5. **Common Sense Privacy Evaluation:** request one. The no-data design should score at the top, and districts read it through Privacy Direct (S).
6. **No-account install for schools:** Apple School Manager and Google Workspace for Education / Managed Play distribution work with free apps and need nothing from Wonderlings beyond a store listing (U: confirm each program's steps).

---

## 9. Decisions for Tyler (each with a recommended default)

| ID | Decision | Options | **Recommended default** | Why |
|---|---|---|---|---|
| D1 | Product name | Keep "Mathlings" after clearance / rename now | **Pause new public promotion of the name now. Commission a US and international clearance search this month (TSDR, common law, EUIPO, UKIPO, WIPO). Keep the name only if it clears, then file in the LLC's name and internationally; pick a fallback name in parallel.** | §2.10, G1. A rename costs least before launch, and filing before clearing wastes fees against an earlier intent-to-use filing. |
| D2 | Legal entity and accounts | Individual accounts / LLC with organization accounts | **Lundeen Labs LLC, D-U-N-S, organization accounts on both stores, a business address for trader listings** | Trust, continuity, privacy; likely skips the 12-tester rule (S) |
| D3 | Apple category and band | Kids 5-and-under / Kids 6–8 / Education only | **Kids Category, 6–8** | Most K-2 children are 6–8; the category permits "for kids" wording and gets kids' search placement; Wonderlings already meets its rules |
| D4 | Google target audience | Children only / children plus adults | **5 & under and 6–8 only (Families)** | Strictest posture with no SDKs to worry about; the parent area is gated, not a separate audience |
| D5 | Name recorder in store builds | Ship on iOS and Android / hide in native v1 / remove | **Hide the recorder in native v1 (typed name only, device voice says it); keep it on the web; re-enable later behind the gate with usage strings** | Leaves the microphone permission out of the first Kids review and the crash risk out of v1, at no privacy cost |
| D6 | Android Auto Backup | Keep on and reword / turn off | **Keep on; reword the copy (G4, §5.0); add backup rules scoped to the WebView storage and a retention rule for raw attempts so the backup stays under the quota (G27)** | Progress survives a new phone for long-time players too; data stays in the family's own Google account |
| D7 | Web host | (a) Firebase Blaze with alerts only / (b) Blaze with alerts plus an automatic billing-disable hook / (c) one hostname on a flat-cost or free-egress host (for example Cloudflare in front of the whole site, R2 served through a Worker route on the app's hostname) | **(b) now, with alerts at $50 and $200 and a disable hook at a threshold Tyler names (the site goes dark rather than overspending); (c) before any press push, not "at 1 TB a month"; never a second hostname for audio** | Budget alerts only notify (S: Firebase); a public 124 MB file can be loop-downloaded; a second origin would break `connect-src 'self'`, the privacy e2e and policy §5 |
| D8 | Character voices long-term | Keep LibriTTS-R clones / commission actors for finished lines / **pay actors for consented, signed licences to use their voices as cloning references** / mix | **Pay native voice actors for signed, consented licences to use their voices as cloning references (with work-for-hire or licence terms that cover characters, merchandise and future lines), so `render.py` keeps rendering new lines cheaply. Apply it to every land's cast, not the Jungle alone, before a major marketing push or any character licensing; keep the dataset credits for any clone not yet replaced.** | Lundeen Labs owns the voices of its mascots; likeness risk closed; per-land parity (Tyler, 2026-11-02: "the same amount of detail that Wonderlings jungle has") holds |
| D9 | Paid COPPA safe-harbor seal | kidSAFE+ / PRIVO / iKeepSafe / ESRB Privacy Certified / CARU / none | **None for now; pursue a Common Sense Privacy evaluation and publish the tests. If a seal is ever wanted (a school or partner asks), compare all FTC-approved programmes, not only kidSAFE+.** | Nothing collected; evidence beats a badge. Revisit if any network feature ships. |
| D10 | Play App Signing key | Google-generated key / existing key | **Use the existing release key as the app signing key; create a new upload key** (verify in Play Console first, U) | Family testers' sideloaded installs can then update from Play without losing progress |
| D11 | Analytics | None / self-hosted cookieless / store-provided | **None in the app; use store-provided aggregate statistics only** | Keeps "Data Not Collected" true forever; Kids Category "once in, always in" |
| D12 | Support channel | Email / form / none | **One support email on the custom domain; delete threads 90 days after close; never ask for a child's name** | Parents will write anyway; a written retention rule matches COPPA's structure |
| D13 | Cloud sync (PR #2) | Never / later via operator servers / later via parent's own cloud file | **Never through Lundeen Labs servers. If wanted, a parent-chosen file in iCloud Drive or Google Drive through the OS document picker (still just the export file).** | Keeps Lundeen Labs out of operator status for child data |
| D14 | Parental gate design | Keep a×b (3..9) / harden to a two-digit product / **keep a×b plus an accessible non-arithmetic alternative** | **Keep a×b (3..9), add an accessible alternative described in words (a two-hand press-and-hold), localize the gate, add a spoken "ask a grown-up"** (revised in revision 2) | A harder arithmetic gate shuts out grown-ups with dyscalculia or who read another language; multiplication facts are grade 3, above the K-2 audience. Payment or donation entries would need more (*sustainability* SG10). |
| D15 | The child's name in backup files | In by default (today) / out by default / forced choice | **Forced choice with nothing preselected ("Include my child's name?"), recording still opt-in** | High-privacy default without surprising a parent who wants a full restore (G22) |
| D16 | Several child profiles on one device | Later / before school outreach / never (rely on Shared iPad and managed logins) | **Decide before any school outreach: build simple per-child profiles (animal-face picker, no names required) for shared tablets, after checking how target schools manage devices** | Without it, a classroom shares one learner model per device; Shared iPad may cover some schools (§8 item 4a) |
| D17 | Other distribution channels | Stores only / add Amazon Appstore (Fire Kids tablets) / Microsoft Store (the PWA) / allow the iPad app on Apple silicon Macs | **Stores first; add the Amazon Appstore for Fire Kids tablets in the first year (no Play Asset Delivery there, see *voicepacks* R12); list the PWA in the Microsoft Store later; untick "available on Mac" until it has been tested** (U: confirm Apple's default) | Fire Kids tablets are a large K-2 platform; untested Mac availability risks bad reviews |

---

## 10. Watch list (dates)

| Date | Event | Source |
|---|---|---|
| 2026-04-22 (passed) | Amended COPPA Rule compliance date | S: Federal Register 2025-05904 |
| 2026-06-04 (in force) | Texas SB 2420 applies to new Apple Accounts | F: Apple 2026-06-03 |
| 2026-05-06 / 2026-07-01 | Utah / Louisiana age categories via Declared Age Range (one source says moved to 2027) | F: Apple 2026-02-24; S |
| 2026-08-31 (passed) | Play: new apps and updates target API 36 | S |
| 2026-12-10 | Australia Children's Online Privacy Code registered | S: OAIC |
| 2027-01-01 | California AB 1043 age-signal law operative | S |
| 2027 | Android developer verification goes global | S: Android Developers blog |
| 2027-04-26 | ADA Title II WCAG 2.1 AA compliance for public entities ≥50k (smaller: 2028, S) | S: Federal Register 2026-07663 |
| No date yet | Apple Accessibility Nutrition Labels become mandatory | F |
| Open | California AADC litigation remand; Texas SB 2420 merits; EN 301 549 v4.1.1 adoption | S |

---

## 11. Sources

**Apple (fetched this session unless marked)**
- App Review Guidelines (1.3, 2.3.8, 4.2, 5.1.1(i), 5.1.4): https://developer.apple.com/app-store/review/guidelines/
- Kids apps and parental gates: https://developer.apple.com/app-store/kids-apps/
- App privacy details: https://developer.apple.com/app-store/app-privacy-details/
- Age requirements for Brazil, Australia, Singapore, Utah, Louisiana (2026-02-24): https://developer.apple.com/news/?id=f5zj08ey
- Next steps for apps distributed in Texas (2025-11-04): https://developer.apple.com/news/?id=2ezb6jhj
- Update on Texas requirements (2025-12-23): https://developer.apple.com/news/?id=8jzbigf4
- Update for apps distributed in Texas (2026-06-03): https://developer.apple.com/news/?id=sg176nne
- Age assurance Q&A: https://developer.apple.com/support/age-assurance
- Accessibility Nutrition Labels overview: https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels
- (S) Updated age ratings: https://developer.apple.com/news/?id=ks775ehf ; https://9to5mac.com/2025/07/24/apple-notifies-developers-of-new-app-store-age-rating-system/
- (S) Phased release: https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases
- (S) DSA trader requirements: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements
- (S) Privacy manifest files: https://developer.apple.com/documentation/bundleresources/privacy-manifest-files

**Google (search summaries; support.google.com not reachable from this session)**
- Families policy: https://support.google.com/googleplay/android-developer/answer/9893335 ; preview: https://support.google.com/googleplay/android-developer/answer/17122218
- Data safety: https://support.google.com/googleplay/android-developer/answer/10787469
- Teacher Approved: https://play.google.com/console/about/programs/teacherapproved/ ; https://support.google.com/googleplay/android-developer/answer/10075896
- Testing requirement for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Target API: https://developer.android.com/google/play/requirements/target-sdk ; https://support.google.com/googleplay/android-developer/answer/11926878
- Developer verification: https://developer.android.com/blog/posts/android-developer-verification-building-a-safer-ecosystem-together
- Staged rollouts: https://support.google.com/googleplay/android-developer/answer/6346149
- Play Age Signals: https://developer.android.com/google/play/age-signals/overview ; https://support.google.com/googleplay/android-developer/answer/16569691
- Auto Backup: https://developer.android.com/identity/data/autobackup
- Firebase privacy: https://firebase.google.com/support/privacy ; pricing: https://firebase.google.com/pricing ; Hosting usage: https://firebase.google.com/docs/hosting/usage-quotas-pricing ; releases and rollback: https://firebase.google.com/docs/hosting/manage-hosting-resources

**FTC and US law (search summaries)**
- Amended COPPA Rule, 90 FR 16918 (2025-04-22): https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm
- 16 CFR 312.2 (LII): https://www.law.cornell.edu/cfr/text/16/312.2
- FTC COPPA FAQ (local-only data), mirrored: https://ago.vermont.gov/wp-content/uploads/2018/02/FTC-Complying-with-COPPA_-Frequently-Asked-Questions.pdf
- Law-firm analyses: Hunton https://www.hunton.com/privacy-and-cybersecurity-law-blog/ftc-publishes-final-coppa-rule-amendments ; Latham https://www.lw.com/en/insights/2025/05/ftc-publishes-updates-to-coppa-rule ; White & Case https://www.whitecase.com/insight-alert/unpacking-ftcs-coppa-amendments-what-you-need-know ; Davis Polk https://www.davispolk.com/index%2Ephp/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect ; Foley Hoag (Apitor) https://foleyhoag.com/news-and-insights/blogs/security-privacy-and-the-law/2025/september/ftc-to-app-developers-your-vendors-coppa-missteps-are-your-own/
- Lumosity: https://ftc.gov/news-events/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges ; Your Baby Can Read: https://www.ftc.gov/news-events/news/press-releases/2012/08/ads-touting-your-baby-can-read-were-deceptive-ftc-complaint-alleges
- kidSAFE safe harbor: https://kidsafe.com/ftc-approved-coppa-safe-harbor
- California AADC, Ninth Circuit 2026-03-12: https://cdn.ca9.uscourts.gov/datastore/opinions/2026/03/12/25-2366.pdf ; https://www.cooley.com/news/insight/2026/2026-03-30-netchoice-v-bonta-ninth-circuit-narrows-injunction-against-californias-ageappropriate-design-code-act
- Texas SB 2420: https://ccianet.org/litigation/ccia-v-paxton-w-d-tex/ ; https://www.ca5.uscourts.gov/opinions/pub/25/25-51073-CV0.pdf
- California AB 1043: https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/faq-digital-age-assurance-act-california-youth-safety-on-the-internet
- ELVIS Act: https://wsgr.com/en/insights/the-elvis-act-setting-the-stage-for-policing-unauthorized-use-of-ai-generated-sound-and-likeness.html
- ADA Title II extension: https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web

**EU, UK, Australia (search summaries)**
- ICO Age Appropriate Design Code: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-code/
- EDPB Guidelines 2/2023 (v2.0): https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf
- OAIC Children's Online Privacy Code: https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code

**Accessibility, schools, hosting alternatives, voices, name (search summaries)**
- VPAT 2.5Rev usage: https://www.levelaccess.com/blog/vpats-and-acrs-what-you-need-to-know/
- SDPC NDPA v2: https://privacy.a4l.org/ ; https://files.a4l.org/privacy/NDPA/NDPAv2_Usage_Guide_and_Development_Process.pdf
- Common Sense Privacy: https://www.commonsense.org/education/privacy-direct
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits
- LibriTTS-R (CC BY 4.0): https://openslr.org/141/ ; https://arxiv.org/abs/2305.18802
- Chatterbox (MIT, PerTh watermark): https://pypi.org/project/chatterbox-tts/ ; https://resemble.ai/chatterbox
- MATHLINGS trademark listing (third-party, unverified): https://markinton.com/trademark/mathlings-99754700

**Repository files audited:** `capacitor.config.ts`, `android/app/src/main/AndroidManifest.xml`, `android/app/build.gradle`, `android/variables.gradle`, `android/app/src/main/res/xml/file_paths.xml`, `ios/App/App/Info.plist`, `ios/App/App.xcodeproj/project.pbxproj`, `firebase.json`, `.firebaserc`, `vite.config.ts`, `index.html`, `e2e/privacy.spec.ts`, `parent/gate.ts`, `parent/ParentalGate.tsx`, `parent/ParentArea.tsx`, `parent/README.md`, `profile/profile.ts`, `profile/NameView.tsx`, `profile/NameRecorder.tsx`, `persistence/db.ts`, `persistence/transfer.ts`, `shell/App.tsx`, `audio/narration.ts`, `scripts/narration/voice-credits.json`, `scripts/narration/PIPELINE.md`, `docs/architecture/adr-mobile-companion.md`, `docs/product/mobile-companion.md`, `docs/deployment/family-test.md`, `docs/deployment-checklist.md`, `docs/design/story-bible.md`, `.github/workflows/ci.yml`, `lighthouserc.json`, `LICENSE`, built `dist/`.

**Added in revision 2 (search summaries, 2026-11-29):**
- Firebase budget alerts ("do not cap your usage or charges"): https://firebase.google.com/docs/projects/billing/budget-alerts ; spend caps (AI Logic, App Hosting, Functions, Extensions only): https://firebase.google.com/docs/projects/billing/spend-caps ; disabling billing from a budget notification: https://cloud.google.com/billing/docs/how-to/disable-billing-with-notifications
- vite-plugin-pwa auto-update (forces skipWaiting and clientsClaim; users "can lose data"; prompt mode uses `onNeedRefresh`): https://vite-pwa-org.netlify.app/guide/auto-update
- WebKit getUserMedia failures in WKWebView (NotAllowedError rather than termination): https://bugs.webkit.org/show_bug.cgi?id=223806 ; https://developer.apple.com/forums/thread/734363
- MATHLINGS listing re-checked (still third-party only): https://markinton.com/trademark/mathlings-99754700

---

## 12. Revision 2: response to the critique

Every high and medium issue is resolved in the body above. Low issues are resolved too, except where noted.

| Sev. | Critique issue | What changed (section) | Agree? |
|---|---|---|---|
| High | Proposed listing and policy copy repeats the untrue absolute that G4 flags | New §5.0 vetted sentences P1–P7 and banned absolutes; §5 item 2 and §6.1 promotional text rewritten from them; §7.3 gate 7 greps the copy | Agree |
| High | §3.1 said name export is opt-in; it is in by default | §3.1 corrected; new gap G22; decision D15 (forced choice); policy §3 and §7 use P5; Summary 5 | Agree |
| High | Unversioned, CacheFirst narration sprite plays old audio at new offsets after a re-render | New gap G24; §7.3 gate 8; §7.4 bullet; §2.9 re-render term; per-land packs pulled before launch (R4b) | Agree |
| High | Budget alerts called a cost ceiling; denial of wallet missed | Summary 6, §2.9 "Denial of wallet", G7, R7 and D7 rewritten; Firebase pages re-checked by search (alerts do not cap; Hosting takes no spend cap) | Agree; now (S) rather than (U) |
| High | Every web deploy reloads mid-activity; family-test.md says the opposite | New gap G23 (High); §7.3 gate 9; §7.4 confirmed; R4b. The callback is `onNeedRefresh`, not `onNeedReload` as the critique wrote (S: plugin docs) | Agree, with the name correction |
| Medium | COPPA retention and security duties called voluntary | §2.3 and policy §9: mandatory for the website operator unless Counsel says otherwise | Agree |
| Medium | G2 overstated as a certain crash | Summary 3 and G2 reworded to "Record fails on every tap; possibly a crash; verify on a device"; D5 kept | Agree |
| Medium | G5 understated: iOS cancels blob: navigations too | Summary 3 and G5: both platforms; device test is §7.3 gate 10; ship before D10 reinstalls | Agree |
| Medium | Moving audio to Cloudflare would break `connect-src 'self'` | §2.9 "Same origin" bullet; D7 option (c) requires one hostname; R7 makes the privacy e2e the acceptance test | Agree |
| Medium | Safari storage eviction not covered | New gap G25; policy §3 "how long" names eviction; §7.4 bullet | Agree |
| Medium | GDPR/UK reasoning understated; DPIA omitted the learner model | §2.4 reframed as an open controllership question; DPIA scoped to on-device profiling, name, recording, export and backups; journal notice flagged | Agree |
| Medium | Voice-licence fact wrong; publishing the speaker table raises likeness risk; D8 conflicts with per-land parity | §2.5 corrected (public-domain LibriVox; CC BY is the compilers' licence); G12 credits the dataset chain and keeps the mapping internal; D8 now pays actors for consented cloning-reference licences for every land | Agree |
| Medium | Schools pack says "no network"; ignores managed Chromebooks | §8 item 2 split per platform; new item 4a on Chromebooks and Shared iPad; D16 makes profiles a decision before outreach | Agree |
| Medium | Name plan US-only and in the wrong order | G1 and D1: pause promotion, clear (US + EUIPO, UKIPO, WIPO), then file in the LLC's name internationally; Summary 2 | Agree. Filing was re-checked by search: still only the third-party listing |
| Medium | Android WebView's own Google traffic unaddressed | New gap G26 (MetricsOptOut, Safe Browsing decision, TTS check); P7 and policy §4 wait for the evidence | Agree |
| Low | Auto Backup quota vs an unbounded attempts log | New gap G27; D6 updated | Agree |
| Low | Line numbers drifted | Header note; the audit now cites symbols (`handleExport`, `removeName`, `openWonderlingsDB`, the boot effect's `setView("name")`), with `b1e785d` line numbers only where they help | Agree |
| Low | G16 premise wrong: the spec runs on all three projects, all Chromium | G16 rewritten: add a WebKit project and a narration path; §7.3 gate 11 | Agree |
| Low | Gate hardening trades away accessibility-first | G9 and D14 revised: keep a×b, add an accessible non-arithmetic alternative, localize | Agree |
| Low | Third-party list omits the email provider, DNS and CDN | Policy §5 and §9 | Agree |
| Low | Missing safe harbors, IP assignment, other channels | D9 lists all approved programmes; G19 adds the written IP assignment; new D17 (Amazon Fire, Microsoft Store, Mac availability) | Agree |
