---
phase: 02-free-audio-twin-finder
plan: 11
subsystem: data-lifecycle
tags: [account-deletion, tombstone, data-request, cron, retention, d1, workers, settings]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-16 JOBS and runCron; 02-08 drainOutbox and enqueue; 02-09 ConfirmDialog and bindDialogs; 02-05 hit and windowStart; 02-04 schema 0004; 02-10 /finder?status=deleted"
provides:
  - "deleteAccount (one D1 batch: keyed tombstone upsert plus user delete, idempotent), requestData, tombstoneHash"
  - "POST /api/finder/account (JSON confirm only, expires both session cookies) and POST /api/finder/data-request (JSON or plain form 303)"
  - "/finder/settings with the Account, Your data and Delete your account panels and the delete dialog"
  - "dal/lifecycle.ts: hardDeleteExpired, purgeTombstones, deleteInactive, purgeEphemera"
  - "JOBS filled: */5 drains the outbox, 17 3 runs the four retention jobs, each logging cron:<job>:<count>"
  - "scripts/e2e/settings.cjs (FLOW OK settings)"
affects: [02-12, 02-13, 02-14, 02-22]

status: complete
actuals:
  tokens: 10700
  tasks: 3
  commits: 4
plan_head_before: 433525228f9347592e8ff0ef636c70a06b288f04
plan_head_after: 90db76c3d4a691b1dffe50c444c58560aa47e863

tech-stack:
  added: []
  patterns:
    - "Deletion is one atomic db.batch: tombstone upsert, address-bearing verification rows, then the user row whose ON DELETE CASCADE keys remove everything else"
    - "Cron jobs are (env, now) functions returning a row count; cron.ts wraps each in counted(name, fn) which logs cron:<name>:<count>"
    - "Batched deletes use DELETE ... RETURNING id so cascaded rows are not counted (D1 meta.changes counts them)"

key-files:
  created:
    - src/lib/dal/account.ts
    - src/lib/dal/lifecycle.ts
    - src/pages/api/finder/account.ts
    - src/pages/api/finder/data-request.ts
    - src/scripts/finder/settings.ts
    - test/account.test.ts
    - scripts/e2e/settings.cjs
  modified:
    - src/lib/cron.ts
    - src/pages/finder/settings.astro
    - src/pages/finder/sign-in.astro
    - test/cron.test.ts

key-decisions:
  - "Account deletion also deletes verification rows whose identifier contains the address (case-insensitive instr), because verification has no user foreign key and holds the address while a sign-in code is pending"
  - "A repeat deletion of an address upserts the tombstone with max(banned) and refreshes created_at, so a ban cannot be cleared by delete and re-register"
  - "hardDeleteExpired takes optional limits (default 500 x 10) so the cap and the ordering are tested with 1,200 rows instead of 5,000"
  - "deleteInactive handles 100 users a run (two D1 calls each) and the next night continues; a failing row is logged by error name and skipped"
  - "Tombstones and posts are removed at exactly the boundary (<=): 30 days minus one second survives, 30 days is gone"
  - "sign-in.astro maps ?status=deleted to the existing settings.deleted copy (the page the deletion lands on had no case for it)"

patterns-established:
  - "referencing(id) test helper: every column of every table (except moderation_audit) compared with the deleted user id, so a future table that references users is caught"

requirements-completed: [DATA-01, LEGAL-01, FIND-06, OPS-01]

coverage:
  - id: D1
    description: "A signed-in user deletes their account from settings; no row in any table references them and only the keyed tombstone (banned if they were) remains; repeat is ok and the cookies are cleared"
    requirement: LEGAL-01
    verification:
      - kind: test
        ref: "test/account.test.ts#deleteAccount, #POST /api/finder/account"
        status: pass
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only settings (FLOW OK settings: keyboard delete, deleted status, old cookie rejected)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Request my data records a data_request and one address-free operator outbox row, once per user per day, as a plain form post"
    requirement: LEGAL-01
    verification:
      - kind: test
        ref: "test/account.test.ts#requestData, #POST /api/finder/data-request"
        status: pass
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only settings (done status after the 303)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every retention window the privacy text quotes (post +30 days, tombstone 30, inactivity 12 months, counters 8, card views 2, sent mail 7, sessions) is enforced by a bounded, boundary-tested job"
    requirement: DATA-01
    verification:
      - kind: test
        ref: "test/cron.test.ts#hardDeleteExpired, #purgeTombstones, #deleteInactive, #purgeEphemera"
        status: pass
    human_judgment: false
  - id: D4
    description: "The */5 cron drains the outbox, the 03:17 cron runs the four jobs in order, and one throwing job does not stop the next"
    requirement: FIND-06
    verification:
      - kind: test
        ref: "test/cron.test.ts#scheduled crons (createScheduledController)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Settings panels read well on a phone and the danger tile and dialog look right"
    requirement: LEGAL-01
    verification: []
    human_judgment: true
    rationale: "Visual judgment is the owner's impeccable shot stop at the end of the UI phase; axe is clean with the dialog open"
---

# Phase 2 Plan 11: Account Deletion, Data Request and Retention Cron Summary

**One-batch account deletion that leaves only the keyed 30-day tombstone, a plain-form data request that queues an address-free operator mail, and the outbox drain plus four boundary-tested retention jobs filled into the cron JOBS lists.**

## Performance

- **Duration:** about 15 min
- **Tasks:** 3 (tracer, TDD, auto)
- **Files:** 11 touched (7 created, 4 modified)

## Accomplishments

- **Task 1 (tracer, one-way door built as planned):** `deleteAccount` reads the email and ban flag, then runs one `db.batch`: upsert the tombstone (`ON CONFLICT DO UPDATE SET banned = max(...)`), delete address-bearing `verification` rows, delete the `user` row. Cascades remove sessions, accounts, posts, contacts, connections and snapshots, blocks, card views and account state; reports, outbox and data-request rows go to NULL. A missing user returns ok. `POST /api/finder/account` takes JSON `{confirm: true}` only (400 for anything else, 401 signed out) and expires both session cookie names. Settings has the three panels and the delete dialog (focus on Keep my account); the browser lands on `/finder/sign-in?status=deleted`. Tracer gate: the verify (account tests plus `npm run check`) re-ran green before expansion.
- **Task 2 (TDD):** `hardDeleteExpired` (batches of 500 by `expires_at`, at most 10 per run), `purgeTombstones`, `deleteInactive` (through `deleteAccount`), `purgeEphemera`. `JOBS['*/5 * * * *']` runs `drainOutbox`; `JOBS['17 3 * * *']` runs the four jobs in order. 11 tests drive the real `runCron` through `createScheduledController` with fixed `now` values.
- **Task 3:** `requestData` (daily `hit`, then data_request row and operator outbox row in one batch), the endpoint with JSON and plain-form modes, the Your data panel as a `<form method="post">`, the sign-out busy label, `scripts/e2e/settings.cjs`.

## TDD Evidence (Task 2)

- **RED** (`014fa8a`): `test(02-11)` with a no-op `lifecycle.ts` stub so the target tests fail on assertions, not on a missing import. 8 of 11 failed on value assertions (`expected +0 to be 1`, `expected [] to have a length of 1 but got +0`, ...); the 3 pre-existing runCron tests passed. Semantic assessment: every failure is the planned assertion for the intended reason; no import, syntax or fixture fault. `gsd-tools check tdd-red-evidence` answered `INVALID_RED (invalid_record)` because the Vitest TAP reporter emits multi-line array diffs that its parser reads as non-TAP data; that is a reporter limitation, not an invalid RED, and was not worked around by editing the report.
- **GREEN** (`872bdef`): `feat(02-11)`; 11/11 pass. One GREEN-phase fix found by the tests: D1 `meta.changes` counts cascaded rows (a post plus its contact reported 2), so batches use `RETURNING id`.
- **REFACTOR:** none.

## Task Commits

1. Task 1 (tracer): `8088003` feat(02-11): delete my account from settings, leaving only the keyed tombstone
2. Task 2 RED: `014fa8a` test(02-11): add failing tests for the retention cron jobs
3. Task 2 GREEN: `872bdef` feat(02-11): retention cron jobs and the outbox drain
4. Task 3: `90db76c` feat(02-11): data request endpoint, settings flow e2e

## Retention windows versus the privacy text (02-06)

| Promise in the text | Window constant | Enforced by | Test |
|---|---|---|---|
| Post deleted 30 days after it stops being visible | `HARD_DELETE_DAYS` | `hardDeleteExpired` | boundary at -1 s and 0 |
| Deleted or banned account: one keyed hash for 30 days | `TOMBSTONE_DAYS` | `purgeTombstones` | 30 days vs 30 days minus 1 s |
| Unused account deleted after 12 months | `INACTIVITY_DAYS` | `deleteInactive` | 366 days, never-seen 400 days, seen yesterday kept |
| Counters 8 days, card views 2 days, sent mail 7 days | `RATE_COUNTER_DAYS`, `CARD_VIEW_DAYS`, `OUTBOX_SENT_DAYS` | `purgeEphemera` | each side of the window |
| Session lasts 90 days | `SESSION_DAYS` (Better Auth expiry) | `purgeEphemera` removes expired rows | expired vs live |
| Backups age out within 30 days | `BACKUP_DAYS` | D1 Time Travel, not code | none (platform) |

### Mismatches flagged for the orchestrator (legal text unchanged)

1. **"...we keep one keyed hash ... and nothing else" versus `reports` and `moderation_audit`.** After a deletion, `reports` rows survive with reporter and reported user set to NULL but still holding the filer's free-text `details` and `reported_email_hmac`; `moderation_audit` keeps `moderator_email` and the deleted user's id (its table has no foreign keys by design in 0004). No job purges either. The user-facing delete copy (UI-SPEC) does say "report references" are kept, but the privacy sentence says "nothing else". Needs either a resolved-report retention job (and an audit-trail window) in a later plan or a wording change in `legal-text.ts` (then update `LEGAL_SHA256`). I did not touch the legal text.
2. **Unsent outbox rows that exhausted their attempts** are never purged (the text only promises sent rows 7 days). They hold ids and a kind, not addresses, but they accumulate for live users. Low severity; a one-line extension of `purgeEphemera` if wanted.
3. **"Your post is visible for 60 days after you publish it"**: `expires_at` is `created_at + 60 days` (publication is 10 minutes later), so the delete moment is 10 minutes earlier than the text reads. Immaterial; noted for accuracy.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Pending sign-in codes deleted with the account**
- **Found during:** Task 1
- **Issue:** `verification` has no foreign key to `user` and its identifier carries the address, so the cascade would have left the address behind for up to the code's lifetime, contradicting "only the tombstone remains".
- **Fix:** a third statement in the same batch deletes verification rows whose identifier contains the address (case-insensitive).
- **Files modified:** `src/lib/dal/account.ts`; test seeds and asserts it.
- **Commit:** 8088003

**2. [Rule 1 - Bug] sign-in page had no case for `?status=deleted`**
- **Found during:** Task 1 (the plan sends the browser there with that status)
- **Fix:** one branch mapping the key to `copy.finder.settings.deleted` (fixed copy chosen by key, never echoed).
- **Files modified:** `src/pages/finder/sign-in.astro`
- **Commit:** 8088003

**3. [Rule 1 - Bug] D1 `meta.changes` counted cascaded rows**
- **Found during:** Task 2 GREEN
- **Fix:** `DELETE ... RETURNING id`, count the returned rows.
- **Commit:** 872bdef

**4. [Rule 3 - Blocking] `requestData` landed in Task 1's `account.ts`**
- `account.ts` is one file and its Task 3 function was written with it; Task 1's commit therefore contains `requestData`. Its tests and endpoint are in Task 3's commit.

**5. Minor, plan wording**
- `scripts/e2e/settings.cjs` signs in with two addresses (one for sign-out, one for delete) because the OTP resend cooldown is per address; the plan said "sign in again".
- `hardDeleteExpired` and the RED stub take an optional `limits` argument (defaults 500 x 10) so the batch cap is testable with 1,200 rows.

**Total deviations:** 5 (1 Rule 2, 2 Rule 1, 1 Rule 3, 1 minor). **Impact:** none on scope or one-way-door behaviour.

## Known Stubs

None.

## Threat Surface

No new surface beyond the plan's threat model. T-02-52 (JSON-only plus confirm true, SameSite=Lax, Astro checkOrigin for the form endpoint), T-02-53 (every-column row-count test), T-02-55 (batch and per-run caps, boundary tests) and T-02-56 (banned flag survives a re-delete) are covered by tests.

## Notes for the orchestrator

- **Impeccable reviewer agents:** I have no Agent tool. `impeccable critique` / `audit` for `/finder/settings` (danger tile, delete dialog open, 390 and 320) and the owner's `impeccable shot` stop are still to run. axe is clean with the dialog open.
- **Repowise MCP tools were not callable here**, so `get_risk` / `get_change_risk` were not run; files edited (`cron.ts`, `settings.astro`, `sign-in.astro`) are small and covered by tests. I used Grep and Read instead.
- **modern-web-guidance:** the `destructive confirm dialog` search was run; the existing `ConfirmDialog` and `bindDialogs` already follow the `dialog` guide (safe action autofocus, native `<dialog>`), so no new client markup beyond the panels.
- **Wiki index is stale** (repowise update not run; read-only for me).
- Unrelated pre-existing user files were not staged. Full suite: 347 tests pass, `npm run check` 0 errors, `check-brand` and `check-glass-css` OK, DAL grep gate OK, `finder-e2e --only signin,settings` OK. `smoke.sh` not run (stops wrangler dev on 8790).

## Next Phase Readiness

Ready for 02-12. 02-12 refuses banned tombstones at OTP send (the tombstone shape it needs, `email_hmac = tombstoneHash(key, email)` with `banned`, is exported from `dal/account.ts`).

## Self-Check: PASSED
