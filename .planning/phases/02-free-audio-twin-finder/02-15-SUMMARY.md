---
phase: 02-free-audio-twin-finder
plan: 15
subsystem: testing
tags: [phase-close, gates, impeccable, qual-02, a11y, scroll-chaining, layout-shift, finder]
status: complete

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-14 rendered gates (smoke, glass-suite wave B, a11y sweep, css vocabulary); plans 01 to 22 of the finder"
provides:
  - "Phase-close gate chain run twice on the final tree (run 1 before, run 2 after the 02-15 fix batch), and a third time after the finish-review batch"
  - "02-QUAL02-REVIEW.md: QUAL-02 record (gates, VALIDATION binding, licences, platform terms, content rights, privacy, ABUSE-01, owner stops, Impeccable and finish-review findings)"
  - "Dialog scroll guard (guardScroll) in src/scripts/finder/dialogs.ts with an e2e assertion that fails with the guard off"
  - "Layout shift on the signed-in gate fixed at the root; the a11y ceiling is exactly 0 again"
  - "Finder type scope in finder.css (labels Caption 600, controls Body 600) and one shared disclosure chevron"
affects: [phase-02 verification, 03 onward finder changes, owner launch stops]

actuals:
  tokens: 14882
  tasks: 3
  commits: 6
plan_head_before: 45b46c748ef69a60cc55c3c7b54d9d905df50950
plan_head_after: 584bf3f8ad98a757d33298be58fd709f01b0d4cd

tech-stack:
  added: []
  patterns:
    - "A wheel/touchmove guard on every modal dialog, because WebKit ignores overscroll-behavior on a container that does not scroll; the e2e asserts the cancelled WheelEvent, not the platform's behaviour"
    - "Finder type scope is `main .label` and `main :is(.btn, .chip, .textlink)` in finder.css, so global.css (home, /remove) is untouched"
    - "One <details> chevron rule in finder.css shared by the evidence card and the editor's More clues"

key-files:
  created:
    - .planning/phases/02-free-audio-twin-finder/02-QUAL02-REVIEW.md
  modified:
    - src/scripts/finder/dialogs.ts
    - src/scripts/finder/signin.ts
    - src/lib/disclose.ts
    - src/lib/cities.ts
    - src/layouts/Base.astro
    - src/layouts/FinderLayout.astro
    - src/components/finder/EvidenceCard.astro
    - src/components/finder/ConcealedCard.astro
    - src/components/finder/ClueFields.astro
    - src/pages/finder/post.astro
    - src/pages/finder/sign-in.astro
    - src/pages/admin/reports.astro
    - src/config/site.ts
    - src/styles/finder.css
    - test/disclose.test.ts
    - test/feed.test.ts
    - scripts/e2e/a11y.cjs
    - scripts/e2e/connect.cjs
    - scripts/e2e/editor.cjs

key-decisions:
  - "Dialog scroll chaining is fixed with a JS wheel/touchmove guard, not CSS alone: overscroll-behavior: contain is honoured by Chromium on a dialog that fits but not by WebKit"
  - "The signed-in gate layout shift is fixed by preloading the italic serif face (Base head slot), not by loosening the a11y ceiling: CLS_MAX is 0"
  - "A reverse-only match in another country reads 'Different country'; 'Country only' is kept for the same-country case (CardView.location.sameCountry)"
  - "Finder labels and controls are scoped in finder.css to the UI-SPEC sizes; global.css stays as shipped"
  - "The six privacy-text mismatches and free-text city case folding are recorded for the owner, not fixed: legal-text.ts wording is counsel's"
  - "The four taste calls (390 hero plate alignment, dot icons shared across states, Settings repeating the footer links, the filter legend in Title) stay as built"

patterns-established:
  - "A finish review by an isolated reviewer over the shots catches what the single-context critique misses (eight items, three P1); run it before the owner sees shots"

requirements-completed: [QUAL-01, QUAL-02, BRAND-01]

coverage:
  - id: D1
    description: "Every phase-close gate passes in one run on the final tree; check-predeploy.sh still fails by design (MAIL_PRIMARY and MAIL_FALLBACK are stub)"
    requirement: QUAL-01
    verification:
      - kind: integration
        ref: "02-QUAL02-REVIEW.md section 1 (runs 1 to 3); npm run check, vitest 422, brand, smoke, copy-freeze, check-glass-css, stripes, glass-suite wave B, finder-e2e all OK"
        status: pass
    human_judgment: false
  - id: D2
    description: "Impeccable P0 and P1 findings on the finder surfaces fixed or recorded; polish and harden applied before the owner review"
    requirement: QUAL-01
    verification:
      - kind: automated_ui
        ref: "02-QUAL02-REVIEW.md section 11 (F1 to F9, R1 to R8); no P0"
        status: pass
    human_judgment: true
  - id: D3
    description: "QUAL-02 record covers licences, platform terms, content rights, privacy, abuse prevention and owner stops"
    requirement: QUAL-02
    verification:
      - kind: other
        ref: "02-QUAL02-REVIEW.md sections 3 to 9"
        status: pass
    human_judgment: true
  - id: D4
    description: "Owner approved the impeccable shot set for every finder surface"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "Owner reply 'approved' on 2026-12-07, relayed by the coordinator"
        status: pass
    human_judgment: true
---

# Phase 2 Plan 15: Phase close Summary

**Full gate chain green on the final tree, the finder hardened (dialog scroll guard, exact-zero layout shift, truthful location label), the QUAL-02 record written, and the owner approved the 39-shot set.**

## Performance

- **Duration:** about 14.5 h wall clock (2026-12-06 22:14 to 2026-12-07 12:51 local), most of it the glass suite (about 20 min a run, three runs) and the wait for the owner's review
- **Tasks:** 3 (tracer, auto, human-verify)
- **Commits:** 6, measured from `plan_head_before` (the final docs commit that carries this file follows)

## Accomplishments

- Ran the phase-close gate chain on the final tree and recorded it (59ca48d), then re-ran it after each fix batch. The one repeat failure is the known glass-layout load flake on pages this plan did not touch (home at 1024x900, 0.00015); the full re-run passed.
- Fixed all seven carried items. Dialog scroll chaining, the gate layout shift, the "Country only" label, dead code and the duplicate sign-in Turnstile logic are fixed. The privacy-text mismatches and city case folding are recorded for the owner only.
- Wrote the QUAL-02 record, then added the Impeccable findings (no P0) and the isolated finish review's eight items with their fixes.
- Applied the finish-review fix batch (253036c): finder label and control type scoped to UI-SPEC, visible pip labels, shared disclosure chevron, sign-in code step without the stale lede, stretched editor grid, admin tile as dt/dd, count-agreeing verbs, draft note beside the publish note.
- Served the rebuilt tree on the LAN, recaptured all 12 surfaces at 390x844 and 1440x900 (39 files), and the owner approved.

## Task Commits

1. **Task 1: gate chain (tracer)** - `59ca48d` (docs)
2. **Task 2: hardening batch and QUAL-02 record** - `3252067` (feat), `e92d402` (docs, Impeccable section), `631da93` (docs, a column-width correction)
3. **Finish-review fix batch** - `253036c` (fix)
4. **Finish-review record and editor e2e selector** - `584bf3f` (docs)
5. **Task 3: owner review** - approved, no code commit

## Impeccable findings

No P0. P1s, all fixed:

| ID | Finding | Fix |
|---|---|---|
| F1 | One-way card in another country read "Country only" | `location.sameCountry`, "Different country", unit test |
| F2 | Wheel or touch scroll over a dialog chains to the page (WebKit) | `guardScroll`; e2e asserts the cancelled event and fails with the guard off |
| R1 | Labels 500 at 12px, UI-SPEC wants Caption 600 tracked | `main .label` in finder.css |
| R2 | Buttons, chips and text links not at Body 600 | `main :is(.btn, .chip, .textlink)` in finder.css |
| R3 | Pip label sr-only, so a dashed square read as an unchecked box | Label visible, `: {word}` sr-only |

P2 and P3 items (F3 to F9, R4 to R8) and their dispositions are in `02-QUAL02-REVIEW.md` section 11. F4 (filters above the first card at 390), F5 (column widths vs sub-nav at 1440), F7 and F8 are recorded, not changed.

## Owner approval (Task 3)

The owner replied "approved" on 2026-12-07. That approval covers:

- the shot set in `.impeccable/review/02-15/final/` (never committed);
- the D-14 `createdBody` copy, as built: "It goes live in about 10 minutes and stays up for 60 days.";
- the "Usually listens" labels as built (Late night, Early morning, Daytime, Evening, Other, "Other, in your words"; R-01: only "Late night" is verified against Wrapped);
- leaving the four taste calls unchanged (390 hero plate alignment, dot icons shared across states, Settings repeating the footer links, the filter legend in Title).

**Still open for the owner:** an iPhone/WebKit check on `http://10.0.10.212:4323`. The owner did not report one. The dialog scroll guard exists for WebKit, so this is the one place the fix is not machine-verified.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] First e2e wheel assertion passed with the guard disabled**
- **Found during:** Task 2
- **Issue:** this Chromium honours `overscroll-behavior` on a dialog that fits, so a page-position assertion proved nothing
- **Fix:** assert the guard's cancelled `WheelEvent`; reset `scrollTop` to 0 before the upward-wheel case. It now fails with the guard off.
- **Files modified:** `scripts/e2e/connect.cjs`
- **Commit:** 3252067

**2. [Rule 3 - Blocking] Editor e2e looked for the draft caption under the actions**
- **Found during:** finish-review re-run
- **Issue:** fix 8 moved the draft note to the form head, so `.actions > .caption` timed out
- **Fix:** selector is `.finder-head > .caption:last-child`
- **Files modified:** `scripts/e2e/editor.cjs`
- **Commit:** 584bf3f

**3. [Rule 1 - Bug] Draft QUAL-02 text carried unverified claims**
- **Fix:** corrected the outbox and sign-in-code behaviour, the CSP wording, the GPL claim and the GeoNames "changes made" sentence against the source before committing
- **Commit:** 3252067

Otherwise the plan ran as written. The plan's Task 2 named `CardDialogs.astro`, `ConfirmDialog.astro`, `SignInForm.astro` and `requests.astro`, `settings.astro` in `files_modified`; none needed an edit.

## Issues Encountered

- `check-predeploy.sh` fails by design (MAIL_PRIMARY and MAIL_FALLBACK are `stub` in `wrangler.jsonc`); this is an owner stop, not a defect.
- The glass-layout exact-zero line flakes under load (home 1024x900, 0.00015; once signed-in `/finder/post` at 0.016). Each time the layout check alone, then the full suite, re-ran clean.
- Full-page captures hid scroll-driven reveals; shots use reduced-motion full pages plus scroll-stepped slices.

## Known Stubs

None. The only literal placeholders in files this plan touched are the `stub` mail sender in dev, which is the documented launch stop.

## Threat Flags

None. No new endpoint, auth path or schema; `guardScroll` and the label scope are client presentation only.

## User Setup Required

None for this plan. Launch stops stay with the owner (QUAL-02 record section 9): real mail sender, wrangler login and deploy, D1 create, production Turnstile keys, trademark, domain, legal entity and counsel review of the legal text.

## Next Phase Readiness

Phase 02 slice 1A is complete pending verification. Carried to the owner: the iPhone/WebKit check, the six privacy-text mismatches, the city case-folding note, the `rgb(255 255 255 / 0.12)` one-off, and F4, F5, F7 as optional follow-ups.

## Self-Check: PASSED

Created files and the six task commits (59ca48d, 3252067, e92d402, 631da93, 253036c, 584bf3f) all exist on HEAD.
