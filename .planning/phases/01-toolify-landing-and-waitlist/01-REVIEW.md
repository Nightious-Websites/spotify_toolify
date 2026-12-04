---
phase: 01-toolify-landing-and-waitlist
reviewed: 2026-12-04T00:00:00Z
depth: standard
files_reviewed: 40
files_reviewed_list:
  - .dev.vars.example
  - README.md
  - astro.config.mjs
  - migrations/0001_waitlist.sql
  - package.json
  - public/_headers
  - scripts/check-brand.sh
  - scripts/og-image.html
  - scripts/smoke.sh
  - src/components/DraftNote.astro
  - src/components/FormStatus.astro
  - src/components/OrbArt.astro
  - src/components/RemoveForm.astro
  - src/components/SignupForm.astro
  - src/components/SiteFooter.astro
  - src/components/SiteHeader.astro
  - src/components/TurnstileField.astro
  - src/config/legal-text.ts
  - src/config/site.ts
  - src/layouts/Base.astro
  - src/layouts/LegalPage.astro
  - src/lib/turnstile.ts
  - src/lib/waitlist.ts
  - src/pages/404.astro
  - src/pages/api/remove.ts
  - src/pages/api/waitlist.ts
  - src/pages/index.astro
  - src/pages/privacy.astro
  - src/pages/remove.astro
  - src/pages/terms.astro
  - src/scripts/form.ts
  - src/styles/global.css
  - test/apply-migrations.ts
  - test/env.d.ts
  - test/remove.test.ts
  - test/turnstile.test.ts
  - test/waitlist.test.ts
  - tsconfig.json
  - vitest.config.ts
  - wrangler.jsonc
findings:
  critical: 0
  high: 1
  medium: 2
  low: 11
  total: 14
fixes:
  fixed:
    HI-01: 8fdf0b4
    ME-01: daeb64c
    ME-02: 78256c1
    LO-01: 82f10db
    LO-02: fed1e34
    LO-04: 6e84d14
    LO-05: bd67312
    SEC-03-nosniff-and-header-asserts: 92206c9
    UI-REVIEW-2-accent-and-lavender: bd99df1
    UI-REVIEW-3-hero-art-clip: 40f1253
  deferred:
    LO-03: "email strictness is a Phase 4 concern (send/export)"
    LO-06: "owner/deploy item (native-submit fallback)"
    LO-07: "owner deploy items (placeholders, predeploy guard)"
    IN-01..IN-04: info items, not in scope
    UI-REVIEW-4..9: minor items, not in scope
fixed_at: 2026-12-04
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-12-04
**Depth:** standard
**Files Reviewed:** 40 source files (the scope globs expand to the list above)
**Status:** issues_found

Severity mapping for downstream tooling: `critical` = BLOCKER (security or data loss), `high` = BLOCKER-class incorrect behavior (must fix before ship), `medium` = WARNING, `low` = WARNING or Info as labelled per finding.

## Summary

The backend is in good shape and the claimed security mitigations are real. I traced each one in the code:

- **Turnstile fails closed** (`src/lib/turnstile.ts`): no token, an over-long token, a network error, a non-2xx answer, `success !== true`, a missing hostname, a hostname outside the allowlist and an empty allowlist all return false. There is a 10 s timeout.
- **D1 is parameterised** (`src/lib/waitlist.ts:72,82`). The `CHECK` constraints and `STRICT` are in place.
- **Hit and miss answers are identical** for both duplicate signup and removal. `meta.changes` is never read.
- **The server writes the consent record.** Client-supplied `consent_at` and `consent_version` are ignored.
- **The email address is not logged.** The catch block logs only `e.name`.
- **API responses** are JSON with `no-store`, and no cookie is set anywhere.
- **CSP** has `style-src 'self'`. The built HTML contains no inline `<style>`, `style=` attribute or inline executable script. The only inline element is the `application/json` data block, which CSP does not execute.

The real defects are in the front end and in the accuracy of the claims the product makes:

- One cascade bug breaks the success state of both forms (HI-01).
- The privacy notice makes a retention claim the platform contradicts (ME-01).
- Fail-closed Turnstile is silent, so a misconfiguration on launch day looks identical to bot traffic (ME-02).

Two things are accepted risks and not defects: single opt-in with no confirmation email (D-02), and anyone being able to remove any address (D-05).

## High

### HI-01: `[data-form-body] { display: flex }` overrides the `hidden` attribute, so the form stays visible after success

**Resolution:** fixed in `8fdf0b4`.

**File:** `src/styles/global.css:323` (consumer: `src/scripts/form.ts:143`)
**Evidence:** `form.ts` finishes a successful submit with `body.hidden = true; success.hidden = false;`. `global.css:323` declares `[data-form-body] { display: flex; flex-direction: column; gap: ... }`. The user-agent rule `[hidden] { display: none }` is in a lower cascade origin than any author rule, whatever the specificity. The `hidden` attribute therefore has no visual effect on this element. The built CSS confirms there is no counter-rule: `dist/client/_astro/Base.*.css` contains `[data-form-body]{...display:flex}`, and a repo-wide search for `[hidden]` in `src/styles`, `src/components` and `src/layouts` finds no override.

Result on both `/` (signup) and `/remove`: after a 200 the "You're on the list" or "Request received" block appears *under a still-visible form*. The email field and the submit button are still there, and the Turnstile slot is empty because the widget was removed. A second click hits `if (!token) -> turnstileFailed`, which is a confusing error right after a success. The `success` block itself is unaffected, because `[data-success]` has no `display` rule.

The smoke and unit tests do not exercise client-side DOM state, so nothing caught this.

**Fix:** Add a global rule so `hidden` always wins. Alternatively, move the `display: flex` onto a wrapper that is not toggled.
```css
[hidden] {
  display: none !important;
}
```
Verify with `impeccable shot` after a mocked 200.

## Medium

### ME-01: Privacy notice says removal leaves "no copy", but D1 Time Travel and Workers observability retain data

**Resolution:** fixed in `daeb64c`.

**File:** `src/config/legal-text.ts:54` (also `wrangler.jsonc:19`)
**Evidence:** The "How long we keep it" section says "Removing it deletes it straight away, and we keep no copy." The header comment of the same file says "Every claim here must match the build."
- D1 has point-in-time recovery (Time Travel, 30 days) enabled by default. A hard `DELETE` stays recoverable from backup for that period. This is Cloudflare platform behaviour and is not visible in the repo.
- `wrangler.jsonc:19` enables `observability`. Invocation logs record request metadata. The code never logs the address, but the notice also says nothing about log retention. Only the IP/Turnstile sentence at `:25` is related, and it says the IP is "not stored with your email".

The text is only a draft pending counsel review, but it is the claim counsel will rely on.

**Fix:** Soften the claim and tell counsel about both retention paths. For example:
```ts
['We keep your email address until you remove it or we close the list. Removing it deletes it from the live list straight away. Cloudflare keeps database backups for up to 30 days, after which the address is gone from them too.']
```
Alternatively disable Time Travel, which is not possible on D1, so the text change is the right fix. Bump `legal.consentVersion` only if the consent scope changes. A retention clarification alone does not require it.

### ME-02: Fail-closed Turnstile is silent, and a missing secret is coerced to the string "undefined"

**Resolution:** fixed in `78256c1`.

**File:** `src/lib/turnstile.ts:12` and `src/lib/waitlist.ts:50-56`
**Evidence:**
- `new URLSearchParams({ secret: o.secret, ... })` stringifies `undefined` to `"undefined"` if the `TURNSTILE_SECRET_KEY` Worker secret is unset. This is the exact state of a fresh deploy: the README lists "store the secret" as an owner step, and `.dev.vars` is not deployed. Every request then makes a pointless outbound siteverify call. `deps.secret` is typed `string`, so TypeScript does not warn.
- Every failure cause (no secret, siteverify non-2xx, hostname not in the allowlist, timeout, a bot) collapses to `403 turnstile_failed`, and nothing is logged. If the owner swaps in the real site key but leaves `TURNSTILE_HOSTNAMES` as `toolify.services` while serving `www.`, or the reverse, every real signup fails and is indistinguishable from abuse. `observability` is enabled, but there is nothing in it to find.

Fail-closed is correct. The problem is that launch-day misconfiguration is undiagnosable.

**Fix:** Short-circuit on missing config and log a reason code (never the token or the email).
```ts
if (!o.secret || !o.expectedHostnames) { console.error('turnstile_misconfigured'); return false; }
...
if (!r.ok) { console.error('turnstile_http', r.status); return false; }
...
if (!ok) console.error('turnstile_reject', res['error-codes'] ?? 'hostname');
```
Add `'error-codes'?: string[]` to the response type.

## Low

### LO-01: Request body is read and parsed before any size check (Warning)

**Resolution:** fixed in `82f10db`.

**File:** `src/lib/waitlist.ts:41`
**Evidence:** `await request.json()` buffers the whole body. It runs after the rate limiter but before Turnstile. A 10-per-minute-per-IP bucket still allows 10 multi-megabyte bodies a minute from each of many IPs, each parsed by the Worker, and the limiter is eventually consistent per location. All valid payloads are under 3 KB, since the token cap is 2048 and the email cap is 254.
**Fix:**
```ts
const len = Number(request.headers.get('content-length') ?? 0);
if (len > 4096) return fail('email_invalid', 413 /* or 400 */);
```
Alternatively read `request.text()`, reject if `length > 4096`, then `JSON.parse`.

### LO-02: Content-type guard is a substring match (Warning, defense in depth)

**Resolution:** fixed in `fed1e34`.

**File:** `src/lib/waitlist.ts:35`
**Evidence:** `includes('application/json')` accepts `text/plain; x=application/json`. A browser classifies that as the CORS-safelisted `text/plain`, so it needs no preflight, and `request.json()` ignores the content type. T-01-07 (CSRF) therefore depends on Astro's origin middleware. That middleware does catch this value, because `hasFormLikeHeader` also uses `includes` and sees `text/plain`. I checked `node_modules/astro/dist/core/app/origin-check.js`. The API route's own guard is still weaker than its comment implies, and Astro's own source marks its check as a transitional `TODO: remove in Astro 8`.
**Fix:**
```ts
const ct = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
if (ct !== 'application/json') return fail('email_invalid', 400);
```
Add a unit case for `text/plain; x=application/json`.

### LO-03: Email validation accepts junk the plan's later phases may mishandle (Warning)

**Resolution:** deferred: email strictness is a Phase 4 concern (send/export).

**File:** `src/lib/waitlist.ts:25` (mirrored at `src/scripts/form.ts:13`)
**Evidence:** `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` accepts `a@..x`, `a@b.c,d@e.f`, `<a>@b.co`, `"x"@y.zz` and values containing NUL or zero-width characters. A comma-joined value is a mail-header or CSV-injection vector when Phase 4 sends or exports the list (`To:` and CSV fields). Newlines are already excluded by `\s`.
**Fix:** Use a stricter ASCII-local-part pattern, for example `/^[A-Za-z0-9.!#$%&'*+/=?^_\`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/` (add IDN handling later), and keep the client regex identical.

### LO-04: Rate-limit key is per-IP, with a shared fallback bucket (Info)

**Resolution:** fixed in `6e84d14`.

**File:** `src/lib/waitlist.ts:36-37`
**Evidence:** The key is the raw `cf-connecting-ip`. An IPv6 attacker has a /64 of addresses and gets a fresh bucket per address. Absent the header (local dev only), all callers share the `'local'` bucket, which would lock out the whole site after 10 requests. In production the header is always set.
**Fix:** Key IPv6 on the /64 prefix, and fail the fallback closed or log it. Turnstile is the primary control, so this is a hardening item only.

### LO-05: Production routing of `POST /api/*` is verified only against `wrangler dev` (Warning, unverified)

**Resolution:** fixed in `bd67312`.

**File:** `wrangler.jsonc:5`
**Evidence:** `assets.not_found_handling: "404-page"` is set, but `run_worker_first` is not. The smoke test proves the API is reachable locally. I could not verify from the repo that Cloudflare's production asset router hands non-matching `POST /api/*` to the Worker rather than answering with `404.html` when this mode is set. This is a cheap thing to make explicit.
**Fix:**
```jsonc
"assets": { "binding": "ASSETS", "directory": "./dist", "not_found_handling": "404-page", "run_worker_first": ["/api/*"] }
```
Re-run `npm run smoke`. Confirm this against Cloudflare docs before deploy.

### LO-06: Native form submission if the enhancement script fails to load (Warning)

**Resolution:** deferred: owner/deploy item (native-submit fallback).

**File:** `src/components/SignupForm.astro:9`, `src/components/RemoveForm.astro:9`
**Evidence:** The forms have `method="post"` and no `action`. The CSS hides the form body only under `@media (scripting: none)`. If JS is enabled but `form.ts` fails to load or throw (blocked asset, network error), the visible form submits natively and POSTs a urlencoded body to the page URL (`/` or `/remove`). The address is not in the URL, so there is no leak, but the user gets an unhelpful 404 or 405 page, and the Turnstile check never ran. This also depends on routing behaviour I could not confirm (see LO-05).
**Fix:** Hide the form until `form.ts` has attached (for example `form[data-form]:not([data-ready])` styled hidden, with `form.dataset.ready = ''` set at the end of `enhance`), or add a `submit` fallback. Combine with the `[scripting: none]` rule.

### LO-07: Placeholders, a dead CTA target and no pre-deploy guard (Info)

**Resolution:** deferred: owner deploy items (placeholders, predeploy guard).

**File:** `src/config/site.ts:39` (`{CONTROLLER}`), `src/config/legal-text.ts:127` (`{GOVERNING_LAW}`), `wrangler.jsonc:10,18` (zero `database_id`, Cloudflare test site key), `src/pages/index.astro:24` (`/finder` does not exist yet), `src/config/site.ts:44` (`reviewed: false`)
**Evidence:** All of these are intentional and held by D-06, and the README lists them. Nothing mechanical stops `wrangler deploy`. The built footer currently shows the literal `© {CONTROLLER}`, the hero CTA leads to the 404 page, and the draft banner appears on every legal section. A fail-closed Turnstile would stop signups, but not the page going live with placeholders.
**Fix:** Add a `predeploy` script that greps `dist/client` for `{CONTROLLER}`, `{GOVERNING_LAW}` and the Turnstile test key `1x00000000000000000000AA`, and checks `wrangler.jsonc` for the zero database id. Also confirm `/finder` exists. Wire it to the deploy command.

## Info (minor, no action required before ship)

- **IN-01 `src/layouts/Base.astro:34-35`:** `og:title` and `og:description` always use `brand.ogTitle` and `brand.ogDescription`, so every page, including privacy and terms, shares the home page's preview text. `404.astro:8` passes `path="/404"`, so the 404 page emits `<link rel="canonical" href=".../404">`. Drop the canonical when `noindex` is set.
- **IN-02 `scripts/smoke.sh:48,119,160`:** Temp files are written to predictable `/tmp/smoke-*.$$` paths, while `mktemp` is used elsewhere in the same script. On a shared host this allows a symlink clobber. Use `mktemp` or `$PAGES_DIR` for all of them.
- **IN-03 Test gaps:**
  - `src/pages/api/*.ts` (the real env wiring) is covered only by `smoke.sh`, never by vitest.
  - No test asserts the limiter key is `prefix:ip`, or that waitlist and remove use separate buckets.
  - `expectedHostnames` with whitespace or multiple hosts, such as `"a.com, b.com"`, has no case.
  - No test for the `HI-01` client-side success state. `form.ts` has no tests at all.
- **IN-04 `scripts/check-brand.sh:66`:** Rule A matches any word starting with `spot` (case-insensitive), so ordinary words such as "spotlight" will fail the guard. It fails safe, but it will trip the first time someone writes one in CSS or copy.

## Accepted by design (checked, not findings)

- D-02: single opt-in. The stored consent proof cannot prove the address owner ticked the box. Anyone can add any address.
- D-05: anyone can remove any address. Combined with identical hit and miss answers, this is the intended trade-off.
- The Turnstile site key is baked into the static HTML at build time from `wrangler.jsonc`. A dashboard-only change to `TURNSTILE_SITE_KEY` will not take effect without a rebuild. The README's "put its site key in `wrangler.jsonc`" matches this.

---

_Reviewed: 2026-12-04_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
