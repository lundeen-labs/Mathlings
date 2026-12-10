# Staying free and staying alive: paying for Wonderlings without touching children

- **Date:** 2026-11-29 (**third revision** the same day: every high and medium critique of the second revision is resolved in place; §14 lists each one, and §10 now carries an old-to-new ID table so companion documents can follow the renumbering). The cross-track plan is `docs/plans/2026-11-29-longevity-plan.md`. · **Status:** research and options for Tyler. This is not legal, tax or financial advice. Nothing in it changes code. It does not choose the business model: each decision in §9 has a recommended default, and Tyler decides.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* He has the budget to do this properly. The brief asks for funding models that fit "free, no ads, no accounts, no child data"; how comparable products sustain themselves; what Wonderlings costs to run; the gaps in this repository; and recommendations ranked by their impact on "blow up and last for years".
- **Companion documents:** `docs/plans/longevity/stores-and-compliance.md` (store rules, COPPA detail, hosting costs, entity, voices; cited as *stores* with its IDs, e.g. *stores D2*) and `docs/plans/longevity/languages.md` (cost per language; cited as *languages §7*). This document builds on them and does not repeat them.
- **IDs:** money rules **M1–M8**, gaps **SG1–SG18**, recommendations **SR1–SR14** (SR6b added), decisions **SD1–SD15**. Revision 3 keeps every revision-2 ID and only appends.
- **Evidence labels:** **(S)** taken from a web-search summary of the named page, which usually quotes the primary source; check the page itself before relying on it. **(R)** seen in this repository, with a file and line. **(U)** unverified: my estimate, my arithmetic or my reading.
- **Method limits:** this session could not open pages directly. `ies.ed.gov` and `www.nsf.gov` failed to resolve here, as they did in the first draft, so every external fact is (S). Before applying for any grant, someone must read the solicitation itself; those two hosts need to be allowed in the session's network settings for that. The brief allows one file, so the interactive cost-model notebook that `CLAUDE.md` asks for is specified in §11 and not built.
- **What this revision changed:** the first draft (commit `071e612`) was re-checked fact by fact. §10 lists every correction. The largest are: the SBIR rules now confirm that a nonprofit cannot be the awardee; Google Ad Grants has a "Smart campaigns" route with no conversion-tracking duty; the 2025 COPPA amendments left contextual advertising legal and did not write the school-consent exception into the rule; and the default for the legal structure (SD1) moved from "LLC, nonprofit some day" to "LLC now, a founder-funded nonprofit owns Wonderlings by the end of 2027", because Tyler can fund it himself.

---

## 1. Summary

1. **Wonderlings can stay alive on almost no money, and that is rare.** It has no servers, no accounts and no analytics, so no bill grows with each child. Store installs cost Lundeen Labs no bandwidth (*stores* §2.9). The fixed cost is about **$1.5k–$5k a year** once CI or a build Mac, code signing, insurance and entity filings are counted (U, §6.1; the second revision's $125–$500 left these out). The one cost that grows with players is web bandwidth for narration. A flat-cost or free-egress host brings it close to $0, **provided the app and its audio stay on one hostname**: the CSP (`connect-src 'self'`, `media-src 'self'`) and the privacy e2e forbid a second origin (R: `vite.config.ts`, `e2e/privacy.spec.ts`; §6.1). **Keeping the running cost this low protects the game more than any income stream.**
2. **The real cost is people.** Content (14 lands, 84 activity kinds planned), voices, art, languages, yearly platform updates, support and legal work need people. Keeping the game alive takes about a quarter to half of one person, roughly **$30k–$80k a year**. Growing it takes 3–5 people, roughly **$400k–$900k a year**. Both are U, orders of magnitude rather than quotes.
3. **Tyler's own money is the strongest funding source Wonderlings has, if it is made durable.** Grants and licences take one to two years to arrive and can stop overnight (§1.5). A written multi-year commitment, money set aside for it, and a structure that keeps that money tied to the mission do more for "stay around for years" than any outside source. The precedent is **Bedtime Math**: a free early-math app from a 501(c)(3) founded and funded by Laura Overdeck. A founder-funded, academically run randomized trial (University of Chicago, paid for by the Overdeck Family Foundation, testing the research app *Bedtime Learning Together*) was published in *Science* in 2015; its interpretation was contested in a published comment whose reanalysis "failed to find strong evidence for the efficacy" (Frank 2016, doi 10.1126/science.aad8008), and the authors stood by their conclusions (S). The lesson is twofold: founder money can pay for a real trial, and the full record, disagreement included, should be published (M7). §5.1 and SD13.
4. **Every comparable that lasted pairs a free product for children with something else that pays.** That is a donor base, a paid product for adults or institutions, a charity's other business, or a commercial parent company.
   - **Khan Academy Kids:** free, no ads, no in-app purchases; the app "is, and will always be, available at no cost to both families and teachers". Donors pay for it; districts pay **$5 per student per year** for teacher tools, reporting, assessment and training (S).
   - **MIND Education (ST Math):** about 65% of revenue from program services (school licences); corporations pay for districts' access; Utah pays through a statewide grant (S).
   - **Sesame Workshop:** 46% distribution fees and royalties, 18% licensing, government grants about 4.9% in 2023 (S).
   - **Starfall:** a $35/year home membership pays for the free reading program (S). **Teach Your Monster to Read:** free on the web; the paid tablet app funds the Usborne Foundation charity's work (S).
   - **ScratchJr:** built with an NSF grant, kept running by Scratch Foundation donors (S). **onebillion:** a charity that shared the Global Learning XPRIZE, $5M plus $1M as a finalist (S).
5. **Government money is useful for big one-off steps and dangerous as a base.** The Education Department ended PBS KIDS' Ready To Learn grant on 2025-05-02. PBS KIDS lost about $20M a year and cut its team by 30%. Congress rescinded CPB's federal money, and CPB voted to dissolve, planning to stop operating in January 2026. A smaller FY2026 Ready To Learn competition ran in May 2026, and the President's FY2027 budget proposes no funding for it. SBIR itself lapsed for six months (2025-10-01 to 2026-04-13). IES ran no new research competitions in FY2026 after losing about 90% of its staff. (All S.)
6. **ED/IES SBIR is the best-fitting government money, but only for a company.** Phase I is $250k for 8 months; Phase II is $1M over 2 years; about 10–15 Phase I awards are made from 175–275 proposals a year (S). The expected value of one Phase I proposal is roughly **$10k–$21k** (U: the award rate times $250k). NSF SBIR Phase I is up to $305k and Phase II up to $1.25M; the next full-proposal window is 2027-03-04 after an invited pitch (S). SBIR goes only to a for-profit small business, at least 51% owned by US citizens or permanent residents; a nonprofit cannot be the awardee (S). Any research with children must run in a separate, consented study build, never in the public app (§5.5).
7. **COPPA, as amended in 2025, makes the safe path clear.** Targeted advertising now needs a separate parental opt-in. Contextual advertising is still legal under the "support for internal operations" exception, with a new notice duty. The school-consent route was **not** written into the rule and rests only on FTC guidance that can change (all S). So "COPPA-compliant ads" exist, and Wonderlings refuses them by choice (Non-negotiables, Apple 1.3). Any classroom feature must work without schools consenting for parents, which means no Lundeen Labs server ever holds student data (§3).
8. **Schools can pay for adult tools while every child plays free.** A flat per-school **Classroom Kit** (teacher guides, printables, training, deployment help, the privacy and accessibility paperwork) fits every rule. Flat pricing avoids counting students. Districts fund Khan Kids from Title I–IV-A (S); ESSER is gone; Title II-A and IV-A were roughly flat for FY2026 at about $2.19B and $1.38B (S, pre-enactment figures). States such as Utah pay for approved math software and require in-person teacher training from vendors (S).
9. **A nonprofit is the stronger long-run home; an LLC is the faster start.** The LLC is needed now for the stores (*stores* D2) and keeps SBIR open. A 501(c)(3) gives up SBIR. In return it locks **the proceeds** to the mission (not the product: a nonprofit can sell its assets, as the edX nonprofit sold edX to 2U for $800M in 2021, S; explicit mission locks are needed, §5.1), makes Tyler's **cash** gifts tax-deductible (a gift of his own copyrights is deductible only at cost basis, near zero, U: counsel; §5.3a), unlocks donations inside both stores, the Apple fee waiver, most foundations, and Google Ad Grants. **Ad Grants is weaker than the second revision said:** its tracker-free route rests on Smart campaigns, which Google is phasing out (no new Smart campaigns through the Google Ads API from 2026-08-03; S: Google Ads developer blog 2026-06-23), and reports of the option disappearing from grant accounts exist (S). A nonprofit is also outside COPPA's definition of "operator" if exempt from the FTC Act, so the pledge must promise to follow COPPA anyway (§3, SG18). **Recommended default (SD1):** confirm whether the LLC exists; keep or form it for the store launch, **write the Free Forever pledge now but publish it only after the name clears** (SG17), and move Wonderlings into a founder-funded 501(c)(3) during 2027 with explicit mission locks, aiming for public-charity status under 509(a)(2) if possible, unless Tyler decides to chase SBIR first.
10. **Open-sourcing the engine would help trust, translations and survival; a cleared, registered trademark would be the real protection, but the name is not cleared yet.** Spritebox LLC (maker of Lightbot) has a pending MATHLINGS application in Class 41 filed 2026-04-09 (S: markinton.com, re-checked by search; TSDR not read). Until an attorney clears it, every public-facing step waits (SG17, *stores* D1). Today's licence is view-only, all rights reserved (R: `LICENSE`). Copies with ads can only be stopped by a registered trademark ($350 per class at the USPTO, S) and art that Lundeen Labs owns. Purely AI-generated art has no US copyright (Copyright Office Part 2, 2025; *Thaler* certiorari denied 2026-03-02, S), and the lands and cast are painted with a local Qwen-Image model (R). Human-authored model sheets for the core cast fix that. The same question applies to the AI-assisted code (every commit carries a Claude co-author line, R), so a chain of assignment and a note of human authorship come first (SG16).
11. **The biggest gaps are not about money.** The inputs needed to rebuild the voices and art live on one Windows drive (`E:/tools`, `E:/tmp/sprites-raw`), and the rendered narration is not in git (R). Tyler is the only signer and key-holder (R). There is no evidence plan, and evidence is what opens foundations, districts and the press. There is no written funding commitment. The name is not cleared. Fixing these five matters more than any new revenue.

---

## 2. What "free" has to mean: the rules for money

These rules come from the Non-negotiables in `CLAUDE.md`, the store rules (*stores* §2.1–2.2), the FTC's record on children's apps (*stores* §2.3; `docs/research/engagement-ux.md` §3.6, R: lines 245-260) and §3 below. Every option in §5 is tested against them.

| # | Rule | Why |
|---|---|---|
| M1 | **Money comes only from grown-ups and institutions.** A child's action never earns or costs money. | Non-negotiables; Apple 1.3 and Google Families (*stores* §2.1–2.2) |
| M2 | **Nothing a child can see or do is ever behind a payment.** That covers every land, activity, language, voice, reward and future content. | "Mastery-gated, never coverage-gated"; no have-and-have-not classrooms (the Prodigy criticism, R: `docs/research/competitors.md:18`) |
| M3 | **No payment screen outside the parental gate, and no prompt that sends a child to fetch a parent.** | Apple 1.3 puts purchases behind a parental gate (*stores* §2.1); FTC dark-pattern cases (R: `engagement-ux.md:249-251`) |
| M4 | **Child data is never the price.** The public app never transmits anything about a child. No funder, sponsor, grant, partner or researcher gets data from the public app; research data comes only from a consented study build, or from a file a grown-up carries to a research partner after typing a study code from a signed consent form, never to Lundeen Labs or a funder (revision 3, reconciled with *evidence* §5.4 and D12). | COPPA's "not collected" holds only while nothing leaves the device (*stores* §2.3); 2025 separate-consent rule (§3); "Data Not Collected" labels (*stores* D11) |
| M5 | **No sponsor brand, logo, product or mascot on any screen a child uses.** | Apple 1.3 bars third-party advertising in Kids apps (*stores* §2.1) |
| M6 | **One-time payments, not auto-renewal.** A subscription, if one ever exists, gets one-tap cancel and a plain statement of what renews. | FTC v. Age of Learning (ABCmouse), $10M, 2020; ROSCA still enforced after the click-to-cancel rule was vacated, and the FTC published an advance notice of new negative-option rulemaking on 2026-03-13 (S: Covington, Steptoe), so the rule may return |
| M7 | **Funders never buy claims.** Wonderlings describes its design, not its outcomes, until a study exists. Any public promise ("free until 2036") must be backed by money that exists. | FTC Act §5 (*stores* R12) |
| M8 | **No money path adds a third-party SDK to the child app.** Payments use the stores' own billing; donations happen on the website; nothing in the app phones a vendor, **including from native code**: the CSP and privacy e2e cover only the WebView, so a native IAP plugin such as RevenueCat would phone its vendor unseen. Only plugins that talk directly to StoreKit or Play Billing are allowed, with a native egress check each release (*stores* §7.3). | The FTC's kids' app cases turn on vendors' code: HyperBeard (ad trackers), Apitor (a third-party SDK collecting location, $500k penalty suspended, 2025) (S); `connect-src 'self'` is already the app's CSP (R: `vite.config.ts:11-23`) |

A quick test for any new idea: would it still feel right if a child, a parent, a teacher and a journalist all watched it happen?

---

## 3. COPPA as amended in 2025: what it means for each way of paying

The FTC finalized the amendments on 2025-01-16; they were published on 2025-04-22 (90 FR 16918), took effect on 2025-06-23, and most duties applied from 2026-04-22 (S). *Stores* §2.3 covers the rule in full. This table covers only how it bears on money.

| Funding idea | What the amended rule says (S) | Consequence for Wonderlings |
|---|---|---|
| **Targeted (behavioural) advertising** | Disclosing a child's personal information to third parties needs a **separate** verifiable parental consent unless the disclosure is "integral" to the service; targeted advertising is the FTC's main example of a non-integral disclosure (Latham, Jones Day; FTC Chair's statement). | Legal only with a consent flow Wonderlings would have to build, store and audit. Breaks M4, M5 and the Kids Category. Never. |
| **Contextual advertising** | The FTC declined the 2024 proposals to restrict it. Persistent identifiers may still be used for contextual ads under the "support for internal operations" exception, with a new notice describing those operations and how identifiers are kept from profiling (Venable, Fenwick, Perkins Coie). | A "COPPA-compliant" ad network is a real, legal option, and some kids' apps use it. Wonderlings refuses it because of the Non-negotiables and Apple 1.3, not because the law forbids it. The pledge should say so in those words, since parents will meet "COPPA-safe ads" elsewhere. |
| **Analytics to show funders reach** | Persistent identifiers used beyond internal operations need consent; operators that collect must publish a written retention policy and run a written security program (Hunton, White & Case via *stores* §2.3). | Report reach from store dashboards and website request counts only (*stores* D11). Never add app analytics to satisfy a funder. |
| **Schools paying, with schools consenting** | The 2024 proposal to write the school-authorization exception into the rule was **not finalized**; the FTC said it would wait for the Education Department's FERPA rulemaking and keep enforcing its existing guidance (IAPP, K12 Dive). Commentators note the FTC could withdraw the exception by revising its FAQ (S). | A school product must not depend on schools consenting for parents. Keep every classroom feature device-to-device with no Lundeen Labs server (§5.6), so there is no collection to consent to. |
| **Research for a grant** | Collection by a researcher is collection; consent and IRB rules apply to whoever collects. | Studies run only in a separate study build, collected by a university partner under parental consent and child assent (§5.5). The public app never changes. |
| **Donations, Supporter purchases, school invoices** | COPPA covers children's information. A payer is an adult. | Fine, if the purchase or donation never links to a child's play (M4). Store IAP hides the payer's identity from Lundeen Labs (U: standard store behaviour). |

**A nonprofit is not a COPPA "operator" (revision 3).** 16 CFR 312.2 says the definition of operator "does not include any nonprofit entity that would otherwise be exempt from coverage under Section 5 of the Federal Trade Commission Act" (S: Cornell LII text, unchanged across editions). Moving Wonderlings into a 501(c)(3) (SD1) could therefore take it outside federal COPPA. That must not read as an escape hatch: the pledge (SR1) says **"Wonderlings follows COPPA as amended, and the App Store Kids Category and Google Play Designed for Families rules, whatever its legal form."** State children's privacy laws and the store rules still apply; ask Counsel which state laws reach a 501(c)(3) (SG18).

**Federal law still moving (S):** COPPA 2.0 (protections to age 16) passed the Senate unanimously on 2026-03-05 and stalled in the House; the House passed its KIDS Act package, which folds in KOSA, on 2026-06-29; reports up to July 2026 show neither enacted. Status since then: U. Neither changes the advice here, because Wonderlings collects nothing.

---

## 4. How comparable products stay free

### 4.1 Findings

| Product | Who pays | Numbers (S unless marked) | Lesson for Wonderlings |
|---|---|---|---|
| **Khan Academy Kids** (ages 2–8) | Donors pay for the app; schools pay for adult tools | App: "no subscription, no ads, and no in-app purchases"; it "is, and will always be, available at no cost to both families and teachers, with no in-app advertising". Schools and districts: **$5 per student per year** for teacher tools, reporting, PreK assessment, professional learning, an implementation manager and support; paid partnerships are aimed at 200+ students; publicly funded PreK gets it free for 2026–27 and 2027–28; districts most often pay from Title I, II, III or IV-A. Khan Academy, FY ending June 2025: **$117.5M revenue, 77% contributions, 18.9% program services** (Form 990 via impala.digital). | The closest model. Its "will always be" sentence is the pledge precedent for SR1. Its donor base is out of reach for now. |
| **Duck Duck Moose → Khan** | A nonprofit took over a paid kids' studio | 2016: joined Khan Academy for **$1**; its **21 apps** became free; **Omidyar Network gave $3M** to start the early-learning work; the team built Khan Academy Kids (TechCrunch, EdSurge). | A succession path that keeps a kids' app free and keeps its team (SD9). |
| **Bedtime Math** | Its founder's family foundation | A 501(c)(3) founded by Laura Overdeck, who chairs the Overdeck Family Foundation; the app is free. A University of Chicago study of it appeared in *Science* (2015-10-09), funded by the Overdeck Family Foundation; the authors declared no financial interest in Bedtime Math; a follow-up reported lasting effects (UChicago, Brookings, JHU). | **The model closest to Tyler's position:** a founder pays, a nonprofit holds the app, and an independent study builds credibility. |
| **PBS KIDS** | Federal grants (until 2025), CPB, named funders | Ready To Learn terminated 2025-05-02 (reported as about $23M); PBS KIDS calls it a **$20M annual loss** and cut its team by **30%**; the last Ready To Learn series premiered in February 2026 (CPB, Prospect). CPB's federal money was rescinded (P.L. 119-28); its board voted to dissolve, with operations to end in January 2026. A new FY2026 Ready To Learn competition was published on 2026-05-14 (91 FR, 2026-09716); the House bill carried $31M; the FY2026 Labor-HHS-Education law was signed 2026-02-03 (P.L. 119-75); the final RTL amount is U. The President's FY2027 budget proposes no RTL money (protectmypublicmedia.org). PBS KIDS shows **funder acknowledgements** in its apps. | Public money can vanish in a day and come back smaller. Named funder credits have a long precedent. |
| **Sesame Workshop** | Distribution, licensing, philanthropy | 2025 audited mix: **46% distribution fees and royalties, 18% licensing, 4% corporate**, and on the FY2025 page foundations 17%, individuals 6%, government 5%, so philanthropy is about 23% (sesameworkshop.org, S). Government grants were about **4.9%** of revenue in 2023. The HBO deal ended; about 20% of staff were laid off; a Netflix and PBS KIDS co-distribution deal followed in 2025 (Current, Fortune). | Even the best-known children's nonprofit lives on licensing its characters. That needs characters Lundeen Labs owns (SR9). |
| **ST Math / MIND Education** | Schools pay licences; corporations and states fund access | Program services **$21.26M (65.3%)**, contributions $7.81M (24.0%) in one Form 990 year (ProPublica). Corporate funders paid for district access (Boeing, Hyundai, the Cisco Foundation's $250k for 4,000 Arizona students, Verizon). **Utah's STEM Action Center** has funded ST Math and other approved math software in schools since 2016, and required vendors to give in-person teacher training at each school before payment; the grant reopened in 2026 (stem.utah.gov, KQED). | "Sponsorship without ads": sponsors and states pay for access and training and never appear in the game. |
| **Starfall** | Home and school memberships | A publicly supported 501(c)(3) whose memberships are tax-deductible (help.starfall.com, S; the "since 2015" date is unverified, U), a working model for 509(a)(2) (§5.3a); **$35/year** home membership; "members fund the free Learn-to-Read program" (starfall.com). | A membership can fund a free core for decades. Starfall's unlocks content, which M2 rules out. |
| **Teach Your Monster to Read** | A charity's paid app | Run by a subsidiary of the Usborne Foundation (charity 1121957); free on computers; the phone and tablet app is paid "and helps fund the project"; made free worldwide during the COVID school closures (teachyourmonstertoread.com). | A paid app is a paywall on the device most children use; it breaks "free" in the store listing. Shown so Tyler can reject it knowingly. |
| **ScratchJr** (ages 5–7) | NSF grant to build, donors to maintain | Built under NSF DRL-1118664 (another source: DRL-1118682); the Scratch Foundation pays for its development; a $75k Kickstarter paid for the port (BC, Scratch Foundation, NSF). | Research grants build version one; donors keep it running; crowdfunding pays for one milestone. |
| **onebillion** | Prize money, development partners | Shared the Global Learning XPRIZE in 2019: **$5M** plus **$1M** as a finalist; free maths and reading software; an England study of its maths apps was funded by the Education Endowment Foundation (onebillion.org, TechCrunch). | Prizes and evaluation funders back free early-math software built for reach. |
| **Curious Learning** | Donors; open finances | A 501(c)(3) that localizes free, open-source literacy apps in 50+ languages; its ledger is public on Open Collective; one Ukrainian campaign cost **$0.12 per download** (Open Collective, EdTech Hub). | Languages plus open source plus transparent books is a fundable story. |
| **Duolingo ABC** (ages 3–7) | A public company | Listed as free, "Kid-Safe & Ad-Free", no purchases (App Store, 2026-04). That Duolingo's subscriptions pay for it is my inference (U); one aggregator mentions subscription tiers (U). | Free as a halo for a commercial parent; out of reach unless acquired, which is itself a trust risk. |
| **GCompris** (since 2000) | Volunteers, KDE, donations | AGPL-3.0; small Windows and macOS unlock fee dropped in **2020**; donations "pooled back into development" (dot.kde.org). | Open source plus community can last 25 years on very little money. |
| **Kolibri / Learning Equality** | Large grants plus sponsors | **Google.org $5M over 3 years** (2017); Hewlett general support; GitHub Sponsors. | Funders back offline-first, open education. Wonderlings is already offline and collects nothing. |
| **Zearn** (from repo research) | Schools | "Free for teachers… paid school/district tiers add admin/reporting/PD" (R: `docs/research/competitors.md:52`). | Paid adult tools on top of free classroom use. |

### 4.2 The pattern

- **Free for children works when something adult-facing pays.** None of these products earns money from children's play.
- **Every lasting example has more than one source of money.** PBS and Sesame show what happens when one source dominates and then leaves.
- **Funders pay for access, training, research, languages or new platforms** and stay off the children's screens (MIND's sponsors, PBS credits, ScratchJr's Kickstarter).
- **Nonprofit ownership is the norm among the trusted ones** (Khan, Bedtime Math, Sesame, Starfall, Scratch, onebillion, Curious Learning, MIND). Duolingo ABC is the exception, and it rides on a public company.
- **Credibility comes from an independent study,** usually paid for by a foundation (Bedtime Math, onebillion, ST Math).

```mermaid
flowchart LR
  subgraph Pays ["Who pays: adults and institutions only"]
    T["Tyler: anchor funding"]
    F["Foundations and prizes"]
    G["Grants: SBIR (company) or IES research (via a university)"]
    S["Schools, districts, states"]
    P["Sponsors"]
    D["Families: donations, Supporter purchase"]
  end
  subgraph Buys ["What the money buys"]
    O["Running costs and maintainers"]
    C["New lands, languages, voices, art"]
    K["Classroom Kit and training"]
    E["Independent study"]
  end
  Child["Every child: the whole game, free, offline, nothing collected"]
  T --> O
  T --> C
  F --> E
  F --> C
  G --> E
  G --> K
  S --> K
  P --> C
  P --> K
  D --> O
  O --> Child
  C --> Child
  K -.->|teachers bring classes| Child
  E -.->|evidence brings schools and press| S
```

---

## 5. Funding options, each tested against §2 and §3

### 5.1 Tyler as anchor funder, made durable (the base case)

- **What it is:** Tyler pays, as today, but in a form that outlasts his attention and survives an exit.
  1. **A written commitment:** a number of years and a yearly floor, for example "Wonderlings is funded through 2036 at Tier 1 or better" (§6.3). Published only when the money is set aside (M7).
  2. **Money set aside:** a separate account or, once it exists, the nonprofit's reserve. Arithmetic (U): Tier 1 for 10 years is **$300k–$800k**; a perpetual Tier 1 at a 4% yearly draw needs **$750k–$2M**; the fixed costs alone for 10 years are **$1.25k–$5k**.
  3. **A structure that locks it to the mission.** Correction (revision 3): nonprofit status locks the **proceeds** of a sale to charity, **not the product**. In 2021 the edX nonprofit (Harvard and MIT) sold essentially all of edX's assets to the for-profit 2U for $800M; the nonprofit, now Axim Collaborative, kept the cash, and 2U filed for bankruptcy in 2024 (S: Harvard Magazine 2021-06, EdSurge 2024-09-13). So the mission needs explicit locks, each on the Q1 2027 counsel agenda:
     - articles or bylaws that bar transferring the Wonderlings IP except to another 501(c)(3) bound to the pledge;
     - a restricted-gift or reversion clause in Tyler's IP donation (the IP returns, or goes to a named steward, if the pledge is broken);
     - an irrevocable fallback that releases the code and curriculum under SD4's licences if a sale is ever approved (SD9).
     An LLC can be sold too; its lock is an operating agreement that bans ads and child data, ideally with the mission-control share held by a nonprofit or a trustee (§5.3a).
- **Tax (U, counsel; expanded in §5.3a):** **cash** gifts to a 501(c)(3) are generally deductible within limits; a gift of Tyler's own copyrights is deductible only at cost basis (near zero). Money spent through an LLC is a business cost only if the LLC has a profit motive, which a revenue-free app pledged to stay free may fail (hobby-loss test, U). A charity funded mainly by one founder may fail the **public support test** (at least 33⅓% of support from the public, with each large donor counted only up to 2% of total support, S: The Tax Adviser) and be classed as a **private foundation**. A **private operating foundation** can run its own program directly and qualifies through an assets, endowment or support test (S: IRS). Bedtime Math shows the founder-funded nonprofit route works in early math (S).
- **Fit:** meets every rule. **Risk:** still depends on one person unless SR2 and SD9 add a second key-holder and a successor.

### 5.2 Grown-up "Supporter" purchase, tips and donations

| Path | What the rules say (S) | Fit |
|---|---|---|
| **In-app purchase (iOS)** | Apps "may use in-app purchase currencies to let customers tip" developers or digital content providers (3.1.1). Developers report rejections for an external "Tips" link (Apple forums). Small Business Program: 15% under $1M. | Allowed behind the parental gate (M3), unlocking nothing a child sees (M2). |
| **In-app purchase (Android)** | Digital goods use Play billing; $25 one-off registration; 15% on the first $1M a year. Play billing may **not** be used for tax-exempt donations: a tax-exempt organization submits proof (for example an IRS determination letter) through the Advance Notice Form; anyone else must remove the donation feature or sell through Play billing. A new fee table for US, UK and EEA transactions starts 2026-06-30 (seen only in part; check). | As iOS. |
| **Nonprofit donations inside the app** | Apple 3.2.1(vi): approved nonprofits may fundraise in their own apps with Apple Pay; unapproved fundraising is rejected under 3.2.2. | Needs 501(c)(3) status (§5.3). |
| **Web** | No store rules; any processor. | Adults only, so outside COPPA. The privacy policy covers payer data; no payer is ever linked to a child (M4). |
| **GitHub Sponsors** (if open-sourced) | No GitHub fee on sponsorships from personal accounts; up to 6% from organization accounts. | Fits developers and companies who value the engine (§5.8). |
| **Link out from the app** | The Kids Category allows links out only behind a parental gate (*stores* §2.1); US external-link commission is still in court after *Epic v. Apple* (S). | Not worth it. Use the website for money, outside the app. |

**Revision 3: why the default is now no in-app purchase at all.** Any StoreKit or Play Billing product puts an **in-app purchase label on the store listing**: Apple has shown "Offers In-App Purchases" next to the price since 2013, and Google Play shows an in-app purchases label (S: MacRumors 2013, Techlicious). After the 2014 EU consumer action, Google stopped calling games with IAP "free" in the EU, and the Android manifest declares `android:appCategory="game"` (S: GamesBeat, TechCrunch 2014-07-18; R: CLAUDE.md mobile note). That label sits next to the main trust claim, "free, no purchases", which §4.1 praises in Khan Kids ("no subscription, no ads, and no in-app purchases"). Against it: about $8.5k a year (below) and the lost Apple fee waiver. **Default: no store billing products of any kind.** Grown-ups give on the website. In-app donations come only after nonprofit approval, through routes that are not IAP (Apple 3.2.1(vi) Apple Pay fundraising; Play donations validated through the Advance Notice Form), and only after each store confirms how donations are labelled.

- **What a supporter gets (never anything for the child):** a thank-you note on the website and a printable certificate. **No early access to anything** (revision 3: "early access to printable kits" put child-facing material behind a payment, against M2). A public supporters' map is a later idea that needs adult data and a privacy review.
- **Revenue, illustrative (U):** families × share who pay × price × 0.85. For example 100k families × 1% × $10 × 0.85 ≈ **$8.5k a year**. No reliable conversion rate for no-pressure tip jars was found; assume low.
- **Side effect:** Apple's fee waiver needs a nonprofit, school or government entity that is not an individual or single-person business and does not sell digital goods through its apps (S). A Supporter IAP would give up the $99 waiver; the bigger cost is the listing label above.
- **The spec line:** the design spec plans "a single flat, parent-purchased family unlock behind the parental gate" (R: `docs/superpowers/specs/2026-05-28-wonderlings-design.md:35, 268`). If it opens anything for the child, it breaks M2 and the word "free" in every listing. Decision SD3.

### 5.3 Structure: LLC, 501(c)(3), fiscal sponsor, or both

| | **LLC (for-profit)** | **Own 501(c)(3)** | **Fiscal sponsor** |
|---|---|---|---|
| SBIR (IES, NSF) | **Eligible:** for-profit, US place of business, 500 employees or fewer, at least 51% owned by US citizens or permanent residents (S: eCFR 13 CFR 121.702, NIH, SBIR.gov) | **Not eligible** as the awardee; can be an STTR research partner or subcontractor (S: DOE, SBIR.gov) | Not eligible (U) |
| A for-profit owned by the nonprofit | n/a | Probably not SBIR-eligible: the ownership chain must run to individuals or business concerns owned by them (U: inference from the rule; ask the agency) | n/a |
| IES research grants (evaluations) | Past cycles allowed for-profits (S) | Past cycles allowed nonprofits and universities (S); FY2027 84.305A notice expected around December 2026 (S) | Via a university partner (U) |
| Apple developer fee | $99/year | Waivable if no digital goods are sold (S) | n/a |
| Donations inside the apps | Tips through IAP only | Apple Pay fundraising (approved nonprofits); Play donations outside billing (validated) (S) | Unclear (U) |
| Google Ad Grants (up to $10k/month search ads, S) | No | **Yes.** Standard accounts need conversion tracking (at least one conversion a month) and a 5% click-through rate; accounts using **only Smart campaigns** are exempt from both (S: Google setup guide). **Revision 3:** Smart campaigns are being phased out: no new Smart campaigns through the Google Ads API from 2026-08-03 (S: Google Ads developer blog, 2026-06-23); an Ad Grants community thread reports the Smart option disappearing from about half of one manager's grant accounts, and a grants specialist reports "Performance Max for Grants" (S, unofficial and conflicting). Performance Max optimizes toward conversion goals and so needs a conversion signal (U). Assume the tracker-free route may be gone by 2027. | Some programs (U) |
| Most foundation grants | Harder; many give only to charities (U) | Yes | Yes |
| Tax-deductible gifts, including Tyler's | No | **Cash** gifts yes, within limits; his own copyrights only at cost basis (§5.3a, U: counsel) | Yes |
| Can be sold | Yes, and buyers bring pressure to earn money | **Yes: the assets can be sold; only the proceeds stay charitable** (edX to 2U, $800M, 2021, S). Needs the explicit locks of §5.1 | n/a |
| Trust signal | Needs a public pledge | Strong (Khan, Sesame, Starfall, Scratch, Bedtime Math) | Good |
| Cost and effort | Low | Form 1023 **$600**, or 1023-EZ **$275** if receipts ≤ $50k and assets ≤ $250k (S: IRS); a board; a public Form 990; private-benefit limits (U) | **HCB: 7% of incoming funds**, aimed at teen-led projects (S) |
| Durability | Ends with the owner | Survives the founder | The sponsor can fail: Open Collective Foundation dissolved on 2024-12-31 (S) |

- **The trade, in one line:** an LLC keeps SBIR (expected value about $10k–$21k per Phase I proposal, U) and flexibility; a 501(c)(3) gives permanence, deductibility, Ad Grants, store donations and foundation access. With Tyler able to fund the work, the nonprofit's gains are larger (U: my judgement).
- **Combining both:** an LLC that builds and sells school kits, beside a nonprofit that owns the pledge and receives gifts, is possible, but related-party deals and private benefit need counsel (U). Simplest version: the nonprofit owns Wonderlings; the LLC dissolves or works for it under contract.
- **Ad Grants and the no-tracker promise:** run Smart campaigns only while Google offers them. If they are gone (likely by 2027), the choice is a disclosed conversion signal for adults on a **separate marketing domain**, never on the app's origin, or skipping Ad Grants (SD7). Free channels come first either way (SR6b).

### 5.3a Tax and structure: the counsel agenda (revision 3)

The second revision called Tyler's gifts deductible and said related-party deals "need counsel". The questions that decide SD1 are more specific (all U: counsel; sources are search summaries):

1. **Gifts of IP.** Under IRC 1221(a)(3) and 170(e)(1)(A), a creator's own copyright is ordinary-income property, so donating it is deductible only at **cost basis, near zero** (S: GMU Law Review; Drennan, Florida Tax Review). Only **cash** gifts are meaningfully deductible.
2. **2025 law changes.** The One Big Beautiful Bill Act (P.L. 119-21) adds, from 2026, a floor of 0.5% of AGI on itemized charitable gifts and caps the value of itemized deductions at 35% for the 37% bracket (S: Thomson Reuters, GT Law).
3. **Private foundation rules.** A charity funded mainly by Tyler is likely a private foundation, which brings: **self-dealing** (IRC 4941 covers sales, leases, services and pay between the foundation and Tyler or entities he controls, so "the LLC works for it under contract" needs real analysis); **excess business holdings** if the foundation owns the LLC; the net investment income excise tax; the payout rule (non-operating) or, for a **private operating foundation**, the **income test** that every operating foundation must meet in addition to an assets, endowment or support test; and lower AGI limits for gifts to non-operating foundations.
4. **A public-charity route the second revision missed: 509(a)(2).** Receipts from related activities (Classroom Kit and training fees) count as public support, each payer up to the greater of $5,000 or 1% (S: 26 CFR 1.509(a)-3). With school revenue this may keep Wonderlings a public charity, which keeps donor-advised-fund grants and avoids the private-foundation rules. Starfall describes itself as a publicly supported 501(c)(3) whose memberships are tax-deductible (S: help.starfall.com), a working example.
5. **Middle paths to weigh in SD1:** a **public benefit corporation**; an **LLC whose operating agreement bans ads and child data** with the mission-control share held by a nonprofit or trustee (a for-profit stays SBIR-eligible, U); and a **donor-advised fund** holding Tyler's reserve now (irrevocable, deductible now; DAF grants go mainly to public charities, U).
6. **Does the LLC exist?** The repo assumes "Lundeen Labs LLC" (*stores* D2), `LICENSE` names Tyler personally, and `docs/deployment/family-test.md` says there is no Apple Developer account yet. If no LLC exists, weigh forming the nonprofit corporation first (a D-U-N-S number and store organization accounts can follow) against forming the LLC and transferring twice.
7. **Chain of assignment.** Code, art, curriculum and voices move from Tyler to the selling entity, and again if a nonprofit takes over (*stores* G19, SG16).

### 5.4 Government grants for a company (SBIR)

| Program | Amounts (S) | Timing (S) | What matters here | Fit |
|---|---|---|---|---|
| **ED/IES SBIR** | Phase I **$250k**, 9 months under the FY2026 rules for Phase IA and IB (S; revision 3, the second revision said 8); Phase II **$1M**, 2 years; Direct-to-Phase-II $1M; FY2026 Phase I awardees may apply for a $1M Phase II in 2027 (S) | FY2026 solicitations opened 2026-04-30 and closed 2026-06-29. No FY2027 SBIR notice found yet; past years opened in winter or spring (U). Typically 175–275 Phase I proposals and 10–15 awards; 2025 made 26 awards (16 Phase I, 8 Phase II, 2 Direct-to-Phase-II), across education and special education. | Education technology for schools; a real commercialization plan (the Classroom Kit); Phase I prototype testing and Phase II evaluation with students and teachers. Wonderlings' accessibility work fits the special-education side (U: topic fit). | **Best fit for a company.** The study must be a separate consented build (§5.5). |
| **NSF SBIR/STTR (NSF 26-510)** | Phase I up to **$305k**; Phase II up to **$1.25M** over 24 months; about $210M expected in total | Invited Project Pitch first; windows 2026-07-27 and 2026-11-04 (passed), **2027-03-04**, 2027-07-07 | Technical risk and innovation; Learning and Cognition Technologies topic. Whether a K-2 learning game fits the relaunched deep-tech framing is U. Possible pitch: private, on-device adaptive learning (BKT, Elo, FSRS, no server). | Possible, uncertain. |
| **SBIR as a whole** | | Lapsed 2025-10-01; reauthorized by P.L. 119-83, signed 2026-04-13, through 2031-09-30 | From FY2027 agencies must cap proposals per firm; new $30M Strategic Breakthrough Awards; stricter foreign-risk checks. A new commercialization benchmark applies only to firms with more than 25 Phase II awards in five years (proposed; Federal Register 2026-09-02). | The six-month lapse is the warning. |

- **Expected value, recomputed (revision 3, U):** a Phase I proposal is worth about $10k–$21k on its own (award rate × $250k), but Phase I opens the $1M Phase II, which pays for the evaluation itself; counting a plausible Phase II conversion roughly doubles the expected value. Its non-money value is a funded study and the federal stamp. **PI rule:** SBIR requires the principal investigator to be primarily employed by the company during the award (U: check the solicitation); whether Tyler can meet it decides whether path (a) is real.
- **Obligations to accept before applying:** reporting, a commercialization plan that is real, federal accounting, SBIR data-rights rules (U), and the AI-authorship question of SG16 for data-rights claims. Write down beforehand the terms Wonderlings would refuse; a requirement for data from the public app is one (SG12).

### 5.5 Evidence and research money (open to a nonprofit through a partner)

- **IES research grants:** IES restarted research grantmaking in August 2026 after none in FY2026; about **$250M** across three tranches; the Education Research Grants competition (84.305A) is expected around December 2026; past 84.305A cycles allowed nonprofits, for-profits and universities (S). **From Seedlings to Scale (84.305J)** develops and scales solutions in phases; aggregators list a 2026-12-11 deadline and up to $500k, which the official notice must confirm (S/U).
- **How research stays compatible with M4 (study build):**
  - a **separate build** with its own app id, given only to enrolled classrooms;
  - IRB approval through a university partner, parental consent and child assent;
  - data goes to the researcher, de-identified at source, never to Lundeen Labs;
  - the public app never gains a network call, so "Data Not Collected" stays true.
- **Cheaper evidence first:** an ESSA Tier IV logic model from the design spec; Digital Promise **Research-Based Design** certification (2–4 hours to apply; a "modest submission fee" listed on its platform, $399 at launch; valid two years; it certifies design, not efficacy, S).
- **Evaluation funders:** the Overdeck Family Foundation paid for the Bedtime Math study (a contested result, §1 item 3); the Education Endowment Foundation paid for onebillion's (S).
- **Revision 3: the default for Tyler's money.** Tyler (or the nonprofit) pays an **independent evaluator** that holds the data and has guaranteed publication rights behind a written firewall from Lundeen Labs; foundations may co-fund; IES grants are upside, not the base (IES lost about 90% of its staff and ran no FY2026 competitions, §1 item 5). This is *evidence* D4 and ER12.

### 5.6 Schools, districts and states: paid teacher tools, free for every child

- **The offer, flat per school or per district rather than per student:**
  1. A teacher guide per land: lesson links, talk prompts, the CPA ladder, misconception notes from `player/diagnose`.
  2. **Free to everyone, at the same time (revision 3):** printable ten-frames, number lines, base-ten mats and story cards matching the boards. These are materials children use, so M2 puts them outside any payment; the paid kit never includes child-facing material and never gets it early.
  3. Training: a recorded course; live sessions for districts (Utah required in-person vendor training, S).
  4. Deployment help: Apple School Manager and Managed Play notes, shared-device erase (*stores* G14).
  5. The paperwork pack: ACR/VPAT, a pre-signed NDPA, a K-12 privacy one-pager (*stores* §8).
  6. Later, optional: a **classroom view** that reads each device's progress on the teacher's own device, by file or QR code, with no Lundeen Labs server and no child accounts. This is also the COPPA-durable design, because it never relies on the school-consent exception (§3).
- **Why flat pricing:** per-student pricing needs a student count and invites rostering. A flat price keeps student data out of the deal.
- **What is actually paid for:** training, implementation help, the paperwork pack and support. Khan Kids' $5 per student buys "class and school/district reporting, PreK Assessments, implementation manager" with Clever rostering (S), server-side student-data features Wonderlings refuses (SD6), so the comparable does not transfer directly. The replacement for reporting is the on-device QR class view (*evidence* §5.3), not a server dashboard.
- **Precedents:** Khan Kids $5/student for adult tools (S); Zearn's paid admin and PD tiers (R); MIND's licences at 65% of revenue (S); Utah's statewide grant (S).
- **Market (S):** ESSER spending ended in March 2026; districts are auditing and cutting subscriptions; Title II-A (~$2.19B) and IV-A (~$1.38B) look flat for FY2026 (pre-enactment table). A low flat price that fits Title I–IV-A, a local education foundation or a PTA suits this market.
- **Revenue, illustrative (U), now with the Title I share (revision 3):** about 63% of traditional public schools were Title I eligible in 2021–22 (S: NCES Digest 204.07), and SD6 makes the kit free for Title I through sponsors, so paying schools are the remaining minority. 200 paying schools × $300 a year = $60k a year assumes roughly 540 schools reached. **Validate demand for a kit with no reporting before counting on it**: a priced pilot in 10–20 schools. District and training contracts add more, slowly.
- **State programmes (revision 3):** Utah's evaluation links student software usage to growth ("students who use math learning software more than 30 minutes a week showed stronger gains", Student Growth Percentiles) and vendors meet "effective usage" standards (S: UEPC 2024-25 evaluation; vendor press release). That implies per-student usage reporting joined to assessment data and a minutes-per-week metric (U: grant terms not read). Such programmes are **compatible only if the state accepts teacher-carried or on-device evidence and no per-student usage feed**; Wonderlings never adopts minutes-per-week dosage targets.
- **Fit:** meets M1–M8 while no student data reaches Lundeen Labs.

### 5.7 Sponsorship without ads

- **What a sponsor can fund:** school access and training in a region (the MIND pattern); a language voice pack (*languages* §7); a new land; accessibility work; the open-source engine.
- **Where the credit appears:** the website and the grown-ups' area only ("Spanish voices funded by …"). Never on a child's screen (M5). PBS KIDS credits funders inside its apps (S), but Apple's Kids Category bars third-party advertising, so keeping credits behind the gate is the safer reading (U; counsel).
- **A written sponsor policy:** no editorial control and no claims (M7); no data (M4); no products, mascots or co-branded characters; no promotion aimed at children; the right to refuse sponsors that sell to children (U on the category list); published amounts.
- **Fit:** meets every rule while the policy holds. It is the most effective way to fund languages and Title I schools.

### 5.8 Open-sourcing parts

| Layer | Option | Why |
|---|---|---|
| Engine: `mastery/`, `interaction/`, `persistence/`, `player/`, `scenes/` | Apache-2.0 (patent grant) or MPL-2.0 (changes to these files stay open) | Anyone can inspect the privacy claims (*stores* R6: the CSP and the privacy e2e); researchers and districts can build on it; the engine survives anything. Public code is archived free by **Software Heritage** (S). |
| Curriculum data: the skill DAG, item generators, hints, misconception tags | CC BY-SA 4.0 or CC BY 4.0 | Teachers, translators and other projects can reuse it; translators can contribute (*languages*). |
| Name, characters, art, voices, story copy | **Proprietary, trademarked** | Copies with ads are stopped by trademark and the stores' "repetitive content" rules, not by a code licence (S). |

- **Risks:** (1) copies with ads; GPL-style licences do not stop ads (Shattered Pixel Dungeon stays distinct as the ad-free original, S); mitigations are registered marks (*stores* G1; USPTO $350 per class since 2025-01-18, $100 per class if the application misses the base requirements, S), art kept outside the licence, and an "official builds" page. (2) The art may not be protectable anyway: purely AI-generated material is not protected (USCO Part 2, 2025-01-29; *Thaler v. Perlmutter*, certiorari denied 2026-03-02, S), and the lands and animals come from local Qwen-Image (R: `docs/product/land-art-pipeline.md:3-5`). Fix: SR9. (3) Contributions need a CLA or DCO and a code of conduct.
- **Already compatible:** Chatterbox (MIT; retired since August 2026, *languages* §3.4), Atkinson (OFL), FluidR3 (MIT), GUT (MIT). **Not on this list (revision 3): the voices.** Each character is a clone of an identifiable volunteer LibriVox reader (R: `voice-credits.json` maps characters to `libritts_r_speaker` ids); LibriVox recordings are public domain and LibriTTS-R is CC BY 4.0, but neither licenses the readers' rights in their own voices, which Tennessee's ELVIS Act protects "whether or not it is the actual voice or a simulation" (S; *stores* §2.5). Commissioned or consented voices for the narrator and core cast are a prerequisite for the marketing push and for SR13 (*stores* D8) (R: `voice-credits.json`, `parent/ParentArea.tsx:162-165`, `docs/plans/specs/audio-music-sfx.md:573-580`).
- **Timing:** after the name clears and the marks are filed (*stores* D1).

### 5.9 Foundations and prizes

| Funder | What is known (S) | Fit |
|---|---|---|
| **Overdeck Family Foundation** | Early math and edtech grantees (ASSISTments $750k, HighScope $200k pilot in 2026); Q1 2026 $10.7M in 29 grants, Q2 2026 $16.5M, Q3 2026 $28.8M in 76 grants. **No unsolicited proposals**; open calls and invitations only; a contact form and newsletter. | On topic; it funded Bedtime Math's study. Reached through relationships and evidence. |
| **Heising-Simons Foundation** | An anchor funder of early math; no unsolicited proposals. | On topic; same route. |
| **Gates Foundation** | $1.1B over four years for K-12 math (2022); math "still a priority" in 2026; recent grants lean to systems, curricula and AI tools. | Less likely for a K-2 game; possible through partners. |
| **LEGO Foundation** | Learning through play; mostly invited grants and fellowships. | On thesis; relationships needed. |
| **Google.org** | Funded Kolibri with $5M (2017). | Possible for an offline, multilingual version (*languages*). |
| **Chan Zuckerberg Initiative** | Moved the bulk of its giving to its Biohub science work in November 2025; education continues as "point solutions" (Axios, Fortune). | A sign that education philanthropy is narrowing; low odds. |
| **UNICEF Venture Fund** | Up to $100k equity-free for open-source, for-profit startups in UNICEF programme countries; 2026 calls were blockchain, climate and femtech, not education. | Poor fit today (US company, no education call). |
| **Tools Competition (The Learning Agency; Renaissance Philanthropy)** | 2027 cycle: more than $4.5M across four tracks, including datasets; prizes of $50k, $150k or $300k; Phase I closed 2026-10-13; winners in spring 2027. Earlier cycles expected tools to "generate novel learning data that researchers can study". The 2027 data terms were not found. | **Poor fit as written** unless the study-build route is accepted in the official rules. |

- **Pattern:** the best-fitting funders do not take cold proposals. The way in is a university early-math researcher who already knows them, plus evidence (SR5) and the trust story: no data, offline, accessible, CPA.

### 5.10 Merchandise, books and licensing (to grown-ups only)

- Plush toys of the jungle cast, manipulative kits, picture books, a printed workbook per land, sold to adults on the website or through retailers and never shown on a child's screen (M5). Sesame's 18% licensing share shows the scale this can reach for a loved cast (S).
- **Prerequisite:** characters Lundeen Labs owns outright: human-authored model sheets (SR9), owned voices (*stores* D8), registered marks. It needs a known brand first.

### 5.11 Stewardship and succession

- **A written plan:** if Lundeen Labs or Tyler stops, then the static web build stays up (its cost is tiny, §6); the code and assets go to a named nonprofit steward, or are released under §5.8's licences; the Free Forever pledge passes with them.
- **Why the web build is the anchor:** store apps need yearly updates for target-API rules or drop out of reach (*stores* §7.6); a static PWA can keep working for years untouched.
- **Precedent:** Duck Duck Moose to Khan Academy (S). If SD1 picks the nonprofit, the nonprofit is the steward and this plan becomes its bylaws.

### 5.12 Not compatible, and why

| Model | Breaks |
|---|---|
| Ads of any kind in the app, including "COPPA-compliant" contextual networks | M5; M8; Kids Category; store data labels (*stores* D11). Legal under COPPA (§3), refused anyway. |
| Selling or sharing data, "anonymised" partner analytics | M4; COPPA's local-only basis and the 2025 separate-consent rule (§3) |
| Purchases a child can make, currencies, cosmetics, battle passes | M1–M3; the Prodigy complaint (R: `competitors.md:18`) |
| A subscription or paid app that unlocks lands or activities (Starfall-style membership, Teach Your Monster's paid app) | M2; M6 |
| Platform subscriptions: Apple Arcade funds development and pays a bonus pool, with no ads or purchases, but families must subscribe (S); Netflix-style bundles likewise (U) | M2: the game would stop being free for families |
| Variable or random paid rewards | Non-negotiables (no loot) |
| A sponsor's characters, or a "learn with [brand]" land | M5 |
| Venture capital | My judgement, not a cited fact: venture returns usually come from charging per child or per family, which pushes against M1, M2 and M6. |

### 5.13 Options side by side

Money and time figures are U except where §4–5 cite them.

| Option | Fits §2–3 | Money a year | Time to first money | Effort | Trust risk | Helps it blow up | Helps it last |
|---|---|---|---|---|---|---|---|
| 5.1 Tyler as anchor funder, made durable | Yes | Whatever Tyler commits | Now | Low | Lowers it | Indirectly (pace of content) | **Strongly** |
| 5.2 Supporter purchase / donations | Yes, if gated | $1k–$20k | 1–2 months after store launch | Low | Low if no nags | A little | A little |
| 5.3 Nonprofit structure | Yes | Opens 5.2 donations, 5.9, Ad Grants | 3–12 months | Medium | **Lowers it most** | Yes (Ad Grants, press) | **Strongly** |
| 5.4 IES / NSF SBIR (company only) | Yes, with a study build | $250k–$1.25M per award | 6–12 months after applying | High | Low | Yes (evidence, schools) | For a period |
| 5.5 Evidence via a university partner | Yes | Research grant to the partner | 1–2 years | Medium | Lowers it | **Yes** (schools, press, foundations) | Yes |
| 5.6 School Classroom Kit | Yes | $10k–$100k+ | 3–6 months | Medium | Low | **Yes (teachers recommend)** | **Yes (recurring)** |
| 5.7 Sponsorship under a policy | Yes | $10k–$100k per program | 6–12 months | Medium | Medium; the policy decides | Yes (languages, Title I) | Yes |
| 5.8 Open-source the engine | Yes | Indirect | n/a | Medium | Lowers it | Some | **Yes** |
| 5.9 Foundations and prizes | Mostly (not Tools as written) | $100k–$1M+ | 1–2 years of relationship | Medium | Low | Yes | Yes |
| 5.10 Merch and books | Yes, adult-only | Unknown | Years | High | Low–medium | Later | Later |
| 5.11 Succession plan | Yes | $0 | n/a | Low | Lowers it | No | **Yes** |

---

## 6. What it costs to run

### 6.1 Fixed and yearly costs

| Item | Cost | Notes |
|---|---|---|
| Apple Developer Program | **$99/year**, or $0 with the fee waiver for an eligible nonprofit that sells no digital goods (S) | A Supporter IAP gives up the waiver |
| Google Play registration | **$25 once** (S) | Organization account (*stores* D2) |
| Domain and DNS | about $10–$40/year (U) | |
| Web hosting | **$0–low** on a flat-cost or free-egress host **serving the app and its audio from one hostname**: the whole site on Cloudflare Pages, or R2 served through a Worker route on the app's own hostname. Pages takes files up to 25 MiB and 20,000 files per site on the free plan (the 2026-01-23 increase to 100,000 applies to paid plans only, S); R2 storage $0.015/GB-month after 10 GB free, **no egress fee**, 10M reads a month free (S) | A separate R2 hostname would break `connect-src 'self'`, `media-src 'self'` and the privacy e2e (R), and add a party receiving children's IPs. *Stores* D7 now moves before any press push (alerts on Blaze do not cap spend). The 105 MB APK served by `firebase.json`'s `/download/*.apk` route exceeds Pages' 25 MiB file cap: keep it on Firebase or in the store tracks (U) |
| Support mailbox | $0–$100/year (U) | Retention rule per *stores* D12 |
| Store commission on Supporter purchases | 15% under $1M a year (S) | |
| iOS builds | macOS CI minutes or one Mac (U), about $0–$1,000/year | Needed for any App Store release (R: `docs/deployment/family-test.md`) |
| CI | GitHub Actions: *engineering* D1 proposes a $50/month budget (about $600/year) **if** hosted CI comes back; Tyler said on 2026-11-03 that GitHub is for version control only (*engineering* §3.1), so $0 with local gates is also an option | The account's Actions lock since 2026-11-01 shows one payer and one card (SG4) |
| Windows code signing (if the Godot or a desktop build ships) | about $200–$500/year (U) | An unsigned exe warns every parent |
| Insurance | general liability and cyber, often required by district vendor contracts; D&O once there is a board: about $500–$2,500/year (U) | |
| Entity upkeep | state filings, registered agent, Form 990 preparation once a nonprofit: about $200–$1,500/year (U) | |
| **Total fixed** | **about $1.5k–$5k/year** (U, revision 3; the second revision's $125–$500 counted only stores, domain, hosting and mail) | Plus one-offs in §6.4. One budget owner tracks all of it, with alerts on GitHub and Firebase |

**Hosting arithmetic (U):** with narration packed as one file per land and encoding (about 28 files per language), a first install makes roughly 15 reads. At 1M installs a month that is about 15M R2 reads, or (15M − 10M) × $0.36 per million ≈ **$2**. One file per line would mean about 10,000 reads per install on R2; served as static files from Pages instead, reads cost nothing, so R2 read pricing is **not** the real reason against per-line files. The real reasons are Pages' **file count** (20,000 on the free plan; 9,845 lines × 2 encodings is already 19,690 files for English alone, R: `lines.json`) and the precache size. So deliver narration **per land, in hashed parts**, as the voicepacks spec does (`docs/plans/specs/voicepacks.md` §3), and keep each file under 25 MiB. This reconciles with *stores* D7, CLAUDE.md's 2026-11-01 per-line plan (superseded by the voicepacks spec) and *engineering* §3.6.

### 6.2 Costs that grow with content

Counted from `scripts/narration/lines.json` (R): **9,845 lines** across 62 speakers, about 117,800 words. The voicepacks spec projects **about 120–160 hours of audio per language** for the full world (its §1; *languages* §7 now cites it; the earlier 33–105 hours was stale).

| Item | Today | Cost today | If done by paid professionals |
|---|---|---|---|
| Voices | Chatterbox clones of LibriTTS-R readers, then the cartoon pass, on the local GPU (R: `scripts/narration/PIPELINE.md`) | A 24-hour render at about 450 W is about 11 kWh, $2–$4 (U); a rented RTX 4090 is $0.34–$0.74/hour (S), so $8–$18 | SAG-AFTRA Tiered-Budget Independent IMA (2025): **$363.75–$881.50** per 4-hour voice-over day by budget tier (S); the standard IMA was $956.75 per 4-hour session in 2020 plus 16.5% (S). The busiest speaker alone (about 50k words, 3–5 sessions) is roughly **$3k–$6k at scale** before studio, direction and editing; a union cast for today's lines roughly $15k–$40k; the full world several times that **per language** (all U) |
| Listening QA | Tyler and Claude; Whisper triage (*languages* §7) | About 10 hours per language per full pass (*languages* §7) | A native reviewer per language (U) |
| Art | Local ComfyUI, Qwen-Image (R: `land-art-pipeline.md:3-5`) | Electricity | Human model sheets for the core cast (SR9); get three quotes (U) |
| Curriculum and copy | Tyler, Claude, research docs (R: `docs/curriculum/`) | Time | A K-2 math educator's review per land (U) |
| Languages | Planned (*languages*) | *Languages* §7 | A localizer and a regional educator per language (*languages* §7) |

The long tail (57 native animals, thousands of hint lines) can stay synthetic at near-zero cost. Paid actors are worth it for the core cast and the most-heard lines (*stores* D8).

### 6.3 People: the real cost (U, orders of magnitude)

| Tier | Who | What it keeps doing | Cost a year |
|---|---|---|---|
| **0: Tyler's project** (today) | Tyler + Claude | Everything, at Tyler's pace | $125–$500 fixed + one-offs |
| **1: Kept alive** | Tyler + a part-time maintainer (0.25–0.5 FTE) | Yearly iOS and Android updates and target-API moves (*stores* §7.6), store compliance, support, fixes, a second key-holder | about **$30k–$80k** |
| **2: Growing** | 3–5 people: engineer, artist/animator, K-2 learning designer, audio and voice, schools and community | New lands and activity kinds, languages, school kits, studies | about **$400k–$900k** loaded |

- **Tier 1** can be carried by Tyler alone, or by school kits, Supporter purchases and small sponsorships.
- **Tier 2** needs Tyler's commitment at that level, or foundations, sponsors and grants. Hire for Tier 2 only once the money is committed (SD10).

### 6.4 One-off professional costs

| Item | Cost | Source |
|---|---|---|
| Trademark knockout and full search | about $1–3k | *stores* R1 (U) |
| USPTO filing, Classes 9 and 41 | **$350 per class** base; +$100 per class if the application misses the base requirements | S: USPTO 2025 fee summary |
| Counsel: privacy policy, structure (SD1), sponsor and grant terms, IP transfer | U | *stores* R3; §5.3 |
| Accessibility audit and ACR (VPAT 2.5Rev) | U | *stores* R9 |
| Digital Promise Research-Based Design | "Modest" fee on its platform ($399 at launch); 2–4 hours | S |
| Form 1023 / 1023-EZ | $600 / $275 | S: IRS |
| An efficacy study (ESSA Tier III or II) | Six figures and up (U); IES Phase II's $1M covers development and evaluation (S) | §5.4–5.5 |

---

## 7. Gaps in this repository

Severity: **High** (threatens "last for years" or blocks a funding path) · **Medium** · **Low**.

| ID | Gap and evidence | Why it matters | Fix | Owner | Severity |
|---|---|---|---|---|---|
| SG1 | **The spec still plans a paid "flat family unlock"** (R: `docs/superpowers/specs/2026-05-28-wonderlings-design.md:35, 268`). Nothing is locked today (R: `core/constants.ts:85` `ALL_AREAS_OPEN = true`). | If it unlocks anything for the child, it breaks M2 and "free" in every listing and press line | Decide SD3; rewrite both spec lines | Tyler | High |
| SG2 | **No public Free Forever pledge or "how we're funded" page.** The grown-ups' area shows only voice credits (R: `parent/ParentArea.tsx:162-165`). | Parents, teachers and journalists ask "how is this free?" first; silence reads as "you are the product" | SR1: the pledge, bundled behind the gate (no link out) and on the website | Tyler + Content | High |
| SG3 | **Rebuild inputs live on one machine.** Narration cache `E:/tools/kokoro-cache` (R: `scripts/narration/render.py:604`); Rhubarb under `E:/tools/` (R: `render.py:89`); voice references `E:/tools/chatterbox-voices` (R: `render.py:192`); raw art `E:/tmp/sprites-raw` (R: `scripts/sprites/generate.py:18`); ComfyUI on 127.0.0.1:8188 (R: `land-art-pipeline.md:3-5`). Rendered narration is gitignored (R: `.gitignore:57-59`). | A dead disk means days of re-rendering at best, and at worst voices that come out different because cache keys, model versions and reference clips are gone | SR2: archive each release's rendered audio, chosen raw art, model names and versions, seeds and toolchain versions in two places; a rebuild doc; a yearly restore test | Eng | **High** |
| SG4 | **Only one person can act.** Tyler is the signer (keystore in his secrets, R: `docs/deployment/family-test.md`), the store and hosting owner and the only decision-maker. | If Tyler is unavailable, updates stop; within a year store target-API rules push the app out of reach (*stores* §2.2). **It has already happened once in miniature:** every GitHub Actions job since 2026-11-01 04:50 UTC failed with "recent account payments have failed or your spending limit needs to be increased" (R: *engineering* §3.1), one payer on one card; whether Actions was later turned off on purpose is open (*engineering* revision 2). | A second admin on both stores, hosting and GitHub billing; key escrow; a succession letter (SD9) | Tyler | **High** |
| SG5 | **No written funding commitment or reserve.** Nothing in the repo or docs says how long Tyler will fund Wonderlings or at what level (R: no file). | The strongest funding source is invisible to partners, and a public promise cannot be made until it exists (M7) | SD13; then SR1's pledge can name a horizon | Tyler | **High** |
| SG6 | **Licence is view-only, all rights reserved** (R: `LICENSE` lines 1-30) | Blocks translation contributions, research reuse and open-source funders; no survival path | SD4, after the trademark (*stores* D1) | Tyler + Counsel | Medium (High before open-source or philanthropy work) |
| SG7 | **Core characters' art has weak copyright** (AI-generated, R: `land-art-pipeline.md:3-5`; S: USCO, *Thaler*) | Copies can reuse the look; licensing and merch need owned designs | SR9 | Tyler + artist + Counsel | Medium (High before merch or open source) |
| SG8 | **The evidence plan has no money behind it.** The plan itself now exists (`docs/plans/longevity/evidence-without-tracking.md`, gaps EG1–EG16, ER1–ER14; revision 3 corrects the second revision's "R: no file"). What is missing here is the budget line: who pays the independent evaluator, the Tier IV qualitative study and the pilot | IES, foundations, district procurement and press all ask "does it work?" | SR5; budget it in SD13's commitment | Tyler | High |
| SG9 | **No school offer:** no teacher guide, printable kit, training or ACR/NDPA pack (R; *stores* §8) | The only recurring, non-donor income that fits every rule | SR7 | Tyler + Content | Medium |
| SG10 | **No grown-up payment path** (R: `package.json:30-34` lists only Capacitor core, android, ios and status-bar) | Fine today, and SD3's default now adds no store billing at all. If a donation entry ever ships: only plugins that talk directly to StoreKit or Play Billing (no RevenueCat-style vendor SDK), a native egress check each release (*stores* §7.3), an e2e test that no payment or donation UI is reachable without the gate, and a **stronger gate than a×b** for that entry (*stores* D14) | Only after SD3 | Eng | Low |
| SG11 | **No costs tracked, no budget alerts** (*stores* R7) | A viral week on Firebase Blaze is a surprise bill, and Firebase budget alerts only notify; they do not cap spend (S) | A one-page budget file with one owner; alerts at $50 and $200 plus a billing-disable hook on Firebase (*stores* D7); a GitHub spending alert | Tyler | Medium |
| SG12 | **No prepared answer for funders who ask for data** (Tools Competition "learning data", SBIR evaluation) | Without one, the first grant can erode M4 | The study-build rule (§5.5) in the pledge FAQ | Tyler | Medium |
| SG13 | **No sponsor or funder policy** | The first sponsor conversation sets the precedent | §5.7's policy, written before any sponsor | Tyler | Low until a first sponsor |
| SG14 | **The pledge's "no ads" line does not yet answer "COPPA-safe ads"** (R: no pledge exists) | Parents meet contextual "COPPA-compliant" ads in other kids' apps and may assume they are what Wonderlings means (§3) | The pledge names contextual ads and says no | Content | Low |
| SG16 | **Copyright in AI-assisted code and curriculum is unexamined, and the chain of title is missing.** Every commit carries a Claude co-author line (R: git log); the Copyright Office's Part 2 report applies to any AI-generated material; `LICENSE` reads "Copyright (c) 2026 Tyler Lundeen", Tyler personally, while *stores* D2 makes an LLC the seller | The licences of SD4, SBIR data rights and the IP transfer to a nonprofit all depend on who owns what | Counsel notes which parts carry protectable human authorship (architecture, design docs, curriculum choices, edits); written assignments Tyler → LLC → nonprofit (*stores* G19). Before SD4 and SR8 | Tyler + Counsel | Medium (High before SD1's transfer) |
| SG17 | **The name is not cleared.** A pending MATHLINGS application by Spritebox LLC, Class 41, filed 2026-04-09 (S: markinton.com; TSDR not read) | The pledge, store listing, Ad Grants, the Classroom Kit brand, mark filings and merch all build on the name; an intent-to-use filing has priority | Every public-facing step waits for *stores* D1; a rename contingency (§6.4) | Tyler + Counsel | **High** |
| SG18 | **A nonprofit falls outside COPPA's "operator" definition** (16 CFR 312.2, S) | Without a promise, moving to a 501(c)(3) could look like leaving COPPA behind | A pledge clause: "Wonderlings follows COPPA as amended, and the Kids Category and Designed for Families rules, whatever its legal form" (SR1); ask Counsel which state laws still reach a 501(c)(3) | Tyler + Counsel | Medium |
| SG15 | **Structure decision undocumented:** the repo and *stores* D2 assume an LLC; nothing records the nonprofit option or its deadline (R) | SBIR, donations, Ad Grants and IP ownership all hinge on it; a late switch means moving store accounts and IP | SD1 with a dated decision; counsel session | Tyler + Counsel | Medium |

---

## 8. Recommendations ranked by impact on "blow up and last for years"

| Rank | Recommendation | Why it matters | Owner | Effort | When |
|---|---|---|---|---|---|
| **SR1** | **Free Forever pledge, backed by a written funding commitment.** (a) Tyler writes his commitment and sets the money aside (SD13). (b) Publish the pledge: everything a child sees is free forever; no ads of any kind, including "COPPA-compliant" contextual ads; no data; no purchases a child can reach; how Wonderlings is funded and how it never will be (§2); what happens if it stops (SD9). Khan Kids' "is, and will always be" is the model. Add the COPPA clause of SG18. Bundle it behind the gate and put it on the store listing. **Write it now; publish it only after the name clears** (SG17). | Survival stops depending on income; the pledge is the line teachers and journalists will quote | Tyler + Content | 1–2 days, plus Tyler's decision | Write now; publish after *stores* D1 |
| **SR2** | **Continuity:** archive the rebuild inputs (SG3) off the Windows machine in two places; a "rebuild from scratch" doc; a yearly restore test; a second admin and key escrow (SG4) | "Years" fails at a dead disk or a lost key long before it fails for money | Eng + Tyler | 2–3 days | Now |
| **SR3** | **Keep the running cost near zero, on one origin:** deliver narration per land in hashed parts (voicepacks spec); move the whole site, or its audio through a route on the same hostname, to a flat-cost or free-egress host before any press push (*stores* D7); keep the privacy e2e as the acceptance test; plan where the APK lives; never add a server the game needs to work | Growth never turns into a bill that forces a money decision, and the privacy core is never traded for bandwidth | Eng | About 1–2 weeks | Before any marketing push |
| **SR4** | **Decide the structure (SD1).** Default: LLC for the store launch now; a counsel session in Q1 2027; form a 501(c)(3) and move the IP, the pledge and the reserve into it during 2027; Tyler as anchor donor. Choose the SBIR-first path instead only if federal money is wanted to replace Tyler's own. | Decides which money opens (SBIR, or donations, Ad Grants and foundations) and whether Wonderlings can ever be sold | Tyler + Counsel | 1 counsel session, then 3–12 months | Q1–Q4 2027 |
| **SR5** | **Evidence program:** (a) an ESSA Tier IV logic model; (b) Digital Promise Research-Based Design certification; (c) a consented study build and one university early-math partner; (d) **default: a Tyler- or nonprofit-funded independent evaluation** (the Bedtime Math route, made more credible: the evaluator holds the data and publication rights behind a firewall), foundations co-funding; (e) upside: an IES research grant through the partner, or IES SBIR Phase II on the company path | Evidence opens schools, foundations, press and store editors | Tyler + researcher | Weeks for (a)–(b); months for (c); 1–2 years for (d)–(e) | Start Q1 2027 |
| **SR6b** | **Free distribution channels first (revision 3; ranked above SR6):** apply for Google Play's **Teacher Approved** badge and Kids tab at Play launch (open to Families-compliant apps, with exclusions such as apps "designed primarily for classroom use", S); prepare a **Common Sense Media** review and privacy-evaluation pack (*stores* D9); submit an **App Store Featuring Nomination** for each release and pitch Apple editorial with the pledge and the accessibility story | Free, need no tracking, and reach exactly the parents and teachers Wonderlings wants | Tyler + Content | Days per channel | At store launch, then each release |
| **SR6** | **Ad Grants (nonprofit path only), after SR6b:** apply once the 501(c)(3) exists; run Smart campaigns only if still offered; assume they may be gone by 2027 and decide SD7 then | Up to $120k a year of search ads to parents; possibly no longer tracker-free | Tyler | 1–2 days | After SR4 and SR6b |
| **SR7** | **Launch the per-school Classroom Kit** (§5.6) after a priced pilot in 10–20 schools; child-facing printables free to all; free for Title I schools through a sponsor (SR10); pursue state lists only where the state accepts on-device or teacher-carried evidence (§5.6) | The one recurring income that fits every rule; teachers recommending Wonderlings is the largest organic growth channel | Tyler + Content | 3–6 weeks for the first land | After the store launch |
| **SR8** | **Open-source the engine and curriculum data** (SD4) after the name clears; trademark and keep the art, voices and story; CLA or DCO; code of conduct; an "official builds" page; Software Heritage archiving | Inspectable privacy, community translations, research reuse; the engine survives anything | Tyler + Counsel + Eng | 1 week | After *stores* D1 |
| **SR9** | **Human-authored core cast:** model sheets for the 10 jungle characters and Newton, used as references for every later render; record the human creative steps; register the key marks (after *stores* D1); pair with **owned voices, budgeted here, not as optional** (*stores* D8: paid, consented cloning-reference licences for every land's core cast) | Copyright and trademark for the characters children will love; prerequisite for licensing, books and merch | Tyler + artist + voice actors + Counsel | Quotes, then 4–8 weeks for art; voice sessions per language (U) | 2027 |
| **SR10** | **Sponsor policy plus a first sponsored program** (§5.7): Spanish voices or Title I Classroom Kits, credited only behind the gate and on the website | Pays for growth without ads (MIND, PBS precedents) | Tyler | 1 day for the policy; months to land a sponsor | 2027 |
| **SR11** | **Donations on the website only** (SD3, revised): no StoreKit or Play Billing products; in-app donations through Apple Pay (3.2.1(vi)) and validated Play donations only after nonprofit approval and after each store confirms how donations are labelled | Lets grateful families help without an in-app-purchase label on the listing | Eng | 1–2 days | After the store launch |
| **SR12** | **Foundation relationships** (§5.9), through the research partner and SR5's evidence; skip the Tools Competition unless the official rules accept a study build | Larger multi-year money for languages and lands | Tyler | Ongoing | After SR5 begins |
| **SR13** | **Licensing, books and merch for grown-ups,** once SR9 exists and the player count justifies it | Long-run income and presence (Sesame's 18% licensing share, S) | Tyler | Large | Later |

The order follows the brief: what keeps Wonderlings alive comes first (SR1–SR4), then what makes it spread through schools, evidence and credibility (SR5–SR8), then what grows and protects the brand (SR9–SR13).

---

## 9. Decisions for Tyler (each with a recommended default)

| ID | Decision | Options | **Recommended default** | Why |
|---|---|---|---|---|
| SD1 | Legal structure | (a) LLC only, with the pledge; (b) a 501(c)(3) now; (c) LLC now, nonprofit some day; (d) LLC now, founder-funded 501(c)(3) owns Wonderlings by end of 2027; (e) LLC and nonprofit side by side; (f) a public benefit corporation; (g) an LLC whose operating agreement bans ads and child data, with the mission-control share held by a nonprofit or trustee (stays SBIR-eligible, U) | **(d), with explicit mission locks (§5.1) and a 509(a)(2) public-charity aim (§5.3a).** First establish whether the LLC exists; if not, weigh forming the nonprofit first. Counsel session in Q1 2027 covering §5.3a items 1–7 (IP gift basis, private-foundation rules, 509(a)(2), the 2025 law, self-dealing for any LLC contract, the chain of assignment, moving store accounts). Choose (a) or (g) instead only if Tyler wants to pursue SBIR. | Permanence and trust are the moat; Tyler can replace SBIR's expected value; the nonprofit unlocks deductible founder money, store donations, Ad Grants, the Apple waiver and foundations; Bedtime Math, Khan and Duck Duck Moose show it works. *(Changed from the first draft's (c), §10.)* |
| SD2 | What "free forever" covers | Today's content / everything a child sees, now and later / everything, adult tools too | **Everything a child can see or do, now and in future: every land, activity, language, voice and reward, offline. Adult tools (school kits, training) may cost money.** | M2; matches Khan Kids (S) |
| SD3 | Grown-up payment path, and the spec's "flat family unlock" | None / one-time Supporter IAP that unlocks nothing / a family unlock of content / a subscription / website donations only | **No StoreKit or Play Billing products of any kind. Donations on the website; in-app donations (Apple Pay 3.2.1(vi), validated Play donations) only after nonprofit approval and after each store confirms the label. Remove "family unlock" from the spec.** (Revision 3; the second revision recommended a Supporter IAP.) If a Supporter IAP is ever reconsidered, the row must name its costs: the "Offers In-App Purchases" label, the EU "free" wording and the lost Apple waiver | M2, M6, M8; avoids ROSCA and ABCmouse-style risk (S); keeps "free, no purchases" literally true on both listings |
| SD4 | Code and content licence | Keep view-only / engine only / engine plus curriculum data / everything | **Engine under Apache-2.0 (or MPL-2.0); curriculum data under CC BY-SA 4.0; name, characters, art, voices and story proprietary and trademarked. Only after the name clears.** | Checkable trust, contributions and survival, without giving away the brand |
| SD5 | Government grants and evidence money | None / IES SBIR / NSF SBIR / IES research through a partner / a founder-funded independent evaluation | **On path (d): a Tyler- or nonprofit-funded independent evaluation is the default (SR5(d)); IES research grants through a partner are upside. On path (a) or (g): IES SBIR Phase I in the next cycle, counting the Phase II follow-on in its value, and only if the PI-employment rule can be met; NSF only with a strong technical-risk pitch. Either way, refuse any term that needs data from the public app.** | IES has been cut deeply; Tyler can pay for credible evidence now; matches *evidence* D4 |
| SD6 | School offer | Free only / per-school Classroom Kit / per-student licence / a server dashboard | **A per-school Classroom Kit and training; free for Title I through sponsors; any classroom view device-to-device only** | Recurring income with no student data; does not rely on COPPA's school-consent guidance (§3); fits post-ESSER budgets (S) |
| SD7 | Google Ad Grants | Skip / Smart campaigns only / a disclosed conversion signal for adults on a separate marketing domain, never the app's origin | **Free channels first (SR6b). Once the nonprofit exists: Smart campaigns only if still offered; if not (likely by 2027), skip Ad Grants unless Tyler accepts a disclosed conversion signal on a separate marketing domain** | Smart campaigns are being phased out (S); the app's origin never carries a tag |
| SD8 | Sponsorship | None / credits behind the gate and on the web, under a policy / credits on a child's screen | **Credits only behind the gate and on the website, under §5.7's policy** | Funds languages and schools; M5; Kids Category |
| SD9 | Succession | None / a written plan naming a steward / an open-source release clause | **A written plan: the web build stays up; code and assets go to a named nonprofit steward (the 2027 nonprofit, if SD1 is (d)) or are released under SD4's licences; the pledge goes with them. Signed once, reviewed yearly.** | The clearest answer to "will it last?"; costs nothing |
| SD10 | Budget tier for 2027, **one decision with *living-world* WD1** | Tier 0 / Tier 1 / Tier 2 (§6.3) | **Tier 1 by default: a part-time maintainer and second key-holder, plus an explicit content budget for one land a year (the Tier 1 cadence in *living-world* WD1). Tier 2 (3–5 people) only if Tyler commits the money; it is what two lands a year plus quarterly drops need.** | Fixes SG4; makes the content cadence honest about its cost |
| SD11 | Venture or strategic investment | Accept / refuse / mission-locked investor only | **Refuse** (my judgement, §5.12) | Return pressure pushes toward charging per child |
| SD12 | Research data | Never / only a consented study build run by a research partner / a study code from a consent form unlocking a sharing file / opt-in telemetry in the public app | **Only a consented study build, or a sharing file unlocked by a study code from a signed consent form and carried by the grown-up to the research partner or evaluator, never to Lundeen Labs; the public app never transmits** (reconciled with *evidence* D2 and D12) | Keeps "Data Not Collected" and the Kids Category permanent (*stores* D11); one rule across the docs |
| SD13 | Tyler's anchor commitment | Unstated / private / public with a reserve / a donor-advised fund or segregated reserve now | **Public, with money set aside first: a horizon (for example 10 years) and a floor (Tier 1), held now in a segregated account or a donor-advised fund (irrevocable; U: counsel), then in the nonprofit's reserve once it exists; it includes the evidence budget (SG8)** | Makes the strongest funding source visible and durable; lets the pledge name a horizon truthfully (M7) |
| SD14 | Character ownership | Stay AI-only / human-authored core cast / fully hand-drawn | **Human-authored model sheets for the core cast; the AI pipeline stays for the long tail, guided by those sheets** | Copyright needs human authorship (S); licensing needs it; keeps the low-cost pipeline |
| SD15 | When the name goes public | Now / after clearance | **After clearance (*stores* D1): write the pledge, listings and kit now; publish none of them, file no marks and buy no new domains until the attorney answers** | An earlier intent-to-use filing exists (S) |

---

## 10. What changed from the first draft (commit `071e612`)

| Topic | First draft | This revision (S unless marked) |
|---|---|---|
| SBIR and nonprofits | U whether nonprofits are excluded | **Confirmed:** awardees must be for-profit and at least 51% US-owned by citizens or permanent residents; a nonprofit-owned subsidiary is probably excluded (U: inference) |
| NSF Phase II | Not checked | Up to **$1.25M** over 24 months; about $210M in the solicitation |
| SBIR reauthorization | Signed 2026-04-13 | Also: P.L. 119-83; per-firm proposal caps from FY2027; $30M Strategic Breakthrough Awards; a proposed benchmark that affects only firms with more than 25 Phase II awards |
| IES | FY2027 SBIR "likely spring 2027" | No FY2027 SBIR notice found; 2025 made 26 awards; IES ran no new research competitions in FY2026, cut about 90% of staff, and restarted research grantmaking in August 2026 (about $250M) |
| Ad Grants | A conversion tag looked unavoidable | **Smart-campaign-only accounts are exempt** from the conversion and CTR rules; Smart campaigns may be phasing out (unofficial) |
| COPPA 2025 | Covered in *stores* only | §3 added: separate consent for targeted ads; contextual ads still legal; school exception not codified; COPPA 2.0 and KIDS Act not enacted |
| PBS KIDS | 25% furloughs; RTL "seems back at a lower level" | 30% team cut, $20M a year lost; CPB closing; FY2026 RTL competition published 2026-05-14; FY2027 budget proposes none |
| Khan Kids | $5 per student | Also: 200+ student partnerships; free for public PreK 2026–28; the "is, and will always be" sentence |
| Comparables | 10 products | Added Bedtime Math, Sesame Workshop, Teach Your Monster to Read, onebillion, Curious Learning, Utah's statewide grant, Apple Arcade (incompatible) |
| Funders | CZI not covered | CZI moved most giving to science (2025-11); UNICEF Venture Fund checked and found a poor fit |
| Costs | USPTO fee unchecked; Digital Promise $399 | USPTO $350 per class; Google Play $25 confirmed; Digital Promise fee now shown only on its platform; Cloudflare Pages limits confirmed |
| Founder funding | Tier 0 = "Tyler pays" | §5.1 and SD13: a written commitment, a reserve, and a structure that locks it to the mission |
| SD1 default | LLC now, nonprofit later | LLC now; founder-funded 501(c)(3) owns Wonderlings by end of 2027 (reason in §5.3) |
| Gaps | SG1–SG12 | Added SG5 (no funding commitment), SG14 ("COPPA-safe ads"), SG15 (structure undocumented); renumbered |

---

### 10.1 Revision 3 ID map (for companion documents)

The second revision renumbered sections and IDs from the first draft (commit `071e612`) without a map, which broke *evidence*'s cross-references. The map, first draft → second and third revisions:

| First-draft ID | Meant | Now |
|---|---|---|
| SR4 | Evidence programme | **SR5** |
| SR5 | IES SBIR | **SR5(e)** and **SD5**; the SBIR facts are **§5.4** |
| SG7 | No evidence plan | **SG8** (now: no money behind the evidence plan) |
| §4.4 | Government grants | **§5.4** (SBIR) and **§5.5** (evidence money) |
| §4.5 | Foundations | **§5.9** |
| §4 | Comparables | **§4.1** (findings), **§4.2** (pattern) |
| (new in rev. 2) | Structure | **SR4**, **SD1**, **§5.3** |

Revision 3 adds SG16–SG18, SR6b and SD15 and changes no existing ID. *Evidence* revision 2 has been updated to these IDs.

### 10.2 What changed in revision 3

| Topic | Revision 2 | Revision 3 |
|---|---|---|
| Grown-up payment | Supporter IAP | No store billing products; website donations; in-app donations only after nonprofit approval (SD3) |
| "A nonprofit can't be sold" | Stated | Wrong: edX to 2U, $800M; explicit mission locks added (§5.1) |
| Name | Not a gap | SG17 High; SD15; public steps wait for clearance |
| Tax | "Deductible within limits" | §5.3a counsel agenda: IP gifts at basis, private-foundation rules, 509(a)(2), the 2025 law, middle paths, does the LLC exist |
| COPPA and nonprofits | Missing | §3 paragraph; SG18 pledge clause |
| Ad Grants | Smart campaigns exempt | Being phased out; free channels first (SR6b) |
| Hosting | Move to R2 | One hostname only; APK placement; real reasons for per-land files |
| Fixed cost | $125–$500 | $1.5k–$5k with CI or a Mac, signing, insurance, entity upkeep |
| Classroom Kit | Child printables in the paid kit | Child printables free to all; revenue with the Title I share; a priced pilot; Utah caveat |
| Voices | "Already compatible" | Removed; consented voices are a prerequisite for marketing and SR13 |
| AI-written code | Not covered | SG16 chain of assignment |
| Evidence money | IES through a partner | Founder-funded independent evaluation by default; SBIR value with Phase II; 9-month Phase I; PI rule |
| Research data | "Never in the public app" | Reconciled with *evidence*: study build or a consent-form study code (M4, SD12) |
| Budget tier | SD10 alone | One decision with *living-world* WD1 |
| Facts | Sesame partial; Starfall date; click-to-cancel vacated | Sesame foundations 17%, individuals 6%, government 5% (philanthropy about 23%, S); Starfall as a publicly supported 501(c)(3) with deductible memberships (S; the "since 2015" date is unverified); FTC ANPRM 2026-03-13; Title II-A and IV-A figures labelled pre-enactment |

## 11. Follow-ups this brief did not allow

- **Cost-model notebook** (`CLAUDE.md`, "Visualize every explanation"): `notebooks/sustainability_costs.py` (marimo), reading DuckDB tables `costs_fixed`, `costs_hosting`, `revenue_paths`, `reserve_plan`.
  - Controls: web installs a month; share from stores; narration delivery (one sprite / per land / per line); host (Firebase Blaze / Cloudflare); languages; Supporter conversion and price; schools and kit price; team tier; Tyler's yearly commitment and reserve size; draw rate.
  - Panels: monthly hosting cost; yearly fixed cost; revenue by path; years of runway at each tier; the gap to Tier 1 and Tier 2. Okabe-Ito palette, never red/green for meaning.
- **Read the primary pages** marked (S) before acting: the NSF 26-510 solicitation, the next IES SBIR and 84.305A notices, Apple 3.1.1 and 3.2.1(vi), Google Play Payments, the Ad Grants setup guide, 16 CFR 312 as amended.
- **Quotes:** voice actors (union and non-union), a character artist, an accessibility audit, counsel for SD1 (nonprofit formation, private operating foundation, IP and store-account transfer).

---

## 12. Not verified in this session

- Every (S) fact, because primary pages could not be opened here (method limits).
- Whether a nonprofit-owned for-profit subsidiary can win SBIR (my inference says no).
- The FY2027 IES SBIR dates, and the FY2027 84.305A and 84.305J notices, eligibility and deadlines.
- The final FY2026 Ready To Learn amount, and the final FY2026 Title II-A and IV-A levels.
- Whether Google still offers Smart campaigns in Ad Grants accounts.
- Whether a no-benefit tip IAP passes App Review without linked digital content (forum reports conflict).
- The details of Google Play's 2026-06-30 fee change.
- That Duolingo's subscriptions pay for Duolingo ABC; its current pricing.
- Current Digital Promise and SAG-AFTRA standard IMA rates.
- The tax effects in §5.1 and §5.3 (public charity versus private foundation, deductibility): counsel.
- All tier costs, conversion rates, school counts, reserve sizes, SBIR expected values and revenue figures (my estimates and arithmetic).
- R2 read counts per install and Cloudflare Pages bandwidth (community reports, my arithmetic).
- COPPA 2.0 and KIDS Act status after July 2026.

---

## 13. Sources

All (S): read through web-search summaries on 2026-11-29 unless marked.

**COPPA and FTC enforcement**
- Amended COPPA Rule, 90 FR 16918 (2025-04-22): https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm · https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
- FTC Chair Khan statement on the amendments (2025-01-16): https://www.ftc.gov/system/files/ftc_gov/pdf/statement-of-chair-lina-m-khan-re-coppa-amendments-1-16-2025.pdf
- Latham & Watkins: https://www.lw.com/en/insights/2025/05/ftc-publishes-updates-to-coppa-rule
- Jones Day: https://jonesday.com/en/insights/2025/05/ftc-finalizes-amendments-to-coppa--rule
- Venable (contextual advertising): https://www.venable.com/insights/publications/2025/01/ftc-finalizes-coppa-rule-changes-in-the-biden
- Fenwick: https://whatstrending.fenwick.com/post/coppas-coming-of-age-key-compliance-changes-in-ftcs-final-rule
- Perkins Coie: https://perkinscoie.com/print/pdf/node/9535
- Alston & Bird: https://alston.com/en/insights/publications/2025/01/ftc-finalizes-amendments-coppa-rule
- IAPP, school exception: https://iapp.org/news/a/a-view-from-dc-unpacking-ftc-s-coppa-rule-update
- K12 Dive: https://www.k12dive.com/news/ftc-finalizes-coppa-rule-children-data-privacy/738077/
- Hunton, Disney $10M settlement approved: https://www.hunton.com/privacy-and-cybersecurity-law-blog/court-approves-disneys-10-million-ftc-settlement-resolving-coppa-enforcement-action
- Hunton, HyperBeard: https://www.hunton.com/privacy-and-cybersecurity-law-blog/ftc-issues-new-coppa-case-involving-behavioral-advertising-in-kids-apps-issues-4-million-dollar-civil-penalty-amid-dissenting-vote
- Alston, 2025 youth enforcement (Apitor): https://www.alston.com/en/insights/publications/2025/09/ftc-enforcement-youth-protection-issues
- Foley Hoag, vendors' COPPA missteps (Apitor): https://foleyhoag.com/news-and-insights/blogs/security-privacy-and-the-law/2025/september/ftc-to-app-developers-your-vendors-coppa-missteps-are-your-own/
- Loeb, Congress stalls again (2026-06): https://www.loeb.com/en/insights/publications/2026/06/childrens-online-privacy-in-2026-congress-stalls-again-ftc-signals-priorities
- Engadget, COPPA 2.0 passes the Senate: https://www.engadget.com/big-tech/coppa-20-passes-the-senate-again-unanimously-this-time-215044656.html
- Parker Poe, KIDS Act (2026-07): https://www.parkerpoe.com/news/2026/07/how-the-kids-act-debate-signals-where-privacy

**Consumer protection**
- FTC, ABCmouse to pay $10 million (2020-09): https://www.ftc.gov/news-events/press-releases/2020/09/childrens-online-learning-program-abcmouse-pay-10-million-settle
- Gibson Dunn, ROSCA enforcement after the vacatur: https://gibsondunn.com/ftc-restarts-negative-option-rulemaking-after-eighth-circuit-vacatur-enforcement-under-rosca-continues/
- Jones Day, click-to-cancel revived (2026-05): https://www.jonesday.com/en/insights/2026/05/ftc-revives-clicktocancel-rule-new-risks-for-subscription-businesses

**SBIR and IES**
- eCFR 13 CFR 121.702 (SBIR eligibility): https://www.ecfr.gov/current/title-13/chapter-I/part-121/subpart-A/subject-group-ECFRb7921b3fcf04228/section-121.702
- NIH Grants Policy 18.5.2 (for-profit eligibility): https://grants.nih.gov/grants/policy/nihgps/HTML5/section_18/18.5.2_eligibility.htm
- SBIR.gov program basics, tutorial 2: https://www.sbir.gov/tutorials/program-basics/tutorial-2
- SBA news release on reauthorization (2026-04-13): https://www.sba.gov/sba-newsroom/2026/04/13/administrator-loeffler-applauds-sbir-sttr-reauthorization/
- University of Washington, reauthorization signed: https://www.washington.edu/federalrelations/2026/04/14/trump-signs-sbir-sttr-reauthorization-bill-into-law/
- CRS Insight IN12705: https://www.everycrsreport.com/reports/IN12705.html
- Crowell: https://www.crowell.com/en/insights/client-alerts/sbirsttr-programs-reauthorized-after-six-month-lapse
- Wilson Sonsini, program restarted with new features: https://www.wsgr.com/en/insights/sbirsttr-program-restarted-with-new-features.html
- Federal Register, commercialization benchmark (2026-09-02): https://www.federalregister.gov/documents/2026/09/02/2026-17987/updated-minimum-performance-standards-for-commercialization-for-firms-that-receive-funding-through
- SSTI on the benchmark: https://ssti.org/node/92983
- NSF 26-510: https://www.nsf.gov/funding/opportunities/small-business-innovation-research-small-business-technology/nsf26-510
- NSF 26-511 (Phase II amount): https://www.nsf.gov/funding/opportunities/small-business-innovation-research-small-business-technology-0/nsf26-511/solicitation
- NYU Entrepreneurship on the NSF relaunch (2026-06-02): https://entrepreneur.nyu.edu/blog/2026/06/02/nsf-just-relaunched-its-sbir-sttr-programs-heres-what-nyu-researchers-need-to-know/
- NSF Learning and Cognition Technologies topic: https://seedfund.nsf.gov/topics/learning-cognition-technologies
- IES SBIR program page: https://ies.ed.gov/funding/research/programs/small-business-innovation-research-sbir
- IES, 2025 SBIR awards: https://ies.ed.gov/learn/blog/ies-announces-2025-sbir-awards-advance-technology-education-and-special-education
- GrantedAI, FY2026 IES SBIR summary: https://grantedai.com/blog/ed-ies-sbir-fy2026-june-29-deadline-250k-phase-i-1-million-direct-phase-ii-education-technology-startup-strategy
- IES, planned FY27 grantmaking (2026-08-06): https://ies.ed.gov/learn/blog/announcing-iess-planned-fy27-grantmaking
- AERA, IES resumes competitions: https://www.aera.net/tabid/22384/mid/56265/default.aspx
- EdWeek, research funding restarts (2026-08): https://www.edweek.org/policy-politics/after-months-of-standstill-ed-dept-announces-new-federal-research-funding/2026/08
- IES From Seedlings to Scale: https://ies.ed.gov/funding/research/programs/seedlings-scale-grants-program
- IHEP, IES FY2026 funding: https://www.ihep.org/?p=7563

**PBS KIDS and public media**
- CPB statement on the Ready To Learn termination: https://cpb.org/pressroom/CPB-Statement-US-Department-Education-Terminating-Ready-Learn-Grant
- The American Prospect, PBS KIDS cuts (2026-02-07): https://prospect.org/2026/02/07/trump-pbs-kids-cuts-public-media-funding-department-education-npr/
- EdWeek, "Federal funding cuts come for Big Bird" (2026-01): https://www.edweek.org/teaching-learning/federal-funding-cuts-come-for-big-bird-whats-ahead-for-pbs-kids/2026/01
- CRS R48545 (Rescissions Act of 2025): https://www.congress.gov/crs_external_products/R/PDF/R48545/R48545.12.pdf
- Federal Register, FY2026 Ready To Learn competition (2026-05-14): https://www.govinfo.gov/content/pkg/FR-2026-05-14/html/2026-09716.htm
- Current, House minibus with RTL funding (2026-01): https://current.org/2026/01/house-approves-minibus-package-with-ngws-rtl-funding-but-not-broader-support/
- CRS R48970, FY2026 Labor-HHS-Education (P.L. 119-75): https://www.everycrsreport.com/reports/R48970.html
- TheDesk, APTS and Ready To Learn (2026-06): https://thedesk.net/2026/06/apts-ready-to-learn-funding-public-tv-educational-house/
- Protect My Public Media, FY2027 budget: https://protectmypublicmedia.org/blog/tag/ready-to-learn/
- PBS help, funder acknowledgements in apps: https://help.pbs.org/support/solutions/articles/12000106172-why-does-pbs-kids-have-funder-acknowledgements-on-its-apps-and-websites-

**Comparable products**
- Khan Academy Kids pricing: https://www.khanacademy.org/kids/pricing
- Khan Academy Kids school and district partnerships: https://www.khanacademy.org/kids/schools-districts/partnership-inquiry
- Khan blog, sustainable funding for early learning: https://blog.khanacademy.org/finding-sustainable-funding-for-early-learning-how-khan-academy-kids-can-help/
- Khan Academy Form 990 data: https://impala.digital/public/profiles/26-1544963/financials/income-statement
- TechCrunch, Duck Duck Moose joins Khan (2016-08-26): https://techcrunch.com/2016/08/26/kids-app-maker-duck-duck-moose-joins-khan-academy/
- EdSurge, Khan buys Duck Duck Moose for $1: https://edsurge.com/news/2016-08-27-khan-academy-buys-children-s-app-developer-duck-duck-moose-for-1
- UChicago, Bedtime Math long-term benefits: https://socialsciences.uchicago.edu/node/4472
- Brookings, "A small dose of Bedtime Math": https://www.brookings.edu/articles/a-small-dose-of-bedtime-math-goes-a-long-way/
- JHU Hub, Laura Overdeck and Bedtime Math: https://hub.jhu.edu/magazine/2015/winter/laura-overdeck-bedtime-math-for-kids
- Sesame Workshop financials: https://sesameworkshop.org/about-us/financials
- Current, Sesame co-distribution with Netflix and PBS KIDS (2025-05): https://current.org/2025/05/sesame-workshop-announces-co-distribution-deal-with-netflix-pbs-kids/
- Fortune, federal grant cuts reach Sesame Street (2025-03-24): https://dc.fortune.com/2025/03/24/the-trump-administrations-abrupt-federal-grant-cuts-have-made-their-way-to-sesame-street-and-they-risk-pulling-the-rug-out-from-under-children/
- ProPublica, MIND Education (EIN 33-0798804): https://projects.propublica.org/nonprofits/organizations/330798804
- MIND Education AR2025 financial report: https://www.mindeducation.org/wp-content/uploads/2025/11/AR2025_Financial-Report.pdf
- THE Journal, Cisco and MIND in Arizona: https://thejournal.com/articles/2011/09/01/cisco-mind-partner-to-bring-math-program-to-arizona-schools.aspx
- Utah STEM Action Center, K-12 math personalized learning software grant: https://stem.utah.gov/educators/funding/k-12-math-personalized-learning-software-grant/
- KQED MindShift, Utah's edtech approach: https://blogs.kqed.org/mindshift/62579/school-ed-tech-money-mostly-gets-wasted-utah-has-a-solution
- Starfall membership: https://store.starfall.com/membership
- Teach Your Monster to Read, "Why is it free?": https://teachyourmonstertoread.com/about-the-game/why-is-it-free
- Usborne, Teach Your Monster to Read: https://usborne.com/us/about-us/teach-your-monster-to-read/
- ScratchJr donate (NSF DRL-1118664): https://sites.bc.edu/scratchjr/donate/
- Scratch Foundation, what we fund: https://scratchfoundation.org/what-we-fund
- onebillion, XPRIZE win: https://onebillion.org/news/2019/05/15/onebillion-wins-global-learning-xprize
- TechCrunch, XPRIZE grand prize winners (2019-05-15): https://techcrunch.com/2019/05/15/xprize-names-two-grand-prize-winners-in-15-million-global-learning-challenge
- Curious Learning on Open Collective: https://opencollective.com/curiouslearnglp
- ProPublica, Curious Learning (EIN 47-1892766): https://projects.propublica.org/nonprofits/organizations/471892766
- EdTech Hub, Curious Learning campaign: https://docs.edtechhub.org/lib/LNI9FZPF
- Duolingo ABC, App Store: https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568
- KDE Dot, GCompris at 20: https://dot.kde.org/2020/11/19/educational-software-gcompris-20-years-old-today
- Learning Equality and Google.org: https://blog.learningequality.org/with-the-help-of-google-orgs-global-education-commitment-kolibri-prepares-to-take-flight-bbb223769c2d
- Apple Arcade for developers: https://developer.apple.com/apple-arcade/

**Stores and payments**
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Apple forums, tips and 3.1.1: https://developer.apple.com/forums/thread/844046 · https://developer.apple.com/forums/thread/678913
- Apple forums, nonprofit fundraising: https://developer.apple.com/forums/thread/770325
- Apple Developer Program fee waiver: https://developer.apple.com/support/fee-waiver
- Google Play Payments policy: https://play.google.com/about/monetization-ads/payments
- Google Play Console help, donations notice: https://support.google.com/googleplay/android-developer/answer/9858738
- Google Play service fees: https://support.google.com/googleplay/android-developer/answer/112622?hl=en
- Google Play registration: https://support.google.com/googleplay/android-developer/answer/10632485?hl=en
- Google Play, EEA/UK/US conditions and fees: https://support.google.com/googleplay/android-developer/answer/14659200
- RevenueCat, App Store and Play fees: https://www.revenuecat.com/blog/engineering/app-store-fees
- MacRumors, Ninth Circuit on external links (2025-12-11): https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/
- GitHub Sponsors: https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors · fees: https://docs.github.com/en/billing/concepts/third-party-payments/github-sponsors

**Nonprofit structure and Ad Grants**
- IRS, Form 1023 and 1023-EZ fees: https://www.irs.gov/charities-non-profits/form-1023-and-1023-ez-amount-of-user-fee
- The Tax Adviser, public support for not-for-profits: https://www.thetaxadviser.com/newsletters/2016/sep/public-support-for-not-for-profits.html
- IRS, private operating foundation support test: https://www.irs.gov/charities-non-profits/private-foundations/private-operating-foundation-support-test
- IRS, private operating foundation classification: https://www.irs.gov/charities-non-profits/request-for-private-operating-foundation-classification-under-irc-4942-j3
- HCB fiscal sponsorship fee: https://help.hcb.hackclub.com/article/18-what-is-the-fiscal-sponsorship-fee-and-how-much-is-it-why-does-hcb-take-a-fiscal-sponsorship-fee-how-does-it-compare-to-other-fiscal-sponsors
- Open Collective Foundation dissolution: https://opencollective.com/foundation/updates/announcement-we-are-dissolving-open-collective-foundation-at-the-end-of-this-year
- Google Ad Grants: https://www.google.com/nonprofits/offerings/google-ad-grants.html
- Google Ad Grants setup guide (Smart campaigns exemption): https://support.google.com/nonprofits/answer/9841491
- Google Ad Grants conversion tracking: https://support.google.com/grants/answer/9297921
- Google Ad Grants account management policy: https://support.google.com/grants/answer/117827
- Ad Grants community thread, Smart campaign availability: https://support.google.com/grants/thread/286691847/smart-campaign-type-not-available?hl=nl

**Foundations and prizes**
- Overdeck Q1 2026 grants: https://overdeck.org/blog/overdeck-family-foundation-awards-10-7-million-in-grants-in-q1-2026
- Overdeck Q2 2026 grants: https://overdeck.org/blog/overdeck-family-foundation-awards-16-5-million-in-grants-in-q2-2026/
- Heising-Simons early math evaluation summary: https://hsfoundation.org/wp-content/uploads/Heising-Simons-Foundation-Early-Math-Evaluation-Report-FINAL-SUMMARY.pdf
- The 74, Gates Foundation's $1.1B math commitment: https://www.the74million.org/article/the-1-1-billion-math-solution-gates-foundation-makes-math-its-top-k-12-priority/
- EdWeek, Gates Foundation and math (2026-07): https://www.edweek.org/teaching-learning/gates-foundation-puts-heavier-emphasis-on-career-readiness-math-is-still-a-priority/2026/07
- SSRC, LEGO Foundation fellowship (2026-06-01): https://www.ssrc.org/announcements/2026/06/01/the-lego-foundation-launches-new-global-research-fellowship/
- Axios, CZI shifts to Biohub (2025-11-06): https://www.axios.com/2025/11/06/zuckerberg-chan-biohub-ai-disease
- Fortune, CZI layoffs (2026-02-01): https://fortune.com/2026/02/01/chan-zuckerberg-initiative-layoffs-all-in-on-ai-biomedical-research/
- UNICEF Venture Fund: https://www.unicef.org/innovation/venturefund
- EdTech Innovation Hub, 2027 Tools Competition: https://www.edtechinnovationhub.com/news/2027-tools-competition-opens-with-45m-for-evidence-based-edtech-and-ai
- Opportunities for Youth, 2027 Tools Competition tracks: https://opportunitiesforyouth.org/2026/09/11/2027-tools-competition-multi-million-dollar-funding-opportunity-for-innovative-education-technology-ai-tools-and-learning-datasets/

**Schools and evidence**
- CEF FY2026 funding table (pre-enactment): https://cef.org/wp-content/uploads/CEFs-FY-2026-Funding-Table-FINAL-1.21.26.pdf
- EdTech Magazine, "ESSER funds are gone" (2026-08): https://edtechmagazine.com/k12/article/2026/08/esser-funds-are-gone-heres-how-k-12-it-leaders-replace-them-perfcon
- EdCircuit, replacing tech without ESSER: https://edcircuit.com/how-will-school-districts-replace-aging-tech-without-esser/
- Digital Promise, Research-Based Design (ESSA Tier 4): https://digitalpromise.org/product-certifications/research-based-design-essa-tier-4/
- Digital Promise, how to earn product certifications: https://digitalpromise.org/product-certifications/how-to-earn-product-certifications

**Copyright, trademarks, clones**
- USPTO, 2025 trademark fee changes: https://www.uspto.gov/trademarks/fees-payment-information/summary-2025-trademark-fee-changes
- DLA Piper, copyrightability of GenAI outputs (USCO Part 2): https://www.dlapiper.com/insights/publications/2025/03/copyrightability-of-genai-outputs-in-the-us-key-developments
- Holland & Knight, Supreme Court refuses AI authorship case (2026-03): https://www.hklaw.com/en/insights/publications/2026/03/the-final-word-supreme-court-refuses-to-hear-case-on-ai-authorship
- LinuxPhoneApps, Shattered Pixel Dungeon: https://linuxphoneapps.org/apps/com.shatteredpixel.shatteredpixeldungeon/
- Software Heritage: https://softwareheritage.org

**Running costs**
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits
- Cloudflare changelog, Pages file limit (2026-01-23): https://developers.cloudflare.com/changelog/2026-01-23-pages-file-limit-increase/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing
- RunPod GPU pricing: https://www.runpod.io/gpu-cloud/pricing
- SAG-AFTRA Tiered Budget Independent IMA: https://sagaftra.org/industry-resources/rates-agreements/tiered-budget-independent-interactive-media-agreement
- SAG-AFTRA IMA Producers Guide: https://sagaftra.org/files/IMA%20Producers%20Guide.pdf

**Repository (R), read this session**
- `LICENSE`, `package.json`, `.gitignore`, `vite.config.ts`, `core/constants.ts`, `parent/ParentArea.tsx`, `firebase.json`
- `scripts/narration/{render.py,PIPELINE.md,lines.json,voice-credits.json}`, `scripts/sprites/generate.py`
- `docs/superpowers/specs/2026-05-28-wonderlings-design.md`, `docs/research/{competitors,engagement-ux}.md`
- `docs/product/land-art-pipeline.md`, `docs/deployment/family-test.md`, `docs/plans/specs/audio-music-sfx.md`
- `docs/plans/longevity/{stores-and-compliance,languages}.md`


## 14. Revision 3: response to the critique

| Sev. | Critique issue | What changed (section) | Agree? |
|---|---|---|---|
| High | Supporter IAP puts an in-app-purchase label on the listing | §5.2 new paragraph; SD3 and SR11: no store billing products; website donations; in-app donations only after nonprofit approval | Agree |
| High | "A nonprofit can't be sold" is wrong | §1 item 9, §5.1 item 3 (edX counter-precedent and three mission locks), §5.3 table | Agree |
| High | Trademark relied on, but the name is not cleared | §1 items 9-11; new SG17 (High) and SD15; SR1 "write now, publish after clearance" | Agree |
| High | Tax and structure analysis incomplete | New §5.3a (IP gift basis, OBBBA, self-dealing, excess holdings, operating-foundation income test, 509(a)(2), hobby loss, middle paths, does the LLC exist); SD1 options (f) and (g) | Agree |
| Medium | COPPA "operator" excludes nonprofits | §3 paragraph; SG18; SR1 pledge clause | Agree |
| Medium | Ad Grants Smart campaigns being phased out | §1 item 9, §5.3 row and bullet, SR6 below new SR6b, SD7. Re-checked by search: Google Ads API stops new Smart campaigns 2026-08-03; Ad Grants status conflicting | Agree |
| Medium | R2 hostname breaks the same-origin CSP; per-line reasoning wrong | §1 item 1, §6.1 hosting row and arithmetic, SR3 | Agree |
| Medium | Fixed cost too low; CI lock not cited | §6.1 recomputed ($1.5k-$5k); SG4 cites the lock, noting that Actions may since have been turned off on purpose | Agree, with that nuance from the *engineering* critique |
| Medium | Renumbering broke *evidence*'s cross-references; SG8 says no file | §10.1 ID map; SG8 rewritten; *evidence* revision 2 updated | Agree |
| Medium | Contradiction with *evidence* on public-app data | M4 and SD12 restated; *evidence* §5.4 now study-only | Agree |
| Medium | Paid kit and Supporter perk include child materials | §5.6 item 2 (child printables free to all); §5.2 no early access | Agree |
| Medium | Kit revenue rests on a non-transferable comparable | §5.6: what Khan's price buys, the Title I share, a priced pilot, the QR class view replaces reporting | Agree |
| Medium | Utah depends on per-student usage data | §5.6 state-programme bullet; SR7 | Agree |
| Medium | Voices "already compatible" | §5.8 removed; SR9 budgets consented voices | Agree |
| Medium | AI-written code copyright and chain of title | New SG16 | Agree |
| Medium | Evidence funding default leans the wrong way | §5.4 expected value with Phase II, 9-month Phase I, PI rule; §5.5 and SD5 default to a founder-funded independent evaluation | Agree |
| Medium | Free growth channels missing | New SR6b (Teacher Approved, Common Sense, App Store Featuring Nominations, editorial) | Agree |
| Medium | Middle paths and DAF missing; does the LLC exist | §5.3a items 5-6; SD1 (f), (g); SD13 DAF | Agree |
| Low | Bedtime Math overstated | §1 item 3: founder-funded, contested (Frank 2016) | Agree |
| Low | Payment safeguards stop at the web layer | M8 (native plugins), SG10 (egress check, stronger gate) | Agree |
| Low | SD10 vs *living-world* WD1 | SD10 made one decision with WD1 | Agree |
| Low | Stale facts | M6 (ANPRM), Starfall, Sesame, Title figures labelled; §10.2 | Agree |
| (note) | The brief's summary said nothing was committed | The second revision was committed in `abfac03`; this revision is uncommitted | Agree |
