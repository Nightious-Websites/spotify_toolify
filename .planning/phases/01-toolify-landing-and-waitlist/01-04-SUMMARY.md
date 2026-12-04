---
phase: 01-toolify-landing-and-waitlist
plan: 04
subsystem: ui
tags: [forms, accessibility, turnstile, csp, astro]

requires:
  - phase: 01-02
    provides: POST /api/waitlist and POST /api/remove with the JSON error codes, plus scripts/smoke.sh
  - phase: 01-03
    provides: Base layout, global.css tokens and button classes, home page #updates panel
provides:
  - src/scripts/form.ts, one client module enhancing every form[data-form]
  - SignupForm, RemoveForm, TurnstileField and FormStatus components
  - /remove page (noindex) with same-markup success state
  - public/_headers with a strict CSP and the other static security headers
affects: [01-05, 01-06, phase-02]

actuals:
  tokens: 5500
  tasks: 2
  commits: 2
plan_head_before: 63fe384dae303870414c43677ae7ce3dc830cfcd
plan_head_after: f5b3292e2b4764685e789bec9ccdfdfc65d1ba5c

tech-stack:
  added: []
  patterns:
    - "Form contract by data attributes: form[data-form], data-endpoint, data-consent, data-form-body, data-success, data-alert, data-error-for, data-label-loading, data-turnstile + data-sitekey, data-form-copy JSON block"
    - "Field error and alert icons drawn with a CSS mask on ::before, so no icon markup and the colour follows the text"
    - "Busy state with aria-busy and aria-disabled only; the submit button is never natively disabled"

key-files:
  created:
    - src/scripts/form.ts
    - src/components/SignupForm.astro
    - src/components/RemoveForm.astro
    - src/components/TurnstileField.astro
    - src/components/FormStatus.astro
    - src/pages/remove.astro
    - public/_headers
  modified:
    - src/pages/index.astro
    - src/styles/global.css

key-decisions:
  - "Turnstile callback names checked against Cloudflare's widget-configurations docs (RESEARCH A2): timeout-callback, expired-callback, error-callback, size flexible and appearance interaction-only are all documented and the live widget returned a token with them"
  - "The widget renders as compact when its slot is under 300px, because flexible has a 300px minimum and overflowed the signup panel at 320px"
  - "Turnstile callbacks show their message in the alert without stealing focus; only a failed submit moves focus"
  - "style-src stays 'self' and no assetsInlineLimit change was needed (RESEARCH A5): the build has no inline script or style, and a fresh widget render raised no CSP violation"

patterns-established:
  - "New forms reuse form.ts by carrying the same data attributes; copy comes from the data-form-copy block rendered by FormStatus"

requirements-completed: [HOME-01, LEGAL-01, BRAND-01]

coverage:
  - id: D1
    description: "Signup form with every UI-SPEC state: empty-submit, invalid email, unticked consent, ticked box without email, busy state, offline, success with focus on the heading, identical repeat signup"
    requirement: HOME-01
    verification:
      - kind: other
        ref: "FORM OK python check over dist/client/index.html; bash scripts/smoke.sh ends SMOKE OK"
        status: pass
      - kind: other
        ref: "Orca browser walkthrough via eval and refs against npm-preview wrangler dev (see Verification)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Removal page posts to /api/remove and shows byte-identical success for a listed and an unlisted address"
    requirement: LEGAL-01
    verification:
      - kind: other
        ref: "REMOVE PAGE OK build check; Orca browser compare of the success innerHTML for hit and miss: IDENTICAL; D1 row count 2 to 1 after the hit"
        status: pass
    human_judgment: false
  - id: D3
    description: "Static pages ship a CSP admitting only self and challenges.cloudflare.com, frame-ancestors none, nosniff, Referrer-Policy, Permissions-Policy and X-Frame-Options"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "curl -I against wrangler dev shows all five headers on / and /remove; a securitypolicyviolation listener caught only a deliberate off-origin fetch while a freshly rendered widget returned a token"
        status: pass
    human_judgment: false
  - id: D4
    description: "Look and feel of the form panels and the error states as painted, the JS-off noscript presentation, and Turnstile's interactive challenge being solvable"
    verification: []
    human_judgment: true
    rationale: "Orca's embedded browser cannot paint a frame (screenshot times out), so layout was judged from impeccable shots with the widget blank, JavaScript could not be switched off, and the interactive challenge was not clicked through"
---

# Phase 1 Plan 04: Signup Form, Removal Page and Security Headers Summary

**One shared form.ts drives a complete signup experience (validation, busy state, Turnstile states, focus management, identical success for new and repeat addresses) and a /remove page with the same contract, behind a CSP that admits only Toolify and Turnstile.**

## Performance

- **Duration:** about 15 min
- **Completed:** 2026-12-04
- **Tasks:** 2 of 2
- **Files:** 9 (7 created, 2 modified)

## Accomplishments

- `form.ts` validates with the server's email rule, shows field errors (text, icon, `aria-invalid`, coral 2px border) and form-level errors in a `role="alert"` region that is empty at load, runs one request at a time with a 10s `AbortSignal.timeout`, maps 429, `turnstile_failed`, `email_invalid`, `consent_required`, network and server failures to `errors.*`, resets the widget after every response and never writes the address to the DOM, URL or console (no `console.` calls in the file).
- `SignupForm` replaces the tracer block in `#updates`: unticked required consent row, consent note with privacy and remove links, reserved 65px Turnstile slot, amber button. `RemoveForm` and `/remove` follow the same contract with the coral outline button and one success panel for every outcome.
- `public/_headers` carries the plan's CSP and four other headers; the adapter keeps appending its `/_astro/*` caching rule.

## Task Commits

1. **Task 1: Signup form complete** - `e93e7ed` (feat)
2. **Task 2: Removal page and security headers** - `f5b3292` (feat)

## Verification

- `npm run check`: 0 errors. `npm run build`: passes. FORM OK and REMOVE PAGE OK commands pass. `npx vitest run`: 49 passed. `bash scripts/smoke.sh`: SMOKE OK after each task.
- Acceptance greps: `AbortSignal.timeout` 1, `aria-busy` 1, `turnstile.reset` 1, `SignupForm` in index.astro 2, `console\.` in form.ts 0, `nosniff` 1, `RemoveForm` in remove.astro 2.
- Orca browser walkthrough on `wrangler dev` (always-pass test key), driven by element refs plus `eval` reads because screenshots cannot be taken there:
  - Empty submit: `emailEmpty` on the email field, `aria-describedby` gains the error id, focus on the email.
  - Invalid address: `emailInvalid`. Valid address with the box unticked: `consentRequired`, focus on the checkbox. Ticked with no email: `emailEmpty`, no consent error.
  - Successful signup: form body hidden, success panel shown, focus on the "You're on the list." heading, the address absent from the DOM, URL unchanged. The same address again gave identical success text and the D1 table still had one row.
  - Server stopped: `network` message in the alert, focus on the alert, button label back to idle, `aria-busy` cleared.
  - Keyboard: Tab runs email, consent, privacy link, remove link, then the Turnstile container.
  - Submit before a token exists (forced-challenge key `3x00000000000000000000FF` in a temporary `.dev.vars` line, restored afterwards and gitignored): `turnstileFailed` in the alert with focus. The challenge iframe appeared as "Widget containing a Cloudflare security challenge".
  - `/remove`: empty submit gives `emailEmpty`; removing a listed address (row count 2 to 1) and an unknown address produced byte-identical success markup with focus on the "Request received." heading; a 254-character address is accepted and a 300-character one gives `emailInvalid`, with no horizontal scroll at 320px in either case.
  - A2 result: `timeout-callback`, `expired-callback`, `error-callback`, `size: flexible` and `appearance: interaction-only` are all documented on Cloudflare's widget-configurations page, and the live widget issued a token with them.
  - CSP: five headers present on `/` and `/remove`. Orca's `console` command shows no entries but also did not report a deliberate off-origin fetch, so it cannot be relied on for CSP. Instead a `securitypolicyviolation` listener was installed after load: it caught only the deliberate `connect-src` violation, while a freshly rendered widget returned a token. Violations during the first page load are not covered by that listener.
- 320px: with the forced-challenge key, `scrollWidth` equalled `clientWidth` after the compact fix; the slot measured 223px wide and 147px tall. With the always-pass key the slot stays 65px (CLS 0). Shots in `/tmp/toolify-01-04-shots` (not committed) show the signup panel and `/remove` at 320 and 1280 with the widget area blank.
- Impeccable `detect` against `/`, `/remove` and `src`: no findings printed. As in plan 03, `critique` and `audit` are agent references with no CLI subcommand; the critique was an inline review of the shots, which led to the compact-size fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Flexible Turnstile widget overflowed the panel at 320px**
- **Found during:** Task 1 (impeccable full-page shot at 320px with the forced-challenge key; page width 366px)
- **Issue:** Cloudflare's flexible size is 100% wide with a 300px minimum, but the slot is only about 238px at 320px, so the widget pushed the panel and the page into horizontal scroll (E3 backstop "fits the panel at 320px").
- **Fix:** `form.ts` renders `size: 'compact'` when `slot.clientWidth < 300`, otherwise `flexible`. Compact is 140px tall, so a challenge on a narrow screen adds about 75px of height; the normal invisible case keeps the 65px reservation.
- **Files modified:** src/scripts/form.ts
- **Verification:** `scrollWidth` equals `clientWidth` at 320px with the forced-challenge key
- **Commit:** e93e7ed

**2. [Rule 3 - Blocking] Shared form styles added to global.css, which the plan did not list**
- **Found during:** Task 1
- **Issue:** The tracer styled errors by `[id$='-error']`; the new `data-error-for` markup, the error icon, field spacing, the form-body stack and the scripting-off rule are shared by both forms and have no per-component home.
- **Fix:** Replaced the error rules in the existing "Form controls shared by the signup and removal forms" section of `src/styles/global.css` (icon via CSS mask, forced-colors override).
- **Files modified:** src/styles/global.css
- **Commit:** e93e7ed

**3. [Rule 2 - Missing critical] Turnstile callbacks no longer steal focus**
- **Found during:** Task 1
- **Issue:** The tracer focused the alert from the expired and error callbacks, which would pull focus away from a user who is mid-typing when a token expires.
- **Fix:** Callbacks set the alert text only (it is a live region, so it is announced); only a failed submit moves focus.
- **Files modified:** src/scripts/form.ts
- **Commit:** e93e7ed

**4. A5 outcome:** no `astro.config.mjs` change and no `'unsafe-inline'` was needed; the plan's CSP is committed as written. `astro.config.mjs` is untouched.

**Total deviations:** 3 auto-fixed (1 bug, 1 blocking, 1 missing-critical), 0 architectural. **Impact:** none on scope; the compact fallback only changes the widget size on very narrow slots.

## Issues Encountered

- Orca's embedded browser could not paint a frame (same as plan 03), so no browser screenshots exist and the widget area is blank in impeccable shots. Everything above was verified by DOM reads, which cannot judge appearance.
- Repowise MCP tools were not available to this agent, so `get_risk` and `get_change_risk` were not run; `index.astro` and `global.css` are only imported by the pages and layout in this phase.
- Not verified: JavaScript-off rendering (the `noscript` block and the `@media (scripting: none)` rule are in the built HTML and CSS but were not seen in a browser), clicking through Turnstile's interactive challenge, and screen-reader announcement.

## Known Stubs

None. The only inert-looking element is the empty `[data-alert]` and `[data-error-for]` containers, which are intentionally empty until an error occurs.

## Threat Flags

None. No new endpoints or storage; the CSP and headers mitigate T-01-16 and T-01-18, and T-01-15 is covered by text-only DOM writes plus the zero-`console.` guard.

## Next Phase Readiness

Ready for 01-05 and 01-06. Plan 01-06's brand and build-output checks can assume `/remove` exists, the CSP is in `public/_headers`, and `form.ts` is the only client script besides Turnstile.

## Self-Check: PASSED

- Files exist: form.ts, SignupForm, RemoveForm, TurnstileField, FormStatus, remove.astro, _headers all found.
- Commits `e93e7ed` and `f5b3292` are on `gsd/phase-01-toolify-landing-and-waitlist`.
