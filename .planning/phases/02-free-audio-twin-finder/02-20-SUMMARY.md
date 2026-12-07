---
phase: 02-free-audio-twin-finder
plan: 20
subsystem: safety
tags: [block, report, moderator-alerts, discord, outbox, retention, privacy, d1, workers]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-08 enqueue, drainOutbox, connections; 02-11 deleteAccount, tombstoneHash, cron JOBS; 02-18 livePostById; 02-05 burst, hit; 02-16 readBody, jsonResponse, REPORT_WRITE"
provides:
  - "createReport and blockUser in src/lib/dal/safety.ts (USER_REASONS, isUserReason, targetOf)"
  - "alertModerators and discordPayload in src/lib/alerts.ts"
  - "POST /api/finder/report and POST /api/finder/block (JSON only)"
  - "purgeReports retention job on the 17 3 cron, and report scrubbing inside deleteAccount's batch"
affects: [02-12, 02-13, 02-22]

status: complete
actuals:
  tokens: 21000
  tasks: 2
  commits: 5
plan_head_before: 0b15033f828daa636c1bc24b9b3b42c362ecda48
plan_head_after: 2bfc7a1ab65bd1dd398873c483c0d3f47c490e88

tech-stack:
  added: []
  patterns:
    - "Alerts are built from an id and a reason code only; the Discord body has exactly content and allowed_mentions (parse empty)"
    - "Report and block targets are a live post or a connection the viewer belongs to, resolved once in resolveTarget"
    - "The endpoint takes an injected alert(id, reason, now) so production uses waitUntil and tests await the promise"

key-files:
  created:
    - src/lib/dal/safety.ts
    - src/lib/alerts.ts
    - src/pages/api/finder/report.ts
    - src/pages/api/finder/block.ts
    - test/safety.test.ts
  modified:
    - src/lib/dal/account.ts
    - src/lib/dal/lifecycle.ts
    - src/lib/cron.ts
    - test/cron.test.ts

key-decisions:
  - "reported_email_hmac reuses tombstoneHash from account.ts (the one `tomb:` scheme) instead of a second copy; safety.ts documents the `tomb:` prefix"
  - "Blocking by post id is idempotent through a fallback lookup of the existing block; blocking by connection id twice answers 404 because the first block deleted the connection"
  - "Report text and links are scrubbed in deleteAccount's own batch (atomic), and purgeReports runs from created_at/resolved_at, never later than the tombstone it supports"
  - "Both endpoints are JSON only (plan), so the script-off plain-form fallback in UI-SPEC section 8 is left to 02-13"

patterns-established:
  - "Report privacy invariant: after deletion a report keeps reason, keyed hash and dates only"

requirements-completed: [SAFE-01, SAFE-02]

coverage:
  - id: D1
    description: "A user reports a post or connection with one of five reasons and up to 500 characters; the row holds the keyed hash of the reported address and never the address; 11th report in a day and the REPORT_WRITE burst answer 429"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/safety.test.ts#report tracer"
        status: pass
    human_judgment: false
  - id: D2
    description: "Moderators get one Discord call (body keys content and allowed_mentions only) and one moderator_alert outbox mail, both carrying only the report id and reason code; with the webhook unset the report still succeeds and alert:discord-unconfigured is logged"
    requirement: SAFE-02
    verification:
      - kind: test
        ref: "test/safety.test.ts#report tracer"
        status: pass
    human_judgment: false
  - id: D3
    description: "Blocking removes the pair's connection and contacts at once, hides each side from the other in the feed and for requests, is idempotent, and has no unblock"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/safety.test.ts#blockUser, #POST /api/finder/block"
        status: pass
    human_judgment: false
  - id: D4
    description: "A deleted account leaves only reason and keyed hash on reports; purgeReports removes them at the tombstone window"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/safety.test.ts#reports and account deletion, #purgeReports; test/cron.test.ts#scheduled crons"
        status: pass
    human_judgment: false
---

# Phase 2 Plan 20: Block and Report Summary

**Report and block endpoints with keyed-hash report rows, moderator alerts that carry only an id and a reason code (Discord and one outbox mail), a permanent block that deletes the pair's connection, and report scrubbing and purging so a deleted account leaves no free text behind.**

## Accomplishments

- **Task 1 (tracer):** `createReport` validates the five user reasons (never `scraping`), trims details to null when empty, resolves the reported person through `livePostById` or a connection the viewer belongs to, and stores `reported_email_hmac = tombstoneHash(...)`. `alertModerators` enqueues a `moderator_alert` row (dedupe `report:<id>`) and posts `discordPayload` with a 10 s timeout; each channel fails alone and logs reason codes only. `POST /api/finder/report`: 401, `REPORT_WRITE` burst, 400 invalid, 10 per user per day (429), then `waitUntil`. The tracer verify (`npm run check` plus the tests) re-ran green before expansion.
- **Task 2 (TDD):** `blockUser` is one batch (`INSERT OR IGNORE INTO blocks` plus delete of the pair's connection; contacts cascade). Verified through `getFeed` (both sides gone) and `createRequest` (`request_unavailable` both ways). `POST /api/finder/block` is behind the same burst.
- **Privacy mismatch from 02-11 (orchestrator brief):** `deleteAccount` now scrubs reports in its own batch, before the SET NULL keys fire: reports filed by the user lose `details`; reports about the user lose `details`, `reporter_id` and `moderator_email` (user and post links go by foreign key), keeping reason, keyed hash and dates. New `purgeReports` cron job (`17 3 * * *`, after `purgeTombstones`) deletes reports with no live subject 30 days after filing and resolved reports 30 days after resolution. Each rule has a test.

## TDD Evidence

- **RED, block** (`aa829a1`): `test(02-20)` with stub `blockUser` and `handleBlock`. 6 of 8 new tests failed on planned assertions (`expected { ok: false, code: 'not_found' } to deeply equal { ok: true }`, `expected 500 to be 200`, `expected [ 500, 'server_error' ] to deeply equal [ 429, 'rate_limited' ]`, `request_already` instead of `request_unavailable`). The 2 passing ones (self-block refused, no unblock export) are guards the stub satisfies. Semantic assessment: every failure is the intended assertion; no import, syntax or fixture fault. `gsd-tools check tdd-red-evidence` was not run (02-11 recorded it rejects the Vitest TAP reporter).
- **GREEN** (`3b18663`): 18/18 pass, full suite green.
- **RED, privacy** (`3a8c70a`): stub `purgeReports`; 4 new tests and the two cron-order tests failed on value assertions (`expected +0 to be 1`, differing row objects, job list one name short).
- **GREEN, privacy** (`2bfc7a1`): `fix(02-20)`; 390/390 pass.
- **REFACTOR:** `targetOf` moved from `report.ts` into `safety.ts` inside the block GREEN commit (the block route needed it; no behaviour change).

## Task Commits

1. Task 1 (tracer): `20b8f24` feat(02-20): report a post or connection, alert moderators with an id and a reason only
2. Task 2 RED: `aa829a1` test(02-20): add failing tests for block
3. Task 2 GREEN: `3b18663` feat(02-20): block a person with no unblock
4. Privacy RED: `3a8c70a` test(02-20): add failing tests for report privacy after deletion
5. Privacy GREEN: `2bfc7a1` fix(02-20): scrub report text on deletion and purge reports after the tombstone window

## Remaining mismatch with the privacy text (for the orchestrator; legal text untouched)

The text says a deleted account leaves one keyed hash "and nothing else". After this plan, what is left of a deletion beyond the `tombstone` row:

1. **A scrubbed `reports` row** (id, reason code, `reported_email_hmac`, created and resolved dates, resolution) for at most 30 days from filing. This is a keyed hash of the same address, within the tombstone window, but it is a second place the hash lives. If the text should be literal, either say "a keyed hash and the reason code of any report" or move the reason onto the tombstone (a new column, an architectural change left alone here).
2. **Open reports about a live user are kept until a moderator resolves them**, so a reporter's free text for a still-open report outlives nothing about the reporter's account (it is nulled when the reporter deletes), but a long-open report is not time-limited. 02-12 should resolve or expire open reports; a deliberate window for open reports is its call.
3. **`moderation_audit`** keeps `moderator_email` and the target user id (02-12's retention, not touched).
4. **Unsent outbox rows** (02-11 mismatch 2) are unchanged.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Report privacy after deletion (orchestrator brief)**
- **Found during:** Task 2 follow-on; flagged by 02-11.
- **Fix:** scrub in `deleteAccount`'s batch plus the `purgeReports` job (see above). Files: `src/lib/dal/account.ts`, `src/lib/dal/lifecycle.ts`, `src/lib/cron.ts`, `test/cron.test.ts` (daily job list is now five names).
- **Commits:** `3a8c70a`, `2bfc7a1`.

**2. [Minor] `tomb:` lives in `tombstoneHash`, not in `safety.ts`**
- The plan's acceptance grep wants `tomb:` in `safety.ts`; duplicating the hash scheme risked two definitions drifting. `safety.ts` calls `tombstoneHash` and its docstring names the `tomb:` prefix, so the grep passes and the value is by construction the one 02-11 writes.

**3. [Minor] Plain-form fallback not built**
- Both routes are JSON only as the plan says. UI-SPEC section 8 wants script-off plain POST forms for report and block; that markup and handler mode belong to 02-13 if kept.

**Total deviations:** 1 Rule 2, 2 minor. **Impact:** none on the one-way doors; scope grew by one cron job and two UPDATE statements.

## Known Stubs

None.

## Threat Surface

No new surface beyond the plan's threat model. T-02-41 and T-02-44 are covered by tests (Discord body keys and content, no address, handle, clue or details in Discord or mail, `allowed_mentions` empty), T-02-77 by the burst, the 10-a-day cap, the dedupe key and the user-reason list. Discord is only ever reached through mocked `fetch`; the real `DISCORD_WEBHOOK_URL` and `MODERATOR_EMAILS` remain owner stops.

## Notes for the orchestrator

- **Blocking by connection id twice answers 404** (the connection is gone after the first block). By post id a repeat is 200. 02-13's inbox script should treat 404 after a block as done.
- **Impeccable reviewer agents:** no Agent tool here; none apply (server only, no UI).
- **Repowise MCP tools were not callable**, so `get_risk` and `get_change_risk` were not run; `account.ts`, `lifecycle.ts` and `cron.ts` edits are small and covered by the full suite (390 tests), `npm run check` 0 errors, `check-brand` OK, no posts SQL outside the DAL. `smoke.sh` and the e2e scripts were not run (no UI change).
- 02-12 may rely on `reports.details`, `reporter_id` being NULL for reports about deleted accounts, and on the cron name `purgeReports`.

## Self-Check: PASSED
