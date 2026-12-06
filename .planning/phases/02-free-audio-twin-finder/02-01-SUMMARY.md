---
phase: 02-free-audio-twin-finder
plan: 01
subsystem: auth
tags: [better-auth, email-otp, d1, workers, turnstile, vitest, smoke]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-16 Worker rails (readBody, jsonResponse, viewer seam, applyHeaders, vitest bindings); 02-17 copy deck (copy.mail.otp, copy.finder.settings, routes)"
provides:
  - "Better Auth 1.7.29 email-OTP on D1 (src/lib/auth.ts): toolify cookie prefix, ageConfirmedAt server stamp, hashed OTP, no cookie cache"
  - "handleAuth wrapper (src/lib/auth-gate.ts): three-route allowlist, Turnstile, 18+ on send and verify, NFKC email, body rewrite"
  - "mail interface with the stub transport (sendMail, otpMessage, stubSent)"
  - "locals.viewer from the session on finder and admin paths; signed-in /finder/settings"
  - "migrations/0002_auth.sql (user, session, account, verification) and the sign-in fixtures (finder-session.cjs, test/helpers/seed.ts)"
  - "smoke sections finder tracer and finder headers, including the Worker bundle tripwire"
affects: [02-02, 02-03, 02-04, every finder plan that reads locals.viewer]

actuals:
  tokens: 10300
  tasks: 2
  commits: 2
plan_head_before: 1a1909dbbafdb77767476ab12d35065f0031ee42
plan_head_after: 528ca7752a0710210523a7b27b8fd53b3682db6b

tech-stack:
  added: [better-auth@1.7.29, axe-core@4.14.1 (dev)]
  patterns:
    - "Our wrapper is the only door to Better Auth: exact METHOD+path allowlist, body rewritten to the keys it needs"
    - "OTP mail is sent with waitUntil, never awaited"
    - "Smoke parses public/_headers once (assert_headers_match) for every parity check"

key-files:
  created:
    - src/lib/auth.ts
    - src/lib/auth-gate.ts
    - src/lib/mail.ts
    - src/pages/api/auth/[...all].ts
    - migrations/0002_auth.sql
    - scripts/lib/finder-session.cjs
    - test/helpers/seed.ts
    - test/auth.test.ts
    - test/auth-gate.test.ts
  modified:
    - package.json
    - package-lock.json
    - src/middleware.ts
    - src/pages/finder/settings.astro
    - scripts/smoke.sh

key-decisions:
  - "Spike P1-P8 all passed on workerd and D1, so the D-01 fallback was not taken; Better Auth stays"
  - "Sign-out accepts an empty or {} JSON body or a form post; any other body is 400 (no way to smuggle fields into it)"
  - "Allowlist refusals and form sign-out carry cache-control no-store and nosniff; Better Auth answers pass through unchanged"
  - "settings date formatted in UTC so the shown day does not depend on the server zone"

patterns-established:
  - "Auth tests drive handleAuth with the real auth.handler; the unit gate tests use a fake authHandler spy"
  - "Slow-transport tests wrap the real sendMail with vi.mock and a hoisted delay switch"

requirements-completed: [FIND-01, SAFE-01, QUAL-02]

coverage:
  - id: D1
    description: "Emailed 6-digit code signs a visitor in; the session cookie is HttpOnly, SameSite=Lax, __Secure- prefixed on https"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/auth.test.ts#sends a code, refuses a wrong one, and a right one sets the session cookie"
        status: pass
      - kind: e2e
        ref: "bash scripts/smoke.sh (FINDER TRACER OK)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Wrapper refuses before Better Auth runs: unlisted paths, wrong type, 18+ not exactly true, bad body, failed Turnstile"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/auth-gate.test.ts (P6 table, 404 table, hardening headers)"
        status: pass
    human_judgment: false
  - id: D3
    description: "18+ stamp is server time on create; a client timestamp is ignored"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/auth.test.ts#stores server time, not a client-sent ageConfirmedAt"
        status: pass
    human_judgment: false
  - id: D4
    description: "Attempt cap, replay, concurrency, enumeration safety, schema parity, non-blocking send"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/auth.test.ts (P2, P3, P7, enumeration, replay, concurrency)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Signed-in settings page, signed-out redirect, header parity, form sign-out, bundle tripwire"
    requirement: QUAL-02
    verification:
      - kind: e2e
        ref: "bash scripts/smoke.sh (FINDER TRACER OK, FINDER HEADERS OK, worker bundle 487.67 KiB gzip)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Package legitimacy: pinned versions, integrity, release age, no postinstall, signatures"
    requirement: QUAL-02
    verification:
      - kind: other
        ref: "npm view better-auth@1.7.29 dist.integrity; npm audit signatures (382 verified, 150 attestations)"
        status: pass
    human_judgment: false

duration: 8 min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 01: Better Auth email-OTP tracer and spike P1-P8 Summary

**Better Auth 1.7.29 email-OTP on D1 behind an allowlisting wrapper, proven end to end from a real emailed code to a server-rendered /finder/settings, with every spike check P1-P8 passing so the D-01 fallback stays unused.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-06T22:00:00Z
- **Completed:** 2026-12-06T22:08:00Z
- **Tasks:** 2
- **Files modified:** 14

## Accomplishments

- Sign-in works through the Worker: send (Turnstile, 18+, `type: sign-in`) then verify returns the `toolify.session_token` cookie (`__Secure-` prefixed on https), and `/finder/settings` names the signed-in address and the server-stamped 18+ date. Signed out it is 302 to `/finder/sign-in?next=%2Ffinder%2Fsettings`.
- `handleAuth` allows exactly three routes. Everything else is a 404 with an empty body, so there is no OTP check oracle, password reset or magic link.
- Spike result table (all pass, no library patching):

| Check | Result |
|-------|--------|
| P1 end-to-end OTP on workerd and D1 | pass (unit test and smoke) |
| P2 sixth wrong code | `TOO_MANY_ATTEMPTS` |
| P3 schema parity | `toBeCreated` and `toBeAdded` empty after migrations |
| P4 bundle tripwire | 487.67 KiB gzip (limit 1,500), enforced in smoke |
| P5 real runtime through the adapter | smoke runs wrangler dev against the built Worker |
| P6 wrapper refuses first | 11 table cases plus 7 unlisted routes, handler never called |
| P7 non-blocking send | send returns in under 1.5 s with a 2 s transport |
| P8 custom entry | `scheduled` in `dist/server/entry.mjs` (02-16 smoke lines still pass) |

- Also covered by tests: replay (200 then 400, one user, one session), two parallel verifies (exactly one 200), enumeration (byte-identical send answers), client `ageConfirmedAt` ignored.
- Package checks (QUAL-02): `better-auth@1.7.29` integrity `sha512-UuLwvDBfg3dNMNfV8lubu13LNLhLtHMZbUVAn9nkTQ/a2pk+Keto+U7ZXbiP3k98GZ+fYWc/HX8Rv81iA+wGvg==` matches RESEARCH; released 2026-11-28 (8 days old); no postinstall; MIT. `axe-core@4.14.1` (MPL-2.0, dev only) integrity `sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ=='`, no postinstall. `npm audit signatures`: 382 verified signatures, 150 attestations, none invalid; `npm audit` found 0 vulnerabilities. npm warned about esbuild and workerd install scripts: both predate this plan and neither is a new package.

## Task Commits

1. **Task 1: Tracer, sign in with an emailed code and land on /finder/settings** - `ac4ed90` (feat)
2. **Task 2: Spike checks P2-P4, P6-P7, auth fixtures and signed-in header parity** - `528ca77` (test)

**Plan metadata:** recorded by the docs commit that follows (docs: complete plan).

## Files Created/Modified

- `src/lib/auth.ts` - Better Auth singleton (email OTP, D1, cookie prefix, ageConfirmedAt create hook)
- `src/lib/auth-gate.ts` - `handleAuth`, `AuthDeps`
- `src/lib/mail.ts` - `sendMail` (stub transport only), `otpMessage`, `stubSent`
- `src/pages/api/auth/[...all].ts` - thin glue to `handleAuth`
- `src/middleware.ts` - lazy session lookup to `locals.viewer` on finder and admin paths
- `src/pages/finder/settings.astro` - signed-in account panel with form sign-out
- `migrations/0002_auth.sql` - generated tables, pasted verbatim
- `scripts/lib/finder-session.cjs` - real OTP sign-in for smoke
- `scripts/smoke.sh` - fake finder vars, tracer and headers sections, shared `assert_headers_match`
- `test/helpers/seed.ts`, `test/auth.test.ts`, `test/auth-gate.test.ts` - fixtures and 41 tests
- `package.json`, `package-lock.json` - the two pinned packages

## Decisions Made

- D-01 stays: no spike check failed, so no fallback tables or HMAC cookie.
- Sign-out accepts an empty or `{}` JSON body or a form post and nothing else, so the endpoint cannot carry extra input.
- `settings.astro` formats the confirmation date in UTC.
- Local http runs get the plain `toolify.session_token` cookie; https (every deploy and the vitest `BETTER_AUTH_URL`) gets `__Secure-toolify.session_token`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `.dev.vars` lacked the finder secrets**
- **Found during:** Task 1 (first typed run)
- **Issue:** the local gitignored `.dev.vars` held only the Turnstile pair, so `env.BETTER_AUTH_URL` and the other finder values would be undefined for `astro dev`.
- **Fix:** appended the fake values from `.dev.vars.example` (no real secret). The file is gitignored, so nothing was committed. `scripts/smoke.sh` passes its own `--var` values regardless.
- **Files modified:** `.dev.vars` (untracked, ignored)

**2. [Rule 3 - Blocking] Task 2 work landed in the Task 1 commit**
- **Found during:** Task 1 commit
- **Issue:** `test/helpers/seed.ts`, the P2/P3/P7/enumeration/replay/concurrency tests and the smoke "finder headers" section were written while proving the tracer and are one file each with the tracer pieces.
- **Fix:** committed them with Task 1 (`ac4ed90`); the Task 2 commit (`528ca77`) holds `test/auth-gate.test.ts` and a comment fix.
- **Impact:** commit granularity only; every file is committed and verified.

**3. [Rule 1 - Bug] settings page read the wrong copy path**
- **Found during:** Task 1 (`npm run check`)
- **Issue:** `copy.settings` does not exist; the strings live at `copy.finder.settings`.
- **Fix:** `const { settings } = copy.finder`. **Commit:** ac4ed90.

**4. [Rule 2 - Missing critical] Auth gate tests beyond the plan list**
- Added: unexpected throw logs only the error name, sign-out JSON body must be empty or `{}`, the forwarded request keeps origin and cookie and drops the stale content-length, 404 table across seven unlisted routes. **Commit:** 528ca77.

**5. [Rule 1 - Bug] Allowlist comment named the oracle route**
- The acceptance criterion greps for no `check-verification-otp` in `auth-gate.ts`; the explanatory comment contained it. Reworded. **Commit:** 528ca77.

---

**Total deviations:** 5 (2 blocking, 2 bug, 1 missing critical). **Impact:** none on scope; no architecture change.

## Issues Encountered

- `getMigrations(...).compileMigrations()` output is hidden by the repowise output filter in this session; read it back with `repowise expand`. No effect on the committed SQL.
- The 2 s slow-sender timer in the P7 test outlives the test; the helper now waits for the message addressed to its own address, so a late stub message cannot confuse a later test.

## User Setup Required

None - no external service configuration required. The real `BETTER_AUTH_SECRET`, a real mail sender and a real Turnstile key stay owner stops (`wrangler secret put` after login); nothing here needed them.

## Next Phase Readiness

- Ready for 02-02 (quotas, per-email and per-IP limits, qbox and cf mail transports plug into `AuthDeps` and `sendMail`).
- `/finder/sign-in` does not exist yet; the signed-out redirect and sign-out 303 point at it. The finder shell plans (02-03 onward) own that page and the move of settings into the shell.
- Impeccable reviewer agents: none were asked of this plan. `settings.astro` is a minimal page that 02-03 restyles inside the finder shell.

## Known Stubs

- `sendMail` returns `{ ok: false }` with `mail:transport-unconfigured` for any transport but `stub`; plan 02-02 fills qbox and cf. `check-predeploy` already refuses the stub as the deploy primary.

## Notes

- Repowise MCP tools were not callable in this session (no repowise tool in the agent toolset), so `get_risk` and `get_change_risk` were skipped. Grep and direct reads were used. A hook reports the index is stale (last indexed at 370fccd).
- `modern-web-guidance`: searched `form post button`; `settings.astro` is one POST form with a native button and needs no client JS, so no other pattern applied.
- `wrangler dev` ran only inside `smoke.sh`, on random ports. No login, deploy, `d1 create` or real credential. Smoke was run alone twice (final run after both commits): `FINDER RAILS OK`, `FINDER TRACER OK`, `FINDER HEADERS OK`, `SMOKE OK`.
- Production startup time of Better Auth (A9) is still unmeasured; it belongs to the owner's first deploy checklist.
- `shortcut:` `finder-session.cjs` takes the newest `MAIL_STUB` line for an address; use a fresh log (smoke restarts the server) when signing the same address in twice.

## Self-Check: PASSED

Created files exist; commits `ac4ed90` and `528ca77` are on the branch. Full suite 153/153, `npm run check` 0 errors, smoke OK.
