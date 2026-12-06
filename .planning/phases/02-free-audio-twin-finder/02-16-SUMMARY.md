---
phase: 02-free-audio-twin-finder
plan: 16
subsystem: infra
tags: [cloudflare-workers, astro, cron, security-headers, vitest, rate-limiting]
requires:
  - phase: 01
    provides: waitlist Worker, FORM_LIMITER, public/_headers, smoke.sh
provides:
  - custom Worker entry (fetch to Astro handler, scheduled to runCron)
  - cron dispatcher with per-job isolation (JOBS registry)
  - SSR header mirror of public/_headers plus private no-store on finder, admin
  - locals.viewer seam, finder constants, shared jsonResponse and readBody
  - vitest pool with every finder binding (fake values) and rate-limit namespaces
affects: [02-01, 02-11, 02-18, every finder endpoint plan]
status: complete
actuals:
  tokens: 5000
  tasks: 2
  commits: 2
plan_head_before: a9fdbdd7db63e0f17dc8c8eaf02f0bccd43ca904
plan_head_after: e5657265a9d5f307b8384712bc666e90e4275b6d
tech-stack:
  added: []
  patterns: [custom entry with scheduled handler, header mirror verified by parsing _headers in smoke]
key-files:
  created:
    - src/worker.ts
    - src/lib/cron.ts
    - src/lib/headers.ts
    - src/lib/viewer.ts
    - src/lib/http.ts
    - src/middleware.ts
    - src/env.d.ts
    - src/config/finder.ts
    - src/pages/finder/settings.astro
    - test/cron.test.ts
    - test/http.test.ts
  modified:
    - wrangler.jsonc
    - vitest.config.ts
    - src/lib/waitlist.ts
    - scripts/smoke.sh
key-decisions:
  - "waitlist.ts imports jsonResponse aliased as json so every call site and its typed bodies stay as they were"
  - "Secrets are named only in a wrangler.jsonc comment; vitest bindings are fake values"
requirements-completed: [OPS-01, ABUSE-01, DATA-01]
duration: 15 min
completed: 2026-12-06
---

# Phase 2 Plan 16: Worker platform rails Summary

Custom Worker entry with a cron dispatcher, an SSR header mirror that smoke compares against `public/_headers`, the finder routing, bindings, constants and a vitest pool that sees every finder binding.

## Accomplishments

- `wrangler.jsonc`: `main` is `./src/worker.ts`, `nodejs_compat`, four `run_worker_first` patterns, crons `*/5 * * * *` and `17 3 * * *`, `EMAIL` send_email binding, `OTP_IP`, `OTP_EMAIL`, `POST_WRITE`, `REQUEST_WRITE`, `REPORT_WRITE` rate limits, finder vars, owner secrets named in a comment.
- `runCron` logs `cron:unknown`, isolates each job in try/catch (`cron:job-failed`, name, `e.name` only).
- `applyHeaders` mirrors the five `_headers` values, adds `private, no-store` on `/finder`, `/admin`, `/api/finder`, `/api/admin`, fixes the html charset; the middleware applies it to every non-prerendered response and sets `locals.viewer = null`.
- `/finder/settings` signed out answers 302 to `/finder/sign-in?next=%2Ffinder%2Fsettings` through the Worker.
- `smoke.sh`: four-pattern `run_worker_first` grep, both crons, `scheduled` in `entry.mjs`, and a "finder rails" section that parses `public/_headers` and compares each header by name and value (`FINDER RAILS OK`).
- `http.ts` `jsonResponse` and `readBody`; waitlist and remove tests unchanged and green (82 tests across 6 files).

## Verification

- `npm run check`: 0 errors. `npx vitest run`: 82 passed. `bash scripts/smoke.sh` (run alone, twice): `FINDER RAILS OK`, `SMOKE OK`.
- All acceptance criteria of both tasks pass. Tracer gate passed in auto mode before expansion.

## Deviations from Plan

### Auto-added

**1. [Rule 2 - Missing critical] `test/http.test.ts`**
- **Issue:** `readBody` is new parsing logic at a trust boundary and the plan left its refusals untested until 02-01.
- **Fix:** small test for JSON, form, wrong media type, non-object, bad JSON, oversize, and `jsonResponse` headers.
- **Files:** test/http.test.ts
- **Commit:** e565726

**Total deviations:** 1 auto-added. **Impact:** none on scope; one extra test file.

## Notes

- Repowise MCP tools were not callable in this session; Grep and direct reads were used instead (`get_risk` and `get_change_risk` skipped).
- No `modern-web-guidance` lookup: no client HTML, CSS or JS was written (`settings.astro` is a redirect only).
- `wrangler dev` ran only inside `smoke.sh`; no login, deploy or real credentials.
- `shortcut:` `readBody` buffers chunked bodies before the length check (same as waitlist); stream-cap if abuse shows up.

## Known Stubs

`JOBS` lists in `src/lib/cron.ts` are empty by design; 02-11 fills them.

## Self-Check: PASSED

Created files exist; commits d329d58 and e565726 are on the branch.
