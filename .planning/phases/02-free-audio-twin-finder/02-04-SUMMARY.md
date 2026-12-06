---
phase: 02-free-audio-twin-finder
plan: 04
subsystem: database
tags: [d1, schema, migrations, posts, turnstile, rate-limit, vitest]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-01 Better Auth tables and locals.viewer; 02-05 cities, limits.ts (hit, burst, windowStart); 02-16 jsonResponse, readBody, finder constants"
provides:
  - "migrations/0004_finder.sql: posts (UNIQUE user_id, season), post_contacts, connections, connection_contacts, blocks, reports, moderation_audit, card_view, account_state, tombstone, email_outbox, data_request (12 STRICT tables)"
  - "src/lib/post-input.ts: parsePostInput, FIELD_MAX, SIGNS, LISTENS, PostInput, Side, Contacts"
  - "src/lib/dal/posts.ts: createPost, updatePost, deletePost, getOwnPost, OwnerPost"
  - "src/config/handles.ts: ADJECTIVES, NOUNS, makeHandle"
  - "POST, PUT, DELETE /api/finder/post and the testable handlePost(request, deps)"
  - "test/helpers/seed.ts fixtures: createPost, blockPair, banUser, insertCity"
affects: [02-06, 02-07, 02-08, 02-09, 02-10, 02-11, 02-12, 02-18]

actuals:
  tokens: 11000
  tasks: 2
  commits: 3
plan_head_before: b26119f745aa34bc12e563465800ed5f086f1bd9
plan_head_after: 2f4c2ac20a5c3a98313a69e8f5098a579ef386e5

tech-stack:
  added: []
  patterns:
    - "Post SQL is built only in dal/posts.ts from one SIDE_COLUMNS list; every value is bound"
    - "Route logic lives in an exported handlePost(request, deps) so tests drive it with a fake clock and limiters"
    - "Flat JSON body keys (own_*, twin_*, share_email, instagram, discord, other) double as the error-code field names"

key-files:
  created:
    - migrations/0004_finder.sql
    - src/config/handles.ts
    - src/lib/post-input.ts
    - src/lib/dal/posts.ts
    - src/pages/api/finder/post.ts
    - test/post.test.ts
  modified:
    - test/helpers/seed.ts

key-decisions:
  - "Request body is flat (own_cc, own_geoname_id, own_city, own_age, own_sign, own_listens, own_listens_other, own_joined_month, own_joined_year, own_artists, own_genre, own_song, and the twin_ twins; share_email, instagram, discord, other); error keys are the same names, plus own_city, own_joined, contact"
  - "Expired-post renewal is delete-and-insert in one db.batch; a lost race on UNIQUE (user_id, season) is caught and answered 409 already_posted"
  - "Order on create: burst, body, parse (400), Turnstile (403), daily cap (429), insert. Validation errors spend neither a Turnstile token nor the daily cap"
  - "A matched city stores the GeoNames name as city_text next to geoname_id, so a post reads without joining cities (which is seeded outside migrations); free text stores null id, lat and lon"
  - "Stale listens_other text under another listens choice is dropped, not rejected (the extra input is hidden by CSS only)"
  - "deletePost and updatePost take now and act only on a live row, so an expired row is 404 until renewal or the 30-day purge"

patterns-established:
  - "Owner view (OwnerPost) carries live, expired, publishesInMinutes and expiresOn so the editor never recomputes time"

requirements-completed: [FIND-01, DATA-01, ABUSE-01, BRAND-01]

coverage:
  - id: D1
    description: "A signed-in adult creates one post behind Turnstile; stored with season 2026, schema version 1, published 10 minutes later, expiring 60 days later, optional fields NULL"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/post.test.ts#tracer: create a post and read it back as the owner"
        status: pass
    human_judgment: false
  - id: D2
    description: "Field validation with named codes: countries, city id from another country, joined pair, listens other, ages, contacts, lengths; nothing written on rejection"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/post.test.ts#create: gates and validation (23 rejection rows, NULL storage, free-text city)"
        status: pass
    human_judgment: false
  - id: D3
    description: "One post per season: 409 while live, in-batch renewal after expiry, edit never moves published_at or expires_at, 404 on expired or missing, delete removes contacts and keeps connections"
    requirement: DATA-01
    verification:
      - kind: unit
        ref: "test/post.test.ts#renewal after expiry, #edit, #delete"
        status: pass
    human_judgment: false
  - id: D4
    description: "Write limits: POST_WRITE burst on all three methods and 3 creates per user per UTC day"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/post.test.ts#write limits"
        status: pass
    human_judgment: false
  - id: D5
    description: "No brand mark in any table, column, index or handle word; 12 STRICT tables; handles use getRandomValues"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "bash scripts/check-brand.sh (BRAND OK); grep -c STRICT migrations/0004_finder.sql = 12; grep -c Math.random src/config/handles.ts = 0"
        status: pass
    human_judgment: false
  - id: D6
    description: "FIND-04 (playlist link and emoji reactions) recorded as slice 1B, not built"
    requirement: FIND-04
    verification: []
    human_judgment: true
    rationale: "A deferral, not a deliverable: nothing in this plan builds it, so there is nothing to test"

duration: 10 min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 04: Finder schema 0004, data-access layer and post API Summary

**Migration 0004 (12 STRICT tables, `UNIQUE (user_id, season)`) with a validated one-post-per-season API: Turnstile-gated create with in-batch renewal after expiry, edit that never extends the expiry, delete that spares connections, and the POST_WRITE burst plus 3 creates per user per day.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-06T22:36:00Z
- **Completed:** 2026-12-06T22:46:00Z
- **Tasks:** 2 (1 tracer, 1 TDD)
- **Files:** 6 created, 1 modified

## Accomplishments

- `0004_finder.sql` creates every table the rest of the phase writes to. A fresh database applies 0001 to 0005 in name order (checked with `wrangler d1 migrations apply --local` into an empty persist dir), and the existing local database took 0004 after 0005 already applied. Nothing in 0004 depends on 0005 (no foreign key to `cities`; the city is copied into the post).
- `parsePostInput` trims, maps empty to NULL, normalises city, genre, song and each artist with `normalizeCity`, resolves a geoname id through `lookupCity` (must exist and match the side's country; lat and lon come from it), and answers `countryRequired`, `cityRequired`, `ageRange`, `joinedPair`, `listensOther`, `contactNone`, `tooLong` or `invalid` per field.
- `createPost` checks the season row first; live gives `already_posted`; expired is deleted in the same `db.batch` as the insert, which also gives a fresh id, handle and 60 days (R-10, R-11 hold). `updatePost` has no stamp or handle column in its SET list, so the "never extends" rule is structural.
- Tracer gate (auto mode): the verify chain `npm run check`, `vitest post.test.ts`, `BRAND OK` passed at the tracer commit and again with the full suite before expansion. Log: tracer verified end-to-end, expanding.

## Task Commits

1. **Task 1 (tracer): schema 0004 and create through the API** - `4b0e97c` (feat)
2. **Task 2 RED: failing tests for edit, delete and write limits** - `1a073b6` (test)
3. **Task 2 GREEN: edit, delete, renewal guard and limits** - `2f4c2ac` (feat)

**Plan metadata:** the docs commit that follows.

## TDD notes (Task 2)

- RED: 8 of 38 tests failed on the planned assertions (for example `expected 405 to be 200` for PUT and DELETE, and the 429 expectations). The failures are the target behaviours; the 30 passing rows are Task 1 behaviour (validation table, renewal, 409), which the Task 1 DAL already implemented as the plan assigns it. The renewal and "invalid input does not spend the daily cap" tests were green at RED for that reason, so they document behaviour rather than drive it.
- GREEN: 38/38, full suite 239/239.
- `workflow.tdd_mode` is not enabled in `.planning/config.json` and the plan type is `execute`, so the `tdd-red-evidence` classifier was not run; the RED evidence is the failing vitest output above (as in 02-05).

## Files Created/Modified

- `migrations/0004_finder.sql` - the 12 tables, checks and indexes
- `src/config/handles.ts` - 64 adjectives, 64 nouns, `makeHandle`
- `src/lib/post-input.ts` - body validation and the shared limits
- `src/lib/dal/posts.ts` - the only post SQL
- `src/pages/api/finder/post.ts` - `handlePost` and the three method exports
- `test/helpers/seed.ts` - post, block, ban and city fixtures
- `test/post.test.ts` - 38 tests

## Decisions Made

See `key-decisions`. The most consequential for later plans is the flat body and error-key naming, which the editor (02-07) must send and read.

## Deviations from Plan

**1. [Rule 1 - Bug] Comment tripped its own acceptance grep**
- **Found during:** Task 1 verification
- **Issue:** the plan requires `grep -c 'Math.random' src/config/handles.ts` to be 0, and my comment named it.
- **Fix:** reworded the comment. **Commit:** 4b0e97c.

**2. [Rule 2 - Missing critical] `now` added to `deletePost` and `parsePostInput`**
- **Found during:** Task 2
- **Issue:** the plan signatures are `deletePost(db, viewerId)` and `parsePostInput(body, db)`. A delete of an expired post must be 404 and the joined-year check needs the current year, and both must be testable with a fixed clock.
- **Fix:** `deletePost(db, viewerId, now)` and `parsePostInput(body, db, now = new Date())`. The default keeps the plan's two-argument call valid.
- **Commit:** 4b0e97c, 2f4c2ac.

**3. [Rule 2 - Missing critical] Order of checks on create**
- The plan lists Turnstile then parse. Validation runs first here so a typo does not burn a single-use Turnstile token or one of the 3 daily creates. Every refusal still happens before any write.

**Total deviations:** 3 (1 bug, 2 missing critical). **Impact:** none on scope; the plan's file list and contracts hold.

## Issues Encountered

None.

## Authentication Gates

None.

## Known Stubs

None. `post_contacts`, `connections`, `reports` and the other tables are empty by design until their plans write to them.

## Threat Flags

None beyond the plan's register. T-02-23 (IDOR) is covered by the test that sends another user's `id` and `user_id` in a PUT body; T-02-24 by bound parameters only; T-02-26 by Turnstile, burst, daily cap and the delay; T-02-27 by `readBody` plus the JSON-only check.

## Notes for the orchestrator

- Repowise MCP tools were not callable in this executor (no Repowise tool in the toolset), so `get_risk` on `test/helpers/seed.ts` and `get_change_risk` were skipped. The index is stale (370fccd). `seed.ts` is only edited by 02-01 and this plan; the change appends fixtures and one import.
- The plan names no Impeccable reviewer agent, and no client HTML, CSS or JS was written, so `modern-web-guidance` did not apply.
- FIND-04 (playlist link and emoji reactions) is slice 1B: recorded as deferred here and in the must-have truths, with no task and no code.
- `smoke.sh` was not run: the plan's verification is vitest, `npm run check` and the brand guard, and `npm run build` still succeeds with the new route (its extra `handlePost` export is accepted by Astro).
- `shortcut:` `handlePost` runs `parsePostInput` (up to two D1 city lookups) before Turnstile; the burst binding bounds that for a signed-in user. Move Turnstile first if post spam shows up.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 02-18 can add the shared live predicate over `posts` (the `posts_live` index is `(season, own_cc, published_at, expires_at)`); `getOwnPost` already reports `live` with the same rule (published, not expired, not hidden).
- 02-07 (editor) sends the flat body above and reads `errors` keyed by the same names. The Turnstile field is `cf-turnstile-response`, create only.
- 02-08 and later plans write to `connections`, `connection_contacts`, `blocks`, `reports`, `email_outbox` and the rest; the seed fixtures `blockPair` and `banUser` are ready.

## Self-Check: PASSED

All six created files and the modified seed exist; commits `4b0e97c`, `1a073b6` and `2f4c2ac` are ancestors of HEAD. Full suite 239/239, `npm run check` 0 errors, `BRAND OK`, 12 STRICT, 0 `Math.random`, fresh local migration apply 0001 to 0005 clean.
