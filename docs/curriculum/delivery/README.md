# Curriculum delivery log

One row per step of the roadmap in `docs/curriculum/architecture.md`. Each wave has a contract file here; gates run
locally (there is no CI).

| Step | Contract | Status | Commit(s) | Gates |
|---|---|---|---|---|
| Wave 0 remainder + 1a foundation (F0.1-F0.6) | `wave-0-1a.md` §3 F0 | in progress: F0.1 (gates, narration ledger), F0.2 (locks removed), F0.3 (mechanical split) and F0.4 (kind model, one answer key) done; F0.5-F0.6 next | F0.1 `a069922` `0a9ae93` `43c2cd0`; F0.2 `20045af`; F0.3 `02cf359` `d582b05` `ff39bf1` `70aad77` `59bf4ca` `567ea98` `5169a2d`; F0.4 `634ba7d` `525019a` `3f86514` `22eea35` `3d9e5c0`, review fix `ce33e15` (deviations: "F0.4 as built" in `wave-0-1a.md` §3) | after F0.2: verify 1,098 tests / 109 files, knip clean; e2e 80 passed + the known phone seesaw red (visual excluded); lhci a11y 1, best practices 1, SEO 1. After F0.3: verify 1,111 tests / 132 files, knip clean; e2e 80 passed + the known phone seesaw red (visual excluded); live check of the first item of all four stations (ask, every piece's name, the ten-frame praise) identical between the `be446ad` build and HEAD; behaviour dump (CONTENT, every generator, hint rung, diagnosis over 355 answers, correction, abstract sentence and hint, story ask and praise at every tier, skin, piece label and built scene, for 597 items plus 209 hand-built ones) byte-identical to `be446ad`; `lines.json`, `pending.json` and `godot/data/*.json` unchanged; entry chunk 180,840 B gzip (was 180,439). After F0.4: verify 1,167 tests / 136 files, knip clean; e2e 80 passed + the known phone seesaw red (visual excluded); the F0.3 behaviour dump byte-identical to `be446ad` once the 32 stamped `variant` fields (8 chain, 24 leap) are stripped; live check of all four stations identical to F0.3; `check:fit` 0 of 108 screens scroll or hide Done; `lines.json`, `pending.json` and `godot/data/*.json` unchanged; entry chunk 182,900 B gzip, 96% of budget (kind model +527 B, answer key −20 B, per-kind tables +857 B, tier clamp +255 B, skins +441 B). After the F0.4 review fix (tests and docs only): verify 1,171 tests / 136 files, knip clean, entry chunk unchanged; a scratch landing of fill_to + scatter, hidden + any_slot and numerals + within_5 through package-owned files only keeps the suite green apart from P4's own make-ten sentence |
| Wave 1a packages (P1-P5) | `wave-0-1a.md` §3 | not started | | |
| Wave 1a integration (INT) | `wave-0-1a.md` §3 INT | not started | | |
| Wave 1b | (to be written) | not started | | |
| Wave 2 | (to be written) | not started | | |
| Wave 3 | (to be written) | not started | | |
| Wave 4 | (to be written) | not started | | |
| Wave 5 | (to be written) | not started | | |
