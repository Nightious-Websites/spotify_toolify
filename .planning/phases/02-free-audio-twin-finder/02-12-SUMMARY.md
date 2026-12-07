---
phase: 02-free-audio-twin-finder
plan: 12
subsystem: safety
tags: [moderation, admin, ban, audit, privacy, auth-gate, d1, workers, astro]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-20 createReport, tombstoneHash use, purgeReports, report scrubbing; 02-11 deleteAccount, cron JOBS; 02-18 ban-aware loadViewer and liveWhere; 02-01 auth-gate; 02-08 enqueue and the report_review mail; 02-09 ConfirmDialog and bindDialogs; 02-17 copy.admin.reports"
provides:
  - "isModerator (src/lib/admin.ts) and the moderator allowlist check on the page and the endpoint"
  - "listReports and actOnReport (hide, restore, ban, dismiss) in src/lib/dal/admin.ts, one batch per action with an audit row and the reporter's review mail"
  - "GET /admin/reports (site 404 for everyone else) and POST /api/admin/report-action (form 303 or JSON)"
  - "Silent refusal of OTP sends for banned accounts and banned tombstones in auth-gate.ts (log code auth:banned-send)"
  - "Audit-trail privacy: deleteAccount replaces the user id and a deleted moderator's address in moderation_audit and reports with the keyed hash; purgeAudit on the daily cron at AUDIT_DAYS"
  - "scripts/e2e/admin.cjs (FLOW OK admin)"
affects: [02-13, 02-14, 02-15, 02-22]

status: complete
actuals:
  tokens: 13000
  tasks: 3
  commits: 4
plan_head_before: 1e6a75c77d95189ce00c68cf04264b17d863f16f
plan_head_after: d621c8dbff053280e2f220236e981e7949dde738

tech-stack:
  added: []
  patterns:
    - "A route that must look missing serves the built /404 asset through the ASSETS binding with status 404 (src/lib/not-found.ts); Astro.rewrite cannot reach a prerendered page inside the Worker"
    - "A banned send answers a constant that equals the real Better Auth success bytes; a test captures the real handler's answer and requires equality"
    - "Moderator actions are one db.batch: effect, resolve, audit, enqueue (the mail dedupe key is review:<reportId>)"

key-files:
  created:
    - src/lib/admin.ts
    - src/lib/dal/admin.ts
    - src/lib/not-found.ts
    - src/pages/admin/reports.astro
    - src/pages/api/admin/report-action.ts
    - src/scripts/finder/admin.ts
    - test/admin.test.ts
    - scripts/e2e/admin.cjs
  modified:
    - src/lib/auth-gate.ts
    - src/lib/dal/account.ts
    - src/lib/dal/lifecycle.ts
    - src/lib/cron.ts
    - src/config/finder.ts
    - src/config/site.ts
    - src/layouts/FinderLayout.astro
    - test/auth-gate.test.ts
    - test/cron.test.ts

key-decisions:
  - "The moderator page and endpoint answer a non-moderator exactly like a missing path: the page serves the built 404 asset with status 404, the endpoint an empty 404"
  - "The reported post is the post the report names, else the reported person's newest post, so scraping flags and connection reports can still be hidden and are shown to the moderator"
  - "Ban on a report about an already-deleted account writes a banned tombstone for the report's keyed hash; the ban holds for the tombstone window"
  - "Open reports about a live user have no time limit (resolved by a moderator, listed oldest first; the 24 hour target is the moderators' operating commitment); resolved reports and reports about deleted accounts go at 30 days (02-20 purgeReports)"
  - "moderation_audit retention is AUDIT_DAYS = TOMBSTONE_DAYS (30), because no other window exists; on account deletion the user id and the address of a deleted moderator become the keyed hash"
  - "Handled by shows the part of the moderator address before the @, so no address is on the page"
  - "A handled report redirects to the Resolved list so its tile shows the Handled line"

patterns-established:
  - "Audit privacy invariant: no row keeps the id or address of a deleted account, only the keyed hash, for at most 30 days"

requirements-completed: [SAFE-02, SAFE-01]

coverage:
  - id: D1
    description: "A moderator hides a reported post with one action: it leaves the feed and the preview at once, the report is resolved with the moderator's address and time, one audit row is written, and the reporter gets one review-complete mail"
    requirement: SAFE-02
    verification:
      - kind: test
        ref: "test/admin.test.ts#admin tracer: a moderator hides a reported post"
        status: pass
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin,admin (FLOW OK admin: hide by keyboard, post gone from the reporter's feed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "/admin/reports and its endpoint answer 404 (site 404 page, empty 404) to signed-out visitors and non-moderators, with the allowlist compared case-insensitively after NFKC; the page shows no @ and renders script-tag details as inert text"
    requirement: SAFE-02
    verification:
      - kind: test
        ref: "test/admin.test.ts#isModerator, #a signed-out visitor and a signed-in non-moderator get an empty 404"
        status: pass
      - kind: e2e
        ref: "scripts/e2e/admin.cjs (404 signed out and as a non-moderator, no @ in the tile, inert script detail)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Ban stamps account_state.banned_at, deletes every session of the person, hides their post and audits; the old cookie is signed out on the next request. Restore, dismiss and a system scraping flag behave as planned (no review mail for scraping)"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/admin.test.ts#ban, #restore and dismiss"
        status: pass
    human_judgment: false
  - id: D4
    description: "A send for a banned account's address, or an address whose tombstone is banned, returns the same bytes as a normal send, sends no mail and never calls Better Auth; an unbanned tombstone sends normally"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/auth-gate.test.ts#banned sign-ins are refused silently"
        status: pass
    human_judgment: false
  - id: D5
    description: "Audit rows lose the id and address of a deleted account (replaced by the keyed hash) and are purged at the 30 day window"
    requirement: SAFE-01
    verification:
      - kind: test
        ref: "test/admin.test.ts#the audit trail and account deletion; test/cron.test.ts#purgeAudit"
        status: pass
    human_judgment: false
  - id: D6
    description: "A 500-character detail and a long free-text clue wrap inside the moderator tile at 320px and 400% zoom without clipping"
    requirement: SAFE-02
    verification:
      - kind: e2e
        ref: "scripts/e2e/admin.cjs (no sideways scroll at 320x568 with a 420 character unbroken tail; axe clean)"
        status: pass
    human_judgment: true
    rationale: "320px is asserted; 400% zoom and the look of the tile are the owner's impeccable shot stop at the end of the UI phase"
---

# Phase 2 Plan 12: Moderator Review, Bans and Silent Banned Sign-ins Summary

**A private `/admin/reports` page where named moderators hide, restore, ban or dismiss reports in one audited batch (the reporter gets only a review-complete mail), a banned address that gets the same bytes as a normal OTP send and no mail, and an audit trail that holds no id or address of a deleted account.**

## Accomplishments

- **Task 1 (tracer):** `isModerator` (comma list, trim, NFKC, lower-case, exact match, empty list means nobody). `listReports` returns view models with no email, contact or reporter id (the reported post's location and every clue, status Live, Hidden or Account banned, and a count of reports on the account). `actOnReport` runs effect, resolve, audit and mail in one `db.batch`. The page and `POST /api/admin/report-action` re-check the allowlist. The tracer verify (`vitest`, `npm run check`, the DAL grep gate) ran green before expansion.
- **Task 2 (TDD):** ban (state row, sessions deleted, post hidden; a report about a deleted account gets a banned tombstone), restore, dismiss, scraping flags with no mail, `already_resolved` except restore of a still-hidden post. `auth-gate.ts` refuses a banned send after the limits and before Turnstile with a constant `{"success":true}` response; the test captures the real handler's status, content-type, body and cookie and requires equality.
- **Privacy default (orchestrator brief):** `deleteAccount` replaces the user id in `moderation_audit.target_user_id` with the keyed hash, and the address of a deleted moderator in `moderation_audit.moderator_email` and `reports.moderator_email`. `purgeAudit` (daily cron, after `purgeReports`) deletes audit rows at `AUDIT_DAYS`, which is `TOMBSTONE_DAYS` (30) because no other window exists. Each rule has a test (the 30 day edge is tested to the second).
- **Task 3:** `#dlg-hide` and `#dlg-ban` through the shared `ConfirmDialog` and `bindDialogs` (safe action focused first); script off, the buttons submit their forms directly. `scripts/e2e/admin.cjs` covers the 404s, the tile, the inert script detail, hide by keyboard, the Handled line, the hidden post leaving the reporter's feed, and 320px.

## TDD Evidence (Task 2)

- **RED** (`1505f3e`): `test(02-12)` with a stub `purgeAudit` and the `AUDIT_DAYS` constant so the target tests fail on assertions. 13 of 76 tests failed on planned assertions: `expected [ 400, { ok: false, code: 'invalid' } ] to deeply equal [ 200, { ok: true } ]` (ban, restore, dismiss, scraping), `expected '[{"id":"own-mod"...' not to contain '<user id>'` (audit privacy), `expected "vi.fn()" to not be called at all` and a differing real-handler answer (banned sends), `expected +0 to be 1` (purgeAudit), and the daily job list one name short. Semantic assessment: every failure is the planned assertion for the intended reason; no import, syntax or fixture fault. Guards that pass on the stub by design: the pinned HMAC vector (the helper existed), hide with no post, the limits still counting a banned send. `gsd-tools check tdd-red-evidence` was not run (02-11 and 02-20 recorded it rejects the Vitest TAP reporter).
- **GREEN** (`51c17d8`): 87/87 in the four touched files, 417/417 in the full suite.
- **REFACTOR:** none.

## Task Commits

1. Task 1 (tracer): `fd561dc` feat(02-12): a moderator hides a reported post and it leaves the feed
2. Task 2 RED: `1505f3e` test(02-12): add failing tests for ban, restore, dismiss, audit privacy and banned sign-ins
3. Task 2 GREEN: `51c17d8` feat(02-12): ban, restore, dismiss, audit privacy and silent refusal of banned sign-ins
4. Task 3: `d621c8d` feat(02-12): moderator confirm dialogs, the site 404 for everyone else, and the admin e2e flow

## Remaining mismatch with the privacy text (for the orchestrator; legal text untouched, `LEGAL_SHA256` unchanged)

The text says a deleted account leaves one keyed hash "and nothing else". After 02-20 and this plan:

1. **The keyed hash lives in more than one place for up to 30 days:** the `tombstone` row, a scrubbed `reports` row (02-20), and now the `moderation_audit` rows that referenced the account (user id replaced by the hash). All go at 30 days (`purgeTombstones`, `purgeReports`, `purgeAudit`). If the text must be literal, say "a keyed hash of the address, in the ban list and in the moderation records, for 30 days". An audit row about a deleted account also keeps its action, report id and date, and the address of the moderator who acted (a moderator is not the deleted person).
2. **An open report about a live user has no time limit.** It stays until a moderator resolves it; the page lists open reports oldest first to support the 24 hour target, which is the moderators' operating commitment (owner stop), not code.
3. **Audit retention of 30 days is short for accountability.** It is the tombstone window used by default as instructed; changing it is one constant (`AUDIT_DAYS` in `src/config/finder.ts`), and the privacy text then needs the same number.
4. **Pending sign-in codes of a banned person are not deleted at ban time.** A code sent before the ban could still complete a sign-in, but `loadViewer` treats the banned account as signed out, so nothing opens. Deleting the address's `verification` rows in the ban batch is a one-statement addition if wanted.
5. **Unsent outbox rows** (02-11 mismatch 2) are unchanged.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `Astro.rewrite('/404')` throws in the Worker**
- **Found during:** Task 3 (first e2e run: `/admin/reports` answered 500, "Unexpectedly unable to find a component instance for route /404").
- **Issue:** `404.astro` is prerendered, so it is a static asset and not in the server bundle; a rewrite to it cannot be resolved.
- **Fix:** `src/lib/not-found.ts` fetches the built `/404` file through the `ASSETS` binding and returns it with status 404; the page returns that. The plan's acceptance grep `grep -q "rewrite('/404')" src/pages/admin/reports.astro` therefore no longer matches (it matched at the Task 1 commit `fd561dc`, which was broken at runtime). The e2e flow asserts the real behaviour instead: status 404 and the site 404 h1, signed out and as a non-moderator.
- **Files modified:** `src/lib/not-found.ts`, `src/pages/admin/reports.astro`
- **Commit:** `d621c8d`

**2. [Rule 2 - Missing critical functionality] Audit privacy (orchestrator brief)**
- **Fix:** see the Privacy default above. Files: `src/lib/dal/account.ts`, `src/lib/dal/lifecycle.ts`, `src/lib/cron.ts`, `src/config/finder.ts`, `test/cron.test.ts`.
- **Commits:** `1505f3e`, `51c17d8`

**3. [Minor] Local tombstone helper not duplicated**
- The plan says to keep a local `tombstoneHash` and pin it. 02-20 already imports the one in `account.ts`, so `auth-gate.ts` imports it too and the pinned vector test (`test/admin.test.ts#tombstone hash`, HMAC-SHA256 of `tomb:banned@example.com` under `fixed-test-key`) pins the shared helper. Two copies could drift.

**4. [Minor] The e2e seeds posts with the 02-10 helper, not the post API**
- A post made through the API is not live for 10 minutes, so the reporter could not see or report it. `scripts/e2e/admin.cjs` uses `scripts/lib/e2e-seed.cjs` (02-10, complete), then files the report through `POST /api/finder/report` as planned.

**5. [Minor] A handled report redirects to `/admin/reports?state=resolved&status=done`**
- The plan's `?status=done` would show the Open list, where the handled tile is gone; the Resolved list shows its `Handled by` line. Failures redirect to `?status=failed` and show the existing `actionFailed` copy.

**6. [Minor] Copy added to `copy.admin.reports`**
- `filter`, `reportId`, `own`, `twin`, `city`, `gone`, `emptyResolved`, `done`. They are labels the UI-SPEC table did not list; no wording of the listed keys changed and `copy.errors` and `legal-text.ts` are untouched. Clue labels reuse `copy.finder.post`.

**Total deviations:** 1 Rule 1, 1 Rule 2, 4 minor. **Impact:** none on one-way doors; the 404 mechanism differs from the plan's literal line but meets its must-have.

## Known Stubs

None.

## Threat Surface

No surface beyond the plan's threat model. T-02-57 (server-side allowlist on page and endpoint, 404 otherwise; Cloudflare Access in front is the owner stop), T-02-58 (Astro checkOrigin on the form post, SameSite=Lax), T-02-59 (audit row per action), T-02-60 (Astro escaping, no `set:html`, e2e renders a script-tag detail and requires it inert), T-02-61 (byte-identical send, no mail, `auth:banned-send` without an address) and T-02-62 (view models without contacts, emails or reporter ids; no `@` in a tile) are covered by tests or the e2e flow.

## Notes for the orchestrator

- **Impeccable reviewer agents:** no Agent tool here. `impeccable critique` and `audit` of `/admin/reports` (open list, resolved list, hide and ban dialogs open, 1440, 390, 320) and the owner's `impeccable shot` stop are still to run. axe is clean on the list, with the dialog open, and at 320.
- **Repowise MCP tools were not callable**, so `get_risk` (auth-gate.ts) and `get_change_risk` were not run. `auth-gate.ts` gets one new branch after the limits, covered by 4 tests and the existing 38; the full suite is 417 tests.
- **modern-web-guidance:** the three searches were run (`blockquote untrusted text`, `definition list`, `confirm dialog destructive`). The shared `ConfirmDialog` already follows the `dialog` guide (native `<dialog>`, safe action first, `closedby`). The tile uses `blockquote` and `dl` with Astro-escaped text and no client HTML.
- **Owner stops untouched:** Cloudflare Access for `/admin/*`, the real `MODERATOR_EMAILS` and the 24 hour moderator commitment. Only `mod@example.com` from `.dev.vars.example` was used.
- Gates run: `npm run check` 0 errors, `check-brand` and `check-glass-css` OK, DAL grep gate OK, `finder-e2e --only signin,admin` OK, `bash scripts/smoke.sh` OK (it stopped wrangler dev on 8790; none was started afterwards). Unrelated user files were not staged.

## Self-Check: PASSED
