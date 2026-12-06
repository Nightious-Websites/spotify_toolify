---
phase: 02-free-audio-twin-finder
plan: 07
subsystem: api
tags: [d1, scoring, redaction, hmac, quotas, vitest, workers]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-04 posts schema, getOwnPost, card_view and reports tables; 02-18 liveWhere and livePreviewWhere; 02-05 hit, count, windowStart; 02-16 finder constants"
provides:
  - "src/lib/score.ts: pure directional scoring, haversine, city agreement, tiers and total order (no imports, Node type-stripping safe)"
  - "src/lib/disclose.ts: toCard, the only place a candidate becomes a card; values only for agreeing clues"
  - "src/lib/cursor.ts: HMAC-SHA256 signed opaque cursor; any failure decodes to null"
  - "src/lib/quota.ts: admitFilter, admitCards, flagRepeatOffender"
  - "src/lib/dal/feed.ts: getFinderState, getFeed (filters, paging, quotas wired)"
  - "src/lib/dal/preview.ts: getPreview (handle and posted hour only)"
affects: [02-10, 02-12, 02-14, 02-19, 02-22]

actuals:
  tokens: 11400
  tasks: 2
  commits: 3
plan_head_before: e66dbdfe4dd4b70d0a7cb1769b28c550b358e829
plan_head_after: d11a9989bdd162988cbc6978869cfdcf4dc1c5ac

tech-stack:
  added: []
  patterns:
    - "SQL narrows the pool (liveWhere plus country OR) and caps it at POOL_CAP; scoring, ranking, redaction and paging are pure TypeScript"
    - "A cursor is a signed position in a total order, keyed per viewer (CURSOR_HMAC_KEY + ':' + viewerId); no response carries a total"
    - "Counters keyed by the internal viewer id (filter:, quotaday:); card views exact via one guarded INSERT OR IGNORE per id in one batch"

key-files:
  created:
    - src/lib/score.ts
    - src/lib/disclose.ts
    - src/lib/cursor.ts
    - src/lib/quota.ts
    - src/lib/dal/feed.ts
    - src/lib/dal/preview.ts
    - test/disclose.test.ts
    - test/cursor.test.ts
    - test/quota.test.ts
    - test/feed.test.ts
  modified:
    - test/helpers/seed.ts

key-decisions:
  - "Scoring weights (fixed here, Claude's discretion per CONTEXT): score = (agrees minus differs) forward plus (agrees minus differs) reverse, missing counts 0"
  - "A city agrees only inside one country: scoreCandidate requires equal cc before cityAgrees, so equal free text in two countries never agrees"
  - "getFeed keys argument is { cursor: CURSOR_HMAC_KEY }; the cursor signature also covers the viewer id"
  - "A filter request counts against the hourly cap unless it carries a VALID cursor, so a junk cursor cannot dodge the cap"
  - "Artists agree-value shows only the names both sides share, not the candidate's whole artist list (the others are non-matching values)"
  - "Card quota: a page with some admitted ids returns just those with quota ok; only a non-empty page with none admitted is the quota state (and flags the day)"
  - "getFinderState: a moderator-hidden post returns gate (not feed); a not-yet-published post still returns feed"

patterns-established:
  - "toCard builds rows only for twin clues the viewer gave (UI-SPEC M), status per forward direction, value key absent unless agrees"
  - "D1 allows 100 bound parameters per statement: no IN lists over page ids"

requirements-completed: [FIND-02, FIND-03, ABUSE-01, DATA-01]

coverage:
  - id: D1
    description: "A conflicting clue value is absent from the whole feed page (JSON), and its row is differs with no value key"
    requirement: FIND-03
    verification:
      - kind: unit
        ref: "test/feed.test.ts#a conflicting value never leaves: the sentinel is absent and the row is differs with no value key"
        status: pass
      - kind: unit
        ref: "test/disclose.test.ts#a differing clue has a status and no value key anywhere in the card"
        status: pass
    human_judgment: false
  - id: D2
    description: "Feed ranking is tier, score, newest, id from a pool excluding other seasons, blocked, expired and other countries; cards show city and country and carry no totals"
    requirement: FIND-03
    verification:
      - kind: unit
        ref: "test/feed.test.ts#ranks mutual, one-way and country-only and drops other season, blocked and expired posts"
        status: pass
      - kind: unit
        ref: "test/feed.test.ts#the page carries no total or count of candidates"
        status: pass
    human_judgment: false
  - id: D3
    description: "Paging is signed: 20-card pages without duplicates, tampered, malformed or foreign cursors return page 1"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/cursor.test.ts and test/feed.test.ts#paging"
        status: pass
    human_judgment: false
  - id: D4
    description: "Filter cap of 60 per hour and 300 distinct cards per day are exact; three quota days within seven file one open scraping report"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/quota.test.ts and test/feed.test.ts#filters, card quota"
        status: pass
    human_judgment: false
  - id: D5
    description: "Preview returns at most 3 cards with only handle and postedHoursAgo, none when nothing is live"
    requirement: FIND-02
    verification:
      - kind: unit
        ref: "test/feed.test.ts#getPreview"
        status: pass
    human_judgment: false
  - id: D6
    description: "Copy never claims identity or reciprocity beyond the evidence (this plan emits data only; wording is 02-10)"
    requirement: FIND-02
    verification: []
    human_judgment: true
    rationale: "Prohibition is judgment-verified and the rendered copy lives in 02-10 and 02-14"

duration: 25min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 07: Discovery core Summary

**Directional city-and-clue scoring with mutual, one-way and country tiers, server-side redaction that never emits a conflicting value, an HMAC-signed cursor, exact 300-card and 60-filter quotas, a three-day scraping flag and a handle-only preview, all on D1 and pure TypeScript**

## Performance

- **Duration:** about 25 min
- **Started:** 2026-12-06T22:50:00Z (approximate; start time was not captured)
- **Completed:** 2026-12-06T23:15:00Z
- **Tasks:** 2 (tracer plus one TDD task)
- **Files modified:** 11 (6 source, 5 test including the shared seed helper)

## Accomplishments

- Tracer: one viewer's page from the SQL pool through scoring to redacted cards, with a sentinel (`ZQSENTINEL7781`) test proving a differing genre, song and twin genre never appear in the page JSON.
- `getFeed` applies a verified cursor, filters (`tier`, `mutualOnly`), the filter cap and the card quota; the page object is `{ cards, nextCursor, quota, filtersRemaining? }` and never a total.
- `flagRepeatOffender` files exactly one open `scraping` report (no reporter) on the third distinct quota day within seven, and re-files only after the earlier one is resolved.
- `getPreview` selects only `handle, published_at` and picks up to 3 of the 200 newest live posts with `crypto.getRandomValues`.
- Full suite 298 tests pass, `npm run check` 0 errors, `check-brand.sh` OK, `score.ts` runs under `node --experimental-strip-types`.

## Task Commits

1. **Task 1: Tracer feed page** - `a26cd40` (feat)
2. **Task 2 RED: failing tests for cursor, quotas, flag, filters, paging, preview** - `7241e95` (test)
3. **Task 2 GREEN: cursor, quota, filters, preview wired into getFeed** - `d11a998` (feat)

**Plan metadata:** committed after this file (docs: complete plan)

## Files Created/Modified

- `src/lib/score.ts` - haversine (R 6371.0088), `cityAgrees`, `compareClues`, `scoreCandidate`, `compareRanked`; no imports
- `src/lib/disclose.ts` - `toCard`, `CardView`, `Candidate`; value only for agrees, reverse is counts only
- `src/lib/cursor.ts` - `encodeCursor`, `decodeCursor` (`crypto.subtle`, `verify` for the constant-time compare)
- `src/lib/quota.ts` - `admitFilter`, `admitCards`, `flagRepeatOffender`
- `src/lib/dal/feed.ts` - `getFinderState`, `getFeed`
- `src/lib/dal/preview.ts` - `getPreview`
- `test/disclose.test.ts`, `test/cursor.test.ts`, `test/quota.test.ts`, `test/feed.test.ts` - 38 tests
- `test/helpers/seed.ts` - added `bulkPosts` (recursive-CTE bulk users and posts) and `clearBulk`

## Decisions Made

See `key-decisions` above. Contract points 02-10 must follow:

- `getFeed(db, viewerId, opts, now, { cursor: env.CURSOR_HMAC_KEY })`.
- `CardView.reverse` is `{ agrees, comparable, differs, missing }` (comparable is agrees plus differs), counted over the candidate's twin clues that they gave; the plan named only agrees and comparable but the UI line "2 agree, 1 differs, 1 not shared" needs all three counts.
- `CardView.location.agrees` is the forward direction (their own city near the viewer's twin city); for a one-way card it tells the template which direction line to show (agrees: "They are close to where your twin was", otherwise "You are close to where their twin was").
- `CardView.rows` has one row per twin clue the viewer gave (UI-SPEC "M"), so `comparableCount` equals `rows.length`.
- `postedHoursAgo` is floored and can be 0 (the template phrases "less than an hour"); `expiresInDays` is rounded up.
- When `quota` is `cards`, `cards` is empty; `filters` likewise, with `filtersRemaining: 0`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] D1 caps a statement at 100 bound parameters**
- **Found during:** Task 2 GREEN (quota test with 300 ids)
- **Issue:** the first `admitCards` read-back used an `IN (?3...)` list over the page ids; a 300-id call fails with `variable number must be between ?1 and ?100`.
- **Fix:** read the viewer's day rows (at most 300) with two parameters and intersect in TypeScript. Production pages are 20 ids, so this only matters for correctness at the cap.
- **Files modified:** src/lib/quota.ts
- **Committed in:** d11a998

**2. [Rule 2 - Missing critical] A junk cursor could dodge the filter cap**
- **Found during:** Task 2 design
- **Issue:** the plan counts "filter params without a cursor"; a request with a garbage `cursor` would skip the count and page 1 would still be served filtered.
- **Fix:** the cap is skipped only when the cursor decodes (valid continuation). Test `a junk cursor does not dodge the filter quota`.
- **Files modified:** src/lib/dal/feed.ts, test/feed.test.ts
- **Committed in:** d11a998

**3. [Rule 2 - Missing critical] City agreement across countries**
- **Found during:** Task 1
- **Issue:** `cityAgrees` (per plan) takes no country, so equal normalised free text in two countries (for example "springfield") would agree.
- **Fix:** `scoreCandidate` requires equal `cc` on the compared sides before calling `cityAgrees`; `cityAgrees` itself stays as specified for 02-19's boundary tests. Side effect: two GeoNames cities within 60 km across a border do not agree.
- **Files modified:** src/lib/score.ts
- **Committed in:** a26cd40

**4. [Rule 2 - Missing critical] Artists agree-value would leak non-matching names**
- **Found during:** Task 1
- **Issue:** showing the candidate's whole `artists_display` for an agreeing artists row would reveal their other (non-matching) artists, which D-09 treats as conflicting values.
- **Fix:** `toCard` shows only the names both sides share (positional match of `artists` to the comma-split display).
- **Files modified:** src/lib/disclose.ts
- **Committed in:** a26cd40

**5. [Rule 2 - Missing critical] Moderator-hidden own post must not unlock the feed**
- **Found during:** Task 1
- **Issue:** `getFinderState` as written (`getOwnPost`: no post, expired, else feed) would send a hidden-post viewer to the feed, though prohibition one forbids data to a viewer without a live post.
- **Fix:** returns `feed` only when the post is live or still inside the publication delay, else `gate`. `getFeed` also refuses an expired or missing post. A hidden post has no `hidden` flag on `OwnerPost`, so it is detected as "not live, not pending, not expired".
- **Files modified:** src/lib/dal/feed.ts
- **Committed in:** a26cd40

---

**Total deviations:** 5 auto-fixed (1 bug, 4 missing critical)
**Impact on plan:** All needed for correctness or the D-09 and prohibition rules. No scope creep, no new packages.

## TDD Gate Compliance

Task 2 is `tdd="true"` on an `auto` task, not a `type: tdd` plan, and `workflow.tdd_mode` is off. Sequence is `test(02-07)` `7241e95` before `feat(02-07)` `d11a998`. The RED evidence is weaker than the canonical format: the three new test files failed at load (`Cannot find module` for `cursor`, `quota`, `dal/preview`) rather than on a planned assertion, so no `tdd-red-evidence` record was classified. GREEN passed all 38 tests first run except one parameter-limit bug (deviation 1).

## Issues Encountered

None beyond the deviations. `npm run check` reports 2 pre-existing hints (not from these files).

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or file access: only DAL and pure modules. T-02-33 to T-02-36 are mitigated as planned (sentinel test, two-key preview test, quotas and no totals, HMAC cursor).

## Notes for the orchestrator

- Impeccable reviewer agents: none requested by this plan (backend only).
- Repowise MCP tools were not callable in this executor, so `get_risk` and `get_change_risk` were not run; all files are new apart from `test/helpers/seed.ts` (additive).
- Checkpoint-free; the tracer gate was satisfied by re-running the tracer verify (feed and disclose tests plus `npm run check`) before expansion.
- 02-19 inherits `scoreCandidate(viewer, cand, radiusKm = 60)` with the cc-gated city agreement above and `compareRanked` over `{ tier, score, publishedAt, id }`.

## Next Phase Readiness

- 02-10 can render `/finder` from `getFinderState`, `getFeed`, `getPreview` with the contract above.
- 02-19 (scoring edges and benchmark) and 02-14 (rendered sentinel probe) can proceed.

## Self-Check: PASSED

All six source files, four test files and the helper exist; commits a26cd40, 7241e95 and d11a998 are ancestors of HEAD; full suite, `npm run check`, `check-brand.sh` and the type-stripping import pass.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-06*
