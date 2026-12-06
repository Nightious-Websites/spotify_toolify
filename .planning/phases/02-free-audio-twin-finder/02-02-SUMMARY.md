---
phase: 02-free-audio-twin-finder
plan: 02
subsystem: auth
tags: [mail, qboxmail, cloudflare-email, failover, otp, rate-limit, d1, hmac, vitest]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-01 handleAuth wrapper, sendMail interface and stub transport; 02-05 limits.ts (burst, hit, count, counterKey, windowStart) and rate_counter; 02-16 http helpers and OTP_IP/OTP_EMAIL bindings; 02-17 copy.mail deck"
provides:
  - "sendMail with qbox, cf and stub transports and retryable-only failover (src/lib/mail.ts)"
  - "requestMessage, reportReviewMessage, dataRequestMessage, moderatorAlertMessage builders"
  - "OTP send limits (IP burst, 60 s email cooldown, 5 per email and 20 per IP bucket per hour, global hourly ceiling 503 send_busy) and a 10-failure verify lock in handleAuth"
  - "README section: Finder mail and running costs, with the mail owner stops"
affects: [02-03, 02-12, 02-13, every plan that sends mail or calls handleAuth]

actuals:
  tokens: 8200
  tasks: 2
  commits: 3
plan_head_before: 75f5027ae877606090523852004905ac77fbe30a
plan_head_after: 97de75b3e1711bb4ea6614434eec09719528c101

tech-stack:
  added: []
  patterns:
    - "Transports return an Outcome (ok, or retryable/final with a reason code); only retryable reaches the fallback"
    - "Rate-limit keys are counterKey digests of the email and the IP bucket; one hour window from an injected now()"
    - "Gate tests use always-open fake limiters by default (openLimiter) and the real miniflare binding only in the limit tests"

key-files:
  created:
    - test/mail.test.ts
  modified:
    - src/lib/mail.ts
    - src/lib/auth-gate.ts
    - src/pages/api/auth/[...all].ts
    - README.md
    - test/auth-gate.test.ts
    - test/auth.test.ts
    - test/helpers/seed.ts

key-decisions:
  - "Mail provider stays an owner decision: MAIL_PRIMARY and MAIL_FALLBACK remain stub in wrangler.jsonc; both real transports are built and tested against mocks only"
  - "A missing token or EMAIL binding is final (mail:transport-unconfigured): a misconfigured primary does not silently fall to the fallback"
  - "A Cloudflare throw with no code is treated as an outage (retryable); any code outside the four retryable ones is final"
  - "Burst keys for the Rate Limiting bindings are also HMAC digests (the plan listed the raw IP bucket); the no-raw-key prohibition applies to them too"
  - "Global ceiling is counted before Turnstile, as the plan orders it"

patterns-established:
  - "Failure logs are a reason code only (mail:qbox:429, mail:cf:E_DAILY_LIMIT_EXCEEDED, mail:timeout, mail:network)"

requirements-completed: [OPS-01, ABUSE-01, SAFE-01, FIND-01]

coverage:
  - id: D1
    description: "sendMail delivers through MAIL_PRIMARY and fails over to MAIL_FALLBACK on 429, 5xx, timeout, network error, E_DAILY_LIMIT_EXCEEDED and E_RATE_LIMIT_EXCEEDED, never on a 4xx or E_RECIPIENT_SUPPRESSED"
    requirement: OPS-01
    verification:
      - kind: unit
        ref: "test/mail.test.ts (qbox, cf and failover limits describes, 34 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "qbox request shape (Bearer, messages array, text_body, 10 s timeout, 202 accepted) and cf binding call"
    requirement: OPS-01
    verification:
      - kind: unit
        ref: "test/mail.test.ts#posts the documented request: Bearer token, messages array, text_body"
        status: pass
    human_judgment: false
  - id: D3
    description: "OTP send refused with 429 after the IP burst, inside the 60 s email cooldown, past 5 per email or 20 per IP bucket per hour; 503 send_busy at the global ceiling; none of these reach Turnstile or Better Auth"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/auth-gate.test.ts (OTP send limits, real OTP_EMAIL binding and real D1)"
        status: pass
    human_judgment: false
  - id: D4
    description: "After 10 failed codes for one email in an hour verify is 429 before Better Auth runs"
    requirement: SAFE-01
    verification:
      - kind: unit
        ref: "test/auth-gate.test.ts (OTP verify lock)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Counter keys are HMAC digests, never a raw email or IP"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/auth-gate.test.ts#stores HMAC digests, never the raw email or IP, as counter keys"
        status: pass
    human_judgment: false
  - id: D6
    description: "README documents the low, base and spike mail and cost model and every mail owner stop"
    requirement: OPS-01
    verification:
      - kind: other
        ref: "grep 'Finder mail and running costs' README.md"
        status: pass
    human_judgment: true
    rationale: "Figures are estimates from RESEARCH and must be re-checked by the owner at the credentials stop"

duration: 9 min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 02: Mail transports, failover and OTP limits Summary

**One `sendMail()` with Qboxmail HTTP, Cloudflare Email and stub transports that fail over only on retryable errors, plus OTP bursts, exact D1 hour caps, a global send ceiling and a per-email verify lock in front of Better Auth.**

## Performance

- **Duration:** 9 min
- **Completed:** 2026-12-06
- **Tasks:** 2 (3 commits: tracer, RED, GREEN)
- **Files modified:** 8

## Accomplishments

- `qbox` POSTs `https://delivery.qboxmail.com/v1/send` with a Bearer Send API token and the documented `messages` body, 10 s timeout, 202 accepted. `cf` calls `env.EMAIL.send` and classifies by thrown `code`. Switching provider is the two vars; the default stays `stub`.
- Failover matrix is tested row by row (34 tests): qbox 429, 503, timeout and network error fall to cf once; qbox 400, cf `E_RECIPIENT_SUPPRESSED`, `E_SENDER_NOT_VERIFIED`, `E_RECIPIENT_PLAN_RESTRICTED` and unknown codes do not; primary equal to fallback never double-sends; failure logs match `mail:<transport>[:<code>]` only.
- Four builders (`requestMessage`, `reportReviewMessage`, `dataRequestMessage`, `moderatorAlertMessage`) from `copy.mail`, each ending with `brand.nonAffiliation`, taking only ids and a reason code.
- `handleAuth` send path: IP burst, email cooldown binding, 5 per email per hour, 20 per IP bucket per hour, `otp:global` ceiling (503 `send_busy`), then Turnstile. Verify path: IP burst, then 429 at 10 `INVALID_OTP`/`TOO_MANY_ATTEMPTS` failures per email per hour, counted after Better Auth answers.
- README "Finder mail and running costs": low/base/spike table, `MAIL_PRIMARY`/`MAIL_FALLBACK` as the only switch, five owner stops.

## Task Commits

1. **Task 1 (tracer): qbox and cf transports, failover, builders, README cost model** - `bf1266a` (feat)
2. **Task 2 RED: failing limit tests** - `1fba0d6` (test)
3. **Task 2 GREEN: OTP bursts, hour caps, global ceiling, verify lock** - `97de75b` (feat)

No refactor commit was needed.

## TDD Gate Compliance

- **RED:** 10 tests in `test/auth-gate.test.ts` failed on their planned assertions (for example `expected 200 to be 429` for the 6th send and `expected 400 to be 429` for the 11th wrong code). Target test: `OTP send limits > the 6th send to one address in an hour is 429...`. `gsd-tools check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`). Semantic assessment: the target ran, reached the wrapper, and failed because no limit existed; no import, fixture or syntax fault. Evidence record under the gitignored `.gsd/tdd-evidence/02-02/`.
- **GREEN:** same file, 38 of 38; full suite 199 of 199.
- **REFACTOR:** none.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Burst keys are digests, not the raw IP bucket**
- **Found during:** Task 2
- **Issue:** the plan wrote `burst(otpIp, ipBucket(ip))`; the plan's own prohibition says no raw email or IP as a rate-limit key.
- **Fix:** both bindings and the IP hour counter use `counterKey` digests (`otpip`, `otpsend`).
- **Files modified:** `src/lib/auth-gate.ts`. **Commit:** 97de75b.

**2. [Rule 1 - Bug] A 02-01 test would have hit the qbox path**
- **Found during:** Task 1 review
- **Issue:** `test/auth.test.ts` "other transports report unconfigured" set `MAIL_PRIMARY: 'qbox'` with the fake token. With qbox now implemented it only avoided a real fetch because Turnstile's fetch spy was active.
- **Fix:** the case now unsets `QBOX_SEND_TOKEN` and asserts unconfigured. **Commit:** 1fba0d6.

**3. [Rule 3 - Blocking] Gate tests needed new deps and clean counters**
- **Issue:** `AuthDeps` gained fields; `rate_counter` state persists across tests in a file, so the shared `local` IP bucket would trip the 20 per hour cap.
- **Fix:** `authDeps` in `test/helpers/seed.ts` supplies the real D1 and HMAC key with always-open fake limiters; `auth.test.ts` and `auth-gate.test.ts` truncate `rate_counter` in `beforeEach`. **Commit:** 1fba0d6.

**Total deviations:** 3 (1 bug, 1 missing critical, 1 blocking). **Impact:** none on scope.

## Issues Encountered

None blocking. `npm run check` printed one transient type error in my first GREEN draft (`Set<string>.has(unknown)`); fixed before the commit.

## User Setup Required

Owner stops, none done here (see `user_setup` in the plan and the README section): choose the primary provider and record it in `STATE.md`; create the Qboxmail Send API token (`wrangler secret put QBOX_SEND_TOKEN`); verify SPF/DKIM/DMARC per provider; file the Cloudflare Email daily-quota request; set budget alerts. No `USER-SETUP.md` was generated: the same list lives in the README.

## Next Phase Readiness

- Ready for 02-03 and the plans that send request, report and moderator mail: the builders and `sendMail` are in place; the `email_outbox` drain (D-14) belongs to those plans.
- Impeccable reviewer agents: none requested by this plan (no UI).

## Known Stubs

None. The `stub` transport is the intended local default and `check-predeploy` refuses it as a deploy primary.

## Threat Flags

None beyond the plan's register. Notes on the register:

- T-02-11 residual: the global ceiling is counted before Turnstile (plan order), so up to 20 failed-Turnstile sends per IP per hour spend it. `shortcut:` comment in `auth-gate.ts` says to move it after `verifyTurnstile` if bots drain the ceiling.
- T-02-09 residual: the verify lock reads the count and then increments after Better Auth answers, so parallel guesses can overshoot 10 by the burst size; Better Auth's 5-attempt cap per code still holds.

## Notes

- Repowise MCP tools were not callable here, so `get_risk` on `src/lib/auth-gate.ts` and `get_change_risk` were skipped; direct reads and Grep were used. The index is stale (370fccd).
- `cloudflare:*` skills were not loaded as skills; the transport code follows RESEARCH Pattern 8. No real endpoint, token or binding was used: `fetch` is stubbed with `vi.spyOn` and `EMAIL` is a fake object.
- `bash scripts/smoke.sh` run alone after the GREEN change: `FINDER RAILS OK`, `FINDER TRACER OK`, `FINDER HEADERS OK`, `SMOKE OK`, worker bundle 489.33 KiB gzip.
- The "low" mail case (a tenth of base, about 910 mails) is not in RESEARCH; it is this plan's assumption and the README says so.
- `modern-web-guidance` not needed: no client HTML, CSS or JS.

## Self-Check: PASSED

Files exist (`src/lib/mail.ts`, `test/mail.test.ts`, README section, `src/lib/auth-gate.ts`); commits `bf1266a`, `1fba0d6`, `97de75b` are on the branch. `npm run check` 0 errors, `npx vitest run` 199/199, `check-brand.sh` OK, smoke OK, `"MAIL_PRIMARY": "stub"` unchanged.
