---
phase: 01-toolify-landing-and-waitlist
plan: 06
subsystem: testing
tags: [smoke, verification, impeccable, phase-gate, footer, brand]

requires:
  - phase: 01-04
    provides: RemoveForm, /remove page, API routes the smoke script exercises
  - phase: 01-05
    provides: /privacy, /terms, 404, scripts/check-brand.sh
provides:
  - scripts/smoke.sh phase section (five pages, footer order scoped to the footer element, Turnstile per page, input names, draft-note counts, security headers, API no-store, brand guard after build)
  - Owner-approved visual review of home, privacy and terms after three fixes
affects: [phase-02, verify-work]

actuals:
  tokens: 2500
  tasks: 3
  commits: 4
plan_head_before: 45e1d0544286977dfd5c73d14e28ed922b8dd15f
plan_head_after: 794cd88543bb9fb0295ff024986092aa9b54eb68

tech-stack:
  added: []
  patterns:
    - Smoke does structural HTML checks with python3 -I over saved responses; footer assertions run on the extracted footer block only
    - DraftNote is an inline callout (border-inline-start rule), never a card inside a card

key-files:
  created: []
  modified:
    - scripts/smoke.sh
    - src/pages/index.astro
    - src/components/DraftNote.astro

key-decisions:
  - "Footer-order and footer-link smoke assertions run on the <footer>..</footer> block, so terms body text cannot satisfy them"
  - "DraftNote restyled as an inline callout with an accent left rule; no background, border box or padding box"
  - "Home example section: caption moves out of the card into the left column under the heading, vertically centred beside the card at 1024px and up"

requirements-completed: [HOME-01, BRAND-01, LEGAL-01]

coverage:
  - id: D1
    description: "One smoke run asserts every page's structure, footer order, Turnstile placement, input names, headers and brand guard on the running Worker"
    requirement: BRAND-01
    verification:
      - kind: integration
        ref: "bash scripts/smoke.sh (ends SMOKE OK; mutation check fails on all five pages)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Rendered look of home, privacy and terms matches the references direction and the three owner findings are resolved"
    verification:
      - kind: automated_ui
        ref: "impeccable detect on /privacy/ /terms/ / (no findings); shots in /tmp/toolify-phase-01-shots/"
        status: pass
    human_judgment: true
    rationale: "Visual composition is a judgment call; the owner reviewed and approved with fixes 1 to 3"

duration: n/a (continuation after checkpoint)
completed: 2026-12-04
status: complete
---

# Phase 1 Plan 06: Phase smoke, audit and owner review Summary

**Phase-level smoke on the running Worker (five pages, footer order scoped to the footer element, Turnstile per page, headers, brand guard) plus three owner-requested visual and test fixes.**

## Accomplishments

- Task 1 (182039f): `scripts/smoke.sh` now runs the brand guard after the build and, before the first POST, checks all five pages (one h1, footer line before footer links, no set-cookie, Turnstile count, input names, no pre-ticked box, noindex on /remove, draft notes equal h2 count on legal pages), CSP and nosniff on `/` and `/remove`, and `no-store` on API responses.
- Task 2 (read-only, done by the previous executor run): audit, detect and screenshot set for the five pages in `/tmp/toolify-phase-01-shots/`. The per-row E1 to E11 walk and Repowise health and dead-code output were produced in that earlier run and are not reproduced in this file; findings 1 to 3 below are the ones the owner raised from it.
- Task 3: owner review.

## Owner review (Task 3)

Owner reply: "Fix 1-3, then continue". Treated as approval once fixed.

| # | Finding | Fix | Commit |
|---|---------|-----|--------|
| 1 | Home "What a match looks like": heading alone in a wide empty left column beside the ExampleCard at desktop | Caption moved from inside the card to the left column under the heading (same UI-SPEC copy), `align-items: center` at 1024px and up. Left column now reads as a heading plus supporting line aligned to the card | 66e9fb2 |
| 2 | `/privacy` and `/terms`: DraftNote card nested in the legal card (nested-cards, 8 and 7 instances), text narrowed to ~220px at 320px | DraftNote restyled as an inline callout: 2px accent `border-inline-start`, no background, border box or padding box. Draft note still appears before every h2 (smoke count check passes). 320px legal text column visibly wider | 2e5fb99 |
| 3 | Footer-order check on `/terms` weak (terms body also contains the non-affiliation phrase) | Smoke extracts `<footer>..</footer>` and runs the order and link assertions on that block only | 794cd88 |

## Verification after fixes

- `npm run check`: 0 errors, 0 warnings, 0 hints.
- `npx vitest run`: 3 files, 49 tests passed.
- `bash scripts/check-brand.sh`: `BRAND OK (40 source, 23 built)`.
- `bash scripts/smoke.sh`: `SMOKE OK`.
- `impeccable detect` on `/`, `/privacy/`, `/terms/`: no findings (nested-cards gone).
- Mutation check: removed the `copy.footer.nonAffiliation` line from `src/components/SiteFooter.astro`; smoke failed with `footer non-affiliation line missing or after the footer links` on `/`, `/remove`, `/privacy`, `/terms` and the 404 page (all five, including `/terms`). File restored with `git checkout -- src/components/SiteFooter.astro`; `git status` shows no change to it.
- Re-taken 320 and 1280 shots (viewport and `--full`) for home, privacy and terms into `/tmp/toolify-phase-01-shots/{home,privacy,terms}/`. Viewed home 1280 full and privacy 320 full myself: the example section is balanced, and the privacy draft notes are slim inline rules with a wide text column. `/remove` and the 404 shots are from the earlier run and were not touched by these fixes (DraftNote and the example section appear on neither page).

## Deviations from Plan

### Auto-fixed Issues

None beyond the owner-directed fixes above. Plan executed as written otherwise.

## Issues Encountered

- `impeccable shot` without `--out` subdirectories overwrote files within one directory and omits full-page output unless `--full` is given; re-run with per-page out dirs and `--full`. Stale non-full PNGs from an intermediate run remain alongside the `-full` ones (harmless).
- The Task 2 E1 to E11 walk and Repowise health and dead-code numbers are not recorded here (see Accomplishments). If `/gsd-verify-work` needs them, re-run `get_health` and `get_dead_code`. Repowise reports its index stale (indexed at 18657e7), so `repowise update` is advisable first. `get_change_risk` was not run before the commits.

## Known Stubs

None. `{CONTROLLER}` and `{GOVERNING_LAW}` are intentional owner tokens (draft legal text, held until launch).

## Threat Flags

None.

## Next Phase Readiness

Phase 1 plans complete. Deploy stays held (D-06): trademark search, domain ownership, legal entity, real Turnstile keys, D1 id, counsel review. Ready for `/gsd-verify-work` and `/gsd-code-review`.
