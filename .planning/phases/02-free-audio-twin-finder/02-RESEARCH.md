# Phase 2: Free Audio Twin Finder (slice 1A) - Research

**Researched:** 2026-12-06
**Domain:** Astro 7 SSR on Cloudflare Workers + D1: email-OTP auth (Better Auth), transactional mail, directional matching with server-side disclosure, anti-scraping, moderation, privacy.
**Confidence:** HIGH on the stack and the spike results (run in this session). MEDIUM on Qboxmail and Cloudflare Email quotas (published numbers are partial). The effort re-estimate is LOW (`[ASSUMED]`).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

(Verbatim from `02-CONTEXT.md` `## Implementation Decisions`. Bullets only; sub-bullets elided where they restate the same rule. Read CONTEXT for the full text.)

- **D-01 (locked by the owner on 2026-12-03):** Sign-in uses Better Auth's email-OTP plugin on D1, with 6-digit codes, no magic links, and a long-lived session cookie stored in a D1 session table. Auth is mounted under `/api/auth/*`. There is no Supabase and no KV. The cookie prefix is renamed to a Toolify name. Better Auth's tables go into a numbered file in `migrations/`, so that vitest and `db:local` create them. Do not use Better Auth's in-memory rate limiter for security. Fallback: if a pinned Better Auth release (at least 7 days old) does not run cleanly on workerd and D1, use a self-built OTP and session on D1 (two tables, reusing `normalizeEmail` and `ipBucket`). The research must prove Better Auth with a spike first.
- **D-02:** An OTP request requires the existing fail-closed `verifyTurnstile` (hostname allowlist intact; not Better Auth's captcha plugin); an `ipBucket` and per-email burst limit on a Workers Rate Limiting binding; a required 18+ confirmation, recorded with a timestamp on the server when the account is created.
- **D-03:** Qboxmail stays the primary sender. All mail goes through a single send function that has a local stub sender. Cloudflare Email Sending (the `send_email` binding) is the overflow provider required by OPS-01. Research decides the transport (SMTP over `cloudflare:sockets` on 465 or 587, or an HTTP API) and checks Qboxmail's cap against launch day (about 7k signups base, about 70k spike). If the cap is too low, that is an **owner stop**: recommend Cloudflare Email Sending as primary for OTP and request mail, with Qboxmail kept for human mailboxes. Do not switch without owner approval.
- **D-04:** All authorization lives in one server-side data-access module. Every finder query takes the viewer's id and applies the same filters: same season, `expires_at > now`, published, not hidden, and no block in either direction. Connection transitions are single conditional UPDATEs with `UNIQUE(user_lo, user_hi)` and `batch()`, not read-then-write.
- **D-05:** Each 2026 clue gets its own typed column, with no JSON clue blob. Posts carry `season`, `clue_schema_version`, `expires_at` (created + 60 days) and `published_at` (creation + the publication delay), and are `UNIQUE(user_id, season)`. Contacts live in a separate table. No table or column name contains the brand mark. check-brand Rule A scans `migrations/`, so use names like `joined_month`.
- **D-06:** Expiry and the publication delay are enforced at read time. Cron Trigger jobs: hard delete 30 days after expiry; the 30-day abuse tombstone purge; 12-month inactivity deletion (owner default); draining the email outbox. The cron hangs off a custom entry that re-exports `@astrojs/cloudflare/handler` and adds `scheduled`.
- **D-07:** DATA-01's "backups age out within 7 days" becomes **30 days**, because D1 Time Travel keeps data that long. The shipped notice already says "up to 30 days". Amend REQUIREMENTS DATA-01 and the privacy text to match. Research confirms the D1 retention. If it can be shortened to 7 days or less, keep 7.
- **D-08:** Ranking is a pure TypeScript scoring module that runs on a pool narrowed in SQL (same season, live and unblocked, and either the candidate's own country equals the viewer's twin country, or the candidate's twin country equals the viewer's own country). Each direction is scored separately; tiers are mutual location agreement, then one-way, then country only. City agreement is the same GeoNames id or within 60 km; a free-text city matches only on an exact normalized string. Scores are recomputed on every read.
- **D-09:** The gate and disclosure are enforced when the server builds the response. Without a post: only the 3-card preview (random handle, "posted N h ago"). With a post: city and country, plus each clue value only where it agrees with the viewer's own twin clues; otherwise "differs" or "not given". Conflicting values never leave the Worker, whether in HTML, JSON or hidden fields.
- **D-10:** Bursts (OTP, post create and edit, connection requests, reports) use Workers Rate Limiting bindings keyed by `ipBucket` and by account. Quotas are exact D1 counters: 300 card views per day and 60 filter queries per hour (research may tune); repeat offenders are flagged to moderators. Paging: a 20-card opaque cursor, no totals. The per-IP WAF rule is set up in the dashboard at deploy (owner stop).
- **D-11:** City input: a country select built on `Intl.DisplayNames`; a typeahead served from a D1 `cities` table (with lat and lon), seeded by a script from GeoNames cities15000; a free-text fallback. The raw dump stays out of the brand-scanned paths. The CC BY 4.0 attribution appears on the finder.
- **D-12:** Finder pages are server-rendered (`prerender = false`) under `/finder` and read the session on the server. A middleware sets the same CSP and security headers on SSR responses as `_headers` does. Research checks whether Astro 7's `security.csp` fits. `run_worker_first` gains the finder prefix, and `smoke.sh` is updated to match. Gated routes use Base's `noindex`.
- **D-13:** The finder reuses the V3 system and adds no parallel design system (tokens in `global.css`, `.glass-*`, story cards, Exhibit A receipt as the evidence card, clue meter). Impeccable runs in Operate mode, no new fonts. Copy goes in `src/config/site.ts`. Finder forms use their own hook, never `form[data-form]`. `/gsd-ui-phase 2` runs before planning.
- **D-14:** This phase builds slice 1A only: an outbox sending at most one request email per recipient per hour, plus a pending badge; self-serve delete, and data export by email request. Defaults recorded earlier: 12-month inactivity deletion; no Google or Apple sign-in; alert clue count K=1 (used in 1B).
- **D-15:** `src/config/legal-text.ts` is **unfrozen for Phase 2** (privacy notice and terms redrafted for the finder; bump `legal.consentVersion`; re-baseline copy-freeze and check-glass-css rule 9). `form.ts` and `_headers` stay frozen. The text stays a DRAFT for counsel (`{CONTROLLER}`, `{GOVERNING_LAW}` placeholders); `check-predeploy` keeps failing until counsel signs off.
- **D-16:** Moderation for 1A: a minimal `/admin/reports` page offering hide, restore and ban, plus an audit row and the reporter's review-complete email. Access gate: an env allowlist of moderator emails, with the Better Auth session required; in production it sits behind Cloudflare Access (owner stop). The Discord webhook and email alerts carry only the report id and reason code. The full admin UI stays in 1B.
- **D-17:** All of 1A is built and tested locally with the vitest workerd pool and local D1, Turnstile test keys, Rate Limiting in miniflare, a scheduled-handler test, stub mail and Discord senders. Owner stops: Qboxmail credentials and SPF/DKIM/DMARC; production Turnstile keys; `wrangler login`, `d1 create` and the real `database_id`; the WAF rule and budget alerts; the Discord webhook; named moderators; Cloudflare Access; counsel; trademark, domain, legal entity and art licences.

### Claude's Discretion

Exact quota numbers, the publication delay length (about 10 minutes by default), the scoring weights within tiers, and the card layout details, within the V3 system and the UI-SPEC.

### Deferred Ideas (OUT OF SCOPE)

- **Slice 1B:** reactions, playlist links, strong-match alerts and daily digest, notification centre, full admin UI, extra locales, self-serve JSON export, restore drill.
- **Open fields, for research or the UI phase to settle with a recorded default:** the "Usually listens" label set beyond "Late night", and whether pairing is reciprocal (`02-DISCUSSION-NOTES.md`). (UI-SPEC R-01 and R-02 recorded defaults; both stay as recorded.)
- **Owner decisions still open:** Art 27 representatives, named moderators, budget caps.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (1A part) | Research Support |
|----|-----------------------|------------------|
| BRAND-01 | No "Spotify" in any name, identifier, cookie, table, sender, package | Rule A/B/C probed: a copy value "Joined Spotify" passes; a column `joined_spotify` and a key `spotifyLabel` fail. Seed SQL must drop GeoNames alternate names (one contains "spot"). See Pitfall 9, Assumption resolution 3. |
| FIND-01 | OTP accounts; create/edit/delete one post; clue set; GeoNames city input | Better Auth spike passes; cities seed measured (34,267 rows); renewal rule (resolution 1). |
| FIND-02 | 3-card preview with no clue/location/contact; gate enforced server-side | DAL pattern, `/finder` SSR with `run_worker_first` verified; disclosure test design in Validation Architecture. |
| FIND-03 | Directional ranking, narrow filters, evidence-only disclosure | Scoring module on SQL-narrowed pool; D1 has no need of math functions (distance in TS); cursor design. |
| FIND-05 | Connection request, accept/decline, contacts revealed on acceptance | Conditional UPDATE and `batch()` semantics verified in workerd D1; contact snapshot design (resolution 2). |
| FIND-06 | On-site and batched request email only | Outbox + cron + `sendMail()` with qbox/cf/stub transports. |
| SAFE-01 | 18+ confirmation, decline/block/report, no re-request after decline | Wrapper pattern for the 18+ stamp (BA hook abort returns 500); `UNIQUE(user_lo,user_hi)`. |
| SAFE-02 | Moderators review reports; Discord + email, no PII | `/admin/reports` gate; stub senders; payload allowlist test. |
| ABUSE-01 | Turnstile, quotas, cursor, publication delay, noindex, WAF | Rate Limiting binding semantics (10 s/60 s only, so hour caps need D1 counters); WAF plan tiers; quota SQL patterns. |
| DATA-01 | 60-day expiry, +30-day hard delete, season, tombstone, backups age-out | D1 Time Travel is 30 days (Paid) or 7 days (Free) and not configurable: amend DATA-01 to 30 days (D-07 confirmed). |
| OPS-01 | OTP capacity, overflow provider, budget alarms | Qboxmail Hosting SMTP cap is far below launch day; Delivery HTTP API sized by plan; CF Email Sending overflow; OWNER STOP. |
| LEGAL-01 | Finder privacy + terms set, DPIA notes, rights flow | Processor list changes (Qboxmail, Cloudflare Email, Discord); 30-day backups; `legal-text.ts` unfrozen. |
| QUAL-01 | Responsive, WCAG 2.2 AA, English with externalised copy | Copy in `site.ts`; axe gate; `Intl` verified available in workerd. |
| QUAL-02 | Licences, terms, privacy, abuse, ops reviewed | Package licence table; GeoNames CC BY 4.0; Qboxmail terms (transactional allowed). |
</phase_requirements>

## Summary

The locked stack works. I proved it in a throwaway copy of the repo in `/tmp` (nothing written to the project): Better Auth 1.7.29 with the email-OTP plugin, passed `database: env.DB` directly, runs inside the repo's own vitest workerd pool and under `wrangler dev` through the Astro adapter. The cookie is `__Secure-toolify.session_token; HttpOnly; Secure; SameSite=Lax`. The built Worker is 469 KiB gzip (2.05 MiB raw) with Better Auth versus 132 KiB gzip before, far under the 64 MiB uncompressed limit. A custom `src/worker.ts` re-exporting the adapter's `handle` and adding `scheduled()` builds, and `wrangler dev --test-scheduled` fires it. The D-01 fallback is therefore not needed unless the first plan's spike regresses; the spike below keeps it as the explicit exit.

Five findings change the plan. (1) Qboxmail's normal mailbox SMTP is capped at 250 messages a day, raisable to 5,000, which is below even the 7k-signup base case: **OWNER STOP**. Qboxmail's separate Email Delivery product has an HTTP Send API (no sockets needed, 10 requests per second per token, plan-sized monthly quota), so the recommended primary transport is that API, with Cloudflare Email Sending behind it. (2) D1 Time Travel is always on, 30 days on Workers Paid and 7 days on Free, with no setting to shorten it; Free is unusable here, so DATA-01 becomes 30 days (D-07 holds). (3) The Workers Rate Limiting binding only allows 10 s and 60 s periods and is per-location and approximate, so the per-hour and per-day caps must be exact D1 counters; the binding is only the burst layer. (4) Aborting Better Auth's `databaseHooks.user.create.before` returns an unhandled 500 (null user), so the 18+ and Turnstile gates must run in a wrapper in front of `auth.handler`, which should also allowlist exact auth paths. (5) Astro's `security.csp` emits a `<meta>` tag (which cannot carry `frame-ancestors`) and adds hashes; use a middleware that mirrors `_headers`, which I verified applies to SSR responses. `run_worker_first` needs `/finder`, `/finder/*` and `/admin/*`: without it `/finder` returns the static 404 page (verified).

**Primary recommendation:** Start plan 1 with the Better Auth spike (half-day timebox, pass and fail criteria below), land the custom Worker entry, SSR header middleware, `run_worker_first` and the vitest harness (ratelimits + scheduled helper) in the same plan, and put every authorization rule behind one DAL module that takes `viewerId`. Treat Workers Paid, Qboxmail Delivery (or Cloudflare Email as primary), and Better Auth's `BETTER_AUTH_SECRET` as owner stops.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| OTP issue/verify, session cookie | API / Backend (Worker `/api/auth/*`) | Database (D1 `verification`, `session`) | Server owns the code and the cookie; Turnstile, 18+ and rate limits sit in a wrapper before Better Auth |
| Session read for pages | Frontend Server (SSR middleware) | Database | `auth.api.getSession` in middleware puts user on `Astro.locals`; gate decisions happen before render |
| Post gate and disclosure | API / Backend (DAL) | Frontend Server (templating) | D-09: conflicting values must never reach the template; the DAL returns already-redacted view models |
| Ranking | API / Backend (pure TS module) | Database (SQL narrowing) | D-08; recomputed per read |
| Quotas and burst limits | API / Backend | Database (exact counters), Rate Limiting binding (burst) | Binding is approximate and 10/60 s only; hour/day caps need D1 |
| City typeahead | API / Backend (`/api/finder/cities`) | Database (`cities`) | Browser draws `<datalist>`; server returns max 8 |
| Dialogs, draft, OTP step swap | Browser / Client (`src/scripts/finder.ts`) | — | Progressive enhancement; plain POST fallbacks exist for request, report, block, settings |
| Security headers on SSR | Frontend Server (middleware) | CDN / Static (`_headers` for assets) | Worker responses do not get `_headers` (adapter docs) |
| Expiry, purge, outbox drain | API / Backend (`scheduled()`) | Database | Cron Triggers on the custom entry |
| Mail | API / Backend (`sendMail()`) | External (Qboxmail Delivery API, Cloudflare Email) | One function, three transports, failover |
| Moderation page | Frontend Server (`/admin/reports`) | Cloudflare Access (edge, deploy-time owner stop) | Allowlist + session in app; Access is defence in depth |
| WAF per-IP rule | CDN / Edge (dashboard) | — | Owner stop (D-10, D-17) |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| astro | 7.4.14 (installed) | SSR framework | already in `package.json` [VERIFIED: package.json] |
| @astrojs/cloudflare | 14.4.10 (installed) | adapter; exports `./handler` | custom-entry path documented [CITED: docs.astro.build/en/guides/integrations-guide/cloudflare/] |
| better-auth | **1.7.29** (add; exact pin) | email-OTP + sessions on D1 | D-01. Published 2026-11-28 (8 days old at research date, satisfies the 7-day rule by one day; do not bump to a newer release inside this phase). MIT, SLSA provenance attested, `npm audit signatures` clean on the whole spike tree [VERIFIED: npm view + npm audit signatures in /tmp/spike] |
| @cloudflare/vitest-plugin | 1.10.3 (installed) | vitest workerd + local D1 | this is the package the repo uses; the brief's name `@cloudflare/vitest-pool-workers` (0.23.0) is the older name. Peer `vitest ^4.1.0 || ^5.0.0`; repo has vitest 5.1.2; 76 existing tests pass [VERIFIED: ran in /tmp/spike] |
| wrangler | 4.171.0 (installed) | local runtime, migrations, `wrangler types` | rate-limit `delta` needs >= 4.157.0, ratelimits >= 4.36.0 [CITED: developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/] |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| axe-core | 4.14.1 (devDependency, exact) | zero serious/critical gate (UI-SPEC acceptance) | inject into the Playwright page with `bypassCSP: true` on that context only (the site CSP blocks injected scripts). MPL-2.0, dev-only, never shipped. Alternative: keep the repo's "resolve from npx cache" pattern used for `playwright-core` (an axe-core copy is already in `~/.npm/_npx`). Pick one in the plan; pinning is more reproducible |
| playwright-core | not added | rendered gates | existing pattern: resolved from npx cache by `scripts/lib/browser.cjs`; Chromium headless shell is cached at `~/.cache/ms-playwright` [VERIFIED: ls] |
| GeoNames cities15000 + admin1CodesASCII + countryInfo | download at seed time | `cities` table, region labels, ISO country list | CC BY 4.0; not an npm dependency; the generated SQL stays out of scanned paths |

No other runtime dependency. Everything else (scoring, DAL, counters, mail transports, cursor signing) is hand-written TypeScript on Web APIs. Do **not** add a SMTP client, an email library, an ORM, Hono or a UI package.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Better Auth | self-built OTP + session (D-01 fallback) | +about 2 pd; two tables, `crypto.subtle` HMAC, constant-time compare. Only if the spike fails |
| Qboxmail HTTP Send API | SMTP over `cloudflare:sockets` | Port 465 with `connect(host, {secureTransport:'on'})`, or 587 with `secureTransport:'starttls'` then `startTls()`; port 25 is blocked [CITED: developers.cloudflare.com/workers/runtime-apis/tcp-sockets/]. Needs a hand-written SMTP client and holds a socket per send. The HTTP API is simpler and stateless; use SMTP only if the owner has only a Hosting mailbox and accepts its cap (it cannot, see OPS-01) |
| Astro `security.csp` | middleware headers | `security.csp` is stable since 6.0 but writes a `<meta>` element; `frame-ancestors` "is not supported in the `<meta>` element" [CITED: MDN]; it also adds script/style hashes. Middleware is exact parity with `_headers` [VERIFIED: spike] |
| `cookieCache` for sessions | none (read D1 each request) | Cookie cache delays bans and sign-out by its maxAge; D1 reads are cheap on Paid. Keep it off |

**Installation (plan 1):**
```bash
npm install --save-exact better-auth@1.7.29
npm install --save-dev --save-exact axe-core@4.14.1   # optional, see Supporting
npm audit signatures
```

**Version verification (done 2026-12-06):** `npm view better-auth@1.7.29` = latest dist-tag, time 2026-11-28T16:30:57Z, no `postinstall`, integrity `sha512-UuLwvDBfg3dNMNfV8lubu13LNLhLtHMZbUVAn9nkTQ/a2pk+Keto+U7ZXbiP3k98GZ+fYWc/HX8Rv81iA+wGvg==`, provenance `https://slsa.dev/provenance/v1`. Transitive tree (21 packages, all MIT): `@better-auth/core|drizzle-adapter|kysely-adapter|memory-adapter|mongo-adapter|prisma-adapter|telemetry` 1.7.29, `@better-auth/utils` 0.5.1, `@better-fetch/fetch` 1.3.3, `@noble/ciphers` 2.4.0, `@noble/hashes` 2.5.0, `@standard-schema/spec` 1.1.0, `better-call` 1.4.6, `defu` 6.1.7, `jose` 6.3.0, `kysely` 0.29.9, `nanostores` 1.5.5, `rou3` 0.9.2, `set-cookie-parser` 3.2.3, `zod` 4.6.7. Better Auth telemetry defaults to off [CITED: better-auth.com/docs/reference/options]; set `telemetry: { enabled: false }` explicitly.

## Package Legitimacy Audit

Ran `gsd-tools query package-legitimacy check --ecosystem npm better-auth axe-core @better-auth/core kysely`.

| Package | Registry | Age (latest release) | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| better-auth | npm | released 2026-11-28 (8 days) | 21.2M/wk | github.com/better-auth/better-auth | SUS (`too-new` only) | Approved with note: the only reason is release recency; downloads, repo, provenance attestation and clean signatures all pass. Pin exactly, run `npm audit signatures`, then proceed |
| axe-core | npm | released 2026-11-16 (20 days) | 125M/wk | github.com/dequelabs/axe-core | SUS (`too-new` only) | Approved, dev-only, same note |
| @better-auth/core | npm | 2026-11-28 | 21.2M/wk | github.com/better-auth/better-auth | SUS (`too-new` only) | Transitive of better-auth, not installed directly |
| kysely | npm | 2026-11-12 | 33.8M/wk | github.com/kysely-org/kysely | SUS (`too-new` only) | Transitive, not installed directly |

**Packages removed due to SLOP:** none.
**Packages flagged SUS:** better-auth, axe-core (both `too-new` only). The gate text says the planner inserts a `checkpoint:human-verify` before each SUS install. Phase 01's recorded decision is "exact pins plus registry provenance command (no blocking checkpoint in yolo mode)" (`STATE.md`). Recommendation: honour that decision with a non-blocking verification task (`npm view <pkg>@<ver> version dist.integrity` + `npm audit signatures`) rather than a human stop, and say so in the plan. The planner decides.

`postinstall` checked: `npm view better-auth@1.7.29 scripts.postinstall` and `axe-core@4.14.1` return nothing. `[ASSUMED]` tags do not apply: both names come from the Better Auth and Deque documentation, not search results.

## Architecture Patterns

### System Architecture Diagram

```
Browser
  |
  |-- GET /, /remove, /privacy, /terms, /_astro/* ----> Assets binding (static, _headers applies)
  |
  |-- /finder, /finder/*, /admin/*, /api/*  (run_worker_first) ---+
                                                                  v
                                   src/worker.ts  (custom entry)
                                   fetch -> adapter handle()          scheduled(controller) -> cron dispatcher
                                      |                                   |  "*/5 * * * *" drain outbox
                                      v                                   |  "17 3 * * *"  expire, purge, inactivity
                       Astro middleware (src/middleware.ts)               v
                        1. auth.api.getSession -> locals.user          src/lib/cron.ts (pure, DI)  --> D1 + sendMail
                        2. noindex/no-store, CSP + headers on response
                                      |
        +-----------------------------+-------------------------------+
        v                             v                               v
 /api/auth/[...all]            SSR pages (.astro)               /api/finder/* (JSON, POST/GET)
  auth-gate wrapper:            call DAL with viewerId           same-origin + application/json check
   path allowlist                     |                          rate-limit binding + D1 counters
   Turnstile (verifyTurnstile)        v                                |
   18+ check, normalizeEmail    src/lib/dal/*  (ONLY place that       |
   ipBucket + per-email limits   builds finder SQL)                   |
   then auth.handler(request)     filters: season, live, published,   |
        |                         not hidden, no block either way     |
        v                         -> pool (SQL narrowed) -> score.ts  |
 Better Auth (emailOTP)           -> disclose.ts (redacts conflicts)  |
  sendVerificationOTP -> waitUntil(sendMail)                          |
        |                                                             |
        +--------------------------+----------------------------------+
                                   v
                                 D1 (DB): user/session/account/verification (BA), posts, post_contacts,
                                 connections, connection_contacts, blocks, reports, audit, cities,
                                 card_view, rate_counter, email_outbox, tombstone
                                   |
                       sendMail(msg): primary -> (429|5xx|timeout|quota) -> fallback -> stub in dev/test
                          qbox (fetch https://delivery.qboxmail.com/v1/send)   cf (env.EMAIL.send)   stub
```

### Recommended Project Structure

```
src/
  worker.ts                 # custom entry: fetch -> handle(); scheduled -> runCron (thin, untested glue)
  middleware.ts             # session -> locals; mirror _headers on every SSR response
  lib/
    auth.ts                 # betterAuth singleton (env from cloudflare:workers)
    auth-gate.ts            # DI wrapper: allowlist, Turnstile, 18+, limits, then auth.handler
    mail.ts                 # sendMail(), transports, failover, OTP + request templates
    limits.ts               # hit(db,key,window,max) exact counters + binding adapter
    dal/                    # the only finder SQL: posts, feed, connections, blocks, reports, admin
    score.ts                # pure directional scoring
    disclose.ts             # pure redaction to view models
    cities.ts               # normalise + prefix query
    cursor.ts               # HMAC-signed opaque cursor
    cron.ts                 # runCron(env, ctx, cron) pure with DI
  pages/finder/*.astro      # SSR, prerender = false
  pages/admin/reports.astro
  pages/api/auth/[...all].ts
  pages/api/finder/*.ts
  scripts/finder.ts         # dialogs, typeahead, OTP step swap, draft
migrations/
  0002_auth.sql             # BA DDL as generated by compileMigrations() (non-STRICT)
  0003_finder.sql ...       # STRICT tables, no brand mark in any name
scripts/seed-cities.py      # downloads GeoNames, writes seed/cities.sql (gitignored)
test/                       # vitest workerd
```

### Pattern 1: Custom Worker entry with cron

**What:** `main` points at `./src/worker.ts`; it imports `handle` from `@astrojs/cloudflare/handler` and adds `scheduled`. Cron logic lives in a pure module so vitest can test it without Astro's virtual modules (importing `src/worker.ts` in vitest fails because `handle` pulls `virtual:astro-cloudflare:config`).
**When to use:** always for this phase (D-06).
**Example (built and run in the spike):**
```ts
// Source: docs.astro.build/en/guides/integrations-guide/cloudflare/ (custom entrypoint) + spike
import { handle } from '@astrojs/cloudflare/handler';
import { runCron } from './lib/cron';
export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => handle(req, env, ctx),
  scheduled: (c: ScheduledController, env: Env, ctx: ExecutionContext) => { ctx.waitUntil(runCron(env, c.cron)); },
} satisfies ExportedHandler<Env>;
```
`wrangler.jsonc` changes: `"main": "./src/worker.ts"`, `"triggers": { "crons": ["*/5 * * * *", "17 3 * * *"] }`, `"compatibility_flags": ["nodejs_compat"]` (default-on for compat dates >= 2026-08-04, so this is explicit documentation; the installed plugin source says `compatibilityDate >= "2026-08-04"`), `"send_email": [{ "name": "EMAIL" }]` (no `remote`), `observability` with traces per the Workers best-practices skill, and `run_worker_first` below. The build wrote `triggers.crons` and `main: entry.mjs` into `dist/server/wrangler.json`, and `dist/server/entry.mjs` contains `async scheduled(controller, env, ctx)` [VERIFIED: spike].
**Run it locally:** `wrangler dev --test-scheduled` then `curl "http://127.0.0.1:PORT/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*"` returned 200 [VERIFIED: spike]. Free plan allows 5 cron triggers per account, Paid 1,000 [CITED: developers.cloudflare.com/workers/platform/limits/].
**Test in vitest:** `createScheduledController`, `createExecutionContext`, `waitOnExecutionContext` are exported by `cloudflare:test` in `@cloudflare/vitest-plugin/types` [VERIFIED: types/cloudflare-test.d.ts lines 140-160]. Call `runCron(env, '*/5 * * * *')` with seeded outbox rows and a stub sender.

### Pattern 2: Auth wrapper in front of Better Auth

**What:** `/api/auth/[...all].ts` calls `handleAuth(request, deps)` which (a) matches an exact allowlist, (b) enforces content type, same-origin and body size, (c) normalises the email with `normalizeEmail` and rewrites the body, (d) runs `ipBucket` + per-email binding burst, (e) D1 counters for hour caps, (f) `verifyTurnstile` and `ageConfirmed === true` on the send request, (g) `ageConfirmed === true` again on the verify request, then (h) delegates to `auth.handler(new Request(request, { body }))`.
**Allowlist (anything else is a plain 404):** `POST /api/auth/email-otp/send-verification-otp` (body `type` must equal `"sign-in"`), `POST /api/auth/sign-in/email-otp`, `POST /api/auth/sign-out`. The plugin also mounts `email-otp/check-verification-otp`, `email-otp/verify-email`, `email-otp/request-password-reset`, `email-otp/reset-password`, `forget-password/email-otp` and others [CITED: better-auth.com/docs/plugins/email-otp]; none is needed and `check-verification-otp` is an OTP oracle.
**Why a wrapper and not hooks:** in the spike, returning `false` from `databaseHooks.user.create.before` produced `500` with `TypeError: Cannot read properties of null (reading 'id')` at `better-auth/dist/plugins/email-otp/routes.mjs:418` instead of a clean error. Use the hook only to stamp the time:
```ts
// Source: spike, better-auth 1.7.29 on workerd. ctx.body holds the sign-in body including extra keys.
user: { additionalFields: { ageConfirmedAt: { type: 'string', required: false, input: false } } },
databaseHooks: { user: { create: { before: async (user) => ({ data: { ...user, ageConfirmedAt: new Date().toISOString() } }) } } },
```
(The wrapper has already refused any verify request without `ageConfirmed === true`, so reaching the hook means the box was ticked; the timestamp is server time, never client input.) Verified output: `"ageConfirmedAt":"2026-12-06T20:08:58.304Z"` written for the new user and absent for existing users (hook runs only on create).
**Do not await the send:** Better Auth docs recommend not awaiting the email send "to avoid timing attacks" and to use `waitUntil` on serverless [CITED]. `import { waitUntil } from 'cloudflare:workers'` exists in the workerd pool (exports listed: `DurableObject, ..., env, exports, ..., waitUntil, withEnv...`) [VERIFIED: spike]. Inside `sendVerificationOTP`: `waitUntil(sendMail(...))`.
**Enumeration safety:** `send-verification-otp` with `type: "sign-in"` returned `{"success":true}` for a new address and the same for an existing one [VERIFIED: spike]; unregistered users are signed up automatically on verify unless `disableSignUp` [CITED].

### Pattern 3: Better Auth configuration (the values to start from)

```ts
// Source: spike (all keys exercised) + better-auth.com/docs/reference/options + .../plugins/email-otp
import { env } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,            // explicit: request inference is "not recommended"
  secret: env.BETTER_AUTH_SECRET,          // wrangler secret; .dev.vars locally
  database: env.DB,                        // D1 passed directly [CITED: better-auth.com/docs/concepts/database]
  telemetry: { enabled: false },
  rateLimit: { enabled: false },           // D-01: ours is Rate Limiting binding + D1 counters
  advanced: { cookiePrefix: 'toolify', useSecureCookies: true, ipAddress: { disableIpTracking: true } },
  session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 },   // ASSUMED 90 days; BA default is 7 days
  plugins: [emailOTP({ otpLength: 6, expiresIn: 600, allowedAttempts: 5, storeOTP: 'hashed',
    sendVerificationOTP: async ({ email, otp }) => { waitUntil(sendOtpMail(email, otp)); } })],
});
```
`disableIpTracking: true` stops Better Auth writing `session.ipAddress`/`userAgent` IP into D1 (less personal data to disclose in the privacy notice) and turns off its HTTP rate limiter [CITED: options page]. Our own limiter uses `cf-connecting-ip` through `ipBucket`. `expiresIn: 600` is the shared OTP lifetime that the UI-SPEC (R-13) shows in copy: read the same constant in `site.ts`-adjacent config for both. With `storeOTP: 'hashed'` the stored value is hashed; with a 6-digit space this does not stop offline guessing from a DB leak, so `allowedAttempts` and the per-email send caps are the real protection.
**Migrations:** generate once, commit as `migrations/0002_auth.sql`. `getMigrations(auth.options).compileMigrations()` emitted the following (verbatim, for a config without extra fields). With the `ageConfirmedAt` additional field the `user` table gains one more column, `"ageConfirmedAt" text` (also observed in the spike); regenerate after the final config is fixed:
```sql
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
create index "session_userId_idx" on "session" ("userId");
create index "account_userId_idx" on "account" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");
```
Keep these tables as generated (the `date` column type is not valid in a `STRICT` table); every Toolify-owned table stays `STRICT` like `0001_waitlist.sql`. The CLI cannot reach D1 (docs: "Cloudflare D1 can only be queried through a Cloudflare Worker, so the CLI cannot access it directly"), so generation is a vitest step, not `npx auth migrate`.
**Schema drift guard:** with the tables missing, `wrangler dev` answered every `/api/auth/*` request `500 [ERROR] Database schema mismatch` [VERIFIED: spike]. Add a vitest "parity" test: after the harness applies `migrations/`, `getMigrations(auth.options)` must return empty `toBeCreated` and `toBeAdded`. That catches a Better Auth bump that needs a new column.

### Pattern 4: SSR security headers and routing

**Middleware (verified):** `const res = await next(); res.headers.set('Content-Security-Policy', CSP) ...` with the exact `public/_headers` values, plus `Cache-Control: private, no-store` on `/finder` and `/admin`. The built output served by `wrangler dev` returned the CSP, `X-Content-Type-Options` and `Cache-Control: private, no-store` on `/finder` and on `/api/auth/*` [VERIFIED: spike]. Keep the CSP string in one module and have `smoke.sh` compare it with `public/_headers` (D-12 requires parity; a gate beats memory). Two details seen in the spike: (1) the SSR response was `Content-Type: text/html` with no charset (static assets had `; charset=utf-8`); set `text/html; charset=utf-8` in the middleware; (2) the adapter itself wraps header mutation in try/catch and rebuilds `new Response(body, response)` for immutable headers (`dist/utils/response.js`); do the same in the middleware.
**Do not use `security.csp`:** emits a `<meta>`; `frame-ancestors` not supported in meta [CITED: MDN]; adds hashes; no dev mode support [CITED: docs.astro.build config reference]. Your CSP is `script-src 'self' https://challenges.cloudflare.com; style-src 'self'`, which needs no hashes because there are no inline scripts or styles.
**`run_worker_first`:** `["/api/*", "/finder", "/finder/*", "/admin/*"]`. Verified: with only `/api/*`, `GET /finder` returned `404 Not Found` (the static 404 page; the Worker never ran); with the four patterns it returned 200 through the middleware [VERIFIED: spike]. Patterns support `*` deep match and `!` negation, at most 100 entries [CITED: developers.cloudflare.com/workers/static-assets/binding/]. `smoke.sh` line 62 greps `dist/server/wrangler.json` for the exact JSON `"run_worker_first":["/api/*"]`; change it to the new array (task in the plan).
**Astro CSRF:** `security.checkOrigin` is `true` by default but only checks unsafe requests with no content type or `application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain` [CITED: docs.astro.build config reference]. Plain POST fallbacks (request, report, block, settings) are covered. JSON endpoints are covered by requiring an exact `application/json` content type (a cross-site form cannot send it) as `handleForm` already does, plus Better Auth's own origin check: a POST with `Origin: https://evil.example` got `403 {"code":"INVALID_ORIGIN"}` [VERIFIED: spike].

### Pattern 5: DAL as the only authorization point

Every export takes `viewerId`, builds from one `liveCandidatesSql` fragment (season, `expires_at > ?now`, `published_at <= ?now`, `hidden_at IS NULL`, banned excluded, `NOT EXISTS` block either direction) and returns **view models**, never rows. `disclose.ts` receives the candidate row and the viewer's twin clues, returns `{ value, status }` per clue where `value` is present only for `agrees`. A lint-style test greps `src/pages` and `src/lib/api` for `FROM posts` outside `src/lib/dal`.

### Pattern 6: Exact counters and conditional state changes on D1

Verified in workerd D1 [VERIFIED: spike, `test/d1-spike.test.ts`]: foreign keys enforced (`FOREIGN KEY constraint failed`) and `ON DELETE CASCADE` works; `UPDATE ... WHERE st='pending'` returns `meta.changes` 1 then 0 (the lost-race signal); a failed statement inside `db.batch()` rolls the whole batch back (row count unchanged); `RETURNING` works; FTS5 is available; `sin/cos/asin/radians` work locally but are not needed; `sqlite_version()` is not authorized.
```sql
-- hour cap (key, window start): exact, single statement
INSERT INTO rate_counter(key, window, n) VALUES (?1, ?2, 1)
  ON CONFLICT(key, window) DO UPDATE SET n = n + 1 WHERE n < ?3;      -- changes()=0 means over the cap
-- card quota, once per viewer-candidate-day (R-19), exact because D1 serialises writes
INSERT OR IGNORE INTO card_view(viewer_id, post_id, day)
  SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM card_view WHERE viewer_id = ?1 AND day = ?3) < ?4;
-- connection transition
UPDATE connections SET state='accepted', decided_at=?2 WHERE id=?1 AND state='pending' AND recipient_id=?3;
```
Send the contact snapshot insert in the same `db.batch([...])` as the state change; check `meta.changes` of the first statement and treat 0 as `errors.actionFailed` (the batch is atomic, but the snapshot insert must itself be guarded with `WHERE EXISTS (SELECT 1 FROM connections WHERE id=?1 AND state='accepted')` so a lost race inserts nothing).

### Pattern 7: Rate limiting layers

- **Burst (binding):** `FORM_LIMITER` exists (`limit 10 / 60 s`). Add `OTP_IP`, `OTP_EMAIL`, `POST_WRITE`, `REQUEST_WRITE`, `REPORT_WRITE` namespaces (`namespace_id` is a string of a positive integer, unique per account). Periods are only **10 or 60 seconds**; counts are per Cloudflare location, "approximate", "eventually consistent", "do not combine into one worldwide limit"; calls with `success:false` do not increase the count; `delta` is supported [CITED]. The docs advise against IP addresses as keys because shared IPs over-limit; keep the IP key for OTP only (the project already buckets IPv6 to /64) and key every other limiter by account id.
- **Hour/day (D1 counters):** per-email OTP sends (suggest 5 per hour per email plus 1 per 60 s from the binding), per-IP OTP sends per hour, post creations per day, request sends per day, filter queries per hour (60), card views per day (300, distinct).
- **Local test:** miniflare config `ratelimits: { RL: { namespace_id: '1', simple: { limit: 3, period: 60 } } }` (the `namespace_id` is required; without it the pool fails with `Unexpected options ... namespace_id`). Result in the pool: `[true,true,true,false,false]` for five calls on one key, a second key unaffected, `delta: 3` then one more call returns false [VERIFIED: spike]. Deterministic, so burst tests are real tests, not mocks. Keep dependency-injected fake limiters for the existing handler tests.
- **WAF (owner stop, document only):** Free plan: 1 rule, IP only, 10 s counting and 10 s mitigation; Pro: 2 rules, up to 1 min counting, up to 1 h mitigation; Business: 5 rules; no custom counting expression below Business [CITED: developers.cloudflare.com/waf/rate-limiting-rules/]. So on Free the WAF rule is a coarse burst brake only; the D1 quotas are the real control. Recommend Pro (2 rules: one for `/api/auth/*`, one for `/finder*`), and tell the owner this is a plan choice.

### Pattern 8: Mail

`sendMail(msg, env)` where `msg = { to, subject, text, html?, kind, idempotencyKey? }`. Transports: `stub` (logs `MAIL_STUB {json}` to console and keeps an in-memory array in tests), `qbox`, `cf`. Config vars: `MAIL_PRIMARY` (`qbox|cf|stub`), `MAIL_FALLBACK`. Failover on 429, 5xx, timeout, network error, and Cloudflare `E_DAILY_LIMIT_EXCEEDED` / `E_RATE_LIMIT_EXCEEDED`; never on 4xx validation or `E_RECIPIENT_SUPPRESSED`. OTP mails go out with `waitUntil` (no outbox, no code stored in plain); request notifications go through `email_outbox` (D-14) drained by cron.
**Qboxmail HTTP Send API** [CITED: docs.qboxmail.com/en/api/send-api/send/]: `POST https://delivery.qboxmail.com/v1/send`, header `Authorization: Bearer <Send API token>`, body `{"messages":[{"from":"Toolify <no-reply@toolify.services>","to":["x@y"],"subject":"...","text_body":"...","html_body":"...","headers":{...},"tags":[...],"metadata":{...}}]}`; `202` means accepted for delivery, not delivered. Limits: up to 500 messages per request, 10 requests per second per token, 50 MB payload, `429` with optional `Retry-After`; daily/monthly/yearly quota comes from the Delivery plan and over-quota also returns `429` [CITED: docs.qboxmail.com/en/api/concepts/limits-quotas-suppression/]. Requires a Delivery account, a sending domain with completed DNS verification, and a Send API token (a Management API token does not work). The docs show two base URLs (`delivery.qboxmail.com` in the send reference, `api.qboxmail.com/v1` in one example); the send reference is the one to use, and the plan's first mail task should confirm with the owner's real account at the credentials stop.
**Cloudflare Email Sending** [CITED: developers.cloudflare.com/email-service/]: binding `"send_email": [{ "name": "EMAIL" }]`; `env.EMAIL.send({ from, to, subject, text, html, headers, replyTo })` returns `{ messageId }`; errors are thrown with `code` (`E_DAILY_LIMIT_EXCEEDED`, `E_RATE_LIMIT_EXCEEDED`, `E_SENDER_NOT_VERIFIED`, `E_RECIPIENT_PLAN_RESTRICTED`, `E_RECIPIENT_SUPPRESSED`, `E_DELIVERY_FAILED`, `E_INTERNAL_SERVER_ERROR` and others) [CITED: .../api/send-emails/workers-api/]. Beta, available on Free and Paid, but Free only sends to verified destination addresses; arbitrary recipients need Workers Paid. $0.35 per 1,000 after 3,000 per month included [CITED: .../platform/pricing/]. 50 recipients per message, 25 MiB. The daily account quota is **not published** ("conservative daily quota that rises over time"; limit increase via a form) [CITED: .../platform/limits/]. Domain onboarding writes MX, SPF and DKIM TXT records on `cf-bounce.<domain>` plus DMARC on `_dmarc.<domain>` if absent, and requires Cloudflare DNS [CITED: .../get-started/send-emails/]. **Local:** without `remote`, `wrangler dev` runs a local simulator: the binding returned `{"messageId":"<...@toolify.services>"}` and wrote the message text to `.wrangler/tmp/email/<id>/email-text/<messageId>.txt` with no credentials and no delivery [VERIFIED: spike]. Do not set `remote: true` (it needs a Cloudflare login; D-17). The rendered E2E harness can read the OTP from that file or from the `MAIL_STUB` console line.
**OTP body:** last line `@toolify.services #123456` (UI-SPEC sign-in contract). Plain `text` plus `html`.

### Pattern 9: City typeahead and GeoNames

Measured on the file downloaded 2026-12-06: `cities15000.zip` 3,370,295 bytes (8.5 MB unzipped), **34,267 rows**, 244 countries (largest: IN 3,788, US 3,413, BR 2,378, CN 2,123, JP 1,300), 19 tab-separated columns (geonameid, name, asciiname, alternatenames, latitude, longitude, feature class, feature code, country code, cc2, admin1, admin2, admin3, admin4, population, elevation, dem, timezone, modification date) [VERIFIED: download + readme.txt]. The readme calls it "about 25,000 records"; the real count today is 34k, so do not hard-code a row count in a gate except as a lower bound. Licence: Creative Commons Attribution 4.0; the readme gives no required attribution wording [CITED: download.geonames.org/export/dump/readme.txt], so the UI-SPEC credit "City data © GeoNames, CC BY 4.0." with a link to geonames.org is the recorded wording (counsel may refine).
**Seed table (own columns only, no alternate names):** `cities(geoname_id INTEGER PRIMARY KEY, cc TEXT, name TEXT, name_norm TEXT, region TEXT, lat REAL, lon REAL, population INTEGER) STRICT` + `CREATE INDEX cities_cc_name ON cities(cc, name_norm)`. `name_norm` = NFKD, strip combining marks, lowercase, collapse spaces of `asciiname`-equivalent text; normalise the typed query identically. `region` from `admin1CodesASCII.txt` (151,571 bytes) keyed `CC.admin1`. Loaded with 100-row `INSERT OR REPLACE` statements (~8 KB each, far below the 100 KB statement limit): 2.7 MB SQL, `wrangler d1 execute DB --local --file=...` took 2.3 s, resulting local DB about 3.4 MB [VERIFIED: spike]. Prefix query plan: `SEARCH ct USING COVERING INDEX ct_idx (cc=? AND name>? AND name<?)` for both `LIKE 'lis%'` (with a NOCASE column) and a `>= 'lis' AND < 'lit'` range [VERIFIED: EXPLAIN QUERY PLAN]; use the explicit range with the upper bound built by incrementing the last char. FTS5 is available but not needed. Remote load is `wrangler d1 execute DB --remote --file=seed/cities.sql` (owner stop, after `d1 create`).
**Keep the seed out of the brand scanner and out of `migrations/`:** (a) `migrations/` is replayed by vitest for every test file, so 34k rows would slow all tests and Rule A scans it; (b) one alternate-name entry ("Naspoti", Mbombela) matches the brand prefix and would fail Rule A; dropping alternate names leaves zero hits in `name`/`asciiname` [VERIFIED: grep]. Put the generated SQL in a gitignored `seed/` directory (not in the check-brand scan set `src public migrations scripts test package.json ...`), commit only `scripts/seed-cities.py` (contains no data) and a recorded sha256 of the source zip.
**Distance (60 km):** do it in TypeScript (haversine, R = 6371.0088 km) on the candidate's and viewer's `lat/lon` joined from `cities` by `geoname_id`. Barcelona-Badalona computes to 10.0 km, so the plan's fixture agrees [VERIFIED: computed]. D1 math functions work locally but are not documented here for production, so do not depend on them. Free-text city: store `city_text_norm` (same normaliser) and match by equality only.
**Country list:** `Intl.supportedValuesOf('region')` does not exist (only calendar, collation, currency, numberingSystem, timeZone, unit). Generate `src/config/countries.ts` (ISO alpha-2 codes) from GeoNames `countryInfo.txt` in the seed script and label with `Intl.DisplayNames('en', { type: 'region' })`; `Intl.DisplayNames` (`PT` -> Portugal, `TR` -> Türkiye), `Intl.Collator`, `Intl.RelativeTimeFormat` and `Intl.DateTimeFormat` all work in workerd [VERIFIED: spike].

### Pattern 10: Ranking pool and cursor

SQL narrowing returns only the columns scoring needs; scoring and redaction are pure TS; tiers (mutual, one way, country only) then within-tier score then `post_id` for a total order. The opaque cursor is `base64url(JSON{tier,score,id}) + '.' + HMAC-SHA256(secret)` (new secret `CURSOR_HMAC_KEY`); a tampered cursor returns page 1, never an error that leaks structure. Because ranking recomputes every read, a cursor is a position in a total order, not a stored page. Risk: the pool for a large country is large. Cap the SQL pool (suggest 5,000 rows) and benchmark the pure scorer in Node with 20,000 fixtures during plan 1 (a bench script, not a vitest assertion: workerd clocks are coarse). Select only needed columns to stay far from the 50 MB result-size limit and 128 MB memory [CITED: D1 limits, Workers limits].

### Anti-Patterns to Avoid

- **Hooks as gates:** an aborted Better Auth create hook is a 500, not a rejection (spike). Gate in the wrapper.
- **Exposing all plugin endpoints:** allowlist paths; require `type: "sign-in"`.
- **Better Auth cookie cache:** delays bans and sign-out.
- **Contacts joined live after acceptance:** a later-added field (a new phone note) would be shared retroactively. Snapshot (resolution 2).
- **Importing `src/worker.ts` in vitest:** pulls Astro virtual modules; test `runCron` and the DAL instead.
- **`remote: true` on `send_email`:** needs credentials, breaks D-17.
- **A second table scan per card for disclosure:** build the viewer's twin-clue object once per request.
- **Putting `cities` seed in `migrations/`:** slows every test file, trips brand Rule A.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| OTP issue/verify, attempts, expiry, session cookie signing | custom crypto and tables | Better Auth email-OTP (spike-gated) | attempts, hashed OTP, signed cookie, sign-out clearing all verified; hand-rolled is only the D-01 fallback |
| CSRF/origin check on auth routes | custom origin logic | Better Auth's own check + exact `application/json` | verified `INVALID_ORIGIN` 403 |
| Turnstile verification | new verifier | `src/lib/turnstile.ts` `verifyTurnstile` | fail-closed, hostname allowlist, already tested |
| Email normalisation, IP bucketing, JSON headers | new helpers | `normalizeEmail`, `ipBucket` from `src/lib/waitlist.ts` (extract if needed, keep behaviour) | frozen behaviour with tests |
| Country names, relative times, dates, collation | tables of strings | `Intl.*` in workerd | verified present |
| City search | FTS or an external API | indexed prefix range on `name_norm` | covering index, no extra moving part |
| Cron plumbing | queues or Workflows | Cron Triggers + `scheduled()` | D-06; volume is small |
| Per-hour limits | the Rate Limiting binding | D1 conditional upsert | binding is 10/60 s, approximate |
| Cursor integrity | storing server-side cursors | HMAC-signed stateless cursor | no table, no totals |
| Accessibility testing | a bespoke checker | axe-core in the Playwright harness | UI-SPEC acceptance names axe |
| SMTP | a hand-rolled SMTP client over sockets | the HTTP Send API / Cloudflare binding | no protocol code, no held sockets |

**Key insight:** the risky parts are authorization and disclosure, not libraries. Concentrate hand-written code in the DAL, `disclose.ts` and `score.ts` (pure, DI, testable) and let platform pieces carry the rest.

## Runtime State Inventory

Not a rename or migration phase. Omitted. One adjacent item the planner must handle: `smoke.sh` runs `rm -rf .wrangler/state` then `wrangler d1 migrations apply DB --local`; the new migrations must apply cleanly there and the `cities` seed must be loaded by a separate step in smoke (not part of `migrations/`).

## Common Pitfalls

### Pitfall 1: Auth tables missing or drifted
**What goes wrong:** every `/api/auth/*` returns 500 `Database schema mismatch` [VERIFIED].
**Why:** Better Auth validates its schema at runtime.
**How to avoid:** `0002_auth.sql` generated from `compileMigrations()`, a parity vitest, and `npm run db:local` before `wrangler dev` (already in `preview`). A Better Auth version bump re-runs the parity test.
**Warning signs:** 500 with empty body on `/api/auth/ok`.

### Pitfall 2: Static asset router answers before the Worker
**What goes wrong:** `/finder` is a 404 in production while it works in `astro dev`.
**How to avoid:** `run_worker_first` includes `/finder`, `/finder/*`, `/admin/*`; smoke asserts it on the built `dist/server/wrangler.json`.

### Pitfall 3: Turnstile token is single-use, but "Send a new code" has no widget
**What goes wrong:** the UI-SPEC step 2 swaps the panel body (including the Turnstile slot), so a resend has no fresh token and `verifyTurnstile` fails closed.
**How to avoid:** `[ASSUMED]` recommended default: keep the Turnstile slot outside the swapped region, call `turnstile.reset()` on "Send a new code" and submit when the new token callback fires; the server still enforces the 60 s per-email cooldown. Alternative: a D1 "resend credit" row created by a verified first send (max 3 resends, 10 min). Planner picks; flag as Open Question 2.

### Pitfall 4: OTP brute force through resend
**What goes wrong:** 6 digits and 5 attempts per code means a patient attacker requests new codes. 
**How to avoid:** per-email D1 hour cap (suggest 5 sends/hour) plus a per-email verify-failure counter that locks for a period; Better Auth `allowedAttempts` is per code only.

### Pitfall 5: Session cost and write amplification
**What goes wrong:** `getSession` on every SSR request reads D1; session refresh writes every `updateAge`.
**How to avoid:** accept 1 to 2 reads per request (cheap on Paid: 25 billion rows read per month included); `updateAge` one day. Do not enable cookie cache.

### Pitfall 6: Free-plan limits break launch
**What goes wrong:** Workers Free is 10 ms CPU per request and 100,000 requests per day; D1 Free is 100,000 rows written per day and 500 MB; Email Sending on Free reaches only verified addresses [CITED]. 
**How to avoid:** Workers Paid is a hard requirement. OWNER STOP, listed below.

### Pitfall 7: Cursor and totals leak
**What goes wrong:** a stable numeric offset or "N results" reveals pool size.
**How to avoid:** signed cursor over the ranking key; no count anywhere in HTML, JSON or headers; disclosure test greps for digits next to "match".

### Pitfall 8: Contacts revealed retroactively or after a block
**How to avoid:** snapshot rows in `connection_contacts` created at request time (sender) and accept time (recipient); DAL returns them only when `state='accepted'`, viewer is a party and no block exists; block, either account deletion, or hard delete cascades them. Add a test that a later contact edit does not change an accepted connection's details.

### Pitfall 9: Brand scanner traps
**What goes wrong:** Rule A rejects any column, key or file name containing the prefix, including seed data. Verified probes: string value `'Joined Spotify'` in `src/config/site.ts` passes (`BRAND OK (251 source, 219 built)`); `CREATE TABLE t (joined_spotify TEXT)` in `migrations/` fails `A migrations/9999_probe.sql:1`; an object key `spotifyLabel` in `site.ts` fails Rule B [VERIFIED: ran check-brand.sh on a copy].
**How to avoid:** identifiers `joined_month`/`joined_year`; the visible label only as a copy value; drop GeoNames alternate names; no finder `.astro` file contains the word (copy via `site.ts`).

### Pitfall 10: In-memory test state hides real behaviour
**What goes wrong:** `import { env } from 'cloudflare:workers'` singletons (Better Auth) share one D1 per test file; tests that rely on empty tables interfere.
**How to avoid:** the harness already applies migrations per file; add `afterEach` truncation helpers for finder tables or unique ids per test.

### Pitfall 11: SSR JSON and HTML must not diverge from the disclosure rule
**How to avoid:** disclosure tests run on both the DAL view model (vitest) and the rendered HTML/JSON of `wrangler dev` (rendered gate), with a sentinel conflicting value (for example a unique token in the seeded candidate's clue) that must be absent from every response byte.

### Pitfall 12: Plus-addressing and alias accounts
**What goes wrong:** one human can mint many accounts (`a+1@x`), sidestepping one-post-per-account.
**How to avoid:** accept the residual (stripping aliases harms real users); Turnstile, per-IP caps and the post-create D1 counter are the controls. Record it in the DPIA/abuse notes.

## Code Examples

### Rate-limit binding in miniflare (verified)
```ts
// vitest.config.ts miniflare block. Source: spike; namespace_id required.
ratelimits: { OTP_EMAIL: { namespace_id: '2001', simple: { limit: 1, period: 60 } } },
```

### Scheduled handler test
```ts
// Source: @cloudflare/vitest-plugin types (cloudflare-test.d.ts) + Pattern 1
import { env, createScheduledController, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { runCron } from '../src/lib/cron';
it('drains the outbox at most once per recipient per hour', async () => {
  const ctx = createExecutionContext();
  const c = createScheduledController({ scheduledTime: Date.now(), cron: '*/5 * * * *' });
  await runCron({ ...env, MAIL_PRIMARY: 'stub' } as Env, c.cron);
  await waitOnExecutionContext(ctx);
  // assert outbox rows + stub sender calls
});
```

### Wrapper skeleton
```ts
// src/lib/auth-gate.ts (shape only; deps injected like FormDeps)
export async function handleAuth(request: Request, d: AuthDeps): Promise<Response> {
  const path = new URL(request.url).pathname;
  const route = ROUTES[`${request.method} ${path}`];          // exact allowlist, else 404
  if (!route) return new Response(null, { status: 404 });
  // content-type, size, JSON parse, normalizeEmail -> rewrite body
  // send: limiter(ipBucket) + limiter(email) + D1 hit(email,hour,5) + verifyTurnstile + ageConfirmed===true
  // verify: limiter(ipBucket) + ageConfirmed===true + D1 failure counter
  return d.authHandler(new Request(request, { body: JSON.stringify(rewritten) }));
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@cloudflare/vitest-pool-workers` | `@cloudflare/vitest-plugin` (`cloudflareTest`) | by 2026-12 (repo already uses it; pool-workers last published as 0.23.0) | use the repo's plugin; same `cloudflare:test` helpers |
| `nodejs_compat` flag required | default-on for compatibility dates >= 2026-08-04 | 2026-08-04 (per installed plugin source) | still declare it explicitly; Better Auth loads `node:async_hooks` via `process.getBuiltinModule` |
| Workers `waitUntil` only on `ctx` | `waitUntil` also exported from `cloudflare:workers` | observed in workerd pool | usable inside library callbacks (Better Auth `sendVerificationOTP`) |
| Cloudflare Email Routing only | Email Sending (Workers binding, beta) | 2025 (beta) | overflow provider without API keys |
| `security.csp` experimental | stable since Astro 6.0.0 | 2026 | exists, still wrong for this CSP (meta only) |

**Deprecated/outdated:** the pre-Workers research (`pre-workers/02-RESEARCH.md`): Supabase Auth, RLS and RPCs, pg_cron, Vercel WAF, Resend/SES cost model, 7-day backups, `messages/en.json`, `joined_spotify`, `season_closes_at`. Do not reuse.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Effort re-estimate of about 26 person-days (range 22-32) for 1A on Workers | Effort re-estimate | Schedule; owner may expect 9.5 pd. Needs owner acknowledgement |
| A2 | 1.3 OTP mails per signup (resends, returning users) and 20% of a day's mail in the peak hour | Mail capacity | Capacity table shifts; recommended plan size may be too small or large |
| A3 | Session lifetime 90 days with 1-day refresh as "long-lived" | Pattern 3 | Owner may want another length; privacy text must match |
| A4 | Hour caps: 5 OTP sends per email per hour; 60 s resend; 5 verify attempts per code | Pattern 7 | Too tight blocks real users on a slow inbox; too loose weakens brute-force resistance |
| A5 | Turnstile resend approach (reset widget outside the swapped panel) | Pitfall 3 | UX or security gap; planner may prefer resend credits |
| A6 | Contact snapshot at request and accept time | Resolution 2 | Differs from UI-SPEC wording only slightly ("Shared with you on {date}" already implies it); owner may prefer live contacts |
| A7 | Qboxmail Delivery quota and rate details beyond the published 10 req/s per token (per-hour, per-day) are unknown | OPS-01 | Documentation shows plan-based quota only; confirm at the credentials stop. This is an absence of published numbers, not a confirmed absence of limits |
| A8 | Workers Paid is $5/month and Time Travel retention follows plan | Cost | Cost model off by a few dollars; retention is cited, price is from memory |
| A9 | First-deploy Worker startup time with Better Auth stays under the 1 s limit | Spike | Deploy fails or cold starts slow; checked locally (first request about 110 ms in `wrangler dev`) but production startup is only measured at the owner's first deploy |
| A10 | `TOO_MANY_ATTEMPTS` behaviour at the configured `allowedAttempts` | Spike P2 | Documented, not exercised by me; the spike must test it |
| A11 | Cloudflare Email Sending can absorb OTP overflow in a spike | OPS-01 | New-account daily quota is unpublished; a limit-increase request is needed before launch |
| A12 | SQL pool cap of 5,000 and scoring CPU well within limits | Pattern 10 | Needs the Node benchmark; ranking fidelity changes if capped |

## Resolutions of the UI-SPEC planner assumptions

1. **Expired-post renewal versus `UNIQUE(user_id, season)` (recommended default: replace in one batch).** "Post again" (and "write a new post" after Delete) runs `db.batch([DELETE FROM posts WHERE user_id=? AND season=? AND (expires_at <= ? OR deleted), INSERT INTO posts ...])`. A live post is never replaced (the unique key still blocks a second live post, and Edit is the path). Reasons: it keeps `UNIQUE(user_id, season)`; it hard-deletes the expired row earlier than the D-06 limit (less data held, not more); a fresh handle, `expires_at = now + 60 days` and `published_at = now + 10 min` are issued; blocks, reports and connections are keyed by user, not by post, so none is lost. Guard churn with a D1 counter (suggest 3 creates per day per account) and the existing burst limiter. Deleting a post uses the same row delete, and "Requests waiting on it are cancelled" is satisfied because pending requests show `No longer available` when the counterpart has no live post (a read-time join, no cascade needed).
2. **Do connections outlive posts (recommended default: yes, via snapshots).** R-11 stands. Key `connections` by `UNIQUE(user_lo, user_hi)` (D-04), not by post id. Store the contact details each side agreed to as immutable rows in `connection_contacts(connection_id, side, kind, value)`: the sender's at request time (so the request dialog's "What they'll see if they accept" stays true even if they edit the post afterwards), the recipient's at accept time. Visible only when `state='accepted'`, viewer is a party and no block exists; cascade on connection delete; block and account deletion delete them. Post expiry or deletion does not touch them. Decline is final per user pair for the life of both accounts. Shown date "Shared with you on {date}" is `decided_at`.
3. **Does check-brand accept "Joined Spotify" (recommended default: yes, as a copy value).** Probed on a copy: the string value passes (`BRAND OK`); identifiers must be `joined_month` and `joined_year`; no key or file may contain the prefix. The fallback `Joined` is not needed. Keep UI-SPEC R-25 as written, minus its fallback.

## Open Questions (RESOLVED)

1. **Which Qboxmail product does the owner hold or intend to buy?** RESOLVED for planning: OWNER STOP 1. Plan 02-02 builds the `qbox` (HTTP Send API) and `cf` transports with failover behind `MAIL_PRIMARY`/`MAIL_FALLBACK`, so the owner's product choice is configuration only; `check-predeploy.sh` (02-17) refuses the stub sender at deploy.
   - Known: Hosting mailbox SMTP is 250 messages per 24 h per account, raisable to 1,000/2,000/5,000 by plan, 5 messages per second, newsletters not allowed, transactional allowed [CITED: docs.qboxmail.com/en/features/smtp-policy]. Delivery product has the HTTP API and its own plans.
   - Unclear: the owner's account type and the Delivery plan.
   - Recommendation: see OWNER STOP 1; build `qbox` (HTTP) and `cf` transports behind `MAIL_PRIMARY` so the owner's choice is a config switch.
2. **Resend and Turnstile (Pitfall 3).** Recommendation: widget reset; planner may choose resend credits. RESOLVED: widget reset. Plan 02-03 keeps Turnstile outside the swapped sign-in region and calls `turnstile.reset()` on each resend; no resend credits.
3. **"Usually listens" labels and reciprocity** stay as recorded UI-SPEC defaults (R-01, R-02); the owner checks `references/` before launch. RESOLVED: plan 02-04 stores listens as keys (labels live in copy, so a label change needs no migration) and the copy never claims reciprocity; the label check is an owner item in the 02-15 shot review.
4. **Cloudflare Email Sending daily quota** for a new account is unpublished; file the limit-increase request early (owner action). RESOLVED: owner action recorded in 02-02 `user_setup`; the code caps exposure with the global hourly OTP ceiling (`OTP_GLOBAL_HOURLY_MAX`, 02-02) and fails over only on retryable errors.
5. **Moderator allowlist storage.** `MODERATOR_EMAILS` as a var versus secret; recommend a secret (it is a list of personal addresses). RESOLVED: secret. Plan 02-16 names it in the `wrangler.jsonc` secrets comment and its `user_setup`, with a fake vitest binding and never in `vars`; 02-17 adds the fake to `.dev.vars.example`; 02-12 reads it through `isModerator`.
6. **Hash for the abuse tombstone.** Use HMAC-SHA256 with a dedicated secret (`TOMBSTONE_HMAC_KEY`), not a bare SHA-256: low-entropy email addresses are guessable offline. RESOLVED: HMAC-SHA256 with `TOMBSTONE_HMAC_KEY` and domain separation (`tomb:` for tombstones and reported addresses in 02-11, 02-12 and 02-20; `rl:` for rate-limit keys in 02-05).

## OWNER STOPS surfaced by this research (new or sharpened; none decided here)

1. **Mail capacity (OPS-01, D-03).** Qboxmail Hosting mailbox SMTP cannot carry launch: even its maximum paid tier (5,000 per day) is below the base case (7,000 signups, at least 7,000 OTP mails). Recommendation: (a) use Qboxmail **Email Delivery** through its HTTP Send API as primary, plan sized to the month (50,000 messages at EUR 20 per month for the base month; 100,000 at EUR 40 if the 70k spike is plausible; extra messages come in 1,000-message packs that do not expire; the Free plan is 5,000 per month, too small) [CITED: qboxmail.com/?p=10067]; or (b) if the owner stays on a Hosting mailbox, make **Cloudflare Email Sending the primary** for OTP and request mail and keep Qboxmail for human mailboxes (the D-03 fallback wording). Overflow cost reference: Cloudflare Email at $0.35 per 1,000 after 3,000 included, so about 9,100 mails (base) cost about $2.1 and about 91,000 mails (spike) about $30.8 (computed from the cited price and assumption A2). Do not switch without owner approval.
2. **Workers Paid plan.** Required (Free: 10 ms CPU, 100,000 requests per day; D1 Free 100,000 writes per day; Email Sending to arbitrary recipients). Also what makes D1 Time Travel 30 days.
3. **Better Auth secret and URL.** `BETTER_AUTH_SECRET` (and `CURSOR_HMAC_KEY`, `TOMBSTONE_HMAC_KEY`, `QBOX_SEND_TOKEN`, `DISCORD_WEBHOOK_URL`, `MODERATOR_EMAILS`) are `wrangler secret put` actions (needs login). Locally, `.dev.vars.example` carries obviously fake values.
4. **DNS for mail.** SPF/DKIM/DMARC for whichever providers are active (Qboxmail Delivery's own records; Cloudflare's `cf-bounce` MX/SPF/DKIM and `_dmarc`); toolify.services must be on Cloudflare DNS for Cloudflare Email Sending.
5. **WAF plan tier** (Free 1 rule at 10 s, Pro 2 rules), Cloudflare Access for `/admin/*`, budget alerts, Discord webhook, named moderators, counsel items (unchanged from D-17).
6. **First deploy check:** record the Worker startup time printed by `wrangler deploy` (limit 1 s) and run the migration list plus the `cities` seed remotely.

## Better Auth spike for plan 1 (pass and fail criteria)

**Where:** plan 1, first task, timeboxed to half a day, on the phase branch, committed only if it passes. **Evidence already gathered in `/tmp`** (so the odds are good): items marked (done) were observed this session on 1.7.29.

| # | Check | How | Pass |
|---|-------|-----|------|
| P1 | OTP sign-in end to end on workerd + D1 | vitest in the existing pool: send, wrong code, right code, `get-session` via `auth.api.getSession`, sign-out | (done) wrong -> 400 `INVALID_OTP`; right -> 200 with `Set-Cookie: __Secure-toolify.session_token=...; HttpOnly; Secure; SameSite=Lax`; sign-out clears `session_token`, `session_data`, `dont_remember` |
| P2 | Attempt cap | 6 wrong codes against one OTP with `allowedAttempts: 5` | 6th returns code `TOO_MANY_ATTEMPTS` (not yet run: A10) |
| P3 | Schema parity | after `applyD1Migrations`, `getMigrations(auth.options)` | `toBeCreated` and `toBeAdded` empty |
| P4 | Build + size tripwire | `astro build`, `wrangler deploy --dry-run --config dist/server/wrangler.json --outdir <tmp>` | (done) Total Upload 2054.93 KiB, gzip 469.03 KiB; tripwire: fail above 1,500 KiB gzip (no compressed limit exists, only 64 MiB uncompressed [CITED: Workers limits]) |
| P5 | Real runtime through the adapter | `wrangler dev` (root config, not `--config dist/server/...`, so local D1 state matches `db:local`) | (done) `/api/auth/ok` 200 (first request about 110 ms, then about 8 ms); POST with `Origin: https://evil.example` -> 403 `INVALID_ORIGIN` |
| P6 | Wrapper rejects before Better Auth | unit tests with a fake `authHandler` | missing `ageConfirmed`, bad Turnstile, wrong `type`, unlisted path: refused, `authHandler` never called |
| P7 | Non-blocking send | `waitUntil` in `sendVerificationOTP`; response time unchanged when the sender is slow | send response returns before the stub resolves |
| P8 | Custom entry | build with `main: ./src/worker.ts`, `wrangler dev --test-scheduled` | (done) `/cdn-cgi/handler/scheduled?cron=...` returns 200; `scheduled` present in `dist/server/entry.mjs` |

**Fail triggers (any one, after a fair half-day attempt):** P1 or P3 cannot be made to pass on D1 without patching the library; P4 above the tripwire for a reason that cannot be tree-shaken; Better Auth requires a runtime API workerd lacks. **Action on fail:** invoke the D-01 fallback: `otp_challenge(email_norm, code_hmac, expires_at, attempts, created_at)` and `session(id_hmac, user_id, expires_at, created_at)` (two tables), HMAC-SHA256 with `crypto.subtle`, constant-time comparison, a `__Host-toolify_session` cookie, reusing `normalizeEmail` and `ipBucket`; the wrapper, quotas, middleware and DAL are unchanged because they only need "who is the viewer". Added effort about 2 pd. Production startup time (A9) is verified at the first deploy, not in the spike; record it in the owner-stop checklist.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build, tests | yes | v26.13.1 (engines `>=22.23.4`) | none needed |
| npm | installs | yes | 11.20.0 | none needed |
| wrangler | local runtime, migrations, types | yes | 4.171.0 (local `node_modules`) | none |
| workerd via vitest plugin | tests | yes | miniflare `5.20261201.0-beta` bundled with plugin 1.10.3 | none |
| Chromium headless shell | rendered gates | yes | `chromium_headless_shell-1248` in `~/.cache/ms-playwright` | `CHROMIUM_EXE` |
| playwright-core | rendered gates | yes (npx cache) | resolved at runtime | `PLAYWRIGHT_CORE` |
| Python | gate scripts (`copy-freeze.py`, `art-crops.py`, seed script) | yes | 3.14.4 (use `python3 -I`) | none |
| Cloudflare login | deploy only | not used | n/a | owner stop (D-17) |
| Qboxmail account, Turnstile prod keys, D1 database id | deploy | no | n/a | stub senders, test keys, zero-UUID `database_id` in config (as today) |
| Network to download.geonames.org and npm | seed, installs | yes | n/a | none |

**Missing dependencies with no fallback:** none for local build and test. Deploy items are owner stops.

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest 5.1.2 + `@cloudflare/vitest-plugin` 1.10.3 (workerd, local D1, miniflare ratelimits) |
| Config file | `vitest.config.ts` (add `ratelimits`, optional `compatibilityFlags: ['nodejs_compat']`, `testTimeout`) |
| Quick run command | `npx vitest run test/<file>.test.ts` |
| Full suite command | `npm test` then `bash scripts/smoke.sh` |
| Rendered gates | `bash scripts/glass-suite.sh --wave B --routes ...` (extend with finder routes), new `scripts/finder-e2e.cjs` (Playwright, real OTP flow via stub, axe), `bash scripts/check-brand.sh`, `python3 -I scripts/copy-freeze.py`, `node scripts/layout-stripes.cjs` |

Pages cannot be imported in vitest (Astro virtual modules), so: pure libs and handlers by vitest; rendered behaviour by `wrangler dev` scripts. The E2E session fixture is the real flow, not a forged cookie: POST send -> read the OTP from the `MAIL_STUB` line in the wrangler log (or the simulator's `.wrangler/tmp/email/.../email-text` file) -> POST `sign-in/email-otp` -> reuse `Set-Cookie`. Add a predeploy check that fails if the deploy config sets `MAIL_PRIMARY=stub`.

### Phase Requirements to Test Map

| Req / Decision | Behavior | Test Type | Automated Command | File Exists? |
|----------------|----------|-----------|-------------------|-------------|
| D-01 / FIND-01 | OTP flow, cookie name, attempts, schema parity | vitest workerd | `npx vitest run test/auth.test.ts` | Wave 0 |
| D-02 / SAFE-01 | wrapper: allowlist, Turnstile fail-closed, 18+ required on send and verify, `type` only sign-in, timestamp server-set | vitest (fake auth handler) + one real-BA test | `npx vitest run test/auth-gate.test.ts` | Wave 0 |
| D-03 / OPS-01 | `sendMail` failover matrix (429, 5xx, timeout, quota code, 4xx no failover), stub, OTP last line format | vitest | `npx vitest run test/mail.test.ts` | Wave 0 |
| D-04 / SAFE-01 | every DAL export excludes expired, unpublished, hidden, banned, blocked (both directions); no `FROM posts` outside DAL | vitest + grep test | `npx vitest run test/dal.test.ts` | Wave 0 |
| D-04 / FIND-05 | concurrent accept/decline: exactly one wins; repeat after decline blocked; accepted contacts snapshot; block removes details | vitest (`Promise.all` against D1) | `npx vitest run test/connections.test.ts` | Wave 0 |
| D-05 / BRAND-01 | schema has typed clue columns, `UNIQUE(user_id, season)`, no brand mark in migrations | vitest + `check-brand.sh` | `bash scripts/check-brand.sh` | exists |
| D-06 / DATA-01 | read-time expiry; cron deletes at expiry + 30 d; tombstone purge at 30 d; inactivity 12 months; outbox drain | vitest with `createScheduledController` | `npx vitest run test/cron.test.ts` | Wave 0 |
| D-07 / DATA-01 | REQUIREMENTS and privacy text say 30 days | vitest text assertion | `npx vitest run test/legal.test.ts` | Wave 0 |
| D-08 / FIND-03 | scoring: Barcelona-Badalona agrees, 61 km does not, free text exact only, one-way vs mutual, tier order, total order tie-break | vitest (pure) | `npx vitest run test/score.test.ts` | Wave 0 |
| D-09 / FIND-02, FIND-03 | conflicting sentinel absent from DAL view models and from rendered HTML/JSON; preview JSON has exactly 3 cards with only handle and hour | vitest + rendered probe | `npx vitest run test/disclose.test.ts`; `bash scripts/smoke.sh` section | Wave 0 |
| D-10 / ABUSE-01 | binding bursts (miniflare), hour counters, 300 distinct cards/day, 60 filters/hour, flag on repeat, cursor tamper, no totals | vitest | `npx vitest run test/limits.test.ts test/quota.test.ts test/cursor.test.ts` | Wave 0 |
| D-11 / FIND-01 | cities prefix query returns at most 8, accent-insensitive, plan uses index; seed script produces 34k rows (>= 30,000); attribution present on finder | vitest + script check | `npx vitest run test/cities.test.ts`; `python3 -I scripts/seed-cities.py --check` | Wave 0 |
| D-12 | headers on SSR equal `public/_headers`; `run_worker_first` array in built config; `/finder` not 404; noindex on gated routes; one `h1` | smoke (extended) | `bash scripts/smoke.sh` | exists, extend |
| D-13 / QUAL-01 | finder markup has no `data-form`, no inline style/script, copy only from `site.ts`, glass rules, stripes | gate scripts | `check-glass-css.sh`, `smoke.sh`, `layout-stripes.cjs` | exists, extend |
| D-14 / FIND-06 | at most one request email per recipient per hour; pending badge count; self-serve delete leaves only tombstone; data-export request logged | vitest | `npx vitest run test/outbox.test.ts test/account.test.ts` | Wave 0 |
| D-15 / LEGAL-01 | `legal.consentVersion` bumped; copy-freeze and rule 9 re-baselined; predeploy still fails on placeholders | gates | `python3 -I scripts/copy-freeze.py`, `bash scripts/check-predeploy.sh` (must FAIL by design) | exists |
| D-16 / SAFE-02 | `/admin/reports` 404 to non-moderators and signed-out; hide/restore/ban write audit rows and queue reporter email; Discord/email payload allowlist (id and reason code only) | vitest + smoke | `npx vitest run test/admin.test.ts` | Wave 0 |
| D-17 | everything runs with stubs and test keys, no login | `bash scripts/smoke.sh` | | exists |
| QUAL-01 / QUAL-02 | axe zero serious/critical on each state; keyboard walkthroughs; reduced motion; contrast on rendered pixels | Playwright + axe | `node scripts/finder-e2e.cjs` and `bash scripts/glass-suite.sh` | Wave 0 |
| Cross-engine | iOS Safari 17/18, in-app WebViews (`<datalist>`, `showModal()`, `:has()`, `@starting-style`, OTP autofill) | manual, owner device | n/a | owner stop |

### Sampling Rate
- **Per task commit:** the single relevant `npx vitest run test/<file>` (each runs in seconds; the 76 existing tests take about 1.4 s) plus `bash scripts/check-brand.sh` when migrations or copy changed.
- **Per wave merge:** `npm test`, `npm run check` (astro check), `bash scripts/smoke.sh`.
- **Phase gate:** full suite, the rendered gates and `finder-e2e.cjs` green before `/gsd-verify-work`; `impeccable shot` owner review.

### Wave 0 Gaps
- [ ] `vitest.config.ts`: `ratelimits` namespaces, `testTimeout`, optional compat flag
- [ ] `test/auth.test.ts`, `test/auth-gate.test.ts`, `test/mail.test.ts`, `test/dal.test.ts`, `test/score.test.ts`, `test/disclose.test.ts`, `test/limits.test.ts`, `test/quota.test.ts`, `test/cursor.test.ts`, `test/cities.test.ts`, `test/connections.test.ts`, `test/cron.test.ts`, `test/outbox.test.ts`, `test/account.test.ts`, `test/admin.test.ts`, `test/legal.test.ts`
- [ ] `test/helpers/seed.ts` (users, posts, cities fixtures; table truncation) and `test/env.d.ts` additions for new bindings
- [ ] `scripts/seed-cities.py`, `scripts/finder-e2e.cjs`; extend `smoke.sh` (run_worker_first array, finder routes, header parity, no `data-form`), `check-glass-css.sh` vocabulary, `layout-stripes.cjs` routes, `.dev.vars.example`
- [ ] Framework install: none (already present). `axe-core` pin if chosen.

## Security Domain

> `security_enforcement` is `true` in `.planning/config.json`.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Better Auth email-OTP behind the wrapper; Turnstile; per-email and per-IP limits; hashed OTP; attempt caps; no passwords |
| V3 Session Management | yes | `__Secure-toolify.session_token`, HttpOnly, Secure, SameSite=Lax; D1 session rows; no cookie cache so bans and sign-out are immediate; sign-out clears all three cookies |
| V4 Access Control | yes | single DAL with `viewerId`; moderator allowlist plus session plus (deploy) Cloudflare Access; 404 not 403 for `/admin` |
| V5 Input Validation | yes | server re-validates every field (lengths, enums as keys, age ranges, join pair); exact content-type; body size caps; `textContent` only in dialogs; parameterised D1 `.bind()` everywhere |
| V6 Cryptography | yes | `crypto.subtle` HMAC for cursor and tombstone; Better Auth for OTP/session; never `Math.random()` for handles or tokens (use `crypto.getRandomValues` for the handle number); constant-time comparison for any secret compare |
| V7 Error Handling and Logging | yes | log reason codes only, never the address, code, body or token (existing pattern); Discord and email alerts carry id and reason code only |
| V8 Data Protection | yes | contacts in their own tables, snapshot on accept; hard delete; 30-day tombstone with keyed hash; backups 30 days (D1 Time Travel, not configurable) |
| V13 API and Web Service | yes | JSON-only mutating endpoints, origin checks, no list/export endpoint, no totals, opaque cursor |

### Known Threat Patterns for Astro + Workers + D1

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| OTP guessing via resend | Spoofing | per-email hour cap, per-code attempts, per-email failure lock, wrapper path allowlist (no `check-verification-otp`) |
| Account enumeration | Information disclosure | identical responses for known and unknown addresses (verified), same copy on both steps |
| Scraping the finder | Information disclosure | server-side gate, distinct-card daily quota, hourly filter quota, 20-card signed cursor, no totals, 10-minute publication delay, WAF, noindex |
| Re-identification through conflicting values | Information disclosure | redaction in the DAL; sentinel tests on HTML, JSON and attributes |
| CSRF on state changes | Tampering | Better Auth origin check; Astro `checkOrigin` for form posts; exact `application/json` for fetch endpoints; SameSite=Lax |
| Stored XSS via notes, report details, free-text clues, handles | Tampering | Astro escaping; dialogs filled by `textContent`; `overflow-wrap: anywhere`; CSP `script-src 'self'` with no inline |
| IDOR on requests, contacts, reports | Elevation of privilege | every DAL query joins on `viewerId` and party membership; tests per verb |
| Race on accept/decline and quota | Tampering | conditional UPDATE with `meta.changes`, `batch()` atomicity, single-writer D1 (verified) |
| Moderator page exposure | Elevation of privilege | allowlist + session; 404; deploy behind Cloudflare Access; audit rows |
| Mail abuse (using the OTP endpoint to mail strangers) | Denial of service | Turnstile, per-email and per-IP caps, 60 s cooldown, provider failover only on server faults |
| Secret leakage | Information disclosure | `wrangler secret put`, `.dev.vars` fake values, no secrets in `vars` |
| Alias account farming | Spoofing | accepted residual, documented |

## Re-estimate of slice 1A effort for Workers

`02-DRAFT.md` estimated about 9.5 pd for Supabase. That figure assumed RLS, RPCs and `pg_cron` supplied authorization, scheduling and rate limits. On Workers and D1 those become hand-written, tested modules, and the approved UI-SPEC adds nine surfaces, seven dialogs and a large gate set. `[ASSUMED]`, ranges for a solo developer with agent help on execution; calendar time depends on owner stops.

| Work | pd | Note |
|------|----|------|
| Foundation: spike, custom entry, middleware headers, `run_worker_first`, vitest harness, migrations, env and secrets, limits helpers, `sendMail` with three transports and failover | 4.5 | spike evidence already gathered |
| Account and post: OTP pages, wrapper, editor (three fieldsets, optional clues), contacts, draft script, cities seed and API, delete and renewal | 5.0 | |
| Discovery: DAL, scoring, disclosure, preview, gate states, feed, filters, quotas, cursor, evidence card | 5.0 | |
| Connections and trust: request, inbox, accept/decline, block, report, snapshots, `/admin/reports`, audit, Discord and email alerts | 4.5 | |
| Cron and lifecycle: expiry, hard delete, tombstone purge, inactivity, outbox drain, account deletion, data request | 1.5 | |
| Legal and privacy rewrite, consent version, baselines | 2.0 | counsel review is outside the estimate |
| Gates and QA: session fixture, axe and keyboard walkthroughs, rendered suite, disclosure probes, Impeccable shape/critique/audit/polish, fixes | 4.0 | |
| **Total** | **26.5 (range 22 to 32)** | about 2.8 times the Supabase-era figure; the 2026-12-16 target in `02-DRAFT.md` is not realistic |

Suggested plan slicing for the planner (it decides): (1) foundation and spike; (2) auth wrapper, mail and OTP UI; (3) data model, DAL, post and cities; (4) scoring, feed, preview and quotas; (5) connections, block, report, inbox, admin; (6) cron, lifecycle and deletion; (7) legal set, baselines and gates. Plans 2 and 3 can run in parallel after 1; 4 depends on 3; 5 on 3 and 4; 6 on 3 and 5; 7 last.

## Dependency and package list

| Package | Pinned version | Licence | Scope | Source |
|---------|----------------|---------|-------|--------|
| astro | 7.4.14 | MIT | runtime | installed |
| @astrojs/cloudflare | 14.4.10 | MIT | runtime | installed |
| better-auth | 1.7.29 | MIT | runtime, new | npm; 21 transitive packages all MIT (list above) |
| @cloudflare/vitest-plugin | 1.10.3 | MIT | dev | installed |
| vitest | 5.1.2 | MIT | dev | installed |
| wrangler | 4.171.0 | MIT OR Apache-2.0 `[ASSUMED: licence not re-checked]` | dev | installed |
| typescript | 6.0.3 | Apache-2.0 `[ASSUMED]` | dev | installed |
| axe-core | 4.14.1 | MPL-2.0 | dev, new, optional | npm |
| GeoNames cities15000, admin1CodesASCII, countryInfo | snapshot 2026-12-06, record the zip sha256 | CC BY 4.0 (attribution required on the finder) | data, not npm | download.geonames.org |
| Fonts (League Gothic, Source Serif 4, Inter Tight) | installed | OFL `[ASSUMED]` | unchanged | existing |

## Sources

### Primary (HIGH confidence)
- Local execution in `/tmp/spike` (throwaway copy; project untouched): Better Auth 1.7.29 in the repo's vitest workerd pool and under `wrangler dev`; `compileMigrations()` output; custom `src/worker.ts` build and `--test-scheduled`; middleware headers and `run_worker_first` behaviour; miniflare ratelimits; D1 semantics test; `send_email` local simulator; Intl in workerd; GeoNames seed load; `check-brand.sh` probes; bundle size via `wrangler deploy --dry-run`; `npm audit signatures`.
- Repo files read this session: `wrangler.jsonc`, `vitest.config.ts`, `astro.config.mjs`, `package.json`, `src/lib/turnstile.ts`, `src/lib/waitlist.ts`, `migrations/0001_waitlist.sql`, `public/_headers`, `scripts/smoke.sh`, `scripts/check-brand.sh`, `scripts/check-predeploy.sh`, `node_modules/@astrojs/cloudflare/dist/{entrypoints/server.js,utils/handler.js,utils/response.js}`, `node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts`.
- https://www.better-auth.com/docs/plugins/email-otp
- https://www.better-auth.com/docs/concepts/database
- https://www.better-auth.com/docs/concepts/cookies
- https://www.better-auth.com/docs/reference/options
- https://www.better-auth.com/docs/integrations/astro
- https://docs.astro.build/en/guides/integrations-guide/cloudflare/
- https://docs.astro.build/en/reference/configuration-reference/ (`security.csp`, `security.checkOrigin`)
- https://developers.cloudflare.com/d1/platform/limits/ , /d1/platform/pricing/ , /d1/reference/time-travel/
- https://developers.cloudflare.com/workers/platform/limits/ , /workers/runtime-apis/bindings/rate-limit/ , /workers/runtime-apis/tcp-sockets/ , /workers/static-assets/binding/
- https://developers.cloudflare.com/email-service/ , /platform/limits/ , /platform/pricing/ , /get-started/send-emails/ , /api/send-emails/workers-api/
- https://developers.cloudflare.com/waf/rate-limiting-rules/
- https://docs.qboxmail.com/en/features/smtp-policy , /en/email-delivery/configuration , /en/email-delivery/features/available-plans , /en/api/send-api/send/ , /en/api/concepts/limits-quotas-suppression/ , /en/api/concepts/choose-api/
- https://www.qboxmail.com/?p=10067 (Email Delivery price table), https://www.qboxmail.com/blog/low-volume-smtp-relay/
- https://download.geonames.org/export/dump/readme.txt
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors
- `modern-web-guidance` `security` guide (cookie prefixes, frame-ancestors); the UI-SPEC records the guides already run for forms, dialog, OTP form and error announcement. The plan's client tasks must still run `search` then `retrieve` at execution time (baseline `newly`).
- Cloudflare skills read: `cloudflare-email-service`, `workers-best-practices` (observability with traces, no module-level request state, `waitUntil` lifetime, secrets, constant-time compare).

### Secondary (MEDIUM confidence)
- Qboxmail documentation is partly inconsistent (two base URLs for the Send API, two Delivery hostnames in different pages); resolved by the send reference and confirmed only at the owner's credentials stop.

### Tertiary (LOW confidence)
- Cost and effort figures that rest on the assumptions A1, A2 and A8.
- Tools not callable here: Repowise MCP (`get_answer`, `search_codebase`, `get_context`) was not available in this context, so repository facts came from Read, Grep and `cat`; Context7 and Refero MCP were not callable either, so library claims come from official docs fetched by URL and from running the code.

## Project Constraints (from CLAUDE.md)

From `./CLAUDE.md`, `./.claude/CLAUDE.md` and the parent `../CLAUDE.md`:
- No "Spotify" in any product or surface name, identifier, cookie, table, sender or package; no Spotify embed or API in the finder. Never commit `.mcp.json` or `references/` media. Nothing is pushed.
- GSD owns the workflow; config is autonomous (`yolo`, `auto_advance`); still stop for logins and secrets (wrangler, Turnstile keys, D1), deploys, decisions with no defensible default, anything touching deploy blockers, and `impeccable shot` review at each UI phase end.
- Before writing HTML, CSS or client JS run `npx -y modern-web-guidance@latest search "<pattern>"` then `retrieve <id>`; baseline `newly` (`.mwgrc`). Not needed for backend, Workers or config.
- Cloudflare work: use the `cloudflare:*` skills (wrangler, workers-best-practices, turnstile-spin, web-perf).
- Repowise: `get_answer` / `search_codebase` / `get_context` before Grep or Read; `get_risk` before editing a widely imported file; `get_change_risk` before committing; `get_dead_code` and `get_health` at phase end. (Not callable in this research run.)
- Design: Impeccable (`scripts/impeccable context` once per session; `shape` before new surfaces; `critique`/`audit` after; `polish`/`harden` before shipping; `impeccable shot`), Refero drives design, `references/` is the aesthetic source.
- Frozen: `src/scripts/form.ts`, `public/_headers`, the waitlist consent and error wording. `src/config/legal-text.ts` is unfrozen for the finder legal set (D-15). CSP `style-src 'self'`, `script-src 'self'`, no inline style or script; WCAG 2.2 AA.
- Do not run `wrangler login`, `d1 create`, or anything needing real credentials.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, the Better Auth, adapter, vitest and wrangler combination was executed.
- Architecture: HIGH for routing, headers, cron, counters, D1 semantics (executed); MEDIUM for scoring performance (benchmark pending).
- Mail capacity: MEDIUM, published limits are partial (A7, A11).
- Pitfalls: HIGH for those reproduced (schema mismatch, `run_worker_first` 404, hook abort 500, brand scanner); MEDIUM for the rest.

**Research date:** 2026-12-06
**Valid until:** 2026-12-20 (Better Auth, Astro adapter and Cloudflare Email Sending are fast-moving; re-check the pinned release is still the one tested before plan execution)
