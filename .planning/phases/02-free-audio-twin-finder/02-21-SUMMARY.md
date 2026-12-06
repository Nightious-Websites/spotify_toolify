---
phase: 02-free-audio-twin-finder
plan: 21
subsystem: ui
tags: [astro, localStorage, draft, forced-colors, axe-core, playwright, a11y]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-09 editor (editor.ts, post.astro, ConfirmDialog, editor.cjs flow); 02-03 e2e runner; 02-17 draft copy keys"
provides:
  - "Create-form draft in localStorage toolify:finder:draft:v1: location and clue fields only, restored with a notice and Clear draft"
  - "e2e steps for draft, malformed draft, overflow at 320x568 and 400% zoom, long city text, dialog scroll, axe in forced colours"
  - "Runner: t.axe(page, label, { forcedColors })"
affects: [02-14, 02-15]

actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: 5bf9ad3f9953283b7667ddde5458b225033dfd95
plan_head_after: c57f1fddb712c885a0f4aefab0647607330710c2

tech-stack:
  added: []
  patterns:
    - "Draft saved on form change through an explicit field allowlist (side fields plus geoname ids); contacts, email and the Turnstile token are structurally excluded"
    - "Restore sets values without events and does by hand what cities.ts and the clue caption do on change"

key-files:
  created: []
  modified:
    - src/scripts/finder/editor.ts
    - src/pages/finder/post.astro
    - scripts/e2e/editor.cjs
    - scripts/finder-e2e.cjs

key-decisions:
  - "Restore is event-free (no dispatched change) so it cannot depend on module load order with cities.ts or re-save a half-restored draft"
  - "Clear draft empties the allowlisted fields as well as the key, then focuses the first field"
  - "Forced-colours axe pass disables color-contrast only: axe 4.14 reads author colours against the forced Canvas (false 1.15:1 on every text node); the normal pass still checks contrast"

requirements-completed: [FIND-01, QUAL-01]

coverage:
  - id: D1
    description: "A reload restores location and clue fields with a notice and Clear draft, never contacts; publish clears the key; a malformed value is removed silently"
    requirement: FIND-01
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin,editor (FLOW OK editor, draft steps)"
        status: pass
    human_judgment: false
  - id: D2
    description: "/finder/post never scrolls sideways at 320x568 and 400% zoom (create, error summary, 80-character city and clue, edit); the delete dialog fits, scrolls inside itself at 400% zoom and the page behind holds"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/editor.cjs harden and dialogOverflow steps"
        status: pass
    human_judgment: false
  - id: D3
    description: "axe reports no serious or critical issue on create, create with errors and edit with forced colours and reduced motion on"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "t.axe editor create/edit, forced colours"
        status: pass
    human_judgment: false
  - id: D4
    description: "Look of the restored notice, Clear draft and the caption at 320, 390, 1440 and in forced colours; iOS WebKit behaviour; dialog with the on-screen keyboard open"
    requirement: QUAL-01
    verification: []
    human_judgment: true
    rationale: "Viewed as Chromium screenshots only; needs the owner's impeccable shot review and a real device for the keyboard"

duration: 25 min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 21: Editor draft and small-screen hardening Summary

**The create form keeps a draft of its location and clue fields in localStorage (never contacts), restores it with a notice and Clear draft, and the editor is proven free of sideways scroll at 320px and 400% zoom and axe-clean in forced colours.**

## Accomplishments

- Draft (R-09): every `change` on the create form saves the allowlisted fields (`own_*` / `twin_*` side fields plus geoname ids) to `toolify:finder:draft:v1`. Load restores them, opens the clue details when a clue is present, refreshes the `{n} added` caption and the city helper, and shows the notice with `Clear draft`. Publish, delete and Clear draft drop the key; a non-JSON, array or string value is removed silently and the form loads empty. Edit mode never touches it. The static caption sits under the actions.
- e2e: fill country, city, genre and Instagram, blur, require the stored object has no contact key and not the handle, reload (with `goto`, so browser form restoration cannot fake it) and require restored fields, empty contacts, the notice, then Clear draft and three malformed values; before publish the key holds location only, after publish it is null.
- QUAL-01 steps: 320x568 and 320x256 (a 1280x1024 window at 400% zoom) with no horizontal scroll on create, with an 80-character city and clue, with the error summary, and on edit; the 80-character city does not widen its panel; the delete dialog fits both viewports, at 400% scrolls inside itself (overflow auto) and a wheel over it leaves the page where it was.
- axe with forced colours and reduced motion on create, create with errors and edit: no serious or critical issue.
- No page CSS change was needed: the existing scoped styles already held at 320 and 400%.

## Task Commits

1. **Task 1 (tracer): draft** - `0ddfcfd` (feat); tracer gate re-run end to end before expanding: passed
2. **Task 2: small screens and forced colours** - `c57f1fd` (test)

## Decisions Made

See `key-decisions`. The 80-character city is an input, so it scrolls inside the field rather than wrapping; the check is that it never widens the panel or the page.

## Deviations from Plan

**1. [Rule 3 - Blocking] Runner change in `scripts/finder-e2e.cjs`**
- **Found during:** Task 2
- **Issue:** `t.axe` always ran in a context without forced colours, so the plan's forced-colours axe run was not possible, and with it on axe flagged every text node (41) for colour contrast.
- **Fix:** `t.axe(page, label, { forcedColors })` passes the emulation to its snapshot context; with forced colours the `color-contrast` rule is off (reason in a code comment), every other rule runs.
- **Files modified:** scripts/finder-e2e.cjs (not in the plan's files list)
- **Committed in:** c57f1fd

**Total deviations:** 1 auto-fixed (blocking). **Impact:** test harness only.

## Issues Encountered

- A first draft e2e run clicked the clue summary right after typing the city; the city's blur status line shifted the layout between mousedown and mouseup. The step now blurs first.
- Shared-surface finding for 02-15 (not fixed here, per plan): a modal dialog that fits the viewport (the delete dialog at 320x568) is not a scrollable box, so a wheel or touch scroll over it chains to the page behind, despite `overscroll-behavior: contain`. It holds only when the dialog overflows (400% zoom). The e2e asserts the page-behind check only in the overflowing case. A fix lives in `ConfirmDialog.astro` or `finder.css` (for example making the dialog always a scroll container with something to scroll, or a touch/wheel guard in `dialogs.ts`).

## Impeccable review (for the orchestrator; executors have no Agent tool)

- Owed: `critique` and `audit` on `/finder/post` create with a restored draft (notice, Clear draft, caption) and `polish`/`harden`; `impeccable shot` at 1440, 390 and 320 plus the open delete dialog at 320x568 and 400% zoom. Informal Chromium screenshots at 320, 390, 1440 and in forced colours were viewed: restored fields, notice with the text-link button, the long city clipped inside its input, panels one column below 60rem, system colours in forced mode.
- Owner check on a device: the dialog with the on-screen keyboard open (headless cannot show it) and iOS Safari `localStorage` in private browsing (storage errors are caught and the form works without a draft).

## Known Stubs

None.

## Threat Flags

None. T-02-45 mitigated: the allowlist excludes contacts structurally, and the e2e asserts no contact key or value in the stored draft and the key gone after publish. `grep -c innerHTML src/scripts/finder/editor.ts` is 0.

## Notes

- modern-web-guidance: searched "localStorage draft form" (no storage guide; `forms` retrieved) and "forced-colors" (`color` retrieved: system colours, no reliance on images or shadows for state). The existing `@media (forced-colors: active)` rules already cover the chevron and the dialog.
- Repowise MCP tools were not callable in this executor, so `get_risk` and `get_change_risk` were skipped; `editor.ts` is imported only by `post.astro`.
- Final run: `npm run check` 0 errors, `npx astro build`, `node scripts/finder-e2e.cjs --only signin,editor` FINDER E2E OK (FLOW OK editor, FLOW OK signin), `bash scripts/check-glass-css.sh` GLASS CSS OK. Not run: smoke.sh (no static page or shared layout changed).

## Self-Check: PASSED

Modified files exist; commits `0ddfcfd` and `c57f1fd` are on the branch.
