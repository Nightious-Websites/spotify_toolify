---
phase: 02-free-audio-twin-finder
plan: 09
subsystem: ui
tags: [astro, post-editor, datalist-typeahead, native-dialog, turnstile, playwright, axe-core, a11y]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-03 FinderLayout, forms.ts helpers and the e2e runner; 02-04 POST/PUT/DELETE /api/finder/post and getOwnPost; 02-05 cities endpoint and GeoNames credit; 02-18 ban-aware viewer"
provides:
  - "/finder/post: create, edit and renewal editor (signed out redirects to sign-in with next)"
  - "CountrySelect, CityField, ClueFields, ContactFields, ErrorSummary components"
  - "src/scripts/finder/cities.ts: datalist typeahead (250 ms pause, abort in flight, exact-match geoname id, blur-only status)"
  - "src/scripts/finder/dialogs.ts (openDialog, bindDialogs) and ConfirmDialog.astro for delete post and every later confirm"
  - "forms.ts: postJson takes PUT and DELETE; mountTurnstile(slot) shared helper"
  - "scripts/e2e/editor.cjs flow"
affects: [02-10, 02-11, 02-12, 02-13, 02-14, 02-15, 02-21]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: c698a6fdf72b63aa85d271bcbe47dd3bd00d24c3
plan_head_after: 7db83aa4e24d03073ff057d7dca01efc3739f8c8

tech-stack:
  added: []
  patterns:
    - "Dialogs: one native <dialog closedby=closerequest> per type, filled from the trigger's data-* by textContent, close handler per dialog id reads and resets returnValue"
    - "Fieldset-level error slots: a fieldset with name=own_joined or name=contact lets the error summary link to a group"
    - "Control styles for the whole editor live in post.astro behind :global(); components are markup plus their own details and dialog styles"

key-files:
  created:
    - src/pages/finder/post.astro
    - src/components/finder/CountrySelect.astro
    - src/components/finder/CityField.astro
    - src/components/finder/ClueFields.astro
    - src/components/finder/ContactFields.astro
    - src/components/finder/ErrorSummary.astro
    - src/components/finder/ConfirmDialog.astro
    - src/scripts/finder/editor.ts
    - src/scripts/finder/cities.ts
    - src/scripts/finder/dialogs.ts
    - scripts/e2e/editor.cjs
  modified:
    - src/scripts/finder/forms.ts
    - src/config/site.ts

key-decisions:
  - "Edit mode is any unexpired post (hidden ones included); only none or expired renders the create form"
  - "The geoname id is sent as a number: 02-04's int() reads a digit string over four characters as invalid"
  - "The error summary sits inside the form so forms.ts errorSummary() finds it; clearErrors empties it with the other alerts"
  - "After delete the page goes to /finder?status=postDeleted (02-10 renders the status; /finder is still a 404 until then)"

requirements-completed: [FIND-01, QUAL-01]

coverage:
  - id: D1
    description: "A signed-in user publishes a post from the browser: countries, typeahead or free-text city, contact, Turnstile; success panel with focus on its heading; the page is then the edit form"
    requirement: FIND-01
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin,editor (FLOW OK editor)"
        status: pass
    human_judgment: false
  - id: D2
    description: "City typeahead: no request before a country, one request per pause, aborted request leaves no stale options, exact match sets the id, free text and failed suggestions announced on blur"
    requirement: FIND-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/editor.cjs typeahead step"
        status: pass
    human_judgment: false
  - id: D3
    description: "Failed submit shows the error summary with one link per invalid field and focus on it"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/editor.cjs summary step (five required fields)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Edit prefilled by the server with the expiry caption, optional clues with a live count, Save announces Changes saved with focus on Save, delete through a native dialog with initial focus on Keep my post, Esc returns focus to the trigger"
    requirement: FIND-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/editor.cjs edit step"
        status: pass
    human_judgment: false
  - id: D5
    description: "axe reports no serious or critical violation on the create and edit pages"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "t.axe editor create, editor edit"
        status: pass
    human_judgment: false
  - id: D6
    description: "Look of the editor (case panels, select chevron, summary tile, dialog), 320px, 400% zoom, forced colours, iOS WebKit datalist and dialog"
    requirement: QUAL-01
    verification: []
    human_judgment: true
    rationale: "Visual design and WebKit behaviour need the owner's impeccable shot review and a device; checked here only in Chromium at 390 and 1440 by screenshot"

duration: 8 min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 09: Post editor and shared dialogs Summary

**`/finder/post` creates, edits and renews a post with a datalist city typeahead (250 ms pause, aborted in-flight requests, exact-match geoname id, free text by default), an error summary, optional clues in a details element, Turnstile on create, and a shared native-dialog layer (`openDialog`, `bindDialogs`, `ConfirmDialog`) proven by the delete flow.**

## Performance

- **Duration:** about 8 min of execution (22:57 to 23:05 UTC)
- **Tasks:** 2 (1 tracer, 1 auto)
- **Files:** 11 created, 2 modified

## Accomplishments

- Tracer: sign in, submit empty (summary of five links, focus on its heading), pick Spain and Barcelona from the typeahead, a free-text twin city in Portugal, share email, Turnstile, publish, success panel focused, `/finder/post` is then the edit form. Tracer gate re-run end to end before expanding: passed.
- Typeahead behaviour is asserted in the browser: zero requests before a country, one request after a burst of typing, a slow stale answer dropped by the abort, match sets the id, editing clears it, free text and a failing endpoint give the two other blur messages.
- Edit mode renders the server's values, closes the clue details while empty and opens them when any value exists, keeps `{n} added` current, announces `Changes saved.` in the single status region with focus on Save.
- Delete: native dialog, initial focus on Keep my post, Esc closes and focus returns to the trigger, confirm sends DELETE and the page then shows the create form.
- Intro and create copy follow the deck; the GeoNames credit with its link sits under the first city field.

## Task Commits

1. **Task 1 (tracer) with the components, scripts and dialog layer** - `8a9465c` (feat)
2. **Task 2: edit, clues, delete dialog e2e** - `7db83aa` (test)

Task 2's source (ClueFields, ConfirmDialog, dialogs.ts) was committed with Task 1 because `post.astro` and `editor.ts` import them; the tracer could not build without them. Task 2's commit adds its flow.

## Decisions Made

See `key-decisions`. Also: validation runs on submit only (as the sign-in form), not on blur; the MWG on-blur announcement is left for 02-21 hardening with the draft.

## Deviations from Plan

**1. [Rule 2 - Missing critical] `errors.contactInvalid` copy key**
- **Found during:** Task 1
- **Issue:** the server answers `invalid` for a malformed Instagram or Discord handle and the deck has no message for it.
- **Fix:** one key in `copy.finder.errors` ("That doesn't look right. Check it and try again."); the client mirrors the handle formats. Not a static page, so no copy-freeze change.
- **Files:** src/config/site.ts

**2. [Rule 3 - Blocking] forms.ts needed PUT/DELETE and the Turnstile mount**
- `postJson` gained a `method` parameter and `mountTurnstile` was added; `signin.ts` is untouched (it keeps its own copy of the same logic; a later cleanup can switch it over).

**3. [Rule 1 - Bug] Two defects found by the first runs**
- The error summary was outside the form, so `errorSummary()` found no host; moved inside. The success panel ignored `hidden` because `.finder-case` sets `display`; added `.created[hidden]`.

**4. Note: Workers types shadow `HTMLSelectElement`** in `querySelector<T>`, so `cities.ts` reads the country through `form.elements.namedItem` typed as an input.

**Total deviations:** 3 auto-fixed plus one note. No architecture change.

## Issues Encountered

- `python3 -I scripts/copy-freeze.py --check` against the default baseline reports diffs on /terms and /privacy (dates and version from 02-06's legal text). Those are not caused by this plan (no static page was touched); 02-06 recorded that the 01.2 baseline is the comparison.

## Impeccable review (for the orchestrator; executors have no Agent tool)

- `impeccable shape` was not run before building (no agent tool); the surface follows UI-SPEC section 5 directly.
- Owed: `critique` and `audit` on `/finder/post` create, edit and the error state (Operate mode), `polish` and `harden`, and `impeccable shot` at 1440, 390 and 320 including the open delete dialog and the typeahead list. Informal Playwright screenshots at 390 and 1440 were viewed: two panels from 60rem, contact panel beneath, summary tile, chevrons, details open.
- Owner questions: the `Other, in your words` input and joined selects follow the spec literally; the dialog button row is reversed so the destructive button sits at the row's start while dismiss stays first in focus order.

## Not done here (by plan)

- Draft (R-09) and the small-screen, forced-colours and 400% zoom hardening are 02-21. The blur-time error announcement from the MWG timing rule is not implemented.
- iOS Safari 17 and 18 and in-app WebViews for `<datalist>`, `showModal()`, `:has()` and `@starting-style` are the owner's manual check.

## Known Stubs

None. `/finder` is still a 404 until 02-10, so "Back to matches", "See matches" and the post-delete redirect land on it; they are real links to the route 02-10 builds.

## Threat Flags

None beyond the plan register. T-02-46 holds: options and dialog fills use `value` and `textContent`; `grep -c innerHTML` is 0 in `editor.ts` and `cities.ts`; no inline style or script in the new markup.

## Notes

- Repowise MCP tools were not callable in this executor, so `get_risk` on `forms.ts` (imported only by `signin.ts` and the new editor) and `get_change_risk` were skipped; the signin flow re-ran green.
- `modern-web-guidance`: searched datalist typeahead, error summary, dialog showModal closedby, select styling appearance, @starting-style dialog transition; retrieved `dialog`, `animate-to-from-top-layer`, `branded-select-styling`, `forms`, `accessible-error-announcement`. Customizable select (`base-select`) is limited availability and Firefox lacks it, so the select keeps `appearance: none` with a masked chevron.
- Final run: `npm run check` 0 errors, vitest 260/260, `npx astro build`, `node scripts/finder-e2e.cjs --only signin,editor` FINDER E2E OK, `check-glass-css.sh` GLASS CSS OK, `check-brand.sh` BRAND OK. `smoke.sh` was not run (no static page or shared layout changed).

## Self-Check: PASSED

All eleven created files exist; commits `8a9465c` and `7db83aa` are on the branch.
