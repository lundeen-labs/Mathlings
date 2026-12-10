import marimo

__generated_with = "0.24.2"
app = marimo.App(width="full")


@app.cell
def _():
    import os
    from pathlib import Path

    import altair as alt
    import duckdb
    import marimo as mo
    import pandas as pd

    return Path, alt, duckdb, mo, os, pd


@app.cell
def _(mo):
    mo.md(
        """
# Wonderlings for years: the longevity roadmap (2026-11-29)

**Problem.** Tyler wants Wonderlings to "blow up and stay around for years" without breaking a single
non-negotiable. Six research tracks (stores and compliance, languages, evidence without tracking,
sustainability, the living world, engineering health) each produced gaps, recommendations and
decisions, and each was revised after an adversarial critique.

**Context.** The synthesis is `docs/plans/2026-11-29-longevity-plan.md`. This board holds its
12-month roadmap and its consolidated decisions as DuckDB tables (`longevity_roadmap`,
`longevity_decisions`), so they can be filtered here and queried later.

**Objective.** See what each quarter asks of whom, which items block a public launch, and which
decisions Tyler has to make first. Filter by track, quarter, status and launch blocker.
"""
    )
    return


@app.cell
def _(Path, duckdb, mo, os, pd):
    # The lists below are the single source for the plan's §2 and §3 tables (generated from them).
    QUARTERS = [('Q1', 'Dec 2026 - Feb 2027'), ('Q2', 'Mar - May 2027'), ('Q3', 'Jun - Aug 2027'), ('Q4', 'Sep - Nov 2027')]

    ROADMAP = [('Q1',
      'stores',
      'Pause new public promotion of the name; attorney clearance search (USPTO TSDR, common law, EUIPO, UKIPO, WIPO)',
      'Tyler + Counsel',
      'not started',
      True,
      'stores G1, D1; sustain SG17, SD15'),
     ('Q1',
      'stores',
      'Confirm whether the LLC exists; D-U-N-S; organization developer accounts; written IP assignment from Tyler',
      'Tyler + Counsel',
      'decision needed',
      True,
      'stores D2, G19; sustain §5.3a, SG16'),
     ('Q1',
      'stores',
      "Vetted privacy sentences (§5.0) and a copy gate; fix NameView's sentence",
      'Eng + Content',
      'not started',
      True,
      'stores §5.0, G4'),
     ('Q1',
      'stores',
      "Forced choice 'Include my child's name?' on export; fix 'anonymous backup' comments",
      'Eng + Content',
      'not started',
      True,
      'stores G22, D15; evidence EG3'),
     ('Q1',
      'stores',
      'Web release hazards: service worker prompt mode (no mid-activity reload), hashed narration, VersionError catch '
      'and blocking handler',
      'Eng',
      'not started',
      True,
      'stores G23, G24, G15; liveops WR15'),
     ('Q1',
      'stores',
      "Persistent storage by the voicepacks rule (Firefox only from the grown-ups' area); Add to Home Screen nudge on iOS Safari",
      'Eng',
      'not started',
      False,
      'stores G25; engineering P1, D7; evidence EG7'),
     ('Q1',
      'stores',
      'Native blockers: hide recorder or add mic key, gate before the name screen, export via Filesystem + Share, '
      'WebView MetricsOptOut, privacy manifest',
      'Eng',
      'not started',
      True,
      'stores G2, G3, G5, G26, G11, D5'),
     ('Q1',
      'stores',
      'Hosting: Blaze with alerts plus a billing-disable hook; security headers on firebase.json',
      'Eng + Tyler',
      'not started',
      True,
      'stores G7, D7'),
     ('Q1',
      'stores',
      'Counsel opinion on age-assurance laws before California AB 1043 (2027-01-01); written significant-change policy',
      'Counsel',
      'not started',
      False,
      'stores R11'),
     ('Q1',
      'sustain',
      'Write the Free Forever pledge with the COPPA clause (publish only after the name clears)',
      'Tyler + Content',
      'not started',
      False,
      'sustain SR1, SG18'),
     ('Q1',
      'sustain',
      'Written funding commitment and reserve (segregated account or donor-advised fund), evidence budget included',
      'Tyler',
      'decision needed',
      False,
      'sustain SD13, SG5, SG8'),
     ('Q1',
      'sustain',
      'Second admin on stores, hosting and GitHub billing; key escrow; succession letter',
      'Tyler',
      'not started',
      False,
      'sustain SG4, SD9'),
     ('Q1',
      'sustain',
      "No in-app purchases; remove the spec's 'family unlock'",
      'Tyler',
      'decision needed',
      False,
      'sustain SD3, SG1'),
     ('Q1',
      'sustain',
      'Archive rebuild inputs (voices, raw art, model versions, seeds) off the E: drive in two places; restore test',
      'Eng',
      'not started',
      False,
      'sustain SG3, SR2; engineering §1 item 8'),
     ('Q1',
      'engineering',
      'Integrate the two trunks: name the canonical line, merge order, conflict owner, full gate',
      'Tyler + Eng',
      'decision needed',
      True,
      'engineering §3.0, rec 0, D11'),
     ('Q1',
      'engineering',
      'CI decision (default: no hosted CI) plus a gate report per release and a pre-push hook',
      'Tyler + Eng',
      'decision needed',
      False,
      'engineering §3.1, D1'),
     ('Q1',
      'engineering',
      'Port the banana-drag fix (f95f5cd); fix or fixme the phone seesaw; loud visual-test skip',
      'Eng',
      'not started',
      False,
      'engineering §3.2'),
     ('Q1',
      'engineering',
      'vite 7.3.8 and vitest 4.1.12; supply-chain basics (cooldown, ignore-scripts allow-list, audit signatures)',
      'Eng',
      'not started',
      False,
      'engineering §3.3, rec 7'),
     ('Q1',
      'liveops',
      'Growth rules W1-W10 as tests (date-read scan, banned phrases, id snapshot incl. items)',
      'Eng',
      'not started',
      False,
      'liveops WR1'),
     ('Q1',
      'liveops',
      "Replace 'I miss you!' with an honest invitation; no novelty claims",
      'Eng + Content',
      'not started',
      False,
      'liveops WR7, WD6'),
     ('Q1',
      'evidence',
      'Attempt v2 fields, build stamps and the lifecycle-to-session attempt summary',
      'Eng',
      'not started',
      False,
      'evidence ER3, EG1, EG2'),
     ('Q1',
      'evidence',
      'Error boundary, on-device error log (codes, no profile text), WebView process-death handlers',
      'Eng',
      'not started',
      False,
      'evidence ER5, EG6, EG15'),
     ('Q1',
      'evidence',
      "Visible, spoken 'grown-ups can see your journal' notice",
      'Eng + Content',
      'not started',
      False,
      'evidence EG14'),
     ('Q1',
      'languages',
      'English fix: spoken_form rewrites U+2212; plan its move to i18n/format.ts',
      'Eng',
      'not started',
      False,
      'languages rec 1'),
     ('Q1',
      'languages',
      'Pin and mirror Chatterbox code and weights by hash; record the render environment',
      'Eng',
      'not started',
      False,
      'languages §3.4'),
     ('Q1',
      'build',
      'Curriculum waves 0 and 1a (on PR #3) land on the canonical trunk',
      'Eng',
      'in progress',
      False,
      'curriculum §5.3; engineering §3.0'),
     ('Q2',
      'stores',
      "Trust pack: privacy policy (bundled in app), children's notice, support page, accessibility statement; one "
      'counsel review',
      'Tyler + Counsel + Content',
      'not started',
      True,
      'stores R3, G6, G8, §5'),
     ('Q2',
      'stores',
      'TestFlight and Play internal/closed tracks for family testers; Play App Signing with the existing key',
      'Eng + Tyler',
      'not started',
      True,
      'stores D10, G18'),
     ('Q2',
      'stores',
      'Store listings: Kids 6-8 and Families; Accessibility Nutrition Labels audit; App Review notes',
      'Content',
      'not started',
      True,
      'stores R5, §6'),
     ('Q2',
      'stores',
      'Native egress evidence each release (iOS App Privacy Report, Android capture); WebKit Playwright project',
      'Eng',
      'not started',
      True,
      'stores §7.3, G16, G26'),
     ('Q2',
      'stores',
      'Schools pack before ADA Title II (2027-04-26): VPAT 2.5 INT, NDPA v2, per-platform privacy statements, Chromebook '
      'notes',
      'Eng + Tyler',
      'not started',
      False,
      'stores R9, §8'),
     ('Q2',
      'stores',
      'Submit to the App Store and Google Play (only once the name has cleared)',
      'Tyler + Eng',
      'not started',
      True,
      'stores §7'),
     ('Q2',
      'engineering',
      'Per-land asset packs and asset/precache budget, same origin only (voicepacks spec)',
      'Eng',
      'not started',
      True,
      'engineering rec 3, §3.6; voicepacks'),
     ('Q2',
      'engineering',
      'v4 schema plan (Elo and solved snapshots, error log, profile registry); DB_VERSION only rises',
      'Eng',
      'not started',
      False,
      'engineering P4, P5; evidence EG13'),
     ('Q2',
      'engineering',
      'Node 24 before Node 22 end of life (2027-04-30)',
      'Eng',
      'not started',
      False,
      'engineering D9'),
     ('Q2',
      'engineering',
      'Freeze Godot with real steps (pin data, retire drift guard and CI job)',
      'Eng',
      'not started',
      False,
      'engineering D2; liveops WR12, WG19'),
     ('Q2',
      'sustain',
      'Counsel session on structure: mission locks, 509(a)(2), IP basis, private-foundation rules',
      'Tyler + Counsel',
      'decision needed',
      False,
      'sustain SD1, §5.3a'),
     ('Q2',
      'sustain',
      'Commission consented voice licences for the narrator and core cast; human-authored model sheets',
      'Tyler',
      'not started',
      False,
      'stores D8; sustain SR9, SD14; languages 4'),
     ('Q2',
      'evidence',
      'Tier IV pack: logic model, annotated bibliography, qualitative study; Digital Promise application',
      'Tyler + Partner',
      'not started',
      False,
      'evidence ER2, D4'),
     ('Q2',
      'evidence',
      'Find the research partner and an independent evaluator; feasibility pilot (2-4 classrooms)',
      'Tyler',
      'not started',
      False,
      'evidence ER6, §5.7'),
     ('Q2',
      'evidence',
      'Parent learning report on the device (getting-better measures that move)',
      'Eng + Content',
      'not started',
      False,
      'evidence ER4, §5.2'),
     ('Q2',
      'evidence',
      'Family playtest protocol and rounds',
      'Tyler + Content',
      'not started',
      False,
      'evidence ER7, §5.6'),
     ('Q2',
      'liveops',
      "Release moments with three rules; journal News page; grown-up What's new",
      'Eng',
      'not started',
      False,
      'liveops WR4, §6.2'),
     ('Q2',
      'liveops',
      'Land packs for areas built from existing kinds; count lane A areas first',
      'Eng',
      'not started',
      False,
      'liveops WR2, §6.8'),
     ('Q2',
      'languages',
      'i18n layer in English with no visible change (catalogs, shown and said forms, html[lang])',
      'Eng',
      'not started',
      False,
      'languages rec 1'),
     ('Q2',
      'languages',
      'Test a maintained voice engine and the es-mx-latam finetune on Spanish (licence first)',
      'Eng',
      'not started',
      False,
      'languages §3.4, decision 4'),
     ('Q2',
      'build',
      'Curriculum wave 1b and the start of wave 2 (number core families)',
      'Eng',
      'planned',
      False,
      'curriculum §5.3'),
     ('Q3',
      'stores',
      'Public launch: Play staged rollout, App Store phased release, web on the custom domain',
      'Tyler + Eng',
      'not started',
      True,
      'stores §7.1-7.3'),
     ('Q3',
      'stores',
      'Move the site and its audio to one hostname on a flat-cost host before any press push',
      'Eng',
      'not started',
      False,
      'stores D7, R7; sustain SR3'),
     ('Q3',
      'sustain',
      'Free channels: Teacher Approved, Common Sense review and privacy evaluation, App Store Featuring Nominations',
      'Tyler + Content',
      'not started',
      False,
      'sustain SR6b; liveops WD13'),
     ('Q3',
      'sustain',
      'Form the 501(c)(3) if SD1 stays (d); move the pledge and reserve',
      'Tyler + Counsel',
      'decision needed',
      False,
      'sustain SD1, SR4'),
     ('Q3',
      'sustain',
      'Classroom Kit priced pilot in 10-20 schools; child printables free to all',
      'Tyler + Content',
      'not started',
      False,
      'sustain SR7, §5.6'),
     ('Q3',
      'liveops',
      'Late-July land release (Tier 1 cadence)',
      'Eng + Content',
      'not started',
      False,
      'liveops WD1; sustain SD10'),
     ('Q3',
      'evidence',
      'Device-local profiles for shared tablets (after asking schools how devices are managed)',
      'Eng',
      'not started',
      False,
      'evidence ER8; stores D16'),
     ('Q3',
      'languages',
      'Spanish catalogs: professional localizer plus bilingual K-2 educator; first-run language step',
      'Content',
      'not started',
      False,
      'languages rec 2, 12'),
     ('Q3',
      'engineering',
      'Play target API floor by 2027-08-31 (expected API 37)',
      'Eng',
      'not started',
      False,
      'stores §7.6'),
     ('Q3',
      'engineering',
      'Toolchain majors branch (vite 8, vitest 5, zod 4, plugin-react 6, happy-dom 21)',
      'Eng',
      'not started',
      False,
      'engineering rec 7'),
     ('Q3',
      'build',
      'Curriculum wave 2 continues (Jungle and Reef complete)',
      'Eng',
      'planned',
      False,
      'curriculum §5.3'),
     ('Q4',
      'evidence',
      'Tier III correlational study, 2027-28 school year, run by the partner or evaluator',
      'Partner',
      'not started',
      False,
      'evidence ER11'),
     ('Q4',
      'evidence',
      'Class cards by QR, teacher view behind a passcode, no ranking',
      'Eng',
      'not started',
      False,
      'evidence ER9, EG16'),
     ('Q4',
      'languages',
      'Spanish (es-419) math lands, interface, grown-up area and listings, US-only',
      'Content + Eng',
      'not started',
      False,
      'languages rec 2, decision 16'),
     ('Q4',
      'liveops',
      'Quarterly drop: Rainy Season look and short stories (no completion rewards)',
      'Eng + Content',
      'not started',
      False,
      'liveops WR8'),
     ('Q4',
      'sustain',
      'Website donations; in-app donations only after nonprofit approval; Ad Grants decision',
      'Tyler + Eng',
      'decision needed',
      False,
      'sustain SR11, SR6, SD7'),
     ('Q4',
      'stores',
      'Amazon Appstore for Fire Kids tablets (universal build with every pack)',
      'Eng',
      'not started',
      False,
      'stores D17; voicepacks Q13'),
     ('Q4',
      'engineering',
      'Yearly restore test of the archived rebuild inputs; upkeep calendar',
      'Eng',
      'not started',
      False,
      'sustain SR2; engineering §7'),
     ('Q4',
      'build',
      'Curriculum wave 3 starts (measurement, time, data, money)',
      'Eng',
      'planned',
      False,
      'curriculum §5.3')]

    DECISIONS = [('L1',
      'The name',
      "Keep 'Mathlings' if it clears / rename now",
      'A pending MATHLINGS filing in Class 41 (Spritebox LLC, 2026-04-09) may have priority; a rename is cheapest before '
      'stores, press and domains',
      "Pause new public promotion now; clear US and internationally; keep only if it clears, then file in the entity's "
      'name; pick a fallback in parallel',
      'Q1 (now)',
      'stores D1, G1; sustain SG17, SD15'),
     ('L2',
      'Entity and structure',
      'LLC only / 501(c)(3) now / LLC now and founder-funded 501(c)(3) by end 2027 / public benefit corporation / '
      'mission-controlled LLC',
      'An LLC keeps SBIR and speed; a nonprofit gives donations, Ad Grants, foundations and permanence, but can still '
      "sell its assets, and Tyler's IP gift deducts only at cost basis",
      'Confirm the LLC exists; LLC for the store launch; 501(c)(3) by end 2027 with explicit mission locks, aiming at '
      '509(a)(2) public-charity status; counsel session first',
      'Q1 confirm; Q2 counsel; Q3 form',
      'stores D2; sustain SD1, §5.3a'),
     ('L3',
      "Tyler's funding commitment",
      'Unstated / private / public with a reserve',
      'A public horizon is the strongest trust signal but must be backed by money set aside (FTC Act §5)',
      'Public, with a segregated reserve or donor-advised fund first; include the evidence budget',
      'Q1',
      'sustain SD13, SG5, SG8'),
     ('L4',
      'Budget tier and content cadence (one decision)',
      'Tier 1: one land a year plus stories and seasons / Tier 2 (3-5 people, about $400k-$900k a year): two lands a '
      'year plus quarterly drops',
      "The limit is engine work (new kinds, reading and science engines), not content; Tier 2 finishes Book 1's math "
      'lands in about 3-4 years',
      'Tier 1 by default; Tier 2 only if Tyler commits the money',
      'Q1',
      'sustain SD10; liveops WD1, §6.8'),
     ('L5',
      'How grown-ups pay',
      'None / Supporter IAP / website donations only / family unlock',
      "Any IAP puts an 'In-App Purchases' label on both listings and costs the Apple fee waiver; a family unlock breaks "
      'M2',
      "No store billing products; website donations; in-app donations only after nonprofit approval; delete 'family "
      "unlock' from the spec",
      'Q1',
      'sustain SD3, SG1'),
     ('L6',
      'CI',
      'No hosted CI with local gates and a gate report / fix billing and budget $50 a month / public repo / self-hosted',
      'Tyler said on 2026-11-03 GitHub is for version control only; hosted CI gives third-party-reproducible evidence; a '
      'public repo needs a history audit first',
      'No hosted CI (local gates, pre-push hook, gate report saved with each release) unless Tyler wants it back',
      'Q1',
      'engineering D1, §3.1'),
     ('L7',
      'The canonical trunk',
      'This branch (reef) / PR #3 (curriculum waves, generator split) / merge both',
      'Every week apart makes the merge harder; PR #3 also carries owner decisions',
      "Merge both, PR #3's generator layout first, reef re-expressed in it",
      'Q1 (now)',
      'engineering D11, §3.0'),
     ('L8',
      'Web hosting',
      'Firebase with alerts only / alerts plus a billing-disable hook / one hostname on a flat-cost host',
      'Alerts do not cap spend; a public 124 MB file invites denial of wallet; a second hostname breaks the CSP and the '
      'privacy e2e',
      'Alerts plus a disable hook now; move the whole site, or its audio through a same-hostname route, before any press '
      'push',
      'Q1 now; Q3 move',
      'stores D7; sustain SR3; engineering §3.6'),
     ('L9',
      'Store posture',
      'Kids 5-and-under / Kids 6-8 / Education only; Families vs mixed audience',
      "Kids Category is 'once in, always in', which locks the non-negotiables in; one age band per app",
      'Apple Kids 6-8; Google Families 5 and under plus 6-8; organization accounts',
      'Q2',
      'stores D3, D4; liveops WD9'),
     ('L10',
      "The child's name and voice in v1",
      'Ship the recorder / hide it in native v1; name in backups by default / out / forced choice',
      'The recorder needs a mic key and a gate; a name in every backup file spreads PII',
      "Hide the recorder in native v1; a forced 'Include my child's name?' choice on export",
      'Q1',
      'stores D5, D15, G22'),
     ('L11',
      'Parental gate',
      'Keep a x b (3..9) / harder arithmetic / a x b plus an accessible alternative',
      'Harder arithmetic shuts out grown-ups with dyscalculia or another language',
      "Keep a x b, add a described press-and-hold alternative, localize it, speak 'ask a grown-up'; a stronger gate for "
      'any payment entry or teacher view',
      'Q2',
      'stores D14; evidence D13'),
     ('L12',
      'Voices',
      'Keep dataset clones / commission finished lines / pay actors for consented cloning-reference licences',
      'Each mascot is a clone of an identifiable volunteer; CC BY covers copyright, not voice rights; per-land parity '
      'matters',
      "Paid, consented cloning-reference licences for the narrator and each land's core cast, in every language, before "
      'a marketing push or character licensing',
      'Q2',
      'stores D8; languages decision 4; sustain SR9'),
     ('L13',
      'Research data',
      "Never / study build only / study code from a consent form / public 'Help improve' button",
      'A public sharing button contradicts M4 and invites files to the support inbox',
      'Study build or a consent-form study code only; files go to the partner or evaluator, never Lundeen Labs',
      'Q2',
      'sustain M4, SD12; evidence D2, D12'),
     ('L14',
      'Evidence ambition and money',
      'Tier IV only / Tier III by 2028 / Tier I or II by 2030; SBIR / IES / founder-funded evaluator',
      'IES was cut deeply; Tier IV does not open Section 1003 money; Tyler can pay for a credible evaluation now',
      'Tier IV in Q2 2027 (with a qualitative study), Tier III in 2027-28, Tier I or II 2028-30 via an independent '
      'evaluator Tyler funds; publish everything',
      'Q2',
      'evidence D4, D9; sustain SD5'),
     ('L15',
      'Several children on one device',
      'Later / before school outreach / never (rely on Shared iPad)',
      'Without profiles a classroom shares one learner model per tablet',
      'Decide before school outreach; animal-face profiles after asking schools how devices are managed',
      'Q2',
      'stores D16; evidence D8, ER8'),
     ('L16',
      "Unbuilt lands on the children's map",
      'Show all with the paintbrush / open lands plus the next one / hide',
      "With 29 areas waiting on engines, 'being painted' is a promise many children will never see kept",
      "Children see open lands plus the next one; the full map on a grown-ups' roadmap page",
      'Q2',
      'liveops WD2, WG15'),
     ('L17',
      'Reward rules',
      "This plan's first draft / reward-engine.md",
      'Two designs would mean every land invents its own',
      "Adopt reward-engine.md; naps visible in the den only, never spoken at launch; no 'wait N days' shown",
      'Q1',
      'liveops WD7; reward-engine.md'),
     ('L18',
      'Godot',
      'Parity / freeze / retire',
      'Parity doubles every land; the freeze still needs real steps',
      'Freeze now with real steps; retire at the next milestone',
      'Q2',
      'engineering D2; liveops WD11'),
     ('L19',
      'First language and where',
      'Spanish es-419 US-only / US and Mexico / several at once',
      'Mexico needs its own curriculum, law and ratings research',
      'Spanish es-419, US-only first; Mexico later after research',
      'Q3',
      'languages decisions 1, 2, 16'),
     ('L20',
      'Bridging two languages',
      'Per-line tap / separation per session or land / grown-up-only co-play / a math-words card',
      'The cited evidence supports keeping languages apart, not concurrent translation',
      "Separation plus a 'math words in both languages' card; grown-up opt-in co-play",
      'Q3',
      'languages decision 6'),
     ('L21',
      "What 'dyslexia fonts' means",
      'A named dyslexia font / clear letterforms, size and spacing control / both',
      'Dyslexia fonts showed no benefit; spacing has mixed evidence',
      'Clear letterforms (Atkinson, Andika for letters being learned) plus a spacing setting',
      'Q2',
      'languages decision 15'),
     ('L22',
      'Store news channels',
      'Featuring Nominations / In-App Event cards / Google promotional content',
      "An event card published early can notify a child's device",
      'Featuring Nominations; event cards only on the opening day; no push ever',
      'Q3',
      'liveops WD13'),
     ('L23',
      'Open-source licence',
      'View-only / engine Apache-2.0 / engine plus curriculum CC BY-SA',
      'Trust and survival vs copies; needs the name cleared and the chain of title',
      'Engine Apache-2.0 and curriculum CC BY-SA after the name clears and the IP assignment is signed',
      'Q4',
      'sustain SD4, SG16'),
     ('L24',
      'Grade band',
      'K-2 / K-3 in this app / K-5',
      'One band per app; the Made for Kids flag locks',
      'K-3 in this app in the 6-8 band; decide grades 4-5 in 2028',
      '2028',
      'liveops WD9')]

    _quarter_labels = dict(QUARTERS)
    _rows = []
    for _q, _track, _item, _owner, _status, _blocker, _ref in ROADMAP:
        _rows.append(
            {
                "quarter": _q,
                "quarter_label": f"{_q} ({_quarter_labels[_q]})",
                "quarter_order": int(_q[1:]),
                "track": _track,
                "item": _item,
                "owner": _owner,
                "status": _status,
                "launch_blocker": bool(_blocker),
                "ref": _ref,
            }
        )
    _roadmap_frame = pd.DataFrame(_rows)
    _decision_frame = pd.DataFrame(
        DECISIONS, columns=["id", "decision", "options", "trade_offs", "default", "decide_by", "refs"]
    )

    # Same file as the research board (already gitignored); override with WONDERLINGS_DUCKDB.
    _db_path = os.environ.get("WONDERLINGS_DUCKDB") or str(Path(mo.notebook_dir()) / "research.duckdb")
    db_note = f"DuckDB file: `{_db_path}`"
    try:
        con = duckdb.connect(_db_path)
    except duckdb.IOException:
        con = duckdb.connect(":memory:")
        db_note = f"`{_db_path}` is locked by another notebook, so this session uses an in-memory DuckDB."
    con.register("roadmap_frame", _roadmap_frame)
    con.execute("CREATE OR REPLACE TABLE longevity_roadmap AS SELECT * FROM roadmap_frame")
    con.unregister("roadmap_frame")
    con.register("decision_frame", _decision_frame)
    con.execute("CREATE OR REPLACE TABLE longevity_decisions AS SELECT * FROM decision_frame")
    con.unregister("decision_frame")
    roadmap = con.execute("SELECT * FROM longevity_roadmap ORDER BY quarter_order, track").df()
    return con, db_note, roadmap


@app.cell
def _(mo, roadmap):
    track_pick = mo.ui.multiselect(
        options=sorted(roadmap["track"].unique()),
        value=sorted(roadmap["track"].unique()),
        label="Track",
    )
    quarter_pick = mo.ui.multiselect(
        options=sorted(roadmap["quarter"].unique()),
        value=sorted(roadmap["quarter"].unique()),
        label="Quarter",
    )
    status_pick = mo.ui.multiselect(
        options=sorted(roadmap["status"].unique()),
        value=sorted(roadmap["status"].unique()),
        label="Status",
    )
    blockers_only = mo.ui.switch(value=False, label="Launch blockers only")
    search_box = mo.ui.text(placeholder="filter items, e.g. narration", label="Search")
    mo.hstack([track_pick, quarter_pick, status_pick, blockers_only, search_box], wrap=True)
    return blockers_only, quarter_pick, search_box, status_pick, track_pick


@app.cell
def _(blockers_only, con, quarter_pick, search_box, status_pick, track_pick):
    _tracks = list(track_pick.value) or ["__none__"]
    _quarters = list(quarter_pick.value) or ["__none__"]
    _statuses = list(status_pick.value) or ["__none__"]
    filtered = con.execute(
        """
        SELECT *,
               row_number() OVER (PARTITION BY quarter, track ORDER BY launch_blocker DESC, item) AS slot
        FROM longevity_roadmap
        WHERE track IN (SELECT unnest(?)) AND quarter IN (SELECT unnest(?))
          AND status IN (SELECT unnest(?))
          AND (NOT ? OR launch_blocker)
          AND lower(item) LIKE '%' || lower(?) || '%'
        ORDER BY quarter_order, track, slot
        """,
        [_tracks, _quarters, _statuses, blockers_only.value, search_box.value],
    ).df()
    return (filtered,)


@app.cell
def _(alt, db_note, filtered, mo):
    # Okabe-Ito colours; status is also written in the tooltip and the table, and blockers carry a shape.
    _status_scale = alt.Scale(
        domain=["done", "in progress", "planned", "not started", "decision needed", "blocked"],
        range=["#E69F00", "#56B4E9", "#F0E442", "#999999", "#CC79A7", "#0072B2"],
    )
    _shape_scale = alt.Scale(domain=[True, False], range=["triangle-up", "circle"])
    _chart = (
        alt.Chart(filtered)
        .mark_point(size=200, filled=True, opacity=0.9, stroke="#000000", strokeWidth=0.4)
        .encode(
            x=alt.X("quarter_label:O", title="Quarter", sort=alt.SortField("quarter_order")),
            xOffset=alt.XOffset("slot:O"),
            y=alt.Y("track:N", title="Track"),
            color=alt.Color("status:N", scale=_status_scale, title="Status"),
            shape=alt.Shape("launch_blocker:N", scale=_shape_scale, title="Launch blocker"),
            tooltip=["quarter_label", "track", "item", "owner", "status", "launch_blocker", "ref"],
        )
        .properties(width=820, height=320, title="Each mark is one roadmap item; triangles block a public launch")
    )
    _n_block = int(filtered["launch_blocker"].sum()) if len(filtered) else 0
    mo.vstack(
        [
            mo.md(
                f"**{len(filtered)} items** match the filters, **{_n_block}** of them launch blockers. "
                "Colour is status (orange done, sky blue in progress, yellow planned, grey not started, "
                "purple decision needed, dark blue blocked); a triangle marks a launch blocker. "
                f"Hover a mark for the item, its owner and the track IDs. {db_note}"
            ),
            mo.ui.altair_chart(_chart),
        ]
    )
    return


@app.cell
def _(alt, con, filtered, mo):
    # One small graphic per data column (item and ref are free text, shown in the table below).
    con.register("filtered_frame", filtered)
    _owners = con.execute(
        "SELECT trim(o) AS owner, count(*) AS items FROM filtered_frame, "
        "unnest(string_split(owner, '+')) AS t(o) GROUP BY 1 ORDER BY 2 DESC"
    ).df()
    con.unregister("filtered_frame")

    def _bar(frame, field, title, sort="-x"):
        return (
            alt.Chart(frame)
            .mark_bar(color="#0072B2")
            .encode(
                y=alt.Y(f"{field}:N", title=None, sort=sort),
                x=alt.X("count():Q", title="items"),
                tooltip=[field, "count()"],
            )
            .properties(width=220, height=150, title=title)
        )

    _quarter = _bar(filtered, "quarter_label", "Quarter (quarter_label)", sort="ascending")
    _track = _bar(filtered, "track", "Track (track)")
    _status = _bar(filtered, "status", "Status (status)")
    _blocker = _bar(filtered, "launch_blocker", "Launch blocker (launch_blocker)")
    _owner = (
        alt.Chart(_owners)
        .mark_bar(color="#56B4E9")
        .encode(
            y=alt.Y("owner:N", title=None, sort="-x"),
            x=alt.X("items:Q", title="items (shared items count for each owner)"),
            tooltip=["owner", "items"],
        )
        .properties(width=220, height=150, title="Owner (owner, split on '+')")
    )
    mo.vstack(
        [
            mo.md("### Every column, one panel each"),
            mo.ui.altair_chart(alt.hconcat(_quarter, _track, _status) & alt.hconcat(_blocker, _owner)),
        ]
    )
    return


@app.cell
def _(filtered, mo):
    mo.vstack(
        [
            mo.md("### The filtered roadmap"),
            mo.ui.table(
                filtered[["quarter_label", "track", "item", "owner", "status", "launch_blocker", "ref"]],
                page_size=20,
                selection=None,
            ),
        ]
    )
    return


@app.cell
def _(con, mo):
    _when = con.execute("SELECT DISTINCT decide_by FROM longevity_decisions ORDER BY 1").df()["decide_by"].tolist()
    decide_pick = mo.ui.multiselect(options=_when, value=_when, label="Decide by")
    decision_search = mo.ui.text(placeholder="e.g. voices, CI, name", label="Search decisions")
    mo.vstack([mo.md("---\n## Decisions for Tyler (each with a recommended default)"), mo.hstack([decide_pick, decision_search])])
    return decide_pick, decision_search


@app.cell
def _(con, decide_pick, decision_search, mo):
    _picked = list(decide_pick.value) or ["__none__"]
    _decisions = con.execute(
        """
        SELECT id, decision, "default" AS recommended_default, decide_by, options, trade_offs, refs
        FROM longevity_decisions
        WHERE decide_by IN (SELECT unnest(?))
          AND lower(decision || ' ' || options || ' ' || "default") LIKE '%' || lower(?) || '%'
        ORDER BY CAST(substr(id, 2) AS INTEGER)
        """,
        [_picked, decision_search.value],
    ).df()
    mo.vstack(
        [
            mo.md(f"**{len(_decisions)} decisions** match. L1, L2, L5, L7, L8, L9 and L10 gate a public launch."),
            mo.ui.table(_decisions, page_size=12, selection=None),
        ]
    )
    return


@app.cell
def _(mo):
    mo.md(
        """
### Query it later

```sql
-- launch blockers still open, by owner
SELECT owner, quarter, item FROM longevity_roadmap
WHERE launch_blocker AND status <> 'done' ORDER BY quarter_order, owner;
-- what each quarter asks of Tyler
SELECT quarter, count(*) FROM longevity_roadmap WHERE owner LIKE '%Tyler%' GROUP BY 1 ORDER BY 1;
```
"""
    )
    return


if __name__ == "__main__":
    app.run()
