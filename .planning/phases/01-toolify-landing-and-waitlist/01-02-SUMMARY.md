---
phase: 01-toolify-landing-and-waitlist
plan: 02
subsystem: api
tags: [workers, d1, vitest, turnstile, anti-enumeration]

requires:
  - phase: 01-01
    provides: handleForm shared pipeline, verifyTurnstile, joinWaitlist, scripts/smoke.sh
provides:
  - POST /api/remove (hard delete, byte-identical answer for listed and unlisted addresses)
  - removeEmail on the shared handleForm pipeline (prefix remove, no consent)
  - vitest workerd harness with real local D1 and migrations (49 tests, 3 files)
  - smoke sections for consent, text/plain, removal equality, always-fail secret, hostname mismatch and the 11th-request 429
affects: [01-03, 01-04, 01-05, 01-06, phase-02]

actuals:
  tokens: 14500
  tasks: 2
  commits: 3
plan_head_before: ddc117f56c0f712c8aeed3ab23fc85e78515f4a7
plan_head_after: a2bcb0cd0bb437bc8928c3ddbca11298358105c2

tech-stack:
  added: []
  patterns:
    - Tests call the lib directly with injected deps (fake limiter, spied fetch, real env.DB)
    - Fresh Response per mocked siteverify call (a shared Response body is consumed once)

key-files:
  created:
    - vitest.config.ts
    - test/apply-migrations.ts
    - test/env.d.ts
    - test/remove.test.ts
    - test/turnstile.test.ts
    - test/waitlist.test.ts
    - src/pages/api/remove.ts
  modified:
    - src/lib/waitlist.ts
    - scripts/smoke.sh

key-decisions:
  - "removeEmail never reads the D1 change count; one DELETE runs on both branches so hit and miss answer identically (T-01-09)"
  - "Smoke placeholder marker for later plans reworded to 'a later plan appends privacy/terms checks here'"

requirements-completed: [HOME-01, LEGAL-01]

duration: 10min
completed: 2026-12-04
status: complete
---

# Phase 1 Plan 02: Removal Endpoint and Abuse-Path Proof Summary

**Visitors can delete their address with `POST /api/remove`, which answers identically whether or not it was listed, and every abuse and edge path of both endpoints is now proven under a workerd vitest harness with real local D1 plus smoke runs against the real rate-limit binding.**

## Performance

- **Duration:** about 10 min
- **Tasks:** 2 (both TDD)
- **Files:** 9 (7 created, 2 modified)

## Accomplishments

- `removeEmail` (`export async function`) on the existing `handleForm` pipeline with prefix `remove` and `requireConsent: false`; single parameterised `DELETE FROM waitlist WHERE email = ?1`; `{ ok: true }` regardless of effect.
- `src/pages/api/remove.ts` mirrors the signup endpoint (`prerender = false`, deps from `cloudflare:workers` env).
- Harness: `vitest.config.ts` (`cloudflareTest`, `readD1Migrations`, local D1 `DB`, test secret and hostname bindings), `test/apply-migrations.ts`, `test/env.d.ts` (typed `TEST_MIGRATIONS`, so `astro check` stays at 0 errors).
- 49 tests: 14 removal, 9 plus boundary Turnstile fail-closed unit tests (empty, missing, non-string, 2049-char, success false, non-2xx, throw, hostname mismatch, no hostname, empty allowlist), 26 signup (normalisation, server-written consent record, forged consent fields ignored, duplicate keeps the first `consent_at`, `Promise.all` race gives one row, empty/null/255-char/array/object/malformed/text-plain bodies, consent not strictly `true`, rejected token, limiter 429 before siteverify, DB throw 500 with no address logged, consent sentence and `consentVersion` pinned as a pair).
- Smoke: consent false 400; `text/plain` gives 400 JSON `email_invalid` with `application/json`; removal 200, second removal byte-identical, row count 0; run 2 with the always-fail secret gives 403 and 0 rows; run 3 with a hostname mismatch gives 403 then the 11th request 429 `rate_limited`, 0 rows.

## Verification evidence

- `npx vitest run`: 3 files, 49 tests passed.
- `bash scripts/smoke.sh`: ended `SMOKE OK` (about 19 s, three server runs, each stopped by process group).
- `npm run check`: 0 errors, 0 warnings, 0 hints.
- Acceptance greps: `export async function removeEmail` 1, `DELETE FROM waitlist WHERE email = ?1` 1, `prerender = false` in `remove.ts` 1, `meta.changes` 0, `2x0000000000000000000000000000000AA` in smoke 1, `rate_limited` in smoke 1, `consentVersion` in the waitlist test 4, `Promise.all` 1.

## TDD record

- **RED (`2200eed`):** `test/remove.test.ts` plus harness. Run: `npx vitest run test/remove.test.ts`, exit 1, 14 of 14 target tests failed with `TypeError: removeEmail is not a function`. Semantic assessment: the workerd pool started, migrations applied, the file collected 14 tests, and each failed on the missing export, which is the intended reason; not a syntax, import-resolution or fixture fault. The `gsd_run check tdd-red-evidence` classifier was not run (plan is `type: execute`, not `type: tdd`).
- **GREEN (`9c8b3b4`):** `removeEmail` and `/api/remove`; 14 of 14 pass.
- **Task 2 (`a2bcb0c`):** tests ran against the tracer code from Plan 01-01 as the plan states; all passed first run, so no RED commit and no defect found in `src/lib/waitlist.ts` or `src/lib/turnstile.ts`. These are characterisation tests, not a failing-first cycle.
- **REFACTOR:** none.

## Task Commits

1. **Task 1 RED: failing removal tests and harness** - `2200eed` (test)
2. **Task 1 GREEN: removal endpoint** - `9c8b3b4` (feat)
3. **Task 2: signup and Turnstile abuse paths under test and smoke** - `a2bcb0c` (test)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Shared mocked `Response` body consumed on second siteverify call**
- **Found during:** Task 1 GREEN (the hit-then-miss byte-equality test returned 403)
- **Issue:** the plan's `mockResolvedValue(Response.json(...))` returns one `Response` whose body is read once; the second `verifyTurnstile` call failed closed.
- **Fix:** `mockImplementation(async () => Response.json(...))` in `remove.test.ts`, and the same in the other two test files from the start.
- **Files modified:** test/remove.test.ts
- **Commit:** 9c8b3b4

**2. [Process] Skipped optional lookups**
- Repowise `get_risk` / `get_change_risk` and the `cloudflare:*` skill loads were not run (Repowise MCP tools were not exposed to this agent; harness pattern came from the verified RESEARCH Pattern 6). `waitlist.ts` was only appended to, not edited in place. No new client HTML/CSS/JS was written, so modern-web-guidance did not apply.

**Total deviations:** 1 auto-fixed (bug in a test), 1 process note. **Impact:** none on scope or behaviour.

## Issues Encountered

None.

## Notes for later plans

- Smoke marker line now reads `a later plan appends privacy/terms checks here`; the `plan 06 appends the brand and build-output checks here` marker is unchanged. `row_count` and `post_json` helpers exist for reuse.
- The rate-limit smoke burst relies on local requests sharing the `waitlist:local` key (no `cf-connecting-ip` locally).
- T-01-10, T-01-11 and T-01-12 stay accepted as planned (no action check on Turnstile, anyone can remove any address, no removal log).

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model.

## Self-Check: PASSED

All 7 created files and the 2 modified files exist; commits `2200eed`, `9c8b3b4`, `a2bcb0c` are ancestors of HEAD; `git rev-list --count` from the ledger base gives 3; vitest, smoke and check commands passed.
