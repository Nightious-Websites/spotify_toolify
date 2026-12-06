---
phase: 02-free-audio-twin-finder
plan: 08
subsystem: api
tags: [d1, connections, outbox, mail, snapshots, vitest, workers]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-04 connections, connection_contacts, email_outbox, post_contacts tables and seed fixtures; 02-18 livePostById, livePreviewWhere, ban-aware viewer; 02-02 sendMail and the request, report, data-request and moderator-alert builders; 02-05 burst, hit, windowStart; 02-16 readBody, jsonResponse, REQUESTS_PER_DAY, REQUEST_WRITE"
provides:
  - "src/lib/dal/connections.ts: createRequest, decideRequest, contactsFor, getInbox, pendingCount"
  - "src/lib/outbox.ts: enqueue (returns the INSERT OR IGNORE statement), requestKey, drainOutbox"
  - "POST /api/finder/request (JSON only) and POST /api/finder/decide (JSON and 303 form mode)"
  - "test/connections.test.ts (20 cases) and test/outbox.test.ts (8 cases)"
affects: [02-09, 02-11, 02-12, 02-13, 02-20]

actuals:
  tokens: 10200
  tasks: 2
  commits: 3
plan_head_before: ebbfd5d0b74952907f740a409e3a3b05370f07bc
plan_head_after: df9132ff098e80b2864d43a3c470b91e909bde16

tech-stack:
  added: []
  patterns:
    - "Contacts move only through two snapshots into connection_contacts; the recipient snapshot is an INSERT OR IGNORE ... SELECT guarded by WHERE EXISTS (connection is in the state just written, same decided_at) in the same db.batch as the conditional UPDATE"
    - "Outbox statements are built by enqueue(db, item, now) and placed in the caller's batch, so the mail row exists exactly when the change committed"
    - "drainOutbox folds queued request rows per recipient into one mail and spaces request mail 60 minutes; null from messagesFor means nobody left to tell (done), an empty list means no address configured (retry)"

key-files:
  created:
    - src/lib/dal/connections.ts
    - src/lib/outbox.ts
    - src/pages/api/finder/request.ts
    - src/pages/api/finder/decide.ts
    - test/connections.test.ts
    - test/outbox.test.ts
  modified: []

key-decisions:
  - "Accept also requires the recipient to have an unexpired, unhidden post with contacts and a sender who is not banned, both inside the conditional UPDATE, so an accept can never produce a one-way exchange or hand a banned user's details out"
  - "no_contact covers both 'no live post' and 'post without contacts' (one code, status 409); every refusal about the target (missing, blocked, banned, hidden, own, declined pair) is request_unavailable (404) so none reveals which"
  - "getInbox drops every row whose other person is banned or blocked in either direction, matching pendingCount; handle is null once the other person's post is no longer live (UI: No longer available)"
  - "Declined inbox rows carry id, direction and state only; accepted rows carry the other side's snapshot; pending rows carry note and handle"
  - "decide has no burst limiter: the conditional UPDATE is keyed on recipient and pending, so each request can be decided once; only request has REQUEST_WRITE plus the 20 per day counter"

patterns-established:
  - "Numbered placeholders (?1..?7) for statements that reuse a value; anonymous ? only where liveWhere or livePreviewWhere binds are spliced in, with binds listed in text order"

requirements-completed: [FIND-05, FIND-06, SAFE-01]

coverage:
  - id: D1
    description: "A signed-in user with a live post and a chosen contact sends a request with a note of up to 280 characters; the sender's contacts are snapshotted at request time"
    requirement: FIND-05
    verification:
      - kind: unit
        ref: "test/connections.test.ts#request, accept, both sides see only the other side chosen contacts frozen at snapshot time"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts#request endpoint (4 cases: 401, 400, 201 then 409, 404 uniformity, no_contact, request_limit)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only the recipient decides; concurrent accept and decline give exactly one winner; recipient contacts exist only if accept won; the loser gets action_failed"
    requirement: FIND-05
    verification:
      - kind: unit
        ref: "test/connections.test.ts#concurrent accept and decline have exactly one winner, and recipient contacts exist only if accept won"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts#only the recipient decides, and accepting needs a post to share"
        status: pass
    human_judgment: false
  - id: D3
    description: "After accept each side sees exactly the other side's snapshot, unchanged by later post edits; a stranger sees nothing"
    requirement: FIND-05
    verification:
      - kind: unit
        ref: "test/connections.test.ts#request, accept, both sides see only the other side chosen contacts frozen at snapshot time"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts#a stranger gets no contacts from an accepted connection"
        status: pass
    human_judgment: false
  - id: D4
    description: "No re-request after a decline (from either side) and no hint of why; request_already while pending or accepted"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/connections.test.ts#refuses a new request from either side after a decline, without saying why"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts#answers request_already while a request is pending or accepted, from either side"
        status: pass
    human_judgment: false
  - id: D5
    description: "Request mail is one per recipient per hour (dedupe key plus 60-minute spacing, queued rows folded) and carries no handle, note, clue or sender address"
    requirement: FIND-06
    verification:
      - kind: unit
        ref: "test/outbox.test.ts#enqueue twice in one hour for one recipient leaves one row"
        status: pass
      - kind: unit
        ref: "test/outbox.test.ts#sends one request mail per recipient and skips a recipient mailed less than 60 minutes ago until the hour passes"
        status: pass
      - kind: unit
        ref: "test/outbox.test.ts#keeps the requester handle, note and clues out of the request mail"
        status: pass
    human_judgment: false
  - id: D6
    description: "pendingCount counts pending incoming requests from senders who are not blocked or banned; the inbox returns view models for pending, accepted and declined"
    requirement: FIND-06
    verification:
      - kind: unit
        ref: "test/connections.test.ts#pendingCount counts pending incoming requests and excludes blocked and banned senders"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts#inbox shows (pending incoming, gone, pending outgoing, accepted, declined, blocked and banned dropped)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Accept and decline work as plain form posts that redirect 303 to /finder/requests"
    requirement: FIND-05
    verification:
      - kind: unit
        ref: "test/connections.test.ts#a plain form post redirects 303 to the inbox with the outcome"
        status: pass
    human_judgment: false
  - id: D8
    description: "Outbox drain retry and addressing: deleted recipients done unsent, attempts increment and stop at 5, operator rows to the legal address, moderator rows to each MODERATOR_EMAILS address with id and reason code only"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/outbox.test.ts (deleted recipients, attempts, operator, moderator cases)"
        status: pass
    human_judgment: false

duration: 15min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 08: Connections on the server Summary

**Pair-keyed connection requests with request-time and accept-time contact snapshots, a one-winner conditional accept or decline, and an outbox that drains at most one PII-free request email per recipient per hour.**

## Accomplishments

- `createRequest` (live-post and contact preconditions, uniform refusals, snapshot plus outbox row in one `db.batch`, UNIQUE race maps to `request_already`), `decideRequest` (conditional UPDATE keyed on recipient and pending, recipient snapshot guarded by `WHERE EXISTS` on the accepted state in the same batch), and `contactsFor` (other side's snapshot, accepted pairs only).
- `POST /api/finder/request` (JSON only, burst plus 20 per day, 280 code point note) and `POST /api/finder/decide` (JSON `{ ok, state }` or 409 `action_failed`; form mode redirects 303 to `/finder/requests?status=...`).
- `enqueue` and `drainOutbox`: hourly dedupe key, address resolved at send time, queued request rows folded into one mail, 60-minute spacing, retries to 5 attempts, deleted recipients closed unsent, operator and moderator addressing, reason codes only in logs.
- `getInbox` view models and `pendingCount` (badge), both excluding banned and blocked people.

## Task Commits

1. **Task 1 (tracer): request, accept, both sides see each other's contacts** - `ad4423e` (feat)
2. **Task 2 RED: failing tests for inbox, pending count and outbox** - `dbf6341` (test)
3. **Task 2 GREEN: outbox, inbox view models, pending count** - `df9132f` (feat)

The tracer re-verified end to end before expansion (10 tests green, `npm run check` clean); no checkpoint (auto mode, automated-only verify).

## TDD Notes (Task 2)

- RED: 13 of 28 targets failed on assertions against signature-only stubs (`getInbox` returned `[]`, `pendingCount` 0, `enqueue` a no-op statement, `drainOutbox` a no-op). Evidence for the target `outbox > enqueue twice in one hour for one recipient leaves one row` classified `RED_EVIDENCE_OK` (`target_test_failed`) via `gsd_run check tdd-red-evidence`. A first record over the full two-file run was refused as `invalid_record` because vitest's multi-line TAP error blocks are not strict TAP; the single-target `-t` run is what was recorded. Semantic assessment: the target executed and failed on the planned row-count assertion (`expected [] to have a length of 1 but got +0`).
- GREEN: `src/lib/outbox.ts` and the `getInbox`/`pendingCount` bodies; all 28 tests pass, full suite 326 of 326.
- REFACTOR: none.
- Some behaviours (race, re-request, request_already) already held from the tracer, so those tests passed at RED; they are regression cover, not RED targets.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Accept guards for symmetric and safe disclosure**
- **Found during:** Task 1
- **Issue:** An accept by a recipient whose post expired, was deleted or was hidden would snapshot nothing, leaving the sender's contacts shared one-way; an accept of a banned sender's request would hand a banned user's details to the recipient.
- **Fix:** The accept UPDATE also requires `EXISTS` an unexpired, unhidden recipient post with a contacts row and `NOT EXISTS` a banned sender; failure is the normal `action_failed`.
- **Files modified:** src/lib/dal/connections.ts, test/connections.test.ts
- **Commit:** ad4423e

**Total deviations:** 1 auto-fixed (Rule 2). **Impact:** none on the plan's contract; accept can now fail in two extra, safe situations.

## Issues Encountered

None.

## Known Stubs

None. `getInbox` and `pendingCount` are wired through real SQL; no UI consumes them yet (02-09 and later).

## Threat Flags

None. No new network surface beyond the two planned endpoints (both in the plan's threat register).

## Notes for the orchestrator

- No Impeccable reviewer agents were asked for by this plan (server only).
- `MODERATOR_EMAILS` is a deploy-time secret (OWNER STOP, named moderators); the test config carries a fake. Nothing registers `drainOutbox` in `cron.ts`: 02-11 owns the cron registration and `JOBS` is untouched.
- Repowise MCP tools were not callable from this agent (`get_risk`, `get_change_risk` skipped); files edited were new, and the DAL grep gate holds (no posts SQL outside `src/lib/dal/`).
- `.gsd/tdd-evidence/` holds the RED record; it is self-ignored and untracked.
- Known limits recorded as `shortcut:` comments: inbox capped at 200 rows; a moderator row with several addresses retries all of them if one send fails.

## Next Phase Readiness

Ready for the next plan. 02-20 (block, report, moderator alerts) can call `enqueue` for `moderator_alert` and `report_review` rows and must delete the connection and its snapshots on block; 02-11 registers `drainOutbox` in `cron.ts`.

## Self-Check: PASSED

- Files: connections.ts, outbox.ts, request.ts, decide.ts, connections.test.ts, outbox.test.ts all present.
- Commits ad4423e, dbf6341, df9132f are ancestors of HEAD.
