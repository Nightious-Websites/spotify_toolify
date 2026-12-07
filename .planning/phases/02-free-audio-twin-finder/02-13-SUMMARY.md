---
phase: 02-free-audio-twin-finder
plan: 13
subsystem: ui
tags: [astro, dialog, showModal, inbox, connections, report, block, axe, playwright]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-08 request, decide, getInbox, pendingCount, contactsFor; 02-20 report and block endpoints; 02-09 dialog and form helpers; 02-10 EvidenceCard and the feed; 02-22 preview and gate states in finder/index.astro"
provides:
  - "CardDialogs.astro: shared #dlg-request, #dlg-report, #dlg-block native dialogs, included once per page"
  - "connect.ts: request, report and block wiring from feed cards and inbox rows; busy label on the plain accept and decline forms"
  - "GET /finder/requests: Pending, Accepted and Declined tabs of inbox-variant evidence cards, contact block for accepted rows only"
  - "connectionStates and cardsByPostId; InboxItem.postId; the Requests badge counted once per request in FinderLayout"
  - "scripts/e2e/connect.cjs: two-user rendered flow (request, accept by keyboard, no-script accept, report, block from card and from inbox, overflow, badge)"
affects: [02-14, 02-15, 02-12]

actuals:
  tokens: 19300
  tasks: 3
  commits: 3
plan_head_before: 189faad70fa364ca8a592001b65ffdc9e7dcc340
plan_head_after: 11224e854dc3e2f8f6f82d2f8e062ac487ef31b2

tech-stack:
  added: []
  patterns:
    - "Dialog titles and handles ride on the trigger's data-title and data-handle (server-built from copy), filled by bindDialogs through textContent; busy labels and done messages ride on data-busy and data-done"
    - "A dialog that submits is a form[data-finder-form] with method=dialog: the dismiss button closes natively, the real submit is preventDefault-ed and posts JSON"
    - "Inbox decide is a plain POST form (303 back); ?status= also picks the tab that shows the result"

key-files:
  created:
    - src/components/finder/CardDialogs.astro
    - src/components/finder/InboxRow.astro
    - src/components/finder/InboxContext.astro
    - src/scripts/finder/connect.ts
    - src/pages/finder/requests.astro
    - scripts/e2e/connect.cjs
  modified:
    - src/components/finder/EvidenceCard.astro
    - src/pages/finder/index.astro
    - src/layouts/FinderLayout.astro
    - src/lib/dal/connections.ts
    - src/lib/dal/feed.ts
    - src/scripts/finder/forms.ts
    - src/config/site.ts
    - scripts/lib/e2e-seed.cjs
    - test/connections.test.ts

key-decisions:
  - "Inbox cards come from a new cardsByPostId (same scoring and redaction as the feed, no daily card quota), so the inbox-variant EvidenceCard shows real evidence; declined, gone and no-own-post rows fall back to a plain tile with the same context"
  - "After a plain-form accept or decline the inbox opens on the tab that matches ?status= (Accepted or Declined) when no ?state= is given, so the 303 lands where the result is"
  - "Report and Block stay on every inbox row except declined ones, including a pending row whose post is gone; accept and decline are what 'no actions' removes"
  - "Block treats 200 and 404 as done (a repeat by connection id answers 404 after the first block removed the pair)"

patterns-established:
  - "Pending badge is counted in FinderLayout for every page that shows the nav; pages no longer pass it"
  - "Rendered flows seed countries no other flow uses (here IE, NL, LU, MT) so feed.cjs ranking in the same database is untouched"

requirements-completed: [FIND-05, FIND-06, SAFE-01, QUAL-01]

coverage:
  - id: D1
    description: "From a feed card a user opens the request dialog by keyboard (focus in the note, handle in the h2, only their own chosen contacts listed), sends with a note, and sees Request sent on the card, the announcement and focus on the status region"
    requirement: FIND-05
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only connect (tracer, axe with the dialog open, normal and forced colours)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Requests inbox: tabs with aria-current, incoming pending rows with Accept request and Decline request as plain POST forms (working without script), accepted rows with Their details (email as mailto), nothing of the sender's contacts before accept, No longer available rows"
    requirement: FIND-05
    verification:
      - kind: e2e
        ref: "connect.cjs inbox and noScript steps (accept by keyboard, no-script accept, both sides' details, empty states)"
        status: pass
      - kind: unit
        ref: "test/connections.test.ts (inbox shape, connectionStates, cardsByPostId)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Cards reflect an existing connection in either direction: Request sent, Connected, Request declined, They sent you a request with Review request"
    requirement: FIND-05
    verification:
      - kind: unit
        ref: "test/connections.test.ts connectionStates"
        status: pass
      - kind: e2e
        ref: "connect.cjs (Request sent after reload, Connected on the feed card)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The pending incoming count is a badge on Requests for every signed-in finder page, two digits included"
    requirement: FIND-06
    verification:
      - kind: e2e
        ref: "connect.cjs badge steps (1 on /finder, /finder/settings, no-script inbox; 10 at 320px)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Report needs one of five reasons, keeps the card with an inline note; Block has Keep them unblocked as initial focus and says there is no unblock; success removes the card or row, announces and focuses the status region; details are gone from the DOM and after a reload"
    requirement: SAFE-01
    verification:
      - kind: e2e
        ref: "connect.cjs report, blockFeed, blockInbox"
        status: pass
    human_judgment: false
  - id: D6
    description: "Dialogs scroll inside themselves at 320x568 and 320x300 and the page behind holds when the dialog overflows; four chips with a two-digit badge wrap to two 48px rows at 320px; axe clean with each dialog open and in forced colours"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "connect.cjs overflow, badge, axe steps"
        status: pass
    human_judgment: false
  - id: D7
    description: "Visual quality of the dialogs and the inbox against the Operate design (Impeccable shape, critique, audit and the shot review)"
    verification: []
    human_judgment: true
    rationale: "Executors have no Agent tool; the Impeccable reviewers and the end-of-phase impeccable shot review are the orchestrator's and the owner's. Screenshots were looked at once here (E2E_SHOTS=<dir>) and read cleanly."

duration: 17min
completed: 2026-12-07
status: complete
---

# Phase 02 Plan 13: Card actions, requests inbox, pending badge Summary

**Request, report and block dialogs from feed cards and inbox rows, a /finder/requests inbox with the accepted-only contact block, a pending badge on every finder page, and a two-user rendered flow that proves them with axe**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-07T00:41:03Z
- **Completed:** 2026-12-07T00:58:15Z
- **Tasks:** 3
- **Files modified:** 15 (6 created)

## Accomplishments
- Feed cards now carry Send request, Report and Block (or the state of an existing request). One shared native dialog per action opens with `showModal()`, is filled by `textContent` from the trigger, posts JSON to the 02-08 and 02-20 endpoints and reports back in the page's single status region.
- `/finder/requests` lists Pending, Accepted and Declined rows as inbox-variant evidence cards with the request context. Accept and Decline are plain POST forms that work without script and land back on the inbox; contacts appear only on accepted rows, the email as a `mailto:` link, with the lead-not-proof caption.
- The Requests badge is counted once per request in `FinderLayout` for every signed-in finder page (it was feed-only), and wraps cleanly with two digits at 320px.
- `scripts/e2e/connect.cjs` covers both users end to end, including a JavaScript-disabled accept, and checks that nothing of a sender's contacts is in the page before accept or after a block.

## Task Commits

1. **Task 1: Tracer, send a connection request from a feed card** - `bd81261` (feat)
2. **Task 2: Requests inbox, card connection states and the pending badge** - `81bd0f0` (feat)
3. **Task 3: Report and block dialogs from cards and inbox rows** - `11224e8` (feat)

The report and block dialog markup and client wiring shipped in the Task 1 commit (the three dialogs share one component and one script); Task 3's commit is their rendered proof and the two connect.ts wording fix.

**Plan metadata:** the docs commit that carries this summary.

## Files Created/Modified
- `src/components/finder/CardDialogs.astro` - request, report and block dialogs, one dense dialog surface
- `src/scripts/finder/connect.ts` - dialog submits, card and row updates, busy label on decide forms
- `src/pages/finder/requests.astro` - the inbox page
- `src/components/finder/InboxRow.astro`, `InboxContext.astro` - one row and its request context (note, actions, contact block)
- `src/components/finder/EvidenceCard.astro` - feed footer and state line
- `src/pages/finder/index.astro`, `src/layouts/FinderLayout.astro` - dialogs on the feed, badge in the layout
- `src/lib/dal/connections.ts`, `src/lib/dal/feed.ts` - `connectionStates`, `InboxItem.postId`, `cardsByPostId`
- `scripts/e2e/connect.cjs`, `scripts/lib/e2e-seed.cjs`, `test/connections.test.ts` - the flow, contact options in the seeder, unit tests

## Decisions Made
See `key-decisions`. In short: inbox cards are real evidence cards (a new `cardsByPostId`), the redirect after a plain-form accept opens the matching tab, Report and Block stay on gone rows, and a 404 after a block counts as done.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Inbox needed card data the 02-08 view model did not carry**
- **Found during:** Task 2
- **Issue:** The UI-SPEC row is an inbox-variant evidence card, but `getInbox` returned only a handle, so there was no way to draw the evidence.
- **Fix:** `InboxItem` gained `postId` (null once the post is gone) and `feed.ts` gained `cardsByPostId` (same scoring, redaction and live rules as the feed, not counted against the daily card quota, no cards when the viewer has no live post). Declined, gone and no-own-post rows use a plain tile.
- **Files modified:** `src/lib/dal/connections.ts`, `src/lib/dal/feed.ts`, `test/connections.test.ts`
- **Committed in:** `bd81261`, `81bd0f0`

**2. [Rule 1 - Bug] The 303 from a plain-form accept would have landed on an empty Pending tab**
- **Found during:** Task 2
- **Issue:** 02-08 redirects to `/finder/requests?status=accepted`, while the tab comes from `?state=` and defaults to Pending, so the accepted row was invisible after accepting.
- **Fix:** with no `?state=`, `?status=accepted|declined` selects that tab. Added `inbox.doneAccepted` and `inbox.doneDeclined` copy for the status line.
- **Files modified:** `src/pages/finder/requests.astro`, `src/config/site.ts`
- **Committed in:** `81bd0f0`, `bd81261`

### Plan departures (not bugs)

- **Components instead of one page.** The inbox row and its context live in `InboxRow.astro` and `InboxContext.astro` because the same context renders in a card footer and in a plain tile. The acceptance greps `action="/api/finder/decide"` and `mailto:` against `requests.astro` therefore match those components (`InboxContext.astro` lines 52 and 62), not the page file. Behaviour is proven by the e2e flow.
- **No script-off fallback for request, report and block.** The endpoints are JSON only (02-20, 02-08), and the plan asks only for the `card.noscript` line, which every feed card carries. Accept and decline do work without script. UI-SPEC section 8's plain-form fallback for report and block is not built.
- **No in-place row update after accept or decline.** Accept and decline are full-page posts; the status region takes focus after the redirect (script on `/finder/requests?status=`). The UI-SPEC's "focus the row's state line" is not built.
- **Dialog scroll chaining when a dialog fits the viewport** (the 02-21 open item) is not fixed. The new dialogs have `overscroll-behavior: contain`, `overflow-y: auto` and a viewport-capped height, and the e2e asserts the page behind holds whenever a dialog overflows (all but the block dialog at 320x568). Fixing the fitting case is still 02-15's, in `ConfirmDialog.astro` and `CardDialogs.astro` together.
- **Dialog and `.linkbtn` styles are duplicated** in `CardDialogs.astro` (from `ConfirmDialog.astro`) and in the three components that draw a text-link button. `finder.css` is reserved for 02-03 and 02-15, so 02-15 can fold both into it.

**Total deviations:** 2 auto-fixed (1 missing critical, 1 bug), 5 plan departures noted above.
**Impact on plan:** no scope creep; the departures are narrower than the plan, not wider.

## Issues Encountered
- `feed.cjs` failed once because connect.cjs's first seed shared Barcelona and Lisbon pools and handle names with it (the runner shares one database). The connect flow now seeds countries no other flow uses (IE, NL, LU, MT) with its own handles.
- Playwright `innerText` returns the CSS-uppercased label text; the flow reads `textContent` for case-sensitive copy checks.
- Repowise MCP tools were not callable in this session, so `get_risk` and `get_change_risk` were not run; callers were found with Grep (`getInbox`, `pendingCount` and `FinderLayout`'s `pending` prop have no other consumers).

## Known Stubs
None.

## Threat Flags

None beyond the plan's register. `GET /finder/requests` is the route the plan names; it reads the inbox through `getInbox`, which already gates contacts on accepted state (T-02-64), renders notes and handles through Astro escaping (T-02-63) and builds each mailto href from a URL-encoded stored address (T-02-65). Decide forms rely on Astro's origin check for form posts (T-02-66).

## Reviews for the orchestrator
The plan calls for Impeccable `shape` on the inbox (Operate), then `critique` and `audit` after building and the `impeccable shot` review at the UI phase end. None were run here (no Agent tool). Evidence for them: `E2E_SHOTS=<dir> node scripts/finder-e2e.cjs --only connect` writes the request, report and block dialogs and the pending and accepted inbox to PNGs. Items worth a reviewer's eye: the mid-card placement of the request context in the inbox footer, and the status region sitting above the h1 on the inbox.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- The 02-15 fix batch can fold the dialog styles and `.linkbtn` into `finder.css` and fix scroll chaining for fitting dialogs.
- Known label limit (02-10) unchanged: a reverse-only one-way card can read "Country only" even when the countries differ; the inbox shows the same card.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-07*

## Self-Check: PASSED
