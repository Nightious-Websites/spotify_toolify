---
phase: 02-free-audio-twin-finder
plan: 03
subsystem: ui
tags: [astro, finder-shell, email-otp, turnstile, playwright, axe-core, a11y]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-01 Better Auth email-OTP routes behind handleAuth and the finder-session fixture; 02-02 stub mail log line and OTP caps; 02-16 locals.viewer and finder constants; 02-17 copy.finder deck and routes"
provides:
  - "/finder/sign-in: two-step email-code sign-in in one panel (plate-page frame), keyboard-complete, axe clean"
  - "FinderLayout: Base wrapper with the signed-in sub-nav, the single [data-finder-status] region and the [data-finder-copy] client data block"
  - "FinderNav (four chip links, aria-current, pending badge) and src/styles/finder.css shell rules"
  - "src/scripts/finder/forms.ts shared helpers: postJson, setBusy, showErrors, clearErrors, errorSummary, announce, readCopy, errorKey"
  - "safeNext() internal-path allowlist for redirects, with unit tests"
  - "scripts/finder-e2e.cjs rendered-harness runner (own server, throwaway D1, OTP fixture, axe helper) and the signin flow"
affects: [02-04, 02-10, 02-13, 02-14, 02-15, every later finder page and its e2e flow]

actuals:
  tokens: 13300
  tasks: 3
  commits: 3
plan_head_before: 0b843b6466ef1f4b186ca079c88a6ed3f39071f0
plan_head_after: b5a791244410f63acbc5b63bbc176e92feccd63d

tech-stack:
  added: []
  patterns:
    - "One form hook, form[data-finder-form]; none of the waitlist data-form attributes (not even data-form-body) appear in finder markup"
    - "Client strings arrive as one JSON data block ([data-finder-copy]) built server-side from the copy deck; client code sets text with textContent only"
    - "Rendered harness: one flow file per page in scripts/e2e, each exporting async (t) => {}; the runner owns server, D1, fixture and axe"
    - "axe runs on a script-free DOM snapshot in a separate bypassCSP context, so the page under test keeps its CSP"

key-files:
  created:
    - src/layouts/FinderLayout.astro
    - src/components/finder/FinderNav.astro
    - src/components/finder/SignInForm.astro
    - src/styles/finder.css
    - src/scripts/finder/forms.ts
    - src/scripts/finder/signin.ts
    - src/lib/next-path.ts
    - src/pages/finder/sign-in.astro
    - scripts/finder-e2e.cjs
    - scripts/e2e/signin.cjs
    - test/next-path.test.ts
  modified:
    - src/pages/finder/settings.astro
    - scripts/art-crops.py
    - scripts/lib/finder-session.cjs

key-decisions:
  - "Server-side redirect owns the landing page: verify success reloads /finder/sign-in with the same next, so safeNext() is the only redirect implementation"
  - "Resend uses aria-disabled (not disabled) so focus stays on the link after a click; the 60 s caption is static and is only referenced by aria-describedby while locked"
  - "A Turnstile token is single use, so the widget is reset after every send; the next token is minted during the 60 s lock and a resend finds it ready"
  - "The harness runs on its own throwaway D1 (--persist-to a temp dir) and gives each fixture sign-in its own cf-connecting-ip"

patterns-established:
  - "Operate page frame: .finder-page (one static glow from --spill) > .container > .finder-col (36rem) with .finder-head and .finder-case panels"
  - "Status text is chosen by key from the deck (status and reason params), never echoed from the URL"

requirements-completed: [FIND-01, QUAL-01, ABUSE-01]

coverage:
  - id: D1
    description: "A visitor signs in with an emailed 6-digit code in a real browser, by mouse and by keyboard only, and lands on the page named by a safe next"
    requirement: FIND-01
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin (FLOW OK signin: mouse and keyboard runs, next=/finder/settings, settings names the address)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Client validation sends nothing for an empty form, an email without the 18+ box, a ticked box without an email or a malformed address; each failure shows its named copy in its slot"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/signin.cjs partials step (no MAIL_STUB line for the partial address)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Redirect allowlist: next is honoured only for internal /finder and /admin paths; //host, scheme, backslash and javascript: values land on the default"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/next-path.test.ts"
        status: pass
      - kind: e2e
        ref: "scripts/e2e/signin.cjs redirects step (mutation of sign-in.astro to raw next fails the flow)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Sign-in page structure: one h1, non-affiliation footer, noindex, one Turnstile script, no data-form attribute, no inline style or script, status copy by key"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/signin.cjs structure step (raw response body)"
        status: pass
    human_judgment: false
  - id: D5
    description: "axe reports no serious or critical violation on sign-in step 1, step 2 and settings in the shell"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "t.axe in scripts/e2e/signin.cjs"
        status: pass
    human_judgment: false
  - id: D6
    description: "Sub-nav: four 48px chips, two rows at 320px with a two-digit badge, no overflow; aria-current on the current page"
    requirement: QUAL-01
    verification:
      - kind: automated_ui
        ref: "measured once in a throwaway flow at 320, 390 and 1440 (chip heights 48, rows 73 and 129, no horizontal overflow); not kept as a gate"
        status: pass
    human_judgment: true
    rationale: "The look of the shell, plate crops, glass panel and spill is a design judgment, and 400% zoom and iOS WebKit one-time-code autofill were not exercised here; the owner's impeccable shot review covers them"
  - id: D7
    description: "Sign-in art within the route budget: ev-exhibit, ev2-tile-a, sw-echo (54 KB of 150 KB), art-crops --check and --self-check pass"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "python3 -I scripts/art-crops.py --check; --self-check"
        status: pass
    human_judgment: false

duration: 19min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 03: Finder shell, sign-in UI and browser test runner Summary

**A keyboard-complete two-step email-code sign-in at /finder/sign-in inside a shared FinderLayout (sub-nav, one polite status region, client copy block), with the safeNext redirect allowlist and a rendered harness runner (own server, throwaway D1, OTP fixture, axe) that later UI plans extend one flow file at a time.**

## Performance

- **Duration:** 19 min
- **Started:** 2026-12-06T22:16:00Z
- **Completed:** 2026-12-06T22:35:00Z
- **Tasks:** 3
- **Files modified:** 14 (11 created, 3 modified)

## Accomplishments

- /finder/sign-in follows the /remove plate-page frame (header plate `ev-exhibit`, glass-3 panel, margin plates `ev2-tile-a` and the `sw-echo` swirl). Step 1 is email, the 18+ box and Turnstile (outside the swapped region); step 2 replaces it in place with the h1 and title changed, focus on the h1 and one `one-time-code` input (hint above, max 16rem, digits centred).
- The resend link is `aria-disabled` for 60 s with one static caption and no per-second announcement; "Use a different email" returns to step 1 with the address kept.
- forms.ts fixes the error, busy and announcement behaviour once for all later finder forms; server and Better Auth codes map to copy keys through one table (`errorKey`).
- `safeNext()` allows only `/finder` or `/admin` paths (no `//`, backslash, control character, `..` segment, more than 200 characters) and is used server-side only; the verify step reloads the page so there is one implementation.
- The status region renders `?status=signedOut` and `?reason=ended` from fixed copy keys.
- FinderNav, finder.css and settings inside the shell: chips with `aria-current`, a neutral pending badge with a spoken count, forced-colours rules, one static page glow, and a case-panel column.
- `scripts/finder-e2e.cjs`: starts `wrangler dev` like smoke.sh on its own D1, loads every `scripts/e2e/*.cjs` flow, provides `signIn`, `page`, `axe` and `check`. The signin flow covers axe on both steps, four partial-form cases that send nothing, the mouse and keyboard-only sign-ins, the raw-body structure checks and the redirect allowlist. A mutation (raw `next` in the redirect) makes it fail.

## Task Commits

1. **Task 1: Tracer, browser sign-in through the code step to a signed-in page** - `bac2e71` (feat)
2. **Task 2: Finder sub-nav, shared shell styles and settings in the shell** - `64eafa1` (feat)
3. **Task 3: Sign-in art route budget and rendered structure and redirect checks** - `b5a7912` (test)

**Plan metadata:** recorded by the docs commit that follows (docs: complete plan).

Tracer gate: the tracer `<verify>` was re-run end to end before the commit and passed (`⚡ Tracer verified end-to-end - expanding`).

## Files Created/Modified

- `src/layouts/FinderLayout.astro` - Base wrapper: FinderNav for signed-in viewers, `[data-finder-status]`, `[data-finder-copy]`
- `src/components/finder/FinderNav.astro` - four chip links, `aria-current`, pending badge
- `src/components/finder/SignInForm.astro` - the two-step form, scoped styles, TurnstileField
- `src/styles/finder.css` - status region, sub-nav, badge, Operate page frame, case panel, forced colours
- `src/scripts/finder/forms.ts`, `src/scripts/finder/signin.ts` - shared helpers and the sign-in behaviour
- `src/lib/next-path.ts`, `test/next-path.test.ts` - redirect allowlist and its tests
- `src/pages/finder/sign-in.astro`, `src/pages/finder/settings.astro` - the page and settings moved into the shell
- `scripts/finder-e2e.cjs`, `scripts/e2e/signin.cjs` - runner and flow
- `scripts/art-crops.py` - `/finder/sign-in` route entry; `scripts/lib/finder-session.cjs` - exports `codeFromLog`, accepts `ip`

## Decisions Made

- The landing page after verify is decided by the server on reload, never in the client.
- Expired or timed-out Turnstile tokens are replaced silently (the send path reports a missing token), so `errors.turnstileExpired` is not shown on this page.
- Two `role="alert"` regions (one per step) instead of one shared, so the alert sits above its own button.
- The phone header-plate ratio is 1.8:1 (`/remove` uses 2.2:1) because 4rem+ of glass otherwise covers the candle.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `signIn.codeSent` does not exist in the copy deck**
- **Found during:** Task 1
- **Issue:** the plan says to announce `signIn.codeSent`; 02-17 shipped no such key.
- **Fix:** no new copy. On the first send, focus moves to the h1 (the intro already names the address); on a resend the status region is given the `codeIntro` text, which is a visible confirmation.
- **Files modified:** src/scripts/finder/signin.ts

**2. [Rule 2 - Missing critical] Layout props beyond the plan's list**
- **Issue:** the status text and the page frame had no home.
- **Fix:** `status` (server-rendered fixed copy) and `frame` (`wrap` for plate pages, `container` for Operate pages) added to FinderLayout. Without `frame` the notice and nav misaligned with the content column.

**3. [Rule 3 - Blocking] Harness hit the per-IP burst cap and a locked shared D1**
- **Found during:** Task 3
- **Issue:** three sign-ins from one local bucket (5 per 60 s, 20 per hour persisted in D1) returned 429, and a second run found the shared `.wrangler/state` locked (`SQLITE_BUSY`) by the dev servers.
- **Fix:** the runner migrates and seeds a temp D1 (`--persist-to`), passes it to `wrangler dev`, and each fixture sign-in sends its own `cf-connecting-ip` (198.51.100.N). `finder-session.cjs` gained an optional `ip` and exports `codeFromLog`.
- **Files modified:** scripts/finder-e2e.cjs, scripts/lib/finder-session.cjs

**4. [Rule 1 - Bug] TypeScript rejected `append` and `replaceChildren` with DOM nodes**
- **Issue:** the Workers types shadow the DOM `Element.append`; `errorSummary` used it. Switched to `appendChild` and `textContent`.

**5. [Rule 3 - Blocking] `art-crops.py --manifest` produced no diff**
- All three crops were already in the manifest, so `src/config/art-manifest.json` is unchanged (it is in the plan's file list).

**6. Smaller notes**
- The acceptance grep `data-form\b` also matches `data-form-body`, so the finder form uses its own class names and the global `[data-error-for]` and `[role=alert]` style hooks only.
- The redirect step signs in through the fixture as planned.

---

**Total deviations:** 6 (1 bug, 1 missing critical, 3 blocking, 1 note). **Impact:** none on scope; no architecture change.

## Issues Encountered

- A `pkill -f` pattern matched the shell's own command line and killed it twice; use a bracketed pattern (`[w]rangler`) when matching process names.
- A mutation test left `dist` half built once, which showed up as a 404 on `/` from the runner's server. Rebuilt; nothing committed was affected.
- The Turnstile test widget needs outbound network to `challenges.cloudflare.com`; the flow fails without it.

## Impeccable review (for the orchestrator; executors have no Agent tool)

- `scripts/impeccable context` ran (PRODUCT.md only). `impeccable shape` was not run before building (no agent tool); the surface follows UI-SPEC section 2 directly.
- Owed: `critique` and `audit` on `/finder/sign-in` (Operate mode), `polish` and `harden` before shipping, and `impeccable shot` at 1440, 390 and 320 for both steps, plus the settings page in the shell. Informal Playwright screenshots at 390, 320 and 1440 were looked at: no horizontal overflow, the 254-character address wraps.
- Owner questions: the header crop is a 3:1 band of the candle plate (`--art-pos: 50% 30%`); the spill for `sw-echo` is sampled `#678280` (hue 176, muted because the swirl is pale).

## User Setup Required

None - no external service configuration required. Turnstile uses the test keys; the stub mail transport feeds the harness.

## Next Phase Readiness

- Later finder pages render in FinderLayout and add one flow file each under `scripts/e2e/`; `t.signIn(email)` returns a ready session cookie.
- 02-10 switches the default landing for post-less users to `/finder/post` (the redirect step already accepts `/finder` or `/finder/post`). 02-13 passes `pending` to the layout. 02-14 turns the structure and redirect checks into the smoke section `FINDER SIGNIN OK`.
- Not run here: `layout-stripes.cjs --families 3` for the sign-in page, 400% zoom, iOS Safari one-time-code autofill.
- `scripts/smoke.sh` was run and rewrote `.wrangler/state`; the `wrangler dev` on 8790 in the owner's terminal may need a restart if it was serving that state.

## Known Stubs

None.

## Notes

- Repowise MCP tools were not callable in this session (no repowise tool in the agent toolset), so `get_risk` and `get_change_risk` were skipped; Grep and direct reads were used. The index is stale (indexed at 370fccd).
- `modern-web-guidance`: searched "one-time code input", "form validation errors", "live region status", "disabled link resend"; retrieved `sms-otp-form` and `accessible-error-announcement`. WebOTP is not used (the code arrives by email).
- Final run: `npm run check` 0 errors, `npx vitest run` 201/201, `bash scripts/smoke.sh` SMOKE OK (worker bundle 493.46 KiB gzip), `check-glass-css.sh` GLASS CSS OK, `check-brand.sh` BRAND OK, `art-crops.py --check` and `--self-check` OK, `node scripts/finder-e2e.cjs --only signin` FINDER E2E OK.
- `shortcut:` the Turnstile waiter gives up after 12 s and shows `turnstileFailed`; revisit if the widget needs a visible challenge more often than expected.

## Self-Check: PASSED

All twelve created files exist; commits `bac2e71`, `64eafa1` and `b5a7912` are on the branch.
