---
phase: 02-free-audio-twin-finder
plan: 17
subsystem: config
tags: [copy-deck, brand-guard, predeploy, typegen, vitest]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-16 Worker rails (independent of this plan's files)"
provides:
  - "copy.finder, copy.admin.reports and copy.mail deck in src/config/site.ts, plus five finder routes"
  - "test/finder-copy.test.ts copy hygiene gate"
  - "check-brand Rule D (NFKC) with sorted output and a probe mutation"
  - "check-predeploy MAIL_PRIMARY and BETTER_AUTH_URL checks"
  - ".dev.vars.example finder fakes and typegen that cannot lose keys"
affects: [02-01, finder UI plans, mail plans, admin plans]

actuals:
  tokens: 7400
  tasks: 3
  commits: 3
plan_head_before: ab1413f4b1215139c2317a26609a8fb13cb37704
plan_head_after: 3c849c40bf9a24398760f591aff922a1dfacf0c5

tech-stack:
  added: []
  patterns:
    - "Template copy as functions with plural branches (as copy.footer.copyright)"
    - "Finder-only errors in copy.finder.errors; shared keys read from frozen copy.errors"
    - "Brand Rule D: python3 -I NFKC pass inside check-brand.sh"

key-files:
  created:
    - test/finder-copy.test.ts
  modified:
    - src/config/site.ts
    - scripts/check-brand.sh
    - scripts/check-brand-probe.sh
    - scripts/check-predeploy.sh
    - .dev.vars.example
    - package.json

key-decisions:
  - "D-14 amendment: post.createdBody carries no expiry-email promise"
  - "typegen uses wrangler types --env-file .dev.vars.example (flag exists in wrangler 4.171.0); the .dev.vars copy step stays for local runs"
  - "Rule D flags a line only when NFKC and casefold contain the mark but the raw casefolded line does not, so legitimate ASCII uses stay with Rules A to C"
  - "preview.posted and card.posted share one hoursAgo helper (hours, yesterday, days)"

requirements-completed: [BRAND-01, QUAL-01, OPS-01]

coverage:
  - id: D1
    description: "Finder, admin and mail copy deck externalised in site.ts with finder routes and the D-14 amendment"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/finder-copy.test.ts"
        status: pass
      - kind: unit
        ref: "test/copy-frozen.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Brand Rule D catches NFKC and fullwidth spellings; output is sorted"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "bash scripts/check-brand.sh (BRAND OK) and bash scripts/check-brand-probe.sh (PROBE OK)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Predeploy refuses stub mail sender and non-production auth URL; typegen covers finder secrets"
    requirement: OPS-01
    verification:
      - kind: other
        ref: "bash scripts/check-predeploy.sh exits non-zero and names MAIL_PRIMARY; npm run typegen output lists the finder keys"
        status: pass
    human_judgment: false
  - id: D4
    description: "Copy wording matches the UI-SPEC and the D-14 amendment reads right to the owner"
    verification: []
    human_judgment: true
    rationale: "Wording and tone are judged at the owner's impeccable shot review; tests only check hygiene"

duration: 12min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 17: Finder Copy Deck, Brand Rule D, Deploy Gates Summary

**Whole finder, admin and mail copy deck in site.ts (UI-SPEC verbatim, D-14 amendment), brand Rule D for NFKC spellings, and predeploy checks that refuse the stub mail sender and a non-production auth URL**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-06T21:43:00Z (approximate; not recorded at start)
- **Completed:** 2026-12-06T21:55:00Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- `copy.finder` (nav, status, common, preview, signIn, gate, post, feed, filters, card, request, inbox, report, block, settings, errors), `copy.admin.reports` and `copy.mail` (otp, request, reportReview, dataRequest, moderatorAlert), plus `routes.signIn`, `finderPost`, `requests`, `settings`, `adminReports`. Frozen `copy.errors` is untouched and no key is duplicated.
- `test/finder-copy.test.ts` walks every reachable string (template functions called with 0, 1, 2 and 30): no em dash, no generic label, D-14 wording, routes, frozen key count, plurals, report reason keys.
- `check-brand.sh` Rule D plus sorted scan and output lists; the probe writes a fullwidth spelling and needs a `D ` hit.
- `check-predeploy.sh` fails on `stub` or missing `MAIL_PRIMARY`/`MAIL_FALLBACK` and on a `BETTER_AUTH_URL` outside `https://toolify.services`; still fails by design (placeholders, counsel note, Turnstile test key).
- `.dev.vars.example` gets fake finder secrets; `typegen` now takes types from the example file.

## Task Commits

1. **Task 1: Tracer, finder copy deck** - `3684c14` (feat). Tracer verify re-run end to end: check, vitest, astro build, `COPY TRACER OK`.
2. **Task 2: Brand Rule D with stable output** - `14bb978` (feat)
3. **Task 3: Deploy guards and typegen inputs** - `3c849c4` (feat)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified
- `src/config/site.ts` - routes, copy deck, shared `heroNote`, `reportReasons`, `hoursAgo`
- `test/finder-copy.test.ts` - copy hygiene gate
- `scripts/check-brand.sh` - Rule D, sorted lists
- `scripts/check-brand-probe.sh` - fullwidth mutation
- `scripts/check-predeploy.sh` - MAIL_PRIMARY and BETTER_AUTH_URL checks
- `.dev.vars.example` - fake finder secrets
- `package.json` - typegen `--env-file`

## Decisions Made
See key-decisions. Planner amendments (a) to (d) are all implemented as written: (a) `createdBody` is `It goes live in about 10 minutes and stays up for 60 days.` (flag for the owner shot review); (b) `copy.finder.card.noscript`; (c) `copy.admin.reports.reasons` including `scraping`; (d) `copy.mail`.

## Deviations from Plan

None - plan executed exactly as written. Two small choices inside the plan's latitude:
- `copy.finder.preview.note` reuses `copy.hero.note` through a shared `heroNote` const (same value, so the hero copy is unchanged).
- The OTP subject and first body line are literals rather than `${name}` templates, because the task's acceptance grep looks for the literal `Your Toolify sign-in code`.

**Total deviations:** 0 auto-fixed.

## Issues Encountered
- The first Rule D probe used `check-brand | grep -q` under `pipefail`, where an early-closing grep made the pipeline fail. Fixed by reading the output through process substitution.
- Repowise MCP tools were not callable in this session, so `get_risk` and `get_change_risk` were not run. Grep and the full test and gate runs were used instead. `site.ts` is imported by the existing pages only; the additions are new keys and a `finder`/`admin`/`mail` namespace, so no existing consumer changed.

## Known Stubs

None. The copy deck is data; no UI renders it yet (later plans wire it).

## Notes for the orchestrator
- No Impeccable reviewer agents were requested by this plan.
- Wiring left to later plans: runtime values of `.dev.vars` still lack the new fake secrets (types only come from the example file). A fresh clone gets them through the `cp` step; an existing local `.dev.vars` needs the new lines appended by whichever plan first reads them at runtime (02-01).
- The Rule D scan is limited to compatibility look-alikes (fullwidth, ligatures, math letters). Cross-script homoglyphs such as Cyrillic letters are not caught.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
Later finder UI, auth and mail plans can read all copy from `copy.finder`, `copy.admin` and `copy.mail` without editing `site.ts`. Deploy remains blocked by the owner items (entity, governing law, counsel, Turnstile key, real mail sender, domain).

## Self-Check: PASSED

Files exist: `test/finder-copy.test.ts`, `src/config/site.ts`, `scripts/check-brand.sh`, `scripts/check-brand-probe.sh`, `scripts/check-predeploy.sh`, `.dev.vars.example`. Commits `3684c14`, `14bb978`, `3c849c4` are on the branch. Full vitest suite 89/89, `astro check` 0 errors, `BRAND OK`, `PROBE OK`, predeploy exits non-zero and names MAIL_PRIMARY.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-06*
