---
phase: 02-free-audio-twin-finder
plan: 18
subsystem: database
tags: [d1, dal, auth, middleware, safety, vitest]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-04 posts, account_state, blocks tables and seed fixtures; 02-16 Viewer and viewerFromSession; 02-01 Better Auth session in middleware"
provides:
  - "src/lib/dal/live.ts: liveWhere, livePreviewWhere, livePostById, the only definition of a live post"
  - "src/lib/viewer.ts: loadViewer, ban-aware viewer with a once-a-day last_seen_day stamp"
  - "src/middleware.ts: banned accounts behave as signed out on finder and admin paths"
  - "test/dal.test.ts: nine-case liveness test, by-id and preview cases, four loadViewer cases"
affects: [02-07, 02-08, 02-12, 02-14]

actuals:
  tokens: 5000
  tasks: 2
  commits: 3
plan_head_before: cd0f8e9887981cc664ad6891427de7ddbdb9543c
plan_head_after: 3dd446e025ef974e74761f8381bf1e805ddda6c0

tech-stack:
  added: []
  patterns:
    - "liveWhere(alias, viewerId, now) returns { sql, binds } with anonymous ? placeholders; callers append their own binds after, never mixing ? and ?N"
    - "Fire-and-forget writes are passed in as a defer callback (waitUntil in the middleware, an array push in tests)"

key-files:
  created:
    - src/lib/dal/live.ts
    - test/dal.test.ts
  modified:
    - src/lib/viewer.ts
    - src/middleware.ts

key-decisions:
  - "loadViewer takes a defer(promise) argument instead of importing waitUntil, so tests can await the deferred write"
  - "The table alias is validated against /^[a-z_]+$/ because it is the one value interpolated into SQL"
  - "The ban check is a per-request D1 read (no cookie cache), matching T-02-76"
  - "The last_seen_day stamp is skipped when the stored day already equals today, so a second request in a day does no write at all; the ON CONFLICT WHERE clause is the race backstop"

patterns-established:
  - "Readers of posts call liveWhere, livePreviewWhere or livePostById; the shell gate forbids posts SQL outside src/lib/dal/"

requirements-completed: [SAFE-01, DATA-01]

coverage:
  - id: D1
    description: "One live predicate excludes expired, unpublished, hidden, other-season, banned-owner, blocked (both directions) and the viewer's own posts"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/dal.test.ts#live predicate (nine candidates, livePostById per case, preview predicate, alias guard)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Read-time expiry and publication delay are applied by the predicate"
    requirement: DATA-01
    verification:
      - kind: unit
        ref: "test/dal.test.ts#liveWhere returns exactly the live post among nine candidates"
        status: pass
    human_judgment: false
  - id: D3
    description: "A banned account is signed out at the middleware; last_seen_day is stamped at most once a day"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/dal.test.ts#loadViewer"
        status: pass
    human_judgment: false
  - id: D4
    description: "No SQL against posts outside src/lib/dal/"
    requirement: SAFE-01
    verification:
      - kind: other
        ref: "grep -rEnl --include='*.ts' --include='*.astro' '(FROM|JOIN|INTO|UPDATE) +posts\\b' src | grep -v '^src/lib/dal/' (empty)"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 18: Live predicate, ban-aware viewer, DAL gate Summary

**One shared SQL predicate decides which posts a viewer may see (season, expiry, delay, hidden, ban, block, own), and banned accounts are signed out at the middleware with a once-a-day last_seen_day stamp.**

## Performance

- **Duration:** 4 min
- **Completed:** 2026-12-06T22:52:23Z
- **Tasks:** 2 (tracer, then TDD)
- **Files modified:** 4

## Accomplishments
- `liveWhere`, `livePreviewWhere`, `livePostById` in `src/lib/dal/live.ts`; the preview variant drops only the viewer and block clauses.
- `loadViewer(db, session, today, defer)` returns null for banned accounts and defers the daily upsert; the middleware passes `waitUntil`.
- 16 tests in `test/dal.test.ts`; full suite 260 passing, `npm run check` 0 errors, DAL grep gate empty.

## Task Commits

1. **Task 1: tracer, live predicate** - `d85eaf9` (feat)
2. **Task 2: RED, loadViewer tests** - `253dd6f` (test); GREEN - `3dd446e` (feat)

## TDD notes (Task 2)

- RED: four `loadViewer` tests failed with `TypeError: loadViewer is not a function` (export absent); semantic assessment: the target tests executed and failed because the planned behaviour did not exist. The plan is `type: execute`, so the `tdd-red-evidence` classifier was not run.
- GREEN: `loadViewer` plus the middleware wiring. The GREEN commit also corrected the signed-out test, which had passed a fake session instead of `null`.

## Decisions Made
See key-decisions. `get_risk` on `src/middleware.ts` was requested but the repowise MCP tools are not callable in this agent; the file is 17 lines and every caller was read directly.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## Known Stubs
None.

## Threat Flags
None. `middleware.ts` now reads `account_state` from D1 on finder and admin paths only; that read is the T-02-76 mitigation.

## Next Phase Readiness
- 02-07, 02-08 and 02-12 can read posts through `liveWhere` / `livePreviewWhere` / `livePostById`. 02-14 makes the DAL grep permanent in smoke.
- No Impeccable reviewer agents were requested by this plan; no UI or copy changed, so the copy-freeze baseline and `LEGAL_SHA256` are untouched.

## Self-Check: PASSED

All four files exist and commits d85eaf9, 253dd6f, 3dd446e are on the branch.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-06*
