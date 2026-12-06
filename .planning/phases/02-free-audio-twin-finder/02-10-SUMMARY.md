---
phase: 02-free-audio-twin-finder
plan: 10
subsystem: ui
tags: [astro, ssr, evidence-card, feed, filters, paging, quota, playwright, axe-core, a11y]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-07 getFinderState, getFeed, CardView; 02-08 pendingCount; 02-03 FinderLayout and the e2e runner; 02-09 editor and its redirects"
provides:
  - "/finder feed state: your-post tile, filters tile, ordered list of up to 20 evidence cards, Show the next 20 link, end line, empty, filtered-empty, quota and error tiles"
  - "EvidenceCard.astro (variant feed or inbox, footer slot for 02-13 and 02-12) rendering CardView only"
  - "Sprite.astro with s-agrees, s-differs, s-missing plus s-mutual, s-oneway, s-lock"
  - "FeedFilters.astro GET form"
  - "scripts/lib/e2e-seed.cjs seedPosts and execSql; t.persist on the runner"
  - "sign-in landing: /finder/post without a live post, else /finder"
affects: [02-11, 02-12, 02-13, 02-14, 02-22]

actuals:
  tokens: 40000
  tasks: 2
  commits: 2
plan_head_before: abf15bd3c86a695917eac0d8dc74de2cf225d9f2
plan_head_after: f31d63829f97cbf2793828de0643ecf58f2cb5b6

tech-stack:
  added: []
  patterns:
    - "Feed page decides state on the server (getFinderState) and passes only CardView to the template; no client fetch of feed data"
    - "Filters and paging are plain GET navigations; unknown values ignored, cursor only forwarded (HMAC verified in getFeed)"
    - "Rendered flows seed with real sign-in for viewers and plain SQL inserts for candidates, on the runner's throwaway D1 (t.persist)"

key-files:
  created:
    - src/pages/finder/index.astro
    - src/components/finder/EvidenceCard.astro
    - src/components/finder/FeedFilters.astro
    - src/components/Sprite.astro
    - scripts/lib/e2e-seed.cjs
    - scripts/e2e/feed.cjs
  modified:
    - src/pages/finder/sign-in.astro
    - scripts/finder-e2e.cjs

key-decisions:
  - "A country-only card (tier 2) shows no direction badge and no direction line: neither direction agrees on a city, so Mutual and One way would both overclaim. The location row says Country only"
  - "Pips carry their text label as sr-only (clue label plus status word): the visible label size is folded out of the four-size scale"
  - "Details chevron is drawn from two borders instead of a CSS mask so it survives forced colours without a data URI"
  - "Filter query is loc=any|city|country plus mutual=1; the h1 takes focus after paging through a small script (navigation type navigate and a cursor in the URL only)"
  - "Runner exposes t.persist (wrangler --persist-to args) so seed helpers write to the same local D1 the server reads"

patterns-established:
  - "seedPosts(t, specs) with short side names ({cc, city, genre, ...}); candidates never sign in (users inserted directly, 25 sign-ins avoided)"
  - "Quota fixtures: 300 filler posts and card_view rows by one SQL call (D1 enforces foreign keys, so rows must reference real posts); rate_counter set directly for the hourly cap"

requirements-completed: [FIND-02, FIND-03, ABUSE-01, QUAL-01]

coverage:
  - id: D1
    description: "A viewer with a post sees ranked evidence cards (mutual first), the badge, location row, pips, details; the feed state is server-rendered"
    requirement: FIND-03
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin,feed (FLOW OK feed, tracer step)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A seeded conflicting sentinel value is absent from the HTML and from every attribute for a viewer with a post"
    requirement: FIND-02
    verification:
      - kind: e2e
        ref: "scripts/e2e/feed.cjs noSentinel (desktop and phone)"
        status: pass
      - kind: unit
        ref: "test/feed.test.ts and test/disclose.test.ts (02-07 D-09 sentinel tests, still green)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Filters (GET, never auto-submit), 20 then 5 paging with no repeats, tampered cursor returns page 1, no totals, no sideways scroll at 320px"
    requirement: ABUSE-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/feed.cjs paging step"
        status: pass
    human_judgment: false
  - id: D4
    description: "Daily quota tile, filter caption at 10 or fewer, inline alert at the hourly cap"
    requirement: ABUSE-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/feed.cjs quota step"
        status: pass
    human_judgment: false
  - id: D5
    description: "axe reports no serious or critical violation on the feed (details open), end, filtered, filtered-empty, quota and cap states"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "t.axe feed desktop, phone, end, filtered, filtered-empty, quota, cap"
        status: pass
    human_judgment: false
  - id: D6
    description: "A signed-in viewer without a post lands on /finder/post; with one on /finder; a safe next wins"
    verification:
      - kind: e2e
        ref: "scripts/e2e/feed.cjs landing step"
        status: pass
    human_judgment: false
  - id: D7
    description: "Look of the card and feed (tint, pips, redaction bar, spacing), no shaming or urgency language in quota states"
    requirement: QUAL-01
    verification: []
    human_judgment: true
    rationale: "Visual quality and tone are the owner's impeccable shot review; screenshots at 1280, 390 and 320 were inspected by the executor only"

duration: 25min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 10: Signed-in feed Summary

**Server-rendered `/finder` feed of redacted evidence cards with GET filters, signed-cursor paging, quota and empty states, a shared status sprite and a seeded real-browser e2e flow, plus the post-less sign-in default.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-06
- **Tasks:** 2
- **Files:** 8 (979 insertions)

## Accomplishments
- `/finder` feed: h1 Matches, your-post tile, publication-delay note, filters tile, `<ol>` of up to 20 cards, `Show the next 20` (`rel="next"`, opaque cursor), end line, no totals anywhere.
- EvidenceCard renders `CardView` only; a differing row is one shared redaction bar, so a conflicting value cannot reach markup. The e2e seeds a sentinel genre that conflicts both ways and asserts it is absent from HTML and every attribute.
- Filters, quota (tile at the daily cap, caption at 10 or fewer, alert at 0), filtered-empty, empty and error tiles; unknown query values ignored; tampered cursor yields page 1.
- Sign-in lands on the editor without a live post (UI-SPEC section 2).

## Task Commits

1. **Task 1: Tracer, signed-in feed of redacted cards** - `6903122` (feat)
2. **Task 2: Filters, paging, quota, empty states, sign-in default** - `f31d638` (feat)

**Plan metadata:** committed with this SUMMARY (docs).

## Files Created/Modified
- `src/pages/finder/index.astro` - feed state; signed-out and gate states render only their h1 (02-22 owns them)
- `src/components/finder/EvidenceCard.astro` - the card, with a `footer` slot
- `src/components/finder/FeedFilters.astro` - GET filter form
- `src/components/Sprite.astro` - shared symbol sheet (home page not swapped onto it: 02-22)
- `src/pages/finder/sign-in.astro` - default landing for a signed-in visitor
- `scripts/lib/e2e-seed.cjs`, `scripts/e2e/feed.cjs`, `scripts/finder-e2e.cjs` (`t.persist`)

## Decisions Made
See key-decisions. The tier-2 badge choice is the one most worth the owner's eye.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Runner needed to expose the local D1 location**
- **Found during:** Task 1 (seedPosts)
- **Issue:** the runner starts the server on a temp `--persist-to` directory and gave flows no way to write to it.
- **Fix:** `startServer` returns `persist`; the flow object gets `t.persist` (empty with `--base`).
- **Files modified:** scripts/finder-e2e.cjs
- **Committed in:** 6903122

**2. [Rule 3 - Blocking] Quota fixture could not use fake card_view ids**
- **Found during:** Task 2
- **Issue:** D1 enforces foreign keys and `PRAGMA foreign_keys = OFF` is not honoured by `d1 execute`.
- **Fix:** the fixture inserts 300 real filler posts and users (SQL recursive CTE) in a country outside the viewer's pool.
- **Committed in:** f31d638

**3. [Plan wording] Candidates are inserted, not signed in**
- The plan says `seedPosts` signs in each spec email. Signing in 25 candidates is slow and pointless, so only `signIn: true` specs go through the real fixture; the rest are plain user inserts.

---

**Total deviations:** 2 auto-fixed (Rule 3), 1 plan-wording choice. **Impact:** none on scope.

## Issues Encountered
None blocking. The `?status=published` text named in the plan has no copy key and no link produces it, so only `postDeleted` and `deleted` are mapped.

## Known Stubs
None. The signed-out and gate states are intentionally h1-only until 02-22.

## Known limits
- A one-way card whose own location matches only the reverse direction can read `Country only` even when its country differs from the viewer's twin country (the CardView has no field for that). Rare; fix needs a DAL field.
- `<datalist>`, scroll and WebKit checks: Chromium only, as flagged in the plan.

## Impeccable review (for the orchestrator)
No Agent tool here. The plan's design steps were limited to `impeccable context` (run once) and modern-web-guidance (`card`, `accordion`, `color` forced-colours guides). `impeccable shape`, `critique`, `audit` and `polish` on the feed surface (Operate mode) and `impeccable shot` of `/finder` at 1440, 390 and 320 (feed with a mutual and a one-way card, filtered-empty, quota) are left for the orchestrator and the owner's review stop. Refero was not queried (no `references/` lock step reached).

## Threat Flags
None. `/finder` renders only CardView; filter and cursor input is validated or HMAC-checked; the page inherits private no-store from the middleware.

## Next Phase Readiness
02-13 can fill the card `footer` slot (Send request, Report, Block). 02-22 builds the preview and gate states on the same page file and swaps the home sprite onto `Sprite.astro`.

## Self-Check: PASSED
Files and commits verified (6903122, f31d638); `npm run check`, `astro build`, `finder-e2e` (signin, editor, feed), `check-glass-css.sh`, `check-brand.sh` and vitest (326) pass.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-06*
