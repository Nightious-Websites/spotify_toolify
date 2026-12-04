---
phase: 01
slug: toolify-landing-and-waitlist
asvs_level: 1
block_on: high
audited: 2026-12-04
threats_total: 22        # 18 mitigate + 3 accept + 1 transfer (T-01-SC is one ID repeated in all six plans)
threats_secured: 19      # 18 mitigated + 1 transferred (T-01-17)
threats_open: 0
threats_accepted: 3      # T-01-10, T-01-11, T-01-12
verdict: SECURED
---

# Phase 1 — Security Verification

**Threats closed:** 22/22 | **ASVS level:** 1 | **threats_open:** 0

Verification was run, not inferred: `npx vitest run` 49/49, `bash scripts/check-brand.sh` BRAND OK, `bash scripts/smoke.sh` SMOKE OK, plus live probes against local `wrangler dev` (marked "live").

## Threat verification

| ID | Category | Sev | Disp | Status | Evidence (code) | Proof |
|---|---|---|---|---|---|---|
| T-01-01 | Spoofing / DoS | high | mitigate | SECURED | `src/lib/turnstile.ts:10-22` (missing/oversize token, 10 s timeout, non-2xx, success, hostname allowlist, empty allowlist, throw → fail closed); `src/lib/waitlist.ts:37-38` limiter before parse/siteverify; `:56` 403 | `test/turnstile.test.ts:12-68`; `test/waitlist.test.ts:116-143`; `scripts/smoke.sh` fail-secret, hostname mismatch, 11th-request 429 |
| T-01-02 | Tampering (SQLi) | high | mitigate | SECURED | `waitlist.ts:72-73,82` `.bind()` only; `migrations/0001_waitlist.sql:3,6` CHECK + STRICT | Live: SQL-metacharacter address stored literally; table intact; bound DELETE removed it |
| T-01-03 | Info disclosure | med | mitigate | SECURED | `waitlist.ts:58,72` constant `{ok:true}`, `ON CONFLICT DO NOTHING`, result unread | `waitlist.test.ts:59-80`; `smoke.sh` duplicate check |
| T-01-04 | Tampering | med | mitigate | SECURED | `waitlist.ts:49` `consent === true`; `:73` server-side timestamp + `legal.consentVersion` | `waitlist.test.ts:52-57,106-114,160-165`; live forged consent fields ignored |
| T-01-05 | Info disclosure | med | mitigate | SECURED | `waitlist.ts:60` logs `e.name` only (only `console.` in `src/`) | `waitlist.test.ts:145-157`; `remove.test.ts:104-113`; live: 0 addresses in wrangler log |
| T-01-06 | Info disclosure | high | mitigate | SECURED | `.gitignore` `dist/`, `.wrangler/`, `.dev.vars`; only Cloudflare public test keys tracked | Live: `git ls-files` / history contain no real keys |
| T-01-07 | Tampering (CSRF) | med | mitigate | SECURED | `waitlist.ts:35` JSON content-type; no CORS; hostname-bound token; Astro `checkOrigin` on | `waitlist.test.ts:99-104`; live cross-site POSTs 403, no `access-control-*` |
| T-01-08 | DoS (errors) | low | mitigate | SECURED | `waitlist.ts:14-18,35,39-46,59-62` JSON on every path | `waitlist.test.ts:82-104,145-157`; `remove.test.ts:94-113` |
| T-01-09 | Info disclosure | med | mitigate | SECURED | `waitlist.ts:58,82` single DELETE, result unread | `remove.test.ts:52-58`; smoke byte-identical hit/miss |
| T-01-10 | Tampering | med | accept | ACCEPTED | D-05 (`01-CONTEXT.md:25`); damped by Turnstile + `remove` limiter | `remove.test.ts:67-92` |
| T-01-11 | Spoofing | low | accept | ACCEPTED | No `action` check (RESEARCH A3); tokens reset after each response (`form.ts:139-146`) | n/a |
| T-01-12 | Repudiation | low | accept | ACCEPTED | No removal audit trail by design (data minimisation) | `remove.test.ts:104-113` |
| T-01-13 | Info disclosure | low | mitigate | SECURED | Self-hosted fonts (`Base.astro:3-6,40-41`); CSP `font-src 'self'` | Only external URL in built HTML is Turnstile `api.js` |
| T-01-14 | Tampering (XSS) | low | mitigate | SECURED (note 1) | Static copy; `FormStatus.astro:5,10` escapes before `set:html`; no other raw sinks | Source grep; smoke page checks |
| T-01-15 | XSS / disclosure | med | mitigate | SECURED | `form.ts` `textContent` only; address never rendered; POST-only forms; CSP `form-action 'self'` | Source grep (plan-time guard, note 4) |
| T-01-16 | Clickjacking | med | mitigate | SECURED | `public/_headers:2,6` `frame-ancestors 'none'`, `X-Frame-Options: DENY` | `smoke.sh` home + /remove; live all five pages |
| T-01-17 | Supply chain (runtime) | med | transfer | SECURED (transferred) | No SRI possible for Turnstile `api.js` (documented `TurnstileField.astro:7-8`); CSP limits script/frame src | Live: no executable inline script |
| T-01-18 | Info disclosure | low | mitigate | SECURED | `_headers:3-5` nosniff, Referrer-Policy, Permissions-Policy | `smoke.sh` nosniff; live all three on five pages |
| T-01-19 | Repudiation | med | mitigate | SECURED | Legal pages ship in same build; `consent_version` per row; DraftNote while `reviewed: false`; README deploy gate; no deploy script | `smoke.sh` legal 200 + draft notes before first POST; `waitlist.test.ts:49,160-165` |
| T-01-20 | Spoofing (brand) | med | mitigate | SECURED | `scripts/check-brand.sh` rules A/B/C, run in smoke | BRAND OK; mutation probe exits 1 (`scripts/check-brand-probe.sh`) |
| T-01-21 | Tracking | med | mitigate | SECURED | `astro.config.mjs:8` `session: false`; no KV; no cookie in `json()` | `smoke.sh` no `Set-Cookie` on pages/APIs; tests |
| T-01-SC | Supply chain | high | mitigate | SECURED | 9 packages exact-pinned; lockfile tracked; only `9e5f8fc` touched deps | `01-01-SUMMARY.md` PROVENANCE OK, PIN OK |

## Accepted risks log

- T-01-10: third-party removal (D-05, user decision; damped by Turnstile + 10/60 s limiter).
- T-01-11: no Turnstile `action` check; tokens single-use, hostname-bound, reset per response.
- T-01-12: no removal audit trail (data minimisation).
- Transfer T-01-17: Turnstile `api.js` origin integrity is Cloudflare's; CSP limits blast radius.

## Non-blocking notes (not counted in threats_open)

1. T-01-14 wording: `FormStatus.astro:10` uses `set:html` on static, escaped copy; vector closed.
2. T-01-07 is layered: `checkOrigin` has no repo test and is transitional in Astro; content-type check is a substring match (REVIEW LO-02). Hostname-bound token still blocks forged signups alone.
3. Worker API responses don't get `_headers` protections (static assets only) — add `nosniff` in `json()`. `normalizeEmail` is permissive (quotes/semicolons accepted) — matters for CSV/mail headers in Phase 4.
4. Test gaps: X-Frame-Options / Referrer-Policy / Permissions-Policy unasserted; CSP+nosniff only on home and /remove; `form.ts` sink guard was plan-time only; no SQL-metacharacter test.
5. D1 Time Travel keeps deleted rows ~30 days (REVIEW ME-01): privacy notice "no copy" claim must be corrected before launch.
6. Production routing of `POST /api/*` with `404-page` and no `run_worker_first` is unverified (REVIEW LO-05).

Not checked: production Cloudflare behaviour (asset routing, Rate Limiting, Time Travel); `npm audit`.
