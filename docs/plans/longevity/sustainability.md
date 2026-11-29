# Staying free and staying alive: paying for Mathlings without touching children

- **Date:** 2026-11-29 · **Status:** research and options for Tyler. This is not legal, tax or financial advice. Nothing in it changes code, and it does not choose the business model: each decision in §8 has a recommended default, and Tyler decides.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* The brief: find funding models that fit "free, no ads, no accounts, no child data"; show how comparable products sustain themselves; cost what it takes to run Mathlings; list the gaps in this repository; rank recommendations by their impact on "blow up and last for years".
- **Companion documents:** `docs/plans/longevity/stores-and-compliance.md` (store rules, COPPA, hosting costs, entity, voices; cited below as *stores* with its IDs, e.g. *stores D2*) and `docs/plans/longevity/languages.md` (cost per language; cited as *languages §7*). This document does not repeat their findings. It builds on them.
- **IDs in this document:** gaps **SG1–SG12**, recommendations **SR1–SR12**, decisions **SD1–SD12**.
- **Evidence labels:** **(S)** taken from a web-search summary of the named page; check the page before relying on it. **(R)** seen in this repository, with a file and line. **(U)** unverified, my estimate or my arithmetic.
- **Method limits:** this session could not open pages directly. `www.nsf.gov`, `seedfund.nsf.gov` and `www.everycrsreport.com` failed to resolve, so every external fact below comes from search summaries and is marked (S). Most summaries quote the primary page (FTC, IRS, Apple, Google, IES, NSF, SAG-AFTRA, Cloudflare, Form 990 data). Where the summaries disagreed, both figures are given. Before applying for a grant, re-read the solicitation itself: `www.nsf.gov` and `seedfund.nsf.gov` need to be allowed in the session's network settings for that. The brief allowed one file, so the interactive cost-model notebook is specified in §9 rather than built.

---

## 1. Summary

1. **Mathlings can stay alive on almost no money, which is rare.** It has no servers, no accounts and no analytics, so it has no bill that grows with each child. Store installs cost Lundeen Labs nothing in bandwidth (*stores* §2.9). The fixed yearly cost is about **$125 to $500** (store fees, domain, mailbox; U). The one cost that does grow with players is web bandwidth for narration, and moving it to Cloudflare Pages or R2 brings that close to $0 (R2 charges nothing for egress, S). **Keeping the running cost this low is the most important protection the game has.**
2. **The real cost is people.** Content (14 lands, 84 activity kinds planned), voices, art, languages, yearly platform updates, support and legal work all need people. Keeping the game alive needs roughly a quarter to half of one person (about $30k–$80k a year). Growing it needs 3–5 people (about $400k–$900k a year). Both figures are U, orders of magnitude rather than quotes.
3. **Every comparable that lasted pairs a free product for children with something else that pays.** That something is one of three things: a large donor base, a paid product for adults or institutions, or a commercial parent company.
   - Khan Academy Kids is free, with no ads and no in-app purchases. Donors pay for it (77% of Khan Academy's $117.5M revenue in FY2025), and districts pay **$5 per student** for reporting and training (S).
   - MIND Education (ST Math) earns about 65% of its revenue from program services, meaning school licences. Corporate funders (Boeing, Hyundai, Cisco, Verizon) pay for some districts' access (S).
   - Starfall funds its free content with a **$35/year** home membership (S).
   - ScratchJr was built with an NSF grant and is kept running by Scratch Foundation donors (S).
   - Duolingo ABC is free, with no ads and no purchases, inside a public company (S; that the company pays for it is U).
4. **Money from one government source can disappear overnight.** The Education Department ended PBS KIDS' Ready To Learn grant on 2025-05-02 (about $23M), and PBS KIDS furloughed 25% of its staff. Congress then rescinded CPB's federal funding (P.L. 119-28, 2025-07-24). SBIR itself lapsed from 2025-10-01 until it was reauthorized on 2026-04-13 (all S). Government money suits big one-off steps. It cannot be what keeps the game alive.
5. **The best-fitting government money is ED/IES SBIR:** Phase I is $250k, Phase II is $1M over 2 years, and about 10–15 Phase I awards are made from 175–275 proposals a year (S). The FY2026 deadline (2026-06-29) has passed. NSF SBIR Phase I is up to $305k, and its next full-proposal window is **2027-03-04** after an invited Project Pitch (S). Both require a for-profit small business, a plan for selling the product, and research with children. That research has to run as a separate, consented study build, never inside the public app (§4.4).
6. **Schools can pay for teacher tools without any student data.** One model is a flat **per-school Classroom Kit**: teacher guide, printable manipulatives, training, deployment help, and the accessibility and privacy paperwork (*stores* §8). Every child still plays free. Khan Kids and Zearn already charge schools for adult-facing extras (S, R). Pricing per school avoids counting students. Note that ESSER money ended in 2026 (S), so budgets are tight.
7. **Donations and a "Supporter" purchase fit the rules if they unlock nothing a child can see.** Both stores send optional tips through their own billing systems (Apple 3.1.1, S; Google Play billing, S). Donations outside store billing need nonprofit status (Apple Pay for approved nonprofits; Play only for validated 501(c)(3)s, S).
   - Offer a one-time payment, not a subscription. FTC's $10M ABCmouse settlement (2020) shows what auto-renewal traps cost, and ROSCA still applies even though the click-to-cancel rule was vacated in July 2025 (S).
   - The current spec still plans a "flat family unlock" (R: spec lines 35 and 268). Tyler should decide whether it stays.
8. **Nonprofit status brings real benefits but also costs.** It brings Apple's developer fee waiver, donations inside the apps, most foundation money and **Google Ad Grants of up to $10k a month in search ads to parents** (S). Ad Grants requires conversion tracking on the website the ads point to, usually a Google tag (S), so it collides with the zero-tracker promise. It also rules out SBIR. **Recommended default:** Lundeen Labs LLC now (it is SBIR-eligible), a public Free Forever pledge, and a written plan to move the app to a nonprofit or release it as open source if the LLC ever stops. Khan Academy took over Duck Duck Moose's 21 apps for $1 in 2016 and made them free; that is the precedent (S).
9. **Open-sourcing the engine would help trust, translations and survival. The real protection is the trademark, not the licence.** Today's licence is "view-only, all rights reserved" (R: `LICENSE`).
   - Copies of an open-source game can appear with ads added. Only a trademark and art that Lundeen Labs owns can stop them.
   - Purely AI-generated art cannot be copyrighted in the US: the Copyright Office's Part 2 report (2025-01-29) says so, and the Supreme Court refused to hear *Thaler* on 2026-03-02 (S). The lands and cast are painted with a local Qwen-Image model (R). So the art is not a moat until a human artist does real authorship on the core cast.
10. **Biggest gaps after the money question:**
    - Everything needed to rebuild the voices and art lives on one Windows drive (`E:/tools`, `E:/tmp/sprites-raw`), and the rendered narration is not in git (R).
    - Tyler is the only key-holder and signer (R).
    - There is no evidence plan, and evidence is what opens foundations, districts and press.
    - Fixing these three matters more than any funding stream.

---

## 2. What "free" has to mean here: the rules for money

These rules come from the Non-negotiables in `CLAUDE.md`, from the store rules (*stores* §2.1–2.2), and from the FTC's record on children's apps (*stores* §2.3; `docs/research/engagement-ux.md` §3.6, R: lines 245-260). Every option in §4 is tested against them.

| # | Rule | Why |
|---|---|---|
| M1 | **Money comes only from grown-ups and institutions.** A child's action never earns or costs money. | Non-negotiables; Apple 1.3 and Google Families (*stores* §2.1–2.2) |
| M2 | **Nothing a child can see or do is ever behind a payment.** This covers every land, activity, language, voice, reward and future content. | "Mastery-gated, never coverage-gated"; no have-and-have-not classrooms (the Prodigy criticism, R: `docs/research/competitors.md:18`) |
| M3 | **No payment screen without the parental gate, and no prompt that asks a child to fetch a parent.** | Apple 1.3 puts purchases "behind a parental gate" (*stores* §2.1); FTC dark-pattern cases (R: `engagement-ux.md:249-251`) |
| M4 | **Child data is never the price.** No funder, sponsor, grant, partner or researcher gets data from the public app. | COPPA's "not collected" rests on nothing leaving the device (*stores* §2.3); store labels say "Data Not Collected" (*stores* D11) |
| M5 | **No sponsor brand, logo, product or mascot on any screen a child uses.** | Apple 1.3 bars third-party advertising in Kids apps (*stores* §2.1) |
| M6 | **One-time payments, not auto-renewal.** If a subscription ever exists, it gets one-tap cancel and a clear statement of what renews. | FTC v. Age of Learning (ABCmouse), $10M, 2020, negative option plus ROSCA (S); ROSCA still enforced (S) |
| M7 | **Funders never buy claims.** Mathlings describes its design, not its outcomes, until a study exists. | FTC Act §5 (*stores* R12) |

A simple test for any new money idea: would it still feel right if a child, a parent, a teacher and a journalist all watched it happen?

---

## 3. How comparable products stay free

### 3.1 Findings

| Product | Who pays | Numbers | Lesson for Mathlings |
|---|---|---|---|
| **Khan Academy Kids** (ages 2–8) | Donors pay for the app. Schools pay for adult tools. | Free for families: "no subscription, no ads, and no in-app purchases" (S: khanacademy.org/kids/pricing). "Khan Academy Kids stays free thanks to donors" (S: donate.khanacademy.org). Districts pay **$5 per student** for web reporting, assessments, training and implementation support, suggested from Title I/II or local foundations (S: Khan blog). Khan Academy FY ending June 2025: **$117.5M revenue, $90.4M (77%) contributions, $22.2M (18.9%) program services** (S: Form 990 via impala.digital). | The closest model to Mathlings. Free for children, with institutions paying for adult tools. It needs a donor base of a size Mathlings does not have. |
| **Duck Duck Moose → Khan** | A nonprofit took over a paid kids' studio | In 2016 Duck Duck Moose joined Khan Academy for **$1** (some sources call it a donation). Its **21 apps (10M+ downloads)** became free, and **Omidyar Network gave a $3M grant** to start the early-learning work (S: TechCrunch, EdSurge 2016). The team built Khan Academy Kids (2018). | A succession path that keeps a kids' app free and keeps its team (SD9). |
| **PBS KIDS** | Federal grants, CPB, sponsors credited by name | ED ended CPB's 2020–25 **Ready To Learn** grant on 2025-05-02 (about $23M; S: CPB statement). PBS KIDS furloughed **25%** of staff (S). The **Rescissions Act of 2025 (P.L. 119-28, 2025-07-24)** removed CPB's federal funding (S: CRS R48545). The House FY2026 minibus carried **$31M** for Ready To Learn (S: Current, 2026-01). An FY2026 Ready To Learn notice appeared on Grants.gov in May 2026 (S), so the program seems back at a lower level (U). PBS KIDS shows **funder acknowledgements** in its apps (S: help.pbs.org). | Public money can vanish in a day and come back smaller. Named credits for funders, in place of ads, have a long precedent. |
| **Duolingo ABC** (ages 3–7) | A public company | "Kid-Safe & Ad-Free," no in-app purchases, $0, last updated 2026-04-27 (S: App Store listing, aggregator). Duolingo says paid subscriptions keep its courses free (S: blog.duolingo.com). That those subscriptions pay for ABC is my inference (U). | Free as a brand halo for a commercial parent. Not available to Mathlings unless it partners or is acquired, which is a risk to trust. |
| **ST Math / MIND Education** | Schools pay licences; corporations fund access | Form 990 years: program services **$21.26M (65.3%)**, contributions **$7.81M (24.0%)**; another year contributions $1.66M (4.9%) (S: ProPublica EIN 33-0798804). 2025: contributions $6.41M, program expenses $31.47M (S: AR2025 financial report). Corporate funders paid for district access: Boeing, Fluor, Hyundai, the Cisco Foundation (**$250k for 4,000 Arizona students**), DIRECTV and Verizon Innovative Learning. Some grants ask schools to budget subsidised renewals from Year 3 (S: THE Journal, eSchool News). MIND also runs a grants program funded by philanthropy (S: MIND FAQ). | "Sponsorship without ads": the sponsor pays for schools' access and training and never appears in the game. |
| **Starfall** | Home and school memberships | A 501(c)(3) since July 2015 (S). **Home membership $35/year**; educator plans from $70/year; "members fund the free Learn-to-Read program" (S: starfall.com). | A membership can pay for a free core for decades. Starfall's membership unlocks content, which M2 rules out for Mathlings. |
| **ScratchJr** (ages 5–7) | NSF grant to build, foundation donors to maintain | Built under NSF **DRL-1118664** (another source gives DRL-1118682) by Tufts/BC DevTech and the MIT Media Lab (S). The Scratch Foundation pays for ScratchJr's development so that Scratch "will remain free, for everyone" (S). LEGO Foundation and Google are supporters (S). A **$75k Kickstarter** (2014) paid for the Android/iPad port (S: NSF news). | A research grant builds the first version; donors keep it running; crowdfunding pays for specific milestones such as a new platform. |
| **The Math Learning Center apps** | A nonprofit curriculum publisher | Free manipulative apps (Number Frames, Number Line) "based on the visual models featured in Bridges in Mathematics", FERPA/COPPA compliant (S). That curriculum sales pay for the apps is not verified (U). | Free manipulatives as the way into a paid product for schools. This is the same shape as SD6. |
| **GCompris** (ages 2–10, since 2000) | Volunteers, KDE, donations | AGPL-3.0, hosted by KDE. Windows and macOS builds needed a small unlock fee until **February 2020**; since then everything is free, and donations are "pooled back into development" (S: dot.kde.org, 2020). | Open source plus a community can keep a kids' app alive for 25 years, but on very little money. |
| **Kolibri / Learning Equality** | Large grants plus sponsors | **Google.org: $5M over 3 years (2017)**; Hewlett general operating support; GitHub Sponsors (S). | Funders back open-source, offline-first education for low-resource settings. Mathlings is already offline and collects nothing. |
| **Zearn** (from repo research) | Schools | "Free for teachers... paid school/district tiers add admin/reporting/PD" (R: `docs/research/competitors.md:52`) | Paid adult and admin tools on top of free classroom use. |

### 3.2 The pattern

- **Free for children works when an adult-facing product, a donor base or a parent company pays for it.** None of these products earns money from children's play.
- **Every lasting example has more than one source of money.** PBS shows what happens when one source dominates.
- **Funders pay for access, training, research or new platforms.** They do not put anything inside the children's experience: ST Math's sponsors, PBS credits, ScratchJr's Kickstarter.
- **A trusted nonprofit can take over a kids' app and keep it free** (Duck Duck Moose).

---

## 4. Funding options, each tested against §2

### 4.1 Tyler pays, and the running cost is designed to stay near zero (the base case)

- **How:** today's model. It works for years only if the fixed cost stays small, which §5 shows is possible.
- **Fit:** meets every rule in §2.
- **Risk:** everything depends on one person (SG10). Money does not limit how long the app survives. Tyler's time and continuity do.
- **What protects it:**
  - Keep the app static and local-first. Never add a server that has to run for the game to work.
  - Move narration to free static hosting (SR1).
  - Archive everything needed to rebuild it (SR2).

### 4.2 Grown-up "Supporter" purchase, tips and donations

| Path | What the rules say | Fit |
|---|---|---|
| **In-app purchase (iOS)** | Apps "may use in-app purchase currencies to let customers tip" developers or digital content providers. Tips connected to digital content must use IAP under 3.1.1. Developers report rejections for external "Tips" links (S: Apple developer forums). | Allowed if it sits behind the parental gate (M3) and unlocks nothing a child sees (M2). Apple's 15% Small Business rate applies under $1M (S). |
| **In-app purchase (Android)** | Digital goods use Play billing. Donations outside Play billing are allowed **only for validated nonprofits** with proof of tax-exempt status. Other "donations" go through Play billing or are removed (S: Play Payments policy; support 9858738). | As iOS. 15% on the first $1M (S). |
| **Nonprofit donations inside the app** | Apple: "approved nonprofits may fundraise directly within their own apps... and offer Apple Pay" (3.2.1(vi); numbering varies between sources, S). Apps that are not approved collect only outside the app (3.2.2, S). | Needs 501(c)(3) status (§4.3). |
| **Web** | No store rules. A donation page on the website can use any processor. | Payers are adults, so this is outside COPPA. The privacy policy must cover payer data, and no payer can be linked to a child (M4). The processor learns the payer's identity; store IAP hides it from Lundeen Labs (U: standard store behaviour). |
| **Link out from the app** | The Kids Category allows links out only behind a parental gate (*stores* §2.1). In the US, *Epic v. Apple* (Ninth Circuit, 2025-12) lets Apple charge a cost-based commission on linked-out purchases; the final fee is still before the district court (S). | Not worth it for tips. Use IAP inside the app and the web page outside it. |

- **What a Supporter purchase could give (it must never be for the child):**
  - a thank-you card in the grown-ups' area;
  - a printable "Supporter" certificate;
  - early access to printable classroom and home kits;
  - the supporter's town on a public map. This one is a later idea: it means collecting adult data and needs a privacy review.
- **Revenue, illustrative (U, not a forecast):** active families × share who pay × price × 0.85. For example, 100k families × 1% × $10 × 0.85 ≈ **$8.5k a year**. Real conversion rates for no-pressure tip jars were not found. Assume low.
- **Side effect:** Apple's developer fee waiver requires that the account "not sell digital goods or services" (S: Apple fee-waiver page). A Supporter purchase gives up a $99 waiver. That is trivial, but note it.
- **The spec line:** the design spec plans "a single flat, parent-purchased family unlock behind the parental gate" (R: `docs/superpowers/specs/2026-05-28-mathlings-design.md:35, 268`). If the unlock opens anything for the child, it breaks M2 and the word "free" on the store listing. Decision SD3.

### 4.3 Nonprofit status: own 501(c)(3), fiscal sponsor, or later

| | **LLC (for-profit)** | **Own 501(c)(3)** | **Fiscal sponsor** |
|---|---|---|---|
| SBIR (NSF, IES) | Eligible: US small business, under 500 employees, at least 50% US-owned (S). | Not eligible: SBIR funds for-profit small business concerns (U: SBA definition, not re-checked). | Not eligible (U). |
| Apple developer fee | $99/year | Waivable if the nonprofit sells no digital goods (S) | n/a (U) |
| Donations in the app | Tips through IAP only | Apple Pay fundraising (approved nonprofits); Play donations outside billing (validated nonprofits) (S) | Unclear (U) |
| Google Ad Grants, up to $10k/month of search ads (S) | No | Yes. **But the account needs valid conversion tracking on the website, at least 1 conversion a month, and a 5% click-through rate** (S: Google Ad Grants policy). That usually means a Google tag on the destination page. | Some programs allow it (U) |
| Most foundation grants | Harder; many funders give only to charities (U) | Yes | Yes |
| Tax-deductible gifts | No | Yes | Yes |
| Trust signal | Needs a public pledge | Strong (Khan, PBS, Starfall, Scratch) | Good |
| Cost and effort | Low | Form 1023 **$600**, or 1023-EZ **$275** if gross receipts are $50k or less and assets $250k or less (S: IRS). A board, a public Form 990, limits on private benefit (U) | **HCB (Hack Club): 7% of incoming funds**, but it excludes for-profit ventures and is aimed mainly at teen-led projects (S). |
| Durability | Can be sold, and buyers bring pressure to earn money | Assets stay charitable (U) | The sponsor can fail: **Open Collective Foundation dissolved on 2024-12-31**, ending sponsorship for its projects on 2024-09-30 (S) |

- **The Ad Grants catch:** $120k a year of free ads to parents is a real way to grow. But a Google conversion tag, even on a parents-only page on a separate domain, would make "no trackers anywhere" untrue for the website. If Ad Grants is ever used, keep the tag off the app's origin, disclose it, and check whether a tag-free conversion import qualifies (U). Default: skip it until that check is done (SD1).
- **Can an LLC and a nonprofit be combined?** Yes, but related-party transactions and private-benefit rules need counsel (U). The simple version: the LLC builds and sells school kits and takes SBIR money. A nonprofit (later) holds the Free Forever pledge, receives donations and is the named successor in SD9.

### 4.4 Government R&D grants

| Program | Amounts | Timing | Requirements that matter here | Fit |
|---|---|---|---|---|
| **ED/IES SBIR** | Phase I **$250k** (8 months per the IES page; one summary says 9); Phase II **$1M over 2 years**; Direct-to-Phase-II $1M for products with existing evidence (S: ies.ed.gov) | FY2026 solicitations opened 2026-04-30, closed 2026-06-29 (S). FY2027 is likely in spring 2027 (U). Historically 175–275 Phase I proposals and 10–15 awards a year, about 4–8% (S; rate is my arithmetic) | Education technology for schools; a commercialization plan (selling to schools); Phase I prototype testing and Phase II evaluation with students and teachers (S, U on detail). FY2026 appropriations gave IES about $790M (S: IHEP, 2026-02), after the 2025 contract cancellations and staff cuts, which spared the SBIR office's contractors (S: EdWeek, NPR). | **Best fit.** Phase II pays for the evaluation that districts and foundations want. The research has to be a separate, consented build (below). |
| **NSF SBIR/STTR (NSF 26-510)** | Phase I **up to $305k** (S); Phase II not re-checked (U) | An invited **Project Pitch** is required. Windows: 2026-07-27 and 2026-11-04 (both passed), **2027-03-04**, 2027-07-07 (S). A cap of two pitches a year is reported (S). | Technical risk and innovation. The Learning and Cognition Technologies topic has subtopics LC1–LC5 (S). Whether K-2 learning games fit the relaunched "deep tech" framing is **U**. A possible pitch: privacy-preserving on-device adaptive learning (BKT, Elo, FSRS, no server). | Possible, uncertain. Pitch only with a clear technical-risk story. |
| **SBIR as a whole** | | Lapsed **2025-10-01**; reauthorized by the **Small Business Innovation and Economic Security Act of 2026**, signed **2026-04-13**, through FY2031 (S: SBA, Crowell, CRS IN12705) | | A six-month lapse shows the risk. |

- **How grant-funded research stays compatible with M4:**
  - Run studies in a **separate study build** with its own app id, given only to enrolled classrooms.
  - The study has IRB approval through a university partner, with parental consent and child assent.
  - Data goes to the researcher, not to Lundeen Labs, and is de-identified at the source.
  - The public app never gains a network call, so its "Data Not Collected" label stays true.
  - This is how ScratchJr and the PBS Ready To Learn studies worked: research ran beside the product, not inside it (S for the general pattern; details U).
- **Obligations to accept before applying:** reporting, a commercialization plan that is real (the school kit in §4.6), federal accounting, and SBIR data-rights rules (U). Write down beforehand which grant terms Mathlings would refuse. A requirement for data from the public app is one.

### 4.5 Foundations and prizes

| Funder | What is known | Fit |
|---|---|---|
| **Heising-Simons Foundation** | An "anchor funder in early math" and a convener of the field (S: 2024 evaluation). **No unsolicited proposals** (S). | Exactly on topic. Reached through relationships and researchers, with evidence first. |
| **Overdeck Family Foundation** | Early math and edtech grantees (ASSISTments $750k, ANet). Research grants of **$250k–$1.25M**. 76 grants worth $28.8M in Q3 2026. **No unsolicited proposals** (S). | On topic. Same route as Heising-Simons. |
| **Gates Foundation** | Committed **$1.1B over four years** to K-12 math (2022). Math is "still a priority" alongside career readiness (S: EdWeek, 2026-07). Recent grants lean toward systems, curricula and AI tools (S). | Less likely for a K-2 game; possible through partners. |
| **LEGO Foundation** | Learning through play, early years. Mostly invited grants and partner fellowships, for example a $300k SSRC fellowship in 2026 (S). | On thesis (play). Relationships needed. |
| **Google.org** | Funded Kolibri with $5M (2017) (S). | Possible for an offline, global version once languages exist (*languages*). |
| **Tools Competition (The Learning Agency)** | 2027 cycle: tool prizes of **$50k, $150k or $300k**, more than $4.5M in total. Phase I closed 2026-10-13. Tools are expected to "generate novel learning data that researchers can study" (S). | **Poor fit as written.** Its data expectation clashes with M4. Only with a consented study build, and only after reading the official rules. |

- **Pattern:** the best-fitting funders do not take cold proposals. The way in is a university early-math researcher who already knows them, plus evidence (SR4) and the trust story: no data, offline, accessible, CPA.

### 4.6 Schools and districts: paid teacher tools, free for every child

- **The offer, flat per school or per district rather than per student:**
  1. A teacher guide per land: lesson links, talk prompts, the CPA ladder, misconception notes from `player/diagnose`.
  2. A printable Classroom Kit: ten-frames, number lines, base-ten mats and story cards, matching the boards.
  3. Training: a recorded course, plus live sessions for districts.
  4. Deployment help: Apple School Manager and Managed Play notes, shared-device erase (*stores* G14).
  5. The paperwork pack: ACR/VPAT, the pre-signed NDPA, a K-12 privacy one-pager (*stores* §8).
  6. Optional later: a **classroom view** that reads each device's progress only on the teacher's own device, by file or QR code from device to device, with no Lundeen Labs server. Children never have accounts.
- **Why flat pricing:** pricing per student needs a student count and invites rostering. A flat price per school keeps student data out of the deal.
- **Precedents:** Khan Kids at $5/student for adult tools (S); Zearn's paid admin and PD tiers (R); MIND's licences at 65% of revenue (S).
- **Market reality:** "no ESSER spending beyond 2026-03-28" (S: EdCircuit). Districts are auditing and cutting subscriptions, and CoSN says spending is "back to where we were pre-pandemic" (S: EdTech Magazine, 2026-08). A low, flat price that fits Title I/II, local education foundation or PTA budgets suits this market better than a large licence.
- **Revenue, illustrative (U):** 200 schools × $300 a year = $60k a year. Districts and training contracts add more but come slowly.
- **Fit:** meets M1–M7 as long as no student data reaches Lundeen Labs.

### 4.7 Sponsorship without ads

- **What a sponsor can fund:**
  - school access and training in a region (the ST Math pattern);
  - a language voice pack (*languages* §7);
  - a new land;
  - accessibility work;
  - the open-source engine.
- **Where the credit appears:** on the website and in the grown-ups' area only ("Spanish voices funded by ..."). Never on a child's screen (M5). PBS KIDS credits funders inside its apps (S), but Apple's Kids Category bars third-party advertising, so keeping credits behind the gate is the safer reading (U; Counsel).
- **A written sponsor policy:**
  - no editorial control and no claims (M7);
  - no data (M4);
  - no products, mascots or co-branded characters;
  - no promotion aimed at children;
  - the right to refuse sponsors that sell to children (U on category list);
  - published amounts.
- **Fit:** meets the rules if the policy holds. It is also the most effective way to fund languages and Title I schools.

### 4.8 Open-sourcing parts

| Layer | Option | Why |
|---|---|---|
| Engine: `mastery/`, `interaction/`, `persistence/`, `player/`, `scenes/` | Apache-2.0 (with its patent grant) or MPL-2.0 (changes to these files stay open) | Researchers and districts can inspect the engine, and anyone can check the privacy claims (*stores* R6: the CSP and the privacy e2e). Others can build on it. If Lundeen Labs stops, the engine survives. |
| Curriculum data: the skill DAG, item generators, hints and misconception tags | CC BY-SA 4.0 or CC BY 4.0 | Teachers, translators and other projects can reuse it. Translators can contribute (*languages*). |
| Name, characters, art, voices, story copy | **Proprietary, trademarked** | Copies with ads added are stopped by trademark and the store "repetitive content" rules, not by a code licence (S: clone cases). |

- **Risks:**
  1. **Copies with ads.** GPL-style licences do not stop ads. Shattered Pixel Dungeon (GPLv3) is told apart by being the ad-free original (S). Mitigations: register the name and core characters as trademarks (*stores* G1), keep the art outside the licence, publish an "official builds" page.
  2. **The art may not be protectable anyway.** "Purely AI-generated material is not protected" (S: US Copyright Office Part 2, 2025-01-29). *Thaler v. Perlmutter*: the D.C. Circuit (2025-03-18) required human authorship, and certiorari was **denied on 2026-03-02** (S). The lands and animals are made with local Qwen-Image (R: `docs/product/land-art-pipeline.md:3-5`). Without human authorship, a cloner may copy the art whatever the licence says. Fix: SR8.
  3. **Contributions need terms:** a contributor licence agreement (CLA) or a Developer Certificate of Origin (DCO), and a code of conduct.
- **Already compatible:** LibriTTS-R voices (CC BY 4.0), Chatterbox (MIT), Atkinson (OFL), FluidR3 (MIT) and GUT (MIT) all allow redistribution with attribution (R: `voice-credits.json`, `ParentArea.tsx:162-165`, `docs/plans/specs/audio-music-sfx.md:573-580`).
- **Timing:** after the name clears and the trademarks are filed (*stores* D1).

### 4.9 Merchandise, books and licensing (to grown-ups only)

- **What:** plush toys of the jungle cast, physical manipulative kits, picture books, a printed workbook per land. Sold on the website or through retailers to adults, and never shown on a child's screen (M5).
- **Prerequisite:** characters Lundeen Labs owns outright: human-authored model sheets (SR8), voices it owns (*stores* D8) and registered marks.
- **Fit:** meets the rules. It is slow, and it needs a known brand first. It belongs after there are hundreds of thousands of players, not before.

### 4.10 Stewardship and succession

- **A written plan:** if Lundeen Labs stops, then:
  - the store listings and the static web build stay up (their yearly cost is under $500, §5);
  - the code and assets go to a named nonprofit steward, or are released under §4.8's licences;
  - the Free Forever pledge passes with them.
- **Precedent:** Duck Duck Moose to Khan Academy (S).
- **Fit:** this costs nothing now, and it is the clearest answer to "will this still be here in ten years?"

### 4.11 Not compatible, and why

| Model | Breaks |
|---|---|
| Ads of any kind in the app, including "kid-safe" ad networks | M5; Kids Category; the store data labels (*stores* D11) |
| Selling or sharing data, "anonymised" analytics for partners | M4; COPPA's local-only basis (*stores* §2.3) |
| Purchases a child can make, currencies, cosmetics for sale, battle passes | M1–M3; the Prodigy complaint (R: `competitors.md:18`) |
| A subscription that unlocks lands or activities | M2; M6 |
| Variable or random paid rewards | Non-negotiables (no loot) |
| A sponsor's characters in the game, or a "learn with [brand]" land | M5 |
| Venture capital | **My judgement, not a cited fact:** venture returns are usually expected to come from charging per child or per family over time, which pushes against M1–M2 and M6. Grants, licences and donations do not carry that pressure. |

### 4.12 Options side by side

Money and time figures are U (my estimates), except where §3–4 cite them.

| Option | Fits §2 | Money it can bring a year | Time to first money | Effort | Trust risk | Helps it blow up | Helps it last |
|---|---|---|---|---|---|---|---|
| 4.1 Tyler + near-zero costs | Yes | Whatever Tyler puts in | Now | Low | None | No | **Yes, strongly** |
| 4.2 Supporter purchase / tips | Yes if gated | $1k–$20k (U) | 1–2 months after store launch | Low | Low if no nags | A little (community) | A little |
| 4.3 Nonprofit status | Yes | Opens 4.2 donations, 4.5, Ad Grants | 3–12 months (U) | Medium | Lowers it | Yes (Ad Grants, if the tracking issue is solved) | Yes |
| 4.4 IES / NSF SBIR | Yes with a study build | $250k–$1.25M per award (S) | 6–12 months after applying (U) | High | Low | Yes (evidence → schools) | For a period |
| 4.5 Foundations | Yes (not Tools as written) | $250k–$1.25M (S, Overdeck) | 1–2 years of relationship (U) | Medium | Low | Yes | Yes |
| 4.6 School Classroom Kit | Yes | $10k–$100k+ (U) | 3–6 months | Medium | Low | **Yes (teachers recommend)** | **Yes (recurring)** |
| 4.7 Sponsorship | Yes with a policy | $10k–$100k per program (U) | 6–12 months (U) | Medium | Medium; the policy decides | Yes (languages, Title I) | Yes |
| 4.8 Open-source the engine | Yes | Indirect | n/a | Medium | Lowers it (inspectable) | Some (credibility, contributors) | **Yes** |
| 4.9 Merch and books | Yes if adult-only | Unknown; needs a brand | Years | High | Low–medium | Yes later | Yes later |
| 4.10 Succession plan | Yes | $0 | n/a | Low | Lowers it | No | **Yes** |

---

## 5. What it costs to run

### 5.1 Fixed and yearly costs

| Item | Cost | Notes |
|---|---|---|
| Apple Developer Program | **$99/year**, or $0 with the fee waiver for a nonprofit, accredited school or government entity that is not an individual and sells no digital goods (S: Apple fee-waiver page) | A Supporter IAP gives up the waiver |
| Google Play registration | $25 once (U: widely published, not re-checked here) | Organization account (*stores* D2) |
| Domain and DNS | about $10–$40/year (U) | Cloudflare DNS is free (U) |
| Web hosting | **$0** on Cloudflare Pages + R2 (S: R2 storage $0.015/GB-month after 10 GB free; **egress free**; 10M Class B reads a month free) | Needs narration split into files of 25 MiB or less (*stores* §2.9). On Firebase Blaze the same traffic costs about $18 per 1,000 first web installs, rising to **$19,500 a month at 1M installs** (*stores* §2.9) |
| Support mailbox | $0–$100/year (U) | Retention rule per *stores* D12 |
| Store commission on Supporter purchases | 15% under $1M a year (S) | |
| iOS builds | macOS CI minutes or one Mac (U) | Needed for any App Store release (R: `docs/deployment/family-test.md`) |
| **Total fixed** | **about $125–$500/year** (U) | Plus the one-off items in §5.4 |

**Hosting arithmetic (U):** suppose narration ships as one sprite per land and encoding, about 28 files per language. A first install then makes roughly 15 reads.

- At 1M installs a month that is about 15M R2 reads, or (15M − 10M) × $0.36 per million ≈ **$2**.
- Storage (well under 10 GB) sits in the free tier.
- The same traffic on Firebase Blaze costs about $19,500 (*stores* §2.9).
- One file per line would make about 10,000 reads per install. At 1M installs that is about **$3,600 a month**, unless Cloudflare's cache serves most of them (U).
- So pack narration **per land**, not per line, for delivery.

### 5.2 Costs that grow with content

Counted this session from `scripts/narration/lines.json` (R): **9,845 lines, 62 speakers, about 117,800 words**. Newton has 4,525 lines, Inky 1,867, Rhythm 1,062. *languages* §7 projects **33–105 hours of audio per language** for the full world.

| Item | Today's approach | Cost | If done by paid professionals |
|---|---|---|---|
| Voices | Chatterbox cloned from LibriTTS-R readers, then the cartoon pass, on the local GPU (R: `scripts/narration/PIPELINE.md`) | Electricity: a 24-hour render at about 450 W is about 11 kWh, or about $2–$4 (U). Rented RTX 4090: **$0.34–$0.74/hour** (S: RunPod), so a 24-hour render costs $8–$18 | **SAG-AFTRA Tiered-Budget Independent IMA (2025):** a 4-hour voice-over day costs **$363.75–$881.50**, depending on the game's budget tier (S). The standard IMA's 2020 scale was **$956.75 per 4-hour session** plus a 16.5% contribution (S); 2025 standard rates were not found (U). Rough cost for the speaker with the most lines alone (U): about 50k words is 6–7 finished hours, 12–20 studio hours and 3–5 sessions, so **$3k–$6k at scale before studio, direction and editing**. A full union cast for today's lines: about $15k–$40k (U). The full world costs several times that **per language** (U). |
| Listening QA | Tyler and Claude listen; Whisper triage (*languages* §7) | Time: about 10 h of audio per language per full pass (*languages* §7) | A native reviewer per language (U) |
| Art | Local ComfyUI, Qwen-Image 2512 (R: `land-art-pipeline.md:3-5`) | Electricity only | Human model sheets for the 10 jungle characters, for copyright and merch (SR8). Get 3 quotes (U: not priced here). |
| Curriculum and copy | Tyler, Claude, research docs (R: `docs/curriculum/`) | Time | A K-2 math educator's review per land (U) |
| Languages | Planned (*languages*) | *languages* §7 | Localizer plus a regional educator per language (*languages* §7) |

The long tail (57 native animals, thousands of hint lines) can stay synthetic at near-zero cost. Paid actors are worth it only for the core cast and the most-heard lines (*stores* D8).

### 5.3 People: the real cost (U, orders of magnitude, not quotes)

| Tier | Who | What it keeps doing | Cost a year |
|---|---|---|---|
| **0: Tyler's project** (today) | Tyler + Claude | Everything, at Tyler's pace | $125–$500 fixed + one-offs (§5.4) |
| **1: Kept alive** | Tyler + a part-time maintainer or contractor (0.25–0.5 FTE) | Yearly iOS and Android updates and target-API moves (*stores* §7.6), store compliance, support inbox, bug fixes, a second key-holder | about **$30k–$80k** |
| **2: Growing** | 3–5 people: engineer, artist and animator, K-2 learning designer, audio and voice, schools and community | New lands and activity kinds, languages, school kits, studies | about **$400k–$900k** loaded |

The money in §4 maps onto these tiers:

- **Tier 1** can be paid for by school kits, Supporter purchases and small sponsorships.
- **Tier 2** needs SBIR, foundations or larger sponsors. **Hire for Tier 2 only once the money is committed.**

### 5.4 One-off professional costs

| Item | Cost | Source |
|---|---|---|
| Trademark knockout and full search | about $1–3k | *stores* R1 (U) |
| USPTO filing, Classes 9 and 41 | Per-class fees not re-checked here (U) | *stores* G1 |
| Counsel: privacy policy, structure (LLC/nonprofit), sponsor and grant terms | U | *stores* R3; §4.3 |
| Accessibility audit and ACR (VPAT 2.5Rev) | U | *stores* R9 |
| Digital Promise "Research-Based Design" (ESSA Tier 4) product certification | **$399** application fee at launch (may have changed); results in 8 weeks; valid 2 years (S) | SR4 |
| Form 1023 / 1023-EZ, if a nonprofit | $600 / $275 (S: IRS) | §4.3 |
| An efficacy study (ESSA Tier III or II) | Six figures and up (U). IES Phase II's $1M is meant to cover development **and** evaluation (S) | §4.4 |

---

## 6. Gaps in this repository

Severity: **High** (threatens "last for years" or blocks a funding path) · **Medium** · **Low**.

| ID | Gap and evidence | Why it matters | Fix | Owner | Severity |
|---|---|---|---|---|---|
| SG1 | **The spec still plans a paid "flat family unlock"** (R: `docs/superpowers/specs/2026-05-28-mathlings-design.md:35, 268`). Nothing is locked today (R: `core/constants.ts:85` `ALL_AREAS_OPEN = true`). | If it unlocks anything for the child, it breaks M2 and the word "free" in every store listing and press line | Decide SD3; rewrite both spec lines to match | Tyler | High |
| SG2 | **No public Free Forever pledge, funding statement or "how we're funded" page.** The grown-ups' area shows only voice credits (R: `parent/ParentArea.tsx:162-165`). | Parents, teachers and journalists will ask "how is this free?" before they trust it, and an unanswered question reads as "you are the product" | Write the pledge (SR1) and bundle it behind the gate (no link out) as well as on the site | Tyler + Content | High |
| SG3 | **Rebuild inputs live on one machine.** Narration cache at `E:/tools/kokoro-cache` (R: `scripts/narration/render.py:604`); Rhubarb at `E:/tools/...` (R: `render.py:89`); voice-reference credits at `E:/tools/chatterbox-voices` (R: `render.py:192`); raw art at `E:/tmp/sprites-raw` (R: `scripts/sprites/generate.py:18`); ComfyUI at 127.0.0.1:8188 (R: `land-art-pipeline.md:3-5`). Rendered narration is gitignored (R: `.gitignore:57-59`). | A dead disk could mean days of re-rendering at best. At worst the voices come out different, because the cache keys, model versions and reference clips are gone. | SR2: archive each release's rendered audio, the chosen raw art, model names and versions, seeds and toolchain versions in two places; write a rebuild doc; test a restore once a year | Eng | **High** |
| SG4 | **Only one person can act.** Tyler is the signer (keystore in his secrets, R: `docs/deployment/family-test.md`), the store and hosting owner, and the only decision-maker | If Tyler is unavailable, updates stop. Within a year, store target-API rules can push the app off sale (*stores* §2.2). | A second admin on both stores and hosting; key escrow; a succession letter (SD9) | Tyler | **High** |
| SG5 | **Licence is view-only, all rights reserved** (R: `LICENSE` lines 1-30) | Blocks translation contributions, research reuse and open-source funders. Also gives no survival path. | SD4; after the trademark (*stores* D1) | Tyler + Counsel | Medium (High before open-source or philanthropy work) |
| SG6 | **The core characters' art has weak copyright** (AI-generated, R: `land-art-pipeline.md:3-5`; S: USCO Part 2, *Thaler*) | Copies can reuse the look. Merch and licensing need owned designs. | SR8: human-authored model sheets for the core cast; record the human authorship; trademark the name and key characters | Tyler + artist + Counsel | Medium (High before merch or open source) |
| SG7 | **No evidence plan:** no logic model, no consented study-build design, no research partner (R: no file; *stores* R12 limits claims) | IES Phase II, the foundations in §4.5, district procurement and press all ask "does it work?" | SR4 | Tyler + a university partner | High |
| SG8 | **No school offer:** no teacher guide, printable kit, training, or ACR/NDPA pack (R; *stores* §8) | The only recurring, non-donor income that fits all of §2 | SR6 | Tyler + Content | Medium |
| SG9 | **No grown-up payment path:** no store purchase plugin (R: `package.json:31-34` has only core, android, ios and status-bar) | Fine today. If SD3 picks a Supporter purchase, it needs a gated IAP plus an e2e test that no purchase UI is reachable without the gate | Only after SD3 | Eng | Low |
| SG10 | **No costs tracked, no budget alerts** (*stores* R7) | A viral week on Firebase Blaze is a surprise bill | A one-page budget file and alerts; SR1 removes most of the risk | Tyler | Medium |
| SG11 | **No sponsor or funder policy** | The first sponsor conversation sets the precedent | Write §4.7's policy before taking any sponsor | Tyler | Low until a first sponsor |
| SG12 | **No prepared answer for funders who ask for data** (the Tools Competition's "learning data", SBIR evaluation) | Without one, the first grant can erode M4 | Write the study-build rule (§4.4) into the pledge's FAQ | Tyler | Medium |

---

## 7. Recommendations ranked by impact on "blow up and last for years"

| Rank | Recommendation | Why it matters for longevity | Owner | Effort | When |
|---|---|---|---|---|---|
| **SR1** | **Keep the running cost near zero, and publish a Free Forever pledge.** (a) Ship narration per land on Cloudflare Pages/R2, or keep Firebase only below about 1 TB a month (*stores* D7). (b) Never add a server the game needs in order to work. (c) Publish the pledge: everything a child sees is free forever; no ads; no data; no purchases a child can reach; how Lundeen Labs is funded and how it never will be (§2); what happens if it stops (SD9). Bundle it in the grown-ups' area and put it on the store listing. | Survival no longer depends on income. The pledge is the trust line journalists and teachers will quote. | Tyler + Eng | 1 day for the pledge; about 1 week for per-land audio | Now |
| **SR2** | **Continuity:** archive the rebuild inputs (SG3) off the Windows machine in two places; a "rebuild from scratch" doc; a yearly restore test; a second admin and key escrow (SG4) | "Years" fails at a dead disk or a lost key long before it fails for lack of money | Eng + Tyler | 2–3 days | Now |
| **SR3** | **Choose the structure (SD1).** Recommended: Lundeen Labs LLC now (stores need an entity anyway: *stores* D2; SBIR-eligible), plus the pledge, plus a written nonprofit or open-source successor. Revisit a nonprofit when donations or foundations come into view (about year 2). | Decides which money paths are open: SBIR or Ad Grants and donations | Tyler + Counsel | 1 counsel session | Q1 2027 |
| **SR4** | **Evidence program:** (a) an ESSA Tier IV logic model from the design spec and the CPA research; (b) Digital Promise Research-Based Design certification (S: $399 at launch); (c) a consented **study build** and one university early-math partner; (d) aim for Tier III through IES Phase II. | Evidence opens schools, foundations, press and the Teacher Approved reviewers' confidence | Tyler + researcher | Weeks for (a)–(b); months for (c) | Start Q1 2027 |
| **SR5** | **Apply to ED/IES SBIR FY2027 Phase I** when the solicitation opens (likely spring 2027, U), with the Classroom Kit as the commercialization plan. Optionally pitch NSF SBIR for the 2027-03-04 window with the privacy-preserving on-device adaptive engine as the technical risk (fit U). Write the refused terms first (SG12). | $250k builds the school product and the study build; Phase II's $1M pays for the evaluation | Tyler | 2–4 weeks per proposal (U) | Spring 2027 |
| **SR6** | **Launch the per-school Classroom Kit** (§4.6): teacher guide, printables, recorded training, paperwork pack; free for Title I schools through a sponsor (SR10) | The one recurring income that fits every rule; teachers recommending Mathlings is the largest organic growth channel | Tyler + Content | 3–6 weeks for the first land | After the store launch |
| **SR7** | **Open-source the engine and curriculum data** (SD4) after the name clears; trademark and keep the art, voices and story; add a CLA or DCO, a code of conduct and an "official builds" page | Inspectable privacy, community translations, research reuse; the engine survives anything | Tyler + Counsel + Eng | 1 week | After *stores* D1 |
| **SR8** | **Human-authored core cast:** commission model sheets for the 10 jungle characters (and Newton), used as references for every later render; record the human creative steps; register the key marks; pair with owned voices (*stores* D8) | Copyright and trademark protection for the characters children will love for years; the prerequisite for merch, books and licensing | Tyler + artist + Counsel | Quotes, then 4–8 weeks (U) | 2027 |
| **SR9** | **A Supporter purchase for grown-ups** (SD3): one-time, three price points, behind the gate, unlocks nothing for the child, never mentioned to the child, through store IAP; a donation page on the web | Gives grateful families a way to help; a small but steady signal | Eng | 2–3 days + store review | After the store launch |
| **SR10** | **Sponsor policy plus a first sponsored program** (§4.7): for example, Spanish voices or Title I Classroom Kits, credited only in the grown-ups' area and on the website | Pays for growth without ads; precedents: MIND, PBS credits | Tyler | 1 day for the policy; months to land a sponsor | 2027 |
| **SR11** | **Foundation relationships** (§4.5): Heising-Simons, Overdeck, LEGO Foundation, Google.org, reached through the research partner and the evidence in SR4; skip the Tools Competition unless the study-build route is accepted | Larger, multi-year money for languages and lands | Tyler | Ongoing | After SR4 begins |
| **SR12** | **Merch, books and licensing for grown-ups**, once SR8 exists and the player count justifies it | A long-run income and brand presence (Sesame and PBS style; not verified here) | Tyler | Large | Later |

The order follows the brief: things that keep Mathlings alive come first (SR1–SR3), then things that make it spread through schools and credibility (SR4–SR7), then things that grow and protect the brand (SR8–SR12).

---

## 8. Decisions for Tyler (each with a recommended default)

| ID | Decision | Options | **Recommended default** | Why |
|---|---|---|---|---|
| SD1 | Legal structure | (a) LLC only; (b) a 501(c)(3) now; (c) LLC now, nonprofit later, written successor; (d) a public benefit corporation (U: state availability) | **(c) Lundeen Labs LLC now, the Free Forever pledge, and a written nonprofit or open-source successor. Skip Google Ad Grants until a tag-free conversion method is confirmed.** | Keeps SBIR open while evidence is built; the stores need an entity anyway (*stores* D2); the pledge supplies most of a nonprofit's trust signal; Duck Duck Moose shows the hand-off works |
| SD2 | What "free forever" covers | Only today's content / everything a child sees, now and later / everything, including adult tools | **Everything a child can see or do, now and in future: every land, activity, language, voice and reward, offline. Adult tools (school kits, training) may cost money.** | M2; matches Khan Kids (S) |
| SD3 | Grown-up payment path, and the spec's "flat family unlock" | None / one-time Supporter that unlocks nothing / a family unlock of content / a subscription | **A one-time Supporter purchase (store IAP, behind the gate, unlocks nothing for the child) plus a web donation page. Remove "family unlock" from the spec.** | M2 and M6; avoids ROSCA and ABCmouse-style risk (S); keeps the word "free" honest in every listing |
| SD4 | Code and content licence | Keep view-only / open-source the engine only / engine plus curriculum data / everything | **Engine under Apache-2.0 (or MPL-2.0); curriculum data under CC BY-SA 4.0; name, characters, art, voices and story stay proprietary and trademarked. Only after the name clears.** | Trust you can check, contributions and survival, without giving away the brand. Trademark, not the code licence, stops copies with ads. |
| SD5 | Government grants | None / IES SBIR / NSF SBIR / both | **IES SBIR FY2027 Phase I, with a separate consented study build; NSF only if the technical-risk pitch is strong; refuse any term that needs data from the public app** | Best fit and largest non-dilutive money (S); research stays outside the public app (M4) |
| SD6 | School offer | Free only / per-school Classroom Kit / per-student licence / a server-based dashboard | **A per-school Classroom Kit and training; free for Title I through sponsors; any classroom view works device-to-device only** | Recurring income without student data; flat pricing avoids rosters; suits post-ESSER budgets (S) |
| SD7 | Sponsorship | None / credits in the grown-ups' area and on the web, under a written policy / credits on a child's screen | **Credits only in the grown-ups' area and on the website, under the written policy in §4.7** | Funds languages and schools; M5; Kids Category |
| SD8 | Owning the characters | Stay AI-only / human-authored core cast / fully hand-drawn | **Human-authored model sheets for the core cast now; the AI pipeline stays for the long tail, guided by those sheets** | Copyright needs human authorship (S); merch and licensing need it; keeps the low-cost pipeline |
| SD9 | Succession | None / a written plan naming a steward / an open-source release clause | **A written plan: stores and the static web build stay up; code and assets go to a named nonprofit steward or are released under SD4's licences; the pledge goes with them. Signed once, reviewed yearly.** | The clearest answer to "will it last?" Costs nothing. |
| SD10 | Budget tier for 2027 | Tier 0 / Tier 1 / Tier 2 (§5.3) | **Tier 1: add a part-time maintainer and second key-holder. Move to Tier 2 only with grant, licence or sponsor money committed.** | Fixes the single point of failure (SG4) without betting on income that has not arrived |
| SD11 | Venture or strategic investment | Accept / refuse / only a mission-locked investor | **Refuse for now** (my judgement, §4.11) | Return pressure pushes toward charging per child |
| SD12 | Research data | Never / only through a consented, IRB-approved study build run by a research partner / opt-in telemetry in the public app | **Only through a separate study build run by a research partner, with parental consent; never in the public app** | Keeps "Data Not Collected" and Kids Category status permanent (*stores* D11) while allowing evidence |

---

## 9. Follow-ups this brief did not allow

- **Cost-model notebook** (per `CLAUDE.md` "Visualize every explanation"): `notebooks/sustainability_costs.py` (marimo), reading from DuckDB tables `costs_fixed`, `costs_hosting`, `revenue_paths`.
  - Sliders: web installs a month, share of installs from stores, narration delivery (one sprite, per land, per line), host (Firebase Blaze, Cloudflare Pages or R2), number of languages, Supporter conversion and price, schools and kit price, team tier.
  - Panels: monthly hosting cost, yearly fixed cost, revenue by path, and the gap to Tier 1 and Tier 2, each recomputed live.
  - Okabe-Ito palette.
- **Read the primary pages** marked (S) before acting, in particular NSF 26-510, the IES FY2027 solicitation, Apple 3.1.1 and 3.2.1, Google Play Payments, and the Google Ad Grants conversion policy.
- **Price quotes:** voice actors (union and non-union), a character artist, an accessibility audit, counsel for SD1.

---

## 10. Not verified in this session

- Whether SBIR excludes nonprofits and fiscally sponsored projects (U: SBA's "small business concern" definition, not re-checked).
- NSF SBIR Phase II amount and whether K-2 learning games fit NSF 26-510's priorities.
- The FY2027 IES SBIR dates.
- Whether the FY2026 Ready To Learn funding was enacted at $31M (one House-passed bill and a Grants.gov notice only).
- That Duolingo's subscriptions pay for Duolingo ABC.
- That the Math Learning Center's curriculum sales pay for its free apps.
- Apple's exact rule number for nonprofit fundraising (3.2.1(vi) and 3.2.2(iv) are both cited).
- Whether a no-benefit tip IAP passes App Review without a digital-content link (forum reports conflict).
- Whether Google Ad Grants accepts a tag-free conversion import.
- Current SAG-AFTRA standard IMA rates for 2025.
- Current Digital Promise certification fees.
- USPTO per-class fees.
- All people-cost tiers, conversion rates, school counts and revenue figures in §4.12 and §5.3 (my estimates).
- The R2 read counts per install (my arithmetic; Cloudflare cache behaviour not checked).

---

## 11. Sources

All (S) unless marked; read through web-search summaries on 2026-11-29.

**Government grants**
- SBA news release 26-43, SBIR/STTR reauthorization (2026-04-13): https://www.sba.gov/sba-newsroom/2026/04/13/administrator-loeffler-applauds-sbir-sttr-reauthorization/
- Crowell, "SBIR/STTR Programs Reauthorized After Six-Month Lapse": https://www.crowell.com/en/insights/client-alerts/sbirsttr-programs-reauthorized-after-six-month-lapse
- CRS Insight IN12705, "Small Business Research Programs Reauthorized After Six-Month Lapse": https://www.everycrsreport.com/reports/IN12705.html
- NSF 26-510 SBIR/STTR solicitation: https://www.nsf.gov/funding/opportunities/small-business-innovation-research-small-business-technology/nsf26-510
- NSF Learning and Cognition Technologies topic: https://seedfund.nsf.gov/topics/learning-cognition-technologies
- NYU Entrepreneurship, "NSF just relaunched its SBIR/STTR programs" (2026-06-02): https://entrepreneur.nyu.edu/blog/2026/06/02/nsf-just-relaunched-its-sbir-sttr-programs-heres-what-nyu-researchers-need-to-know/
- Archived NSF 24-579 (Phase I $305k includes all costs): https://www.nsf.gov/funding/opportunities/sbirsttr-phase-i-nsf-small-business-innovation-research-small-business/505960/nsf24-579/solicitation
- IES SBIR program page: https://ies.ed.gov/funding/research/programs/small-business-innovation-research-sbir
- IES, "IES announces 2025 SBIR awards": https://ies.ed.gov/learn/blog/ies-announces-2025-sbir-awards-advance-technology-education-and-special-education
- EdWeek, Education Department contract cancellations (2025-02): https://www.edweek.org/policy-politics/trump-admin-suddenly-cancels-dozens-of-education-department-contracts/2025/02
- NPR, "Trump administration targets Education Department research arm" (2025-02-10): https://www.npr.org/2025/02/10/nx-s1-5292444/trump-musk-education-department-schools-students-research-cuts
- IHEP, IES FY2026 funding: https://www.ihep.org/?p=7563

**PBS KIDS and public media**
- CPB statement on the Ready To Learn termination: https://cpb.org/pressroom/CPB-Statement-US-Department-Education-Terminating-Ready-Learn-Grant
- Current, "CPB tells stations to stop Ready to Learn work" (2025-05): https://current.org/2025/05/cpb-tells-stations-to-stop-ready-to-learn-work-following-termination-by-department-of-education/
- CRS R48545 (Rescissions Act of 2025): https://www.congress.gov/crs_external_products/R/PDF/R48545/R48545.12.pdf
- Current, House minibus with Ready To Learn funding (2026-01): https://current.org/2026/01/house-approves-minibus-package-with-ngws-rtl-funding-but-not-broader-support/
- EdWeek, "Federal funding cuts come for Big Bird" (2026-01): https://www.edweek.org/teaching-learning/federal-funding-cuts-come-for-big-bird-whats-ahead-for-pbs-kids/2026/01
- Ready To Learn program page: https://www.ed.gov/grants-and-programs/grants-birth-grade-12/early-learning/ready-learn-programming-84295a
- PBS help, "Why does PBS KIDS have funder acknowledgements on its apps": https://help.pbs.org/support/solutions/articles/12000106172-why-does-pbs-kids-have-funder-acknowledgements-on-its-apps-and-websites-
- Kidscreen, Ready to Learn grant axed (2025-05-07): https://kidscreen.com/2025/05/07/trumps-administration-axes-the-ready-to-learn-grant

**Comparable products**
- Khan Academy Kids pricing: https://www.khanacademy.org/kids/pricing
- Khan Academy donate: https://donate.khanacademy.org/
- Khan blog, "Finding sustainable funding for early learning": https://blog.khanacademy.org/finding-sustainable-funding-for-early-learning-how-khan-academy-kids-can-help/
- Khan Academy Form 990 data (impala.digital): https://impala.digital/public/profiles/26-1544963/financials/income-statement
- TechCrunch, "Kids app maker Duck Duck Moose joins Khan Academy" (2016-08-26): https://techcrunch.com/2016/08/26/kids-app-maker-duck-duck-moose-joins-khan-academy/
- EdSurge, Khan Academy buys Duck Duck Moose for $1: https://edsurge.com/news/2016-08-27-khan-academy-buys-children-s-app-developer-duck-duck-moose-for-1
- Duolingo ABC, App Store: https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568
- Duolingo, "Is Duolingo free?": https://blog.duolingo.com/is-duolingo-free/
- ProPublica Nonprofit Explorer, MIND Education (EIN 33-0798804): https://projects.propublica.org/nonprofits/organizations/330798804
- MIND Education AR2025 financial report: https://www.mindeducation.org/wp-content/uploads/2025/11/AR2025_Financial-Report.pdf
- MIND FAQ (ST Math School Grants): https://2024.mindresearch.org/faq
- THE Journal, Cisco and MIND in Arizona: https://thejournal.com/articles/2011/09/01/cisco-mind-partner-to-bring-math-program-to-arizona-schools.aspx
- THE Journal, Hyundai grant for Bronx schools: https://thejournal.com/articles/2013/10/21/hyundai-grant-supports-blended-learning-math-program-at-6-bronx-public-schools.aspx
- eSchool News, Boeing gift to MIND: https://www.eschoolnews.com/district-management/2015/03/30/boeing-mind-math-097/
- Starfall membership: https://store.starfall.com/membership
- Starfall timeline: https://teach.starfall.com/timeline
- ScratchJr donate (NSF DRL-1118664): https://sites.bc.edu/scratchjr/donate/
- Scratch Foundation, "What we fund": https://scratchfoundation.org/what-we-fund
- NSF news on ScratchJr ("teaching tykes"): https://www.nsf.gov/news/teaching-tykes-program-robots
- Math Learning Center free apps: https://catalog.mathlearningcenter.org/apps
- KDE Dot, "GCompris 20 years old today" (2020-11-19): https://dot.kde.org/2020/11/19/educational-software-gcompris-20-years-old-today
- Learning Equality and Google.org: https://blog.learningequality.org/with-the-help-of-google-orgs-global-education-commitment-kolibri-prepares-to-take-flight-bbb223769c2d
- Learning Equality, GitHub Sponsors: https://www.github.com/sponsors/learningequality

**Consumer protection**
- FTC, ABCmouse to pay $10 million (2020-09): https://www.ftc.gov/news-events/press-releases/2020/09/childrens-online-learning-program-abcmouse-pay-10-million-settle
- Gibson Dunn, FTC restarts negative-option rulemaking after the Eighth Circuit vacatur: https://gibsondunn.com/ftc-restarts-negative-option-rulemaking-after-eighth-circuit-vacatur-enforcement-under-rosca-continues/
- Jones Day, "FTC revives click-to-cancel rule" (2026-05): https://www.jonesday.com/en/insights/2026/05/ftc-revives-clicktocancel-rule-new-risks-for-subscription-businesses

**Stores and payments**
- Apple Developer Program fee waiver: https://developer.apple.com/support/fee-waiver
- Apple App Review Guidelines: https://developer.apple.com/appstore/resources/approval/guidelines.html
- Apple developer forums, fundraising (3.2.1(vi)): https://developer.apple.com/forums/thread/770325
- Apple developer forums, tips and 3.1.1: https://developer.apple.com/forums/thread/844046
- Apple developer forums, tipping through IAP: https://developer.apple.com/forums/thread/678913
- Google Play Payments policy: https://play.google.com/about/monetization-ads/payments
- Google Play Console help 9858738: https://support.google.com/googleplay/android-developer/answer/9858738
- RevenueCat, App Store and Play fees: https://www.revenuecat.com/blog/engineering/app-store-fees
- MacRumors, Ninth Circuit on external payment links (2025-12-11): https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/
- MacRumors, Epic wins reversal of stay (2026-04-29): https://www.macrumors.com/2026/04/29/epic-games-wins-reversal-app-store-fee-battle/

**Nonprofit structure**
- IRS, Form 1023 and 1023-EZ user fees: https://www.irs.gov/charities-non-profits/form-1023-and-1023-ez-amount-of-user-fee
- HCB fiscal sponsorship fee: https://help.hcb.hackclub.com/article/18-what-is-the-fiscal-sponsorship-fee-and-how-much-is-it-why-does-hcb-take-a-fiscal-sponsorship-fee-how-does-it-compare-to-other-fiscal-sponsors
- HCB, who can apply: https://help.hcb.hackclub.com/en/articles/15409923-who-can-apply-for-fiscal-sponsorship
- Open Collective Foundation dissolution announcement: https://opencollective.com/foundation/updates/announcement-we-are-dissolving-open-collective-foundation-at-the-end-of-this-year
- Google Ad Grants: https://www.google.com/nonprofits/offerings/google-ad-grants.html
- Google Ad Grants FAQ: https://www.google.com/grants/faq/
- Google Ad Grants conversion tracking: https://support.google.com/grants/answer/9297921
- Google Ad Grants policy compliance guide: https://support.google.com/nonprofits/answer/9314402

**Foundations and prizes**
- Overdeck Family Foundation, Q1 2026 grants: https://overdeck.org/blog/overdeck-family-foundation-awards-10-7-million-in-grants-in-q1-2026
- Heising-Simons Foundation, Early Math Evaluation Report summary: https://hsfoundation.org/wp-content/uploads/Heising-Simons-Foundation-Early-Math-Evaluation-Report-FINAL-SUMMARY.pdf
- Heising-Simons, supporting early math research: https://hsfoundation.org/news-stories/supporting-development-research-early-math-education
- The 74, Gates Foundation's $1.1B math commitment: https://www.the74million.org/article/the-1-1-billion-math-solution-gates-foundation-makes-math-its-top-k-12-priority/
- EdWeek, Gates Foundation adds career readiness, math still a priority (2026-07): https://www.edweek.org/teaching-learning/gates-foundation-puts-heavier-emphasis-on-career-readiness-math-is-still-a-priority/2026/07
- SSRC, LEGO Foundation research fellowship (2026-06-01): https://www.ssrc.org/announcements/2026/06/01/the-lego-foundation-launches-new-global-research-fellowship/
- EdTech Innovation Hub, 2027 Tools Competition: https://www.edtechinnovationhub.com/news/2027-tools-competition-opens-with-45m-for-evidence-based-edtech-and-ai
- Opportunity Desk, Tools Competition 2026: https://opportunitydesk.org/2025/10/10/learning-engineering-tools-competition-2026/

**Schools and evidence**
- EdCircuit, replacing aging tech without ESSER: https://edcircuit.com/how-will-school-districts-replace-aging-tech-without-esser/
- EdTech Magazine, "ESSER funds are gone" (2026-08): https://edtechmagazine.com/k12/article/2026/08/esser-funds-are-gone-heres-how-k-12-it-leaders-replace-them-perfcon
- EdSurge, districts weigh which edtech to drop (2024-08): https://edsurge.com/news/2024-08-28-as-federal-dollars-vanish-districts-weigh-which-edtech-tools-to-drop
- Digital Promise, Research-Based Design (ESSA Tier 4): https://digitalpromise.org/product-certifications/research-based-design-essa-tier-4/
- EdWeek Market Brief, Digital Promise certification fee: https://marketbrief.edweek.org/marketplace-k-12/digital-promises-ed-tech-product-certification-centers-research-based-design/

**Copyright and clones**
- DLA Piper, copyrightability of GenAI outputs (USCO Part 2): https://www.dlapiper.com/insights/publications/2025/03/copyrightability-of-genai-outputs-in-the-us-key-developments
- Skadden, appellate court affirms the human-authorship requirement: https://www.skadden.com/insights/publications/2025/03/appellate-court-affirms-human-authorship
- Holland & Knight, Supreme Court refuses to hear the AI authorship case (2026-03): https://www.hklaw.com/en/insights/publications/2026/03/the-final-word-supreme-court-refuses-to-hear-case-on-ai-authorship
- Mayer Brown, Supreme Court denies review (2026-03-11): https://www.mayerbrown.com/en/insights/publications/2026/03/supreme-court-denies-review-in-ai-authorship-case
- LinuxPhoneApps, Shattered Pixel Dungeon (GPLv3, ad-free): https://linuxphoneapps.org/apps/com.shatteredpixel.shatteredpixeldungeon/
- GamesRadar, Wordle and Unpacking copycats: https://www.gamesradar.com/unpacking-and-wordle-copycats-put-game-cloning-back-under-the-microscope

**Running costs**
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing
- RunPod GPU pricing: https://www.runpod.io/gpu-cloud/pricing
- SAG-AFTRA, Tiered Budget Independent Interactive Media Agreement: https://sagaftra.org/industry-resources/rates-agreements/tiered-budget-independent-interactive-media-agreement
- SAG-AFTRA, Tiered Budget I-IMA rate sheet: https://sagaftra.org/sites/default/files/Tiered%20Budget%20I-IMA%20Rate%20Sheet.pdf
- SAG-AFTRA, IMA Producers Guide: https://sagaftra.org/files/IMA%20Producers%20Guide.pdf

**Repository (R), read this session**
- `LICENSE`, `package.json`, `.gitignore`, `core/constants.ts`, `parent/ParentArea.tsx`
- `scripts/narration/{render.py,PIPELINE.md,lines.json,voice-credits.json}`, `scripts/sprites/generate.py`
- `docs/superpowers/specs/2026-05-28-mathlings-design.md`, `docs/research/{competitors,engagement-ux}.md`
- `docs/product/land-art-pipeline.md`, `docs/deployment/family-test.md`, `docs/plans/specs/audio-music-sfx.md`
- `docs/plans/longevity/{stores-and-compliance,languages}.md`
